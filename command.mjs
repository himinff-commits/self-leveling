import {
  node,
  action,
  icon,
  meter,
  metric,
  crest,
  crystalCrest,
  pullUpText,
  strengthPanel,
  strengthValues,
  radarAxes,
  records,
  ring,
} from "./interface.mjs";
import {
  activeProject,
  refs,
  presetTargets,
  priorityText,
} from "./transformation.mjs";
import { nutrition, readiness, withBaseline } from "./engine.mjs";
import { hunterProfile, PORTRAITS, BUILDS } from "./rank.mjs";
import { exercises, loadText } from "./exercises.mjs";
const SHADOW_ART = [
  "toji-license",
  "jinwoo-license",
  "baki-license",
  "wayne-license",
  "player-female",
  "player",
];
export function command(c) {
  const {
      main,
      state,
      t,
      date,
      go,
      xp,
      context,
      currentWeight,
      totals,
      onDate,
      days,
      phaseNames,
      reasons,
      save,
    } = c,
    p = state.profile,
    project = activeProject(state),
    player = p ? xp() : { level: 1, xp: 0, rank: "E" },
    weight = p ? currentWeight() : null;
  const phase = t(...phaseNames[state.phase?.level ?? 0]),
    total = totals(date),
    target = p ? nutrition(p, weight) : null,
    ref = refs.find((r) => r[0] === project.ref);
  const columns = node(main, "div", "", "command-layout"),
    left = node(columns, "div", "", "command-primary"),
    right = node(columns, "aside", "", "command-rail");
  const hero = node(left, "section", "", "player-hero status-hero");
  const latest = (k) =>
    state.measures
      .filter((m) => m.date <= date && m[k])
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.[k] ?? null;
  const suggested = presetTargets[project.ref];
  let gaps = [];
  if (p) {
    const waist = latest("waist"),
      shoulder = latest("shoulder"),
      arm = latest("arm"),
      now = weight || p.weight;
    const ratio = project.shoulder ?? suggested?.shoulder ?? null;
    const tShoulder =
      ratio && waist && shoulder ? Math.max(shoulder, ratio * waist) : null;
    const armGoal =
      arm && tShoulder
        ? arm *
          Math.sqrt(tShoulder / shoulder) *
          Math.sqrt(Math.max(1, (p.target || now) / now))
        : null;
    gaps = [
      [
        t("Shoulder / waist", "ไหล่ / เอว"),
        waist && shoulder ? (shoulder / waist).toFixed(2) : "—",
        ratio ? ratio.toFixed(2) : "—",
      ],
      [t("Body weight", "น้ำหนักตัว"), now + " kg", (p.target ?? "—") + " kg"],
      [
        t("Arm", "รอบแขน"),
        arm ? arm + " cm" : "—",
        armGoal ? armGoal.toFixed(1) + " cm" : "—",
      ],
    ];
  }
  const win = node(hero, "div", "", "status-window");
  const title = node(win, "div", "", "status-title");
  node(title, "i", "!");
  node(title, "span", t("STATUS", "สถานะ"));
  const grid = node(win, "div", "", "status-grid");
  const id = node(grid, "div", "", "status-id");
  node(id, "small", t("Job", "อาชีพ"));
  node(id, "strong", project.name);
  node(
    id,
    "small",
    t("Phase ", "ระยะที่ ") +
      String((state.phase?.level ?? 0) + 1).padStart(2, "0") +
      " · " +
      phase,
    "phase-line",
  );
  const level = node(id, "div", "", "status-level");
  node(level, "small", t("Player level", "ระดับผู้เล่น"));
  node(level, "b", String(player.level).padStart(2, "0"));
  if (p) node(level, "small", c.dedicationText(true), "dedication");
  const ex = node(id, "div", "", "xp-line");
  node(ex, "span", player.xp + " XP");
  node(ex, "small", " / " + player.level * 300 + " XP");
  meter(id, player.xp % 300, 300);
  const next = p ? "status" : "settings";
  const open = action(
    id,
    p ? t("Player status", "สถานะผู้เล่น") : t("Set up player", "ตั้งค่าผู้เล่น"),
    () => go(next),
    "hero-link",
  );
  icon(open, "arrow");
  const hunter = p
    ? hunterProfile(withBaseline(state, date), date, weight)
    : null;
  const card = node(hero, "div", "", "player-card");
  const art = node(card, "div", "", "card-art");
  // Female players get the female player art; the preset references are all male characters.
  const female = p?.sex === "female";
  const hasPortrait =
    !female && ["toji", "jinwoo", "baki", "wayne"].includes(project.ref);
  const portrait =
    project.image ||
    (female
      ? "art/player-female.webp"
      : hasPortrait
        ? "art/" + project.ref + "-license.webp"
        : PORTRAITS[hunter?.build ?? "average"]);
  art.style.backgroundImage = 'url("' + portrait + '")';
  if (hasPortrait || project.image) art.classList.add("reference-license");
  else if (hunter) art.dataset.build = t(...BUILDS[hunter.build]);
  // Shadow mode: show the portrait as a silhouette when others might see the screen.
  if (state.cardShadow) {
    card.classList.add("shadow-mode");
    // Prebuilt silhouettes keep the scene and black out only the character.
    const shadowArt = SHADOW_ART.find((a) => portrait.endsWith(a + ".webp"));
    if (shadowArt) {
      art.style.backgroundImage = 'url("art/' + shadowArt + '-shadow.webp")';
      art.classList.add("silhouette");
    }
  }
  const shade = action(
    card,
    state.cardShadow ? t("Show art", "โชว์รูป") : t("Shadow", "โหมดเงา"),
    () =>
      save((s) => {
        s.cardShadow = !s.cardShadow;
      }),
    "shadow-toggle",
  );
  shade.setAttribute("aria-pressed", String(Boolean(state.cardShadow)));
  const cardInfo = node(card, "div", "", "card-info");
  const cardText = node(cardInfo, "div");
  node(cardText, "small", t("Player license", "บัตรผู้เล่น"));
  node(cardText, "strong", project.name);
  node(
    cardText,
    "span",
    "LV." + String(player.level).padStart(2, "0") + " · " + player.xp + " XP",
  );
  crystalCrest(cardInfo, hunter?.rank ?? "E");
  const statsBox = node(grid, "div", "", "status-stats");
  const values = p
    ? strengthValues(withBaseline(state, date), date, weight)
    : radarAxes.map(() => null);
  radarAxes.forEach(([en, th], i) => {
    const row = node(statsBox, "div", "", "stat-row");
    node(row, "span", t(en, th));
    const v = values[i];
    node(
      row,
      "b",
      v === null
        ? "—"
        : i === 4
          ? pullUpText(withBaseline(state, date), date, weight)
          : v.toFixed(2) + t("× BW", " เท่าน้ำหนักตัว"),
    );
  });
  if (gaps.length) {
    node(statsBox, "small", t("NEXT FORM", "ร่างถัดไป"), "gap-title");
    for (const [label, a, b] of gaps) {
      const row = node(statsBox, "div", "", "stat-row gap");
      node(row, "span", label);
      node(row, "b", a + " → " + b);
    }
    if (!project.shoulder && suggested)
      node(
        statsBox,
        "small",
        t(
          "Preset suggestion · edit in Transformation",
          "ค่าแนะนำจากพรีเซ็ต · แก้ได้ในหน้าโปรเจกต์เปลี่ยนแปลง",
        ),
        "muted-note",
      );
  }
  const day = p ? context() : null;
  const ops = node(left, "section", "", "daily-ops");
  heading(ops, t("Daily operations", "ภารกิจวันนี้"), "training");
  const tiles = node(ops, "div", "", "op-grid");
  for (const [key, title, value, meta] of [
    [
      "training",
      t("Training mission", "ภารกิจฝึก"),
      day ? t(...days[day.plan.day]) : "—",
      day?.plan.minutes
        ? day.plan.minutes + " min"
        : t("Session plan", "แผนการฝึก"),
    ],
    [
      "food",
      t("Nutrition", "โภชนาการ"),
      Math.round(total.kcal) + " kcal",
      p
        ? t("Target ", "เป้าหมาย ") + p.kcal + " kcal"
        : t("Set your target", "ตั้งเป้าหมาย"),
    ],
    [
      "recovery",
      t("Recovery", "การฟื้นตัว"),
      day?.r.score != null
        ? day.r.score + " / 100"
        : day?.r.mode === "stop"
          ? t("Suspended", "งดฝึก")
          : t("Check-in", "เช็กอิน"),
      day?.r.mode === "stop"
        ? t("Review symptoms", "ทบทวนอาการ")
        : t("Daily readiness", "ความพร้อมวันนี้"),
    ],
  ]) {
    const b = action(tiles, "", () => go(p ? key : "settings"), "op-tile");
    icon(b, key);
    node(b, "small", title);
    node(b, "strong", value);
    node(b, "span", meta);
  }
  if (day?.r.mode === "stop") node(ops, "p", t(...reasons.stop), "danger");
  const quests = node(left, "section", "", "quest-window");
  heading(quests, t("Daily quests", "ภารกิจประจำวัน"), "target");
  const items = [
    [
      t("Training or recovery mission", "ฝึกหรือพักฟื้นตามแผน"),
      100,
      onDate("quests").length > 0,
      "training",
    ],
    [
      t("Meet protein target", "รับโปรตีนตามเป้า"),
      50,
      p && total.protein >= nutrition(p).protein,
      "food",
    ],
    [
      t("Meet energy target", "รับพลังงานตามเป้า"),
      50,
      p && Math.abs(total.kcal - p.kcal) <= p.kcal * 0.1,
      "food",
    ],
    [
      t("Record body measurements", "บันทึกสัดส่วนร่างกาย"),
      25,
      onDate("measures").length > 0,
      "status",
    ],
  ];
  for (const [name, points, done, route] of items) {
    const b = action(quests, "", () => go(p ? route : "settings"), "quest-row");
    node(b, "span", done ? "✓" : "", "quest-check");
    node(b, "span", name);
    node(b, "small", "+" + points + " XP");
  }
  const analysis = node(right, "section", "", "intel");
  heading(analysis, t("Strength analysis", "วิเคราะห์ความแข็งแรง"), "target");
  strengthPanel(analysis, {
    state: withBaseline(state, date),
    date,
    weight,
    t,
  });
  const pr = node(right, "section", "", "intel");
  heading(pr, t("Recent records", "สถิติล่าสุด"), "progress");
  const rec = records(state, date).slice(0, 2);
  if (!rec.length)
    node(
      pr,
      "p",
      t(
        "Log a working set to establish your first record.",
        "บันทึกเซตจริงเพื่อสร้างสถิติแรก",
      ),
      "muted",
    );
  for (const s of rec) {
    const e = exercises.find((x) => x.id === s.exercise);
    node(
      pr,
      "p",
      (e ? t(e.name, e.nameTh) : s.exercise) +
        "  ·  " +
        t(...loadText(s.exercise, s.load)) +
        " × " +
        s.reps,
    );
  }
  const obj = node(right, "section", "", "intel objective");
  obj.style.backgroundImage =
    "linear-gradient(90deg,#0c1623 18%,#0b1729cc),url(./art/" +
    ref[2] +
    ".webp)";
  heading(obj, t("Transformation", "โปรเจกต์เปลี่ยนแปลง"), "transformation");
  node(obj, "h3", project.name);
  node(obj, "small", t("Muscle priorities", "กล้ามเนื้อเป้าหมาย"), "kicker");
  node(
    obj,
    "p",
    project.priority ? priorityText(project.priority, t) : t(ref[5], ref[6]),
  );
  const edit = action(
    obj,
    t("View project", "ดูโปรเจกต์"),
    () => go(p ? "transformation" : "settings"),
    "text-action",
  );
  icon(edit, "arrow");
  const recommendation = node(right, "section", "", "next-action");
  node(recommendation, "small", t("Next action", "ขั้นตอนถัดไป"), "kicker");
  const b = action(
    recommendation,
    !p
      ? t("Create player profile", "สร้างโปรไฟล์")
      : day.r.mode === "unknown"
        ? t("Complete recovery check-in", "ประเมินการฟื้นตัว")
        : t("Review today’s mission", "ดูภารกิจวันนี้"),
    () =>
      go(!p ? "settings" : day.r.mode === "unknown" ? "recovery" : "training"),
    "text-action",
  );
  icon(b, "arrow");
}
function heading(p, title, key) {
  const h = node(p, "h2", title, "section-title");
  icon(h, key);
}
export function progressView(c) {
  const { main, state, t, date, currentWeight } = c;
  const b = node(main, "section", "", "panel");
  heading(b, t("Weight history", "ประวัติน้ำหนัก"), "progress");
  const logs = [...state.measures]
    .filter((x) => x.date <= date)
    .sort((a, b) => a.date.localeCompare(b.date));
  trend(
    b,
    logs.map((x) => [x.date, x.weight]),
    "kg",
    t,
  );
  const h = node(main, "section", "", "panel");
  heading(h, t("Personal records", "สถิติส่วนตัว"), "status");
  for (const r of records(state, date)) {
    const e = exercises.find((x) => x.id === r.exercise);
    node(
      h,
      "div",
      r.date +
        " · " +
        (e ? t(e.name, e.nameTh) : r.exercise) +
        " · " +
        t(...loadText(r.exercise, r.load)) +
        " × " +
        r.reps,
      "row",
    );
  }
  if (!records(state, date).length)
    node(
      h,
      "p",
      t("No qualifying working sets yet.", "ยังไม่มีเซตจริงที่ผ่านเกณฑ์"),
      "muted",
    );
  const d = node(main, "details");
  node(
    d,
    "summary",
    t("Evolution Engine decision history", "ประวัติการตัดสินใจของระบบ"),
  );
  for (const x of [...(state.decisions || [])].reverse())
    node(
      d,
      "div",
      x.date +
        " · " +
        t(...c.reasons[x.mode]) +
        " · " +
        x.plan.minutes +
        " min",
      "row",
    );
}
export function trend(p, points, unit, t) {
  if (points.length < 2) {
    node(
      p,
      "p",
      t("Two dated observations unlock the trend.", "บันทึกสองวันเพื่อดูแนวโน้ม"),
      "muted",
    );
    return;
  }
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 480 80");
  svg.setAttribute("class", "trend");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    points.map(([date, n]) => date + " " + n + " " + unit).join(", "),
  );
  const vals = points.map((x) => x[1]),
    min = Math.min(...vals),
    max = Math.max(...vals);
  const timestamps = points.map((x) => Date.parse(x[0]));
  const path = document.createElementNS(ns, "polyline");
  path.setAttribute(
    "points",
    points
      .map(([d, v], i) =>
        [
          4 +
            (472 * (timestamps[i] - timestamps[0])) /
              Math.max(1, timestamps.at(-1) - timestamps[0]),
          70 - (60 * (v - min)) / Math.max(1, max - min),
        ].join(","),
      )
      .join(" "),
  );
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "#73d5ff");
  path.setAttribute("stroke-width", "2.5");
  svg.append(path);
  p.append(svg);
  node(
    p,
    "small",
    points[0].join(" · ") +
      " " +
      unit +
      "   →   " +
      points.at(-1).join(" · ") +
      " " +
      unit,
  );
}
