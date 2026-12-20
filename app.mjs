import { command, progressView, trend, statusHero } from "./command.mjs";
import {
  node,
  action,
  icon,
  crest,
  meter,
  ring,
  strengthPanel,
  records,
  metric,
  buildId,
} from "./interface.mjs";
import { renderTransformation, activeProject } from "./transformation.mjs";
import { renderOnboarding, skipOnboarding } from "./onboarding.mjs";
import { macroPicker, macroLabel } from "./macros.mjs";
import {
  sessionReport,
  WEEKLY_GAIN,
  weeklyReport,
  weekStart,
} from "./report.mjs";
import {
  schedule,
  trainingDays,
  weekFor,
  deloadActive,
  deloadSignal,
  itemSetIds,
  warmupSets,
  warmupItems,
  readiness,
  session,
  progression,
  nextLoad,
  shiftWeek,
  swapDays,
  missedQuest,
  postponeToday,
  weekWarnings,
  regionOf,
  itemRange,
  phaseRules,
  estimateMax,
  volume,
  nutrition,
  calories,
  weekMean,
  calorieReview,
  achievements,
  isoDay,
  shiftDay,
  withBaseline,
  projectPrograms,
  programDays,
  BW_SWAPS,
  paceFromIntake,
  streak,
  SIDE_QUESTS,
  QUEST_XP,
  suggestTargets,
  BASELINE_LIFTS,
} from "./engine.mjs";
import { phaseNames, phaseReview, phaseDaysLeft } from "./phases.mjs";
import {
  exercises,
  loadText,
  muscleLabel,
  bodyweightIds,
} from "./exercises.mjs";
import { exerciseArt } from "./art.mjs";
import { anatomyFigure } from "./anatomy.mjs";
import {
  hunterProfile,
  BUILDS,
  bodyweightBest,
  bodyweightText,
} from "./rank.mjs";
import { references } from "./evidence.mjs";
import { evidenceTh, designTh, confidenceTh } from "./evidence-th.mjs";
import { fresh, transact, validate } from "./storage.mjs";
const main = document.querySelector("main"),
  nav = document.querySelector("nav"),
  notice = document.querySelector("#message");
let state = fresh(),
  page = "home",
  date = isoDay(),
  timerEnd = 0,
  ticker,
  defaults = {},
  timerDuration = 120;
const t = (en, th) => (state.lang === "th" ? th : en);
const titles = {
  home: ["Command center", "ศูนย์บัญชาการ"],
  status: ["Player status", "สถานะผู้เล่น"],
  training: ["Training", "ฝึกซ้อม"],
  library: ["Exercise library", "คลังท่าฝึก"],
  food: ["Nutrition", "โภชนาการ"],
  recovery: ["Recovery", "การฟื้นตัว"],
  transformation: ["Physique gallery", "แกลเลอรีหุ่น"],
  progress: ["Progress", "พัฒนาการ"],
  science: ["Science library", "งานวิจัย"],
  settings: ["Settings", "ตั้งค่า"],
};
let collapsed = false,
  drawerOpen = false,
  focusMission = false,
  /** Focus mode: base id of the exercise card being previewed (null = the active one). */
  /** @type {string | null} */ focusView = null,
  /** Focus mode: exercise the player chose to do next today ("Do this one now"). */
  focusPick = { date: "", base: "" },
  workoutTicker;
// Workout clock survives page changes and reloads during a session (per device, per day).
const WORKOUT_KEY = "self-leveling-workout";
/** Today's date, except while a workout that started yesterday is still running:
 * started less than 6 hours ago, at least one set logged that day, and that day's
 * training quest not yet claimed. Then the session keeps its date, so sets after
 * midnight stay in the same session. A stale marker (quest done, or no sets) is cleared. */
function liveDate() {
  const today = isoDay();
  try {
    const v = JSON.parse(localStorage.getItem(WORKOUT_KEY) || "null");
    if (v && v.date < today) {
      const running =
        Date.now() - v.start < 6 * 3600e3 &&
        state?.sets?.some((s) => s.date === v.date) &&
        !state?.quests?.some((q) => q.date === v.date && q.kind === "training");
      if (running) return v.date;
      localStorage.removeItem(WORKOUT_KEY);
    }
  } catch {
    /* storage unavailable: use today */
  }
  return today;
}
/** Today's workout clock: { date, start, paused (ms paused so far), pausedAt (while paused) }. */
function workoutClock() {
  try {
    const v = JSON.parse(localStorage.getItem(WORKOUT_KEY) || "null");
    return v && v.date === date ? v : null;
  } catch {
    return null;
  }
}
function workoutStart() {
  return workoutClock()?.start ?? null;
}
/** Active workout time: wall time since start minus pauses (frozen while paused). */
function workoutMs(v = workoutClock()) {
  return v ? (v.pausedAt ?? Date.now()) - v.start - (v.paused ?? 0) : 0;
}
function writeClock(v) {
  try {
    if (!v) localStorage.removeItem(WORKOUT_KEY);
    else localStorage.setItem(WORKOUT_KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable: the clock just restarts */
  }
}
function setWorkoutStart(start) {
  writeClock(start === null ? null : { date, start });
}
/** Rest countdown left when the workout was paused, restored on resume. */
let pausedRest = 0;
function pauseWorkout() {
  const v = workoutClock();
  if (!v || v.pausedAt) return;
  if (restUntil > Date.now()) {
    pausedRest = restUntil - Date.now();
    restUntil = 0;
  }
  writeClock({ ...v, pausedAt: Date.now() });
}
/** `restoreRest`: bring back a rest countdown cut by the pause (not when a new set has
 * just started its own rest). */
function resumeWorkout(restoreRest = true) {
  const v = workoutClock();
  if (!v?.pausedAt) return;
  writeClock({
    date: v.date,
    start: v.start,
    paused: (v.paused ?? 0) + Date.now() - v.pausedAt,
  });
  if (pausedRest && restoreRest) restUntil = Date.now() + pausedRest;
  pausedRest = 0;
}
const elapsed = (ms) => {
  const sec = Math.max(0, Math.floor(ms / 1000)),
    h = Math.floor(sec / 3600),
    m = Math.floor((sec % 3600) / 60),
    x = sec % 60;
  return (
    (h ? h + ":" + String(m).padStart(2, "0") : String(m)) +
    ":" +
    String(x).padStart(2, "0")
  );
};
const days = {
  upperA: ["Upper A", "ช่วงบน A"],
  upperB: ["Upper B", "ช่วงบน B"],
  lowerA: ["Lower A", "ช่วงล่าง A"],
  lowerB: ["Lower B", "ช่วงล่าง B"],
  fullA: ["Full body A", "ทั้งตัว A"],
  fullB: ["Full body B", "ทั้งตัว B"],
  fullC: ["Full body C", "ทั้งตัว C"],
  focus: ["Focus day", "วันเน้นเป้าหมาย"],
  recovery: ["Active recovery", "ฟื้นตัวเบา ๆ"],
  rest: ["Rest", "พัก"],
};
const reasons = {
  ready: ["Ready for the scheduled session", "พร้อมฝึกตามตาราง"],
  reduce: ["Reduced sets after check-in", "ลดจำนวนเซตตามการฟื้นตัว"],
  stop: [
    "Suspend training. Seek medical assessment for warning symptoms. Seek urgent help for current chest pain, fainting or severe breathing difficulty.",
    "หยุดฝึกและรับการประเมินทางการแพทย์ หากเจ็บหน้าอก เป็นลม หรือหายใจลำบากรุนแรง ให้ขอความช่วยเหลือฉุกเฉิน",
  ],
  unknown: ["Complete the recovery check-in first", "กรอกข้อมูลการฟื้นตัวก่อน"],
  reassess: [
    "Persistent decline and poor recovery. Rest and reassess.",
    "สมรรถนะลดลงต่อเนื่องและฟื้นตัวไม่ดี ควรพักและประเมินใหม่",
  ],
  recover: ["Recovery day based on your check-in", "พักฟื้นตามผลประเมิน"],
};
const langName = (e) => (state.lang === "th" ? e.nameTh : e.name);
function el(tag, parent, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  parent.append(n);
  return n;
}
function btn(p, label, fn, primary = false) {
  const b = el("button", p, label, primary ? "primary" : "");
  b.type = "button";
  b.onclick = async () => {
    try {
      await fn();
    } catch (e) {
      notice.textContent = e.message;
    }
  };
  return b;
}
function box(parent, title, hero = false) {
  const b = el("section", parent, undefined, "panel" + (hero ? " hero" : ""));
  el("h2", b, title);
  return b;
}
const row = (p, s) => el("div", p, s, "row");
const msg = (p, s) => el("p", p, s, "muted");
const onDate = (key, d = date) => state[key].filter((x) => x.date === d);
function go(v) {
  page = v;
  previewDay = null;
  missPick = false;
  postponeOpen = false;
  drawerOpen = false;
  focusMission = false;
  window.scrollTo(0, 0);
  notice.textContent = "";
  render();
}
function context() {
  const r = onDate("sets").some((s) => s.pain)
    ? { mode: "stop", score: null }
    : readiness(onDate("recovery")[0], state.recovery);
  const plan = session(
    date,
    state.profile.minutes,
    r,
    exercises,
    weekOfDate(state, date),
    standingSwaps(state, date),
    state.phase?.level || 0,
    activeProject(state).ref,
    deloadActive(state.deload, date),
  );
  return { r, plan };
}
/** Swaps that apply on a date: bodyweight preference, then the player's standing
 * swaps for that session type, then one-off swaps made on the day itself. */
/** The plan for the week that contains `d`: a this-week-only change if one was made
 * (moved or swapped sessions), otherwise the player's normal weekly schedule. */
function weekOfDate(s, d) {
  return s.weekShifts?.[weekStart(d)] ?? s.profile?.week ?? schedule;
}
function standingSwaps(s, d) {
  const day = weekOfDate(s, d)[(new Date(d + "T12:00:00").getDay() + 6) % 7];
  return {
    ...(s.bwLifts ? BW_SWAPS : {}),
    ...(s.programSwaps?.[day] || {}),
    ...(s.swaps?.[d] || {}),
  };
}
/** Latest body weight logged on or before the viewed day, or null. */
function loggedWeight() {
  return (
    [...state.measures]
      .filter((m) => m.date <= date && Number.isFinite(m.weight))
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.weight ?? null
  );
}
function currentWeight() {
  return loggedWeight() ?? state.profile.weight;
}
function totals(d) {
  return onDate("meals", d).reduce(
    (a, m) => ({
      protein: a.protein + m.protein,
      kcal: a.kcal + calories(m),
      cost: a.cost + m.cost,
    }),
    { protein: 0, kcal: 0, cost: 0 },
  );
}
/** Day of the week, 0 = Monday. */
const dayIdx = (d) => (new Date(d + "T12:00:00").getDay() + 6) % 7;
/** The plan for a day as the streak sees it: a planned training day whose check-in said
 * not to train (low readiness or symptoms) counts as a recovery day — the app told the
 * player to rest, so it neither uses the shield nor breaks the streak. */
function streakMode(iso, i) {
  const m = weekOfDate(state, iso)[i];
  if (!isTrainingMode(m)) return m;
  const check = onDate("recovery", iso)[0];
  return check &&
    !["ready", "reduce"].includes(readiness(check, state.recovery).mode)
    ? "recovery"
    : m;
}
/** Streak, rebuilt from the records; cached until the state or the day changes. */
let streakCache = { of: null, date: "", run: streak([], [], date) };
function questStreak() {
  if (streakCache.of !== state || streakCache.date !== date)
    streakCache = {
      of: state,
      date,
      run: streak(
        state.quests.map((q) => q.date),
        streakMode,
        date,
      ),
    };
  return streakCache.run;
}
function xp(from = "", to = "9999") {
  const { bonus } = questStreak();
  return achievements(
    [
      ...new Set(
        ["meals", "quests", "measures", "sides"].flatMap((k) =>
          state[k].map((x) => x.date),
        ),
      ),
    ]
      .filter((d) => d >= from && d <= to)
      .map((d) => {
        const sum = totals(d);
        const quest = onDate("quests", d)[0];
        return {
          done: Boolean(quest),
          kind: quest?.kind,
          partial: quest?.partial === true,
          bonus: bonus[d] ?? 0,
          side: onDate("sides", d).reduce(
            (a, x) => a + (SIDE_QUESTS[x.kind]?.xp ?? 0),
            0,
          ),
          measure: onDate("measures", d).length > 0,
          protein: sum.protein >= nutrition(state.profile).protein,
          calorie:
            Math.abs(sum.kcal - state.profile.kcal) <= state.profile.kcal * 0.1,
        };
      }),
  );
}
const hunterRank = () =>
  state.profile
    ? hunterProfile(withBaseline(state, date), date, currentWeight())?.rank
    : null;
function saveError(err) {
  const m = String(err?.message || err);
  if (/weekly schedule/i.test(m))
    return t(
      "Could not save: pick a session for all seven days.",
      "บันทึกไม่ได้: เลือกตารางให้ครบทั้ง 7 วัน",
    );
  if (/profile/i.test(m))
    return t(
      "Could not save: check the profile numbers. Fat and protein must fit inside the daily kcal target.",
      "บันทึกไม่ได้: ตรวจตัวเลขในโปรไฟล์ ไขมันกับโปรตีนต้องไม่เกินพลังงานต่อวัน",
    );
  return t("Could not save: ", "บันทึกไม่ได้: ") + m;
}
/** In-app SYSTEM window that asks before a quest is marked done. */
/** SYSTEM confirmation window. With `safe`, the highlighted, focused button is the
 * one that keeps things as they are (`cancelLabel`), so a stray tap cannot confirm. */
function systemConfirm(title, body, okLabel, safe = false, cancelLabel = "") {
  return new Promise((resolve) => {
    const back = el("div", document.body, undefined, "sys-modal");
    const win = el("div", back, undefined, "sys-window");
    win.setAttribute("role", "alertdialog");
    win.setAttribute("aria-modal", "true");
    el("small", win, "SYSTEM", "sys-tag");
    const h = el("h2", win, title);
    h.id = "sys-title";
    win.setAttribute("aria-labelledby", "sys-title");
    if (body) el("p", win, body, "muted");
    const row2 = el("div", win, undefined, "sys-actions");
    const done = (v) => {
      back.remove();
      document.removeEventListener("keydown", key);
      resolve(v);
    };
    const key = (e) => {
      if (e.key === "Escape") done(false);
    };
    document.addEventListener("keydown", key);
    const no = el(
      "button",
      row2,
      cancelLabel || t("Cancel", "ยกเลิก"),
      safe ? "primary" : "",
    );
    no.type = "button";
    no.onclick = () => done(false);
    const yes = el(
      "button",
      row2,
      okLabel || t("I did it", "ทำแล้ว"),
      safe ? "" : "primary",
    );
    yes.type = "button";
    yes.onclick = () => done(true);
    back.onclick = (e) => {
      if (e.target === back) done(false);
    };
    (safe ? no : yes).focus();
  });
}
const XP_PER_LEVEL = 300;
/** Centre-screen XP ring: counts the gain and fills from the old level
 * progress to the new one, passing through LEVEL UP when a level fills. */
function xpBurst(before, after) {
  document.querySelector(".xp-burst")?.remove();
  const back = el("div", document.body, undefined, "xp-burst");
  back.setAttribute("role", "status");
  const card = el("div", back, undefined, "xp-card");
  el("small", card, "QUEST COMPLETE", "sys-tag");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 140 140");
  svg.classList.add("xp-ring");
  const R = 58,
    C = 2 * Math.PI * R;
  for (const cls of ["xp-track", "xp-fill"]) {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "70");
    c.setAttribute("cy", "70");
    c.setAttribute("r", String(R));
    c.setAttribute("class", cls);
    svg.append(c);
  }
  const fill = /** @type {SVGCircleElement} */ (svg.querySelector(".xp-fill"));
  fill.style.strokeDasharray = String(C);
  card.append(svg);
  const mid = el("div", card, undefined, "xp-mid");
  el("small", mid, t("Level", "เลเวล"));
  const lvl = el("strong", mid, "");
  const gain = el("p", card, "", "xp-gain");
  const line = el("p", card, "", "xp-progress");
  const left = el("p", card, "", "muted xp-left");
  const flash = el("p", card, "", "xp-levelup");
  const show = (xp, counted) => {
    const level = 1 + Math.floor(xp / XP_PER_LEVEL);
    const into = xp % XP_PER_LEVEL;
    lvl.textContent = String(level);
    fill.style.strokeDashoffset = String(C * (1 - into / XP_PER_LEVEL));
    gain.textContent = "+" + Math.round(counted) + " XP";
    line.textContent =
      Math.round(into) +
      " / " +
      XP_PER_LEVEL +
      " · " +
      Math.round((into / XP_PER_LEVEL) * 100) +
      "%";
    left.textContent = t(
      Math.round(XP_PER_LEVEL - into) + " XP to level " + (level + 1),
      "อีก " + Math.round(XP_PER_LEVEL - into) + " XP ขึ้นเลเวล " + (level + 1),
    );
    return level;
  };
  const startLevel = 1 + Math.floor(before / XP_PER_LEVEL);
  let shownLevel = show(before, 0);
  const close = () => back.remove();
  back.onclick = close;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finish = () => {
    show(after, after - before);
    const end = 1 + Math.floor(after / XP_PER_LEVEL);
    if (end > startLevel) {
      flash.textContent = "LEVEL UP · " + t("Level ", "เลเวล ") + end;
      card.classList.add("leveled");
    }
    setTimeout(close, end > startLevel ? 4200 : 3000);
  };
  if (reduce) return finish();
  const dur = 1300,
    t0 = performance.now();
  const step = (now) => {
    if (!back.isConnected) return;
    const k = Math.min(1, (now - t0) / dur);
    const ease = 1 - (1 - k) ** 3;
    const xp = before + (after - before) * ease;
    const level = show(xp, xp - before);
    if (level > shownLevel) {
      shownLevel = level;
      flash.textContent = "LEVEL UP · " + t("Level ", "เลเวล ") + level;
      card.classList.remove("leveled");
      void card.clientWidth;
      card.classList.add("leveled");
    }
    if (k < 1) requestAnimationFrame(step);
    else finish();
  };
  requestAnimationFrame(step);
}
async function save(fn) {
  const previous = state.profile ? xp() : null;
  const previousRank = hunterRank();
  state = await transact(fn);
  if (!state.profile && !["library", "science", "home"].includes(page))
    page = "settings";
  render();
  notice.textContent = t("Saved on this device.", "บันทึกบนอุปกรณ์แล้ว");
  if (state.effects !== false && previous && state.profile) {
    const now = xp();
    if (now.xp > previous.xp) {
      notice.textContent =
        (now.level !== previous.level
          ? t("Level advanced", "เลเวลเพิ่ม")
          : t("Quest complete", "ภารกิจสำเร็จ")) +
        "  ·  +" +
        (now.xp - previous.xp) +
        " XP";
      notice.classList.remove("celebrate");
      void notice.clientWidth;
      notice.classList.add("celebrate");
      xpBurst(previous.xp, now.xp);
    }
    const rankNow = hunterRank();
    const order = ["E", "D", "C", "B", "A", "S", "SS", "SSS"];
    if (previousRank && order.indexOf(rankNow) > order.indexOf(previousRank)) {
      notice.textContent = t(
        "Lifter rank up · " + previousRank + " → " + rankNow,
        "แรงก์ลิฟเตอร์เพิ่ม · " + previousRank + " → " + rankNow,
      );
      notice.classList.remove("celebrate");
      void notice.clientWidth;
      notice.classList.add("celebrate");
    }
  }
}
function record(key, data, unique = false) {
  // Logging a set means the workout is going again.
  if (key === "sets") resumeWorkout(false);
  const item = { ...data, id: crypto.randomUUID(), date };
  const beforePR = key === "sets" ? records(state, date)[0]?.id : null;

  return save((s) => {
    if (unique) s[key] = s[key].filter((x) => x.date !== date);
    s[key].push(item);
    if (
      key === "quests" ||
      key === "recovery" ||
      (key === "sets" && item.pain)
    ) {
      const record = s.recovery.find((x) => x.date === date);
      const r = s.sets.some((x) => x.date === date && x.pain)
        ? { mode: "stop", score: null }
        : readiness(record, s.recovery);
      s.decisions ??= [];
      s.decisions.push({
        id: crypto.randomUUID(),
        date,
        version: 1,
        trigger: key,
        recovery: record ? { ...record } : null,
        mode: r.mode,
        plan: session(
          date,
          s.profile.minutes,
          r,
          exercises,
          weekOfDate(s, date),
          standingSwaps(s, date),
          s.phase?.level || 0,
          activeProject(s).ref,
        ),
      });
    }
  }).then(() => {
    if (state.effects === false) return;
    const recordNow = key === "sets" ? records(state, date)[0] : null;
    if (recordNow?.id === item.id && recordNow.id !== beforePR) {
      notice.textContent =
        t("Personal record", "สถิติใหม่") +
        " · " +
        t(...loadText(item.exercise, item.load)) +
        " × " +
        item.reps;
      notice.classList.add("celebrate");
    }
    if (key === "measures" && state.profile) {
      const { weight, target } = state.profile;
      if (
        weight !== target &&
        (item.weight - target) * Math.sign(target - weight) >= 0 &&
        !state.measures.some(
          (m) =>
            m.id !== item.id &&
            (m.weight - target) * Math.sign(target - weight) >= 0,
        )
      ) {
        notice.textContent = t("Target weight recorded", "บันทึกน้ำหนักถึงเป้าหมาย");
        notice.classList.add("celebrate");
      }
    }
  });
}
function form(p, title, submit, buttonText) {
  const b = box(p, title),
    f = el("form", b),
    grid = el("div", f, undefined, "fields");
  const actions = el("div", f, undefined, "actions"),
    sub = el("button", actions, buttonText || t("Save", "บันทึก"), "primary");
  sub.type = "submit";
  f.onsubmit = async (e) => {
    e.preventDefault();
    sub.disabled = true;
    const data = {};
    for (const i of f.elements) {
      if (!i.name) continue;
      data[i.name] =
        i.type === "checkbox"
          ? i.checked
          : i.type === "number"
            ? i.value === ""
              ? null
              : i.valueAsNumber
            : i.value;
    }
    try {
      await submit(data);
    } catch (err) {
      notice.textContent = saveError(err);
    } finally {
      sub.disabled = false;
    }
  };
  return grid;
}
/** @param {string | number | boolean} [value] */
function input(
  p,
  key,
  label,
  type = "text",
  value = "",
  min = undefined,
  max = undefined,
  optional = false,
) {
  const l = el("label", p, label, type === "checkbox" ? "check" : "");
  const i = el("input", l);
  i.name = key;
  i.type = type;
  if (type === "checkbox") i.checked = !!value;
  else {
    i.required = !optional;
    i.value = value ?? "";
    if (type === "text") i.maxLength = 100;
    if (type === "number") {
      i.step = "any";
      i.min = min;
      i.max = max;
    }
  }
  return i;
}
const n = (p, k, en, th, v, min, max, opt = false) =>
  input(p, k, t(en, th), "number", v, min, max, opt);
