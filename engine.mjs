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
  // The upper-body plan (`upperFocusWeek`), built for a V-taper and bigger arms: side
  // delts come second on push days, lats lead the pull days, and the short leg day adds a
  // third weekly dose for side delts, biceps and triceps. If time runs out, abs drop first.
  upperPush: [
    "bench-press",
    "cable-lateral-raise",
    "incline-dumbbell-press",
    "machine-lateral-raise",
    "cable-fly",
    // Pushdowns first: the pull-up and dip preference then replaces them, and the overhead
    // extension, which trains the triceps stretched, always stays.
    "triceps-pushdown",
    "overhead-triceps-extension",
  ],
  upperPull: [
    "lat-pulldown",
    "lat-biased-row",
    "chest-supported-row",
    "single-arm-cable-pulldown",
    "reverse-pec-deck",
    "incline-dumbbell-curl",
    "hammer-curl",
  ],
  legsShort: [
    "deadlift",
    "leg-press",
    "cable-lateral-raise",
    "dumbbell-lateral-raise",
    "cable-curl",
    "triceps-pushdown",
    "incline-dumbbell-curl",
    "overhead-triceps-extension",
    "cable-crunch",
  ],
};
/** Session types of the upper-body plan: two hard sets per lift in every phase, or three
 * in its growth version. */
const HARD_DAYS = new Set(["upperPush", "upperPull", "legsShort"]);
/** Lifts that stay at two sets in the growth version. Curls on pull days: the four pulls
 * already work the biceps, and a third set would pass about 11 half-counted sets in one
 * session (Remmert et al. 2025). The leg lifts and abs are maintenance. */
const STAY_AT_TWO = {
  upperPull: new Set(["incline-dumbbell-curl", "hammer-curl"]),
  legsShort: new Set(["deadlift", "leg-press", "cable-crunch"]),
};
/** Days on two sets before the third set starts (app choice, not a tested ramp). */
export const RAMP_DAYS = 14;
/** True when the growth version's third set applies on a day. `state.upperFocus` holds
 * `since` (when the plan started) and `three` (first day with three sets, or null). */
export const thirdSetOn = (s, d) =>
  Boolean(s?.upperFocus?.three && d >= s.upperFocus.three);
/** Upper-body plan: four upper days (push and pull twice each, one pair on the weekend)
 * and one short leg day that also trains arms. Chosen by the player in Settings, never by
 * a number of gym days. */
export const upperFocusWeek = [
  "rest",
  "upperPush",
  "upperPull",
  "legsShort",
  "recovery",
  "upperPush",
  "upperPull",
];
/** True when the week's lifting days all belong to the upper-body plan, in any order. */
export function isUpperFocus(week) {
  const lifting = (week ?? []).filter((m) => m !== "rest" && m !== "recovery");
  return lifting.length > 0 && lifting.every((m) => HARD_DAYS.has(m));
}
/** The upper-body plan is shown only on a phone that opened it (`upperFocusOpen`), or one
 * already using any of it, so nobody loses the way back. Screens ask this before showing
 * the plan, its day types or its studies. */
export const seesUpperFocus = (s) =>
  Boolean(s?.upperFocusOpen || s?.upperFocus) ||
  Boolean(s?.profile?.week?.some((m) => HARD_DAYS.has(m)));
/** Day types to offer in the weekly schedule. */
export const dayChoices = (s) =>
  [...Object.keys(days), "recovery", "rest"].filter(
    (m) => !HARD_DAYS.has(m) || seesUpperFocus(s),
  );
/** Session types that are lifting days (everything except recovery and rest). */
export const trainingDays = Object.keys(days);
/** Starting week for a number of gym days (Monday first; Sunday stays a rest day).
 * 1–3 days: full body, never two days in a row. 4: the upper/lower split.
 * 5–6: the split plus a focus day; with six days upper and lower body alternate, so no
 * muscle works two days in a row. 7 is capped at 6 so one rest day remains. */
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
      return [
        "upperA",
        "lowerA",
        "focus",
        "lowerB",
        "upperB",
        "lowerA",
        "rest",
      ];
    default:
      return [...schedule];
  }
}
/** Each transformation project reorders the shared split so its focus muscles come first
 * (the first two lifts of a day get the extra set from phase 1) and adds one focus lift.
 * The weekly layout itself stays player-defined in Settings. */
/** The six-day week given out until 25 December 2026: its focus day and Upper B, one day
 * apart, train the same muscles. Players who have it are offered the new order. */
export const isOldSixDays = (week) =>
  week?.join() === "upperA,lowerA,focus,upperB,lowerB,focus,rest";
