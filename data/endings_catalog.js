// ============================================================================
// NIGHT CITY SLAY // LOOP ENDINGS & CYCLE +N CATALOG (data/endings_catalog.js)
// Pure data registry for all 5 Cyberpunk 2077 Loop Endings + Secret 6th
// "True Loop" (XXI : The World), wired to 30-frame 80x86 GIF-extracted
// half-block animation sequences in assets/endings/ with Phase 1 -> Phase 2
// crossfade transitions and Fool Tarot back shuffle overlay.
// ============================================================================
window.NCS_ENDINGS = (() => {
  function seq(dir, prefix, count, opts) {
    const o = opts || {};
    return {
      dir: dir,
      prefix: prefix,
      count: count || 30,
      fps: o.fps || 5,
      loopStartFrame: typeof o.loopStartFrame === "number" ? o.loopStartFrame : 0
    };
  }

  const LIST = [
    {
      id: "flatline_protocol",
      code: "01",
      name: "Flatline Protocol",
      archetype: "The Devil (Arasaka)",
      glyph: "[◈ DEVIL]",
      shortLabel: "DEVIL",
      accent: "#ffffff",
      accent2: "#ff0055",
      accent3: "#00f0ff",
      animId: "devil_mikoshi",
      phase1Seq: seq("endings/blackwall", "blackwall", 30),
      phase2Seq: seq("endings/devil", "the_devil", 30),
      glitchIntensity: 2,
      isSecret: false,
      twist: "Signed into Mikoshi's cold-storage index; next run boots as an audit copy inside The Rescue.",
      carryoverSummary: "+1 Corpo/ICE Bias (+2 INT, +2 Hack Armor Strip) • -15% Starting E$ • Relic Glitch T1 from Quest 1",
      modifiers: {
        corpoIceBias: 1,
        bonusInt: 2,
        hackExtraStrip: 2,
        startEddiesMult: 0.85,
        startGlitchTier: 1
      },
      terminalLines: [
        "ARASAKA_ORBITAL // MIKOSHI SECURE PARTITION 09",
        "SUBJECT: V // ENGRAM EXTRACTION COMPLETE [99.98% INTEGRITY]",
        "SURGEONS SIGN OFF. LAWYERS SLIDE THE FINAL DATASHARD ACROSS GLASS.",
        "FINE PRINT §44.7: \"RECURSIVE RETENTION CLAUSE ACCEPTED.\"",
        "WRITING COLD-STORAGE INDEX -> AUDIT COPY #000-WATSON...",
        "[!] CRT FAULT: STERILE_WHITE >>> JAPANTOWN_NEON OVERFLOW",
        "THE RESCUE QUEUED. ARASAKA'S TRACE IS ALREADY BAKED INTO YOUR DECK.",
        "LOOP_LOCKED // WELCOME BACK TO THE SCAVENGER DEN, ASSET."
      ]
    },
    {
      id: "redline_encore",
      code: "02",
      name: "Redline Encore",
      archetype: "The Sun (Afterlife / Solo)",
      glyph: "[☀ SUN]",
      shortLabel: "SUN",
      accent: "#fcee0a",
      accent2: "#ff0055",
      accent3: "#ffaa00",
      animId: "sun_redline",
      phase1Seq: seq("endings/sun", "claire_pours_a_drink", 30, { loopStartFrame: 20 }),
      phase2Seq: seq("endings/sun", "the_sun", 30),
      glitchIntensity: 2,
      isSecret: false,
      twist: "Crowned a legend at the Afterlife, only for the Biochip's buffer to dump V back onto the Kabuki dock.",
      carryoverSummary: "+1 Street Cred Milestone (SC 10 Known Merc) • +1 RAM Turn 1 • Enemies Spawn +1 Heat ★",
      modifiers: {
        startStreetCred: 10,
        turn1BonusRam: 1,
        startHeatBonus: 1
      },
      terminalLines: [
        "AFTERLIFE_NET // VIP BOOTH #01 — LEGEND STATUS CONFIRMED",
        "ADAM SMASHER IS SCRAP. CLAIRE POURS YOUR DRINK ON THE HOUSE.",
        "THE NEXT FIXER JOB IS ALREADY FLASHING ON THE CRYSTAL PALACE FEED.",
        "MID-TOAST... KIROSHI OPTICS THROWS: ERR_BUFFER_OVERFLOW [0x2077]",
        "FRAME DROPPED // BIOCHIP DUMPING STACK -> KABUKI DOCK...",
        "YOU WAKE IN V'S APARTMENT WEARING THE LEGEND'S REPUTATION.",
        "EVERY GANG IN WATSON KNOWS YOUR NAME — TOUGHER SQUADS, FATTER BOUNTIES.",
        "REDLINE_ACTIVE // RUN IT BACK FROM GIG ONE, LEGEND."
      ]
    },
    {
      id: "dust_windshield",
      code: "03",
      name: "Dust on the Windshield",
      archetype: "The Star (Aldecaldos)",
      glyph: "[★ STAR]",
      shortLabel: "STAR",
      accent: "#ffaa00",
      accent2: "#00ff9d",
      accent3: "#00f0ff",
      animId: "star_horizon",
      phase1Seq: seq("endings/star", "panam_driving_through_the_badlands", 30),
      phase2Seq: seq("endings/star", "the_star", 30),
      glitchIntensity: 1,
      isSecret: false,
      twist: "Crossing the border hits a dead-zone telemetry wall; the convoy's GPS loops V back to Watson.",
      carryoverSummary: "+15% Max HP (+3 Start BLK) • Free Belt Stim on Quest 1 • +10% Enemy HP",
      modifiers: {
        maxHpMult: 1.15,
        startBlockBonus: 3,
        quest1FreeStim: "MaxDoc Mk.2",
        enemyHpMult: 1.10
      },
      terminalLines: [
        "MILITECH BASILISK HUD // BADLANDS BORDER TELEMETRY",
        "ALDECALDOS CONVOY PAST THE WALL. NIGHT CITY FADING IN THE MIRRORS.",
        "[!] GPS WARNING: HORIZON_SCROLL_HALT // DEAD-ZONE TELEMETRY WALL",
        "THE RIDGE LINE REPEATS. SAME DUNE. SAME TOWER. SAME STATIC.",
        "AMBER SAND DISSOLVES ON THE GLASS INTO ACT 1 WATSON RAIN...",
        "CAMPFIRE WARMTH RETAINED: +15% MAX HP & TRUNK STIM PACKED.",
        "THE STREETS MATCH YOUR VETERAN RHYTHM (+10% ENEMY HP).",
        "CONVOY_LOOP // KEEP YOUR HANDS ON THE WHEEL, NOMAD."
      ]
    },
    {
      id: "signal_static",
      alias: "the_magician",
      code: "04",
      name: "The Magician",
      archetype: "The Magician (Johnny Silverhand)",
      glyph: "[⚡ MAGICIAN]",
      shortLabel: "MAGICIAN",
      accent: "#b829ff",
      accent2: "#00f0ff",
      accent3: "#ff0055",
      animId: "magician_johnny",
      phase1Seq: seq("endings/magician", "johnny_silverhand", 30, { loopStartFrame: 20 }),
      phase2Seq: seq("endings/magician", "the_magician", 30),
      glitchIntensity: 2,
      isSecret: false,
      twist: "Johnny takes the wheel — and immediately gets pulled back into the Konpeki shard's rollback sector.",
      carryoverSummary: "Malorian & Relic Tree Unlocked Early • +1 Draw on Bleed/Crit (1/T) • RAM Flux Curses 1 Card/Turn",
      modifiers: {
        earlyRelicAndMalorian: true,
        drawOnBleedOrCrit: 1,
        ramFluxPerTurn: true
      },
      terminalLines: [
        "MIKOSHI_CORE // HOST HANDOVER COMPLETE: JOHNNY SILVERHAND",
        "JOHNNY WALKS OUT OF ARASAKA TOWER. STRIKES A LIGHTER IN THE RAIN.",
        "DEEP IN THE SKULL, THE BIOCHIP'S METRONOME REVERSES POLARITY...",
        "JOHNNY: \"GUESS WE DIDN'T PAY THE TAB IN FULL, V.\"",
        "PULLING CONSCIOUSNESS BACK INTO KONPEKI ROLLBACK SECTOR...",
        "MALORIAN ARMS 3516 & RELIC SKILL TREE UNLOCKED FROM TURN 1.",
        "HIGH-TEMPO BLEED/CRIT DRAW ACTIVE // RAM FLUX SCRAMBLING COSTS.",
        "ARCANA I // THE MAGICIAN — WAKE THE F*** UP, SAMURAI."
      ]
    },
    {
      id: "quiet_exit",
      code: "05",
      name: "Quiet Exit",
      archetype: "The Fool (Tower Reboot)",
      glyph: "[☾ FOOL]",
      shortLabel: "FOOL",
      accent: "#94a3b8",
      accent2: "#00f0ff",
      accent3: "#fcee0a",
      animId: "quiet_tarot",
      phase1Seq: seq("endings/blackwall", "blackwall", 30),
      phase2Seq: seq("endings/fool", "the_fool", 30),
      tarotShuffleOverlay: true,
      tarotBackAsset: "tarot/tarot_card_a_back_tarot_relic_card_art_36x18.json",
      glitchIntensity: 2,
      isSecret: false,
      twist: "Zeroed out the clock off-grid; a ripper's reboot pings V awake at Viktor's chair with amnesia.",
      carryoverSummary: "Wipes 1–2 Heat ★ • -1 Cyberware Slot Cap (First 2 Quests) • +20% Tarot Pool & Discount at Misty's",
      modifiers: {
        coolHeatOnStart: 2,
        cwSlotPenaltyQuests: 2,
        mistyExtraTarotStock: 1,
        mistyTarotDiscount: 0.20
      },
      terminalLines: [
        "NEURAL_LINK // CONNECTION SEVERED — CLOCK ZEROED OFF-GRID",
        "NO BLAZE OF GLORY. JUST A CLINICAL WIPE AND A BLANK LEDGER.",
        "MISTY'S ESOTERICA // TAROT DECK SHUFFLING ITSELF FACE-DOWN...",
        "ONE CARD TURNS OVER IN THE DARK: 0 — THE FOOL.",
        "RIPPERDOC PING: VIKTOR'S CHAIR // AMNESIA RECOVERY COMPLETE.",
        "MERCY RESET: NIGHT CITY HEAT COOLED (-2★) & EXPANDED TAROT POOL.",
        "EARLY NERVOUS SYSTEM LIMIT: -1 CYBERWARE SLOT CAP FOR FIRST 2 QUESTS.",
        "QUIET_REBOOT // START FRESH, KID."
      ]
    },
    {
      id: "the_world",
      code: "XXI",
      name: "XXI : The World",
      archetype: "Secret True Loop (All 5 Endings Cleared)",
      glyph: "[✦ WORLD]",
      shortLabel: "WORLD",
      accent: "#00ff9d",
      accent2: "#fcee0a",
      accent3: "#b829ff",
      animId: "world_true_loop",
      phase1Seq: seq("endings/blackwall", "blackwall", 30),
      phase2Seq: seq("endings/world", "the_world", 30),
      glitchIntensity: 3,
      isSecret: true,
      twist: "All 5 pathways exhausted. The Heist's post-hub rules and Misty's Tarot trades scramble from Turn 1.",
      carryoverSummary: "Free Post-Heist Multi-Hubs from Quest 1 • Scrambled Misty Tarot Trades • +1 Max RAM • +15% Enemy HP/DMG",
      modifiers: {
        trueLoopWorld: true,
        allHubsFreeEarly: true,
        scrambleMistyTarot: true,
        bonusMaxRam: 1,
        enemyHpMult: 1.15,
        enemyDmgMult: 1.15
      },
      terminalLines: [
        "NCS.OS // ALL FIVE LOOP PATHWAYS INDEXED [5/5 ARCHIVE COMPLETE]",
        "MAJOR ARCANA CIRCLE CLOSED -> XXI : THE WORLD UNLOCKED",
        "SIMULATION BOUNDARY BREACHED — TIMELINE STACK REWRITTEN.",
        "4. THE HEIST POST-HUB RULES NOW ACTIVE FROM QUEST 1 (FREE MULTI-HUBS).",
        "MISTY'S ESOTERICA: 5-CARD SCRAMBLED TAROT STOCK & VOLATILE PRICING.",
        "+1 PERMANENT MAX RAM GRANTED // ALL HOSTILES ASCENDED (+15% HP/DMG).",
        "TRUE_LOOP_ENGAGED // YOU DO NOT ESCAPE NIGHT CITY. YOU ARE NIGHT CITY."
      ]
    }
  ];

  const CORE_IDS = LIST.filter(e => !e.isSecret).map(e => e.id);
  const BY_ID = {};
  LIST.forEach(e => {
    BY_ID[e.id] = e;
    if (e.alias) BY_ID[e.alias] = e;
  });

  function get(id) {
    return (id && BY_ID[id]) ? BY_ID[id] : null;
  }

  function getCoreEndings() {
    return LIST.filter(e => !e.isSecret);
  }

  function getSecretEnding() {
    return BY_ID["the_world"] || null;
  }

  function getAvailableChoices(completedList) {
    const done = new Set(Array.isArray(completedList) ? completedList : []);
    const remainingCore = LIST.filter(e => !e.isSecret && !done.has(e.id));
    if (remainingCore.length > 0) return remainingCore;
    const world = BY_ID["the_world"];
    if (world && !done.has(world.id)) return [world];
    return [];
  }

  function isWorldUnlocked(completedList) {
    const done = new Set(Array.isArray(completedList) ? completedList : []);
    return CORE_IDS.every(id => done.has(id));
  }

  function buildFramePaths(seqSpec) {
    if (!seqSpec || !seqSpec.dir || !seqSpec.prefix) return [];
    const count = seqSpec.count || 30;
    const out = [];
    for (let i = 1; i <= count; i++) {
      const num = i < 10 ? ("0" + i) : String(i);
      out.push(seqSpec.dir + "/" + seqSpec.prefix + "_f" + num + "_80x86.json");
    }
    return out;
  }

  return {
    LIST,
    CORE_IDS,
    get,
    getCoreEndings,
    getSecretEnding,
    getAvailableChoices,
    isWorldUnlocked,
    buildFramePaths
  };
})();
