// Explicit product heuristics. Each transition needs logged performance and present-day confirmation.
export const phaseNames = [
  ["Reawakening", "หวนคืน"],
  ["Muscle reclamation", "ฟื้นกำลังกล้ามเนื้อ"],
  ["V-taper specialization", "เน้นไหล่และหลัง"],
  ["Limit break", "พัฒนาความแข็งแรง"],
  ["Ascension", "พัฒนาระยะยาว"],
];
export function phaseReview(state, day) {
  const phase = state.phase?.level ?? 0;
  if (phase >= 4) return "final";
  const since = state.phase?.since;
  const sessions = state.quests
    .filter(
      (q) =>
        q.kind === "training" && q.date <= day && (!since || q.date > since),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
  if (sessions.length < 8) return "history";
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
  if (sets.some((s) => s.pain || !s.technique) || sets.length < 16)
    return "technique";
  const lifts = new Map();
  for (const s of sets) {
    if (!lifts.has(s.exercise)) lifts.set(s.exercise, new Map());
    const byDay = lifts.get(s.exercise);
    byDay.set(s.date, Math.max(byDay.get(s.date) || 0, s.load * s.reps));
  }
  const sustained = [...lifts.values()].filter((m) => {
    const days = [...m].sort((a, b) => a[0].localeCompare(b[0]));
    return days.length >= 2 && days.at(-1)[1] >= days[0][1];
  }).length;
  return sustained >= 2 ? "eligible" : "performance";
}
