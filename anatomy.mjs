// Training anatomy figure: real human proportions drawn as an ink plate.
// Muscles are light engraving on dark; worked muscles take a muted blue wash with
// the fibre lines still visible. Labels beside the figure name primary and
// secondary muscles, so the figure never relies on colour alone.
import { BODIES, FRAMES } from "./anatomy-data.mjs";

const NS = "http://www.w3.org/2000/svg";
/** App muscle keys → keys used in the outline data. Delts split front/side. */
const ALIAS = {
  frontDelts: ["delts:front"],
  sideDelts: ["delts:side", "rearDelts:side"],
  rearDelts: ["rearDelts"],
  core: ["obliques", "abs"],
  serratus: ["obliques"],
  rotatorCuff: ["upperBack"],
  hipFlexors: ["abs:low"],
};
const PLAIN = new Set(["skin", "hair", "tibialis"]);
/** Crop windows as fractions of the figure height, centred on the body's midline:
 * [top, bottom, width]. The same proportions for every body and every project. */
const CROPS = {
  upper: [0.109, 0.576, 0.434],
  lower: [0.453, 1.04, 0.418],
  full: [-0.03, 1.05, 0.5],
};
/** Muscles seen from both sides: the view where most of the muscle shows. */
const PREFER = {
  triceps: "back",
  calves: "back",
  forearms: "front",
  adductors: "front",
  obliques: "front",
  core: "front",
};
let uid = 0;

/** Which view shows a muscle key best. */
export function viewFor(keys) {
  let front = 0,
    back = 0;
  keys.forEach((k, i) => {
    const w = i === 0 ? 3 : 1;
    const f = partsFor("male", "front", k).length,
      b = partsFor("male", "back", k).length;
    if (f && b && PREFER[k]) {
      if (PREFER[k] === "back") back += w;
      else front += w;
    } else if (f && !b) front += w;
    else if (b && !f) back += w;
    else if (f && b) {
      front += w / 2;
      back += w / 2;
    }
  });
  return back > front ? "back" : "front";
}

function partsFor(sex, view, key) {
  const want = ALIAS[key] ?? [key];
  const out = [];
  const fr = FRAMES[sex][view];
  BODIES[sex][view].forEach((p, i) => {
    for (const w of want) {
      const [k, half] = w.split(":");
      if (p[0] !== k) continue;
      // Lowest abdominal segment, where the hip flexors pull.
      if (half === "low" && (p[3] - fr.top) / (fr.bottom - fr.top) < 0.47)
        continue;
      out.push([i, half === "front" || half === "side" ? half : "all"]);
    }
  });
  return out;
}

/**
 * Draw the figure.
 * @param {HTMLElement} parent
 * @param {{ primary?: string[], secondary?: string[], sex?: string, view?: string, label?: string }} o
 * @returns {{ view: string, svg: SVGSVGElement }}
 */
