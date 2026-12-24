// Explicit product heuristics. Each transition needs logged performance and present-day confirmation.
import { phaseRules } from "./engine.mjs";
import { exercises } from "./exercises.mjs";
const COMPOUND_IDS = new Set(
  exercises
    .filter((e) =>
      [
        "Chest press",
        "Vertical press",
        "Vertical pull",
        "Horizontal pull",
        "Squat",
        "Knee and hip extension",
        "Hip hinge",
      ].includes(e.pattern),
    )
    .map((e) => e.id),
);
export const phaseNames = [
  ["Reawakening", "หวนคืน"],
  ["Muscle reclamation", "ฟื้นกำลังกล้ามเนื้อ"],
  ["V-taper specialization", "เน้นไหล่และหลัง"],
  ["Limit break", "พัฒนาความแข็งแรง"],
  ["Ascension", "พัฒนาระยะยาว"],
];
/** Least gain in estimated 1RM (first to last session of the phase) on at least two
 * compound lifts before the next phase. Novice and returning lifters commonly gain this
 * within a few weeks; an engineering threshold, not a clinical one. */
export const PHASE_GAIN = 0.05;
const DAY = 864e5;
const gap = (a, b) =>
  Math.round(
    (Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / DAY,
  );
/** Days left before a phase review is possible (0 when enough time has passed). */
export function phaseDaysLeft(state, day) {
  const level = state.phase?.level ?? 0;
  const start =
    state.phase?.since ??
    state.quests
      .filter((q) => q.kind === "training" && q.date <= day)
      .map((q) => q.date)
      .sort()[0];
  if (!start) return phaseRules[level].minWeeks * 7;
  return Math.max(0, phaseRules[level].minWeeks * 7 - gap(day, start));
}
/** Phase change needs: enough time in the phase (phaseRules.minWeeks), 8+ sessions,
 * a good check-in today, no pain or technique flags in the last eight sessions (an old
 * flag must not lock the phase for good), and a real strength gain: estimated
 * 1RM up by PHASE_GAIN or more on at least two compound lifts. Returns "final",
 * "history", "time", "recovery", "technique", "performance" or "eligible". */
export function phaseReview(state, day) {
  const phase = state.phase?.level ?? 0;
  if (phase >= 4) return "final";
  const since = state.phase?.since;
  const sessions = state.quests
    .filter(
      (q) =>
        q.kind === "training" && q.date <= day && (!since || q.date > since),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  if (sessions.length < 8) return "history";
  if (phaseDaysLeft(state, day) > 0) return "time";
  const first = sessions.at(-1).date;
  const check = state.recovery.find((r) => r.date === day);
  if (
    !check ||
    check.warning ||
    check.pain ||
    check.decline ||
    check.energy < 6 ||
    check.soreness > 5
  )
    return "recovery";
  const sets = state.sets.filter(
    (s) => s.date >= first && s.date <= day && !s.warmup,
  );
  const recent = sessions[7].date;
  if (
    sets.some((s) => s.date >= recent && (s.pain || !s.technique)) ||
    sets.length < 16
  )
    return "technique";
  const lifts = new Map();
  for (const s of sets) {
    if (!(s.load > 0) || !COMPOUND_IDS.has(s.exercise)) continue;
    if (s.pain || !s.technique) continue;
    if (!lifts.has(s.exercise)) lifts.set(s.exercise, new Map());
    const byDay = lifts.get(s.exercise);
    const e1rm = s.load * (1 + s.reps / 30);
    byDay.set(s.date, Math.max(byDay.get(s.date) || 0, e1rm));
  }
  const gained = [...lifts.values()].filter((m) => {
    const days = [...m].sort((a, b) => a[0].localeCompare(b[0]));
    return days.length >= 2 && days.at(-1)[1] >= days[0][1] * (1 + PHASE_GAIN);
  }).length;
  return gained >= 2 ? "eligible" : "performance";
}
