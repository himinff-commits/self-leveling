import { node, action, metric, records, icon } from "./interface.mjs";
import { projectPrograms } from "./engine.mjs";
import { exercises, muscleLabel } from "./exercises.mjs";
export const refs = [
  [
    "toji",
    "Toji Fushiguro",
    "reference-toji",
    "Thick lats · round delts",
    "ปีกหลังหนา · ไหล่กลม",
    "Lats, lateral delts",
    "ปีกหลัง ไหล่ข้าง",
  ],
  [
    "jinwoo",
    "Sung Jinwoo",
    "reference-jinwoo",
    "Light frame · long limbs",
    "โครงเพรียว · แขนขายาว",
    "Back, core",
    "หลัง แกนกลาง",
  ],
  [
    "baki",
    "Baki Hanma",
    "reference-baki",
    "Compact · strong thighs",
    "หุ่นกะทัดรัด · ต้นขาแน่น",
    "Legs, arms",
    "ขา แขน",
  ],
  [
    "wayne",
    "Bruce Wayne",
    "reference-wayne",
    "Broad chest · thick upper back",
    "อกกว้าง · หลังบนหนา",
    "Chest, upper back",
    "อก หลังส่วนบน",
  ],
  [
    "self",
    "Self-defined",
    "reference-self",
    "Individual goals",
    "เป้าหมายส่วนตัว",
    "Custom",
    "กำหนดเอง",
  ],
  [
    "custom",
    "Custom reference",
    "reference-custom",
    "Character or athlete",
    "ตัวละครหรือนักกีฬา",
    "Custom",
    "กำหนดเอง",
  ],
];
/** A saved priority that is a preset's English focus text shows in the chosen
 * language (registration stores the English text; saved data stays unchanged). */
export function priorityText(priority, t) {
  const preset = refs.find((r) => r[5] === priority && r[5] !== "Custom");
  return preset ? t(preset[5], preset[6]) : priority;
}
/** Starting targets suggested for each preset (editable; used only when the player has not set their own).
 * Ratios are natural-lifter ranges, not the drawn character's exaggerated proportions. */
