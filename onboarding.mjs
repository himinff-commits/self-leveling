/** First-run flow: SYSTEM → REGISTER → OBJECTIVE → ANALYSIS → PHYSIQUE → ASSESSMENT → rank reveal.
 * Everything stays on this device; the result is an ordinary profile the player can edit in Settings. */
import {
  weekFor,
  suggestTargets,
  goalPlan,
  LEVEL,
  paceFromIntake,
  intakeRange,
  isoDay,
  withBaseline,
  cutProblem,
  healthyFloor,
  suggestTarget,
  MIN_KCAL,
} from "./engine.mjs";
import { refs, activeProject, rememberProject } from "./transformation.mjs";
import { macroPicker } from "./macros.mjs";
import { hunterProfile, BUILDS } from "./rank.mjs";
import { crest, buildId } from "./interface.mjs";

let step = 0;
let manual = false;
let introDone = false;
/** @type {Record<string, any>} */
const draft = {
  name: "",
  age: null,
  sex: "male",
  height: null,
  weight: null,
  waist: null,
  goal: "gain",
  target: null,
  minutes: 60,
  budget: 100,
  currency: "TRY",
  life: "sit",
  days: 4,
  level: "beginner",
  kcal: null,
  fat: null,
  ref: "toji",
  lifts: {},
};
// Answers survive closing the app halfway through registration; removed once it is done.
const DRAFT_KEY = "self-leveling-register";
try {
  const kept = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
  if (kept && typeof kept === "object") Object.assign(draft, kept);
} catch {
  /* nothing usable was kept: start empty */
}
function keepDraft(done = false) {
  try {
    if (done) localStorage.removeItem(DRAFT_KEY);
    else localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage unavailable: the answers live until the app closes */
  }
}
/** The draft as the calorie rules need it (every field is filled by the time they run). */
const answers = () => /** @type {any} */ (draft);
/** Where the app is running, when that decides whether records will still be there next
 * time: "inapp" (the browser inside LINE, Instagram, Facebook), "iphone" (Safari, not yet
 * on the home screen, which keeps its records apart from the icon's), or "". */
function shakyHome() {
  const ua = navigator.userAgent;
  if (/\bLine\/|FBAN|FBAV|Instagram|TikTok|musical_ly/i.test(ua))
    return "inapp";
  const installed =
    /** @type {any} */ (navigator).standalone === true ||
    matchMedia("(display-mode: standalone)").matches;
  return /iPhone|iPad|iPod/.test(ua) && !installed ? "iphone" : "";
}

/** True while the first-run flow should cover the app. */
export function onboardingActive(state) {
  return !state.profile && !manual;
}
export function skipOnboarding() {
  manual = true;
}

