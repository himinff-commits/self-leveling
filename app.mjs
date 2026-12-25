import { liftChanges, weightTrack } from "./progress.mjs";
import {
  command,
  progressView,
  sessionTrend,
  statusHero,
  trend,
} from "./command.mjs";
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
  dateText,
} from "./interface.mjs";
import {
  checkinQuestions,
  checkinResult,
  levelWord,
  startAnswers,
} from "./checkin.mjs";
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
  isOldSixDays,
  upperFocusWeek,
  isUpperFocus,
  seesUpperFocus,
  dayChoices,
  thirdSetOn,
  weekVolume,
  RAMP_DAYS,
  deloadActive,
  deloadSignal,
  itemSetIds,
  warmupSets,
  warmupItems,
  readiness,
  FULL_PLAN,
  session,
  progression,
  nextLoad,
  loadIsStale,
  shiftWeek,
  swapDays,
  missedQuest,
  postponeToday,
  firstDayToday,
  weekWarnings,
  regionOf,
  itemRange,
  phaseRules,
  estimateStrength,
  swapChoices,
  cutProblem,
  healthyFloor,
  volume,
  nutrition,
  calories,
  weekMean,
  calorieReview,
  reviewDays,
  usualMeals,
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
  suggestTarget,
  suggestTargets,
  BASELINE_LIFTS,
  setStart,
  stepLoad,
  stepReps,
  firstLoadReps,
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
import { references, shownStudies } from "./evidence.mjs";
import { evidenceTh, designTh, confidenceTh } from "./evidence-th.mjs";
import { planWhy } from "./plan-why.mjs";
import {
  fresh,
  isMemoryOnly,
  storedDocument,
  transact,
  validate,
} from "./storage.mjs";
import { TABS, watchSwipe } from "./swipe.mjs";
import { rirChips, stepField } from "./setform.mjs";
const main = document.querySelector("main"),
  nav = document.querySelector("nav"),
  notice = document.querySelector("#message");
let state = fresh(),
  page = "home",
  date = isoDay(),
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
/** Sections of the long pages. On the phone one shows at a time; wide screens show all. */
const SECTIONS = {
  training: [
    ["Today", "วันนี้"],
    ["This week", "สัปดาห์นี้"],
    ["Exercises", "ท่าละเอียด"],
    ["Log", "จดเซต"],
  ],
  status: [
    ["Overview", "ภาพรวม"],
    ["Log", "จดค่า"],
    ["Analysis", "วิเคราะห์"],
  ],
  settings: [
    ["Profile", "โปรไฟล์"],
    ["Schedule", "ตาราง"],
    ["App", "แอป"],
  ],
};
let section = 0;
let collapsed = false,
  drawerOpen = false,
  focusMission = false,
  /** Focus mode: base id of the exercise card being previewed (null = the active one). */
  /** @type {string | null} */ focusView = null,
  /** Focus mode: exercise the player chose to do next today ("Do this one now"). */
  focusPick = { date: "", base: "" };
// Workout clock survives page changes and reloads during a session (per device, per day).
const WORKOUT_KEY = "self-leveling-workout";
/** Today's date, except while a workout that started yesterday is still running:
 * started less than 6 hours ago with at least one set logged that day (or less than an
 * hour ago, still warming up), and that day's training quest not yet claimed. Then the
 * session keeps its date, so sets after midnight stay in the same session. A stale marker
 * (quest done, or long past) is cleared. */
function liveDate() {
  const today = isoDay();
  try {
    const v = JSON.parse(localStorage.getItem(WORKOUT_KEY) || "null");
    if (v && v.date < today) {
      const logged = state?.sets?.some((s) => s.date === v.date);
      const running =
        Date.now() - v.start < (logged ? 6 : 1) * 3600e3 &&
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
/** The set just taken back with "Undo" on the workout card, or null. */
/** @type {{ id: string, sets: number, load: number, reps: number, rir: number } | null} */
let takenBack = null;
function pauseWorkout() {
  const v = workoutClock();
  if (!v || v.pausedAt) return;
  const now = Date.now();
  // The rest that is cut here waits with the clock, so it also survives a restart.
  const rest =
    restUntil > now ? { left: restUntil - now, done: now - restFrom } : null;
  setRest(0);
  writeClock({ ...v, pausedAt: now, ...(rest && { rest }) });
}
/** `bringRest`: bring back a rest countdown cut by the pause (not when a new set has
 * just started its own rest). */
function resumeWorkout(bringRest = true) {
  const v = workoutClock();
  if (!v?.pausedAt) return;
  writeClock({
    date: v.date,
    start: v.start,
    paused: (v.paused ?? 0) + Date.now() - v.pausedAt,
  });
  if (v.rest && bringRest)
    setRest(Date.now() + v.rest.left, Date.now() - v.rest.done);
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
  upperPush: ["Upper A · push", "ช่วงบน A · ดัน"],
  upperPull: ["Upper B · pull", "ช่วงบน B · ดึง"],
  legsShort: ["Short legs + arms", "ขาสั้น + แขน"],
  recovery: ["Active recovery", "ฟื้นตัวเบา ๆ"],
  rest: ["Rest", "พัก"],
};
const reasons = {
  ready: ["Good to go. Train as planned.", "พร้อมฝึกตามตาราง"],
  reduce: ["Reduced sets after check-in", "ยังฟื้นไม่เต็มที่ วันนี้ลดเซตให้แล้ว"],
  stop: [
    "Suspend training. Seek medical assessment for warning symptoms. Seek urgent help for current chest pain, fainting or severe breathing difficulty.",
    "หยุดฝึก แล้วไปให้หมอตรวจ ถ้าเจ็บหน้าอก เป็นลม หรือหายใจลำบากมาก ให้เรียกรถพยาบาลทันที",
  ],
  unknown: [
    "Check in first, and the app sets your plan for today",
    "เช็กอินก่อน แล้วแอปจะจัดแผนวันนี้ให้",
  ],
  reassess: [
    "Persistent decline and poor recovery. Rest and reassess.",
    "แรงตกต่อเนื่องและยังฟื้นไม่ทัน พักก่อน แล้วค่อยเช็กอินใหม่",
  ],
  recover: ["Recovery day based on your check-in", "เช็กอินแล้วยังไม่พร้อม วันนี้พักก่อน"],
};
const langName = (e) => (state.lang === "th" ? e.nameTh : e.name);
/** Amounts with their unit in the player's language. */
const kg = (x) => x + t(" kg", " กก.");
const min = (x) => x + t(" min", " นาที");
const num = (x) =>
  Math.round(x).toLocaleString(state.lang === "th" ? "th-TH" : "en-GB");
const secs = (x) => x + t(" s", " วิ");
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
  // One tap at a time: a second tap while the first is still being saved does nothing.
  let busy = false;
  b.onclick = async () => {
    if (busy) return;
    busy = true;
    try {
      await fn();
    } catch (e) {
      notice.textContent = saveError(e);
    } finally {
      busy = false;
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
/** Records of one day. Indexed once per saved state (every save replaces the state
 * object): XP and the streak ask for every day, and searching two years of records each
 * time made saving slow. */
let dayIndex = { of: null, days: {} };
function onDate(key, d = date) {
  if (dayIndex.of !== state) dayIndex = { of: state, days: {} };
  let days = dayIndex.days[key];
  if (!days) {
    days = dayIndex.days[key] = new Map();
    for (const x of state[key])
      if (days.has(x.date)) days.get(x.date).push(x);
      else days.set(x.date, [x]);
  }
  return days.get(d) ?? [];
}
/** Open a page; `tab` picks one of its sections on the phone (see pageTabs). */
function go(v, tab = 0) {
  page = v;
  section = tab;
  previewDay = null;
  missPick = false;
  postponeOpen = false;
  drawerOpen = false;
  focusMission = false;
  mealEdit = "";
  foodYesterday = false;
  window.scrollTo(0, 0);
  notice.textContent = "";
  render();
}
function context() {
  const r = onDate("sets").some((s) => s.pain)
    ? { mode: "stop", score: null }
    : readiness(onDate("recovery")[0], state.recovery);
  return { r, plan: planWith(r) };
}
/** Today's plan at a given readiness. */
const planWith = (r) =>
  session(
    date,
    state.profile.minutes,
    r,
    exercises,
    weekOfDate(state, date),
    standingSwaps(state, date),
    phaseOn(state, date),
    activeProject(state).ref,
    deloadActive(state.deload, date),
    thirdSetOn(state, date),
  );
const setsIn = (plan) => plan.items.reduce((a, i) => a + i.count, 0);
/** Says that the check-in took sets off today's plan, or "" when it did not. With `score`
 * it also says why; the window shows the score itself. */
function cutText({ r, plan }, score = true) {
  if (r.mode !== "reduce" || !plan.items.length) return "";
  const now = setsIn(plan),
    full = setsIn(planWith({ mode: "ready", score: null }));
  if (now >= full) return "";
  const cut = t(
    "Cut to " + now + " of " + full + " sets today.",
    "วันนี้ลดเหลือ " + now + " จาก " + full + " เซต",
  );
  // The tick "performance has declined" cuts the plan at any score.
  if (r.score >= FULL_PLAN && onDate("recovery")[0]?.decline)
    return cut + t(" You said performance is down.", " เพราะช่วงนี้แรงตก");
  return score
    ? cut + t(" Readiness " + r.score + "/100", " ความพร้อม " + r.score + "/100")
    : cut;
}
/** Swaps that apply on a date: bodyweight preference, then the player's standing
 * swaps for that session type, then one-off swaps made on the day itself. */
/** The plan for the week that contains `d`: a this-week-only change if one was made
 * (moved or swapped sessions), otherwise the player's normal weekly schedule. */
function weekOfDate(s, d) {
  return s.weekShifts?.[weekStart(d)] ?? s.profile?.week ?? schedule;
}
/** The training phase in force on a day: before the current phase started, the one below. */
const phaseOn = (s, d) =>
  Math.max(0, (s.phase?.level || 0) - (d < (s.phase?.since ?? "") ? 1 : 0));
/** The upper-body plan is chosen. The week it starts in still holds the old days, so the
 * chosen week counts as well as the one shown. */
const onUpperPlan = (s, week) =>
  isUpperFocus(week) || isUpperFocus(s.profile?.week);
function standingSwaps(s, d) {
  const day = weekOfDate(s, d)[(new Date(d + "T12:00:00").getDay() + 6) % 7];
  return {
    ...(s.bwLifts ? BW_SWAPS : {}),
    ...(s.programSwaps?.[day] || {}),
    ...(s.swaps?.[d] || {}),
  };
}
/** Latest body weight logged on or before a day (the viewed one by default), or null. */
let weighIns = { of: null, list: [] };
function loggedWeight(d = date) {
  if (weighIns.of !== state)
    weighIns = {
      of: state,
      list: state.measures
        .filter((m) => Number.isFinite(m.weight))
        .sort((a, b) => a.date.localeCompare(b.date)),
    };
  const { list } = weighIns;
  let from = 0,
    to = list.length;
  while (from < to) {
    const mid = (from + to) >> 1;
    if (list[mid].date <= d) from = mid + 1;
    else to = mid;
  }
  return list[from - 1]?.weight ?? null;
}
function currentWeight() {
  return loggedWeight() ?? state.profile.weight;
}
function totals(d) {
  return onDate("meals", d).reduce(
    (a, m) => ({
      protein: a.protein + m.protein,
      carbs: a.carbs + m.carbs,
      fat: a.fat + m.fat,
      kcal: a.kcal + calories(m),
      cost: a.cost + m.cost,
    }),
    { protein: 0, carbs: 0, fat: 0, kcal: 0, cost: 0 },
  );
}
/** Day of the week, 0 = Monday. */
const dayIdx = (d) => (new Date(d + "T12:00:00").getDay() + 6) % 7;
/** Days that count as trained: the quest was claimed or, once the day is over, working
 * sets were logged. Forgetting to press Finish is not a missed workout. */
const realSet = (s) => !s.warmup && !s.pain && s.technique;
const trainedOn = (d) =>
  onDate("quests", d).some((q) => q.kind === "training") ||
  (d < date && onDate("sets", d).some(realSet));
/** The plan for a day as the streak sees it: a planned training day whose check-in said
 * not to train (low readiness or symptoms), or that ended with a set marked as pain,
 * counts as a recovery day — the app told the player to rest, so it neither uses the
 * shield nor breaks the streak. */
function streakMode(iso, i) {
  const m = weekOfDate(state, iso)[i];
  if (!isTrainingMode(m)) return m;
  if (onDate("sets", iso).some((s) => s.pain)) return "recovery";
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
        [
          ...state.quests.map((q) => q.date),
          ...state.sets
            .filter((s) => s.date < date && realSet(s))
            .map((s) => s.date),
        ],
        streakMode,
        date,
      ),
    };
  return streakCache.run;
}
/** Calorie and macro targets on day `d`. Changing the target later must not change which
 * past days met it, so older calories and protein are kept in `oldTargets` with their last
 * day. Fat has no history, so carbs of a past day follow today's fat. */
function targetOn(d) {
  const old = state.oldTargets?.find((x) => x.to >= d);
  const { kcal, proteinPerKg, weight } = old ?? state.profile;
  const { protein, carbs, fat } = nutrition(
    { ...state.profile, kcal, proteinPerKg },
    loggedWeight(d) ?? weight,
  );
  return { kcal, protein, carbs, fat };
}
/** Within 10 % of the calorie target counts as eating on target. */
const onTarget = (kcal, goal) => Math.abs(kcal - goal) <= goal * 0.1;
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
        const goal = targetOn(d);
        return {
          done: Boolean(quest),
          kind: quest?.kind,
          partial: quest?.partial === true,
          bonus: quest ? (bonus[d] ?? 0) : 0,
          side: onDate("sides", d).reduce(
            (a, x) => a + (SIDE_QUESTS[x.kind]?.xp ?? 0),
            0,
          ),
          measure: onDate("measures", d).length > 0,
          protein: sum.protein >= goal.protein,
          calorie: onTarget(sum.kcal, goal.kcal),
        };
      }),
  );
}
const hunterRank = () =>
  state.profile
    ? hunterProfile(withBaseline(state, date), date, currentWeight())?.rank
    : null;
/** An error whose message is already written for the player. */
class PlainError extends Error {}
function saveError(err) {
  const m = String(err?.message || err);
  if (err instanceof PlainError) return m;
  if (err?.name === "StorageError")
    return t(
      "Not saved: this phone would not open the app's storage. Close the app and open it again.",
      "ยังไม่ได้บันทึก: เครื่องเปิดที่เก็บข้อมูลของแอปไม่ได้ ลองปิดแอปแล้วเปิดใหม่",
    );
  if (err?.name === "QuotaExceededError" || /quota/i.test(m))
    return t(
      "Not saved: this phone is out of storage. Free some space, then try again.",
      "ยังไม่ได้บันทึก: พื้นที่ในเครื่องเต็ม ลบไฟล์ที่ไม่ใช้แล้วลองใหม่",
    );
  if (["InvalidStateError", "UnknownError"].includes(err?.name))
    return t(
      "Not saved: the connection to this phone's storage dropped. Try again.",
      "ยังไม่ได้บันทึก: การเชื่อมต่อกับที่เก็บข้อมูลในเครื่องหลุด ลองอีกครั้ง",
    );
  if (/meals record/i.test(m))
    return t(
      "Could not save: give the meal a name and check its numbers.",
      "บันทึกไม่ได้: ใส่ชื่ออาหาร แล้วเช็กตัวเลขอีกที",
    );
  if (/(sets|recovery|measures|quests) record/i.test(m))
    return t(
      "Could not save: one of the numbers is outside the range the app accepts.",
      "บันทึกไม่ได้: มีตัวเลขที่อยู่นอกช่วงที่แอปรับได้",
    );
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
/** A choice that could not be saved: draw the page again from what is stored, and say so. */
function notSaved(err) {
  render();
  notice.textContent = saveError(err);
}
/** Android's back button (and the edge swipe on iPhone): close the window on top, then the
 * menu, then leave the workout or the page, and only from Home the app. One spare history
 * entry stands for "there is something to go back from". */
let backArmed = Boolean(history.state?.inside);
if (!history.state) history.replaceState({ base: true }, "");
function armBack() {
  if (backArmed) return;
  if (page === "home" && !drawerOpen && !openWindows.length) return;
  backArmed = true;
  history.pushState({ inside: true }, "");
}
addEventListener("popstate", (e) => {
  // Only a step back to the start; a jump link ("Skip to content") also fires this.
  if (!e.state?.base) return;
  backArmed = false;
  if (openWindows.length) openWindows.at(-1).dismiss();
  else if (drawerOpen) {
    drawerOpen = false;
    render();
  } else if (focusMission) document.getElementById("exit-focus")?.click();
  else if (page !== "home") go("home");
  armBack();
});
/** Windows on screen, last one on top. */
const openWindows = [];
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") openWindows.at(-1)?.dismiss();
});
/** Make `back` a real modal: the page behind cannot be reached (keyboard, screen reader),
 * Escape closes only the top window, and focus returns to where it was. Returns the
 * function that takes the window down; `dismiss` is what Escape and the backdrop do. */
function asWindow(back, dismiss) {
  const opener = /** @type {HTMLElement | null} */ (document.activeElement);
  const behind = [.../** @type {any} */ (document.body.children)].filter(
    (x) => x !== back && !x.inert,
  );
  for (const x of behind) x.inert = true;
  const own = { dismiss };
  openWindows.push(own);
  armBack();
  // The second tap of a double tap is not "close": neither on the button that opened the
  // window, nor on one that put something smaller in its place (Save check-in → result).
  let drawnAt = performance.now();
  const redrawn = new MutationObserver(() => {
    drawnAt = performance.now();
  });
  for (const x of [back, ...back.children])
    redrawn.observe(x, { childList: true });
  back.onclick = (e) => {
    if (e.target === back && performance.now() - drawnAt > 400) dismiss();
  };
  return () => {
    redrawn.disconnect();
    openWindows.splice(openWindows.indexOf(own), 1);
    for (const x of behind) x.inert = false;
    back.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };
}
/** Put a block of the page (the part of it that stands directly in main) in a section. */
function inSection(n, node) {
  let block = node;
  while (block && block.parentElement !== main) block = block.parentElement;
  if (block) block.dataset.section = String(n);
  return node;
}
/** The row of sections at the top of a long page. Blocks without a section belong to the
 * first one, except those marked "all" (reminders, the finish button). */
function pageTabs() {
  const names = SECTIONS[page];
  if (!names || focusMission || !state.profile) return;
  const blocks = /** @type {HTMLElement[]} */ (
    [...main.children].filter((e) => !e.matches(".page-head"))
  );
  const of = (e) => e.dataset.section ?? "0";
  const used = names
    .map((name, i) => ({ name, i }))
    .filter(({ i }) => blocks.some((e) => of(e) === String(i)));
  if (used.length < 2) return;
  if (!used.some(({ i }) => i === section)) section = used[0].i;
  const strip = document.createElement("div");
  strip.className = "page-tabs";
  strip.setAttribute("role", "tablist");
  strip.setAttribute("aria-label", t(...titles[page]));
  const show = (n) => {
    section = n;
    for (const b of /** @type {any} */ (strip.children))
      b.setAttribute("aria-selected", String(b.dataset.at === String(n)));
    for (const e of blocks)
      e.classList.toggle("other-section", !["all", String(n)].includes(of(e)));
  };
  for (const { name, i } of used) {
    const b = btn(strip, t(...name), () => {
      show(i);
      if (strip.getBoundingClientRect().top < 0)
        strip.scrollIntoView({ block: "start" });
    });
    b.dataset.at = String(i);
    b.setAttribute("role", "tab");
  }
  const first = blocks.find((e) => of(e) !== "all") ?? blocks[0];
  first.before(strip);
  show(section);
}
/** In-app SYSTEM window that asks before a quest is marked done.
 * SYSTEM confirmation window. With `safe`, the highlighted, focused button is the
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
      takeDown();
      resolve(v);
    };
    const takeDown = asWindow(back, () => done(false));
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
    // Never more than 2.5 seconds in all: the player is waiting for what comes after it.
    setTimeout(
      close,
      (end > startLevel ? 2400 : 2100) - (performance.now() - t0),
    );
  };
  const dur = 900,
    t0 = performance.now();
  if (reduce) return finish();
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
const savedText = () => t("Saved on this device.", "บันทึกบนอุปกรณ์แล้ว");
/** Records that can earn XP. A changed setting or a restored backup is not a reward. */
const earning = (s) =>
  s.quests.length + s.meals.length + s.measures.length + s.recovery.length;
/** @param {(s: any) => any} fn @param {{ quiet?: boolean }} [o] quiet: no reward effects */
async function save(fn, { quiet = false } = {}) {
  const previous = !quiet && state.profile ? xp() : null;
  const previousRank = hunterRank();
  const had = earning(state);
  state = await transact(fn);
  if (earning(state) <= had) quiet = true;
  if (!state.profile && !["library", "science", "home"].includes(page))
    page = "settings";
  render();
  notice.textContent = isMemoryOnly()
    ? t(
        "Not kept: this browser blocks storage, so records are lost when you close it.",
        "เก็บไม่ได้: เบราว์เซอร์นี้ปิดการเก็บข้อมูล ปิดหน้านี้แล้วข้อมูลจะหาย",
      )
    : savedText();
  if (state.effects !== false && previous && !quiet && state.profile) {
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
          phaseOn(s, date),
          activeProject(s).ref,
          deloadActive(s.deload, date),
          thirdSetOn(s, date),
        ),
      });
    }
  })
    .then(() => {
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
          notice.textContent = t(
            "Target weight recorded",
            "บันทึกน้ำหนักถึงเป้าหมาย",
          );
          notice.classList.add("celebrate");
        }
      }
    })
    .then(() => item);
}
/** An undo behind the message on screen; it goes away with the message. */
function offerUndo(fn) {
  btn(notice, t("Undo", "เลิกทำ"), fn).className = "undo";
}
/** Remove one logged entry (a set or a meal typed wrong), after asking. */
async function removeEntry(key, entry, label) {
  if (
    await systemConfirm(
      t("Delete this entry?", "ลบรายการนี้?"),
      label,
      t("Delete", "ลบ"),
      true,
      t("Keep it", "เก็บไว้"),
    )
  )
    await save(
      (s) => {
        s[key] = s[key].filter((x) => x.id !== entry.id);
      },
      { quiet: true },
    );
}
const setText = (s) => t(...loadText(s.exercise, s.load)) + " × " + s.reps;
/** Several sets of one exercise, each load once: "40 kg × 10, 9 · 42.5 kg × 8". */
const setsText = (sets) =>
  sets
    .map((s, i) =>
      i && sets[i - 1].load === s.load
        ? ", " + s.reps
        : (i ? " · " : "") + setText(s),
    )
    .join("");
