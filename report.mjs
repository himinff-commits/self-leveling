/** Post-session report (grade, per-exercise progress, volume, PRs, next-time advice).
 * Pure functions: everything is derived from the logged sets, so a report can be
 * rebuilt for any past date without storing it. */
import { itemSetIds, progression, nextLoad } from "./engine.mjs";
import { bodyweightIds } from "./exercises.mjs";

/** Expected weekly gain in estimated 1RM by training age. A rule of thumb, not a
 * measured rate: newer lifters progress faster than experienced ones. */
export const WEEKLY_GAIN = {
  beginner: 0.025,
  intermediate: 0.01,
  advanced: 0.005,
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
 *   deload?: boolean, reduced?: boolean, skip?: (date: string) => boolean }} o
 *   deload: a light week; reduced: fewer sets because of that day's check-in (neither is
 *   graded); skip: earlier dates that were easier on purpose and are no yardstick.
 */
export function sessionReport(o) {
  const { date, plan, library, bodyweight } = o;
  const gain = WEEKLY_GAIN[o.level ?? "beginner"] ?? WEEKLY_GAIN.beginner;
  const todays = o.sets.filter((s) => s.date === date && working(s));
  const past = o.sets.filter((s) => s.date < date && working(s));
  const normal = o.skip ? past.filter((s) => !o.skip?.(s.date)) : past;
  /** @type {Set<string>} */
  const inPlan = new Set();
  const items = plan.items.map((item) => {
    const ids = itemSetIds(plan, item, library);
    const mine = todays.filter((s) => ids.has(s.exercise));
    // Compare like with like: the exercise actually used most today.
    const used =
      [...ids]
        .map((id) => [id, mine.filter((s) => s.exercise === id).length])
        .sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] ?? item.id;
    for (const id of ids) inPlan.add(id);
    const sameToday = mine.filter((s) => s.exercise === used);
    const all = past.filter((s) => s.exercise === used);
    const usual = normal.filter((s) => s.exercise === used);
    const history = usual.length ? usual : all;
    const lastDate = history.reduce((d, s) => (s.date > d ? s.date : d), "");
    const prevSets = history.filter((s) => s.date === lastDate);
    const now = best(sameToday, bodyweight);
    const prev = prevSets.length ? best(prevSets, bodyweight) : null;
    const allTime = best(all, bodyweight).e1rm;
    let status = mine.length ? "new" : "skipped",
      change = null,
      expected = null;
    if (prev?.e1rm && now.e1rm) {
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
    const own = library.find((e) => e.id === used);
    // Progress is judged against the phase's rep range when the plan sets one.
    const exercise = own && item.range ? { ...own, range: item.range } : own;
    // The advice looks at every working set, flagged ones too: pain or poor technique
    // must not read as "keep going".
    const tried = o.sets.filter(
      (s) => s.date === date && s.exercise === used && !s.warmup,
    );
    const action = exercise
      ? progression(
          tried,
          exercise,
          item.count,
          o.readiness,
          o.increment,
          item.rir,
        )
      : "unknown";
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
      pr: Boolean(all.length && now.e1rm > allTime + 1e-9),
      next: {
        action,
        load: exercise
          ? nextLoad(tried, exercise, action, o.increment)
          : (tried.at(-1)?.load ?? 0),
      },
    };
  });
  const planned = plan.items.reduce((a, i) => a + i.count, 0);
  const done = items.reduce((a, i) => a + Math.min(i.count, i.sets), 0);
  const counted = new Set(items.map((i) => i.id));
  // Everything lifted for the plan, sets done before a machine swap included.
  const volume = Math.round(
    volumeOf(
      todays.filter((s) => inPlan.has(s.exercise)),
      bodyweight,
    ),
  );
  // Previous session: the latest earlier date that used at least half of today's exercises.
  const lastLike = (sets) =>
    [...new Set(sets.map((s) => s.date))]
      .sort()
      .reverse()
      .find(
        (d) =>
          new Set(
            sets
              .filter((s) => s.date === d && counted.has(s.exercise))
              .map((s) => s.exercise),
          ).size >=
          counted.size / 2,
      );
  const prevDate = lastLike(normal) ?? lastLike(past);
  const before = past.filter(
    (s) => s.date === prevDate && inPlan.has(s.exercise),
  );
  const prevVolume = Math.round(volumeOf(before, bodyweight));
  // Cut short: only the sets that were done, against the same sets of that day. A twelfth
  // of a session is not "-92 %".
  const pairs = [...inPlan].flatMap((id) => {
    const then = before.filter((s) => s.exercise === id);
    return todays
      .filter((s) => s.exercise === id)
      .slice(0, then.length)
      .map((s, i) => [s, then[i]]);
  });
  const volumeThen = volumeOf(
    pairs.map((p) => p[1]),
    bodyweight,
  );
  const volumeChange =
    done >= planned
      ? prevVolume
        ? volume / prevVolume - 1
        : null
      : volumeThen
        ? volumeOf(
            pairs.map((p) => p[0]),
            bodyweight,
          ) /
            volumeThen -
          1
        : null;
  const rirSets = todays.filter((s) => Number.isFinite(s.rir));
  const avgRir = rirSets.length
    ? rirSets.reduce((a, s) => a + s.rir, 0) / rirSets.length
    : null;
  const targetRir = plan.items[0]?.rir ?? 3;
  const counts = { up: 0, same: 0, down: 0, new: 0, skipped: 0 };
  for (const i of items)
    counts[
      i.status === "fast" || i.status === "met"
        ? "up"
        : i.status === "held"
          ? "same"
          : i.status
    ]++;
  const compared = items.filter((i) => i.change !== null);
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
  // A light week or a reduced day is not graded: lower effort by design says nothing
  // about progress.
  const easier = o.deload || o.reduced;
  const grade = easier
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
    volumeChange,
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
    reduced: Boolean(o.reduced),
    grade,
  };
}