export const projectPrograms = {
  toji: {
    focus: ["Lats", "Side delts", "ปีกหลัง", "ไหล่ข้าง"],
    fullA: [
      "lat-pulldown",
      "cable-lateral-raise",
      "squat",
      "bench-press",
      "leg-curl",
      "single-arm-cable-pulldown",
      "cable-crunch",
    ],
    fullB: [
      "lat-biased-row",
      "dumbbell-lateral-raise",
      "romanian-deadlift",
      "incline-dumbbell-press",
      "chest-supported-row",
      "leg-extension",
      "cable-curl",
    ],
    fullC: [
      "neutral-grip-pulldown",
      "machine-lateral-raise",
      "leg-press",
      "machine-chest-press",
      "cable-row",
      "reverse-pec-deck",
      "triceps-pushdown",
    ],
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
    fullA: [
      "lat-pulldown",
      "chest-supported-row",
      "squat",
      "bench-press",
      "leg-curl",
      "cable-crunch",
      "cable-lateral-raise",
    ],
    fullB: [
      "chest-supported-row",
      "romanian-deadlift",
      "hanging-leg-raise",
      "incline-dumbbell-press",
      "leg-extension",
      "dumbbell-lateral-raise",
      "cable-curl",
    ],
    fullC: [
      "neutral-grip-pulldown",
      "cable-row",
      "leg-press",
      "machine-chest-press",
      "cable-crunch",
      "reverse-pec-deck",
      "triceps-pushdown",
    ],
    // No core here: it follows Lower B, which trains it. Both lower days carry two core lifts.
    focusDay: [
      "lat-biased-row",
      "cable-row",
      "neutral-grip-pulldown",
      "dumbbell-lateral-raise",
      "rear-delt-cable-fly",
      "cable-curl",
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
    lowerA: [
      "squat",
      "cable-crunch",
      "leg-curl",
      "calf-raise",
      "hanging-leg-raise",
    ],
    lowerB: [
      "romanian-deadlift",
      "hanging-leg-raise",
      "leg-press",
      "leg-extension",
      "cable-crunch",
    ],
  },
  baki: {
    focus: ["Legs", "Arms", "ขา", "แขน"],
    fullA: [
      "squat",
      "leg-curl",
      "bench-press",
      "lat-pulldown",
      "hammer-curl",
      "cable-lateral-raise",
      "cable-crunch",
    ],
    fullB: [
      "romanian-deadlift",
      "leg-extension",
      "incline-dumbbell-press",
      "chest-supported-row",
      "overhead-triceps-extension",
      "cable-curl",
      "dumbbell-lateral-raise",
    ],
    fullC: [
      "leg-press",
      "leg-curl",
      "machine-chest-press",
      "neutral-grip-pulldown",
      "triceps-pushdown",
      "cable-row",
      "reverse-pec-deck",
    ],
    // Arms and shoulders only: it follows Lower B, and the longer lower days carry the legs.
    focusDay: [
      "incline-dumbbell-curl",
      "overhead-triceps-extension",
      "hammer-curl",
      "triceps-pushdown",
      "cable-lateral-raise",
      "rear-delt-cable-fly",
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
    fullA: [
      "bench-press",
      "chest-supported-row",
      "squat",
      "lat-pulldown",
      "leg-curl",
      "cable-lateral-raise",
      "cable-crunch",
    ],
    fullB: [
      "incline-dumbbell-press",
      "chest-supported-row",
      "romanian-deadlift",
      "cable-fly",
      "leg-extension",
      "dumbbell-lateral-raise",
      "cable-curl",
    ],
    fullC: [
      "machine-chest-press",
      "cable-row",
      "leg-press",
      "neutral-grip-pulldown",
      "cable-fly",
      "reverse-pec-deck",
      "triceps-pushdown",
    ],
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
/** The score from which a check-in keeps every planned set. It was 80 until 25 December
 * 2026, which halved the workout after an honest ordinary evening (7 h of sleep, normal
 * energy, a little sore: 73–78). A check-in stores the line it was answered under
 * (`fullFrom`); one without it keeps 80, so a day already done never changes. */
export const FULL_PLAN = 70;
const FIRST_FULL_PLAN = 80;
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
        : score < (r.fullFrom ?? FIRST_FULL_PLAN) || r.decline
          ? "reduce"
          : "ready",
  };
}
/** What each training phase changes in the program (Reawakening → Ascension).
 * prioritySets: the first two lifts of each session get 3 sets instead of 2.
 * vTaper: +1 set for shoulder and back lifts (side and rear delts, lats, upper back);
 *   more weekly sets for a muscle tend to give more growth, with diminishing returns
 *   (Pelland et al. 2026).
 * heavyRange: compound priority lifts use 5–8 reps (heavier loads favour strength,
 *   ACSM 2026).
 * minWeeks: least time in the phase before a review (app choice).
 * RIR is 3 in phase 0 (technique and RIR practice) and 2 afterwards. */
export const phaseRules = [
  { prioritySets: false, vTaper: false, heavyRange: false, minWeeks: 4 },
  { prioritySets: true, vTaper: false, heavyRange: false, minWeeks: 6 },
  { prioritySets: true, vTaper: true, heavyRange: false, minWeeks: 6 },
  { prioritySets: true, vTaper: false, heavyRange: true, minWeeks: 6 },
  { prioritySets: true, vTaper: true, heavyRange: true, minWeeks: 0 },
];
const V_TAPER = new Set(["sideDelts", "rearDelts", "lats", "upperBack"]);
/** The rep range for a plan item: the phase's override, otherwise the exercise's own. */
export const itemRange = (item, exercise) => item?.range ?? exercise.range;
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
  third = false,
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
    const rule = phaseRules[Math.min(Math.max(phase, 0), 4)];
    const vTaper = rule.vTaper && V_TAPER.has(ex.primary);
    // The upper-body plan: two hard sets, or three in the growth version.
    const hard = HARD_DAYS.has(day);
    const planned = hard
      ? third && !STAY_AT_TWO[day]?.has(id)
        ? 3
        : 2
      : Math.min(4, (rule.prioritySets && priority ? 3 : 2) + (vTaper ? 1 : 0));
    // Hard sets end 2 reps short of failure on compounds and 1 short on isolation lifts
    // (1–2 RIR grew muscle about as much as failure, Refalo et al. 2024).
    const reserve = hard
      ? COMPOUND.has(ex.pattern)
        ? 2
        : 1
      : phase === 0
        ? 3
        : 2;
    // Strength phases: the first two lifts of the day, when they are compounds, move to a
    // heavier 5–8 rep range (heavier loads favour strength, ACSM 2026).
    const range =
      rule.heavyRange && priority && COMPOUND.has(ex.pattern)
        ? [5, 8]
        : undefined;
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
      ...(range ? { range } : {}),
      rir: (recovery.mode === "ready" ? reserve : 4) + (deload ? 2 : 0),
    });
  }
  plan.minutes = plan.items.length ? Math.ceil(used / 60) : 0;
  return plan;
}
/** Planned sets of a normal week: per muscle `direct`, `all` (indirect work counts half, as
 * in Pelland et al. 2026) and `peak` (the most half-counted sets in one session), and the
 * estimated `minutes` of each session type. */