const BODY_SIZES = [
  ["waist", "Waist", "เอว"],
  ["chest", "Chest", "อก"],
  ["arm", "Arm", "แขน"],
  ["shoulder", "Shoulders", "ไหล่"],
];
/** The weigh-in the player started from: it is the starting weight, so it can be corrected
 * but not deleted. */
const firstWeighIn = (s) =>
  s.measures.reduce((a, m) => (!a || m.date < a.date ? m : a), null);
/** A weigh-in in a small window: from the mission on Home, from Player status, and to
 * correct an old one. `typed`: numbers to go on with, after "no, go back". */
function weighIn(day = date, typed = undefined) {
  const old = state.measures.find((m) => m.date === day);
  const before = [...state.measures]
    .filter((m) => m.date < day)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  // Near the top, so that the phone's keyboard leaves Save in sight.
  const back = el("div", document.body, undefined, "sys-modal at-top");
  const win = /** @type {HTMLFormElement} */ (
    el("form", back, undefined, "sys-window weigh-in")
  );
  win.noValidate = true;
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-modal", "true");
  el("small", win, "SYSTEM", "sys-tag");
  const h = el("h2", win, t("Weigh in", "ชั่งน้ำหนัก"));
  h.id = "weigh-title";
  win.setAttribute("aria-labelledby", "weigh-title");
  el(
    "p",
    win,
    dayLabel(day) +
      (before ? " · " + t("last time ", "ครั้งก่อน ") + kg(before.weight) : ""),
    "muted",
  );
  const field = (parent, k, en, th, unit, min, max, required = false) => {
    const l = el("label", parent, t(en, th) + " (" + unit + ")");
    const i = /** @type {HTMLInputElement} */ (el("input", l));
    Object.assign(i, {
      type: "number",
      name: k,
      step: "any",
      min: String(min),
      max: String(max),
      inputMode: "decimal",
      required,
      value: (typed ?? old)?.[k] ?? "",
    });
    const last = before?.[k];
    if (last) i.placeholder = String(last);
    return i;
  };
  const both = el("div", win, undefined, "weigh-main");
  const weight = field(
    both,
    "weight",
    "Weight",
    "น้ำหนัก",
    t("kg", "กก."),
    30,
    350,
    true,
  );
  const cm = t("cm", "ซม.");
  const [first, ...others] = BODY_SIZES;
  field(
    both,
    first[0],
    first[1] + ", optional",
    first[2] + " ไม่บังคับ",
    cm,
    1,
    300,
  );
  const more = el("details", win);
  el("summary", more, t("Chest, arm, shoulders", "วัดอก แขน ไหล่ด้วย"));
  const grid = el("div", more, undefined, "weigh-more");
  for (const [k, en, th] of others) field(grid, k, en, th, cm, 1, 300);
  more.open = others.some(([k]) => (typed ?? old)?.[k]);
  const row2 = el("div", win, undefined, "sys-actions");
  const close = () => takeDown();
  const takeDown = asWindow(back, close);
  btn(row2, t("Cancel", "ยกเลิก"), close);
  const ok = el("button", row2, t("Save", "บันทึก"), "primary");
  ok.type = "submit";
  if (old && old.id !== firstWeighIn(state)?.id)
    btn(win, t("Delete this entry", "ลบรายการนี้"), async () => {
      takeDown();
      await removeEntry(
        "measures",
        old,
        dayLabel(old.date) + " · " + kg(old.weight),
      );
    }).classList.add("quiet-link");
  win.onsubmit = async (e) => {
    e.preventDefault();
    const inputs = [...win.querySelectorAll("input")];
    const wrong = inputs.find((i) => !i.checkValidity());
    if (wrong) {
      wrong.closest("details")?.setAttribute("open", "");
      wrong.reportValidity();
      return;
    }
    const v = Object.fromEntries(
      inputs.map((i) => [i.name, i.value === "" ? null : i.valueAsNumber]),
    );
    ok.disabled = true;
    takeDown();
    const near = before ?? old;
    // 82 for 62 would bend the trend, the rank and the protein target.
    if (
      near &&
      Math.abs(v.weight - near.weight) > near.weight * 0.1 &&
      Math.abs(daysBetween(day, near.date)) < 60 &&
      !(await systemConfirm(
        t("Is " + v.weight + " kg right?", v.weight + " กก. ถูกไหม?"),
        t("Last time: ", "ครั้งก่อน: ") + kg(near.weight),
        t("Yes, save it", "ถูกแล้ว บันทึกเลย"),
        true,
        t("No, go back", "ไม่ใช่ กลับไปแก้"),
      ))
    )
      return weighIn(day, v);
    try {
      await save((s) => {
        const start = firstWeighIn(s);
        const mine = s.measures.find((m) => m.date === day);
        // Correcting the first weigh-in corrects the starting weight that came from it.
        if (mine && mine.id === start?.id && s.profile.weight === mine.weight)
          s.profile.weight = v.weight;
        if (mine) Object.assign(mine, v);
        else s.measures.push({ id: crypto.randomUUID(), date: day, ...v });
      });
    } catch (err) {
      notice.textContent = saveError(err);
    }
  };
  weight.focus({ preventScroll: true });
}
/** Weight against the plan in words: [the answer, what it means, needs a look at food]. */
function trackText(w) {
  const p = state.profile,
    goal = p.goal || "gain";
  const rate = Math.abs(w.perWeek ?? 0)
    .toFixed(2)
    .replace(/0$/, "");
  const pace =
    Math.abs(w.perWeek ?? 0) < 0.05
      ? t("Weight is steady", "น้ำหนักคงที่")
      : w.perWeek > 0
        ? t("Up " + rate + " kg a week", "ขึ้นสัปดาห์ละ " + rate + " กก.")
        : t("Down " + rate + " kg a week", "ลงสัปดาห์ละ " + rate + " กก.");
  if (w.state === "stale")
    return [
      t(
        "No weigh-in for " + w.days + " days",
        "ไม่ได้ชั่งน้ำหนักมา " + w.days + " วัน",
      ),
      t(
        "Once a week is enough to see whether you are on plan.",
        "ชั่งสัปดาห์ละครั้งก็พอ จะเห็นว่าไปตามแผนไหม",
      ),
      false,
    ];
  if (w.state === "wait")
    return [
      t("Too few weigh-ins to judge", "ชั่งน้อยไป ยังบอกแนวโน้มไม่ได้"),
      w.missing
        ? t(
            "Weigh yourself " +
              w.missing +
              " more " +
              (w.missing === 1 ? "time" : "times") +
              ", spread over two weeks.",
            "ชั่งอีก " + w.missing + " ครั้ง ให้ห่างกันรวม 2 สัปดาห์",
          )
        : t(
            "Keep weighing in for " +
              w.days +
              " more " +
              (w.days === 1 ? "day." : "days."),
            "ชั่งต่ออีก " + w.days + " วัน",
          ),
      false,
    ];
  if (w.state === "reached")
    return [
      t("Goal weight reached", "ถึงน้ำหนักเป้าหมายแล้ว"),
      pace + t(". Set the next goal in Settings.", " ตั้งเป้าใหม่ได้ที่หน้าตั้งค่า"),
      false,
    ];
  if (w.state === "good" && goal === "keep")
    return [
      t("Weight is steady, on plan", "น้ำหนักทรงตัว ตามแผน"),
      Math.abs(w.perWeek) < 0.05
        ? ""
        : pace + t(", within the normal range.", " ยังอยู่ในช่วงปกติ"),
      false,
    ];
  if (w.state === "good")
    return [
      pace + t(", on plan", " ตามแผน"),
      w.weeks
        ? t(
            "About " + w.weeks + " weeks to " + p.target + " kg at this pace.",
            "ถ้าไปแบบนี้ อีกราว " + w.weeks + " สัปดาห์ถึง " + p.target + " กก.",
          )
        : "",
      false,
    ];
  const why = {
    "gain slow": ["Slower than planned.", "ช้ากว่าแผน"],
    "gain fast": [
      "Faster than advised: more of it may be fat.",
      "เร็วกว่าที่แนะนำ ส่วนที่เพิ่มอาจเป็นไขมันมาก",
    ],
    "gain wrong": [
      "Your goal is to gain, but your weight is going down.",
      "ตั้งเป้าเพิ่มกล้าม แต่น้ำหนักกำลังลง",
    ],
    "cut slow": ["Slower than planned.", "ช้ากว่าแผน"],
    "cut fast": [
      "Faster than advised: you may lose muscle too.",
      "เร็วกว่าที่แนะนำ อาจเสียกล้ามไปด้วย",
    ],
    "cut wrong": [
      "Your goal is to lose fat, but your weight is going up.",
      "ตั้งเป้าลดไขมัน แต่น้ำหนักกำลังขึ้น",
    ],
    "keep wrong": [
      "Your goal is to hold your weight.",
      "ตั้งเป้ารักษาน้ำหนัก แต่กำลังเปลี่ยน",
    ],
  }[goal + " " + w.state] ?? ["", ""];
  return [pace, t(why[0], why[1]), true];
}
/** First thing under the player card: is the weight on plan, are the lifts going up. */
function progressCard(parent) {
  const b = box(parent, t("Last 4 weeks", "4 สัปดาห์ล่าสุด"));
  b.classList.add("four-weeks");
  const w = weightTrack(state.measures, state.profile, date);
  const [answer, detail, look] = trackText(w);
  const body = el("div", b, undefined, "fw-block");
  el("strong", body, answer);
  if (detail) el("p", body, detail, "muted");
  const actions = el("div", body, undefined, "fw-actions");
  btn(
    actions,
    onDate("measures").length
      ? t("Correct today's weight", "แก้น้ำหนักวันนี้")
      : t("Weigh in", "ชั่งน้ำหนัก"),
    () => weighIn(),
  );
  if (look) btn(actions, t("Check calories", "ดูคำแนะนำแคล"), () => go("food"));
  const rows = liftChanges(
    state.sets.filter(realSet),
    date,
    currentWeight(),
    bodyweightIds,
  );
  const judged = rows.filter((r) => r.change !== null);
  const ups = judged.filter((r) => r.trend === "up").length;
  const lifts = el("div", b, undefined, "fw-block");
  el(
    "strong",
    lifts,
    judged.length
      ? t(
          ups + " of " + judged.length + " exercises went up",
          "แรงขึ้น " + ups + " จาก " + judged.length + " ท่า",
        )
      : t("No exercise to compare yet", "ยังไม่มีท่าให้เทียบ"),
  );
  if (!judged.length) {
    el(
      "p",
      lifts,
      t(
        "Log the same exercise again a week later and its change shows here.",
        "จดท่าเดิมซ้ำหลังผ่านไป 1 สัปดาห์ แล้วจะเห็นตรงนี้ว่าขึ้นหรือลง",
      ),
      "muted",
    );
    return b;
  }
  const line = (p, r) => {
    const e = exercises.find((x) => x.id === r.id);
    const item = el("div", p, undefined, "fw-lift " + r.trend);
    el("span", item, e ? langName(e) : r.id);
    const pct = Math.round(Math.abs(r.change) * 100) || 1;
    el(
      "b",
      item,
      r.trend === "up"
        ? "▲ " + pct + "%"
        : r.trend === "down"
          ? "▼ " + pct + "%"
          : t("Same", "เท่าเดิม"),
    );
    el(
      "small",
      item,
      setText(r.before) +
        " → " +
        setText(r.now) +
        (Math.abs(r.days - 28) > 7
          ? t(
              " · from " + r.days + " days ago",
              " · เทียบกับ " + r.days + " วันก่อน",
            )
          : ""),
    );
  };
  for (const r of judged.slice(0, 4)) line(lifts, r);
  if (judged.length > 4) {
    const rest = el("details", lifts);
    el(
      "summary",
      rest,
      t("Other exercises", "ท่าอื่น") + " (" + (judged.length - 4) + ")",
    );
    for (const r of judged.slice(4)) line(rest, r);
  }
  return b;
}
/** A row for a logged entry with its delete button. */
function entryRow(p, key, entry, text) {
  const line = row(p, text);
  // A set with pain stops the day, so the way to undo a mistaken tick stays in sight.
  if (key === "sets") inSection(entry.pain ? "all" : 3, line);
  line.classList.add("entry-row");
  if (key === "sets")
    btn(line, t("Correct", "แก้"), () => fixSet(entry)).setAttribute(
      "aria-label",
      t("Correct ", "แก้ ") + text,
    );
  btn(line, t("Delete", "ลบ"), () =>
    removeEntry(key, entry, text),
  ).setAttribute("aria-label", t("Delete ", "ลบ ") + text);
}
/** A load far above anything done before is usually a slip (425 for 42.5), and it would
 * set the rank, the records and next week's warm-up: ask once before keeping it. */