export function anatomyFigure(parent, o = {}) {
  const sex = o.sex === "female" ? "female" : "male";
  const primary = o.primary ?? [],
    secondary = (o.secondary ?? []).filter((k) => !primary.includes(k));
  const view = o.view || viewFor([...primary, ...secondary]);
  const body = BODIES[sex][view];
  const fr = FRAMES[sex][view],
    tall = fr.bottom - fr.top;
  // Highlight state per part: 2 primary, 1 secondary; delts may be split.
  const mark = new Map();
  const put = (keys, level) => {
    for (const k of keys)
      for (const [i, half] of partsFor(sex, view, k)) {
        const prev = mark.get(i) ?? {};
        prev[half] = Math.max(prev[half] ?? 0, level);
        mark.set(i, prev);
      }
  };
  put(secondary, 1);
  put(primary, 2);
  // Crop to the part of the body that matters.
  let minY = Infinity,
    maxY = -Infinity;
  for (const i of mark.keys()) {
    const bb = body[i][7];
    minY = Math.min(minY, (bb[1] - fr.top) / tall);
    maxY = Math.max(maxY, (bb[1] + bb[3] - fr.top) / tall);
  }
  const [c0, c1, cw] = !mark.size
    ? CROPS.full
    : maxY < 0.58
      ? CROPS.upper
      : minY > 0.45
        ? CROPS.lower
        : CROPS.full;
  // [x, y, width, height] in outline space, centred on this body's midline.
  const crop = [
    fr.mid - (cw * tall) / 2,
    fr.top + c0 * tall,
    cw * tall,
    (c1 - c0) * tall,
  ];
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", crop.map((n) => n.toFixed(1)).join(" "));
  svg.setAttribute("class", "anatomy");
  svg.setAttribute("role", "img");
  if (o.label) svg.setAttribute("aria-label", o.label);
  svg.dataset.view = view;
  const defs = document.createElementNS(NS, "defs");
  svg.append(defs);
  const id = "an" + ++uid;
  /** @param {string} tag @param {Record<string, any>} attrs @param {Element} [into] */
  const shape = (tag, attrs, into = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    into.append(e);
    return e;
  };
  // Fibre hatching, one pattern per angle (5° steps).
  const fibres = new Map();
  const fibre = (angle, dense) => {
    const a = ((Math.round(angle / 5) * 5) % 180) + (dense ? 1000 : 0);
    if (fibres.has(a)) return fibres.get(a);
    const pid = id + "f" + String(a).replace("-", "m");
    const gap = dense ? 4.6 : 5.6;
    const pat = shape(
      "pattern",
      {
        id: pid,
        patternUnits: "userSpaceOnUse",
        width: 24,
        height: gap * 2,
        patternTransform: "rotate(" + (a % 1000) + ")",
      },
      defs,
    );
    // Engraved fibres: a firm line and a broken lighter one, so the hatching
    // reads as pen work rather than a machined surface.
    shape(
      "line",
      {
        x1: 0,
        y1: 0.5,
        x2: 24,
        y2: 0.5,
        stroke: "#14171b",
        "stroke-width": 0.85,
      },
      pat,
    );
    shape(
      "path",
      {
        d: "M0 " + (gap + 0.5) + "h9m4 0h11",
        stroke: "#14171b",
        "stroke-width": 0.55,
        "stroke-opacity": 0.7,
      },
      pat,
    );
    fibres.set(a, pid);
    return pid;
  };
  // Shading across each muscle: dark edges, light belly (cylinder), as ink wash.
  // Paper-white engraving; worked muscles take a muted blue wash
  // (primary deeper, secondary greyer).
  const tones = {
    0: ["#5d6066", "#c4c6ca", "#eceded", "#cfd1d4", "#55585e"],
    1: ["#4a5560", "#98a7b4", "#c3ced8", "#a2b0bc", "#434d57"],
    2: ["#243749", "#5f86a6", "#93b4cf", "#6890b0", "#1f3040"],
    skin: ["#55585d", "#aeb0b4", "#d4d5d8", "#b5b7bb", "#4d5054"],
  };
  // Shadow hatching only where the wash is dark (muscle edges).
  const edges = (p) => {
    const [, , cx, cy, , wid, , , ang] = p;
    const r = ((ang + 90) * Math.PI) / 180,
      h = Math.max(14, wid / 2 + 2);
    const gid = id + "e" + ++uid,
      mid = id + "m" + ++uid;
    const g = shape(
      "linearGradient",
      {
        id: gid,
        gradientUnits: "userSpaceOnUse",
        x1: cx - Math.cos(r) * h,
        y1: cy - Math.sin(r) * h,
        x2: cx + Math.cos(r) * h,
        y2: cy + Math.sin(r) * h,
      },
      defs,
    );
    [
      [0, 1],
      [0.24, 0],
      [0.7, 0],
      [1, 1],
    ].forEach(([o, v]) => {
      shape("stop", { offset: o, "stop-color": v ? "#fff" : "#000" }, g);
    });
    const m = shape(
      "mask",
      {
        id: mid,
        maskUnits: "userSpaceOnUse",
        x: -1e4,
        y: -1e4,
        width: 2e4,
        height: 2e4,
      },
      defs,
    );
    shape("path", { d: p[1], fill: "url(#" + gid + ")" }, m);
    return mid;
  };
  const shade = (p, level, plain) => {
    const [, , cx, cy, , wid, , , ang] = p;
    const r = ((ang + 90) * Math.PI) / 180,
      h = Math.max(14, wid / 2 + 2);
    const gid = id + "g" + ++uid;
    const g = shape(
      "linearGradient",
      {
        id: gid,
        gradientUnits: "userSpaceOnUse",
        x1: cx - Math.cos(r) * h,
        y1: cy - Math.sin(r) * h,
        x2: cx + Math.cos(r) * h,
        y2: cy + Math.sin(r) * h,
      },
      defs,
    );
    const stops = plain ? tones.skin : tones[level];
    [0, 0.22, 0.5, 0.78, 1].forEach((o, i) => {
      shape("stop", { offset: o, "stop-color": stops[i] }, g);
    });
    return gid;
  };
  // Light from the upper left: a soft shadow on the right side of the figure.
  const lid = id + "light";
  const light = shape(
    "linearGradient",
    { id: lid, x1: 0, y1: 0, x2: 1, y2: 0.35 },
    defs,
  );
  shape(
    "stop",
    { offset: 0.35, "stop-color": "#000", "stop-opacity": 0 },
    light,
  );
  shape(
    "stop",
    { offset: 1, "stop-color": "#000", "stop-opacity": 0.42 },
    light,
  );
  // Feather the crop edges into the panel instead of a hard cut.
  const fid = id + "fade",
    fg = shape(
      "linearGradient",
      { id: fid + "g", x1: 0, y1: 0, x2: 0, y2: 1 },
      defs,
    );
  [
    [0, 0],
    [0.06, 1],
    [0.86, 1],
    [1, 0],
  ].forEach(([o, v]) => {
    shape("stop", { offset: o, "stop-color": v ? "#fff" : "#000" }, fg);
  });
  const fade = shape(
    "mask",
    {
      id: fid,
      maskUnits: "userSpaceOnUse",
      x: crop[0],
      y: crop[1],
      width: crop[2],
      height: crop[3],
    },
    defs,
  );
  shape(
    "rect",
    {
      x: crop[0],
      y: crop[1],
      width: crop[2],
      height: crop[3],
      fill: "url(#" + fid + "g)",
    },
    fade,
  );
  const plate = shape("g", { mask: "url(#" + fid + ")" });
  const ink = shape("g", { class: "an-ink" }, plate);
  body.forEach((p, i) => {
    const [key, d] = p;
    if (key === "hair") {
      shape(
        "path",
        { d, fill: "#16181b", stroke: "#060708", "stroke-width": 2 },
        ink,
      );
      return;
    }
    const plain = PLAIN.has(key);
    const m = mark.get(i);
    const split = key === "delts" || (key === "rearDelts" && m?.side);
    const draw = (level, clip) => {
      const attrs = clip ? { "clip-path": "url(#" + clip + ")" } : {};
      shape(
        "path",
        { d, fill: "url(#" + shade(p, level, plain) + ")", ...attrs },
        ink,
      );
      if (plain) return;
      shape(
        "path",
        {
          d,
          fill: "url(#" + fibre(p[4], level > 0) + ")",
          opacity: level === 2 ? 0.6 : 0.5,
          ...attrs,
        },
        ink,
      );
      // Cross-hatching in the shadowed edges.
      const hatch = shape(
        "g",
        { mask: "url(#" + edges(p) + ")", ...attrs },
        ink,
      );
      shape(
        "path",
        { d, fill: "url(#" + fibre(p[4] + 62, true) + ")", opacity: 0.75 },
        hatch,
      );
    };
    if (split && m) {
      // Front view deltoid: the half away from the midline is the lateral head.
      const bb = p[7],
        mid = bb[0] + bb[2] / 2,
        outer = p[2] < fr.mid;
      const halves = {
        side: outer ? [bb[0] - 5, mid] : [mid, bb[0] + bb[2] + 5],
      };
      halves.front = outer ? [mid, bb[0] + bb[2] + 5] : [bb[0] - 5, mid];
      for (const half of ["front", "side"]) {
        const cid = id + "c" + ++uid;
        const cp = shape("clipPath", { id: cid }, defs);
        const [x0, x1] = halves[half];
        shape(
          "rect",
          { x: x0, y: bb[1] - 5, width: x1 - x0, height: bb[3] + 10 },
          cp,
        );
        draw(Math.max(m[half] ?? 0, m.all ?? 0), cid);
      }
    } else draw(m ? Math.max(...Object.values(m)) : 0);
    // Ink contour: heavier than the fibres, like a pen outline.
    shape(
      "path",
      {
        d,
        fill: "none",
        stroke: "#050607",
        "stroke-width": m ? 2.6 : 2.1,
        "stroke-linejoin": "round",
      },
      ink,
    );
    if (m) ink.lastElementChild?.setAttribute("data-muscle", key);
  });
  // Shadow side, then a thin rim light on the worked muscles.
  const bodyClip = shape("clipPath", { id: id + "body" }, defs);
  for (const p of body) shape("path", { d: p[1] }, bodyClip);
  shape(
    "rect",
    {
      x: crop[0],
      y: crop[1],
      width: crop[2],
      height: crop[3],
      fill: "url(#" + lid + ")",
      "clip-path": "url(#" + id + "body)",
      "pointer-events": "none",
    },
    plate,
  );
  parent.append(svg);
  return { view, svg };
}
