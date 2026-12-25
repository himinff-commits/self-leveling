import { liftAttribute, bodyweightBest, bodyweightText } from "./rank.mjs";
import { estimateStrength, powerliftRecord } from "./engine.mjs";
export function node(parent, tag, text = "", cls = "") {
  const e = document.createElement(tag);
  if (text !== "") e.textContent = text;
  if (cls) e.className = cls;
  parent.append(e);
  return e;
}
export function action(p, label, callback, cls = "") {
  const b = node(p, "button", label, cls);
  b.type = "button";
  b.addEventListener("click", callback);
  return b;
}
const paths = {
  shield: "M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z",
  pause: "M8 5v14 M16 5v14",
  play: "M7 4l13 8-13 8z",
  home: "M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z",
  status: "M5 20V12 M10 20V6 M15 20v-9 M20 20V4",
  training: "M3 9v6 M6 7v10 M18 7v10 M21 9v6 M6 12h12",
  more: "M5 12h.01 M12 12h.01 M19 12h.01",
  chevron: "M9 5l7 7-7 7",
  back: "M15 5l-7 7 7 7",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  dots: "M5 12h.01 M12 12h.01 M19 12h.01",
  library: "M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3z M12 7v14",
  food: "M7 3v8 M4.5 3v5a2.5 2.5 0 0 0 5 0V3 M7 11v10 M17 21V3c-2.2 1.2-3.5 3.6-3.5 7v3H17",
  recovery: "M2 12h5l3-8 4 16 3-8h5",
  transformation: "M12 2l9 10-9 10-9-10z M8 13l4-6 4 6 M12 7v11",
  progress: "M3 4v16h18 M6 15l4-4 3 2 6-8",
  science: "M8 3h8 M10 3v7L4 19q0 2 2 2h12q2 0 2-2l-6-9V3 M7 15h10",
  settings: "M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M9 15v6",
  close: "M6 6l12 12 M18 6L6 18",
  phone:
    "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z M10.5 18h3 M12 7v3l2 1.4",
  swap: "M4 8h15 M15 4l4 4-4 4 M20 16H5 M9 12l-4 4 4 4",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  user: "M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0 M4 21v-2a8 8 0 0 1 16 0v2",
  target:
    "M12 2v4 M12 18v4 M2 12h4 M18 12h4 M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0",
  check: "M3 12l6 6 12-13",
  clock: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 6v6l4 2",
  flame:
    "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z",
};
export function icon(p, key) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "ui-icon");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<path fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" d="' +
    (paths[key] || paths.target) +
    '"/>';
  p.prepend(svg);
  return svg;
}
export function meter(p, value, max) {
  const bar = node(p, "div", "", "track");
  const mark = node(bar, "i");
  mark.style.width =
    Math.min(100, Math.max(0, (100 * (value || 0)) / (max || 1))) + "%";
  bar.setAttribute("aria-hidden", "true");
  return bar;
}
export function crest(p, rank) {
  const badge = node(p, "span", "", "crest rank-" + rank);
  node(badge, "span", rank, "crest-l");
  return badge;
}
const CRYSTAL = {
  // Obsidian: ranks are told apart by tone and letter, not hue.
  E: ["#f1f2f3", "#9da1a7", "#3b3e43"],
  D: ["#f1f2f3", "#a9adb3", "#44474c"],
  C: ["#f4f5f6", "#b6bac0", "#4c5056"],
  B: ["#f6f7f8", "#c3c7cc", "#55595f"],
  A: ["#f8f8f9", "#cfd2d6", "#5e6268"],
  S: ["#fafafa", "#dcdee1", "#686c72"],
  SS: ["#fcfcfc", "#e7e9eb", "#72767c"],
  SSS: ["#ffffff", "#f1f2f3", "#7d8187"],
};
let crystalId = 0;
/** Crystal rank letter for the player license (the sidebar keeps the system-window badge). */
export function crystalCrest(p, rank) {
  const [a, b, c] = CRYSTAL[rank] || CRYSTAL.E;
  const id = "cr" + crystalId++;
  const size = rank.length === 1 ? 58 : rank.length === 2 ? 44 : 34;
  const y = 50 + size * 0.36;
  const text = (extra) =>
    `<text x="48" y="${y}" text-anchor="middle" font-family="SL Blade, Georgia, serif" font-weight="900" font-size="${size}" ${extra}>${rank}</text>`;
  const badge = node(p, "span", "", "crest-crystal");
  badge.setAttribute("role", "img");
  badge.setAttribute(
    "aria-label",
    (document.documentElement.lang === "th" ? "แรงก์ " : "Rank ") + rank,
  );
  badge.innerHTML = `<svg viewBox="0 0 96 96" aria-hidden="true"><defs>
<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="${b}"/><stop offset=".55" stop-color="${a}"/><stop offset=".75" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<clipPath id="${id}t">${text("")}</clipPath>
<filter id="${id}f"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="${b}" flood-opacity=".7"/></filter></defs>
<polygon points="58,30 92,4 70,40" fill="url(#${id}g)" opacity=".85"/><polygon points="36,64 6,90 30,58" fill="url(#${id}g)" opacity=".85"/><polygon points="66,52 88,40 72,60" fill="url(#${id}g)" opacity=".7"/>
<g filter="url(#${id}f)">${text(`fill="url(#${id}g)" stroke="${a}" stroke-width="1.2"`)}
<g clip-path="url(#${id}t)" opacity=".45"><polygon points="0,0 60,0 20,50" fill="#fff"/><polygon points="96,20 96,96 50,60" fill="${c}"/><polygon points="20,96 48,40 70,96" fill="${a}"/><line x1="0" y1="70" x2="96" y2="20" stroke="#fff"/><line x1="10" y1="10" x2="80" y2="90" stroke="${c}"/></g></g>
<rect x="24" y="86" width="48" height="5" fill="#b4b7bc"/><rect x="18" y="90" width="60" height="4" fill="#5f6268"/></svg>`;
  return badge;
}
export function metric(p, label, value) {
  const cell = node(p, "div", "", "stat");
  node(cell, "small", label);
  node(cell, "strong", value);
  return cell;
}
const axes = [
  ["PUSH", "ดัน", "bench-press"],
  ["PULL", "ดึง", "cable-row"],
  ["HINGE", "พับสะโพก", "deadlift"],
  ["LEGS", "ขา", "squat"],
  ["PULL-UPS", "ดึงข้อ", "pull-up"],
];
export function goodSets(state, date) {
  return state.sets.filter(
    (s) => s.date <= date && !s.warmup && !s.pain && s.technique,
  );
}
/** @type {Record<string, Intl.DateTimeFormat>} */
const formats = {};
/** "Mon 24 Feb" in the player's language, with the year when it is not this one. The
 * formatters are kept: building one per row made long lists slow. */
