(function () {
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

  /* 3D Stickman Builder (Green for Player, Red for Enemies) */
  function createStickman(colorHex) {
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

  /* Save Data & Linear 100-Level Story Progression */
  const SAVE_KEY = "parkour_master_hyperform_save";
  let saveData = JSON.parse(localStorage.getItem(SAVE_KEY) || '{"chapter":1,"completedMissions":0}');
  let currentLevel = Math.min(100, Math.max(1, saveData.chapter || 1));

  if (currentLevel > 1) {
    playBtn.textContent = `CONTINUE CHAPTER ${currentLevel}`;
    resetBtn.classList.remove("hidden");
  }

  function persistSave() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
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

    updateStoryBanner(lvl, story);
  }

  /* Player Physics State (Bigger Hitboxes) */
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

  /* Input State (Keyboard + Touch) */
  const keys = {};
  const touchInput = { moveX: 0, moveY: 0, sprint: false };
  let yaw = 0;
  let pitch = -0.18;
  let started = false;
  let won = false;

  const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (!started && (e.code === "Enter" || e.code === "Space")) startGame();
    if (started && e.code === "Space") handleJump();
    if (started && e.code === "KeyR") respawn();
  });
  window.addEventListener("keyup", (e) => (keys[e.code] = false));

  canvas.addEventListener("click", () => {
    if (started && !isTouchDevice) canvas.requestPointerLock();
  });

  window.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement === canvas) {
      yaw -= e.movementX * 0.0022;
      pitch -= e.movementY * 0.0022;
      pitch = Math.max(-1.1, Math.min(0.65, pitch));
    }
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
    hudChapter.textContent = `CHAPTER ${currentLevel} / 100`;
    hudStats.textContent = `TIME: ${levelStats.elapsed.toFixed(1)}s | RESETS: ${levelStats.deaths}`;
    hudBeacons.textContent = `BEACONS: ${activeCP} / ${checkpoints.length} | 60 FPS SYNC`;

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
    buildLevel(currentLevel);
    titleScreen.style.display = "none";
    hud.style.display = "block";
    missionBox.style.display = "block";
    if (isTouchDevice) {
      touchUI.style.display = "block";
    } else {
      canvas.requestPointerLock();
    }
  }

  playBtn.onclick = startGame;
  resetBtn.onclick = () => {
    currentLevel = 1;
    saveData.chapter = 1;
    saveData.completedMissions = 0;
    persistSave();
    startGame();
  };

  /* Fixed 60 FPS Simulation Step */
  let simTick = 0;
  function stepSimulation() {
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
      saveData.completedMissions += passedMissions;
      if (currentLevel < 100) {
        saveData.chapter = currentLevel + 1;
      }
      persistSave();
      playTone(440, "triangle", 0.45, 880);
      showToast(`CHAPTER ${currentLevel} COMPLETE - ${passedMissions}/3 TRIALS`, "#ffbe0b");

      setTimeout(() => {
        if (currentLevel < 100) {
          currentLevel++;
          buildLevel(currentLevel);
        } else {
          showToast("THE SUMMIT IS RESTORED - ALL 100 CHAPTERS COMPLETE", "#00ff88");
        }
      }, 2200);
    }

    if (player.y < -22) {
      respawn();
    }

    playerRig.group.position.set(player.x, player.y - player.height, player.z);
    if (horizSpeed > 0.02) {
      const moveAngle = Math.atan2(-player.vx, -player.vz);
      playerRig.group.rotation.y = moveAngle;
      player.walkPhase += horizSpeed * 0.65;
    } else {
      playerRig.group.rotation.y = yaw;
    }
    animateStickman(playerRig, player.walkPhase, !player.ground, horizSpeed > 0.03);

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
      stepSimulation();
      accumulator -= FIXED_DT;
    }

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