function select(p, k, label, options, value) {
  const l = el("label", p, label),
    s = el("select", l);
  s.name = k;
  for (const [key, name] of options) {
    const o = el("option", s, name);
    o.value = key;
  }
  if (value != null) s.value = value;
  return s;
}
/** What the level stands for: how long and how often the player has shown up. */
function dedication() {
  const dates = state.quests
    .map((q) => q.date)
    .filter((d) => d <= date)
    .sort();
  const weeks = dates.length
    ? Math.floor(daysBetween(date, dates[0]) / 7) + 1
    : 0;
  const sessions = state.quests.filter(
    (q) => q.kind === "training" && q.date <= date,
  ).length;
  return { weeks, sessions };
}
const dedicationText = (short = false) => {
  const d = dedication();
  if (short)
    return d.weeks
      ? t(d.weeks + " weeks in", "ทุ่มเท " + d.weeks + " สัปดาห์")
      : "";
  return d.weeks
    ? t(
        d.weeks + " weeks of dedication · " + d.sessions + " sessions",
        "ทุ่มเทมา " + d.weeks + " สัปดาห์ · " + d.sessions + " เซสชัน",
      )
    : t("Your dedication starts today", "เริ่มนับความทุ่มเทวันนี้");
};
function uiContext() {
  return {
    dedicationText,
    main,
    state,
    t,
    date,
    go,
    xp,
    context,
    currentWeight,
    totals,
    onDate,
    days,
    phaseNames,
    reasons,
    save,
    reportFor,
    planFor,
  };
}
const BACKUP_KEY = "self-leveling-backup";
const PICK_KEY = "self-leveling-pick";
const SOUND_KEY = "self-leveling-rest-sound";
const restSound = () => {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
};
/** @type {AudioContext | null} */
let audio = null;
/** iPhone only plays sound from an audio context unlocked by a tap: call on Save set. */
function unlockAudio() {
  if (!restSound()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
  } catch {
    audio = null;
  }
}
/** Three short beeps when rest ends (iPhone does not vibrate for web apps). */
function restBeep() {
  if (!restSound() || !audio) return;
  const t0 = audio.currentTime;
  for (const k of [0, 0.25, 0.5]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t0 + k);
    gain.gain.exponentialRampToValueAtTime(0.4, t0 + k + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + k + 0.18);
    osc.connect(gain).connect(audio.destination);
    osc.start(t0 + k);
    osc.stop(t0 + k + 0.2);
  }
}
/** Keep the screen on during focus mode so the rest timer stays visible. */
/** @type {any} */
let wakeLock = null;
async function syncWakeLock() {
  const want =
    page === "training" && focusMission && !document.hidden && state.profile;
  try {
    if (want && !wakeLock && "wakeLock" in navigator) {
      wakeLock = await /** @type {any} */ (navigator).wakeLock.request(
        "screen",
      );
      wakeLock.addEventListener?.("release", () => {
        wakeLock = null;
      });
    } else if (!want && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}
function readPick() {
  try {
    return (
      JSON.parse(localStorage.getItem(PICK_KEY) || "null") ?? {
        date: "",
        base: "",
      }
    );
  } catch {
    return { date: "", base: "" };
  }
}
const lastBackup = () => {
  try {
    return localStorage.getItem(BACKUP_KEY) || "";
  } catch {
    return "";
  }
};
/** Save a JSON backup. On iPhone the share sheet offers "Save to Files"; elsewhere it
 * downloads. Records the date so the reminder can count days since the last one. */
async function exportBackup() {
  const name = "self-leveling-" + date + ".backup.json";
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: "application/json",
  });
  const file = new File([blob], name, { type: "application/json" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  } catch (e) {
    if (/** @type {Error} */ (e)?.name === "AbortError") return; // share cancelled
    throw e;
  }
  try {
    localStorage.setItem(BACKUP_KEY, isoDay());
  } catch {
    /* ignore */
  }
  render();
}
/** Reminder when there are records and no backup in the last 7 days. */
function backupReminder() {
  if (!state.profile || !(state.sets.length || state.quests.length)) return;
  const last = lastBackup();
  const days = last ? daysBetween(isoDay(), last) : Infinity;
  if (days < 7) return;
  const b = el("div", main, undefined, "backup-bar");
  el(
    "span",
    b,
    last
      ? t(
          "Last backup " +
            days +
            " days ago. Your records live only on this phone.",
          "สำรองข้อมูลล่าสุด " + days + " วันก่อน ข้อมูลอยู่ในเครื่องนี้เท่านั้น",
        )
      : t(
          "No backup yet. Your records live only on this phone.",
          "ยังไม่เคยสำรองข้อมูล ข้อมูลอยู่ในเครื่องนี้เท่านั้น",
        ),
  );
  btn(b, t("Back up now", "สำรองตอนนี้"), exportBackup, true);
}
const daysBetween = (a, b) =>
  Math.round(
    (Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5,
  );
function render() {
  clearInterval(ticker);
  clearInterval(workoutTicker);
  clearInterval(restTicker);
  document.documentElement.lang = state.lang;
  // Static labels in index.html follow the chosen language too.
  for (const [sel, attr, en, th] of [
    ["#nav", "aria-label", "Modules", "เมนู"],
    ["#dock", "aria-label", "Mobile", "เมนูมือถือ"],
  ])
    document.querySelector(sel)?.setAttribute(attr, t(en, th));
  const skip = document.querySelector("a.skip");
  if (skip) skip.textContent = t("Skip to content", "ข้ามไปที่เนื้อหา");
  document.body.dataset.page = page;
  document.body.classList.toggle("collapsed", collapsed);
  document.body.classList.toggle("drawer-open", drawerOpen);
  document.body.classList.toggle(
    "focused",
    page === "training" && focusMission,
  );
  syncWakeLock();
  const by = (id) => document.getElementById(id);
  renderOnboarding({
    state,
    t,
    commit: async (fn) => {
      state = await transact(fn);
      return state;
    },
    toggleLang: () =>
      save((s) => {
        s.lang = s.lang === "en" ? "th" : "en";
      }),
    restore: restoreBackup,
    done: (next) => go(next),
  });
  by("language").textContent = t("ไทย", "English");
  by("connection").textContent = t("LOCAL SYSTEM", "ระบบในเครื่อง");
  by("today").textContent = new Intl.DateTimeFormat(
    state.lang === "th" ? "th-TH" : "en-GB",
    { day: "2-digit", month: "short", year: "numeric" },
  ).format(new Date(date + "T12:00:00"));
  by("player-link").textContent = t("Player", "ผู้เล่น");
  icon(by("player-link"), "user");
  by("player-link").onclick = () => go(state.profile ? "status" : "settings");
  for (const [id, key, label, fn] of [
    ["gear", "settings", t("Open settings", "เปิดตั้งค่า"), () => go("settings")],
    [
      "drawer",
      "menu",
      t("Module menu", "เมนูโมดูล"),
      () => {
        drawerOpen = !drawerOpen;
        render();
      },
    ],
  ]) {
    const b = by(id);
    b.replaceChildren();
    icon(b, key);
    b.setAttribute("aria-label", label);
    b.onclick = fn;
  }
  by("drawer").setAttribute("aria-expanded", String(drawerOpen));
  document.querySelector(".nav-cap").textContent = t("MENU", "เมนู");
  const idBox = by("hunter-id");
  idBox.replaceChildren();
  const hunterNow = state.profile
    ? hunterProfile(withBaseline(state, date), date, currentWeight())
    : null;
  crest(idBox, hunterNow?.rank ?? "E");
  const idText = el("div", idBox);
  if (state.profile?.name) el("b", idText, state.profile.name);
  el("small", idText, t("Lifter rank", "แรงก์ลิฟเตอร์"));
  idBox.title = t("Lifter rank", "แรงก์ลิฟเตอร์") + " " + (hunterNow?.rank ?? "—");
  idBox.onclick = () => go("status");
  nav.replaceChildren();
  main.replaceChildren();
  by("dock").replaceChildren();
  const links = (parent, key, label) => {
    const b = btn(parent, "", () => go(key));
    icon(b, key);
    el("span", b, label);
    b.setAttribute("aria-label", t(...titles[key]));
    b.title = t(...titles[key]);
    if (key === page) b.setAttribute("aria-current", "page");
  };
  for (const [k, pair] of Object.entries(titles)) links(nav, k, t(...pair));
  for (const [k, en, th] of [
    ["home", "Home", "หน้าหลัก"],
    ["training", "Train", "ฝึก"],
    ["food", "Food", "อาหาร"],
    ["status", "Stats", "สถิติ"],
  ])
    links(by("dock"), k, t(en, th));
  // More: every other module, in the menu sheet.
  const more = btn(by("dock"), "", () => {
    drawerOpen = !drawerOpen;
    render();
  });
  more.id = "dock-more";
  icon(more, "more");
  el("span", more, t("More", "เพิ่มเติม"));
  more.setAttribute("aria-expanded", String(drawerOpen));
  more.setAttribute("aria-label", t("More modules", "โมดูลอื่น"));
  if (!["home", "training", "food", "status"].includes(page))
    more.setAttribute("aria-current", "page");
  const foot = by("sidebar-foot");
  foot.replaceChildren();
  const fold = btn(
    foot,
    t(collapsed ? "Expand" : "Collapse", collapsed ? "ขยาย" : "ย่อเมนู"),
    () => {
      collapsed = !collapsed;
      render();
    },
  );
  icon(fold, "menu");
  const engine = el("div", foot, "Evolution Engine", "engine-label");
  icon(engine, "recovery");
  const head = el("div", main, undefined, "page-head");
  const group = el("div", head);
  el("h1", group, t(...titles[page]));
  if (["home", "training"].includes(page) && !focusMission) {
    backupReminder();
    missedQuestCard(main);
  }
  if (
    !state.profile &&
    !["settings", "science", "library", "home"].includes(page)
  ) {
    const prompt = box(main, t("Player setup", "ตั้งค่าผู้เล่น"), true);
    msg(
      prompt,
      t("Save a player profile to use this module.", "บันทึกโปรไฟล์เพื่อใช้โมดูลนี้"),
    );
    btn(prompt, t("Set up player", "ตั้งค่าผู้เล่น"), () => go("settings"), true);
    return;
  }
  ({
    home: () => command(uiContext()),
    training,
    food,
    recovery,
    status,
    settings,
    library,
    science,
    transformation: () => renderTransformation(uiContext()),
    progress: () => {
      const first = main.children.length;
      progressView(uiContext());
      // Training history goes first: it is what players look for most.
      if (state.profile)
        main.insertBefore(trainingHistory(main), main.children[first] ?? null);
    },
  })[page]();
}
function recovery() {
  const info = context().r,
    now = onDate("recovery")[0];
  const overview = el("div", main, undefined, "biometrics");
  const gauge = ring(
    overview,
    t("Estimated readiness", "ความพร้อมโดยประมาณ"),
    info.score,
    100,
    "",
  );
  gauge.classList.toggle("danger", info.mode === "stop");
  for (const [label, value] of [
    [t("Sleep", "เวลานอน"), now ? now.sleep + " h" : "—"],
    [t("Energy", "พลังงาน"), now ? now.energy + "/10" : "—"],
    [t("Stress", "ความเครียด"), now ? now.stress + "/10" : "—"],
    [t("Soreness", "ปวดเมื่อย"), now ? now.soreness + "/10" : "—"],
    [
      t("Sleep quality", "คุณภาพการนอน"),
      now?.quality ? now.quality + "/5" : "—",
    ],
  ])
    metric(overview, label, value);
  if (info.mode === "stop") el("p", main, t(...reasons.stop), "danger");
  const trends = box(
    main,
    t("Self-reported sleep history", "ประวัติการนอนที่บันทึกเอง"),
  );
  trend(
    trends,
    state.recovery
      .filter((x) => x.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((x) => [x.date, x.sleep]),
    "h",
    t,
  );

  const old = onDate("recovery")[0] || {},
    g = form(main, t("Daily check-in", "ประเมินวันนี้"), (d) =>
      record("recovery", d, true),
    );
  n(
    g,
    "quality",
    "Sleep quality (1–5, optional)",
    "คุณภาพการนอน (1–5 ไม่บังคับ)",
    old.quality,
    1,
    5,
    true,
  );
  n(g, "sleep", "Sleep (hours)", "เวลานอน (ชม.)", old.sleep, 0, 24);
  for (const [key, en, th] of [
    ["energy", "Energy", "พลังงาน"],
    ["soreness", "Soreness", "ความปวดเมื่อย"],
    ["stress", "Stress", "ความเครียด"],
  ])
    n(g, key, en + " (0–10)", th + " (0–10)", old[key], 0, 10);
  for (const [k, en, th] of [
    ["pain", "Abnormal pain or acute injury", "ปวดผิดปกติหรือบาดเจ็บ"],
    [
      "warning",
      "Warning symptom (e.g. chest pain, fainting, fever, dark urine with severe muscle pain)",
      "มีอาการเตือน เช่น เจ็บหน้าอก เป็นลม ไข้ หรือปวดกล้ามเนื้อรุนแรงร่วมกับปัสสาวะสีเข้ม",
    ],
    ["decline", "Recent performance has declined", "สมรรถนะช่วงนี้ลดลง"],
  ])
    input(g, k, t(en, th), "checkbox", old[k]);
  const { r } = context(),
    p = box(main, t("Recovery decision", "ผลประเมิน"));
  el("p", p, t(...reasons[r.mode]));
  const vitals = el("div", main, undefined, "recovery-columns");
  overview.after(vitals);
  vitals.append(p, trends);
  if (r.score !== null)
    msg(
      p,
      r.score +
        "/100 · " +
        t("Prototype readiness heuristic", "คะแนนประมาณจากกฎต้นแบบ"),
    );
}
function library() {
  const bar = el("div", main, undefined, "filter-strip");
  const q = input(bar, "search", t("Find an exercise", "ค้นหาท่าฝึก"), "search");
  const filter = (key, trans, label) =>
    select(bar, key, label, [
      ["", t("All", "ทั้งหมด")],
      ...Array.from(
        new Map(exercises.map((e) => [e[key], t(e[key], e[trans])])).entries(),
      ),
    ]);
  const muscle = select(bar, "primary", t("Muscle group", "กลุ่มกล้ามเนื้อ"), [
      ["", t("All", "ทั้งหมด")],
      ...Array.from(
        new Map(
          exercises.map((e) => [e.primary, t(e.primaryEn, e.primaryTh)]),
        ).entries(),
      ),
    ]),
    gear = filter("equipment", "equipmentTh", t("Equipment", "อุปกรณ์"));
  msg(
    main,
    t(
      "Start and end positions with the working muscles lit: bright = primary, blue = secondary, dashed = stabiliser. Read the setup and technique cues with each image.",
      "ภาพท่าเริ่มและท่าจบ กล้ามที่เรืองแสงสว่างคือกล้ามหลัก สีน้ำเงินคือกล้ามรอง เส้นประคือกล้ามช่วยพยุง อ่านคำแนะนำการจัดท่าและเทคนิคประกอบทุกท่า",
    ),
  );
  const list = el("div", main, undefined, "exercise-gallery");
  function draw() {
    list.replaceChildren();
    for (const e of exercises.filter(
      (e) =>
        (!muscle.value || muscle.value === e.primary) &&
        (!gear.value || e.equipment === gear.value) &&
        (e.name + " " + e.nameTh).toLowerCase().includes(q.value.toLowerCase()),
    )) {
      const d = el("details", list);
      const summary = el("summary", d);
      exerciseArt(summary, e, t, { compact: true });
      el("small", summary, t(e.primaryEn, e.primaryTh), "kicker");
      el("strong", summary, langName(e));
      el("span", summary, t(e.equipment, e.equipmentTh));
      for (const [title, body] of [
        [t("Setup", "เตรียมท่า"), t(e.setup, e.setupTh)],
        [t("Technique", "เทคนิค"), t(e.execution, e.executionTh)],
        [t("Common errors", "ข้อผิดพลาด"), t(e.errors, e.errorsTh)],
        [t("Safety", "ความปลอดภัย"), t(e.safety, e.safetyTh)],
        [
          t("Secondary muscles", "กล้ามเนื้อรอง"),
          (state.lang === "th" ? e.secondaryTh : e.secondary).join(", ") || "—",
        ],
        [
          t("Alternatives", "ท่าทดแทน"),
          e.substitutions
            .map((id) => langName(exercises.find((x) => x.id === id)))
            .join(", ") ||
            t(e.substitutionsText, e.substitutionsTextTh) ||
            "—",
        ],
      ]) {
        el("h3", d, title);
        el("p", d, body);
      }
      row(
        d,
        e.range.join("–") +
          " " +
          (e.unit === "seconds" ? t("seconds", "วินาที") : t("reps", "ครั้ง")) +
          " · " +
          e.rest +
          " s",
      );
    }
    if (!list.children.length)
      msg(list, t("No matching movements.", "ไม่พบท่าที่ตรงกัน"));
  }
  q.oninput = draw;
  muscle.onchange = gear.onchange = draw;
  draw();
}
let restUntil = 0,
  restTicker;
/** Close today's training quest; an early finish earns half the reward. */
async function finishWorkout(complete) {
  const reward = complete ? QUEST_XP.training : QUEST_XP.training / 2;
  if (
    !(await systemConfirm(
      complete
        ? t("Finish today's workout?", "จบการฝึกวันนี้?")
        : t("Finish early?", "จบก่อนครบแผน?"),
      complete
        ? t(
            "Confirm you trained today. Reward +" + reward + " XP",
            "ยืนยันว่าฝึกวันนี้จริง · รางวัล +" + reward + " XP",
          )
        : t(
            "Some planned sets are not logged. You get half the reward: +" +
              reward +
              " XP",
            "ยังบันทึกเซตไม่ครบตามแผน จะได้รางวัลครึ่งเดียว: +" + reward + " XP",
          ),
    ))
  )
    return;
  const started = workoutStart();
  const minutes = started
    ? Math.min(600, Math.round(workoutMs() / 60000))
    : undefined;
  focusMission = false;
  restUntil = 0;
  setWorkoutStart(null);
  await record(
    "quests",
    {
      kind: "training",
      ...(minutes === undefined ? {} : { minutes }),
      ...(complete ? {} : { partial: true }),
    },
    true,
  );
  // Let the XP ring play first; the report opens once it closes.
  const afterBurst = () =>
    document.querySelector(".xp-burst")
      ? setTimeout(afterBurst, 200)
      : showReport(date, weekEndCheck);
  setTimeout(afterBurst, 100);
}
/** Session report (option C): grade, XP, volume and RIR, records, progress counts,
 * every exercise against last time, and next-time loads. Rebuilt from logged sets. */
/** Plan and readiness for any date. Past dates use that day's check-in and swaps; if the
 * plan cannot be rebuilt (schedule changed since), the logged exercises stand in for it. */
function planFor(d) {
  if (d === date) return context();
  const r = onDate("sets", d).some((s) => s.pain)
    ? { mode: "stop", score: null }
    : readiness(onDate("recovery", d)[0], state.recovery);
  const plan = session(
    d,
    state.profile.minutes,
    r,
    exercises,
    weekOfDate(state, d),
    standingSwaps(state, d),
    state.phase?.level || 0,
    activeProject(state).ref,
    deloadActive(state.deload, d),
  );
  const work = onDate("sets", d).filter(
    (s) => !s.warmup && s.technique && !s.pain,
  );
  if (!plan.items.length && work.length) {
    // Sets logged off-schedule (e.g. on a recovery day): an "extra session".
    plan.extra = true;
    const ids = [...new Set(work.map((s) => s.exercise))];
    plan.items = ids.map((id) => ({
      id,
      base: id,
      count: work.filter((s) => s.exercise === id).length,
      rir: 3,
    }));
  }
  return { r, plan };
}
/** Report for a date with logged training, or null. */
/** Session reports are pure functions of the records: cached until the state changes. */
let reportCache = { of: null, date: "", map: new Map() };
function reportFor(d) {
  if (reportCache.of !== state || reportCache.date !== date)
    reportCache = { of: state, date, map: new Map() };
  // Today's plan can depend on choices not stored yet (context()), so it is never cached.
  if (d === date) return buildReport(d);
  if (!reportCache.map.has(d)) reportCache.map.set(d, buildReport(d));
  return reportCache.map.get(d);
}
function buildReport(d) {
  const { r, plan } = planFor(d);
  const quest = onDate("quests", d).find((q) => q.kind === "training");
  if (!plan.items.length || (!quest && !onDate("sets", d).length)) return null;
  return {
    plan,
    quest,
    rep: sessionReport({
      date: d,
      plan,
      sets: state.sets,
      library: exercises,
      bodyweight: currentWeight(),
      level: state.profile.level,
      readiness: r,
      increment: state.profile.increment,
      minutes: quest?.minutes,
      deload: plan.deload,
    }),
  };
}
const sessionName = (plan) =>
  plan.extra ? t("Extra session", "ฝึกนอกตาราง") : t(...days[plan.day]);
const dayLabel = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString(
    state.lang === "th" ? "th-TH" : "en-GB",
    { weekday: "short", day: "numeric", month: "short" },
  );
function showReport(d = date, onClose = () => {}) {
  const found = reportFor(typeof d === "string" ? d : date);
  if (!found) return;
  const { plan, quest, rep } = found;
  d = rep.date;
  const name = (id) => langName(exercises.find((e) => e.id === id));
  const pct = (x) => (x >= 0 ? "+" : "") + Math.round(x * 1000) / 10 + " %";
  const back = el("div", document.body, undefined, "sys-modal");
  const win = el("div", back, undefined, "sys-window report-window");
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-modal", "true");
  win.setAttribute("aria-labelledby", "report-title");
  el("small", win, "SYSTEM", "sys-tag");
  const top = el("div", win, undefined, "report-top");
  const head = el("div", top);
  const h = el(
    "h2",
    head,
    (quest ? "[ QUEST CLEAR ] " : "[ SESSION ] ") + sessionName(plan),
  );
  if (d !== date) el("small", head, dayLabel(d), "kicker");
  h.id = "report-title";
  const xp = quest
    ? (quest.partial ? QUEST_XP.training / 2 : QUEST_XP.training) +
      (questStreak().bonus[d] || 0)
    : 0;
  el(
    "p",
    head,
    (xp ? "+" + xp + " XP" : t("Not finished", "ยังไม่กดจบ")) +
      (rep.minutes ? " · " + rep.minutes + " min" : "") +
      " · " +
      rep.done +
      "/" +
      rep.planned +
      " " +
      t("sets", "เซต"),
    "muted",
  );
  const g = el("strong", top, rep.grade, "report-grade grade-" + rep.grade);
  g.setAttribute("aria-label", t("Grade ", "เกรด ") + rep.grade);
  const level = state.profile.level ?? "beginner";
  const pace = Math.round((WEEKLY_GAIN[level] ?? 0.025) * 1000) / 10;
  el(
    "p",
    win,
    rep.deload
      ? t(
          "Light week: no grade. Easier sessions help you recover for the next block.",
          "สัปดาห์เบา: ไม่คิดเกรด เซสชันเบาช่วยให้ฟื้นตัวก่อนช่วงถัดไป",
        )
      : rep.baseline
        ? t(
            "First time with these exercises: today is your starting point.",
            "ครั้งแรกของท่าชุดนี้ วันนี้คือจุดเริ่มต้น",
          )
        : {
            S: t(
              "Much faster than planned for your training age.",
              "พัฒนาเร็วกว่าที่ควรสำหรับระดับคุณมาก",
            ),
            A: t("On pace or better.", "พัฒนาตามแผนหรือดีกว่า"),
            B: t(
              "Completed, but most lifts held steady.",
              "ทำครบ แต่ส่วนใหญ่ยังเท่าเดิม",
            ),
            C: t(
              "Incomplete, or several lifts dropped.",
              "ยังไม่ครบ หรือหลายท่าลดลง",
            ),
          }[rep.grade] +
          " " +
          t(
            "Expected pace: about +" + pace + " % estimated 1RM per week.",
            "เป้าปกติ: 1RM ประมาณ +" + pace + " % ต่อสัปดาห์",
          ),
    "report-note",
  );
  const tiles = el("div", win, undefined, "report-tiles");
  const tile = (label, value, sub, cls = "") => {
    const d = el("div", tiles);
    el("small", d, label);
    el("b", d, value);
    if (sub) el("span", d, sub, cls);
  };
  tile(
    t("Volume", "ปริมาณรวม"),
    rep.volume.toLocaleString() + " kg",
    rep.volumeChange === null
      ? t("first time", "ครั้งแรก")
      : pct(rep.volumeChange) + " " + t("vs last", "จากครั้งก่อน"),
    rep.volumeChange === null ? "" : rep.volumeChange >= 0 ? "up" : "down",
  );
  tile(
    t("Average RIR", "RIR เฉลี่ย"),
    rep.avgRir === null ? "—" : String(Math.round(rep.avgRir * 10) / 10),
    t("target ", "เป้า ") +
      rep.targetRir +
      " · " +
      {
        on: t("on plan ✓", "ตามแผน ✓"),
        harder: t("harder than plan", "หนักกว่าแผน"),
        easy: t("lighter than plan ⚠", "เบากว่าแผน ⚠"),
        failure:
          rep.failureSets +
          t(" sets to failure on big lifts ⚠", " เซตจนหมดแรงในท่าใหญ่ ⚠"),
      }[rep.rir],
    rep.rirOk ? "" : "down",
  );
  for (const p of rep.prs)
    el(
      "p",
      win,
      "★ " +
        t("New record: ", "สถิติใหม่: ") +
        name(p.id) +
        " " +
        p.best.load +
        " kg × " +
        p.best.reps,
      "report-pr",
    );
  const counts = el("div", win, undefined, "report-counts");
  for (const [k, en, th] of [
    ["up", "Improved", "ดีขึ้น"],
    ["same", "Held", "เท่าเดิม"],
    ["down", "Dropped", "ลดลง"],
    ["new", "New", "ท่าใหม่"],
  ]) {
    if (!rep.counts[k]) continue;
    const row2 = el("div", counts, undefined, "report-row");
    el("span", row2, t(en, th));
    el("b", row2, rep.counts[k] + " " + t("exercises", "ท่า"), k);
  }
  const list = el("details", win, undefined, "report-list");
  el("summary", list, t("Every exercise", "ดูทุกท่า"));
  for (const i of rep.items) {
    const row2 = el("div", list, undefined, "report-row");
    el("span", row2, name(i.id));
    el(
      "b",
      row2,
      (i.best.e1rm ? i.best.load + " × " + i.best.reps : "—") +
        (i.change === null ? "" : " · " + pct(i.change)),
      i.status === "fast" || i.status === "met"
        ? "up"
        : i.status === "down"
          ? "down"
          : "same",
    );
  }
  const raise = rep.items.filter((i) => i.next.action === "increase");
  const lower = rep.items.filter((i) => i.next.action === "decrease");
  if (lower.length)
    el(
      "p",
      win,
      t(
        "Too heavy for the rep range. Next time: ",
        "หนักเกินช่วงครั้ง ครั้งหน้าลดเป็น: ",
      ) + lower.map((i) => name(i.id) + " " + i.next.load + " kg").join(" · "),
      "report-next down",
    );
  el(
    "p",
    win,
    t("Next time: ", "ครั้งหน้า: ") +
      (raise.length
        ? raise.map((i) => name(i.id) + " " + i.next.load + " kg").join(" · ")
        : t(
            "keep the loads and aim for more reps.",
            "ใช้น้ำหนักเดิม แล้วพยายามเพิ่มจำนวนครั้ง",
          )),
    "report-next",
  );
  const close = el("button", win, t("Close", "ปิด"), "primary");
  close.type = "button";
  const done = () => {
    back.remove();
    document.removeEventListener("keydown", key);
    onClose();
  };
  const key = (e) => {
    if (e.key === "Escape") done();
  };
  document.addEventListener("keydown", key);
  close.onclick = done;
  back.onclick = (e) => {
    if (e.target === back) done();
  };
  close.focus();
}
/** Weekly summary (option B with A details): rebuilt from the week's session reports. */
const WEEK_KEY = "self-leveling-week-seen";
const isTrainingMode = (m) => m !== "rest" && m !== "recovery";
/** Weekly summaries are rebuilt from the records; cached until the state changes (every
 * save replaces the state object), so the history page does not recompute each week. */
let weekCache = { of: null, map: new Map() };
function weekSummary(start) {
  if (weekCache.of !== state || weekCache.date !== date)
    weekCache = { of: state, date, map: new Map() };
  // The current week includes today, whose report is not cached either.
  if (start === weekStart(date)) return buildWeek(start);
  if (!weekCache.map.has(start)) weekCache.map.set(start, buildWeek(start));
  return weekCache.map.get(start);
}
function buildWeek(start) {
  const daysOf = (s) => Array.from({ length: 7 }, (_, i) => shiftDay(s, i));
  const trained = (d) => onDate("quests", d).some((q) => q.kind === "training");
  const sessionsOf = (s) =>
    daysOf(s)
      .filter((d) => d <= date && trained(d))
      .map((d) => reportFor(d)?.rep)
      .filter(Boolean);
  const isLight = (s) => daysOf(s).some((d) => deloadActive(state.deload, d));
  const sessions = sessionsOf(start);
  if (!sessions.length) return null;
  // Compare with the latest earlier week that had training and was not a light week.
  let prevStart = null;
  let prevSessions = [];
  for (let k = 1; k <= 4 && !prevStart; k++) {
    const s = shiftDay(start, -7 * k);
    const list = isLight(s) ? [] : sessionsOf(s);
    if (list.length) [prevStart, prevSessions] = [s, list];
  }
  const week = weekOfDate(state, start);
  // Planned training days the check-in turned into rest days (the app said not to train).
  const excused = daysOf(start).filter((d, i) => {
    if (d > date || trained(d) || !isTrainingMode(week[i])) return false;
    const check = onDate("recovery", d)[0];
    return (
      Boolean(check) &&
      !["ready", "reduce"].includes(readiness(check, state.recovery).mode)
    );
  }).length;
  const d = state.deload;
  return weeklyReport({
    start,
    week,
    sessions,
    prevSessions,
    prevStart: prevStart ?? undefined,
    skipDates: d?.start
      ? Array.from({ length: daysBetween(d.end, d.start) + 1 }, (_, i) =>
          shiftDay(d.start, i),
        )
      : [],
    excused,
    deload: isLight(start),
    sets: state.sets,
    library: exercises,
    bodyweight: currentWeight(),
    xp: xp(start, shiftDay(start, 6)).xp,
  });
}
function markWeekSeen(start) {
  try {
    if ((localStorage.getItem(WEEK_KEY) || "") < start)
      localStorage.setItem(WEEK_KEY, start);
  } catch {
    /* Storage can be unavailable; the summary simply shows again. */
  }
}
/** After a finished session: open the weekly summary when no training day is left this week. */
function weekEndCheck() {
  const week = weekOfDate(state, date);
  const idx = (new Date(date + "T12:00:00").getDay() + 6) % 7;
  if (week.slice(idx + 1).some(isTrainingMode)) return;
  showWeekly(weekStart(date));
}
/** On opening the app in a new week: last week's summary, once, if it was never shown. */
function pendingWeekly() {
  const prev = shiftDay(weekStart(date), -7);
  let seen = "";
  try {
    seen = localStorage.getItem(WEEK_KEY) || "";
  } catch {
    return;
  }
  if (seen >= prev || !weekSummary(prev)) return;
  showWeekly(prev);
}
function showWeekly(start) {
  const w = weekSummary(start);
  if (!w) return;
  markWeekSeen(start);
  const name = (id) => langName(exercises.find((e) => e.id === id));
  const muscleName = (m) => {
    const e = exercises.find((x) => x.primary === m);
    return e ? (state.lang === "th" ? e.primaryTh : e.primaryEn) : m;
  };
  const pct = (x) => (x >= 0 ? "+" : "") + Math.round(x * 1000) / 10 + " %";
  const first = state.quests
    .filter((q) => q.kind === "training")
    .reduce((a, q) => (q.date < a ? q.date : a), start);
  const number = Math.round(daysBetween(start, weekStart(first)) / 7) + 1;
  const range = dayLabel(w.start) + " – " + dayLabel(w.end);
  const back = el("div", document.body, undefined, "sys-modal");
  const win = el(
    "div",
    back,
    undefined,
    "sys-window report-window week-window",
  );
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-modal", "true");
  win.setAttribute("aria-labelledby", "week-title");
  el(
    "small",
    win,
    "SYSTEM · " + t("WEEKLY REPORT", "สรุปประจำสัปดาห์"),
    "sys-tag",
  );
  const h = el(
    "h2",
    win,
    "⚔️ WEEK " +
      number +
      (w.deload ? " · LIGHT WEEK" : w.cleared ? " CLEARED" : " REPORT"),
    "week-title" + (w.cleared ? " cleared" : ""),
  );
  h.id = "week-title";
  el("small", win, range, "kicker");
  const stars = el(
    "p",
    win,
    "★".repeat(w.stars) + "☆".repeat(Math.max(0, w.plannedDays - w.stars)),
    "week-stars",
  );
  stars.setAttribute(
    "aria-label",
    w.doneDays + "/" + w.plannedDays + t(" days", " วัน"),
  );
  el(
    "p",
    win,
    w.doneDays +
      "/" +
      w.plannedDays +
      t(" training days", " วันฝึก") +
      (w.excused
        ? t(
            " · " + w.excused + " rest day(s) set by your check-in",
            " · พัก " + w.excused + " วันตามผลเช็กความพร้อม",
          )
        : "") +
      (w.cleared ? " ✓" : ""),
    "muted",
  );
  const tiles = el("div", win, undefined, "report-tiles");
  const tile = (label, value, sub, cls = "") => {
    const d = el("div", tiles);
    el("small", d, label);
    el("b", d, value);
    if (sub) el("span", d, sub, cls);
  };
  tile("EXP", "+" + w.xp, t("this week", "สัปดาห์นี้"));
  tile(
    t("Volume", "ปริมาณรวม"),
    w.volume.toLocaleString() + " kg",
    w.deload
      ? t("light week, as planned", "สัปดาห์เบาตามแผน")
      : w.volumeChange === null
        ? number === 1
          ? t("first week", "สัปดาห์แรก")
          : t("no earlier week to compare", "ไม่มีสัปดาห์ก่อนหน้าให้เทียบ")
        : pct(w.volumeChange) +
          " " +
          (w.prevStart === shiftDay(w.start, -7)
            ? t("vs last week", "จากสัปดาห์ก่อน")
            : t("vs week of ", "เทียบสัปดาห์ ") + dayLabel(w.prevStart)),
    w.deload || w.volumeChange === null
      ? ""
      : w.volumeChange >= 0
        ? "up"
        : "down",
  );
  if (w.boss)
    el(
      "p",
      win,
      "👑 Boss lift: " +
        name(w.boss.id) +
        " " +
        w.boss.best.load +
        " kg × " +
        w.boss.best.reps +
        " (1RM " +
        pct(w.boss.change) +
        ")",
      "week-boss",
    );
  // Biggest records first; three up front, the rest under the details.
  const prs = [...w.prs].sort(
    (a, b) => (b.change ?? 0) - (a.change ?? 0) || b.best.e1rm - a.best.e1rm,
  );
  const prLine = (parent, p) =>
    el(
      "p",
      parent,
      "★ " +
        t("New record: ", "สถิติใหม่: ") +
        name(p.id) +
        " " +
        p.best.load +
        " kg × " +
        p.best.reps,
      "report-pr",
    );
  for (const p of prs.slice(0, 3)) prLine(win, p);
  if (prs.length > 3)
    el(
      "p",
      win,
      "+" +
        (prs.length - 3) +
        t(" more records in details", " สถิติ ดูในรายละเอียด"),
      "muted",
    );
  el(
    "p",
    win,
    w.weak.length
      ? t("Weak point: ", "จุดอ่อน: ") +
          w.weak
            .map(
              (m) =>
                muscleName(m.muscle) +
                " " +
                t("missed ", "ขาด ") +
                (m.planned - m.done) +
                t(" sets", " เซต"),
            )
            .join(" · ")
      : t("Every planned set done ✓", "ทำเซตครบทุกกล้ามตามแผน ✓"),
    w.weak.length ? "report-next down" : "report-next up",
  );
  // Details (option A): sessions, every exercise and sets per muscle.
  const more = el("details", win, undefined, "report-list");
  el("summary", more, t("See details", "ดูรายละเอียด"));
  const chips = el("div", more, undefined, "week-grades");
  for (const g of w.grades) {
    const c = el("button", chips, undefined, "week-grade grade-" + g.grade);
    c.type = "button";
    el("b", c, g.grade);
    el("span", c, dayLabel(g.date));
    c.onclick = () => showReport(g.date);
  }
  if (prs.length > 3) {
    el("h3", more, t("All records", "สถิติใหม่ทั้งหมด"));
    for (const p of prs.slice(3)) prLine(more, p);
  }
  el("h3", more, t("Exercises vs last week", "แต่ละท่าเทียบสัปดาห์ก่อน"));
  for (const e of w.exercises) {
    const r = el("div", more, undefined, "report-row");
    el("span", r, name(e.id));
    el(
      "b",
      r,
      e.best.load +
        " × " +
        e.best.reps +
        (e.status === "light"
          ? " · " + t("light", "เบา")
          : e.change === null
            ? " · " + t("new", "ใหม่")
            : " · " +
              { up: "↑", down: "↓", same: "=" }[e.status] +
              " " +
              pct(e.change)),
      e.status === "new" || e.status === "light" ? "same" : e.status,
    );
  }
  el("h3", more, t("Sets per muscle", "เซตต่อกล้ามเนื้อ"));
  for (const m of w.muscles) {
    const r = el("div", more, undefined, "report-row week-muscle");
    el("span", r, muscleName(m.muscle));
    const bar = el("i", r, undefined, "week-bar");
    const fill = el("i", bar);
    fill.style.width =
      Math.round((m.done / Math.max(1, m.planned)) * 100) + "%";
    el(
      "b",
      r,
      m.done + "/" + m.planned + (m.done >= m.planned ? " ✓" : " ⚠"),
      m.done >= m.planned ? "up" : "down",
    );
  }
  el(
    "p",
    win,
    t("Next week: ", "สัปดาห์หน้า: ") +
      (w.deload
        ? t(
            "back to normal sets with the same loads.",
            "กลับมาฝึกจำนวนเซตปกติ ใช้น้ำหนักเดิม",
          )
        : !w.cleared
          ? t(
              "aim for all " + w.plannedDays + " training days.",
              "พยายามฝึกให้ครบ " + w.plannedDays + " วัน",
            )
          : w.weak.length
            ? t(
                "finish every set for the weak point.",
                "ทำเซตให้ครบในกล้ามที่ยังขาด",
              )
            : t(
                "keep going and follow the loads the app suggests.",
                "ทำต่อแบบนี้ และเพิ่มน้ำหนักตามที่แอปแนะนำ",
              )),
    "report-note",
  );
  const close = el("button", win, t("Close", "ปิด"), "primary");
  close.type = "button";
  const done = () => {
    back.remove();
    document.removeEventListener("keydown", key);
  };
  const key = (e) => {
    if (e.key === "Escape") done();
  };
  document.addEventListener("keydown", key);
  close.onclick = done;
  back.onclick = (e) => {
    if (e.target === back) done();
  };
  close.focus();
}
function endEarlyButton(p) {
  const b = btn(
    p,
    t("End workout early", "จบการฝึกก่อนครบ") +
      " · +" +
      QUEST_XP.training / 2 +
      " XP",
    () => finishWorkout(false),
  );
  b.classList.add("end-early");
  return b;
}
/** Guided session: one exercise at a time — log the set, rest, next set, next exercise, finish. */
function focusWorkout(plan, active, finished) {
  const allDone = plan.items.every((i) => finished(i) >= i.count);
  const card = box(main, "", true);
  card.id = "workout-card";
  card.classList.add("workout-card");
  if (allDone) {
    card.querySelector("h2, h3")?.remove();
    el("h2", card, t("All sets complete", "ทำครบทุกเซตแล้ว"));
    msg(
      card,
      t(
        "Every planned working set is logged. Finish to claim the reward.",
        "บันทึกเซตจริงครบตามแผนแล้ว กดจบการฝึกเพื่อรับรางวัล",
      ),
    );
    btn(
      card,
      t("Finish workout", "จบการฝึก") + " · +" + QUEST_XP.training + " XP",
      () => finishWorkout(true),
      true,
    ).classList.add("finish-workout");
    return;
  }
  const viewed = plan.items.find((i) => i.base === focusView) ?? active;
  focusStrip(card, plan, active, viewed, finished);
  if (viewed !== active) {
    focusPreview(card, plan, viewed, finished);
    return;
  }
  const idx = plan.items.indexOf(active);
  const e = exercises.find((x) => x.id === active.id);
  const done = finished(active);
  const head = card.querySelector("h2, h3");
  if (head)
    head.textContent =
      t("Exercise", "ท่าที่") +
      " " +
      (idx + 1) +
      "/" +
      plan.items.length +
      " · " +
      langName(e);
  el(
    "p",
    card,
    t("Set", "เซต") +
      " " +
      Math.min(done + 1, active.count) +
      " / " +
      active.count +
      " · " +
      itemRange(active, e).join("–") +
      " " +
      t("reps", "ครั้ง") +
      " · RIR " +
      active.rir,
    "set-target",
  );
  swapButton(card, plan, active);
  if (done === 0 && warmupItems(plan, exercises).has(active.base))
    warmupChecklist(card, active, e);
  exerciseArt(card, e, t, { autoplay: true });
  const ids = itemSetIds(plan, active, exercises);
  const todays = onDate("sets").filter((s) => ids.has(s.exercise));
  const before = state.sets
    .filter((s) => s.exercise === e.id && s.date < date && !s.warmup)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (restUntil > Date.now()) {
    const rest = el("div", card, undefined, "rest-phase");
    el("small", rest, t("Rest", "พัก"));
    const out = el("strong", rest, "");
    out.setAttribute("role", "timer");
    const tick = () => {
      const left = restUntil - Date.now();
      if (left <= 0) {
        clearInterval(restTicker);
        restUntil = 0;
        navigator.vibrate?.(200);
        restBeep();
        render();
        return;
      }
      out.textContent = elapsed(left);
    };
    tick();
    restTicker = setInterval(tick, 250);
    btn(
      rest,
      t("Skip rest", "ข้ามการพัก"),
      () => {
        restUntil = 0;
        render();
      },
      true,
    );
    msg(
      rest,
      t("Next", "ถัดไป") +
        " · " +
        t("set", "เซต") +
        " " +
        Math.min(done + 1, active.count) +
        "/" +
        active.count,
    );
  } else {
    const lastLoad = todays.at(-1)?.load ?? before[0]?.load;
    const g = form(
      card,
      t("Log this set", "บันทึกเซตนี้"),
      async (d) => {
        unlockAudio();
        const counts = !d.warmup && !d.pain && d.technique;
        const finishesPlan =
          counts &&
          done + 1 >= active.count &&
          plan.items.every((i) => i === active || finished(i) >= i.count);
        restUntil =
          counts && !finishesPlan && !d.pain ? Date.now() + e.rest * 1000 : 0;
        focusView = null;
        await record("sets", { ...d, exercise: e.id });
      },
      t("Save set", "บันทึกเซต"),
    );
    const load = n(
      g,
      "load",
      "Load (kg)",
      "น้ำหนัก (กก.)",
      lastLoad ?? "",
      0,
      1000,
    );
    if (bodyweightIds.has(e.id))
      msg(
        g,
        t(
          "Added weight only (0 = bodyweight).",
          "ใส่เฉพาะน้ำหนักถ่วงเพิ่ม (0 = น้ำหนักตัว)",
        ),
      );
    load.inputMode = "decimal";
    const reps = n(g, "reps", "Reps", "จำนวนครั้ง", "", 1, 100);
    reps.step = 1;
    const rirInput = n(
      g,
      "rir",
      "Reps left in the tank (RIR)",
      "ยังทำต่อได้อีกกี่ครั้ง (RIR)",
      active.rir,
      0,
      10,
    );
    // One tap fills the fields from the previous set of this exercise; Save still confirms.
    const lastSet = todays.filter((s) => !s.warmup).at(-1);
    if (lastSet) {
      const same = btn(
        g,
        "↻ " +
          t("Same as last set", "เหมือนเซตที่แล้ว") +
          " · " +
          t(...loadText(lastSet.exercise, lastSet.load)) +
          " × " +
          lastSet.reps,
        () => {
          load.value = String(lastSet.load);
          reps.value = String(lastSet.reps);
          if (Number.isFinite(lastSet.rir))
            rirInput.value = String(lastSet.rir);
          reps.focus();
        },
      );
      same.classList.add("same-set");
      g.insertBefore(same, load.closest("label"));
    }
    const more = el("details", g);
    el("summary", more, t("Warm-up, pain or technique", "วอร์มอัป ปวด หรือท่าไม่ดี"));
    for (const [k, en, th] of [
      ["technique", "Technique satisfactory", "เทคนิคดี"],
      ["pain", "Abnormal pain", "ปวดผิดปกติ"],
      ["warmup", "Warm-up set", "เซตวอร์มอัป"],
    ])
      input(more, k, t(en, th), "checkbox", k === "technique");
  }
  if (todays.length)
    msg(
      card,
      t("Today", "วันนี้") +
        " · " +
        todays
          .map((s) => t(...loadText(s.exercise, s.load)) + " × " + s.reps)
          .join(" · "),
    );
  msg(card, state.lang === "th" ? e.executionTh : e.execution);
  if (onDate("sets").some((s) => !s.warmup)) endEarlyButton(card);
}
/** Focus mode: numbered strip of today's exercises (✓ = done). Tap a number, or swipe the
 * card left/right, to preview any exercise without leaving the workout. */
function focusStrip(card, plan, active, viewed, finished) {
  const strip = el("div", card, undefined, "focus-strip");
  strip.setAttribute("role", "tablist");
  strip.setAttribute("aria-label", t("Today's exercises", "ท่าของวันนี้"));
  for (const [n, item] of plan.items.entries()) {
    const x = exercises.find((e) => e.id === item.id);
    const done = finished(item) >= item.count;
    const b = el(
      "button",
      strip,
      (done ? "✓ " : "") +
        (n + 1) +
        (item === viewed || item === active ? " " + langName(x) : ""),
    );
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(item === viewed));
    b.setAttribute(
      "aria-label",
      n +
        1 +
        " " +
        langName(x) +
        (done ? " · " + t("done", "เล่นแล้ว") : "") +
        (item === active ? " · " + t("now", "กำลังเล่น") : ""),
    );
    b.classList.toggle("done", done);
    b.classList.toggle("now", item === active);
    b.classList.toggle("viewing", item === viewed);
    b.onclick = () => {
      focusView = item === active ? null : item.base;
      render();
    };
  }
  strip.querySelector('[aria-selected="true"]')?.scrollIntoView({
    block: "nearest",
    inline: "center",
  });
  let x0 = 0,
    y0 = 0;
  card.addEventListener(
    "touchstart",
    (e) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    },
    { passive: true },
  );
  card.addEventListener("touchend", (e) => {
    const target = /** @type {Element} */ (e.target);
    if (target.closest("input, select, textarea, .exercise-art")) return;
    const dx = e.changedTouches[0].clientX - x0,
      dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = plan.items.indexOf(viewed) + (dx < 0 ? 1 : -1);
    const next = plan.items[i];
    if (!next) return;
    focusView = next === active ? null : next.base;
    render();
  });
}
/** Focus mode preview of another exercise: plan, art, swap, and "do this one now". */
function focusPreview(card, plan, item, finished) {
  const e = exercises.find((x) => x.id === item.id);
  const done = finished(item);
  const head = card.querySelector("h2, h3");
  if (head)
    head.textContent =
      t("Exercise", "ท่าที่") +
      " " +
      (plan.items.indexOf(item) + 1) +
      "/" +
      plan.items.length +
      " · " +
      langName(e);
  el(
    "p",
    card,
    (done >= item.count
      ? t("Done", "เล่นแล้ว")
      : done
        ? t("Started", "เล่นไปแล้ว") + " " + done + "/" + item.count
        : t("Preview", "ดูล่วงหน้า")) +
      " · " +
      item.count +
      " × " +
      itemRange(item, e).join("–") +
      " " +
      t("reps", "ครั้ง") +
      " · RIR " +
      item.rir +
      " · " +
      t("rest", "พัก") +
      " " +
      e.rest +
      " s",
    "set-target",
  );
  msg(
    card,
    t(e.primaryEn, e.primaryTh) + " · " + t(e.equipment, e.equipmentTh),
  );
  const row2 = el("div", card, undefined, "focus-actions");
  if (done < item.count)
    btn(
      row2,
      t("Do this one now", "เล่นท่านี้ก่อน"),
      () => {
        focusPick = { date, base: item.base };
        try {
          localStorage.setItem(PICK_KEY, JSON.stringify(focusPick));
        } catch {
          /* ignore */
        }
        focusView = null;
        restUntil = 0;
        render();
      },
      true,
    );
  swapButton(row2, plan, item);
  btn(row2, t("Back to current", "กลับท่าปัจจุบัน"), () => {
    focusView = null;
    render();
  });
  exerciseArt(card, e, t);
}
const WARMUP_KEY = "self-leveling-warmup";
/** Warm-up checklist (option A) before the first working set of the first exercise for
 * each muscle. Ticks are remembered for the day; warm-ups are not counted as sets. */
function warmupChecklist(card, item, e) {
  const last = state.sets
    .filter((s) => s.exercise === e.id && s.date < date && !s.warmup)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const steps = bodyweightIds.has(e.id)
    ? [t("1 set × 5 without added weight", "1 เซต × 5 ครั้ง ไม่ถ่วงน้ำหนัก")]
    : warmupSets(last?.load, e, state.profile.increment).map(
        (w) => w.load + " kg × " + w.reps,
      );
  if (!steps.length)
    steps.push(
      t(
        "Light weight × 8–10 to learn the movement, then build up",
        "น้ำหนักเบา × 8–10 ครั้ง เพื่อลองท่า แล้วค่อยเพิ่ม",
      ),
    );
  let saved = { date: "", done: {} };
  try {
    saved = JSON.parse(localStorage.getItem(WARMUP_KEY) || "null") ?? saved;
  } catch {
    /* ignore */
  }
  if (saved.date !== date) saved = { date, done: {} };
  const ticks = new Set(saved.done[item.base] ?? []);
  const box2 = el("div", card, undefined, "warmup");
  el(
    "small",
    box2,
    t("Warm up first (not counted as sets)", "วอร์มอัปก่อน (ไม่นับเป็นเซต)"),
  );
  for (const [i, text] of steps.entries()) {
    const row2 = el("label", box2, undefined, "warmup-step");
    el("span", row2, i + 1 + " · " + text);
    const c = el("input", row2);
    c.type = "checkbox";
    c.checked = ticks.has(i);
    c.setAttribute("aria-label", t("Warm-up done: ", "วอร์มอัปเสร็จ: ") + text);
    c.onchange = () => {
      if (c.checked) ticks.add(i);
      else ticks.delete(i);
      saved.done[item.base] = [...ticks];
      row2.classList.toggle("done", c.checked);
      try {
        localStorage.setItem(WARMUP_KEY, JSON.stringify(saved));
      } catch {
        /* ignore */
      }
    };
    row2.classList.toggle("done", c.checked);
  }
}
/** "Swap machine": exercises that train the same muscles; today only, or every such day. */
function swapButton(parent, plan, item) {
  const base = exercises.find((x) => x.id === item.base);
  const options = [
    base,
    ...base.substitutions.map((id) => exercises.find((x) => x.id === id)),
  ].filter(
    (x) =>
      x &&
      x.unit === "reps" &&
      x.id !== item.id &&
      !plan.items.some((o) => o !== item && o.id === x.id),
  );
  if (!options.length) return;
  const b = btn(parent, "⇄ " + t("Swap machine", "เปลี่ยนเครื่อง"), () =>
    swapPicker(plan, item, options),
  );
  b.classList.add("swap-btn");
}
function swapPicker(plan, item, options) {
  const current = exercises.find((x) => x.id === item.id);
  const back = el("div", document.body, undefined, "sys-modal");
  const win = el("div", back, undefined, "sys-window swap-window");
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-modal", "true");
  el("small", win, "SYSTEM", "sys-tag");
  const h = el("h2", win, t("Instead of ", "แทน ") + langName(current));
  h.id = "swap-title";
  win.setAttribute("aria-labelledby", "swap-title");
  el(
    "p",
    win,
    t("Same muscles: ", "ได้กล้ามเหมือนกัน: ") +
      t(current.primaryEn, current.primaryTh) +
      (current.secondaryEn
        ? ", " + t(current.secondaryEn, current.secondaryTh)
        : ""
      ).replace(/,\s*/g, ", ") +
      ". " +
      t("Sets already logged still count.", "เซตที่เล่นไปแล้วยังนับต่อ"),
    "muted",
  );
  const close = () => {
    back.remove();
    document.removeEventListener("keydown", key);
  };
  const key = (e) => {
    if (e.key === "Escape") close();
  };
  document.addEventListener("keydown", key);
  back.onclick = (e) => {
    if (e.target === back) close();
  };
  const day = weekOfDate(state, date)[
    (new Date(date + "T12:00:00").getDay() + 6) % 7
  ];
  const list = el("div", win, undefined, "swap-list");
  const always = input(
    win,
    "swap-always",
    t("Use it every ", "ใช้ท่านี้ทุกวัน") + t(...days[day]) + t(" day", ""),
    "checkbox",
  );
  for (const [n, x] of options.entries()) {
    const o = el("button", list, undefined, "swap-option");
    o.type = "button";
    el("b", o, n + 1 + " · " + langName(x));
    el("span", o, t(x.equipment, x.equipmentTh));
    o.onclick = async () => {
      const keep = /** @type {HTMLInputElement} */ (always).checked;
      close();
      focusView = null;
      await save((s) => {
        s.swaps ??= {};
        s.swaps[date] ??= {};
        s.swaps[date][item.base] = x.id;
        if (keep) {
          s.programSwaps ??= {};
          s.programSwaps[day] ??= {};
          if (x.id === item.base) delete s.programSwaps[day][item.base];
          else s.programSwaps[day][item.base] = x.id;
        }
      }).catch((e) => {
        notice.textContent = e.message;
      });
    };
  }
  /** @type {HTMLElement | null} */ (list.querySelector("button"))?.focus();
}
function training() {
  const { r, plan } = context();
  // Pre-workout screen (design: "Pull Day"): figure, muscles, exercise list, start.
  const dayView =
    !focusMission && plan.items.length
      ? el("section", main, undefined, "day-view")
      : null;
  if (dayView) main.querySelector(".page-head")?.classList.add("quiet");
  const b = box(
    main,
    t("Main quest", "เควสหลัก") + " · " + t(...days[plan.day]),
    true,
  );
  if (focusMission && (!plan.items.length || onDate("quests").length)) {
    focusMission = false;
    document.body.classList.remove("focused");
  }
  b.classList.add("mission-banner");
  /** @type {[string, () => void] | null} */
  let dayStart = null;
  lightWeek(b);
  el("small", b, t(...phaseNames[state.phase?.level ?? 0]), "kicker");
  el("p", b, t(...reasons[r.mode]), r.mode === "stop" ? "danger" : "");
  const questKind = trainingDays.includes(plan.day) ? "training" : "recovery";
  const doneToday = onDate("quests")[0];
  const run = questStreak();
  const reward = el("div", b, undefined, "quest-reward");
  el(
    "span",
    reward,
    t("Reward", "รางวัล") +
      " +" +
      QUEST_XP[questKind] +
      " XP" +
      (doneToday
        ? run.bonus[date]
          ? " · " + t("streak bonus", "โบนัสสตรีค") + " +" + run.bonus[date]
          : ""
        : run.current
          ? " · " +
            t("streak bonus", "โบนัสสตรีค") +
            " +" +
            Math.min(50, 10 * run.current)
          : ""),
  );
  const flame = el("span", reward, undefined, "streak-chip");
  if (run.current) flame.classList.add("lit");
  icon(flame, "flame");
  el(
    "span",
    flame,
    t("Streak", "สตรีค") +
      " " +
      run.current +
      " " +
      t(run.current === 1 ? "day" : "days", "วัน"),
  );
  // This week's streak shield: one missed training day per week keeps the streak.
  const usedOn = shieldOf(weekStart(date));
  const guard = el("span", reward, undefined, "streak-chip shield-chip");
  if (!usedOn) guard.classList.add("lit");
  icon(guard, "shield");
  el(
    "span",
    guard,
    usedOn
      ? t("Shield used", "ใช้โล่แล้ว") + " · " + shortDay(dayIdx(usedOn))
      : t("Shield ready", "โล่พร้อม"),
  );
  guard.title = t(
    "One missed training day a week keeps your streak. Rest and recovery days count by themselves.",
    "พลาดวันฝึกได้ 1 วันต่อสัปดาห์โดยสตรีคไม่ดับ วันพักและวันฟื้นตัวนับให้เอง",
  );
  const clock = workoutClock();
  if (clock && !doneToday && plan.items.length) {
    const line = el("div", b, undefined, "workout-clock-row");
    const clockLine = el("p", line, "", "workout-clock");
    clockLine.setAttribute("role", "timer");
    if (clock.pausedAt) {
      line.classList.add("paused");
      clockLine.textContent =
        t("Workout time", "เวลาฝึก") +
        " " +
        elapsed(workoutMs(clock)) +
        t(" · paused", " · หยุดอยู่");
      const go2 = btn(
        line,
        t("Resume", "เล่นต่อ"),
        () => {
          resumeWorkout();
          render();
        },
        true,
      );
      icon(go2, "play");
    } else {
      const tick = () => {
        clockLine.textContent =
          t("Workout time", "เวลาฝึก") + " " + elapsed(workoutMs());
      };
      tick();
      workoutTicker = setInterval(tick, 1000);
      const hold = btn(line, t("Pause", "พัก"), () => {
        pauseWorkout();
        render();
      });
      icon(hold, "pause");
    }
  }
  const project = activeProject(state);
  const focus = projectPrograms[project.ref]?.focus;
  const programLine = el("p", b, "", "muted program-line");
  programLine.textContent =
    t("Program", "โปรแกรม") +
    " · " +
    project.name +
    " · " +
    (focus
      ? t(
          focus[0] + ", " + focus[1] + " first",
          "เน้น" + focus[2] + " " + focus[3] + "ก่อน",
        )
      : t("Balanced split", "แบ่งสมดุล"));
  const programLinks = el("div", b, undefined, "program-links");
  btn(programLinks, t("Change project", "เปลี่ยนโปรเจกต์"), () =>
    go("transformation"),
  );
  btn(programLinks, t("Edit weekly schedule", "แก้ตารางรายสัปดาห์"), () => {
    go("settings");
    document.getElementById("week-editor")?.scrollIntoView({ block: "start" });
  });
  btn(
    programLinks,
    state.bwLifts
      ? t("Use machines for pulldowns", "กลับไปใช้เครื่องดึง")
      : t("Main lifts: pull-ups & dips", "ท่าหลัก: ดึงข้อและดิป"),
    () =>
      save((s) => {
        s.bwLifts = !s.bwLifts;
      }),
  ).setAttribute("aria-pressed", String(Boolean(state.bwLifts)));
  // Sets count toward an item even when logged before a mid-exercise swap.
  const counted = new Map(
    plan.items.map((i) => [i, itemSetIds(plan, i, exercises)]),
  );
  const finished = (i) =>
    onDate("sets").filter(
      (s) =>
        counted.get(i)?.has(s.exercise) && !s.warmup && s.technique && !s.pain,
    ).length;
  const picked =
    focusPick.date === date
      ? plan.items.find(
          (i) => i.base === focusPick.base && finished(i) < i.count,
        )
      : undefined;
  const active =
    picked ||
    plan.items.find((i) => finished(i) < i.count) ||
    plan.items.at(-1);
  if (active) {
    const total = plan.items.reduce((a, i) => a + i.count, 0);
    const completed = plan.items.reduce(
      (a, i) => a + Math.min(i.count, finished(i)),
      0,
    );
    row(b, completed + " / " + total + " " + t("working sets", "เซตจริง"));
    meter(b, completed, total);
  }
  if (active && doneToday) {
    // The day's quest is claimed: show it as done instead of offering a new mission.
    const training = doneToday.kind === "training";
    const done = el(training ? "button" : "div", b, undefined, "quest-done");
    if (training) {
      /** @type {HTMLButtonElement} */ (done).type = "button";
      done.onclick = showReport;
    }
    icon(done, "check");
    el(
      "span",
      done,
      (doneToday.kind === "recovery"
        ? t("Recovery quest complete", "ภารกิจพักฟื้นสำเร็จ")
        : doneToday.partial
          ? t("Workout ended early", "จบการฝึกก่อนครบ")
          : t("Mission complete", "ภารกิจสำเร็จ")) +
        (doneToday.minutes ? " · " + doneToday.minutes + " min" : "") +
        (training ? " · " + t("View report", "ดูสรุป") : ""),
    );
  } else if (active) {
    const worked = onDate("sets").some((x) => !x.warmup);
    const toggleFocus = async () => {
      if (
        focusMission &&
        !(await systemConfirm(
          t("Leave focus mode?", "ออกจากโหมดฝึก?"),
          worked
            ? t(
                "Logged sets are kept and the workout clock pauses. Come back with Resume mission.",
                "เซตที่บันทึกแล้วยังอยู่ และเวลาฝึกจะหยุดไว้ กลับมากด เล่นภารกิจต่อ ได้",
              )
            : t(
                "No sets logged yet, so the workout clock resets.",
                "ยังไม่ได้บันทึกเซต นาฬิกาจะรีเซ็ต",
              ),
          t("Leave", "ออก"),
          true,
          t("Keep training", "เล่นต่อ"),
        ))
      )
        return;
      if (focusMission) {
        if (worked) pauseWorkout();
        else setWorkoutStart(null);
      } else if (workoutStart()) resumeWorkout();
      else setWorkoutStart(Date.now());
      focusMission = !focusMission;
      focusView = null;
      render();
      if (focusMission)
        document
          .getElementById("workout-card")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    if (dayView && !focusMission)
      dayStart = [
        workoutStart()
          ? t("Resume workout", "ฝึกต่อ")
          : t("Start workout", "เริ่มฝึก"),
        toggleFocus,
      ];
    else
      btn(
        b,
        focusMission
          ? t("Exit focus mode", "ออกจากโหมดฝึก")
          : workoutStart()
            ? t("Resume workout", "ฝึกต่อ")
            : t("Start workout", "เริ่มฝึก"),
        toggleFocus,
        true,
      );
    if (focusMission) {
      const next = plan.items[plan.items.indexOf(active) + 1];
      if (next)
        msg(
          b,
          t("Next", "ท่าถัดไป") +
            " · " +
            langName(exercises.find((e) => e.id === next.id)),
        );
    }
  }

  if (dayView) dayScreen(dayView, plan, dayStart);
  notTodayTools(b, doneToday);
  if (focusMission && active && !onDate("quests").length) {
    focusWorkout(plan, active, finished);
    return;
  }
  if (plan.items.length)
    msg(
      b,
      plan.minutes +
        " min · " +
        t("Includes warm-up, rest and transitions", "รวมวอร์มอัป พัก และเปลี่ยนท่า"),
    );
  if (r.mode === "unknown")
    btn(b, t("Check in", "ประเมินวันนี้"), () => go("recovery"));
  weekPreview(main);
  if (plan.items.length) {
    const d = el("details", main);
    el("summary", d, t("Adjust exercises", "เปลี่ยนท่าฝึก"));
    for (const item of plan.items) {
      const original = exercises.find((x) => x.id === item.base),
        options = [
          original,
          ...original.substitutions.map((id) =>
            exercises.find((x) => x.id === id),
          ),
        ].filter(
          (x) =>
            x.unit === "reps" &&
            !plan.items.some(
              (other) => other.base !== item.base && other.id === x.id,
            ),
        );
      const pick = select(
        d,
        item.base,
        langName(original),
        options.map((x) => [x.id, langName(x)]),
        item.id,
      );
      pick.onchange = () =>
        save((s) => {
          s.swaps ??= {};
          s.swaps[date] ??= {};
          s.swaps[date][original.id] = pick.value;
        }).catch((e) => {
          notice.textContent = e.message;
        });
    }
  }
  const sequence = el("div", main, undefined, "sequence");
  for (const item of plan.items) {
    if (focusMission && item !== active) continue;
    const e = exercises.find((x) => x.id === item.id),
      p = box(sequence, langName(e));
    el("small", p, t(e.primaryEn, e.primaryTh), "kicker");
    exerciseArt(p, e, t);
    el(
      "p",
      p,
      item.count +
        " × " +
        itemRange(item, e).join("–") +
        " · " +
        item.rir +
        " RIR · " +
        e.rest +
        " s",
    );
    msg(p, state.lang === "th" ? e.executionTh : e.execution);
    const previous = state.sets
      .filter((s) => s.exercise === e.id && s.date < date)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (previous.length) {
      row(
        p,
        t("Previous", "ครั้งก่อน") +
          " · " +
          t(...loadText(previous[0].exercise, previous[0].load)) +
          " × " +
          previous[0].reps,
      );
      const sets = previous.filter((s) => s.date === previous[0].date),
        action = progression(
          sets,
          { ...e, range: itemRange(item, e) },
          item.count,
          r,
          state.profile.increment,
          item.rir,
        );
      const why = {
        increase: [
          "All sets reached the upper target with reserve. Next load",
          "ทุกเซตถึงเป้าหมายและยังเหลือแรง น้ำหนักถัดไป",
        ],
        stop: [
          "Pain recorded. Reassess before repeating.",
          "พบอาการปวด ประเมินก่อนฝึกซ้ำ",
        ],
        technique: [
          "Keep or reduce load to restore technique.",
          "คงหรือลดน้ำหนักเพื่อรักษาเทคนิค",
        ],
        hold: [
          "Maintain load and build reps within range.",
          "คงน้ำหนักและค่อย ๆ เพิ่มครั้ง",
        ],
        decrease: [
          "Every set fell short of the rep range. Lighter load",
          "ทุกเซตได้ครั้งไม่ถึงช่วงที่กำหนด ลดน้ำหนักเป็น",
        ],
        unknown: ["No working set recorded.", "ยังไม่มีเซตจริง"],
      };
      row(
        p,
        t(...why[action]) +
          (action === "increase" || action === "decrease"
            ? " " + nextLoad(sets, e, action, state.profile.increment) + " kg"
            : ""),
      );
    }
  }
  if (plan.items.length) {
    const g = form(main, t("Log a set", "บันทึกเซต"), (d) => record("sets", d));
    select(
      g,
      "exercise",
      t("Exercise", "ท่าฝึก"),
      (focusMission ? [active] : plan.items).map((i) => [
        i.id,
        langName(exercises.find((e) => e.id === i.id)),
      ]),
    );
    n(g, "load", "External load (kg)", "น้ำหนักภายนอก (กก.)", "", 0, 1000);
    msg(
      g,
      t(
        "Pull-ups and dips: enter only the added weight (0 = bodyweight).",
        "ดึงข้อและดิป: ใส่เฉพาะน้ำหนักที่ถ่วงเพิ่ม (0 = น้ำหนักตัว)",
      ),
    );
    n(g, "reps", "Repetitions", "จำนวนครั้ง", "", 1, 100).step = 1;
    n(g, "rir", "Reps in reserve", "จำนวนครั้งที่ยังทำได้", "", 0, 10);
    msg(
      g,
      t(
        "Reps in reserve (RIR): how many more clean reps you could still do. Did 8 and could do 2 more? Enter 2. The app uses it to decide when to add weight.",
        "RIR คือทำต่อได้อีกกี่ครั้งก่อนหมดแรงโดยท่ายังถูก เช่น ทำ 8 ครั้งแล้วคิดว่าไหวอีก 2 ครั้ง ให้ใส่ 2 แอปใช้ค่านี้ตัดสินว่าควรเพิ่มน้ำหนักเมื่อไร",
      ),
    );
    // Technique starts ticked: most sets are clean, and an unticked box silently drops the set.
    for (const [k, en, th] of [
      ["technique", "Technique satisfactory", "เทคนิคดี"],
      ["pain", "Abnormal pain", "ปวดผิดปกติ"],
      ["warmup", "Warm-up set", "เซตวอร์มอัป"],
    ])
      input(g, k, t(en, th), "checkbox", k === "technique");
    const clock = box(main, t("Rest timer", "จับเวลาพัก")),
      v = n(clock, "seconds", "Seconds", "วินาที", timerDuration, 10, 600),
      out = el("output", clock);
    const tick = () => {
      out.textContent =
        " " + Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000)) + " s";
    };
    btn(clock, t("Start timer", "เริ่มเวลา"), () => {
      if (!v.reportValidity()) return;
      timerDuration = v.valueAsNumber;
      timerEnd = Date.now() + timerDuration * 1000;
      tick();
    });
    tick();
    ticker = setInterval(tick, 500);
  }
  const logged = onDate("sets");
  for (const s of logged)
    row(
      main,
      langName(
        exercises.find((e) => e.id === s.exercise) || {
          name: s.exercise,
          nameTh: s.exercise,
        },
      ) +
        " · " +
        t(...loadText(s.exercise, s.load)) +
        " × " +
        s.reps +
        " · " +
        s.rir +
        " RIR",
    );
  const pain = logged.some((s) => s.pain);
  const rest = !plan.items.length || pain;
  const complete =
    r.mode !== "unknown" &&
    (rest ||
      plan.items.every(
        (i) =>
          logged.filter(
            (s) =>
              itemSetIds(plan, i, exercises).has(s.exercise) &&
              !s.warmup &&
              !s.pain &&
              s.technique,
          ).length >= i.count,
      ));
  if (pain) el("p", main, t(...reasons.stop), "danger");
  const anyWork = logged.some((s) => !s.warmup);
  if (!onDate("quests").length && rest && complete)
    btn(
      main,
      t("Confirm rest / recovery mission", "ยืนยันภารกิจพักฟื้น") +
        " · +" +
        QUEST_XP.recovery +
        " XP",
      async () => {
        if (
          await systemConfirm(
            t("Rest / recovery done?", "พักฟื้นวันนี้แล้ว?"),
            t(
              "Confirm you took today as planned. Reward +" +
                QUEST_XP.recovery +
                " XP",
              "ยืนยันว่าพักหรือฟื้นตัวตามแผนจริง · รางวัล +" + QUEST_XP.recovery + " XP",
            ),
          )
        )
          await record("quests", { kind: "recovery" }, true);
      },
      true,
    );
  if (!onDate("quests").length && !rest && complete) {
    const finish = btn(
      main,
      t("Finish workout", "จบการฝึก") + " · +" + QUEST_XP.training + " XP",
      () => finishWorkout(true),
      true,
    );
    finish.classList.add("finish-workout");
  } else if (!onDate("quests").length && !rest && clock && anyWork)
    endEarlyButton(main);
  if (onDate("quests").length) {
    const quest = onDate("quests")[0];
    const summary = box(main, t("Mission complete", "ภารกิจสำเร็จ"), true);
    if (state.effects !== false) summary.classList.add("celebrate");
    const bonusNow = questStreak().bonus[date] ?? 0;
    metric(
      summary,
      t("Mission reward", "รางวัลภารกิจ"),
      "+" +
        ((QUEST_XP[quest.kind] ?? 100) / (quest.partial ? 2 : 1) + bonusNow) +
        " XP",
    );
    if (quest.minutes !== undefined)
      row(
        summary,
        t("Workout time", "เวลาฝึก") + " · " + quest.minutes + " min",
      );
    row(
      summary,
      t("Working sets logged", "เซตจริงที่บันทึก") +
        " · " +
        logged.filter((s) => !s.warmup).length,
    );
  }
  sideQuests(r, plan);
}
/** Muscles a plan trains: primary (top by sets) and secondary roles. */
function planMuscles(items) {
  const lead = new Map(),
    help = new Map();
  for (const item of items) {
    const e = exercises.find((x) => x.id === item.id);
    if (!e) continue;
    lead.set(e.primary, (lead.get(e.primary) ?? 0) + item.count);
    for (const m of e.secondary) help.set(m, (help.get(m) ?? 0) + item.count);
  }
  const primary = [...lead]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([m]) => m);
  const secondary = [...new Map([...lead, ...help])]
    .filter(([m]) => !primary.includes(m))
    .sort(
      (a, b) => (help.get(b[0]) ?? 0) - (help.get(a[0]) ?? 0) || b[1] - a[1],
    )
    .slice(0, 3)
    .map(([m]) => m);
  return { primary, secondary };
}
/** Expanded exercise list on the day screen survives re-renders for the day. */
let dayListOpen = "";
function dayScreen(view, plan, start) {
  const project = activeProject(state);
  const head = el("div", view, undefined, "dv-head");
  const back = btn(head, "", () => go("home"));
  back.className = "dv-back";
  icon(back, "back");
  back.setAttribute("aria-label", t("Back to Home", "กลับหน้าหลัก"));
  el("small", head, project.name, "dv-project");
  el("h2", view, t(...days[plan.day]), "dv-title");
  el(
    "p",
    view,
    plan.items.length +
      t(" exercises", " ท่า") +
      " · " +
      plan.minutes +
      t(" min", " นาที"),
    "dv-meta",
  );
  const panel = el("div", view, undefined, "dv-anatomy");
  const fig = el("div", panel, undefined, "dv-figure");
  const labels = el("div", panel, undefined, "dv-labels");
  labels.setAttribute("aria-live", "polite");
  /** @type {string | null} */
  let picked = null;
  const names = (keys) => keys.map((k) => t(...muscleLabel(k)));
  function show() {
    fig.replaceChildren();
    labels.replaceChildren();
    const e = picked ? exercises.find((x) => x.id === picked) : null;
    const { primary, secondary } = e
      ? { primary: [e.primary], secondary: e.secondary }
      : planMuscles(plan.items);
    const { view: side } = anatomyFigure(fig, {
      primary,
      secondary,
      sex: state.profile.sex,
      label:
        t("Primary: ", "กล้ามเนื้อหลัก: ") +
        names(primary).join(", ") +
        (secondary.length
          ? t(". Secondary: ", " กล้ามเนื้อรอง: ") + names(secondary).join(", ")
          : ""),
    });
    if (e) el("small", labels, langName(e), "dv-for");
    el("small", labels, t("Primary", "หลัก"), "dv-role");
    for (const n of names(primary)) el("strong", labels, n, "dv-primary");
    if (secondary.length) {
      el("small", labels, t("Secondary", "รอง"), "dv-role");
      for (const n of names(secondary)) el("b", labels, n, "dv-secondary");
    }
    el(
      "small",
      labels,
      side === "back"
        ? t("Back view", "มุมด้านหลัง")
        : t("Front view", "มุมด้านหน้า"),
      "dv-side",
    );
  }
  show();
  el("h3", view, t("Exercises", "ท่าฝึก"), "dv-list-title");
  const list = el("ol", view, undefined, "dv-list");
  const limit = 4,
    open = dayListOpen === date + plan.day;
  const rows = plan.items.map((item, i) => {
    const e = exercises.find((x) => x.id === item.id);
    const li = el("li", list);
    const b = btn(li, "", () => {
      picked = picked === e.id ? null : e.id;
      for (const x of rows)
        x.setAttribute("aria-pressed", String(x === b && picked !== null));
      show();
    });
    b.className = "dv-item";
    b.setAttribute("aria-pressed", "false");
    el("span", b, String(i + 1).padStart(2, "0"), "dv-no");
    el("span", b, langName(e), "dv-name");
    el(
      "span",
      b,
      item.count +
        " × " +
        itemRange(item, e).join("–") +
        (e.unit === "seconds" ? t(" s", " วิ") : ""),
      "dv-dose",
    );
    if (i >= limit && !open) li.hidden = true;
    return b;
  });
  if (plan.items.length > limit) {
    const more = btn(
      view,
      open
        ? t("Show less", "ย่อรายการ")
        : t(
            "Show " + (plan.items.length - limit) + " more",
            "ดูอีก " + (plan.items.length - limit) + " ท่า",
          ),
      () => {
        dayListOpen = open ? "" : date + plan.day;
        render();
      },
    );
    more.className = "dv-more";
    more.setAttribute("aria-expanded", String(open));
  }
  if (start) {
    const go2 = btn(view, start[0], start[1], true);
    go2.classList.add("pill-cta", "dv-start");
    icon(go2, "arrow");
    go2.append(go2.firstElementChild);
  }
}
/** Optional extra XP; hidden when today's check-in says stop. */
function sideQuests(r, plan) {
  if (r.mode === "stop") return;
  const box2 = box(main, t("Side quests · optional", "ไซด์เควส · ไม่บังคับ"));
  msg(
    box2,
    t(
      "Extra XP if you do them. Skipping costs nothing.",
      "ทำแล้วได้ XP เพิ่ม ไม่ทำก็ไม่เสียอะไร",
    ),
  );
  const legDay = ["lowerA", "lowerB", "fullA", "fullB", "fullC"].includes(
    plan.day,
  );
  const list = el("div", box2, undefined, "side-quests");
  const cutting = state.profile?.goal === "cut";
  const quests = Object.entries(SIDE_QUESTS).sort(
    ([, a], [, b]) => Number(cutting && !!b.cut) - Number(cutting && !!a.cut),
  );
  for (const [kind, q] of quests) {
    const done = onDate("sides").some((x) => x.kind === kind);
    const b = btn(list, "", () =>
      done
        ? save((s) => {
            s.sides = s.sides.filter(
              (x) => !(x.date === date && x.kind === kind),
            );
          })
        : systemConfirm(
            t("Did you do this?", "ทำภารกิจนี้จริงไหม?"),
            t(q.en, q.th) + " · +" + q.xp + " XP",
          ).then((ok) => (ok ? record("sides", { kind }) : undefined)),
    );
    b.classList.add("side-quest");
    b.setAttribute("aria-pressed", String(done));
    el("span", b, done ? "✓" : "", "quest-check");
    el("strong", b, t(q.en, q.th));
    el("small", b, "+" + q.xp + " XP");
    if (q.cut && cutting && !done) {
      b.classList.add("recommended");
      el(
        "small",
        b,
        t(
          "Recommended while losing fat: steady, easy on the joints, recovers fast between lifting days",
          "แนะนำช่วงลดไขมัน: เหนื่อยต่อเนื่อง ไม่หนักข้อต่อ และฟื้นตัวเร็ว ไม่กวนวันยกเวท",
        ),
        "side-hint",
      );
    }
    if (kind === "run5k" && legDay && !done)
      el(
        "small",
        b,
        t("Leg day: an easy walk recovers better", "วันฝึกขา: เดินเบา ๆ ฟื้นตัวดีกว่า"),
        "side-hint",
      );
  }
}
function food() {
  const macro = nutrition(state.profile, currentWeight()),
    todayMeals = onDate("meals"),
    gauges = el("div", main, undefined, "biometrics");
  for (const [key, en, th, goal] of [
    ["kcal", "Energy", "พลังงาน", state.profile.kcal],
    ["protein", "Protein", "โปรตีน", macro.protein],
    ["carbs", "Carbs", "คาร์บ", macro.carbs],
    ["fat", "Fat", "ไขมัน", macro.fat],
  ])
    ring(
      gauges,
      t(en, th),
      todayMeals.reduce(
        (a, m) => a + (key === "kcal" ? calories(m) : m[key]),
        0,
      ),
      goal,
      key === "kcal" ? "kcal" : t("g", "ก."),
    );
  metric(
    gauges,
    t("Fiber logged", "ใยอาหารที่บันทึก"),
    todayMeals.length && todayMeals.every((m) => Number.isFinite(m.fiber))
      ? todayMeals.reduce((a, m) => a + m.fiber, 0) + t(" g", " ก.")
      : "—",
  );

  const p = state.profile,
    targets = nutrition(p, currentWeight()),
    sum = totals(date),
    b = box(main, t("Daily targets", "เป้าหมายประจำวัน"), true);
  el(
    "p",
    b,
    p.kcal +
      " kcal · " +
      t(
        "P " + targets.protein + " g · C " + targets.carbs + " g · F ",
        "โปรตีน " +
          targets.protein +
          " ก. · คาร์บ " +
          targets.carbs +
          " ก. · ไขมัน ",
      ) +
      targets.fat +
      t(" g", " ก."),
  );
  msg(
    b,
    t("Macro style: ", "สไตล์สารอาหาร: ") +
      macroLabel(t, p.macro) +
      " · " +
      t("protein ", "โปรตีน ") +
      (p.proteinPerKg ?? 2.05) +
      " g/kg · " +
      t("change it in Settings.", "เปลี่ยนได้ที่หน้าตั้งค่า"),
  );
  const pace = paceFromIntake(p.kcal, targets.tdee, currentWeight(), p.target);
  if (pace.weeks)
    msg(
      b,
      t(
        (pace.weekly < 0 ? "Losing" : "Gaining") +
          " about " +
          Math.abs(pace.weekly) +
          " kg a week at " +
          p.kcal +
          " kcal → " +
          p.target +
          " kg in about " +
          pace.weeks +
          " weeks",
        "ที่ " +
          p.kcal +
          " kcal น้ำหนัก" +
          (pace.weekly < 0 ? "ลด" : "ขึ้น") +
          "ประมาณสัปดาห์ละ " +
          Math.abs(pace.weekly) +
          " กก. → ถึง " +
          p.target +
          " กก. ในราว " +
          pace.weeks +
          " สัปดาห์",
      ),
    );
  msg(
    b,
    t("Logged", "บันทึกแล้ว") +
      " " +
      Math.round(sum.kcal) +
      " kcal · " +
      t(sum.protein + " g P", "โปรตีน " + sum.protein + " ก."),
  );
  const g = form(main, t("Log a meal", "บันทึกมื้ออาหาร"), (d) =>
    // Price is optional; an empty field is stored as 0.
    record("meals", { ...d, cost: d.cost ?? 0 }),
  );
  input(g, "name", t("Meal", "มื้ออาหาร"));
  n(g, "fiber", "Fiber (g, optional)", "ใยอาหาร (ก. ไม่บังคับ)", "", 0, 150, true);
  for (const [k, en, th, max] of [
    ["protein", "Protein (g)", "โปรตีน (ก.)", 500],
    ["carbs", "Carbs (g)", "คาร์บ (ก.)", 1500],
    ["fat", "Fat (g)", "ไขมัน (ก.)", 500],
  ])
    n(g, k, en, th, "", 0, max);
  for (const m of onDate("meals"))
    row(main, m.name + " · " + Math.round(calories(m)) + " kcal");
  const reason = calorieReview(state.measures, state.meals, p, date);
  const advice = {
    moreData: ["Need 14 daily weigh-ins.", "ต้องมีน้ำหนักรายวัน 14 วัน"],
    adherence: [
      "Review intake logs and adherence before adjusting.",
      "ตรวจบันทึกอาหารก่อนปรับ",
    ],
    loss: [
      "Weight trend declined. Review unexplained loss.",
      "แนวโน้มน้ำหนักลด ควรประเมินสาเหตุ",
    ],
    consider100: [
      "Slow gain with consistent intake. Consider 100 extra kcal/day.",
      "น้ำหนักขึ้นช้าแม้กินสม่ำเสมอ พิจารณาเพิ่ม 100 kcal/วัน",
    ],
    maintain: [
      "Trend within the configured range. Maintain intake.",
      "แนวโน้มอยู่ในช่วงเป้าหมาย คงพลังงานเดิม",
    ],
    reviewWaist: [
      "Review waist trend and water changes before adjusting intake.",
      "ทบทวนรอบเอวและการเปลี่ยนแปลงน้ำก่อนปรับอาหาร",
    ],
  };
  row(main, t(...advice[reason]));
  msg(
    main,
    t("Estimated resting / daily expenditure", "ประมาณการพลังงานขณะพัก / ต่อวัน") +
      " " +
      targets.rest +
      " / " +
      targets.tdee +
      " kcal",
  );
}

