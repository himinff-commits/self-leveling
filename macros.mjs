/** Macro-style picker (option C): preset chips that fill two sliders; moving a slider
 * switches to "Custom". Carbs always take the calories left after protein and fat.
 * Used on the registration ANALYSIS step and in Settings. Calculation lives in engine.mjs. */
import { MACRO_PRESETS, macroSplit } from "./engine.mjs";

/** @type {[string, [string, string], [string, string]][]} */
const STYLES = [
  [
    "balanced",
    ["Balanced", "สมดุล"],
    [
      "Protein 2.0 g/kg, fat 25 %, the rest carbs. A safe default for most people.",
      "โปรตีน 2.0 g/kg ไขมัน 25 % ที่เหลือเป็นคาร์บ เหมาะกับคนส่วนใหญ่",
    ],
  ],
  [
    "highCarb",
    ["High carb", "ไฮคาร์บ"],
    [
      "Protein 1.6 g/kg, fat 20 %, most energy from carbs. Suits long, high-volume sessions.",
      "โปรตีน 1.6 g/kg ไขมัน 20 % พลังงานส่วนใหญ่มาจากคาร์บ เหมาะกับคนฝึกนาน เซตเยอะ",
    ],
  ],
  [
    "highProtein",
    ["High protein", "ไฮโปรตีน"],
    [
      "Protein 2.4 g/kg, fat 25 %. Best when losing fat or if you like protein-rich food.",
      "โปรตีน 2.4 g/kg ไขมัน 25 % เหมาะตอนลดไขมัน หรือคนที่ชอบกินโปรตีน",
    ],
  ],
  ["custom", ["Custom", "กำหนดเอง"], ["Your own numbers.", "ตั้งตัวเลขเอง"]],
];
/** @type {Record<string, [string, string]>} */
const WARN = {
  "kcal-short": [
    "Calories are too low for this protein and fat. Lower one of them or raise calories.",
    "แคลน้อยเกินสำหรับโปรตีนและไขมันนี้ ลดอย่างใดอย่างหนึ่ง หรือเพิ่มแคล",
  ],
  "protein-low": [
    "Protein is below 1.6 g/kg, the level research links to maximal muscle gain.",
    "โปรตีนต่ำกว่า 1.6 g/kg ซึ่งงานวิจัยพบว่าเป็นระดับที่กล้ามโตได้เต็มที่",
  ],
  "cut-protein": [
    "When losing fat, more protein (about 2.2–2.4 g/kg) helps keep muscle.",
    "ช่วงลดไขมัน โปรตีนสูงขึ้น (ราว 2.2–2.4 g/kg) ช่วยรักษากล้าม",
  ],
  "fat-low": [
    "Fat under 20 % of calories may lower testosterone.",
    "ไขมันต่ำกว่า 20 % ของแคล อาจทำให้เทสโทสเตอโรนลดลง",
  ],
  "carbs-low": [
    "Carbs under 3 g/kg may reduce training performance.",
    "คาร์บต่ำกว่า 3 g/kg อาจทำให้แรงตอนฝึกตก",
  ],
};
/** Display name of a saved macro style (older profiles have none → Custom). */
export const macroLabel = (t, key) =>
  t(...(STYLES.find((s) => s[0] === key) ?? STYLES[3])[1]);
const perKg = (x) =>
  Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? x.toFixed(1) : x.toFixed(2);
const make = (tag, parent, text, cls) => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  parent.append(e);
  return e;
};

/**
 * @param {HTMLElement} parent
 * @param {{ t: (en: string, th: string) => string, weight: number | (() => number), kcal: () => number,
 *   goal?: string | (() => string), value?: { macro?: string, proteinPerKg?: number, fat?: number },
 *   formNames?: boolean, onChange?: () => void }} o
 */