export function dateText(iso, t) {
  const day = new Date(iso + "T12:00:00");
  const year = day.getFullYear() !== new Date().getFullYear();
  const locale = t("en-GB", "th-TH");
  formats[locale + year] ??= new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(year ? { year: "2-digit" } : {}),
  });
  return formats[locale + year].format(day);
}
export function records(state, date) {
  const best = new Map(),
    out = [];
  for (const s of goodSets(state, date)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))) {
    const value = s.load ? estimateStrength(s.load, s.reps) : s.reps;
    if (value === null) continue;
    const key = s.exercise + (s.load ? " / kg" : " / reps");
    if (value > (best.get(key) || 0)) {
      best.set(key, value);
      out.push({ ...s, value });
    }
  }
  return out.reverse();
}
/** Best relative strength per radar axis (× bodyweight; pull-up in reps), null when unlogged. */
export function strengthValues(state, date, weight) {
  return axes.map(([, , id]) => axisValue(state, date, weight, id));
}
/** Pull-ups use bodyweight-rep equivalents so added load counts. */
function axisValue(state, date, weight, id) {
  const ss = goodSets(state, date).filter((s) => s.exercise === id);
  if (id === "pull-up") return bodyweightBest(ss, id, weight)?.reps ?? null;
  const vals = ss
    .map((s) => estimateStrength(s.load, s.reps))
    .filter((v) => v !== null);
  return vals.length ? Math.max(...vals) / weight : null;
}
/** Status-row text for the pull-up axis ("12 reps" or "BW+20 × 5"). */
export function pullUpText(state, date, weight) {
  const th = state.lang === "th";
  const b = bodyweightBest(
    goodSets(state, date).filter((s) => s.exercise === "pull-up"),
    "pull-up",
    weight,
  );
  return b ? bodyweightText(b, th) : null;
}
export const radarAxes = axes;
export function strengthRadar(p, { state, date, weight, t }) {
  const values = axes.map(([, , id]) => axisValue(state, date, weight, id));
  const area = node(p, "div", "", "radar-area"),
    ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  area.append(svg);
  svg.setAttribute("viewBox", "0 0 292 192");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    t("Five-axis strength record", "สถิติความแข็งแรงห้าแกน"),
  );
  function shape(name, attrs) {
    const e = document.createElementNS(ns, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    svg.append(e);
    return e;
  }
  function pt(i, r) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    return [146 + r * Math.cos(a), 96 + r * Math.sin(a)];
  }
  for (const r of [15, 30, 45, 60, 75])
    shape("polygon", {
      points: axes.map((_, i) => pt(i, r).join(",")).join(" "),
      fill: r === 75 ? "#2773a510" : "none",
      stroke: "#33363b",
      "stroke-width": 0.7,
    });
  axes.forEach((a, i) => {
    const [x, y] = pt(i, 75);
    shape("line", { x1: 146, y1: 96, x2: x, y2: y, stroke: "#33363b" });
    const [tx, ty] = pt(i, 89);
    const label = shape("text", {
      x: tx,
      y: ty + 3,
      "text-anchor": i === 0 ? "middle" : tx > 146 ? "start" : "end",
      fill: "#b9bcc1",
      "font-size": 10.5,
      "font-family": "sans-serif",
    });
    label.textContent = t(a[0], a[1]);
  });
  const points = values.map((v, i) =>
    pt(i, v === null ? 0 : 75 * Math.min(v / (i === 4 ? 20 : 2), 1)),
  );
  if (values.every((v) => v !== null))
    shape("polygon", {
      points: points.map((p) => p.join(",")).join(" "),
      fill: "#438cff55",
      stroke: "#e3e5e8",
      "stroke-width": 2,
    });
  values.forEach((v, i) => {
    if (v !== null)
      shape("circle", {
        cx: points[i][0],
        cy: points[i][1],
        r: 3.5,
        fill: "#f2f3f5",
      });
  });
  const chooser = node(p, "div", "", "axis-choices"),
    out = node(p, "output", "", "axis-output");
  axes.forEach((a, i) => {
    const b = action(chooser, t(a[0], a[1]), () => choose(i));
    b.setAttribute("aria-pressed", "false");
  });
  function choose(i) {
    Array.from(chooser.children).forEach((b, j) => {
      b.setAttribute("aria-pressed", String(i === j));
    });
    out.textContent =
      t(axes[i][0], axes[i][1]) +
      "  ·  " +
      (values[i] === null
        ? t("Awaiting working sets", "รอบันทึกเซตจริง")
        : values[i].toFixed(i === 4 ? 0 : 2) +
          (i === 4 ? t(" reps", " ครั้ง") : t(" × BW", " เท่าน้ำหนักตัว")));
  }
  choose(
    values.findIndex((v) => v !== null) < 0
      ? 0
      : values.findIndex((v) => v !== null),
  );
}
export function ring(p, label, value, goal, unit) {
  const s = node(p, "div", "", "ring-stat"),
    g = node(s, "div", "", "ring");
  g.style.setProperty(
    "--fill",
    Math.max(0, Math.min(100, ((value || 0) / goal) * 100)) + "%",
  );
  const shown = (n) => Math.round(n).toLocaleString("en-GB");
  node(g, "b", value == null ? "—" : shown(value));
  node(s, "strong", label);
  node(s, "small", goal ? "/ " + shown(goal) + " " + unit : unit);
  return s;
}

