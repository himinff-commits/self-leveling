/** The parts of a set form that need no keyboard: a number with − and + on either side, and
 * the reps left as five chips. Used on the workout card and to correct a logged set. */
import { rirPicked, rirShown } from "./engine.mjs";

function make(tag, parent, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.append(n);
  return n;
}
const changed = (i) => i.dispatchEvent(new Event("input", { bubbles: true }));

/** A number field with − and +. `step(value, way)` gives the next value. An empty field
 * starts at `start`; without one there is no number to go from, so the keyboard opens.
 * @param {HTMLElement} parent
 * @param {{ id: string, key: string, label: string, value: number | null, min: number,
 *   max: number, whole?: boolean, start?: number | null, less: string, more: string,
 *   step: (value: number, way: number) => number }} o */
export function stepField(parent, o) {
  const box = make("div", parent, "step-field");
  make("label", box, "", o.label).htmlFor = o.id;
  const button = (sign, way, name) => {
    const b = make("button", box, "step-button", sign);
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.onclick = () => {
      const now = i.valueAsNumber;
      if (Number.isFinite(now)) i.value = String(o.step(now, way));
      else if (o.start != null) i.value = String(o.start);
      else return i.focus();
      changed(i);
    };
  };
  button("−", -1, o.less);
  const i = /** @type {HTMLInputElement} */ (make("input", box));
  i.id = o.id;
  i.name = o.key;
  i.type = "number";
  i.inputMode = o.whole ? "numeric" : "decimal";
  i.step = o.whole ? "1" : "any";
  i.min = String(o.min);
  i.max = String(o.max);
  i.required = true;
  i.value = o.value == null ? "" : String(o.value);
  // Typing replaces the number; nobody wants to delete "37.5" with a sweaty thumb.
  // A digit typed before the selection arrives must not be replaced by the next one.
  i.onfocus = () => {
    const shown = i.value;
    requestAnimationFrame(() => {
      if (i.value === shown) i.select();
    });
  };
  button("+", 1, o.more);
  return i;
}

/** Reps left in the tank: 0 1 2 3 4+. `value` is the choice offered (null: none yet) and
 * `ask()` points at the chips when a set is saved without one. The field keeps the number
 * that is recorded, so an old record with more than 4 stays as it is until a chip is tapped.
 * @param {HTMLElement} parent
 * @param {{ t: (en: string, th: string) => string, value: number | null, target?: number }} o */
export function rirChips(parent, { t, value, target }) {
  const box = make("div", parent, "rir");
  box.setAttribute("role", "group");
  const head = make("div", box, "rir-head");
  const label = make("span", head);
  const said = t("Reps left in the tank (RIR)", "ยังทำต่อได้อีกกี่ครั้ง (RIR)");
  label.textContent = said;
  box.setAttribute("aria-label", said);
  if (target !== undefined)
    make(
      "small",
      head,
      "",
      t("target ", "เป้า ") + (target >= 4 ? "4+" : target),
    );
  const row = make("div", box, "chips");
  const field = /** @type {HTMLInputElement} */ (make("input", box));
  field.type = "hidden";
  field.name = "rir";
  field.value = value == null ? "" : String(value);
  const chips = [0, 1, 2, 3, 4].map((choice) => {
    const b = make("button", row, "chip", choice === 4 ? "4+" : String(choice));
    b.type = "button";
    b.onclick = () => {
      field.value = String(rirPicked(choice, target));
      changed(field);
    };
    return b;
  });
  const show = () => {
    const on = field.value === "" ? null : rirShown(Number(field.value));
    for (const [choice, b] of chips.entries())
      b.setAttribute("aria-pressed", String(choice === on));
    if (on === null) return;
    box.classList.remove("ask");
    label.removeAttribute("role");
    label.textContent = said;
  };
  field.oninput = show;
  show();
  return {
    ask() {
      box.classList.add("ask");
      label.setAttribute("role", "alert");
      label.textContent = t(
        "Pick how many more you could do",
        "แตะก่อนว่ายังไหวอีกกี่ครั้ง",
      );
      box.scrollIntoView({ block: "nearest" });
    },
  };
}
