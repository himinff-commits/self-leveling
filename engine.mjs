export const schedule = [
  "upperA",
  "lowerA",
  "recovery",
  "upperB",
  "lowerB",
  "recovery",
  "rest",
];
const days = {
  upperA: [
    "lat-pulldown",
    "bench-press",
    "chest-supported-row",
    "cable-lateral-raise",
    "reverse-pec-deck",
    "triceps-pushdown",
  ],
  upperB: [
    "neutral-grip-pulldown",
    "incline-dumbbell-press",
    "cable-row",
    "dumbbell-lateral-raise",
    "rear-delt-cable-fly",
    "cable-curl",
  ],
  lowerA: ["squat", "leg-curl", "calf-raise", "cable-crunch"],
  lowerB: [
    "romanian-deadlift",
    "leg-press",
    "leg-extension",
    "hanging-leg-raise",
  ],
  // Full-body days for 1–3 gym days a week: each muscle is trained on every visit.
  fullA: [
    "squat",
    "bench-press",
    "lat-pulldown",
    "leg-curl",
    "cable-lateral-raise",
    "cable-crunch",
  ],
  fullB: [
    "romanian-deadlift",
    "incline-dumbbell-press",
    "chest-supported-row",
    "leg-extension",
    "dumbbell-lateral-raise",
    "cable-curl",
  ],
  fullC: [
    "leg-press",
    "neutral-grip-pulldown",
    "machine-chest-press",
    "cable-row",
    "reverse-pec-deck",
    "triceps-pushdown",
  ],
  // Extra day for 5–6 gym days a week; each project replaces it with its focus muscles.
  focus: [
    "cable-lateral-raise",
    "cable-curl",
    "triceps-pushdown",
    "rear-delt-cable-fly",
    "incline-dumbbell-curl",
    "overhead-triceps-extension",
  ],
};
/** Session types that are lifting days (everything except recovery and rest). */
export const trainingDays = Object.keys(days);
/** Starting week for a number of gym days (Monday first; Sunday stays a rest day).
 * 1–3 days: full body, never two days in a row. 4: the upper/lower split.
 * 5–6: the split plus focus days. 7 is capped at 6 so one rest day remains. */
export function weekFor(n = 4) {
  const R = "recovery";
  switch (Number.isInteger(n) ? Math.max(0, Math.min(7, n)) : 4) {
    case 0:
      return [R, R, R, R, R, R, "rest"];
    case 1:
      return ["fullA", R, R, R, R, R, "rest"];
    case 2:
      return ["fullA", R, R, "fullB", R, R, "rest"];
    case 3:
      return ["fullA", R, "fullB", R, "fullC", R, "rest"];
    case 5:
      return ["upperA", "lowerA", R, "upperB", "lowerB", "focus", "rest"];
    case 6:
    case 7:
      return ["upperA", "lowerA", "focus", "upperB", "lowerB", "focus", "rest"];
    default:
      return [...schedule];
  }
}
/** Each transformation project reorders the shared split so its focus muscles come first
 * (the first two lifts of a day get the extra set from phase 1) and adds one focus lift.
 * The weekly layout itself stays player-defined in Settings. */