export function strengthPanel(parent, context) {
  const { state, date, t } = context;
  const choices = node(parent, "div", "", "lift-switch");
  const content = node(parent, "div");
  const views = [
    ["Stats", t("Stats", "ค่าสถานะ")],
    ["Radar", t("Radar", "เรดาร์")],
  ];
  const buttons = views.map(([name, label]) =>
    action(choices, label, () => show(name)),
  );
  function show(name) {
    sessionStorage.setItem("strength-view", name);
    views.forEach(([key], i) => {
      buttons[i].setAttribute("aria-pressed", String(key === name));
    });
    content.replaceChildren();
    if (name === "Radar") return strengthRadar(content, context);
    const card = node(content, "div", "", "lift-window");
    const header = node(card, "header", "", "attribute-header");
    node(header, "strong", "POWERLIFTING");
    node(header, "span", t("Player attributes", "ค่าสถานะผู้เล่น"));
    const rows = node(card, "div", "", "attribute-rows");
    let hasRecord = false;
    for (const [id, en, th] of [
      ["squat", "Squat", "สควอต"],
      ["bench-press", "Bench Press", "เบนช์เพรส"],
      ["deadlift", "Deadlift", "เดดลิฟต์"],
    ]) {
      const best = powerliftRecord(state, date, id);
      const attribute = best
        ? liftAttribute(id, best.ratio, state.profile?.sex)
        : null;
      const row = node(rows, best ? "details" : "div", "", "attribute-row");
      const line = node(row, best ? "summary" : "div", "", "attribute-line");
      node(line, "b", t(en, th));
      const grade = node(line, "strong", attribute?.grade ?? "—");
      grade.setAttribute(
        "aria-label",
        t("Game grade ", "เกรดในเกม ") + grade.textContent,
      );
      const track = node(line, "span", "", "attribute-meter");
      track.setAttribute("aria-hidden", "true");
      node(track, "i").style.width = (attribute?.score ?? 0) + "%";
      if (!best) continue;
      hasRecord = true;
      if (attribute.score >= 74) row.classList.add("exceptional");
      node(line, "small", best.ratio.toFixed(2) + "×");
      node(
        row,
        "p",
        (best.set.baseline
          ? t("Baseline (self-reported) · ", "ค่าเริ่มต้น (กรอกเอง) · ")
          : "") +
          (best.set.reps > 1 ? t("Estimated 1RM", "ประมาณ 1RM") : "1RM") +
          " · " +
          best.set.load +
          t(" kg × ", " กก. × ") +
          best.set.reps +
          t(" · BW ", " · น้ำหนักตัว ") +
          best.weight +
          t(" kg", " กก.") +
          (best.measured ? "" : t(" (profile)", " (โปรไฟล์)")),
      );
    }
    node(
      card,
      "footer",
      hasRecord
        ? t(
            "Game grades · select a lift for its record",
            "เกรดในเกม · แตะท่าเพื่อดูน้ำหนักที่ใช้",
          )
        : t("Awaiting working sets", "รอบันทึกเซตจริง"),
    );
  }
  show(sessionStorage.getItem("strength-view") === "Radar" ? "Radar" : "Stats");
}

/** Short build id from the release query on this module, e.g. "7cf337". */
export const buildId =
  new URL(import.meta.url).searchParams.get("release")?.slice(-12, -6) || "dev";