export function weekVolume(library, week, third = false, ref = "") {
  const muscles = {};
  const minutes = {};
  for (let i = 0; i < 7; i++) {
    // 2026-12-28 is a Monday.
    const plan = session(
      shiftDay("2026-12-28", i),
      180,
      { mode: "ready" },
      library,
      week,
      {},
      1,
      ref,
      false,
      third,
    );
    if (!plan.items.length) continue;
    minutes[plan.day] = plan.minutes;
    const today = {};
    for (const { id, count } of plan.items) {
      const e = library.find((x) => x.id === id);
      for (const m of [e.primary, ...e.secondary]) {
        muscles[m] ??= { direct: 0, all: 0, peak: 0 };
        const v = muscles[m];
        const n = m === e.primary ? count : count / 2;
        if (m === e.primary) v.direct += count;
        v.all += n;
        today[m] = (today[m] ?? 0) + n;
        v.peak = Math.max(v.peak, today[m]);
      }
    }
  }
  return { muscles, minutes };
}
/** Exercises that can stand in for a plan item today: the ones session() accepts. One that
 * is already part of the day's program, or in use by another item, would be ignored. */
export function swapChoices(plan, item, library, ref = "") {
  const base = library.find((e) => e.id === item.base);
  const program = programDays(ref)[plan.day] ?? [];
  return [item.base, ...(base?.substitutions ?? [])]
    .map((id) => library.find((e) => e.id === id))
    .filter(
      (x) =>
        x?.unit === "reps" &&
        (x.id === item.base || !program.includes(x.id)) &&
        !plan.items.some((o) => o !== item && o.id === x.id),
    );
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
 * training since the first session, the last light week or the last week without training
 * (a break is rest too). Quiet during a light week, within 7 days after one ends, for 7
 * days after the player skips a suggestion, and when coming back from a break.
 * @param {{ date: string, quests: any[], grades: string[], lowReadiness: number,
 *   last?: { start: string, end: string }, skipped?: string }} o */
export function deloadSignal(o) {
  if (o.last && dayGap(o.date, o.last.end) < 7) return null;
  if (o.skipped && dayGap(o.date, o.skipped) < 7) return null;
  const trained = [
    ...new Set(
      o.quests
        .filter((q) => q.kind === "training" && q.date <= o.date)
        .map((q) => q.date),
    ),
  ].sort();
  // Seven days or more without a session.
  const back = trained.length > 0 && dayGap(o.date, trained.at(-1)) > 7;
  const g = o.grades.filter((x) => GRADE_RANK[x]).slice(-3);
  if (
    !back &&
    g.length === 3 &&
    GRADE_RANK[g[2]] < GRADE_RANK[g[1]] &&
    GRADE_RANK[g[1]] < GRADE_RANK[g[0]]
  )
    return "grades";
  if (o.lowReadiness >= 3) return "readiness";
  let since = trained[0];
  trained.forEach((d, i) => {
    if (i && dayGap(d, trained[i - 1]) > 7) since = d;
  });
  if (o.last && o.last.end > since) since = o.last.end;
  if (
    !back &&
    since &&
    trained.some((d) => d > since) &&
    dayGap(o.date, since) >= 56
  )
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
/** Two decimals at most: 27.8 + 2.5 must read 30.3, not 30.299999999999997. */
const cents = (kg) => Math.round(kg * 100) / 100;
/** Warm-up sets before the first working set (Ribeiro et al. 2020: 40 % and 80 % of the
 * training load). Compounds: 40 % × 6, then 80 % × 3 (fewer reps than the study so the
 * warm-up does not tire the working sets). Isolation: one set at 50 % × 8. Loads are
 * rounded to the player's increment; steps that round to zero or to the working load
 * are dropped. No working load yet → no numbers. */
export function warmupSets(workLoad, exercise, increment = 2.5) {
  if (!(workLoad > 0) || !exercise) return [];
  const step = increment > 0 ? increment : 2.5;
  const round = (x) => cents(Math.round(x / step) * step);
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
  // Every working set short of the rep range at (or closer to failure than) the prescribed
  // reserve: the load is too heavy for the prescription. Not judged on light days (low
  // readiness or a light week prescribe RIR 4+, so fewer reps are expected), nor for
  // bodyweight moves with no added load.
  if (
    targetRir <= 3 &&
    work.every(
      (s) =>
        s.load > 0 && s.reps < exercise.range[0] && (s.rir ?? 0) <= targetRir,
    )
  )
    return "decrease";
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
/** Load step for one exercise (kg). Recommendations put load increases at about 2–10 %
 * (ACSM 2009), so the largest step the equipment usually allows that stays within 10 % of
 * the current load is used; when even the smallest step is larger (light isolation lifts),
 * the smallest one. Barbell and plate-loaded lifts use the player's increment; dumbbells
 * usually go up 2 kg, or 1 kg at the light end; cable stacks and machines 2.5 kg, or
 * 1.25 kg with an add-on plate. Engineering defaults, not measured for any one gym. */
export function loadStep(exercise, load, increment = 2.5) {
  const inc = numberIn(increment, 0.01, 20) ? increment : 2.5;
  const kind = exercise?.equipment ?? "";
  const steps = /barbell|smith|rack|plates/i.test(kind)
    ? [inc]
    : /dumbbell/i.test(kind)
      ? [2, 1]
      : [...new Set([inc, 2.5, 1.25])].sort((a, b) => b - a);
  return steps.find((x) => x <= 0.1 * load) ?? steps.at(-1);
}
/** Strength holds for about three weeks without training and is lost faster after that
 * (McMaster et al. 2013), so a load from longer ago is a record, not today's target. */
export const loadIsStale = (daysAway) => daysAway > 21;
/** Load for the next session from the last session's working sets and the verdict. */
export function nextLoad(sets, exercise, action, increment = 2.5) {
  const top = sets.filter((s) => !s.warmup).at(-1)?.load ?? 0;
  if (action === "increase")
    return cents(top + loadStep(exercise, top, increment));
  if (action === "decrease")
    return cents(Math.max(0, top - loadStep(exercise, top, increment)));
  return top;
}
/** What the set form on the workout card starts with. `own`: today's sets of this exercise,
 * oldest first; `last`: the sets of its last session; `advised`: the load that session leads
 * to (undefined after a long break, after pain, or when there is none). A weight is only
 * offered when the player lifted it before; a bodyweight move starts with nothing added.
 * Reps and reserve are never guessed: open for the first set, then the last set's.
 * `stepFrom` is where − and + begin while the reps are open, and `same` is what one tap on
 * "same as last set" saves (null when there is nothing whole to repeat). */
export function setStart({
  own,
  advised = undefined,
  last = [],
  range,
  bodyweight = false,
}) {
  const before = own.at(-1);
  return {
    load: before?.load ?? advised ?? (bodyweight && !last.length ? 0 : null),
    reps: before?.reps ?? null,
    rir: before?.rir ?? null,
    stepFrom:
      before?.reps ?? (last[own.length] ?? last.at(-1))?.reps ?? range[0],
    same:
      before && !before.pain && Number.isFinite(before.rir)
        ? { load: before.load, reps: before.reps, rir: before.rir }
        : null,
  };
}
/** − (way -1) and + (way 1) on a weight: one step of the exercise's own equipment. */
export const stepLoad = (load, way, exercise, increment = 2.5) =>
  cents(
    Math.min(
      1000,
      Math.max(0, load + way * loadStep(exercise, load, increment)),
    ),
  );
/** − and + on the reps: one at a time, or five seconds of a hold. */
export const stepReps = (reps, way, exercise) =>
  Math.min(
    100,
    Math.max(
      1,
      Math.round(reps) + way * (exercise?.unit === "seconds" ? 5 : 1),
    ),
  );
/** Reps left are picked as 0 1 2 3 or 4+. "4 or more" is the plan's own number when it asks
 * for more than 4 (light days), so an easy day does not read as harder than planned. */
export const rirPicked = (choice, target = 3) =>
  choice < 4 ? choice : Math.max(4, target);
/** The choice that stands for a recorded reserve (records hold 0 to 10), or null. */
export const rirShown = (rir) =>
  Number.isFinite(rir) ? Math.min(4, Math.round(rir)) : null;
/** Reps to look for a first weight with: the middle of the range, in fives when it is high. */
export const firstLoadReps = (range) => {
  const middle = (range[0] + range[1]) / 2;
  return middle < 15 ? Math.round(middle) : Math.round(middle / 5) * 5;
};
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
/** For strength scores and records. The formula is only used up to 10 reps, so a longer set
 * counts as its 10-rep value: a floor that keeps the lift on the board, not a guess. */
export const estimateStrength = (load, reps) =>
  estimateMax(load, Math.min(reps, 10));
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
  // A fat-loss target is low in carbs by design; warning about it there only confuses.
  if (goal !== "cut" && carbs / weight < 3) warnings.push("carbs-low");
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
    goal === "cut" && weight > healthyFloor(height)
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
/** The app never plans below this many kcal a day: under it, food has to be planned with a doctor
 * or dietitian. */
export const MIN_KCAL = 1200;
/** Lowest goal weight the app sets a fat-loss plan for: BMI 18.5, the bottom of the WHO
 * normal range for adults. */
export const healthyFloor = (height) =>
  Math.ceil(18.5 * (height / 100) ** 2 * 10) / 10;
/** Is a fat-loss plan reasonable? "under": already at or below the floor for this height;
 * "low": the goal weight is below it; "" when fine. */
export function cutProblem(weight, target, height) {
  const floor = healthyFloor(height);
  return weight <= floor ? "under" : target < floor ? "low" : "";
}
/** A starting goal weight for the chosen direction, until the player types one. */
export function suggestTarget(weight, height, goal) {
  const half = (x) => Math.round(x * 2) / 2;
  return goal === "cut"
    ? Math.max(half(weight * 0.93), Math.min(weight, healthyFloor(height)))
    : goal === "gain"
      ? half(weight * 1.06)
      : weight;
}
/** Recommended intake band for the goal around the estimated daily burn (rounded to 50). */
export function intakeRange(burn, goal, level = "beginner") {
  const r = (x) => Math.round(x / 50) * 50;
  const surplus = (LEVEL[level] ?? LEVEL.beginner).surplus;
  return goal === "cut"
    ? [Math.max(MIN_KCAL, r(burn - 500)), Math.max(MIN_KCAL, r(burn - 300))]
    : goal === "gain"
      ? [r(burn + surplus - 100), r(burn + surplus + 100)]
      : [r(burn - 100), r(burn + 100)];
}
/** Energy of a meal: the calories the player typed, otherwise 4/4/9 from its grams. Everything
 * that counts calories asks here. */
export const calories = (m) =>
  m.kcal ?? 4 * m.protein + 4 * m.carbs + 9 * m.fat;
/** Meals to offer again: every name once, with the numbers it had last time. The most used of
 * the four weeks before `today` come first, then the latest. Today's own meals do not change
 * the order, so the list keeps still while an evening's meals are logged. */
export function usualMeals(meals, today, max = 6) {
  const from = shiftDay(today, -28);
  const found = new Map();
  for (const meal of meals) {
    if (meal.date > today) continue;
    const name = meal.name.trim().replace(/\s+/g, " ").toLowerCase();
    const seen = found.get(name) ?? { uses: 0, meal };
    if (meal.date >= from && meal.date < today) seen.uses += 1;
    if (meal.date >= seen.meal.date) seen.meal = meal;
    found.set(name, seen);
  }
  return [...found.values()]
    .sort((a, b) => b.uses - a.uses || b.meal.date.localeCompare(a.meal.date))
    .slice(0, max)
    .map((x) => x.meal);
}
export function weekMean(logs, end) {
  const weights = logs.filter(
    (x) => x.date <= end && x.date >= shiftDay(end, -6),
  );
  return weights.length
    ? weights.reduce((a, b) => a + b.weight, 0) / weights.length
    : null;
}
/** The 14 days before `today`, as the calorie check reads them (today is not over yet).
 * `weighed` and `logged` count the days with a weigh-in and with food; `enough` allows a few
 * gaps: 4 weigh-ins in each of the two weeks and food on 10 days. `intake` is the average of
 * the days with food, `steady` the number of days on today's calorie target, `weekly` the
 * change of the average weight per 7 days as a share of it, whichever days were weighed. */
export function reviewDays(logs, meals, p, today, oldTargets = []) {
  const days = Array.from({ length: 14 }, (_, i) => shiftDay(today, i - 14));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const week = (first) => {
    const seen = logs
      .map((m) => ({ at: days.indexOf(m.date), weight: m.weight }))
      .filter((m) => m.at >= first && m.at < first + 7);
    return {
      n: seen.length,
      at: mean(seen.map((m) => m.at)),
      weight: mean(seen.map((m) => m.weight)),
    };
  };
  const [before, last] = [week(0), week(7)];
  const eaten = days
    .map((d) => meals.filter((m) => m.date === d).map(calories))
    .filter((day) => day.length)
    .map((day) => day.reduce((a, b) => a + b, 0));
  return {
    weighed: before.n + last.n,
    logged: eaten.length,
    enough: before.n >= 4 && last.n >= 4 && eaten.length >= 10,
    intake: Math.round(mean(eaten)),
    steady: days.filter(
      (d) => (oldTargets.find((x) => x.to >= d) ?? p).kcal === p.kcal,
    ).length,
    weekly:
      ((last.weight - before.weight) / before.weight) *
      (7 / (last.at - before.at)),
    weight: before.weight,
  };
}
/** What the two weeks before today say about the calorie target, for the goal the player
 * chose. A target is judged after 14 days of its own, and only when the days with food come
 * within 10 % of it on average. The cut-offs are app rules: losing fat 0.25–1 % a week,
 * holding within 0.5 %, gaining from 0.25 % (less when the pace planned for the player's
 * training age is slower) to 0.5 %. "loss" is weight going down while the goal is to gain. */
export function calorieReview(logs, meals, p, today, oldTargets = []) {
  const seen = reviewDays(logs, meals, p, today, oldTargets);
  if (!seen.enough) return "moreData";
  if (seen.steady < 14) return "newTarget";
  if (Math.abs(seen.intake - p.kcal) > p.kcal * 0.1) return "adherence";
  const change = seen.weekly;
  if (p.goal === "cut")
    return change < -0.01
      ? "cutFast"
      : change < -0.0025
        ? "maintain"
        : p.kcal - 100 < MIN_KCAL
          ? "cutFloor"
          : "cutStalled";
  if (p.goal === "keep")
    return change < -0.005
      ? "keepDown"
      : change > 0.005
        ? "keepUp"
        : "maintain";
  const planned = (LEVEL[p.level] ?? LEVEL.beginner).gain / seen.weight;
  return change < 0
    ? "loss"
    : change < Math.min(0.0025, 0.7 * planned)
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
/** Streak of days on plan, from the first quest on. A day with a quest counts. A planned
 * rest or recovery day counts once it has passed, without opening the app: resting is part
 * of the plan. A planned training day that passes without a quest uses that week's shield
 * (one per Monday–Sunday week; the day neither counts nor breaks the streak); a second one
 * in the same week breaks it. Today never breaks it. A day made up through a this-week plan
 * change becomes a rest day, so making up a session gives the shield back. Day n of a
 * streak earns +10 × (n − 1) XP on quest days, max +50. App rules, not science.
 * `week` is the 7-mode array, or a function (isoDate, mondayIndex) => mode when the plan
 * differs by week (a this-week-only change).
 * @returns {{ current: number, bonus: Record<string, number>, shielded: string[] }} */
export function streak(questDates, week, today) {
  const modeOn = typeof week === "function" ? week : (_iso, i) => week[i];
  const done = new Set(questDates);
  /** @type {Record<string, number>} */
  const bonus = {};
  /** @type {string[]} */
  const shielded = [];
  const sorted = [...done].sort();
  let current = 0;
  if (sorted.length) {
    const day = new Date(sorted[0] + "T12:00:00");
    const end = new Date(today + "T12:00:00");
    let monday = "";
    let shieldFree = true;
    for (; day <= end; day.setDate(day.getDate() + 1)) {
      const iso = isoDay(day);
      const i = (day.getDay() + 6) % 7;
      if (i === 0 || !monday) {
        monday = isoDay(new Date(day.getTime() - i * 864e5));
        shieldFree = true;
      }
      if (done.has(iso)) {
        current += 1;
        bonus[iso] = Math.min(50, 10 * (current - 1));
      } else if (iso >= today) continue;
      else if (!isTraining(modeOn(iso, i) ?? "rest")) current += 1;
      else if (shieldFree) {
        shieldFree = false;
        shielded.push(iso);
      } else current = 0;
    }
  }
  return { current, bonus, shielded };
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
    const max = estimateStrength(set.load, set.reps);
    const measured = weighIns.find((m) => m.date <= set.date);
    const weight = measured?.weight ?? state.profile?.weight;
    if (max === null || !(weight > 0)) continue;
    const ratio = max / weight;
    if (!best || ratio > best.ratio)
      best = { ratio, set, weight, measured: Boolean(measured) };
  }
  return best;
}

/** Body regions a session trains, for spacing sessions about 48 h apart. An ordinary upper
 * day trains both push and pull muscles; the upper-body plan splits them. */
export const regionOf = (m) =>
  m === "upperPush"
    ? ["push"]
    : m === "upperPull"
      ? ["pull"]
      : m.startsWith("upper") || m === "focus"
        ? ["push", "pull"]
        : m.startsWith("lower") || m === "legsShort"
          ? ["lower"]
          : m.startsWith("full")
            ? ["push", "pull", "lower"]
            : [];
const isTraining = (m) => regionOf(m).length > 0;
/** True when two sessions on consecutive days train the same region. */
export function backToBack(a, b) {
  const r = regionOf(b);
  return regionOf(a).some((x) => r.includes(x));
}
export const isTrainingMode = isTraining;
/**
 * Re-plan the rest of this week after missed sessions (this week only).
 *
 * The goal is weekly volume per muscle, the main driver of growth (Pelland et al. 2026),
 * without putting the same muscles on consecutive days (about 48 h apart; training close to
 * failure can slow recovery for 24–48 h, Morán-Navarro et al. 2017) or making a fourth
 * training day in a row. Sunday is also checked against next Monday. Engineering rules.
 *
 * Missed sessions are ranked first: the region with fewer sessions done this week comes
 * first, then the most recently missed. The sessions still planned from today follow in
 * their order. Every placement of these sessions on the days left is tried, and the plan
 * kept is, in order: the most sessions placed; the higher-ranked ones kept when some must
 * be dropped; the first missed session as early as possible (today when it fits); planned
 * sessions left on their own day; the A/B order kept; then the earliest days. A session
 * that fits nowhere is dropped for this week rather than squeezed in: one short gap does
 * not cost muscle (Coleman et al. 2024), and the next week starts from the normal plan.
 *
 * @param {string[]} week  7 modes, Monday first
 * @param {number} today  index of today (0 = Monday)
 * @param {number[]} missed  indexes before today whose session was not done
 * @param {{ next?: string[], pin?: number, blocked?: number[], lead?: number }} [opt]
 *   next: next week's plan; pin: day (≥ today) that must take the first missed session,
 *   even against the spacing rules; blocked: days that take no session (today when the
 *   check-in says rest, or when the player picked a later day); lead: a missed day whose
 *   session ranks first (today's session when the player postpones it).
 * A missed session that is placed leaves a rest day behind; one that is dropped keeps its
 * day as a missed training day.
 * @returns {{ week: string[], dropped: string[], first: string | null, day: number | null }}
 *   `first` is the top-ranked missed session and `day` where it went (null when dropped).
 */
export function shiftWeek(week, today, missed, opt = {}) {
  const { next, pin, blocked = [], lead } = opt;
  const base = [...week];
  for (const i of missed) base[i] = "rest";
  const doneCount = { push: 0, pull: 0, lower: 0 };
  for (let i = 0; i < today; i++)
    if (!missed.includes(i)) for (const r of regionOf(week[i])) doneCount[r]++;
  const need = (m) => Math.min(...regionOf(m).map((r) => doneCount[r]));
  const ranked = missed
    .filter((i) => isTraining(week[i]))
    .sort(
      (a, b) =>
        (b === lead ? 1 : 0) - (a === lead ? 1 : 0) ||
        need(week[a]) - need(week[b]) ||
        b - a,
    );
  /** @type {{ mode: string, home: number, from?: number }[]} */
  const queue = [
    ...ranked.map((i) => ({ mode: week[i], home: -1, from: i })),
    ...week
      .map((mode, i) => ({ mode, home: i }))
      .filter((s, i) => i >= today && isTraining(s.mode)),
  ];
  const pinned = pin !== undefined && ranked.length ? pin : -1;
  const out = [...base];
  for (let i = today; i < 7; i++)
    out[i] = isTraining(week[i]) ? "rest" : week[i];
  const offOf = out.slice();
  const maxRun = maxRunOf(week);
  // A session left on its own day may keep a pairing the player's own plan already has
  // (5–6 day plans put sessions back to back); a moved session must respect the spacing.
  const fits = (i, k) => {
    const { mode, home } = queue[k];
    const own = home === i;
    if (
      i > 0 &&
      backToBack(out[i - 1], mode) &&
      !(own && out[i - 1] === week[i - 1])
    )
      return false;
    let run = 1;
    for (let j = i - 1; j >= 0 && isTraining(out[j]); j--) run++;
    if (run > maxRun) return false;
    return !(i === 6 && next && !own && backToBack(mode, next[0]));
  };
  /** @type {number[]} */
  const at = queue.map(() => -1);
  let best = null;
  let bestScore = null;
  const score = () => {
    const placed = at.filter((d) => d >= 0).length;
    const keep = at.map((d) => (d >= 0 ? 1 : 0));
    const first = queue.length && at[0] >= 0 ? -at[0] : -99;
    const home = queue.filter((s, k) => s.home >= 0 && at[k] === s.home).length;
    let order = 0;
    for (let a = 0; a < queue.length; a++)
      for (let b = a + 1; b < queue.length; b++)
        if (at[a] >= 0 && at[b] >= 0 && at[a] < at[b]) order++;
    const early = -at.reduce((sum, d) => sum + (d >= 0 ? d : 0), 0);
    return [placed, ...keep, first, home, order, early];
  };
  const better = (a, b) => {
    for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] > b[k];
    return false;
  };
  const walk = (i) => {
    if (i > 6) {
      const s = score();
      if (!bestScore || better(s, bestScore)) [best, bestScore] = [[...at], s];
      return;
    }
    if (i === pinned) {
      at[0] = i;
      out[i] = queue[0].mode;
      walk(i + 1);
      out[i] = offOf[i];
      at[0] = -1;
      return;
    }
    if (!blocked.includes(i))
      for (let k = 0; k < queue.length; k++) {
        if (at[k] >= 0 || (k === 0 && pinned >= 0) || !fits(i, k)) continue;
        at[k] = i;
        out[i] = queue[k].mode;
        walk(i + 1);
        out[i] = offOf[i];
        at[k] = -1;
      }
    walk(i + 1);
  };
  walk(today);
  const plan = [...offOf];
  const chosen = best ?? at;
  chosen.forEach((d, k) => {
    if (d >= 0) plan[d] = queue[k].mode;
    // A missed session that finds no day stays a missed day (it uses the streak shield),
    // so letting sessions go never turns into free rest days.
    else if (queue[k].from !== undefined) plan[queue[k].from] = queue[k].mode;
  });
  return {
    week: plan,
    dropped: queue.filter((_, k) => chosen[k] < 0).map((s) => s.mode),
    first: ranked.length ? week[ranked[0]] : null,
    day: ranked.length && chosen[0] >= 0 ? chosen[0] : null,
  };
}
/** Longest run of training days the player's plan allows: their own plan's longest run,
 * and at least 3. */
function maxRunOf(week) {
  let run = 0;
  let most = 3;
  for (const m of week) {
    run = isTraining(m) ? run + 1 : 0;
    most = Math.max(most, run);
  }
  return most;
}
/** Spacing problems that a changed week adds from day `from` on, compared with the
 * player's own plan `original`: the same region on consecutive days (Sunday is checked
 * against next Monday) and a training run longer than the plan allows. */
export function weekWarnings(
  plan,
  from = 0,
  next,
  original = plan,
  missed = [],
) {
  // Missed days are not trained, whatever the plan still says about them.
  plan = plan.map((m, i) => (missed.includes(i) ? "rest" : m));
  const close = [];
  const same = (i) => plan[i] === original[i];
  for (let i = Math.max(1, from); i < 7; i++)
    if (backToBack(plan[i - 1], plan[i]) && !(same(i - 1) && same(i)))
      close.push(i);
  if (next && backToBack(plan[6], next[0]) && !same(6)) close.push(7);
  const limit = maxRunOf(original);
  let run = 0;
  let long = false;
  for (let i = 0; i < 7; i++) {
    run = isTraining(plan[i]) ? run + 1 : 0;
    if (run > limit && i >= from) long = true;
  }
  return { close, long };
}
/**
 * The missed-quest card. `missed` are this week's planned sessions before today that were
 * not trained. Returns null when there is nothing to make up. Otherwise:
 * - "ready": the first missed session fits today;
 * - "later": it fits on a later day (`day`), with `why` it cannot be today: "recover" (the
 *   same muscles trained yesterday), "run" (a fourth training day in a row), "next" (Sunday
 *   before next week's session for the same muscles), "blocked" (today's check-in) or "fit"
 *   (today would push out more sessions);
 * - "full": no day is left for it this week.
 * `plan` applies the suggestion. `anyway` puts the session today regardless, with its
 * spacing `warnings`.
 * @param {string[]} week
 * @param {number} today
 * @param {number[]} missed
 * @param {{ next?: string[], blocked?: number[] }} [opt]
 */
export function missedQuest(week, today, missed, opt = {}) {
  if (!missed.some((i) => isTraining(week[i]))) return null;
  const plan = shiftWeek(week, today, missed, opt);
  const session = plan.first;
  const status =
    plan.day === today ? "ready" : plan.day === null ? "full" : "later";
  const base = [...week];
  for (const i of missed) base[i] = "rest";
  let run = 1;
  for (let k = today - 1; k >= 0 && isTraining(base[k]); k--) run++;
  const why =
    status === "ready"
      ? null
      : (opt.blocked ?? []).includes(today)
        ? "blocked"
        : today > 0 && backToBack(base[today - 1], session)
          ? "recover"
          : run > maxRunOf(week)
            ? "run"
            : today === 6 && opt.next && backToBack(session, opt.next[0])
              ? "next"
              : "fit";
  const anyway =
    status === "ready"
      ? plan
      : shiftWeek(week, today, missed, { ...opt, pin: today, blocked: [] });
  return {
    status,
    session,
    day: plan.day,
    why,
    plan,
    anyway,
    warnings: weekWarnings(anyway.week, today, opt.next, week, missed),
  };
}
/**
 * "Not today": move today's session to a later day this week, re-planning from tomorrow
 * with the same rules as a missed session (today is treated as missed, and ranks first).
 * Returns the suggested plan (`day` null when no day keeps the spacing: let it go), and one
 * option per later day with its plan and spacing warnings.
 * @param {string[]} week
 * @param {number} today
 * @param {number[]} missed  earlier missed days still open
 * @param {{ next?: string[] }} [opt]
 */
export function postponeToday(week, today, missed, opt = {}) {
  if (!isTraining(week[today])) return null;
  const all = [...missed.filter((i) => i < today), today];
  const plan = shiftWeek(week, today + 1, all, { ...opt, lead: today });
  const options = [];
  for (let j = today + 1; j < 7; j++) {
    const option = shiftWeek(week, today + 1, all, {
      ...opt,
      lead: today,
      pin: j,
    });
    options.push({
      day: j,
      plan: option,
      warnings: weekWarnings(option.week, today + 1, opt.next, week, all),
    });
  }
  return { session: week[today], day: plan.day, plan, options };
}
/** Swap two days of this week. Returns the new week and whether it puts two sessions for
 * the same region on consecutive days (a warning, not a block). */
export function swapDays(week, a, b) {
  const out = [...week];
  [out[a], out[b]] = [out[b], out[a]];
  const close = out.some((m, i) => i > 0 && backToBack(out[i - 1], m));
  return { week: out, close };
}
/** A rest day for someone who has not trained yet: this week's plan with a session moved to
 * today. The week's sessions are tried in order; the first one that does not train
 * tomorrow's muscles is taken (on Sunday tomorrow is next Monday), and when every one does,
 * the first of the week with `close` set. Null on a training day or without sessions.
 * @param {string[]} week @param {number} today 0 = Monday @param {string[]} [next] */
export function firstDayToday(week, today, next = week) {
  if (isTraining(week[today])) return null;
  const plans = week.flatMap((mode, i) => {
    if (!isTraining(mode)) return [];
    const moved = swapDays(week, today, i).week;
    const tomorrow = today === 6 ? next[0] : moved[today + 1];
    return [{ session: mode, week: moved, close: backToBack(mode, tomorrow) }];
  });
  return plans.find((p) => !p.close) ?? plans[0] ?? null;
}