export const projectPrograms = {
  toji: {
    focus: ["Lats", "Side delts", "ปีกหลัง", "ไหล่ข้าง"],
    focusDay: [
      "single-arm-cable-pulldown",
      "cable-lateral-raise",
      "lat-biased-row",
      "machine-lateral-raise",
      "rear-delt-cable-fly",
      "cable-curl",
    ],
    upperA: [
      "lat-pulldown",
      "cable-lateral-raise",
      "bench-press",
      "chest-supported-row",
      "reverse-pec-deck",
      "triceps-pushdown",
    ],
    upperB: [
      "neutral-grip-pulldown",
      "dumbbell-lateral-raise",
      "single-arm-cable-pulldown",
      "incline-dumbbell-press",
      "cable-row",
      "rear-delt-cable-fly",
      "cable-curl",
    ],
  },
  jinwoo: {
    focus: ["Back", "Core", "หลัง", "แกนกลาง"],
    focusDay: [
      "lat-biased-row",
      "hanging-leg-raise",
      "cable-row",
      "cable-crunch",
      "dumbbell-lateral-raise",
      "neutral-grip-pulldown",
    ],
    upperA: [
      "lat-pulldown",
      "chest-supported-row",
      "bench-press",
      "cable-lateral-raise",
      "reverse-pec-deck",
      "triceps-pushdown",
    ],
    upperB: [
      "neutral-grip-pulldown",
      "cable-row",
      "lat-biased-row",
      "incline-dumbbell-press",
      "dumbbell-lateral-raise",
      "rear-delt-cable-fly",
      "cable-curl",
    ],
    lowerA: ["squat", "cable-crunch", "leg-curl", "calf-raise"],
    lowerB: [
      "romanian-deadlift",
      "hanging-leg-raise",
      "leg-press",
      "leg-extension",
    ],
  },
  baki: {
    focus: ["Legs", "Arms", "ขา", "แขน"],
    focusDay: [
      "hack-squat",
      "hammer-curl",
      "leg-curl",
      "overhead-triceps-extension",
      "calf-raise",
      "incline-dumbbell-curl",
    ],
    upperA: [
      "lat-pulldown",
      "bench-press",
      "hammer-curl",
      "chest-supported-row",
      "cable-lateral-raise",
      "triceps-pushdown",
    ],
    upperB: [
      "neutral-grip-pulldown",
      "incline-dumbbell-press",
      "cable-curl",
      "overhead-triceps-extension",
      "cable-row",
      "dumbbell-lateral-raise",
    ],
    lowerA: [
      "squat",
      "leg-curl",
      "leg-extension",
      "calf-raise",
      "cable-crunch",
    ],
    lowerB: [
      "romanian-deadlift",
      "leg-press",
      "leg-extension",
      "calf-raise",
      "hanging-leg-raise",
    ],
  },
  wayne: {
    focus: ["Chest", "Upper back", "อก", "หลังส่วนบน"],
    focusDay: [
      "incline-smith-press",
      "chest-supported-row",
      "cable-fly",
      "reverse-pec-deck",
      "cable-lateral-raise",
      "triceps-pushdown",
    ],
    upperA: [
      "bench-press",
      "chest-supported-row",
      "cable-fly",
      "lat-pulldown",
      "cable-lateral-raise",
      "triceps-pushdown",
    ],
    upperB: [
      "incline-dumbbell-press",
      "cable-row",
      "reverse-pec-deck",
      "neutral-grip-pulldown",
      "dumbbell-lateral-raise",
      "cable-curl",
    ],
  },
};
/** Standing swaps when the player prefers (weighted) pull-ups and dips as main lifts. */
export const BW_SWAPS = {
  "lat-pulldown": "pull-up",
  "neutral-grip-pulldown": "pull-up",
  "triceps-pushdown": "dips",
  "overhead-triceps-extension": "dips",
};
export function programDays(ref) {
  const program = projectPrograms[ref] || {};
  // A project's `focus` holds its focus-muscle labels; its focus session is `focusDay`.
  return Object.fromEntries(
    Object.keys(days).map((d) => [
      d,
      (d === "focus" ? program.focusDay : program[d]) || days[d],
    ]),
  );
}
export const numberIn = (v, min, max) =>
  Number.isFinite(v) && v >= min && v <= max;
