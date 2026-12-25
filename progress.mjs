/** The two questions the numbers are logged for: is body weight going where the plan says,
 * and are the lifts going up. Calculations only; app.mjs draws them. */
import { BASELINE_LIFTS, LEVEL, shiftDay } from "./engine.mjs";

const dayNumber = (iso) => Date.parse(iso + "T12:00:00Z") / 864e5;
const between = (a, b) => Math.round(dayNumber(a) - dayNumber(b));

/** Weight change a week over the 28 days up to the last weigh-in: a least-squares line, so
 * one heavy morning does not decide. Read against the goal with the cut-offs calorieReview
 * uses (app rules, % of body weight a week): losing fat 0.25–1, gaining from 0.25 (less when
 * the pace planned for the training age is slower) to 0.5, holding within 0.5.
 * Needs four weigh-ins over two weeks; before that it says how many are missing, and after
 * two weeks without one, how long ago the last was.
 * @param {{ date: string, weight: number }[]} measures
 * @param {{ goal?: string, target: number, level?: string }} p
 * @param {string} date */
export function weightTrack(measures, p, date) {
  const last = measures.reduce(
    (a, m) => (m.date <= date && m.date > a ? m.date : a),
    "",
  );
  if (last && between(date, last) > 14)
    return { state: "stale", days: between(date, last) };
  const from = last && shiftDay(last, -27);
  const logs = measures
    .filter((m) => m.date <= last && m.date >= from)
    .sort((a, b) => a.date.localeCompare(b.date));
  const span =
    logs.length > 1
      ? between(/** @type {any} */ (logs.at(-1)).date, logs[0].date)
      : 0;
  if (logs.length < 4 || span < 14)
    return {
      state: "wait",
      count: logs.length,
      missing: Math.max(4 - logs.length, 0),
      days: Math.max(14 - span, 0),
    };
  const x = logs.map((m) => dayNumber(m.date)),
    y = logs.map((m) => m.weight);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = mean(x),
    my = mean(y);
  const slope =
    x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) /
    x.reduce((s, v) => s + (v - mx) ** 2, 0);
  const perWeek = slope * 7,
    pct = perWeek / my;
  const now = my + slope * /** @type {number} */ (x.at(-1) - mx);
  const goal = p.goal || "gain";
  const left = p.target - now;
  const planned = (LEVEL[p.level ?? "beginner"] ?? LEVEL.beginner).gain / my;
  const verdict =
    goal === "cut"
      ? pct > 0.0025
        ? "wrong"
        : pct > -0.0025
          ? "slow"
          : pct < -0.01
            ? "fast"
            : "good"
      : goal === "keep"
        ? Math.abs(pct) > 0.005
          ? "wrong"
          : "good"
        : pct < 0
          ? "wrong"
          : pct < Math.min(0.0025, 0.7 * planned)
            ? "slow"
            : pct > 0.005
              ? "fast"
              : "good";
  const reached =
    goal !== "keep" && (goal === "cut" ? left >= -0.3 : left <= 0.3);
  const weeks =
    !reached &&
    goal !== "keep" &&
    verdict !== "wrong" &&
    Math.abs(perWeek) >= 0.03 &&
    Math.sign(perWeek) === Math.sign(left)
      ? Math.ceil(Math.abs(left / perWeek))
      : null;
  return {
    state: reached ? "reached" : verdict,
    perWeek: Math.round(perWeek * 100) / 100,
    now: Math.round(now * 10) / 10,
    // Beyond two years a date says nothing.
    weeks: weeks !== null && weeks <= 104 ? weeks : null,
    count: logs.length,
  };
}

/** What a set is worth against another set of the same exercise. Epley up to 15 reps with
 * body weight counted for pull-ups and dips; sets without a load compare by reps. */
const worth = (s, extra) =>
  extra || s.load > 0
    ? (extra + s.load) * (1 + Math.min(s.reps, 15) / 30)
    : s.reps;

/** Each exercise trained in the last two weeks: its best set now against its best set about
 * four weeks earlier. An exercise that is newer, or was away then, is compared with the
 * session nearest to that day, at least a week before the latest one.
 * @param {any[]} sets working sets only
 * @param {string} date
 * @param {number} weight current body weight, used for both sides so only the lift counts
 * @param {Set<string>} bodyweight exercises that move the body */
export function liftChanges(sets, date, weight, bodyweight) {
  const byId = new Map();
  for (const s of sets)
    if (s.date <= date && s.reps > 0)
      byId.set(s.exercise, [...(byId.get(s.exercise) ?? []), s]);
  const out = [];
  for (const [id, all] of byId) {
    const extra = bodyweight.has(id) ? weight : 0;
    const best = (list) =>
      list.reduce(
        (a, s) => (!a || worth(s, extra) > worth(a, extra) ? s : a),
        null,
      );
    const recent = all.filter((s) => s.date > shiftDay(date, -14));
    if (!recent.length) continue;
    const now = best(recent);
    const last = recent.reduce((a, s) => (s.date > a ? s.date : a), "");
    const older = all.filter(
      (s) =>
        s.date <= shiftDay(last, -7) &&
        s.date <= shiftDay(now.date, -7) &&
        // Reps alone and a loaded set cannot be compared.
        Boolean(extra || s.load > 0) === Boolean(extra || now.load > 0),
    );
    const then = shiftDay(date, -28);
    const near = older.filter((s) => Math.abs(between(s.date, then)) <= 6);
    const nearest = older.reduce(
      (a, s) =>
        !a || Math.abs(between(s.date, then)) < Math.abs(between(a.date, then))
          ? s
          : a,
      null,
    );
    const before = near.length
      ? best(near)
      : nearest && best(older.filter((s) => s.date === nearest.date));
    const change = before ? worth(now, extra) / worth(before, extra) - 1 : null;
    out.push({
      id,
      now,
      before,
      change,
      days: before ? between(date, before.date) : null,
      trend:
        change === null
          ? "new"
          : change >= 0.01
            ? "up"
            : change <= -0.01
              ? "down"
              : "same",
    });
  }
  const main = (r) => (r.id in BASELINE_LIFTS ? 0 : 1);
  return out.sort(
    (a, b) =>
      Number(a.change === null) - Number(b.change === null) ||
      main(a) - main(b) ||
      (b.change ?? 0) - (a.change ?? 0),
  );
}