function radar(p, axes) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 240 240");
  svg.setAttribute("class", "radar");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    axes.map((a) => a[0] + " " + (a[1] ?? "?")).join(", "),
  );
  p.append(svg);
  function point(i, r) {
    const a = (2 * Math.PI * i) / axes.length - Math.PI / 2;
    return [120 + Math.cos(a) * r, 120 + Math.sin(a) * r];
  }
  function shape(tag, attrs) {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.append(e);
    return e;
  }
  for (const r of [25, 50, 75, 98])
    shape("polygon", {
      points: axes.map((_, i) => point(i, r).join(",")).join(" "),
      fill: "none",
      stroke: "#35383d",
    });
  if (axes.every((x) => x[1] !== null))
    shape("polygon", {
      points: axes
        .map((a, i) => point(i, 98 * Math.min(1, a[1] / a[2])).join(","))
        .join(" "),
      fill: "#c9ccd133",
      stroke: "#e3e5e8",
    });
  axes.forEach((a, i) => {
    const [x, y] = point(i, 98);
    shape("line", { x1: 120, y1: 120, x2: x, y2: y, stroke: "#2f3237" });
    if (a[1] !== null) {
      const [cx, cy] = point(i, 98 * Math.min(1, a[1] / a[2]));
      shape("circle", { cx, cy, r: 4, fill: "#f2f3f5" });
    }
    row(
      p,
      a[0] +
        " · " +
        (a[1] === null
          ? t("Unknown", "ไม่ทราบ")
          : a[1].toFixed(1) + " " + a[3]) +
        " / " +
        a[2] +
        " " +
        a[3],
    );
  });
}
/** Self-reported baseline test: current maxes the player enters once. Counts for rank and
 * stats only until real working sets exist for that lift; never used for working loads. */
