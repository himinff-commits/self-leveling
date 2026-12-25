/** Hunter rank: how the player's real body compares with the general population.
 * Two scores (0–100), averaged: Strength (lifts relative to bodyweight) and Physique
 * (muscle for height, with a body-fat penalty). The rank and the card portrait follow them.
 *
 * Anchors (men; women use 0.62 × the strength ratios):
 * - Novice reference ≈ squat 1.25×, bench 1.0×, deadlift 1.5× bodyweight (common coaching standards).
 * - Top end ≈ 90th percentile of 18–35-year-old male powerlifting entries: squat 2.83×,
 *   bench 1.95×, deadlift 3.25× (van den Hoek et al. 2024, J Sci Med Sport, PMID 39060209).
 * - Body fat is estimated with Relative Fat Mass when waist is logged:
 *   RFM = 64 − 20 × height/waist (men), 76 − 20 × height/waist (women) (Woolcott & Bergman 2018).
 * - Without waist: BF% ≈ 1.2 × BMI + 0.23 × age − 16.2 (men) / − 5.4 (women) (Deurenberg et al. 1991).
 * - Untrained men typically sit near FFMI 17–19; ~25 is the commonly cited natural ceiling.
 * - Women carry less lean mass for their height: the median FFMI at 18–34 years is 15.4 against
 *   18.9 for men (Schutz et al. 2002), so a woman's FFMI is read 3.5 points higher.
 * - Losing weight without a waist measurement: the BMI formula would count half of the loss as
 *   muscle. Dieting alone costs about a quarter (Heymsfield et al. 2014) and lifting prevents
 *   most of that (Sardeli et al. 2018), so a tenth is assumed here (app choice).
 */
import { estimateStrength } from "./engine.mjs";

export const RANKS = ["E", "D", "C", "B", "A", "S", "SS", "SSS"];
const CUTS = [20, 35, 50, 62, 74, 84, 92];