async function loadLooksRight(id, load) {
  const past = state.sets.filter((s) => s.exercise === id && realSet(s));
  const best = Math.max(
    0,
    ...past.map((s) => s.load),
    BASELINE_LIFTS[id] === "kg" ? (state.baseline?.lifts[id] ?? 0) : 0,
  );
  const limit = best ? Math.max(best * 1.5, best + 20) : 3 * currentWeight();
  if (load <= limit) return true;
  return systemConfirm(
    t("Is " + load + " kg right?", load + " กก. ถูกไหม?"),
    best
      ? t(
          "The heaviest you have logged for this exercise is " + best + " kg.",
          "ท่านี้ที่เคยบันทึกหนักสุดคือ " + best + " กก.",
        )
      : t(
          "That is more than three times your body weight.",
          "มากกว่า 3 เท่าของน้ำหนักตัว",
        ),
    t("Yes, save it", "ถูกแล้ว บันทึก"),
    true,
    t("Fix it", "กลับไปแก้"),
  );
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
    // Being saved: the redraw that follows must not put these values back.
    f.dataset.sent = "1";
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
      if ((await submit(data)) === false) delete f.dataset.sent;
    } catch (err) {
      delete f.dataset.sent;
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
/** A question with few answers, as buttons. The form reads the hidden field, which acts like
 * a select: it reports a change, and shows a value that was put back after a redraw. */
function choice(p, k, label, options, value) {
  const wrap = el("div", p, undefined, "choice-field");
  el("span", wrap, label);
  const line = el("div", wrap, undefined, "choice");
  line.setAttribute("role", "group");
  line.setAttribute("aria-label", label);
  line.style.setProperty("--n", String(options.length));
  const i = /** @type {HTMLInputElement} */ (el("input", wrap));
  Object.assign(i, {
    type: "text",
    name: k,
    hidden: true,
    // Without an answer yet, the first one is chosen, as in a select.
    value: options.some(([v]) => v === value) ? value : options[0][0],
  });
  const show = () => {
    for (const b of /** @type {any} */ (line.children))
      b.setAttribute("aria-pressed", String(b.dataset.value === i.value));
  };
  for (const [v, text] of options)
    btn(line, text, () => {
      i.value = v;
      for (const e of ["input", "change"])
        i.dispatchEvent(new Event(e, { bubbles: true }));
    }).dataset.value = v;
  i.addEventListener("change", show);
  show();
  return i;
}
/** Groups of the settings form that are open, kept over a redraw (typing, the language
 * button) and closed again by a save. */
const openGroups = new Set();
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
    explain: saveError,
    weighIn,
    weightLine: (p) => {
      const [answer, detail] = trackText(
        weightTrack(state.measures, state.profile, date),
      );
      el("p", p, answer + (detail ? " · " + detail : ""), "weight-line");
    },
    reportFor,
    planFor,
    checkIn: () => checkinWindow(),
    cut: () => cutText(context()),
    dayOne,
    confirmRest,
    reminders,
    /** Today's report, or the Training page when the day has none. */
    result: () => (reportFor(date) ? showReport() : go("training")),
    /** Back to the set, when today's workout is running or paused; otherwise null. */
    resume:
      state.profile && workoutStart() && !onDate("quests").length
        ? () => {
            go("training");
            resumeWorkout();
            focusMission = true;
            render();
          }
        : null,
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
/** Give the player a file: the share sheet where there is one, else a download. Resolves to
 * false when it was cancelled or, for a download, when the player says no file arrived
 * (browsers inside LINE and Instagram drop downloads without a word). */
async function handOver(text, name) {
  const blob = new Blob([text], { type: "application/json" });
  const file = new File([blob], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return true;
    } catch (e) {
      if (/** @type {Error} */ (e)?.name === "AbortError") return false;
      throw e;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return systemConfirm(
    t("Did the backup file arrive?", "ได้ไฟล์สำรองแล้วหรือยัง"),
    t(
      "Look for " +
        name +
        " in your downloads. If nothing came, open this page in Safari or Chrome and try again.",
      "ดูไฟล์ " +
        name +
        " ในที่ดาวน์โหลด ถ้าไม่มี ให้เปิดหน้านี้ใน Safari หรือ Chrome แล้วลองใหม่",
    ),
    t("Yes, I have it", "ได้แล้ว"),
    false,
    t("No file", "ไม่มีไฟล์"),
  );
}
/** Save a JSON backup. On iPhone the share sheet offers "Save to Files"; elsewhere it
 * downloads. Records the date so the reminder can count days since the last one. */
async function exportBackup() {
  const name = "self-leveling-" + date + ".backup.json";
  if (!(await handOver(JSON.stringify(state), name))) return;
  try {
    localStorage.setItem(BACKUP_KEY, isoDay());
  } catch {
    /* ignore */
  }
  render();
}
/** Reminder when there are records and no backup in the last 7 days. */
/** News that can wait stands below today's workout: a week that closed, a due backup. */
function reminders(parent) {
  expiredQuestCard(parent);
  backupReminder(parent);
}
function backupReminder(parent) {
  if (!state.profile || !(state.sets.length || state.quests.length)) return;
  const last = lastBackup();
  const days = last ? daysBetween(isoDay(), last) : Infinity;
  if (days < 7) return;
  const b = el("div", parent, undefined, "backup-bar");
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
  btn(b, t("Back up now", "สำรองตอนนี้"), exportBackup);
}
const daysBetween = (a, b) =>
  Math.round(
    (Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5,
  );
/** Typed but unsaved form values, so redrawing the same page (a switch, another form's
 * Save, the language button) does not throw them away. */
let drawnPage = "";
const formKey = (f) =>
  f.dataset.key ??
  [...f.elements]
    .map((i) => i.name)
    .filter(Boolean)
    .join();
main.addEventListener("input", (e) => {
  const i = /** @type {HTMLInputElement} */ (e.target);
  if (i.name && i.form) i.dataset.typed = "1";
});
function typedFields() {
  return [...main.querySelectorAll("form")].flatMap((f, at) =>
    f.dataset.sent
      ? []
      : [.../** @type {any} */ (f.elements)]
          .filter((i) => i.name && i.dataset.typed && i.type !== "file")
          .map((i) => ({
            at,
            key: formKey(f),
            name: i.name,
            value: i.type === "checkbox" ? i.checked : i.value,
          })),
  );
}
function putBackTyped(fields) {
  const forms = main.querySelectorAll("form");
  for (const { at, key, name, value } of fields) {
    const f = forms[at];
    const i = f && formKey(f) === key ? f.elements.namedItem(name) : null;
    if (!(i instanceof HTMLInputElement || i instanceof HTMLSelectElement))
      continue;
    if (typeof value === "boolean")
      /** @type {HTMLInputElement} */ (i).checked = value;
    else i.value = value;
    i.dataset.typed = "1";
    i.dispatchEvent(new Event("input", { bubbles: true }));
    i.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
function render() {
  const typed = drawnPage === page ? typedFields() : [];
  drawnPage = page;
  if (!focusMission || page !== "training") cardShows = "";
  draw();
  if (typed.length) putBackTyped(typed);
  watchRest();
  armBack();
}
function draw() {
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
    explain: saveError,
  });
  by("language").textContent = t("ไทย", "English");
  by("connection").textContent = t("Saved on this device", "เก็บในเครื่องนี้");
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
    b.dataset.page = key;
    if (key === page) b.setAttribute("aria-current", "page");
  };
  for (const [k, pair] of Object.entries(titles)) links(nav, k, t(...pair));
  const short = {
    home: ["Home", "หน้าหลัก"],
    training: ["Train", "ฝึก"],
    food: ["Food", "อาหาร"],
    status: ["Stats", "สถิติ"],
  };
  for (const k of TABS) links(by("dock"), k, t(...short[k]));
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
  if (!TABS.includes(page)) more.setAttribute("aria-current", "page");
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
  const head = el("div", main, undefined, "page-head");
  const group = el("div", head);
  el("h1", group, t(...titles[page]));
  if (["home", "training"].includes(page) && !focusMission) {
    // Only what asks something stands above the page; see reminders() for the rest.
    const before = main.children.length;
    openSessionCard(main);
    missedQuestCard(main);
    if (page === "training") sixDayTip(main);
    for (const e of [...main.children].slice(before)) inSection("all", e);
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
  pageTabs();
}
/** Answers being given for today. They stay while the player looks elsewhere and start
 * afresh once they are saved. */
let checkDraft = { of: "", answers: startAnswers(undefined, undefined) };
function checkAnswers() {
  const today = onDate("recovery")[0];
  let last;
  for (const r of state.recovery)
    if (r.date < date && r.date > (last?.date ?? "")) last = r;
  const of = [date, today?.id, last?.id].join();
  if (checkDraft.of !== of)
    checkDraft = { of, answers: startAnswers(today, last) };
  return checkDraft.answers;
}
const saveCheckin = (answers) =>
  record("recovery", { ...answers, fullFrom: FULL_PLAN }, true);
/** What today's check-in decided, for the window and the top of the Recovery page. */
function checkOutcome() {
  const now = context(),
    { r, plan } = now,
    sets = setsIn(plan),
    done = onDate("quests").length > 0,
    train = sets > 0 && !done;
  const text = !["ready", "reduce"].includes(r.mode)
    ? t(...reasons[r.mode])
    : !isTrainingMode(plan.day)
      ? t("Rest day today. Sleep and eat well.", "วันนี้วันพัก นอนให้พอ กินให้ครบ")
      : done
        ? t("Today's workout is done. Rest up.", "วันนี้ฝึกเสร็จแล้ว พักให้เต็มที่")
        : r.mode === "ready"
          ? t(
              "Good to go: all " + sets + " sets today.",
              "พร้อมฝึก เล่นได้ครบ " + sets + " เซต",
            )
          : cutText(now, false) ||
            t(
              "Light session today: " + sets + " easy sets.",
              "วันนี้เล่นเบา ๆ " + sets + " เซต",
            );
  return {
    score: r.score,
    text,
    stop: r.mode === "stop",
    label: train
      ? t("Train · ", "ไปฝึก · ") + t(...days[plan.day])
      : t("Back to Home", "กลับหน้าหลัก"),
    go: () => go(train ? "training" : "home"),
  };
}
/** The check-in as a SYSTEM window, right where the player is: the questions, then what
 * they decided and the way on. `first` is this week with a session moved to today (see
 * dayOne); it is saved only when the answers allow training.
 * @param {string[]} [first] */
function checkinWindow(first) {
  const back = el("div", document.body, undefined, "sys-modal snug");
  const win = el("div", back, undefined, "sys-window checkin-window");
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-modal", "true");
  win.setAttribute("aria-labelledby", "checkin-title");
  win.tabIndex = -1;
  el("small", win, "SYSTEM", "sys-tag");
  const h = el("h2", win, t("Today's check-in", "เช็กอินวันนี้"));
  h.id = "checkin-title";
  const close = () => takeDown();
  const takeDown = asWindow(back, close);
  const answers = checkAnswers();
  const form = checkinQuestions(win, {
    t,
    answers,
    explain: saveError,
    save: async () => {
      const { mode } = readiness({ ...answers, date }, state.recovery);
      if (first && ["ready", "reduce"].includes(mode))
        await saveThisWeek(first);
      await saveCheckin(answers);
      form.remove();
      h.textContent = t("Readiness", "ความพร้อมวันนี้");
      const out = checkOutcome();
      checkinResult(win, {
        ...out,
        go: () => {
          close();
          out.go();
        },
      }).focus();
      win.scrollTop = 0;
    },
  });
  win.focus();
}
function recovery() {
  const info = context().r,
    now = onDate("recovery")[0];
  const columns = el("div", main, undefined, "recovery-columns"),
    answer = el("div", columns),
    vitals = el("div", columns);
  if (now || info.mode === "stop")
    checkinResult(
      box(answer, t("Readiness", "ความพร้อมวันนี้"), true),
      checkOutcome(),
    );
  // Answered already: the questions fold away and open again to correct one.
  let ask;
  if (now) {
    ask = el("details", answer);
    el("summary", ask, t("Change the check-in", "แก้เช็กอิน"));
  } else {
    // No heading of its own: on a small phone the last warning would slip under Save.
    ask = el("section", answer, undefined, "panel");
    ask.setAttribute("aria-label", t("Today's check-in", "เช็กอินวันนี้"));
  }
  const answers = checkAnswers();
  checkinQuestions(ask, {
    t,
    answers,
    explain: saveError,
    save: async () => {
      await saveCheckin(answers);
      window.scrollTo(0, 0);
    },
  });
  const overview = el("div", vitals, undefined, "biometrics");
  // The result above already says the score; before a check-in the ring stands for it.
  if (!now && info.mode !== "stop")
    ring(
      overview,
      t("Estimated readiness", "ความพร้อมโดยประมาณ"),
      info.score,
      100,
      "",
    );
  metric(
    overview,
    t("Sleep", "เวลานอน"),
    now ? now.sleep + t(" h", " ชม.") : "—",
  );
  for (const [key, en, th] of [
    ["energy", "Energy", "พลังงาน"],
    ["stress", "Stress", "ความเครียด"],
    ["soreness", "Soreness", "ปวดเมื่อย"],
    ["quality", "Sleep quality", "คุณภาพการนอน"],
  ])
    metric(
      overview,
      t(en, th),
      now?.[key] == null ? "—" : levelWord(key, now[key], t),
    );
  trend(
    box(vitals, t("Self-reported sleep history", "ประวัติการนอนที่บันทึกเอง")),
    state.recovery
      .filter((x) => x.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((x) => [x.date, x.sleep]),
    t("h", "ชม."),
    t,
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
          e.substitutions.map(nameOf).join(", ") ||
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
          t("rest ", "พัก ") +
          secs(e.rest),
      );
    }
    if (!list.children.length)
      msg(list, t("No matching movements.", "ไม่พบท่าที่ตรงกัน"));
  }
  q.oninput = draw;
  muscle.onchange = gear.onchange = draw;
  draw();
}
let restFrom = 0,
  restUntil = 0,
  /** The end of this rest was already signalled. */
  restRung = true;
/** When the rest began and when it should end. Also kept on the device: phones drop web
 * apps between sets, and the count has to be right when the app is opened again. Both are
 * moments in time, so nothing has to run while the phone is locked. The rest keeps
 * counting past its target until the next set, a skip or a pause ends it. */
const REST_KEY = "self-leveling-rest",
  REST_FROM_KEY = "self-leveling-rest-from";
function setRest(until, from = Date.now()) {
  restUntil = until;
  restFrom = until ? from : 0;
  restRung = until <= Date.now();
  try {
    if (until) {
      localStorage.setItem(REST_KEY, String(until));
      localStorage.setItem(REST_FROM_KEY, String(from));
    } else {
      localStorage.removeItem(REST_KEY);
      localStorage.removeItem(REST_FROM_KEY);
    }
  } catch {
    /* storage unavailable: the countdown lives in memory only */
  }
}
/** Pick up a rest that was running when the app was closed. */
function restoreRest() {
  try {
    const until = Number(localStorage.getItem(REST_KEY));
    if (!until || Date.now() - until > 3600e3) return;
    restUntil = until;
    restFrom = Number(localStorage.getItem(REST_FROM_KEY)) || until;
    restRung = until <= Date.now();
  } catch {
    /* no countdown to restore */
  }
}
let barTicker;
/** Workout and rest time on every page, above the bottom bar, until the workout is
 * finished or paused. It also gives the signal once when the rest ends. */
function watchRest() {
  clearInterval(barTicker);
  const bar = document.getElementById("timebar");
  if (!bar) return;
  bar.replaceChildren();
  const claimed = onDate("quests").some((q) => q.kind === "training");
  const clock = state.profile && !claimed ? workoutClock() : null;
  const resting = () => restUntil > 0;
  const shown = Boolean(state.profile && (clock || resting()));
  bar.hidden = !shown;
  document.body.classList.toggle("timing", shown);
  if (!shown) return;
  const paused = Boolean(clock?.pausedAt);
  bar.classList.toggle("paused", paused);
  const open = el("button", bar, undefined, "tb-main");
  open.type = "button";
  const total = el("span", open, undefined, "tb-cell");
  if (clock) {
    el("small", total, paused ? t("Paused", "หยุดอยู่") : t("Workout", "ฝึกมาแล้ว"));
    el("b", total, "", "tb-total");
  }
  const rest = el("span", open, undefined, "tb-cell tb-rest");
  const restLabel = el("small", rest, ""),
    restTime = el("b", rest, "");
  open.onclick = () => {
    const back = uiContext().resume;
    if (focusMission || !back)
      document
        .getElementById("workout-card")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    else back();
  };
  if (restUntil > Date.now() && !paused && lockTimer.on) {
    const lock = btn(bar, "", () => lockTimer.start(restUntil - Date.now()));
    lock.className = "tb-button tb-lock";
    icon(lock, "phone");
    lock.setAttribute(
      "aria-label",
      t("Count this rest on the Lock Screen", "นับพักรอบนี้บนหน้าล็อก"),
    );
  }
  const hold = btn(bar, "", () => {
    if (!clock) setRest(0);
    else if (paused) resumeWorkout();
    else if (onDate("sets").some((x) => !x.warmup)) pauseWorkout();
    else {
      // Started by mistake: there is nothing to keep.
      setWorkoutStart(null);
      setRest(0);
      focusMission = false;
    }
    render();
  });
  hold.className = "tb-button";
  icon(hold, !clock ? "close" : paused ? "play" : "pause");
  hold.setAttribute(
    "aria-label",
    !clock
      ? t("Stop the rest timer", "หยุดจับเวลาพัก")
      : paused
        ? t("Resume the workout clock", "เดินเวลาฝึกต่อ")
        : t("Pause the workout clock", "หยุดเวลาฝึก"),
  );
  const line = el("i", bar, undefined, "tb-line");
  const tick = () => {
    const now = Date.now(),
      left = restUntil - now;
    const sum = total.querySelector("b");
    if (sum) sum.textContent = elapsed(workoutMs());
    const counting = resting() && !paused;
    // One place at a time: the workout card shows the rest itself while that part of it is
    // on the screen.
    const own = document
      .querySelector(".rest-phase, .rest-over")
      ?.getBoundingClientRect();
    rest.hidden =
      !counting || Boolean(own && own.bottom > 0 && own.top < innerHeight - 80);
    line.hidden = !counting;
    bar.classList.toggle("over", resting() && left <= 0);
    if (left <= 0) bar.querySelector(".tb-lock")?.remove();
    if (!counting) return;
    restLabel.textContent =
      left > 0
        ? t("Resting · left ", "กำลังพัก · เหลือ ") + elapsed(left + 999)
        : t("Rest is over · rested", "พักครบแล้ว · พักไป");
    restTime.textContent = elapsed(now - restFrom);
    line.style.setProperty(
      "--done",
      Math.min(1, (now - restFrom) / Math.max(1, restUntil - restFrom)).toFixed(
        3,
      ),
    );
    // The same second as the bar: 2:00 at the start, 0:01 just before the end.
    for (const out of document.querySelectorAll(".rest-left"))
      out.textContent = elapsed(left > 0 ? left + 999 : 0);
    for (const out of document.querySelectorAll(".rest-past"))
      out.textContent = elapsed(-left);
    if (left > 0 || restRung) return;
    restRung = true;
    // Not when the end passed while the phone was locked: a late beep says nothing.
    if (left > -3000) {
      navigator.vibrate?.(200);
      restBeep();
    }
    // Only the card that was counting is redrawn; a preview or another page stays put.
    if (document.querySelector(".rest-phase")) render();
  };
  tick();
  if (!paused) barTicker = setInterval(tick, 250);
}
/** iPhone only: web apps cannot put a timer on the Lock Screen, the phone's own Timer can.
 * An optional button hands the rest to a shortcut the player makes once (Settings). */
const LOCK_KEY = "self-leveling-lock-timer",
  LOCK_SHORTCUT = "Self Leveling Rest";
const lockTimer = {
  get on() {
    try {
      return localStorage.getItem(LOCK_KEY) === "on";
    } catch {
      return false;
    }
  },
  set(on) {
    try {
      localStorage.setItem(LOCK_KEY, on ? "on" : "off");
    } catch {
      /* storage unavailable: stays off */
    }
  },
  url: (ms) =>
    "shortcuts://run-shortcut?name=" +
    encodeURIComponent(LOCK_SHORTCUT) +
    "&input=text&text=" +
    Math.max(1, Math.round(ms / 1000)),
  start(ms) {
    if (ms >= 1000) location.href = lockTimer.url(ms);
  },
};
const onIPhone = () => /iPhone|iPod/.test(navigator.userAgent);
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
  // Never negative: the phone's clock can be set back during a workout.
  const minutes = started
    ? Math.min(600, Math.max(0, Math.round(workoutMs() / 60000)))
    : undefined;
  const day = date;
  focusMission = false;
  setRest(0);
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
  // Let the XP ring play first; the report opens as soon as it closes or is tapped away.
  const afterBurst = () =>
    document.querySelector(".xp-burst")
      ? setTimeout(afterBurst, 50)
      : showReport(day, () => {
          weekEndCheck(day);
          newDay();
        });
  afterBurst();
}
/** A session finished after midnight kept its own date; from here on it is the new day. */
function newDay() {
  if (date === liveDate()) return;
  date = liveDate();
  render();
}
/** The plan a past day was done with, as kept when its quest was claimed (or at that day's
 * check-in), or null. Plans kept before light weeks were recorded in them are not used for
 * a light week. */
function keptPlan(d) {
  const kept = (state.decisions ?? []).filter(
    (x) => x.date === d && x.plan.items?.length,
  );
  const plan = (kept.findLast((x) => x.trigger === "quests") ?? kept.at(-1))
    ?.plan;
  return !plan || (!plan.deload && deloadActive(state.deload, d))
    ? null
    : structuredClone(plan);
}
/** Days that were easier on purpose: a light week, or fewer sets after the check-in. They
 * are neither graded nor used to judge the sessions after them. */
let easyCache = { of: null, days: new Set() };
function easyDay(d) {
  if (easyCache.of !== state) {
    const days = new Set();
    for (const x of state.decisions ?? []) if (x.plan.deload) days.add(x.date);
    for (const r of state.recovery)
      if (readiness(r, state.recovery).mode === "reduce") days.add(r.date);
    easyCache = { of: state, days };
  }
  return easyCache.days.has(d) || deloadActive(state.deload, d);
}
/** Plan and readiness for any date. A past date uses the plan it was done with, so a new
 * phase, project or schedule never changes an old report; without one the plan is rebuilt
 * from that day's check-in and swaps, and if that gives nothing the logged exercises
 * stand in for it. */
function planFor(d) {
  if (d === date) return context();
  const r = onDate("sets", d).some((s) => s.pain)
    ? { mode: "stop", score: null }
    : readiness(onDate("recovery", d)[0], state.recovery);
  const plan =
    keptPlan(d) ??
    session(
      d,
      state.profile.minutes,
      r,
      exercises,
      weekOfDate(state, d),
      standingSwaps(state, d),
      phaseOn(state, d),
      activeProject(state).ref,
      deloadActive(state.deload, d),
      thirdSetOn(state, d),
    );
  const work = onDate("sets", d).filter(realSet);
  if (!plan.items.length && work.length) {
    // Sets logged off-schedule (e.g. on a recovery day): an "extra session". A planned
    // session that stopped because of pain keeps its name.
    plan.extra = !isTrainingMode(plan.day);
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
/** Report for a date with logged training, or null: grade, XP, volume and RIR, records,
 * progress counts, every exercise against last time, and next-time loads. Session reports are pure functions of the records: cached until the state changes. */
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
      bodyweight: loggedWeight(d) ?? state.profile.weight,
      level: state.profile.level,
      readiness: r,
      increment: state.profile.increment,
      minutes: quest?.minutes,
      deload: plan.deload,
      reduced: r.mode === "reduce",
      skip: easyDay,
    }),
  };
}
const sessionName = (plan) =>
  plan.extra ? t("Extra session", "ฝึกนอกตาราง") : t(...days[plan.day]);
