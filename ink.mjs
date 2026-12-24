// The player card's figure: a pen drawing of the body whose trained muscles glow.
// Each view is one drawing (art/ink-<sex>-<view>.webp) and the same drawing lit twice:
// "-lit" for the muscles trained most, "-dim" for the next ones. The outlines in
// ink-paths.mjs cut the lit drawings to those muscles, and two blurred copies of them
// throw the light on what is around.
import { INK } from "./ink-paths.mjs";
import { volume, shiftDay } from "./engine.mjs";

/** Which drawn muscles stand for a muscle the app counts. */
const PART = {
  frontDelts: ["delts"],
  sideDelts: ["delts"],
  core: ["abs", "obliques"],
  serratus: ["obliques"],
  rotatorCuff: ["upperBack"],
  hipFlexors: ["abs"],
};
/** From behind the shoulder is drawn as one muscle. */
const BEHIND = { sideDelts: ["rearDelts"] };
const DAYS = 7,
  EACH = 3;

/** The muscles of the last seven days, most trained first: what glows and what is dim.
 * Counted like the 7-day volume in Player status.
 * @param {any[]} sets @param {any[]} library @param {string} date */
export function trainedMuscles(sets, library, date) {
  const from = shiftDay(date, 1 - DAYS);
  const order = Object.entries(
    volume(
      sets.filter((s) => s.date >= from && s.date <= date),
      library,
    ),
  )
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k]) => k);
  return { top: order.slice(0, EACH), next: order.slice(EACH, EACH * 2) };
}

/** Outline keys to light in one view. @param {string[]} keys @param {string} view */
export function drawnParts(keys, view, sex = "male") {
  const { paths } = INK[sex === "female" ? "female" : "male"][view];
  return [
    ...new Set(
      keys.flatMap((k) => (view === "back" && BEHIND[k]) || PART[k] || [k]),
    ),
  ].filter((k) => paths[k]);
}

let uid = 0;
/** @param {HTMLElement} parent
 * @param {{ sex?: string, view: "front" | "back", top: string[], next: string[], label: string }} o */
export function inkFigure(parent, { sex, view, top, next, label }) {
  const who = sex === "female" ? "female" : "male";
  const { w, h, paths } = INK[who][view];
  const lit = drawnParts(top, view, who),
    dim = drawnParts(next, view, who).filter((k) => !lit.includes(k));
  const outline = (keys) => keys.map((k) => paths[k]).join("");
  const id = "ink" + ++uid;
  const picture = (kind) =>
    `<image href="./art/ink-${who}-${view}${kind}.webp" width="${w}" height="${h}"/>`;
  const blur = (name, size) =>
    `<filter id="${id}${name}" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation="${size}"/></filter>`;
  const box = document.createElement("div");
  box.className = "ink-figure";
  box.innerHTML =
    `<svg viewBox="0 0 ${w} ${h}" role="img"><defs>${blur("w", 26)}${blur("n", 8)}` +
    `<clipPath id="${id}l"><path d="${outline(lit)}"/></clipPath>` +
    `<clipPath id="${id}d"><path d="${outline(dim)}"/></clipPath></defs>` +
    picture("") +
    (dim.length ? `<g clip-path="url(#${id}d)">${picture("-dim")}</g>` : "") +
    (lit.length
      ? `<g class="ink-glow"><path d="${outline(lit)}" fill="#1f8bff" filter="url(#${id}w)"/>` +
        `<path d="${outline(lit)}" fill="#6cc6ff" filter="url(#${id}n)"/></g>` +
        `<g clip-path="url(#${id}l)">${picture("-lit")}</g>`
      : "") +
    "</svg>";
  box.firstElementChild?.setAttribute("aria-label", label);
  parent.append(box);
  return box;
}
