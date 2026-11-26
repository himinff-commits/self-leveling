/** Exercise illustration with bilingual phase labels, muscle legend and a tap-to-zoom viewer.
 * The SVGs carry no text, so every label follows the app language and stays readable on phones. */
import { artMeta } from "./art-meta.mjs";
import { muscleLabel } from "./exercises.mjs";

function make(tag, parent, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  parent.append(n);
  return n;
}

function frame(parent, e, t) {
  const meta = artMeta[e.id] || { phases: [], warn: [] };
  const box = make("div", parent, undefined, "art-frame");
  const img = make("img", box);
  img.src = e.illustration;
  img.loading = "lazy";
  img.alt = t(e.name, e.nameTh);
  const phases = make("div", box, undefined, "art-phases");
  meta.phases.forEach(([en, th], i) => {
    make(
      "span",
      phases,
      "0" + (i + 1) + " · " + t(en, th),
      meta.warn[i] ? "warn" : "",
    );
  });
  return box;
}

function legend(parent, e, t) {
  const meta = artMeta[e.id] || { assist: [], contra: [] };
  const row = make("div", parent, undefined, "art-legend");
  const chip = (g, tier) =>
    make("span", row, t(...muscleLabel(g)), "chip " + tier);
  chip(e.primary, "primary");
  for (const g of e.secondary) chip(g, "secondary");
  for (const g of [...meta.assist, ...meta.contra]) chip(g, "assist");
  if (meta.unilateral)
    make("span", row, t("Working side only", "ข้างที่ทำงานเท่านั้น"), "uni");
  return row;
}

let viewer;
function open(e, t) {
  if (!viewer) {
    viewer = document.createElement("dialog");
    viewer.className = "art-viewer";
    viewer.addEventListener("click", (ev) => {
      if (ev.target === viewer) viewer.close();
    });
    document.body.append(viewer);
  }
  viewer.replaceChildren();
  const head = make("div", viewer, undefined, "art-viewer-head");
  make("strong", head, t(e.name, e.nameTh));
  const close = make("button", head, t("Close", "ปิด"), "art-close");
  close.type = "button";
  close.onclick = () => viewer.close();
  motion(frame(viewer, e, t), e, t, true);
  legend(viewer, e, t);
  make(
    "p",
    viewer,
    t(
      "Bright = primary · blue = secondary · dashed = stabiliser",
      "สว่าง = กล้ามหลัก · น้ำเงิน = กล้ามรอง · เส้นประ = กล้ามช่วยพยุง",
    ),
    "art-key",
  );
  try {
    viewer.showModal();
  } catch {
    viewer.setAttribute("open", "");
  }
}

/** Two-frame motion: the start and end panels of the illustration crossfade in a loop,
 * so the movement (pull down, press up…) is visible without a video. */
function motion(box, e, t, autoplay) {
  const stage = make("div", box, undefined, "art-motion");
  stage.setAttribute("role", "img");
  stage.setAttribute(
    "aria-label",
    t("Animated movement: ", "แอนิเมชันท่า: ") + t(e.name, e.nameTh),
  );
  for (const side of ["start", "end"]) {
    const f = make("div", stage, undefined, "art-motion-frame " + side);
    f.style.backgroundImage = 'url("' + e.illustration + '")';
  }
  const toggle = make("button", box, "", "art-play");
  toggle.type = "button";
  const set = (on) => {
    box.classList.toggle("playing", on);
    toggle.textContent = on
      ? t("■ Still", "■ หยุด")
      : t("▶ Play movement", "▶ ดูท่าเคลื่อนไหว");
    toggle.setAttribute("aria-pressed", String(on));
  };
  toggle.onclick = (ev) => {
    ev.stopPropagation();
    set(!box.classList.contains("playing"));
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  set(autoplay && !calm);
}

/** Render an illustration. compact = library card (no legend; chips shown by the card).
 * autoplay = start the movement loop immediately (used in the workout view). */
export function exerciseArt(
  parent,
  e,
  t,
  { compact = false, autoplay = false } = {},
) {
  const fig = make(
    "figure",
    parent,
    undefined,
    "art" + (compact ? " compact" : ""),
  );
  const box = frame(fig, e, t);
  // In library cards the button sits on the card corner so it never covers the figures.
  const zoom = make("button", compact ? fig : box, "⤢", "art-zoom");
  zoom.type = "button";
  zoom.setAttribute("aria-label", t("Enlarge illustration", "ขยายภาพ"));
  const go = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    open(e, t);
  };
  zoom.onclick = go;
  box.querySelector("img").onclick = go;
  // Library cards loop by default so the movement reads at a glance.
  motion(box, e, t, compact || autoplay);
  if (!compact) legend(fig, e, t);
  return fig;
}
