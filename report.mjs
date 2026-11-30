/** Post-session report (grade, per-exercise progress, volume, PRs, next-time advice).
 * Pure functions: everything is derived from the logged sets, so a report can be
 * rebuilt for any past date without storing it. */
import { itemSetIds, progression } from "./engine.mjs";
import { bodyweightIds } from "./exercises.mjs";

/** Expected weekly gain in estimated 1RM by training age. A rule of thumb, not a
 * measured rate: newer lifters progress faster than experienced ones. */
export const WEEKLY_GAIN = {
  beginner: 0.025,
  intermediate: 0.01,
  experienced: 0.005,
};

/** Heavy free-weight lifts where repeated sets to failure add injury risk and fatigue. */
const FAILURE_RISK = new Set([
  "squat",
  "hack-squat",
  "deadlift",
  "romanian-deadlift",
  "bench-press",
  "overhead-press",
]);
const working = (s) => !s.warmup && s.technique && !s.pain;
/** Epley estimated 1RM; pull-ups and dips add body weight to the logged extra load. */
const e1rm = (s, bodyweight) =>
  ((bodyweightIds.has(s.exercise) ? bodyweight : 0) + s.load) *
  (1 + s.reps / 30);
const volumeOf = (sets, bodyweight) =>
  sets.reduce(
    (a, s) =>
      a + ((bodyweightIds.has(s.exercise) ? bodyweight : 0) + s.load) * s.reps,
    0,
  );
const best = (sets, bodyweight) =>
  sets.reduce(
    (b, s) => {
      const v = e1rm(s, bodyweight);
      return v > b.e1rm ? { load: s.load, reps: s.reps, e1rm: v } : b;
    },
    { load: 0, reps: 0, e1rm: 0 },
  );
const daysBetween = (a, b) =>
  Math.round(
    (Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5,
  );

/**
 * @param {{ date: string, plan: { day: string, items: any[] }, sets: any[], library: any[],
 *   bodyweight: number, level?: string, readiness: any, increment: number, minutes?: number,
 *   deload?: boolean }} o
 */
export function sessionReport(o) {
  const { date, plan, library, bodyweight } = o;
  const gain = WEEKLY_GAIN[o.level ?? "beginner"] ?? WEEKLY_GAIN.beginner;
  const todays = o.sets.filter((s) => s.date === date && working(s));
  const earlier = o.sets.filter((s) => s.date < date && working(s));
  const items = plan.items.map((item) => {
    const ids = itemSetIds(plan, item, library);
    const mine = todays.filter((s) => ids.has(s.exercise));
    // Compare like with like: the exercise actually used most today.
    const used =
      [...ids]
        .map((id) => [id, mine.filter((s) => s.exercise === id).length])
        .sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] ?? item.id;
    const sameToday = mine.filter((s) => s.exercise === used);
    const history = earlier.filter((s) => s.exercise === used);
    const lastDate = history.reduce((d, s) => (s.date > d ? s.date : d), "");
    const prevSets = history.filter((s) => s.date === lastDate);
    const now = best(sameToday, bodyweight);
    const prev = prevSets.length ? best(prevSets, bodyweight) : null;
    const allTime = best(history, bodyweight).e1rm;
    let status = "new",
      change = null,
      expected = null;
    if (prev && now.e1rm) {
      const weeks = Math.min(2, Math.max(0.5, daysBetween(date, lastDate) / 7));
      expected = gain * weeks;
      change = now.e1rm / prev.e1rm - 1;
      status =
        change >= 2 * expected - 1e-9
          ? "fast"
          : change >= expected - 1e-9
            ? "met"
            : change >= -0.02
              ? "held"
              : "down";
    }
    const exercise = library.find((e) => e.id === used);
    const action = exercise
      ? progression(
          sameToday,
          exercise,
          item.count,
          o.readiness,
          o.increment,
          item.rir,
        )
      : "unknown";
    const top = sameToday.at(-1)?.load ?? 0;
    return {
      base: item.base,
      id: used,
      sets: mine.length,
      count: item.count,
      best: now,
      prev,
      change,
      expected,
      status,
      pr: Boolean(history.length && now.e1rm > allTime + 1e-9),
      next: {
        action,
        load: action === "increase" ? top + o.increment : top,
      },
    };
  });
  const planned = plan.items.reduce((a, i) => a + i.count, 0);
  const done = items.reduce((a, i) => a + Math.min(i.count, i.sets), 0);
  const counted = new Set(items.flatMap((i) => [i.id]));
  const volume = Math.round(
    volumeOf(
      todays.filter((s) => counted.has(s.exercise)),
      bodyweight,
    ),
  );
  // Previous session: the latest earlier date that used at least half of today's exercises.
  const prevDate = [
    ...new Set(
      earlier.filter((s) => counted.has(s.exercise)).map((s) => s.date),
    ),
  ]
    .sort()
    .reverse()
    .find(
      (d) =>
        new Set(
          earlier
            .filter((s) => s.date === d && counted.has(s.exercise))
            .map((s) => s.exercise),
        ).size >=
        counted.size / 2,
    );
  const prevVolume = prevDate
    ? Math.round(
        volumeOf(
          earlier.filter((s) => s.date === prevDate && counted.has(s.exercise)),
          bodyweight,
        ),
      )
    : 0;
  const rirSets = todays.filter((s) => Number.isFinite(s.rir));
  const avgRir = rirSets.length
    ? rirSets.reduce((a, s) => a + s.rir, 0) / rirSets.length
    : null;
  const targetRir = plan.items[0]?.rir ?? 3;
  const counts = { up: 0, same: 0, down: 0, new: 0 };
  for (const i of items)
    counts[
      i.status === "fast" || i.status === "met"
        ? "up"
        : i.status === "held"
          ? "same"
          : i.status
    ]++;
  const compared = items.filter((i) => i.status !== "new");
  const complete = planned > 0 && done >= planned;
  const fast = compared.filter((i) => i.status === "fast").length;
  const up = counts.up;
  // Stopping closer to failure than planned is fine for growth (Robinson 2024; Refalo
  // 2023, 2024), so "harder" is not a problem. Flag only sets that were much too easy,
  // or two or more sets taken to failure (RIR 0) on heavy free-weight lifts.
  const failureSets = todays.filter(
    (s) => s.rir === 0 && FAILURE_RISK.has(s.exercise),
  ).length;
  const rir =
    avgRir === null
      ? "on"
      : failureSets >= 2
        ? "failure"
        : avgRir > targetRir + 1.5
          ? "easy"
          : avgRir < targetRir - 1
            ? "harder"
            : "on";
  const rirOk = rir === "on" || rir === "harder";
  // A light week is not graded: lower effort by design says nothing about progress.
  const grade = o.deload
    ? "—"
    : !complete
      ? "C"
      : !compared.length
        ? "A"
        : fast >= compared.length / 2 && counts.down === 0 && rirOk
          ? "S"
          : up >= compared.length / 2 && counts.down <= 1
            ? "A"
            : counts.down > compared.length / 2
              ? "C"
              : "B";
  return {
    date,
    day: plan.day,
    minutes: o.minutes,
    planned,
    done,
    volume,
    prevVolume,
    volumeChange: prevVolume ? volume / prevVolume - 1 : null,
    avgRir,
    targetRir,
    rirOk,
    rir,
    failureSets,
    items,
    counts,
    prs: items.filter((i) => i.pr),
    baseline: !compared.length,
    deload: Boolean(o.deload),
    grade,
  };
}
