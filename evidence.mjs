// Curated literature with stable IDs. Rules describe areas of applicability.
export const evidenceVersion = "1.0.0";
export const references = [
  {
    id: "acsm-2026",
    doi: "10.1249/MSS.0000000000003897",
    url: "https://doi.org/10.1249/MSS.0000000000003897",
    title:
      "American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews",
    year: 2026,
    authors: "Currier BS et al.",
    studyDesign: "Position stand and overview of reviews",
    population: "Healthy adults in resistance training reviews.",
    finding:
      "Progressive resistance training improves strength and muscle size across several prescriptions.",
    limitation:
      "Review-level averages cannot set a returning athlete’s initial working load.",
    confidence: "High",
    applicability: "General training design for adults.",
    rules: ["training.progression"],
  },
  {
    id: "pelland-2026",
    doi: "10.1007/s40279-025-02344-w",
    url: "https://doi.org/10.1007/s40279-025-02344-w",
    title:
      "The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains",
    year: 2026,
    authors: "Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC",
    studyDesign: "Systematic review and meta-regressions",
    population: "Participants in longitudinal resistance training studies.",
    finding:
      "More weekly sets were associated with greater gains, with diminishing returns. Fractional accounting distinguished direct and indirect work.",
    limitation:
      "Study-level dose relationships cannot establish optimal volume or the contribution of a specific exercise for one person.",
    confidence: "Moderate",
    applicability: "Track volume and interpret response across sessions.",
    rules: ["training.volume", "training.makeup"],
  },
  {
    id: "robinson-2024",
    doi: "10.1007/s40279-024-02069-2",
    url: "https://doi.org/10.1007/s40279-024-02069-2",
    title:
      "Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions",
    year: 2024,
    authors: "Robinson ZP et al.",
    studyDesign: "Meta-regressions",
    population: "Adults in resistance training interventions.",
    finding:
      "Closer estimated proximity to failure was associated with greater hypertrophy. Strength outcomes had a less clear relationship.",
    limitation:
      "Researchers estimated repetitions in reserve across heterogeneous studies. A precise personal threshold cannot be inferred.",
    confidence: "Moderate",
    applicability: "Record effort alongside repetitions and technique.",
    rules: ["training.rir"],
  },
  {
    id: "refalo-2023",
    doi: "10.1007/s40279-022-01784-y",
    url: "https://doi.org/10.1007/s40279-022-01784-y",
    title:
      "Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis",
    year: 2023,
    authors: "Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ",
    studyDesign: "Systematic review and meta-analysis",
    population:
      "15 studies of healthy adults comparing failure and non-failure training.",
    finding:
      "Training to set failure gave only a trivial hypertrophy advantage overall, and no advantage when momentary muscular failure was compared with non-failure training.",
    limitation:
      "Definitions of failure varied between studies, and non-failure conditions rarely recorded RIR.",
    confidence: "Moderate",
    applicability:
      "Do not require training to failure; finishing closer to failure than planned is not penalised.",
    rules: ["training.rir"],
  },
  {
    id: "refalo-2024",
    doi: "10.1080/02640414.2024.2321021",
    url: "https://doi.org/10.1080/02640414.2024.2321021",
    title:
      "Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals",
    year: 2024,
    authors: "Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ",
    studyDesign: "Randomised within-participant trial",
    population:
      "Resistance-trained adults, quadriceps hypertrophy over eight weeks.",
    finding:
      "Stopping sets at 1–2 RIR produced quadriceps growth similar to training to momentary muscular failure.",
    limitation:
      "One muscle group and eight weeks; results may depend on exercise selection and order.",
    confidence: "Moderate",
    applicability:
      "Treat 1–2 RIR as close enough to failure; warn only about repeated failure sets on heavy free-weight lifts.",
    rules: ["training.rir"],
  },
  {
    id: "ribeiro-2020",
    doi: "10.3390/ijerph17186882",
    url: "https://doi.org/10.3390/ijerph17186882",
    title:
      "The Role of Specific Warm-up during Bench Press and Squat Exercises: A Novel Approach",
    year: 2020,
    authors:
      "Ribeiro B, Pereira A, Neves PP, Sousa AC, Ferraz R, Marques MC, Marinho DA, Neiva HP",
    studyDesign: "Randomised crossover trial",
    population:
      "Forty resistance-trained men performing bench press and squat at 80 % 1RM.",
    finding:
      "Specific warm-ups with sets at 40 % and 80 % of the training load improved force output; a few light repetitions alone were not enough.",
    limitation:
      "Acute performance in two lifts; long-term training effects were not measured.",
    confidence: "Limited",
    applicability:
      "Suggest 40 % × 6 and 80 % × 3 before the first compound lift for each muscle, one light set before isolation work.",
    rules: ["training.warmup"],
  },
  {
    id: "coleman-2024",
    doi: "10.7717/peerj.16777",
    url: "https://doi.org/10.7717/peerj.16777",
    title:
      "Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations",
    year: 2024,
    authors: "Coleman M, Burke R, Augustin F et al.",
    studyDesign: "Randomised controlled trial",
    population: "39 resistance-trained adults on a 9-week high-volume program.",
    finding:
      "A 1-week full break at the midpoint did not change lower-body hypertrophy, power or endurance, but lower-body strength improved less than with continuous training.",
    limitation:
      "One full-break design; reduced-volume deloads were not tested.",
    confidence: "Limited",
    applicability:
      "Make the light week lighter training (half the sets, RIR +2, same loads) rather than a full stop.",
    rules: ["training.deload", "training.makeup"],
  },
  {
    id: "moran-navarro-2017",
    doi: "10.1007/s00421-017-3725-7",
    url: "https://doi.org/10.1007/s00421-017-3725-7",
    title:
      "Time course of recovery following resistance training leading or not to failure",
    year: 2017,
    authors:
      "Morán-Navarro R, Pérez CE, Mora-Rodríguez R, de la Cruz-Sánchez E, González-Badillo JJ, Sánchez-Medina L, Pallarés JG",
    studyDesign: "Within-subject comparison of three protocols",
    population:
      "10 resistance-trained men; bench press and full squat, measured from 12 h before to 72 h after.",
    finding:
      "Sets taken to failure slowed neuromuscular, metabolic and hormonal recovery for up to 24–48 h; the same work stopped short of failure recovered faster.",
    limitation:
      "Small sample, two exercises and young trained men; recovery time for a whole upper or lower session is not measured directly.",
    confidence: "Limited",
    applicability:
      "Keep sessions for the same muscles about 48 h apart when sessions move; the app's RIR targets stop short of failure.",
    rules: ["training.spacing"],
  },
  {
    id: "bell-2023",
    doi: "10.1186/s40798-023-00633-0",
    url: "https://doi.org/10.1186/s40798-023-00633-0",
    title:
      "Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach",
    year: 2023,
    authors:
      "Bell L, Strafford BW, Coleman M, Androulakis Korakakis P, Nolan D",
    studyDesign: "Delphi consensus of coaches",
    population: "Strength and physique sport coaches.",
    finding:
      "Defines deloading as a planned reduction in training stress to manage fatigue and improve readiness for the next block.",
    limitation:
      "Expert opinion, not outcome data; how often to deload is not established.",
    confidence: "Limited",
    applicability:
      "Suggest a light week from fatigue signals and time since the last one; the player decides.",
    rules: ["training.deload"],
  },
  {
    id: "currier-2023",
    doi: "10.1136/bjsports-2023-106807",
    url: "https://doi.org/10.1136/bjsports-2023-106807",
    title:
      "Resistance training prescription for muscle strength and hypertrophy in healthy adults: a systematic review and Bayesian network meta-analysis",
    year: 2023,
    authors: "Currier BS et al.",
    studyDesign: "Network meta-analysis",
    population: "Healthy adults in randomized training trials.",
    finding:
      "Strength and size improved across prescriptions. Heavy loading ranked highly for strength and multiple sets ranked highly for growth.",
    limitation:
      "Some comparisons were indirect. Rankings do not predict the best regimen for an individual.",
    confidence: "High",
    applicability:
      "Include multiple working sets when available time and recovery permit.",
    rules: ["training.session"],
  },
  {
    id: "singer-2024",
    doi: "10.3389/fspor.2024.1429789",
    url: "https://doi.org/10.3389/fspor.2024.1429789",
    title:
      "Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy",
    year: 2024,
    authors: "Singer A et al.",
    studyDesign: "Bayesian meta-analysis",
    population: "Healthy adults in nine training studies.",
    finding:
      "The pooled estimates suggested a small benefit for intervals longer than sixty seconds.",
    limitation:
      "The small evidence base leaves uncertainty about precise intervals and specific exercises.",
    confidence: "Moderate",
    applicability: "Reserve realistic rest in a time-limited plan.",
    rules: ["scheduling.rest"],
  },
  {
    id: "strey-2026",
    doi: "10.1007/s11332-025-01586-5",
    url: "https://doi.org/10.1007/s11332-025-01586-5",
    title:
      "Muscle hypertrophy from partial repetition at long vs. short muscle length: A systematic review and meta-analysis",
    year: 2026,
    authors: "Strey B, Irigoyen A, McMahon G, Pinto RS",
    studyDesign: "Systematic review and meta-analysis",
    population: "Participants in eight studies comparing two partial ranges.",
    finding:
      "Long-length partial repetitions favored growth compared with short-length partial repetitions.",
    limitation:
      "Most evidence concerned knee extensors. The comparison does not establish superiority over a full range.",
    confidence: "Limited",
    applicability: "Exercise-library context only.",
    rules: [],
  },
  {
    id: "varovic-2025",
    doi: "10.1055/a-2615-4935",
    url: "https://doi.org/10.1055/a-2615-4935",
    title:
      "Does Muscle Length Influence Regional Hypertrophy? A Systematic Review and Meta-Analysis",
    year: 2025,
    authors: "Varovic D, Wolf M, Schoenfeld BJ, Steele J, Grgic J, Mikulic P",
    studyDesign: "Systematic review and meta-analysis",
    population:
      "Participants in studies manipulating exercise selection or range of motion.",
    finding:
      "Regional differences in pooled size changes were small across measurement sites.",
    limitation:
      "Training methods and measured sites varied. Extrapolation to every muscle group is uncertain.",
    confidence: "Moderate",
    applicability: "Exercise-library context only.",
    rules: [],
  },
  {
    id: "wolf-2025",
    doi: "10.1016/j.smhs.2025.03.001",
    url: "https://doi.org/10.1016/j.smhs.2025.03.001",
    title:
      "Does longer-muscle length resistance training cause greater longitudinal growth in humans? A systematic review",
    year: 2025,
    authors: "Wolf M et al.",
    studyDesign: "Systematic review",
    population: "Healthy adults training for at least four weeks.",
    finding:
      "Some findings favored training at longer muscle lengths for muscle size and fascicle length.",
    limitation:
      "Indirect fascicle estimates and mixed results limit inference about longitudinal growth. Published online in 2025 and collected in 2026.",
    confidence: "Limited",
    applicability: "Exercise-library context only.",
    rules: [],
  },
  {
    id: "baz-valle-2022",
    doi: "10.2478/hukin-2022-0017",
    url: "https://doi.org/10.2478/hukin-2022-0017",
    title:
      "A Systematic Review of The Effects of Different Resistance Training Volumes on Muscle Hypertrophy",
    year: 2022,
    authors: "Baz-Valle E et al.",
    studyDesign: "Systematic review and meta-analysis",
    population: "Resistance-trained men aged 18–35 in seven randomised trials.",
    finding:
      "The authors suggest 12–20 weekly sets per muscle. Going above 20 did not help the quadriceps or biceps but favored the triceps.",
    limitation: "Seven small trials in young trained men, six of them pooled.",
    confidence: "Moderate",
    applicability: "Lower bound for weekly sets in the upper-body plan.",
    rules: ["training.upperfocus"],
  },
  {
    id: "remmert-2025",
    doi: "10.51224/SRXIV.537",
    url: "https://doi.org/10.51224/SRXIV.537",
    title:
      "Is There Too Much of a Good Thing? Meta-Regressions of the Effect of Per-Session Volume on Hypertrophy and Strength",
    year: 2025,
    authors: "Remmert JF, Pelland JC, Robinson ZP, Hinson SR, Zourdos MC",
    studyDesign: "Meta-regressions",
    population:
      "1,032 participants in 35 training studies (muscle size model).",
    finding:
      "Growth rose with sets per session, with diminishing returns. Past about 11 half-counted sets for a muscle in one session, extra growth was not clearly detectable.",
    limitation:
      "A preprint, not yet peer reviewed. Few studies used very high session volumes, and sets per week were not modelled separately.",
    confidence: "Limited",
    applicability:
      "Ceiling for one muscle in one session of the upper-body plan.",
    rules: ["training.upperfocus"],
  },
  {
    id: "heaselgrave-2019",
    doi: "10.1123/ijspp.2018-0427",
    url: "https://doi.org/10.1123/ijspp.2018-0427",
    title:
      "Dose-Response Relationship of Weekly Resistance-Training Volume and Frequency on Muscular Adaptations in Trained Men",
    year: 2019,
    authors: "Heaselgrave SR et al.",
    studyDesign: "Randomised controlled trial",
    population: "49 resistance-trained men, 6 weeks.",
    finding:
      "Biceps thickness grew with 9, 18 and 27 weekly biceps sets, without a clear difference between the groups.",
    limitation:
      "Six weeks, biceps only. Effect sizes leaned towards the middle and high groups. Only the abstract was read.",
    confidence: "Limited",
    applicability: "Why biceps get fewer sets than the other target muscles.",
    rules: ["training.upperfocus"],
  },
  {
    id: "brigatto-2022",
    doi: "10.1519/JSC.0000000000003413",
    url: "https://doi.org/10.1519/JSC.0000000000003413",
    title:
      "High Resistance-Training Volume Enhances Muscle Thickness in Resistance-Trained Men",
    year: 2022,
    authors: "Brigatto FA et al.",
    studyDesign: "Randomised controlled trial",
    population: "27 resistance-trained men, 8 weeks.",
    finding:
      "All of 16, 24 and 32 weekly sets per muscle grew the biceps, triceps and thighs. Triceps and thighs grew more with 32 than with 16.",
    limitation: "Nine men per group. Only the abstract was read.",
    confidence: "Limited",
    applicability: "Why triceps keep the third set on every day.",
    rules: ["training.upperfocus"],
  },
  {
    id: "enes-2024",
    doi: "10.1249/MSS.0000000000003317",
    url: "https://doi.org/10.1249/MSS.0000000000003317",
    title:
      "Effects of Different Weekly Set Progressions on Muscular Adaptations in Trained Males: Is There a Dose-Response Effect?",
    year: 2024,
    authors: "Enes A et al.",
    studyDesign: "Randomised controlled trial",
    population: "31 resistance-trained men, 12 weeks of leg training.",
    finding:
      "Adding four or six weekly sets every two weeks did not grow the thighs clearly more than a constant number of sets.",
    limitation: "Small groups, legs only. Only the abstract was read.",
    confidence: "Limited",
    applicability:
      "The two-week start at two sets is a judgment, not a tested ramp.",
    rules: ["training.upperfocus"],
  },
  {
    id: "schoenfeld-2019",
    doi: "10.1249/MSS.0000000000001764",
    url: "https://doi.org/10.1249/MSS.0000000000001764",
    title:
      "Resistance Training Volume Enhances Muscle Hypertrophy but Not Strength in Trained Men",
    year: 2019,
    authors: "Schoenfeld BJ et al.",
    studyDesign: "Randomised controlled trial",
    population: "34 resistance-trained men over eight weeks.",
    finding:
      "Five sets per exercise grew the biceps and thighs more than one set. Strength gains were similar with one, three or five sets.",
    limitation:
      "Small groups, only multi-joint upper-body lifts, and two sets per exercise were not tested.",
    confidence: "Moderate",
    applicability: "Shows what a low set count may give up in muscle size.",
    rules: ["training.upperfocus"],
  },
  {
    id: "schoenfeld-2021",
    doi: "10.3390/sports9020032",
    url: "https://doi.org/10.3390/sports9020032",
    title:
      "Loading Recommendations for Muscle Strength, Hypertrophy, and Local Endurance: A Re-Examination of the Repetition Continuum",
    year: 2021,
    authors: "Schoenfeld BJ, Grgic J, Van Every DW, Plotkin DL",
    studyDesign: "Narrative review",
    population:
      "Studies of adults training with light, moderate and heavy loads.",
    finding:
      "Muscle growth is similar across a wide range of loads when effort is high; heavy loads are best for strength.",
    limitation:
      "Light loads need sets close to failure, and very light loads (below about 30 % 1RM) seem to work less well.",
    confidence: "Moderate",
    applicability: "Supports the wide rep ranges used for small lifts.",
    rules: ["training.upperfocus"],
  },
  {
    id: "larsen-2025",
    doi: "10.3389/fphys.2025.1611468",
    url: "https://doi.org/10.3389/fphys.2025.1611468",
    title:
      "Dumbbell versus cable lateral raises for lateral deltoid hypertrophy: an experimental study",
    year: 2025,
    authors: "Larsen S et al.",
    studyDesign: "Randomised within-participant trial",
    population: "24 resistance-trained men and women over eight weeks.",
    finding:
      "Side delts grew 3.3–4.6 % with ten sets a week, the same with dumbbells and cables.",
    limitation: "One study of eight weeks; sets were taken to failure.",
    confidence: "Moderate",
    applicability: "Either lateral raise can be used.",
    rules: ["training.upperfocus"],
  },
  {
    id: "attarieh-2025",
    doi: "10.1002/ejsc.12279",
    url: "https://doi.org/10.1002/ejsc.12279",
    title:
      "Comparison Between Shoulder Flexed and Extended Positions in Elbow Flexion Resistance Training on Regional Hypertrophy and Maximum Strength: Preacher versus Bayesian Cable Curls",
    year: 2025,
    authors: "Attarieh P et al.",
    studyDesign: "Randomised within-participant trial",
    population: "15 young men over ten weeks.",
    finding:
      "Curls with the upper arm in front of or behind the body gave similar biceps growth and strength.",
    limitation: "Fifteen participants and cable curls only.",
    confidence: "Limited",
    applicability: "Curl variations are interchangeable.",
    rules: ["training.upperfocus"],
  },
  {
    id: "spiering-2021",
    doi: "10.1519/JSC.0000000000003964",
    url: "https://doi.org/10.1519/JSC.0000000000003964",
    title:
      "Maintaining Physical Performance: The Minimal Dose of Exercise Needed to Preserve Endurance and Strength Over Time",
    year: 2021,
    authors: "Spiering BA, Mujika I, Sharp MA, Foulis SA",
    studyDesign: "Narrative review",
    population: "Studies that reduced training after a training period.",
    finding:
      "Younger adults kept strength and muscle size for up to 32 weeks with one session a week and one set per exercise at the same load.",
    limitation:
      "Few studies; older adults seem to need more, and keeping size is not the same as growing.",
    confidence: "Moderate",
    applicability: "Basis for the short leg day.",
    rules: ["training.upperfocus"],
  },
  {
    id: "halonen-2024",
    doi: "10.1111/sms.14739",
    url: "https://doi.org/10.1111/sms.14739",
    title:
      "Does Taking a Break Matter—Adaptations in Muscle Strength and Size Between Continuous and Periodic Resistance Training",
    year: 2024,
    authors: "Halonen EJ et al.",
    studyDesign: "Randomised controlled trial",
    population: "42 previously untrained adults.",
    finding:
      "Strength and size lost in a ten-week break came back quickly in the first five weeks of the same programme.",
    limitation:
      "Beginners, two whole-body sessions a week; joints and tendons were not measured.",
    confidence: "Moderate",
    applicability:
      "Context for returning lifters; does not test skipping an easier phase.",
    rules: ["training.upperfocus"],
  },
  {
    id: "ramirez-campillo-2022",
    doi: "10.5114/hm.2022.110373",
    url: "https://doi.org/10.5114/hm.2022.110373",
    title:
      "A proposed model to test the hypothesis of exercise-induced localized fat reduction (spot reduction), including a systematic review with meta-analysis",
    year: 2022,
    authors: "Ramirez-Campillo R et al.",
    studyDesign: "Systematic review and meta-analysis",
    population: "1,158 people in 13 studies.",
    finding:
      "Training one body part did not reduce the fat over it more than the untrained side.",
    limitation: "Programs and fat measurements varied between studies.",
    confidence: "Moderate",
    applicability:
      "Ab lifts are kept for the muscles, not to shrink the waist.",
    rules: ["training.upperfocus"],
  },
  {
    id: "morton-2018",
    doi: "10.1136/bjsports-2017-097608",
    url: "https://doi.org/10.1136/bjsports-2017-097608",
    title:
      "A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults",
    year: 2018,
    authors: "Morton RW et al.",
    studyDesign: "Systematic review, meta-analysis and meta-regression",
    population:
      "Healthy adults training with resistance and receiving varied protein intakes.",
    finding:
      "Supplemental protein modestly augmented training outcomes. Average lean mass benefit leveled off around 1.6 g/kg/day total intake.",
    limitation:
      "The estimated breakpoint has uncertainty. Lean mass includes tissue and water, and the result does not specify a personal requirement.",
    confidence: "Moderate",
    applicability:
      "Scale an initial daily target to weight and prioritize food.",
    rules: ["nutrition.protein"],
  },
  {
    id: "helms-2023",
    doi: "10.1186/s40798-023-00651-y",
    url: "https://doi.org/10.1186/s40798-023-00651-y",
    title:
      "Effect of Small and Large Energy Surpluses on Strength, Muscle, and Skinfold Thickness in Resistance-Trained Individuals: A Parallel Groups Design",
    year: 2023,
    authors: "Helms ER et al.",
    studyDesign: "Eight-week parallel-group intervention",
    population: "Resistance-trained adults.",
    finding:
      "Faster weight gain more consistently predicted increased skinfold thickness than greater strength or muscle thickness.",
    limitation:
      "Small sample and short follow-up limit precision. Skinfolds are indirect measures.",
    confidence: "Limited",
    applicability:
      "Review sustained weight trends before adjusting an intake target.",
    rules: ["nutrition.trend"],
  },
  {
    id: "iraki-2019",
    doi: "10.3390/sports7070154",
    url: "https://doi.org/10.3390/sports7070154",
    title:
      "Nutrition Recommendations for Bodybuilders in the Off-Season: A Narrative Review",
    year: 2019,
    authors: "Iraki J, Fitschen P, Espinar S, Helms E",
    studyDesign: "Narrative review",
    population: "Natural bodybuilders in a muscle-gain (off-season) phase.",
    finding:
      "Recommends protein 1.6–2.2 g/kg/day, fat 0.5–1.5 g/kg/day and the remaining energy from carbohydrate, at least 3–5 g/kg/day, to support training.",
    limitation:
      "A narrative review of mostly indirect evidence; ranges are starting points, not individual requirements.",
    confidence: "Moderate",
    applicability:
      "Macro presets keep protein in 1.6–2.4 g/kg and warn when carbs fall below 3 g/kg.",
    rules: ["nutrition.protein", "nutrition.macros"],
  },
  {
    id: "aragon-2017",
    doi: "10.1186/s12970-017-0174-y",
    url: "https://doi.org/10.1186/s12970-017-0174-y",
    title:
      "International society of sports nutrition position stand: diets and body composition",
    year: 2017,
    authors: "Aragon AA, Schoenfeld BJ, Wildman R et al.",
    studyDesign: "Position stand",
    population: "Adults changing body composition with diet and training.",
    finding:
      "Low-fat through low-carbohydrate diets can be similarly effective for body composition. Higher protein (2.3–3.1 g/kg fat-free mass) may help lean, trained people keep muscle in a deficit.",
    limitation:
      "Most diet comparisons are short, and adherence differs between people.",
    confidence: "Moderate",
    applicability:
      "Offer several macro styles instead of one fixed split; suggest high protein when cutting.",
    rules: ["nutrition.macros", "nutrition.protein"],
  },
  {
    id: "king-2022",
    doi: "10.1007/s40279-022-01716-w",
    url: "https://doi.org/10.1007/s40279-022-01716-w",
    title:
      "The Ergogenic Effects of Acute Carbohydrate Feeding on Resistance Exercise Performance: A Systematic Review and Meta-analysis",
    year: 2022,
    authors: "King A, Helms E, Zinn C, Jukic I",
    studyDesign: "Systematic review and meta-analysis",
    population:
      "Healthy adults performing resistance exercise after carbohydrate or placebo.",
    finding:
      "Carbohydrate before and during training increased the volume completed in sessions longer than about 45 minutes with at least 8–10 sets; maximal strength and peak power did not improve.",
    limitation:
      "Acute studies measure performance in one session, not long-term muscle growth.",
    confidence: "Moderate",
    applicability:
      "Describe the high-carb style as suited to long, high-volume sessions.",
    rules: ["nutrition.macros"],
  },
  {
    id: "henselmans-2022",
    doi: "10.3390/nu14040856",
    url: "https://doi.org/10.3390/nu14040856",
    title:
      "The Effect of Carbohydrate Intake on Strength and Resistance Training Performance: A Systematic Review",
    year: 2022,
    authors: "Henselmans M, Bjørnsen T, Hedderman R, Vårvik FT",
    studyDesign: "Systematic review",
    population:
      "49 studies manipulating carbohydrate intake in strength trainees.",
    finding:
      "In a fed state with up to about 10 sets per muscle group, carbohydrate intake was unlikely to improve strength training performance; benefits appeared more with higher volume or after glycogen depletion.",
    limitation:
      "Heterogeneous designs; few long-term studies of muscle growth.",
    confidence: "Limited",
    applicability:
      "High carb is offered as a choice, not as a requirement for muscle gain.",
    rules: ["nutrition.macros"],
  },
  {
    id: "whittaker-2021",
    doi: "10.1016/j.jsbmb.2021.105878",
    url: "https://doi.org/10.1016/j.jsbmb.2021.105878",
    title:
      "Low-fat diets and testosterone in men: Systematic review and meta-analysis of intervention studies",
    year: 2021,
    authors: "Whittaker J, Wu K",
    studyDesign: "Systematic review and meta-analysis",
    population: "206 healthy men in six intervention studies.",
    finding:
      "Moving from about 40 % to 20 % of energy from fat lowered testosterone by roughly 10–15 %, still within the normal range.",
    limitation:
      "Small, mostly older crossover studies; effects on muscle growth were not measured.",
    confidence: "Limited",
    applicability: "Warn when fat falls below 20 % of calories.",
    rules: ["nutrition.macros"],
  },
  {
    id: "jager-2017",
    doi: "10.1186/s12970-017-0177-8",
    url: "https://doi.org/10.1186/s12970-017-0177-8",
    title:
      "International Society of Sports Nutrition Position Stand: protein and exercise",
    year: 2017,
    authors: "Jäger R et al.",
    studyDesign: "Professional position stand",
    population: "Healthy exercising people.",
    finding:
      "A daily intake around 1.4–2.0 g/kg is generally sufficient for many exercising adults.",
    limitation:
      "A position stand synthesizes diverse studies. Training, energy intake and preferences affect application.",
    confidence: "Moderate",
    applicability:
      "Offer practical protein amounts without requiring supplements.",
    rules: ["nutrition.protein"],
  },
  {
    id: "kreider-2017",
    doi: "10.1186/s12970-017-0173-z",
    url: "https://doi.org/10.1186/s12970-017-0173-z",
    title:
      "International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine",
    year: 2017,
    authors: "Kreider RB et al.",
    studyDesign: "Professional position stand",
    population: "Studies of active people and selected clinical groups.",
    finding:
      "Creatine monohydrate can improve high-intensity exercise capacity and support training adaptations.",
    limitation:
      "Group findings cannot establish individual medical suitability.",
    confidence: "Moderate",
    applicability: "Optional educational material only.",
    rules: [],
  },
  {
    id: "walsh-2021",
    doi: "10.1136/bjsports-2020-102025",
    url: "https://doi.org/10.1136/bjsports-2020-102025",
    title:
      "Sleep and the athlete: narrative review and 2021 expert consensus recommendations",
    year: 2021,
    authors: "Walsh NP et al.",
    studyDesign: "Narrative review and expert consensus",
    population: "Athletes across sports.",
    finding:
      "Sleep needs and barriers vary across individuals and training contexts.",
    limitation:
      "The review does not validate a numerical readiness scale or any workout decision threshold.",
    confidence: "Moderate",
    applicability: "Record sleep as one input to training decisions.",
    rules: ["recovery.checkin"],
  },
  {
    id: "mifflin-1990",
    doi: "10.1093/ajcn/51.2.241",
    url: "https://doi.org/10.1093/ajcn/51.2.241",
    title:
      "A new predictive equation for resting energy expenditure in healthy individuals",
    year: 1990,
    authors: "Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO",
    studyDesign: "Prediction-equation derivation",
    population: "498 healthy adults, ages 19–78, across two weight groups.",
    finding:
      "Weight, height, age and equation sex can estimate resting energy expenditure.",
    limitation:
      "Individual prediction error remains. Daily energy needs additionally include activity and other expenditure.",
    confidence: "Moderate",
    applicability: "Display a resting estimate for applicable adult profiles.",
    rules: ["nutrition.resting-energy"],
  },
  {
    id: "frankenfield-2005",
    doi: "10.1016/j.jada.2005.02.005",
    url: "https://doi.org/10.1016/j.jada.2005.02.005",
    title:
      "Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review",
    year: 2005,
    authors: "Frankenfield D, Roth-Yousey L, Compher C",
    studyDesign: "Systematic review",
    population: "Healthy nonobese and obese adults in validation studies.",
    finding:
      "Mifflin–St Jeor was more likely than the other equations tested to estimate resting metabolic rate within 10% of measured values.",
    limitation:
      "Noteworthy individual errors remain, and some groups were under-represented. Activity multipliers add further uncertainty.",
    confidence: "Moderate",
    applicability:
      "Present the calorie target as a starting estimate and adjust it from the weight trend.",
    rules: ["nutrition.resting-energy"],
  },
  {
    id: "ogasawara-2013",
    doi: "10.1007/s00421-012-2511-9",
    url: "https://doi.org/10.1007/s00421-012-2511-9",
    title:
      "Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training",
    year: 2013,
    authors: "Ogasawara R, Yasuda T, Ishii N, Abe T",
    studyDesign: "Randomized training study",
    population: "14 young men.",
    finding:
      "Repeated three-week pauses followed by six-week training blocks produced similar final muscle growth to continuous training.",
    limitation:
      "Bench press training and short interruptions limit relevance to longer interruptions.",
    confidence: "Limited",
    applicability:
      "Return conservatively and use present-day performance to guide loads.",
    rules: ["training.reconditioning"],
  },
  {
    id: "schumann-2022",
    doi: "10.1007/s40279-021-01587-7",
    url: "https://doi.org/10.1007/s40279-021-01587-7",
    title:
      "Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function: An Updated Systematic Review and Meta-Analysis",
    year: 2022,
    authors: "Schumann M et al.",
    studyDesign: "Systematic review and meta-analysis",
    population: "Adults in concurrent training studies.",
    finding:
      "Aerobic and resistance training were generally compatible for muscle size and maximal strength. Explosive adaptations could be attenuated.",
    limitation: "Training protocols and outcome measures differed.",
    confidence: "Moderate",
    applicability: "Scheduling context only.",
    rules: [],
  },
  {
    id: "saw-2016",
    doi: "10.1136/bjsports-2015-094758",
    url: "https://doi.org/10.1136/bjsports-2015-094758",
    title:
      "Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures: a systematic review",
    year: 2016,
    authors: "Saw AE, Main LC, Gastin PB",
    studyDesign: "Systematic review",
    population: "Athletes in training monitoring studies.",
    finding:
      "Subjective well-being measures often changed alongside training load.",
    limitation:
      "A single check-in cannot diagnose illness or predict the ability to perform a session.",
    confidence: "Moderate",
    applicability: "Track repeated subjective assessments.",
    rules: ["recovery.checkin"],
  },
  {
    id: "shcherbina-2017",
    doi: "10.3390/jpm7020003",
    url: "https://doi.org/10.3390/jpm7020003",
    title:
      "Accuracy in Wrist-Worn, Sensor-Based Measurements of Heart Rate and Energy Expenditure in a Diverse Cohort",
    year: 2017,
    authors: "Shcherbina A et al.",
    studyDesign: "Laboratory device validation",
    population: "Adults using seven commercial wearables.",
    finding:
      "Energy expenditure estimates were less reliable than heart-rate estimates across tested devices and activities.",
    limitation:
      "Findings are device-specific and cannot validate an untested wearable model.",
    confidence: "Moderate",
    applicability: "Keep device estimates optional.",
    rules: [],
  },
  {
    id: "huang-2025",
    doi: "10.1016/j.jesf.2025.07.006",
    url: "https://doi.org/10.1016/j.jesf.2025.07.006",
    title:
      "Autoregulated resistance training for maximal strength enhancement: A systematic review and network meta-analysis",
    year: 2025,
    authors: "Huang Z, Sun J, Li D, Chen C, Wang D",
    studyDesign: "Network meta-analysis",
    population: "Participants in maximal strength training studies.",
    finding:
      "Training protocols that adapt load or effort to performance can improve maximal strength.",
    limitation:
      "Network comparisons do not validate this application’s double-progression rules or a specific increment.",
    confidence: "Moderate",
    applicability: "Use logged performance to inform decisions.",
    rules: ["training.progression"],
  },
  {
    id: "acsm-2009",
    doi: "10.1249/MSS.0b013e3181915670",
    url: "https://doi.org/10.1249/MSS.0b013e3181915670",
    title:
      "American College of Sports Medicine position stand. Progression models in resistance training for healthy adults",
    year: 2009,
    authors: "Ratamess NA et al. (ACSM)",
    studyDesign: "Position stand",
    population: "Healthy novice, intermediate and advanced adults.",
    finding:
      "When the current load can be performed for one to two repetitions over the desired number, a 2–10 % increase in load is recommended.",
    limitation:
      "A general guideline, not a tested rule for each exercise; it does not specify equipment steps, and the app’s 10 % cap and 'decrease' rule are engineering choices built on it.",
    confidence: "Moderate",
    applicability: "Size of each load increase in double progression.",
    rules: ["training.progression"],
  },
  {
    id: "mountjoy-2023",
    doi: "10.1136/bjsports-2023-106994",
    url: "https://doi.org/10.1136/bjsports-2023-106994",
    title:
      "2023 International Olympic Committee's (IOC) consensus statement on Relative Energy Deficiency in Sport (REDs)",
    year: 2023,
    authors: "Mountjoy M et al.",
    studyDesign: "IOC consensus statement",
    population: "Female and male athletes.",
    finding:
      "Problematic low energy availability can adversely affect health and performance.",
    limitation:
      "Diagnosis and clinical risk stratification require professional evaluation.",
    confidence: "Moderate",
    applicability:
      "Review unexplained weight loss before suggesting dietary changes.",
    rules: ["nutrition.trend"],
  },
  {
    id: "iom-2001",
    doi: "10.17226/10026",
    url: "https://doi.org/10.17226/10026",
    title:
      "Dietary Reference Intakes for Vitamin A, Vitamin K, Arsenic, Boron, Chromium, Copper, Iodine, Iron, Manganese, Molybdenum, Nickel, Silicon, Vanadium, and Zinc",
    year: 2001,
    authors: "Institute of Medicine",
    studyDesign: "Expert dietary reference report",
    population: "Healthy US and Canadian populations across life stages.",
    finding: "Micronutrient planning values vary with age, sex and life stage.",
    limitation:
      "Intake records alone cannot establish deficiency. Country-specific guidance can differ.",
    confidence: "Moderate",
    applicability: "Food-library context only.",
    rules: [],
  },
  {
    id: "mcmaster-2013",
    doi: "10.1007/s40279-013-0031-3",
    url: "https://doi.org/10.1007/s40279-013-0031-3",
    title:
      "The Development, Retention and Decay Rates of Strength and Power in Elite Rugby Union, Rugby League and American Football: A Systematic Review",
    year: 2013,
    authors: "McMaster DT, Gill N, Cronin J, McGuigan M",
    studyDesign: "Systematic review",
    population: "Trained football and rugby players.",
    finding:
      "Strength held for up to about 3 weeks without training and was lost faster after that.",
    limitation:
      "Averages of trained athletes. No study gives the load a returning lifter should start with.",
    confidence: "Moderate",
    applicability: "When the app stops suggesting an old load.",
    rules: ["training.progression"],
    reviewedAt: "2026-12-24",
  },
  {
    id: "schutz-2002",
    doi: "10.1038/sj.ijo.0802037",
    url: "https://doi.org/10.1038/sj.ijo.0802037",
    title:
      "Fat-free mass index and fat mass index percentiles in Caucasians aged 18–98 y",
    year: 2002,
    authors: "Schutz Y, Kyle UU, Pichard C",
    studyDesign: "Cross-sectional reference study",
    population: "5,635 healthy Swiss adults.",
    finding:
      "Young men had a median of 18.9 kg of lean mass per square metre of height, young women 15.4.",
    limitation:
      "Measured with bioimpedance in white adults. It describes groups, not one person’s muscle.",
    confidence: "Moderate",
    applicability: "Reading a woman’s estimated lean mass on a women’s scale.",
    rules: [],
    reviewedAt: "2026-12-24",
  },
  {
    id: "heymsfield-2014",
    doi: "10.1111/obr.12143",
    url: "https://doi.org/10.1111/obr.12143",
    title:
      "Weight loss composition is one-fourth fat-free mass: a critical review and critique of this widely cited rule",
    year: 2014,
    authors: "Heymsfield SB et al.",
    studyDesign: "Critical review",
    population: "Adults losing weight by diet.",
    finding:
      "About a quarter of weight lost by dieting alone is usually lean tissue, and exercise changes that share.",
    limitation:
      "The share varies with the diet, body fat, age and training, so one number fits nobody exactly.",
    confidence: "Moderate",
    applicability: "Estimating body composition during fat loss.",
    rules: [],
    reviewedAt: "2026-12-24",
  },
  {
    id: "sardeli-2018",
    doi: "10.3390/nu10040423",
    url: "https://doi.org/10.3390/nu10040423",
    title:
      "Resistance Training Prevents Muscle Loss Induced by Caloric Restriction in Obese Elderly Individuals: A Systematic Review and Meta-Analysis",
    year: 2018,
    authors: "Sardeli AV et al.",
    studyDesign: "Systematic review and meta-analysis",
    population: "Older adults with obesity in six trials.",
    finding:
      "Lifting while dieting prevented most of the lean mass loss seen with dieting alone.",
    limitation:
      "Older adults with obesity. Younger lifters may respond differently.",
    confidence: "Moderate",
    applicability: "Estimating body composition during fat loss.",
    rules: [],
    reviewedAt: "2026-12-24",
  },
].map((record) => ({
  reviewedAt: "2026-11-24",
  ...record,
  verificationStatus: "Publication record and findings checked",
}));
/** Studies to list: the ones that only serve the upper-body plan show where the plan does. */
export const shownStudies = (list, plan) =>
  list.filter(
    (r) =>
      plan ||
      !(r.rules.length && r.rules.every((x) => x === "training.upperfocus")),
  );
