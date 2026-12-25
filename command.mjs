import {
  node,
  action,
  icon,
  meter,
  metric,
  crest,
  crystalCrest,
  pullUpText,
  strengthPanel,
  strengthValues,
  radarAxes,
  records,
  ring,
  dateText,
} from "./interface.mjs";
import {
  activeProject,
  refs,
  presetTargets,
  priorityText,
} from "./transformation.mjs";
import {
  nutrition,
  readiness,
  withBaseline,
  isTrainingMode,
  QUEST_XP,
} from "./engine.mjs";
import { hunterProfile } from "./rank.mjs";
import { exercises, loadText, muscleLabel } from "./exercises.mjs";
import { inkFigure, trainedMuscles } from "./ink.mjs";
/** Where each portrait's eyes sit (background-position), for the Home project strip. */
const EYES = {
  toji: "21% 23%",
  jinwoo: "24% 23%",
  baki: "27% 25%",
  wayne: "27% 20%",
  // Wide player scenes: the figure stands on the right.
  player: "71% 16%",
  female: "96% 22%",
};
/** Region names for the "Back · Biceps" line on the Today card. */
const REGION = {
  lats: ["Back", "หลัง"],
  upperBack: ["Back", "หลัง"],
  erectors: ["Back", "หลัง"],
  chest: ["Chest", "อก"],
  frontDelts: ["Shoulders", "ไหล่"],
  sideDelts: ["Shoulders", "ไหล่"],
  rearDelts: ["Shoulders", "ไหล่"],
  biceps: ["Biceps", "หน้าแขน"],
  triceps: ["Triceps", "หลังแขน"],
  forearms: ["Forearms", "ท่อนแขน"],
  quads: ["Legs", "ขา"],
  hamstrings: ["Legs", "ขา"],
  glutes: ["Glutes", "ก้น"],
  calves: ["Calves", "น่อง"],
  abs: ["Core", "แกนกลาง"],
};
/** Top body regions trained by a plan, weighted by working sets. */
export function planRegions(plan, t) {
  // Keyed by the English name so lats and upper back add up as one "Back".
  const score = new Map();
  for (const item of plan.items) {
    const e = exercises.find((x) => x.id === item.id);
    if (!e) continue;
    for (const [m, w] of Object.entries(e.weights)) {
      const r = REGION[m];
      if (!r) continue;
      const k = r[0];
      score.set(k, [r, (score.get(k)?.[1] ?? 0) + w * item.count]);
    }
  }
  return [...score.values()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([r]) => t(...r));
}
const fmt = (n, th) => Math.round(n).toLocaleString(th ? "th-TH" : "en-GB");
function greeting(t, hour) {
  return hour < 12
    ? t("Good morning", "อรุณสวัสดิ์")
    : hour < 18
      ? t("Good afternoon", "สวัสดีตอนบ่าย")
      : t("Good evening", "สวัสดีตอนเย็น");
}
/** Volumes of earlier sessions of the same type (oldest first), from the session reports. */
function sameSession(c, plan) {
  const { state, date, reportFor } = c;
  const dates = [
    ...new Set(
      state.quests
        .filter((q) => q.kind === "training" && q.date < date)
        .map((q) => q.date),
    ),
  ].sort((a, b) => b.localeCompare(a));
  const out = [];
  for (const d of dates) {
    const rep = reportFor(d);
    if (!rep || rep.plan.extra || rep.plan.day !== plan.day) continue;
    if (rep.rep.volume > 0) out.push([d, rep.rep.volume]);
    if (out.length === 8) break;
  }
  return out.reverse();
}
/** The same volume trend as on the Today card, for the Analysis section of Player status:
 * on a phone Home keeps only today's session and today's list. */