function baselineForm() {
  const b = state.baseline;
  const fields = form(
    main,
    t("Baseline test (self-reported)", "ค่าเริ่มต้น (ผู้เล่นกรอกเอง)"),
    (v) =>
      save((s) => {
        const lifts = {};
        for (const id of Object.keys(BASELINE_LIFTS)) {
          const value = v[id];
          if (value == null) continue;
          lifts[id] = BASELINE_LIFTS[id] === "reps" ? Math.round(value) : value;
        }
        s.baseline = Object.keys(lifts).length ? { date: v.date, lifts } : null;
      }),
    t("Save baseline", "บันทึกค่าเริ่มต้น"),
  );
  input(fields, "date", t("Tested on", "วันที่ทดสอบ"), "date", b?.date ?? date);
  n(
    fields,
    "bench-press",
    "Bench press 1RM (kg)",
    "เบนช์เพรส 1RM (กก.)",
    b?.lifts["bench-press"] ?? "",
    1,
    500,
    true,
  );
  n(
    fields,
    "squat",
    "Squat 1RM (kg)",
    "สควอท 1RM (กก.)",
    b?.lifts.squat ?? "",
    1,
    500,
    true,
  );
  n(
    fields,
    "deadlift",
    "Deadlift 1RM (kg)",
    "เดดลิฟต์ 1RM (กก.)",
    b?.lifts.deadlift ?? "",
    1,
    500,
    true,
  );
  n(
    fields,
    "pull-up",
    "Pull-ups (max reps)",
    "พูลอัพ (ครั้งสูงสุด)",
    b?.lifts["pull-up"] ?? "",
    1,
    100,
    true,
  );
  msg(
    fields.parentElement,
    t(
      "Enter what you can lift today. These numbers set your starting rank and stats until you log real working sets for each lift. They never set your training weights. Leave a lift empty if you have not tested it.",
      "กรอกน้ำหนักที่ยกได้ตอนนี้ ค่าเหล่านี้ใช้คิดแรงก์และสเตตัสเริ่มต้น จนกว่าจะบันทึกเซตจริงของท่านั้น และจะไม่ถูกใช้กำหนดน้ำหนักฝึก ท่าไหนยังไม่ได้ทดสอบให้เว้นว่างไว้",
    ),
  );
}
function status() {
  statusHero(uiContext(), main);
  const mass = currentWeight(),
    player = xp(),
    hunter = hunterProfile(withBaseline(state, date), date, mass);
  const rank = hunter?.rank ?? "E";
  const b = box(main, t("Player record", "บันทึกผู้เล่น"), true);
  el(
    "strong",
    b,
    t("Rank ", "แรงก์ ") + rank + " · " + player.xp + " XP",
    "metric",
  );
  msg(
    b,
    mass +
      " kg / " +
      state.profile.target +
      " kg · " +
      t("7-day mean", "ค่าเฉลี่ย 7 วัน") +
      " " +
      (weekMean(state.measures, date)?.toFixed(1) ?? "—") +
      " kg",
  );
  b.classList.add("status-banner");
  const dial = el("div", b, undefined, "rank-orbit");
  crest(dial, rank);
  el("span", dial, t("LIFTER RANK", "แรงก์ลิฟเตอร์"));
  node(
    b,
    "p",
    t("Rank from your strength and physique", "แรงก์จากแรงและรูปร่างจริงของคุณ"),
    "kicker",
  );
  const ranks = el("div", b, undefined, "rank-track");
  for (const rank of ["E", "D", "C", "B", "A", "S", "SS", "SSS"]) {
    const badge = crest(ranks, rank);
    if (rank === (hunter?.rank ?? "E")) badge.classList.add("active");
  }
  metric(b, t("Level", "เลเวล"), player.level);
  el("small", b, dedicationText(), "dedication");
  meter(b, player.xp % 300, 300);
  el(
    "small",
    b,
    300 - (player.xp % 300) + " XP · " + t("to next level", "ถึงเลเวลถัดไป"),
  );
  const dossier = el("div", main, undefined, "dossier-columns");
  dossier.append(b);
  if (hunter) {
    const hb = box(main, t("How your rank is calculated", "แรงก์คำนวณอย่างไร"));
    const g = el("div", hb, undefined, "metric-strip");
    metric(
      g,
      t("Strength score", "คะแนนแรง"),
      hunter.strength === null ? "—" : hunter.strength + " / 100",
    );
    metric(g, t("Physique score", "คะแนนรูปร่าง"), hunter.physique + " / 100");
    metric(g, t("Total", "รวม"), hunter.total + " → " + hunter.rank);
    metric(g, t("Body type", "รูปร่าง"), t(...BUILDS[hunter.build]));
    metric(g, "FFMI", hunter.ffmi.toFixed(1));
    metric(
      g,
      t("Body fat", "ไขมัน"),
      hunter.fat.toFixed(0) +
        "%" +
        (hunter.fatMeasured ? "" : t(" (est.)", " (ประมาณ)")),
    );
    const lines = Object.entries(hunter.lifts).map(([id, l]) => {
      const e = exercises.find((x) => x.id === id);
      return (
        langName(e) +
        " · " +
        (l.reps !== undefined
          ? bodyweightText(l, state.lang === "th")
          : l.ratio.toFixed(2) + t("× BW", " เท่าน้ำหนักตัว")) +
        " · " +
        Math.round(l.score) +
        (l.baseline ? t(" (baseline)", " (ค่าเริ่มต้น)") : "")
      );
    });
    msg(
      hb,
      lines.length
        ? lines.join("   |   ")
        : t(
            "Log bench, squat, deadlift or pull-ups to add a strength score.",
            "บันทึกเบนช์ สควอท เดดลิฟต์ หรือพูลอัพ เพื่อให้มีคะแนนแรง",
          ),
    );
    msg(
      hb,
      t(
        "Strength compares lifts per kg of bodyweight with population standards (novice ≈ bench 1×, squat 1.25×, deadlift 1.5×; top 10% of young competitive lifters ≈ 1.95× / 2.83× / 3.25×). Physique uses muscle for your height (FFMI) with a body-fat penalty. Log your waist for a measured body-fat estimate instead of a BMI-based one.",
        "คะแนนแรงเทียบน้ำหนักที่ยกได้ต่อน้ำหนักตัวกับเกณฑ์ทั่วไป (มือใหม่ ≈ เบนช์ 1 เท่า สควอท 1.25 เท่า เดดลิฟต์ 1.5 เท่า; นักกีฬาแข่งวัยหนุ่ม 10% บนสุด ≈ 1.95 / 2.83 / 3.25 เท่า) คะแนนรูปร่างใช้มวลกล้ามเทียบส่วนสูง (FFMI) หักคะแนนเมื่อไขมันสูง บันทึกรอบเอวเพื่อให้ค่าไขมันแม่นกว่าการประมาณจาก BMI",
      ),
    );
  }
  baselineForm();
  const telemetry = box(dossier, t("Strength attributes", "คุณลักษณะความแข็งแรง"));
  strengthPanel(telemetry, {
    state: withBaseline(state, date),
    date,
    weight: mass,
    t,
  });
  msg(
    telemetry,
    t(
      "Bench press, cable row, deadlift and squat use estimated max ÷ current weight (scale 2×). Pull-up uses reps; weighted sets count as bodyweight-rep equivalents (scale 20).",
      "สี่แกนแรกใช้ค่าสูงสุดประมาณของเบนช์เพรส เคเบิลโรว์ เดดลิฟต์ และสควอต หารน้ำหนักตัว (เต็มสเกล 2 เท่า) ดึงข้อใช้จำนวนครั้ง เซตถ่วงน้ำหนักแปลงเป็นจำนวนครั้งเทียบเท่า (เต็มสเกล 20)",
    ),
  );
  const f = form(main, t("Body measurements", "บันทึกสัดส่วน"), (v) =>
    record("measures", v, true),
  );
  const today = onDate("measures")[0] || {};
  n(f, "weight", "Weight (kg)", "น้ำหนัก (กก.)", today.weight, 30, 350);
  for (const [k, en, th] of [
    ["waist", "Waist", "เอว"],
    ["chest", "Chest", "อก"],
    ["arm", "Arm", "แขน"],
    ["shoulder", "Shoulders", "ไหล่"],
  ])
    n(f, k, en + " (cm)", th + " (ซม.)", today[k], 1, 300, true);
  const panel = box(main, t("Strength radar", "เรดาร์ความแข็งแรง"));
  const pick = select(panel, "metric", t("Measure", "ตัวชี้วัด"), [
    ["load", t("Estimated max / body weight", "น้ำหนักสูงสุดประมาณ / น้ำหนักตัว")],
    ["reps", t("Repetition record", "สถิติจำนวนครั้ง")],
  ]);
  const plot = el("div", panel);
  function draw() {
    plot.replaceChildren();
    const reps = pick.value === "reps";
    const axes = [
      ["bench-press"],
      ["cable-row"],
      ["deadlift"],
      ["squat"],
      ["pull-up"],
    ].map(([id]) => {
      const label = langName(exercises.find((e) => e.id === id));
      const body = id === "pull-up",
        good = withBaseline(state, date).sets.filter(
          (s) =>
            s.date <= date &&
            s.exercise === id &&
            !s.warmup &&
            !s.pain &&
            s.technique,
        ),
        vals = good
          .map((s) => (reps || body ? s.reps : estimateMax(s.load, s.reps)))
          .filter((v) => v !== null),
        // Pull-ups with added load count as bodyweight-rep equivalents.
        bodyBest = body && !reps ? bodyweightBest(good, id, mass)?.reps : null;
      return [
        label,
        bodyBest ??
          (vals.length ? Math.max(...vals) / (reps || body ? 1 : mass) : null),
        reps || body ? 20 : 2,
        reps || body ? t("reps", "ครั้ง") : t("× BW", "เท่าน้ำหนักตัว"),
      ];
    });
    radar(plot, axes);
  }
  pick.onchange = draw;
  draw();
  msg(
    panel,
    t(
      "Display scales are personal comparison aids. Load estimates use Epley for 2–10 reps.",
      "สเกลใช้เปรียบเทียบส่วนตัว ประมาณน้ำหนักด้วย Epley สำหรับ 2–10 ครั้ง",
    ),
  );
  const phase = box(main, t("Training phase", "ระยะการฝึก"));
  row(phase, t(...phaseNames[state.phase?.level ?? 0]));
  const review = phaseReview(state, date);
  const level = Math.min(state.phase?.level ?? 0, 4);
  const does = (l) => {
    const r = phaseRules[l];
    return [
      t(
        r.prioritySets ? "first two lifts 3 sets" : "2 sets per lift",
        r.prioritySets ? "2 ท่าแรก 3 เซต" : "ทุกท่า 2 เซต",
      ),
      l === 0 ? "RIR 3" : "RIR 2",
      r.vTaper ? t("+1 set shoulders & back", "ไหล่และหลัง +1 เซต") : "",
      r.heavyRange
        ? t("main compounds 5–8 reps", "ท่าหลัก compound 5–8 ครั้ง")
        : "",
    ]
      .filter(Boolean)
      .join(" · ");
  };
  msg(phase, t("This phase: ", "ระยะนี้: ") + does(level));
  if (level < 4)
    msg(
      phase,
      t("Next: ", "ระยะถัดไป: ") +
        t(...phaseNames[level + 1]) +
        " — " +
        does(level + 1),
    );
  const why = {
    history: [
      "Review after eight completed sessions in this phase.",
      "ประเมินหลังจบแปดครั้งในระยะนี้",
    ],
    time: [
      "At least " +
        phaseRules[level].minWeeks +
        " weeks in this phase: " +
        phaseDaysLeft(state, date) +
        " days to go.",
      "ต้องอยู่ในระยะนี้อย่างน้อย " +
        phaseRules[level].minWeeks +
        " สัปดาห์ เหลืออีก " +
        phaseDaysLeft(state, date) +
        " วัน",
    ],
    recovery: ["Review your recovery check-in first.", "ประเมินการฟื้นตัวก่อน"],
    technique: [
      "Review pain, set history and technique.",
      "ทบทวนความปวด ประวัติเซต และเทคนิค",
    ],
    performance: [
      "Needs estimated 1RM up 5 % or more on at least two compound lifts during this phase.",
      "ต้องมีท่า compound อย่างน้อย 2 ท่าที่ 1RM โดยประมาณขึ้น 5 % ขึ้นไปในระยะนี้",
    ],
    eligible: [
      "Session history supports a phase review.",
      "ประวัติการฝึกเพียงพอต่อการทบทวนระยะ",
    ],
    final: ["Long-term maintenance and reassessment.", "ติดตามและประเมินระยะยาว"],
  };
  msg(phase, t(...why[review]));
  if (review === "eligible")
    btn(phase, t("Advance training phase", "เข้าสู่ระยะถัดไป"), () => {
      if (
        confirm(t("Advance to the next training phase?", "เข้าสู่ระยะถัดไปหรือไม่"))
      )
        return save((s) => {
          if (phaseReview(s, date) === "eligible")
            s.phase = { level: (s.phase?.level ?? 0) + 1, since: date };
        });
    });
  const characteristics = el("div", main, undefined, "dossier-columns");
  characteristics.append(panel);
  const phys = box(characteristics, t("Circumference radar", "เรดาร์เส้นรอบวง"));
  const metrics = ["shoulder", "chest", "arm", "waist"];
  const mode = select(phys, "radar", t("Comparison", "เปรียบเทียบ"), [
    ["latest", t("Latest vs. first measurement", "ล่าสุดเทียบกับครั้งแรก")],
    ["first", t("Baseline", "ค่าตั้งต้น")],
  ]);
  const graph = el("div", phys);
  function compare() {
    graph.replaceChildren();
    const axes = metrics.map((k) => {
      const logs = state.measures
        .filter((m) => m.date <= date && m[k] > 0)
        .sort((a, b) => a.date.localeCompare(b.date));
      const value = logs.length
        ? (100 * (mode.value === "first" ? logs[0] : logs.at(-1))[k]) /
          logs[0][k]
        : null;
      const names = {
        shoulder: t("Shoulders", "ไหล่"),
        chest: t("Chest", "อก"),
        arm: t("Arm", "แขน"),
        waist: t("Waist", "เอว"),
      };
      return [names[k], value, 125, "%"];
    });
    radar(graph, axes);
  }
  mode.onchange = compare;
  compare();
  msg(
    phys,
    t(
      "Each axis shows circumference relative to its first observation (100%). Circumference includes more than muscle.",
      "แต่ละแกนเทียบกับการวัดครั้งแรก (100%) เส้นรอบวงรวมเนื้อเยื่อหลายชนิด",
    ),
  );
  const v = box(
    main,
    t("Last seven days · weighted sets", "7 วันล่าสุด · เซตถ่วงน้ำหนัก"),
  );
  const totals = volume(
    state.sets.filter((s) => s.date >= shiftDay(date, -6) && s.date <= date),
    exercises.map((e) => ({
      ...e,
      weights: { ...e.weights, ...state.weights?.[e.id] },
    })),
  );
  for (const [name, num] of Object.entries(totals))
    row(v, t(...muscleLabel(name)) + " · " + num);
  if (!Object.keys(totals).length)
    msg(v, t("No working sets logged.", "ยังไม่มีเซตจริง"));
  for (const m of [...state.measures]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 14))
    row(main, m.date + " · " + m.weight + " kg");
}
function science() {
  msg(
    main,
    t(
      "Research findings and their limits. Prototype thresholds are configurable engineering choices.",
      "ผลงานวิจัยและข้อจำกัด ชื่องานวิจัยคงไว้เป็นภาษาต้นฉบับเพื่อให้ค้นต่อได้ ค่าเกณฑ์ของระบบเป็นการออกแบบทางวิศวกรรม",
    ),
  );
  for (const r of references) {
    const d = el("details", main);
    const th = state.lang === "th" ? evidenceTh[r.id] : null;
    el("summary", d, r.year + " · " + r.title);
    el("p", d, th ? th[0] : r.finding);
    msg(d, th ? th[1] : r.limitation);
    msg(
      d,
      t(r.studyDesign, designTh[r.studyDesign] ?? r.studyDesign) +
        " · " +
        t(r.confidence, confidenceTh[r.confidence] ?? r.confidence),
    );
    const a = el("a", d, r.doi);
    a.href = "https://doi.org/" + r.doi;
    a.rel = "noopener noreferrer";
    a.target = "_blank";
  }
}
async function restoreBackup(fileObj) {
  try {
    if (fileObj.size > 10e6) throw Error("Backup too large");
    const s = validate(JSON.parse(await fileObj.text()));
    if (
      confirm(
        t(
          "Replace local records with this backup?",
          "แทนที่ข้อมูลในเครื่องด้วยไฟล์นี้หรือไม่",
        ),
      )
    ) {
      skipOnboarding();
      await save(() => s);
    }
  } catch (e) {
    notice.textContent = e.message;
    alert(
      t("This backup could not be restored: ", "กู้คืนไฟล์นี้ไม่ได้: ") + e.message,
    );
  }
}
let previewDay = null;
const restText = (sec) => {
  if (sec < 90) return t(sec + " s rest", "พัก " + sec + " วิ");
  const m = Math.round(sec / 30) / 2;
  return t(m + " min rest", "พัก " + m + " นาที");
};
/** The week at a glance on the training page: tap a day to see its exercises,
 * sets and reps before checking in. Planned sets assume normal readiness. */
