/* ============================================================================
   CHAPTER 48 — Personalized Plan & 8-Week Custom Program Data
   Tailored for an 8-Week Strength, Nutrition & Wellness Journey
   Progressive Strength • Protein-First Nutrition • Mindset
   Includes 8-Week 4-Day Split, RPE Guide,
   Cardio/Walking Log, and TDEE Calculator parameters.
   ============================================================================ */

window.CHAPTER48_DATA = {
  profileDefaults: {
    name: "Best Version of Me",
    age: 48,
    sex: "Female",
    heightIn: 65,
    role: "Personal Wellness & Strength",
    goalMode: "Recomp",        // Fat Loss | Recomp | Maintenance | Build Muscle
    activityLevel: "Moderate", // Sedentary | Light | Moderate | Very Active | Athlete
    proteinPerLb: 0.85,
    fatPct: 0.25,
    surplusKcal: 250,
    deficitKcal: 400,
    priorWeightLoss: 0,
    startWeightOnTirz: 155.0,  // Week 3 pre-tirzepatide / recent start
    currentWeight: 155.0,
    goalWeight: 145.0,
    proteinGoal: 134,          // 0.85 g/lb × 158 lb = 134g/day
    fiberGoal: 28,             // grams/day — GI motility, estrogen metabolism, satiety
    waterGoal: 90,             // oz/day — combats GLP-1 & SSRI dehydration/fatigue
    stepsGoal: 8500,           // library movement + walking sessions
    calorieTarget: 1750,       // gentle tirzepatide recomp/fat-loss target
    shotDay: 0,                // 0 = Sunday (customizable)
    tirzepatideDose: "2.5 mg",
    currentProgramWeek: 1,     // Weeks 1 & 2 already logged in your sheet!
    tirzepatideStartDate: (() => {
      const d = new Date();
      d.setDate(d.getDate() - 14);
      return d.toISOString().slice(0, 10);
    })(),
    nextInjectionSiteIndex: 2  // 0:L-Abd, 1:R-Abd, 2:L-Thigh, 3:R-Thigh, 4:L-Arm, 5:R-Arm
  },

  activityFactors: {
    Sedentary: 1.2,
    Light: 1.35,
    Moderate: 1.55,
    "Very Active": 1.725,
    Athlete: 1.9
  },

  cardioTypes: [
    "Walking",
    "Incline Walk",
    "Bike Intervals",
    "Steady Bike",
    "Stairs",
    "Recovery"
  ],

  sessionStatuses: ["Planned", "Completed", "Modified", "Skipped"],

  /* RPE Quick Guide — directly from your Exercise Tips & Dashboard sheets */
  rpeGuide: [
    { rpe: "10", feel: "Max effort / failure", repsLeft: "0", meaning: "Too hard for most working sets", action: "Reduce weight next set" },
    { rpe: "9", feel: "Very hard", repsLeft: "1", meaning: "Good for final hypertrophy sets", action: "Use sparingly" },
    { rpe: "8", feel: "Challenging but controlled", repsLeft: "2", meaning: "Ideal working-set target", action: "Stay or increase slightly" },
    { rpe: "7", feel: "Moderate-hard", repsLeft: "3", meaning: "Great for strength practice", action: "Add weight if form is solid" },
    { rpe: "6", feel: "Easy-moderate", repsLeft: "4+", meaning: "Likely too light for main sets", action: "Increase weight next set" }
  ],

  injectionSites: [
    { id: "left-abdomen", label: "Left Abdomen", note: "2+ inches from belly button" },
    { id: "right-abdomen", label: "Right Abdomen", note: "2+ inches from belly button" },
    { id: "left-thigh", label: "Left Outer Thigh", note: "Mid-front/outer thigh while seated" },
    { id: "right-thigh", label: "Right Outer Thigh", note: "Mid-front/outer thigh while seated" },
    { id: "left-arm", label: "Back of Left Upper Arm", note: "Optional alternate site" },
    { id: "right-arm", label: "Back of Right Upper Arm", note: "Optional alternate site" }
  ],

  /* 7-Day Tirzepatide Rhythm Guide (Days 0 to 6 after shot) */
  shotRhythm: [
    {
      dayOffset: 0,
      title: "Shot Day",
      badge: "Hydrate & Prep",
      color: "sage",
      guidance: "Front-load 35g+ protein & 1 electrolyte packet BEFORE your injection. Choose lighter, lower-fat dinners (like grilled chicken or salmon + veggies) to minimize nausea or reflux overnight."
    },
    {
      dayOffset: 1,
      title: "Day 1 Post-Shot — Peak Suppression",
      badge: "Gentle Fuel",
      color: "clay",
      guidance: "Appetite may be lowest today. Aim for 4–5 mini protein hits (shakes, Greek yogurt, cottage cheese, bone broth). If energy dips, toggle 'Shot-Day Gentle Swap' or aim for RPE 6–7 instead of pushing RPE 9."
    },
    {
      dayOffset: 2,
      title: "Day 2 Post-Shot — Steady Hydration",
      badge: "Fiber + Water",
      color: "clay",
      guidance: "Delayed gastric emptying peaks around 24–48 hrs. Prioritize 90 oz water, electrolytes, chia/berries/kiwi for regularity, and ginger/peppermint tea if your stomach feels slow."
    },
    {
      dayOffset: 3,
      title: "Day 3 Post-Shot — Strength Sweet Spot",
      badge: "Lift Heavy (RPE 7–8)",
      color: "sage",
      guidance: "Energy rebounds while food noise stays quiet. Prime day to hit your Strength or Hypertrophy lifts and progress weights—your estrogen + testosterone therapy help muscles respond wonderfully."
    },
    {
      dayOffset: 4,
      title: "Day 4 Post-Shot — Peak Momentum",
      badge: "Build & Nourish",
      color: "sage",
      guidance: "Great day to push progressive overload on your 8-Week Program, hit your protein target, and enjoy a steady moderate-pace walk."
    },
    {
      dayOffset: 5,
      title: "Day 5 Post-Shot — Mindful Satiety",
      badge: "Protein First",
      color: "gold",
      guidance: "Normal hunger signals may gently return—that is healthy! Eat protein and fiber first at every meal so you fuel muscle recovery and stay satisfied."
    },
    {
      dayOffset: 6,
      title: "Day 6 Post-Shot — Practice Habits",
      badge: "Prep & Reflect",
      color: "gold",
      guidance: "Use today to review your weekly workout volume & cardio minutes, prep easy school-week protein lunches, and hydrate ahead of tomorrow's shot."
    }
  ],

  /* your Custom 8-Week 4-Day Split + Active Recovery/Cardio Days
     Mapped cleanly to the week:
     Mon (1) = Program Day 1: Lower Strength
     Tue (2) = Program Day 2: Upper Strength
     Wed (3) = Program Day 3: Active Recovery, Walking & Mobility
     Thu (4) = Program Day 4: Lower Hypertrophy + Glutes
     Fri (5) = Program Day 5: Upper Hypertrophy + Core
     Sat (6) = Walking / Cardio & Joyful Movement
     Sun (0) = Rest, Stretch & Week Prep */
  workouts: {
    1: {
      dayName: "Monday",
      programDay: 1,
      isLiftDay: true,
      title: "Lower Strength",
      focus: "Program Day 1 • Strength (RPE 7–8)",
      duration: "45 min",
      intensity: "RPE 7–8",
      librarianTip: "Before first bell or right after school—your Week 1–2 Lower Strength volume was 3,360 lb! Ready to add 2.5–5 lb where sets hit 8 reps cleanly.",
      whyItMatters: "Heavy lower-body loading strengthens femur & hip bone density during perimenopause and protects metabolically active leg muscle while on tirzepatide.",
      warmup: [
        "3 min brisk walk or light stair climb",
        "10 bodyweight hip hinges + 10 hip circles",
        "8 slow bodyweight squats to open hips and knees"
      ],
      exercises: [
        {
          id: "d1-goblet",
          name: "Goblet Squat",
          muscles: "Quads / Glutes / Core",
          sets: 4,
          reps: "6-8",
          defaultReps: 8,
          restSec: 90,
          targetRpe: "RPE 7-8",
          progression: "Add weight when all sets hit 8 reps",
          setup: "Hold DB vertically at chest",
          cue: "Chest tall; sit between hips, knees track toes, control depth.",
          defaultWeight: 10
        },
        {
          id: "d1-rdl",
          name: "Romanian Deadlift",
          muscles: "Hamstrings / Glutes",
          sets: 4,
          reps: "6-8",
          defaultReps: 8,
          restSec: 90,
          targetRpe: "RPE 7-8",
          progression: "Add 5 lb when strong",
          setup: "Feet hip width, DBs close to thighs",
          cue: "Hinge hips back; soft knees; keep back neutral; stop when hamstrings stretch.",
          defaultWeight: 10
        },
        {
          id: "d1-stepup",
          name: "Step-Up",
          muscles: "Glutes / Quads",
          sets: 3,
          reps: "8/leg",
          defaultReps: 8,
          restSec: 60,
          targetRpe: "RPE 7",
          progression: "Add reps before load",
          setup: "Box or bench around knee height",
          cue: "Drive through front heel; avoid jumping off back leg.",
          defaultWeight: 10
        },
        {
          id: "d1-legcurl",
          name: "Leg Curl",
          muscles: "Hamstrings",
          sets: 3,
          reps: "10-12",
          defaultReps: 10,
          restSec: 60,
          targetRpe: "RPE 8",
          progression: "Slow eccentric",
          setup: "Adjust pad just above ankles",
          cue: "Control the lower slowly; keep hips pressed into pad.",
          defaultWeight: 30
        },
        {
          id: "d1-legext",
          name: "Leg Extension",
          muscles: "Quads",
          sets: 3,
          reps: "12-15",
          defaultReps: 12,
          restSec: 45,
          targetRpe: "RPE 8",
          progression: "Pause at top",
          setup: "Back snug against seat, knee aligned with pivot",
          cue: "Pause 1 second at top contraction; full controlled stretch at bottom.",
          defaultWeight: 30
        }
      ],
      gentleSwap: {
        title: "Shot-Day Gentle Swap: Lower Mobility & Walk",
        duration: "25 min",
        steps: [
          "15–20 min easy/light walk (95–110 avg HR, just like your Cardio Log)",
          "2×8 slow bodyweight goblet-style squats to a bench",
          "5 min hip flexor stretch, figure-4 glute stretch, and calf wall stretch"
        ]
      }
    },
    2: {
      dayName: "Tuesday",
      programDay: 2,
      isLiftDay: true,
      title: "Upper Strength",
      focus: "Program Day 2 • Strength (RPE 7–8)",
      duration: "45 min",
      intensity: "RPE 7–8",
      librarianTip: "Strong back & shoulder blades erase tension from shelving and cataloging. You already jumped DB Bench Press from 15 lb → 25 lb in Week 2!",
      whyItMatters: "Upper-body strength pairs seamlessly with estrogen + testosterone therapy to sculpt tone, protect wrist/spine bone density, and keep reaching top library shelves effortless.",
      warmup: [
        "10 wall angels or doorway chest openers",
        "12 light band pull-aparts or shoulder circles",
        "8 light warm-up reps of DB Bench Press"
      ],
      exercises: [
        {
          id: "d2-bench",
          name: "DB Bench Press",
          muscles: "Chest / Triceps",
          sets: 4,
          reps: "6-8",
          defaultReps: 8,
          restSec: 90,
          targetRpe: "RPE 7-8",
          progression: "Add weight at 8 reps",
          setup: "Shoulders tucked gently onto bench",
          cue: "Lower under control; elbows about 45 degrees from torso.",
          defaultWeight: 25
        },
        {
          id: "d2-latpull",
          name: "Lat Pulldown",
          muscles: "Lats / Upper Back",
          sets: 4,
          reps: "6-8",
          defaultReps: 8,
          restSec: 90,
          targetRpe: "RPE 7-8",
          progression: "Control each rep",
          setup: "Hands just outside shoulders",
          cue: "Pull elbows down to ribs; avoid swinging torso.",
          defaultWeight: 25
        },
        {
          id: "d2-ohp",
          name: "Seated DB Shoulder Press",
          muscles: "Shoulders / Triceps",
          sets: 3,
          reps: "8",
          defaultReps: 8,
          restSec: 75,
          targetRpe: "RPE 7",
          progression: "Avoid back arch",
          setup: "Seat upright, feet planted firmly",
          cue: "Brace core ribs-down; press smoothly overhead without arching lower back.",
          defaultWeight: 10
        },
        {
          id: "d2-row",
          name: "1-Arm DB Row",
          muscles: "Upper Back / Lats",
          sets: 3,
          reps: "8/side",
          defaultReps: 8,
          restSec: 75,
          targetRpe: "RPE 8",
          progression: "Add reps/load",
          setup: "Support opposite hand & knee on bench",
          cue: "Pull elbow back toward hip pocket; squeeze shoulder blade cleanly.",
          defaultWeight: 20
        },
        {
          id: "d2-triceps",
          name: "Triceps Pushdown",
          muscles: "Triceps",
          sets: 3,
          reps: "10-12",
          defaultReps: 10,
          restSec: 45,
          targetRpe: "RPE 8",
          progression: "Strict form",
          setup: "Stand tall at cable stack",
          cue: "Pin elbows snugly to ribs; extend smoothly without swinging shoulders.",
          defaultWeight: 20
        },
        {
          id: "d2-curl",
          name: "DB Curl",
          muscles: "Biceps",
          sets: 3,
          reps: "10-12",
          defaultReps: 10,
          restSec: 45,
          targetRpe: "RPE 8",
          progression: "No swinging",
          setup: "Stand tall, palms forward",
          cue: "Full controlled range of motion; keep upper arms steady.",
          defaultWeight: 10
        }
      ],
      gentleSwap: {
        title: "Shot-Day Gentle Swap: Posture & Desk Reset",
        duration: "20 min",
        steps: [
          "15 min easy walk with relaxed arm swing",
          "2×12 light band pull-aparts + 2×8 wall push-ups",
          "5 min doorway chest stretch & gentle neck release"
        ]
      }
    },
    3: {
      dayName: "Wednesday",
      programDay: 3,
      isLiftDay: false,
      title: "Active Recovery, Walking & Mobility",
      focus: "Rest Day • Walking Cardio • Cortisol Reset",
      duration: "30–45 min",
      intensity: "Light–Moderate",
      librarianTip: "You averaged 176 minutes of walking/week in Weeks 1 & 2! Log today's walk in the Cardio & Walking Log below.",
      whyItMatters: "Midweek rest between Days 1–2 (Strength) and Days 4–5 (Hypertrophy) lets muscles rebuild while low-impact walking keeps fat burning high without spiking perimenopause cortisol.",
      warmup: [
        "3 deep 4-7-8 breaths to shake off the school bell rush",
        "Gentle ankle, hip, and shoulder rolls"
      ],
      exercises: [
        {
          id: "d3-walk",
          name: "Steady Walking Session (Log in Cardio Log)",
          muscles: "Heart / Recovery / NEAT",
          sets: 1,
          reps: "30–45 min",
          defaultReps: 35,
          restSec: 0,
          targetRpe: "Light–Mod",
          progression: "Aim for 95–115 avg HR",
          setup: "Comfortable walking shoes + favorite audiobook",
          cue: "Conversational pace; supports digestion on tirzepatide and deepens sleep.",
          defaultWeight: 0,
          isBodyweight: true
        },
        {
          id: "d3-thoracic",
          name: "Open-Book Thoracic Spine Twists",
          muscles: "Mid-Back / Posture",
          sets: 2,
          reps: "8/side",
          defaultReps: 8,
          restSec: 30,
          targetRpe: "Quality",
          progression: "Smooth breath on each open",
          setup: "Lie on side, knees stacked at 90°",
          cue: "Open top arm like turning a book page, following hand with eyes.",
          defaultWeight: 0,
          isBodyweight: true
        },
        {
          id: "d3-feet",
          name: "Librarian Foot Roll & Hip Flexor Stretch",
          muscles: "Feet / Calves / Hips",
          sets: 2,
          reps: "45 sec/side",
          defaultReps: 45,
          restSec: 0,
          targetRpe: "Quality",
          progression: "Deep relaxed breathing",
          setup: "Tennis ball under arch + half-kneeling hip stretch",
          cue: "Relieves standing fatigue from library floors and preps hips for Thursday Hip Thrusts.",
          defaultWeight: 0,
          isBodyweight: true
        }
      ],
      gentleSwap: {
        title: "Ultra-Gentle Evening Unwind",
        duration: "15 min",
        steps: [
          "5 min legs-up-the-wall pose with nasal breathing",
          "10 min gentle neck, wrist, and hip stretches before evening progesterone"
        ]
      }
    },
    4: {
      dayName: "Thursday",
      programDay: 4,
      isLiftDay: true,
      title: "Lower Hypertrophy + Glutes",
      focus: "Program Day 4 • Hypertrophy (RPE 8–9)",
      duration: "45 min",
      intensity: "RPE 8–9",
      librarianTip: "Hypertrophy day is all about mind-muscle connection and controlled tempo—builds sculpted glutes and effortless floor-play strength for your granddaughter!",
      whyItMatters: "Higher-rep glute & leg hypertrophy stimulates lean muscle growth even in a calorie deficit on tirzepatide, keeping your metabolism strong.",
      warmup: [
        "2 min brisk walk or marching in place",
        "12 bodyweight glute bridges with 2-sec squeeze",
        "8 alternating bodyweight reverse lunges"
      ],
      exercises: [
        {
          id: "d4-hipthrust",
          name: "Hip Thrust",
          muscles: "Glutes",
          sets: 4,
          reps: "8-12",
          defaultReps: 10,
          restSec: 90,
          targetRpe: "RPE 8",
          progression: "Add load at 12 reps",
          setup: "Upper back resting securely on bench",
          cue: "Chin tucked; ribs down; pause at full lockout squeezing glutes.",
          defaultWeight: 8
        },
        {
          id: "d4-bss",
          name: "Bulgarian Split Squat",
          muscles: "Glutes / Quads",
          sets: 3,
          reps: "8/leg",
          defaultReps: 10,
          restSec: 75,
          targetRpe: "RPE 8",
          progression: "Add reps first",
          setup: "Back foot elevated on bench or step",
          cue: "Slight forward torso lean for glutes; control depth smoothly.",
          defaultWeight: 8
        },
        {
          id: "d4-legpress",
          name: "Leg Press",
          muscles: "Quads / Glutes",
          sets: 3,
          reps: "10-12",
          defaultReps: 12,
          restSec: 75,
          targetRpe: "RPE 8",
          progression: "Smooth reps",
          setup: "Feet shoulder-width on sled",
          cue: "Smooth controlled lowering; press through whole foot and don't lock knees at top.",
          defaultWeight: 45
        },
        {
          id: "d4-lunges",
          name: "Standing Lunges",
          muscles: "Glutes / Quads / Balance",
          sets: 3,
          reps: "12-15",
          defaultReps: 12,
          restSec: 45,
          targetRpe: "RPE 8",
          progression: "Squeeze glute",
          setup: "Tall posture, dumbbells at sides",
          cue: "Slow control down and up; squeeze front glute to stand tall.",
          defaultWeight: 12
        },
        {
          id: "d4-plank",
          name: "Plank",
          muscles: "Core",
          sets: 3,
          reps: "30-45 sec",
          defaultReps: 35,
          restSec: 45,
          targetRpe: "Quality",
          progression: "Add time (sec)",
          setup: "Elbows directly under shoulders",
          cue: "Squeeze glutes and brace core; keep neutral spine and don't let hips sag.",
          defaultWeight: 0,
          isBodyweight: true
        }
      ],
      gentleSwap: {
        title: "Shot-Day Gentle Swap: Glute Activation & Walk",
        duration: "20 min",
        steps: [
          "15 min easy flat walk",
          "2×10 bodyweight glute bridges + 2×20 sec modified plank",
          "Gentle hip & hamstring stretch"
        ]
      }
    },
    5: {
      dayName: "Friday",
      programDay: 5,
      isLiftDay: true,
      title: "Upper Hypertrophy + Core",
      focus: "Program Day 5 • Hypertrophy & Core (RPE 8)",
      duration: "42 min",
      intensity: "RPE 8",
      librarianTip: "Shake off the school week and finish your 4th lift of the week! You already progressed Incline DB Press to 25 lb in Week 2.",
      whyItMatters: "Sculpted shoulders, strong mid-back, and deep core stability (Dead Bug + Leg Raise) protect your spine and keep your posture tall and confident.",
      warmup: [
        "10 arm circles forward & backward",
        "12 scapular squeezes or light cable rows",
        "6 slow dead bugs to wake up deep core"
      ],
      exercises: [
        {
          id: "d5-incline",
          name: "Incline DB Press",
          muscles: "Upper Chest / Shoulders",
          sets: 3,
          reps: "10-12",
          defaultReps: 12,
          restSec: 75,
          targetRpe: "RPE 8",
          progression: "Add weight at 12",
          setup: "Bench at slight incline (30°)",
          cue: "Control the descent; press smoothly without shrugging shoulders.",
          defaultWeight: 25
        },
        {
          id: "d5-cablerow",
          name: "Seated Cable Row",
          muscles: "Mid-Back / Posture",
          sets: 3,
          reps: "10-12",
          defaultReps: 12,
          restSec: 75,
          targetRpe: "RPE 8",
          progression: "Squeeze back",
          setup: "Sit tall, chest lifted",
          cue: "Draw shoulder blades together cleanly; pause briefly at ribs.",
          defaultWeight: 25
        },
        {
          id: "d5-latraise",
          name: "Lateral Raise",
          muscles: "Shoulders",
          sets: 3,
          reps: "12-15",
          defaultReps: 12,
          restSec: 45,
          targetRpe: "RPE 8",
          progression: "Small jumps only",
          setup: "Light DBs at sides",
          cue: "Lead with elbows; stop at shoulder height with soft control.",
          defaultWeight: 10
        },
        {
          id: "d5-reardelt",
          name: "Rear Delt Fly",
          muscles: "Rear Shoulders / Upper Back",
          sets: 3,
          reps: "12-15",
          defaultReps: 12,
          restSec: 45,
          targetRpe: "RPE 8",
          progression: "No shrugging",
          setup: "Hinged forward or chest-supported on incline bench",
          cue: "Sweep arms out focusing on rear shoulders—keep neck relaxed.",
          defaultWeight: 10
        },
        {
          id: "d5-deadbug",
          name: "Dead Bug",
          muscles: "Deep Core",
          sets: 3,
          reps: "10/side",
          defaultReps: 10,
          restSec: 30,
          targetRpe: "Quality",
          progression: "Slow reps",
          setup: "Back flat on floor, knees over hips",
          cue: "Move slowly; keep ribs down and low back gently pressed into floor.",
          defaultWeight: 0,
          isBodyweight: true
        },
        {
          id: "d5-legraise",
          name: "Leg Raise",
          muscles: "Lower Core",
          sets: 3,
          reps: "10",
          defaultReps: 10,
          restSec: 45,
          targetRpe: "Quality",
          progression: "Control lower",
          setup: "Hands lightly under hips or at sides",
          cue: "Lower legs slowly under control; no swinging or low-back arching.",
          defaultWeight: 0,
          isBodyweight: true
        }
      ],
      gentleSwap: {
        title: "Shot-Day Gentle Swap: Friday Decompression Walk & Core",
        duration: "22 min",
        steps: [
          "15 min brisk outdoor walk",
          "2×8 slow Dead Bugs + 5 min shoulder/chest stretches"
        ]
      }
    },
    6: {
      dayName: "Saturday",
      programDay: 6,
      isLiftDay: false,
      title: "Weekend Walk & Joyful Movement",
      focus: "Cardio Log • Grandma Energy • Fresh Air",
      duration: "35–60 min",
      intensity: "Light–Moderate",
      librarianTip: "Your weekend 45–70 min walks in Weeks 1 & 2 are huge calorie & mood boosters without wearing out your joints!",
      whyItMatters: "Low-impact Zone 2 walking builds cardiovascular longevity, boosts serotonin and daily focus, and makes weekends feel energized.",
      warmup: [
        "5 min easy warm-up stroll"
      ],
      exercises: [
        {
          id: "d6-walk",
          name: "Longer Outdoor Walk / Park Time with Granddaughter",
          muscles: "Cardio / Mood / Longevity",
          sets: 1,
          reps: "40–60 min",
          defaultReps: 45,
          restSec: 0,
          targetRpe: "Light–Mod",
          progression: "Log minutes & HR in Cardio Log",
          setup: "Neighborhood, trail, or park",
          cue: "Enjoy daylight, movement, and connection!",
          defaultWeight: 0,
          isBodyweight: true
        }
      ],
      gentleSwap: {
        title: "Gentle Saturday Coffee Stroll",
        duration: "20 min",
        steps: [
          "Easy 15–20 min stroll while listening to a favorite book or podcast"
        ]
      }
    },
    0: {
      dayName: "Sunday",
      programDay: 7,
      isLiftDay: false,
      title: "Rest, Prep & Recharge",
      focus: "Recovery • Shot-Day Prep • Week Setup",
      duration: "15–20 min",
      intensity: "Restorative",
      librarianTip: "Review your weekly volume trend, log your Sunday shot if Sunday is shot day, and prep 3 school-week protein lunches.",
      whyItMatters: "Muscles grow during deep sleep and recovery—honoring Sunday rest sets you up to crush Monday's Lower Strength PRs.",
      warmup: [
        "Slow deep stretches with morning coffee or tea"
      ],
      exercises: [
        {
          id: "d0-stretch",
          name: "Full-Body Sunday Stretch & Mobility Flow",
          muscles: "Full Body Recovery",
          sets: 1,
          reps: "15 min",
          defaultReps: 15,
          restSec: 0,
          targetRpe: "Restorative",
          progression: "Gentle breath & recovery",
          setup: "Yoga mat or cozy rug",
          cue: "Child's pose, gentle spinal twist, hamstring stretch, chest opener, shoulder rolls.",
          defaultWeight: 0,
          isBodyweight: true
        }
      ],
      gentleSwap: {
        title: "Pure Rest Day",
        duration: "10 min",
        steps: [
          "Full permission to rest! Hydrate with electrolytes and enjoy a good book."
        ]
      }
    }
  },

  /* your Historical Weeks 1–2 Logged Data from her Excel Workbook */
  initialProgramLogs: {},

  /* Cardio Log from her Excel Workbook */
  initialCardioLog: [],

  /* Personalized Nutrition Meal Library (School-Day Ready & Tirzepatide-Friendly) */
  meals: [
    {
      id: "b-greek-bowl",
      category: "Breakfast",
      name: "Triple-Berry Greek Yogurt & Chia Parfait",
      protein: 34,
      fiber: 9,
      calories: 340,
      prepTime: "3 min",
      gentle: true,
      tags: ["School Morning", "No Cook", "Gut Friendly"],
      ingredients: "1 cup 0–2% plain Greek yogurt + 1/2 scoop vanilla whey/collagen + 1/2 cup raspberries + 1 tbsp chia seeds + cinnamon.",
      tip: "Raspberries + chia pack 9g gentle fiber to keep digestion moving smoothly on tirzepatide."
    },
    {
      id: "b-proffee-oats",
      category: "Breakfast",
      name: "Proffee + Berry Flax Overnight Oats",
      protein: 36,
      fiber: 8,
      calories: 380,
      prepTime: "Grab & Go",
      gentle: true,
      tags: ["School Morning", "Make Ahead"],
      ingredients: "Coffee blended with 1/2 Fairlife/protein shake (15g) + jar of 1/3 cup oats, 1/2 cup Greek yogurt, 1 tbsp ground flaxseed, blueberries.",
      tip: "Ground flaxseed offers lignans that gently support hormone balance in perimenopause."
    },
    {
      id: "b-egg-cottage",
      category: "Breakfast",
      name: "Whipped Cottage Cheese & Spinach Egg Bites",
      protein: 32,
      fiber: 4,
      calories: 330,
      prepTime: "2 min reheat",
      gentle: true,
      tags: ["Make Ahead", "Savory"],
      ingredients: "3 homemade cottage-cheese egg muffins (eggs + blended cottage cheese + spinach + feta) + 1/2 cup melon or berries.",
      tip: "Bake a tray of 12 on Sunday for 4 effortless weekday breakfasts."
    },
    {
      id: "b-salmon-toast",
      category: "Breakfast",
      name: "Smoked Salmon, Egg & Avocado High-Fiber Toast",
      protein: 30,
      fiber: 8,
      calories: 390,
      prepTime: "6 min",
      gentle: false,
      tags: ["Omega-3", "Weekend Favorite"],
      ingredients: "3 oz smoked salmon + 1 soft-boiled egg + 1 slice sprouted whole-grain toast + thin avocado + capers & lemon.",
      tip: "Rich in omega-3s to support brain clarity, joint comfort, and mood and daily focus."
    },
    {
      id: "l-med-bento",
      category: "Lunch",
      name: "Librarian's Mediterranean Rotisserie Bento",
      protein: 40,
      fiber: 7,
      calories: 420,
      prepTime: "5 min pack",
      gentle: true,
      tags: ["No Microwave", "Desk Friendly"],
      ingredients: "5 oz shredded rotisserie chicken breast + cucumber, cherry tomatoes, 2 tbsp hummus + 2 tbsp tzatziki + whole-grain seeded crackers.",
      tip: "Zero microwave needed—eat protein pieces first if your lunch break is short!"
    },
    {
      id: "l-turkey-wrap",
      category: "Lunch",
      name: "High-Fiber Turkey, Spinach & Hummus Roll-Up",
      protein: 36,
      fiber: 11,
      calories: 370,
      prepTime: "4 min",
      gentle: true,
      tags: ["No Microwave", "High Fiber"],
      ingredients: "5 oz sliced roasted turkey breast + 1 high-fiber tortilla + 2 tbsp hummus + baby spinach + roasted red peppers + side of kiwi.",
      tip: "1 green kiwi a day is clinically studied for gentle GI regularity!"
    },
    {
      id: "l-tuna-salad",
      category: "Lunch",
      name: "Lemon-Herb Greek Yogurt Tuna/Salmon Bowl",
      protein: 38,
      fiber: 6,
      calories: 360,
      prepTime: "5 min",
      gentle: true,
      tags: ["No Microwave", "Omega-3"],
      ingredients: "1 pouch wild tuna or salmon mixed with 3 tbsp Greek yogurt, Dijon, celery, dill + crisp romaine cups + 1/2 cup edamame.",
      tip: "Swapping mayo for Greek yogurt boosts protein and stays light on a sensitive GLP-1 stomach."
    },
    {
      id: "l-soup-thermos",
      category: "Lunch",
      name: "Cozy Chicken & Red Lentil Thermos Soup",
      protein: 35,
      fiber: 9,
      calories: 380,
      prepTime: "Batch Prep",
      gentle: true,
      tags: ["Shot-Day Friendly", "Cozy"],
      ingredients: "1.5 cups chicken breast, red lentil, carrot & bone-broth soup + sprinkle of parmesan.",
      tip: "Warm, soothing, hydrating, and super easy to digest on Day 1–2 post-shot."
    },
    {
      id: "s-shake-apple",
      category: "Snack",
      name: "Chilled Protein Shake + Crisp Apple Slices",
      protein: 30,
      fiber: 5,
      calories: 240,
      prepTime: "1 min",
      gentle: true,
      tags: ["Pre-Workout", "Shot-Day Friendly"],
      ingredients: "1 Fairlife Core Power / Premier / whey shake (30g protein) + 1 small Honeycrisp apple.",
      tip: "Easiest way to hit your 0.85 g/lb protein goal (~134g/day) on busy school days."
    },
    {
      id: "s-cottage-fruit",
      category: "Snack",
      name: "Cottage Cheese Bowl with Pineapple & Hemp Seeds",
      protein: 24,
      fiber: 3,
      calories: 220,
      prepTime: "2 min",
      gentle: true,
      tags: ["Desk Friendly", "Shot-Day Friendly"],
      ingredients: "3/4 cup low-fat cottage cheese + 1/3 cup diced pineapple or peaches + 1 tbsp hemp hearts.",
      tip: "Casein protein digests slowly—great post-workout or evening recovery fuel."
    },
    {
      id: "s-edamame-cheese",
      category: "Snack",
      name: "Sea-Salt Edamame + Light String Cheese",
      protein: 22,
      fiber: 6,
      calories: 230,
      prepTime: "2 min",
      gentle: true,
      tags: ["High Fiber", "Plant + Dairy"],
      ingredients: "1 cup shelled edamame lightly salted + 1 part-skim mozzarella string cheese.",
      tip: "Soy phytoestrogens + fiber + 22g protein = perimenopause snack gold."
    },
    {
      id: "s-clear-whey",
      category: "Snack",
      name: "Shot-Day Sipper: Clear Whey Lemonade + Electrolytes",
      protein: 20,
      fiber: 0,
      calories: 90,
      prepTime: "1 min",
      gentle: true,
      tags: ["Shot-Day Friendly", "Low Appetite"],
      ingredients: "1 scoop clear whey isolate + 1/2 packet electrolytes over lots of ice.",
      tip: "Feels like refreshing fruit water when heavy food sounds unappealing."
    },
    {
      id: "d-sheetpan-salmon",
      category: "Dinner",
      name: "Sheet-Pan Lemon Herb Salmon, Asparagus & Quinoa",
      protein: 38,
      fiber: 7,
      calories: 470,
      prepTime: "20 min",
      gentle: true,
      tags: ["Omega-3", "Easy Cleanup"],
      ingredients: "5 oz roasted salmon fillet + roasted asparagus & cherry tomatoes + 1/2 cup cooked quinoa.",
      tip: "Lightly seasoned without heavy butter/cream so it sits comfortably overnight."
    },
    {
      id: "d-turkey-taco",
      category: "Dinner",
      name: "Lean Turkey & Black Bean Fiesta Bowl",
      protein: 40,
      fiber: 10,
      calories: 460,
      prepTime: "15 min",
      gentle: false,
      tags: ["High Fiber", "Quick Weeknight"],
      ingredients: "5 oz 93% lean ground turkey seasoned with cumin/lime + 1/2 cup black beans + shredded lettuce + pico de gallo + 2 tbsp Greek yogurt.",
      tip: "Swap heavy sour cream for Greek yogurt—same creamy tang, extra protein!"
    },
    {
      id: "d-shrimp-stirfry",
      category: "Dinner",
      name: "Ginger-Garlic Shrimp, Broccoli & Edamame Bowl",
      protein: 38,
      fiber: 7,
      calories: 410,
      prepTime: "15 min",
      gentle: true,
      tags: ["Shot-Day Friendly", "Digestive Support"],
      ingredients: "6 oz wild shrimp + steamed broccoli, snap peas & edamame + fresh ginger-tamari glaze over 1/2 cup jasmine/cauliflower rice.",
      tip: "Fresh ginger naturally calms GLP-1 nausea while shrimp delivers ultra-lean protein."
    },
    {
      id: "d-chicken-greek",
      category: "Dinner",
      name: "Herb Grilled Chicken, Roasted Sweet Potato & Greens",
      protein: 42,
      fiber: 7,
      calories: 450,
      prepTime: "20 min",
      gentle: true,
      tags: ["Muscle Builder", "Batch Friendly"],
      ingredients: "5.5 oz grilled chicken breast + 1/2 medium roasted sweet potato + lemony arugula salad with pumpkin seeds.",
      tip: "Complex carbs at dinner support muscle glycogen after lifting and deeper sleep alongside progesterone."
    }
  ],

  /* Daily Medication, HRT & Supplement Rhythm */
  medsChecklistDefault: [
    {
      id: "med-morning-rx",
      name: "Daily Morning Rx",
      window: "Morning",
      category: "Rx",
      note: "Consistent daily timing with a full glass of water. Pair with electrolytes if experiencing dry mouth or sweating."
    },
    {
      id: "med-estrogen",
      name: "Estrogen (HRT)",
      window: "Morning / Patch Schedule",
      category: "HRT",
      note: "Supports bone density, brain clarity, joint comfort, and metabolic health."
    },
    {
      id: "med-testosterone",
      name: "Testosterone (HRT)",
      window: "Morning",
      category: "HRT",
      note: "Supports vitality, lean muscle building on your 8-Week Program, mood, and strength gains."
    },
    {
      id: "med-electrolytes",
      name: "Daily Electrolytes + Water",
      window: "Morning / Midday",
      category: "Support",
      note: "Sodium + potassium + magnesium help prevent tirzepatide headaches, fatigue, and sluggishness."
    },
    {
      id: "med-creatine",
      name: "Creatine Monohydrate (5g) + Vit D3/K2",
      window: "With Meal (Optional — Ask Doctor)",
      category: "Support",
      note: "Strongly studied for women 45+ to preserve muscle, bone density, and cognitive sharpness. Confirm with your provider."
    },
    {
      id: "med-progesterone",
      name: "Progesterone (HRT)",
      window: "Evening / Bedtime",
      category: "HRT",
      note: "Take per your prescriber's schedule—for many women, evening progesterone acts as a gentle ally for deep, calm sleep."
    }
  ],

  clinicalNotes: [
    {
      title: "Why Your 1-Year Plateau Happened (And Why You Didn't Fail)",
      body: "Losing 40 lbs without medication is extraordinary. After a major natural weight loss—especially during perimenopause—the body defends its old weight by dialing up hunger hormones and lowering resting expenditure. Adding HRT and tirzepatide isn't 'taking a shortcut'; it's working WITH your biology so your consistency finally shines."
    },
    {
      title: "Pairing Your 8-Week Muscle Program with Tirzepatide",
      body: "Your 4-day Upper/Lower Strength + Hypertrophy split (RPE 7–9) + 0.85 g/lb protein (~134g/day) is the gold-standard formula for recomposition on tirzepatide. It sends an unmistakable signal: 'Burn body fat, KEEP and BUILD lean muscle and bone.' Note: your Excel sheet had 'Build Muscle (+250 surplus)' at 2,403 kcal—use the live TDEE switcher in Nutrition to pick Recomp or Fat Loss while on tirzepatide!"
    },
    {
      title: "Medication Synergy & Doctor Check-Ins",
      body: "Because tirzepatide slows stomach emptying (especially in the first 4–8 weeks or after a dose increase), always keep your prescribing provider and pharmacist looped in regarding timing of oral medications (like daily medications or oral HRT). Never adjust doses on your own, and bring your biofeedback log to follow-up visits."
    },
    {
      title: "Constipation & Nausea Prevention Playbook",
      body: "The 4 pillars that keep your stomach happy on tirzepatide: (1) 85–100 oz water + 1 daily electrolyte packet, (2) 25–30g fiber (chia, berries, kiwi, lentils, veggies), (3) Stop at 80% full & avoid greasy meals near shot day, (4) Your regular walking sessions (176+ min/week!)."
    }
  ],

  reflectionPrompts: [
    "What is one quiet, proud moment from today that had nothing to do with the scale?",
    "How did the strongest, calmest version of me show up for myself (or my students/family) today?",
    "What gave me genuine energy today—and what drained it?",
    "Write one kind sentence to the woman who already lost 40 pounds and kept showing up.",
    "What is one physical thing I'm grateful my body let me do today (walking, lifting, hugging my granddaughter)?",
    "Where can I trade perfectionism for steady, peaceful consistency tomorrow?",
    "What boundary or small ritual helped protect my peace after the final school bell today?"
  ],

  mindsetCards: [
    {
      chapter: "Volume I · Identity",
      title: "The 48-Year-Old Upgrade",
      text: "You raised three grown children, you guide teenagers every day, and you're stepping into grandmotherhood with vitality. This chapter isn't about shrinking yourself—it's about expanding your strength, energy, and joy."
    },
    {
      chapter: "Volume II · The Scale",
      title: "Trend Line Over Single Days",
      text: "You already moved from 166 → 163 → 162 → 158 lbs! Perimenopause fluids, sore muscles after Lower Strength, and digestion can swing the scale 1–3 lbs overnight. Zoom out to the multi-week trend and your lifting volume."
    },
    {
      chapter: "Volume III · Stress & daily medications",
      title: "Nervous System First",
      text: "High school libraries buzz with teen energy and endless requests. Two minutes of 4-7-8 breathing between bells or in your parked car before walking inside resets cortisol and supports your mood and sleep."
    },
    {
      chapter: "Volume IV · Grandma Strong",
      title: "Train for the Moments That Matter",
      text: "Every goblet squat, hip thrust, and step-up is effortless energy to play on the floor with your granddaughter and travel freely for decades to come."
    }
  ],

  sleepRituals: [
    { id: "slp-screens", label: "Dim lights & step away from phone 45 min before bed" },
    { id: "slp-prog", label: "Evening progesterone (per prescriber schedule)" },
    { id: "slp-cool", label: "Cool bedroom (65–68°F) for perimenopause night comfort" },
    { id: "slp-read", label: "15+ minutes of pleasure reading (fiction or cozy non-fiction!)" },
    { id: "slp-dinner", label: "Finish dinner 2.5–3 hours before lying down (helps GLP-1 reflux)" }
  ],

  sampleNSVs: [
    { id: "nsv-1", date: "Day 1", category: "New Chapter", text: "Started my 8-Week Strength & Wellness companion!" }
  ]
};