export function sessionTrend(c, parent) {
  const { t, state, context, days } = c;
  if (!state.profile) return null;
  const { plan } = context();
  if (["rest", "recovery"].includes(plan.day)) return null;
  const history = sameSession(c, plan);
  if (history.length < 2) return null;
  const b = node(parent, "section", "", "panel trend-panel");
  node(b, "h2", t("Volume trend · ", "ปริมาณฝึก · ") + t(...days[plan.day]));
  volumeChart(b, history, t, state.lang === "th");
  node(
    b,
    "p",
    fmt(history[0][1], state.lang === "th") +
      " → " +
      fmt(history.at(-1)[1], state.lang === "th") +
      t(" kg", " กก.") +
      " · " +
      t(history.length + " sessions", history.length + " ครั้งล่าสุด"),
    "muted",
  );
  return b;
}
/** Silver line chart for the Today card (Abyss card): gridlines, area wash, points. */
function volumeChart(p, points, t, th) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 300 96");
  svg.setAttribute("class", "abyss-chart");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    t("Volume, earlier sessions: ", "ปริมาณฝึกครั้งก่อน ๆ: ") +
      points
        .map(([d, v]) => d + " " + fmt(v, th) + t(" kg", " กก."))
        .join(", "),
  );
  const vals = points.map((x) => x[1]),
    lo = Math.min(...vals),
    hi = Math.max(...vals),
    span = Math.max(1, hi - lo);
  const xy = points.map(([, v], i) => [
    8 + (284 * i) / Math.max(1, points.length - 1),
    80 - (60 * (v - lo)) / span,
  ]);
  const add = (tag, attrs) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    svg.append(e);
    return e;
  };
  for (const y of [20, 40, 60, 80])
    add("line", { x1: 0, x2: 300, y1: y, y2: y, class: "grid" });
  const grad = add("linearGradient", {
    id: "abyss-wash",
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
  });
  for (const [o, a] of [
    [0, 0.34],
    [1, 0],
  ]) {
    const st = document.createElementNS(ns, "stop");
    st.setAttribute("offset", String(o));
    st.setAttribute("stop-color", "#d9dce0");
    st.setAttribute("stop-opacity", String(a));
    grad.append(st);
  }
  const line = xy.map((q) => q.map((n) => n.toFixed(1)).join(",")).join(" ");
  add("polygon", {
    points: "8,96 " + line + " " + xy.at(-1)[0].toFixed(1) + ",96",
    fill: "url(#abyss-wash)",
  });
  add("polyline", { points: line, class: "line" });
  xy.forEach(([x, y], i) => {
    add("circle", {
      cx: x,
      cy: y,
      r: i === xy.length - 1 ? 4.2 : 3.2,
      class: "dot",
    });
  });
  p.append(svg);
}
/** Ring for the Daily overview: a silver arc around one figure, and what is left of it. */
function overviewRing(p, label, text, fraction, onClick, left = "") {
  const b = action(p, "", onClick, "ov-ring");
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 80 80");
  svg.setAttribute("aria-hidden", "true");
  const c = 2 * Math.PI * 34;
  svg.innerHTML =
    '<circle cx="40" cy="40" r="34" class="ov-track"/><circle cx="40" cy="40" r="34" class="ov-arc" stroke-dasharray="' +
    (c * Math.max(0, Math.min(1, fraction ?? 0))).toFixed(1) +
    " " +
    c.toFixed(1) +
    '"/>';
  const dial = node(b, "span", "", "ov-dial");
  dial.append(svg);
  // A word ("Check in") instead of a figure gets smaller type to fit the ring.
  node(dial, "b", text, /\d/.test(text) ? "" : "word");
  node(b, "span", label, "ov-label");
  if (left) node(b, "span", left, "ov-left");
  b.setAttribute("aria-label", (label + " " + text + " " + left).trim());
  return b;
}
/** Today's workout on Home: what it is, what the check-in made of it and the one thing to do
 * next. Once the day's mission is claimed it is one line, so what is still open moves up. */
