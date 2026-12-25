import { validProject } from "./transformation.mjs";
import { numberIn, isoDay, trainingDays } from "./engine.mjs";
const modes = [...trainingDays, "rest", "recovery"];
/** A phone set to Thai starts in Thai; everyone can switch on the first window. */
const deviceLang = () =>
  /^th\b/i.test(globalThis.navigator?.language ?? "") ? "th" : "en";
export const fresh = () => ({
  version: 1,
  lang: deviceLang(),
  profile: null,
  recovery: [],
  sets: [],
  meals: [],
  measures: [],
  quests: [],
  sides: [],
  foods: [],
});
const num = (o, fields) =>
  Object.entries(fields).every(([k, range]) => numberIn(o[k], ...range));
const date = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  isoDay(new Date(s + "T12:00:00")) === s;
const str = (s) =>
  typeof s === "string" && s.trim().length > 0 && s.length <= 100;
const bool = (o, ks) => ks.every((k) => typeof o[k] === "boolean");
function profile(p) {
  return (
    (p.name === undefined ||
      (typeof p.name === "string" && p.name.length <= 40)) &&
    (p.goal === undefined || ["cut", "gain", "keep"].includes(p.goal)) &&
    (p.currency === undefined || ["TRY", "THB", "USD"].includes(p.currency)) &&
    (p.life === undefined || ["sit", "feet", "physical"].includes(p.life)) &&
    (p.level === undefined ||
      ["beginner", "intermediate", "advanced"].includes(p.level)) &&
    (p.macro === undefined ||
      ["balanced", "highCarb", "highProtein", "custom"].includes(p.macro)) &&
    (p.proteinPerKg === undefined || numberIn(p.proteinPerKg, 1.2, 3)) &&
    (p.days === undefined ||
      (Number.isInteger(p.days) && p.days >= 0 && p.days <= 7)) &&
    num(p, {
      age: [18, 99],
      height: [100, 250],
      weight: [30, 350],
      target: [30, 350],
      activity: [1, 2.5],
      kcal: [1200, 6500],
      fat: [25, 180],
      budget: [0, 99999],
      minutes: [15, 180],
      increment: [0.1, 20],
    }) &&
    p.fat * 9 + Math.round(p.weight * (p.proteinPerKg ?? 2.05)) * 4 < p.kcal &&
    ["male", "female"].includes(p.sex)
  );
}
// Any mix of sessions is allowed: players pick their own gym days.
const weekOk = (w) =>
  Array.isArray(w) && w.length === 7 && w.every((v) => modes.includes(v));
const checks = {
  recovery: (r) =>
    (r.quality == null || numberIn(r.quality, 1, 5)) &&
    // The score that kept the full plan when this was answered (see FULL_PLAN).
    (r.fullFrom === undefined || numberIn(r.fullFrom, 60, 100)) &&
    num(r, {
      sleep: [0, 24],
      energy: [0, 10],
      soreness: [0, 10],
      stress: [0, 10],
    }) &&
    bool(r, ["pain", "warning", "decline"]),
  sets: (r) =>
    str(r.exercise) &&
    num(r, { load: [0, 1000], reps: [1, 100], rir: [0, 10] }) &&
    Number.isInteger(r.reps) &&
    bool(r, ["technique", "warmup", "pain"]),
  meals: (r) =>
    (r.fiber == null || numberIn(r.fiber, 0, 150)) &&
    // Calories the player typed; without them the grams are counted (see calories()).
    (r.kcal == null || numberIn(r.kcal, 0, 10000)) &&
    str(r.name) &&
    num(r, {
      protein: [0, 500],
      carbs: [0, 1500],
      fat: [0, 500],
      cost: [0, 99999],
    }),
  measures: (r) =>
    num(r, { weight: [30, 350] }) &&
    ["waist", "chest", "arm", "shoulder"].every(
      (k) => r[k] === null || numberIn(r[k], 1, 300),
    ),
  quests: (r) =>
    ["training", "recovery"].includes(r.kind) &&
    (r.minutes === undefined || numberIn(r.minutes, 0, 600)) &&
    (r.partial === undefined || typeof r.partial === "boolean"),
  sides: (r) =>
    ["incline45", "run5k", "steps", "cardio", "mobility"].includes(r.kind),
  foods: (r) =>
    str(r.name) &&
    num(r, {
      kcal: [1, 3000],
      protein: [0, 300],
      max: [1, 4],
      quota: [0, 1],
      bread: [0, 1],
    }) &&
    Number.isInteger(r.max) &&
    [0, 1].includes(r.bread) &&
    [0, 1].includes(r.quota) &&
    bool(r, ["halal"]) &&
    (r.price === null || numberIn(r.price, 0, 99999)),
};
const baselineOk = (b) =>
  b &&
  typeof b === "object" &&
  date(b.date) &&
  b.lifts &&
  typeof b.lifts === "object" &&
  !Array.isArray(b.lifts) &&
  Object.entries(b.lifts).every(([id, v]) =>
    ["bench-press", "squat", "deadlift"].includes(id)
      ? numberIn(v, 1, 500)
      : ["pull-up", "dips"].includes(id)
        ? Number.isInteger(v) && numberIn(v, 1, 100)
        : false,
  );
