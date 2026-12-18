/* ==========================================================================
   HYPERFORM V2.0 — FULL FIXED GAME ENGINE (game.js)
   - Fixed: ReferenceError: worldNum is not defined
   - Fixed: ReferenceError: Cannot access 'started' before initialization
   - Includes: Pet Wardrobe, Star Core Boss, Crumble/Boost Pads,
               Particles/Trails, Speedrun Timer, and UID-Locked Dev Hook
   ========================================================================== */
(function () {
  "use strict";

  const DEV_UID = "gCATlfZnawNax8tF3iwfELNXoBO2";

  /* ------------------------------------------------------------------------
     1. TOP-LEVEL STATE (Declared first so Firebase callbacks never TDZ-crash)
     ------------------------------------------------------------------------ */
  let currentUser = null;
  let started = false;
  let won = false;
  let currentWorld = 1;
  let currentLevel = 1;
  let selectedCharacter = "stickman";
  let authMode = "login";
  let activePetId = 0;
  let hasChosenPet = false;
  let savedBonusPetId = null;
  let petPulseTimer = 0;
  let activePetMesh = null;
  let v2TrailTick = 0;
  let yaw = 0;
  let pitch = -0.18;

  let accountData = {
    name: "GUEST",
    world: 1,
    level: 1,
    completedMissions: 0,
    totalTime: 0,
    equippedPet: null,
    unlockedBonusPets: [],
  };

  let platforms = [];
  let v2CrumblePads = [];
  let v2BoostPads = [];
  let bossShockwaves = [];
  let goalOrb = null;
  let finalBoss = null;
  const spawnPoint = { x: 0, y: 3.2, z: 0 };
  const player = {
    x: 0, y: 3.2, z: 0,
    vx: 0, vy: 0, vz: 0,
    ground: false, coyoteTimer: 0, jumpsLeft: 2,
    height: 2.35, radius: 1.05, walkPhase: 0,
  };

  /* ------------------------------------------------------------------------
     2. FIREBASE CONFIGURATION
     ------------------------------------------------------------------------ */
  const firebaseConfig = {
    apiKey: "AIzaSyDIwzydAh8ufGF8M7Ij90UJrPOPikSyet4",
    authDomain: "pm-hyperform.firebaseapp.com",
    databaseURL: "https://pm-hyperform-default-rtdb.firebaseio.com",
    projectId: "pm-hyperform",
    storageBucket: "pm-hyperform.firebasestorage.app",
    messagingSenderId: "979986921637",
    appId: "1:979986921637:web:21388ce699c081b3bd754c",
    measurementId: "G-8NTTGEBRYK",
  };

  let auth = null;
  let rtdb = null;
  let firebaseConfigured = false;

  try {
    if (window.firebase && firebaseConfig.apiKey) {
      if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
      auth = firebase.auth();
      rtdb = firebase.database();
      firebaseConfigured = true;
    }
  } catch (err) {
    console.warn("Firebase initialization failed:", err);
  }

  const isAccountSignedIn = () => Boolean(firebaseConfigured && currentUser);

  /* ------------------------------------------------------------------------
     3. WORLDS & PET CATALOG
     ------------------------------------------------------------------------ */
  const WORLDS = [
    { id: 1, name: "WORLD 1: ASHEN FOUNDRY", sky: 0x1a081d, fogDensity: 0.0042, hemiTop: 0xff77aa, hemiBottom: 0x221144, sunColor: 0xffaa55, sunOrb: 0xff5500, seaColor: 0xff2244, gridMain: 0xffaa00, gridSub: 0x880022, platNormal: 0x2b2d42, platEdge: 0x00ff88 },
    { id: 2, name: "WORLD 2: CYBER OCEAN", sky: 0x04192e, fogDensity: 0.0038, hemiTop: 0x00e5ff, hemiBottom: 0x041224, sunColor: 0x66f0ff, sunOrb: 0x00d4ff, seaColor: 0x0055aa, gridMain: 0x00ffff, gridSub: 0x002b55, platNormal: 0x102a43, platEdge: 0x00e5ff },
    { id: 3, name: "WORLD 3: TOXIC BIOSPHERE", sky: 0x091f12, fogDensity: 0.0046, hemiTop: 0x70ff75, hemiBottom: 0x0a1c0d, sunColor: 0xb5ff7d, sunOrb: 0x52ff00, seaColor: 0x1f8a2e, gridMain: 0x80ff00, gridSub: 0x0e4716, platNormal: 0x1b3320, platEdge: 0x70ff75 },
    { id: 4, name: "WORLD 4: GLACIAL CITADEL", sky: 0x162b40, fogDensity: 0.0035, hemiTop: 0xd9f2ff, hemiBottom: 0x1b3652, sunColor: 0xffffff, sunOrb: 0xb8e6ff, seaColor: 0x4da6ff, gridMain: 0xe6f7ff, gridSub: 0x2a5c8a, platNormal: 0x2c4a66, platEdge: 0xa6e1fa },
    { id: 5, name: "WORLD 5: SOLAR CANYON", sky: 0x2b1205, fogDensity: 0.004, hemiTop: 0xffb703, hemiBottom: 0x3d1308, sunColor: 0xffd166, sunOrb: 0xff9f1c, seaColor: 0xd95d00, gridMain: 0xffbe0b, gridSub: 0x6b2400, platNormal: 0x42210b, platEdge: 0xffb703 },
    { id: 6, name: "WORLD 6: SYNTHWAVE HORIZON", sky: 0x240736, fogDensity: 0.0039, hemiTop: 0xff4dff, hemiBottom: 0x1a0529, sunColor: 0xff70a6, sunOrb: 0xff007f, seaColor: 0x7209b7, gridMain: 0xff00ff, gridSub: 0x3a0ca3, platNormal: 0x2b0947, platEdge: 0xff4dff },
    { id: 7, name: "WORLD 7: OBSIDIAN ABYSS", sky: 0x08080c, fogDensity: 0.0048, hemiTop: 0x9d4edd, hemiBottom: 0x050508, sunColor: 0xc77dff, sunOrb: 0x5a189a, seaColor: 0x140b24, gridMain: 0x7b2cbf, gridSub: 0x10002b, platNormal: 0x16161d, platEdge: 0xc77dff },
    { id: 8, name: "WORLD 8: EMERALD SKY-TEMPLE", sky: 0x0d2622, fogDensity: 0.0037, hemiTop: 0x64dfdf, hemiBottom: 0x0b201d, sunColor: 0x80ffdb, sunOrb: 0x48bfe3, seaColor: 0x1b7a6e, gridMain: 0x64dfdf, gridSub: 0x0f4c45, platNormal: 0x183d37, platEdge: 0x80ffdb },
    { id: 9, name: "WORLD 9: CRIMSON NEXUS", sky: 0x26040a, fogDensity: 0.0045, hemiTop: 0xff4d6d, hemiBottom: 0x1f0308, sunColor: 0xff758f, sunOrb: 0xff0a37, seaColor: 0x800f2f, gridMain: 0xff4d6d, gridSub: 0x590d22, platNormal: 0x330811, platEdge: 0xff758f },
    { id: 10, name: "WORLD 10: AETHERIUM INFINITY", sky: 0x1c1438, fogDensity: 0.0034, hemiTop: 0xffe169, hemiBottom: 0x24194a, sunColor: 0xfff3b0, sunOrb: 0xffd60a, seaColor: 0x5e35b1, gridMain: 0xffd60a, gridSub: 0x311b92, platNormal: 0x291d52, platEdge: 0xffd60a },
  ];
  const getWorldConfig = (w) => WORLDS[w - 1] || WORLDS[0];

  const WORLD_PETS = [
    { world: 1, id: "chikorita", name: "CHIKORITA", perkText: "+12% Speed & Wide Beacon Magnet", color: 0x7ae582, accent: 0x2b9348, speedMult: 1.12, sprintMult: 1.12, jumpMult: 1.0, maxJumps: 2, glideGravity: 1.0, pulseReach: 5.2, pulseCooldown: 26 },
    { world: 2, id: "diggy", name: "DIGGY (CALCITE)", perkText: "+15% Jump & Extended Coyote Time", color: 0xdff6ff, accent: 0x90e0ef, speedMult: 1.06, sprintMult: 1.08, jumpMult: 1.15, maxJumps: 2, glideGravity: 0.94, pulseReach: 5.6, pulseCooldown: 24 },
    { world: 3, id: "shaper_mini", name: "SHAPER MINI", perkText: "+18% Sprint Speed & +15% Jump", color: 0x00ffe1, accent: 0x2b3440, speedMult: 1.12, sprintMult: 1.18, jumpMult: 1.15, maxJumps: 2, glideGravity: 0.92, pulseReach: 6.0, pulseCooldown: 22 },
    { world: 4, id: "frostlet", name: "FROSTLET", perkText: "Triple Jump & +22% Air Control", color: 0xa6e1fa, accent: 0xffffff, speedMult: 1.14, sprintMult: 1.16, jumpMult: 1.12, maxJumps: 3, glideGravity: 0.9, pulseReach: 6.2, pulseCooldown: 21 },
    { world: 5, id: "solis", name: "SOLIS", perkText: "+20% Speed & +20% Bounce Boost", color: 0xffb703, accent: 0xfb8500, speedMult: 1.2, sprintMult: 1.22, jumpMult: 1.14, maxJumps: 2, glideGravity: 0.92, pulseReach: 6.6, pulseCooldown: 20 },
    { world: 6, id: "synth_bit", name: "SYNTH-BIT", perkText: "+25% Sprint & Wide Pulse Radius", color: 0xff4dff, accent: 0x00ffff, speedMult: 1.2, sprintMult: 1.25, jumpMult: 1.16, maxJumps: 2, glideGravity: 0.9, pulseReach: 7.8, pulseCooldown: 18 },
    { world: 7, id: "umbra", name: "UMBRA", perkText: "Triple Jump & +25% Speed", color: 0x9d4edd, accent: 0xe0aaff, speedMult: 1.25, sprintMult: 1.26, jumpMult: 1.18, maxJumps: 3, glideGravity: 0.88, pulseReach: 7.2, pulseCooldown: 17 },
    { world: 8, id: "jade_wyrm", name: "JADE WYRMLING", perkText: "+28% Jump & Feather Air Glide", color: 0x80ffdb, accent: 0x48bfe3, speedMult: 1.24, sprintMult: 1.26, jumpMult: 1.28, maxJumps: 2, glideGravity: 0.78, pulseReach: 7.4, pulseCooldown: 16 },
    { world: 9, id: "crimson_spark", name: "CRIMSON SPARK", perkText: "+30% Speed & Rapid Pulse Cooldown", color: 0xff0a37, accent: 0xff758f, speedMult: 1.3, sprintMult: 1.32, jumpMult: 1.2, maxJumps: 2, glideGravity: 0.86, pulseReach: 7.8, pulseCooldown: 12 },
    { world: 10, id: "aetherion", name: "AETHERION", perkText: "+32% Speed, +25% Jump & Triple Jump", color: 0xffd60a, accent: 0xfff3b0, speedMult: 1.32, sprintMult: 1.35, jumpMult: 1.25, maxJumps: 3, glideGravity: 0.82, pulseReach: 8.2, pulseCooldown: 12 },
  ];

  const BONUS_PETS = {
    mewtwo: { world: 11, id: "mewtwo", name: "MEWTWO", perkText: "+25% Speed, +30% Jump & Extended Pulse", color: 0xb58ad9, accent: 0x7b42b5, speedMult: 1.25, sprintMult: 1.28, jumpMult: 1.3, maxJumps: 2, glideGravity: 0.82, pulseReach: 10, pulseCooldown: 12 },
    mega_mewtwo_x: { world: 12, id: "mega_mewtwo_x", name: "MEGA MEWTWO X", perkText: "+35% Speed, Triple Jump & Mega Pulse", color: 0x9b78db, accent: 0x303080, speedMult: 1.35, sprintMult: 1.4, jumpMult: 1.35, maxJumps: 3, glideGravity: 0.78, pulseReach: 12, pulseCooldown: 10 },
    mega_mewtwo_y: { world: 13, id: "mega_mewtwo_y", name: "MEGA MEWTWO Y", perkText: "+30% Speed, +45% Jump & Cosmic Pulse", color: 0xe6a2ff, accent: 0xff42d0, speedMult: 1.3, sprintMult: 1.38, jumpMult: 1.45, maxJumps: 3, glideGravity: 0.72, pulseReach: 15, pulseCooldown: 8 },
    greninja: { world: 14, id: "greninja", name: "GRENINJA", perkText: "+28% Speed, Triple Jump & Water Shuriken", color: 0x168bd2, accent: 0xff3030, speedMult: 1.28, sprintMult: 1.32, jumpMult: 1.35, maxJumps: 3, glideGravity: 0.78, pulseReach: 12, pulseCooldown: 11 },
    mega_greninja: { world: 15, id: "mega_greninja", name: "MEGA GRENINJA", perkText: "+45% Speed, +50% Jump & Mega Shuriken", color: 0x164bba, accent: 0xff1744, speedMult: 1.45, sprintMult: 1.5, jumpMult: 1.5, maxJumps: 3, glideGravity: 0.65, pulseReach: 17, pulseCooldown: 7 },
  };

  const CHOSEN_SOVEREIGN_PET = { world: 10, id: "chosen_sovereign", name: "CHOSEN SOVEREIGN", perkText: "+40% Speed, +30% Jump, Triple Jump & 2x Boss Pulse", color: 0xffd60a, accent: 0x00ffff, speedMult: 1.4, sprintMult: 1.42, jumpMult: 1.3, maxJumps: 3, glideGravity: 0.78, pulseReach: 9.2, pulseCooldown: 10 };
  const DEFAULT_PET_PERKS = { world: 0, id: "none", name: "NONE (VISIT SHRINE)", perkText: "BASE RUNNER STATS", color: 0x00ff88, accent: 0x00d4ff, speedMult: 1.0, sprintMult: 1.0, jumpMult: 1.0, maxJumps: 2, glideGravity: 1.0, pulseReach: 0, pulseCooldown: 24 };

  function getPetSpec(petIdOrWorld, isChosen = false) {
    if (isChosen || petIdOrWorld === "chosen_sovereign") return CHOSEN_SOVEREIGN_PET;
    if (typeof petIdOrWorld === "string") {
      if (BONUS_PETS[petIdOrWorld]) return BONUS_PETS[petIdOrWorld];
      const match = WORLD_PETS.find((p) => p.id === petIdOrWorld);
      if (match) return match;
      return DEFAULT_PET_PERKS;
    }
    if (typeof petIdOrWorld === "number" && petIdOrWorld > 0) {
      return WORLD_PETS[petIdOrWorld - 1] || WORLD_PETS[0];
    }
    return DEFAULT_PET_PERKS;
  }

  /* ------------------------------------------------------------------------
     4. DOM REFERENCES
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const bossHud = document.getElementById("bossHud");
  const bossHpFill = document.getElementById("bossHpFill");
  const bossSubtext = document.getElementById("bossSubtext");
  const missionBox = document.getElementById("missionBox");
  const storyBanner = document.getElementById("storyBanner");
  const toast = document.getElementById("toast");
  const touchUI = document.getElementById("touchUI");
  const titleScreen = document.getElementById("titleScreen");
  const playBtn = document.getElementById("playBtn");
  const howToPlayBtn = document.getElementById("howToPlayBtn");
  const patchNotesBtn = document.getElementById("patchNotesBtn");
  const resetBtn = document.getElementById("resetBtn");
  const tabAccountBtn = document.getElementById("tabAccountBtn");
  const tabMpBtn = document.getElementById("tabMpBtn");
  const tabLbBtn = document.getElementById("tabLbBtn");
  const tabTitleBtn = document.getElementById("tabTitleBtn");
  const accountStatusText = document.getElementById("accountStatusText");
  const signOutBtn = document.getElementById("signOutBtn");
  const howToPlayModal = document.getElementById("howToPlayModal");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const patchNotesModal = document.getElementById("patchNotesModal");
  const closePatchBtn = document.getElementById("closePatchBtn");
  const leaderboardBox = document.getElementById("leaderboardBox");
  const lbStatus = document.getElementById("lbStatus");
  const lbList = document.getElementById("lbList");
  const closeLbBtn = document.getElementById("closeLbBtn");
  const mpModal = document.getElementById("mpModal");
  const closeMpBtn = document.getElementById("closeMpBtn");
  const authModal = document.getElementById("authModal");
  const closeAuthBtn = document.getElementById("closeAuthBtn");
  const accountProfilePanel = document.getElementById("accountProfilePanel");
  const accountGuestPanel = document.getElementById("accountGuestPanel");
  const profName = document.getElementById("profName");
  const profChapter = document.getElementById("profChapter");
  const profTrials = document.getElementById("profTrials");
  const profTime = document.getElementById("profTime");
  const syncCloudBtn = document.getElementById("syncCloudBtn");
  const modalSignOutBtn = document.getElementById("modalSignOutBtn");
  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const callsignFieldWrap = document.getElementById("callsignFieldWrap");
  const authCallsign = document.getElementById("authCallsign");
  const authEmail = document.getElementById("authEmail");
  const authPassword = document.getElementById("authPassword");
  const authError = document.getElementById("authError");
  const authSubmitBtn = document.getElementById("authSubmitBtn");
  const authForm = document.getElementById("authForm");

  function showToast(msg, color = "#00d4ff") {
    if (!toast) return;
    toast.textContent = msg;
    toast.style.color = color;
    toast.style.textShadow = `0 0 12px ${color}`;
    toast.style.opacity = "1";
    setTimeout(() => (toast.style.opacity = "0"), 2100);
  }

  function closeAllOnlineTabs() {
    [authModal, mpModal, leaderboardBox, howToPlayModal, patchNotesModal].forEach((el) => {
      if (el) el.style.display = "none";
    });
    [tabAccountBtn, tabMpBtn, tabLbBtn].forEach((el) => {
      if (el) el.classList.remove("active-tab");
    });
  }

  function openOnlineTab(name) {
    closeAllOnlineTabs();
    if (name === "guide" && howToPlayModal) howToPlayModal.style.display = "flex";
    else if (name === "patch" && patchNotesModal) patchNotesModal.style.display = "flex";
    else if (name === "account" && authModal) { refreshAccountModalView("login"); authModal.style.display = "flex"; }
    else if (name === "mp" && mpModal) mpModal.style.display = "flex";
    else if (name === "lb" && leaderboardBox) { leaderboardBox.style.display = "flex"; loadLeaderboard(); }
  }

  if (howToPlayBtn) howToPlayBtn.onclick = () => openOnlineTab("guide");
  if (closeGuideBtn) closeGuideBtn.onclick = closeAllOnlineTabs;
  if (patchNotesBtn) patchNotesBtn.onclick = () => openOnlineTab("patch");
  if (closePatchBtn) closePatchBtn.onclick = closeAllOnlineTabs;
  if (tabAccountBtn) tabAccountBtn.onclick = () => openOnlineTab("account");
  if (tabMpBtn) tabMpBtn.onclick = () => openOnlineTab("mp");
  if (tabLbBtn) tabLbBtn.onclick = () => openOnlineTab("lb");
  if (closeAuthBtn) closeAuthBtn.onclick = closeAllOnlineTabs;
  if (closeMpBtn) closeMpBtn.onclick = closeAllOnlineTabs;
  if (closeLbBtn) closeLbBtn.onclick = closeAllOnlineTabs;

  if (tabTitleBtn) {
    tabTitleBtn.onclick = () => {
      closeAllOnlineTabs();
      started = false;
      if (titleScreen) titleScreen.style.display = "flex";
      if (hud) hud.style.display = "none";
      if (bossHud) bossHud.classList.add("hidden");
      if (missionBox) missionBox.style.display = "none";
      if (touchUI) touchUI.style.display = "none";
      if (storyBanner) storyBanner.style.display = "none";
      tabTitleBtn.classList.add("hidden");
      const wb = document.getElementById("petWardrobeBtn");
      const te = document.getElementById("hyperformTimer");
      if (wb) wb.style.display = "none";
      if (te) te.style.display = "none";
      refreshAccountUI();
    };
  }

  function refreshAccountModalView(mode = "login") {
    if (!authError) return;
    authError.textContent = "";
    if (isAccountSignedIn()) {
      accountProfilePanel?.classList.remove("hidden");
      accountGuestPanel?.classList.add("hidden");
      if (profName) profName.textContent = accountData.name;
      if (profChapter) profChapter.textContent = `World ${accountData.world} / 10 — Level ${accountData.level} / 100`;
      if (profTrials) profTrials.textContent = accountData.completedMissions;
      if (profTime) profTime.textContent = `${Number(accountData.totalTime).toFixed(1)}s`;
    } else {
      accountProfilePanel?.classList.add("hidden");
      accountGuestPanel?.classList.remove("hidden");
      authMode = mode;
      if (mode === "register") {
        tabRegister?.classList.add("active"); tabLogin?.classList.remove("active");
        callsignFieldWrap?.classList.remove("hidden");
        if (authSubmitBtn) authSubmitBtn.textContent = "CREATE ACCOUNT";
      } else {
        tabLogin?.classList.add("active"); tabRegister?.classList.remove("active");
        callsignFieldWrap?.classList.add("hidden");
        if (authSubmitBtn) authSubmitBtn.textContent = "SIGN IN";
      }
    }
  }

  function refreshAccountUI() {
    const hasProgress = currentWorld > 1 || currentLevel > 1;
    if (isAccountSignedIn()) {
      if (accountStatusText) {
        accountStatusText.textContent = `${accountData.name} (W${accountData.world}-L${accountData.level})`;
        accountStatusText.style.color = "#00ff88";
      }
      if (tabAccountBtn) tabAccountBtn.textContent = `ACCOUNT (${accountData.name})`;
      signOutBtn?.classList.remove("hidden");
      if (playBtn) playBtn.textContent = hasProgress ? `CONTINUE (WORLD ${currentWorld} - LVL ${currentLevel})` : "PLAY (WORLD 1 - LVL 1)";
      if (resetBtn) resetBtn.classList.toggle("hidden", !hasProgress);
    } else {
      if (accountStatusText) { accountStatusText.textContent = "GUEST (OFFLINE)"; accountStatusText.style.color = "#00d4ff"; }
      if (tabAccountBtn) tabAccountBtn.textContent = "SIGN IN / CLOUD SAVE";
      signOutBtn?.classList.add("hidden");
      if (playBtn) playBtn.textContent = "PLAY SOLO (OFFLINE)";
      resetBtn?.classList.add("hidden");
    }
  }

  async function loadAccountCloudSave(user) {
    if (!rtdb || !user) return;
    try {
      const snap = await rtdb.ref(`users/${user.uid}`).get();
      if (snap.exists()) {
        const d = snap.val();
        accountData = {
          name: d.name || user.displayName || "RUNNER",
          world: Math.min(10, Math.max(1, d.world || 1)),
          level: Math.min(100, Math.max(1, d.level || d.chapter || 1)),
          completedMissions: d.completedMissions || 0,
          totalTime: d.totalTime || 0,
          equippedPet: d.equippedPet && BONUS_PETS[d.equippedPet] ? d.equippedPet : null,
          unlockedBonusPets: Array.isArray(d.unlockedBonusPets) ? d.unlockedBonusPets.filter((id) => Boolean(BONUS_PETS[id])) : [],
        };
        if (accountData.equippedPet) savedBonusPetId = accountData.equippedPet;
      }
      currentWorld = accountData.world;
      currentLevel = accountData.level;
      refreshAccountUI();
      refreshAccountModalView();
    } catch (err) {
      console.warn("Error loading cloud account:", err);
    }
  }

  async function saveAccountProgressToCloud() {
    if (!isAccountSignedIn() || !rtdb) return;
    const cleanTime = Number(accountData.totalTime.toFixed(1));
    const overallStage = (accountData.world - 1) * 100 + accountData.level;
    try {
      const payload = {
        name: accountData.name,
        world: accountData.world,
        level: accountData.level,
        completedMissions: accountData.completedMissions,
        totalTime: cleanTime,
        updatedAt: firebase.database.ServerValue.TIMESTAMP,
      };
      if (savedBonusPetId && BONUS_PETS[savedBonusPetId]) payload.equippedPet = savedBonusPetId;
      if (accountData.unlockedBonusPets.length > 0) payload.unlockedBonusPets = accountData.unlockedBonusPets;
      await rtdb.ref(`users/${currentUser.uid}`).set(payload);
      await rtdb.ref(`leaderboard/${currentUser.uid}`).set({
        name: accountData.name, world: accountData.world, level: accountData.level,
        trials: accountData.completedMissions, totalTime: cleanTime,
        score: overallStage * 10000 + accountData.completedMissions,
        updatedAt: firebase.database.ServerValue.TIMESTAMP,
      });
    } catch (err) {
      console.warn("Cloud save error:", err);
    }
  }

  async function loadLeaderboard() {
    if (!lbList || !lbStatus) return;
    lbList.innerHTML = "";
    if (!isAccountSignedIn() || !rtdb) { lbStatus.textContent = "Sign in to view leaderboard."; return; }
    try {
      const snap = await rtdb.ref("leaderboard").orderByChild("score").limitToLast(15).get();
      if (!snap.exists()) { lbStatus.textContent = "No records yet."; return; }
      const entries = [];
      snap.forEach((c) => entries.push({ uid: c.key, ...c.val() }));
      entries.reverse();
      lbStatus.textContent = "Ranked by World, Level & Trials";
      entries.forEach((d, idx) => {
        const li = document.createElement("li");
        if (d.uid === currentUser.uid) li.className = "self";
        li.innerHTML = `<span><span class="lb-rank">#${idx + 1}</span>${d.name || "RUNNER"}</span><span class="lb-meta">W${d.world || 1}-L${d.level || 1} | ${d.trials || 0} TRIALS</span>`;
        lbList.appendChild(li);
      });
    } catch (err) {
      lbStatus.textContent = "Unable to load leaderboard.";
    }
  }

  if (tabLogin) tabLogin.onclick = () => refreshAccountModalView("login");
  if (tabRegister) tabRegister.onclick = () => refreshAccountModalView("register");
  if (syncCloudBtn) syncCloudBtn.onclick = async () => { await saveAccountProgressToCloud(); showToast("CLOUD SYNCED", "#00ff88"); };
  if (authForm) {
    authForm.onsubmit = async (e) => {
      e.preventDefault();
      if (!auth) return;
      try {
        if (authMode === "register") {
          const cleanName = (authCallsign.value || "RUNNER").trim().toUpperCase().slice(0, 16) || "RUNNER";
          const cred = await auth.createUserWithEmailAndPassword(authEmail.value.trim(), authPassword.value);
          await cred.user.updateProfile({ displayName: cleanName });
        } else {
          await auth.signInWithEmailAndPassword(authEmail.value.trim(), authPassword.value);
        }
        closeAllOnlineTabs();
        showToast("SIGNED IN", "#00ff88");
      } catch (err) {
        if (authError) authError.textContent = err.message;
      }
    };
  }
  const handleSignOut = async () => { if (auth) await auth.signOut(); };
  if (signOutBtn) signOutBtn.onclick = handleSignOut;
  if (modalSignOutBtn) modalSignOutBtn.onclick = handleSignOut;

  /* ------------------------------------------------------------------------
     5. THREE.JS SCENE & V2.0 SYSTEMS
     ------------------------------------------------------------------------ */
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  function playTone(freq, type, duration, slide = 0) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, audioCtx.currentTime + duration);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + duration);
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a081d);
  scene.fog = new THREE.FogExp2(0x1a081d, 0.0042);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  const hemiLight = new THREE.HemisphereLight(0xff77aa, 0x221144, 0.95);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xffaa55, 1.3);
  sunLight.position.set(80, 140, 60);
  scene.add(sunLight);

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xff5500, fog: false });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(25, 24, 24), sunMat);
  sunMesh.position.set(160, 110, -280);
  scene.add(sunMesh);

  const starGeo = new THREE.BufferGeometry();
  const starVerts = [];
  for (let i = 0; i < 1200; i++) starVerts.push((Math.random() - 0.5) * 900, Math.random() * 300 + 20, (Math.random() - 0.5) * 900);
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starVerts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8 })));

  const seaMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), seaMat);
  lava.rotation.x = -Math.PI / 2; lava.position.y = -25;
  scene.add(lava);

  let grid = new THREE.GridHelper(1600, 100, 0xffaa00, 0x880022);
  grid.position.y = -24.9; scene.add(grid);

  function applyWorldEnvironment(wc) {
    scene.background = new THREE.Color(wc.sky);
    scene.fog = new THREE.FogExp2(wc.sky, wc.fogDensity);
    hemiLight.color.setHex(wc.hemiTop); hemiLight.groundColor.setHex(wc.hemiBottom);
    sunLight.color.setHex(wc.sunColor); sunMat.color.setHex(wc.sunOrb); seaMat.color.setHex(wc.seaColor);
    scene.remove(grid);
    grid = new THREE.GridHelper(1600, 100, wc.gridMain, wc.gridSub);
    grid.position.y = -24.9; scene.add(grid);
  }

  const levelGroup = new THREE.Group();
  scene.add(levelGroup);

  function createStickman(colorHex) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.18, roughness: 0.35 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), mat); head.position.y = 2.05; group.add(head);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 10), mat); torso.position.y = 1.35; group.add(torso);
    const limb = (x, y, len) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 8), mat); m.position.y = -len / 2; p.add(m); group.add(p); return p; };
    return { group, leftArm: limb(-0.24, 1.72, 0.72), rightArm: limb(0.24, 1.72, 0.72), leftLeg: limb(-0.15, 0.95, 0.95), rightLeg: limb(0.15, 0.95, 0.95) };
  }

  function createPetModel(spec) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: spec.color, emissive: spec.accent, emissiveIntensity: 0.45 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 24), new THREE.MeshBasicMaterial({ color: spec.accent }));
    ring.rotation.x = Math.PI / 2.2;
    g.add(core, ring);
    return g;
  }

  const playerRig = createStickman(0x00ff66);
  scene.add(playerRig.group);

  function equipCompanionPet(petIdOrWorld, isChosen = false) {
    hasChosenPet = Boolean(isChosen || petIdOrWorld === "chosen_sovereign");
    if (typeof petIdOrWorld === "string" && BONUS_PETS[petIdOrWorld]) { activePetId = petIdOrWorld; savedBonusPetId = petIdOrWorld; }
    else if (hasChosenPet) activePetId = 10;
    else if (typeof petIdOrWorld === "number") activePetId = petIdOrWorld;
    else activePetId = 0;

    if (activePetMesh) { scene.remove(activePetMesh); activePetMesh = null; }
    if (hasChosenPet || (typeof activePetId === "string" && BONUS_PETS[activePetId]) || activePetId > 0) {
      activePetMesh = createPetModel(getPetSpec(activePetId, hasChosenPet));
      scene.add(activePetMesh);
    }
  }

  const v2Particles = (() => {
    const list = [];
    const geo = new THREE.SphereGeometry(0.12, 6, 6);
    return {
      burst(x, y, z, color = 0x00ffff, count = 8) {
        for (let i = 0; i < count; i++) {
          const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
          const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m);
          list.push({ m, mat, vx: (Math.random() - 0.5) * 0.24, vy: Math.random() * 0.2 + 0.05, vz: (Math.random() - 0.5) * 0.24, life: 20, maxLife: 20 });
        }
      },
      trailDot(x, y, z, color = 0xe6a2ff) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65 });
        const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(0.6, 0.6, 0.6); scene.add(m);
        list.push({ m, mat, vx: 0, vy: 0.01, vz: 0, life: 16, maxLife: 16 });
      },
      update() {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]; p.life--;
          p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz;
          p.mat.opacity = Math.max(0, p.life / p.maxLife);
          if (p.life <= 0) { scene.remove(p.m); list.splice(i, 1); }
        }
      },
    };
  })();

  const v2Timer = (() => {
    const el = document.createElement("div");
    el.id = "hyperformTimer";
    el.style.cssText = "display:none;position:fixed;top:64px;right:14px;z-index:900;background:#161233;border:2px solid #00ff66;color:#00ff66;padding:6px 12px;font-family:Courier New,monospace;font-size:13px;font-weight:bold;user-select:none";
    document.body.appendChild(el);
    let startTime = performance.now(), bestMs = null;
    const fmt = (ms) => (ms / 1000).toFixed(2) + "s";
    return {
      reset(w, l) { startTime = performance.now(); const s = localStorage.getItem(`hf_best_${w}_${l}`); bestMs = s ? Number(s) : null; },
      tick() { if (!started || won) return; const e = performance.now() - startTime; el.textContent = bestMs ? `TIME: ${fmt(e)} | PB: ${fmt(bestMs)}` : `TIME: ${fmt(e)}`; },
      finish(w, l) {
        const e = performance.now() - startTime;
        if (!bestMs || e < bestMs) {
          bestMs = e; localStorage.setItem(`hf_best_${w}_${l}`, String(e));
          if (isAccountSignedIn() && rtdb) rtdb.ref(`users/${currentUser.uid}/bestTimes/w${w}_l${l}`).set(e);
        }
      },
    };
  })();

  (() => {
    const btn = document.createElement("button");
    btn.id = "petWardrobeBtn"; btn.textContent = "PETS";
    btn.style.cssText = "display:none;position:fixed;top:64px;left:14px;z-index:910;background:#1a1338;color:#00ffff;border:2px solid #00ffff;padding:6px 12px;font-family:Courier New,monospace;font-weight:bold;cursor:pointer;letter-spacing:1px";
    const modal = document.createElement("div");
    modal.id = "petWardrobeModal";
    modal.style.cssText = "display:none;position:fixed;inset:0;z-index:950;background:rgba(10,8,28,0.84);align-items:center;justify-content:center;font-family:Courier New,monospace;color:#fff";
    const card = document.createElement("div");
    card.style.cssText = "background:#161233;border:2px solid #ffd60a;padding:18px;width:min(620px,92vw);max-height:80vh;overflow-y:auto";
    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:12px";
    header.innerHTML = '<span style="color:#ffd60a;font-weight:bold;letter-spacing:2px">PET WARDROBE (V2.0)</span><button id="petWardrobeClose" style="background:#ff0a37;color:#fff;border:none;padding:4px 10px;cursor:pointer;font-weight:bold">X</button>';
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px";

    const renderGrid = () => {
      grid.innerHTML = "";
      const activeSpec = getPetSpec(activePetId, hasChosenPet);
      [...WORLD_PETS, ...Object.values(BONUS_PETS), CHOSEN_SOVEREIGN_PET].forEach((pet) => {
        const isEq = pet.id === activeSpec.id;
        const tile = document.createElement("button");
        tile.style.cssText = `text-align:left;padding:10px;background:${isEq ? "#2c2260" : "#1f1942"};border:2px solid ${isEq ? "#00ff66" : "#4e4480"};color:#fff;cursor:pointer;font-family:inherit`;
        tile.innerHTML = `<div style="font-weight:bold;color:#ffd60a;font-size:12px">${pet.name}</div><div style="font-size:10px;color:#00ffff;margin-top:4px">${pet.perkText}</div><div style="font-size:10px;margin-top:6px;color:${isEq ? "#00ff66" : "#aaa"}">${isEq ? "EQUIPPED" : "CLICK TO EQUIP"}</div>`;
        tile.onclick = () => {
          if (pet.id === "chosen_sovereign") equipCompanionPet(10, true);
          else if (BONUS_PETS[pet.id]) { equipCompanionPet(pet.id, false); accountData.equippedPet = pet.id; if (!accountData.unlockedBonusPets.includes(pet.id)) accountData.unlockedBonusPets.push(pet.id); }
          else { savedBonusPetId = null; accountData.equippedPet = null; equipCompanionPet(pet.world, false); }
          if (isAccountSignedIn()) saveAccountProgressToCloud();
          renderGrid();
        };
        grid.appendChild(tile);
      });
    };
    card.append(header, grid); modal.appendChild(card); document.body.append(btn, modal);
    btn.onclick = () => { btn.blur(); renderGrid(); modal.style.display = "flex"; };
    header.querySelector("#petWardrobeClose").onclick = () => { modal.style.display = "none"; };
  })();

  function createStarCoreBoss(scn, x, y, z) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd60a, emissiveIntensity: 0.95, roughness: 0.1 }));
    const innerAura = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), new THREE.MeshBasicMaterial({ color: 0xff6d00, wireframe: true, transparent: true, opacity: 0.55 }));
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 12, 48), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.11, 12, 48), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.09, 12, 48), new THREE.MeshBasicMaterial({ color: 0xff1744 }));
    g.add(core, innerAura, r1, r2, r3); g.position.set(x, y, z); scn.add(g);
    return { g, core, innerAura, r1, r2, r3 };
  }

  /* ------------------------------------------------------------------------
     6. STAGE BUILDER (worldNum safely scoped inside buildStage)
     ------------------------------------------------------------------------ */
  function addPlatform(x, y, z, w, h, d, type = "normal", wc = WORLDS[0]) {
    const colors = { normal: wc.platNormal, start: 0x00ff88, goal: 0xff006e };
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: colors[type] || wc.platNormal, roughness: 0.4 }));
    mesh.position.set(x, y, z);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: type === "normal" ? wc.platEdge : 0xffffff })));
    levelGroup.add(mesh);
    platforms.push({ mesh, w, h, d, baseX: x, baseY: y, baseZ: z, type });
    if (type === "goal") {
      goalOrb = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), new THREE.MeshBasicMaterial({ color: 0xffbe0b }));
      goalOrb.position.set(x, y + h / 2 + 3.5, z);
      levelGroup.add(goalOrb);
    }
  }

  function buildStage(worldNum, lvl) {
    while (levelGroup.children.length > 0) levelGroup.remove(levelGroup.children[0]);
    platforms = []; v2CrumblePads = []; v2BoostPads = []; bossShockwaves = []; goalOrb = null; finalBoss = null;
    if (bossHud) bossHud.classList.add("hidden");
    v2Timer.reset(worldNum, lvl);

    if (savedBonusPetId && BONUS_PETS[savedBonusPetId]) equipCompanionPet(savedBonusPetId, false);
    else equipCompanionPet(lvl === 1 ? worldNum - 1 : worldNum, false);

    const wc = getWorldConfig(worldNum);
    applyWorldEnvironment(wc);

    let cx = 0, cy = 0, cz = 0;
    addPlatform(0, 0, 0, 15, 2, 15, "start", wc);
    spawnPoint.x = 0; spawnPoint.y = 3.2; spawnPoint.z = 0;

    if (worldNum === 10 && lvl === 100) {
      addPlatform(0, 0, -24, 48, 2.5, 48, "normal", wc);
      const starCore = createStarCoreBoss(levelGroup, 0, 4.8, -32);
      finalBoss = { rig: { group: starCore.g }, starCore, isStarCore: true, arenaX: 0, arenaY: 1.25, arenaZ: -24, hp: 100, maxHp: 100, attackCooldown: 120, defeated: false };
      if (bossHud) bossHud.classList.remove("hidden");
      if (bossHpFill) bossHpFill.style.width = "100%";
      if (bossSubtext) bossSubtext.textContent = "PRESS [F] OR CLICK TO STRIKE THE STAR CORE!";
    } else {
      const steps = Math.min(28, 10 + Math.floor(lvl * 0.2));
      for (let i = 1; i <= steps; i++) {
        cz -= 14;
        cx += Math.sin(i * 1.1 + worldNum) * 5;
        cy += i % 3 === 0 ? 1.2 : 0.2;
        const size = Math.max(4.8, 7.6 - lvl * 0.02);
        addPlatform(cx, cy, cz, size, 1.5, size, "normal", wc);
        if (worldNum >= 2 && i % 7 === 0) {
          const mat = new THREE.MeshStandardMaterial({ color: 0xff8c00, roughness: 0.5 });
          const m = new THREE.Mesh(new THREE.BoxGeometry(size, 0.9, size), mat);
          m.position.set(cx, cy, cz); levelGroup.add(m);
          v2CrumblePads.push({ mesh: m, mat, x: cx, y: cy, z: cz, w: size, d: size, state: "idle", timer: 0 });
        } else if (worldNum >= 2 && i % 9 === 0) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 3.6), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
          m.position.set(cx, cy + 0.85, cz); levelGroup.add(m);
          v2BoostPads.push({ mesh: m, x: cx, y: cy, z: cz, power: 0.72 });
        }
      }
      addPlatform(cx, cy + 1, cz - 14, 15, 2, 15, "goal", wc);
    }

    player.x = spawnPoint.x; player.y = spawnPoint.y; player.z = spawnPoint.z;
    player.vx = player.vy = player.vz = 0; yaw = 0; pitch = -0.18; won = false;
  }

  /* ------------------------------------------------------------------------
     7. CONTROLS, DEV HOOK, & MAIN LOOP
     ------------------------------------------------------------------------ */
  const keys = {};
  function handleJump() {
    const pet = getPetSpec(activePetId, hasChosenPet);
    if (player.ground || player.coyoteTimer > 0) {
      player.vy = 0.49 * pet.jumpMult; player.ground = false; player.coyoteTimer = 0; player.jumpsLeft = pet.maxJumps - 1;
      v2Particles.burst(player.x, player.y - player.height, player.z, pet.color, 8);
      playTone(260, "sine", 0.14, 520);
    } else if (player.jumpsLeft > 0) {
      player.vy = 0.45 * pet.jumpMult; player.jumpsLeft--;
      v2Particles.burst(player.x, player.y - player.height, player.z, pet.accent, 6);
      playTone(380, "triangle", 0.16, 720);
    }
  }

  function performPetPulse() {
    if (petPulseTimer > 0) return;
    const spec = getPetSpec(activePetId, hasChosenPet);
    petPulseTimer = spec.pulseCooldown || 18;
    v2Particles.burst(player.x, player.y - 1, player.z, spec.color, 12);
    if (finalBoss && !finalBoss.defeated) {
      const dist = Math.hypot(player.x - finalBoss.rig.group.position.x, player.z - finalBoss.rig.group.position.z);
      if (dist < (spec.pulseReach || 10)) {
        finalBoss.hp = Math.max(0, finalBoss.hp - (hasChosenPet ? 20 : 12));
        if (bossHpFill) bossHpFill.style.width = `${finalBoss.hp}%`;
        v2Particles.burst(finalBoss.rig.group.position.x, finalBoss.rig.group.position.y, finalBoss.rig.group.position.z, 0xffd60a, 14);
        if (finalBoss.hp <= 0) {
          finalBoss.defeated = true; finalBoss.rig.group.visible = false;
          if (bossHud) bossHud.classList.add("hidden");
          showToast("THE STAR CORE HAS SHATTERED!", "#00ff88");
          goalOrb = new THREE.Mesh(new THREE.OctahedronGeometry(3.0, 0), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
          goalOrb.position.set(0, 5.0, -24); levelGroup.add(goalOrb);
        }
      }
    }
  }

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (started && e.code === "Space") { e.preventDefault(); handleJump(); }
    if (started && e.code === "KeyF") performPetPulse();
    if (started && e.code === "KeyR") { player.x = spawnPoint.x; player.y = spawnPoint.y; player.z = spawnPoint.z; player.vx = player.vy = player.vz = 0; }
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  function startGame() {
    started = true;
    closeAllOnlineTabs();
    buildStage(currentWorld, currentLevel);
    if (titleScreen) titleScreen.style.display = "none";
    tabTitleBtn?.classList.remove("hidden");
    if (hud) hud.style.display = "block";
    if (missionBox) missionBox.style.display = "block";
    const wb = document.getElementById("petWardrobeBtn");
    const te = document.getElementById("hyperformTimer");
    if (wb) wb.style.display = "block";
    if (te) te.style.display = "block";
  }

  if (playBtn) playBtn.onclick = startGame;
  if (resetBtn) resetBtn.onclick = async () => { currentWorld = 1; currentLevel = 1; accountData.world = 1; accountData.level = 1; await saveAccountProgressToCloud(); startGame(); };

  // UID-Locked Developer Hook
  window.skipToStage = function (stageNumber = 1000, saveToCloud = false) {
    if (!currentUser || currentUser.uid !== DEV_UID) {
      console.warn("Access denied: skipToStage is restricted to the developer account.");
      showToast("DEV HOOK LOCKED: UNAUTHORIZED ACCOUNT", "#ff0a37");
      return false;
    }
    const clamped = Math.max(1, Math.min(1000, Math.floor(Number(stageNumber) || 1000)));
    const w = Math.floor((clamped - 1) / 100) + 1;
    const l = ((clamped - 1) % 100) + 1;
    currentWorld = w; currentLevel = l;
    if (!started) startGame(); else buildStage(w, l);
    if (saveToCloud && rtdb) rtdb.ref(`users/${currentUser.uid}`).update({ world: w, level: l });
    showToast(`DEV WARP: STAGE ${clamped} (W${w}-L${l})`, "#00ffff");
    return true;
  };

  function stepSimulation(now) {
    v2Timer.tick();
    v2Particles.update();
    if (goalOrb) { goalOrb.rotation.y += 0.025; goalOrb.rotation.x += 0.015; }
    if (!started) return;

    const pet = getPetSpec(activePetId, hasChosenPet);
    const spr = keys.ShiftLeft || keys.ShiftRight;
    const accel = spr ? 0.055 * pet.sprintMult : 0.038 * pet.speedMult;
    const maxSpd = spr ? 0.42 * pet.sprintMult : 0.28 * pet.speedMult;
    let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    let s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    if (f || s) { player.vx += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * accel; player.vz += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * accel; }
    player.vx *= player.ground ? 0.84 : 0.92; player.vz *= player.ground ? 0.84 : 0.92;
    const hSpd = Math.hypot(player.vx, player.vz);
    if (hSpd > maxSpd) { player.vx = (player.vx / hSpd) * maxSpd; player.vz = (player.vz / hSpd) * maxSpd; }
    player.vy -= player.vy < 0 ? 0.022 * pet.glideGravity : 0.022;
    player.x += player.vx; player.y += player.vy; player.z += player.vz;
    if (player.coyoteTimer > 0) player.coyoteTimer--;
    player.ground = false;

    const feetY = player.y - player.height;
    for (const p of platforms) {
      if (player.vy <= 0 && Math.abs(player.x - p.mesh.position.x) < p.w / 2 + player.radius && Math.abs(player.z - p.mesh.position.z) < p.d / 2 + player.radius && feetY <= p.mesh.position.y + p.h / 2 + 0.45 && feetY >= p.mesh.position.y + p.h / 2 - 1.45) {
        player.y = p.mesh.position.y + p.h / 2 + player.height; player.vy = 0; player.ground = true; player.coyoteTimer = 8; player.jumpsLeft = pet.maxJumps;
      }
    }

    for (const cp of v2CrumblePads) {
      if (cp.state === "idle" && Math.abs(player.x - cp.x) < cp.w / 2 + 0.6 && Math.abs(player.z - cp.z) < cp.d / 2 + 0.6 && Math.abs(feetY - (cp.y + 0.45)) < 0.75) { cp.state = "shaking"; cp.timer = 60; }
      else if (cp.state === "shaking") { cp.timer--; cp.mesh.position.x = cp.x + (Math.random() - 0.5) * 0.22; cp.mat.color.setHex(cp.timer % 8 < 4 ? 0xff1744 : 0xffd60a); if (cp.timer <= 0) { cp.state = "fallen"; cp.mesh.visible = false; cp.timer = 180; } }
      else if (cp.state === "fallen") { cp.timer--; if (cp.timer <= 0) { cp.state = "idle"; cp.mesh.visible = true; cp.mesh.position.set(cp.x, cp.y, cp.z); cp.mat.color.setHex(0xff8c00); } }
    }

    for (const bp of v2BoostPads) {
      if (Math.abs(player.x - bp.x) < 2.0 && Math.abs(player.z - bp.z) < 2.0 && Math.abs(feetY - (bp.y + 0.9)) < 0.9) {
        player.vz = -bp.power; player.vy = Math.max(player.vy, 0.26);
        v2Particles.burst(player.x, feetY, player.z, 0x00ffff, 6);
      }
    }

    if (finalBoss && finalBoss.isStarCore && !finalBoss.defeated) {
      const sc = finalBoss.starCore;
      sc.core.rotation.y += 0.03; sc.core.rotation.x += 0.02; sc.innerAura.rotation.y -= 0.025;
      sc.r1.rotation.x += 0.035; sc.r1.rotation.y += 0.02;
      sc.r2.rotation.y -= 0.04; sc.r2.rotation.z += 0.025;
      sc.r3.rotation.x -= 0.02; sc.r3.rotation.z -= 0.035;
      sc.g.position.y = finalBoss.arenaY + 3.6 + Math.sin(now * 0.004) * 0.6;
    }

    if (activePetMesh && ++v2TrailTick % 5 === 0) {
      const spec = getPetSpec(activePetId, hasChosenPet);
      v2Particles.trailDot(activePetMesh.position.x, activePetMesh.position.y, activePetMesh.position.z, spec.accent);
    }

    if (!won && goalOrb && Math.hypot(player.x - goalOrb.position.x, player.y - goalOrb.position.y, player.z - goalOrb.position.z) < 5.4) {
      won = true;
      v2Timer.finish(currentWorld, currentLevel);
      currentLevel++; if (currentLevel > 100) { currentLevel = 1; currentWorld = Math.min(10, currentWorld + 1); }
      accountData.world = currentWorld; accountData.level = currentLevel;
      saveAccountProgressToCloud();
      setTimeout(() => buildStage(currentWorld, currentLevel), 1200);
    }

    if (player.y < -22) { player.x = spawnPoint.x; player.y = spawnPoint.y; player.z = spawnPoint.z; player.vx = player.vy = player.vz = 0; }
    if (petPulseTimer > 0) petPulseTimer--;

    playerRig.group.position.set(player.x, feetY, player.z);
    if (hSpd > 0.02) playerRig.group.rotation.y = Math.atan2(-player.vx, -player.vz);
    if (activePetMesh) {
      const fRot = playerRig.group.rotation.y;
      activePetMesh.position.lerp(new THREE.Vector3(player.x + Math.sin(fRot) * 1.45 + Math.cos(fRot) * 0.85, player.y - 0.85 + Math.sin(now * 0.008) * 0.22, player.z + Math.cos(fRot) * 1.45 - Math.sin(fRot) * 0.85), 0.14);
    }
  }

  let last = performance.now(), acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    acc += Math.min(now - last, 100); last = now;
    while (acc >= 1000 / 60) { stepSimulation(now); acc -= 1000 / 60; }
    const hd = Math.cos(pitch) * 7.5, vo = -Math.sin(pitch) * 7.5;
    camera.position.set(player.x + Math.sin(yaw) * hd, player.y + 2.2 + vo, player.z + Math.cos(yaw) * hd);
    camera.lookAt(player.x, player.y - 0.4, player.z);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);

  /* ------------------------------------------------------------------------
     8. FIREBASE AUTH LISTENER (Attached last so everything is initialized)
     ------------------------------------------------------------------------ */
  if (firebaseConfigured && auth) {
    auth.onAuthStateChanged(async (user) => {
      currentUser = user;
      if (user) {
        await loadAccountCloudSave(user);
        if (started) buildStage(currentWorld, currentLevel);
      } else {
        savedBonusPetId = null;
        accountData = { name: "GUEST", world: 1, level: 1, completedMissions: 0, totalTime: 0, equippedPet: null, unlockedBonusPets: [] };
        currentWorld = 1; currentLevel = 1;
        refreshAccountUI();
      }
    });
  } else {
    refreshAccountUI();
  }
})();
