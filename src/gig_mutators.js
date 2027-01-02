// ============================================================================
// NIGHT CITY SLAY // GIG PIN ARCHETYPES & SCANNER MUTATORS (src/gig_mutators.js)
// Modular contract differentiation engine for the Tactical Map & Combat:
//   - Classifies every contract into a distinct ASCII Map Pin Archetype:
//       MAIN [◈], CYBERPSYCHO [☠], NCPD [★], NETRUNNER [⚡], VEHICLE [»], GIG [◆]
//   - Rolls 1-2 Per-Gig Scanner Mutators per contract:
//       BLACKOUT | CHROME_HEAVY | HOT_ZONE | JAMMED_COMMS | EXTRACTION_TIMER
//   - Provides Fixer Intercept headers & battle/reward rule hooks (zero drift)
// ============================================================================
window.GigMutators = (function () {
  const PIN_ARCHETYPES = {
    MAIN:        { id: "MAIN",        glyph: "◈", tag: "MAIN",   color: "#fcee0a", radarStyle: "rings",  label: "STORY CONTRACT" },
    CYBERPSYCHO: { id: "CYBERPSYCHO", glyph: "☠", tag: "PSYCHO", color: "#ff0055", radarStyle: "glitch", label: "CYBERPSYCHO SIGHTING" },
    NCPD:        { id: "NCPD",        glyph: "★", tag: "NCPD",   color: "#00f0ff", radarStyle: "strobe", label: "NCPD / ORGANIZED CRIME" },
    NETRUNNER:   { id: "NETRUNNER",   glyph: "⚡", tag: "NET",    color: "#b829ff", radarStyle: "matrix", label: "NETRUNNER / DATA BREACH" },
    VEHICLE:     { id: "VEHICLE",     glyph: "»", tag: "RIDE",   color: "#ffaa00", radarStyle: "trail",  label: "VEHICLE / EL CAPITAN" },
    GIG:         { id: "GIG",         glyph: "◆", tag: "GIG",    color: "#00ff9d", radarStyle: "ping",   label: "FIXER SIDE GIG" }
  };

  const MUTATORS = {
    BLACKOUT: {
      id: "BLACKOUT",
      tag: "BLACKOUT",
      color: "#b829ff",
      short: "Hacks +2 DMG • Foes -2 ARM • Intents Obscured",
      desc: "Sector power cut: hostiles spawn with -2 ARM, Quick Hacks deal +2 DMG, and intents stay obscured until Pinged."
    },
    CHROME_HEAVY: {
      id: "CHROME_HEAVY",
      tag: "CHROME HEAVY",
      color: "#00f0ff",
      short: "Mech Armor +3 • Guaranteed Belt Drop",
      desc: "Heavy cyber-armor deployment: lead foe gains augmented plating (+3 ARM) & clearing guarantees a Belt salvage item."
    },
    HOT_ZONE: {
      id: "HOT_ZONE",
      tag: "HOT ZONE +★",
      color: "#ff0055",
      short: "Foes +12% HP • +35% E$ & +15% Rare",
      desc: "High-alert combat zone: hostiles gain +12% HP, paying +35% bonus Eddies and +15% Rare/Epic draft odds."
    },
    JAMMED_COMMS: {
      id: "JAMMED_COMMS",
      tag: "JAMMED COMMS",
      color: "#ffaa00",
      short: "Turn 1: 0 Base BLK • +1 Extra Draw",
      desc: "Tactical comms scrambled: Turn 1 begins with 0 base Block, compensated by +1 extra Card Draw on Turn 1."
    },
    EXTRACTION_TIMER: {
      id: "EXTRACTION_TIMER",
      tag: "EXTRACT PAR",
      color: "#00ff9d",
      short: "Win ≤ Par Turns -> +E$30 Bonus",
      desc: "Rapid extraction window: finish battle within par turns (4 normal / 6 boss) for a +E$30 bonus & field med."
    }
  };

  const MUTATOR_IDS = Object.keys(MUTATORS);

  function classifyQuestPin(quest, kind) {
    if (kind === "MAIN") return PIN_ARCHETYPES.MAIN;
    if (!quest) return PIN_ARCHETYPES.GIG;
    const nm = String(quest.name || "").toLowerCase();
    const id = String(quest.id || "").toLowerCase();
    const fac = String(quest.faction || "").toLowerCase();

    if (nm.indexOf("cyberpsycho") !== -1 || id.indexOf("psy_") !== -1) return PIN_ARCHETYPES.CYBERPSYCHO;
    if (quest.rewardVehicle || (Array.isArray(quest.rewardVehicles) && quest.rewardVehicles.length) || nm.indexOf("wheels") !== -1 || nm.indexOf("beast in me") !== -1 || nm.indexOf("car") !== -1) {
      return PIN_ARCHETYPES.VEHICLE;
    }
    if (nm.indexOf("assault in progress") !== -1 || nm.indexOf("organized crime") !== -1 || fac === "ncpd" || nm.indexOf("clampdown") !== -1) {
      return PIN_ARCHETYPES.NCPD;
    }
    if (nm.indexOf("hack") !== -1 || nm.indexOf("net") !== -1 || nm.indexOf("login") !== -1 || nm.indexOf("transmission") !== -1 || fac === "voodoo boys" || nm.indexOf("datacenter") !== -1) {
      return PIN_ARCHETYPES.NETRUNNER;
    }
    return PIN_ARCHETYPES.GIG;
  }

  function rollMutatorsForOption(opt, st) {
    if (!opt || !opt.quest) return [];
    const pin = classifyQuestPin(opt.quest, opt.kind);
    const heat = (st && st.heat) || 0;
    const act = (st && st.act) || 1;

    // Main quests roll 1 thematic mutator (0 on Act 1 Quest 1 so onboarding stays clean)
    if (opt.kind === "MAIN") {
      if (opt.quest.id === "q1") return [];
      const pickId = (pin.id === "NETRUNNER" || opt.quest.id === "q4")
        ? "BLACKOUT"
        : MUTATOR_IDS[Math.floor(Math.random() * MUTATOR_IDS.length)];
      return [MUTATORS[pickId]];
    }

    // Side Gigs always roll 1 mutator, and 2 when Heat >= 3 or Act >= 2 (45% chance)
    const count = (heat >= 3 || (act >= 2 && Math.random() < 0.45)) ? 2 : 1;
    const pool = MUTATOR_IDS.slice();
    const out = [];

    // Thematic bias for first mutator
    let firstId = null;
    if (pin.id === "NETRUNNER" && Math.random() < 0.65) firstId = "BLACKOUT";
    else if (pin.id === "CYBERPSYCHO" && Math.random() < 0.65) firstId = "HOT_ZONE";
    else if (pin.id === "VEHICLE" && Math.random() < 0.65) firstId = "EXTRACTION_TIMER";

    if (firstId) {
      out.push(MUTATORS[firstId]);
      const idx = pool.indexOf(firstId);
      if (idx !== -1) pool.splice(idx, 1);
    }

    while (out.length < count && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      out.push(MUTATORS[pool.splice(idx, 1)[0]]);
    }
    return out;
  }

  function getActiveMutators(st) {
    const opt = st && st.active;
    if (!opt || !Array.isArray(opt.mutators)) return [];
    return opt.mutators;
  }

  function hasMutator(st, id) {
    return getActiveMutators(st).some(m => m && m.id === id);
  }

  function getFixerIntercept(quest, kind) {
    const dist = (quest && quest.district) || "Watson";
    const loc = window.NCS_MAP_LOCATIONS;
    const fixer = (loc && typeof loc.getFixer === "function")
      ? loc.getFixer(dist)
      : { name: "REGINA JONES", handle: "FIXER // WATSON", color: "#00f0ff", lines: ["Contract uploaded to your HUD."] };
    const lines = fixer.lines || ["Contract uploaded to your HUD."];
    const hash = String((quest && (quest.id || quest.name)) || "").split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const quote = lines[hash % lines.length];
    const pin = classifyQuestPin(quest, kind);
    return {
      name: fixer.name,
      handle: fixer.handle,
      color: fixer.color,
      quote: quote,
      pin: pin
    };
  }

  // Applied inside setupBattle() after enemies spawn
  function applyBattleStart(st, logFn) {
    const muts = getActiveMutators(st);
    if (!muts.length) return;
    const log = typeof logFn === "function" ? logFn : (() => {});

    if (hasMutator(st, "BLACKOUT")) {
      (st.enemies || []).forEach(e => {
        if (e && e.hp > 0) e.armor = Math.max(0, (e.armor || 0) - 2);
      });
      log(">> [MUTATOR: BLACKOUT] Grid dark: Foes -2 ARM, Quick Hacks +2 DMG, intents obscured until Ping!");
    }
    if (hasMutator(st, "CHROME_HEAVY")) {
      const lead = (st.enemies || []).find(e => e && e.hp > 0);
      if (lead) {
        lead.augmented = true;
        lead.armor = (lead.armor || 0) + 3;
      }
      log(">> [MUTATOR: CHROME HEAVY] Reinforced chrome plating (+3 ARM) — Belt salvage guaranteed on clear!");
    }
    if (hasMutator(st, "HOT_ZONE")) {
      (st.enemies || []).forEach(e => {
        if (e && e.hp > 0) {
          const boost = Math.max(2, Math.round(e.maxHp * 0.12));
          e.maxHp += boost;
          e.hp += boost;
        }
      });
      log(">> [MUTATOR: HOT ZONE] Hostiles +12% HP — Payout +35% E$ & +15% Rare/Epic draft odds!");
    }
    if (hasMutator(st, "JAMMED_COMMS")) {
      st.block = 0;
      log(">> [MUTATOR: JAMMED COMMS] Turn 1 base Block scrambled (0 BLK) — Compensated with +1 Turn 1 Draw!");
    }
    if (hasMutator(st, "EXTRACTION_TIMER")) {
      const hasBoss = (st.enemies || []).some(e => e && e.tier === "BOSS");
      st._extractParTurns = hasBoss ? 6 : 4;
      log(">> [MUTATOR: EXTRACT PAR] Clear within " + st._extractParTurns + " turns for +E$30 extraction bonus!");
    }
  }

  function getTurn1ExtraDraw(st) {
    return hasMutator(st, "JAMMED_COMMS") ? 1 : 0;
  }

  function getHackDmgBonus(st) {
    return hasMutator(st, "BLACKOUT") ? 2 : 0;
  }

  function isForceObscured(st) {
    return hasMutator(st, "BLACKOUT");
  }

  function getRewardBonuses(st, hasBoss) {
    const out = { eddiesMult: 0, rareBonus: 0, guaranteeBeltDrop: false, extractionBonusEd: 0, extractionHit: false };
    if (hasMutator(st, "HOT_ZONE")) {
      out.eddiesMult += 0.35;
      out.rareBonus += 0.15;
    }
    if (hasMutator(st, "CHROME_HEAVY")) {
      out.guaranteeBeltDrop = true;
    }
    if (hasMutator(st, "EXTRACTION_TIMER")) {
      const par = st._extractParTurns || (hasBoss ? 6 : 4);
      if ((st.turnNum || 1) <= par) {
        out.extractionBonusEd = 30;
        out.extractionHit = true;
      }
    }
    return out;
  }

  return {
    PIN_ARCHETYPES,
    MUTATORS,
    classifyQuestPin,
    rollMutatorsForOption,
    getActiveMutators,
    hasMutator,
    getFixerIntercept,
    applyBattleStart,
    getTurn1ExtraDraw,
    getHackDmgBonus,
    isForceObscured,
    getRewardBonuses
  };
})();