/** Light week (deload): a chip while it runs; otherwise a SYSTEM suggestion when
 * deloadSignal() finds a reason. The player starts or skips it. */
function lightWeek(b) {
  if (deloadActive(state.deload, date)) {
    const left = daysBetween(state.deload.end, date) + 1;
    const chip = el("div", b, undefined, "light-week");
    el(
      "span",
      chip,
      t("Light week · ", "สัปดาห์เบา · ") +
        left +
        t(left === 1 ? " day left" : " days left", " วันที่เหลือ") +
        t(
          " · half the sets, RIR +2, same loads",
          " · เซตครึ่งเดียว RIR +2 น้ำหนักเดิม",
        ),
    );
    btn(chip, t("End early", "จบก่อนกำหนด"), () =>
      save((s) => {
        s.deload = { start: s.deload.start, end: shiftDay(date, -1) };
        if (s.deload.end < s.deload.start) s.deload = null;
        // Ending it is a decision too: no new suggestion for the next 7 days.
        s.deloadSkip = date;
      }),
    );
    return;
  }
  const graded = [
    ...new Set(
      state.quests
        .filter((q) => q.kind === "training" && q.date <= date)
        .map((q) => q.date),
    ),
  ]
    .sort()
    .slice(-3)
    .map((d) => reportFor(d)?.rep)
    .filter((r) => r && !r.baseline)
    .map((r) => r.grade);
  const lowReadiness = state.recovery.filter(
    (r) =>
      daysBetween(date, r.date) >= 0 &&
      daysBetween(date, r.date) < 7 &&
      readiness(r, state.recovery).mode !== "ready",
  ).length;
  const why = deloadSignal({
    date,
    quests: state.quests,
    grades: graded,
    lowReadiness,
    last: state.deload ?? undefined,
    skipped: state.deloadSkip ?? undefined,
  });
  if (!why) return;
  const card = el("div", b, undefined, "light-week suggest");
  el("small", card, "SYSTEM", "sys-tag");
  el(
    "p",
    card,
    {
      grades: t("Your grade fell two sessions in a row.", "เกรดตกติดกัน 2 เซสชัน"),
      readiness: t(
        "Readiness was low on 3 of the last 7 days.",
        "ความพร้อมต่ำ 3 วันใน 7 วันที่ผ่านมา",
      ),
      weeks: t(
        "8 weeks of training without a light week.",
        "ฝึกมา 8 สัปดาห์แล้วยังไม่มีสัปดาห์เบา",
      ),
    }[why] +
      " " +
      t(
        "Suggested: a 7-day light week with half the sets, RIR +2 and the same loads.",
        "แนะนำ: สัปดาห์เบา 7 วัน เซตครึ่งเดียว RIR +2 น้ำหนักเดิม",
      ),
  );
  const row2 = el("div", card, undefined, "program-links");
  btn(
    row2,
    t("Start light week", "เริ่มสัปดาห์เบา"),
    () =>
      save((s) => {
        s.deload = { start: date, end: shiftDay(date, 6) };
      }),
    true,
  );
  btn(row2, t("Not now", "ข้ามไปก่อน"), () =>
    save((s) => {
      s.deloadSkip = date;
    }),
  );
}
/** Progress page: every logged day, newest first; training days open their report. */
let historyAll = false;
function trainingHistory(parent) {
  const b = box(parent, t("Training history", "ประวัติการฝึก"));
  b.id = "training-history";
  historyItems(b);
  return b;
}
function historyItems(b) {
  const dates = [
    ...new Set([
      ...state.quests.map((q) => q.date),
      ...state.sets.filter((s) => !s.warmup).map((s) => s.date),
    ]),
  ]
    .sort()
    .reverse();
  if (!dates.length) {
    msg(b, t("Finished sessions appear here.", "เซสชันที่ฝึกเสร็จจะแสดงที่นี่"));
    return;
  }
  const list = el("div", b, undefined, "history-list");
  let shownWeek = "";
  for (const d of historyAll ? dates : dates.slice(0, 14)) {
    const ws = weekStart(d);
    if (ws !== shownWeek) {
      shownWeek = ws;
      const w = weekSummary(ws);
      if (w) {
        const head = el("button", list, undefined, "history-week");
        head.type = "button";
        el(
          "b",
          head,
          "⚔️ " +
            t("Week of ", "สัปดาห์ ") +
            dayLabel(ws) +
            " · " +
            w.doneDays +
            "/" +
            w.plannedDays +
            t(" days", " วัน"),
        );
        el("span", head, w.volume.toLocaleString() + " kg · +" + w.xp + " XP");
        head.onclick = () => showWeekly(ws);
      }
    }
    const quest = onDate("quests", d)[0];
    const found = reportFor(d);
    const item = el(found ? "button" : "div", list, undefined, "history-item");
    if (found) {
      /** @type {HTMLButtonElement} */ (item).type = "button";
      item.onclick = () => showReport(d);
    }
    const rep = found?.rep;
    el(
      "strong",
      item,
      rep ? rep.grade : "✓",
      "history-grade" + (rep ? " grade-" + rep.grade : " rec"),
    );
    const text = el("div", item);
    el(
      "b",
      text,
      dayLabel(d) +
        " · " +
        (found ? sessionName(found.plan) : t("Recovery mission", "ภารกิจพักฟื้น")),
    );
    if (rep)
      el(
        "span",
        text,
        [
          rep.minutes ? rep.minutes + " min" : "",
          rep.done + "/" + rep.planned + " " + t("sets", "เซต"),
          rep.volume.toLocaleString() + " kg",
          quest?.partial ? t("ended early", "จบก่อนครบ") : "",
          found.quest ? "" : t("not finished", "ยังไม่กดจบ"),
        ]
          .filter(Boolean)
          .join(" · "),
      );
    if (rep?.counts.up) el("em", item, "↑" + rep.counts.up, "up");
  }
  if (!historyAll && dates.length > 14)
    btn(b, t("Show all", "ดูทั้งหมด") + " (" + dates.length + ")", () => {
      historyAll = true;
      render();
    });
}
/** Save a this-week-only plan (dropping ones older than 8 weeks). */
function saveThisWeek(w, letGo = null) {
  const ws = weekStart(date);
  return save((s) => {
    s.weekShifts = Object.fromEntries(
      Object.entries(s.weekShifts ?? {}).filter(
        ([k]) => k >= shiftDay(ws, -56),
      ),
    );
    s.weekShifts[ws] = w;
    if (letGo && letGo > (s.missSkip ?? "")) s.missSkip = letGo;
  });
}
/** Choices of day, each showing what the rest of the week becomes, what is let go and
 * any spacing warning, so a choice never moves something unexpected. */