function todayCard(c, today, top, what, { plan, r }) {
  const { state, t, go, onDate, days, reasons } = c,
    th = state.lang === "th";
  const training = plan.items.length > 0;
  // A scheduled training day stays locked until today's check-in (or is
  // suspended by a stop answer); say so instead of calling it a rest day.
  const scheduled = !["rest", "recovery"].includes(plan.day);
  const unknown = r.mode === "unknown",
    cut = c.cut(),
    dayOne = c.dayOne();
  const name = t(...days[plan.day]);
  node(what, "h2", name);
  const done = onDate("quests")[0];
  if (done) {
    const trained = done.kind === "training";
    today.classList.add("finished");
    const line = node(
      what,
      "p",
      (trained
        ? done.partial
          ? t("Ended early", "จบก่อนครบ")
          : t("Workout done", "ฝึกเสร็จแล้ว")
        : t("Rest done", "พักแล้ว")) +
        (done.minutes ? " · " + done.minutes + t(" min", " นาที") : ""),
      "today-muscles",
    );
    icon(line, "check");
    action(
      top,
      trained ? t("View result", "ดูผล") : t("View plan", "ดูแผน"),
      trained ? c.result : () => go("training"),
    );
    return;
  }
  node(
    what,
    "p",
    training
      ? planRegions(plan, t).join(" · ")
      : scheduled && unknown
        ? t("Check in first, then train", "เช็กอินก่อน แล้วค่อยเริ่มฝึก")
        : scheduled && r.mode === "stop"
          ? t("Training is paused today", "งดฝึกวันนี้")
          : scheduled
            ? // Too tired for it: say so instead of calling it a rest day.
              t(...reasons[r.mode])
            : plan.day === "recovery"
              ? t("Light movement and mobility", "ขยับเบา ๆ และยืดเหยียด")
              : t("Rest is part of the plan", "วันนี้ไม่ต้องยก พักให้เต็มที่"),
    "today-muscles",
  );
  const history = scheduled ? sameSession(c, plan) : [];
  if (history.length) {
    const last = node(top, "div", "", "today-last");
    node(last, "small", t("Last session", "ครั้งก่อน"));
    node(last, "strong", fmt(history.at(-1)[1], th) + t(" kg", " กก."));
  }
  if (scheduled && history.length >= 2) volumeChart(today, history, t, th);
  else if (scheduled)
    node(
      today,
      "p",
      history.length
        ? t(
            "One " + name + " logged. The trend appears after the next one.",
            "เล่น" + name + " ไปแล้ว 1 ครั้ง อีกครั้งเดียวกราฟจะขึ้น",
          )
        : t(
            "No " + name + " yet. Your first one is the mark to beat.",
            "ยังไม่เคยเล่น" + name + " ครั้งแรกเอาไว้เทียบครั้งต่อไป",
          ),
      "today-empty",
    );
  if (r.mode === "stop") node(today, "p", t(...reasons.stop), "danger");
  node(
    today,
    "p",
    training
      ? plan.items.length +
          t(" exercises", " ท่า") +
          " · " +
          plan.minutes +
          t(" min", " นาที")
      : dayOne
        ? dayOne.about
        : scheduled && unknown
          ? t("Sets are planned from your readiness", "เช็กอินแล้วแอปจะจัดเซตให้")
          : t("No sets planned today", "วันนี้ไม่มีเซตฝึก"),
    "today-meta",
  );
  if (cut) node(today, "p", cut, "cut-note");
  const [label, next] =
    training && c.resume
      ? [t("Resume workout", "ฝึกต่อ"), c.resume]
      : dayOne
        ? [dayOne.label, dayOne.start]
        : unknown
          ? [t("Check in", "เช็กอิน"), c.checkIn]
          : training
            ? [t("View workout", "ดูโปรแกรม"), () => go("training")]
            : [
                t("Confirm rest day", "ยืนยันว่าวันนี้พัก") +
                  " · +" +
                  QUEST_XP.recovery +
                  " XP",
                c.confirmRest,
              ];
  // One white button a screen: a card above that asks something has it, and nothing
  // competes with a safety text.
  const quiet =
    r.mode === "stop" || c.main.querySelector(".missed-card .primary");
  const cta = action(
    today,
    label,
    next,
    (quiet ? "" : "primary ") + "pill-cta",
  );
  icon(cta, "arrow");
  cta.append(cta.firstElementChild);
}
export function command(c) {
  const { main, state, t, date, go, xp, context, totals, onDate } = c,
    p = state.profile,
    th = state.lang === "th",
    project = activeProject(state),
    player = p ? xp() : { level: 1, xp: 0, rank: "E" };
  // Greeting and level replace the page title on Home.
  const head = main.querySelector(".page-head");
  if (head) {
    head.replaceChildren();
    head.classList.add("home-head");
    const g = node(head, "div", "", "home-greet");
    node(
      g,
      "h1",
      greeting(t, c.hour ?? new Date().getHours()) +
        (p?.name ? ", " + p.name : ""),
    );
    const lv = node(g, "div", "", "lv-row");
    node(lv, "b", "LV " + player.level);
    // Progress inside this level; the total stands on the player card.
    const into = player.xp % 300;
    meter(lv, into, 300);
    node(lv, "small", into + " / 300 XP");
  }
  const columns = node(main, "div", "", "command-layout"),
    left = node(columns, "div", "", "command-primary"),
    right = node(columns, "aside", "", "command-rail");
  // Project strip: the character stays small on Home (eyes and the project name).
  const strip = action(
    left,
    "",
    () => go(p ? "transformation" : "settings"),
    "project-strip",
  );
  const label = node(strip, "span", "", "ps-name");
  node(label, "b", project.name);
  icon(label, "chevron").classList.add("ps-chev");
  label.append(label.firstElementChild);
  const eyes = node(strip, "span", "", "ps-eyes");
  const female = p?.sex === "female";
  const preset = ["toji", "jinwoo", "baki", "wayne"].includes(project.ref);
  // Self-defined and custom projects without their own image show the player's
  // portrait (as the old player card did), not the silhouette placeholder.
  const art = project.image
    ? project.image
    : female
      ? "art/player-female.webp"
      : preset
        ? "art/" + project.ref + "-license.webp"
        : "art/player.webp";
  if (!state.cardShadow) {
    eyes.style.backgroundImage = 'url("' + art + '")';
    eyes.style.backgroundPosition = project.image
      ? "50% 30%"
      : EYES[female ? "female" : preset ? project.ref : "player"];
  } else eyes.classList.add("shadow");
  strip.setAttribute(
    "aria-label",
    t("Open project ", "เปิดโปรเจกต์ ") + project.name,
  );
  // Today's workout: the main card on Home.
  const day = p ? context() : null;
  const today = node(left, "section", "", "today-card");
  const top = node(today, "div", "", "today-top");
  const what = node(top, "div");
  node(what, "small", t("Today’s workout", "การฝึกวันนี้"), "kicker");
  if (!p) {
    node(what, "h2", t("Set up your player", "ตั้งค่าผู้เล่น"));
    node(
      what,
      "p",
      t("Your plan appears here after registration.", "แผนฝึกจะขึ้นที่นี่หลังลงทะเบียน"),
      "muted",
    );
    action(
      today,
      t("Set up player", "ตั้งค่าผู้เล่น"),
      () => go("settings"),
      "primary pill-cta",
    );
  } else {
    todayCard(c, today, top, what, day);
  }
  // Today's list stands right under today's session; what can wait and the rings follow.
  const quests = node(left, "section", "", "quest-window");
  c.reminders(left);
  // Daily overview: readiness, energy and protein for the viewed day.
  const total = totals(date);
  const target = p ? nutrition(p, c.currentWeight()) : null;
  const ov = node(left, "section", "", "overview");
  node(ov, "h2", t("Daily overview", "ภาพรวมวันนี้"));
  const rings = node(ov, "div", "", "ov-rings");
  const leftOf = (now, goal, slack, unit) =>
    Math.abs(goal - now) <= slack
      ? t("Goal reached", "ถึงเป้าแล้ว")
      : now < goal
        ? t(
            fmt(goal - now, th) + unit + " left",
            "เหลือ " + fmt(goal - now, th) + unit,
          )
        : t(
            fmt(now - goal, th) + unit + " over",
            "เกิน " + fmt(now - goal, th) + unit,
          );
  const score = day?.r.score;
  overviewRing(
    rings,
    t("Readiness", "ความพร้อม"),
    score != null
      ? score + "%"
      : day?.r.mode === "stop"
        ? t("Stop", "งด")
        : t("Check in", "เช็กอิน"),
    score != null ? score / 100 : 0,
    () =>
      !p
        ? go("settings")
        : day.r.mode === "unknown"
          ? c.checkIn()
          : go("recovery"),
  );
  overviewRing(
    rings,
    t("Calories", "แคลอรี"),
    fmt(total.kcal, th),
    p ? total.kcal / p.kcal : 0,
    () => go(p ? "food" : "settings"),
    // Within 10 % is on target, as in the daily quest.
    p ? leftOf(total.kcal, p.kcal, 0.1 * p.kcal, "") : "",
  );
  overviewRing(
    rings,
    t("Protein", "โปรตีน"),
    Math.round(total.protein) + t("g", " ก."),
    target ? total.protein / target.protein : 0,
    () => go(p ? "food" : "settings"),
    target
      ? leftOf(
          Math.min(total.protein, target.protein),
          target.protein,
          0,
          t(" g", " ก."),
        )
      : "",
  );
  heading(quests, t("Daily quests", "ภารกิจประจำวัน"), "target");
  // The reward shown is the one today's mission gives: 150 for a workout, 100 for rest.
  const mission = onDate("quests")[0];
  const lift =
    day &&
    isTrainingMode(day.plan.day) &&
    ["ready", "reduce", "unknown"].includes(day.r.mode);
  const missionXp = mission
    ? QUEST_XP[mission.kind] / (mission.partial ? 2 : 1)
    : QUEST_XP[lift ? "training" : "recovery"];
  const items = [
    [
      t("Training or recovery mission", "ฝึกหรือพักฟื้นตามแผน"),
      missionXp,
      Boolean(mission),
      "training",
    ],
    [
      t("Meet protein target", "กินโปรตีนให้ถึงเป้า"),
      50,
      target && total.protein >= target.protein,
      "food",
    ],
    [
      t("Hit your calories", "กินแคลให้ตรงเป้า"),
      50,
      p && Math.abs(total.kcal - p.kcal) <= p.kcal * 0.1,
      "food",
    ],
    [
      t("Record body measurements", "ชั่งน้ำหนัก วัดตัว"),
      25,
      onDate("measures").length > 0,
      "",
    ],
  ];
  for (const [name, points, done, route] of items) {
    // Weighing in takes one window, right here.
    const b = action(
      quests,
      "",
      () => (!p ? go("settings") : route ? go(route) : c.weighIn()),
      "quest-row",
    );
    b.classList.toggle("done", Boolean(done));
    node(b, "span", done ? "✓" : "", "quest-check");
    node(b, "span", name);
    node(b, "small", "+" + points + " XP");
  }
  const weight = p ? c.currentWeight() : null;
  const analysis = node(right, "section", "", "intel");
  heading(analysis, t("Strength analysis", "วิเคราะห์ความแข็งแรง"), "target");
  strengthPanel(analysis, {
    state: withBaseline(state, date),
    date,
    weight,
    t,
  });
  const pr = node(right, "section", "", "intel");
  heading(pr, t("Recent records", "สถิติล่าสุด"), "progress");
  const rec = records(state, date).slice(0, 2);
  if (!rec.length)
    node(
      pr,
      "p",
      t(
        "Log a working set to establish your first record.",
        "บันทึกเซตจริงเพื่อสร้างสถิติแรก",
      ),
      "muted",
    );
  for (const s of rec) {
    const e = exercises.find((x) => x.id === s.exercise);
    node(
      pr,
      "p",
      (e ? t(e.name, e.nameTh) : s.exercise) +
        "  ·  " +
        t(...loadText(s.exercise, s.load)) +
        " × " +
        s.reps,
    );
  }
}
/** STATUS window and player licence card (shown on the Player status page). */
export function statusHero(c, parent) {
  const {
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
    } = c,
    p = state.profile,
    project = activeProject(state),
    player = p ? xp() : { level: 1, xp: 0, rank: "E" },
    weight = p ? currentWeight() : null;
  const phase = t(...phaseNames[state.phase?.level ?? 0]),
    total = totals(date),
    target = p ? nutrition(p, weight) : null,
    ref = refs.find((r) => r[0] === project.ref);
  const hero = node(parent, "section", "", "player-hero status-hero");
  const latest = (k) =>
    state.measures
      .filter((m) => m.date <= date && m[k])
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.[k] ?? null;
  const suggested = presetTargets[project.ref];
  let gaps = [];
  if (p) {
    const waist = latest("waist"),
      shoulder = latest("shoulder"),
      arm = latest("arm"),
      now = weight || p.weight;
    const ratio = project.shoulder ?? suggested?.shoulder ?? null;
    const tShoulder =
      ratio && waist && shoulder ? Math.max(shoulder, ratio * waist) : null;
    const armGoal =
      arm && tShoulder
        ? arm *
          Math.sqrt(tShoulder / shoulder) *
          Math.sqrt(Math.max(1, (p.target || now) / now))
        : null;
    gaps = [
      [
        t("Shoulder / waist", "ไหล่ / เอว"),
        waist && shoulder ? (shoulder / waist).toFixed(2) : "—",
        ratio ? ratio.toFixed(2) : "—",
      ],
      [
        t("Body weight", "น้ำหนักตัว"),
        now + t(" kg", " กก."),
        (p.target ?? "—") + t(" kg", " กก."),
      ],
      [
        t("Arm", "รอบแขน"),
        arm ? arm + t(" cm", " ซม.") : "—",
        armGoal ? armGoal.toFixed(1) + t(" cm", " ซม.") : "—",
      ],
    ];
  }
  const win = node(hero, "div", "", "status-window");
  const title = node(win, "div", "", "status-title");
  node(title, "i", "!");
  node(title, "span", t("STATUS", "สถานะ"));
  const grid = node(win, "div", "", "status-grid");
  const id = node(grid, "div", "", "status-id");
  node(id, "small", t("Job", "อาชีพ"));
  node(id, "strong", project.name);
  node(
    id,
    "small",
    t("Phase ", "ระยะที่ ") +
      String((state.phase?.level ?? 0) + 1).padStart(2, "0") +
      " · " +
      phase,
    "phase-line",
  );
  const level = node(id, "div", "", "status-level");
  node(level, "small", t("Player level", "ระดับผู้เล่น"));
  node(level, "b", String(player.level).padStart(2, "0"));
  if (p) node(level, "small", c.dedicationText(true), "dedication");
  // Progress inside this level, as on Home; the card above shows the total.
  const ex = node(id, "div", "", "xp-line");
  node(ex, "span", String(player.xp % 300));
  node(ex, "small", " / 300 XP");
  meter(id, player.xp % 300, 300);
  const hunter = p
    ? hunterProfile(withBaseline(state, date), date, weight)
    : null;
  const card = node(hero, "div", "", "player-card");
  const art = node(card, "div", "", "card-art");
  if (project.image) {
    // A picture the player chose stays. Shadow mode blacks it out for other eyes.
    art.classList.add("reference-license");
    art.style.backgroundImage = 'url("' + project.image + '")';
    card.classList.toggle("shadow-mode", Boolean(state.cardShadow));
    const shade = action(
      card,
      state.cardShadow ? t("Show art", "โชว์รูป") : t("Shadow", "โหมดเงา"),
      () =>
        save((s) => {
          s.cardShadow = !s.cardShadow;
        }),
      "shadow-toggle",
    );
    shade.setAttribute("aria-pressed", String(Boolean(state.cardShadow)));
  } else {
    art.classList.add("ink-card");
    const { top, next } = trainedMuscles(
      state.sets,
      exercises.map((e) => ({
        ...e,
        weights: { ...e.weights, ...state.weights?.[e.id] },
      })),
      date,
    );
    const names = top.map((k) => t(...muscleLabel(k))).join(" · ");
    const line = node(art, "p", "", "ink-names");
    if (top.length)
      line.append(t("Most trained in 7 days ", "ฝึกหนักสุดใน 7 วัน "));
    else
      line.append(
        t(
          "No sets in 7 days. Log one and the muscle lights up.",
          "ยังไม่มีเซตใน 7 วัน จดเซตแล้วกล้ามจะสว่างขึ้น",
        ),
      );
    if (top.length) node(line, "b", names);
    for (const view of /** @type {const} */ (["front", "back"]))
      inkFigure(art, {
        sex: p?.sex,
        view,
        top,
        next,
        label:
          (view === "front"
            ? t("Muscles from the front", "กล้ามเนื้อด้านหน้า")
            : t("Muscles from the back", "กล้ามเนื้อด้านหลัง")) +
          (names ? ": " + names : ""),
      });
  }
  const cardInfo = node(card, "div", "", "card-info");
  const cardText = node(cardInfo, "div");
  node(cardText, "small", t("Player license", "บัตรผู้เล่น"));
  node(cardText, "strong", project.name);
  node(
    cardText,
    "span",
    "LV." +
      String(player.level).padStart(2, "0") +
      " · " +
      player.xp.toLocaleString("en-US") +
      " XP",
  );
  crystalCrest(cardInfo, hunter?.rank ?? "E");
  const statsBox = node(grid, "div", "", "status-stats");
  const values = p
    ? strengthValues(withBaseline(state, date), date, weight)
    : radarAxes.map(() => null);
  radarAxes.forEach(([en, th], i) => {
    const row = node(statsBox, "div", "", "stat-row");
    node(row, "span", t(en, th));
    const v = values[i];
    node(
      row,
      "b",
      v === null
        ? "—"
        : i === 4
          ? pullUpText(withBaseline(state, date), date, weight)
          : v.toFixed(2) + t("× BW", " เท่าน้ำหนักตัว"),
    );
  });
  if (gaps.length) {
    node(statsBox, "small", t("NEXT FORM", "ร่างถัดไป"), "gap-title");
    for (const [label, a, b] of gaps) {
      const row = node(statsBox, "div", "", "stat-row gap");
      node(row, "span", label);
      node(row, "b", a + " → " + b);
    }
    if (!project.shoulder && suggested)
      node(
        statsBox,
        "small",
        t(
          "Preset suggestion · edit in Transformation",
          "ค่าแนะนำจากพรีเซ็ต · แก้ได้ในหน้าโปรเจกต์เปลี่ยนแปลง",
        ),
        "muted-note",
      );
  }
}
function heading(p, title, key) {
  const h = node(p, "h2", title, "section-title");
  icon(h, key);
}
export function progressView(c) {
  const { main, state, t, date, currentWeight } = c;
  const b = node(main, "section", "", "panel");
  heading(b, t("Weight history", "ประวัติน้ำหนัก"), "progress");
  const logs = [...state.measures]
    .filter((x) => x.date <= date)
    .sort((a, b) => a.date.localeCompare(b.date));
  trend(
    b,
    logs.map((x) => [x.date, x.weight]),
    t("kg", "กก."),
    t,
    state.profile?.target,
  );
  if (state.profile) c.weightLine(b);
  const h = node(main, "section", "", "panel");
  heading(h, t("Personal records", "สถิติส่วนตัว"), "status");
  // Newest first; two years of training make hundreds, so the rest opens on demand.
  const all = records(state, date);
  const line = (parent, r) => {
    const e = exercises.find((x) => x.id === r.exercise);
    node(
      parent,
      "div",
      dateText(r.date, t) +
        " · " +
        (e ? t(e.name, e.nameTh) : r.exercise) +
        " · " +
        t(...loadText(r.exercise, r.load)) +
        " × " +
        r.reps,
      "row",
    );
  };
  for (const r of all.slice(0, 10)) line(h, r);
  if (all.length > 10) {
    const rest = node(h, "details");
    node(
      rest,
      "summary",
      t("Older records", "สถิติก่อนหน้า") + " (" + (all.length - 10) + ")",
    );
    for (const r of all.slice(10)) line(rest, r);
  }
  if (!all.length)
    node(
      h,
      "p",
      t("No qualifying working sets yet.", "ยังไม่มีเซตจริงที่ผ่านเกณฑ์"),
      "muted",
    );
  const d = node(main, "details");
  node(d, "summary", t("How each day was planned", "ประวัติแผนของแต่ละวัน"));
  for (const x of [...(state.decisions || [])].reverse())
    node(
      d,
      "div",
      dateText(x.date, t) +
        " · " +
        t(...c.reasons[x.mode]) +
        " · " +
        x.plan.minutes +
        t(" min", " นาที"),
      "row",
    );
}
/** @param {number} [goal] drawn as a dashed line */
export function trend(p, points, unit, t, goal) {
  if (points.length < 2) {
    node(
      p,
      "p",
      t("Two dated observations unlock the trend.", "บันทึกสองวันเพื่อดูแนวโน้ม"),
      "muted",
    );
    return;
  }
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 480 80");
  svg.setAttribute("class", "trend");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    points.map(([date, n]) => date + " " + n + " " + unit).join(", "),
  );
  const vals = points.map((x) => x[1]).concat(goal ?? []),
    min = Math.min(...vals),
    max = Math.max(...vals);
  if (goal) {
    const line = document.createElementNS(ns, "line");
    const y = String(70 - (60 * (goal - min)) / Math.max(1, max - min));
    for (const [k, v] of [
      ["x1", "4"],
      ["x2", "476"],
      ["y1", y],
      ["y2", y],
      ["stroke", "#8b8f96"],
      ["stroke-dasharray", "5 5"],
    ])
      line.setAttribute(k, v);
    svg.append(line);
  }
  const timestamps = points.map((x) => Date.parse(x[0]));
  const path = document.createElementNS(ns, "polyline");
  path.setAttribute(
    "points",
    points
      .map(([d, v], i) =>
        [
          4 +
            (472 * (timestamps[i] - timestamps[0])) /
              Math.max(1, timestamps.at(-1) - timestamps[0]),
          70 - (60 * (v - min)) / Math.max(1, max - min),
        ].join(","),
      )
      .join(" "),
  );
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "#e3e5e8");
  path.setAttribute("stroke-width", "2.5");
  svg.append(path);
  p.append(svg);
  node(
    p,
    "small",
    [points[0], points.at(-1)]
      .map(([d, v]) => dateText(d, t) + " · " + v + " " + unit)
      .join("   →   ") +
      (goal
        ? "   ·   " +
          t("dashed line: goal ", "เส้นประ: เป้า ") +
          goal +
          " " +
          unit
        : ""),
  );
}