export function isoDay(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shiftDay(date, n) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return isoDay(d);
}
export function readiness(r, history = []) {
  if (r?.warning || r?.pain) return { mode: "stop", score: null };
  if (
    !r ||
    r.warning !== false ||
    r.pain !== false ||
    !numberIn(r.sleep, 0, 24) ||
    !["energy", "soreness", "stress"].every((k) => numberIn(r[k], 0, 10))
  )
    return { mode: "unknown", score: null };
  const score = Math.round(
    35 * Math.min(r.sleep / 8, 1) +
      3 * r.energy +
      2 * (10 - r.soreness) +
      1.5 * (10 - r.stress),
  );
  const fatigue =
    score < 80 &&
    r.decline &&
    history.some(
      (p) => p.date < r.date && p.date >= shiftDay(r.date, -7) && p.decline,
    );
  return {
    score,
    mode: fatigue
      ? "reassess"
      : score < 60
        ? "recover"
        : score < 80 || r.decline
          ? "reduce"
          : "ready",
  };
}
export function session(
  date,
  minutes,
  recovery,
  library,
  week = schedule,
  swaps = {},
  phase = 0,
  ref = "",
  deload = false,
) {
  const days = programDays(ref);
  const day = week[(new Date(date + "T12:00:00").getDay() + 6) % 7];
  const plan = { day, reason: recovery.mode, minutes: 0, items: [], deload };
  if (
    !days[day] ||
    !["ready", "reduce"].includes(recovery.mode) ||
    !numberIn(minutes, 1, 180)
  )
    return plan;
  let used = 5 * 60;
  for (const id of days[day]) {
    const base = library.find((e) => e.id === id);
    if (!base) continue;
    const proposed = swaps[id];
    const ex =
      base.substitutions.includes(proposed) &&
      !days[day].includes(proposed) &&
      !plan.items.some((i) => i.id === proposed)
        ? library.find((e) => e.id === proposed) || base
        : base;
    const priority = days[day].indexOf(id) < 2;
    const planned = phase >= 1 && priority ? 3 : 2;
    // Low readiness or a light week (deload) halves the sets.
    const count =
      recovery.mode === "ready" && !deload
        ? planned
        : Math.max(1, Math.floor(planned / 2));
    const duration = 60 + 45 * count + ex.rest * (count - 1);
    if (used + duration > minutes * 60) continue;
    used += duration;
    plan.items.push({
      id: ex.id,
      base: id,
      count,
      rir:
        (recovery.mode === "ready" ? (phase === 0 ? 3 : 2) : 4) +
        (deload ? 2 : 0),
    });
  }
  plan.minutes = plan.items.length ? Math.ceil(used / 60) : 0;
  return plan;
}
/** Light week (deload): 7 days from `start` to `end` inclusive. */
export function deloadActive(d, date) {
  return Boolean(d?.start && d.start <= date && date <= d.end);
}
const DAY_MS = 864e5;
const dayGap = (a, b) =>
  Math.round(
    (Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / DAY_MS,
  );
const GRADE_RANK = { S: 4, A: 3, B: 2, C: 1 };
/** Why a light week is worth suggesting now, or null. Reductions in training stress
 * to manage fatigue (Bell et al. 2023); a 1-week full break did not change growth and
 * slightly lowered strength (Coleman et al. 2024), so the light week keeps training.
 * Signals: "grades" — the last two graded sessions each fell below the one before;
 * "readiness" — 3+ low-readiness check-ins in the last 7 days; "weeks" — 8+ weeks of
 * training since the first session or the last light week. Quiet during a light week,
 * within 7 days after one ends, and for 7 days after the player skips a suggestion.
 * @param {{ date: string, quests: any[], grades: string[], lowReadiness: number,
 *   last?: { start: string, end: string }, skipped?: string }} o */
export function deloadSignal(o) {
  if (o.last && dayGap(o.date, o.last.end) < 7) return null;
  if (o.skipped && dayGap(o.date, o.skipped) < 7) return null;
  const g = o.grades.filter((x) => GRADE_RANK[x]).slice(-3);
  if (
    g.length === 3 &&
    GRADE_RANK[g[2]] < GRADE_RANK[g[1]] &&
    GRADE_RANK[g[1]] < GRADE_RANK[g[0]]
  )
    return "grades";
  if (o.lowReadiness >= 3) return "readiness";
  const trained = o.quests
    .filter((q) => q.kind === "training" && q.date <= o.date)
    .map((q) => q.date)
    .sort();
  const since = o.last?.end ?? trained[0];
  if (since && trained.some((d) => d > since) && dayGap(o.date, since) >= 56)
    return "weeks";
  return null;
}
/** Movement patterns that load several joints heavily; they get a two-step warm-up. */
const COMPOUND = new Set([
  "Chest press",
  "Vertical press",
  "Vertical pull",
  "Horizontal pull",
  "Squat",
  "Knee and hip extension",
  "Hip hinge",
]);
/** Warm-up sets before the first working set (Ribeiro et al. 2020: 40 % and 80 % of the
 * training load). Compounds: 40 % × 6, then 80 % × 3 (fewer reps than the study so the
 * warm-up does not tire the working sets). Isolation: one set at 50 % × 8. Loads are
 * rounded to the player's increment; steps that round to zero or to the working load
 * are dropped. No working load yet → no numbers. */
export function warmupSets(workLoad, exercise, increment = 2.5) {
  if (!(workLoad > 0) || !exercise) return [];
  const step = increment > 0 ? increment : 2.5;
  const round = (x) => Math.round(x / step) * step;
  const plan = COMPOUND.has(exercise.pattern)
    ? [
        [0.4, 6],
        [0.8, 3],
      ]
    : [[0.5, 8]];
  return plan
    .map(([k, reps]) => ({ load: round(workLoad * k), reps }))
    .filter((w) => w.load > 0 && w.load < workLoad);
}
/** Base ids of plan items that get a warm-up: the first exercise for each primary muscle. */
export function warmupItems(plan, library) {
  const seen = new Set(),
    out = new Set();
  for (const item of plan.items) {
    const primary = library.find((e) => e.id === item.id)?.primary;
    if (!primary || seen.has(primary)) continue;
    seen.add(primary);
    out.add(item.base);
  }
  return out;
}
/** Exercise ids whose sets count toward a plan item: the lift it shows now, its base lift
 * and the base's substitutions, so sets logged before a mid-exercise swap still count.
 * Ids that belong to another item of the same plan are left out, and when two items share a
 * substitution, only the earlier item counts it. */
export function itemSetIds(plan, item, library) {
  const base = library.find((e) => e.id === item.base);
  const others = plan.items.filter((i) => i !== item);
  const owned = new Set(others.flatMap((i) => [i.id, i.base]));
  const earlier = new Set(
    plan.items
      .slice(0, plan.items.indexOf(item))
      .flatMap(
        (i) => library.find((e) => e.id === i.base)?.substitutions ?? [],
      ),
  );
  return new Set(
    [item.id, item.base, ...(base?.substitutions ?? [])].filter(
      (id) => id === item.id || (!owned.has(id) && !earlier.has(id)),
    ),
  );
}
/** Double progression: add load once every working set reaches the top of the rep range at
 * (or above) the prescribed reps in reserve. targetRir defaults to 3 (the phase-0 prescription);
 * later phases prescribe 2, so requiring 3 there would block progress at the planned effort. */
export function progression(
  sets,
  exercise,
  targetSets,
  ready,
  increment,
  targetRir = 3,
) {
  if (ready.mode === "stop" || sets.some((s) => s.pain)) return "stop";
  const work = sets.filter((s) => !s.warmup);
  if (!work.length) return "unknown";
  if (work.some((s) => s.technique !== true)) return "technique";
  if (
    ready.mode !== "ready" ||
    !Number.isInteger(targetSets) ||
    targetSets < 1 ||
    work.length < targetSets ||
    !numberIn(increment, 0.01, 20)
  )
    return "hold";
  if (
    work.every(
      (s) =>
        s.load === work[0].load &&
        s.reps >= exercise.range[1] &&
        s.rir >= targetRir &&
        s.pain === false,
    )
  )
    return "increase";
  return "hold";
}
export function volume(sets, library) {
  const totals = {};
  for (const s of sets) {
    if (s.warmup) continue;
    const e = library.find((x) => x.id === s.exercise);
    if (e)
      for (const [muscle, w] of Object.entries(e.weights))
        totals[muscle] = (totals[muscle] || 0) + w;
  }
  return totals;
}
export function estimateMax(load, reps) {
  return numberIn(load, 0.01, 1000) &&
    Number.isInteger(reps) &&
    numberIn(reps, 1, 10)
    ? load * (reps === 1 ? 1 : 1 + reps / 30)
    : null;
}
/** Macro styles (protein in g per kg body weight, fat as % of calories; carbs fill the rest).
 * Protein 1.6–2.2 g/kg covers the range linked to maximal gains (Morton 2018; Iraki 2019);
 * 2.4 g/kg suits fat loss (Aragon 2017 ISSN). Fat stays ≥ 20 % of calories (Whittaker 2021).
 * High carb leaves the most energy for long, high-volume sessions (King 2022). */
export const MACRO_PRESETS = {
  balanced: { protein: 2.0, fatPct: 25 },
  highCarb: { protein: 1.6, fatPct: 20 },
  highProtein: { protein: 2.4, fatPct: 25 },
};
/** Grams of protein, fat and carbs for a calorie target, with advisory warnings
 * (the player decides; nothing is blocked). Fat is kept within 25–180 g. */
export function macroSplit(kcal, weight, proteinPerKg, fatPct, goal) {
  const protein = Math.round(weight * proteinPerKg);
  const fat = Math.min(
    180,
    Math.max(25, Math.round((kcal * fatPct) / 100 / 9)),
  );
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const warnings = [];
  if (protein * 4 + fat * 9 >= kcal) warnings.push("kcal-short");
  if (proteinPerKg < 1.6) warnings.push("protein-low");
  if (goal === "cut" && proteinPerKg < 2.2) warnings.push("cut-protein");
  if (fat * 9 < kcal * 0.2 - 9) warnings.push("fat-low");
  if (carbs / weight < 3) warnings.push("carbs-low");
  return { protein, fat, carbs, warnings };
}
export function nutrition(p, weight = p.weight) {
  // Profiles saved before macro styles existed keep the original 2.05 g/kg.
  const protein = Math.round(weight * (p.proteinPerKg ?? 2.05)),
    fat = p.fat;
  const rest =
    10 * weight + 6.25 * p.height - 5 * p.age + (p.sex === "male" ? 5 : -161);
  return {
    rest: Math.round(rest),
    tdee: Math.round(rest * p.activity),
    protein,
    fat,
    carbs: Math.max(0, Math.round((p.kcal - protein * 4 - fat * 9) / 4)),
  };
}
/** Everyday activity outside the gym → baseline multiplier on resting energy. */
export const LIFE = { sit: 1.2, feet: 1.35, physical: 1.5 };
/** Surplus and expected gain rate shrink with training age: beginners add muscle fastest. */
export const LEVEL = {
  beginner: { surplus: 300, gain: 0.25 },
  intermediate: { surplus: 200, gain: 0.15 },
  advanced: { surplus: 150, gain: 0.1 },
};
/** Activity multiplier: everyday baseline + 0.05 per weekly gym session (capped 1.2–1.9).
 * A rough estimate: tables such as 1.375/1.55/1.725 tend to overstate a lifter's spend,
 * so the weight trend after 2–3 weeks is the real check. */
export function activityFactor(life = "sit", days = 4) {
  return Math.min(1.9, Math.max(1.2, (LIFE[life] ?? 1.2) + 0.05 * days));
}
/** Starting targets for a new player (all editable).
 * Resting energy: Mifflin–St Jeor × activityFactor; goal: −400 kcal to lose fat, or the
 * training-age surplus to gain; protein and fat from the balanced macro preset.
 * Rounded to 50 kcal. */
export function suggestTargets({
  age,
  height,
  weight,
  sex,
  goal,
  life = "sit",
  days = 4,
  level = "beginner",
}) {
  const activity = Math.round(activityFactor(life, days) * 100) / 100;
  const rest =
    10 * weight + 6.25 * height - 5 * age + (sex === "female" ? -161 : 5);
  const shift =
    goal === "cut"
      ? -400
      : goal === "gain"
        ? (LEVEL[level] ?? LEVEL.beginner).surplus
        : 0;
  const { protein: perKg, fatPct } = MACRO_PRESETS.balanced;
  const protein = Math.round(weight * perKg);
  // Protein, fat and at least 200 kcal of carbs must fit inside the target.
  const floor = Math.ceil((protein * 4 + 200) / (1 - fatPct / 100) / 50) * 50;
  const burn = Math.round((rest * activity) / 10) * 10;
  const kcal = Math.min(
    6500,
    Math.max(1200, floor, Math.round((rest * activity + shift) / 50) * 50),
  );
  const fat = macroSplit(kcal, weight, perKg, fatPct).fat;
  return {
    activity,
    burn,
    kcal,
    fat,
    protein,
    carbs: Math.round((kcal - protein * 4 - fat * 9) / 4),
  };
}
/** Expected pace toward the goal weight.
 * Cut: −400 kcal/day ≈ 2,800 kcal/week ÷ ~7,700 kcal per kg ≈ 0.35 kg/week.
 * Gain: 0.25 / 0.15 / 0.1 kg per week for beginner / intermediate / advanced, inside or
 * below the 0.25–0.5 % of bodyweight per week commonly advised for lean gains. */
export function goalPlan(weight, target, goal, level = "beginner") {
  const diff = target - weight;
  const dir = goal || (diff > 0.5 ? "gain" : diff < -0.5 ? "cut" : "keep");
  const rate =
    dir === "cut"
      ? 0.35
      : dir === "gain"
        ? (LEVEL[level] ?? LEVEL.beginner).gain
        : 0;
  const mismatch = (dir === "gain" && diff < 0) || (dir === "cut" && diff > 0);
  const weeks =
    rate && !mismatch && Math.abs(diff) >= 0.5
      ? Math.ceil(Math.abs(diff) / rate)
      : null;
  return { dir, rate, weeks, mismatch, diff };
}
/** Expected weekly weight change from the intake the player actually chose.
 * ~7,700 kcal per kg of body-mass change (a rough rule; early water shifts and the
 * composition of what is gained make real change differ, so the 7-day trend is the check). */
export function paceFromIntake(kcal, burn, weight, target) {
  const weekly = ((kcal - burn) * 7) / 7700;
  const diff = target - weight;
  const towards =
    Math.abs(diff) >= 0.5 && Math.sign(weekly) === Math.sign(diff);
  const weeks =
    towards && Math.abs(weekly) >= 0.02
      ? Math.ceil(Math.abs(diff) / Math.abs(weekly))
      : null;
  return {
    weekly: Math.round(weekly * 100) / 100,
    weeks,
    towards,
    // >1 % of bodyweight per week losing, or >0.5 % gaining, is faster than usually advised.
    aggressive: weekly < 0 ? -weekly > weight * 0.01 : weekly > weight * 0.005,
  };
}
/** Recommended intake band for the goal around the estimated daily burn (rounded to 50). */
export function intakeRange(burn, goal, level = "beginner") {
  const r = (x) => Math.round(x / 50) * 50;
  const surplus = (LEVEL[level] ?? LEVEL.beginner).surplus;
  return goal === "cut"
    ? [r(burn - 500), r(burn - 300)]
    : goal === "gain"
      ? [r(burn + surplus - 100), r(burn + surplus + 100)]
      : [r(burn - 100), r(burn + 100)];
}
export const calories = (m) => 4 * m.protein + 4 * m.carbs + 9 * m.fat;
export function weekMean(logs, end) {
  const weights = logs.filter(
    (x) => x.date <= end && x.date >= shiftDay(end, -6),
  );
  return weights.length
    ? weights.reduce((a, b) => a + b.weight, 0) / weights.length
    : null;
}
export function calorieReview(logs, meals, p, end) {
  const prior = shiftDay(end, -7),
    start = shiftDay(end, -13);
  const days = Array.from({ length: 14 }, (_, i) => shiftDay(start, i));
  if (days.some((day) => !logs.some((m) => m.date === day))) return "moreData";
  if (
    days.some((day) => {
      const total = meals
        .filter((m) => m.date === day)
        .reduce((a, m) => a + calories(m), 0);
      return Math.abs(total - p.kcal) > p.kcal * 0.1;
    })
  )
    return "adherence";
  const old = weekMean(logs, prior),
    change = (weekMean(logs, end) - old) / old;
  return change < 0
    ? "loss"
    : change < 0.0025
      ? "consider100"
      : change > 0.005
        ? "reviewWaist"
        : "maintain";
}
/** Optional side quests: extra XP, never required. */
export const SIDE_QUESTS = {
  incline45: {
    xp: 60,
    en: "Incline walk 45 min",
    th: "เดินชัน (Incline walk) 45 นาที",
    cut: true,
  },
  run5k: { xp: 50, en: "Run 5 km", th: "วิ่ง 5 กม." },
  steps: { xp: 30, en: "Walk 8,000 steps", th: "เดิน 8,000 ก้าว" },
  cardio: { xp: 30, en: "Easy cardio 20 min", th: "คาร์ดิโอเบา 20 นาที" },
  mobility: { xp: 30, en: "Mobility 10 min", th: "ยืดเหยียด 10 นาที" },
};
/** Main quest rewards: training day 150 XP, recovery day 100 XP. */
export const QUEST_XP = { training: 150, recovery: 100 };
/** Streak of completed scheduled days. Planned rest days neither count nor break it;
 * today only breaks it once it has passed. Day n of a streak earns +10 × (n − 1) XP, max +50. */
export function streak(questDates, week, today) {
  const done = new Set(questDates);
  const bonus = {};
  const sorted = [...done].sort();
  let current = 0;
  if (sorted.length) {
    const day = new Date(sorted[0] + "T12:00:00");
    const end = new Date(today + "T12:00:00");
    for (; day <= end; day.setDate(day.getDate() + 1)) {
      const iso = day.toISOString().slice(0, 10);
      if (week[(day.getDay() + 6) % 7] === "rest" && !done.has(iso)) continue;
      if (done.has(iso)) {
        current += 1;
        bonus[iso] = Math.min(50, 10 * (current - 1));
      } else if (iso < today) current = 0;
    }
  }
  return { current, bonus };
}
export function achievements(days) {
  const xp = days.reduce(
    (a, d) =>
      a +
      (d.done ? (QUEST_XP[d.kind] ?? 100) / (d.partial ? 2 : 1) : 0) +
      (d.bonus ?? 0) +
      (d.side ?? 0) +
      (d.measure ? 25 : 0) +
      (d.protein ? 50 : 0) +
      (d.calorie ? 50 : 0),
    0,
  );
  return { xp, level: 1 + Math.floor(xp / 300) };
}

/** Lifts a player may enter as a self-reported baseline test (kg 1RM, or reps for bodyweight moves). */
export const BASELINE_LIFTS = {
  "bench-press": "kg",
  squat: "kg",
  deadlift: "kg",
  "pull-up": "reps",
};
/** Read-only view of the state with self-reported baseline lifts added as pseudo-sets.
 * A baseline lift counts only while no real working set of that exercise is logged.
 * Use it for rank and stat display only — never for programming or working loads. */
export function withBaseline(state, date) {
  const b = state.baseline;
  if (!b || b.date > date) return state;
  const extra = [];
  for (const [id, value] of Object.entries(b.lifts)) {
    if (!(value > 0)) continue;
    if (
      state.sets.some((s) => s.exercise === id && s.date <= date && !s.warmup)
    )
      continue;
    const reps = BASELINE_LIFTS[id] === "reps";
    extra.push({
      id: "baseline-" + id,
      date: b.date,
      exercise: id,
      load: reps ? 0 : value,
      reps: reps ? value : 1,
      rir: 0,
      technique: true,
      pain: false,
      warmup: false,
      baseline: true,
    });
  }
  return extra.length ? { ...state, sets: [...state.sets, ...extra] } : state;
}

/** Strongest recorded relative single (or estimated single) for one competition lift. */
export function powerliftRecord(state, date, exercise) {
  const weighIns = state.measures
    .filter((m) => m.weight > 0 && m.date <= date)
    .sort((a, b) => b.date.localeCompare(a.date));
  let best = null;
  for (const set of state.sets) {
    if (
      set.exercise !== exercise ||
      set.date > date ||
      set.warmup ||
      set.pain ||
      !set.technique
    )
      continue;
    const max = estimateMax(set.load, set.reps);
    const measured = weighIns.find((m) => m.date <= set.date);
    const weight = measured?.weight ?? state.profile?.weight;
    if (max === null || !(weight > 0)) continue;
    const ratio = max / weight;
    if (!best || ratio > best.ratio)
      best = { ratio, set, weight, measured: Boolean(measured) };
  }
  return best;
}
