import { node, action, metric, records } from "./interface.mjs";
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
async function localImage(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 6e6
  )
    throw Error("Use a JPEG, PNG or WebP up to 6 MB.");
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
export function renderTransformation({
  main,
  state,
  date,
  t,
  save,
  currentWeight,
}) {
  const project = activeProject(state);
  const savedRef = (id) =>
    id === project.ref ? project : state.referenceShelf?.[id];
  let chosen = project.ref;
  const top = node(main, "div", "", "project-intro");
  node(
    top,
    "small",
    t("Active transformation project", "โปรเจกต์ปัจจุบัน"),
    "kicker",
  );
  node(top, "h2", project.name);
  node(
    top,
    "p",
    project.goal ||
      t(
        "Choose a reference and define your own measurable targets.",
        "เลือกแรงบันดาลใจและกำหนดเป้าหมายที่วัดได้",
      ),
  );
  const controls = node(main, "div", "", "filter-strip");
  function field(p, label, type, value = "") {
    const l = node(p, "label", label),
      i = node(l, "input");
    i.type = type;
    i.value = value;
    return i;
  }
  const search = field(
      controls,
      t("Search references", "ค้นหาแรงบันดาลใจ"),
      "search",
    ),
    filter = node(
      node(controls, "label", t("Reference type", "ประเภท")),
      "select",
    );
  for (const [k, name] of [
    ["all", t("All references", "ทั้งหมด")],
    ["fiction", t("Fictional", "ตัวละคร")],
    ["personal", t("Personal", "ส่วนตัว")],
  ])
    newOption(filter, k, name);
  node(
    main,
    "p",
    t(
      "Saving a preset reorders your training days so its focus muscles come first. Self-defined and custom projects keep the balanced split. Pick which weekday runs which session in Settings.",
      "เมื่อบันทึกโปรเจกต์ ตารางฝึกจะจัดลำดับใหม่ให้กล้ามเนื้อที่เน้นมาก่อน โปรเจกต์กำหนดเองใช้ตารางแบบสมดุล เลือกว่าวันไหนฝึกอะไรได้ที่หน้าตั้งค่า",
    ),
    "muted",
  );
  const gallery = node(main, "div", "", "ref-gallery"),
    editor = node(main, "div", "", "project-editor");
  function newOption(sel, k, name) {
    const o = node(sel, "option", name);
    o.value = k;
  }
  function draw() {
    gallery.replaceChildren();
    for (const r of refs) {
      const personal = r[0] === "self" || r[0] === "custom";
      const category = personal ? "personal" : "fiction";
      if (
        (filter.value !== "all" && filter.value !== category) ||
        !(r[1] + " " + t(r[3], r[4]))
          .toLowerCase()
          .includes(search.value.toLowerCase())
      )
        continue;
      const b = action(
        gallery,
        "",
        () => {
          chosen = r[0];
          draw();
          edit();
        },
        "ref-tile",
      );
      const shadowArt = r[0] === "baki" ? "gallery-baki-shadow" : null;
      const image =
        (!shadowArt && savedRef(r[0])?.image) ||
        "./art/" + (shadowArt || r[2]) + ".webp";
      b.style.backgroundImage =
        'linear-gradient(0deg,#04101ceb 0%,#07152199 22%,transparent 53%),url("' +
        image +
        '")';
      b.setAttribute("aria-pressed", String(r[0] === chosen));
      node(b, "small", t(r[3], r[4]));
      node(
        b,
        "strong",
        personal ? t(r[1], r[0] === "self" ? "กำหนดเอง" : "ภาพส่วนตัว") : r[1],
      );
    }
    if (!gallery.children.length)
      node(gallery, "p", t("No matching references.", "ไม่พบผลการค้นหา"));
  }
  function edit() {
    editor.replaceChildren();
    const r = refs.find((x) => x[0] === chosen),
      saved = savedRef(chosen);
    const f = node(editor, "form", "", "panel");
    node(f, "h2", t("Target reference", "แรงบันดาลใจเป้าหมาย") + " · " + r[1]);
    const fields = node(f, "div", "", "fields");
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
      const img = node(f, "img", "", "custom-image");
      img.src = saved.image;
      img.alt = t("Saved personal reference", "ภาพอ้างอิงส่วนตัวที่บันทึกไว้");
    }
    node(
      f,
      "p",
      t(
        "Priorities guide your personal goals. The Evolution Engine continues to use logged performance and recovery for training. Set targets from your own measurements.",
        "ใช้ลำดับกล้ามเนื้อกำหนดเป้าหมายส่วนตัว ระบบฝึกใช้ผลการฝึกและการฟื้นตัว ตั้งเป้าหมายจากการวัดของคุณเอง",
      ),
      "muted",
    );
    const submit = node(
        f,
        "button",
        t("Save transformation project", "บันทึกโปรเจกต์"),
        "primary",
      ),
      note = node(f, "output");
    f.onsubmit = async (event) => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const image = file.files[0]
          ? await localImage(file.files[0])
          : saved
            ? saved.image
            : "";
        await save((s) => {
          rememberProject(s, {
            ref: chosen,
            name: name.value.trim(),
            priority: priority.value.trim(),
            goal: goal.value.trim(),
            image,
            ...Object.fromEntries(
              targets.map(([k, i]) => [k, i.value ? i.valueAsNumber : null]),
            ),
            history: [
              ...activeProject(s).history,
              { date, ref: chosen, name: name.value.trim() },
            ].slice(-300),
          });
        });
      } catch (e) {
        note.textContent = e.message;
      } finally {
        submit.disabled = false;
      }
    };
  }
  draw();
  edit();
  search.oninput = draw;
  filter.onchange = draw;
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
    currentWeight() + " / " + state.profile.target + " kg",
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
      " kg",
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
}