function dayOptions(parent, options, today, choose) {
  const list = el("div", parent, undefined, "day-options");
  for (const { day, plan, warnings } of options) {
    const b = el("button", list, undefined, "day-option");
    b.type = "button";
    el(
      "b",
      b,
      (day === today + 1 ? t("Tomorrow · ", "พรุ่งนี้ · ") : "") +
        fullDay(day) +
        (warnings.close.length || warnings.long ? " ⚠" : ""),
    );
    el(
      "small",
      b,
      plan.week
        .slice(today)
        .map((m, k) => shortDay(today + k) + " " + t(...days[m]))
        .join(" · "),
    );
    if (plan.dropped.length)
      el(
        "small",
        b,
        t("Let go this week: ", "ปล่อยไปสัปดาห์นี้: ") +
          plan.dropped.map((m) => t(...days[m])).join(", "),
        "warn",
      );
    if (warnings.close.length || warnings.long)
      el(
        "small",
        b,
        warnings.close.length
          ? t("Same muscles on consecutive days", "กล้ามกลุ่มเดียวกันติดกันสองวัน")
          : t(
              "More training days in a row than your plan has",
              "ฝึกติดกันยาวกว่าแผนปกติ",
            ),
        "warn",
      );
    b.onclick = async () => {
      try {
        await choose(plan.week);
      } catch (e) {
        notice.textContent = e.message;
      }
    };
  }
}
const trainedOn = (d) => onDate("quests", d).some((q) => q.kind === "training");
/** Chip when this week's plan was changed (moved or made-up sessions), with undo. */
function thisWeekTools(b) {
  const ws = weekStart(date);
  if (!state.weekShifts?.[ws]) return;
  const chip = el("div", b, undefined, "week-shift");
  el(
    "span",
    chip,
    t(
      "This week's plan was changed. Next week goes back to your normal schedule.",
      "แผนสัปดาห์นี้ถูกปรับ สัปดาห์หน้ากลับเป็นตารางปกติเอง",
    ),
  );
  // Once a moved session has been trained, undo would bring back a "missed" day that was
  // in fact made up, so the change stays.
  const normal = state.profile?.week ?? schedule;
  const locked = state.weekShifts[ws].some(
    (m, i) => m !== normal[i] && trainedOn(shiftDay(ws, i)),
  );
  if (!locked)
    btn(chip, t("Undo", "คืนค่าเดิม"), () =>
      save((s) => {
        delete s.weekShifts[ws];
      }),
    );
}
const SHORT_DAYS = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  th: ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."],
};
const shortDay = (i) => SHORT_DAYS[state.lang === "th" ? "th" : "en"][i];
const FULL_DAYS = {
  en: [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ],
  th: ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"],
};
const fullDay = (i) => FULL_DAYS[state.lang === "th" ? "th" : "en"][i];
const questOn = (d) => onDate("quests", d).length > 0;
const firstQuestDate = () =>
  state.quests.reduce((m, q) => (!m || q.date < m ? q.date : m), "");
