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
     10 DISTINCT WORLD ENVIRONMENTS (100 LEVELS PER WORLD = 1,000 LEVELS)
     ===================================================================== */
  const WORLDS = [
    {
      id: 1,
      name: "WORLD 1: ASHEN FOUNDRY",
      sky: 0x1a081d,
      fogDensity: 0.0042,
      hemiTop: 0xff77aa,
      hemiBottom: 0x221144,
      sunColor: 0xffaa55,
      sunOrb: 0xff5500,
      seaColor: 0xff2244,
      gridMain: 0xffaa00,
      gridSub: 0x880022,
      platNormal: 0x2b2d42,
      platEdge: 0x00ff88,
      platMoving: 0x9b5de5,
      lines: [
        "Step up to the Ashen Shrine behind you to adopt Chikorita as your companion.",
        "Every beacon you light restores power to the outer foundry grid.",
        "Long ago, runners crossed these catwalks to carry sparks to the upper spire.",
        "The lower struts are fracturing. Trust your momentum and watch the gaps.",
      ],
    },
    {
      id: 2,
      name: "WORLD 2: CYBER OCEAN",
      sky: 0x04192e,
      fogDensity: 0.0038,
      hemiTop: 0x00e5ff,
      hemiBottom: 0x041224,
      sunColor: 0x66f0ff,
      sunOrb: 0x00d4ff,
      seaColor: 0x0055aa,
      gridMain: 0x00ffff,
      gridSub: 0x002b55,
      platNormal: 0x102a43,
      platEdge: 0x00e5ff,
      platMoving: 0x0096c7,
      lines: [
        "Adopt Diggy at the Cyber Ocean Shrine—a cloudy transparent calcite crystal that boosts your leap!",
        "Keep your stride fluid—the sea below pulls down any runner who hesitates.",
        "Tidal turbines power the violet and cyan kinetic platforms.",
        "Ascend toward the orbital lighthouse at Level 100.",
      ],
    },
    {
      id: 3,
      name: "WORLD 3: TOXIC BIOSPHERE",
      sky: 0x091f12,
      fogDensity: 0.0046,
      hemiTop: 0x70ff75,
      hemiBottom: 0x0a1c0d,
      sunColor: 0xb5ff7d,
      sunOrb: 0x52ff00,
      seaColor: 0x1f8a2e,
      gridMain: 0x80ff00,
      gridSub: 0x0e4716,
      platNormal: 0x1b3320,
      platEdge: 0x70ff75,
      platMoving: 0x38b000,
      lines: [
        "Bio-luminescent spores drift above the emerald acid marshes.",
        "Red sentinels guard the filtration walkways. Use your Pet Pulse or stomp them to clear the path.",
        "Thermal vents launch runners high through the canopy mist.",
        "Reach the upper dome before the spore fog thickens.",
      ],
    },
    {
      id: 4,
      name: "WORLD 4: GLACIAL CITADEL",
      sky: 0x162b40,
      fogDensity: 0.0035,
      hemiTop: 0xd9f2ff,
      hemiBottom: 0x1b3652,
      sunColor: 0xffffff,
      sunOrb: 0xb8e6ff,
      seaColor: 0x4da6ff,
      gridMain: 0xe6f7ff,
      gridSub: 0x2a5c8a,
      platNormal: 0x2c4a66,
      platEdge: 0xa6e1fa,
      platMoving: 0x56cfe1,
      lines: [
        "Crystalline ice bridges span the frozen chasms of the Northern Spire.",
        "Adopt Frostlet to unlock a Triple Jump across the glacier.",
        "Golden thermal pads melt through the frost to boost your ascent.",
        "The summit beacon glitters through the sub-zero horizon.",
      ],
    },
    {
      id: 5,
      name: "WORLD 5: SOLAR CANYON",
      sky: 0x2b1205,
      fogDensity: 0.004,
      hemiTop: 0xffb703,
      hemiBottom: 0x3d1308,
      sunColor: 0xffd166,
      sunOrb: 0xff9f1c,
      seaColor: 0xd95d00,
      gridMain: 0xffbe0b,
      gridSub: 0x6b2400,
      platNormal: 0x42210b,
      platEdge: 0xffb703,
      platMoving: 0xf77f00,
      lines: [
        "Blazing solar flares illuminate the sandstone monoliths of the Canyon.",
        "Ancient sun-dials drive the moving bridges in relentless rhythm.",
        "Outrun the heat mirage and chain your leaps across the gorge.",
        "Only precision carries a runner to the Solar Altar.",
      ],
    },
    {
      id: 6,
      name: "WORLD 6: SYNTHWAVE HORIZON",
      sky: 0x240736,
      fogDensity: 0.0039,
      hemiTop: 0xff4dff,
      hemiBottom: 0x1a0529,
      sunColor: 0xff70a6,
      sunOrb: 0xff007f,
      seaColor: 0x7209b7,
      gridMain: 0xff00ff,
      gridSub: 0x3a0ca3,
      platNormal: 0x2b0947,
      platEdge: 0xff4dff,
      platMoving: 0xf72585,
      lines: [
        "Neon laser grids stretch endlessly beneath a magenta horizon.",
        "Every platform pulses in sync with the Hyperform mainframe.",
        "Red sentries patrol the retro-grid highways—pulse them down.",
        "Ride the synth-wave all the way to Level 100.",
      ],
    },
    {
      id: 7,
      name: "WORLD 7: OBSIDIAN ABYSS",
      sky: 0x08080c,
      fogDensity: 0.0048,
      hemiTop: 0x9d4edd,
      hemiBottom: 0x050508,
      sunColor: 0xc77dff,
      sunOrb: 0x5a189a,
      seaColor: 0x140b24,
      gridMain: 0x7b2cbf,
      gridSub: 0x10002b,
      platNormal: 0x16161d,
      platEdge: 0xc77dff,
      platMoving: 0x5a189a,
      lines: [
        "You have entered the Obsidian Abyss where only neon edges pierce the dark.",
        "Trust your spatial instinct—the void swallows every misstep.",
        "Beacons act as lighthouses across the pitch-black expanse.",
        "Keep moving forward; the eclipse yields to relentless runners.",
      ],
    },
    {
      id: 8,
      name: "WORLD 8: EMERALD SKY-TEMPLE",
      sky: 0x0d2622,
      fogDensity: 0.0037,
      hemiTop: 0x64dfdf,
      hemiBottom: 0x0b201d,
      sunColor: 0x80ffdb,
      sunOrb: 0x48bfe3,
      seaColor: 0x1b7a6e,
      gridMain: 0x64dfdf,
      gridSub: 0x0f4c45,
      platNormal: 0x183d37,
      platEdge: 0x80ffdb,
      platMoving: 0x4ea8de,
      lines: [
        "Floating jade sanctuaries drift high above the cloud sea.",
        "Ancient wind-chimes echo across the suspended temple bridges.",
        "Jade Wyrmling grants feather-light air glide between islands.",
        "The sky-temple gates open only to those who conquer all 100 trials.",
      ],
    },
    {
      id: 9,
      name: "WORLD 9: CRIMSON NEXUS",
      sky: 0x26040a,
      fogDensity: 0.0045,
      hemiTop: 0xff4d6d,
      hemiBottom: 0x1f0308,
      sunColor: 0xff758f,
      sunOrb: 0xff0a37,
      seaColor: 0x800f2f,
      gridMain: 0xff4d6d,
      gridSub: 0x590d22,
      platNormal: 0x330811,
      platEdge: 0xff758f,
      platMoving: 0xc9184a,
      lines: [
        "You have breached the Crimson Nexus—stronghold of the Red Sentinels.",
        "Sentinel patrols are faster and denser here than anywhere before.",
        "Every gap demands razor-sharp timing and fearless momentum.",
        "Break through the Nexus core to unlock the final realm.",
      ],
    },
    {
      id: 10,
      name: "WORLD 10: AETHERIUM INFINITY",
      sky: 0x1c1438,
      fogDensity: 0.0034,
      hemiTop: 0xffe169,
      hemiBottom: 0x24194a,
      sunColor: 0xfff3b0,
      sunOrb: 0xffd60a,
      seaColor: 0x5e35b1,
      gridMain: 0xffd60a,
      gridSub: 0x311b92,
      platNormal: 0x291d52,
      platEdge: 0xffd60a,
      platMoving: 0xb5179e,
      lines: [
        "Welcome to Aetherium Infinity—the celestial crown of Hyperform.",
        "Golden starlight illuminates the final 100 bridges of the universe.",
        "At Level 100 awaits the Golden Shrine and the Chosen Sovereign companion.",
        "Defeat the Sovereign Hyper-Titan to claim eternal legend.",
      ],
    },
  ];

  function getWorldConfig(worldNum) {
    return WORLDS[worldNum - 1] || WORLDS[0];
  }

  /* =====================================================================
     10 WORLD COMPANION PETS + CHOSEN SOVEREIGN + 5 BONUS COMPANION PETS
     ===================================================================== */
  const WORLD_PETS = [
    {
      world: 1,
      id: "chikorita",
      name: "CHIKORITA",
      perkText: "+12% Speed & Wide Beacon Magnet",
      color: 0x7ae582,
      accent: 0x2b9348,
      speedMult: 1.12,
      sprintMult: 1.12,
      jumpMult: 1.0,
      maxJumps: 2,
      coyoteBonus: 0,
      beaconRange: 7.8,
      bounceMult: 1.0,
      glideGravity: 1.0,
      pulseReach: 5.2,
      pulseCooldown: 26,
    },
    {
      world: 2,
      id: "diggy",
      name: "DIGGY (CALCITE)",
      perkText: "+15% Jump & Extended Coyote Time",
      color: 0xdff6ff,
      accent: 0x90e0ef,
      speedMult: 1.06,
      sprintMult: 1.08,
      jumpMult: 1.15,
      maxJumps: 2,
      coyoteBonus: 7,
      beaconRange: 5.5,
      bounceMult: 1.05,
      glideGravity: 0.94,
      pulseReach: 5.6,
      pulseCooldown: 24,
    },
    {
      world: 3,
      id: "shaper_mini",
      name: "SHAPER MINI",
      perkText: "+18% Sprint Speed & +15% Jump",
      color: 0x00ffe1,
      accent: 0x2b3440,
      speedMult: 1.12,
      sprintMult: 1.18,
      jumpMult: 1.15,
      maxJumps: 2,
      coyoteBonus: 3,
      beaconRange: 5.8,
      bounceMult: 1.08,
      glideGravity: 0.92,
      pulseReach: 6.0,
      pulseCooldown: 22,
    },
    {
      world: 4,
      id: "frostlet",
      name: "FROSTLET",
      perkText: "Triple Jump & +22% Air Control",
      color: 0xa6e1fa,
      accent: 0xffffff,
      speedMult: 1.14,
      sprintMult: 1.16,
      jumpMult: 1.12,
      maxJumps: 3,
      coyoteBonus: 3,
      beaconRange: 6.0,
      bounceMult: 1.08,
      glideGravity: 0.9,
      pulseReach: 6.2,
      pulseCooldown: 21,
    },
    {
      world: 5,
      id: "solis",
      name: "SOLIS",
      perkText: "+20% Speed & +20% Bounce Boost",
      color: 0xffb703,
      accent: 0xfb8500,
      speedMult: 1.2,
      sprintMult: 1.22,
      jumpMult: 1.14,
      maxJumps: 2,
      coyoteBonus: 3,
      beaconRange: 6.2,
      bounceMult: 1.2,
      glideGravity: 0.92,
      pulseReach: 6.6,
      pulseCooldown: 20,
    },
    {
      world: 6,
      id: "synth_bit",
      name: "SYNTH-BIT",
      perkText: "+25% Sprint & Wide Pulse Radius",
      color: 0xff4dff,
      accent: 0x00ffff,
      speedMult: 1.2,
      sprintMult: 1.25,
      jumpMult: 1.16,
      maxJumps: 2,
      coyoteBonus: 4,
      beaconRange: 6.5,
      bounceMult: 1.12,
      glideGravity: 0.9,
      pulseReach: 7.8,
      pulseCooldown: 18,
    },
    {
      world: 7,
      id: "umbra",
      name: "UMBRA",
      perkText: "Triple Jump & +25% Speed",
      color: 0x9d4edd,
      accent: 0xe0aaff,
      speedMult: 1.25,
      sprintMult: 1.26,
      jumpMult: 1.18,
      maxJumps: 3,
      coyoteBonus: 4,
      beaconRange: 6.8,
      bounceMult: 1.15,
      glideGravity: 0.88,
      pulseReach: 7.2,
      pulseCooldown: 17,
    },
    {
      world: 8,
      id: "jade_wyrm",
      name: "JADE WYRMLING",
      perkText: "+28% Jump & Feather Air Glide",
      color: 0x80ffdb,
      accent: 0x48bfe3,
      speedMult: 1.24,
      sprintMult: 1.26,
      jumpMult: 1.28,
      maxJumps: 2,
      coyoteBonus: 5,
      beaconRange: 7.2,
      bounceMult: 1.18,
      glideGravity: 0.78,
      pulseReach: 7.4,
      pulseCooldown: 16,
    },
    {
      world: 9,
      id: "crimson_spark",
      name: "CRIMSON SPARK",
      perkText: "+30% Speed & Rapid Pulse Cooldown",
      color: 0xff0a37,
      accent: 0xff758f,
      speedMult: 1.3,
      sprintMult: 1.32,
      jumpMult: 1.2,
      maxJumps: 2,
      coyoteBonus: 5,
      beaconRange: 7.5,
      bounceMult: 1.2,
      glideGravity: 0.86,
      pulseReach: 7.8,
      pulseCooldown: 12,
    },
    {
      world: 10,
      id: "aetherion",
      name: "AETHERION",
      perkText: "+32% Speed, +25% Jump & Triple Jump",
      color: 0xffd60a,
      accent: 0xfff3b0,
      speedMult: 1.32,
      sprintMult: 1.35,
      jumpMult: 1.25,
      maxJumps: 3,
      coyoteBonus: 6,
      beaconRange: 8.0,
      bounceMult: 1.22,
      glideGravity: 0.82,
      pulseReach: 8.2,
      pulseCooldown: 12,
    },
  ];

  // ============================================================
  // HYPERFORM BONUS PETS
  // Mewtwo, Mega Mewtwo X, Mega Mewtwo Y,
  // Greninja, and Mega Greninja (Custom Fan-Made Variant)
  // ============================================================
  const BONUS_PETS = {
    mewtwo: {
      world: 11,
      id: "mewtwo",
      name: "MEWTWO",
      type: "Psychic",
      rarity: "Legendary",
      unlock: "World 3 - Level 25",
      perkText: "+25% Speed, +30% Jump & Extended Pulse",
      color: 0xb58ad9,
      accent: 0x7b42b5,
      speedMult: 1.25,
      sprintMult: 1.28,
      jumpMult: 1.3,
      maxJumps: 2,
      coyoteBonus: 7,
      beaconRange: 8,
      bounceMult: 1.2,
      glideGravity: 0.82,
      pulseReach: 10,
      pulseCooldown: 12,
      specialAbility: "PSYCHIC PULSE",
      visualEffect: "Purple expanding psychic energy ring",
    },

    mega_mewtwo_x: {
      world: 12,
      id: "mega_mewtwo_x",
      name: "MEGA MEWTWO X",
      type: "Psychic / Fighting",
      rarity: "Mythical-tier",
      unlock: "World 6 - Level 50",
      perkText: "+35% Speed, Triple Jump & Mega Pulse",
      color: 0x9b78db,
      accent: 0x303080,
      speedMult: 1.35,
      sprintMult: 1.4,
      jumpMult: 1.35,
      maxJumps: 3,
      coyoteBonus: 9,
      beaconRange: 9,
      bounceMult: 1.3,
      glideGravity: 0.78,
      pulseReach: 12,
      pulseCooldown: 10,
      specialAbility: "MEGA PSYCHIC BURST",
      visualEffect: "Large purple-blue expanding energy wave",
    },

    mega_mewtwo_y: {
      world: 13,
      id: "mega_mewtwo_y",
      name: "MEGA MEWTWO Y",
      type: "Psychic",
      rarity: "Mythical-tier",
      unlock: "World 9 - Level 75",
      perkText: "+30% Speed, +45% Jump & Cosmic Pulse",
      color: 0xe6a2ff,
      accent: 0xff42d0,
      speedMult: 1.3,
      sprintMult: 1.38,
      jumpMult: 1.45,
      maxJumps: 3,
      coyoteBonus: 10,
      beaconRange: 10,
      bounceMult: 1.35,
      glideGravity: 0.72,
      pulseReach: 15,
      pulseCooldown: 8,
      specialAbility: "COSMIC PSYCHIC PULSE",
      visualEffect: "Pink-purple cosmic energy explosion",
    },

    greninja: {
      world: 14,
      id: "greninja",
      name: "GRENINJA",
      type: "Water / Dark",
      rarity: "Legendary",
      unlock: "World 2 - Level 50",
      perkText: "+28% Speed, Triple Jump & Water Shuriken",
      color: 0x168bd2,
      accent: 0xff3030,
      speedMult: 1.28,
      sprintMult: 1.32,
      jumpMult: 1.35,
      maxJumps: 3,
      coyoteBonus: 8,
      beaconRange: 9,
      bounceMult: 1.25,
      glideGravity: 0.78,
      pulseReach: 12,
      pulseCooldown: 11,
      specialAbility: "WATER SHURIKEN",
      visualEffect: "Spinning blue water shuriken",
    },

    mega_greninja: {
      world: 15,
      id: "mega_greninja",
      name: "MEGA GRENINJA",
      type: "Water / Dark",
      rarity: "Mythical-tier",
      unlock: "World 7 - Level 75",
      perkText: "+45% Speed, +50% Jump & Mega Shuriken",
      color: 0x164bba,
      accent: 0xff1744,
      speedMult: 1.45,
      sprintMult: 1.5,
      jumpMult: 1.5,
      maxJumps: 3,
      coyoteBonus: 12,
      beaconRange: 12,
      bounceMult: 1.5,
      glideGravity: 0.65,
      pulseReach: 17,
      pulseCooldown: 7,
      specialAbility: "MEGA WATER SHURIKEN",
      visualEffect: "Large spinning blue-red energy shuriken",
    },
  };

  // ============================================================
  // PET MODEL DESIGN SPECIFICATIONS
  // ============================================================
  const BONUS_PET_MODEL_DESIGNS = {
    mewtwo: {
      body: "Purple humanoid psychic creature",
      head: "Large smooth head with glowing eyes",
      tail: "Long curved purple tail",
      accessories: "Floating psychic energy orb",
      aura: "Soft glowing purple aura",
    },
    mega_mewtwo_x: {
      body: "Muscular humanoid body",
      head: "Distinctive Mega Mewtwo X silhouette",
      details: "Purple and dark blue accents",
      accessories: "Floating psychic energy",
      aura: "Intense blue-purple aura",
    },
    mega_mewtwo_y: {
      body: "Slim elegant humanoid body",
      head: "Large distinctive head shape",
      details: "Light purple and pink accents",
      accessories: "Floating cosmic particles",
      aura: "Bright pink-purple psychic aura",
    },
    greninja: {
      body: "Blue ninja frog-like creature",
      head: "Greninja-inspired head",
      details: "Red eyes and white tongue scarf",
      accessories: "Spinning water shuriken",
      aura: "Blue water aura",
    },
    mega_greninja: {
      body: "Powerful dark blue ninja frog",
      head: "Enhanced Greninja-inspired silhouette",
      details: "Bright red and blue accents",
      accessories: "Large energy shuriken",
      aura: "Powerful blue-red aura",
    },
  };

  // ============================================================
  // SHRINE UNLOCK LOCATIONS (World-Level -> Bonus Pet ID)
  // ============================================================
  const BONUS_PET_UNLOCKS = {
    "2-50": "greninja",
    "3-25": "mewtwo",
    "6-50": "mega_mewtwo_x",
    "7-75": "mega_greninja",
    "9-75": "mega_mewtwo_y",
  };

  const CHOSEN_SOVEREIGN_PET = {
    world: 10,
    id: "chosen_sovereign",
    name: "CHOSEN SOVEREIGN",
    perkText: "+40% Speed, +30% Jump, Triple Jump & 2x Boss Pulse",
    color: 0xffd60a,
    accent: 0x00ffff,
    speedMult: 1.4,
    sprintMult: 1.42,
    jumpMult: 1.3,
    maxJumps: 3,
    coyoteBonus: 8,
    beaconRange: 9.0,
    bounceMult: 1.25,
    glideGravity: 0.78,
    pulseReach: 9.2,
    pulseCooldown: 10,
  };

  const DEFAULT_PET_PERKS = {
    world: 0,
    id: "none",
    name: "NONE (VISIT SHRINE)",
    perkText: "BASE RUNNER STATS",
    color: 0x00ff88,
    accent: 0x00d4ff,
    speedMult: 1.0,
    sprintMult: 1.0,
    jumpMult: 1.0,
    maxJumps: 2,
    coyoteBonus: 0,
    beaconRange: 5.0,
    bounceMult: 1.0,
    glideGravity: 1.0,
    pulseReach: 0,
    pulseCooldown: 24,
  };

  function getPetSpec(petIdOrWorld, isChosen = false) {
    if (isChosen || petIdOrWorld === "chosen_sovereign") {
      return CHOSEN_SOVEREIGN_PET;
    }
    if (typeof petIdOrWorld === "string") {
      if (petIdOrWorld === "none" || petIdOrWorld === "") return DEFAULT_PET_PERKS;
      if (BONUS_PETS[petIdOrWorld]) return BONUS_PETS[petIdOrWorld];
      const worldMatch = WORLD_PETS.find((p) => p.id === petIdOrWorld);
      if (worldMatch) return worldMatch;
      const numericFromStr = Number(petIdOrWorld);
      if (!Number.isNaN(numericFromStr)) {
        petIdOrWorld = numericFromStr;
      } else {
        return DEFAULT_PET_PERKS;
      }
    }
    if (typeof petIdOrWorld === "number") {
      if (petIdOrWorld <= 0) return DEFAULT_PET_PERKS;
      if (petIdOrWorld > 10) {
        const bonusByWorld = Object.values(BONUS_PETS).find((p) => p.world === petIdOrWorld);
        if (bonusByWorld) return bonusByWorld;
      }
      return WORLD_PETS[petIdOrWorld - 1] || WORLD_PETS[0];
    }
    return DEFAULT_PET_PERKS;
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
      this._connRef = null;
      this._connListener = null;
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

    async createRoom(inputSettings = {}, playerName = "RUNNER", charType = "stickman", world = 1, level = 1) {
      try {
        const user = this._requireUser();
        await this.leaveRoom();

        const cleanSettings = settings(inputSettings);
        const code = randomCode(6);
        const safeName = String(playerName || "RUNNER").slice(0, 16) || "RUNNER";
        const initialRoom = json({
          code,
          hostId: user.uid,
          protocol: this.protocol,
          settings: cleanSettings,
          activeWorld: world,
          activeLevel: level,
          createdAt: Date.now(),
          players: {
            [user.uid]: {
              name: safeName,
              charType,
              world,
              level,
              x: 0,
              y: 0.85,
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

    async joinRoom(rawCode, playerName = "RUNNER", charType = "stickman") {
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

        const roomWorld = room.activeWorld || 1;
        const roomLevel = room.activeLevel || 1;
        const safeName = String(playerName || "RUNNER").slice(0, 16) || "RUNNER";

        await roomRef.child(`players/${user.uid}`).set(
          json({
            name: safeName,
            charType,
            world: roomWorld,
            level: roomLevel,
            x: 0,
            y: 0.85,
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

    async quickJoin(playerName = "RUNNER", charType = "stickman", world = 1, level = 1) {
      try {
        this._requireUser();
        const snap = await this.db
          .ref(this.collection)
          .orderByChild("settings/isPublic")
          .equalTo(true)
          .limitToFirst(20)
          .get();

        if (!snap.exists()) {
          return await this.createRoom(
            { name: `${playerName}'s Room`, isPublic: true, maxPlayers: 4 },
            playerName,
            charType,
            world,
            level
          );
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
          return await this.joinRoom(openCode, playerName, charType);
        }
        return await this.createRoom(
          { name: `${playerName}'s Room`, isPublic: true, maxPlayers: 4 },
          playerName,
          charType,
          world,
          level
        );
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

      this._connRef = this.db.ref(".info/connected");
      this._connListener = this._connRef.on("value", (snap) => {
        if (snap.val() === true && this.playerRef) {
          this.playerRef.onDisconnect().remove();
          if (started) {
            broadcastLocalPlayerState(performance.now(), false, true);
          }
        }
      });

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
      } catch (err) {
        console.warn("Multiplayer sync rejected:", err);
        showToast(`SYNC ERROR: ${err.code || err.message}`, "#ff2244");
      }
    }

    async deleteRoom() {
      const user = this._requireUser();
      if (!this.roomRef || !this.roomData) return;
      if (this.roomData.hostId !== user.uid) {
        throw new Error("Only the room creator can delete this room.");
      }

      const refToDelete = this.roomRef;
      if (this._connRef && this._connListener) {
        this._connRef.off("value", this._connListener);
      }
      if (this.roomRef && this._listener) {
        this.roomRef.off("value", this._listener);
      }

      this.roomCode = null;
      this.roomData = null;
      this.roomRef = null;
      this.playerRef = null;
      this._listener = null;
      this._connRef = null;
      this._connListener = null;
      this._saveLocalSession(null);

      await refToDelete.remove();
      this.onChange(null);
    }
    async leaveRoom() {
      const user = this.auth.currentUser;
      if (this._connRef && this._connListener) {
        this._connRef.off("value", this._connListener);
      }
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
      this._connRef = null;
      this._connListener = null;
      this._saveLocalSession(null);
      this.onChange(null);
    }
  }

  /* DOM References */
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const hudChapter = document.getElementById("hudChapter");
  const hudStats = document.getElementById("hudStats");
  const hudPerks = document.getElementById("hudPerks");
  const hudBeacons = document.getElementById("hudBeacons");
  const bossHud = document.getElementById("bossHud");
  const bossHpFill = document.getElementById("bossHpFill");
  const bossSubtext = document.getElementById("bossSubtext");
  const missionBox = document.getElementById("missionBox");
  const missionList = document.getElementById("missionList");
  const storyBanner = document.getElementById("storyBanner");
  const toast = document.getElementById("toast");
  const touchUI = document.getElementById("touchUI");
  const joyBase = document.getElementById("joyBase");
  const joyKnob = document.getElementById("joyKnob");
  const btnAttack = document.getElementById("btnAttack");
  const btnJump = document.getElementById("btnJump");
  const btnSprint = document.getElementById("btnSprint");
  const titleScreen = document.getElementById("titleScreen");
  const playBtn = document.getElementById("playBtn");
  const howToPlayBtn = document.getElementById("howToPlayBtn");
  const patchNotesBtn = document.getElementById("patchNotesBtn");
  const resetBtn = document.getElementById("resetBtn");

  /* Character Selector Buttons */
  const charStickmanBtn = document.getElementById("charStickmanBtn");
  const charShaperBtn = document.getElementById("charShaperBtn");
  const charPingusBtn = document.getElementById("charPingusBtn");

  /* Top Toolbar Tab Buttons */
  const tabAccountBtn = document.getElementById("tabAccountBtn");
  const tabMpBtn = document.getElementById("tabMpBtn");
  const tabLbBtn = document.getElementById("tabLbBtn");
  const tabTitleBtn = document.getElementById("tabTitleBtn");
  const accountStatusText = document.getElementById("accountStatusText");
  const signOutBtn = document.getElementById("signOutBtn");

  /* How To Play & Patch Notes Modal References */
  const howToPlayModal = document.getElementById("howToPlayModal");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const patchNotesModal = document.getElementById("patchNotesModal");
  const closePatchBtn = document.getElementById("closePatchBtn");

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
  const deleteRoomBtn = document.getElementById("deleteRoomBtn");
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

  /* Account & Cloud Save State (10 Worlds x 100 Levels + Equipped Bonus Pets) */
  let currentUser = null;
  let accountData = {
    name: "GUEST",
    world: 1,
    level: 1,
    completedMissions: 0,
    totalTime: 0,
    equippedPet: null,
    unlockedBonusPets: [],
  };
  let currentWorld = 1;
  let currentLevel = 1;
  let selectedCharacter = "stickman";
  let authMode = "login";
  let mpSession = null;

  function isAccountSignedIn() {
    return Boolean(firebaseConfigured && currentUser);
  }

  /* =====================================================================
     TOP TOOLBAR & MODAL SWITCHER
     ===================================================================== */
 function closeAllOnlineTabs() {
    if (authModal) authModal.style.display = "none";
    if (mpModal) mpModal.style.display = "none";
    if (leaderboardBox) leaderboardBox.style.display = "none";
    if (howToPlayModal) howToPlayModal.style.display = "none";
    if (patchNotesModal) patchNotesModal.style.display = "none";
    if (v2WardrobeModal) v2WardrobeModal.style.display = "none";
    if (tabAccountBtn) tabAccountBtn.classList.remove("active-tab");
    if (tabMpBtn) tabMpBtn.classList.remove("active-tab");
    if (tabLbBtn) tabLbBtn.classList.remove("active-tab");
    if (tabPetsBtn) tabPetsBtn.classList.remove("active-tab");
  }

  function openOnlineTab(tabName) {
    const alreadyOpen =
      (tabName === "account" && authModal.style.display === "flex") ||
      (tabName === "mp" && mpModal.style.display === "flex") ||
      (tabName === "lb" && leaderboardBox.style.display === "flex") ||
      (tabName === "guide" && howToPlayModal && howToPlayModal.style.display === "flex") ||
      (tabName === "patch" && patchNotesModal && patchNotesModal.style.display === "flex");

    closeAllOnlineTabs();
    if (alreadyOpen) return;

    if (tabName === "guide" && howToPlayModal) {
      howToPlayModal.style.display = "flex";
    } else if (tabName === "patch" && patchNotesModal) {
      patchNotesModal.style.display = "flex";
    } else if (tabName === "account") {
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
      leaderboardBox.style.display = "flex";
      tabLbBtn.classList.add("active-tab");
      loadLeaderboard();
    }
  }

  if (howToPlayBtn) howToPlayBtn.onclick = () => openOnlineTab("guide");
  if (closeGuideBtn) closeGuideBtn.onclick = closeAllOnlineTabs;
  if (patchNotesBtn) patchNotesBtn.onclick = () => openOnlineTab("patch");
  if (closePatchBtn) closePatchBtn.onclick = closeAllOnlineTabs;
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
    bossHud.classList.add("hidden");
    missionBox.style.display = "none";
    touchUI.style.display = "none";
    storyBanner.style.display = "none";
    tabTitleBtn.classList.add("hidden");
    v2TimerEl.style.display = "none";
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
      const roomW = room.activeWorld || 1;
      const roomL = room.activeLevel || 1;

      tabMpBtn.textContent = `ROOM: ${room.code} (${entries.length}/${maxP})`;
      mpActiveRoomPanel.classList.remove("hidden");
      const isHost = currentUser && room.hostId === currentUser.uid;
      if (deleteRoomBtn) deleteRoomBtn.classList.toggle("hidden", !isHost);
      mpSetupPanel.classList.add("hidden");
      activeRoomCode.textContent = room.code;
      activeRoomCount.textContent = `(${entries.length} / ${maxP} PLAYERS)`;
      mpRoomStatus.textContent = `Connected to "${room.settings?.name || "Multiplayer"}" — Co-op Stage: W${roomW}-L${roomL}`;

      roomPlayerList.innerHTML = entries
        .map(
          ([uid, p]) =>
            `<div>${p.name || "RUNNER"} [${(p.charType || "stickman").toUpperCase()}] — World ${p.world || roomW}, Level ${p.level || roomL}${uid === room.hostId ? " [HOST]" : ""}</div>`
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
        accountData.name,
        selectedCharacter,
        currentWorld,
        currentLevel
      );
      showToast(`ROOM ${code} CREATED`, "#00ff88");
      if (!started) {
        startGame();
      } else {
        broadcastLocalPlayerState(performance.now(), false, true);
      }
    } catch (_) {}
  };

  joinCodeBtn.onclick = async () => {
    if (!mpSession) return;
    mpError.textContent = "";
    try {
      const code = await mpSession.joinRoom(mpJoinCode.value, accountData.name, selectedCharacter);
      showToast(`JOINED ROOM ${code}`, "#00ff88");
      if (!started) {
        startGame();
      } else {
        broadcastLocalPlayerState(performance.now(), false, true);
      }
    } catch (_) {}
  };

  quickJoinBtn.onclick = async () => {
    if (!mpSession) return;
    mpError.textContent = "";
    try {
      const code = await mpSession.quickJoin(accountData.name, selectedCharacter, currentWorld, currentLevel);
      showToast(`CONNECTED TO ROOM ${code}`, "#00ff88");
      if (!started) {
        startGame();
      } else {
        broadcastLocalPlayerState(performance.now(), false, true);
      }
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
if (deleteRoomBtn) {
    deleteRoomBtn.onclick = async () => {
      if (!mpSession) return;
      mpError.textContent = "";
      try {
        await mpSession.deleteRoom();
        showToast("ROOM DELETED", "#ff0a37");
      } catch (err) {
        mpError.textContent = err.message || "Could not delete room.";
      }
    };
  }
  
  function refreshAccountModalView(mode = "login") {
    authError.textContent = "";
    if (isAccountSignedIn()) {
      accountProfilePanel.classList.remove("hidden");
      accountGuestPanel.classList.add("hidden");
      profName.textContent = accountData.name;
      profChapter.textContent = `World ${accountData.world} / 10 — Level ${accountData.level} / 100`;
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
    const hasProgress = currentWorld > 1 || currentLevel > 1;
    if (isAccountSignedIn()) {
      accountStatusText.textContent = `${accountData.name} (W${accountData.world}-L${accountData.level})`;
      accountStatusText.style.color = "#00ff88";
      tabAccountBtn.textContent = `ACCOUNT (${accountData.name})`;
      signOutBtn.classList.remove("hidden");
      playBtn.textContent = hasProgress
        ? `CONTINUE (WORLD ${currentWorld} - LVL ${currentLevel})`
        : "PLAY (WORLD 1 - LVL 1)";
      if (hasProgress) {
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
          world: Math.min(10, Math.max(1, d.world || 1)),
          level: Math.min(100, Math.max(1, d.level || d.chapter || 1)),
          completedMissions: d.completedMissions || 0,
          totalTime: d.totalTime || 0,
          equippedPet: d.equippedPet && BONUS_PETS[d.equippedPet] ? d.equippedPet : null,
          unlockedBonusPets: Array.isArray(d.unlockedBonusPets)
            ? d.unlockedBonusPets.filter((id) => Boolean(BONUS_PETS[id]))
            : [],
        };
        if (accountData.equippedPet) {
          savedBonusPetId = accountData.equippedPet;
        }
      } else {
        const fallbackName =
          (user.displayName || "RUNNER")
            .toUpperCase()
            .replace(/[^A-Z0-9 _-]/g, "")
            .slice(0, 16) || "RUNNER";
        accountData = {
          name: fallbackName,
          world: 1,
          level: 1,
          completedMissions: 0,
          totalTime: 0,
          equippedPet: null,
          unlockedBonusPets: [],
        };
        await rtdb.ref(`users/${user.uid}`).set({
          name: accountData.name,
          world: accountData.world,
          level: accountData.level,
          completedMissions: accountData.completedMissions,
          totalTime: accountData.totalTime,
          updatedAt: firebase.database.ServerValue.TIMESTAMP,
        });
      }
      if (!mpSession || !mpSession.roomCode) {
        currentWorld = accountData.world;
        currentLevel = accountData.level;
      }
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
    const overallStage = (accountData.world - 1) * 100 + accountData.level;
    const rankScore = overallStage * 10000 + accountData.completedMissions;

    try {
      const userPayload = {
        name: accountData.name,
        world: accountData.world,
        level: accountData.level,
        completedMissions: accountData.completedMissions,
        totalTime: cleanTime,
        updatedAt: firebase.database.ServerValue.TIMESTAMP,
      };
      if (savedBonusPetId && BONUS_PETS[savedBonusPetId]) {
        userPayload.equippedPet = savedBonusPetId;
      }
      if (Array.isArray(accountData.unlockedBonusPets) && accountData.unlockedBonusPets.length > 0) {
        userPayload.unlockedBonusPets = accountData.unlockedBonusPets;
      }

      await rtdb.ref(`users/${currentUser.uid}`).set(userPayload);

      await rtdb.ref(`leaderboard/${currentUser.uid}`).set({
        name: accountData.name,
        world: accountData.world,
        level: accountData.level,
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
          world: 1,
          level: 1,
          completedMissions: 0,
          totalTime: 0,
          equippedPet: null,
          unlockedBonusPets: [],
        };
        await rtdb.ref(`users/${cred.user.uid}`).set({
          name: accountData.name,
          world: accountData.world,
          level: accountData.level,
          completedMissions: accountData.completedMissions,
          totalTime: accountData.totalTime,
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
    savedBonusPetId = null;
    accountData = {
      name: "GUEST",
      world: 1,
      level: 1,
      completedMissions: 0,
      totalTime: 0,
      equippedPet: null,
      unlockedBonusPets: [],
    };
    currentWorld = 1;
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
        if (started) buildStage(currentWorld, currentLevel);
      } else {
        if (mpSession) await mpSession.leaveRoom();
        savedBonusPetId = null;
        accountData = {
          name: "GUEST",
          world: 1,
          level: 1,
          completedMissions: 0,
          totalTime: 0,
          equippedPet: null,
          unlockedBonusPets: [],
        };
        currentWorld = 1;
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
        lbStatus.textContent = "No records yet. Complete World 1 Level 1 to claim Rank #1.";
        return;
      }

      const entries = [];
      snapshot.forEach((child) => {
        entries.push({ uid: child.key, ...child.val() });
      });
      entries.reverse();

      lbStatus.textContent = "Ranked by World, Level & Trials Completed";
      entries.forEach((d, idx) => {
        const li = document.createElement("li");
        if (d.uid === currentUser.uid) li.className = "self";
        li.innerHTML = `
          <span><span class="lb-rank">#${idx + 1}</span>${d.name || "RUNNER"}</span>
          <span class="lb-meta">W${d.world || 1}-L${d.level || 1} | ${d.trials || 0} TRIALS</span>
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

  /* Scene & Dynamic World Lighting */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a081d);
  scene.fog = new THREE.FogExp2(0x1a081d, 0.0042);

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

  /* Celestial Sun/Planet & Stars */
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xff5500, fog: false });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(25, 24, 24), sunMat);
  sunMesh.position.set(160, 110, -280);
  scene.add(sunMesh);

  const starGeo = new THREE.BufferGeometry();
  const starVerts = [];
  for (let i = 0; i < 1200; i++) {
    starVerts.push((Math.random() - 0.5) * 900, Math.random() * 300 + 20, (Math.random() - 0.5) * 900);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starVerts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8 })));

  /* Dynamic World Hazard Sea & Grid */
  const seaMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), seaMat);
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -25;
  scene.add(lava);

  let grid = new THREE.GridHelper(1600, 100, 0xffaa00, 0x880022);
  grid.position.y = -24.9;
  scene.add(grid);

  function applyWorldEnvironment(worldCfg) {
    scene.background = new THREE.Color(worldCfg.sky);
    scene.fog = new THREE.FogExp2(worldCfg.sky, worldCfg.fogDensity);
    hemiLight.color.setHex(worldCfg.hemiTop);
    hemiLight.groundColor.setHex(worldCfg.hemiBottom);
    sunLight.color.setHex(worldCfg.sunColor);
    sunMat.color.setHex(worldCfg.sunOrb);
    seaMat.color.setHex(worldCfg.seaColor);

    scene.remove(grid);
    grid = new THREE.GridHelper(1600, 100, worldCfg.gridMain, worldCfg.gridSub);
    grid.position.y = -24.9;
    scene.add(grid);
  }

  /* Floating Callsign Sprite for Multiplayer Runners & Boss */
  function createNameTagSprite(labelText, borderColor = "#00ff88") {
    const tagCanvas = document.createElement("canvas");
    tagCanvas.width = 320;
    tagCanvas.height = 64;
    const ctx = tagCanvas.getContext("2d");
    ctx.fillStyle = "rgba(9, 4, 20, 0.82)";
    ctx.fillRect(12, 12, 296, 40);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 296, 40);
    ctx.fillStyle = borderColor;
    ctx.font = "bold 20px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, 160, 33);

    const tex = new THREE.CanvasTexture(tagCanvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.8, 0.8, 1);
    sprite.position.y = 2.85;
    return sprite;
  }

  /* =====================================================================
     CHARACTER BUILDERS: NEON STICKMAN, SHAPER & PINGUS THE DINGUS
     ===================================================================== */
  function createStickman(colorHex, labelName = "", borderColor = "#00ff88") {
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
      group.add(createNameTagSprite(labelName, borderColor));
    }

    return { group, leftArm, rightArm, leftLeg, rightLeg, halo: null, isPingus: false };
  }

  function createShaperRig(labelName = "", borderColor = "#00ffe1") {
    const group = new THREE.Group();

    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x00ffe1 });
    const headDarkMat = new THREE.MeshStandardMaterial({
      color: 0x08161a,
      roughness: 0.45,
      metalness: 0.3,
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x2c3645,
      emissive: 0x3b2c1a,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      metalness: 0.2,
    });

    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), cyanGlowMat);
    halo.scale.set(1.0, 1.0, 0.85);
    halo.position.y = 2.42;
    group.add(halo);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), headDarkMat);
    head.position.y = 1.92;
    head.castShadow = true;
    group.add(head);

    const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.05);
    const leftEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
    leftEye.position.set(-0.12, 1.95, -0.34);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
    rightEye.position.set(0.12, 1.95, -0.34);
    group.add(rightEye);

    const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.56, 1.15, 4), cloakMat);
    cloak.rotation.y = Math.PI / 4;
    cloak.position.y = 1.05;
    cloak.castShadow = true;
    group.add(cloak);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.32, 1.45, 0);
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.32, 1.45, 0);
    group.add(rightArm);

    function makeShaperLeg(x) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.62, 0);
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), cyanGlowMat);
      legMesh.position.y = -0.31;
      pivot.add(legMesh);
      group.add(pivot);
      return pivot;
    }

    const leftLeg = makeShaperLeg(-0.22);
    const rightLeg = makeShaperLeg(0.22);

    if (labelName) {
      group.add(createNameTagSprite(labelName, borderColor));
    }

    return { group, leftArm, rightArm, leftLeg, rightLeg, halo, isPingus: false };
  }

  function createPingusRig(labelName = "", borderColor = "#ff9f1c") {
    const group = new THREE.Group();

    const metalDarkMat = new THREE.MeshStandardMaterial({
      color: 0x263238,
      metalness: 0.72,
      roughness: 0.32,
    });
    const bellySteelMat = new THREE.MeshStandardMaterial({
      color: 0xdce7f2,
      metalness: 0.45,
      roughness: 0.35,
    });
    const orangeMetalMat = new THREE.MeshStandardMaterial({
      color: 0xff8c00,
      emissive: 0x662200,
      emissiveIntensity: 0.25,
      metalness: 0.5,
      roughness: 0.35,
    });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilRedMat = new THREE.MeshBasicMaterial({ color: 0xff1e38 });
    const antennaBulbMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.15, 0.72), metalDarkMat);
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.85, 0.08), bellySteelMat);
    belly.position.set(0, 0.92, -0.36);
    group.add(belly);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.62), metalDarkMat);
    head.position.set(0, 1.82, 0);
    head.rotation.z = 0.08;
    head.castShadow = true;
    group.add(head);

    const antennaPivot = new THREE.Group();
    antennaPivot.position.set(0.08, 2.1, 0);
    antennaPivot.rotation.z = -0.32;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), bellySteelMat);
    stalk.position.y = 0.22;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), antennaBulbMat);
    bulb.position.y = 0.45;
    antennaPivot.add(stalk, bulb);
    group.add(antennaPivot);

    const bigEye = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14), eyeWhiteMat);
    bigEye.rotation.x = Math.PI / 2;
    bigEye.position.set(-0.17, 1.9, -0.32);
    group.add(bigEye);

    const bigPupil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 10), pupilRedMat);
    bigPupil.rotation.x = Math.PI / 2;
    bigPupil.position.set(-0.14, 1.93, -0.33);
    group.add(bigPupil);

    const smallEye = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 14), eyeWhiteMat);
    smallEye.rotation.x = Math.PI / 2;
    smallEye.position.set(0.18, 1.82, -0.32);
    group.add(smallEye);

    const smallPupil = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 10), pupilRedMat);
    smallPupil.rotation.x = Math.PI / 2;
    smallPupil.position.set(0.2, 1.79, -0.33);
    group.add(smallPupil);

    const upperBeak = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.38), orangeMetalMat);
    upperBeak.position.set(0, 1.72, -0.46);
    group.add(upperBeak);

    const lowerBeak = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.32), orangeMetalMat);
    lowerBeak.position.set(0, 1.61, -0.43);
    lowerBeak.rotation.x = 0.18;
    group.add(lowerBeak);

    function makeFlipper(x, tiltZ) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 1.42, 0);
      pivot.rotation.z = tiltZ;
      const flipperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.34), metalDarkMat);
      flipperMesh.position.y = -0.32;
      flipperMesh.castShadow = true;
      pivot.add(flipperMesh);
      group.add(pivot);
      return pivot;
    }

    const leftArm = makeFlipper(-0.5, 0.25);
    const rightArm = makeFlipper(0.5, -0.25);

    function makePenguinFoot(x) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.38, 0);
      const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 8), orangeMetalMat);
      ankle.position.y = -0.12;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.48), orangeMetalMat);
      foot.position.set(0, -0.31, -0.08);
      pivot.add(ankle, foot);
      group.add(pivot);
      return pivot;
    }

    const leftLeg = makePenguinFoot(-0.24);
    const rightLeg = makePenguinFoot(0.24);

    if (labelName) {
      group.add(createNameTagSprite(labelName, borderColor));
    }

    return {
      group,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      halo: null,
      antenna: antennaPivot,
      isPingus: true,
    };
  }

  function buildRunnerRig(charType, labelName = "") {
    if (charType === "shaper") {
      return createShaperRig(labelName, "#00ffe1");
    }
    if (charType === "pingus") {
      return createPingusRig(labelName, "#ff9f1c");
    }
    return createStickman(0x00ff66, labelName, "#00ff88");
  }

  function animateStickman(rig, phase, isAirborne, isMoving) {
    if (rig.halo) {
      rig.halo.position.y = 2.42 + Math.sin(phase * 0.5) * 0.04;
    }
    if (rig.isPingus) {
      if (rig.antenna) {
        rig.antenna.rotation.z = -0.32 + Math.sin(phase * 1.4) * 0.22;
      }
      if (isAirborne) {
        rig.leftArm.rotation.z = 1.1 + Math.sin(phase * 2.5) * 0.35;
        rig.rightArm.rotation.z = -1.1 - Math.sin(phase * 2.5) * 0.35;
        rig.leftLeg.rotation.x = 0.4;
        rig.rightLeg.rotation.x = -0.4;
      } else if (isMoving) {
        const waddle = Math.sin(phase * 1.2);
        rig.leftArm.rotation.z = 0.35 + waddle * 0.35;
        rig.rightArm.rotation.z = -0.35 + waddle * 0.35;
        rig.leftLeg.rotation.x = -waddle * 0.75;
        rig.rightLeg.rotation.x = waddle * 0.75;
      } else {
        rig.leftArm.rotation.z = 0.25;
        rig.rightArm.rotation.z = -0.25;
        rig.leftLeg.rotation.x *= 0.8;
        rig.rightLeg.rotation.x *= 0.8;
      }
      return;
    }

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

  let playerRig = buildRunnerRig(selectedCharacter);
  scene.add(playerRig.group);

  function setSelectedCharacter(charType) {
    if (charType === "shaper") selectedCharacter = "shaper";
    else if (charType === "pingus") selectedCharacter = "pingus";
    else selectedCharacter = "stickman";

    if (charStickmanBtn) charStickmanBtn.classList.toggle("active-char", selectedCharacter === "stickman");
    if (charShaperBtn) charShaperBtn.classList.toggle("active-char", selectedCharacter === "shaper");
    if (charPingusBtn) charPingusBtn.classList.toggle("active-char", selectedCharacter === "pingus");

    scene.remove(playerRig.group);
    playerRig = buildRunnerRig(selectedCharacter);
    playerRig.group.position.set(player.x, player.y - player.height, player.z);
    scene.add(playerRig.group);

    if (mpSession && mpSession.roomCode && started) {
      broadcastLocalPlayerState(performance.now(), false, true);
    }
  }

  if (charStickmanBtn) charStickmanBtn.onclick = () => setSelectedCharacter("stickman");
  if (charShaperBtn) charShaperBtn.onclick = () => setSelectedCharacter("shaper");
  if (charPingusBtn) charPingusBtn.onclick = () => setSelectedCharacter("pingus");

  /* =====================================================================
     3D COMPANION PET MODELS (10 WORLD PETS + CHOSEN + 5 BONUS PETS)
     ===================================================================== */
  let activePetId = 0; // Numeric world ID (0..10) OR bonus pet string ID
  let hasChosenPet = false;
  let savedBonusPetId = null;
  let petPulseTimer = 0;
  let activePetMesh = null;
  const petPos = { x: 0, y: 3.5, z: 1.5, bobPhase: 0 };

  function hasActivePet() {
    if (hasChosenPet) return true;
    if (typeof activePetId === "string") return Boolean(BONUS_PETS[activePetId]);
    return typeof activePetId === "number" && activePetId > 0;
  }

  function createShurikenMesh(primaryColor, accentColor, scale = 1.0) {
    const shuriken = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: accentColor });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      emissive: primaryColor,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), coreMat);
    hub.rotation.x = Math.PI / 2;
    shuriken.add(hub);

    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 4), bladeMat);
      const angle = (i * Math.PI) / 2;
      blade.position.set(Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0);
      blade.rotation.z = angle - Math.PI / 2;
      shuriken.add(blade);
    }

    shuriken.scale.set(scale, scale, scale);
    return shuriken;
  }

  function createPetModel(spec) {
    const petGroup = new THREE.Group();

    if (spec.id === "chikorita") {
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8ce99a, roughness: 0.4 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b9348, roughness: 0.35 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd90429 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), bodyMat);
      body.scale.set(0.95, 1.25, 0.95);
      petGroup.add(body);

      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 6), leafMat);
      leaf.position.set(0, 0.65, 0.12);
      leaf.rotation.x = -0.55;
      petGroup.add(leaf);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
      eyeL.position.set(-0.16, 0.18, -0.36);
      petGroup.add(eyeL);

      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
      eyeR.position.set(0.16, 0.18, -0.36);
      petGroup.add(eyeR);
    } else if (spec.id === "diggy") {
      const calciteMat = new THREE.MeshPhysicalMaterial({
        color: 0xeaf8ff,
        emissive: 0x66c2e0,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.62,
        roughness: 0.25,
        metalness: 0.05,
      });

      const rhomboidGeo = new THREE.BoxGeometry(0.85, 0.58, 0.48);
      const posAttr = rhomboidGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const y = posAttr.getY(i);
        const z = posAttr.getZ(i);
        posAttr.setX(i, posAttr.getX(i) + y * 0.48 + z * 0.25);
      }
      rhomboidGeo.computeVertexNormals();

      const crystal = new THREE.Mesh(rhomboidGeo, calciteMat);
      const edges = new THREE.EdgesGeometry(rhomboidGeo);
      const wireframe = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
      );
      crystal.add(wireframe);

      const innerCloud = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
      );
      crystal.add(innerCloud);
      petGroup.add(crystal);
    } else if (spec.id === "shaper_mini") {
      const miniShaper = createShaperRig();
      miniShaper.group.scale.set(0.48, 0.48, 0.48);
      petGroup.add(miniShaper.group);
    } else if (spec.id === "chosen_sovereign") {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd60a })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.06, 12, 28),
        new THREE.MeshBasicMaterial({ color: 0x00ffff })
      );
      halo.rotation.x = Math.PI / 2;
      petGroup.add(core, halo);
    } else if (spec.id === "mewtwo") {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xd9c2f0,
        emissive: 0x5a2a82,
        emissiveIntensity: 0.25,
        roughness: 0.35,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.accent,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd500f9 });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.56, 12), bodyMat);
      torso.position.y = 0.02;
      petGroup.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), bodyMat);
      head.position.set(0, 0.44, -0.02);
      petGroup.add(head);

      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), bodyMat);
      earL.position.set(-0.12, 0.64, 0);
      const earR = earL.clone();
      earR.position.x = 0.12;
      petGroup.add(earL, earR);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
      eyeL.position.set(-0.09, 0.45, -0.21);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.09;
      petGroup.add(eyeL, eyeR);

      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 10, 20, Math.PI * 1.25), tailMat);
      tail.position.set(0, -0.1, 0.28);
      tail.rotation.y = Math.PI / 2;
      petGroup.add(tail);

      const psychicOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xe040fb, transparent: true, opacity: 0.85 })
      );
      psychicOrb.position.set(0.36, 0.22, -0.18);
      petGroup.add(psychicOrb);

      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.035, 10, 28),
        new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.75 })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = -0.28;
      petGroup.add(aura);
    } else if (spec.id === "mega_mewtwo_x") {
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0xe2d4f5,
        emissive: 0x3b2870,
        emissiveIntensity: 0.25,
        roughness: 0.3,
      });
      const darkBlueMat = new THREE.MeshStandardMaterial({
        color: spec.accent,
        emissive: 0x4c35a6,
        emissiveIntensity: 0.4,
        roughness: 0.3,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });

      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.32), armorMat);
      chest.position.y = 0.05;
      petGroup.add(chest);

      const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), darkBlueMat);
      shoulderL.position.set(-0.32, 0.24, 0);
      const shoulderR = shoulderL.clone();
      shoulderR.position.x = 0.32;
      petGroup.add(shoulderL, shoulderR);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), armorMat);
      head.position.set(0, 0.48, -0.02);
      petGroup.add(head);

      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 8), darkBlueMat);
      hornL.position.set(-0.15, 0.68, 0.08);
      hornL.rotation.set(-0.45, 0, 0.28);
      const hornR = hornL.clone();
      hornR.position.x = 0.15;
      hornR.rotation.z = -0.28;
      petGroup.add(hornL, hornR);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.04), eyeMat);
      eyeL.position.set(-0.09, 0.49, -0.22);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.09;
      petGroup.add(eyeL, eyeR);

      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 18, Math.PI * 1.15), darkBlueMat);
      tail.position.set(0, -0.1, 0.26);
      tail.rotation.y = Math.PI / 2;
      petGroup.add(tail);

      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.045, 10, 28),
        new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.85 })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = -0.28;
      petGroup.add(aura);
    } else if (spec.id === "mega_mewtwo_y") {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xf4dcff,
        emissive: 0x8e35b8,
        emissiveIntensity: 0.3,
        roughness: 0.25,
      });
      const pinkMat = new THREE.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.52, 12), bodyMat);
      torso.position.y = 0.02;
      petGroup.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 16), bodyMat);
      head.position.set(0, 0.44, -0.02);
      petGroup.add(head);

      const headCrest = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 10, 22, Math.PI * 1.15), pinkMat);
      headCrest.position.set(0, 0.66, 0.22);
      headCrest.rotation.y = Math.PI / 2;
      petGroup.add(headCrest);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
      eyeL.position.set(-0.08, 0.45, -0.2);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.08;
      petGroup.add(eyeL, eyeR);

      for (let i = 0; i < 4; i++) {
        const mote = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.07, 0),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? spec.color : spec.accent })
        );
        const a = (i * Math.PI) / 2;
        mote.position.set(Math.cos(a) * 0.48, 0.25 + (i % 2) * 0.2, Math.sin(a) * 0.48);
        petGroup.add(mote);
      }

      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.04, 10, 28),
        new THREE.MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.85 })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = -0.26;
      petGroup.add(aura);
    } else if (spec.id === "greninja") {
      const ninjaBlueMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: 0x093a66,
        emissiveIntensity: 0.3,
        roughness: 0.32,
      });
      const scarfMat = new THREE.MeshStandardMaterial({
        color: 0xffcdd2,
        emissive: 0xd81b60,
        emissiveIntensity: 0.2,
        roughness: 0.4,
      });
      const redEyeMat = new THREE.MeshBasicMaterial({ color: spec.accent });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.48, 12), ninjaBlueMat);
      torso.position.y = 0.0;
      petGroup.add(torso);

      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 10, 20), scarfMat);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.y = 0.24;
      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.46), scarfMat);
      scarfTail.position.set(0.08, 0.2, 0.28);
      scarfTail.rotation.x = -0.25;
      petGroup.add(scarfRing, scarfTail);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), ninjaBlueMat);
      head.position.set(0, 0.44, -0.02);
      petGroup.add(head);

      const finL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), ninjaBlueMat);
      finL.position.set(-0.2, 0.56, 0.05);
      finL.rotation.z = 0.65;
      const finR = finL.clone();
      finR.position.x = 0.2;
      finR.rotation.z = -0.65;
      petGroup.add(finL, finR);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.04), redEyeMat);
      eyeL.position.set(-0.1, 0.46, -0.21);
      eyeL.rotation.z = -0.2;
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.1;
      eyeR.rotation.z = 0.2;
      petGroup.add(eyeL, eyeR);

      const shuriken = createShurikenMesh(0x00e5ff, 0xffffff, 0.9);
      shuriken.position.set(0, 0.12, 0.34);
      petGroup.add(shuriken);
      petGroup.userData.shuriken = shuriken;
    } else if (spec.id === "mega_greninja") {
      const darkNinjaMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: 0x0a1f5c,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      });
      const crimsonAccentMat = new THREE.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 0.5,
        roughness: 0.25,
      });
      const glowCyanMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.54, 12), darkNinjaMat);
      torso.position.y = 0.02;
      petGroup.add(torso);

      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 10, 22), crimsonAccentMat);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.y = 0.26;
      const scarfTailL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.58), crimsonAccentMat);
      scarfTailL.position.set(-0.14, 0.24, 0.34);
      scarfTailL.rotation.set(-0.22, -0.25, 0);
      const scarfTailR = scarfTailL.clone();
      scarfTailR.position.x = 0.14;
      scarfTailR.rotation.y = 0.25;
      petGroup.add(scarfRing, scarfTailL, scarfTailR);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), darkNinjaMat);
      head.position.set(0, 0.48, -0.02);
      petGroup.add(head);

      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), crimsonAccentMat);
      crest.position.set(0, 0.72, 0);
      const finL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), darkNinjaMat);
      finL.position.set(-0.24, 0.6, 0.04);
      finL.rotation.z = 0.72;
      const finR = finL.clone();
      finR.position.x = 0.24;
      finR.rotation.z = -0.72;
      petGroup.add(crest, finL, finR);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.04), glowCyanMat);
      eyeL.position.set(-0.11, 0.5, -0.23);
      eyeL.rotation.z = -0.24;
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.11;
      eyeR.rotation.z = 0.24;
      petGroup.add(eyeL, eyeR);

      const megaShuriken = createShurikenMesh(0x00e5ff, spec.accent, 1.35);
      megaShuriken.position.set(0, 0.15, 0.42);
      petGroup.add(megaShuriken);
      petGroup.userData.shuriken = megaShuriken;

      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.05, 10, 28),
        new THREE.MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.85 })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = -0.28;
      petGroup.add(aura);
    } else {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, spec.world % 2),
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.color,
          emissiveIntensity: 0.45,
          roughness: 0.25,
        })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.04, 10, 24),
        new THREE.MeshBasicMaterial({ color: spec.accent })
      );
      ring.rotation.x = Math.PI / 2.4;
      petGroup.add(core, ring);
    }

    return petGroup;
  }

  function equipCompanionPet(petIdOrWorld, isChosen = false) {
    hasChosenPet = Boolean(isChosen || petIdOrWorld === "chosen_sovereign");

    if (typeof petIdOrWorld === "string" && BONUS_PETS[petIdOrWorld]) {
      activePetId = petIdOrWorld;
      savedBonusPetId = petIdOrWorld;
    } else if (hasChosenPet) {
      activePetId = 10;
    } else if (typeof petIdOrWorld === "number") {
      activePetId = petIdOrWorld;
    } else {
      const resolved = getPetSpec(petIdOrWorld, false);
      activePetId = resolved.id === "none" ? 0 : resolved.world;
    }

    if (activePetMesh) {
      scene.remove(activePetMesh);
      activePetMesh = null;
    }

    if (hasActivePet()) {
      const spec = getPetSpec(activePetId, hasChosenPet);
      activePetMesh = createPetModel(spec);
      petPos.x = player.x + 1.2;
      petPos.y = player.y - 0.5;
      petPos.z = player.z + 1.2;
      activePetMesh.position.set(petPos.x, petPos.y, petPos.z);
      scene.add(activePetMesh);
    }

    if (btnAttack) {
      if (isTouchDevice && hasActivePet()) btnAttack.classList.remove("hidden");
      else btnAttack.classList.add("hidden");
    }
  }

  /* Render Room Peers in 3D Scene (Synced Co-Op Stage) */
  const multiplayerGroup = new THREE.Group();
  scene.add(multiplayerGroup);

  const remotePlayers = new Map();
  let lastNetSyncTime = 0;

  function syncRemotePlayersFromRoom(room) {
    if (room && room.activeWorld && room.activeLevel) {
      if (room.activeWorld !== currentWorld || room.activeLevel !== currentLevel) {
        currentWorld = room.activeWorld;
        currentLevel = room.activeLevel;
        if (started) {
          buildStage(currentWorld, currentLevel);
          showToast(`CO-OP STAGE: WORLD ${currentWorld} - LEVEL ${currentLevel}`, "#00d4ff");
        }
      }
    }

    const activeIds = new Set();
    if (room && room.players && currentUser) {
      for (const [uid, val] of Object.entries(room.players)) {
        if (uid === currentUser.uid) continue;
        activeIds.add(uid);

        const remoteCharType = val.charType || "stickman";
        let rp = remotePlayers.get(uid);
        if (!rp || rp.charType !== remoteCharType) {
          if (rp) multiplayerGroup.remove(rp.rig.group);
          const rig = buildRunnerRig(remoteCharType, val.name || "RUNNER");
          rig.group.position.set(val.x || 0, val.y || 0, val.z || 0);
          multiplayerGroup.add(rig.group);
          rp = {
            rig,
            charType: remoteCharType,
            targetX: val.x || 0,
            targetY: val.y || 0,
            targetZ: val.z || 0,
            targetRotY: val.rotY || 0,
            airborne: Boolean(val.airborne),
            moving: Boolean(val.moving),
            world: val.world || 1,
            level: val.level || 1,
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
          rp.world = val.world || 1;
          rp.level = val.level || 1;
        }
        rp.rig.group.visible = true;
      }
    }

    for (const [uid, rp] of remotePlayers.entries()) {
      if (!activeIds.has(uid)) {
        multiplayerGroup.remove(rp.rig.group);
        remotePlayers.delete(uid);
      }
    }
  }

  function broadcastLocalPlayerState(now, isMoving, force = false) {
    if (!mpSession || !mpSession.roomCode || !started) return;
    if (!force && now - lastNetSyncTime < 75) return;
    lastNetSyncTime = now;

    mpSession.syncPlayerState({
      name: String(accountData.name || "RUNNER").slice(0, 16) || "RUNNER",
      charType: selectedCharacter,
      world: currentWorld,
      level: currentLevel,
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
      g.position.x += (rp.targetX - g.position.x) * 0.25;
      g.position.y += (rp.targetY - g.position.y) * 0.25;
      g.position.z += (rp.targetZ - g.position.z) * 0.25;
      g.rotation.y = rp.targetRotY;
      if (rp.moving) rp.phase += 0.22;
      animateStickman(rp.rig, rp.phase, rp.airborne, rp.moving);
    });
  }

  window.addEventListener("beforeunload", () => {
    if (mpSession && mpSession.playerRef) mpSession.playerRef.remove();
  });

  /* Seeded PRNG */
  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Level Objects, Pet Shrine & Final Boss State */
  const levelGroup = new THREE.Group();
  scene.add(levelGroup);

  /* =====================================================================
     HYPERFORM V2.0 MODULE (Wardrobe, Star Core, Crumble/Boost,
     Particles, Speedrun Timer, UID-Locked Dev Hook)
     ===================================================================== */
  const DEV_UID = "gCATlfZnawNax8tF3iwfELNXoBO2";
  let v2CrumblePads = [];
  let v2BoostPads = [];
  let v2TrailTick = 0;

  // 1. Top Toolbar Pet Wardrobe (Unlock-gated by player progress)
  const tabPetsBtn = document.getElementById("tabPetsBtn");

  const v2WardrobeModal = document.createElement("div");
  v2WardrobeModal.id = "petWardrobeModal";
  v2WardrobeModal.style.cssText =
    "display:none;position:fixed;inset:0;z-index:950;background:rgba(10,8,28,0.84);" +
    "align-items:center;justify-content:center;font-family:Courier New,monospace;color:#fff";

  const v2WardrobeCard = document.createElement("div");
  v2WardrobeCard.style.cssText =
    "background:#161233;border:2px solid #ffd60a;padding:18px;width:min(620px,92vw);max-height:80vh;overflow-y:auto";
  v2WardrobeCard.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">' +
    '<span style="color:#ffd60a;font-weight:bold;letter-spacing:2px">PET WARDROBE (V2.0)</span>' +
    '<button id="petWardrobeClose" style="background:#ff0a37;color:#fff;border:none;padding:4px 10px;cursor:pointer;font-weight:bold">X</button></div>' +
    '<div id="petWardrobeGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px"></div>';
  v2WardrobeModal.appendChild(v2WardrobeCard);
  document.body.appendChild(v2WardrobeModal);

  function getHighestStageReached() {
    const saved = (accountData.world - 1) * 100 + accountData.level;
    const live = (currentWorld - 1) * 100 + currentLevel;
    return Math.max(saved, live);
  }

  function getPetUnlockInfo(pet) {
    if (pet.id === "chosen_sovereign") {
      return { unlocked: hasChosenPet || getHighestStageReached() >= 1000, label: "W10-L100" };
    }
    if (BONUS_PETS[pet.id]) {
      const entry = Object.entries(BONUS_PET_UNLOCKS).find(([, id]) => id === pet.id);
      if (entry) {
        const [w, l] = entry[0].split("-").map(Number);
        const reqStage = (w - 1) * 100 + l;
        const unlocked =
          accountData.unlockedBonusPets.includes(pet.id) || getHighestStageReached() >= reqStage;
        return { unlocked, label: `W${w}-L${l}` };
      }
      return { unlocked: accountData.unlockedBonusPets.includes(pet.id), label: pet.unlock || "BONUS" };
    }
    // World Pets unlock at the start of their World (World 1 = W1-L1, World 2 = W2-L1, etc.)
    const reqStage = (pet.world - 1) * 100 + 1;
    return { unlocked: getHighestStageReached() >= reqStage, label: `W${pet.world}-L1` };
  }

  function renderV2WardrobeGrid() {
    const gridEl = document.getElementById("petWardrobeGrid");
    if (!gridEl) return;
    gridEl.innerHTML = "";
    const activeSpec = getPetSpec(activePetId, hasChosenPet);

    [...WORLD_PETS, ...Object.values(BONUS_PETS), CHOSEN_SOVEREIGN_PET].forEach((pet) => {
      const isEq = pet.id === activeSpec.id;
      const { unlocked, label } = getPetUnlockInfo(pet);

      const tile = document.createElement("button");
      tile.disabled = !unlocked;
      tile.style.cssText =
        `text-align:left;padding:10px;background:${isEq ? "#2c2260" : unlocked ? "#1f1942" : "#120e24"};` +
        `border:2px solid ${isEq ? "#00ff66" : unlocked ? "#4e4480" : "#2c2640"};` +
        `color:${unlocked ? "#fff" : "#666"};cursor:${unlocked ? "pointer" : "not-allowed"};` +
        `opacity:${unlocked ? "1" : "0.6"};font-family:inherit`;
      tile.innerHTML =
        `<div style="font-weight:bold;color:${unlocked ? "#ffd60a" : "#777"};font-size:12px">${pet.name}</div>` +
        `<div style="font-size:10px;color:${unlocked ? "#00ffff" : "#555"};margin-top:4px">${pet.perkText}</div>` +
        `<div style="font-size:10px;margin-top:6px;color:${isEq ? "#00ff66" : unlocked ? "#aaa" : "#ff4d6d"}">` +
        `${isEq ? "EQUIPPED" : unlocked ? "CLICK TO EQUIP" : `LOCKED — ${label}`}</div>`;

      if (unlocked) {
        tile.onclick = () => {
          if (pet.id === "chosen_sovereign") {
            equipCompanionPet(10, true);
          } else if (BONUS_PETS[pet.id]) {
            equipCompanionPet(pet.id, false);
            if (!accountData.unlockedBonusPets.includes(pet.id)) accountData.unlockedBonusPets.push(pet.id);
            accountData.equippedPet = pet.id;
          } else {
            savedBonusPetId = null;
            accountData.equippedPet = null;
            equipCompanionPet(pet.world, false);
          }
          if (isAccountSignedIn()) saveAccountProgressToCloud();
          renderV2WardrobeGrid();
        };
      }
      gridEl.appendChild(tile);
    });
  }

  if (tabPetsBtn) {
    tabPetsBtn.onclick = () => {
      closeAllOnlineTabs();
      renderV2WardrobeGrid();
      v2WardrobeModal.style.display = "flex";
      tabPetsBtn.classList.add("active-tab");
    };
  }
  v2WardrobeCard.querySelector("#petWardrobeClose").onclick = () => {
    v2WardrobeModal.style.display = "none";
    if (tabPetsBtn) tabPetsBtn.classList.remove("active-tab");
  };
  // 2. Particle Bursts & Pet Trails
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

  // 3. Speedrun Timer & PB Tracker (hidden on title screen, top:64px clears SIGN OUT)
  const v2TimerEl = document.createElement("div");
  v2TimerEl.id = "hyperformTimer";
  v2TimerEl.style.cssText =
    "display:none;position:fixed;top:64px;right:14px;z-index:900;background:#161233;" +
    "border:2px solid #00ff66;color:#00ff66;padding:6px 12px;font-family:Courier New,monospace;font-size:13px;font-weight:bold;user-select:none";
  document.body.appendChild(v2TimerEl);

  const v2Timer = (() => {
    let startTime = performance.now(), bestMs = null;
    const fmt = (ms) => (ms / 1000).toFixed(2) + "s";
    return {
      reset(w, l) { startTime = performance.now(); const s = localStorage.getItem(`hf_best_${w}_${l}`); bestMs = s ? Number(s) : null; },
      tick() { if (!started || won) return; const e = performance.now() - startTime; v2TimerEl.textContent = bestMs ? `TIME: ${fmt(e)} | PB: ${fmt(bestMs)}` : `TIME: ${fmt(e)}`; },
      finish(w, l) {
        const e = performance.now() - startTime;
        if (!bestMs || e < bestMs) {
          bestMs = e; localStorage.setItem(`hf_best_${w}_${l}`, String(e));
          if (isAccountSignedIn() && rtdb) rtdb.ref(`users/${currentUser.uid}/bestTimes/w${w}_l${l}`).set(e);
        }
      },
    };
  })();

  // 4. The Star Core Boss Builder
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

  // 5. UID-Locked Developer Hook
  window.skipToStage = function (stageNumber = 1000, saveToCloud = false) {
    if (!currentUser || currentUser.uid !== DEV_UID) {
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

  let platforms = [];
  let checkpoints = [];
  let enemies = [];
  let goalOrb = null;
  let shrinePedestal = null;
  let shrinePetMesh = null;
  let shrinePetSpec = null;
  let finalBoss = null;
  let bossShockwaves = [];
  let pulseRings = [];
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

  function addPlatform(x, y, z, w, h, d, type = "normal", worldCfg = WORLDS[0], moveAxis = null, moveRange = 0, moveSpeed = 0) {
    const colors = {
      normal: worldCfg.platNormal,
      start: 0x00ff88,
      checkpoint: 0x00d4ff,
      bounce: 0xffbe0b,
      moving: worldCfg.platMoving,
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
    const lineColor = type === "normal" ? worldCfg.platEdge : 0xffffff;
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

  function generateMissions(totalPlatforms, isBossStage = false) {
    const targetTime = Math.max(14, Math.round(totalPlatforms * 1.55));
    if (isBossStage) {
      return [
        {
          id: "chosen",
          label: "Chosen Companion: Adopt Chosen Sovereign",
          check: () => hasChosenPet,
          progress: () => (hasChosenPet ? "ADOPTED" : "LOCKED"),
        },
        {
          id: "flawless",
          label: "Unbroken Stride: 0 falls or hits",
          check: () => levelStats.deaths === 0,
          progress: () => `${levelStats.deaths} resets`,
        },
        {
          id: "titan",
          label: "Titan Slayer: Defeat Sovereign Hyper-Titan",
          check: () => Boolean(finalBoss && finalBoss.defeated),
          progress: () => (finalBoss && finalBoss.defeated ? "SLAIN" : "ACTIVE"),
        },
      ];
    }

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
        label: "Sentinel Slay: Defeat 1+ red stickman",
        check: () => levelStats.stomps >= 1,
        progress: () => `${levelStats.stomps} defeated`,
      },
    ];
  }

  let storyTimeout = null;
  function updateStoryBanner(worldCfg, lvl) {
    let line;
    if (shrinePetSpec) {
      if (lvl === 1) {
        line = `The ${worldCfg.name} Shrine awaits behind you—adopt ${shrinePetSpec.name} (${shrinePetSpec.perkText})!`;
      } else {
        line = `A Legendary Shrine awaits behind you—adopt ${shrinePetSpec.name} (${shrinePetSpec.perkText})!`;
      }
    } else {
      line = worldCfg.lines[(lvl - 1) % worldCfg.lines.length];
    }
    storyBanner.style.display = "block";
    storyBanner.style.opacity = "1";
    storyBanner.innerHTML = `<div class="story-header">${worldCfg.name} // LEVEL ${lvl} OF 100</div>"${line}"`;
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
    setTimeout(() => (toast.style.opacity = "0"), 2100);
  }

  /* Build Any of the 1,000 Stages (10 Worlds x 100 Levels) */
  function buildStage(worldNum, lvl) {
    while (levelGroup.children.length > 0) {
      levelGroup.remove(levelGroup.children[0]);
    }
    platforms = [];
    checkpoints = [];
    enemies = [];
    goalOrb = null;
    v2CrumblePads = [];
    v2BoostPads = [];
    v2Timer.reset(worldNum, lvl);

    const isWorldStart = lvl === 1;
    const stageKey = `${worldNum}-${lvl}`;
    const bonusPetIdForStage = BONUS_PET_UNLOCKS[stageKey] || null;

    if (savedBonusPetId && BONUS_PETS[savedBonusPetId]) {
      equipCompanionPet(savedBonusPetId, false);
    } else {
      const startingPetTier = isWorldStart ? worldNum - 1 : worldNum;
      equipCompanionPet(startingPetTier, false);
    }
    petPulseTimer = 0;

    shrinePedestal = null;
    shrinePetMesh = null;
    shrinePetSpec = null;
    finalBoss = null;
    bossShockwaves = [];
    pulseRings = [];
    bossHud.classList.add("hidden");

    const worldCfg = getWorldConfig(worldNum);
    applyWorldEnvironment(worldCfg);

    const uniqueStageIndex = (worldNum - 1) * 100 + lvl;
    const rand = mulberry32(uniqueStageIndex * 7919);

    const levelDifficulty = Math.min(1, (lvl - 1) / 99);
    const worldBoost = (worldNum - 1) * 0.03;
    const difficulty = Math.min(1, levelDifficulty * 0.85 + worldBoost);
    const stepCount = Math.min(36, 10 + Math.floor(lvl * 0.24) + Math.floor(worldNum * 0.4));

    let cx = 0;
    let cy = 0;
    let cz = 0;

    addPlatform(0, 0, 0, 15, 2, 15, "start", worldCfg);
    spawnPoint.x = 0;
    spawnPoint.y = 3.2;
    spawnPoint.z = 0;

    if (isWorldStart || bonusPetIdForStage) {
      shrinePetSpec = bonusPetIdForStage
        ? getPetSpec(bonusPetIdForStage, false)
        : getPetSpec(worldNum, false);

      const shrineArch = new THREE.Group();
      shrineArch.position.set(0, 1.0, 5.2);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.8, 2.2),
        new THREE.MeshStandardMaterial({ color: worldCfg.platNormal, metalness: 0.6, roughness: 0.3 })
      );
      base.position.y = 0.4;
      shrineArch.add(base);

      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.14, 16, 32),
        new THREE.MeshBasicMaterial({ color: shrinePetSpec.color })
      );
      haloRing.position.set(0, 2.5, 0.6);
      shrineArch.add(haloRing);
      levelGroup.add(shrineArch);

      shrinePedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.3, 1.1, 16),
        new THREE.MeshStandardMaterial({
          color: shrinePetSpec.color,
          emissive: shrinePetSpec.color,
          emissiveIntensity: 0.35,
        })
      );
      shrinePedestal.position.set(0, 1.55, 2.8);
      levelGroup.add(shrinePedestal);

      shrinePetMesh = createPetModel(shrinePetSpec);
      shrinePetMesh.position.set(0, 2.8, 2.8);
      levelGroup.add(shrinePetMesh);
    }

    for (let i = 1; i <= stepCount; i++) {
      const isCheckpoint = i % 8 === 0 && i < stepCount - 2;
      const gapZ = 13 + rand() * (5 + difficulty * 4.5);
      const offsetX = (rand() - 0.5) * (10 + difficulty * 9);
      const deltaY = (rand() - 0.35) * (3 + difficulty * 2.2);

      cz -= gapZ;
      cx = Math.max(-28, Math.min(28, cx + offsetX));
      cy = Math.max(-8, cy + deltaY);

      if (isCheckpoint) {
        addPlatform(cx, cy, cz, 12, 2, 12, "checkpoint", worldCfg);
        continue;
      }

      const size = Math.max(4.4, 8.2 - difficulty * 3.2 - rand() * 1.1);
      const roll = rand();

      if ((worldNum > 1 || lvl >= 3) && roll < 0.22 + difficulty * 0.14) {
        const axis = rand() > 0.4 ? "x" : "y";
        const range = axis === "x" ? 6 + rand() * 6 : 3 + rand() * 3;
        const speed = 0.022 + difficulty * 0.016;
        addPlatform(cx, cy, cz, size + 1.0, 1.5, size + 1.0, "moving", worldCfg, axis, range, speed);
      } else if ((worldNum > 1 || lvl >= 2) && roll < 0.36 + difficulty * 0.1) {
        addPlatform(cx, cy, cz, size + 1.4, 1.5, size + 1.4, "bounce", worldCfg);
        cz -= 16 + rand() * 6;
        cy += 11 + rand() * 4;
        const landPlat = addPlatform(cx, cy, cz, size + 1.8, 1.5, size + 1.8, "normal", worldCfg);
        if (rand() < 0.55) {
          spawnEnemyOnPlatform(landPlat, 0.045 + difficulty * 0.045);
        }
        i++;
      } else {
        const plat = addPlatform(cx, cy, cz, size, 1.5, size, "normal", worldCfg);
        if (worldNum >= 2 && i % 7 === 0) {
          const mat = new THREE.MeshStandardMaterial({ color: 0xff8c00, roughness: 0.5 });
          const m = new THREE.Mesh(new THREE.BoxGeometry(size, 0.9, size), mat);
          m.position.set(cx, cy, cz);
          levelGroup.add(m);
          v2CrumblePads.push({ mesh: m, mat, x: cx, y: cy, z: cz, w: size, d: size, state: "idle", timer: 0 });
        } else if (worldNum >= 2 && i % 9 === 0) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 3.6), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
          m.position.set(cx, cy + 0.85, cz);
          levelGroup.add(m);
          v2BoostPads.push({ mesh: m, x: cx, y: cy, z: cz, power: 0.72 });
        }
        if (i >= 2 && rand() < 0.34 + difficulty * 0.22) {
          spawnEnemyOnPlatform(plat, 0.04 + difficulty * 0.05);
        }
      }
    }

    cz -= 16;
    cy += 2;

    const isFinalBossStage = worldNum === 10 && lvl === 100;

    if (isFinalBossStage) {
      const arenaZ = cz - 18;
      addPlatform(cx, cy, arenaZ, 44, 2.5, 44, "normal", worldCfg);

      const shrineGroup = new THREE.Group();
      shrineGroup.position.set(cx, cy + 1.25, arenaZ - 16);

      const shrineRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.2, 0.2, 16, 36),
        new THREE.MeshBasicMaterial({ color: 0xffd60a })
      );
      shrineRing.position.set(0, 3.8, -1.0);
      shrineGroup.add(shrineRing);
      levelGroup.add(shrineGroup);

      shrinePedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.8, 1.5, 16),
        new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x0088aa, emissiveIntensity: 0.4 })
      );
      shrinePedestal.position.set(cx, cy + 2.0, arenaZ - 9);
      levelGroup.add(shrinePedestal);

      shrinePetSpec = CHOSEN_SOVEREIGN_PET;
      shrinePetMesh = createPetModel(CHOSEN_SOVEREIGN_PET);
      shrinePetMesh.position.set(cx, cy + 3.4, arenaZ - 9);
      levelGroup.add(shrinePetMesh);

      const starCore = createStarCoreBoss(levelGroup, cx, cy + 4.8, arenaZ + 6);
      finalBoss = {
        rig: { group: starCore.g },
        starCore,
        isStarCore: true,
        arenaX: cx,
        arenaY: cy + 1.25,
        arenaZ: arenaZ,
        hp: 100,
        maxHp: 100,
        phase: 0,
        attackCooldown: 120,
        defeated: false,
      };

      bossHud.classList.remove("hidden");
      bossHpFill.style.width = "100%";
      bossSubtext.textContent = "APPROACH THE SHRINE TO ADOPT THE CHOSEN SOVEREIGN PET!";
    } else {
      addPlatform(cx, cy, cz, 16, 2, 16, "goal", worldCfg);
    }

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
    missions = generateMissions(stepCount, isFinalBossStage);

    if (mpSession && mpSession.roomData) {
      syncRemotePlayersFromRoom(mpSession.roomData);
    }
    if (mpSession && mpSession.roomCode && started) {
      broadcastLocalPlayerState(performance.now(), false, true);
    }

    updateStoryBanner(worldCfg, lvl);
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
      leaderboardBox.style.display === "flex" ||
      (howToPlayModal && howToPlayModal.style.display === "flex") ||
      (patchNotesModal && patchNotesModal.style.display === "flex")
    ) {
      if (e.code === "Escape") closeAllOnlineTabs();
      return;
    }
    keys[e.code] = true;
    if (!started && (e.code === "Enter" || e.code === "Space")) startGame();
    if (started && e.code === "Space") handleJump();
    if (started && e.code === "KeyF") performPetPulse();
    if (started && e.code === "KeyR") respawn();
    if (e.code === "KeyL") openOnlineTab("lb");
    if (e.code === "KeyM") openOnlineTab("mp");
  });
  window.addEventListener("keyup", (e) => (keys[e.code] = false));

  let isMouseDragging = false;
  let mouseDownX = 0;
  let mouseDownY = 0;
  let prevMouseX = 0;
  let prevMouseY = 0;

  canvas.addEventListener("mousedown", (e) => {
    if (!started || isTouchDevice) return;
    isMouseDragging = true;
    mouseDownX = e.clientX;
    mouseDownY = e.clientY;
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

  window.addEventListener("mouseup", (e) => {
    if (isMouseDragging && e.button === 0) {
      const dragDist = Math.hypot(e.clientX - mouseDownX, e.clientY - mouseDownY);
      if (dragDist < 6 && hasActivePet()) {
        performPetPulse();
      }
    }
    isMouseDragging = false;
  });

  function handleJump() {
    const pet = getPetSpec(activePetId, hasChosenPet);
    if (player.ground || player.coyoteTimer > 0) {
      player.vy = 0.49 * pet.jumpMult;
      player.ground = false;
      player.coyoteTimer = 0;
      player.jumpsLeft = pet.maxJumps - 1;
      playTone(260, "sine", 0.14, 520);
    } else if (player.jumpsLeft > 0) {
      player.vy = 0.45 * pet.jumpMult;
      player.jumpsLeft--;
      levelStats.doubleJumps++;
      playTone(380, "triangle", 0.16, 720);
    }
  }

  function spawnPetPulseRing(spec) {
    const px = player.x;
    const py = player.y - player.height + 0.25;
    const pz = player.z;

    if (spec.id === "greninja" || spec.id === "mega_greninja") {
      const isMega = spec.id === "mega_greninja";
      const shurikenVisual = createShurikenMesh(spec.color, spec.accent, isMega ? 1.8 : 1.3);
      shurikenVisual.rotation.x = -Math.PI / 2;
      shurikenVisual.position.set(px, py + 0.15, pz);
      levelGroup.add(shurikenVisual);

      const waveMat = new THREE.MeshBasicMaterial({
        color: isMega ? spec.accent : spec.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      });
      const waveMesh = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.5, 32), waveMat);
      waveMesh.rotation.x = -Math.PI / 2;
      waveMesh.position.set(px, py, pz);
      levelGroup.add(waveMesh);

      pulseRings.push({
        mesh: waveMesh,
        mat: waveMat,
        extraMesh: shurikenVisual,
        spinSpeed: isMega ? 0.55 : 0.4,
        maxRadius: spec.pulseReach,
        life: 18,
        maxLife: 18,
      });
      return;
    }

    if (spec.id === "mewtwo" || spec.id === "mega_mewtwo_x" || spec.id === "mega_mewtwo_y") {
      const outerMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      });
      const outerMesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.55, 36), outerMat);
      outerMesh.rotation.x = -Math.PI / 2;
      outerMesh.position.set(px, py, pz);
      levelGroup.add(outerMesh);

      const innerMat = new THREE.MeshBasicMaterial({
        color: spec.accent,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const innerMesh = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.85, 36), innerMat);
      innerMesh.rotation.x = -Math.PI / 2;
      innerMesh.position.set(px, py + 0.08, pz);
      levelGroup.add(innerMesh);

      pulseRings.push({
        mesh: outerMesh,
        mat: outerMat,
        extraMesh: innerMesh,
        extraMat: innerMat,
        spinSpeed: 0.15,
        maxRadius: spec.pulseReach,
        life: 18,
        maxLife: 18,
      });
      return;
    }

    const ringGeo = new THREE.RingGeometry(0.8, 1.35, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: spec.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(px, py, pz);
    levelGroup.add(ringMesh);

    pulseRings.push({
      mesh: ringMesh,
      mat: ringMat,
      maxRadius: spec.pulseReach,
      life: 16,
      maxLife: 16,
    });
  }

  function performPetPulse() {
    if (!hasActivePet() || petPulseTimer > 0) return;
    const spec = getPetSpec(activePetId, hasChosenPet);
    petPulseTimer = spec.pulseCooldown;
    spawnPetPulseRing(spec);

    const soundTier = Number(spec.world) || 1;
    playTone(520 + soundTier * 28, "sine", 0.2, 220);

    for (const enemy of enemies) {
      if (enemy.defeated) continue;
      const d = Math.hypot(
        player.x - enemy.rig.group.position.x,
        player.z - enemy.rig.group.position.z
      );
      if (d < spec.pulseReach) {
        enemy.defeated = true;
        enemy.rig.group.visible = false;
        levelStats.stomps++;
        playTone(520, "square", 0.18, 920);
        const abilityLabel = spec.specialAbility || `${spec.name} PULSE`;
        showToast(`${abilityLabel} DEFEATED SENTINEL!`, "#00ff88");
      }
    }

    if (finalBoss && !finalBoss.defeated) {
      const dist = Math.hypot(
        player.x - finalBoss.rig.group.position.x,
        player.z - finalBoss.rig.group.position.z
      );
      if (dist < spec.pulseReach) {
        const dmg = hasChosenPet ? 20 : 10;
        finalBoss.hp = Math.max(0, finalBoss.hp - dmg);
        bossHpFill.style.width = `${(finalBoss.hp / finalBoss.maxHp) * 100}%`;
        playTone(220, "square", 0.22, 90);
        showToast(`PET PULSE HIT! TITAN HP: ${finalBoss.hp}%`, "#ffd60a");

        const pushAngle = Math.atan2(
          player.x - finalBoss.rig.group.position.x,
          player.z - finalBoss.rig.group.position.z
        );
        player.vx = Math.sin(pushAngle) * 0.45;
        player.vz = Math.cos(pushAngle) * 0.45;

        if (finalBoss.hp <= 0) {
          finalBoss.defeated = true;
          finalBoss.rig.group.visible = false;
          bossHud.classList.add("hidden");
          playTone(523, "triangle", 0.6, 1046);
          showToast("THE SOVEREIGN HYPER-TITAN HAS FALLEN!", "#00ff88");

          goalOrb = new THREE.Mesh(
            new THREE.OctahedronGeometry(3.0, 0),
            new THREE.MeshBasicMaterial({ color: 0xffd60a })
          );
          goalOrb.position.set(finalBoss.arenaX, finalBoss.arenaY + 4.0, finalBoss.arenaZ - 9);
          levelGroup.add(goalOrb);
        }
      }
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
    petPos.x = player.x + 1.2;
    petPos.y = player.y - 0.5;
    petPos.z = player.z + 1.2;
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

  if (btnAttack) {
    btnAttack.addEventListener("touchstart", (e) => {
      e.preventDefault();
      performPetPulse();
    });
  }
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
    const pet = getPetSpec(activePetId, hasChosenPet);

    hudChapter.textContent = `WORLD ${currentWorld}/10 - LEVEL ${currentLevel}/100 - ${accountData.name}`;
    hudStats.textContent = `TIME: ${levelStats.elapsed.toFixed(1)}s | PET: ${pet.name}`;
    if (hudPerks) hudPerks.textContent = `PERK: ${pet.perkText}`;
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

    if (mpSession && mpSession.roomData && mpSession.roomData.activeWorld && mpSession.roomData.activeLevel) {
      currentWorld = mpSession.roomData.activeWorld;
      currentLevel = mpSession.roomData.activeLevel;
    }

    buildStage(currentWorld, currentLevel);
    broadcastLocalPlayerState(performance.now(), false, true);

    titleScreen.style.display = "none";
    tabTitleBtn.classList.remove("hidden");
    hud.style.display = "block";
    missionBox.style.display = "block";
    v2TimerEl.style.display = "block";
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
    currentWorld = 1;
    currentLevel = 1;
    savedBonusPetId = null;
    accountData.world = 1;
    accountData.level = 1;
    accountData.completedMissions = 0;
    accountData.totalTime = 0;
    accountData.equippedPet = null;
    accountData.unlockedBonusPets = [];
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

    v2Timer.tick();
    v2Particles.update();
    for (const cp of v2CrumblePads) {
      if (cp.state === "idle" && Math.abs(player.x - cp.x) < cp.w / 2 + 0.6 && Math.abs(player.z - cp.z) < cp.d / 2 + 0.6 && Math.abs(player.y - player.height - (cp.y + 0.45)) < 0.75) { cp.state = "shaking"; cp.timer = 60; }
      else if (cp.state === "shaking") { cp.timer--; cp.mesh.position.x = cp.x + (Math.random() - 0.5) * 0.22; cp.mat.color.setHex(cp.timer % 8 < 4 ? 0xff1744 : 0xffd60a); if (cp.timer <= 0) { cp.state = "fallen"; cp.mesh.visible = false; cp.timer = 180; } }
      else if (cp.state === "fallen") { cp.timer--; if (cp.timer <= 0) { cp.state = "idle"; cp.mesh.visible = true; cp.mesh.position.set(cp.x, cp.y, cp.z); cp.mat.color.setHex(0xff8c00); } }
    }
    for (const bp of v2BoostPads) {
      if (Math.abs(player.x - bp.x) < 2.0 && Math.abs(player.z - bp.z) < 2.0 && Math.abs(player.y - player.height - (bp.y + 0.9)) < 0.9) {
        player.vz = -bp.power; player.vy = Math.max(player.vy, 0.26);
        v2Particles.burst(player.x, player.y - player.height, player.z, 0x00ffff, 6);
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
      v2Particles.trailDot(petPos.x, petPos.y, petPos.z, spec.accent);
    }

    const pet = getPetSpec(activePetId, hasChosenPet);
    const isSprinting = keys.ShiftLeft || keys.ShiftRight || touchInput.sprint;
    const baseAccel = isSprinting ? 0.055 * pet.sprintMult : 0.038 * pet.speedMult;
    const maxSpeed = isSprinting ? 0.42 * pet.sprintMult : 0.28 * pet.speedMult;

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
      player.vx += (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * baseAccel;
      player.vz += (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * baseAccel;
    }

    const friction = player.ground ? 0.84 : 0.92;
    player.vx *= friction;
    player.vz *= friction;

    const horizSpeed = Math.hypot(player.vx, player.vz);
    if (horizSpeed > maxSpeed) {
      player.vx = (player.vx / horizSpeed) * maxSpeed;
      player.vz = (player.vz / horizSpeed) * maxSpeed;
    }

    const gravity = player.vy < 0 ? 0.022 * pet.glideGravity : 0.022;
    player.vy -= gravity;
    player.x += player.vx;
    player.y += player.vy;
    player.z += player.vz;

    if (player.ground) {
      player.coyoteTimer = 8 + pet.coyoteBonus;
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
        player.jumpsLeft = pet.maxJumps;

        player.x += p.dx;
        player.y += p.dy;
        player.z += p.dz;

        if (p.type === "bounce") {
          player.vy = 0.94 * pet.bounceMult;
          player.ground = false;
          player.jumpsLeft = pet.maxJumps - 1;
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
        if ((player.vy < 0 && feetY >= ey + 1.15) || petPulseTimer > 0) {
          enemy.defeated = true;
          enemy.rig.group.visible = false;
          if (player.vy < 0) player.vy = 0.56;
          player.jumpsLeft = pet.maxJumps;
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
      if (!cp.activated && Math.hypot(player.x - cp.x, player.y - cp.y, player.z - cp.z) < pet.beaconRange) {
        cp.activated = true;
        cp.ring.material.color.setHex(0x00ff88);
        spawnPoint.x = cp.x;
        spawnPoint.y = cp.y + 1.2;
        spawnPoint.z = cp.z;
        playTone(523, "sine", 0.22, 784);
        showToast("BEACON REKINDLED");
      }
    }

    // Companion Pet Shrine Pickup (World Pets, Bonus Pets & Chosen Sovereign)
    if (shrinePetMesh && shrinePetMesh.visible) {
      shrinePetMesh.rotation.y += 0.03;
      const distToShrine = Math.hypot(
        player.x - shrinePetMesh.position.x,
        player.z - shrinePetMesh.position.z
      );
      if (distToShrine < 4.5) {
        shrinePetMesh.visible = false;
        const adopted = shrinePetSpec || getPetSpec(currentWorld, false);
        const isBossShrine = adopted.id === "chosen_sovereign";

        if (isBossShrine) {
          equipCompanionPet(10, true);
        } else if (BONUS_PETS[adopted.id]) {
          equipCompanionPet(adopted.id, false);
          if (!accountData.unlockedBonusPets.includes(adopted.id)) {
            accountData.unlockedBonusPets.push(adopted.id);
          }
          accountData.equippedPet = adopted.id;
          if (isAccountSignedIn()) {
            saveAccountProgressToCloud();
          }
        } else {
          savedBonusPetId = null;
          accountData.equippedPet = null;
          equipCompanionPet(adopted.world || currentWorld, false);
        }

        playTone(440, "sine", 0.5, 880);
        if (isBossShrine) {
          bossSubtext.textContent = "CHOSEN SOVEREIGN ADOPTED! PRESS [F] OR CLICK TO PULSE!";
          showToast("ADOPTED CHOSEN SOVEREIGN! (2X BOSS PULSE)", "#00ffff");
        } else {
          showToast(`ADOPTED ${adopted.name}: ${adopted.perkText}`, "#00ff88");
        }
      }
    }

    // Final Boss AI & Shockwave Rings (World 10 - Level 100)
    if (finalBoss && !finalBoss.defeated) {
      const bg = finalBoss.rig.group;
      const toPlayerX = player.x - bg.position.x;
      const toPlayerZ = player.z - bg.position.z;
      const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);

      bg.rotation.y = Math.atan2(toPlayerX, toPlayerZ);
      const bossSpeed = finalBoss.hp <= 40 ? 0.13 : 0.085;

      if (distToPlayer > 3.2 && distToPlayer < 45) {
        bg.position.x += (toPlayerX / distToPlayer) * bossSpeed;
        bg.position.z += (toPlayerZ / distToPlayer) * bossSpeed;
        finalBoss.phase += 0.14;
      }

      if (distToPlayer < 3.4 && petPulseTimer <= 0) {
        respawn("CRUSHED BY THE HYPER-TITAN!");
      }

      finalBoss.attackCooldown--;
      if (finalBoss.attackCooldown <= 0) {
        finalBoss.attackCooldown = finalBoss.hp <= 40 ? 95 : 140;
        const ringGeo = new THREE.RingGeometry(1.5, 2.3, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xff0a37,
          side: THREE.DoubleSide,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.set(bg.position.x, finalBoss.arenaY + 0.2, bg.position.z);
        levelGroup.add(ringMesh);
        bossShockwaves.push({
          mesh: ringMesh,
          x: bg.position.x,
          z: bg.position.z,
          radius: 2.0,
        });
        playTone(140, "sawtooth", 0.3, 55);
      }
    }

    for (let i = bossShockwaves.length - 1; i >= 0; i--) {
      const sw = bossShockwaves[i];
      sw.radius += 0.24;
      const scale = sw.radius / 2.0;
      sw.mesh.scale.set(scale, scale, 1);

      const playerDist = Math.hypot(player.x - sw.x, player.z - sw.z);
      if (
        finalBoss &&
        !finalBoss.defeated &&
        Math.abs(playerDist - sw.radius) < 1.1 &&
        feetY < finalBoss.arenaY + 1.3
      ) {
        respawn("HIT BY TITAN SHOCKWAVE — JUMP OVER IT!");
      }

      if (sw.radius > 34) {
        levelGroup.remove(sw.mesh);
        bossShockwaves.splice(i, 1);
      }
    }

    // Expanding Pet Pulse & Special Ability Animation
    for (let i = pulseRings.length - 1; i >= 0; i--) {
      const pr = pulseRings[i];
      pr.life--;
      const progress = 1 - pr.life / pr.maxLife;
      const scale = 1 + progress * (pr.maxRadius / 1.1);
      pr.mesh.scale.set(scale, scale, 1);
      pr.mat.opacity = Math.max(0, (pr.life / pr.maxLife) * 0.92);

      if (pr.extraMesh) {
        const innerScale = 1 + progress * (pr.maxRadius / 0.85);
        pr.extraMesh.scale.set(innerScale, innerScale, 1);
        if (pr.spinSpeed) {
          pr.extraMesh.rotation.z += pr.spinSpeed;
        }
        if (pr.extraMat) {
          pr.extraMat.opacity = Math.max(0, (pr.life / pr.maxLife) * 0.85);
        }
      }

      if (pr.life <= 0) {
        levelGroup.remove(pr.mesh);
        pr.mesh.geometry.dispose();
        pr.mat.dispose();
        if (pr.extraMesh) {
          levelGroup.remove(pr.extraMesh);
        }
        pulseRings.splice(i, 1);
      }
    }

    if (
      !won &&
      goalOrb &&
      Math.hypot(player.x - goalOrb.position.x, player.y - goalOrb.position.y, player.z - goalOrb.position.z) < 5.4
    ) {
      won = true;
      v2Timer.finish(currentWorld, currentLevel);
      const passedMissions = missions.filter((m) => m.check()).length;

      let nextWorld = currentWorld;
      let nextLevel = currentLevel + 1;
      let allComplete = false;

      if (nextLevel > 100) {
        if (currentWorld < 10) {
          nextWorld = currentWorld + 1;
          nextLevel = 1;
        } else {
          nextWorld = 10;
          nextLevel = 100;
          allComplete = true;
        }
      }

      if (isAccountSignedIn()) {
        accountData.completedMissions += passedMissions;
        accountData.totalTime += levelStats.elapsed;

        const savedOverall = (accountData.world - 1) * 100 + accountData.level;
        const newOverall = (nextWorld - 1) * 100 + nextLevel;
        if (newOverall > savedOverall) {
          accountData.world = nextWorld;
          accountData.level = nextLevel;
        }

        saveAccountProgressToCloud();
        refreshAccountUI();
        showToast(`W${currentWorld}-L${currentLevel} SAVED TO CLOUD - ${passedMissions}/3 TRIALS`, "#ffbe0b");
      } else {
        showToast(`W${currentWorld}-L${currentLevel} COMPLETE (SIGN IN TO SAVE)`, "#ffbe0b");
      }

      playTone(440, "triangle", 0.45, 880);

      setTimeout(() => {
        if (!allComplete) {
          const advancingWorld = nextWorld > currentWorld;
          currentWorld = nextWorld;
          currentLevel = nextLevel;
          if (mpSession && mpSession.roomRef) {
            mpSession.roomRef
              .update({
                activeWorld: currentWorld,
                activeLevel: currentLevel,
              })
              .catch(() => {});
          }
          buildStage(currentWorld, currentLevel);
          if (advancingWorld) {
            showToast(`ENTERING ${getWorldConfig(currentWorld).name}`, "#00ff88");
          }
        } else {
          showToast("ALL 10 WORLDS & 1,000 LEVELS COMPLETE!", "#00ff88");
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

    // Smoothly follow behind & beside the player with floating bob
    if (activePetMesh) {
      const facing = playerRig.group.rotation.y;
      const targetPetX = player.x + Math.sin(facing) * 1.45 + Math.cos(facing) * 0.85;
      const targetPetZ = player.z + Math.cos(facing) * 1.45 - Math.sin(facing) * 0.85;
      petPos.bobPhase += isMoving ? 0.18 : 0.08;
      const targetPetY = player.y - 0.85 + Math.sin(petPos.bobPhase) * 0.22;

      petPos.x += (targetPetX - petPos.x) * 0.14;
      petPos.y += (targetPetY - petPos.y) * 0.14;
      petPos.z += (targetPetZ - petPos.z) * 0.14;

      activePetMesh.position.set(petPos.x, petPos.y, petPos.z);
      activePetMesh.rotation.y = facing;

      if (activePetMesh.userData && activePetMesh.userData.shuriken) {
        activePetMesh.userData.shuriken.rotation.z += 0.28;
      }
    }

    if (petPulseTimer > 0) {
      petPulseTimer--;
    }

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
