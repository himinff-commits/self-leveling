# SELF LEVELING

**A training, food and recovery app that runs like a role-playing game and shows the research behind its plans.**

[**Open the app**](https://himinff-commits.github.io/self-leveling/) · free, no account · English and Thai · [อ่านภาษาไทย](#ภาษาไทย)

<p>
  <img src="docs/training.webp" width="32%" alt="Training day: the muscles it works and its exercises">
  <img src="docs/status.webp" width="32%" alt="Player status: muscles trained in the last seven days and rank">
  <img src="docs/science.webp" width="32%" alt="Science library: one study with its finding, limits and confidence rating">
</p>

*Screenshots use sample data.*

## What it does

You enter your body measurements, goal and gym days. The app builds a weekly plan and calorie targets, then adjusts them from what you log.

- **Weekly plan:** full-body, upper/lower or focus days, depending on how many days you train. A missed day can be moved within the week.
- **Daily check-in:** sleep, energy, soreness and stress give a readiness score. A low score makes the workout lighter or turns it into a recovery day.
- **Workout mode:** warm-up sets, rest timer, suggested next weight and a report at the end.
- **Exercise library:** 35 exercises with anatomy drawings, instructions and common mistakes.
- **Food:** calorie, protein, fat and carb targets, with a meal log.
- **Rank E to SSS:** compares your lifts and build with published reference data and common coaching standards.
- **Quests, XP and streaks:** planned rest days count, so resting never breaks a streak.

## The science

The Science library lists 38 publications. Each entry shows what the study found, where it falls short, what kind of study it is, a link to the original, and a confidence rating:

| Rating | Publications |
| --- | --- |
| High | 2 |
| Moderate | 26 |
| Limited | 10 |

The ratings are this project's own reading of the evidence. Some numbers, such as XP, streak rules and phase lengths, are design choices and not research findings.

The app is for adults aged 18 and over. It gives general training information and does not replace advice from a doctor or dietitian.

## Your data

Your records stay in your browser, on your device. There is no account, no analytics, and no server that receives them.

That also means nobody can recover them for you. Export a backup now and then from **Settings → App → Export backup**.

## Put it on your phone

**iPhone:** open the app in Safari, tap **Share**, then **Add to Home Screen**. Do this before you register, because records made in Safari do not move to the icon.

**Android:** open the app in Chrome, tap the **⋮** menu, then **Add to Home screen** or **Install app**.

After the first full load, it also works offline.

## Run or fork it

The app is plain HTML, CSS and JavaScript modules, with nothing to install or build. The tools that generate the artwork are not in this repository.

```sh
git clone https://github.com/himinff-commits/self-leveling.git
cd self-leveling
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

To publish your own copy, fork the repository and turn on GitHub Pages for the `main` branch. When you change a file, replace the release name (`toji-app-…`) everywhere it appears in `index.html`, `self-leveling.html` and `sw.js`, so that installed copies update.

## Who made it

Min conceived, designed and directed SELF LEVELING. AI coding assistants wrote the code under that direction.

## Licence and credits

- **Code:** [MIT](LICENSE).
- **Exercise drawings** (the `.svg` files in `art/`): CC0 1.0.
- **Body outlines:** adapted from react-native-body-highlighter, MIT, © 2022 ELABBASSI Hicham.
- **Fonts:** Cinzel, Montserrat and Noto Sans Thai, under the SIL Open Font License. The licence texts are in `fonts/`.
- **Characters:** the physique gallery refers to characters from manga, webtoons and comics. They belong to their owners. This project is not affiliated with them, and the licences above do not cover their names or pictures.

---

## ภาษาไทย

**แอปฝึกเวท อาหาร และการพักฟื้น ที่เล่นเหมือนเกม RPG และเปิดให้ดูงานวิจัยที่ใช้วางแผน**

[**เปิดแอป**](https://himinff-commits.github.io/self-leveling/) ใช้ฟรี ไม่ต้องสมัครบัญชี กดปุ่ม **ไทย** ในแอปเพื่อเปลี่ยนภาษา

### ทำอะไรได้บ้าง

ใส่สัดส่วนร่างกาย เป้าหมาย และจำนวนวันที่เข้ายิม แอปจะจัดตารางรายสัปดาห์กับเป้าแคลอรีให้ แล้วปรับตามสิ่งที่คุณจดไว้

- **ตารางฝึก:** จัดตามจำนวนวันที่ฝึก ถ้าพลาดวันไหน ย้ายไปวันอื่นในสัปดาห์ได้
- **เช็กอินประจำวัน:** ใช้การนอน พลังงาน ความล้า และความเครียดคิดเป็นคะแนนความพร้อม ถ้าคะแนนต่ำ แอปจะลดความหนักหรือเปลี่ยนเป็นวันพัก
- **โหมดฝึก:** มีเซตวอร์มอัป ตัวจับเวลาพัก น้ำหนักแนะนำครั้งต่อไป และรายงานหลังฝึก
- **คลังท่าฝึก:** 35 ท่า พร้อมภาพกล้ามเนื้อ วิธีทำ และข้อผิดพลาดที่เจอบ่อย
- **อาหาร:** เป้าแคลอรี โปรตีน ไขมัน คาร์บ และที่จดมื้ออาหาร
- **แรงก์ E ถึง SSS:** เทียบแรงและรูปร่างของคุณกับข้อมูลอ้างอิงที่ตีพิมพ์และเกณฑ์ที่โค้ชใช้กันทั่วไป
- **ภารกิจ XP และสตรีก:** วันพักตามแผนนับด้วย การพักจึงไม่ทำให้สตรีกขาด

### งานวิจัย

หน้างานวิจัยรวมไว้ 38 รายการ แต่ละรายการบอกผลที่พบ ข้อจำกัด ชนิดของงาน ลิงก์ต้นฉบับ และระดับความเชื่อมั่น (สูง 2 ปานกลาง 26 จำกัด 10) ระดับเหล่านี้โปรเจกต์ประเมินเอง ส่วน XP กติกาสตรีก และความยาวของแต่ละช่วงฝึกเป็นการออกแบบ ไม่ใช่ผลวิจัย

แอปนี้สำหรับผู้ใหญ่อายุ 18 ปีขึ้นไป ให้ข้อมูลการฝึกทั่วไป และใช้แทนคำแนะนำของแพทย์หรือนักกำหนดอาหารไม่ได้

### ข้อมูลของคุณ

ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์บนเครื่องของคุณ ไม่มีบัญชี ไม่มีการเก็บสถิติผู้ใช้ และไม่มีเซิร์ฟเวอร์รับข้อมูล ถ้าข้อมูลหายจะไม่มีใครกู้ให้ได้ จึงควรเก็บไฟล์สำรองเป็นระยะในหน้าตั้งค่าของแอป

### ติดตั้งบนมือถือ

- **iPhone:** เปิดใน Safari กด **แชร์** แล้วเลือก **เพิ่มไปยังหน้าจอโฮม** ทำก่อนลงทะเบียน เพราะข้อมูลที่กรอกใน Safari จะไม่ย้ายไปที่ไอคอน
- **Android:** เปิดใน Chrome กดเมนู **⋮** แล้วเลือก **เพิ่มลงในหน้าจอหลัก** หรือ **ติดตั้งแอป**

### ผู้สร้าง

Min เป็นคนคิด ออกแบบ และกำกับโปรเจกต์นี้ทั้งหมด ส่วนโค้ดเขียนโดย AI ตามที่กำกับ