export function validate(s) {
  // Backups made before side quests existed have no sides collection.
  if (s && typeof s === "object" && s.sides === undefined)
    s = { ...s, sides: [] };
  if (
    s?.baseline !== undefined &&
    s.baseline !== null &&
    !baselineOk(s.baseline)
  )
    throw Error("Invalid baseline test.");
  if (s?.effects !== undefined && typeof s.effects !== "boolean")
    throw Error("Invalid interface settings.");
  if (s?.cardShadow !== undefined && typeof s.cardShadow !== "boolean")
    throw Error("Invalid interface settings.");
  if (s?.bwLifts !== undefined && typeof s.bwLifts !== "boolean")
    throw Error("Invalid interface settings.");
  if (s?.upperFocusOpen !== undefined && typeof s.upperFocusOpen !== "boolean")
    throw Error("Invalid interface settings.");
  const iso = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  if (
    s?.deload !== undefined &&
    s.deload !== null &&
    !(
      iso(s.deload.start) &&
      iso(s.deload.end) &&
      s.deload.start <= s.deload.end
    )
  )
    throw Error("Invalid light week.");
  if (
    s?.upperFocus !== undefined &&
    s.upperFocus !== null &&
    !(
      iso(s.upperFocus.since) &&
      (s.upperFocus.three === null || iso(s.upperFocus.three))
    )
  )
    throw Error("Invalid upper-body plan.");
  if (
    s?.deloadSkip !== undefined &&
    s.deloadSkip !== null &&
    !iso(s.deloadSkip)
  )
    throw Error("Invalid light week.");
  if (
    s?.referenceShelf !== undefined &&
    (!s.referenceShelf ||
      Array.isArray(s.referenceShelf) ||
      typeof s.referenceShelf !== "object" ||
      Object.keys(s.referenceShelf).length > 6 ||
      !Object.entries(s.referenceShelf).every(
        ([id, v]) => v?.ref === id && validProject(v),
      ))
  )
    throw Error("Invalid saved references.");
  if (!validProject(s?.transformation))
    throw Error("Invalid transformation project.");
  if (
    !s ||
    s.version !== 1 ||
    !["th", "en"].includes(s.lang) ||
    !(s.profile === null || profile(s.profile))
  )
    throw Error("Invalid profile or backup version.");
  if (s.profile && !weekOk(s.profile.week))
    throw Error("Invalid weekly schedule.");
  for (const [key, check] of Object.entries(checks)) {
    if (
      !Array.isArray(s[key]) ||
      s[key].length > (key === "foods" ? 8 : 100000)
    )
      throw Error("Invalid " + key + " collection.");
    const ids = new Set();
    for (const r of s[key]) {
      if (!r || !date(r.date) || !check(r) || !str(r.id) || ids.has(r.id))
        throw Error("Invalid " + key + " record.");
      ids.add(r.id);
    }
    if (
      ["quests", "recovery", "measures"].includes(key) &&
      new Set(s[key].map((r) => r.date)).size !== s[key].length
    )
      throw Error("Duplicate daily record.");
  }
  if (
    s.phase &&
    (!Number.isInteger(s.phase.level) ||
      !numberIn(s.phase.level, 0, 4) ||
      !date(s.phase.since))
  )
    throw Error("Invalid phase.");
  if (
    s.decisions !== undefined &&
    (!Array.isArray(s.decisions) ||
      s.decisions.some(
        (x) =>
          !x ||
          !date(x.date) ||
          ![
            "stop",
            "ready",
            "reduce",
            "unknown",
            "recover",
            "reassess",
          ].includes(x.mode) ||
          !numberIn(x.plan?.minutes, 0, 180),
      ))
  )
    throw Error("Invalid decision history.");

  // Calorie and protein targets replaced since, each with the last day it applied.
  if (
    s.oldTargets !== undefined &&
    (!Array.isArray(s.oldTargets) ||
      !s.oldTargets.every(
        (x) =>
          x &&
          date(x.to) &&
          num(x, {
            kcal: [1200, 6500],
            proteinPerKg: [1.2, 3],
            weight: [30, 350],
          }),
      ))
  )
    throw Error("Invalid target history.");
  for (const [key, entry] of Object.entries(s.weights ?? {})) {
    if (
      !/^[a-z0-9-]+$/.test(key) ||
      !entry ||
      typeof entry !== "object" ||
      !Object.entries(entry).every(
        ([m, w]) => /^[a-zA-Z]+$/.test(m) && numberIn(w, 0, 1),
      )
    )
      throw Error("Invalid muscle weights.");
  }
  // This-week-only plans, keyed by the Monday of the week; and the last day whose missed
  // session the player let go (older backups stored the Monday of that week, read the same way).
  if (
    s.weekShifts !== undefined &&
    (!s.weekShifts ||
      typeof s.weekShifts !== "object" ||
      Array.isArray(s.weekShifts) ||
      !Object.entries(s.weekShifts).every(([d, w]) => date(d) && weekOk(w)))
  )
    throw Error("Invalid this-week schedule.");
  if (s.missSkip !== undefined && s.missSkip !== null && !date(s.missSkip))
    throw Error("Invalid this-week schedule.");
  if (
    s.programSwaps !== undefined &&
    (!s.programSwaps ||
      typeof s.programSwaps !== "object" ||
      Array.isArray(s.programSwaps) ||
      !Object.entries(s.programSwaps).every(
        ([day, m]) =>
          trainingDays.includes(day) &&
          m &&
          typeof m === "object" &&
          Object.entries(m).every(
            ([a, b]) =>
              /^[a-z0-9-]+$/.test(a) &&
              typeof b === "string" &&
              /^[a-z0-9-]+$/.test(b),
          ),
      ))
  )
    throw Error("Invalid exercise substitution.");
  for (const [day, swaps] of Object.entries(s.swaps ?? {})) {
    if (
      !date(day) ||
      !swaps ||
      typeof swaps !== "object" ||
      !Object.entries(swaps).every(
        ([a, b]) =>
          /^[a-z0-9-]+$/.test(a) &&
          typeof b === "string" &&
          /^[a-z0-9-]+$/.test(b),
      )
    )
      throw Error("Invalid exercise substitution.");
  }
  return s;
}
/** The records could not be reached. `code`: "open" (the browser would not open the
 * database, or never answered). They may be untouched on disk, so never treat this as an
 * empty app: a player who registers again on top of it believes everything is gone. */