function curve(x, pts) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x0, y0] = pts[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

const LIFTS = {
  "bench-press": [
    [0, 0],
    [0.5, 15],
    [1.0, 40],
    [1.5, 65],
    [1.95, 85],
    [2.25, 100],
  ],
  squat: [
    [0, 0],
    [0.75, 15],
    [1.25, 40],
    [1.75, 60],
    [2.5, 80],
    [2.83, 88],
    [3.2, 100],
  ],
  deadlift: [
    [0, 0],
    [1.0, 15],
    [1.5, 40],
    [2.25, 62],
    [3.0, 82],
    [3.25, 88],
    [3.6, 100],
  ],
};
/** In-game attribute grade using the existing lift curves and hunter grade cutoffs. */
export function liftAttribute(id, ratio, sex) {
  const score = curve(ratio / (sex === "female" ? 0.62 : 1), LIFTS[id]);
  return { score, grade: RANKS[CUTS.filter((c) => score >= c).length] };
}
const PULLUPS = [
  [0, 0],
  [1, 10],
  [5, 30],
  [10, 50],
  [15, 70],
  [20, 85],
  [25, 100],
];
/** Dips: estimated 1RM of (bodyweight + added load) ÷ bodyweight. Bodyweight × 10 reps ≈ 1.33.
 * Rough coaching-standard anchors (no population study): ~1.5 intermediate, ~2.0 advanced. */
const DIPS = [
  [0, 0],
  [1.0, 5],
  [1.2, 25],
  [1.4, 45],
  [1.7, 65],
  [2.0, 82],
  [2.3, 100],
];
/** Best bodyweight-lift set, with added load counted.
 * reps: bodyweight-rep equivalent (Epley: 1RM ratio r ↔ 30 × (r − 1) reps), so a weighted
 * set lands on the same pull-up reps scale; ratio: estimated (bodyweight + load) 1RM ÷ bodyweight. */
export function bodyweightBest(sets, id, bw) {
  let best = null;
  for (const s of sets) {
    if (s.exercise !== id || !(s.reps > 0)) continue;
    const added = s.load > 0 ? s.load : 0;
    const ratio = added
      ? ((bw + added) * (1 + Math.min(s.reps, 15) / 30)) / bw
      : 1 + s.reps / 30;
    const reps = added ? 30 * (ratio - 1) : s.reps;
    if (!best || reps > best.reps)
      best = {
        reps,
        ratio,
        added,
        setReps: s.reps,
        baseline: Boolean(s.baseline),
      };
  }
  return best;
}
/** Display text for a bodyweight lift: "12 reps" or "BW+20 × 5"
 * (Thai: "12 ครั้ง" or "+20 กก. × 5 ครั้ง"). */
export function bodyweightText(b, th = false) {
  if (th)
    return b.added
      ? "+" + b.added + " กก. × " + b.setReps + " ครั้ง"
      : Math.round(b.reps) + " ครั้ง";
  return b.added
    ? "BW+" + b.added + " × " + b.setReps
    : Math.round(b.reps) + " reps";
}
const FFMI = [
  [14, 0],
  [16, 12],
  [18, 30],
  [20, 55],
  [22, 75],
  [24, 92],
  [25, 100],
];

function latest(state, date, key) {
  return (
    state.measures
      .filter((m) => m.date <= date && m[key])
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.[key] ?? null
  );
}

/** Full breakdown; null fields mean the data needed is missing. */
export function hunterProfile(state, date, weight) {
  const p = state.profile;
  if (!p) return null;
  const female = p.sex === "female";
  const h = p.height / 100;
  const bw = weight || p.weight;
  const good = state.sets.filter(
    (s) => s.date <= date && !s.warmup && !s.pain && s.technique,
  );
  const lifts = {};
  for (const [id, pts] of Object.entries(LIFTS)) {
    let best = 0,
      baseline = false;
    for (const s of good.filter((x) => x.exercise === id && x.load > 0)) {
      const m = estimateStrength(s.load, s.reps) ?? 0;
      if (m > best) {
        best = m;
        baseline = Boolean(s.baseline);
      }
    }
    if (best > 0) {
      const ratio = best / bw / (female ? 0.62 : 1);
      lifts[id] = { ratio: best / bw, score: curve(ratio, pts), baseline };
    }
  }
  const pull = bodyweightBest(good, "pull-up", bw);
  if (pull)
    lifts["pull-up"] = {
      ...pull,
      text: bodyweightText(pull),
      score: curve(pull.reps / (female ? 0.5 : 1), PULLUPS),
    };
  const dip = bodyweightBest(good, "dips", bw);
  if (dip)
    lifts.dips = {
      ...dip,
      text: bodyweightText(dip),
      score: curve(dip.ratio / (female ? 0.62 : 1), DIPS),
    };
  const ls = Object.values(lifts).map((l) => l.score);
  const strength = ls.length ? ls.reduce((a, b) => a + b, 0) / ls.length : null;

  const waist = latest(state, date, "waist");
  const bmi = bw / (h * h);
  const fat = waist
    ? Math.max(4, (female ? 76 : 64) - (20 * p.height) / waist)
    : null;
  // Without a waist measurement, estimate body fat from BMI and age (Deurenberg et al. 1991).
  const fatAt = (kg) =>
    Math.max(
      8,
      Math.min(
        40,
        (1.2 * kg) / (h * h) + 0.23 * (p.age || 25) - (female ? 5.4 : 16.2),
      ),
    );
  // The heaviest weight so far; the second heaviest once there are a few, so that one
  // mistyped entry does not set it.
  const heavy = [
    p.weight,
    ...state.measures
      .filter((m) => m.date <= date && m.weight)
      .map((m) => m.weight),
  ].sort((a, b) => b - a);
  const peak = heavy.length > 2 ? heavy[1] : heavy[0];
  const leanAt = (kg) => kg * (1 - fatAt(kg) / 100);
  const lean0 =
    bw < peak
      ? Math.max(leanAt(bw), leanAt(peak) - 0.1 * (peak - bw))
      : leanAt(bw);
  const fatUsed = fat ?? Math.max(8, 100 * (1 - lean0 / bw));
  const ffmi = (bw * (1 - fatUsed / 100)) / (h * h);
  // The curve and the body types below are on the men's scale.
  const muscle = ffmi + (female ? 3.5 : 0);
  const fatLine = female ? 30 : 20;
  const physique = Math.max(
    0,
    Math.min(100, curve(muscle, FFMI) - Math.max(0, fatUsed - fatLine) * 1.5),
  );

  // Height and weight alone cannot tell muscle from fat in a heavy body: without a waist or
  // a lift the rank stays at C or below, so the first real sets do not take a rank away.
  const total =
    strength !== null
      ? (strength + physique) / 2
      : waist
        ? physique * 0.8
        : Math.min(physique * 0.8, CUTS[2] - 1);
  const rank = RANKS[CUTS.filter((c) => total >= c).length];
  const lean = fatUsed < fatLine;
  const build =
    bmi < 18.5 || (muscle < 17.2 && lean)
      ? "thin"
      : fatUsed >= fatLine + 8
        ? "heavy"
        : fatUsed >= fatLine + 2 && muscle < 21
          ? "soft"
          : muscle >= 23.5 && (strength ?? 0) >= 75
            ? "elite"
            : muscle >= 21.5
              ? "muscular"
              : muscle >= 19.5 && lean
                ? "athletic"
                : "average";
  return {
    rank,
    total: Math.round(total),
    strength: strength === null ? null : Math.round(strength),
    physique: Math.round(physique),
    lifts,
    bmi,
    ffmi,
    fat: fatUsed,
    fatMeasured: fat !== null,
    build,
  };
}

export const BUILDS = {
  thin: ["Lean frame", "โครงผอม"],
  average: ["Average build", "หุ่นทั่วไป"],
  soft: ["Soft build", "ตัวอวบ"],
  heavy: ["Heavy build", "ตัวใหญ่ ไขมันสูง"],
  athletic: ["Athletic", "ฟิต"],
  muscular: ["Muscular", "กล้ามชัด"],
  elite: ["Elite physique", "ระดับท็อป"],
};