export function macroPicker(parent, o) {
  const { t } = o;
  const kg = () =>
    (typeof o.weight === "function" ? o.weight() : o.weight) || 60;
  const v = o.value ?? {};
  const k0 = o.kcal() || 0;
  // New players start on Balanced, or High protein when the goal is fat loss.
  let style =
    v.macro ??
    (v.proteinPerKg === undefined && v.fat
      ? "custom"
      : (typeof o.goal === "function" ? o.goal() : o.goal) === "cut"
        ? "highProtein"
        : "balanced");
  const preset = MACRO_PRESETS[style] ?? MACRO_PRESETS.balanced;
  let protein = v.proteinPerKg ?? (v.fat ? 2.05 : preset.protein);
  // A preset uses its own fat %; a custom or older profile keeps its saved fat grams.
  let fatPct =
    style === "custom" && v.fat && k0
      ? Math.round(((v.fat * 9) / k0) * 100)
      : preset.fatPct;
  fatPct = Math.min(40, Math.max(15, fatPct));

  const box = make("div", parent, undefined, "macro-pick");
  const chips = make("div", box, undefined, "macro-chips");
  chips.setAttribute("role", "radiogroup");
  chips.setAttribute("aria-label", t("Macro style", "สไตล์สารอาหาร"));
  const chipEls = STYLES.map(([key, label]) => {
    const b = make("button", chips, t(...label), "macro-chip");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.onclick = () => {
      style = key;
      const p = MACRO_PRESETS[key];
      if (p) {
        protein = p.protein;
        fatPct = p.fatPct;
      }
      draw();
    };
    return b;
  });
  const desc = make("p", box, "", "macro-desc");
  const bar = make("div", box, undefined, "macro-bar");
  bar.setAttribute("aria-hidden", "true");
  const segs = ["p", "c", "f"].map((c) => make("span", bar, undefined, c));
  const cells = make("div", box, undefined, "macro-cells");
  const cell = (label, cls) => {
    const c = make("div", cells, undefined, cls);
    make("small", c, label);
    return [make("b", c), make("span", c)];
  };
  const [pG, pSub] = cell(t("Protein", "โปรตีน"), "p");
  const [cG, cSub] = cell(t("Carbs", "คาร์บ"), "c");
  const [fG, fSub] = cell(t("Fat", "ไขมัน"), "f");
  const slider = (label, min, max, step, get, set) => {
    const row = make("label", box, undefined, "macro-slider");
    make("span", row, label);
    const r = make("input", row);
    Object.assign(r, { type: "range", min, max, step });
    r.setAttribute("aria-label", label);
    const out = make("output", row);
    r.oninput = () => {
      set(Number(r.value));
      style = "custom";
      draw();
    };
    return { r, out, get };
  };
  const sP = slider(
    t("Protein g/kg", "โปรตีน g/kg"),
    1.2,
    3,
    0.1,
    () => protein,
    (x) => {
      protein = x;
    },
  );
  const sF = slider(
    t("Fat % of calories", "ไขมัน % ของแคล"),
    15,
    40,
    1,
    () => fatPct,
    (x) => {
      fatPct = x;
    },
  );
  make(
    "p",
    box,
    t(
      "Carbs = the calories left after protein and fat.",
      "คาร์บ = แคลที่เหลือหลังหักโปรตีนกับไขมัน",
    ),
    "macro-note",
  );
  const warn = make("p", box, "", "macro-warn");
  warn.setAttribute("aria-live", "polite");
  const hidden = {};
  if (o.formNames)
    for (const [name, type] of [
      ["macro", "text"],
      ["proteinPerKg", "number"],
      ["fat", "number"],
    ]) {
      const i = make("input", box);
      Object.assign(i, { type, name, hidden: true });
      if (type === "number") i.step = "any";
      hidden[name] = i;
    }

  let split = macroSplit(
    k0,
    kg(),
    protein,
    fatPct,
    typeof o.goal === "function" ? o.goal() : o.goal,
  );
  function draw() {
    const kcal = o.kcal() || 0;
    const goal = typeof o.goal === "function" ? o.goal() : o.goal;
    split = macroSplit(kcal, kg(), protein, fatPct, goal);
    for (const [i, el] of chipEls.entries()) {
      const on = STYLES[i][0] === style;
      el.classList.toggle("on", on);
      el.setAttribute("aria-checked", String(on));
    }
    desc.textContent = t(...STYLES.find((s) => s[0] === style)[2]);
    box.classList.toggle("empty", !(kcal > 0));
    if (!(kcal > 0)) {
      // No calorie target yet: grams and percentages would be meaningless
      // (fat is clamped to 25 g, so 25 g of 0 kcal read as 22,500 %).
      for (const s of segs) s.style.width = "0%";
      for (const x of [pG, cG, fG]) x.textContent = "—";
      pSub.textContent = perKg(protein) + " g/kg";
      cSub.textContent = "";
      fSub.textContent = fatPct + " %";
      sP.r.value = String(protein);
      sP.out.textContent = perKg(protein);
      sF.r.value = String(fatPct);
      sF.out.textContent = fatPct + " %";
      warn.textContent = t(
        "Enter your daily calories to see grams.",
        "กรอกแคลต่อวันก่อน แล้วระบบจะคำนวณเป็นกรัมให้",
      );
      if (hidden.macro) {
        hidden.macro.value = style;
        hidden.proteinPerKg.value = String(protein);
        hidden.fat.value = String(split.fat);
      }
      o.onChange?.();
      return;
    }
    const e = [split.protein * 4, split.carbs * 4, split.fat * 9];
    const sum = e[0] + e[1] + e[2] || 1;
    for (const [i, s] of segs.entries())
      s.style.width = ((e[i] / sum) * 100).toFixed(1) + "%";
    pG.textContent = split.protein + t(" g", " ก.");
    pSub.textContent = perKg(protein) + " g/kg";
    cG.textContent = split.carbs + t(" g", " ก.");
    cSub.textContent = (split.carbs / kg()).toFixed(1) + " g/kg";
    fG.textContent = split.fat + t(" g", " ก.");
    fSub.textContent = Math.round((split.fat * 900) / kcal) + " %";
    sP.r.value = String(protein);
    sP.out.textContent = perKg(protein);
    sF.r.value = String(fatPct);
    sF.out.textContent = fatPct + " %";
    warn.textContent = split.warnings.map((w) => t(...WARN[w])).join(" ");
    if (hidden.macro) {
      hidden.macro.value = style;
      hidden.proteinPerKg.value = String(protein);
      hidden.fat.value = String(split.fat);
    }
    o.onChange?.();
  }
  draw();
  return {
    /** Current choice for saving: style, protein per kg, fat grams. */
    get: () => ({
      macro: style,
      proteinPerKg: protein,
      fat: split.fat,
      split,
    }),
    /** Recalculate after the calorie target changes. */
    refresh: draw,
  };
}
