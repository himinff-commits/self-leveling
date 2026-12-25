// Swipe left / right between the pages of the phone's bottom bar. The rules live in pure
// functions (tests/swipe.test.mjs); watchSwipe() only listens and moves the page.
/** Pages of the bottom bar, in the order they stand there. */
export const TABS = ["home", "training", "food", "status"];
/** The phone's own "back" gesture starts at the screen edge: leave that strip alone. */
export const EDGE = 24;
/** Movement before the finger's direction is decided. */
const SLOP = 10;
/** The page that a move of `dx` leads to (finger to the left = the next page), or null. */
export function neighbour(page, dx) {
  const i = TABS.indexOf(page);
  if (i < 0 || !dx) return null;
  return TABS[i + (dx < 0 ? 1 : -1)] ?? null;
}
/** "x" = sideways, "y" = scrolling, "" = too early to tell. Scrolling wins when unclear. */
export function axis(dx, dy) {
  if (Math.hypot(dx, dy) < SLOP) return "";
  return Math.abs(dx) > Math.abs(dy) * 1.5 ? "x" : "y";
}
/** Far enough, or a short quick flick, and still going that way when the finger lifts. */
export function passes(dx, ms, width, lastDx = dx) {
  const far = Math.abs(dx);
  if (lastDx && Math.sign(lastDx) !== Math.sign(dx)) return false;
  return far > Math.min(110, width * 0.28) || (far > 36 && far / ms > 0.45);
}
const scrollsSideways = (e) =>
  e.scrollWidth > e.clientWidth + 1 &&
  /auto|scroll/.test(getComputedStyle(e).overflowX);
/** The field being typed in, sliders and sideways scrollers keep the finger for themselves.
 * A field nobody is typing in does nothing with a sideways drag, so the page may have it. */
function taken(target, main) {
  for (let e = target; e && e !== main; e = e.parentElement)
    if (
      e === document.activeElement ||
      e.matches("input[type=range], [contenteditable]") ||
      scrollsSideways(e)
    )
      return true;
  return false;
}
/**
 * @param {{ main: HTMLElement, dock: HTMLElement, page: () => string,
 *   allowed: () => boolean, unsaved: () => boolean, warn: () => void,
 *   go: (page: string) => void }} app
 */
export function watchSwipe({ main, dock, page, allowed, unsaved, warn, go }) {
  /** @type {null | { x: number, y: number, at: number, way: string, dx: number,
   *   last: number, from: string }} */
  let drag = null;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mark = (to) => {
    for (const b of dock.children)
      b.classList.toggle(
        "swipe-to",
        Boolean(to) && /** @type {HTMLElement} */ (b).dataset.page === to,
      );
  };
  const place = (x) => {
    main.style.transform = x ? `translateX(${x}px)` : "";
  };
  /** Slide `main` from one place to another; it always ends without a transform, because a
   * transform changes what fixed and sticky things inside are measured against. */
  const slide = (from, to, ms) => {
    place(0);
    if (still() || !main.animate) return Promise.resolve();
    const move = main.animate(
      [
        { transform: `translateX(${from}px)`, opacity: from && !to ? 0.4 : 1 },
        { transform: `translateX(${to}px)`, opacity: to ? 0.4 : 1 },
      ],
      { duration: ms, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    // A phone that drops frames, or leaves the app halfway, must not leave the page aside.
    return Promise.race([
      move.finished.catch(() => {}),
      new Promise((r) => setTimeout(r, ms + 120)),
    ]).then(() => move.cancel());
  };
  const settle = () => {
    document.body.classList.remove("swiping");
    mark(null);
  };
  const giveUp = () => {
    const at = drag?.way === "x" ? drag.dx : 0;
    drag = null;
    if (at) slide(at, 0, 180).then(settle);
    else settle();
  };
  main.addEventListener(
    "touchstart",
    (e) => {
      if (drag) giveUp();
      const p = e.touches[0];
      if (
        e.touches.length > 1 ||
        p.clientX < EDGE ||
        p.clientX > innerWidth - EDGE ||
        !TABS.includes(page()) ||
        getComputedStyle(dock).display === "none" ||
        !allowed() ||
        taken(/** @type {Element} */ (e.target), main) ||
        !getSelection()?.isCollapsed
      )
        return;
      drag = {
        x: p.clientX,
        y: p.clientY,
        at: e.timeStamp,
        way: "",
        dx: 0,
        last: 0,
        from: page(),
      };
    },
    { passive: true },
  );
  main.addEventListener(
    "touchmove",
    (e) => {
      if (!drag) return;
      const p = e.touches[0];
      const dx = p.clientX - drag.x,
        dy = p.clientY - drag.y;
      if (e.touches.length > 1 || drag.from !== page()) return giveUp();
      if (!drag.way) {
        drag.way = axis(dx, dy);
        if (drag.way === "x") document.body.classList.add("swiping");
      }
      if (drag.way === "y") drag = null;
      if (!drag?.way) return;
      // The page belongs to the finger now: no scrolling under it.
      if (e.cancelable) e.preventDefault();
      const to = neighbour(drag.from, dx);
      // The first and last page give a little and spring back.
      const shown = to && !unsaved() ? dx : dx * 0.2;
      if (shown !== drag.dx) drag.last = shown - drag.dx;
      drag.dx = shown;
      if (!still()) place(shown);
      mark(to && passes(dx, Infinity, innerWidth) ? to : null);
    },
    { passive: false },
  );
  main.addEventListener("touchcancel", giveUp);
  main.addEventListener("touchend", async (e) => {
    if (!drag) return;
    const { x, at, way, from, last, dx: shown } = drag;
    if (way !== "x") return giveUp();
    // The finger lifted after a swipe: that is not a tap on what was under it.
    if (e.cancelable) e.preventDefault();
    const dx = e.changedTouches[0].clientX - x;
    const to = neighbour(from, dx);
    if (
      !to ||
      from !== page() ||
      !passes(dx, e.timeStamp - at, innerWidth, last)
    )
      return giveUp();
    if (unsaved()) {
      giveUp();
      return warn();
    }
    drag = null;
    const side = Math.sign(dx) * innerWidth;
    mark(to);
    await slide(shown, side * 0.6, 110);
    // Something else (a tap on the bar, the back gesture) changed the page meanwhile.
    if (page() !== from || !allowed()) return settle();
    go(to);
    await slide(-side * 0.35, 0, 200);
    settle();
  });
}