/** Planned training days of the week starting `ws`, before `until`, that were not
 * trained: from the first quest on, after the last miss the player let go, and not days
 * stopped for symptoms or pain (those need a review, not a make-up). */
function missedIn(ws, until) {
  const first = firstQuestDate();
  if (!first) return [];
  const week = weekOfDate(state, ws);
  return week
    .map((_, i) => i)
    .filter((i) => {
      const d = shiftDay(ws, i);
      if (
        d >= until ||
        d < first ||
        d <= (state.missSkip ?? "") ||
        !isTrainingMode(week[i]) ||
        trainedOn(d)
      )
        return false;
      const check = onDate("recovery", d)[0];
      return !(
        (check && readiness(check, state.recovery).mode === "stop") ||
        onDate("sets", d).some((x) => x.pain)
      );
    });
}
/** Whole days since the last session for the same muscles, within 4 weeks (null if none). */
function daysSinceRegion(mode, before) {
  const want = regionOf(mode);
  for (let k = 1; k <= 28; k++) {
    const d = shiftDay(before, -k);
    if (!trainedOn(d)) continue;
    if (regionOf(weekOfDate(state, d)[dayIdx(d)]).some((r) => want.includes(r)))
      return k;
  }
  return null;
}
const regionName = (mode) => {
  const r = regionOf(mode);
  return r.length > 1
    ? t("Whole body", "ทั้งตัว")
    : r[0] === "upper"
      ? t("Upper body", "ช่วงบน")
      : t("Legs", "ขา");
};
/** Whether this week's streak shield is free, or used on which day. */
function shieldOf(ws) {
  const used = questStreak().shielded.find(
    (d) => d >= ws && d <= shiftDay(ws, 6),
  );
  return used ?? null;
}
/** One line per day the new plan changes, e.g. "Fri → Rest · Sat → Lower B". */
function planChanges(from, to, start) {
  return to
    .map((m, i) => [m, i])
    .filter(([m, i]) => i >= start && m !== from[i])
    .map(([m, i]) => shortDay(i) + " → " + t(...days[m]))
    .join(" · ");
}
let missPick = false,
  postponeOpen = false;
/** SYSTEM card for a missed quest, at the top of Home and Training. Science basis: weekly
 * sets per muscle drive growth (Pelland 2026), so a session missed this week is made up
 * this week when the same muscles can still get about 48 h between sessions (training
 * near failure can slow recovery for 24–48 h, Morán-Navarro 2017). Last week's misses are
 * closed, not chased: a short gap does not cost muscle (Coleman 2024). */
function missedQuestCard(parent) {
  if (!state.profile) return;
  const r = context().r;
  if (r.mode === "stop") return;
  const ws = weekStart(date);
  const today = dayIdx(date);
  if (!trainedOn(date)) {
    const week = weekOfDate(state, date);
    const next = weekOfDate(state, shiftDay(ws, 7));
    const missed = missedIn(ws, date);
    const blocked = ["recover", "reassess"].includes(r.mode) ? [today] : [];
    const q = missedQuest(week, today, missed, { next, blocked });
    if (q)
      return makeupCard(parent, q, { week, next, missed, blocked, ws, today });
  }
  const thisWeekTrained = Array.from({ length: today + 1 }, (_, i) =>
    shiftDay(ws, i),
  ).some(trainedOn);
  if (thisWeekTrained) return;
  const prev = shiftDay(ws, -7);
  const old = missedIn(prev, ws);
  if (old.length) expiredCard(parent, prev, old);
}
function missedHead(card, title) {
  el("small", card, "SYSTEM", "sys-tag");
  el("p", card, title, "missed-kicker");
}
function makeupCard(parent, q, { week, next, missed, blocked, ws, today }) {
  const card = el(
    "section",
    parent,
    undefined,
    "missed-card" + (q.status === "ready" ? "" : " warn"),
  );
  card.id = "missed-quest";
  missedHead(card, t("Missed quest", "ภารกิจที่พลาด"));
  el("h3", card, t(...days[q.session]));
  // The day it was planned: the latest missed day with this session.
  const from = [...missed].reverse().find((i) => week[i] === q.session);
  const when =
    from === today - 1
      ? t("yesterday", "เมื่อวาน")
      : t("on ", "เมื่อวัน") + fullDay(from);
  const dayName = (j) =>
    j === today + 1
      ? t("tomorrow", "พรุ่งนี้") + " (" + fullDay(j) + ")"
      : t("", "วัน") + fullDay(j);
  const ask = {
    ready: t(
      "You missed this quest " + when + ". Take it on today?",
      "คุณพลาดภารกิจนี้" + when + " จะทำภารกิจนี้วันนี้ไหม?",
    ),
    later: t(
      "You missed this quest " + when + ". Best day to make it up: ",
      "คุณพลาดภารกิจนี้" + when + " วันที่เหมาะจะชดเชย: ",
    ),
    full: t(
      "You missed this quest " +
        when +
        ". No day left this week keeps the same muscles about 48 h apart.",
      "คุณพลาดภารกิจนี้" + when + " สัปดาห์นี้ไม่เหลือวันที่เว้นกล้ามกลุ่มเดียวกันได้ราว 48 ชม.",
    ),
  }[q.status];
  const p = el("p", card, ask, "missed-q");
  if (q.status === "later") el("b", p, dayName(q.day));
  const list = el("ul", card);
  const line = (text, kind = "") => el("li", list, text, kind);
  const rest = daysSinceRegion(q.session, date);
  if (q.status !== "full" && rest !== null)
    line(
      rest >= 2
        ? t(
            regionName(q.session) + " rested " + rest + " days",
            regionName(q.session) + "พักมาแล้ว " + rest + " วัน",
          )
        : t(
            regionName(q.session) +
              " trained yesterday — same muscles need about 48 h",
            regionName(q.session) +
              "เพิ่งเล่นเมื่อวาน กล้ามกลุ่มเดียวกันควรห่างกันราว 48 ชม.",
          ),
      rest >= 2 ? "" : "no",
    );
  if (q.status === "later") {
    const why = {
      run: t(
        "Today would make more training days in a row than your plan has: rest a day first",
        "ถ้าเล่นวันนี้จะฝึกติดกันยาวกว่าแผนปกติ ควรพักก่อน 1 วัน",
      ),
      next: t(
        "Next Monday trains the same muscles",
        "วันจันทร์หน้ามีภารกิจที่ใช้กล้ามกลุ่มเดียวกัน",
      ),
      blocked: t(
        "Today's check-in says recover first",
        "ผลเช็กอินวันนี้แนะนำให้พักฟื้นก่อน",
      ),
      fit: isTrainingMode(q.plan.week[today])
        ? t(
            "Do " +
              days[q.plan.week[today]][0] +
              " today, then this one: both fit this week",
            "ทำ" +
              days[q.plan.week[today]][1] +
              "วันนี้ก่อน แล้วค่อยทำภารกิจนี้ จะได้ครบทั้งสองภารกิจในสัปดาห์นี้",
          )
        : t(
            "Making it up today would push out another session",
            "ถ้าทำวันนี้ จะทำให้ภารกิจอื่นไม่มีที่ลง",
          ),
      recover: "",
    }[q.why];
    if (why) line(why, q.why === "fit" ? "info" : "no");
  }
  if (q.status !== "full") {
    const change = planChanges(week, q.plan.week, 0);
    if (change) line(t("This week: ", "แผนสัปดาห์นี้: ") + change, "info");
    if (q.plan.dropped.length)
      line(
        t("Let go this week: ", "ปล่อยไปสัปดาห์นี้: ") +
          q.plan.dropped.map((m) => t(...days[m])).join(", ") +
          t(
            " (no room that keeps 48 h; one short gap does not cost muscle)",
            " (ไม่มีวันที่เว้นระยะพอ หยุดสั้น ๆ ไม่ทำให้กล้ามหาย)",
          ),
        "info",
      );
    line(
      t(
        "Weekly sets per muscle drive growth: making it up keeps them",
        "จำนวนเซตต่อกล้ามต่อสัปดาห์คือตัวหลักที่ทำให้กล้ามโต การชดเชยช่วยเก็บไว้ครบ",
      ),
      "info",
    );
  } else
    line(
      t(
        "Let it go: one missed session this week does not cost muscle, and next week starts fresh",
        "ข้ามไปได้เลย ขาด 1 ครั้งในสัปดาห์ไม่ทำให้กล้ามหาย สัปดาห์หน้าเริ่มตารางปกติ",
      ),
      "info",
    );
  const run = questStreak();
  const shield = shieldOf(ws);
  line(
    t("Streak ", "สตรีค ") +
      run.current +
      t(" days · ", " วัน · ") +
      (shield
        ? t(
            "shield used on " +
              fullDay(dayIdx(shield)) +
              "; making it up gives it back",
            "ใช้โล่ไปกับวัน" + fullDay(dayIdx(shield)) + " ชดเชยแล้วได้โล่คืน",
          )
        : t("this week's shield is ready", "โล่ของสัปดาห์นี้ยังอยู่")),
    "shield",
  );
  const actions = el("div", card, undefined, "missed-actions");
  const apply = async (w) => {
    missPick = false;
    // Missed days the new plan could not place stay misses: mark them as let go.
    const kept = missed.some((i) => isTrainingMode(w[i]));
    await saveThisWeek(w, kept ? shiftDay(date, -1) : null);
    if (w[today] && isTrainingMode(w[today])) go("training");
  };
  if (q.status === "ready")
    btn(
      actions,
      t("Take the quest today", "รับภารกิจวันนี้"),
      () => apply(q.plan.week),
      true,
    );
  if (q.status === "later")
    btn(
      actions,
      t("Move it to ", "เลื่อนไป") +
        (q.day === today + 1
          ? t("tomorrow", "พรุ่งนี้")
          : t("", "วัน") + fullDay(q.day)),
      () => apply(q.plan.week),
      true,
    );
  if (q.status !== "ready" && !blocked.includes(today))
    btn(actions, t("Play it today anyway", "เล่นวันนี้อยู่ดี"), async () => {
      const w = q.warnings;
      const risky = w.close.length > 0 || w.long;
      if (
        !risky ||
        (await systemConfirm(
          t(
            "Play " + days[q.session][0] + " today?",
            "เล่น" + days[q.session][1] + "วันนี้?",
          ),
          (w.close.length
            ? t(
                "The same muscles land on consecutive days. Performance may be lower; keep the planned RIR. ",
                "กล้ามกลุ่มเดียวกันจะติดกันสองวัน แรงอาจตกลง ให้คุม RIR ตามแผน ",
              )
            : "") +
            (w.long
              ? t(
                  "This makes more training days in a row than your plan has. ",
                  "จะฝึกติดกันยาวกว่าแผนปกติ ",
                )
              : "") +
            (q.anyway.dropped.length
              ? t("Let go this week: ", "ปล่อยไปสัปดาห์นี้: ") +
                q.anyway.dropped.map((m) => t(...days[m])).join(", ")
              : ""),
          t("Play today", "เล่นวันนี้"),
        ))
      )
        await apply(q.anyway.week);
    });
  const later = [];
  for (let j = today + 1; j < 7; j++) later.push(j);
  if (q.status !== "full" && later.length)
    btn(
      actions,
      missPick ? t("Close", "ปิด") : t("Move to another day", "ย้ายไปวันอื่น"),
      () => {
        missPick = !missPick;
        render();
      },
    );
  if (missPick && q.status !== "full")
    dayOptions(
      actions,
      later.map((j) => {
        // Picking a later day means "not today": nothing else moves into today.
        const plan = shiftWeek(week, today, missed, {
          next,
          pin: j,
          blocked: [today],
        });
        return {
          day: j,
          plan,
          warnings: weekWarnings(plan.week, today, next, week, missed),
        };
      }),
      today,
      (w) => apply(w),
    );
  const skip = btn(actions, t("Let this quest go", "ข้ามภารกิจนี้"), async () => {
    if (
      await systemConfirm(
        t(
          "Let " + days[q.session][0] + " go?",
          "ข้าม" + days[q.session][1] + "?",
        ),
        t(
          "It will not be made up this week. One missed session does not cost muscle.",
          "ภารกิจนี้จะไม่ถูกชดเชยในสัปดาห์นี้ ขาด 1 ครั้งไม่ทำให้กล้ามหาย",
        ),
        t("Let it go", "ข้าม"),
        true,
        t("Keep it", "เก็บไว้"),
      )
    )
      await save((s) => {
        s.missSkip = shiftDay(date, -1);
      });
  });
  skip.classList.add(q.status === "full" ? "primary" : "ghost");
}
/** "Not today": move today's session to a later day this week (same rules as a make-up),
 * or let it go. Only before any working set is logged; it uses the weekly shield when the
 * session finds no day. */
function notTodayTools(b, doneToday) {
  const today = dayIdx(date);
  const ws = weekStart(date);
  const week = weekOfDate(state, date);
  if (
    focusMission ||
    doneToday ||
    !isTrainingMode(week[today]) ||
    onDate("sets").some((x) => !x.warmup)
  )
    return;
  if ((state.missSkip ?? "") >= date) {
    el(
      "p",
      b,
      t(
        "You let today's quest go: rest today. Changed your mind? Start it as usual.",
        "ปล่อยภารกิจวันนี้แล้ว พักได้เลย ถ้าเปลี่ยนใจ กดเริ่มภารกิจได้ตามปกติ",
      ),
      "muted let-go-note",
    );
    return;
  }
  const toggle = btn(
    b,
    postponeOpen ? t("Close", "ปิด") : t("Not today", "ไม่ไหววันนี้"),
    () => {
      postponeOpen = !postponeOpen;
      render();
    },
  );
  toggle.classList.add("not-today");
  if (!postponeOpen) return;
  const next = weekOfDate(state, shiftDay(ws, 7));
  const missed = missedIn(ws, date);
  const p = postponeToday(week, today, missed, { next });
  if (!p) return;
  const card = el("section", b, undefined, "missed-card warn postpone");
  card.id = "not-today";
  missedHead(card, t("Move today's quest", "เลื่อนภารกิจวันนี้"));
  el("h3", card, t(...days[p.session]));
  const list = el("ul", card);
  const line = (text, kind = "") => el("li", list, text, kind);
  const region = regionOf(p.session);
  const doneThisWeek = Array.from({ length: today }, (_, i) => i).filter(
    (i) =>
      trainedOn(shiftDay(ws, i)) &&
      regionOf(week[i]).some((r) => region.includes(r)),
  ).length;
  line(
    t(
      regionName(p.session) + " trained " + doneThisWeek + "× this week",
      regionName(p.session) + "เล่นไปแล้ว " + doneThisWeek + " ครั้งในสัปดาห์นี้",
    ),
    doneThisWeek >= 2 ? "" : "info",
  );
  const shield = shieldOf(ws);
  const keepsMiss = (w) => [...missed, today].some((i) => isTrainingMode(w[i]));
  const choose = async (w) => {
    postponeOpen = false;
    const same = w.every((m, i) => m === week[i]);
    if (same)
      await save((s) => {
        s.missSkip = date;
      });
    else await saveThisWeek(w, keepsMiss(w) ? date : null);
  };
  const actions = el("div", card, undefined, "missed-actions");
  if (p.day !== null) {
    line(
      t("Best day: ", "วันที่เหมาะ: ") +
        (p.day === today + 1 ? t("tomorrow (", "พรุ่งนี้ (") : "(") +
        fullDay(p.day) +
        ")",
      "info",
    );
    line(
      p.plan.week
        .slice(today)
        .map((m, k) => shortDay(today + k) + " " + t(...days[m]))
        .join(" · "),
      "info",
    );
    if (p.plan.dropped.length)
      line(
        t("Let go this week: ", "ปล่อยไปสัปดาห์นี้: ") +
          p.plan.dropped.map((m) => t(...days[m])).join(", "),
        "no",
      );
    btn(
      actions,
      t("Move it to ", "เลื่อนไป") +
        (p.day === today + 1
          ? t("tomorrow", "พรุ่งนี้")
          : t("", "วัน") + fullDay(p.day)),
      () => choose(p.plan.week),
      true,
    );
  } else {
    line(
      t(
        "No later day this week keeps the same muscles about 48 h apart",
        "สัปดาห์นี้ไม่มีวันหลังจากนี้ที่เว้นกล้ามกลุ่มเดียวกันได้ราว 48 ชม.",
      ),
      "no",
    );
    line(
      shield
        ? t(
            "This week's shield is already used (" +
              fullDay(dayIdx(shield)) +
              "): the streak restarts",
            "สัปดาห์นี้ใช้โล่ไปแล้ว (วัน" +
              fullDay(dayIdx(shield)) +
              ") ถ้าปล่อยไป สตรีคจะเริ่มนับใหม่",
          )
        : t(
            "This week's shield covers it: the streak stays",
            "โล่ของสัปดาห์นี้กันไว้ให้ สตรีคไม่ดับ",
          ),
      shield ? "no" : "shield",
    );
    line(
      t(
        "One missed session does not cost muscle; next week starts fresh",
        "ขาด 1 ครั้งไม่ทำให้กล้ามหาย สัปดาห์หน้าเริ่มตารางปกติ",
      ),
      "info",
    );
    btn(
      actions,
      t("Let today go and rest", "ปล่อยวันนี้ไป พักได้เลย"),
      () => choose(p.plan.week),
      true,
    );
  }
  if (p.options.length) {
    el("small", actions, t("Or pick a day:", "หรือเลือกวันเอง:"), "muted");
    dayOptions(actions, p.options, today, (w) => choose(w));
  }
}
/** Last week ended with sessions never made up: say it is closed, once, until the first
 * session of the new week. */
