(function () {
  /* =====================================================================
     FIREBASE CONFIGURATION (Authentication + Realtime Database Only)
     ===================================================================== */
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
      firebase.initializeApp(firebaseConfig);
      auth = firebase.auth();
      rtdb = firebase.database();
      firebaseConfigured = true;
    }
  } catch (err) {
    console.warn("Firebase initialization failed:", err);
  }

  /* =====================================================================
     MULTIPLAYER SESSION MANAGER (Room Codes, 2-8 Players, JSON Limit)
     ===================================================================== */
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const LIMIT = 500000;

  function json(value) {
    const text = JSON.stringify(value);
    if (text === undefined || new TextEncoder().encode(text).length > LIMIT) {
      throw new Error("Session data must be JSON and smaller than 500 KB.");
    }
    return JSON.parse(text);
  }

  function settings(input = {}) {
    const maxPlayers = Number(input.maxPlayers ?? 4);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 8) {
      throw new Error("Player limit must be an integer from 2 to 8.");
    }
    return {
      name: String(input.name || "Multiplayer").trim().slice(0, 48) || "Multiplayer",
      isPublic: input.isPublic === true,
      maxPlayers,
    };
  }

  function randomCode(length = 6) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => alphabet[b % 32]).join("");
  }

  class Multiplayer {
    constructor({
      db,
      auth,
      collection = "multiplayerRooms",
      storageKey = "hyperform.multiplayer.v1",
      storage = globalThis.localStorage,
      protocol = 1,
      onChange = () => {},
      onError = () => {},
    }) {
      if (!db || !auth) throw new Error("Pass your own Realtime Database and Firebase Auth instances.");
      this.db = db;
      this.auth = auth;
      this.collection = collection;
      this.storageKey = storageKey;
      this.storage = storage;
      this.protocol = protocol;
      this.onChange = onChange;
      this.onError = onError;

      this.roomCode = null;
      this.roomData = null;
      this.roomRef = null;
      this.playerRef = null;
      this._listener = null;
    }

    _requireUser() {
      const user = this.auth.currentUser;
      if (!user) throw new Error("Sign in to use multiplayer rooms.");
      return user;
    }

    _saveLocalSession(code) {
      try {
        if (this.storage) {
          if (code) this.storage.setItem(this.storageKey, code);
          else this.storage.removeItem(this.storageKey);
        }
      } catch (_) {}
    }

    async createRoom(inputSettings = {}, playerName = "RUNNER") {
      try {
        const user = this._requireUser();
        await this.leaveRoom();

        const cleanSettings = settings(inputSettings);
        const code = randomCode(6);
        const initialRoom = json({
          code,
          hostId: user.uid,
          protocol: this.protocol,
          settings: cleanSettings,
          createdAt: Date.now(),
          players: {
            [user.uid]: {
              name: String(playerName).slice(0, 16),
              chapter: 1,
              x: 0,
              y: 0,
              z: 0,
              rotY: 0,
              airborne: false,
              moving: false,
            },
          },
        });

        await this.db.ref(`${this.collection}/${code}`).set(initialRoom);
        this._subscribe(code, user.uid);
        return code;
      } catch (err) {
        this.onError(err);
        throw err;
      }
    }

    async joinRoom(rawCode, playerName = "RUNNER") {
      try {
        const user = this._requireUser();
        const code = String(rawCode || "").trim().toUpperCase();
        if (code.length !== 6) throw new Error("Enter a valid 6-character room code.");

        await this.leaveRoom();

        const roomRef = this.db.ref(`${this.collection}/${code}`);
        const snap = await roomRef.get();
        if (!snap.exists()) throw new Error("Room not found.");

        const room = snap.val();
        if (room.protocol !== this.protocol) {
          throw new Error("Room version mismatch.");
        }

        const players = room.players || {};
        const count = Object.keys(players).length;
        const maxPlayers = room.settings?.maxPlayers || 4;
        if (!players[user.uid] && count >= maxPlayers) {
          throw new Error(`Room is full (${maxPlayers}/${maxPlayers}).`);
        }

        await roomRef.child(`players/${user.uid}`).set(
          json({
            name: String(playerName).slice(0, 16),
            chapter: 1,
            x: 0,
            y: 0,
            z: 0,
            rotY: 0,
            airborne: false,
            moving: false,
          })
        );

        this._subscribe(code, user.uid);
        return code;
      } catch (err) {
        this.onError(err);
        throw err;
      }
    }

    async quickJoin(playerName = "RUNNER") {
      try {
        this._requireUser();
        const snap = await this.db
          .ref(this.collection)
          .orderByChild("settings/isPublic")
          .equalTo(true)
          .limitToFirst(20)
          .get();

        if (!snap.exists()) {
          return await this.createRoom({ name: `${playerName}'s Room`, isPublic: true, maxPlayers: 4 }, playerName);
        }

        let openCode = null;
        snap.forEach((child) => {
          if (openCode) return;
          const r = child.val();
          const count = Object.keys(r.players || {}).length;
          const max = r.settings?.maxPlayers || 4;
          if (r.protocol === this.protocol && count < max) {
            openCode = r.code || child.key;
          }
        });

        if (openCode) {
          return await this.joinRoom(openCode, playerName);
        }
        return await this.createRoom({ name: `${playerName}'s Room`, isPublic: true, maxPlayers: 4 }, playerName);
      } catch (err) {
        this.onError(err);
        throw err;
      }
    }

    _subscribe(code, uid) {
      this.roomCode = code;
      this._saveLocalSession(code);
      this.roomRef = this.db.ref(`${this.collection}/${code}`);
      this.playerRef = this.roomRef.child(`players/${uid}`);
      this.playerRef.onDisconnect().remove();

      this._listener = this.roomRef.on("value", (snap) => {
        if (!snap.exists()) {
          this.roomCode = null;
          this.roomData = null;
          this._saveLocalSession(null);
          this.onChange(null);
          return;
        }
        this.roomData = copy(snap.val());
        this.onChange(this.roomData);
      });
    }

    async syncPlayerState(state) {
      if (!this.playerRef || !this.roomCode) return;
      try {
        await this.playerRef.set(json(state));
      } catch (_) {}
    }

    async leaveRoom() {
      const user = this.auth.currentUser;
      if (this.roomRef && this._listener) {
        this.roomRef.off("value", this._listener);
      }
      if (this.roomRef && user) {
        const playersSnap = await this.roomRef.child("players").get().catch(() => null);
        const players = playersSnap && playersSnap.exists() ? playersSnap.val() : {};
        delete players[user.uid];
        if (Object.keys(players).length === 0) {
          await this.roomRef.remove().catch(() => {});
        } else {
          await this.roomRef.child(`players/${user.uid}`).remove().catch(() => {});
        }
      }
      this.roomCode = null;
      this.roomData = null;
      this.roomRef = null;
      this.playerRef = null;
      this._listener = null;
      this._saveLocalSession(null);
      this.onChange(null);
    }
  }

  /* DOM References */
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const hudChapter = document.getElementById("hudChapter");
  const hudStats = document.getElementById("hudStats");
  const hudBeacons = document.getElementById("hudBeacons");
  const missionBox = document.getElementById("missionBox");
  const missionList = document.getElementById("missionList");
  const storyBanner = document.getElementById("storyBanner");
  const toast = document.getElementById("toast");
  const touchUI = document.getElementById("touchUI");
  const joyBase = document.getElementById("joyBase");
  const joyKnob = document.getElementById("joyKnob");
  const btnJump = document.getElementById("btnJump");
  const btnSprint = document.getElementById("btnSprint");
  const titleScreen = document.getElementById("titleScreen");
  const playBtn = document.getElementById("playBtn");
  const resetBtn = document.getElementById("resetBtn");

  /* Top Toolbar Tab Buttons */
  const tabAccountBtn = document.getElementById("tabAccountBtn");
  const tabMpBtn = document.getElementById("tabMpBtn");
  const tabLbBtn = document.getElementById("tabLbBtn");
  const tabTitleBtn = document.getElementById("tabTitleBtn");
  const accountStatusText = document.getElementById("accountStatusText");
  const signOutBtn = document.getElementById("signOutBtn");

  /* Leaderboard Modal References */
  const leaderboardBox = document.getElementById("leaderboardBox");
  const lbStatus = document.getElementById("lbStatus");
  const lbList = document.getElementById("lbList");
  const closeLbBtn = document.getElementById("closeLbBtn");

  /* Multiplayer Modal References */
  const mpModal = document.getElementById("mpModal");
  const closeMpBtn = document.getElementById("closeMpBtn");
  const mpRoomStatus = document.getElementById("mpRoomStatus");
  const mpActiveRoomPanel = document.getElementById("mpActiveRoomPanel");
  const mpSetupPanel = document.getElementById("mpSetupPanel");
  const activeRoomCode = document.getElementById("activeRoomCode");
  const activeRoomCount = document.getElementById("activeRoomCount");
  const roomPlayerList = document.getElementById("roomPlayerList");
  const copyRoomCodeBtn = document.getElementById("copyRoomCodeBtn");
  const leaveRoomBtn = document.getElementById("leaveRoomBtn");
  const mpRoomName = document.getElementById("mpRoomName");
  const mpMaxPlayers = document.getElementById("mpMaxPlayers");
  const mpIsPublic = document.getElementById("mpIsPublic");
  const createRoomBtn = document.getElementById("createRoomBtn");
  const mpJoinCode = document.getElementById("mpJoinCode");
  const joinCodeBtn = document.getElementById("joinCodeBtn");
  const quickJoinBtn = document.getElementById("quickJoinBtn");
  const mpError = document.getElementById("mpError");

  /* Account Modal References */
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

  /* Account & Cloud Save State */
  let currentUser = null;
  let accountData = {
    name: "GUEST",
    chapter: 1,
    completedMissions: 0,
    totalTime: 0,
  };
  let currentLevel = 1;
  let authMode = "login";
  let mpSession = null;

  function isAccountSignedIn() {
    return Boolean(firebaseConfigured && currentUser);
  }

  /* =====================================================================
     TOP TOOLBAR TAB SWITCHER
     ===================================================================== */
  function closeAllOnlineTabs() {
    authModal.style.display = "none";
    mpModal.style.display = "none";
    leaderboardBox.style.display = "none";
    tabAccountBtn.classList.remove("active-tab");
    tabMpBtn.classList.remove("active-tab");
    tabLbBtn.classList.remove("active-tab");
  }

  function openOnlineTab(tabName) {
    const alreadyOpen =
      (tabName === "account" && authModal.style.display === "flex") ||
      (tabName === "mp" && mpModal.style.display === "flex") ||
      (tabName === "lb" && leaderboardBox.style.display === "block");

    closeAllOnlineTabs();
    if (alreadyOpen) return;

    if (tabName === "account") {
      refreshAccountModalView("login");
      authModal.style.display = "flex";
      tabAccountBtn.classList.add("active-tab");
    } else if (tabName === "mp") {
      if (!isAccountSignedIn()) {
        refreshAccountModalView("login");
        authModal.style.display = "flex";
        tabAccountBtn.classList.add("active-tab");
        showToast("SIGN IN TO ACCESS MULTIPLAYER ROOMS", "#00d4ff");
        return;
      }
      mpError.textContent = "";
      mpModal.style.display = "flex";
      tabMpBtn.classList.add("active-tab");
      refreshMultiplayerUI(mpSession ? mpSession.roomData : null);
    } else if (tabName === "lb") {
      if (!isAccountSignedIn()) {
        refreshAccountModalView("login");
        authModal.style.display = "flex";
        tabAccountBtn.classList.add("active-tab");
        showToast("SIGN IN TO VIEW LEADERBOARD", "#ffbe0b");
        return;
      }
      leaderboardBox.style.display = "block";
      tabLbBtn.classList.add("active-tab");
      loadLeaderboard();
    }
  }

  tabAccountBtn.onclick = () => openOnlineTab("account");
  tabMpBtn.onclick = () => openOnlineTab("mp");
  tabLbBtn.onclick = () => openOnlineTab("lb");
  closeAuthBtn.onclick = closeAllOnlineTabs;
  closeMpBtn.onclick = closeAllOnlineTabs;
  closeLbBtn.onclick = closeAllOnlineTabs;

  tabTitleBtn.onclick = () => {
    closeAllOnlineTabs();
    started = false;
    titleScreen.style.display = "flex";
    hud.style.display = "none";
    missionBox.style.display = "none";
    touchUI.style.display = "none";
    storyBanner.style.display = "none";
    tabTitleBtn.classList.add("hidden");
    refreshAccountUI();
  };

  /* Initialize Optional Multiplayer Instance */
  if (firebaseConfigured && rtdb && auth) {
    mpSession = new Multiplayer({
      db: rtdb,
      auth: auth,
      collection: "multiplayerRooms",
      protocol: 1,
      onChange: (room) => {
        syncRemotePlayersFromRoom(room);
        refreshMultiplayerUI(room);
      },
      onError: (err) => {
        mpError.textContent = err.message || "Multiplayer error.";
      },
    });
  }

  function refreshMultiplayerUI(room) {
    if (!isAccountSignedIn()) {
      tabMpBtn.textContent = "MULTIPLAYER ROOMS";
      mpActiveRoomPanel.classList.add("hidden");
      mpSetupPanel.classList.remove("hidden");
      return;
    }

    if (room && room.code) {
      const players = room.players || {};
      const entries = Object.entries(players);
      const maxP = room.settings?.maxPlayers || 4;

      tabMpBtn.textContent = `ROOM: ${room.code} (${entries.length}/${maxP})`;
      mpActiveRoomPanel.classList.remove("hidden");
      mpSetupPanel.classList.add("hidden");
      activeRoomCode.textContent = room.code;
      activeRoomCount.textContent = `(${entries.length} / ${maxP} PLAYERS)`;
      mpRoomStatus.textContent = `Connected to "${room.settings?.name || "Multiplayer"}"`;

      roomPlayerList.innerHTML = entries
        .map(
          ([uid, p]) =>
            `<div>${p.name || "RUNNER"} — Chapter ${p.chapter || 1}${uid === room.hostId ? " [HOST]" : ""}</div>`
        )
        .join("");
    } else {
      tabMpBtn.textContent = "MULTIPLAYER ROOMS";
      mpActiveRoomPanel.classList.add("hidden");
      mpSetupPanel.classList.remove("hidden");
      mpRoomStatus.textContent = "Play solo anytime, or host/join a 2–8 player room with a 6-character code.";
    }
  }

  createRoomBtn.onclick = async () => {
    if (!mpSession) return;
    mpError.textContent = "";
    try {
      const code = await mpSession.createRoom(
        {
          name: mpRoomName.value || `${accountData.name}'s Room`,
          maxPlayers: Number(mpMaxPlayers.value),
          isPublic: mpIsPublic.checked,
        },
        accountData.name
      );
      showToast(`ROOM ${code} CREATED`, "#00ff88");
    } catch (_) {}
  };

  joinCodeBtn.onclick = async () => {
    if (!mpSession) return;
    mpError.textContent = "";
    try {
      const code = await mpSession.joinRoom(mpJoinCode.value, accountData.name);
      showToast(`JOINED ROOM ${code}`, "#00ff88");
    } catch (_) {}
  };

  quickJoinBtn.onclick = async () => {
    if (!mpSession) return;
    mpError.textContent = "";
    try {
      const code = await mpSession.quickJoin(accountData.name);
      showToast(`CONNECTED TO ROOM ${code}`, "#00ff88");
    } catch (_) {}
  };

  copyRoomCodeBtn.onclick = () => {
    if (mpSession && mpSession.roomCode) {
      navigator.clipboard?.writeText(mpSession.roomCode);
      showToast(`COPIED CODE: ${mpSession.roomCode}`, "#00d4ff");
    }
  };

  leaveRoomBtn.onclick = async () => {
    if (!mpSession) return;
    await mpSession.leaveRoom();
    showToast("LEFT MULTIPLAYER ROOM", "#ffbe0b");
  };

  function refreshAccountModalView(mode = "login") {
    authError.textContent = "";
    if (isAccountSignedIn()) {
      accountProfilePanel.classList.remove("hidden");
      accountGuestPanel.classList.add("hidden");
      profName.textContent = accountData.name;
      profChapter.textContent = `${accountData.chapter} / 100`;
      profTrials.textContent = accountData.completedMissions;
      profTime.textContent = `${Number(accountData.totalTime).toFixed(1)}s`;
    } else {
      accountProfilePanel.classList.add("hidden");
      accountGuestPanel.classList.remove("hidden");
      authMode = mode;
      if (mode === "register") {
        tabRegister.classList.add("active");
        tabLogin.classList.remove("active");
        callsignFieldWrap.classList.remove("hidden");
        authSubmitBtn.textContent = "CREATE ACCOUNT";
      } else {
        tabLogin.classList.add("active");
        tabRegister.classList.remove("active");
        callsignFieldWrap.classList.add("hidden");
        authSubmitBtn.textContent = "SIGN IN";
      }
    }
  }

  function refreshAccountUI() {
    refreshMultiplayerUI(mpSession ? mpSession.roomData : null);
    if (isAccountSignedIn()) {
      accountStatusText.textContent = `${accountData.name} (CH ${accountData.chapter})`;
      accountStatusText.style.color = "#00ff88";
      tabAccountBtn.textContent = `ACCOUNT (${accountData.name})`;
      signOutBtn.classList.remove("hidden");
      playBtn.textContent =
        currentLevel > 1 ? `CONTINUE (CHAPTER ${currentLevel})` : "PLAY (CHAPTER 1)";
      if (currentLevel > 1) {
        resetBtn.classList.remove("hidden");
      } else {
        resetBtn.classList.add("hidden");
      }
    } else {
      accountStatusText.textContent = "GUEST (OFFLINE)";
      accountStatusText.style.color = "#00d4ff";
      tabAccountBtn.textContent = "SIGN IN / CLOUD SAVE";
      signOutBtn.classList.add("hidden");
      playBtn.textContent = "PLAY SOLO (OFFLINE)";
      resetBtn.classList.add("hidden");
    }
  }

  /* Load Account Progress from Realtime Database */
  async function loadAccountCloudSave(user) {
    if (!rtdb || !user) return;
    try {
      const snap = await rtdb.ref(`users/${user.uid}`).get();
      if (snap.exists()) {
        const d = snap.val();
        accountData = {
          name: d.name || user.displayName || "RUNNER",
          chapter: Math.min(100, Math.max(1, d.chapter || 1)),
          completedMissions: d.completedMissions || 0,
          totalTime: d.totalTime || 0,
        };
      } else {
        const fallbackName =
          (user.displayName || "RUNNER")
            .toUpperCase()
            .replace(/[^A-Z0-9 _-]/g, "")
            .slice(0, 16) || "RUNNER";
        accountData = {
          name: fallbackName,
          chapter: 1,
          completedMissions: 0,
          totalTime: 0,
        };
        await rtdb.ref(`users/${user.uid}`).set({
          ...accountData,
          updatedAt: firebase.database.ServerValue.TIMESTAMP,
        });
      }
      currentLevel = accountData.chapter;
      refreshAccountUI();
      refreshAccountModalView();
    } catch (err) {
      console.warn("Error loading cloud account:", err);
      showToast("CLOUD SAVE LOAD FAILED", "#ff2244");
    }
  }

  /* Save Progress to Account & Update Leaderboard in Realtime Database */
  async function saveAccountProgressToCloud() {
    if (!isAccountSignedIn() || !rtdb) return;

    const cleanTime = Number(accountData.totalTime.toFixed(1));
    const rankScore = accountData.chapter * 10000 + accountData.completedMissions;

    try {
      await rtdb.ref(`users/${currentUser.uid}`).set({
        name: accountData.name,
        chapter: accountData.chapter,
        completedMissions: accountData.completedMissions,
        totalTime: cleanTime,
        updatedAt: firebase.database.ServerValue.TIMESTAMP,
      });

      await rtdb.ref(`leaderboard/${currentUser.uid}`).set({
        name: accountData.name,
        chapter: accountData.chapter,
        trials: accountData.completedMissions,
        totalTime: cleanTime,
        score: rankScore,
        updatedAt: firebase.database.ServerValue.TIMESTAMP,
      });
    } catch (err) {
      console.warn("Cloud save error:", err);
    }
  }

  tabLogin.onclick = () => refreshAccountModalView("login");
  tabRegister.onclick = () => refreshAccountModalView("register");

  syncCloudBtn.onclick = async () => {
    await saveAccountProgressToCloud();
    refreshAccountModalView();
    showToast("CLOUD PROGRESS SYNCED", "#00ff88");
  };

  authForm.onsubmit = async (e) => {
    e.preventDefault();
    authError.textContent = "";

    if (!firebaseConfigured || !auth) {
      authError.textContent = "Firebase SDK not loaded.";
      return;
    }

    const email = authEmail.value.trim();
    const password = authPassword.value;

    try {
      if (authMode === "register") {
        const cleanName =
          (authCallsign.value || "")
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9 _-]/g, "")
            .slice(0, 16) || "RUNNER";

        const cred = await auth.createUserWithEmailAndPassword(email, password);
        await cred.user.updateProfile({ displayName: cleanName });
        accountData = {
          name: cleanName,
          chapter: 1,
          completedMissions: 0,
          totalTime: 0,
        };
        await rtdb.ref(`users/${cred.user.uid}`).set({
          ...accountData,
          updatedAt: firebase.database.ServerValue.TIMESTAMP,
        });
      } else {
        await auth.signInWithEmailAndPassword(email, password);
      }

      closeAllOnlineTabs();
      showToast("SIGNED IN TO CLOUD ACCOUNT", "#00ff88");
    } catch (err) {
      authError.textContent = err.message || "Authentication failed.";
    }
  };

  async function handleSignOut() {
    if (!auth) return;
    if (mpSession) await mpSession.leaveRoom();
    await auth.signOut();
    currentUser = null;
    accountData = { name: "GUEST", chapter: 1, completedMissions: 0, totalTime: 0 };
    currentLevel = 1;
    closeAllOnlineTabs();
    refreshAccountUI();
    showToast("SIGNED OUT", "#ffbe0b");
  }

  signOutBtn.onclick = handleSignOut;
  modalSignOutBtn.onclick = handleSignOut;

  if (firebaseConfigured && auth) {
    auth.onAuthStateChanged(async (user) => {
      currentUser = user;
      if (user) {
        await loadAccountCloudSave(user);
        if (started) buildLevel(currentLevel);
      } else {
        if (mpSession) await mpSession.leaveRoom();
        accountData = { name: "GUEST", chapter: 1, completedMissions: 0, totalTime: 0 };
        currentLevel = 1;
        refreshAccountUI();
      }
    });
  } else {
    refreshAccountUI();
  }

  /* Realtime Database Leaderboard */
  async function loadLeaderboard() {
    lbList.innerHTML = "";

    if (!isAccountSignedIn() || !rtdb) {
      lbStatus.textContent = "Account required. Sign in to view and compete on the global leaderboard.";
      return;
    }

    lbStatus.textContent = "Loading top runners...";
    try {
      const snapshot = await rtdb.ref("leaderboard").orderByChild("score").limitToLast(15).get();

      if (!snapshot.exists()) {
        lbStatus.textContent = "No records yet. Complete Chapter 1 to claim Rank #1.";
        return;
      }

      const entries = [];
      snapshot.forEach((child) => {
        entries.push({ uid: child.key, ...child.val() });
      });
      entries.reverse();

      lbStatus.textContent = "Ranked by Highest Chapter & Trials Completed";
      entries.forEach((d, idx) => {
        const li = document.createElement("li");
        if (d.uid === currentUser.uid) li.className = "self";
        li.innerHTML = `
          <span><span class="lb-rank">#${idx + 1}</span>${d.name || "RUNNER"}</span>
          <span class="lb-meta">CH ${d.chapter || 1} | ${d.trials || 0} TRIALS</span>
        `;
        lbList.appendChild(li);
      });
    } catch (err) {
      lbStatus.textContent = "Unable to load leaderboard. Check Realtime Database rules.";
      console.warn(err);
    }
  }

  /* Audio Synth */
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
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  /* Renderer */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* Scene & Sky */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x140824);
  scene.fog = new THREE.FogExp2(0x140824, 0.0042);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

  const hemiLight = new THREE.HemisphereLight(0xff77aa, 0x221144, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffaa55, 1.3);
  sunLight.position.set(80, 140, 60);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  const d = 140;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  /* Sun & Stars */
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(25, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xff5500, fog: false })
  );
  sunMesh.position.set(160, 110, -280);
  scene.add(sunMesh);

  const starGeo = new THREE.BufferGeometry();
  const starVerts = [];
  for (let i = 0; i < 1200; i++) {
    starVerts.push((Math.random() - 0.5) * 900, Math.random() * 300 + 20, (Math.random() - 0.5) * 900);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starVerts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8 })));

  /* Lava Ocean */
  const lava = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshBasicMaterial({ color: 0xff2244 })
  );
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -25;
  scene.add(lava);

  const grid = new THREE.GridHelper(1600, 100, 0xffaa00, 0x880022);
  grid.position.y = -24.9;
  scene.add(grid);

  /* Floating Callsign Sprite for Multiplayer Runners */
  function createNameTagSprite(labelText) {
    const tagCanvas = document.createElement("canvas");
    tagCanvas.width = 256;
    tagCanvas.height = 64;
    const ctx = tagCanvas.getContext("2d");
    ctx.fillStyle = "rgba(9, 4, 20, 0.78)";
    ctx.fillRect(16, 12, 224, 40);
    ctx.strokeStyle = "#00ff88";
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 12, 224, 40);
    ctx.fillStyle = "#00ff88";
    ctx.font = "bold 22px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, 128, 33);

    const tex = new THREE.CanvasTexture(tagCanvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.2, 0.8, 1);
    sprite.position.y = 2.85;
    return sprite;
  }

  /* 3D Stickman Builder */
  function createStickman(colorHex, labelName = "") {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.35,
      metalness: 0.2,
      emissive: colorHex,
      emissiveIntensity: 0.18,
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), mat);
    head.position.y = 2.05;
    head.castShadow = true;
    group.add(head);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 10), mat);
    torso.position.y = 1.35;
    torso.castShadow = true;
    group.add(torso);

    function makeLimb(x, y, len) {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, 0);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 8), mat);
      mesh.position.y = -len / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      group.add(pivot);
      return pivot;
    }

    const leftArm = makeLimb(-0.24, 1.72, 0.72);
    const rightArm = makeLimb(0.24, 1.72, 0.72);
    const leftLeg = makeLimb(-0.15, 0.95, 0.95);
    const rightLeg = makeLimb(0.15, 0.95, 0.95);

    if (labelName) {
      group.add(createNameTagSprite(labelName));
    }

    return { group, leftArm, rightArm, leftLeg, rightLeg };
  }

  function animateStickman(rig, phase, isAirborne, isMoving) {
    if (isAirborne) {
      rig.leftArm.rotation.x = -2.4;
      rig.rightArm.rotation.x = -2.4;
      rig.leftLeg.rotation.x = 0.45;
      rig.rightLeg.rotation.x = -0.35;
    } else if (isMoving) {
      const swing = Math.sin(phase) * 0.85;
      rig.leftArm.rotation.x = swing;
      rig.rightArm.rotation.x = -swing;
      rig.leftLeg.rotation.x = -swing;
      rig.rightLeg.rotation.x = swing;
    } else {
      rig.leftArm.rotation.x *= 0.8;
      rig.rightArm.rotation.x *= 0.8;
      rig.leftLeg.rotation.x *= 0.8;
      rig.rightLeg.rotation.x *= 0.8;
    }
  }

  const playerRig = createStickman(0x00ff66);
  scene.add(playerRig.group);

  /* Render Room Peers in 3D Scene */
  const multiplayerGroup = new THREE.Group();
  scene.add(multiplayerGroup);

  const remotePlayers = new Map();
  let lastNetSyncTime = 0;

  function syncRemotePlayersFromRoom(room) {
    const activeIds = new Set();
    if (room && room.players && currentUser) {
      for (const [uid, val] of Object.entries(room.players)) {
        if (uid === currentUser.uid) continue;
        activeIds.add(uid);

        let rp = remotePlayers.get(uid);
        if (!rp) {
          const rig = createStickman(0x00ff66, val.name || "RUNNER");
          rig.group.position.set(val.x || 0, val.y || 0, val.z || 0);
          multiplayerGroup.add(rig.group);
          rp = {
            rig,
            targetX: val.x || 0,
            targetY: val.y || 0,
            targetZ: val.z || 0,
            targetRotY: val.rotY || 0,
            airborne: Boolean(val.airborne),
            moving: Boolean(val.moving),
            chapter: val.chapter || 1,
            phase: 0,
          };
          remotePlayers.set(uid, rp);
        } else {
          rp.targetX = val.x ?? rp.targetX;
          rp.targetY = val.y ?? rp.targetY;
          rp.targetZ = val.z ?? rp.targetZ;
          rp.targetRotY = val.rotY ?? rp.targetRotY;
          rp.airborne = Boolean(val.airborne);
          rp.moving = Boolean(val.moving);
          rp.chapter = val.chapter || 1;
        }
        rp.rig.group.visible = rp.chapter === currentLevel;
      }
    }

    for (const [uid, rp] of remotePlayers.entries()) {
      if (!activeIds.has(uid)) {
        multiplayerGroup.remove(rp.rig.group);
        remotePlayers.delete(uid);
      }
    }
  }

  function broadcastLocalPlayerState(now, isMoving) {
    if (!mpSession || !mpSession.roomCode || !started) return;
    if (now - lastNetSyncTime < 75) return;
    lastNetSyncTime = now;

    mpSession.syncPlayerState({
      name: accountData.name,
      chapter: currentLevel,
      x: Number(player.x.toFixed(2)),
      y: Number((player.y - player.height).toFixed(2)),
      z: Number(player.z.toFixed(2)),
      rotY: Number(playerRig.group.rotation.y.toFixed(2)),
      airborne: !player.ground,
      moving: isMoving,
    });
  }

  function updateRemotePlayersVisuals() {
    remotePlayers.forEach((rp) => {
      if (!rp.rig.group.visible) return;
      const g = rp.rig.group;
      g.position.x += (rp.targetX - g.position.x) * 0.22;
      g.position.y += (rp.targetY - g.position.y) * 0.22;
      g.position.z += (rp.targetZ - g.position.z) * 0.22;
      g.rotation.y = rp.targetRotY;
      if (rp.moving) rp.phase += 0.22;
      animateStickman(rp.rig, rp.phase, rp.airborne, rp.moving);
    });
  }

  window.addEventListener("beforeunload", () => {
    if (mpSession && mpSession.playerRef) mpSession.playerRef.remove();
  });

  /* Story Chapters across 100 Levels */
  const STORY_ARCS = [
    {
      maxLvl: 20,
      act: "ACT I: THE ASHEN FOUNDRY",
      sky: 0x1a081d,
      lines: [
        "Crimson sentinels patrol the lower foundry bridges. Leap past them or stomp from above.",
        "Every beacon you light restores power to the outer bridge network.",
        "Long ago, runners crossed these catwalks to carry sparks to the upper spire.",
        "The lower struts are fracturing. Trust your momentum and watch the gaps.",
      ],
    },
    {
      maxLvl: 40,
      act: "ACT II: DRIFTING RELAYS",
      sky: 0x10132e,
      lines: [
        "You have climbed above the smoke into the shifting kinetic relays.",
        "The violet platforms follow ancient clockwork orbits. Time your leaps.",
        "Golden launch pads channel thermal updrafts from the plasma core below.",
        "Red guardians guard the relay junctions. Stay airborne to evade their reach.",
      ],
    },
    {
      maxLvl: 60,
      act: "ACT III: THE GLASS VIADUCT",
      sky: 0x0b1f2e,
      lines: [
        "High above the crimson haze, the walkways narrow and red sentries stand watch.",
        "Few runners ever reached the Viaduct; hesitation here means a long fall.",
        "The horizon bends around the central tower. Keep your eyes on the next beacon.",
        "Each checkpoint anchors your signal against the pull of the abyss.",
      ],
    },
    {
      maxLvl: 80,
      act: "ACT IV: CHRONO CITADEL",
      sky: 0x1c0b36,
      lines: [
        "You have entered the Citadel where gravity and kinetic bridges intertwine.",
        "The architecture shifts continuously to test the agility of the final runner.",
        "Only twenty sectors separate you from the Sovereign Octahedron.",
        "Hold steady. Every jump brings light back to a dormant sky.",
      ],
    },
    {
      maxLvl: 100,
      act: "ACT V: THE SOVEREIGN SUMMIT",
      sky: 0x240b2c,
      lines: [
        "The starfield opens wide above the highest monoliths of Hyperform.",
        "This is the final ascent. No margin remains for missteps.",
        "The Golden Octahedron pulses just beyond the last kinetic bridges.",
        "One final run will rekindle the beacon and complete the legend.",
      ],
    },
  ];

  function getStoryForLevel(lvl) {
    const arc = STORY_ARCS.find((a) => lvl <= a.maxLvl) || STORY_ARCS[STORY_ARCS.length - 1];
    const line = arc.lines[(lvl - 1) % arc.lines.length];
    return { act: arc.act, sky: arc.sky, line };
  }

  /* Seeded PRNG */
  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Level Objects & Builder */
  const levelGroup = new THREE.Group();
  scene.add(levelGroup);

  let platforms = [];
  let checkpoints = [];
  let enemies = [];
  let goalOrb = null;
  const spawnPoint = { x: 0, y: 3.2, z: 0 };

  function spawnEnemyOnPlatform(plat, speed, rangeFrac = 0.36) {
    const rig = createStickman(0xff1e38);
    const topY = plat.baseY + plat.h / 2;
    rig.group.position.set(plat.baseX, topY, plat.baseZ);
    levelGroup.add(rig.group);

    enemies.push({
      rig,
      plat,
      offsetX: 0,
      dir: 1,
      speed,
      maxOffset: Math.max(1.2, plat.w * rangeFrac),
      phase: Math.random() * 6,
      defeated: false,
    });
  }

  function addPlatform(x, y, z, w, h, d, type = "normal", moveAxis = null, moveRange = 0, moveSpeed = 0) {
    const colors = {
      normal: 0x2b2d42,
      start: 0x00ff88,
      checkpoint: 0x00d4ff,
      bounce: 0xffbe0b,
      moving: 0x9b5de5,
      goal: 0xff006e,
    };

    const mat = new THREE.MeshStandardMaterial({
      color: colors[type] || colors.normal,
      roughness: 0.4,
      metalness: 0.3,
    });

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const edges = new THREE.EdgesGeometry(mesh.geometry);
    const lineColor = type === "normal" ? 0x00ff88 : 0xffffff;
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: lineColor }));
    mesh.add(line);

    levelGroup.add(mesh);

    const platObj = {
      mesh,
      w,
      h,
      d,
      type,
      baseX: x,
      baseY: y,
      baseZ: z,
      moveAxis,
      moveRange,
      moveSpeed,
      dx: 0,
      dy: 0,
      dz: 0,
    };
    platforms.push(platObj);

    if (type === "checkpoint") {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.4, 0.15, 16, 32),
        new THREE.MeshBasicMaterial({ color: 0x00d4ff })
      );
      ring.position.set(x, y + h / 2 + 2.5, z);
      levelGroup.add(ring);
      checkpoints.push({ x, y: y + h / 2 + 2, z, ring, activated: false });
    }

    if (type === "goal") {
      goalOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.6, 0),
        new THREE.MeshBasicMaterial({ color: 0xffbe0b })
      );
      goalOrb.position.set(x, y + h / 2 + 3.5, z);
      levelGroup.add(goalOrb);
    }

    return platObj;
  }

  /* Active Missions State */
  let missions = [];
  let levelStats = {
    deaths: 0,
    doubleJumps: 0,
    stomps: 0,
    elapsed: 0,
  };

  function generateMissions(lvl, totalPlatforms) {
    const targetTime = Math.max(14, Math.round(totalPlatforms * 1.55));
    return [
      {
        id: "speed",
        label: `Swift Runner: Finish under ${targetTime}s`,
        check: () => levelStats.elapsed <= targetTime,
        progress: () => `${levelStats.elapsed.toFixed(1)}s / ${targetTime}s`,
      },
      {
        id: "flawless",
        label: "Unbroken Stride: 0 falls or hits",
        check: () => levelStats.deaths === 0,
        progress: () => `${levelStats.deaths} resets`,
      },
      {
        id: "stomp",
        label: "Sentinel Stomp: Defeat 1+ red stickman",
        check: () => levelStats.stomps >= 1,
        progress: () => `${levelStats.stomps} defeated`,
      },
    ];
  }

  let storyTimeout = null;
  function updateStoryBanner(lvl, story) {
    storyBanner.style.display = "block";
    storyBanner.style.opacity = "1";
    storyBanner.innerHTML = `<div class="story-header">CHAPTER ${lvl} // ${story.act}</div>"${story.line}"`;
    clearTimeout(storyTimeout);
    storyTimeout = setTimeout(() => {
      storyBanner.style.opacity = "0.25";
    }, 6500);
  }

  function showToast(msg, color = "#00d4ff") {
    toast.textContent = msg;
    toast.style.color = color;
    toast.style.textShadow = `0 0 12px ${color}`;
    toast.style.opacity = "1";
    setTimeout(() => (toast.style.opacity = "0"), 1900);
  }

  /* Build Any of the 100 Story Levels */
  function buildLevel(lvl) {
    while (levelGroup.children.length > 0) {
      levelGroup.remove(levelGroup.children[0]);
    }
    platforms = [];
    checkpoints = [];
    enemies = [];
    goalOrb = null;

    const story = getStoryForLevel(lvl);
    scene.background = new THREE.Color(story.sky);
    scene.fog = new THREE.FogExp2(story.sky, 0.0042);

    const rand = mulberry32(lvl * 7919);
    const stepCount = Math.min(34, 10 + Math.floor(lvl * 0.24));
    const difficulty = Math.min(1, (lvl - 1) / 99);

    let cx = 0;
    let cy = 0;
    let cz = 0;

    addPlatform(0, 0, 0, 15, 2, 15, "start");
    spawnPoint.x = 0;
    spawnPoint.y = 3.2;
    spawnPoint.z = 0;

    for (let i = 1; i <= stepCount; i++) {
      const isCheckpoint = i % 8 === 0 && i < stepCount - 2;
      const gapZ = 13 + rand() * (5 + difficulty * 4.5);
      const offsetX = (rand() - 0.5) * (10 + difficulty * 9);
      const deltaY = (rand() - 0.35) * (3 + difficulty * 2.2);

      cz -= gapZ;
      cx = Math.max(-28, Math.min(28, cx + offsetX));
      cy = Math.max(-8, cy + deltaY);

      if (isCheckpoint) {
        addPlatform(cx, cy, cz, 12, 2, 12, "checkpoint");
        continue;
      }

      const size = Math.max(4.4, 8.2 - difficulty * 3.2 - rand() * 1.1);
      const roll = rand();

      if (lvl >= 3 && roll < 0.22 + difficulty * 0.14) {
        const axis = rand() > 0.4 ? "x" : "y";
        const range = axis === "x" ? 6 + rand() * 6 : 3 + rand() * 3;
        const speed = 0.022 + difficulty * 0.016;
        addPlatform(cx, cy, cz, size + 1.0, 1.5, size + 1.0, "moving", axis, range, speed);
      } else if (lvl >= 2 && roll < 0.36 + difficulty * 0.1) {
        addPlatform(cx, cy, cz, size + 1.4, 1.5, size + 1.4, "bounce");
        cz -= 16 + rand() * 6;
        cy += 11 + rand() * 4;
        const landPlat = addPlatform(cx, cy, cz, size + 1.8, 1.5, size + 1.8, "normal");
        if (rand() < 0.55) {
          spawnEnemyOnPlatform(landPlat, 0.045 + difficulty * 0.045);
        }
        i++;
      } else {
        const plat = addPlatform(cx, cy, cz, size, 1.5, size, "normal");
        if (i >= 2 && rand() < 0.34 + difficulty * 0.22) {
          spawnEnemyOnPlatform(plat, 0.04 + difficulty * 0.05);
        }
      }
    }

    cz -= 16;
    cy += 2;
    addPlatform(cx, cy, cz, 16, 2, 16, "goal");

    player.x = spawnPoint.x;
    player.y = spawnPoint.y;
    player.z = spawnPoint.z;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    yaw = 0;
    pitch = -0.18;
    won = false;
    levelStats = { deaths: 0, doubleJumps: 0, stomps: 0, elapsed: 0 };
    missions = generateMissions(lvl, stepCount);

    if (mpSession && mpSession.roomData) {
      syncRemotePlayersFromRoom(mpSession.roomData);
    }

    updateStoryBanner(lvl, story);
  }

  /* Player Physics State */
  const player = {
    x: 0,
    y: 3.2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    ground: false,
    coyoteTimer: 0,
    jumpsLeft: 2,
    height: 2.35,
    radius: 1.05,
    walkPhase: 0,
  };

  /* Input State & Free-Cursor Drag Camera */
  const keys = {};
  const touchInput = { moveX: 0, moveY: 0, sprint: false };
  let yaw = 0;
  let pitch = -0.18;
  let started = false;
  let won = false;

  const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;

  window.addEventListener("keydown", (e) => {
    if (
      authModal.style.display === "flex" ||
      mpModal.style.display === "flex" ||
      leaderboardBox.style.display === "block"
    ) {
      if (e.code === "Escape") closeAllOnlineTabs();
      return;
    }
    keys[e.code] = true;
    if (!started && (e.code === "Enter" || e.code === "Space")) startGame();
    if (started && e.code === "Space") handleJump();
    if (started && e.code === "KeyR") respawn();
    if (e.code === "KeyL") openOnlineTab("lb");
    if (e.code === "KeyM") openOnlineTab("mp");
  });
  window.addEventListener("keyup", (e) => (keys[e.code] = false));

  let isMouseDragging = false;
  let prevMouseX = 0;
  let prevMouseY = 0;

  canvas.addEventListener("mousedown", (e) => {
    if (!started || isTouchDevice) return;
    isMouseDragging = true;
    prevMouseX = e.clientX;
    prevMouseY = e.clientY;
  });

  window.addEventListener("mousemove", (e) => {
    if (!isMouseDragging) return;
    const dx = e.clientX - prevMouseX;
    const dy = e.clientY - prevMouseY;
    prevMouseX = e.clientX;
    prevMouseY = e.clientY;

    yaw -= dx * 0.0045;
    pitch -= dy * 0.0045;
    pitch = Math.max(-1.1, Math.min(0.65, pitch));
  });

  window.addEventListener("mouseup", () => {
    isMouseDragging = false;
  });

  function handleJump() {
    if (player.ground || player.coyoteTimer > 0) {
      player.vy = 0.49;
      player.ground = false;
      player.coyoteTimer = 0;
      player.jumpsLeft = 1;
      playTone(260, "sine", 0.14, 520);
    } else if (player.jumpsLeft > 0) {
      player.vy = 0.45;
      player.jumpsLeft = 0;
      levelStats.doubleJumps++;
      playTone(380, "triangle", 0.16, 720);
    }
  }

  function respawn(reason = "") {
    levelStats.deaths++;
    player.x = spawnPoint.x;
    player.y = spawnPoint.y;
    player.z = spawnPoint.z;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    playTone(180, "sawtooth", 0.25, 60);
    if (reason) showToast(reason, "#ff2244");
  }

  /* Touch Controls */
  let joyTouchId = null;
  joyBase.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
    updateJoystick(t);
  });
  joyBase.addEventListener("touchmove", (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) updateJoystick(t);
    }
  });
  const resetJoystick = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        touchInput.moveX = 0;
        touchInput.moveY = 0;
        joyKnob.style.transform = "translate(0px, 0px)";
      }
    }
  };
  joyBase.addEventListener("touchend", resetJoystick);
  joyBase.addEventListener("touchcancel", resetJoystick);

  function updateJoystick(touch) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const maxR = 42;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    touchInput.moveX = dx / maxR;
    touchInput.moveY = -dy / maxR;
  }

  let lookTouchId = null;
  let lastLookX = 0;
  let lastLookY = 0;
  canvas.addEventListener("touchstart", (e) => {
    if (!started) return;
    for (const t of e.changedTouches) {
      if (lookTouchId === null && t.clientX > window.innerWidth * 0.35) {
        lookTouchId = t.identifier;
        lastLookX = t.clientX;
        lastLookY = t.clientY;
      }
    }
  });
  canvas.addEventListener("touchmove", (e) => {
    if (!started) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        yaw -= (t.clientX - lastLookX) * 0.0055;
        pitch -= (t.clientY - lastLookY) * 0.0055;
        pitch = Math.max(-1.1, Math.min(0.65, pitch));
        lastLookX = t.clientX;
        lastLookY = t.clientY;
      }
    }
  });
  const endLook = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) lookTouchId = null;
    }
  };
  canvas.addEventListener("touchend", endLook);
  canvas.addEventListener("touchcancel", endLook);

  btnJump.addEventListener("touchstart", (e) => {
    e.preventDefault();
    handleJump();
  });
  btnSprint.addEventListener("touchstart", (e) => {
    e.preventDefault();
    touchInput.sprint = true;
  });
  btnSprint.addEventListener("touchend", (e) => {
    e.preventDefault();
    touchInput.sprint = false;
  });

  function updateHUD() {
    const activeCP = checkpoints.filter((c) => c.activated).length;
    const modeLabel =
      mpSession && mpSession.roomCode
        ? `ROOM ${mpSession.roomCode} (${Object.keys(mpSession.roomData?.players || {}).length} ONLINE)`
        : "MODE: SOLO";

    hudChapter.textContent = `CHAPTER ${currentLevel} / 100 - ${accountData.name}`;
    hudStats.textContent = `TIME: ${levelStats.elapsed.toFixed(1)}s | RESETS: ${levelStats.deaths}`;
    hudBeacons.textContent = `BEACONS: ${activeCP} / ${checkpoints.length} | ${modeLabel}`;

    missionList.innerHTML = missions
      .map((m) => {
        const ok = m.check();
        const tag = ok ? "[DONE]" : "[OPEN]";
        return `<div class="mission-item ${ok ? "done" : ""}">${tag} ${m.label} <span class="mission-prog">(${m.progress()})</span></div>`;
      })
      .join("");
  }

  function startGame() {
    if (started) return;
    started = true;
    closeAllOnlineTabs();
    buildLevel(currentLevel);

    titleScreen.style.display = "none";
    tabTitleBtn.classList.remove("hidden");
    hud.style.display = "block";
    missionBox.style.display = "block";
    if (isTouchDevice) {
      touchUI.style.display = "block";
    }
  }

  playBtn.onclick = startGame;
  resetBtn.onclick = async () => {
    if (!isAccountSignedIn()) {
      openOnlineTab("account");
      return;
    }
    currentLevel = 1;
    accountData.chapter = 1;
    accountData.completedMissions = 0;
    accountData.totalTime = 0;
    await saveAccountProgressToCloud();
    startGame();
  };

  /* Fixed 60 FPS Simulation Step */
  let simTick = 0;
  function stepSimulation(now) {
    simTick++;
    if (started && !won) {
      levelStats.elapsed += 1 / 60;
    }

    for (const p of platforms) {
      const prevX = p.mesh.position.x;
      const prevY = p.mesh.position.y;
      const prevZ = p.mesh.position.z;

      if (p.moveAxis === "x") {
        p.mesh.position.x = p.baseX + Math.sin(simTick * p.moveSpeed) * p.moveRange;
      } else if (p.moveAxis === "y") {
        p.mesh.position.y = p.baseY + Math.sin(simTick * p.moveSpeed) * p.moveRange;
      } else if (p.moveAxis === "z") {
        p.mesh.position.z = p.baseZ + Math.sin(simTick * p.moveSpeed) * p.moveRange;
      }

      p.dx = p.mesh.position.x - prevX;
      p.dy = p.mesh.position.y - prevY;
      p.dz = p.mesh.position.z - prevZ;
    }

    for (const enemy of enemies) {
      if (enemy.defeated) continue;
      enemy.offsetX += enemy.dir * enemy.speed;
      if (enemy.offsetX > enemy.maxOffset) {
        enemy.offsetX = enemy.maxOffset;
        enemy.dir = -1;
      } else if (enemy.offsetX < -enemy.maxOffset) {
        enemy.offsetX = -enemy.maxOffset;
        enemy.dir = 1;
      }

      const topY = enemy.plat.mesh.position.y + enemy.plat.h / 2;
      enemy.rig.group.position.set(
        enemy.plat.mesh.position.x + enemy.offsetX,
        topY,
        enemy.plat.mesh.position.z
      );
      enemy.rig.group.rotation.y = enemy.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      enemy.phase += 0.16;
      animateStickman(enemy.rig, enemy.phase, false, true);
    }

    for (const cp of checkpoints) {
      cp.ring.rotation.y += 0.03;
    }

    if (goalOrb) {
      goalOrb.rotation.y += 0.025;
      goalOrb.rotation.x += 0.015;
    }

    if (!started) return;

    const isSprinting = keys.ShiftLeft || keys.ShiftRight || touchInput.sprint;
    const accel = isSprinting ? 0.055 : 0.038;
    const maxSpeed = isSprinting ? 0.42 : 0.28;

    let forward = touchInput.moveY;
    let strafe = touchInput.moveX;
    if (keys.KeyW || keys.ArrowUp) forward += 1;
    if (keys.KeyS || keys.ArrowDown) forward -= 1;
    if (keys.KeyA || keys.ArrowLeft) strafe -= 1;
    if (keys.KeyD || keys.ArrowRight) strafe += 1;

    const inputMag = Math.hypot(forward, strafe);
    if (inputMag > 1) {
      forward /= inputMag;
      strafe /= inputMag;
    }

    if (forward !== 0 || strafe !== 0) {
      player.vx += (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * accel;
      player.vz += (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * accel;
    }

    const friction = player.ground ? 0.84 : 0.92;
    player.vx *= friction;
    player.vz *= friction;

    const horizSpeed = Math.hypot(player.vx, player.vz);
    if (horizSpeed > maxSpeed) {
      player.vx = (player.vx / horizSpeed) * maxSpeed;
      player.vz = (player.vz / horizSpeed) * maxSpeed;
    }

    player.vy -= 0.022;
    player.x += player.vx;
    player.y += player.vy;
    player.z += player.vz;

    if (player.ground) {
      player.coyoteTimer = 8;
    } else if (player.coyoteTimer > 0) {
      player.coyoteTimer--;
    }
    player.ground = false;

    for (const p of platforms) {
      const halfW = p.w / 2 + player.radius;
      const halfD = p.d / 2 + player.radius;
      const topY = p.mesh.position.y + p.h / 2;
      const bottomY = p.mesh.position.y - p.h / 2;

      const withinX = Math.abs(player.x - p.mesh.position.x) < halfW;
      const withinZ = Math.abs(player.z - p.mesh.position.z) < halfD;
      const feetY = player.y - player.height;

      if (withinX && withinZ && player.vy <= 0 && feetY <= topY + 0.45 && feetY >= topY - 1.45) {
        player.y = topY + player.height;
        player.vy = 0;
        player.ground = true;
        player.jumpsLeft = 2;

        player.x += p.dx;
        player.y += p.dy;
        player.z += p.dz;

        if (p.type === "bounce") {
          player.vy = 0.94;
          player.ground = false;
          player.jumpsLeft = 1;
          playTone(300, "sine", 0.28, 900);
        }
      } else if (player.y > bottomY && feetY < topY - 0.35) {
        const overlapX = halfW - Math.abs(player.x - p.mesh.position.x);
        const overlapZ = halfD - Math.abs(player.z - p.mesh.position.z);
        if (overlapX > 0 && overlapZ > 0) {
          if (overlapX < overlapZ) {
            player.x += player.x > p.mesh.position.x ? overlapX : -overlapX;
            player.vx = 0;
          } else {
            player.z += player.z > p.mesh.position.z ? overlapZ : -overlapZ;
            player.vz = 0;
          }
        }
      }
    }

    const feetY = player.y - player.height;
    for (const enemy of enemies) {
      if (enemy.defeated) continue;
      const ex = enemy.rig.group.position.x;
      const ey = enemy.rig.group.position.y;
      const ez = enemy.rig.group.position.z;

      const horizDist = Math.hypot(player.x - ex, player.z - ez);
      const enemyHitRadius = 1.45;
      const enemyTopY = ey + 2.3;

      if (horizDist < enemyHitRadius && feetY < enemyTopY + 0.35 && player.y > ey) {
        if (player.vy < 0 && feetY >= ey + 1.15) {
          enemy.defeated = true;
          enemy.rig.group.visible = false;
          player.vy = 0.56;
          player.jumpsLeft = 2;
          levelStats.stomps++;
          playTone(520, "square", 0.18, 920);
          showToast("RED SENTINEL DEFEATED", "#00ff88");
        } else {
          respawn("STRUCK BY RED SENTINEL");
          break;
        }
      }
    }

    for (const cp of checkpoints) {
      if (!cp.activated && Math.hypot(player.x - cp.x, player.y - cp.y, player.z - cp.z) < 5.0) {
        cp.activated = true;
        cp.ring.material.color.setHex(0x00ff88);
        spawnPoint.x = cp.x;
        spawnPoint.y = cp.y + 1.2;
        spawnPoint.z = cp.z;
        playTone(523, "sine", 0.22, 784);
        showToast("BEACON REKINDLED");
      }
    }

    if (
      !won &&
      goalOrb &&
      Math.hypot(player.x - goalOrb.position.x, player.y - goalOrb.position.y, player.z - goalOrb.position.z) < 5.4
    ) {
      won = true;
      const passedMissions = missions.filter((m) => m.check()).length;
      const nextChapter = currentLevel < 100 ? currentLevel + 1 : 100;

      if (isAccountSignedIn()) {
        accountData.completedMissions += passedMissions;
        accountData.totalTime += levelStats.elapsed;
        accountData.chapter = Math.max(accountData.chapter, nextChapter);
        saveAccountProgressToCloud();
        refreshAccountUI();
        showToast(`CHAPTER ${currentLevel} SAVED TO CLOUD - ${passedMissions}/3 TRIALS`, "#ffbe0b");
      } else {
        showToast(`CHAPTER ${currentLevel} COMPLETE (SIGN IN TO SAVE PROGRESS)`, "#ffbe0b");
      }

      playTone(440, "triangle", 0.45, 880);

      setTimeout(() => {
        if (currentLevel < 100) {
          currentLevel++;
          buildLevel(currentLevel);
        } else {
          showToast("THE SUMMIT IS RESTORED - ALL 100 CHAPTERS COMPLETE", "#00ff88");
          if (isAccountSignedIn()) openOnlineTab("lb");
        }
      }, 2200);
    }

    if (player.y < -22) {
      respawn();
    }

    const isMoving = horizSpeed > 0.03;
    playerRig.group.position.set(player.x, player.y - player.height, player.z);
    if (horizSpeed > 0.02) {
      const moveAngle = Math.atan2(-player.vx, -player.vz);
      playerRig.group.rotation.y = moveAngle;
      player.walkPhase += horizSpeed * 0.65;
    } else {
      playerRig.group.rotation.y = yaw;
    }
    animateStickman(playerRig, player.walkPhase, !player.ground, isMoving);

    broadcastLocalPlayerState(now, isMoving);

    const targetFov = isSprinting && horizSpeed > 0.2 ? 84 : 75;
    camera.fov += (targetFov - camera.fov) * 0.15;
    camera.updateProjectionMatrix();
  }

  /* Fixed 60Hz Accumulator Loop */
  const FIXED_DT = 1000 / 60;
  let lastFrameTime = performance.now();
  let accumulator = 0;

  function loop(now) {
    requestAnimationFrame(loop);

    const frameDelta = Math.min(now - lastFrameTime, 100);
    lastFrameTime = now;
    accumulator += frameDelta;

    while (accumulator >= FIXED_DT) {
      stepSimulation(now);
      accumulator -= FIXED_DT;
    }

    updateRemotePlayersVisuals();
    if (started) updateHUD();

    const camDist = 7.5;
    const camHeight = 2.6;
    const lookTargetY = player.y - 0.4;
    const horizDist = Math.cos(pitch) * camDist;
    const vertOffset = -Math.sin(pitch) * camDist;

    camera.position.set(
      player.x + Math.sin(yaw) * horizDist,
      lookTargetY + camHeight + vertOffset,
      player.z + Math.cos(yaw) * horizDist
    );
    camera.lookAt(player.x, lookTargetY, player.z);

    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);

  window.addEventListener("resize", () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
})();