export class StorageError extends Error {
  /** @param {string} code @param {unknown} [cause] */
  constructor(code, cause) {
    super(
      "Storage unavailable: " +
        String(/** @type {any} */ (cause)?.message ?? code),
    );
    this.name = "StorageError";
    this.code = code;
  }
}
const OPEN_LIMIT = 8000;
/** @type {Promise<IDBDatabase> | null} */
let connection = null;
// No database at all (sandboxed previews, blocked storage): records live in memory for the session.
let memoryOnly = false;
try {
  memoryOnly = !globalThis.indexedDB;
} catch {
  memoryOnly = true;
}
/** True when nothing can be kept on this device, so the interface can say so. */
export const isMemoryOnly = () => memoryOnly;
/** Open once and reuse. iOS drops the connection while the app sleeps; the next call reopens. */
function connect() {
  if (connection) return connection;
  const own = new Promise((resolve, reject) => {
    let settled = false;
    const drop = () => {
      if (connection === own) connection = null;
    };
    const fail = (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(late);
      drop();
      reject(new StorageError("open", e));
    };
    // WebKit sometimes never answers an open request after a cold start.
    const late = setTimeout(() => fail(Error("no answer")), OPEN_LIMIT);
    let req;
    try {
      req = indexedDB.open("project-toji", 1);
    } catch (e) {
      fail(e);
      return;
    }
    req.onupgradeneeded = () => req.result.createObjectStore("state");
    req.onsuccess = () => {
      const db = req.result;
      if (settled) return db.close();
      settled = true;
      clearTimeout(late);
      db.onclose = drop;
      db.onversionchange = () => {
        db.close();
        drop();
      };
      resolve(db);
    };
    req.onerror = () => fail(req.error);
  });
  connection = own;
  return own;
}
/** @type {any} */
let memory = null;
function transactInMemory(change) {
  // Work on a copy: a refused change must not stay behind and block every later save.
  const current = validate(structuredClone(memory ?? fresh()));
  const result = change ? validate(change(current) || current) : current;
  if (change) memory = result;
  return result;
}
/** One read (or read and write) of the player document.
 * @param {IDBDatabase} db @param {(doc: any) => any} step gets the stored document and
 * returns what to store, or undefined to store nothing */
function once(db, mode, step) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("state", mode),
      store = tx.objectStore("state");
    let result, err;
    const get = store.get("player");
    get.onsuccess = () => {
      try {
        result = step(get.result);
        if (mode === "readwrite") store.put(result, "player");
      } catch (e) {
        err = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(err || tx.error);
    tx.onerror = () => reject(err || tx.error);
  });
}
/** Run on the open connection; if the browser closed it, open it again and try once more.
 * Nothing was written by the failed attempt, so repeating is safe. */
async function withDatabase(mode, step) {
  for (let again = false; ; again = true) {
    const db = await connect();
    try {
      return await once(db, mode, step);
    } catch (e) {
      const lost = ["InvalidStateError", "UnknownError"].includes(
        /** @type {any} */ (e)?.name,
      );
      if (again || !lost) throw e;
      connection = null;
    }
  }
}
export async function transact(change) {
  if (memoryOnly) return transactInMemory(change);
  return withDatabase(change ? "readwrite" : "readonly", (doc) => {
    const current = validate(doc || fresh());
    return change ? validate(change(current) || current) : current;
  });
}
/** The stored document exactly as it is, without checking it: for a rescue copy when a
 * record no longer passes validation. Undefined when nothing is stored. */
export async function storedDocument() {
  if (memoryOnly) return memory ?? undefined;
  return withDatabase("readonly", (doc) => doc);
}