function el(tag, parent, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  parent?.append(e);
  return e;
}
function button(parent, text, fn, cls = "") {
  const b = el("button", parent, text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
function field(parent, label, value, opts = {}) {
  const wrap = el("label", parent, undefined, "ob-field");
  el("span", wrap, label);
  const i = el(opts.select ? "select" : "input", wrap);
  if (opts.select) {
    for (const [v, text] of opts.select) {
      const o = el("option", i, text);
      o.value = v;
    }
  } else {
    i.type = opts.type || "number";
    if (opts.min !== undefined) i.min = String(opts.min);
    if (opts.max !== undefined) i.max = String(opts.max);
    if (opts.step) i.step = String(opts.step);
    if (opts.maxLength) i.maxLength = opts.maxLength;
    i.inputMode = i.type === "number" ? "decimal" : "text";
  }
  if (opts.required) i.required = true;
  if (value !== null && value !== undefined) i.value = String(value);
  return i;
}
const num = (i) => (i.value === "" ? null : Number(i.value));

export function renderOnboarding({
  state,
  t,
  commit,
  toggleLang,
  restore,
  done,
  explain = (e) => e.message,
}) {
  document.getElementById("onboard")?.remove();
  if (!onboardingActive(state)) return;
  const root = el("div", document.body, undefined, "onboard");
  root.id = "onboard";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  const win = el("section", root, undefined, "ob-win");
  const head = el("div", win, undefined, "ob-title");
  el("i", head, "!");
  const titles = [
    "SYSTEM",
    "REGISTER",
    "OBJECTIVE",
    "ACTIVITY",
    "ANALYSIS",
    "PHYSIQUE",
    "ASSESSMENT",
  ];
  el("span", head, step === 0 ? "ALERT" : titles[step]);
  if (step === 0) win.classList.add("ob-alert");
  const body = el("div", win, undefined, "ob-body");
  const dots = el("div", root, undefined, "ob-dots");
  for (const [i] of titles.entries())
    el("span", dots, undefined, i === step ? "on" : "");
  const go = (n) => {
    step = n;
    keepDraft();
    renderOnboarding({ state, t, commit, toggleLang, restore, done, explain });
    root.remove();
  };
  /** Copies this step's fields into the draft, so Back never loses what was typed. */
  let keep = () => {};
  const nav = (next, label = t("Next", "ถัดไป"), check) => {
    const row = el("div", body, undefined, "ob-actions");
    if (step > 0)
      button(
        row,
        t("Back", "ย้อนกลับ"),
        () => {
          keep();
          go(step - 1);
        },
        "ob-ghost",
      );
    button(
      row,
      label,
      () => {
        const inputs = [...body.querySelectorAll("input,select")];
        if (!inputs.every((i) => i.reportValidity())) return;
        if (check && !check()) return;
        next();
      },
      "primary",
    );
  };

  if (step === 0) {
    // Game-style opening: black screen, the system window opens, the greeting types itself.
    const calm =
      introDone || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) root.classList.add("ob-intro");
    el(
      "p",
      body,
      t("A new player has been detected.", "ตรวจพบผู้เล่นใหม่"),
      "ob-center ob-line",
    );
    const hero = el("h2", body, undefined, "ob-hero");
    hero.setAttribute("aria-label", "WELCOME, PLAYER");
    // [WELCOME, PLAYER.] with PLAYER lit green, as in the system window of the series.
    const parts = ["[WELCOME, ", "PLAYER.", "]"].map((x, i) =>
      el("span", hero, calm ? x : "", i === 1 ? "ob-player" : ""),
    );
    for (const p of parts) p.setAttribute("aria-hidden", "true");
    el(
      "p",
      body,
      t("Will you begin the journey?", "คุณจะเริ่มการเดินทางหรือไม่?"),
      "ob-center ob-question",
    );
    el(
      "p",
      body,
      t("Your records stay on this device.", "ข้อมูลทั้งหมดเก็บอยู่ในเครื่องนี้เท่านั้น"),
      "ob-center muted ob-small",
    );
    const shaky = shakyHome();
    if (shaky)
      el(
        "p",
        body,
        shaky === "inapp"
          ? t(
              "You are inside another app's browser. Open this link in Safari or Chrome first, or your records will not come with you.",
              "ตอนนี้เปิดอยู่ในเบราว์เซอร์ของแอปอื่น เปิดลิงก์นี้ใน Safari หรือ Chrome ก่อน ไม่งั้นข้อมูลจะไม่ตามไป",
            )
          : t(
              "On iPhone, add the app to the home screen first (Share, then Add to Home Screen) and open it from the icon. Records made here do not move to the icon.",
              "บน iPhone ให้เพิ่มลงหน้าจอโฮมก่อน (กดแชร์ แล้วเลือก เพิ่มไปยังหน้าจอโฮม) แล้วเปิดจากไอคอน ข้อมูลที่กรอกตรงนี้จะไม่ย้ายไปที่ไอคอน",
            ),
        "ob-center ob-small ob-shaky",
      );
    const choice = el("div", body, undefined, "ob-yesno");
    button(choice, t("Accept", "ยอมรับ"), () => go(1), "primary");
    const reply = el("p", body, "", "ob-center ob-small ob-refuse");
    reply.setAttribute("aria-live", "polite");
    const decline = button(choice, t("Decline", "ปฏิเสธ"), () => {
      reply.textContent = t(
        "Declining is not an option. The journey is waiting for you.",
        "การปฏิเสธไม่ใช่ทางเลือก การเดินทางกำลังรอคุณอยู่",
      );
      win.classList.remove("ob-shake");
      void win.clientWidth;
      win.classList.add("ob-shake");
      decline.disabled = true;
    });
    if (!calm) {
      const pieces = ["[WELCOME, ", "PLAYER.", "]"];
      const total = pieces.join("").length;
      let n = 0;
      setTimeout(() => {
        const timer = setInterval(() => {
          if (!hero.isConnected) return clearInterval(timer);
          n++;
          let left = n;
          for (const [i, x] of pieces.entries()) {
            parts[i].textContent = x.slice(0, Math.max(0, left));
            left -= x.length;
          }
          if (n >= total) clearInterval(timer);
        }, 70);
      }, 1300);
    }
    introDone = true;
    const extra = el("div", root, undefined, "ob-extra");
    const restoreLabel = el("label", extra, undefined, "ob-file");
    el(
      "span",
      restoreLabel,
      t("I have a backup · restore", "มีไฟล์สำรองอยู่แล้ว · กู้คืน"),
    );
    const file = el("input", restoreLabel);
    file.type = "file";
    file.accept = ".json,application/json";
    file.onchange = () => file.files.length && restore(file.files[0]);
    button(extra, t("ไทย", "English"), toggleLang, "ob-link");
    button(
      extra,
      t("Set up manually in Settings", "ตั้งค่าเองแบบละเอียด"),
      () => {
        manual = true;
        root.remove();
        done("settings");
      },
      "ob-link",
    );
    el("small", root, t("Version ", "เวอร์ชัน ") + buildId, "ob-version");
  }

  if (step === 1) {
    const name = field(body, t("Player name", "ชื่อผู้เล่น"), draft.name, {
      type: "text",
      maxLength: 40,
      required: true,
    });
    const g = el("div", body, undefined, "ob-grid");
    const age = field(g, t("Age", "อายุ"), draft.age, {
      min: 18,
      max: 99,
      required: true,
    });
    const sex = field(
      g,
      t("Sex (energy equation)", "เพศ (สูตรพลังงาน)"),
      draft.sex,
      {
        select: [
          ["male", t("Male", "ชาย")],
          ["female", t("Female", "หญิง")],
        ],
      },
    );
    const height = field(g, t("Height (cm)", "ส่วนสูง (ซม.)"), draft.height, {
      min: 100,
      max: 250,
      step: 0.1,
      required: true,
    });
    const weight = field(g, t("Weight (kg)", "น้ำหนัก (กก.)"), draft.weight, {
      min: 30,
      max: 350,
      step: 0.1,
      required: true,
    });
    const waist = field(
      body,
      t("Waist at the navel (cm) · optional", "รอบเอวระดับสะดือ (ซม.) · ไม่บังคับ"),
      draft.waist,
      { min: 40, max: 250, step: 0.1 },
    );
    el(
      "p",
      body,
      t(
        "Waist gives a better body-fat estimate for your rank.",
        "ใส่รอบเอวด้วย ค่าไขมันกับแรงก์จะแม่นขึ้น",
      ),
      "muted ob-small",
    );
    keep = () =>
      Object.assign(draft, {
        name: name.value.trim(),
        age: num(age),
        sex: sex.value,
        height: num(height),
        weight: num(weight),
        waist: num(waist),
      });
    nav(() => {
      keep();
      // The preset projects are male characters; women start on a self-defined project
      // (until someone picks one, also after correcting this answer).
      if (!draft.refPicked)
        draft.ref = draft.sex === "female" ? "self" : "toji";
      go(2);
    });
  }

  if (step === 2) {
    el("span", body, t("Goal", "เป้าหมาย"), "ob-label");
    const goals = el("div", body, undefined, "ob-choice");
    for (const [k, en, th] of [
      ["cut", "Lose fat", "ลดไขมัน"],
      ["gain", "Build muscle", "เพิ่มกล้าม"],
      ["keep", "Maintain", "รักษา"],
    ]) {
      const b = button(goals, t(en, th), () => {
        draft.goal = k;
        for (const x of goals.children)
          x.setAttribute("aria-pressed", String(x === b));
        if (!draft.targetTyped) target.value = String(suggested());
        problem.textContent = "";
      });
      b.setAttribute("aria-pressed", String(draft.goal === k));
    }
    const g = el("div", body, undefined, "ob-grid");
    // Follows the weight and the goal until the player types a number of their own.
    const suggested = () =>
      suggestTarget(draft.weight, draft.height, draft.goal);
    const target = field(
      g,
      t("Goal weight (kg)", "น้ำหนักเป้าหมาย (กก.)"),
      draft.targetTyped ? draft.target : suggested(),
      {
        min: 30,
        max: 350,
        step: 0.1,
        required: true,
      },
    );
    const minutes = field(
      g,
      t("Minutes per session", "เวลาต่อครั้ง (นาที)"),
      draft.minutes,
      {
        min: 15,
        max: 180,
        required: true,
      },
    );
    el(
      "p",
      body,
      t(
        "Next you choose how many days a week you can train. Your weekly plan follows that number, and you can move training days later in Settings.",
        "หน้าถัดไปจะถามว่าเข้ายิมได้กี่วันต่อสัปดาห์ ตารางจะจัดตามจำนวนวันนั้น และย้ายวันฝึกทีหลังได้ที่หน้าตั้งค่า",
      ),
      "muted ob-small",
    );
    target.addEventListener("input", () => {
      draft.targetTyped = target.value !== "";
      problem.textContent = "";
    });
    const problem = el("p", body, "", "danger ob-small");
    problem.setAttribute("role", "alert");
    keep = () =>
      Object.assign(draft, { target: num(target), minutes: num(minutes) });
    nav(
      () => {
        keep();
        go(3);
      },
      undefined,
      () => {
        const to = num(target);
        const floor = healthyFloor(draft.height);
        const wrong =
          draft.goal === "cut"
            ? cutProblem(draft.weight, to, draft.height)
            : "";
        problem.textContent =
          wrong === "under"
            ? t(
                "Your weight is already at the lowest healthy weight for your height (about " +
                  floor +
                  " kg), so the app will not plan fat loss. Choose Build muscle or Maintain.",
                "น้ำหนักตอนนี้อยู่ที่เกณฑ์ต่ำสุดของส่วนสูงนี้แล้ว (ประมาณ " +
                  floor +
                  " กก.) แอปจะไม่วางแผนลดไขมันให้ เลือกเพิ่มกล้ามหรือรักษาน้ำหนักแทน",
              )
            : wrong === "low"
              ? t(
                  "That goal is below the healthy range for your height. The lowest goal the app plans for is " +
                    floor +
                    " kg.",
                  "เป้าหมายนี้ต่ำกว่าเกณฑ์สุขภาพของส่วนสูงนี้ ตั้งต่ำสุดได้ " + floor + " กก.",
                )
              : (draft.goal === "cut" && to >= draft.weight) ||
                  (draft.goal === "gain" && to <= draft.weight)
                ? t(
                    "Your goal weight points the other way from your goal. Change one of them.",
                    "น้ำหนักเป้าหมายสวนทางกับเป้าหมายที่เลือก แก้อย่างใดอย่างหนึ่ง",
                  )
                : "";
        return !problem.textContent;
      },
    );
  }

  if (step === 3) {
    const choose = (key, label, options) => {
      el("span", body, label, "ob-label");
      const row = el("div", body, undefined, "ob-choice ob-choice-tall");
      for (const [k, en, th, hintEn, hintTh] of options) {
        const b = button(row, "", () => {
          draft[key] = k;
          for (const x of row.children)
            x.setAttribute("aria-pressed", String(x === b));
        });
        el("strong", b, t(en, th));
        el("small", b, t(hintEn, hintTh));
        b.setAttribute("aria-pressed", String(draft[key] === k));
      }
    };
    choose("life", t("Your day outside the gym", "ชีวิตประจำวันนอกยิม"), [
      [
        "sit",
        "Mostly sitting",
        "นั่งเป็นหลัก",
        "study, office, gaming",
        "เรียน ออฟฟิศ เล่นเกม",
      ],
      [
        "feet",
        "On your feet",
        "ยืนเดินบ่อย",
        "walk a lot, shop work",
        "เดินเยอะ งานหน้าร้าน",
      ],
      [
        "physical",
        "Physical work",
        "ใช้แรงงาน",
        "lifting, labour, sport",
        "ยกของ งานแรง เล่นกีฬา",
      ],
    ]);
    const days = field(
      body,
      t("Gym days per week", "เข้ายิมกี่วันต่อสัปดาห์"),
      draft.days,
      {
        select: [0, 1, 2, 3, 4, 5, 6, 7].map((d) => [
          String(d),
          d + " " + t("days", "วัน"),
        ]),
      },
    );
    const planNote = [
      t(
        "No gym days: each day is a light recovery mission.",
        "ไม่เข้ายิม: ทุกวันเป็นภารกิจฟื้นตัวเบา ๆ",
      ),
      t(
        "1 day: one full-body session that trains every muscle.",
        "1 วัน: ฝึกทั้งตัว 1 ครั้ง ได้ทุกกล้ามเนื้อ",
      ),
      t(
        "2 days: full body A and B, with rest days between.",
        "2 วัน: ฝึกทั้งตัว A และ B มีวันพักคั่น",
      ),
      t(
        "3 days: full body A, B and C, never two days in a row.",
        "3 วัน: ฝึกทั้งตัว A, B, C ไม่ฝึกติดกัน 2 วัน",
      ),
      t(
        "4 days: Upper A, Lower A, Upper B, Lower B.",
        "4 วัน: บน A, ล่าง A, บน B, ล่าง B",
      ),
      t(
        "5 days: upper/lower plus one day for your project's focus muscles.",
        "5 วัน: บน/ล่าง และอีก 1 วันเน้นกล้ามเป้าหมายของโปรเจกต์",
      ),
      t(
        "6 days: upper/lower plus two focus days.",
        "6 วัน: บน/ล่าง และวันเน้นเป้าหมายอีก 2 วัน",
      ),
      t(
        "7 days: the 6-day plan. Keep at least one full rest day to recover.",
        "7 วัน: ใช้แผน 6 วัน ควรมีวันพักเต็มอย่างน้อย 1 วันเพื่อฟื้นตัว",
      ),
    ];
    const dayNote = el("p", body, "", "muted ob-small");
    const updateDays = () => {
      dayNote.textContent = planNote[Math.min(7, Number(days.value))] ?? "";
    };
    days.onchange = updateDays;
    updateDays();
    choose("level", t("How long have you trained?", "เล่นเวทมานานแค่ไหน"), [
      ["beginner", "Beginner", "มือใหม่", "under 1 year", "ไม่ถึง 1 ปี"],
      ["intermediate", "Intermediate", "กลาง", "1–3 years", "1–3 ปี"],
      ["advanced", "Advanced", "นาน", "3+ years", "3 ปีขึ้นไป"],
    ]);
    keep = () => {
      draft.days = Number(days.value);
    };
    nav(() => {
      keep();
      go(4);
    });
  }

  if (step === 4) {
    const s = suggestTargets(answers());
    // New answers get a new suggestion; the same answers keep the calories typed here.
    const basis = [
      "age",
      "sex",
      "height",
      "weight",
      "target",
      "goal",
      "life",
      "days",
      "level",
    ]
      .map((k) => draft[k])
      .join();
    if (draft.basis !== basis) {
      draft.kcal = draft.fat = null;
      draft.basis = basis;
    }
    draft.kcal ??= s.kcal;
    draft.fat ??= s.fat;
    el(
      "p",
      body,
      t(
        "The system calculated your starting targets. Adjust any value.",
        "ระบบคำนวณค่าเริ่มต้นจากข้อมูลของคุณแล้ว แก้ได้ทุกช่อง",
      ),
      "muted",
    );
    const plan = goalPlan(draft.weight, draft.target, draft.goal, draft.level);
    const burn = s.burn;
    const rec = el("div", body, undefined, "ob-rec");
    el("small", rec, t("Recommended for you", "แนะนำสำหรับคุณ"));
    const range = intakeRange(burn, draft.goal, draft.level);
    el(
      "strong",
      rec,
      (range[0] === range[1]
        ? range[0].toLocaleString()
        : range[0].toLocaleString() + "–" + range[1].toLocaleString()) +
        " " +
        t("kcal a day", "kcal ต่อวัน"),
    );
    if (draft.goal === "cut" && range[0] === MIN_KCAL)
      el(
        "p",
        rec,
        t(
          "1,200 is the lowest the app plans. To eat less than that, ask a doctor or dietitian first.",
          "1,200 คือต่ำสุดที่แอปตั้งให้ ถ้าจะกินน้อยกว่านี้ ปรึกษาหมอหรือนักโภชนาการก่อน",
        ),
        "muted",
      );
    const recKcal = el("span", rec, "", "ob-chosen");
    el(
      "p",
      rec,
      t(
        "kcal is the energy in food. Your body uses about " +
          burn.toLocaleString() +
          " kcal a day (" +
          {
            sit: "mostly sitting",
            feet: "on your feet",
            physical: "physical work",
          }[draft.life] +
          ", " +
          draft.days +
          " gym days a week).",
        "kcal คือพลังงานจากอาหาร ร่างกายคุณใช้ประมาณวันละ " +
          burn.toLocaleString() +
          " kcal (" +
          { sit: "นั่งเป็นหลัก", feet: "ยืนเดินบ่อย", physical: "ใช้แรงงาน" }[
            draft.life
          ] +
          " เข้ายิมสัปดาห์ละ " +
          draft.days +
          " วัน)",
      ),
    );
    const pace = el("p", rec, "", "ob-pace");
    const fmtMonth = (weeks) => {
      const when = new Date();
      when.setDate(when.getDate() + weeks * 7);
      return new Intl.DateTimeFormat(t("en-GB", "th-TH"), {
        month: "long",
        year: "numeric",
      }).format(when);
    };
    const meals = el("p", rec, "", "muted");
    const g = el("div", body, undefined, "ob-grid");
    const kcal = field(
      g,
      t("Energy (kcal/day)", "พลังงาน (kcal/วัน)"),
      draft.kcal,
      {
        min: 1200,
        max: 6500,
        required: true,
      },
    );
    const macros = macroPicker(body, {
      t,
      weight: draft.weight,
      goal: draft.goal,
      kcal: () => num(kcal) || 0,
      value:
        draft.macro === undefined
          ? undefined
          : {
              macro: draft.macro,
              proteinPerKg: draft.proteinPerKg,
              fat: draft.fat,
            },
    });
    const table = el("div", body, undefined, "ob-calc");
    const line = (label, value) => {
      const r = el("div", table);
      el("span", r, label);
      return el("b", r, value);
    };
    line(t("Activity multiplier", "ตัวคูณกิจกรรม"), String(s.activity));
    const update = () => {
      const k = num(kcal) || 0;
      if (!(k > 0)) {
        recKcal.textContent = "";
        pace.textContent = t(
          "Enter your daily calories to see your pace.",
          "กรอกแคลต่อวันเพื่อดูว่าน้ำหนักจะเปลี่ยนเร็วแค่ไหน",
        );
        pace.classList.remove("warn");
        meals.textContent = "";
        macros?.refresh();
        return;
      }
      recKcal.textContent =
        t("You chose ", "คุณเลือก ") +
        k.toLocaleString() +
        " kcal" +
        (k < range[0] || k > range[1]
          ? t(" · outside the recommended range", " · นอกช่วงที่แนะนำ")
          : t(" · within the range", " · อยู่ในช่วงที่แนะนำ"));
      const v = paceFromIntake(k, burn, draft.weight, draft.target);
      // Holding weight: rounding the target to 50 kcal is not "moving away".
      const steady = Math.abs(v.weekly) < (draft.goal === "keep" ? 0.11 : 0.02);
      const dir = v.weekly < 0 ? t("lose", "ลด") : t("gain", "ขึ้น");
      pace.textContent = plan.mismatch
        ? t(
            "Your goal weight points the other way from your goal. Go back and check both.",
            "น้ำหนักเป้าหมายสวนทางกับเป้าหมายที่เลือก ย้อนกลับไปเช็กอีกครั้ง",
          )
        : steady
          ? t(
              "At this intake your weight stays about the same.",
              "กินเท่านี้น้ำหนักจะคงที่ประมาณเดิม",
            )
          : t(
              "At " +
                k.toLocaleString() +
                " kcal you " +
                dir +
                " about " +
                Math.abs(v.weekly) +
                " kg a week" +
                (v.weeks
                  ? " → " +
                    draft.target +
                    " kg in about " +
                    v.weeks +
                    " weeks (around " +
                    fmtMonth(v.weeks) +
                    ")."
                  : ", away from your goal weight."),
              "ที่ " +
                k.toLocaleString() +
                " kcal น้ำหนักจะ" +
                dir +
                "ประมาณสัปดาห์ละ " +
                Math.abs(v.weekly) +
                " กก." +
                (v.weeks
                  ? " → ถึง " +
                    draft.target +
                    " กก. ในราว " +
                    v.weeks +
                    " สัปดาห์ (ประมาณ" +
                    fmtMonth(v.weeks) +
                    ")"
                  : " ซึ่งสวนทางกับน้ำหนักเป้าหมาย"),
            ) +
            (v.aggressive
              ? v.weekly < 0
                ? t(
                    " Faster than usually advised: you lose more muscle.",
                    " เร็วกว่าที่แนะนำ จะเสียกล้ามมากขึ้น",
                  )
                : t(
                    " Faster than usually advised: more of it is fat.",
                    " เร็วกว่าที่แนะนำ จะได้ไขมันมากขึ้น",
                  )
              : "");
      pace.classList.toggle(
        "warn",
        plan.mismatch || v.aggressive || !(v.weeks || steady),
      );
      meals.textContent = t(
        "For example 3 meals of about " +
          Math.round(k / 3 / 10) * 10 +
          " kcal, or 4 of about " +
          Math.round(k / 4 / 10) * 10 +
          ".",
        "เช่น 3 มื้อ มื้อละประมาณ " +
          Math.round(k / 3 / 10) * 10 +
          " kcal หรือ 4 มื้อ มื้อละประมาณ " +
          Math.round(k / 4 / 10) * 10,
      );
      macros.refresh();
    };
    kcal.oninput = update;
    update();
    const surplus = (LEVEL[draft.level] ?? LEVEL.beginner).surplus;
    const shiftText =
      draft.goal === "cut"
        ? t(", then − 400 kcal to lose fat.", " แล้วลบ 400 kcal เพื่อลดไขมัน")
        : draft.goal === "gain"
          ? t(
              ", then + " +
                surplus +
                " kcal to build muscle (beginner +300, intermediate +200, experienced +150: the longer you have trained, the slower muscle comes, so the surplus is smaller).",
              " แล้วบวก " +
                surplus +
                " kcal เพื่อเพิ่มกล้าม (มือใหม่ +300, ระดับกลาง +200, มีประสบการณ์ +150 ยิ่งฝึกมานาน กล้ามยิ่งขึ้นช้า จึงบวกน้อยลง)",
            )
          : t(
              ", with nothing added or removed to maintain your weight.",
              " โดยไม่บวกไม่ลบ เพื่อรักษาน้ำหนัก",
            );
    el(
      "p",
      body,
      t(
        "Resting energy (Mifflin–St Jeor) × " +
          s.activity +
          " for your activity" +
          shiftText +
          " This formula is usually within about ±10–15% of your real burn, so treat it as a starting point: if your 7-day average weight does not move as planned after 2–3 weeks, adjust by 100–200 kcal.",
        "พลังงานขณะพัก (สูตร Mifflin–St Jeor) × " +
          s.activity +
          " ตามกิจกรรมของคุณ" +
          shiftText +
          " สูตรนี้มักคลาดจากที่ร่างกายใช้จริงราว ±10–15% ให้ใช้เป็นจุดเริ่มต้น ถ้าผ่านไป 2–3 สัปดาห์แล้วน้ำหนักเฉลี่ย 7 วันไม่เป็นตามแผน ให้ปรับขึ้นหรือลง 100–200 kcal",
      ),
      "muted ob-small",
    );
    const error = el("p", body, "", "danger ob-small");
    keep = () => {
      const m = macros.get();
      Object.assign(draft, {
        kcal: num(kcal),
        fat: m.fat,
        macro: m.macro,
        proteinPerKg: m.proteinPerKg,
      });
    };
    nav(
      () => {
        keep();
        go(5);
      },
      t("Confirm", "ยืนยัน"),
      () => {
        const ok = !macros.get().split.warnings.includes("kcal-short");
        error.textContent = ok
          ? ""
          : t(
              "Energy is too low for this protein and fat.",
              "พลังงานน้อยเกินสำหรับโปรตีนและไขมันนี้",
            );
        return ok;
      },
    );
  }

  if (step === 5) {
    el(
      "p",
      body,
      draft.days > 0 && draft.days < 4
        ? t(
            "Choose the physique you are building. With 1–3 gym days you train the whole body; its focus muscles come in from 4 days.",
            "เลือกหุ่นที่อยากเป็น เข้ายิม 1–3 วันจะได้ฝึกทั้งตัว จุดเน้นของหุ่นเริ่มเมื่อเข้ายิม 4 วันขึ้นไป",
          )
        : t(
            "Choose the physique you are building. Training days follow it.",
            "เลือกหุ่นที่อยากเป็น ตารางฝึกจะเน้นตามนี้",
          ),
      "muted",
    );
    const grid = el("div", body, undefined, "ob-class");
    // Same artwork as the Transformation page presets.
    const art = {
      toji: "reference-toji",
      jinwoo: "reference-jinwoo",
      baki: "reference-baki",
      wayne: "reference-wayne",
      self: "reference-self",
    };
    for (const r of refs.filter((x) => x[0] !== "custom")) {
      const b = button(grid, "", () => {
        draft.ref = r[0];
        draft.refPicked = true;
        for (const x of grid.children)
          x.setAttribute("aria-pressed", String(x === b));
      });
      b.setAttribute("aria-pressed", String(draft.ref === r[0]));
      if (art[r[0]])
        b.style.backgroundImage =
          'linear-gradient(transparent 35%, rgb(3 6 14 / 0.88)), url("art/' +
          art[r[0]] +
          '.webp")';
      el("strong", b, r[0] === "self" ? t("Self-defined", "กำหนดเอง") : r[1]);
      el(
        "small",
        b,
        r[0] === "self" ? t("Your own goals", "ตั้งเป้าเอง") : t(r[5], r[6]),
      );
    }
    nav(() => go(6));
  }

  if (step === 6) {
    el(
      "p",
      body,
      t(
        "What can you lift today? Skip anything you have not tested.",
        "วันนี้ยกได้เท่าไร ท่าไหนยังไม่เคยลองให้เว้นไว้",
      ),
      "muted",
    );
    const g = el("div", body, undefined, "ob-grid");
    const lifts = [
      ["bench-press", t("Bench press 1RM (kg)", "เบนช์เพรส 1RM (กก.)"), 1, 500],
      ["squat", t("Squat 1RM (kg)", "สควอต 1RM (กก.)"), 1, 500],
      ["deadlift", t("Deadlift 1RM (kg)", "เดดลิฟต์ 1RM (กก.)"), 1, 500],
      ["pull-up", t("Pull-ups (max reps)", "ดึงข้อ (ครั้ง)"), 1, 100],
    ].map(([id, label, min, max]) => [
      id,
      field(g, label, draft.lifts[id], {
        min,
        max,
        step: id === "pull-up" ? 1 : 0.5,
      }),
    ]);
    const error = el("p", body, "", "danger ob-small");
    keep = () => {
      for (const [id, i] of lifts) draft.lifts[id] = num(i);
    };
    nav(
      async () => {
        keep();
        try {
          await finish();
        } catch (e) {
          error.textContent = explain(e);
        }
      },
      t("Finish assessment", "ประเมินผล"),
    );
  }

  async function finish() {
    const date = isoDay();
    const lifts = Object.fromEntries(
      Object.entries(draft.lifts).filter(([, v]) => v > 0),
    );
    const next = await commit((s) => {
      s.profile = {
        name: draft.name,
        goal: draft.goal,
        life: draft.life,
        days: draft.days,
        level: draft.level,
        macro: draft.macro ?? "balanced",
        proteinPerKg: draft.proteinPerKg ?? 2,
        currency: draft.currency,
        age: draft.age,
        height: draft.height,
        weight: draft.weight,
        target: draft.target,
        kcal: draft.kcal,
        fat: draft.fat,
        activity: suggestTargets(answers()).activity,
        budget: draft.budget,
        minutes: draft.minutes,
        increment: 2.5,
        sex: draft.sex,
        week: weekFor(draft.days),
      };
      if (!s.measures.some((m) => m.date === date))
        s.measures.push({
          id: crypto.randomUUID(),
          date,
          weight: draft.weight,
          waist: draft.waist,
          chest: null,
          arm: null,
          shoulder: null,
        });
      if (Object.keys(lifts).length) s.baseline = { date, lifts };
      const ref = refs.find((r) => r[0] === draft.ref);
      rememberProject(s, {
        ...activeProject(s),
        ref: draft.ref,
        name: (
          "PROJECT " + (draft.ref === "self" ? draft.name || "SELF" : draft.ref)
        )
          .toUpperCase()
          .slice(0, 80),
        priority: ref[5] === "Custom" ? "" : ref[5],
        history: [],
      });
    });
    keepDraft(true);
    reveal(next);
  }

  function reveal(s) {
    root.replaceChildren();
    root.classList.add("ob-reveal");
    const box = el("section", root, undefined, "ob-win");
    const h = el("div", box, undefined, "ob-title");
    el("i", h, "!");
    el("span", h, "ASSESSMENT COMPLETE");
    const date = isoDay();
    const hunter = hunterProfile(withBaseline(s, date), date, draft.weight);
    el("p", box, t("Your lifter rank is", "ระดับลิฟเตอร์ของคุณคือ"), "ob-center");
    const badge = el("div", box, undefined, "ob-rank");
    crest(badge, hunter?.rank ?? "E");
    if (hunter)
      el(
        "p",
        box,
        t(...BUILDS[hunter.build]) +
          " · " +
          t("Strength", "แรง") +
          " " +
          (hunter.strength ?? "—") +
          " · " +
          t("Physique", "รูปร่าง") +
          " " +
          hunter.physique,
        "ob-center muted",
      );
    el(
      "p",
      box,
      t(
        "Log real working sets to rise. Your baseline only sets the starting rank.",
        "บันทึกเซตจริงเพื่อเลื่อนแรงก์ ค่าเริ่มต้นใช้กำหนดแรงก์แรกเท่านั้น",
      ),
      "ob-center ob-small muted",
    );
    const enter = button(
      box,
      t("Enter the system", "เข้าสู่ระบบ"),
      () => {
        root.remove();
        done("home");
      },
      "primary",
    );
    enter.focus();
  }

  root.querySelector("input,button.primary")?.focus();
}
