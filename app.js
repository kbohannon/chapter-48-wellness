/* ============================================================================
   CHAPTER 48 — Interactive Wellness & 8-Week Muscle Tracker Logic
   100% local, private, offline-capable with localStorage persistence.
   ============================================================================ */

(function () {
  "use strict";

  const DATA = window.CHAPTER48_DATA;
  const STORAGE_KEY = "chapter48_wellness_state_v2";
  const PREV_STORAGE_KEY = "chapter48_wellness_state_v1";

  // Helpers
  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const escapeHtml = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const formatShortDate = (iso) => {
    if (!iso || iso.length < 10) return iso || "";
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

  // Initial State Builder (pre-loaded with Your spreadsheet history)
  function buildDefaultState() {
    const daysAgo = (n) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - n);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
        dt.getDate()
      ).padStart(2, "0")}`;
    };

    return {
      theme: "light",
      profile: { ...DATA.profileDefaults },
      medsChecklist: deepClone(DATA.medsChecklistDefault),
      dailyLogs: {},
      programLogs: deepClone(DATA.initialProgramLogs), // week -> exId -> { weight, reps:[], rpe, status }
      cardioLog: deepClone(DATA.initialCardioLog),
      weightLog: [
        { date: todayISO(), weight: 155.0, note: "Starting check-in" }
      ],
      shotLog: [],
      nsvs: [...DATA.sampleNSVs]
    };
  }

  function loadState() {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        return {
          ...buildDefaultState(),
          ...parsed,
          profile: { ...DATA.profileDefaults, ...(parsed.profile || {}) },
          medsChecklist: parsed.medsChecklist || deepClone(DATA.medsChecklistDefault),
          programLogs: parsed.programLogs || deepClone(DATA.initialProgramLogs),
          cardioLog: parsed.cardioLog || deepClone(DATA.initialCardioLog)
        };
      }
      // Graceful migration if Personal already logged anything in v1
      const fresh = buildDefaultState();
      const rawV1 = localStorage.getItem(PREV_STORAGE_KEY);
      if (rawV1) {
        try {
          const old = JSON.parse(rawV1);
          if (old.theme) fresh.theme = old.theme;
          if (old.dailyLogs) fresh.dailyLogs = old.dailyLogs;
          if (Array.isArray(old.nsvs)) {
            const existingTexts = new Set(fresh.nsvs.map((n) => n.text));
            old.nsvs.forEach((n) => {
              if (n.text && !existingTexts.has(n.text)) fresh.nsvs.push(n);
            });
          }
        } catch {
          // ignore migration parse error
        }
      }
      return fresh;
    } catch {
      return buildDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }

  function getDayLog(dateKey = todayISO()) {
    if (!state.dailyLogs[dateKey]) {
      state.dailyLogs[dateKey] = {
        protein: 0,
        fiber: 0,
        water: 0,
        steps: 0,
        caloriesBurned: null,
        restingHr: null,
        sleepHours: null,
        garminSyncedAt: null,
        meals: [],
        medsDone: {},
        sleepDone: {},
        gentleSwap: false,
        symptoms: {
          energy: 4,
          appetite: 3,
          digestion: 4,
          sleep: 4,
          mood: 4,
          hotFlashes: 4
        },
        journal: ""
      };
    }
    return state.dailyLogs[dateKey];
  }

  // ============================================================================
  // 8-WEEK PROGRAM LOG HELPERS & LIVE VOLUME MATH
  // ============================================================================
  const LIFT_DAYS = [1, 2, 4, 5]; // Mon, Tue, Thu, Fri

  function getAllLiftExercises() {
    const all = [];
    LIFT_DAYS.forEach((d) => {
      DATA.workouts[d].exercises.forEach((ex) => all.push({ day: d, ...ex }));
    });
    return all;
  }

  function getExerciseLog(week, ex) {
    if (!state.programLogs[week]) state.programLogs[week] = {};
    if (!state.programLogs[week][ex.id]) {
      // Pre-fill weight from most recent previous week if available, otherwise exercise default
      let carryWeight = ex.defaultWeight || 0;
      for (let w = week - 1; w >= 1; w--) {
        const prev = state.programLogs[w]?.[ex.id];
        if (prev && prev.weight > 0) {
          carryWeight = prev.weight;
          break;
        }
      }
      state.programLogs[week][ex.id] = {
        weight: carryWeight,
        reps: Array(ex.sets).fill(""),
        rpe: "",
        status: "Planned"
      };
    }
    const entry = state.programLogs[week][ex.id];
    // Ensure reps array has at least ex.sets slots
    if (!Array.isArray(entry.reps)) entry.reps = Array(ex.sets).fill("");
    while (entry.reps.length < ex.sets) entry.reps.push("");
    return entry;
  }

  function calcExerciseStats(entry) {
    const totalReps = (entry.reps || []).reduce((sum, r) => sum + (Number(r) || 0), 0);
    const wt = Number(entry.weight) || 0;
    const volume = wt * totalReps;
    return { totalReps, volume };
  }

  function calcWeekSummary(week) {
    const allLiftEx = getAllLiftExercises();
    let totalVolume = 0;
    let completedExercises = 0;

    allLiftEx.forEach((ex) => {
      const entry = state.programLogs[week]?.[ex.id];
      if (!entry) return;
      const { volume } = calcExerciseStats(entry);
      totalVolume += volume;
      if (entry.status === "Completed") completedExercises += 1;
    });

    // Count completed lift days (a lift day counts completed if >= half its exercises are Completed)
    let completedDays = 0;
    LIFT_DAYS.forEach((d) => {
      const exs = DATA.workouts[d].exercises;
      const done = exs.filter((ex) => state.programLogs[week]?.[ex.id]?.status === "Completed").length;
      if (done >= Math.ceil(exs.length * 0.6)) completedDays += 1;
    });

    const cardioMin = (state.cardioLog || [])
      .filter((c) => Number(c.week) === Number(week))
      .reduce((sum, c) => sum + (Number(c.duration) || 0), 0);

    return {
      totalVolume,
      completedExercises,
      totalExercises: allLiftEx.length,
      completedDays,
      completionPct: Math.round((completedDays / LIFT_DAYS.length) * 100),
      cardioMin
    };
  }

  // Toast Notification
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // Gentle chime using Web Audio API
  function playGentleChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch {
      // optional
    }
  }

  // ============================================================================
  // NAVIGATION & THEME
  // ============================================================================
  let activeView = "today";
  let selectedProgramWeek = Number(state.profile.currentProgramWeek || 3);
  let selectedWorkoutDay = new Date().getDay(); // 0..6
  let activeMealCategory = "All";
  let gentleMealsOnly = false;
  let rpeGuideOpen = false;
  let overview8WkOpen = false;
  let tdeePanelOpen = false;

  function switchView(viewName) {
    activeView = viewName;
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-item, .mobile-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
    renderAll();
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const metaTheme = document.getElementById("meta-theme-color");
    if (metaTheme) {
      metaTheme.setAttribute("content", state.theme === "evening" ? "#171C19" : "#FAF7F2");
    }
    const deskBtn = document.getElementById("theme-toggle-desktop");
    const mobBtn = document.getElementById("theme-toggle-mobile");
    if (deskBtn) {
      deskBtn.innerHTML =
        state.theme === "evening"
          ? '<span>☀</span> Morning'
          : '<span>☾</span> Evening';
    }
    if (mobBtn) {
      mobBtn.textContent = state.theme === "evening" ? "☀" : "☾";
    }
  }

  function toggleTheme() {
    state.theme = state.theme === "evening" ? "light" : "evening";
    saveState();
    applyTheme();
    showToast(
      state.theme === "evening"
        ? "Evening Reading Mode on — easy on the eyes"
        : "Morning Parchment Mode on"
    );
  }

  // ============================================================================
  // CALCULATED METRICS (TIRZEPATIDE, WEIGHT, TDEE)
  // ============================================================================
  function getTirzepatideWeek() {
    const loggedMax = (state.shotLog || []).reduce((mx, s) => Math.max(mx, Number(s.week) || 0), 0);
    const start = state.profile.tirzepatideStartDate;
    if (!start) return Math.max(3, loggedMax);
    const [y, m, d] = start.split("-").map(Number);
    const startDate = new Date(y, m - 1, d);
    const diffDays = Math.max(0, Math.floor((new Date() - startDate) / 86400000));
    const calendarWeek = Math.floor(diffDays / 7) + 1;
    return Math.max(calendarWeek, loggedMax);
  }

  function getShotDayOffset() {
    const todayDow = new Date().getDay();
    const shotDow = Number(state.profile.shotDay ?? 0);
    return (todayDow - shotDow + 7) % 7;
  }

  function getLatestWeight() {
    if (!state.weightLog || state.weightLog.length === 0) return state.profile.currentWeight;
    return state.weightLog[state.weightLog.length - 1].weight;
  }

  function calcTDEE() {
    const p = state.profile;
    const wtLb = getLatestWeight();
    const wtKg = wtLb / 2.20462;
    const htIn = Number(p.heightIn || 65);
    const htCm = htIn * 2.54;
    const age = Number(p.age || 48);

    // Mifflin-St Jeor (exact formula from Your Setup TDEE sheet)
    const bmr = 10 * wtKg + 6.25 * htCm - 5 * age - 161;
    const factor = DATA.activityFactors[p.activityLevel] || 1.55;
    const tdee = bmr * factor;

    let targetCals = tdee;
    if (p.goalMode === "Build Muscle") targetCals = tdee + Number(p.surplusKcal || 250);
    else if (p.goalMode === "Fat Loss") targetCals = tdee - Number(p.deficitKcal || 400);
    else if (p.goalMode === "Recomp") targetCals = tdee - 250;

    const proteinMult = Number(p.proteinPerLb || 0.85);
    const proteinG = Math.round(proteinMult * wtLb);
    const fatG = Math.round((targetCals * Number(p.fatPct || 0.25)) / 9);
    const carbsG = Math.max(50, Math.round((targetCals - proteinG * 4 - fatG * 9) / 4));
    const bmi = (703 * wtLb) / (htIn * htIn);

    return {
      wtLb,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      targetCals: Math.round(targetCals),
      proteinG,
      fatG,
      carbsG,
      bmi: bmi.toFixed(1)
    };
  }

  // ============================================================================
  // RENDER: TODAY VIEW
  // ============================================================================
  function renderToday() {
    const now = new Date();
    const hour = now.getHours();
    const greetWord = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const namePart =
      state.profile.name && state.profile.name !== "Best Version of Me"
        ? `, ${state.profile.name}`
        : "";

    document.getElementById("today-date-label").textContent = now.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric"
    });
    document.getElementById("today-greeting").textContent =
      `${greetWord}${namePart} — welcome to Chapter 48.`;

    const latestWeight = getLatestWeight();
    const tirzWeek = getTirzepatideWeek();
    const totalLost =
      Number(state.profile.priorWeightLoss || 40) +
      Math.max(0, Number(state.profile.startWeightOnTirz || 162) - latestWeight);

    document.getElementById("hero-weight").textContent = `${latestWeight.toFixed(1)} lb`;
    document.getElementById("hero-tirz-week").textContent = `Week ${tirzWeek}`;
    document.getElementById("hero-prior-loss").textContent = `${totalLost.toFixed(1)} lbs`;
    document.getElementById("sidebar-milestone").textContent =
      `${totalLost.toFixed(1)} lbs lost total • ${latestWeight.toFixed(1)} lb now`;

    // 4 Rings
    const log = getDayLog();
    const p = state.profile;
    const ringsData = [
      {
        key: "protein",
        label: "Protein",
        value: log.protein,
        goal: p.proteinGoal,
        unit: "g",
        color: "var(--sage)",
        adds: [
          { label: "+15g", amt: 15 },
          { label: "+30g", amt: 30 }
        ]
      },
      {
        key: "water",
        label: "Hydration",
        value: log.water,
        goal: p.waterGoal,
        unit: "oz",
        color: "var(--water)",
        adds: [
          { label: "+8oz", amt: 8 },
          { label: "+16oz", amt: 16 }
        ]
      },
      {
        key: "fiber",
        label: "Fiber",
        value: log.fiber,
        goal: p.fiberGoal,
        unit: "g",
        color: "var(--gold)",
        adds: [
          { label: "+3g", amt: 3 },
          { label: "+6g", amt: 6 }
        ]
      },
      {
        key: "steps",
        label: "Library Steps",
        value: log.steps,
        goal: p.stepsGoal,
        unit: "",
        color: "var(--clay)",
        adds: [
          { label: "+1k", amt: 1000 },
          { label: "+2.5k", amt: 2500 }
        ]
      }
    ];

    const circ = 2 * Math.PI * 38;
    document.getElementById("today-rings").innerHTML = ringsData
      .map((r) => {
        const pct = Math.min(1, r.goal > 0 ? r.value / r.goal : 0);
        const offset = circ * (1 - pct);
        const displayVal =
          r.key === "steps" && r.value >= 1000
            ? `${(r.value / 1000).toFixed(1)}k`
            : `${r.value}${r.unit}`;
        const displayGoal =
          r.key === "steps" ? `/ ${(r.goal / 1000).toFixed(1)}k` : `/ ${r.goal}${r.unit}`;

        return `
          <div class="card ring-card">
            <div class="ring-wrap">
              <svg viewBox="0 0 92 92" aria-hidden="true">
                <circle class="ring-bg" cx="46" cy="46" r="38" />
                <circle class="ring-fg" cx="46" cy="46" r="38"
                  stroke="${r.color}"
                  stroke-dasharray="${circ.toFixed(1)}"
                  stroke-dashoffset="${offset.toFixed(1)}" />
              </svg>
              <div class="ring-center">
                <span class="ring-val">${displayVal}</span>
                <span class="ring-goal">${displayGoal}</span>
              </div>
            </div>
            <div class="ring-label">${r.label}</div>
            <div class="quick-add-row">
              ${r.adds
                .map(
                  (a) =>
                    `<button class="pill-btn" data-quick="${r.key}:${a.amt}">${a.label}</button>`
                )
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");

    // Today's Garmin Summary Bar
    const garminSumEl = document.getElementById("today-garmin-summary");
    if (garminSumEl) {
      if (log.garminSyncedAt || log.restingHr || log.sleepHours || log.caloriesBurned) {
        const parts = [];
        if (log.steps > 0) parts.push(`${log.steps.toLocaleString()} steps`);
        if (log.caloriesBurned) parts.push(`${log.caloriesBurned.toLocaleString()} kcal burned`);
        if (log.restingHr) parts.push(`RHR ${log.restingHr} bpm`);
        if (log.sleepHours) parts.push(`Sleep ${log.sleepHours}h`);
        if (log.garminSyncedAt) parts.push(`Synced ${log.garminSyncedAt}`);
        garminSumEl.textContent = parts.join(" • ");
      } else {
        garminSumEl.textContent = "Sync steps, calories burned, sleep & RHR from Garmin";
      }
    }

    // Today's Workout Preview (from Your 8-Week Program!)
    const dow = now.getDay();
    const wk = DATA.workouts[dow];
    const activeWk = Number(state.profile.currentProgramWeek || 3);
    document.getElementById("today-workout-title").textContent =
      `Wk ${activeWk} • ${wk.dayName}: ${wk.title}`;
    document.getElementById("today-workout-dur").textContent = wk.duration;
    document.getElementById("today-workout-why").textContent = wk.whyItMatters;
    document.getElementById("today-workout-tip").textContent = wk.librarianTip;

    if (wk.isLiftDay) {
      const doneEx = wk.exercises.filter(
        (ex) => state.programLogs[activeWk]?.[ex.id]?.status === "Completed"
      ).length;
      const dayVol = wk.exercises.reduce((sum, ex) => {
        const entry = state.programLogs[activeWk]?.[ex.id];
        return sum + (entry ? calcExerciseStats(entry).volume : 0);
      }, 0);
      document.getElementById("today-workout-progress").textContent =
        `${doneEx} / ${wk.exercises.length} exercises completed • ${dayVol.toLocaleString()} lb volume`;
    } else {
      const wkSummary = calcWeekSummary(activeWk);
      document.getElementById("today-workout-progress").textContent =
        `Week ${activeWk} cardio so far: ${wkSummary.cardioMin} min • Volume: ${wkSummary.totalVolume.toLocaleString()} lb`;
    }

    // Shot Rhythm Preview
    const offset = getShotDayOffset();
    const rhythm = DATA.shotRhythm[offset];
    const nextSite =
      DATA.injectionSites[state.profile.nextInjectionSiteIndex % DATA.injectionSites.length];

    document.getElementById("today-rhythm-title").textContent = rhythm.title;
    const badgeEl = document.getElementById("today-rhythm-badge");
    badgeEl.textContent = rhythm.badge;
    badgeEl.className = `badge badge-${rhythm.color}`;
    document.getElementById("today-rhythm-guidance").textContent = rhythm.guidance;
    document.getElementById("today-next-site").textContent =
      `Next injection site: ${nextSite.label} (${nextSite.note})`;

    // Meds Checklist
    const medsList = state.medsChecklist || DATA.medsChecklistDefault;
    const medsDoneCount = medsList.filter((m) => log.medsDone[m.id]).length;
    document.getElementById("today-meds-count").textContent =
      `${medsDoneCount} / ${medsList.length}`;

    document.getElementById("today-meds-list").innerHTML = medsList
      .map((m) => {
        const done = !!log.medsDone[m.id];
        return `
          <div class="check-row ${done ? "done" : ""}" data-toggle-med="${m.id}" role="checkbox" aria-checked="${done}" tabindex="0">
            <div class="check-box">${done ? "✓" : ""}</div>
            <div class="check-content">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                <span class="check-title">${escapeHtml(m.name)}</span>
                <span class="badge badge-neutral" style="font-size:0.68rem;">${escapeHtml(m.window)}</span>
              </div>
              <div class="check-meta">${escapeHtml(m.note)}</div>
            </div>
          </div>
        `;
      })
      .join("");

    // Daily Prompt & Journal
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const prompt = DATA.reflectionPrompts[dayOfYear % DATA.reflectionPrompts.length];
    document.getElementById("today-prompt-text").textContent = `“${prompt}”`;
    const journalInput = document.getElementById("today-journal-input");
    if (document.activeElement !== journalInput) {
      journalInput.value = log.journal || "";
    }
  }

  // ============================================================================
  // RENDER: WORKOUTS VIEW (Your 8-WEEK CUSTOM PROGRAM + VOLUME + CARDIO)
  // ============================================================================
  function render8WeekOverviewChart() {
    const container = document.getElementById("volume-chart-container");
    if (!container) return;

    const weeks = [1, 2, 3, 4, 5, 6, 7, 8].map((w) => ({ week: w, ...calcWeekSummary(w) }));
    const maxVol = Math.max(10000, ...weeks.map((w) => w.totalVolume));

    const W = 560;
    const H = 165;
    const padL = 46;
    const padR = 16;
    const padT = 22;
    const padB = 28;
    const barW = 36;
    const step = (W - padL - padR) / 8;

    const bars = weeks
      .map((w, idx) => {
        const cx = padL + step * idx + step / 2;
        const barH = Math.max(3, (w.totalVolume / maxVol) * (H - padT - padB));
        const y = H - padB - barH;
        const isSel = w.week === selectedProgramWeek;
        return `
          <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="6"
            fill="${isSel ? "var(--clay)" : "var(--sage)"}" fill-opacity="${w.totalVolume > 0 ? "0.9" : "0.18"}" />
          ${
            w.totalVolume > 0
              ? `<text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--text)">${(w.totalVolume / 1000).toFixed(1)}k</text>`
              : ""
          }
          <text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" font-weight="${isSel ? "700" : "500"}" fill="${isSel ? "var(--clay)" : "var(--text-muted)"}">Wk ${w.week}</text>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" style="height:170px;" viewBox="0 0 ${W} ${H}" role="img" aria-label="8-Week Workout Volume Bar Chart">
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--border-strong)" />
        <text x="${padL - 8}" y="${padT + 4}" text-anchor="end" font-size="9.5" fill="var(--text-faint)">${Math.round(maxVol / 1000)}k lb</text>
        <text x="${padL - 8}" y="${H - padB}" text-anchor="end" font-size="9.5" fill="var(--text-faint)">0</text>
        ${bars}
      </svg>
    `;

    document.getElementById("overview-8wk-tbody").innerHTML = weeks
      .map(
        (w) => `
        <tr class="${w.week === selectedProgramWeek ? "active-row" : ""}" style="cursor:pointer;" data-select-week="${w.week}">
          <td>Week ${w.week}</td>
          <td>${w.totalVolume.toLocaleString()} lb</td>
          <td>${w.cardioMin} min</td>
          <td>${w.completedDays} / 4 days (${w.completedExercises}/${w.totalExercises} lifts)</td>
          <td><span class="badge ${w.completionPct === 100 ? "badge-sage" : "badge-neutral"}">${w.completionPct}%</span></td>
        </tr>
      `
      )
      .join("");
  }

  function renderWorkouts() {
    const log = getDayLog();
    const todayDow = new Date().getDay();

    // 8-Week Selector Strip
    document.getElementById("program-week-strip").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8]
      .map((w) => {
        const sum = calcWeekSummary(w);
        const hasData = sum.totalVolume > 0 || sum.cardioMin > 0;
        return `<button class="week-pill ${w === selectedProgramWeek ? "active" : ""} ${hasData ? "has-data" : ""}" data-select-week="${w}">Wk ${w}</button>`;
      })
      .join("");

    document.getElementById("week-hint-label").textContent =
      `Viewing Week ${selectedProgramWeek} of 8${selectedProgramWeek <= 2 ? " (Imported from your sheet)" : ""}`;

    // Live Week Stats
    const wkSum = calcWeekSummary(selectedProgramWeek);
    document.getElementById("week-summary-stats").innerHTML = `
      <div class="stat-mini">
        <span>Week ${selectedProgramWeek} Volume</span>
        <strong>${wkSum.totalVolume.toLocaleString()} lb</strong>
      </div>
      <div class="stat-mini">
        <span>Cardio Minutes</span>
        <strong>${wkSum.cardioMin} min</strong>
      </div>
      <div class="stat-mini">
        <span>Lift Days Done</span>
        <strong>${wkSum.completedDays} / 4</strong>
      </div>
      <div class="stat-mini">
        <span>Exercises Logged</span>
        <strong>${wkSum.completedExercises} / ${wkSum.totalExercises}</strong>
      </div>
    `;

    // Collapsible RPE Guide
    const rpePanel = document.getElementById("rpe-guide-panel");
    rpePanel.classList.toggle("open", rpeGuideOpen);
    document.getElementById("rpe-guide-tbody").innerHTML = DATA.rpeGuide
      .map(
        (r) => `
        <tr>
          <td><span class="badge ${r.rpe === "8" || r.rpe === "7" ? "badge-sage" : r.rpe === "9" ? "badge-gold" : "badge-neutral"}">RPE ${r.rpe}</span></td>
          <td><strong>${escapeHtml(r.feel)}</strong></td>
          <td>${escapeHtml(r.repsLeft)}</td>
          <td>${escapeHtml(r.meaning)}</td>
          <td>${escapeHtml(r.action)}</td>
        </tr>
      `
      )
      .join("");

    // Collapsible 8-Week Overview
    const ovPanel = document.getElementById("overview-8wk-panel");
    ovPanel.classList.toggle("open", overview8WkOpen);
    if (overview8WkOpen) render8WeekOverviewChart();

    // 7-Day Selector
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    const shortLabels = {
      1: { abbr: "Mon · D1", tag: "Lower Str" },
      2: { abbr: "Tue · D2", tag: "Upper Str" },
      3: { abbr: "Wed · D3", tag: "Walk/Mob" },
      4: { abbr: "Thu · D4", tag: "Lower Hyp" },
      5: { abbr: "Fri · D5", tag: "Upper Hyp" },
      6: { abbr: "Sat · D6", tag: "Cardio" },
      0: { abbr: "Sun · D7", tag: "Rest" }
    };

    document.getElementById("workout-day-strip").innerHTML = dayOrder
      .map((d) => {
        const info = shortLabels[d];
        const isActive = d === selectedWorkoutDay;
        const isToday = d === todayDow;
        return `
          <button class="day-pill ${isActive ? "active" : ""}" data-select-day="${d}">
            <span class="day-abbr">${info.abbr}</span>
            <span class="day-tag">${info.tag}</span>
            ${isToday ? '<span class="day-dot" title="Today"></span>' : ""}
          </button>
        `;
      })
      .join("");

    const wk = DATA.workouts[selectedWorkoutDay];
    const swapOn = !!log.gentleSwap;
    document.getElementById("gentle-swap-label").textContent = swapOn
      ? "✦ Shot-Day Gentle Swap: ON"
      : "✦ Shot-Day Gentle Swap: Off";

    const container = document.getElementById("workout-detail-container");

    if (swapOn) {
      container.innerHTML = `
        <div class="card" style="border-color:var(--clay-border);background:var(--clay-soft);">
          <div class="card-header">
            <div>
              <div class="page-kicker" style="color:var(--clay);">Low-Energy / Post-Shot Compassion Mode</div>
              <h2 class="card-title">${escapeHtml(wk.gentleSwap.title)}</h2>
            </div>
            <span class="badge badge-clay">${escapeHtml(wk.gentleSwap.duration)}</span>
          </div>
          <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:14px;">
            Days 1–2 after your tirzepatide shot can occasionally bring lower energy or mild nausea. Moving gently keeps your habit streak alive without spiking cortisol.
          </p>
          <ul style="padding-left:20px;display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${wk.gentleSwap.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ul>
          <button class="btn btn-primary btn-sm" id="complete-gentle-btn">✓ Mark Gentle Movement Complete</button>
        </div>
      `;
    } else {
      const dayVol = wk.exercises.reduce((sum, ex) => {
        const entry = getExerciseLog(selectedProgramWeek, ex);
        return sum + calcExerciseStats(entry).volume;
      }, 0);

      const warmupHtml = `
        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <div>
              <div class="page-kicker">${escapeHtml(wk.focus)}</div>
              <h2 class="card-title">Week ${selectedProgramWeek} • ${escapeHtml(wk.dayName)}: ${escapeHtml(wk.title)}</h2>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <span class="badge badge-sage">${escapeHtml(wk.duration)}</span>
              <span class="badge badge-gold">${escapeHtml(wk.intensity)}</span>
              ${wk.isLiftDay ? `<span class="badge badge-neutral">Day Volume: ${dayVol.toLocaleString()} lb</span>` : ""}
            </div>
          </div>
          <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:12px;">${escapeHtml(wk.whyItMatters)}</p>
          <div class="card-subtle">
            <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--sage);margin-bottom:6px;">
              Quick Warm-Up &amp; Coaching Note
            </div>
            <p style="font-size:0.84rem;color:var(--text);margin-bottom:6px;">${escapeHtml(wk.librarianTip)}</p>
            <ul style="padding-left:18px;font-size:0.84rem;color:var(--text-muted);display:flex;flex-direction:column;gap:3px;">
              ${wk.warmup.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
            </ul>
          </div>
        </div>
      `;

      const exercisesHtml = wk.exercises
        .map((ex) => {
          const entry = getExerciseLog(selectedProgramWeek, ex);
          const { totalReps, volume } = calcExerciseStats(entry);
          const isCompleted = entry.status === "Completed";

          const setInputs = Array.from({ length: ex.sets }, (_, idx) => {
            const val = entry.reps[idx] ?? "";
            const hasVal = val !== "" && Number(val) > 0;
            return `
              <div class="rep-box ${hasVal ? "logged" : ""}">
                <label>Set ${idx + 1}</label>
                <input class="rep-input" type="number" min="0" placeholder="${ex.defaultReps}"
                  value="${escapeHtml(val)}"
                  data-rep-input="${ex.id}:${idx}"
                  data-rest="${ex.restSec}"
                  aria-label="Set ${idx + 1} reps for ${escapeHtml(ex.name)}" />
              </div>
            `;
          }).join("");

          return `
            <div class="exercise-card ${isCompleted ? "completed" : ""}">
              <div class="exercise-top">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span class="exercise-name">${escapeHtml(ex.name)}</span>
                    <span class="badge badge-neutral" style="font-size:0.7rem;">${escapeHtml(ex.muscles || "")}</span>
                    <span class="badge badge-sage" style="font-size:0.7rem;">${escapeHtml(ex.targetRpe)}</span>
                  </div>
                  <div class="exercise-spec">
                    ${ex.sets} sets × ${escapeHtml(ex.reps)}${ex.restSec ? ` • Rest ${ex.restSec}s` : ""}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  ${
                    !ex.isBodyweight
                      ? `<label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--text-muted);">
                           Weight (lb):
                           <input class="weight-input" type="number" step="1" min="0" value="${escapeHtml(entry.weight)}" data-wk-weight="${ex.id}" aria-label="Weight in pounds for ${escapeHtml(ex.name)}" />
                         </label>`
                      : `<span class="badge badge-neutral">Bodyweight / Timed</span>`
                  }
                  ${
                    !ex.isBodyweight
                      ? `<span class="volume-pill" title="Weight × Total Reps">${totalReps} reps · ${volume.toLocaleString()} lb</span>`
                      : `<span class="volume-pill">${totalReps} total</span>`
                  }
                </div>
              </div>

              <p class="exercise-cue"><strong>Setup &amp; Cue:</strong> ${escapeHtml(ex.setup)} — ${escapeHtml(ex.cue)}</p>
              <p class="exercise-why">✦ Progression Rule: ${escapeHtml(ex.progression)}</p>

              <div class="exercise-controls">
                <div class="rep-log-grid">${setInputs}</div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <button class="btn btn-soft btn-sm" data-quick-fill="${ex.id}" data-rest="${ex.restSec}" title="Fill target reps and mark Completed">
                    ✓ Complete Sets
                  </button>
                  <select class="compact-select" data-wk-rpe="${ex.id}" aria-label="RPE rating for ${escapeHtml(ex.name)}">
                    <option value="">RPE</option>
                    ${["6", "7", "8", "9", "10"]
                      .map((r) => `<option value="${r}" ${String(entry.rpe) === r ? "selected" : ""}>RPE ${r}</option>`)
                      .join("")}
                  </select>
                  <select class="compact-select" data-wk-status="${ex.id}" aria-label="Status for ${escapeHtml(ex.name)}">
                    ${DATA.sessionStatuses
                      .map((s) => `<option value="${s}" ${entry.status === s ? "selected" : ""}>${s}</option>`)
                      .join("")}
                  </select>
                  ${
                    ex.restSec
                      ? `<button class="btn btn-secondary btn-sm" data-start-rest="${ex.restSec}">⏱ ${ex.restSec}s</button>`
                      : ""
                  }
                </div>
              </div>
            </div>
          `;
        })
        .join("");

      container.innerHTML = warmupHtml + exercisesHtml;
    }

    // Cardio & Walking Log for Selected Week
    document.getElementById("cardio-week-num").textContent = String(selectedProgramWeek);
    const weekCardio = (state.cardioLog || []).filter(
      (c) => Number(c.week) === Number(selectedProgramWeek)
    );
    const weekCardioTotal = weekCardio.reduce((s, c) => s + (Number(c.duration) || 0), 0);
    document.getElementById("cardio-week-total").textContent = `${weekCardioTotal} min this week`;

    const cardioListEl = document.getElementById("cardio-log-list");
    if (weekCardio.length === 0) {
      cardioListEl.innerHTML = `<div class="empty-note">No cardio or walks logged for Week ${selectedProgramWeek} yet. You averaged 176 min/week in Weeks 1 & 2 — log your next walk above!</div>`;
    } else {
      cardioListEl.innerHTML = weekCardio
        .slice()
        .reverse()
        .map(
          (c) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:12px;background:var(--bg-subtle);flex-wrap:wrap;">
            <div>
              <strong>${escapeHtml(c.type)} • ${c.duration} min</strong>
              <span class="badge badge-neutral" style="margin-left:6px;font-size:0.7rem;">${escapeHtml(c.intensity || "Moderate")}</span>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">
                ${escapeHtml(c.date || "")}
                ${c.avgHr ? ` • Avg HR ${c.avgHr} bpm` : ""}
                ${c.calories ? ` • ${c.calories} kcal` : ""}
                ${c.distance ? ` • ${escapeHtml(c.distance)}` : ""}
                ${c.steps ? ` • ${escapeHtml(c.steps)} steps` : ""}
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" data-delete-cardio="${escapeHtml(c.id)}" title="Delete entry">✕</button>
          </div>
        `
        )
        .join("");
    }
  }

  // ============================================================================
  // REST TIMER
  // ============================================================================
  let timerSeconds = 90;
  let timerInterval = null;

  function updateTimerDisplay() {
    const mins = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
    const secs = String(timerSeconds % 60).padStart(2, "0");
    const el = document.getElementById("rest-timer-display");
    if (el) el.textContent = `${mins}:${secs}`;
    const btn = document.getElementById("timer-start-pause");
    if (btn) btn.textContent = timerInterval ? "Pause" : "Start";
  }

  function startRestTimer(sec) {
    if (typeof sec === "number") timerSeconds = sec;
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds -= 1;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        updateTimerDisplay();
        playGentleChime();
        showToast("Rest complete — ready for your next strong set!");
      }
    }, 1000);
    updateTimerDisplay();
  }

  function toggleRestTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      updateTimerDisplay();
    } else {
      if (timerSeconds <= 0) timerSeconds = 90;
      startRestTimer();
    }
  }

  // ============================================================================
  // RENDER: NUTRITION & LIVE TDEE CALCULATOR
  // ============================================================================
  function renderTDEECalculator() {
    const panel = document.getElementById("tdee-calc-panel");
    if (!panel) return;
    panel.classList.toggle("open", tdeePanelOpen);

    const p = state.profile;
    document.getElementById("tdee-goal").value = p.goalMode || "Recomp";
    document.getElementById("tdee-activity").value = p.activityLevel || "Moderate";
    const protEl = document.getElementById("tdee-prot-mult");
    if (document.activeElement !== protEl) protEl.value = p.proteinPerLb ?? 0.85;
    const htEl = document.getElementById("tdee-height");
    if (document.activeElement !== htEl) htEl.value = p.heightIn ?? 65;

    const calc = calcTDEE();
    document.getElementById("tdee-bmi-badge").textContent =
      `BMI ${calc.bmi} · ${calc.wtLb.toFixed(1)} lb`;

    document.getElementById("tdee-results-grid").innerHTML = `
      <div class="stat-mini">
        <span>TDEE / BMR</span>
        <strong>${calc.tdee}</strong>
        <span style="font-size:0.7rem;text-transform:none;">BMR ${calc.bmr} kcal</span>
      </div>
      <div class="stat-mini" style="border-color:var(--sage-border);background:var(--sage-soft);">
        <span>Target Calories</span>
        <strong style="color:var(--sage);">${calc.targetCals}</strong>
        <span style="font-size:0.7rem;text-transform:none;">${escapeHtml(p.goalMode)}</span>
      </div>
      <div class="stat-mini">
        <span>Protein (${p.proteinPerLb} g/lb)</span>
        <strong>${calc.proteinG}g</strong>
        <span style="font-size:0.7rem;text-transform:none;">Muscle protection</span>
      </div>
      <div class="stat-mini">
        <span>Healthy Fats (25%)</span>
        <strong>${calc.fatG}g</strong>
        <span style="font-size:0.7rem;text-transform:none;">Hormone support</span>
      </div>
      <div class="stat-mini">
        <span>Carbs</span>
        <strong>${calc.carbsG}g</strong>
        <span style="font-size:0.7rem;text-transform:none;">Lift &amp; walk fuel</span>
      </div>
    `;
  }

  function renderNutrition() {
    renderTDEECalculator();

    const log = getDayLog();
    const p = state.profile;
    const bars = [
      { label: "Protein", val: log.protein, goal: p.proteinGoal, unit: "g", color: "var(--sage)" },
      { label: "Fiber", val: log.fiber, goal: p.fiberGoal, unit: "g", color: "var(--gold)" },
      { label: "Water", val: log.water, goal: p.waterGoal, unit: "oz", color: "var(--water)" }
    ];

    document.getElementById("nutrition-summary-bars").innerHTML = bars
      .map((b) => {
        const pct = Math.min(100, Math.round((b.val / Math.max(1, b.goal)) * 100));
        return `
          <div>
            <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:6px;">
              <strong>${b.label}</strong>
              <span><strong>${b.val}${b.unit}</strong> <span style="color:var(--text-muted);">/ ${b.goal}${b.unit} (${pct}%)</span></span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%;background:${b.color};"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // Logged meals list
    document.getElementById("logged-meals-count").textContent =
      `${log.meals.length} ${log.meals.length === 1 ? "item" : "items"}`;
    const logContainer = document.getElementById("today-meal-log-list");
    if (log.meals.length === 0) {
      logContainer.innerHTML = `<div class="empty-note">Nothing logged yet today — tap any meal below or use Quick Log to track protein, fiber, and hydration.</div>`;
    } else {
      logContainer.innerHTML = `<div class="stack" style="gap:8px;">${log.meals
        .map(
          (m, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:12px;background:var(--bg-subtle);">
            <div>
              <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(m.name)}</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">
                ${m.protein}g protein • ${m.fiber}g fiber${m.calories ? ` • ${m.calories} kcal` : ""} • ${escapeHtml(m.time || "")}
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" data-remove-meal="${idx}" title="Remove item">✕</button>
          </div>
        `
        )
        .join("")}</div>`;
    }

    document.querySelectorAll("[data-meal-cat]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mealCat === activeMealCategory);
    });
    const gentleBtn = document.getElementById("toggle-gentle-meals");
    if (gentleBtn) gentleBtn.classList.toggle("gentle-active", gentleMealsOnly);

    const filtered = DATA.meals.filter((m) => {
      const catOk = activeMealCategory === "All" || m.category === activeMealCategory;
      const gentleOk = !gentleMealsOnly || m.gentle;
      return catOk && gentleOk;
    });

    document.getElementById("meal-library-grid").innerHTML = filtered
      .map(
        (m) => `
        <div class="meal-card">
          <div>
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;margin-bottom:6px;">
              <span class="badge badge-neutral">${escapeHtml(m.category)} • ${escapeHtml(m.prepTime)}</span>
              ${m.gentle ? '<span class="badge badge-clay">Shot-Day Friendly</span>' : ""}
            </div>
            <h3 style="font-size:1.06rem;margin-bottom:8px;">${escapeHtml(m.name)}</h3>
            <div class="meal-macros" style="margin-bottom:10px;">
              <span class="macro-chip macro-p">${m.protein}g Protein</span>
              <span class="macro-chip macro-f">${m.fiber}g Fiber</span>
              <span class="macro-chip macro-c">~${m.calories} kcal</span>
            </div>
            <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:8px;">${escapeHtml(m.ingredients)}</p>
            <p style="font-size:0.8rem;color:var(--sage);">✦ ${escapeHtml(m.tip)}</p>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border);">
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${m.tags.map((t) => `<span style="font-size:0.72rem;color:var(--text-faint);">#${escapeHtml(t)}</span>`).join(" ")}
            </div>
            <button class="btn btn-primary btn-sm" data-log-meal="${m.id}">+ Log Meal</button>
          </div>
        </div>
      `
      )
      .join("");
  }

  // ============================================================================
  // RENDER: HEALTH, TIRZEPATIDE & WEIGHT CHART
  // ============================================================================
  function renderWeightChart() {
    const container = document.getElementById("weight-chart-container");
    const entries = state.weightLog || [];
    if (entries.length === 0) {
      container.innerHTML = `<div class="empty-note">Log your first weigh-in to see your trend line.</div>`;
      return;
    }

    const W = 480;
    const H = 200;
    const padL = 48;
    const padR = 24;
    const padT = 26;
    const padB = 32;
    const plotL = padL + 18;
    const plotR = W - padR - 10;

    const weights = entries.map((e) => e.weight);
    const goal = Number(state.profile.goalWeight || 142);
    const minW = Math.floor(Math.min(...weights, goal) - 2);
    const maxW = Math.ceil(Math.max(...weights) + 2);
    const span = Math.max(4, maxW - minW);

    const xAt = (i) =>
      entries.length === 1
        ? (plotL + plotR) / 2
        : plotL + (i / (entries.length - 1)) * (plotR - plotL);
    const yAt = (w) => padT + ((maxW - w) / span) * (H - padT - padB);

    const pts = entries.map((e, i) => ({ x: xAt(i), y: yAt(e.weight), ...e }));
    const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${H - padB} L ${pts[0].x.toFixed(1)} ${H - padB} Z`
        : "";

    const goalY = yAt(goal);

    const gridLines = [0, 0.33, 0.66, 1].map((t) => {
      const val = maxW - t * span;
      const y = yAt(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-faint)">${val.toFixed(0)}</text>
      `;
    });

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight progress trend chart">
        <defs>
          <linearGradient id="wtGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--sage)" stop-opacity="0.24" />
            <stop offset="100%" stop-color="var(--sage)" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridLines.join("")}
        ${
          goal >= minW && goal <= maxW
            ? `<line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${W - padR}" y2="${goalY.toFixed(1)}" stroke="var(--gold)" stroke-width="1.3" stroke-dasharray="5 4" />
               <text x="${W - padR}" y="${(goalY - 5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="var(--gold)">Goal ${goal} lb</text>`
            : ""
        }
        ${areaPath ? `<path d="${areaPath}" fill="url(#wtGrad)" />` : ""}
        ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="var(--sage)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />` : ""}
        ${pts
          .map(
            (p) => `
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="var(--surface)" stroke="var(--sage)" stroke-width="2.5">
              <title>${formatShortDate(p.date)}: ${p.weight} lb ${p.note ? "— " + p.note : ""}</title>
            </circle>
            <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text)">${p.weight.toFixed(1)}</text>
            <text x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${formatShortDate(p.date)}</text>
          `
          )
          .join("")}
      </svg>
    `;
  }

  function renderHealth() {
    const log = getDayLog();
    const latestW = getLatestWeight();
    const totalLost =
      Number(state.profile.priorWeightLoss || 40) +
      Math.max(0, Number(state.profile.startWeightOnTirz || 162) - latestW);

    document.getElementById("total-lost-badge").textContent = `${totalLost.toFixed(1)} lbs total lost`;
    document.getElementById("health-dose-badge").textContent =
      `${state.profile.tirzepatideDose} • Week ${getTirzepatideWeek()}`;

    const shotSelect = document.getElementById("shot-day-select");
    shotSelect.value = String(state.profile.shotDay ?? 0);
    const doseInput = document.getElementById("dose-input");
    if (document.activeElement !== doseInput) {
      doseInput.value = state.profile.tirzepatideDose || "2.5 mg";
    }

    const recIdx = state.profile.nextInjectionSiteIndex % DATA.injectionSites.length;
    document.getElementById("injection-sites-grid").innerHTML = DATA.injectionSites
      .map(
        (site, idx) => `
        <button class="site-card ${idx === recIdx ? "recommended" : ""}" data-select-site="${idx}">
          <strong>${idx === recIdx ? "★ " : ""}${escapeHtml(site.label)}</strong>
          <span>${escapeHtml(site.note)}</span>
        </button>
      `
      )
      .join("");

    const recentShots = [...(state.shotLog || [])].reverse().slice(0, 5);
    document.getElementById("shot-history-list").innerHTML = recentShots.length
      ? recentShots
          .map(
            (s) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:10px;background:var(--bg-subtle);font-size:0.82rem;">
            <span><strong>Week ${s.week}</strong> • ${formatShortDate(s.date)}</span>
            <span style="color:var(--text-muted);">${escapeHtml(s.dose)} • ${escapeHtml(s.site)}</span>
          </div>
        `
          )
          .join("")
      : `<div class="empty-note">No shots logged yet.</div>`;

    renderWeightChart();

    // Garmin Watch Sync Vitals Grid
    const lastBadge = document.getElementById("garmin-last-sync-badge");
    if (lastBadge) {
      lastBadge.textContent = log.garminSyncedAt ? `Synced ${log.garminSyncedAt}` : "Not synced yet";
      lastBadge.className = log.garminSyncedAt ? "badge badge-sage" : "badge badge-neutral";
    }
    const vitalsGrid = document.getElementById("garmin-vitals-grid");
    if (vitalsGrid) {
      const todayWalk = (state.cardioLog || []).find((c) => c.id === `garmin-${todayISO()}`);
      vitalsGrid.innerHTML = `
        <div class="stat-mini">
          <span>Today's Steps</span>
          <strong>${(log.steps || 0).toLocaleString()}</strong>
        </div>
        <div class="stat-mini">
          <span>Calories Burned</span>
          <strong>${log.caloriesBurned ? `${log.caloriesBurned.toLocaleString()} kcal` : "—"}</strong>
        </div>
        <div class="stat-mini">
          <span>Resting HR</span>
          <strong>${log.restingHr ? `${log.restingHr} bpm` : "—"}</strong>
        </div>
        <div class="stat-mini">
          <span>Last Night Sleep</span>
          <strong>${log.sleepHours ? `${log.sleepHours} hrs` : "—"}</strong>
        </div>
        ${
          todayWalk
            ? `<div class="stat-mini">
                 <span>Synced Walk</span>
                 <strong>${todayWalk.duration} min</strong>
               </div>`
            : ""
        }
      `;
    }

    const metrics = [
      { key: "energy", label: "Daily Energy" },
      { key: "appetite", label: "Appetite Comfort (No Nausea)" },
      { key: "digestion", label: "Digestion & Regularity" },
      { key: "sleep", label: "Sleep Quality (Progesterone)" },
      { key: "mood", label: "Mood & Daily Calm" },
      { key: "hotFlashes", label: "Temp Comfort (Low Flashes)" }
    ];

    document.getElementById("symptom-checkin-grid").innerHTML = metrics
      .map((m) => {
        const val = log.symptoms[m.key] ?? 4;
        return `
          <div class="rating-row">
            <label>
              <span>${m.label}</span>
              <span style="color:var(--sage);">${val} / 5</span>
            </label>
            <div class="rating-dots">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) =>
                    `<button class="rating-dot ${val === n ? "selected" : ""}" data-symptom="${m.key}:${n}">${n}</button>`
                )
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");

    document.getElementById("clinical-notes-grid").innerHTML = DATA.clinicalNotes
      .map(
        (c) => `
        <div class="card">
          <h3 style="font-size:1.05rem;color:var(--sage);margin-bottom:8px;">${escapeHtml(c.title)}</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);">${escapeHtml(c.body)}</p>
        </div>
      `
      )
      .join("");
  }

  // ============================================================================
  // RENDER: MINDSET & CALM VIEW
  // ============================================================================
  function renderMindset() {
    const log = getDayLog();

    document.getElementById("nsv-count-badge").textContent = `${state.nsvs.length} wins`;
    document.getElementById("nsv-list").innerHTML = state.nsvs
      .slice()
      .reverse()
      .map(
        (item) => `
        <div class="nsv-item">
          <div class="nsv-item-head">
            <strong>${escapeHtml(item.category || "Win")}</strong>
            <span>${escapeHtml(item.date)}</span>
          </div>
          <div style="font-size:0.9rem;">${escapeHtml(item.text)}</div>
        </div>
      `
      )
      .join("");

    const sleepDoneCount = DATA.sleepRituals.filter((r) => log.sleepDone[r.id]).length;
    document.getElementById("sleep-count-badge").textContent =
      `${sleepDoneCount} / ${DATA.sleepRituals.length}`;

    document.getElementById("sleep-rituals-list").innerHTML = DATA.sleepRituals
      .map((r) => {
        const done = !!log.sleepDone[r.id];
        return `
          <div class="check-row ${done ? "done" : ""}" data-toggle-sleep="${r.id}" role="checkbox" aria-checked="${done}" tabindex="0">
            <div class="check-box">${done ? "✓" : ""}</div>
            <div class="check-content">
              <div class="check-title">${escapeHtml(r.label)}</div>
            </div>
          </div>
        `;
      })
      .join("");

    const entries = Object.entries(state.dailyLogs)
      .filter(([, d]) => d.journal && d.journal.trim().length > 0)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 7);

    document.getElementById("journal-history-list").innerHTML = entries.length
      ? entries
          .map(
            ([dateKey, d]) => `
            <div class="card-subtle">
              <div style="font-size:0.75rem;font-weight:700;color:var(--sage);margin-bottom:4px;">${formatShortDate(dateKey)}</div>
              <div style="font-size:0.88rem;white-space:pre-wrap;">${escapeHtml(d.journal)}</div>
            </div>
          `
          )
          .join("")
      : `<div class="empty-note">Your reflections from Today's Page appear here as a peaceful record of your journey.</div>`;

    document.getElementById("mindset-cards-grid").innerHTML = DATA.mindsetCards
      .map(
        (m) => `
        <div class="card">
          <div class="page-kicker" style="margin-bottom:4px;">${escapeHtml(m.chapter)}</div>
          <h3 style="font-size:1.08rem;margin-bottom:8px;">${escapeHtml(m.title)}</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);">${escapeHtml(m.text)}</p>
        </div>
      `
      )
      .join("");
  }

  // ============================================================================
  // BREATHING PACER (4-7-8)
  // ============================================================================
  let breathRunning = false;
  let breathTimeout = null;
  let breathTickInterval = null;

  const breathPhases = [
    { name: "Inhale", cls: "inhale", sec: 4, hint: "Breathe in gently through your nose..." },
    { name: "Hold", cls: "hold", sec: 7, hint: "Rest softly at the top, relax your jaw and shoulders..." },
    { name: "Exhale", cls: "exhale", sec: 8, hint: "Long, slow sigh out — release the school day..." }
  ];

  function stopBreathing() {
    breathRunning = false;
    clearTimeout(breathTimeout);
    clearInterval(breathTickInterval);
    const orb = document.getElementById("breath-orb");
    if (orb) orb.className = "breath-orb";
    const ph = document.getElementById("breath-phase");
    const ct = document.getElementById("breath-count");
    const btn = document.getElementById("breath-toggle-btn");
    if (ph) ph.textContent = "Ready";
    if (ct) ct.textContent = "4 · 7 · 8";
    if (btn) btn.textContent = "Begin Breathing";
  }

  function runBreathPhase(idx) {
    if (!breathRunning) return;
    const p = breathPhases[idx % breathPhases.length];
    const orb = document.getElementById("breath-orb");
    const ph = document.getElementById("breath-phase");
    const ct = document.getElementById("breath-count");
    const hint = document.getElementById("breath-instruction");

    if (orb) orb.className = `breath-orb ${p.cls}`;
    if (ph) ph.textContent = p.name;
    if (hint) hint.textContent = p.hint;

    let rem = p.sec;
    if (ct) ct.textContent = `${rem}s`;
    clearInterval(breathTickInterval);
    breathTickInterval = setInterval(() => {
      rem -= 1;
      if (rem > 0 && ct) ct.textContent = `${rem}s`;
    }, 1000);

    breathTimeout = setTimeout(() => {
      runBreathPhase(idx + 1);
    }, p.sec * 1000);
  }

  function toggleBreathing() {
    if (breathRunning) {
      stopBreathing();
    } else {
      breathRunning = true;
      document.getElementById("breath-toggle-btn").textContent = "Pause";
      runBreathPhase(0);
    }
  }

  // ============================================================================
  // MASTER RENDER
  // ============================================================================
  function renderAll() {
    applyTheme();
    renderToday();
    renderWorkouts();
    renderNutrition();
    renderHealth();
    renderMindset();
    updateTimerDisplay();
  }

  // ============================================================================
  // EVENT DELEGATION & INTERACTIONS
  // ============================================================================
  document.addEventListener("click", (e) => {
    // Nav switches
    const navBtn = e.target.closest("[data-view]");
    if (navBtn) {
      switchView(navBtn.dataset.view);
      return;
    }

    const gotoBtn = e.target.closest("[data-goto]");
    if (gotoBtn) {
      switchView(gotoBtn.dataset.goto);
      return;
    }

    // Quick-add macros/hydration/steps
    const quickBtn = e.target.closest("[data-quick]");
    if (quickBtn) {
      const [key, rawAmt] = quickBtn.dataset.quick.split(":");
      const amt = Number(rawAmt);
      const log = getDayLog();
      log[key] = Math.max(0, (log[key] || 0) + amt);
      saveState();
      renderAll();
      const unit = key === "water" ? "oz" : key === "steps" ? " steps" : "g";
      showToast(`Added +${amt}${unit} ${key}`);
      return;
    }

    // Toggle med checkbox
    const medRow = e.target.closest("[data-toggle-med]");
    if (medRow) {
      const id = medRow.dataset.toggleMed;
      const log = getDayLog();
      log.medsDone[id] = !log.medsDone[id];
      saveState();
      renderAll();
      return;
    }

    // Toggle sleep ritual
    const sleepRow = e.target.closest("[data-toggle-sleep]");
    if (sleepRow) {
      const id = sleepRow.dataset.toggleSleep;
      const log = getDayLog();
      log.sleepDone[id] = !log.sleepDone[id];
      saveState();
      renderAll();
      return;
    }

    // Select 8-week program week
    const weekBtn = e.target.closest("[data-select-week]");
    if (weekBtn) {
      selectedProgramWeek = Number(weekBtn.dataset.selectWeek);
      state.profile.currentProgramWeek = selectedProgramWeek;
      saveState();
      renderAll();
      return;
    }

    // Select workout day
    const dayPill = e.target.closest("[data-select-day]");
    if (dayPill) {
      selectedWorkoutDay = Number(dayPill.dataset.selectDay);
      renderWorkouts();
      return;
    }

    // Quick-Fill & Complete Sets on an exercise
    const quickFillBtn = e.target.closest("[data-quick-fill]");
    if (quickFillBtn) {
      const exId = quickFillBtn.dataset.quickFill;
      const wk = DATA.workouts[selectedWorkoutDay];
      const ex = wk.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const entry = getExerciseLog(selectedProgramWeek, ex);
      entry.reps = entry.reps.map((r) => (r === "" || Number(r) === 0 ? ex.defaultReps : r));
      entry.status = "Completed";
      if (!entry.rpe && ex.targetRpe.includes("7")) entry.rpe = "7";
      else if (!entry.rpe && ex.targetRpe.includes("8")) entry.rpe = "8";
      saveState();
      renderAll();
      const restSec = Number(quickFillBtn.dataset.rest || 0);
      if (restSec > 0) startRestTimer(restSec);
      const { volume } = calcExerciseStats(entry);
      showToast(`${ex.name} marked Completed!${volume > 0 ? ` (+${volume.toLocaleString()} lb vol)` : ""}`);
      return;
    }

    // Delete Cardio entry
    const delCardioBtn = e.target.closest("[data-delete-cardio]");
    if (delCardioBtn) {
      const cid = delCardioBtn.dataset.deleteCardio;
      state.cardioLog = (state.cardioLog || []).filter((c) => c.id !== cid);
      saveState();
      renderAll();
      showToast("Removed cardio entry");
      return;
    }

    // Start rest timer from exercise
    const restBtn = e.target.closest("[data-start-rest]");
    if (restBtn) {
      startRestTimer(Number(restBtn.dataset.startRest));
      return;
    }

    // Timer presets
    const presetBtn = e.target.closest("[data-timer]");
    if (presetBtn) {
      startRestTimer(Number(presetBtn.dataset.timer));
      return;
    }

    if (e.target.id === "complete-gentle-btn") {
      showToast("Gentle movement honored! Recovery builds strength too.");
      return;
    }

    // Meal category filter
    const mealCatBtn = e.target.closest("[data-meal-cat]");
    if (mealCatBtn) {
      activeMealCategory = mealCatBtn.dataset.mealCat;
      renderNutrition();
      return;
    }

    // Log curated meal
    const logMealBtn = e.target.closest("[data-log-meal]");
    if (logMealBtn) {
      const meal = DATA.meals.find((m) => m.id === logMealBtn.dataset.logMeal);
      if (!meal) return;
      const log = getDayLog();
      log.protein += meal.protein;
      log.fiber += meal.fiber;
      log.meals.push({
        name: meal.name,
        protein: meal.protein,
        fiber: meal.fiber,
        calories: meal.calories,
        time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      });
      saveState();
      renderAll();
      showToast(`Logged ${meal.name} (+${meal.protein}g protein)`);
      return;
    }

    // Remove logged meal
    const removeMealBtn = e.target.closest("[data-remove-meal]");
    if (removeMealBtn) {
      const idx = Number(removeMealBtn.dataset.removeMeal);
      const log = getDayLog();
      const removed = log.meals.splice(idx, 1)[0];
      if (removed) {
        log.protein = Math.max(0, log.protein - (removed.protein || 0));
        log.fiber = Math.max(0, log.fiber - (removed.fiber || 0));
      }
      saveState();
      renderAll();
      showToast("Removed from today's log");
      return;
    }

    // Select injection site
    const siteBtn = e.target.closest("[data-select-site]");
    if (siteBtn) {
      state.profile.nextInjectionSiteIndex = Number(siteBtn.dataset.selectSite);
      saveState();
      renderAll();
      showToast("Updated next injection site");
      return;
    }

    // Symptom rating
    const symBtn = e.target.closest("[data-symptom]");
    if (symBtn) {
      const [key, val] = symBtn.dataset.symptom.split(":");
      const log = getDayLog();
      log.symptoms[key] = Number(val);
      saveState();
      renderHealth();
      return;
    }
  });

  // Delegated Change Listeners for Workout Weight, Reps, RPE, Status
  document.addEventListener("change", (e) => {
    const wk = DATA.workouts[selectedWorkoutDay];
    if (!wk) return;

    if (e.target.matches("[data-wk-weight]")) {
      const exId = e.target.dataset.wkWeight;
      const ex = wk.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const entry = getExerciseLog(selectedProgramWeek, ex);
      entry.weight = Math.max(0, parseFloat(e.target.value) || 0);
      saveState();
      renderAll();
      return;
    }

    if (e.target.matches("[data-rep-input]")) {
      const [exId, idxStr] = e.target.dataset.repInput.split(":");
      const idx = Number(idxStr);
      const ex = wk.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const entry = getExerciseLog(selectedProgramWeek, ex);
      const val = e.target.value === "" ? "" : Math.max(0, parseInt(e.target.value, 10) || 0);
      entry.reps[idx] = val;
      // Auto-mark Completed if all sets have reps logged
      if (entry.reps.every((r) => Number(r) > 0)) {
        entry.status = "Completed";
      }
      saveState();
      renderAll();
      const restSec = Number(e.target.dataset.rest || 0);
      if (Number(val) > 0 && restSec > 0) startRestTimer(restSec);
      return;
    }

    if (e.target.matches("[data-wk-rpe]")) {
      const exId = e.target.dataset.wkRpe;
      const ex = wk.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const entry = getExerciseLog(selectedProgramWeek, ex);
      entry.rpe = e.target.value;
      saveState();
      renderWorkouts();
      return;
    }

    if (e.target.matches("[data-wk-status]")) {
      const exId = e.target.dataset.wkStatus;
      const ex = wk.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const entry = getExerciseLog(selectedProgramWeek, ex);
      entry.status = e.target.value;
      saveState();
      renderAll();
      return;
    }
  });

  // Direct Button Listeners
  document.getElementById("theme-toggle-desktop").addEventListener("click", toggleTheme);
  document.getElementById("theme-toggle-mobile").addEventListener("click", toggleTheme);

  document.getElementById("toggle-rpe-guide").addEventListener("click", () => {
    rpeGuideOpen = !rpeGuideOpen;
    renderWorkouts();
  });

  document.getElementById("toggle-8wk-overview").addEventListener("click", () => {
    overview8WkOpen = !overview8WkOpen;
    renderWorkouts();
  });

  document.getElementById("toggle-gentle-swap").addEventListener("click", () => {
    const log = getDayLog();
    log.gentleSwap = !log.gentleSwap;
    saveState();
    renderWorkouts();
    showToast(
      log.gentleSwap
        ? "Switched to Shot-Day Gentle Movement"
        : "Back to your 8-Week Strength & Hypertrophy session"
    );
  });

  // Add Cardio Log Entry
  document.getElementById("add-cardio-btn").addEventListener("click", () => {
    const type = document.getElementById("cardio-type").value;
    const mins = parseInt(document.getElementById("cardio-min").value, 10);
    const intensity = document.getElementById("cardio-intensity").value;
    const hr = parseInt(document.getElementById("cardio-hr").value, 10) || "";
    const cals = parseInt(document.getElementById("cardio-cals").value, 10) || "";

    if (!mins || mins <= 0) {
      showToast("Enter duration in minutes");
      return;
    }
    state.cardioLog.push({
      id: `c-${Date.now()}`,
      week: selectedProgramWeek,
      date: formatShortDate(todayISO()),
      type,
      duration: mins,
      intensity,
      avgHr: hr,
      calories: cals,
      distance: "",
      steps: ""
    });
    document.getElementById("cardio-min").value = "";
    document.getElementById("cardio-hr").value = "";
    document.getElementById("cardio-cals").value = "";
    saveState();
    renderAll();
    showToast(`Logged ${mins} min ${type} in Week ${selectedProgramWeek}!`);
  });

  // TDEE Calculator Interactions
  document.getElementById("toggle-tdee-panel").addEventListener("click", () => {
    tdeePanelOpen = !tdeePanelOpen;
    renderTDEECalculator();
  });

  ["tdee-goal", "tdee-activity", "tdee-prot-mult", "tdee-height"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => {
      state.profile.goalMode = document.getElementById("tdee-goal").value;
      state.profile.activityLevel = document.getElementById("tdee-activity").value;
      state.profile.proteinPerLb = parseFloat(document.getElementById("tdee-prot-mult").value) || 0.85;
      state.profile.heightIn = parseFloat(document.getElementById("tdee-height").value) || 65;
      saveState();
      renderTDEECalculator();
    });
  });

  document.getElementById("apply-tdee-btn").addEventListener("click", () => {
    const calc = calcTDEE();
    state.profile.proteinGoal = calc.proteinG;
    state.profile.calorieTarget = calc.targetCals;
    saveState();
    renderAll();
    showToast(`Updated daily protein goal to ${calc.proteinG}g (${calc.targetCals} kcal target)!`);
  });

  document.getElementById("timer-start-pause").addEventListener("click", toggleRestTimer);
  document.getElementById("timer-reset").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = 90;
    updateTimerDisplay();
  });

  document.getElementById("toggle-gentle-meals").addEventListener("click", () => {
    gentleMealsOnly = !gentleMealsOnly;
    renderNutrition();
  });

  document.getElementById("reset-today-macros").addEventListener("click", () => {
    const log = getDayLog();
    log.protein = 0;
    log.fiber = 0;
    log.water = 0;
    log.meals = [];
    saveState();
    renderAll();
    showToast("Reset today's nutrition totals");
  });

  // Journal Auto-Save
  document.getElementById("today-journal-input").addEventListener("input", (e) => {
    const log = getDayLog();
    log.journal = e.target.value;
    saveState();
    document.getElementById("today-journal-status").textContent = "Saved just now ✓";
  });

  document.getElementById("save-today-nsv-btn").addEventListener("click", () => {
    const txt = document.getElementById("today-journal-input").value.trim();
    if (!txt) {
      showToast("Write a quick note above first!");
      return;
    }
    state.nsvs.push({
      id: `nsv-${Date.now()}`,
      date: formatShortDate(todayISO()),
      category: "Daily Win",
      text: txt
    });
    saveState();
    renderMindset();
    showToast("Added to your Shelf of Wins!");
  });

  // Shot Day & Dose Inputs
  document.getElementById("shot-day-select").addEventListener("change", (e) => {
    state.profile.shotDay = Number(e.target.value);
    saveState();
    renderAll();
    showToast("Updated weekly shot day");
  });

  document.getElementById("dose-input").addEventListener("change", (e) => {
    state.profile.tirzepatideDose = e.target.value.trim() || "2.5 mg";
    saveState();
    renderHealth();
    showToast("Updated current dose");
  });

  document.getElementById("log-shot-btn").addEventListener("click", () => {
    const idx = state.profile.nextInjectionSiteIndex % DATA.injectionSites.length;
    const site = DATA.injectionSites[idx];
    const nextWeek = (state.shotLog.length ? state.shotLog[state.shotLog.length - 1].week : 0) + 1;

    state.shotLog.push({
      date: todayISO(),
      dose: state.profile.tirzepatideDose || "2.5 mg",
      site: site.label,
      week: nextWeek
    });
    state.profile.nextInjectionSiteIndex = (idx + 1) % DATA.injectionSites.length;
    saveState();
    renderAll();
    const nextSite = DATA.injectionSites[state.profile.nextInjectionSiteIndex];
    showToast(`Logged Week ${nextWeek} shot (${site.label}). Next up: ${nextSite.label}!`);
  });

  // Add Weight Entry
  document.getElementById("add-weight-btn").addEventListener("click", () => {
    const wEl = document.getElementById("weight-log-input");
    const nEl = document.getElementById("weight-note-input");
    const val = parseFloat(wEl.value);
    if (isNaN(val) || val < 70 || val > 400) {
      showToast("Please enter a valid weight in lbs");
      return;
    }
    const today = todayISO();
    const existingIdx = state.weightLog.findIndex((x) => x.date === today);
    const entry = { date: today, weight: Math.round(val * 10) / 10, note: nEl.value.trim() };
    if (existingIdx >= 0) {
      state.weightLog[existingIdx] = entry;
    } else {
      state.weightLog.push(entry);
    }
    state.profile.currentWeight = entry.weight;
    wEl.value = "";
    nEl.value = "";
    saveState();
    renderAll();
    showToast(`Logged ${entry.weight.toFixed(1)} lbs — keep focusing on the trend!`);
  });

  // Add NSV
  document.getElementById("add-nsv-btn").addEventListener("click", () => {
    const inp = document.getElementById("nsv-input");
    const text = inp.value.trim();
    if (!text) return;
    state.nsvs.push({
      id: `nsv-${Date.now()}`,
      date: formatShortDate(todayISO()),
      category: "Non-Scale Victory",
      text
    });
    inp.value = "";
    saveState();
    renderMindset();
    showToast("Celebrated & saved to your Shelf of Wins!");
  });

  // Breathing Pacer
  document.getElementById("breath-toggle-btn").addEventListener("click", toggleBreathing);
  document.getElementById("breath-reset-btn").addEventListener("click", stopBreathing);

  // ============================================================================
  // MODALS: SETTINGS & CUSTOM MEAL
  // ============================================================================
  const settingsModal = document.getElementById("settings-modal");
  function openSettings() {
    const p = state.profile;
    document.getElementById("set-name").value = p.name === "Best Version of Me" ? "" : p.name;
    document.getElementById("set-goal-weight").value = p.goalWeight;
    document.getElementById("set-protein").value = p.proteinGoal;
    document.getElementById("set-fiber").value = p.fiberGoal;
    document.getElementById("set-water").value = p.waterGoal;
    document.getElementById("set-steps").value = p.stepsGoal;
    document.getElementById("set-tirz-start").value = p.tirzepatideStartDate || "";
    settingsModal.classList.add("open");
  }

  document.getElementById("open-settings-desktop").addEventListener("click", openSettings);
  document.getElementById("open-settings-mobile").addEventListener("click", openSettings);
  document.getElementById("close-settings-btn").addEventListener("click", () => {
    settingsModal.classList.remove("open");
  });

  document.getElementById("save-settings-btn").addEventListener("click", () => {
    const p = state.profile;
    p.name = document.getElementById("set-name").value.trim() || "Best Version of Me";
    p.goalWeight = parseFloat(document.getElementById("set-goal-weight").value) || 142;
    p.proteinGoal = parseInt(document.getElementById("set-protein").value, 10) || 134;
    p.fiberGoal = parseInt(document.getElementById("set-fiber").value, 10) || 28;
    p.waterGoal = parseInt(document.getElementById("set-water").value, 10) || 90;
    p.stepsGoal = parseInt(document.getElementById("set-steps").value, 10) || 8500;
    const startVal = document.getElementById("set-tirz-start").value;
    if (startVal) p.tirzepatideStartDate = startVal;
    saveState();
    settingsModal.classList.remove("open");
    renderAll();
    showToast("Personal goals updated!");
  });

  // Export / Import JSON Backup
  document.getElementById("export-data-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chapter48-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded!");
  });

  document.getElementById("import-data-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        if (!imported.profile) throw new Error("Invalid format");
        state = { ...buildDefaultState(), ...imported };
        saveState();
        settingsModal.classList.remove("open");
        renderAll();
        showToast("Backup restored successfully!");
      } catch {
        showToast("Could not read backup file");
      }
    };
    reader.readAsText(file);
  });

  // Custom Meal Modal
  const customMealModal = document.getElementById("custom-meal-modal");
  document.getElementById("open-custom-meal-btn").addEventListener("click", () => {
    customMealModal.classList.add("open");
  });
  document.getElementById("close-custom-meal-btn").addEventListener("click", () => {
    customMealModal.classList.remove("open");
  });
  document.getElementById("save-custom-meal-btn").addEventListener("click", () => {
    const name = document.getElementById("cm-name").value.trim();
    const protein = parseInt(document.getElementById("cm-protein").value, 10) || 0;
    const fiber = parseInt(document.getElementById("cm-fiber").value, 10) || 0;
    const calories = parseInt(document.getElementById("cm-cals").value, 10) || 0;
    if (!name) {
      showToast("Enter a meal or food name");
      return;
    }
    const log = getDayLog();
    log.protein += protein;
    log.fiber += fiber;
    log.meals.push({
      name,
      protein,
      fiber,
      calories,
      time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    });
    document.getElementById("cm-name").value = "";
    document.getElementById("cm-protein").value = "";
    document.getElementById("cm-fiber").value = "";
    document.getElementById("cm-cals").value = "";
    saveState();
    customMealModal.classList.remove("open");
    renderAll();
    showToast(`Logged ${name}!`);
  });

  [settingsModal, customMealModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });
  });

  // ============================================================================
  // GARMIN / APPLE HEALTH SHORTCUT SYNC PARSER (100% PRIVATE CLIENT-SIDE)
  // ============================================================================
  function parseNumericValue(raw) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).replace(/,/g, "");
    const match = cleaned.match(/-?\d+(\.\d+)?/);
    if (!match) return null;
    const num = parseFloat(match[0]);
    return Number.isFinite(num) ? num : null;
  }

  function applyGarminSyncPayload(rawText) {
    if (!rawText || typeof rawText !== "string") return { ok: false, reason: "empty" };
    const text = rawText.trim();
    if (!text) return { ok: false, reason: "empty" };

    // Flexible regex extractor: matches "steps=575", "steps = 575", "sum: steps = 575 Garmin: steps = 575", URL hashes, etc.
    const extractField = (pattern) => {
      const m = text.match(pattern);
      return m ? parseNumericValue(m[1]) : null;
    };

    let steps = extractField(/steps?\s*[:=]\s*([\d,]+(?:\.\d+)?)/i);
    const rhr = extractField(/(?:rhr|resting[\s_-]*hr|resting[\s_-]*heart[\s_-]*rate)\s*[:=]\s*([\d,]+(?:\.\d+)?)/i);

    // Flexible sleep parser: handles "7.5", "7:30", "7 hr 30 min", minutes (450), or Apple Shortcuts seconds (27000)
    let sleep = null;
    const sleepChunk = text.match(/sleep(?:[\s_-]*(?:hours?|hrs?))?\s*[:=]\s*([^\n&;]+)/i);
    if (sleepChunk) {
      const sv = sleepChunk[1].trim();
      const hm = sv.match(/^(\d{1,2})\s*:\s*(\d{2})/);
      const hWords = sv.match(/^(\d{1,2})\s*(?:h|hr|hrs|hour|hours)\s*(\d{1,2})\s*(?:m|min|mins)/i);
      if (hm) {
        sleep = Math.round((parseInt(hm[1], 10) + parseInt(hm[2], 10) / 60) * 10) / 10;
      } else if (hWords) {
        sleep = Math.round((parseInt(hWords[1], 10) + parseInt(hWords[2], 10) / 60) * 10) / 10;
      } else {
        const rawSleep = parseNumericValue(sv);
        if (rawSleep !== null && rawSleep > 0) {
          if (rawSleep <= 24) sleep = Math.round(rawSleep * 10) / 10;
          else if (rawSleep <= 1440) sleep = Math.round((rawSleep / 60) * 10) / 10; // minutes -> hours
          else if (rawSleep <= 86400) sleep = Math.round((rawSleep / 3600) * 10) / 10; // seconds -> hours
        }
      }
    }

    const walk = extractField(/(?:walk|cardio|duration|minutes?)\s*[:=]\s*([\d,]+(?:\.\d+)?)/i);
    const avgHr = extractField(/(?:avg[\s_-]*hr|\bhr)\s*[:=]\s*([\d,]+(?:\.\d+)?)/i);
    const cals = extractField(/(?:active[\s_-]*(?:energy|calories)|calories[\s_-]*burned|burned|cals?|calories|kcal)\s*[:=]\s*([\d,]+(?:\.\d+)?)/i);
    const weight = extractField(/(?:weight)\s*[:=]\s*([\d,]+(?:\.\d+)?)/i);

    // Fallback: if no labeled fields matched, treat a standalone number as Steps
    if (steps === null && rhr === null && sleep === null && walk === null && cals === null && weight === null) {
      const num = parseNumericValue(text);
      if (num !== null && num > 0 && num <= 150000) {
        steps = num;
      }
    }

    const summary = [];
    const log = getDayLog();

    if (steps !== null && steps > 0) {
      log.steps = Math.round(steps);
      summary.push(`${log.steps.toLocaleString()} steps`);
    }
    if (cals !== null && cals > 0 && cals <= 10000) {
      log.caloriesBurned = Math.round(cals);
      summary.push(`${log.caloriesBurned.toLocaleString()} kcal burned`);
    }
    if (rhr !== null && rhr >= 30 && rhr <= 150) {
      log.restingHr = Math.round(rhr);
      summary.push(`RHR ${log.restingHr} bpm`);
    }
    if (sleep !== null && sleep > 0 && sleep <= 24) {
      log.sleepHours = sleep;
      summary.push(`${sleep}h sleep`);
    }
    if (walk !== null && walk > 0) {
      const mins = Math.round(walk);
      const id = `garmin-${todayISO()}`;
      const wkNum = Number(state.profile.currentProgramWeek || 3);
      const entry = {
        id,
        week: wkNum,
        date: `${formatShortDate(todayISO())} (Garmin)`,
        type: "Walking",
        duration: mins,
        intensity: avgHr && avgHr >= 115 ? "Moderate" : "Light",
        avgHr: avgHr ? Math.round(avgHr) : "",
        calories: cals ? Math.round(cals) : "",
        distance: "",
        steps: steps ? String(Math.round(steps)) : ""
      };
      const existingIdx = (state.cardioLog || []).findIndex((c) => c.id === id);
      if (existingIdx >= 0) state.cardioLog[existingIdx] = entry;
      else state.cardioLog.push(entry);
      summary.push(`${mins}m walk`);
    }
    if (weight !== null && weight >= 70 && weight <= 400) {
      const today = todayISO();
      const rounded = Math.round(weight * 10) / 10;
      const wIdx = state.weightLog.findIndex((x) => x.date === today);
      const wEntry = { date: today, weight: rounded, note: "Garmin / Apple Health sync" };
      if (wIdx >= 0) state.weightLog[wIdx] = wEntry;
      else state.weightLog.push(wEntry);
      state.profile.currentWeight = rounded;
      summary.push(`${rounded} lb`);
    }

    if (summary.length === 0) {
      return { ok: false, reason: "no_fields" };
    }

    log.garminSyncedAt = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    saveState();
    renderAll();
    return { ok: true, summary };
  }

  async function syncFromClipboard() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clip = await navigator.clipboard.readText();
        if (!clip || !clip.trim()) {
          showToast("Clipboard was empty — run your Sync Garmin shortcut first!");
          return;
        }
        const res = applyGarminSyncPayload(clip);
        if (res.ok) {
          showToast(`⌚ Garmin Synced: ${res.summary.join(" • ")}`);
          return;
        }
        showToast(`Clipboard had "${clip.trim().slice(0, 32)}" — no step number found`);
        return;
      }
    } catch {
      // Fallback below if iOS blocks programmatic clipboard read
    }
    switchView("health");
    const inp = document.getElementById("garmin-sync-input");
    if (inp) {
      inp.focus();
      showToast("Tap inside the box, tap Paste, then tap Import Sync!");
    }
  }

  function checkUrlHashSync() {
    if (location.hash && /garmin-sync/i.test(location.hash)) {
      const res = applyGarminSyncPayload(location.hash);
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch {
        // ignore
      }
      if (res.ok) {
        showToast(`⌚ Garmin Synced: ${res.summary.join(" • ")}`);
      }
    }
  }

  // Garmin Modal & Sync Button Listeners
  const garminModal = document.getElementById("garmin-modal");
  const openGarminModal = () => garminModal.classList.add("open");
  const closeGarminModal = () => garminModal.classList.remove("open");

  document.getElementById("open-garmin-modal-btn").addEventListener("click", openGarminModal);
  document.getElementById("open-garmin-modal-health-btn").addEventListener("click", openGarminModal);
  document.getElementById("close-garmin-modal-btn").addEventListener("click", closeGarminModal);
  document.getElementById("done-garmin-modal-btn").addEventListener("click", closeGarminModal);
  garminModal.addEventListener("click", (e) => {
    if (e.target === garminModal) closeGarminModal();
  });

  document.getElementById("today-garmin-paste-btn").addEventListener("click", syncFromClipboard);
  document.getElementById("garmin-clipboard-btn").addEventListener("click", syncFromClipboard);

  document.getElementById("garmin-apply-btn").addEventListener("click", () => {
    const inp = document.getElementById("garmin-sync-input");
    const raw = inp.value.trim();
    if (!raw) {
      showToast("Box is empty — paste your shortcut output first!");
      return;
    }
    const res = applyGarminSyncPayload(raw);
    if (res.ok) {
      inp.value = "";
      showToast(`⌚ Garmin Synced: ${res.summary.join(" • ")}`);
    } else {
      showToast(`No number found in "${raw.slice(0, 28)}" — try entering Steps below!`);
    }
  });

  // Quick-Enter Garmin Watch Boxes
  document.getElementById("gm-save-btn").addEventListener("click", () => {
    const s = document.getElementById("gm-steps").value.trim();
    const c = document.getElementById("gm-cals").value.trim();
    const r = document.getElementById("gm-rhr").value.trim();
    const sl = document.getElementById("gm-sleep").value.trim();
    const w = document.getElementById("gm-walk").value.trim();
    const parts = [];
    if (s) parts.push(`steps=${s}`);
    if (c) parts.push(`cals=${c}`);
    if (r) parts.push(`rhr=${r}`);
    if (sl) parts.push(`sleep=${sl}`);
    if (w) parts.push(`walk=${w}`);
    if (parts.length === 0) {
      showToast("Enter at least one Garmin number above!");
      return;
    }
    const res = applyGarminSyncPayload("garmin:" + parts.join("&"));
    if (res.ok) {
      ["gm-steps", "gm-cals", "gm-rhr", "gm-sleep", "gm-walk"].forEach((id) => {
        document.getElementById(id).value = "";
      });
      showToast(`⌚ Saved: ${res.summary.join(" • ")}`);
    }
  });

  document.getElementById("copy-garmin-template-btn").addEventListener("click", async () => {
    const inp = document.getElementById("garmin-template-text");
    try {
      await navigator.clipboard.writeText(inp.value);
      showToast("Copied Shortcut template!");
    } catch {
      inp.select();
      showToast("Tap Copy on the selected text!");
    }
  });

  document.getElementById("test-garmin-demo-btn").addEventListener("click", () => {
    const res = applyGarminSyncPayload("garmin:steps=8640&cals=465&rhr=61&sleep=7.6&walk=35&hr=106");
    closeGarminModal();
    if (res.ok) showToast(`⌚ Sample Garmin Sync: ${res.summary.join(" • ")}`);
  });

  // Boot
  renderAll();
  checkUrlHashSync();
  window.addEventListener("hashchange", checkUrlHashSync);

  // Register offline Service Worker for iPhone / Desktop PWA (auto-updates cleanly)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    });
  }
})();
