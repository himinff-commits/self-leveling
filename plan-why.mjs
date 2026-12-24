// Why the upper-body plan looks the way it does, split by how strong the reason is.
// Studies named here are in evidence.mjs (Science page) unless the line says otherwise.
/** @type {(...x: [string, string][]) => [string, string][]} */
const rows = (...x) => x;
/** Reasons for the growth version (three sets) or the two-set version.
 * @returns {{ title: [string, string], lines: [string, string][] }[]} */
export const planWhy = (three = false) => [
  {
    title: ["Supported by research", "มีงานวิจัยรองรับ"],
    lines: rows(
      ...(three
        ? rows(
            [
              "More weekly sets grew more muscle, but each extra set added less: 67 studies, 2,058 people. Counting indirect work as half, 11–18 sets a week gave a middling return and 19–29 a lower one. (Pelland 2026)",
              "เซตต่อสัปดาห์มากขึ้น กล้ามโตขึ้น แต่เซตที่เพิ่มยิ่งได้ผลน้อยลง: จาก 67 งาน 2,058 คน นับทางอ้อมครึ่งเซต ช่วง 11–18 คุ้มปานกลาง ช่วง 19–29 คุ้มน้อยลง (Pelland 2026)",
            ],
            [
              "Side delts, lats, chest and triceps get 18 direct sets a week, biceps 14. The review suggests 12–20 for trained young men; it also counts pressing and pulling sets, and saw no clear biceps gain past 20. (Baz-Valle 2022)",
              "ไหล่ข้าง ปีก อก และหลังแขน มัดละ 18 เซตตรงต่อสัปดาห์ หน้าแขน 14 งานรวมในชายอายุน้อยที่ฝึกแล้วแนะนำ 12–20 เซต แต่นับเซตท่าดันและท่าดึงด้วย และเกิน 20 ไม่เห็นหน้าแขนโตเพิ่มชัด (Baz-Valle 2022)",
            ],
          )
        : rows([
            "12 sets a week per muscle: a 2022 review of trained young men suggests 12–20. This plan sits at the low end. (Baz-Valle 2022)",
            "มัดละ 12 เซตต่อสัปดาห์: งานรวมในชายอายุน้อยที่ฝึกแล้วแนะนำ 12–20 เซต แผนนี้อยู่ขอบล่าง (Baz-Valle 2022)",
          ])),
      [
        "Stop with 1–2 reps left: thighs grew about as much as with sets to failure, with less fatigue. Not tested for every muscle. (Refalo 2024)",
        "หยุดเมื่อเหลือแรง 1–2 ครั้ง: ต้นขาหน้าโตใกล้เคียงกับเล่นจนหมดแรง แต่ล้าน้อยกว่า ยังไม่ได้ทดสอบทุกมัด (Refalo 2024)",
      ],
      [
        "6 to 25 reps: growth is similar across light and heavy loads when the sets are hard. Heavier is better for strength. (Schoenfeld 2021)",
        "6–25 ครั้ง: กล้ามโตใกล้กันทั้งน้ำหนักเบาและหนัก ถ้าเซตนั้นหนักจริง ส่วนแรงได้จากน้ำหนักมากดีกว่า (Schoenfeld 2021)",
      ],
      [
        "1.5–2.5 min rest: more than 1 min looks slightly better, and past 1.5 min no clear difference was found. (Singer 2024)",
        "พัก 1.5–2.5 นาที: เกิน 1 นาทีดูดีกว่าเล็กน้อย และเกิน 1.5 นาทียังไม่เห็นความต่างชัด (Singer 2024)",
      ],
      [
        "One short leg day: enough to hold strength and size at the same load for months, not to grow the legs. (Spiering 2021)",
        "ขาวันเดียวแบบสั้น: พอรักษาแรงและขนาดได้หลายเดือนถ้าใช้น้ำหนักเท่าเดิม แต่ไม่ได้ทำให้ขาโต (Spiering 2021)",
      ],
      [
        "Ab work does not burn belly fat. A smaller waist comes from less body fat overall; this plan makes the shoulders and lats wider instead. (Ramirez-Campillo 2022)",
        "ท่าท้องไม่ได้เผาไขมันหน้าท้อง เอวเล็กลงได้จากไขมันทั้งตัวที่ลดลง แผนนี้ช่วยให้ไหล่กับปีกกว้างขึ้นแทน (Ramirez-Campillo 2022)",
      ],
    ),
  },
  {
    title: ["Mixed or little evidence", "ผลยังไม่ชัดหรือมีงานน้อย"],
    lines: rows(
      ...(three
        ? rows(
            [
              "No muscle gets more than about 11 half-counted sets in one day: past that, extra growth was not clearly detectable. A preprint, not yet peer reviewed, with few very long sessions in it. (Remmert 2025)",
              "ไม่มีมัดไหนเกินราว 11 เซตต่อวันเมื่อนับทางอ้อมครึ่งเซต: เกินนั้นยังเห็นผลเพิ่มไม่ชัด งานนี้ยังไม่ผ่านการตรวจโดยผู้เชี่ยวชาญ และมีข้อมูลวันที่เล่นเยอะมากอยู่น้อย (Remmert 2025)",
            ],
            [
              "Biceps: 9, 18 and 27 weekly sets did not differ clearly in 49 trained men over 6 weeks, so the biceps are not pushed to 30. (Heaselgrave 2019)",
              "หน้าแขน: 9, 18 และ 27 เซตต่อสัปดาห์โตไม่ต่างกันชัดในชายที่ฝึกแล้ว 49 คน 6 สัปดาห์ แผนนี้จึงไม่ดันหน้าแขนไปถึง 30 (Heaselgrave 2019)",
            ],
            [
              "Triceps: 32 weekly sets grew them more than 16 in 27 trained men over 8 weeks, so triceps keep the third set everywhere. (Brigatto 2022)",
              "หลังแขน: 32 เซตต่อสัปดาห์โตกว่า 16 เซตในชายที่ฝึกแล้ว 27 คน 8 สัปดาห์ หลังแขนจึงได้เซตที่สามทุกวัน (Brigatto 2022)",
            ],
          )
        : []),
      [
        "Two or three days per muscle: frequency itself seems to add little growth when weekly sets are equal. (Pelland 2026)",
        "ฝึกมัดละ 2–3 วัน: ถ้าเซตรวมเท่ากัน จำนวนวันดูจะเพิ่มกล้ามได้น้อยมาก (Pelland 2026)",
      ],
      [
        "Side delts with cable or dumbbell: the same growth in one study of 24 trained people, 3–5 % in 8 weeks. Use whichever is free. (Larsen 2025)",
        "ไหล่ข้างด้วยเคเบิลหรือดัมเบล: โตเท่ากันในงานเดียวที่ทดสอบคนฝึกแล้ว 24 คน ราว 3–5 % ใน 8 สัปดาห์ เครื่องไหนว่างใช้อันนั้น (Larsen 2025)",
      ],
      [
        "Curls: arm position did not change biceps growth in 15 men. Two curls are for variety. (Attarieh 2025)",
        "ท่าหน้าแขน: ตำแหน่งแขนไม่ทำให้หน้าแขนโตต่างกันในชาย 15 คน ที่ใส่สองท่าเพื่อความหลากหลาย (Attarieh 2025)",
      ],
      [
        "Triceps get one overhead lift: one 12-week study of 21 untrained people found more growth than pushdowns. Not repeated in trained lifters as far as we found.",
        "หลังแขนมีท่าเหนือศีรษะ: งานเดียวในคนไม่เคยฝึก 21 คน 12 สัปดาห์ พบว่าโตกว่าพุชดาวน์ ยังไม่เจองานซ้ำในคนฝึกแล้ว",
      ],
      [
        "Lats: we found muscle-signal (EMG) studies, but none that compared lat growth between pulldowns and rows. The mix is a judgment.",
        "ปีก: เจอแต่งานวัดสัญญาณกล้ามเนื้อ ไม่เจองานที่เทียบว่าท่าดึงลงหรือโรว์ทำให้ปีกโตกว่ากัน สัดส่วนท่าจึงเป็นดุลยพินิจ",
      ],
    ),
  },
  {
    title: ["Judgment or player's choice", "ดุลยพินิจหรือความชอบของผู้เล่น"],
    lines: rows(
      ...(three
        ? rows(
            [
              "Curls on pull days stay at 2 sets: pulldowns and rows already work the biceps. A third set would make 12 half-counted sets that day and 30 a week.",
              "ท่าหน้าแขนในวันดึงคง 2 เซต: ท่าดึงกับโรว์ใช้หน้าแขนอยู่แล้ว ถ้าเพิ่มเป็น 3 จะเป็น 12 เซตในวันเดียว และ 30 เซตต่อสัปดาห์เมื่อนับทางอ้อมครึ่งเซต",
            ],
            [
              "The first 2 weeks stay at 2 sets to get used to the work. A judgment: adding 4–6 leg sets every 2 weeks did not clearly beat a fixed number in 31 trained men. (Enes 2024)",
              "สองสัปดาห์แรกท่าละ 2 เซตเพื่อให้ร่างกายปรับ: เป็นดุลยพินิจ งานในชายที่ฝึกแล้ว 31 คน เพิ่มเซตขาทีละ 4–6 ทุก 2 สัปดาห์ ไม่ได้โตกว่าคงจำนวนเซตเดิมชัดเจน (Enes 2024)",
            ],
            [
              "Most growth is the aim, not a promise. If lifts go down, joints ache or sleep suffers for two weeks, go back to 2 sets in Settings.",
              "เน้นโตสุดคือเป้าหมาย ไม่ใช่คำรับประกัน ถ้าแรงตก เจ็บข้อ หรือนอนแย่ติดกันสองสัปดาห์ ให้กลับไปแบบ 2 เซตในหน้าตั้งค่า",
            ],
            [
              "Leg lifts and abs stay at 2 sets: the short leg day is there to hold what you have.",
              "ท่าขาและท้องคง 2 เซต: วันขาสั้นมีไว้รักษาของเดิม",
            ],
          )
        : rows([
            "2 sets per lift: a preference. In trained men, 5 sets per lift grew the biceps and thighs more than 1; 2 sets were not tested. If arms or shoulders stall for 6–8 weeks, a third set is the first thing to add. (Schoenfeld 2019)",
            "ท่าละ 2 เซต: เป็นความชอบ งานในชายที่ฝึกแล้วพบว่าท่าละ 5 เซตทำให้หน้าแขนและต้นขาโตกว่า 1 เซต แต่ไม่ได้ทดสอบ 2 เซต ถ้าแขนหรือไหล่ไม่ขยับ 6–8 สัปดาห์ ให้เพิ่มเซตที่สามก่อน (Schoenfeld 2019)",
          ])),
      [
        "No Reawakening: not tested directly. After a 10-week break, beginners regained size and strength quickly on the same programme; joints and tendons were not measured. (Halonen 2024)",
        "ข้ามหวนคืน: ไม่มีงานทดสอบตรง ๆ มีงานที่ให้มือใหม่หยุด 10 สัปดาห์แล้วกลับไปโปรแกรมเดิม แรงและขนาดฟื้นเร็ว แต่ไม่ได้วัดข้อและเอ็น (Halonen 2024)",
      ],
      [
        "Weekend training, the order of lifts and RIR 2 on big lifts, 1 on small ones: chosen for time and safety.",
        "ฝึกเสาร์อาทิตย์ ลำดับท่า และท่าใหญ่ RIR 2 ท่าเล็ก RIR 1: เลือกตามเวลาที่ว่างและความปลอดภัย",
      ],
    ),
  },
];
