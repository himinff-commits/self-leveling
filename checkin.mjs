import { action, icon, node } from "./interface.mjs";
/** The answers a player taps, in words, with the number each one stores. The numbers keep
 * the 0–10 scales of readiness(): high energy is good, high soreness and stress are bad. */
export const LEVELS = {
  energy: [
    [2, "Drained", "หมดแรง"],
    [4, "Low", "น้อย"],
    [7, "Normal", "ปกติ"],
    [8, "Good", "ดี"],
    [10, "Full", "เต็มที่"],
  ],
  soreness: [
    [0, "None", "ไม่ปวด"],
    [3, "A little", "นิดหน่อย"],
    [5, "Some", "ปานกลาง"],
    [7, "A lot", "ปวดมาก"],
    [9, "Can hardly move", "ขยับแทบไม่ไหว"],
  ],
  stress: [
    [0, "Calm", "สบาย"],
    [3, "A little", "นิดหน่อย"],
    [5, "Some", "ปานกลาง"],
    [7, "A lot", "มาก"],
    [9, "Too much", "หนักมาก"],
  ],
  quality: [
    [1, "Bad", "แย่"],
    [2, "Poor", "ไม่ค่อยดี"],
    [3, "OK", "พอใช้"],
    [4, "Good", "ดี"],
    [5, "Great", "ดีมาก"],
  ],
};
/** The answer closest to a number typed before there were words. Halfway between two goes
 * to the careful one: less energy or sleep quality, more soreness or stress. */
export function nearestLevel(key, value) {
  const values = LEVELS[key].map(([v]) => v);
  if (key === "soreness" || key === "stress") values.reverse();
  return values.reduce((a, b) =>
    Math.abs(b - value) < Math.abs(a - value) ? b : a,
  );
}
export function levelWord(key, value, t) {
  const near = nearestLevel(key, value);
  const [, en, th] = LEVELS[key].find(([v]) => v === near);
  return t(en, th);
}
/** What the questions start with. Today's own check-in comes back exactly as it was saved.
 * A new day starts at the last answers, on the nearest word and half hour; the warnings
 * start empty every day, and a first check-in starts with only a usual night's sleep. */
export function startAnswers(today, last) {
  if (today) {
    const { sleep, energy, soreness, stress, pain, warning, decline } = today;
    const quality = today.quality ?? null;
    return { sleep, energy, soreness, stress, quality, pain, warning, decline };
  }
  const near = (key) =>
    last?.[key] == null ? null : nearestLevel(key, last[key]);
  return {
    sleep: last ? Math.round(last.sleep * 2) / 2 : 7.5,
    energy: near("energy"),
    soreness: near("soreness"),
    stress: near("stress"),
    quality: near("quality"),
    pain: false,
    warning: false,
    decline: false,
  };
}
/** The next half hour up (1) or down (-1), within a day. */
export function stepSleep(hours, way) {
  const halves = hours * 2;
  const next = way > 0 ? Math.floor(halves) + 1 : Math.ceil(halves) - 1;
  return Math.min(48, Math.max(0, next)) / 2;
}
const QUESTIONS = [
  ["energy", "Energy today", "วันนี้มีแรงแค่ไหน"],
  ["soreness", "Sore muscles", "ปวดกล้ามไหม"],
  ["stress", "Stress", "เครียดไหม"],
];
const WARNINGS = [
  ["pain", "Abnormal pain or acute injury", "ปวดผิดปกติหรือบาดเจ็บ"],
  [
    "warning",
    "Warning symptom (e.g. chest pain, fainting, fever, dark urine with severe muscle pain)",
    "มีอาการเตือน เช่น เจ็บหน้าอก เป็นลม ไข้ หรือปวดกล้ามเนื้อรุนแรงร่วมกับปัสสาวะสีเข้ม",
  ],
  ["decline", "Recent performance has declined", "สมรรถนะช่วงนี้ลดลง"],
];
/** The daily questions, the same in the SYSTEM window and on the Recovery page. `answers`
 * is changed in place, so a redraw or a stray tap outside the window loses nothing.
 * @param {HTMLElement} parent
 * @param {{ t: (en: string, th: string) => string, answers: any,
 *   save: () => Promise<unknown>, explain: (e: any) => string }} o */