const dayLabel = (d) => dateText(d, t);
function showReport(d = date, onClose = () => {}) {
  const found = reportFor(typeof d === "string" ? d : date);
  if (!found) return;
  const { plan, quest, rep } = found;
  d = rep.date;
  const pct = (x) => (x >= 0 ? "+" : "") + Math.round(x * 1000) / 10 + " %";
  const lifted = ({ id, best }) =>
    setText({ exercise: id, load: best.load, reps: best.reps });
  // A light week or a shorter day is meant to come out lower: nothing "dropped".
  const easier = rep.deload || rep.reduced;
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
      (rep.minutes ? " · " + min(rep.minutes) : "") +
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
          "สัปดาห์เบาไม่คิดเกรด เล่นเบาให้ร่างกายฟื้นก่อนกลับไปหนัก",
        )
      : rep.reduced
        ? t(
            "Shorter day set by your check-in: no grade.",
            "วันนี้ลดเซตตามผลเช็กอิน จึงไม่คิดเกรด",
          )
        : rep.baseline
          ? t(
              "First time with these exercises: today is your starting point.",
              "ครั้งแรกของท่าชุดนี้ วันนี้คือจุดเริ่มต้น",
            )
          : {
              S: t(
                "Well ahead of the pace for your level.",
                "แรงขึ้นเร็วกว่าเป้าของระดับคุณมาก",
              ),
              A: t("On pace or better.", "พัฒนาตามแผนหรือดีกว่า"),
              B: t(
                "Completed, but most lifts held steady.",
                "ทำครบ แต่ส่วนใหญ่ยังเท่าเดิม",
              ),
              C:
                rep.done < rep.planned
                  ? t(
                      "Not every planned set was done.",
                      "ยังเล่นไม่ครบทุกเซตตามแผน",
                    )
                  : t("Several lifts dropped.", "หลายท่าทำได้น้อยลง"),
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
    kg(rep.volume.toLocaleString()),
    easier
      ? t("fewer sets, as planned", "เซตน้อยลงตามแผน")
      : rep.volumeChange === null
        ? t("first time", "ครั้งแรก")
        : pct(rep.volumeChange) +
          " " +
          (rep.done < rep.planned
            ? t("vs the same sets last time", "เทียบเซตเดียวกันครั้งก่อน")
            : t("vs last", "จากครั้งก่อน")),
    easier || rep.volumeChange === null
      ? ""
      : rep.volumeChange >= 0
        ? "up"
        : "down",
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
      "★ " + t("New record: ", "สถิติใหม่: ") + nameOf(p.id) + " " + lifted(p),
      "report-pr",
    );
  const counts = el("div", win, undefined, "report-counts");
  for (const [k, en, th] of [
    ["up", "Improved", "ดีขึ้น"],
    ["same", "Held", "เท่าเดิม"],
    ["down", "Dropped", "ลดลง"],
    ["new", "New", "ท่าใหม่"],
    ["skipped", "Not done", "ไม่ได้เล่น"],
  ]) {
    if (!rep.counts[k] || (easier && k !== "skipped")) continue;
    const row2 = el("div", counts, undefined, "report-row");
    el("span", row2, t(en, th));
    el(
      "b",
      row2,
      rep.counts[k] +
        " " +
        t(rep.counts[k] === 1 ? "exercise" : "exercises", "ท่า"),
      k,
    );
  }
  const list = el("details", win, undefined, "report-list");
  el("summary", list, t("Every exercise", "ดูทุกท่า"));
  for (const i of rep.items) {
    const row2 = el("div", list, undefined, "report-row");
    el("span", row2, nameOf(i.id));
    el(
      "b",
      row2,
      (i.best.reps ? lifted(i) : "—") +
        (i.change === null || easier ? "" : " · " + pct(i.change)),
      easier
        ? "same"
        : i.status === "fast" || i.status === "met"
          ? "up"
          : i.status === "down"
            ? "down"
            : "same",
    );
  }
  const raise = rep.items.filter((i) => i.next.action === "increase");
  const lower = rep.items.filter((i) => i.next.action === "decrease");
  const sloppy = rep.items.filter((i) => i.next.action === "technique");
  const hurt = onDate("sets", d).some((s) => s.pain);
  const nextLoads = (list) =>
    list
      .map((i) => nameOf(i.id) + " " + t(...loadText(i.id, i.next.load)))
      .join(" · ");
  if (sloppy.length)
    el(
      "p",
      win,
      t("Fix the technique before adding weight: ", "แก้ท่าให้ถูกก่อนเพิ่มน้ำหนัก: ") +
        sloppy.map((i) => nameOf(i.id)).join(" · "),
      "report-next down",
    );
  if (lower.length)
    el(
      "p",
      win,
      t(
        "Too heavy for the rep range. Next time: ",
        "หนักไป ทำได้ไม่ถึงเป้า ครั้งหน้าลดเป็น: ",
      ) + nextLoads(lower),
      "report-next down",
    );
  el(
    "p",
    win,
    t("Next time: ", "ครั้งหน้า: ") +
      (hurt
        ? t(
            "you recorded pain. Have it checked before you repeat this session.",
            "มีบันทึกว่าปวดผิดปกติ ประเมินอาการก่อนฝึกซ้ำ",
          )
        : raise.length
          ? nextLoads(raise)
          : t(
              "keep the loads and aim for more reps.",
              "น้ำหนักเดิม ทำให้ได้ครั้งมากขึ้น",
            )),
    "report-next",
  );
  const close = el("button", win, t("Close", "ปิด"), "primary");
  close.type = "button";
  const done = () => {
    takeDown();
    onClose();
  };
  const takeDown = asWindow(back, done);
  close.onclick = done;
  // Close sits at the end: focusing it must not scroll the title out of view.
  close.focus({ preventScroll: true });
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
  const sessionsOf = (s) =>
    daysOf(s)
      .filter((d) => d <= date && trainedOn(d))
      .map((d) => reportFor(d)?.rep)
      .filter(Boolean);
  const isLight = (s) =>
    daysOf(s).some((d) => deloadActive(state.deload, d) || keptPlan(d)?.deload);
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
    if (d > date || trainedOn(d) || !isTrainingMode(week[i])) return false;
    return !isTrainingMode(streakMode(d, i));
  }).length;
  return weeklyReport({
    start,
    week,
    sessions,
    prevSessions,
    prevStart: prevStart ?? undefined,
    skipDates: [...new Set(state.sets.map((s) => s.date))].filter(easyDay),
    excused,
    deload: isLight(start),
    sets: state.sets,
    library: exercises,
    bodyweight: loggedWeight(shiftDay(start, 6)) ?? state.profile.weight,
    xp: xp(start, shiftDay(start, 6)).xp,
    from: firstDay(),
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
function weekEndCheck(d = date) {
  if (
    weekOfDate(state, d)
      .slice(dayIdx(d) + 1)
      .some(isTrainingMode)
  )
    return;
  showWeekly(weekStart(d));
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
  const muscleName = (m) => {
    const e = exercises.find((x) => x.primary === m);
    return e ? (state.lang === "th" ? e.primaryTh : e.primaryEn) : m;
  };
  const pct = (x) => (x >= 0 ? "+" : "") + Math.round(x * 1000) / 10 + " %";
  const lifted = ({ id, best }) =>
    setText({ exercise: id, load: best.load, reps: best.reps });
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
    "WEEK " +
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
    kg(w.volume.toLocaleString()),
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
      t("Best lift · ", "ท่าเด่นสัปดาห์นี้ · ") +
        nameOf(w.boss.id) +
        " " +
        lifted(w.boss) +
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
      "★ " + t("New record: ", "สถิติใหม่: ") + nameOf(p.id) + " " + lifted(p),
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
      ? t("Sets missed on the days you trained: ", "เซตที่ขาดในวันที่ฝึก: ") +
          w.weak
            .map(
              (m) =>
                muscleName(m.muscle) +
                " " +
                (m.planned - m.done) +
                t("", " เซต"),
            )
            .join(" · ")
      : w.doneDays + w.excused >= w.plannedDays
        ? t("Every planned set done ✓", "ทำเซตครบทุกกล้ามตามแผน ✓")
        : t("Every set done on the days you trained", "วันที่ฝึก เล่นครบทุกเซต"),
    w.weak.length ? "report-next down" : "report-next up",
  );
  // Weight against the plan, as it stood at the end of that week.
  const track = weightTrack(
    state.measures,
    state.profile,
    w.end < date ? w.end : date,
  );
  if (!["wait", "stale"].includes(track.state)) {
    const [answer, detail] = trackText(track);
    el(
      "p",
      win,
      t("Body weight: ", "น้ำหนักตัว: ") +
        answer +
        (track.state === "good" || !detail ? "" : " · " + detail),
      "report-next",
    );
  }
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
    el("span", r, nameOf(e.id));
    el(
      "b",
      r,
      lifted(e) +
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
            ? t("finish every set for the weak point.", "เก็บเซตที่ขาดให้ครบ")
            : t(
                "keep going and follow the loads the app suggests.",
                "ทำต่อแบบนี้ และเพิ่มน้ำหนักตามที่แอปแนะนำ",
              )),
    "report-note",
  );
  const close = el("button", win, t("Close", "ปิด"), "primary");
  close.type = "button";
  const done = () => takeDown();
  const takeDown = asWindow(back, done);
  close.onclick = done;
  close.focus({ preventScroll: true });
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
const nameOf = (id) => {
  const e = exercises.find((x) => x.id === id);
  return e ? langName(e) : id;
};
/** What the last session of an exercise says about today's load: the load to start with and
 * one line saying why, or null when it was never trained. */
/** What to say instead of a load when the last session of an exercise is too long ago. */
const easeBack = (day) => {
  const away = daysBetween(date, day);
  return loadIsStale(away)
    ? t(
        "That was " + away + " days ago: start easier and build back up.",
        "ผ่านมา " + away + " วันแล้ว เริ่มเบากว่าเดิมก่อน แล้วค่อยเพิ่ม",
      )
    : "";
};
function nextAdvice(e, item) {
  const before = state.sets.filter(
    (s) => s.exercise === e.id && s.date < date && !s.warmup,
  );
  if (!before.length) return null;
  const day = before.reduce((a, s) => (s.date > a ? s.date : a), "");
  const sets = before.filter((s) => s.date === day);
  const inc = state.profile.increment;
  const action = progression(
    sets,
    { ...e, range: itemRange(item, e) },
    item.count,
    context().r,
    inc,
    item.rir,
  );
  const load = nextLoad(sets, e, action, inc);
  const last = t("Last time ", "ครั้งก่อน ") + setsText(sets) + ". ";
  const back = action === "stop" ? "" : easeBack(day);
  // No number to copy after a long break, except the 0 of an unweighted bodyweight move.
  if (back) return { load: load ? undefined : 0, sets, text: last + back };
  const now = t(...loadText(e.id, load));
  const text = {
    increase: t("Go up to " + now + ".", "วันนี้เพิ่มเป็น " + now),
    decrease: t(
      "That was too heavy for the rep range: use " + now + ".",
      "หนักเกินช่วงครั้ง วันนี้ลดเป็น " + now,
    ),
    technique: t(
      "Technique slipped: same load or lighter.",
      "ท่ายังไม่นิ่ง ใช้น้ำหนักเดิมหรือเบากว่า",
    ),
    stop: t(
      "You recorded pain. Start light and stop if it comes back.",
      "มีบันทึกว่าปวด เริ่มเบา ๆ และหยุดถ้าปวดอีก",
    ),
  }[action];
  return {
    load: action === "stop" ? undefined : load,
    sets,
    text:
      last +
      (text ?? t("Same load, aim for more reps.", "ใช้น้ำหนักเดิม เพิ่มจำนวนครั้ง")),
  };
}
/** What the card showed last. Everything for the next tap is at its top, so whenever it
 * shows something new (opened, a set saved, another exercise) it goes to the top of the
 * screen, and otherwise the page stays where the player left it. */
let cardShows = "";
function cardToTop(card, what) {
  if (what === cardShows) return;
  cardShows = what;
  // After a reload the browser would put the page back where it was.
  history.scrollRestoration = "manual";
  const put = () => {
    if (card.isConnected) card.scrollIntoView({ block: "start" });
  };
  requestAnimationFrame(put);
  // The app's font arriving changes the height of what is above the card.
  if (document.fonts?.status === "loading") document.fonts.ready.then(put);
}
/** The second tap of a double tap is not a tap on what has just taken that place: saving
 * twice, or skipping the rest that has just begun. */
function settle(node) {
  node.style.pointerEvents = "none";
  setTimeout(() => {
    node.style.pointerEvents = "";
  }, 350);
}
const repsText = (item, e) =>
  itemRange(item, e).join("–") +
  " " +
  (e.unit === "seconds" ? t("seconds", "วินาที") : t("reps", "ครั้ง"));
/** Title of the exercise on the card, then one line with the way to another machine at its
 * right end. */
function focusHead(card, plan, item, text) {
  card.querySelector("h2").textContent =
    t("Exercise", "ท่าที่") +
    " " +
    (plan.items.indexOf(item) + 1) +
    "/" +
    plan.items.length +
    " · " +
    nameOf(item.id);
  const line = el("div", card, undefined, "set-line");
  const words = el("div", line);
  el("p", words, text, "set-target");
  swapButton(line, plan, item);
  return words;
}
/** Guided session: one exercise at a time — log the set, rest, next set, next exercise, finish.
 * The order is fixed so that the page stays still: strip, name, set, what to know before the
 * set, then the form or the rest in the same place, then everything to look up. */
function focusWorkout(plan, active, finished) {
  const allDone = plan.items.every((i) => finished(i) >= i.count);
  const card = box(main, "", true);
  card.id = "workout-card";
  card.classList.add("workout-card");
  const todays = onDate("sets");
  if (allDone) {
    card.querySelector("h2").textContent = t(
      "All sets complete",
      "ทำครบทุกเซตแล้ว",
    );
    msg(
      card,
      t(
        "Every planned working set is logged. Finish to claim the reward.",
        "กดจบการฝึก รับ XP ได้เลย",
      ),
    );
    const finish = btn(
      card,
      t("Finish workout", "จบการฝึก") + " · +" + QUEST_XP.training + " XP",
      () => finishWorkout(true),
      true,
    );
    finish.classList.add("finish-workout");
    settle(finish);
    loggedSets(card, todays);
    cardToTop(card, "done " + todays.length);
    return;
  }
  const viewed = plan.items.find((i) => i.base === focusView) ?? active;
  focusStrip(card, plan, active, viewed, finished);
  if (viewed !== active) {
    focusPreview(card, plan, viewed, finished);
    cardToTop(card, "look " + viewed.id);
    return;
  }
  const e = exercises.find((x) => x.id === active.id);
  const done = finished(active);
  const setNow = Math.min(done + 1, active.count) + "/" + active.count;
  const words = focusHead(
    card,
    plan,
    active,
    t("Set ", "เซต ") + setNow + " · " + repsText(active, e),
  );
  if (restUntil && restUntil <= Date.now())
    el(
      "b",
      el("p", words, t("Rest is over, by ", "พักครบแล้ว เกินมา "), "rest-over"),
      "",
      "rest-past",
    );
  const ids = itemSetIds(plan, active, exercises);
  // Sets of the exercise on screen only: a machine swapped away has its own loads.
  const own = todays.filter((s) => s.exercise === e.id && !s.warmup);
  const advice = nextAdvice(e, active);
  const start = setStart({
    own,
    advised: advice?.load,
    last: advice?.sets,
    range: itemRange(active, e),
    bodyweight: bodyweightIds.has(e.id),
  });
  // A set taken back returns to the form, to be corrected and saved again.
  if (takenBack?.id === e.id && takenBack.sets === own.length) {
    const { load, reps, rir } = takenBack;
    Object.assign(start, { load, reps, rir });
  }
  if (done === 0 && warmupItems(plan, exercises).has(active.base))
    warmupRow(card, active, e);
  const isNew = !own.length && !advice;
  if (isNew) firstLook(card, e, active);
  else if (!own.length) el("p", card, advice.text, "load-advice");
  /** Save a set, start its rest, and offer to take it back. */
  const logSet = async (d) => {
    unlockAudio();
    if (!(await loadLooksRight(e.id, d.load))) return false;
    const counts = !d.warmup && !d.pain && d.technique;
    const finishesPlan =
      counts &&
      done + 1 >= active.count &&
      plan.items.every((i) => i === active || finished(i) >= i.count);
    // The rest starts with the set; if the set cannot be saved, there is no rest.
    const before = [restUntil, restFrom];
    setRest(counts && !finishesPlan ? Date.now() + e.rest * 1000 : 0);
    focusView = null;
    takenBack = null;
    let set;
    try {
      set = await record("sets", { ...d, exercise: e.id });
    } catch (err) {
      setRest(before[0], before[1]);
      throw err;
    }
    // A record or a storage warning is worth more than "saved".
    if (notice.textContent === savedText())
      notice.textContent =
        t("Saved ", "บันทึก ") +
        setText(set) +
        (d.warmup ? t(" (warm-up)", " (วอร์มอัป)") : "") +
        t("", " แล้ว");
    // Pain stops the day; its set is taken out with the button on that page.
    if (d.pain) return;
    offerUndo(async () => {
      const now = [restUntil, restFrom];
      setRest(before[0], before[1]);
      const { load, reps, rir } = d;
      takenBack = { id: e.id, sets: own.length, load, reps, rir };
      await save(
        (s) => {
          s.sets = s.sets.filter((x) => x.id !== set.id);
        },
        { quiet: true },
      ).catch((err) => {
        setRest(now[0], now[1]);
        throw err;
      });
      notice.textContent = t("Taken out: ", "เอาออกแล้ว: ") + setText(set);
    });
  };
  if (restUntil > Date.now()) {
    const rest = el("div", card, undefined, "rest-phase");
    el("small", rest, t("Rest left", "พักอีก"));
    el("strong", rest, "", "rest-left").setAttribute("role", "timer");
    el(
      "p",
      rest,
      [
        t("Next", "ถัดไป"),
        langName(e),
        t("set ", "เซต ") + setNow,
        ...(start.load === null ? [] : [t(...loadText(e.id, start.load))]),
      ].join(" · "),
    );
    btn(
      rest,
      t("Skip rest", "ข้ามการพัก"),
      () => {
        setRest(0);
        // The message of the last set would lie over the form that comes now.
        notice.textContent = "";
        cardShows = "";
        render();
      },
      true,
    );
    settle(rest);
  } else setForm(card, e, active, start, logSet);
  // The set that was just logged stays in reach, also when it finished its exercise.
  const latest = todays.at(-1)?.exercise;
  loggedSets(
    card,
    todays.filter((s) => ids.has(s.exercise) || s.exercise === latest),
    e.id,
  );
  if (isNew) msg(card, t("Trains: ", "ได้กล้าม: ") + t(e.primaryEn, e.primaryTh));
  else {
    // It may stand where Save was a moment ago, and a tap opens it over the rest.
    const above = card.children.length;
    exerciseArt(card, e, t, { autoplay: true });
    for (const x of /** @type {any} */ ([...card.children].slice(above)))
      settle(x);
    msg(card, t(e.execution, e.executionTh));
  }
  if (todays.some((s) => !s.warmup)) endEarlyButton(card);
  cardToTop(card, "set " + e.id + " " + todays.length);
}
/** An exercise done for the first time: how it moves and how to find a weight, once. */
function firstLook(card, e, item) {
  const look = el("div", card, undefined, "first-look");
  exerciseArt(look, e, t, { compact: true });
  el("p", look, t(e.execution, e.executionTh));
  const reps = firstLoadReps(itemRange(item, e)),
    left = Math.min(4, item.rir);
  el(
    "p",
    card,
    bodyweightIds.has(e.id)
      ? t(
          "First time: body weight only, stop with " + left + " left.",
          "ครั้งแรก: ใช้น้ำหนักตัวก่อน หยุดตอนยังไหวอีก " + left,
        )
      : t(
          "First time: start light, so that you can do " +
            reps +
            " with " +
            left +
            " left.",
          "ครั้งแรก: เริ่มเบา ๆ ให้ทำได้ " + reps + " ครั้งแล้วยังไหวอีก " + left,
        ),
    "load-advice",
  );
}
/** The set form: a normal set is saved without the keyboard. */
function setForm(card, e, item, start, logSet) {
  if (start.same) {
    const same = btn(card, "", () =>
      logSet({ ...start.same, technique: true, pain: false, warmup: false }),
    );
    same.className = "same-set";
    el("span", same, t("Same as last set", "เหมือนเซตที่แล้ว"));
    el(
      "b",
      same,
      t(...loadText(e.id, start.same.load)) + " × " + start.same.reps,
    );
    settle(same);
  }
  const g = form(
    card,
    t("Log this set", "บันทึกเซตนี้"),
    async (d) => {
      // A warm-up, or a set stopped by pain, is not judged by what was left.
      if (d.rir === "" && !d.warmup && !d.pain) {
        rir.ask();
        return false;
      }
      return logSet({ ...d, rir: d.rir === "" ? item.rir : Number(d.rir) });
    },
    t("Save set", "บันทึกเซต"),
  );
  const f = g.closest("form");
  settle(f);
  setFields(g, "set", e, start.load, start.reps, start.stepFrom);
  if (bodyweightIds.has(e.id))
    msg(
      g,
      t(
        "Added weight only (0 = bodyweight).",
        "ใส่เฉพาะน้ำหนักถ่วงเพิ่ม (0 = น้ำหนักตัว)",
      ),
    );
  const rir = rirChips(g, { t, value: start.rir, target: item.rir });
  const more = el("details", f);
  el("summary", more, t("Warm-up, pain or technique", "วอร์มอัป ปวด หรือท่าไม่ดี"));
  const [technique, pain, warmup] = [
    ["technique", "Good form", "ฟอร์มดี"],
    ["pain", "Abnormal pain", "ปวดผิดปกติ"],
    ["warmup", "Warm-up set", "เซตวอร์มอัป"],
  ].map(([k, en, th]) =>
    input(more, k, t(en, th), "checkbox", k === "technique"),
  );
  msg(
    more,
    t(
      "A warm-up, a set with pain or a set without good technique is not counted toward the plan. Marking pain stops training for today.",
      "เซตวอร์มอัป เซตที่ปวด หรือเซตที่ท่าไม่ดี จะไม่นับในแผน ถ้าติ๊กปวดผิดปกติ แอปจะหยุดการฝึกของวันนี้",
    ),
  );
  // The button is above these boxes, so it says what they change.
  const save = f.querySelector('button[type="submit"]');
  more.onchange = () => {
    save.textContent =
      t("Save set", "บันทึกเซต") +
      (pain.checked
        ? t(" · stop for today", " · หยุดฝึกวันนี้")
        : warmup.checked
          ? t(" · warm-up", " · วอร์มอัป")
          : technique.checked
            ? ""
            : t(" · not counted", " · ไม่นับในแผน"));
  };
  // Typed numbers belong to this set of this exercise, not to the next one.
  f.dataset.key = [e.id, onDate("sets").length].join();
}
/** Weight and reps side by side. */
function setFields(parent, id, e, load, reps, stepFrom) {
  const hold = e.unit === "seconds";
  stepField(parent, {
    id: id + "-load",
    key: "load",
    label: t("Load (kg)", "น้ำหนัก (กก.)"),
    value: load,
    min: 0,
    max: 1000,
    less: t("Lighter", "เบาลง"),
    more: t("Heavier", "หนักขึ้น"),
    step: (x, way) => stepLoad(x, way, e, state.profile.increment),
  });
  stepField(parent, {
    id: id + "-reps",
    key: "reps",
    label: hold ? t("Seconds", "วินาที") : t("Reps", "จำนวนครั้ง"),
    value: reps,
    min: 1,
    max: 100,
    whole: true,
    start: stepFrom,
    less: t("Fewer", "ลดลง"),
    more: t("More", "เพิ่มขึ้น"),
    step: (x, way) => stepReps(x, way, e),
  });
}
/** Today's sets, newest exercise first. A tap opens the window that corrects one. `here` is
 * the exercise on the card: its sets need no name. */
function loggedSets(parent, sets, here = "") {
  if (!sets.length) return;
  const list = el("div", parent, undefined, "logged-sets");
  settle(list);
  el(
    "small",
    list,
    t("Logged today · tap a set to correct it", "วันนี้บันทึกแล้ว · แตะเซตที่ผิดเพื่อแก้"),
  );
  for (const id of [...new Set(sets.map((s) => s.exercise))].reverse()) {
    if (id !== here) el("span", list, nameOf(id), "logged-name");
    for (const s of sets.filter((x) => x.exercise === id)) {
      const b = btn(list, setText(s), () => fixSet(s));
      el(
        "small",
        b,
        s.warmup
          ? t("warm-up", "วอร์มอัป")
          : s.technique
            ? "RIR " + s.rir
            : t("not counted", "ไม่นับ"),
      );
      b.setAttribute(
        "aria-label",
        t("Correct ", "แก้ ") + nameOf(s.exercise) + " " + setText(s),
      );
    }
  }
}
/** Correct the numbers of a logged set, or take it out. */
function fixSet(set) {
  // An imported record can name an exercise this version does not have.
  const e = exercises.find((x) => x.id === set.exercise) ?? {
    id: set.exercise,
    unit: "reps",
    equipment: "",
  };
  const back = el("div", document.body, undefined, "sys-modal at-top");
  const win = el("div", back, undefined, "sys-window fix-window");
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-modal", "true");
  win.setAttribute("aria-labelledby", "fix-title");
  el("small", win, "SYSTEM", "sys-tag");
  el("h2", win, t("Correct this set", "แก้เซตนี้")).id = "fix-title";
  el("p", win, nameOf(set.exercise), "muted");
  const close = () => takeDown();
  const takeDown = asWindow(back, close);
  const f = el("form", win);
  const g = el("div", f, undefined, "fields");
  setFields(g, "fix", e, set.load, set.reps, set.reps);
  rirChips(g, {
    t,
    value: set.rir,
    target: context().plan.items.find((i) => i.id === set.exercise)?.rir,
  });
  const save2 = el("button", f, t("Save", "บันทึก"), "primary");
  save2.type = "submit";
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    if (save2.disabled) return;
    save2.disabled = true;
    const d = Object.fromEntries(
      [...new FormData(f)].map(([k, v]) => [k, Number(v)]),
    );
    try {
      if (d.load !== set.load && !(await loadLooksRight(set.exercise, d.load)))
        return;
      close();
      await save(
        (s) => {
          const x = s.sets.find((y) => y.id === set.id);
          if (x) Object.assign(x, d);
        },
        { quiet: true },
      );
      notice.textContent =
        t("Corrected: ", "แก้แล้ว: ") + setText({ ...set, ...d });
    } catch (err) {
      notice.textContent = saveError(err);
    } finally {
      save2.disabled = false;
    }
  };
  const row2 = el("div", f, undefined, "sys-actions");
  btn(row2, t("Delete this set", "ลบเซตนี้"), async () => {
    close();
    const at = state.sets.findIndex((x) => x.id === set.id);
    await save(
      (s) => {
        s.sets = s.sets.filter((x) => x.id !== set.id);
      },
      { quiet: true },
    );
    notice.textContent = t("Deleted ", "ลบ ") + setText(set) + t("", " แล้ว");
    offerUndo(() =>
      save(
        (s) => {
          if (!s.sets.some((x) => x.id === set.id)) s.sets.splice(at, 0, set);
        },
        { quiet: true },
      ),
    );
  });
  btn(row2, t("Cancel", "ยกเลิก"), close);
  save2.focus({ preventScroll: true });
}
/** Focus mode: numbered strip of today's exercises (✓ = done). Tap a number, or swipe the
 * card left/right, to preview any exercise without leaving the workout. */