export const presetTargets = {
  toji: { shoulder: 1.6, chest: 1.3, focus: ["sideDelts", "upperTraps"] },
  jinwoo: { shoulder: 1.5, chest: 1.25, focus: ["abs", "upperTraps"] },
  baki: { shoulder: 1.6, chest: 1.35, focus: ["quads", "biceps", "forearms"] },
  wayne: {
    shoulder: 1.55,
    chest: 1.35,
    focus: ["chest", "frontDelts", "upperTraps"],
  },
};
// Read retired presets in old local records and backups without resetting player data.
const retiredRef = "david-laid";
function knownRef(id) {
  return id === retiredRef || refs.some((r) => r[0] === id);
}
export function activeProject(s) {
  if (s.transformation?.ref === retiredRef) {
    const project = s.transformation;
    return {
      ...project,
      ref: "self",
      name:
        project.name === "Project David Laid" ? "Self-defined" : project.name,
    };
  }
  return (
    s.transformation ?? {
      ref: "toji",
      name: "Project Toji Fushiguro",
      goal: "",
      priority: "",
      image: "",
      shoulder: null,
      chest: null,
      strength: null,
      history: [],
    }
  );
}
export function validProject(p) {
  return (
    p === undefined ||
    Boolean(
      p &&
        knownRef(p.ref) &&
        ["name", "goal", "priority", "image"].every(
          (k) => typeof p[k] === "string",
        ) &&
        p.name.trim() &&
        p.name.length <= 80 &&
        p.goal.length <= 300 &&
        p.priority.length <= 160 &&
        (!p.image ||
          (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.image) &&
            p.image.length < 700000)) &&
        ["shoulder", "chest", "strength"].every(
          (k) =>
            p[k] === null ||
            (Number.isFinite(p[k]) && p[k] > 0 && p[k] <= 1000),
        ) &&
        Array.isArray(p.history) &&
        p.history.length <= 300 &&
        p.history.every(
          (h) =>
            h &&
            typeof h.date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(h.date) &&
            typeof h.name === "string" &&
            h.name.length <= 80 &&
            knownRef(h.ref),
        ),
    )
  );
}
/** Reads the chosen picture; throws Error("type") for a file the app does not take. */
async function localImage(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 6e6
  )
    throw Error("type");
  const img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 720 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, img.width * scale);
    c.height = Math.max(1, img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function rememberProject(state, next) {
  const old = state.transformation ?? activeProject(state);
  const shelf = { ...state.referenceShelf };
  if (old.ref !== next.ref) shelf[old.ref] = { ...old, history: [] };
  delete shelf[next.ref];
  state.referenceShelf = shelf;
  state.transformation = next;
}
/** Gallery and project page details for each reference (art is the grey-scale manga plate). */
export const physiques = {
  toji: {
    series: "Jujutsu Kaisen",
    kind: "manga",
    art: "toji-license",
    build: ["V-taper", "หลังทรง V"],
    traits: [
      ["V-taper", "หลังทรง V"],
      ["Broad shoulders", "ไหล่กว้าง"],
      ["Strong back", "หลังแน่น"],
    ],
  },
  baki: {
    series: "Baki",
    kind: "manga",
    art: "baki-license",
    build: ["Compact power", "กะทัดรัด ทรงพลัง"],
    traits: [
      ["Compact frame", "โครงกะทัดรัด"],
      ["Thick arms", "แขนหนา"],
      ["Strong legs", "ขาแน่น"],
    ],
  },
  jinwoo: {
    series: "Solo Leveling",
    kind: "webtoon",
    art: "jinwoo-license",
    build: ["Lean athletic", "เพรียวแบบนักกีฬา"],
    traits: [
      ["Lean frame", "โครงเพรียว"],
      ["Long limbs", "แขนขายาว"],
      ["Strong core", "แกนกลางแน่น"],
    ],
  },
  wayne: {
    series: "DC Comics",
    kind: "comics",
    art: "wayne-license",
    build: ["Broad build", "โครงใหญ่"],
    traits: [
      ["Broad chest", "อกกว้าง"],
      ["Thick upper back", "หลังบนหนา"],
      ["Wide shoulders", "ไหล่กว้าง"],
    ],
  },
  self: {
    series: "",
    kind: "personal",
    art: "reference-self",
    build: ["Your own goals", "เป้าหมายของคุณเอง"],
    traits: [
      ["Balanced split", "ตารางสมดุล"],
      ["Your measurements", "วัดจากตัวคุณ"],
    ],
  },
  custom: {
    series: "",
    kind: "personal",
    art: "reference-custom",
    build: ["Your reference", "ภาพอ้างอิงของคุณ"],
    traits: [
      ["Character or athlete", "ตัวละครหรือนักกีฬา"],
      ["Balanced split", "ตารางสมดุล"],
    ],
  },
};
/** Muscles each program focus name covers. */
const FOCUS_KEYS = {
  Lats: ["lats"],
  "Side delts": ["sideDelts"],
  Back: ["lats", "upperBack", "erectors"],
  Core: ["abs"],
  Legs: ["quads", "hamstrings", "glutes", "calves"],
  Arms: ["biceps", "triceps", "forearms"],
  Chest: ["chest"],
  "Upper back": ["upperBack"],
};
/** Training focus for a preset, from the program itself: the program's focus muscles are
 * High; the next most-worked muscle on its focus day is Medium.
 * @returns {[[string, string], "high" | "medium"][]} [en, th] label and level */
export function focusBars(ref) {
  const program = projectPrograms[ref];
  if (!program?.focus) return [];
  const [en1, en2, th1, th2] = program.focus;
  const covered = new Set([
    ...(FOCUS_KEYS[en1] ?? []),
    ...(FOCUS_KEYS[en2] ?? []),
  ]);
  const score = new Map();
  for (const id of program.focusDay ?? []) {
    const e = exercises.find((x) => x.id === id);
    for (const [m, w] of Object.entries(e?.weights ?? {}))
      if (!covered.has(m)) score.set(m, (score.get(m) ?? 0) + w);
  }
  const next = [...score].sort((a, b) => b[1] - a[1])[0]?.[0];
  /** @type {[[string, string], "high" | "medium"][]} */
  const bars = [
    [[en1, th1], "high"],
    [[en2, th2], "high"],
  ];
  if (next) {
    const [en, th] = muscleLabel(next);
    bars.push([[en, th], "medium"]);
  }
  return bars;
}
// Gallery state lives for the session (back from details keeps the choice and filter).
const ui = { detail: null, picked: null, kind: "all" };
export function renderTransformation({
  main,
  state,
  date,
  t,
  save,
  currentWeight,
  go,
  explain,
}) {
  const project = activeProject(state);
  const savedRef = (id) =>
    id === project.ref ? project : state.referenceShelf?.[id];
  ui.picked ??= project.ref;
  const nameOf = (r) =>
    r[0] === "self"
      ? t("Self-defined", "กำหนดเอง")
      : r[0] === "custom"
        ? t("Custom reference", "ภาพส่วนตัว")
        : r[1];
  // A personal image saved on any reference replaces the preset art (as before).
  const artOf = (id) =>
    savedRef(id)?.image || "./art/" + physiques[id].art + ".webp";
  const head = main.querySelector(".page-head");
  if (ui.detail) {
    if (head) head.hidden = true;
    detail(ui.detail);
    return;
  }
  if (head)
    node(
      head.firstElementChild,
      "p",
      t("Choose your inspiration", "เลือกแรงบันดาลใจ"),
      "page-sub",
    );
  // Filter chips: All / Manga / Webtoon.
  const chips = node(main, "div", "", "chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", t("Filter", "ตัวกรอง"));
  for (const [k, en, th] of [
    ["all", "All", "ทั้งหมด"],
    ["manga", "Manga", "มังงะ"],
    ["webtoon", "Webtoon", "เว็บตูน"],
  ]) {
    const b = action(
      chips,
      t(en, th),
      () => {
        ui.kind = k;
        draw();
      },
      "chip",
    );
    b.dataset.kind = k;
  }
  const gallery = node(main, "div", "", "ref-gallery");
  const view = action(
    main,
    "",
    () => {
      ui.detail = ui.picked;
      main.replaceChildren();
      if (head) {
        main.append(head);
        head.hidden = true;
      }
      detail(ui.detail);
      window.scrollTo(0, 0);
    },
    "primary pill-cta view-physique",
  );
  node(view, "span", t("View physique", "ดูรายละเอียดหุ่น"));
  icon(view, "arrow");
  view.append(view.firstElementChild);
  function draw() {
    for (const b of chips.children)
      b.setAttribute("aria-pressed", String(b.dataset.kind === ui.kind));
    gallery.replaceChildren();
    for (const r of refs) {
      const info = physiques[r[0]];
      if (ui.kind !== "all" && info.kind !== ui.kind) continue;
      const b = action(
        gallery,
        "",
        () => {
          ui.picked = r[0];
          draw();
        },
        "ref-tile",
      );
      node(b, "span", "", "tile-art").style.backgroundImage =
        'url("' + artOf(r[0]) + '")';
      b.classList.toggle("personal", info.kind === "personal");
      const on = r[0] === ui.picked;
      b.setAttribute("aria-pressed", String(on));
      if (on) icon(b, "check").classList.add("tile-check");
      if (r[0] === project.ref)
        node(b, "span", t("Current", "ปัจจุบัน"), "tile-now");
      node(b, "strong", nameOf(r));
      node(b, "small", t(...info.build));
    }
  }
  draw();
  // Active targets and project history stay with the gallery.
  const compare = node(main, "section", "", "panel");
  node(
    compare,
    "h2",
    t("Current player / active targets", "ผู้เล่นปัจจุบัน / เป้าหมายที่บันทึก"),
  );
  const g = node(compare, "div", "", "metric-strip");
  for (const [k, label] of [
    ["shoulder", t("Shoulder / waist", "ไหล่ / เอว")],
    ["chest", t("Chest / waist", "อก / เอว")],
  ]) {
    const m = state.measures
      .filter((m) => m.date <= date && m.waist && m[k])
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    metric(
      g,
      label,
      (m ? (m[k] / m.waist).toFixed(2) : "—") + " / " + (project[k] ?? "—"),
    );
  }
  metric(
    g,
    t("Body weight", "น้ำหนักตัว"),
    currentWeight() + " / " + state.profile.target + t(" kg", " กก."),
  );
  const best = records(state, date)
    .filter((x) => x.exercise === "bench-press" && x.load > 0)
    .at(0);
  metric(
    g,
    t("Bench e1RM", "เบนช์ 1RM โดยประมาณ"),
    (best ? best.value.toFixed(1) : "—") +
      " / " +
      (project.strength ?? "—") +
      t(" kg", " กก."),
  );
  node(
    compare,
    "p",
    t(
      "Dashes mean a measurement or personal target is missing. Circumference is a proxy for size; muscle mass is unmeasured.",
      "ขีดหมายถึงยังไม่มีข้อมูลหรือเป้าหมาย เส้นรอบวงใช้ติดตามขนาด ยังไม่มีการวัดมวลกล้ามเนื้อ",
    ),
    "muted",
  );
  const h = node(main, "details");
  node(h, "summary", t("Project history", "ประวัติโปรเจกต์"));
  for (const x of [...project.history].reverse())
    node(
      h,
      "p",
      x.date +
        " · " +
        (x.ref === retiredRef && x.name === "Project David Laid"
          ? t("Self-defined", "กำหนดเอง")
          : x.name) +
        " · " +
        (refs.find((r) => r[0] === x.ref)?.[1] ??
          t("Archived reference", "เรฟเก่า")),
    );
  if (!project.history.length)
    node(h, "p", t("No project changes yet.", "ยังไม่มีการเปลี่ยนโปรเจกต์"));

  function detail(id) {
    const r = refs.find((x) => x[0] === id),
      info = physiques[id],
      saved = savedRef(id),
      active = id === project.ref;
    const page = node(main, "section", "", "physique-detail");
    const bar = node(page, "div", "", "pd-bar");
    const back = action(
      bar,
      t("Gallery", "แกลเลอรี"),
      () => {
        ui.detail = null;
        go("transformation");
      },
      "pd-back",
    );
    icon(back, "back");
    const mark = node(bar, "span", "", "pd-mark");
    icon(mark, "bookmark");
    mark.classList.toggle("on", active);
    mark.setAttribute("role", "img");
    mark.setAttribute(
      "aria-label",
      active
        ? t("Current project", "โปรเจกต์ปัจจุบัน")
        : t("Not your current project", "ยังไม่ใช่โปรเจกต์ปัจจุบัน"),
    );
    const hero = node(page, "div", "", "pd-hero");
    node(hero, "span", "", "tile-art").style.backgroundImage =
      'url("' + artOf(id) + '")';
    hero.classList.toggle("personal", info.kind === "personal");
    const cap = node(hero, "div", "", "pd-caption");
    if (info.series) node(cap, "small", info.series, "kicker");
    node(cap, "h2", nameOf(r));
    node(cap, "p", info.traits.map((x) => t(...x)).join(" · "), "pd-traits");
    if (active)
      node(
        page,
        "p",
        t("Your project · ", "โปรเจกต์ของคุณ · ") + project.name,
        "pd-project",
      );
    const focus = node(page, "section", "", "pd-focus");
    node(focus, "h3", t("Training focus", "จุดเน้นการฝึก"));
    const bars = focusBars(id);
    if (bars.length)
      for (const [name, level] of bars) {
        const row = node(focus, "div", "", "pd-row");
        node(row, "span", t(...name));
        const track = node(row, "span", "", "pd-track");
        node(track, "i").style.width = level === "high" ? "86%" : "58%";
        node(
          row,
          "small",
          level === "high" ? t("High", "สูง") : t("Medium", "กลาง"),
        );
        row.dataset.level = level;
      }
    else
      node(
        focus,
        "p",
        t(
          "Balanced split: every muscle group gets equal work. The priorities below are your own notes and do not change the plan.",
          "ตารางสมดุล ทุกกลุ่มกล้ามได้งานเท่ากัน ช่องลำดับความสำคัญด้านล่างเป็นโน้ตของคุณเอง ไม่เปลี่ยนตาราง",
        ),
        "muted",
      );
    node(
      focus,
      "p",
      t(
        "Bars show training emphasis in the program, not progress. Your own measurements and targets measure progress.",
        "แถบบอกจุดเน้นในโปรแกรม ไม่ใช่ความก้าวหน้า ความก้าวหน้าวัดจากสัดส่วนและเป้าหมายของคุณเอง",
      ),
      "pd-note",
    );
    // Project details form (name, goal, priorities, targets, personal image).
    const f = node(page, "form", "", "panel pd-form");
    const more = node(f, "details");
    node(more, "summary", t("Edit project details", "แก้รายละเอียดโปรเจกต์"));
    const fields = node(more, "div", "", "fields");
    function field(p, label, type, value = "") {
      const l = node(p, "label", label),
        i = node(l, "input");
      i.type = type;
      i.value = value;
      return i;
    }
    const name = field(
      fields,
      t("Project name", "ชื่อโปรเจกต์"),
      "text",
      saved ? saved.name : "Project " + r[1],
    );
    name.required = true;
    name.maxLength = 80;
    const goal = field(
      fields,
      t("Physique goal", "เป้าหมายรูปร่าง"),
      "text",
      saved ? saved.goal : "",
    );
    goal.maxLength = 300;
    const priority = field(
      fields,
      t("Muscle priorities", "กล้ามเนื้อเป้าหมาย"),
      "text",
      saved?.priority ? priorityText(saved.priority, t) : t(r[5], r[6]),
    );
    priority.maxLength = 160;
    const targets = [
      ["shoulder", t("Target shoulder / waist", "เป้าไหล่ / เอว")],
      ["chest", t("Target chest / waist", "เป้าอก / เอว")],
      ["strength", t("Target bench e1RM (kg)", "เป้าเบนช์ 1RM โดยประมาณ (กก.)")],
    ].map(([k, label]) => {
      const i = field(fields, label, "number", saved ? (saved[k] ?? "") : "");
      i.min = "0.01";
      i.max = "1000";
      i.step = "any";
      return [k, i];
    });
    const file = field(
      fields,
      t("Personal reference image", "ภาพอ้างอิงส่วนตัว"),
      "file",
    );
    file.accept = "image/jpeg,image/png,image/webp";
    if (saved?.image) {
      const img = node(more, "img", "", "custom-image");
      img.src = saved.image;
      img.alt = t("Saved personal reference", "ภาพอ้างอิงส่วนตัวที่บันทึกไว้");
    }
    node(
      more,
      "p",
      t(
        "Saving a preset reorders your training days so its focus muscles come first, from 4 gym days a week. Self-defined and custom projects keep the balanced split. Pick which weekday runs which session in Settings.",
        "เมื่อบันทึกโปรเจกต์ ตารางฝึกจะจัดลำดับใหม่ให้กล้ามเนื้อที่เน้นมาก่อน (เมื่อเข้ายิม 4 วันขึ้นไป) โปรเจกต์กำหนดเองใช้ตารางแบบสมดุล เลือกว่าวันไหนฝึกอะไรได้ที่หน้าตั้งค่า",
      ),
      "muted",
    );
    const submit = node(
      more,
      "button",
      t("Save transformation project", "บันทึกโปรเจกต์"),
    );
    const note = node(f, "output");
    async function commit(home) {
      if (!f.reportValidity()) {
        more.open = true;
        return;
      }
      submit.disabled = start.disabled = true;
      try {
        const image = file.files[0]
          ? await localImage(file.files[0])
          : saved
            ? saved.image
            : "";
        await save((s) => {
          rememberProject(s, {
            ref: id,
            name: name.value.trim(),
            priority: priority.value.trim(),
            goal: goal.value.trim(),
            image,
            ...Object.fromEntries(
              targets.map(([k, i]) => [k, i.value ? i.valueAsNumber : null]),
            ),
            history: [
              ...activeProject(s).history,
              { date, ref: id, name: name.value.trim() },
            ].slice(-300),
          });
        });
        if (home) {
          ui.detail = null;
          ui.picked = id;
          go("home");
        }
      } catch (e) {
        console.error(e);
        // A picture that cannot be used, or a save that failed.
        note.textContent =
          /** @type {any} */ (e)?.message === "type" ||
          /** @type {any} */ (e)?.name === "EncodingError"
            ? t(
                "This picture cannot be used. Choose a JPEG, PNG or WebP up to 6 MB.",
                "ใช้รูปนี้ไม่ได้ เลือกไฟล์ JPEG, PNG หรือ WebP ไม่เกิน 6 MB",
              )
            : explain(e);
      } finally {
        submit.disabled = start.disabled = false;
      }
    }
    f.onsubmit = (event) => {
      event.preventDefault();
      commit(false);
    };
    const short = id === "self" || id === "custom" ? "" : r[1].split(" ")[0];
    const start = action(
      page,
      "",
      () =>
        active
          ? (() => {
              ui.detail = null;
              go("home");
            })()
          : commit(true),
      "primary pill-cta pd-start",
    );
    node(
      start,
      "span",
      active
        ? [t("Continue Project", "ทำโปรเจกต์"), short, t("", "ต่อ")]
            .filter(Boolean)
            .join(" ")
        : [t("Start Project", "เริ่มโปรเจกต์"), short].filter(Boolean).join(" "),
    );
    icon(start, "arrow");
    start.append(start.firstElementChild);
    page.insertBefore(start, f);
  }
}