export function checkinQuestions(parent, { t, answers, save, explain }) {
  const form = node(parent, "form", "", "checkin");
  const sleep = node(form, "div", "", "ask ask-sleep");
  node(sleep, "b", t("Slept last night", "เมื่อคืนนอน"));
  const stepper = node(sleep, "div", "", "stepper");
  const move = (way) => {
    answers.sleep = stepSleep(answers.sleep, way);
    hours.textContent = answers.sleep + t(" h", " ชม.");
  };
  action(stepper, "−", () => move(-1)).setAttribute(
    "aria-label",
    t("Half an hour less", "ลดครึ่งชั่วโมง"),
  );
  const hours = node(stepper, "output", answers.sleep + t(" h", " ชม."));
  action(stepper, "+", () => move(1)).setAttribute(
    "aria-label",
    t("Half an hour more", "เพิ่มครึ่งชั่วโมง"),
  );
  /** Five answers in one row; an optional one is taken back by tapping it again. */
  const chips = (p, key, label, optional = false) => {
    const row = node(p, "div", "", "chips answers");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", label);
    const picked = () =>
      answers[key] == null ? null : nearestLevel(key, answers[key]);
    const show = () => {
      for (const [i, [value]] of LEVELS[key].entries())
        row.children[i].setAttribute(
          "aria-pressed",
          String(value === picked()),
        );
    };
    for (const [value, en, th] of LEVELS[key])
      action(
        row,
        t(en, th),
        () => {
          answers[key] = optional && picked() === value ? null : value;
          p.classList.remove("missing");
          show();
        },
        "chip",
      );
    show();
  };
  for (const [key, en, th] of QUESTIONS) {
    const ask = node(form, "div", "", "ask");
    ask.dataset.ask = key;
    node(ask, "b", t(en, th));
    chips(ask, key, t(en, th));
  }
  const ticks = node(form, "div", "", "ask-ticks");
  for (const [key, en, th] of WARNINGS) {
    const label = node(ticks, "label", t(en, th), "check");
    const tick = node(label, "input");
    tick.type = "checkbox";
    tick.checked = answers[key];
    tick.onchange = () => {
      answers[key] = tick.checked;
    };
  }
  // Players who answer this one see it at once; for the others it stays folded.
  const more = node(form, "details", "", "ask-more");
  more.open = answers.quality != null;
  const name = t("Sleep quality", "คุณภาพการนอน");
  node(more, "summary", name + t(" · optional", " · ไม่บังคับ"));
  chips(more, "quality", name, true);
  const actions = node(form, "div", "", "actions");
  const note = node(actions, "p", "", "ask-note");
  note.setAttribute("role", "alert");
  const send = node(
    actions,
    "button",
    t("Save check-in", "บันทึกเช็กอิน"),
    "primary",
  );
  send.type = "submit";
  form.onsubmit = async (e) => {
    e.preventDefault();
    const open = QUESTIONS.filter(([key]) => answers[key] == null);
    for (const [key] of open)
      form.querySelector('[data-ask="' + key + '"]').classList.add("missing");
    note.textContent = open.length
      ? t("Pick one answer in every row.", "เลือกให้ครบทุกข้อก่อน")
      : "";
    if (open.length) {
      const first = form.querySelector(".missing");
      first.scrollIntoView({ block: "nearest" });
      first.querySelector("button").focus({ preventScroll: true });
      return;
    }
    send.disabled = true;
    try {
      await save();
    } catch (err) {
      note.textContent = explain(err);
    } finally {
      send.disabled = false;
    }
  };
  return form;
}
/** What the check-in decided: the score, one sentence and one button that goes on.
 * @param {HTMLElement} parent
 * @param {{ score: number | null, text: string, stop: boolean, label: string,
 *   go: () => void }} o */
export function checkinResult(parent, { score, text, stop, label, go }) {
  const box = node(parent, "div", "", "checkin-result");
  if (score !== null) {
    const line = node(box, "p", "", "checkin-score");
    node(line, "b", String(score));
    node(line, "span", "/100");
  }
  node(box, "p", text, stop ? "danger" : "checkin-say");
  const on = action(box, label, go, "primary pill-cta");
  icon(on, "arrow");
  on.append(on.firstElementChild);
  return on;
}