function focusStrip(card, plan, active, viewed, finished) {
  const strip = el("div", card, undefined, "focus-strip");
  card.prepend(strip);
  strip.setAttribute("role", "tablist");
  strip.setAttribute("aria-label", t("Today's exercises", "ท่าของวันนี้"));
  for (const [n, item] of plan.items.entries()) {
    const done = finished(item) >= item.count;
    const b = el("button", strip, (done ? "✓ " : "") + (n + 1));
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(item === viewed));
    b.setAttribute(
      "aria-label",
      n +
        1 +
        " " +
        nameOf(item.id) +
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
  // Sideways only, and after the page is drawn: scrollIntoView here ran while the page was
  // still half built and threw the player back to the top after every set.
  requestAnimationFrame(() => {
    const on = /** @type {HTMLElement | null} */ (
      strip.querySelector('[aria-selected="true"]')
    );
    if (on)
      strip.scrollLeft =
        on.offsetLeft -
        strip.offsetLeft -
        (strip.clientWidth - on.offsetWidth) / 2;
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
    if (target.closest("input, select, textarea, .focus-strip")) return;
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
  focusHead(
    card,
    plan,
    item,
    (done >= item.count
      ? t("Done", "เล่นแล้ว")
      : done
        ? t("Started", "เล่นไปแล้ว") + " " + done + "/" + item.count
        : t("Preview", "ดูล่วงหน้า")) +
      " · " +
      item.count +
      " × " +
      repsText(item, e),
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
        setRest(0);
        render();
      },
      true,
    );
  btn(row2, t("Back to current", "กลับท่าปัจจุบัน"), () => {
    focusView = null;
    render();
  });
  const advice = done ? null : nextAdvice(e, item);
  if (advice) el("p", card, advice.text, "load-advice");
  const ids = itemSetIds(plan, item, exercises);
  loggedSets(
    card,
    onDate("sets").filter((s) => ids.has(s.exercise)),
    e.id,
  );
  msg(
    card,
    "RIR " +
      item.rir +
      " · " +
      restText(e.rest) +
      " · " +
      t(e.primaryEn, e.primaryTh) +
      " · " +
      t(e.equipment, e.equipmentTh),
  );
  exerciseArt(card, e, t);
  msg(card, t(e.execution, e.executionTh));
}
const WARMUP_KEY = "self-leveling-warmup";
/** Warm-up ticks in one row (option A), before the first working set of the first exercise
 * for each muscle. Ticks are remembered for the day; warm-ups are not counted as sets. */
function warmupRow(card, item, e) {
  const last = state.sets
    .filter((s) => s.exercise === e.id && s.date < date && !s.warmup)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const steps = bodyweightIds.has(e.id)
    ? [t("5 reps, no added weight", "5 ครั้ง ไม่ถ่วงน้ำหนัก")]
    : warmupSets(
        last && !easeBack(last.date) ? last.load : undefined,
        e,
        state.profile.increment,
      ).map((w) => kg(w.load) + " × " + w.reps);
  if (!steps.length)
    steps.push(t("Light weight × 8–10", "น้ำหนักเบา × 8–10 ครั้ง"));
  let saved = { date: "", done: {} };
  try {
    saved = JSON.parse(localStorage.getItem(WARMUP_KEY) || "null") ?? saved;
  } catch {
    /* ignore */
  }
  if (saved.date !== date) saved = { date, done: {} };
  const ticks = new Set(saved.done[item.base] ?? []);
  const line = el("div", card, undefined, "warmup");
  line.setAttribute("role", "group");
  line.setAttribute(
    "aria-label",
    t("Warm up first (not counted as sets)", "วอร์มอัปก่อน (ไม่นับเป็นเซต)"),
  );
  const name = el("small", line);
  const label = () => {
    name.textContent = steps.every((_, i) => ticks.has(i))
      ? t("Warmed up", "วอร์มอัปแล้ว")
      : t("Warm-up", "วอร์มอัป");
  };
  for (const [i, text] of steps.entries()) {
    const step = el("label", line, undefined, "warmup-step");
    const c = el("input", step);
    el("span", step, text);
    c.type = "checkbox";
    c.checked = ticks.has(i);
    c.setAttribute("aria-label", t("Warm-up done: ", "วอร์มอัปเสร็จ: ") + text);
    c.onchange = () => {
      if (c.checked) ticks.add(i);
      else ticks.delete(i);
      saved.done[item.base] = [...ticks];
      label();
      try {
        localStorage.setItem(WARMUP_KEY, JSON.stringify(saved));
      } catch {
        /* ignore */
      }
    };
  }
  label();
}
/** "Swap machine": exercises that train the same muscles; today only, or every such day. */
function swapButton(parent, plan, item) {
  const options = swapChoices(
    plan,
    item,
    exercises,
    activeProject(state).ref,
  ).filter((x) => x.id !== item.id);
  if (!options.length) return;
  const b = btn(parent, t("Swap machine", "เปลี่ยนเครื่อง"), () =>
    swapPicker(plan, item, options),
  );
  b.classList.add("swap-btn");
}
/** Make a swap the standing choice for a session. Going back to the original exercise needs
 * no entry, unless "pull-ups & dips" would replace it again: then the choice is written
 * down, because the player's own pick wins over that switch. */
function keepSwap(s, day, base, id) {
  if (id === base && !(s.bwLifts && BW_SWAPS[base]))
    delete s.programSwaps[day][base];
  else s.programSwaps[day][base] = id;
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
  const close = () => takeDown();
  const takeDown = asWindow(back, close);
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
          keepSwap(s, day, item.base, x.id);
        }
      }).catch(notSaved);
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
  const first = dayOne();
  el(
    "p",
    b,
    first ? first.about : t(...reasons[r.mode]),
    r.mode === "stop" ? "danger" : "",
  );
  if (first || r.mode === "unknown") {
    const ask = btn(
      b,
      first ? first.label : t("Check in", "เช็กอิน"),
      first ? first.start : () => checkinWindow(),
      // A card above that asks something has the one white button.
      !main.querySelector(".missed-card .primary"),
    );
    ask.classList.add("pill-cta");
    icon(ask, "arrow");
    ask.append(ask.firstElementChild);
    // Resting on day one is fine too: its mission needs the check-in.
    if (first && r.mode === "unknown")
      btn(b, t("Rest today, just check in", "วันนี้พัก ขอเช็กอินอย่างเดียว"), () =>
        checkinWindow(),
      );
  }
  // A training day the check-in (or pain) turned into rest pays the rest mission.
  const questKind =
    trainingDays.includes(plan.day) &&
    (plan.items.length || r.mode === "unknown")
      ? "training"
      : "recovery";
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
  const project = activeProject(state);
  const focus = projectPrograms[project.ref]?.focus;
  const programLine = el("p", b, "", "muted program-line");
  programLine.textContent =
    t("Program", "โปรแกรม") +
    " · " +
    project.name +
    " · " +
    (onUpperPlan(state, weekOfDate(state, date))
      ? thirdSetOn(state, date)
        ? t(
            "V-taper and arms · 3 hard sets",
            "เน้นไหล่ ปีก และแขน · ท่าละ 3 เซตหนัก",
          )
        : t(
            "V-taper and arms · 2 hard sets",
            "เน้นไหล่ ปีก และแขน · ท่าละ 2 เซตหนัก",
          )
      : (weekOfDate(state, date).some((m) => m.startsWith("full"))
          ? t("Full body · ", "ฝึกทั้งตัว · ")
          : "") +
        (focus
          ? t(
              focus[0] + ", " + focus[1] + " first",
              "เน้น" + focus[2] + " " + focus[3] + "ก่อน",
            )
          : t("Balanced split", "แบ่งสมดุล")));
  const programLinks = el("div", b, undefined, "program-links");
  btn(programLinks, t("Change project", "เปลี่ยนโปรเจกต์"), () =>
    go("transformation"),
  );
  btn(programLinks, t("Edit weekly schedule", "แก้ตารางรายสัปดาห์"), () => {
    go("settings", 1);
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
        (doneToday.minutes ? " · " + min(doneToday.minutes) : "") +
        (training ? " · " + t("View report", "ดูสรุป") : ""),
    );
  } else if (active) {
    // Leaving keeps the clock running (the time bar shows it on every page and can pause
    // it), so there is nothing to ask and nothing to lose.
    const toggleFocus = () => {
      if (!focusMission) {
        if (workoutStart()) resumeWorkout();
        else setWorkoutStart(Date.now());
      }
      focusMission = !focusMission;
      focusView = null;
      render();
    };
    if (dayView && !focusMission)
      dayStart = [
        workoutStart()
          ? t("Resume workout", "ฝึกต่อ")
          : t("Start workout", "เริ่มฝึก"),
        toggleFocus,
      ];
    else {
      const toggle = btn(
        b,
        focusMission
          ? t("Exit focus mode", "ออกจากโหมดฝึก")
          : workoutStart()
            ? t("Resume workout", "ฝึกต่อ")
            : t("Start workout", "เริ่มฝึก"),
        toggleFocus,
        true,
      );
      if (focusMission) toggle.id = "exit-focus";
    }
    if (focusMission) {
      // The next exercise that still has sets left, wherever it is in the list.
      const at = plan.items.indexOf(active);
      const next = [
        ...plan.items.slice(at + 1),
        ...plan.items.slice(0, at),
      ].find((i) => finished(i) < i.count);
      if (next) msg(b, t("Next", "ท่าถัดไป") + " · " + nameOf(next.id));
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
      min(plan.minutes) +
        " · " +
        t("Includes warm-up, rest and transitions", "รวมวอร์มอัป พัก และเปลี่ยนท่า"),
    );
  const from = main.children.length;
  reminders(main);
  for (const e of [...main.children].slice(from)) inSection(0, e);
  weekPreview(main);
  const planBlock = document.getElementById("week-preview");
  if (planBlock) inSection(1, planBlock);
  if (plan.items.length) {
    const d = inSection(2, el("details", main));
    el("summary", d, t("Adjust exercises", "เปลี่ยนท่าฝึก"));
    for (const item of plan.items) {
      const original = exercises.find((x) => x.id === item.base),
        options = swapChoices(plan, item, exercises, activeProject(state).ref);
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
        }).catch(notSaved);
    }
  }
  const sequence = el("div", main, undefined, "sequence");
  if (plan.items.length) inSection(2, sequence);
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
        restText(e.rest),
    );
    msg(p, state.lang === "th" ? e.executionTh : e.execution);
    const previous = state.sets
      .filter((s) => s.exercise === e.id && s.date < date && !s.warmup)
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
          "Every set hit the top reps with some left. Go up to",
          "ถึงเป้าทุกเซตและยังเหลือแรง ครั้งหน้าเพิ่มเป็น",
        ],
        stop: [
          "This hurt last time. Make sure it is gone first.",
          "ครั้งก่อนเจ็บ หายก่อนค่อยเล่นท่านี้อีก",
        ],
        technique: [
          "Keep or reduce load to restore technique.",
          "น้ำหนักเดิมหรือเบาลง เอาฟอร์มให้นิ่งก่อน",
        ],
        hold: ["Same weight. Go for more reps.", "น้ำหนักเดิม ทำให้ได้ครั้งมากขึ้น"],
        decrease: [
          "Every set came up short on reps. Drop to",
          "ทุกเซตทำได้ไม่ถึงเป้า ครั้งหน้าลดเหลือ",
        ],
        unknown: ["No working set recorded.", "ยังไม่มีเซตจริง"],
      };
      const back = action === "stop" ? "" : easeBack(previous[0].date);
      row(
        p,
        back ||
          t(...why[action]) +
            (action === "increase" || action === "decrease"
              ? " " + kg(nextLoad(sets, e, action, state.profile.increment))
              : ""),
      );
    }
  }
  if (plan.items.length) {
    const g = inSection(
      3,
      form(main, t("Log a set", "บันทึกเซต"), async (d) =>
        (await loadLooksRight(d.exercise, d.load)) ? record("sets", d) : false,
      ),
    );
    select(
      g,
      "exercise",
      t("Exercise", "ท่าฝึก"),
      (focusMission ? [active] : plan.items).map((i) => [i.id, nameOf(i.id)]),
    );
    n(g, "load", "External load (kg)", "น้ำหนักที่ยก (กก.)", "", 0, 1000);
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
        "RIR คือยังไหวอีกกี่ครั้งโดยฟอร์มไม่เสีย เช่น ทำ 8 ครั้งแล้วยังไหวอีก 2 ครั้ง ก็ใส่ 2 แอปดูเลขนี้ว่าควรเพิ่มน้ำหนักหรือยัง",
      ),
    );
    // Technique starts ticked: most sets are clean, and an unticked box silently drops the set.
    for (const [k, en, th] of [
      ["technique", "Good form", "ฟอร์มดี"],
      ["pain", "Abnormal pain", "ปวดผิดปกติ"],
      ["warmup", "Warm-up set", "เซตวอร์มอัป"],
    ])
      input(g, k, t(en, th), "checkbox", k === "technique");
    // Counts on the time bar, like the rest after a saved set.
    const timer = inSection(3, box(main, t("Rest timer", "จับเวลาพัก"))),
      v = n(timer, "seconds", "Seconds", "วินาที", timerDuration, 10, 600);
    btn(timer, t("Start timer", "เริ่มเวลา"), () => {
      if (!v.reportValidity()) return;
      unlockAudio();
      timerDuration = v.valueAsNumber;
      setRest(Date.now() + timerDuration * 1000);
      watchRest();
    });
  }
  const logged = onDate("sets");
  for (const s of logged)
    entryRow(
      main,
      "sets",
      s,
      nameOf(s.exercise) +
        " · " +
        setText(s) +
        " · " +
        s.rir +
        " RIR" +
        (s.warmup ? t(" · warm-up", " · วอร์มอัป") : "") +
        (s.pain ? t(" · pain", " · ปวด") : "") +
        (s.technique
          ? ""
          : t(" · not counted: technique", " · ไม่นับ: ท่ายังไม่ถูก")),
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
      confirmRest,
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
    inSection("all", finish);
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
      row(summary, t("Workout time", "เวลาฝึก") + " · " + min(quest.minutes));
    row(
      summary,
      t("Working sets logged", "เซตจริงที่บันทึก") +
        " · " +
        logged.filter((s) => !s.warmup).length,
    );
  }
  sideQuests(r, plan);
}
/** Ask, then log today's rest mission. */
async function confirmRest() {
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
  const cut = cutText(context());
  if (cut) el("p", view, cut, "cut-note");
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
  const legDay = regionOf(plan.day).includes("lower");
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
          "เหมาะช่วงลดไขมัน ได้เหนื่อยแต่ไม่หนักข้อ ฟื้นทันวันยกเวท",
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
/** Nutrition page: the meal being fixed (its id), and whether yesterday is shown. */
let mealEdit = "";
let foodYesterday = false;
/** Name of a meal saved without one; not worth offering again. */
const NO_NAME = ["Meal", "มื้ออาหาร"];
function food() {
  const day = foodYesterday ? shiftDay(date, -1) : date;
  foodLeft(day);
  mealForm(day);
  mealList(day);
  calorieCheck();
  dailyTargets(day);
}
/** What is left to eat on a day: calories large, then protein, carbs and fat. */
function foodLeft(day) {
  const goal = targetOn(day),
    sum = totals(day),
    left = Math.round(goal.kcal) - Math.round(sum.kcal);
  const card = el("section", main, undefined, "panel hero food-left");
  card.setAttribute("aria-label", t("Left to eat", "ยังกินได้อีก"));
  if (day !== date)
    el("p", card, t("Yesterday", "เมื่อวาน") + " · " + dayLabel(day), "food-day");
  const big = el("p", card, undefined, "food-big");
  if (!left) el("strong", big, t("Right on target", "ครบเป้าพอดี"));
  else {
    const over = left < 0;
    if (state.lang === "th") el("span", big, over ? "เกินเป้า" : "เหลือ");
    el("strong", big, num(Math.abs(left)));
    el("span", big, over ? t("kcal over", "kcal") : t("kcal left", "kcal"));
  }
  el(
    "p",
    card,
    t("Eaten ", "กินแล้ว ") +
      num(sum.kcal) +
      t(" of ", " จาก ") +
      num(goal.kcal) +
      (!left || !onTarget(sum.kcal, goal.kcal)
        ? ""
        : left > 0
          ? t(" · on target", " · ตรงเป้าแล้ว")
          : t(" · still on target", " · ยังนับว่าตรงเป้า")),
    "muted",
  );
  const bar = el("div", card, undefined, "track");
  el("i", bar).style.width =
    Math.min(100, Math.round((sum.kcal / goal.kcal) * 100)) + "%";
  const parts = el("div", card, undefined, "food-macros");
  for (const [k, en, th] of [
    ["protein", "Protein", "โปรตีน"],
    ["carbs", "Carbs", "คาร์บ"],
    ["fat", "Fat", "ไขมัน"],
  ]) {
    const more = Math.round(goal[k]) - Math.round(sum[k]);
    const cell = el("div", parts);
    el("small", cell, t(en, th));
    el(
      "b",
      cell,
      more > 0
        ? t(num(more) + " g left", "เหลือ " + num(more) + " ก.")
        : !more || k === "protein"
          ? t("Reached", "ครบแล้ว")
          : t(num(-more) + " g over", "เกิน " + num(-more) + " ก."),
    );
    el("span", cell, num(sum[k]) + " / " + num(goal[k]));
  }
}
/** Log a meal, or fix the one in `mealEdit`. Any one number will do; a meal eaten often fills
 * the form with one tap. */
function mealForm(day) {
  const editing = onDate("meals", day).find((m) => m.id === mealEdit),
    drawnAt = performance.now();
  if (!editing) mealEdit = "";
  const grid = form(
    main,
    editing
      ? t("Fix this meal", "แก้มื้อนี้")
      : day === date
        ? t("Log a meal", "บันทึกมื้ออาหาร")
        : t("Log a meal for yesterday", "บันทึกมื้อของเมื่อวาน"),
    async (d) => {
      if (["kcal", "protein", "carbs", "fat"].every((k) => d[k] == null)) {
        // The second tap of a double tap on Save lands on the next, still empty form.
        if (!d.name && performance.now() - drawnAt < 600) return false;
        fields.kcal.focus();
        throw new PlainError(
          t(
            "Not saved: fill in at least one number, kcal or grams.",
            "ยังไม่ได้บันทึก: ใส่ตัวเลขอย่างน้อยหนึ่งช่อง จะเป็น kcal หรือกรัมก็ได้",
          ),
        );
      }
      const meal = {
        name: d.name.trim() || t(NO_NAME[0], NO_NAME[1]),
        protein: d.protein ?? 0,
        carbs: d.carbs ?? 0,
        fat: d.fat ?? 0,
        fiber: d.fiber,
        // Only calories that were typed are stored; the rest is worked out from the grams.
        ...(d.kcal == null ? {} : { kcal: d.kcal }),
      };
      mealEdit = "";
      try {
        await save((s) => {
          const at = s.meals.findIndex((m) => m.id === editing?.id);
          if (at < 0)
            // Prices are hidden for now, the record still has the field.
            s.meals.push({
              ...meal,
              cost: 0,
              id: crypto.randomUUID(),
              date: day,
            });
          else {
            // Same record, new contents; without typed calories the grams count again.
            s.meals[at] = { ...s.meals[at], ...meal };
            if (d.kcal == null) delete s.meals[at].kcal;
          }
        });
      } catch (err) {
        mealEdit = editing?.id ?? "";
        throw err;
      }
    },
    editing ? t("Save changes", "บันทึกที่แก้") : undefined,
  );
  const f = grid.closest("form"),
    card = f.parentElement,
    actions = f.querySelector(".actions");
  card.classList.add("meal-form");
  // Typed values survive a redraw, but never move from one meal into another.
  f.dataset.key = "meal" + mealEdit;
  const fields = {
    name: input(
      grid,
      "name",
      t("Meal", "กินอะไร"),
      "text",
      "",
      undefined,
      undefined,
      true,
    ),
    kcal: n(grid, "kcal", "kcal", "kcal", "", 0, 10000, true),
    protein: n(grid, "protein", "Protein (g)", "โปรตีน (ก.)", "", 0, 500, true),
    carbs: n(grid, "carbs", "Carbs (g)", "คาร์บ (ก.)", "", 0, 1500, true),
    fat: n(grid, "fat", "Fat (g)", "ไขมัน (ก.)", "", 0, 500, true),
  };
  const hint = msg(grid, "");
  hint.setAttribute("role", "status");
  const more = el("details", grid),
    summary = el("summary", more);
  fields.fiber = n(
    more,
    "fiber",
    "Fiber (g)",
    "ใยอาหาร (ก.)",
    "",
    0,
    150,
    true,
  );
  // A number out of range must not stop Save from inside a folded block.
  fields.fiber.addEventListener("invalid", () => {
    more.open = true;
  });
  const value = (k) => fields[k].valueAsNumber || 0;
  const typed = (k) => fields[k].value !== "";
  const explain = () => {
    const grams = ["protein", "carbs", "fat"].filter(typed);
    const made = calories({
      protein: value("protein"),
      carbs: value("carbs"),
      fat: value("fat"),
    });
    const said = value("kcal");
    hint.textContent = !typed("kcal")
      ? grams.length
        ? t("That makes ", "คิดเป็น ") + num(made) + " kcal"
        : t(
            "One number is enough: kcal, or the grams you know.",
            "ใส่ช่องเดียวก็พอ จะเป็น kcal หรือกรัมที่รู้",
          )
      : !grams.length
        ? t(
            "Counts calories only. Add protein if you know it.",
            "นับแค่แคล รู้โปรตีนก็ใส่เพิ่มได้",
          )
        : made > said * 1.25 + 20 ||
            (grams.length === 3 && made < said * 0.75 - 20)
          ? t(
              "These grams make " +
                num(made) +
                " kcal, not " +
                num(said) +
                ". Check the numbers?",
              "กรัมที่ใส่คิดเป็น " +
                num(made) +
                " kcal ไม่ใช่ " +
                num(said) +
                " เช็กเลขอีกทีไหม",
            )
          : "";
    summary.textContent = typed("fiber")
      ? t("Fiber ", "ใยอาหาร ") + fields.fiber.value + t(" g", " ก.")
      : t("Fiber (optional)", "ใยอาหาร (ไม่ใส่ก็ได้)");
  };
  f.addEventListener("input", explain);
  /** Put a meal in the form, or empty it. Grams the player never gave stay empty. */
  const fill = (m) => {
    for (const [k, i] of Object.entries(fields))
      i.value =
        !m || (m.kcal != null && !["name", "kcal"].includes(k) && !m[k])
          ? ""
          : (m[k] ?? "");
    explain();
  };
  for (const i of Object.values(fields)) {
    if (i.type === "number")
      i.inputMode = i === fields.kcal ? "numeric" : "decimal";
    i.autocomplete = "off";
  }
  // "Next" on the keyboard goes on to the numbers instead of saving a bare name.
  fields.name.enterKeyHint = "next";
  fields.name.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    if (["kcal", "protein", "carbs", "fat"].some(typed)) return;
    e.preventDefault();
    fields.kcal.focus();
  });
  const head = el("div", card, undefined, "meal-head");
  head.append(card.querySelector("h2"));
  card.prepend(head);
  if (editing) {
    fill(editing);
    btn(actions, t("Cancel", "ยกเลิก"), () => {
      mealEdit = "";
      render();
    });
    return;
  }
  explain();
  btn(
    head,
    day === date ? t("Yesterday", "มื้อเมื่อวาน") : t("Back to today", "กลับมาวันนี้"),
    () => {
      foodYesterday = !foodYesterday;
      render();
    },
  );
  const usual = usualMeals(
    state.meals.filter((m) => !NO_NAME.includes(m.name)),
    date,
  );
  if (!usual.length) return;
  const chips = el("div", card, undefined, "chips meal-chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", t("Meals you eat often", "มื้อที่กินบ่อย"));
  f.before(chips);
  for (const m of usual) {
    const c = btn(chips, "", () => {
      const on = c.getAttribute("aria-pressed") !== "true";
      for (const x of chips.children)
        x.setAttribute("aria-pressed", String(x === c && on));
      fill(on ? m : null);
      for (const i of Object.values(fields))
        if (i.value === "") delete i.dataset.typed;
        else i.dataset.typed = "1";
      // Save is the only tap left: have it on screen.
      if (on) actions.scrollIntoView({ block: "nearest" });
    });
    c.classList.add("chip");
    c.setAttribute("aria-pressed", "false");
    el("b", c, m.name);
    el("span", c, num(calories(m)));
    c.setAttribute("aria-label", m.name + " " + num(calories(m)) + " kcal");
  }
}
/** The meals of a day with what is in them, each with a way to fix or delete it. */
function mealList(day) {
  const meals = onDate("meals", day);
  const list = box(
    main,
    day === date
      ? t("Today's meals", "มื้อวันนี้")
      : t("Yesterday's meals", "มื้อเมื่อวาน"),
  );
  if (!meals.length)
    msg(
      list,
      day === date
        ? t("Nothing logged yet today.", "วันนี้ยังไม่ได้บันทึกมื้อไหน")
        : t("Nothing logged for yesterday.", "เมื่อวานไม่ได้บันทึกมื้อไหน"),
    );
  for (const m of meals) {
    const line = el("div", list, undefined, "row entry-row meal-row");
    if (m.id === mealEdit) line.setAttribute("aria-current", "true");
    const text = el("div", line),
      name = el("p", text),
      kcal = num(calories(m)) + " kcal";
    el("b", name, m.name);
    name.append(" · " + kcal);
    // Grams of 0 beside typed calories were never given, so they are not shown as 0.
    const grams = [
      ["protein", "P", "โปรตีน"],
      ["carbs", "C", "คาร์บ"],
      ["fat", "F", "ไขมัน"],
    ]
      .filter(([k]) => m[k] || m.kcal == null)
      .map(
        ([k, en, th]) =>
          t(en, th) +
          "\u00a0" +
          Math.round(m[k] * 10) / 10 +
          t("\u00a0g", "\u00a0ก."),
      );
    el(
      "small",
      text,
      grams.join(" · ") ||
        t("No protein, carbs or fat given", "ไม่ได้ใส่โปรตีน คาร์บ ไขมัน"),
    );
    const acts = el("div", line, undefined, "row-acts");
    btn(acts, t("Edit", "แก้"), () => {
      mealEdit = m.id;
      render();
      const now = main.querySelector(".meal-form");
      now.scrollIntoView({ block: "start" });
      const h = now.querySelector("h2");
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }).setAttribute("aria-label", t("Edit ", "แก้ ") + m.name);
    btn(acts, t("Delete", "ลบ"), () =>
      removeEntry("meals", m, m.name + " · " + kcal),
    ).setAttribute("aria-label", t("Delete ", "ลบ ") + m.name);
  }
}
/** The advice on the calorie target. */
function calorieCheck() {
  const p = state.profile,
    asked = [state.measures, state.meals, p, date, state.oldTargets];
  const seen = reviewDays(...asked),
    reason = calorieReview(...asked);
  const low = seen.intake < p.kcal;
  const advice = {
    moreData: [
      "Weighed in on " +
        seen.weighed +
        " of 14 days · food logged on " +
        seen.logged +
        " of 14.",
      "ชั่งแล้ว " +
        seen.weighed +
        " จาก 14 วัน · บันทึกอาหาร " +
        seen.logged +
        " จาก 14 วัน",
    ],
    newTarget: seen.steady
      ? [
          "This calorie target is " +
            seen.steady +
            (seen.steady === 1 ? " day" : " days") +
            " old. Follow it for 14 days, then the app can tell whether to change it.",
          "เป้าแคลนี้เพิ่งใช้มา " +
            seen.steady +
            " วัน กินตามนี้ให้ครบ 14 วันก่อน แล้วแอปจะบอกว่าต้องปรับไหม",
        ]
      : [
          "You changed the calorie target today. Follow it for 14 days, then the app can tell whether to change it.",
          "เพิ่งเปลี่ยนเป้าแคลวันนี้ กินตามนี้ให้ครบ 14 วันก่อน แล้วแอปจะบอกว่าต้องปรับไหม",
        ],
    adherence: [
      "You logged about " +
        num(seen.intake) +
        " kcal a day, " +
        (low ? "under" : "over") +
        " your target of " +
        num(p.kcal) +
        ". " +
        (low ? "Some meals may be missing. " : "") +
        "Get closer to it first, then see whether it needs a change.",
      "บันทึกไว้เฉลี่ยวันละ " +
        num(seen.intake) +
        " kcal " +
        (low ? "ต่ำกว่าเป้า " : "เกินเป้า ") +
        num(p.kcal) +
        (low ? " อาจมีมื้อที่ลืมใส่" : "") +
        " กินให้ใกล้เป้าก่อน แล้วค่อยดูว่าต้องปรับไหม",
    ],
    loss: [
      "Weight trend declined. Review unexplained loss.",
      "แนวโน้มน้ำหนักลด ควรประเมินสาเหตุ",
    ],
    consider100: [
      "Slow gain with consistent intake. Consider 100 extra kcal/day.",
      "น้ำหนักขึ้นช้าแม้กินสม่ำเสมอ พิจารณาเพิ่ม 100 kcal/วัน",
    ],
    cutFast: [
      "Losing more than 1 % of your weight a week. Eat about 100 kcal/day more to protect muscle.",
      "ลดเร็วกว่าสัปดาห์ละ 1 % ของน้ำหนักตัว กินเพิ่มวันละราว 100 kcal เพื่อรักษากล้าม",
    ],
    cutStalled: [
      "Your weight is not coming down. Check the food log first, then try about 100 kcal/day less.",
      "น้ำหนักยังไม่ลง เช็กบันทึกอาหารก่อน แล้วลองลดวันละราว 100 kcal",
    ],
    cutFloor: [
      "Your weight is not coming down, but your target is already the lowest the app sets. Move more rather than eating less, or ask a dietitian.",
      "น้ำหนักยังไม่ลง แต่เป้าแคลอรีต่ำสุดที่แอปตั้งให้แล้ว ให้ขยับตัวเพิ่มแทนการกินน้อยลง หรือปรึกษานักโภชนาการ",
    ],
    keepDown: [
      "Your weight is drifting down. Eat about 100 kcal/day more to hold it.",
      "น้ำหนักเริ่มลง กินเพิ่มวันละราว 100 kcal เพื่อรักษาไว้",
    ],
    keepUp: [
      "Your weight is drifting up. Eat about 100 kcal/day less to hold it.",
      "น้ำหนักเริ่มขึ้น ลดลงวันละราว 100 kcal เพื่อรักษาไว้",
    ],
    maintain: [
      "Your weight is moving as planned. Keep eating the same.",
      "น้ำหนักไปตามเป้าแล้ว กินเท่าเดิมต่อได้เลย",
    ],
    reviewWaist: [
      "Weight is up fast. Check your waist first, some of it may be water.",
      "น้ำหนักขึ้นเร็ว ดูรอบเอวก่อน บางส่วนอาจเป็นน้ำ",
    ],
  };
  const check = box(main, t("Calorie check", "เช็กแคลอรี"));
  el("p", check, t(...advice[reason]));
  if (reason === "moreData")
    msg(
      check,
      t(
        "Counted up to yesterday. With 4 weigh-ins a week and food on 10 days, the app can tell whether your calories need a change.",
        "นับถึงเมื่อวาน ชั่งให้ได้สัปดาห์ละ 4 วัน และบันทึกอาหารให้ได้ 10 วัน แอปถึงจะบอกได้ว่าต้องปรับแคลไหม",
      ),
    );
  const { rest, tdee } = nutrition(p, currentWeight());
  msg(
    check,
    t("Estimated resting / daily expenditure", "ร่างกายใช้ราว ๆ (ตอนพัก / ทั้งวัน)") +
      " " +
      num(rest) +
      " / " +
      num(tdee) +
      " kcal",
  );
}
/** The targets behind the numbers on top, and the pace they lead to. */
function dailyTargets(day) {
  const p = state.profile,
    targets = nutrition(p, currentWeight()),
    b = el("details", main);
  el("summary", b, t("Daily targets", "เป้าหมายประจำวัน"));
  el(
    "p",
    b,
    num(p.kcal) +
      " kcal · " +
      t(
        "P " + targets.protein + " g · C " + targets.carbs + " g · F ",
        "โปรตีน " +
          targets.protein +
          " ก. · คาร์บ " +
          targets.carbs +
          " ก. · ไข\u2060มัน ",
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
          num(p.kcal) +
          " kcal → " +
          p.target +
          " kg in about " +
          pace.weeks +
          " weeks",
        "ที่ " +
          num(p.kcal) +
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
  const meals = onDate("meals", day),
    withFiber = meals.filter((m) => Number.isFinite(m.fiber));
  if (withFiber.length)
    msg(
      b,
      t("Fiber logged: ", "ใยอาหารที่บันทึก ") +
        Math.round(withFiber.reduce((a, m) => a + m.fiber, 0) * 10) / 10 +
        t(" g", " ก.") +
        (withFiber.length < meals.length
          ? t(
              " in " + withFiber.length + " of " + meals.length + " meals",
              " จาก " + withFiber.length + " ใน " + meals.length + " มื้อ",
            )
          : ""),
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
  // Filled in once at the start, so it stays closed.
  const fold = inSection(1, el("details", main));
  el(
    "summary",
    fold,
    t("Starting strength (self-reported)", "แรงตอนเริ่มใช้แอป (กรอกเอง)"),
  );
  const fields = form(
    fold,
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
    "สควอต 1RM (กก.)",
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
    "ดึงข้อ (ครั้งสูงสุด)",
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
  main.querySelector(".status-window")?.before(progressCard(main));
  const mass = currentWeight(),
    player = xp(),
    hunter = hunterProfile(withBaseline(state, date), date, mass);
  const rank = hunter?.rank ?? "E";
  const mean = weekMean(state.measures, date);
  const b = box(main, t("Player record", "บันทึกผู้เล่น"), true);
  el(
    "strong",
    b,
    t("Rank ", "แรงก์ ") + rank + " · " + num(player.xp) + " XP",
    "metric",
  );
  msg(
    b,
    kg(mass) +
      " / " +
      kg(state.profile.target) +
      (mean
        ? " · " + t("7-day mean", "ค่าเฉลี่ย 7 วัน") + " " + kg(mean.toFixed(1))
        : ""),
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
  // The card and the window above already show rank, level and lifts: the details are
  // part of the analysis.
  const dossier = inSection(2, el("div", main, undefined, "dossier-columns"));
  dossier.append(b);
  if (hunter) {
    const hb = inSection(
      2,
      box(main, t("How your rank is calculated", "แรงก์คำนวณอย่างไร")),
    );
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
            "บันทึกเบนช์ สควอต เดดลิฟต์ หรือดึงข้อ เพื่อให้มีคะแนนแรง",
          ),
    );
    msg(
      hb,
      t(
        "Strength compares lifts per kg of bodyweight with population standards (novice ≈ bench 1×, squat 1.25×, deadlift 1.5×; top 10% of young competitive lifters ≈ 1.95× / 2.83× / 3.25×). Physique uses muscle for your height (FFMI) with a body-fat penalty. Log your waist for a measured body-fat estimate instead of a BMI-based one.",
        "คะแนนแรงเทียบน้ำหนักที่ยกได้ต่อน้ำหนักตัวกับเกณฑ์ทั่วไป (มือใหม่ ≈ เบนช์ 1 เท่า สควอต 1.25 เท่า เดดลิฟต์ 1.5 เท่า; นักกีฬาแข่งวัยหนุ่ม 10% บนสุด ≈ 1.95 / 2.83 / 3.25 เท่า) คะแนนรูปร่างใช้มวลกล้ามเทียบส่วนสูง (FFMI) หักคะแนนเมื่อไขมันสูง บันทึกรอบเอวเพื่อให้ค่าไขมันแม่นกว่าการประมาณจาก BMI",
      ),
    );
  }
  // Weight is logged often, a starting 1RM once: the measurements come first.
  const f = inSection(
    1,
    form(main, t("Body measurements", "บันทึกสัดส่วน"), (v) =>
      record("measures", v, true),
    ),
  );
  weighInList();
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
  const today = onDate("measures")[0] || {};
  /** The last value stays in sight while the field is empty. */
  const last = (k) =>
    [...state.measures]
      .filter((m) => m.date <= date && m[k])
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.[k];
  const hint = (i, k) => {
    if (last(k)) i.placeholder = String(last(k));
  };
  hint(
    n(f, "weight", "Weight (kg)", "น้ำหนัก (กก.)", today.weight, 30, 350),
    "weight",
  );
  for (const [k, en, th] of BODY_SIZES)
    hint(n(f, k, en + " (cm)", th + " (ซม.)", today[k], 1, 300, true), k);
  const trendBox = sessionTrend(uiContext(), main);
  if (trendBox) inSection(2, trendBox);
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
      const label = nameOf(id);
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
          .map((s) =>
            reps || body ? s.reps : estimateStrength(s.load, s.reps),
          )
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
  const phase = inSection(2, box(main, t("Training phase", "ระยะการฝึก")));
  row(phase, t(...phaseNames[state.phase?.level ?? 0]));
  const review = phaseReview(state, date);
  const level = Math.min(state.phase?.level ?? 0, 4);
  const does = (l) => {
    const r = phaseRules[l];
    if (isUpperFocus(state.profile?.week))
      return (
        (thirdSetOn(state, date)
          ? t("3 hard sets on most lifts", "เกือบทุกท่า 3 เซตหนัก")
          : t("2 hard sets per lift", "ทุกท่า 2 เซตหนัก")) +
        t(
          " · RIR 2 on main lifts, 1 on the rest",
          " · ท่าหลัก RIR 2 ท่าเล็ก RIR 1",
        ) +
        (r.heavyRange
          ? " · " + t("main compounds 5–8 reps", "ท่าหลัก compound 5–8 ครั้ง")
          : "")
      );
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
    btn(phase, t("Advance training phase", "เข้าสู่ระยะถัดไป"), async () => {
      if (
        await systemConfirm(
          t("Move to the next training phase?", "เข้าสู่ระยะถัดไป?"),
          t("Next: ", "ระยะถัดไป: ") +
            t(...phaseNames[level + 1]) +
            " · " +
            does(level + 1),
          t("Start next phase", "เริ่มระยะถัดไป"),
        )
      )
        return save((s) => {
          if (phaseReview(s, date) === "eligible")
            s.phase = { level: (s.phase?.level ?? 0) + 1, since: date };
        });
    });
  const radars = inSection(2, el("details", main));
  el("summary", radars, t("Detailed radars", "เรดาร์แบบละเอียด"));
  const characteristics = el("div", radars, undefined, "dossier-columns");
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
  const v = inSection(
    2,
    box(main, t("Last seven days · weighted sets", "7 วันล่าสุด · เซตถ่วงน้ำหนัก")),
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
}
/** Earlier weigh-ins, newest first, each with a way to correct it. */
function weighInList() {
  const all = [...state.measures].sort((a, b) => b.date.localeCompare(a.date));
  if (!all.length) return;
  const b = inSection(1, box(main, t("Earlier weigh-ins", "ที่จดไว้")));
  const line = (p, m) => {
    const text = [
      dayLabel(m.date),
      kg(m.weight),
      ...BODY_SIZES.filter(([k]) => m[k]).map(
        ([k, en, th]) => t(en, th) + " " + m[k],
      ),
    ].join(" · ");
    const item = row(p, text);
    item.classList.add("entry-row");
    btn(item, t("Edit", "แก้"), () => weighIn(m.date)).setAttribute(
      "aria-label",
      t("Edit ", "แก้ ") + text,
    );
  };
  for (const m of all.slice(0, 7)) line(b, m);
  if (all.length > 7) {
    const rest = el("details", b);
    el("summary", rest, t("Older", "ก่อนหน้านี้") + " (" + (all.length - 7) + ")");
    for (const m of all.slice(7)) line(rest, m);
  }
}
function science() {
  msg(
    main,
    t(
      "Research findings and their limits. Prototype thresholds are configurable engineering choices.",
      "ผลงานวิจัยและข้อจำกัด ชื่องานวิจัยคงไว้เป็นภาษาต้นฉบับเพื่อให้ค้นต่อได้ ค่าเกณฑ์ของระบบเป็นการออกแบบทางวิศวกรรม",
    ),
  );
  for (const r of shownStudies(references, seesUpperFocus(state))) {
    const d = el("details", main);
    const th = state.lang === "th" ? evidenceTh[r.id] : null;
    const top = el("summary", d, undefined, "study");
    el("small", top, String(r.year));
    el("span", top, r.title);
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
    if (fileObj.size > 60e6) throw Error("Backup too large");
    const s = validate(JSON.parse(await fileObj.text()));
    if (
      await systemConfirm(
        t("Restore this backup?", "กู้คืนจากไฟล์นี้?"),
        t(
          "It replaces every record on this device with the ones in the file.",
          "ข้อมูลทั้งหมดในเครื่องนี้จะถูกแทนที่ด้วยข้อมูลในไฟล์",
        ),
        t("Restore", "กู้คืน"),
        true,
      )
    ) {
      skipOnboarding();
      forgetDeviceNotes(["self-leveling-backup", SOUND_KEY]);
      focusMission = false;
      setRest(0);
      await save(() => s, { quiet: true });
    }
  } catch (e) {
    console.error(e);
    const stored = /** @type {any} */ (e)?.name;
    alert(
      ["StorageError", "QuotaExceededError"].includes(stored)
        ? saveError(e)
        : t(
            "This file cannot be restored. It is damaged, or it is not a SELF LEVELING backup. Your current records are unchanged.",
            "กู้คืนไฟล์นี้ไม่ได้ ไฟล์อาจเสีย หรือไม่ใช่ไฟล์สำรองของ SELF LEVELING ข้อมูลเดิมในเครื่องยังอยู่ครบ",
          ),
    );
  }
}
/** Drop this phone's side notes (running workout, ticks, reminders seen) that belong to
 * the records being replaced. The records themselves are not touched here. */
function forgetDeviceNotes(keep = []) {
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith("self-leveling-") && !keep.includes(k))
        localStorage.removeItem(k);
  } catch {
    /* storage unavailable: nothing to forget */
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
      t("Light week · ", "สัปดาห์เบา · เหลืออีก ") +
        left +
        t(left === 1 ? " day left" : " days left", " วัน") +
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
          t("Week of ", "สัปดาห์ ") +
            dayLabel(ws) +
            " · " +
            w.doneDays +
            "/" +
            w.plannedDays +
            t(" days", " วัน"),
        );
        el("span", head, kg(w.volume.toLocaleString()) + " · +" + w.xp + " XP");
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
          rep.minutes ? min(rep.minutes) : "",
          rep.done + "/" + rep.planned + " " + t("sets", "เซต"),
          kg(rep.volume.toLocaleString()),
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
/** Before the standing week changes: every week so far keeps the plan it had, and so do the
 * days of this week that are over (today too, once its quest is done). Without this a new
 * schedule turned old rest days into missed workouts and restarted the streak. */
function freezePast(s, next) {
  const old = s.profile?.week;
  if (!old || old.every((m, i) => m === next[i])) return;
  const ws = weekStart(date);
  const gone = dayIdx(date) + (questOn(date) ? 1 : 0);
  s.weekShifts ??= {};
  for (let w = weekStart(firstDay()); w < ws; w = shiftDay(w, 7))
    s.weekShifts[w] ??= [...old];
  const now = s.weekShifts[ws] ?? old;
  const mixed = [...now.slice(0, gone), ...next.slice(gone)];
  if (mixed.every((m, i) => m === next[i])) delete s.weekShifts[ws];
  else s.weekShifts[ws] = mixed;
}
/** Save a this-week-only plan. Earlier weeks are kept: the streak reads them. */
function saveThisWeek(w, letGo = null) {
  const ws = weekStart(date);
  const today = dayIdx(date);
  return save((s) => {
    // A rest mission ticked earlier today does not fit a day that now has a session, and
    // it would leave the workout without a Finish button.
    if (isTrainingMode(w[today]) && !isTrainingMode(weekOfDate(s, date)[today]))
      s.quests = s.quests.filter(
        (q) => q.date !== date || q.kind !== "recovery",
      );
    s.weekShifts ??= {};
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
        notice.textContent = saveError(e);
      }
    };
  }
}
/** Chip when this week's plan was changed (moved or made-up sessions), with undo. */
/** Offers the new six-day order once to players who still have the old one. Nothing changes
 * by itself, and past days keep the plan they were trained with. */
function sixDayTip(b) {
  const KEY = "self-leveling-six-days";
  if (!isOldSixDays(state.profile?.week)) return;
  try {
    if (localStorage.getItem(KEY)) return;
  } catch {
    /* storage unavailable: ask again next time */
  }
  const card = el("div", b, undefined, "week-shift suggest");
  el("small", card, "SYSTEM", "sys-tag");
  el(
    "p",
    card,
    t(
      "Your 6-day week trains the same muscles on Wednesday and Thursday. The new order alternates upper and lower body, so every muscle gets a day off.",
      "ตาราง 6 วันของคุณเล่นกล้ามเดิมติดกันวันพุธกับพฤหัส ตารางใหม่สลับช่วงบนกับช่วงล่าง ทุกกล้ามเลยได้พักหนึ่งวัน",
    ),
  );
  const row2 = el("div", card, undefined, "program-links");
  btn(
    row2,
    t("Use the new order", "ใช้ตารางใหม่"),
    () =>
      save((s) => {
        const next = weekFor(6);
        freezePast(s, next);
        s.profile.week = next;
      }),
    true,
  );
  btn(row2, t("Keep mine", "ใช้ของเดิม"), () => {
    try {
      localStorage.setItem(KEY, "keep");
    } catch {
      /* storage unavailable: it will ask again */
    }
    render();
  });
}
function thisWeekTools(b) {
  const ws = weekStart(date);
  const normal = state.profile?.week ?? schedule;
  // Days already behind can differ from the normal plan; only a coming change is news.
  if (
    !state.weekShifts?.[ws]?.some(
      (m, i) => i >= dayIdx(date) && m !== normal[i],
    )
  )
    return;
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
  return r.length > 2
    ? t("Whole body", "ทั้งตัว")
    : r.length > 1
      ? t("Upper body", "ช่วงบน")
      : r[0] === "push"
        ? t("Chest, shoulders and triceps", "อก ไหล่ และหลังแขน")
        : r[0] === "pull"
          ? t("Back and biceps", "หลังและหน้าแขน")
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
/** First day with any record: earlier planned days were never missed. */
function firstDay() {
  let first = date;
  for (const k of ["measures", "recovery", "sets", "quests", "meals"])
    for (const x of state[k]) if (x.date < first) first = x.date;
  return first;
}
/** A workout from the last week that was logged but never finished: it already counts as
 * trained, and this card collects its reward. */
function openSessionCard(parent) {
  if (!state.profile) return;
  for (let k = 1; k <= 7; k++) {
    const d = shiftDay(date, -k);
    if (questOn(d) || !onDate("sets", d).some(realSet)) continue;
    const rep = reportFor(d)?.rep;
    if (!rep) continue;
    const whole =
      rep.done >= rep.planned && !onDate("sets", d).some((s) => s.pain);
    const reward = QUEST_XP.training / (whole ? 1 : 2);
    const card = el("section", parent, undefined, "missed-card");
    card.id = "open-session";
    missedHead(card, t("Workout not finished", "ยังไม่ได้กดจบการฝึก"));
    el("h3", card, dayLabel(d));
    el(
      "p",
      card,
      t(
        rep.done +
          "/" +
          rep.planned +
          " sets are logged. It already counts as a training day; finish it to collect the reward.",
        "บันทึกไว้ " +
          rep.done +
          "/" +
          rep.planned +
          " เซต นับเป็นวันฝึกให้แล้ว กดจบเพื่อรับรางวัล",
      ),
      "missed-q",
    );
    btn(
      el("div", card, undefined, "missed-actions"),
      t("Finish workout", "จบการฝึก") + " · +" + reward + " XP",
      async () => {
        await save((s) => {
          s.quests.push({
            id: crypto.randomUUID(),
            date: d,
            kind: "training",
            ...(whole ? {} : { partial: true }),
          });
        });
        showReport(d);
      },
      true,
    );
    return;
  }
}
let missPick = false,
  postponeOpen = false;
/** SYSTEM card for a missed quest, at the top of Home and Training. Science basis: weekly
 * sets per muscle drive growth (Pelland 2026), so a session missed this week is made up
 * this week when the same muscles can still get about 48 h between sessions (training
 * near failure can slow recovery for 24–48 h, Morán-Navarro 2017). Last week's misses are
 * closed, not chased: a short gap does not cost muscle (Coleman 2024). */
function missedQuestCard(parent) {
  const open = makeupToday();
  if (open) makeupCard(parent, open.q, open);
}
/** The missed session of this week that can still be made up, or null. Every order of the
 * days left is tried, so it is looked up once until the records or the day change. */
let makeupCache = { of: null, date: "", open: null };
function makeupToday() {
  if (makeupCache.of !== state || makeupCache.date !== date)
    makeupCache = { of: state, date, open: findMakeup() };
  return makeupCache.open;
}
function findMakeup() {
  if (!state.profile || trainedOn(date)) return null;
  const { mode } = context().r;
  if (mode === "stop") return null;
  const ws = weekStart(date);
  const today = dayIdx(date);
  const week = weekOfDate(state, date);
  const next = weekOfDate(state, shiftDay(ws, 7));
  const missed = missedIn(ws, date);
  const blocked = ["recover", "reassess"].includes(mode) ? [today] : [];
  const q = missedQuest(week, today, missed, { next, blocked });
  return q && { q, week, next, missed, blocked, ws, today };
}
/** Last week's missed sessions, until the first session of this week. */
function expiredQuestCard(parent) {
  if (!state.profile || context().r.mode === "stop" || makeupToday()) return;
  const ws = weekStart(date);
  for (let i = 0; i <= dayIdx(date); i++)
    if (trainedOn(shiftDay(ws, i))) return;
  const prev = shiftDay(ws, -7);
  const old = missedIn(prev, ws);
  if (old.length) expiredCard(parent, prev, old);
}
/** Nothing trained yet and today is a rest day: the session that can start today instead,
 * or null. A make-up card asks the same already, and a check-in that says rest wins. */
function dayOne() {
  if (
    !state.profile ||
    questOn(date) ||
    state.quests.some((q) => q.kind === "training") ||
    state.sets.some(realSet) ||
    !["ready", "reduce", "unknown"].includes(context().r.mode) ||
    makeupToday()
  )
    return null;
  const first = firstDayToday(
    weekOfDate(state, date),
    dayIdx(date),
    weekOfDate(state, shiftDay(date, 7)),
  );
  if (!first) return null;
  return {
    about:
      t(
        "Today is a rest day in your plan, but you can start " +
          days[first.session][0] +
          " now.",
        "ตามตารางวันนี้พัก แต่เริ่ม" + days[first.session][1] + " เลยก็ได้",
      ) +
      (first.close
        ? t(
            " Tomorrow trains the same muscles: move it if you are still sore.",
            " พรุ่งนี้มีกล้ามกลุ่มเดียวกันอีก ถ้ายังปวดค่อยเลื่อน",
          )
        : ""),
    label: t("Start day one today", "เริ่มวันแรกเลยวันนี้"),
    /** Moves the session to today, after the check-in. */
    start: async () => {
      if (context().r.mode === "unknown") return checkinWindow(first.week);
      await saveThisWeek(first.week).catch(notSaved);
      go("training");
    },
  };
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
      when + "ไม่ได้เล่น เอามาเล่นวันนี้ไหม",
    ),
    later: t(
      "You missed this quest " + when + ". Best day to make it up: ",
      when + "ไม่ได้เล่น วันที่เหมาะจะเล่นชดเชย: ",
    ),
    full: t(
      "You missed this quest " +
        when +
        ". No day left this week keeps the same muscles about 48 h apart.",
      when + "ไม่ได้เล่น สัปดาห์นี้ไม่เหลือวันที่พักกล้ามเดิมได้ราว 48 ชม. แล้ว",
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
        "กล้ามโตจากเซตรวมทั้งสัปดาห์ เล่นชดเชยแล้วเซตยังครบ",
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
          "สัปดาห์นี้จะไม่เล่นชดเชยแล้ว ขาด 1 ครั้งกล้ามไม่หาย",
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
      "สัปดาห์นี้เล่น" + regionName(p.session) + "ไปแล้ว " + doneThisWeek + " ครั้ง",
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
  btn(actions, t("Start the new week", "เริ่มสัปดาห์ใหม่"), () =>
    save((s) => {
      s.missSkip = shiftDay(weekStart(date), -1);
    }),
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
    upperPush: ["Push", "ดัน"],
    upperPull: ["Pull", "ดึง"],
    legsShort: ["Legs+", "ขา+แขน"],
    recovery: ["Recov", "ฟื้น"],
    rest: ["Rest", "พัก"],
  };
  const b = box(parent, t("This week", "แผนสัปดาห์นี้"));
  b.id = "week-preview";
  if (onUpperPlan(state, week)) whyPlan(b, Boolean(state.upperFocus?.three));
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
    const doneDay = day <= date && (questOn(day) || trainedOn(day));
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
    phaseOn(state, d),
    activeProject(state).ref,
    deloadActive(state.deload, d),
    thirdSetOn(state, d),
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
      "แผนนี้สำหรับวันที่พร้อมปกติ ถ้าไม่ค่อยพร้อม แอปจะลดเซตหรือให้พัก",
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
      // Also replaces this week's one-off changes from today on.
      freezePast(s, w);
      s.profile.week = w;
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
      dayChoices(state).map((k) => [k, t(...days[k])]),
      mode,
    );
    pick.setAttribute("aria-label", names[i]);
    pick.onchange = () => {
      const w = [...week];
      w[i] = pick.value;
      saveWeek(w).catch(notSaved);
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
        mine[id] ||
          (state.bwLifts && options.some((x) => x.id === BW_SWAPS[id])
            ? BW_SWAPS[id]
            : id),
      );
      sw.setAttribute("aria-label", langName(base));
      sw.onchange = () =>
        save((s) => {
          s.programSwaps ??= {};
          s.programSwaps[mode] ??= {};
          keepSwap(s, mode, id, sw.value);
        }).catch(notSaved);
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
/** Why the upper-body plan is built this way: what research supports, what is unclear and
 * what is a judgment. */
function whyPlan(parent, three) {
  const d = el("details", parent, undefined, "plan-why");
  el("summary", d, t("Why this plan? The evidence", "ทำไมจัดแบบนี้ (หลักฐาน)"));
  const { muscles } = weekVolume(exercises, upperFocusWeek, three);
  el(
    "h3",
    d,
    three
      ? t("Sets a week, growth version", "เซตต่อสัปดาห์ แบบเน้นโตสุด")
      : t("Sets a week, 2-set version", "เซตต่อสัปดาห์ แบบ 2 เซต"),
  );
  const table = el("table", d);
  const head = el("tr", el("thead", table));
  for (const h of [
    t("Muscle", "กล้าม"),
    t("Direct", "ตรง"),
    t("With indirect", "รวมอ้อม"),
    t("Most in a day", "มากสุดต่อวัน"),
  ])
    el("th", head, h).setAttribute("scope", "col");
  const body = el("tbody", table);
  for (const m of [
    "sideDelts",
    "lats",
    "chest",
    "biceps",
    "triceps",
    "upperBack",
    "rearDelts",
  ]) {
    const tr = el("tr", body);
    const e = exercises.find((x) => x.primary === m);
    el("th", tr, state.lang === "th" ? e.primaryTh : e.primaryEn).setAttribute(
      "scope",
      "row",
    );
    const v = muscles[m];
    for (const n of [v.direct, v.all, v.peak]) el("td", tr, String(n));
  }
  msg(
    d,
    t(
      "Indirect sets count half: a bench press also works the triceps, a row the biceps. Most in a day uses the same count.",
      "เซตทางอ้อมนับครึ่ง เช่น เบนช์ใช้หลังแขนด้วย โรว์ใช้หน้าแขนด้วย ช่องมากสุดต่อวันนับแบบเดียวกัน",
    ),
  );
  for (const part of planWhy(three)) {
    el("h3", d, t(...part.title));
    const list = el("ul", d);
    for (const line of part.lines) el("li", list, t(...line));
  }
  btn(d, t("Read the studies", "ดูงานวิจัยทั้งหมด"), () => go("science"));
}
/** The upper-body plan as a choice: it replaces the week from today and leaves the
 * Reawakening phase. Records, XP, streak and exercise swaps stay as they are. It has two
 * versions: growth (a third set after two weeks) and two sets throughout. */
function upperFocusBox(parent) {
  const on = isUpperFocus(state.profile.week);
  const growth = Boolean(state.upperFocus?.three);
  const b = box(parent, t("Upper-body plan", "แผนเน้นช่วงบน"));
  b.id = "upper-focus";
  msg(
    b,
    t(
      "5 days including the weekend, built for a V-taper and bigger arms: push and pull twice each, plus a short leg day with arms. Every set is hard, stopping with 1–2 reps left. No Reawakening phase.",
      "5 วันรวมเสาร์อาทิตย์ เน้นไหล่กว้าง ปีก และแขน: วันดัน 2 วันดึง 2 และขาสั้น + แขน 1 ทุกเซตเล่นหนัก หยุดเมื่อเหลือแรงอีก 1–2 ครั้ง ไม่มีระยะหวนคืน",
    ),
  );
  const span = (three) => {
    const all = Object.values(
      weekVolume(exercises, upperFocusWeek, three).minutes,
    );
    return Math.min(...all) + "–" + Math.max(...all);
  };
  const about = el("ul", b, undefined, "plan-versions");
  for (const [name, text, three] of [
    [
      t("Most growth", "เน้นโตสุด"),
      t(
        "3 sets on most lifts, after 2 weeks at 2 sets",
        "เกือบทุกท่า 3 เซต โดยสองสัปดาห์แรกเริ่มที่ 2 เซต",
      ),
      true,
    ],
    [t("Two sets", "แบบ 2 เซต"), t("2 sets per lift", "ทุกท่า 2 เซต"), false],
  ]) {
    const li = el("li", about);
    el("strong", li, name);
    el(
      "span",
      li,
      " · " + text + " · " + span(three) + t(" min a day", " นาทีต่อวัน"),
    );
  }
  whyPlan(b, on ? growth : true);
  // Changing the day in the middle of a workout would hide the lifts being logged.
  const midWorkout = () => {
    if (!onDate("sets").some(realSet) || questOn(date)) return false;
    notice.textContent = t(
      "Finish today's workout first, then change the plan.",
      "จบการฝึกวันนี้ก่อน แล้วค่อยเปลี่ยนแผน",
    );
    return true;
  };
  // A session already finished today keeps the plan it was done with.
  const from = () => (questOn(date) ? shiftDay(date, 1) : date);
  const setVersion = (s, three) => {
    const since = s.upperFocus?.since ?? from();
    const ramped = shiftDay(since, RAMP_DAYS);
    s.upperFocus = {
      since,
      three: three ? (ramped > from() ? ramped : from()) : null,
    };
    // The longest day of the growth version needs the full hour.
    if (three && s.profile.minutes < 60) s.profile.minutes = 60;
  };
  const minutesNote = (three) =>
    three && state.profile.minutes < 60
      ? " " +
        t(
          "Your training time is set to 60 minutes so no lift is dropped.",
          "เวลาฝึกจะตั้งเป็น 60 นาที เพื่อไม่ให้ท่าท้าย ๆ ถูกตัด",
        )
      : "";
  if (on) {
    row(
      b,
      t("In use", "กำลังใช้แผนนี้") +
        " · " +
        (growth ? t("most growth", "เน้นโตสุด") : t("two sets", "แบบ 2 เซต")) +
        (growth && !thirdSetOn(state, date)
          ? " · " +
            t("3 sets from ", "3 เซตเริ่ม ") +
            dateText(state.upperFocus.three, t)
          : ""),
    );
    btn(
      b,
      growth
        ? t("Switch to 2 sets", "เปลี่ยนเป็นแบบ 2 เซต")
        : t("Switch to most growth", "เปลี่ยนเป็นแบบเน้นโตสุด"),
      async () => {
        if (midWorkout()) return;
        if (
          await systemConfirm(
            growth
              ? t("Switch to 2 sets?", "เปลี่ยนเป็นแบบ 2 เซต?")
              : t("Switch to most growth?", "เปลี่ยนเป็นแบบเน้นโตสุด?"),
            t(
              "Only the number of sets changes. The days, records and XP stay.",
              "เปลี่ยนแค่จำนวนเซต ตารางวัน ประวัติ และ XP อยู่เหมือนเดิม",
            ) + minutesNote(!growth),
            t("Switch", "เปลี่ยน"),
          )
        )
          await save((s) => setVersion(s, !growth));
      },
    );
    btn(b, t("Back to the standard week", "กลับไปแผนปกติ"), async () => {
      if (
        await systemConfirm(
          t("Go back to the standard week?", "กลับไปแผนปกติ?"),
          t(
            "The weekly schedule changes from today. Your phase, records and XP stay.",
            "ตารางรายสัปดาห์เปลี่ยนตั้งแต่วันนี้ ระยะการฝึก ประวัติ และ XP อยู่เหมือนเดิม",
          ),
          t("Go back", "เปลี่ยนกลับ"),
        )
      ) {
        const week = weekFor(state.profile.days ?? 5);
        await save((s) => {
          freezePast(s, week);
          s.profile.week = [...week];
          delete s.upperFocus;
        });
      }
    });
    return;
  }
  const start = async (three) => {
    if (midWorkout()) return;
    if (
      !(await systemConfirm(
        three
          ? t("Use the most-growth plan?", "ใช้แผนแบบเน้นโตสุด?")
          : t("Use the 2-set plan?", "ใช้แผนแบบ 2 เซต?"),
        t(
          "This replaces your weekly schedule from today and skips Reawakening. Your records, XP, level and streak stay. You can still move the days.",
          "ตารางรายสัปดาห์จะเปลี่ยนตั้งแต่วันนี้ และข้ามระยะหวนคืน ประวัติ XP เลเวล และสตรีคอยู่เหมือนเดิม ย้ายวันเองได้ภายหลัง",
        ) +
          (state.bwLifts
            ? " " +
              t(
                "The plan starts with lat pulldowns; you can switch pull-ups and dips back on in Training.",
                "แผนนี้เริ่มด้วยแลตพูลดาวน์ เปิดดึงข้อกับดิปส์กลับได้ในหน้าฝึก",
              )
            : "") +
          minutesNote(three),
        t("Use this plan", "ใช้แผนนี้"),
      ))
    )
      return;
    await save((s) => {
      freezePast(s, upperFocusWeek);
      s.profile.week = [...upperFocusWeek];
      s.profile.days = 5;
      // The plan is built on lat pulldowns and pushdowns; pull-ups and dips stay a choice on Training.
      s.bwLifts = false;
      if (!(s.phase?.level > 0)) s.phase = { level: 1, since: from() };
      delete s.upperFocus;
      setVersion(s, three);
    });
  };
  const pick = el("div", b, undefined, "plan-actions");
  btn(pick, t("Use most growth", "ใช้แบบเน้นโตสุด"), () => start(true), true);
  btn(pick, t("Use 2 sets", "ใช้แบบ 2 เซต"), () => start(false));
}
let versionTaps = { n: 0, at: 0 };
/** Seven quick taps on the version number show the upper-body plan on this phone, or hide
 * it again while it is not in use. The app has no accounts, so this is how one player
 * keeps the plan to themselves. */
function tapVersion() {
  if (!state.profile) return;
  const now = Date.now();
  versionTaps = {
    n: now - versionTaps.at < 1500 ? versionTaps.n + 1 : 1,
    at: now,
  };
  if (versionTaps.n < 7) return;
  versionTaps.n = 0;
  // While the plan is in use it stays open, so its way back never disappears.
  const using = seesUpperFocus({ ...state, upperFocusOpen: false });
  const open = using || !state.upperFocusOpen;
  save((s) => {
    s.upperFocusOpen = open;
    if (open) section = 1;
  })
    .then(() => {
      const shown = document.getElementById("upper-focus");
      shown?.scrollIntoView({ block: "start" });
      notice.textContent = shown
        ? t(
            "The upper-body plan is shown on this phone.",
            "แสดงแผนเน้นช่วงบนในเครื่องนี้แล้ว",
          )
        : t(
            "The upper-body plan is hidden on this phone.",
            "ซ่อนแผนเน้นช่วงบนในเครื่องนี้แล้ว",
          );
    })
    .catch(notSaved);
}
function settings() {
  const p = state.profile || defaults;
  // The first weigh-in is the starting weight (registration writes it).
  const firstLog = state.measures.reduce(
    (a, m) => (!a || m.date < a.date ? m : a),
    null,
  );
  const f = form(main, t("Player profile", "โปรไฟล์ผู้เล่น"), async (d) => {
    const old = state.profile;
    const changed = ["goal", "target", "weight", "height"].some(
      (k) => d[k] !== old?.[k],
    );
    const weight =
      firstLog && firstLog.weight !== old?.weight ? currentWeight() : d.weight;
    const unsafe =
      changed && d.goal === "cut" ? cutProblem(weight, d.target, d.height) : "";
    if (unsafe)
      throw new PlainError(
        unsafe === "under"
          ? t(
              "Not saved: this weight is already at the lowest healthy weight for this height, so the app will not plan fat loss.",
              "ยังไม่ได้บันทึก: น้ำหนักนี้อยู่ที่เกณฑ์ต่ำสุดของส่วนสูงนี้แล้ว แอปจะไม่วางแผนลดไขมันให้",
            )
          : t(
              "Not saved: the goal weight is below the healthy range for this height. The lowest goal is " +
                healthyFloor(d.height) +
                " kg.",
              "ยังไม่ได้บันทึก: น้ำหนักเป้าหมายต่ำกว่าเกณฑ์สุขภาพของส่วนสูงนี้ ตั้งต่ำสุดได้ " +
                healthyFloor(d.height) +
                " กก.",
            ),
      );
    // Only when the goal itself changed: someone who has passed the goal weight can still
    // correct a height or the minutes.
    if (
      (d.goal !== old?.goal || d.target !== old?.target) &&
      ((d.goal === "cut" && d.target >= weight) ||
        (d.goal === "gain" && d.target <= weight))
    )
      throw new PlainError(
        t(
          "Not saved: your goal weight points the other way from your goal. Change one of them.",
          "ยังไม่ได้บันทึก: น้ำหนักเป้าหมายสวนทางกับเป้าหมายที่เลือก แก้อย่างใดอย่างหนึ่ง",
        ),
      );
    if (old && d.kcal === old.kcal) await offerCalories(d, old);
    openGroups.clear();
    return save((s) => {
      const p = s.profile;
      // A new number of gym days starts from that day count's template;
      // otherwise the player's own arrangement is kept.
      const week =
        p?.week && Number(d.days) === (p.days ?? 4)
          ? p.week
          : weekFor(Number(d.days));
      if (p) {
        freezePast(s, week);
        // Days before today keep the calories and protein they were eaten against.
        if (p.kcal !== d.kcal || (p.proteinPerKg ?? 2.05) !== d.proteinPerKg) {
          s.oldTargets ??= [];
          s.oldTargets.push({
            to: shiftDay(date, -1),
            kcal: p.kcal,
            proteinPerKg: p.proteinPerKg ?? 2.05,
            weight: p.weight,
          });
        }
        // Correcting the starting weight corrects the weigh-in it came from.
        const first = s.measures.find((m) => m.id === firstLog?.id);
        if (first && first.weight === p.weight) first.weight = d.weight;
      }
      // Prices are hidden for now; keep any stored budget and currency.
      s.profile = {
        budget: p?.budget ?? 100,
        currency: p?.currency ?? "TRY",
        ...d,
        days: Number(d.days),
        week,
      };
    });
  });
  const whole = /** @type {HTMLFormElement} */ (f.closest("form"));
  whole.classList.add("settings-form");
  // A wrong number in a closed group: open it, so the browser can point at the field.
  whole.addEventListener(
    "invalid",
    (e) =>
      /** @type {Element} */ (e.target)
        .closest("details")
        ?.setAttribute("open", ""),
    true,
  );
  // Save follows the screen as soon as there is something to save.
  whole.addEventListener("input", () => whole.classList.add("dirty"));
  /** One group of fields; its line says what is set now, so a look is often enough. */
  const group = (key, title, now) => {
    const d = /** @type {HTMLDetailsElement} */ (
      el("details", f, undefined, "set-group")
    );
    d.dataset.group = key;
    d.open = !state.profile || openGroups.has(key);
    d.ontoggle = () => openGroups[d.open ? "add" : "delete"](key);
    const line = el("summary", d);
    el("strong", line, title);
    if (state.profile) el("small", line, now);
    return el("div", d, undefined, "fields");
  };
  const goalNames = {
    gain: t("Build muscle", "เพิ่มกล้าม"),
    cut: t("Lose fat", "ลดไขมัน"),
    keep: t("Maintain", "รักษา"),
  };
  const food = group(
      "goal",
      t("Goal and food", "เป้าหมายและอาหาร"),
      [
        goalNames[p.goal || "gain"],
        p.goal === "keep" ? "" : t("to ", "ถึง ") + kg(p.target),
        num(p.kcal) + " kcal",
      ]
        .filter(Boolean)
        .join(" · "),
    ),
    gym = group(
      "training",
      t("Training", "การฝึก"),
      t(
        (p.days ?? 4) + " days a week · " + p.minutes + " minutes each",
        "สัปดาห์ละ " + (p.days ?? 4) + " วัน · ครั้งละ " + p.minutes + " นาที",
      ),
    ),
    me = group(
      "me",
      t("About me", "ตัวฉัน"),
      [p.name, t(p.age + " years", p.age + " ปี"), p.height + t(" cm", " ซม.")]
        .filter(Boolean)
        .join(" · "),
    ),
    fine = group(
      "fine",
      t("Fine tuning", "ปรับละเอียด"),
      t(
        "activity × " + p.activity + " · load steps " + p.increment + " kg",
        "ตัวคูณกิจกรรม " + p.activity + " · เพิ่มน้ำหนักทีละ " + p.increment + " กก.",
      ),
    );
  choice(
    food,
    "goal",
    t("Goal", "เป้าหมาย"),
    Object.entries(goalNames),
    p.goal || "gain",
  );
  const goalNote = el("p", food, "", "muted goal-note");
  goalNote.setAttribute("aria-live", "polite");
  choice(
    gym,
    "days",
    t("Gym days per week", "เข้ายิมกี่วันต่อสัปดาห์"),
    [0, 1, 2, 3, 4, 5, 6, 7].map((d) => [String(d), String(d)]),
    String(p.days ?? 4),
  );
  if (state.profile)
    el(
      "p",
      gym,
      t(
        "A new number of days sets up a new week. Exercise swaps are kept.",
        "เปลี่ยนจำนวนวันแล้ว ตารางจะจัดใหม่ตามจำนวนนั้น ท่าที่สลับไว้ยังอยู่",
      ),
      "muted",
    );
  const nameInput = input(
    me,
    "name",
    t("Player name", "ชื่อผู้เล่น"),
    "text",
    p.name || "",
    undefined,
    undefined,
    true,
  );
  nameInput.maxLength = 40;
  for (const [parent, k, en, th, min, max] of [
    [food, "target", "Goal weight (kg)", "น้ำหนักเป้าหมาย (กก.)", 30, 350],
    [
      food,
      "kcal",
      "Daily energy target (kcal)",
      "พลังงานเป้าหมาย (kcal)",
      1200,
      6500,
    ],
    [gym, "minutes", "Available minutes", "เวลาต่อครั้ง (นาที)", 15, 180],
    [me, "age", "Age (years)", "อายุ (ปี)", 18, 99],
    [me, "height", "Height (cm)", "ส่วนสูง (ซม.)", 100, 250],
    [me, "weight", "Starting weight (kg)", "น้ำหนักเริ่มต้น (กก.)", 30, 350],
    [fine, "activity", "Activity multiplier", "ตัวคูณกิจกรรม", 1, 2.5],
    [fine, "increment", "Load increment (kg)", "น้ำหนักเพิ่มต่อครั้ง (กก.)", 0.1, 20],
  ])
    n(parent, k, en, th, p[k], min, max);
  /** Settings fields live in the form that wraps this grid. */
  const field = (k) =>
    /** @type {HTMLInputElement | null} */ (
      f.closest("form")?.querySelector("[name=" + k + "]")
    );
  /** The weight to plan for: the latest weigh-in, or the number typed here while the only
   * weigh-in is the starting weight itself. */
  const planWeight = () => {
    const typed = field("weight")?.valueAsNumber || 0;
    const logged = state.profile ? loggedWeight() : null;
    const onlyStart =
      state.measures.length === 1 && firstLog?.weight === state.profile?.weight;
    return !logged || onlyStart ? typed : logged;
  };
  const macros = macroPicker(food, {
    t,
    formNames: true,
    weight: planWeight,
    kcal: () => field("kcal")?.valueAsNumber || 0,
    goal: () => field("goal")?.value || p.goal,
    value: p.kcal
      ? { macro: p.macro, proteinPerKg: p.proteinPerKg, fat: p.fat }
      : undefined,
  });
  for (const k of ["kcal", "weight"])
    field(k)?.addEventListener("input", () => macros.refresh());
  choice(
    me,
    "sex",
    t("Sex (for calories and rank)", "เพศ (ใช้คิดแคลกับแรงก์)"),
    [
      ["male", t("Male", "ชาย")],
      ["female", t("Female", "หญิง")],
    ],
    p.sex,
  );
  choice(
    me,
    "life",
    t("Day outside the gym", "ชีวิตประจำวันนอกยิม"),
    [
      ["sit", t("Mostly sitting", "นั่งเป็นหลัก")],
      ["feet", t("On your feet", "ยืนเดินบ่อย")],
      ["physical", t("Physical work", "ใช้แรงงาน")],
    ],
    p.life || "sit",
  );
  choice(
    gym,
    "level",
    t("Training experience", "ประสบการณ์เล่นเวท"),
    [
      ["beginner", t("Under 1 year", "ไม่ถึง 1 ปี")],
      ["intermediate", t("1–3 years", "1–3 ปี")],
      ["advanced", t("3+ years", "3 ปีขึ้นไป")],
    ],
    p.level || "beginner",
  );
  field("goal")?.addEventListener("change", () => {
    macros.refresh();
    // A goal weight on the wrong side belongs to the old goal: suggest one for the new.
    const goal = field("goal")?.value,
      target = field("target"),
      from = planWeight();
    if (!target || !from || !target.value) return;
    const to = target.valueAsNumber;
    if (
      (goal === "cut" && to >= from) ||
      (goal === "gain" && to <= from) ||
      (goal === "keep" && Math.abs(to - from) > 1)
    ) {
      target.value = String(
        suggestTarget(from, field("height")?.valueAsNumber || p.height, goal),
      );
      target.dispatchEvent(new Event("input", { bubbles: true }));
      goalNote.textContent = t(
        "Goal weight set to " +
          target.value +
          " kg for the new goal. Change it if you like.",
        "ตั้งน้ำหนักเป้าหมายเป็น " + target.value + " กก. ให้ตรงกับเป้าใหม่ แก้ได้",
      );
    }
  });
  const suggested = () => {
    const v = (k) => field(k)?.value;
    return suggestTargets({
      age: Number(v("age")),
      height: Number(v("height")),
      weight: planWeight(),
      sex: v("sex"),
      goal: v("goal"),
      life: v("life"),
      days: Number(v("days")),
      level: v("level"),
    });
  };
  /** Fill in the suggested calories; the grams follow the chosen style. */
  const useSuggested = (r) => {
    for (const k of ["kcal", "activity"]) {
      const i = field(k);
      if (i) i.value = String(r[k]);
    }
    macros.refresh();
  };
  /** The answers behind the calories changed and the calories did not: ask, because the old
   * number belongs to the old goal. Changes the form data `d` when the player says yes. */
  async function offerCalories(d, old) {
    const was = (k, usual) => String(old[k] ?? usual) !== String(d[k]);
    const goal = was("goal", "gain") || was("target", d.target);
    if (
      !goal &&
      !was("days", 4) &&
      !was("life", "sit") &&
      !was("level", "beginner")
    )
      return;
    const r = suggested();
    // The suggestion is rounded to 50: a smaller gap is the same advice.
    if (Math.abs(r.kcal - d.kcal) < 50) return;
    const yes = await systemConfirm(
      goal
        ? t("Your goal changed", "เป้าหมายเปลี่ยนแล้ว")
        : t("Your suggested calories changed", "แคลที่แนะนำเปลี่ยนแล้ว"),
      t(
        "The suggested calories are " +
          num(r.kcal) +
          " a day (now " +
          num(d.kcal) +
          ").",
        "แคลที่แนะนำคือ " + num(r.kcal) + " (ตอนนี้ " + num(d.kcal) + ")",
      ),
      t("Use " + num(r.kcal), "ใช้ " + num(r.kcal)),
      false,
      t("Keep " + num(d.kcal), "คงเดิม"),
    );
    if (!yes) return;
    useSuggested(r);
    d.kcal = r.kcal;
    d.activity = r.activity;
    d.fat = macros.get().fat;
  }
  btn(
    food,
    t("Recalculate calories from these answers", "คำนวณแคลใหม่จากคำตอบนี้"),
    () => {
      const r = suggested();
      useSuggested(r);
      whole.classList.add("dirty");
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
          " สารอาหารคิดตามสไตล์ที่เลือก กดบันทึกเพื่อเก็บค่านี้",
      );
    },
  );
  if (state.profile) {
    const before = main.children.length;
    if (seesUpperFocus(state)) upperFocusBox(main);
    weekEditor(main);
    for (const e of [...main.children].slice(before)) inSection(1, e);
  }
  const data = inSection(2, box(main, t("My records", "ข้อมูลของฉัน")));
  const effect = inSection(2, box(main, t("Sound and screen", "เสียงและหน้าจอ")));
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
  const flip = (box, key) => {
    box.onchange = () =>
      save((s) => {
        s[key] = box.checked;
      }).catch(notSaved);
  };
  flip(toggle, "effects");
  const shadowToggle = input(
    effect,
    "cardShadow",
    t(
      "Shadow mode: hide the character on Home and black out your own card picture",
      "โหมดเงา: ซ่อนตัวละครในหน้าหลัก และทำรูปการ์ดที่คุณใส่เองเป็นเงา",
    ),
    "checkbox",
    state.cardShadow === true,
  );
  const bwToggle = input(
    inSection(1, box(main, t("Main lifts", "ท่าหลัก"))),
    "bwLifts",
    t(
      "Pull-ups and dips (log added weight in kg) instead of pulldowns and pushdowns",
      "ใช้ดึงข้อและดิป (ใส่น้ำหนักถ่วงเป็น กก.) แทนเครื่องดึงและพุชดาวน์",
    ),
    "checkbox",
    state.bwLifts === true,
  );
  flip(bwToggle, "bwLifts");
  flip(shadowToggle, "cardShadow");
  if (onIPhone() || lockTimer.on) {
    const lock = input(
      effect,
      "lock-timer",
      t("Rest timer on the iPhone Lock Screen", "นับเวลาพักบนหน้าล็อก iPhone"),
      "checkbox",
      lockTimer.on,
    );
    const how = el("div", effect, undefined, "lock-how");
    const explain = () => {
      how.replaceChildren();
      if (!lockTimer.on) return;
      msg(
        how,
        t(
          "A web app cannot draw on the Lock Screen, so the phone's own Timer counts the rest down. Make this shortcut once:",
          "เว็บแอปขึ้นบนหน้าล็อกเองไม่ได้ จึงให้ตัวจับเวลาของ iPhone นับถอยหลังแทน สร้างคำสั่งลัดนี้ครั้งเดียว:",
        ),
      );
      const steps = el("ol", how);
      for (const [en, th] of [
        ["Open Shortcuts and tap +.", "เปิดแอปคำสั่งลัด (Shortcuts) แล้วแตะ +"],
        [
          "Add the Clock action Start Timer. Set the number to Shortcut Input and the unit to seconds.",
          "เพิ่มคำสั่ง Start Timer ของแอปนาฬิกา ตั้งตัวเลขเป็น Shortcut Input และหน่วยเป็นวินาที",
        ],
        ["Name it exactly: " + LOCK_SHORTCUT, "ตั้งชื่อให้ตรงตัว: " + LOCK_SHORTCUT],
      ])
        el("li", steps, t(en, th));
      msg(
        how,
        t(
          "A phone button then appears on the time bar while you rest. It opens Shortcuts, so come back to the app yourself.",
          "จากนั้นปุ่มรูปโทรศัพท์จะขึ้นที่แถบเวลาตอนพัก กดแล้วเครื่องจะเปิดแอปคำสั่งลัด ต้องกลับเข้าแอปเอง",
        ),
      );
    };
    lock.onchange = () => {
      lockTimer.set(lock.checked);
      explain();
      watchRest();
    };
    explain();
  }
  const weights = inSection(2, el("details", main));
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
  msg(
    data,
    t(
      "No account and no cloud: everything stays on this phone, so keep a backup file somewhere safe.",
      "ไม่มีบัญชี ไม่มีคลาวด์ ข้อมูลทั้งหมดอยู่ในเครื่องนี้ เก็บไฟล์สำรองไว้ที่ปลอดภัยด้วย",
    ),
  );
  btn(data, t("Export backup", "เก็บไฟล์สำรอง"), exportBackup, true);
  msg(
    data,
    lastBackup()
      ? t("Last backup: ", "สำรองล่าสุด: ") + dayLabel(lastBackup())
      : t("No backup yet.", "ยังไม่เคยสำรองข้อมูล"),
  );
  const file = input(
    data,
    "backup",
    t("Restore JSON backup", "กู้คืนจากไฟล์สำรอง"),
    "file",
  );
  // The browser's own "Choose File" button speaks the phone's language, not the app's.
  file.closest("label")?.classList.add("file-pick");
  file.accept = ".json,application/json";
  file.onchange = () => file.files.length && restoreBackup(file.files[0]);
  // Far from the backup buttons, last on the page.
  const end = inSection(2, el("div", main, undefined, "erase-row"));
  btn(end, t("Erase device data", "ล้างข้อมูลเครื่อง"), async () => {
    if (
      state.profile &&
      (await systemConfirm(
        t("Save a backup file first?", "เก็บไฟล์สำรองก่อนไหม?"),
        t(
          "Erased records cannot be brought back without one.",
          "ล้างแล้วจะเอาคืนไม่ได้ ถ้าไม่มีไฟล์สำรอง",
        ),
        t("Save a backup", "เก็บไฟล์สำรอง"),
        false,
        t("Skip", "ข้าม"),
      ))
    )
      await exportBackup();
    if (
      await systemConfirm(
        t("Erase everything on this device?", "ล้างข้อมูลทั้งหมดในเครื่องนี้?"),
        t(
          "Your profile, workouts, meals and measurements are deleted.",
          "โปรไฟล์ การฝึก อาหาร และสัดส่วนจะถูกลบทั้งหมด",
        ),
        t("Erase", "ล้างข้อมูล"),
        true,
      )
    ) {
      await transact(() => ({ ...fresh(), lang: state.lang }));
      forgetDeviceNotes();
      // Start clean: the first-run screens must not remember the last person's answers.
      location.reload();
    }
  });
  const version = msg(end, t("App version ", "เวอร์ชันแอป ") + buildId);
  version.id = "app-version";
  version.onclick = tapVersion;
}
document.getElementById("language").onclick = () =>
  save((s) => {
    s.lang = s.lang === "en" ? "th" : "en";
  }).catch(notSaved);
async function boot() {
  // Constants these read are defined below the module-level lets, so set them here.
  focusPick = readPick();
  try {
    state = await transact();
    // liveDate() needs the records to tell a running session from a finished one.
    date = liveDate();
    pickUpWorkout();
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
    // Not on top of a workout that was just picked up again.
    if (state.profile && !focusMission) pendingWeekly();
    // Ask the browser not to evict local records under storage pressure (Safari, Chrome).
    navigator.storage?.persist?.().catch(() => {});
    if ("serviceWorker" in navigator) {
      const previousWorker = navigator.serviceWorker.controller;
      // A new version is on the phone. Reload straight away when the app is in the
      // background and nothing is going on; otherwise show a bar above everything
      // (including the first-run screens) and reload the next time the app comes back.
      navigator.serviceWorker.addEventListener("controllerchange", async () => {
        if (!previousWorker || updateReady) return;
        // This page may already be the new version (it came straight from the network).
        if ((await workerBuild()) === buildId) return;
        updateReady = true;
        if (document.hidden && !busy()) return location.reload();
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
    bootFailed(e);
  }
}
/** The app restarted in the middle of a workout (phones drop web apps between sets): go
 * straight back to the set, with the rest that is left. */
function pickUpWorkout() {
  const clock = workoutClock();
  if (!state.profile || !clock || clock.pausedAt) return;
  // Started this morning and never finished is not "between sets": Home offers to resume.
  if (Date.now() - clock.start > 4 * 3600e3) return;
  if (onDate("quests").some((q) => q.kind === "training")) return;
  if (!context().plan.items.length) return;
  page = "training";
  focusMission = true;
  restoreRest();
}
/** The records did not open. They are probably still on the phone, so say that, and never
 * show the registration screens on top of them. */
async function bootFailed(e) {
  console.error(e);
  // The header's buttons would try to read or save records.
  for (const id of ["language", "gear", "drawer", "player-link", "hunter-id"]) {
    const x = document.getElementById(id);
    if (x) x.hidden = true;
  }
  document.getElementById("onboard")?.remove();
  if (/^th\b/i.test(navigator.language)) state.lang = "th";
  failureScreen(e, null);
  // The records can be read but one of them no longer passes the checks: let the player
  // keep a copy before anything else is tried.
  const doc = await storedDocument().catch(() => null);
  if (!doc) return;
  if (doc.lang === "th" || doc.lang === "en") state.lang = doc.lang;
  failureScreen(e, doc);
}
function failureScreen(e, doc) {
  document.documentElement.lang = state.lang;
  main.replaceChildren();
  const b = box(main, t("Your records did not open", "เปิดข้อมูลของคุณไม่ได้"), true);
  b.id = "boot-failed";
  msg(
    b,
    t(
      "Nothing has been deleted. Close the app completely, then open it again.",
      "ข้อมูลยังไม่ถูกลบ ลองปิดแอปให้สนิทแล้วเปิดใหม่",
    ),
  );
  btn(b, t("Try again", "ลองใหม่"), () => location.reload(), true);
  if (!doc) return;
  msg(
    b,
    t(
      "If it keeps happening, save a copy of your records and send it with a screenshot of this page to the person who gave you the app. Do not erase the app: the records are inside it.",
      "ถ้ายังเปิดไม่ได้ ให้เก็บสำเนาข้อมูลไว้ แล้วส่งไฟล์กับภาพหน้านี้ให้คนที่ให้แอปมา อย่าเพิ่งลบแอป เพราะข้อมูลอยู่ในนั้น",
    ),
  );
  btn(b, t("Save a copy of my records", "เก็บสำเนาข้อมูล"), () =>
    handOver(JSON.stringify(doc), "self-leveling-rescue.json"),
  );
  el("small", b, String(e?.message ?? e), "muted");
}
/** Version of the service worker now in charge, e.g. "0418dd"; "" when it does not say. */
function workerBuild() {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => resolve(String(e.data).slice(-12, -6));
    setTimeout(() => resolve(""), 1500);
    navigator.serviceWorker.controller?.postMessage("self-leveling-version", [
      port2,
    ]);
  });
}
/** Something a reload would interrupt: a running workout, typing, an open window, or
 * registration. */
function busy() {
  const clock = workoutClock();
  return (
    (Boolean(clock) && !clock.pausedAt) ||
    typedFields().length > 0 ||
    openWindows.length > 0 ||
    Boolean(document.getElementById("onboard"))
  );
}
watchSwipe({
  main,
  dock: document.getElementById("dock"),
  page: () => page,
  // Focus mode swipes between exercises (focusStrip), and a window on top is not the page.
  allowed: () =>
    Boolean(state.profile) &&
    !focusMission &&
    !drawerOpen &&
    !openWindows.length &&
    !document.getElementById("onboard") &&
    !document.getElementById("boot-failed"),
  unsaved: () => typedFields().length > 0,
  warn: () => {
    notice.textContent = t(
      "You have typed something that is not saved. Save it first, or use the bar below to leave.",
      "มีช่องที่พิมพ์ไว้แต่ยังไม่บันทึก บันทึกก่อน หรือกดเมนูล่างถ้าจะออกเลย",
    );
  },
  go,
});
let swReg = null;
let updateReady = false;
// iPhone home-screen apps resume instead of relaunching, so check for a new
// version every time the app comes back to the screen.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (updateReady && !busy()) return location.reload();
  if (navigator.onLine) swReg?.update().catch(() => {});
});
document.addEventListener("visibilitychange", async () => {
  syncWakeLock();
  if (!document.hidden && date !== liveDate()) {
    date = liveDate();
    state = await transact();
    render();
    // A new week can start while the app sleeps, not only on a cold start.
    if (state.profile && !openWindows.length) pendingWeekly();
  }
});
setInterval(() => {
  if (!document.hidden && state.profile && date !== liveDate() && !busy())
    newDay();
}, 60e3);
// "42,5": Chrome drops the comma on English and Thai phones and keeps 425. Turn it into a
// decimal point. Safari reads the comma itself, so it is left alone there.
if ("userAgentData" in navigator)
  document.addEventListener(
    "beforeinput",
    (e) => {
      const i = /** @type {HTMLInputElement} */ (e.target);
      if (i.type !== "number" || !e.data?.includes(",")) return;
      e.preventDefault();
      document.execCommand("insertText", false, e.data.replace(",", "."));
    },
    true,
  );
// Messages clear themselves; a saved line that stays for the whole workout hides the page.
let noticeTimer;
new MutationObserver(() => {
  clearTimeout(noticeTimer);
  if (!notice.textContent) return;
  const reading = 3500 + notice.textContent.length * 45;
  noticeTimer = setTimeout(() => {
    notice.textContent = "";
    notice.classList.remove("celebrate");
  }, reading);
}).observe(notice, { childList: true, characterData: true, subtree: true });
boot();