function expiredCard(parent, prev, old) {
  const card = el("section", parent, undefined, "missed-card closed");
  card.id = "missed-quest";
  missedHead(card, t("Quest expired", "ภารกิจหมดอายุ"));
  const week = weekOfDate(state, prev);
  el(
    "h3",
    card,
    old.map((i) => t(...days[week[i]]) + " (" + shortDay(i) + ")").join(" · "),
  );
  el(
    "p",
    card,
    t(
      "Last week is over, so these quests are closed. No need to chase them: a short gap does not cost muscle. This week starts from your normal plan.",
      "สัปดาห์ที่แล้วจบแล้ว ภารกิจเหล่านี้ถูกปิด ไม่ต้องตามชดเชย หยุดสั้น ๆ ไม่ทำให้กล้ามหาย สัปดาห์นี้เริ่มตามตารางปกติ",
    ),
    "missed-q",
  );
  const run = questStreak();
  const broke = old.some((i) => {
    const d = shiftDay(prev, i);
    return (
      isTrainingMode(streakMode(d, i)) &&
      !questOn(d) &&
      !run.shielded.includes(d)
    );
  });
  const list = el("ul", card);
  el(
    "li",
    list,
    broke
      ? t(
          "Streak restarted (more than one missed day that week). Now " +
            run.current +
            " days",
          "สตรีคเริ่มนับใหม่ (พลาดเกิน 1 วันในสัปดาห์นั้น) ตอนนี้ " + run.current + " วัน",
        )
      : t(
          "The week's shield kept your streak: " + run.current + " days",
          "ใช้โล่ของสัปดาห์นั้นแล้ว สตรีคยังอยู่: " + run.current + " วัน",
        ),
    broke ? "no" : "shield",
  );
  const actions = el("div", card, undefined, "missed-actions");
  btn(
    actions,
    t("Start the new week", "เริ่มสัปดาห์ใหม่"),
    () =>
      save((s) => {
        s.missSkip = shiftDay(weekStart(date), -1);
      }),
    true,
  );
}
/** Preview of another day this week: do that session today instead (this week only). */
function swapWithToday(b, week, todayIdx, pick, short, shortMode) {
  if (pick <= todayIdx || trainedOn(date) || week[pick] === week[todayIdx])
    return;
  const { week: next, close } = swapDays(week, todayIdx, pick);
  btn(
    b,
    t("Do this today instead (this week only)", "สลับมาทำวันนี้ (เฉพาะสัปดาห์นี้)"),
    () => saveThisWeek(next),
  );
  msg(
    b,
    (close
      ? "⚠ " +
        t(
          "This puts two sessions for the same muscles on consecutive days. Allow about 48 h between them if you can.",
          "แบบนี้จะมีกล้ามกลุ่มเดียวกันสองวันติดกัน ถ้าทำได้ให้ห่างกันประมาณ 48 ชม.",
        ) +
        " "
      : "") +
      t("Today becomes ", "วันนี้จะเป็น ") +
      t(...shortMode[next[todayIdx]]) +
      ", " +
      short[pick] +
      t(" becomes ", " จะเป็น ") +
      t(...shortMode[next[pick]]) +
      ".",
  );
}
function weekPreview(parent) {
  const week = weekOfDate(state, date);
  const todayIdx = (new Date(date + "T12:00:00").getDay() + 6) % 7;
  const pick = previewDay ?? todayIdx;
  const short =
    state.lang === "th"
      ? ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"]
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const shortMode = {
    upperA: ["Up A", "บน A"],
    upperB: ["Up B", "บน B"],
    lowerA: ["Low A", "ล่าง A"],
    lowerB: ["Low B", "ล่าง B"],
    fullA: ["Full A", "ทั้งตัว A"],
    fullB: ["Full B", "ทั้งตัว B"],
    fullC: ["Full C", "ทั้งตัว C"],
    focus: ["Focus", "เน้น"],
    recovery: ["Recov", "ฟื้น"],
    rest: ["Rest", "พัก"],
  };
  const b = box(parent, t("This week", "แผนสัปดาห์นี้"));
  b.id = "week-preview";
  const strip = el("div", b, undefined, "week-strip");
  strip.setAttribute("role", "tablist");
  for (const [i, mode] of week.entries()) {
    const c = el("button", strip, undefined, "week-pill");
    c.type = "button";
    c.setAttribute("role", "tab");
    c.setAttribute("aria-selected", String(i === pick));
    if (i === pick) c.classList.add("on");
    if (i === todayIdx) c.classList.add("today");
    if (mode === "rest" || mode === "recovery") c.classList.add("off");
    el("b", c, short[i]);
    el("span", c, t(...shortMode[mode]));
    // Days already logged this week show ✓ and their grade; tapping opens the report.
    const day = shiftDay(date, i - todayIdx);
    const doneDay = day <= date && onDate("quests", day).length > 0;
    const logged = doneDay ? reportFor(day) : null;
    if (doneDay) {
      c.classList.add("done");
      el("small", c, "✓" + (logged ? " " + logged.rep.grade : ""), "pill-done");
    }
    c.onclick = () => {
      if (logged) showReport(day);
      previewDay = i;
      render();
      document
        .getElementById("week-preview")
        ?.scrollIntoView({ block: "nearest" });
    };
  }
  thisWeekTools(b);
  const d = shiftDay(date, pick - todayIdx);
  const mode = week[pick];
  el(
    "h3",
    b,
    (pick === todayIdx ? t("Today", "วันนี้") : short[pick]) +
      " · " +
      t(...days[mode]),
  );
  const plan = session(
    d,
    state.profile.minutes,
    { mode: "ready", score: null },
    exercises,
    week,
    standingSwaps(state, d),
    state.phase?.level || 0,
    activeProject(state).ref,
    deloadActive(state.deload, d),
  );
  if (!plan.items.length) {
    msg(
      b,
      mode === "recovery"
        ? t(
            "Light day: walk, mobility or easy cardio. Log it as the recovery mission.",
            "วันเบา ๆ: เดิน ยืดเหยียด หรือคาร์ดิโอเบา ๆ แล้วกดยืนยันภารกิจฟื้นตัว",
          )
        : t("Rest day. Sleep and eat well.", "วันพัก นอนให้พอ กินให้ครบ"),
    );
    return;
  }
  const sets = plan.items.reduce((a, i) => a + i.count, 0);
  msg(
    b,
    plan.items.length +
      t(" exercises · ", " ท่า · ") +
      sets +
      t(" sets · about ", " เซต · ประมาณ ") +
      plan.minutes +
      t(" min", " นาที"),
  );
  const list = el("ol", b, undefined, "week-list");
  for (const item of plan.items) {
    const e = exercises.find((x) => x.id === item.id);
    const li = el("li", list);
    el("strong", li, langName(e));
    el(
      "span",
      li,
      item.count +
        " × " +
        itemRange(item, e).join("–") +
        t(" reps", " ครั้ง") +
        " · " +
        restText(e.rest) +
        " · RIR " +
        item.rir,
    );
  }
  swapWithToday(b, week, todayIdx, pick, short, shortMode);
  msg(
    b,
    t(
      "Planned for normal readiness. If your check-in is low, sets are reduced.",
      "แผนนี้คือถ้าความพร้อมปกติ ถ้าเช็คอินแล้วความพร้อมต่ำ ระบบจะลดเซตให้",
    ),
  );
}
let moving = null;
/** Day-by-day schedule: pick each day's session, move a session to another
 * day (the two days swap), and swap exercises inside a session for good. */
function weekEditor(parent) {
  const week = [...(state.profile.week ?? schedule)];
  const names =
    state.lang === "th"
      ? ["จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์", "อาทิตย์"]
      : [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ];
  const b = box(parent, t("Weekly schedule", "ตารางรายสัปดาห์"));
  b.id = "week-editor";
  const today = (new Date(date + "T12:00:00").getDay() + 6) % 7;
  msg(
    b,
    moving === null
      ? t(
          "Tap a session to change it. Tap Move, then the day to put it on. The two days swap.",
          "กดชื่อตารางเพื่อเปลี่ยน · กด ย้าย แล้วแตะวันที่จะวาง สองวันจะสลับกัน",
        )
      : t(
          "Moving " +
            t(...days[week[moving]]) +
            " from " +
            names[moving] +
            ". Tap the day to put it on.",
          "กำลังย้าย " +
            t(...days[week[moving]]) +
            " จากวัน" +
            names[moving] +
            " แตะวันที่จะวาง",
        ),
  );
  const program = programDays(activeProject(state).ref);
  const saveWeek = (w) =>
    save((s) => {
      s.profile.week = w;
      // A new standing schedule replaces any this-week-only change.
      if (s.weekShifts) delete s.weekShifts[weekStart(date)];
    });
  for (const [i, mode] of week.entries()) {
    const card = el(
      "div",
      b,
      undefined,
      "week-day" +
        (i === today ? " today" : "") +
        (moving === i ? " moving" : "") +
        (moving !== null && moving !== i ? " target" : "") +
        (mode === "rest" || mode === "recovery" ? " off" : ""),
    );
    const head = el("div", card, undefined, "week-head");
    el("strong", head, names[i] + (i === today ? t(" · today", " · วันนี้") : ""));
    if (moving !== null) {
      el("span", head, t(...days[mode]), "week-now");
      if (moving === i)
        btn(head, t("Cancel", "ยกเลิก"), () => {
          moving = null;
          render();
        });
      else
        btn(
          head,
          t("Put here", "วางที่นี่"),
          () => {
            const w = [...week];
            [w[moving], w[i]] = [w[i], w[moving]];
            moving = null;
            return saveWeek(w);
          },
          true,
        );
      continue;
    }
    const pick = select(
      head,
      "day" + i,
      "",
      Object.entries(days).map(([k, pair]) => [k, t(...pair)]),
      mode,
    );
    pick.setAttribute("aria-label", names[i]);
    pick.onchange = () => {
      const w = [...week];
      w[i] = pick.value;
      saveWeek(w).catch((e) => {
        notice.textContent = saveError(e);
      });
    };
    btn(head, t("Move", "ย้าย"), () => {
      moving = i;
      render();
      document
        .getElementById("week-editor")
        ?.scrollIntoView({ block: "start" });
    }).setAttribute("aria-label", t("Move ", "ย้าย ") + names[i]);
    if (!program[mode]) continue;
    const d = el("details", card);
    el("summary", d, t("Exercises", "ท่าฝึก") + " · " + program[mode].length);
    const mine = state.programSwaps?.[mode] || {};
    for (const id of program[mode]) {
      const base = exercises.find((x) => x.id === id);
      if (!base) continue;
      const options = [
        base,
        ...base.substitutions.map((x) => exercises.find((e) => e.id === x)),
      ].filter(
        (x) =>
          x &&
          x.unit === "reps" &&
          (x.id === id || !program[mode].includes(x.id)),
      );
      const sw = select(
        d,
        "swap-" + i + "-" + id,
        "",
        options.map((x) => [
          x.id,
          langName(x) + (x.id === id ? "" : t(" (swap)", " (สลับ)")),
        ]),
        mine[id] || id,
      );
      sw.setAttribute("aria-label", langName(base));
      sw.onchange = () =>
        save((s) => {
          s.programSwaps ??= {};
          s.programSwaps[mode] ??= {};
          if (sw.value === id) delete s.programSwaps[mode][id];
          else s.programSwaps[mode][id] = sw.value;
        }).catch((e) => {
          notice.textContent = saveError(e);
        });
    }
    msg(
      d,
      t(
        "Swaps apply to every " + t(...days[mode]) + " day.",
        "ท่าที่สลับใช้กับทุกวันที่เป็น" + t(...days[mode]),
      ),
    );
  }
}
function settings() {
  const p = state.profile || defaults;
  const f = form(main, t("Player profile", "โปรไฟล์ผู้เล่น"), (d) =>
    save((s) => {
      // Prices are hidden for now; keep any stored budget and currency.
      s.profile = {
        budget: s.profile?.budget ?? 100,
        currency: s.profile?.currency ?? "TRY",
        ...d,
        days: Number(d.days),
        // A new number of gym days starts from that day count's template;
        // otherwise the player's own arrangement is kept.
        week:
          s.profile?.week && Number(d.days) === (s.profile.days ?? 4)
            ? s.profile.week
            : weekFor(Number(d.days)),
      };
    }),
  );
  const nameInput = input(
    f,
    "name",
    t("Player name", "ชื่อผู้เล่น"),
    "text",
    p.name || "",
    undefined,
    undefined,
    true,
  );
  nameInput.maxLength = 40;
  for (const [k, en, th, min, max] of [
    ["age", "Age (years)", "อายุ (ปี)", 18, 99],
    ["height", "Height (cm)", "ส่วนสูง (ซม.)", 100, 250],
    ["weight", "Starting weight (kg)", "น้ำหนักเริ่มต้น (กก.)", 30, 350],
    ["target", "Goal weight (kg)", "น้ำหนักเป้าหมาย (กก.)", 30, 350],
    ["kcal", "Daily energy target (kcal)", "พลังงานเป้าหมาย (kcal)", 1200, 6500],
    ["activity", "Activity multiplier", "ตัวคูณกิจกรรม", 1, 2.5],
    ["minutes", "Available minutes", "เวลาที่มี (นาที)", 15, 180],
    ["increment", "Load increment (kg)", "น้ำหนักเพิ่มต่อครั้ง (กก.)", 0.1, 20],
  ])
    n(f, k, en, th, p[k], min, max);
  /** Settings fields live in the form that wraps this grid. */
  const field = (k) =>
    /** @type {HTMLInputElement | null} */ (
      f.closest("form")?.querySelector("[name=" + k + "]")
    );
  const macros = macroPicker(f, {
    t,
    formNames: true,
    // A logged body weight wins; otherwise the weight typed in this form.
    weight: () =>
      (state.profile && loggedWeight()) || field("weight")?.valueAsNumber || 0,
    kcal: () => field("kcal")?.valueAsNumber || 0,
    goal: () => field("goal")?.value || p.goal,
    value: p.kcal
      ? { macro: p.macro, proteinPerKg: p.proteinPerKg, fat: p.fat }
      : undefined,
  });
  for (const k of ["kcal", "weight"])
    field(k)?.addEventListener("input", () => macros.refresh());
  select(
    f,
    "sex",
    t("Resting-energy equation", "สมการพลังงานขณะพัก"),
    [
      ["male", t("Male", "ชาย")],
      ["female", t("Female", "หญิง")],
    ],
    p.sex,
  );
  select(
    f,
    "goal",
    t("Goal", "เป้าหมาย"),
    [
      ["gain", t("Build muscle", "เพิ่มกล้าม")],
      ["cut", t("Lose fat", "ลดไขมัน")],
      ["keep", t("Maintain", "รักษา")],
    ],
    p.goal || "gain",
  );
  select(
    f,
    "life",
    t("Day outside the gym", "ชีวิตประจำวันนอกยิม"),
    [
      ["sit", t("Mostly sitting", "นั่งเป็นหลัก")],
      ["feet", t("On your feet", "ยืนเดินบ่อย")],
      ["physical", t("Physical work", "ใช้แรงงาน")],
    ],
    p.life || "sit",
  );
  select(
    f,
    "days",
    t("Gym days per week", "เข้ายิมกี่วันต่อสัปดาห์"),
    [0, 1, 2, 3, 4, 5, 6, 7].map((d) => [String(d), String(d)]),
    String(p.days ?? 4),
  );
  el(
    "p",
    f,
    t(
      "Changing the number of gym days resets the weekly schedule to the plan for that number. Exercise swaps are kept.",
      "ถ้าเปลี่ยนจำนวนวันเข้ายิม ตารางรายสัปดาห์จะเปลี่ยนเป็นแผนของจำนวนวันนั้น ส่วนท่าที่สลับไว้ยังอยู่",
    ),
    "muted",
  );
  select(
    f,
    "level",
    t("Training experience", "ประสบการณ์เล่นเวท"),
    [
      ["beginner", t("Beginner (under 1 year)", "มือใหม่ (ไม่ถึง 1 ปี)")],
      ["intermediate", t("Intermediate (1–3 years)", "กลาง (1–3 ปี)")],
      ["advanced", t("Advanced (3+ years)", "นาน (3 ปีขึ้นไป)")],
    ],
    p.level || "beginner",
  );
  field("goal")?.addEventListener("change", () => macros.refresh());
  btn(
    f,
    t("Recalculate calories from these answers", "คำนวณแคลใหม่จากคำตอบนี้"),
    () => {
      const v = (k) => field(k)?.value;
      const r = suggestTargets({
        age: Number(v("age")),
        height: Number(v("height")),
        weight: Number(v("weight")),
        sex: v("sex"),
        goal: v("goal"),
        life: v("life"),
        days: Number(v("days")),
        level: v("level"),
      });
      for (const [k, x] of [
        ["kcal", r.kcal],
        ["activity", r.activity],
      ]) {
        const i = field(k);
        if (i) i.value = String(x);
      }
      macros.refresh();
      notice.textContent = t(
        "Suggested " +
          r.kcal +
          " kcal · activity " +
          r.activity +
          ". Macros follow your chosen style. Press Save to keep.",
        "แนะนำ " +
          r.kcal +
          " kcal · ตัวคูณ " +
          r.activity +
          " สารอาหารคิดตามสไตล์ที่เลือก กด Save เพื่อบันทึก",
      );
    },
  );
  if (state.profile) weekEditor(main);
  const effect = box(main, t("Interface effects", "เอฟเฟกต์หน้าจอ"));
  const sound = input(
    effect,
    "rest-sound",
    t("Beep when rest ends", "ส่งเสียงเมื่อพักครบ"),
    "checkbox",
    restSound(),
  );
  sound.onchange = () => {
    try {
      localStorage.setItem(SOUND_KEY, sound.checked ? "on" : "off");
    } catch {
      /* ignore */
    }
  };
  const toggle = input(
    effect,
    "effects",
    t(
      "Celebrate milestones and quest completion",
      "แสดงเอฟเฟกต์เมื่อถึงเป้าหมายหรือจบภารกิจ",
    ),
    "checkbox",
    state.effects !== false,
  );
  toggle.onchange = () =>
    save((s) => {
      s.effects = toggle.checked;
    });
  const shadowToggle = input(
    effect,
    "cardShadow",
    t(
      "Shadow mode: show the player card portrait as a silhouette",
      "โหมดเงา: แสดงรูปบนบัตรผู้เล่นเป็นเงา",
    ),
    "checkbox",
    state.cardShadow === true,
  );
  const bwToggle = input(
    effect,
    "bwLifts",
    t(
      "Main lifts: pull-ups and dips (log added weight in kg) instead of pulldowns and pushdowns",
      "ท่าหลัก: ดึงข้อและดิป (ใส่น้ำหนักถ่วงเป็น กก.) แทนเครื่องดึงและพุชดาวน์",
    ),
    "checkbox",
    state.bwLifts === true,
  );
  bwToggle.onchange = () =>
    save((s) => {
      s.bwLifts = bwToggle.checked;
    });
  shadowToggle.onchange = () =>
    save((s) => {
      s.cardShadow = shadowToggle.checked;
    });
  const weights = el("details", main);
  el(
    "summary",
    weights,
    t("Muscle contribution weights", "ค่าน้ำหนักการมีส่วนร่วมของกล้ามเนื้อ"),
  );
  const pick = select(
    weights,
    "movement",
    t("Movement", "ท่าฝึก"),
    exercises.map((e) => [e.id, langName(e)]),
  );
  const edit = el("div", weights);
  function editWeights() {
    edit.replaceChildren();
    const e = exercises.find((x) => x.id === pick.value);
    const fields = form(edit, langName(e), (values) =>
      save((s) => {
        s.weights ??= {};
        s.weights[e.id] = values;
      }),
    );
    for (const [k, v] of Object.entries(e.weights))
      n(fields, k, ...muscleLabel(k), state.weights?.[e.id]?.[k] ?? v, 0, 1);
  }
  pick.onchange = editWeights;
  editWeights();
  const data = box(main, t("Local data", "ข้อมูลในเครื่อง"));
  btn(data, t("Export backup", "ส่งออกข้อมูล"), exportBackup);
  msg(
    data,
    lastBackup()
      ? t("Last backup: ", "สำรองล่าสุด: ") + dayLabel(lastBackup())
      : t("No backup yet.", "ยังไม่เคยสำรองข้อมูล"),
  );
  const file = input(
    data,
    "backup",
    t("Restore JSON backup", "นำเข้าข้อมูล JSON"),
    "file",
  );
  file.accept = ".json";
  file.onchange = () => file.files.length && restoreBackup(file.files[0]);
  btn(data, t("Erase device data", "ล้างข้อมูลเครื่อง"), async () => {
    if (
      confirm(
        t(
          "Erase all SELF LEVELING data on this device?",
          "ล้างข้อมูล SELF LEVELING ทั้งหมดบนเครื่องนี้หรือไม่",
        ),
      )
    )
      await save(() => fresh());
  });
  msg(
    data,
    t(
      "Optional AI coach, photo scanning, synchronization and wearable connections are unavailable in this build.",
      "รุ่นนี้ยังไม่มีโค้ช AI การสแกนภาพ การซิงก์ และการเชื่อมต่อนาฬิกา",
    ),
  );
  msg(data, t("App version ", "เวอร์ชันแอป ") + buildId);
}
document.getElementById("language").onclick = () =>
  save((s) => {
    s.lang = s.lang === "en" ? "th" : "en";
  }).catch((e) => {
    notice.textContent = e.message;
  });
async function boot() {
  // Constants these read are defined below the module-level lets, so set them here.
  focusPick = readPick();
  try {
    state = await transact();
    // liveDate() needs the records to tell a running session from a finished one.
    date = liveDate();
    // Private registration defaults exist only on Min's own computer (never
    // deployed), so only look for them there, and only before registration.
    // Elsewhere the request would just be a 404 (GitHub Pages).
    if (
      !state.profile &&
      ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
    )
      try {
        const response = await fetch("./local-profile.json", {
          cache: "no-store",
        });
        if (response.ok) defaults = await response.json();
      } catch {
        /* Private defaults are optional on fresh and offline installations. */
      }
    render();
    if (state.profile) pendingWeekly();
    // Ask the browser not to evict local records under storage pressure (Safari, Chrome).
    navigator.storage?.persist?.().catch(() => {});
    if ("serviceWorker" in navigator) {
      const previousWorker = navigator.serviceWorker.controller;
      // A new version took over. Reload straight away when the app is in the
      // background; otherwise show a bar above everything (including the
      // first-run screens) and reload the next time the app comes back.
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!previousWorker || updateReady) return;
        updateReady = true;
        if (document.hidden) return location.reload();
        const bar = el("button", document.body, undefined, "update-bar");
        bar.type = "button";
        bar.textContent = t(
          "New version ready · tap to update",
          "มีเวอร์ชันใหม่ · แตะเพื่ออัปเดต",
        );
        bar.onclick = () => location.reload();
      });
      navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .then((reg) => {
          swReg = reg;
          if (previousWorker && navigator.onLine) reg.update().catch(() => {});
        })
        .catch(() => {
          notice.textContent = t(
            "Offline setup unavailable.",
            "ไม่สามารถตั้งค่าออฟไลน์ได้",
          );
        });
    }
  } catch (e) {
    notice.textContent =
      t("Local storage could not open. ", "ไม่สามารถเปิดที่เก็บข้อมูลในเครื่อง ") +
      e.message;
  }
}
let swReg = null;
let updateReady = false;
// iPhone home-screen apps resume instead of relaunching, so check for a new
// version every time the app comes back to the screen.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (updateReady) return location.reload();
  if (navigator.onLine) swReg?.update().catch(() => {});
});
document.addEventListener("visibilitychange", async () => {
  syncWakeLock();
  if (!document.hidden && date !== liveDate()) {
    date = liveDate();
    state = await transact();
    render();
  }
});
boot();