/** Monday (YYYY-MM-DD) of the week that contains `date`. */
export function weekStart(date) {
  const t = Date.parse(date + "T12:00:00Z");
  const dow = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - dow * 864e5).toISOString().slice(0, 10);
}
const addDays = (d, n) =>
  new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const OFF_DAYS = new Set(["rest", "recovery"]);

/**
 * Weekly summary, Monday to Sunday. Built from the week's session reports and the logged
 * sets, so it can be rebuilt for any past week without storing anything.
 * `prevStart` names the week the comparison uses (the latest earlier week with training
 * that was not a light week); `skipDates` are light-week days left out of the per-exercise
 * baseline; `excused` counts planned days the readiness check-in turned into rest days;
 * `deload` marks a light week (fewer sets and reps are planned, so nothing reads as a drop);
 * `from` is the player's first day: earlier days of that week were not missed.
 * @param {{ start: string, week: string[], sessions: any[], prevSessions: any[],
 *   sets: any[], library: any[], bodyweight: number, xp?: number, prevStart?: string,
 *   skipDates?: string[], excused?: number, deload?: boolean, from?: string }} o
 */
export function weeklyReport(o) {
  const { start, sessions, library, bodyweight } = o;
  const end = addDays(start, 6);
  const plannedDays = o.week.filter(
    (m, i) => !OFF_DAYS.has(m) && addDays(start, i) >= (o.from ?? ""),
  ).length;
  const doneDays = sessions.length;
  const excused = o.excused ?? 0;
  const skip = new Set(o.skipDates ?? []);
  const sum = (list) => list.reduce((a, r) => a + r.volume, 0);
  const volume = sum(sessions);
  const prevVolume = sum(o.prevSessions);
  // Records: one per exercise, the best one of the week.
  const prBest = new Map();
  for (const p of sessions.flatMap((r) => r.prs))
    if (!prBest.has(p.id) || p.best.e1rm > prBest.get(p.id).best.e1rm)
      prBest.set(p.id, p);
  // Every exercise trained this week against its latest earlier session.
  const work = o.sets.filter(working);
  const week = work.filter((s) => s.date >= start && s.date <= end);
  const exercises = [...new Set(week.map((s) => s.exercise))].map((id) => {
    const now = best(
      week.filter((s) => s.exercise === id),
      bodyweight,
    );
    const before = work.filter(
      (s) => s.exercise === id && s.date < start && !skip.has(s.date),
    );
    const lastDate = before.reduce((d, s) => (s.date > d ? s.date : d), "");
    const prev = lastDate
      ? best(
          before.filter((s) => s.date === lastDate),
          bodyweight,
        )
      : null;
    const change = prev?.e1rm ? now.e1rm / prev.e1rm - 1 : null;
    return {
      id,
      best: now,
      prev,
      change,
      status: o.deload
        ? "light"
        : change === null
          ? "new"
          : change > 0.005
            ? "up"
            : change < -0.02
              ? "down"
              : "same",
    };
  });
  const boss =
    exercises
      .filter((e) => e.status === "up")
      .sort((a, b) => (b.change ?? 0) - (a.change ?? 0))[0] ?? null;
  // Sets per primary muscle against the sets the plan asked for.
  const muscles = new Map();
  for (const r of sessions)
    for (const i of r.items) {
      const muscle = library.find((e) => e.id === i.id)?.primary ?? "other";
      const m = muscles.get(muscle) ?? { muscle, planned: 0, done: 0 };
      m.planned += i.count;
      m.done += Math.min(i.sets, i.count);
      muscles.set(muscle, m);
    }
  const muscleList = [...muscles.values()].sort(
    (a, b) => b.planned - a.planned,
  );
  return {
    start,
    end,
    plannedDays,
    doneDays,
    stars: Math.min(doneDays, plannedDays),
    excused,
    deload: Boolean(o.deload),
    prevStart: o.prevStart ?? null,
    cleared: plannedDays > 0 && doneDays + excused >= plannedDays,
    volume,
    prevVolume,
    volumeChange: prevVolume ? volume / prevVolume - 1 : null,
    xp: o.xp ?? 0,
    prs: [...prBest.values()],
    boss,
    exercises,
    muscles: muscleList,
    weak: muscleList.filter((m) => m.done < m.planned),
    grades: sessions.map((r) => ({ date: r.date, day: r.day, grade: r.grade })),
  };
}
