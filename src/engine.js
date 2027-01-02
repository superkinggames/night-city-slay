// ============================================================================
// NIGHT CITY SLAY // CORE COMBAT & RUN ORCHESTRATOR (src/engine.js)
// Slimmed, drift-proof orchestrator delegating specialized mechanics to:
//   - data/game_catalog.js      (window.NCS_CATALOG)
//   - data/cyberware_catalog.js (window.NCS_CYBERWARE)
//   - data/tarot_catalog.js     (window.NCS_TAROT)
//   - data/enemies_roster.js    (window.NCS_ENEMIES)
//   - data/progression_data.js  (window.NCS_PROGRESSION_DATA)
//   - src/combat_rules.js       (window.CombatRules)
//   - src/hub_services.js       (window.HubServices)
//   - src/progression.js        (window.Progression)
//   - src/belt_items.js         (window.BeltItems)
//   - src/enemy_ai.js           (window.EnemyAI)
//   - src/game_audio.js         (window.GameAudio)
//   - src/game_music.js         (window.GameMusic)
//
// Playtest Fixes & Features Wired Here:
//   - Machine Immunity: Mechs/Bots/Turrets/Drones immune to BLEED & CONTAGION
//   - Sweep Multi-Target Cleave: Common=1, Uncommon=2, Rare=3, Epic=4, Iconic=All
//   - XP Pacing: -25% XP gain (0.75x) + Level-Up V Avatar Pulse alert (ANM-071)
//   - Iconic Drop Cap: Normal=0%, Boss/Elite=-50% random drop chance
//   - Interactive Hubs: Viktor's Clinic & Misty's Esoterica via HubServices
//   - 7-Track 8-Bit Soundtrack routing + Elite/Boss Tarot Card drops
// ============================================================================

window.NCS_CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
window.ECG_FRAMES = [
  "───/\\/\\───|___________|───/\\/\\───",
  "________|───/\\/\\───|___________|__",
  "___________________|___FLATLINE___"
];

const DAMAGE_WEATHER_STYLES = ["grunge", "wear", "rust"];
const GANG_FACTIONS = ["Scavengers", "Maelstrom", "Tyger Claws", "Animals"];
const XP_SCALE_MULTIPLIER = 0.25; // Tighter roguelike XP pacing (0.25x)

const CAT = window.NCS_CATALOG || {};
const LIFEPATHS   = CAT.LIFEPATHS   || {};
const BASE_DECK   = CAT.BASE_DECK   || [];
const REWARD_POOL = CAT.REWARD_POOL || [];
const MAIN_QUESTS      = CAT.MAIN_QUESTS      || [];
const SIDE_GIGS        = CAT.SIDE_GIGS        || [];
const ACT2_MAIN_QUESTS = CAT.ACT2_MAIN_QUESTS || [];
const ACT2_SIDE_GIGS   = CAT.ACT2_SIDE_GIGS   || [];
const ACT3_MAIN_QUESTS = CAT.ACT3_MAIN_QUESTS || [];
const ACT3_SIDE_GIGS   = CAT.ACT3_SIDE_GIGS   || [];

function getActMainQuests(act) {
  if (window.NCS_CATALOG && typeof window.NCS_CATALOG.getMainQuests === "function") {
    return window.NCS_CATALOG.getMainQuests(act);
  }
  if (act === 3) return ACT3_MAIN_QUESTS;
  return (act === 2) ? ACT2_MAIN_QUESTS : MAIN_QUESTS;
}

window.state = null;

function rollDamageWeather() {
  return {
    style: DAMAGE_WEATHER_STYLES[Math.floor(Math.random() * DAMAGE_WEATHER_STYLES.length)],
    seed: Math.floor(Math.random() * 900) + 17
  };
}

function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}


function getTarotMods(st) {
  const s = st || window.state;
  if (!s || !window.NCS_TAROT || typeof window.NCS_TAROT.sumMods !== "function") return {};
  return window.NCS_TAROT.sumMods(s) || {};
}
window.getTarotMods = getTarotMods;

// Multi-Enemy ASCII Row Sweep / AoE FX Dispatcher (read by render_views.js & render.js)
function triggerEnemyRowFx(enemyList, spec) {
  const st = window.state;
  if (!st || !Array.isArray(enemyList) || !enemyList.length) return;
  if (!st.enemyRowFx || typeof st.enemyRowFx !== "object") st.enemyRowFx = {};
  const s = spec || {};
  const baseNow = performance.now();
  const stagger = s.staggerMs != null ? s.staggerMs : 75;
  const dur = s.durationMs || 620;
  enemyList.forEach((entry, idx) => {
    const e = entry && entry.enemy ? entry.enemy : entry;
    if (!e || !e.id) return;
    const dmgVal = (entry && entry.dmg != null) ? entry.dmg : (s.dmg != null ? s.dmg : null);
    st.enemyRowFx[e.id] = {
      kind: s.kind || "smg",
      label: s.label || "",
      dmgText: dmgVal != null ? ((s.isCrit ? "CRIT -" : "-") + dmgVal) : (s.tagText || ""),
      isCrit: !!s.isCrit,
      startedAt: baseNow + idx * stagger,
      durationMs: dur,
      nonce: Math.floor(baseNow) + idx
    };
  });
}
window.triggerEnemyRowFx = triggerEnemyRowFx;

function pulseHandBuff(st, targetType) {
  if (!st) return;
  st.handBuffPulseTarget = targetType || "ALL";
  st.handBuffPulseUntil = performance.now() + 2600;
}
window.pulseHandBuff = pulseHandBuff;

// Computes live buff state & badge ONLY for cards that can actually use each buff
function getHandCardBuffState(st, card) {
  if (!st || !card) return null;
  const buffs = st.combatBuffs || {};
  const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
  const tm = getTarotMods(st);
  const vm = getVehicleMods(st);
  const P = window.Progression;
  const pFlags = (st.prog && st.prog.combatFlags) ? st.prog.combatFlags : {};
  const labels = [];
  let tone = null;

  const baseCost = (typeof card.tempCost === "number") ? card.tempCost : (card.cost || 0);
  const canUseDiscount = baseCost > 0;
  const canUseDmg = (card.dmg || 0) > 0;
  const canCrit = canUseDmg && !(tm.noCrits > 0);

  if (card.type === "WEAPON") {
    if (canUseDmg) {
      const bonusDmg = (buffs.nextWpnBonusDmg || 0) + (buffs.combatFirepower || 0) + (st.lastHackBuffsWpn || 0) + (buffs.tempBonusDmg || 0);
      if (bonusDmg > 0) {
        labels.push("+" + bonusDmg + " DMG");
        tone = "gold";
      }
      if (pFlags.playedClothingBeforeWpn && P && P.getPerkRank(st, "bod_wrecking_ball") && card.weaponClass === "Blunt") {
        labels.push("+" + (P.getPerkRank(st, "bod_wrecking_ball") * 15) + "% DMG");
        tone = "gold";
      }
    }
    if (canCrit) {
      const totCritB = (buffs.tempCritBonus || 0) + (buffs.nextWpnCritBonus || 0) +
        (pFlags.playedClothingBeforeWpn && P && P.getSkillRank(st, "shinobi") >= 20 ? 0.15 : 0);
      if (totCritB > 0) {
        labels.push("+" + Math.round(totCritB * 100) + "% CRIT");
        tone = "gold";
      }
    }
    if (canUseDiscount) {
      let wpnDisc = (buffs.turnAllCardDiscount || 0);
      if (pFlags.playedClothingBeforeWpn && cw.clothingWpnDiscount > 0) wpnDisc += cw.clothingWpnDiscount;
      if (cw.firstWpnDiscount > 0 && !pFlags.firstWeaponDoneTurn) wpnDisc += cw.firstWpnDiscount;
      if (P && card.weaponClass === "Firearms" && P.getPerkRank(st, "cool_run_n_gun") && !pFlags.firstFirearmDoneTurn) wpnDisc += 1;
      const effDisc = Math.min(baseCost, wpnDisc);
      if (effDisc > 0) {
        labels.push(effDisc >= baseCost ? "0R" : ("-" + effDisc + "R"));
        tone = tone || "gold";
      }
    }
  } else if (card.type === "CLOTHING") {
    if (canUseDiscount && (buffs.turnAllCardDiscount || 0) > 0) {
      const effDisc = Math.min(baseCost, buffs.turnAllCardDiscount);
      labels.push(effDisc >= baseCost ? "0R" : ("-" + effDisc + "R"));
      tone = "cyan";
    }
  } else if (card.type === "HACK") {
    if (canUseDiscount) {
      let hackDisc = (buffs.nextHackDiscount || 0) + (buffs.turnHackDiscount || 0) + (buffs.turnAllCardDiscount || 0);
      if (P && P.getPerkRank(st, "int_queue_accel") && (pFlags.hacksThisTurn || 0) % 2 === 1) hackDisc += 1;
      if (vm.firstHackDiscount > 0 && !st.firstHackPlayedInCombat) hackDisc += vm.firstHackDiscount;
      if (buffs.nextHackZeroCost) {
        labels.push("0R");
        tone = "cyan";
      } else if (P && P.getPerkRank(st, "int_queue_mastery") && (pFlags.hacksThisTurn || 0) === 2) {
        labels.push("0R");
        tone = "cyan";
      } else if (cw.firstHackFree > 0 && !st.firstHackPlayedInCombat) {
        labels.push("0R");
        tone = "cyan";
      } else if (hackDisc > 0) {
        const effDisc = Math.min(baseCost, hackDisc);
        labels.push(effDisc >= baseCost ? "0R" : ("-" + effDisc + "R"));
        tone = "cyan";
      }
    }
    if (canUseDmg) {
      const bonusHackDmg = (buffs.nextHackBonusDmg || 0) + (buffs.combatFirepower || 0);
      if (bonusHackDmg > 0) {
        labels.push("+" + bonusHackDmg + " DMG");
        tone = "cyan";
      }
      if ((buffs.nextHackDmgMult || 0) > 0) {
        labels.push("+" + Math.round(buffs.nextHackDmgMult * 100) + "% DMG");
        tone = "cyan";
      }
      if (P && P.getPerkRank(st, "int_hack_queue") && (pFlags.hacksThisTurn || 0) >= 1) {
        labels.push("+" + (P.getPerkRank(st, "int_hack_queue") * 15) + "% DMG");
        tone = "cyan";
      }
    } else if ((buffs.nextHackExtraStrip || 0) > 0) {
      labels.push("+" + buffs.nextHackExtraStrip + " ARM STRIP");
      tone = "cyan";
    }
  }

  if (!labels.length) return null;
  const freshPulse = !!(st.handBuffPulseUntil && performance.now() < st.handBuffPulseUntil &&
    (st.handBuffPulseTarget === "ALL" || st.handBuffPulseTarget === card.type));
  return {
    active: true,
    freshPulse: freshPulse,
    tone: tone || "gold",
    badge: labels.slice(0, 2).join(" • ")
  };
}
window.getHandCardBuffState = getHandCardBuffState;

// Hand Sort Modes: TYPE -> RARITY -> DMG -> BLK -> RAM -> NAME
const HAND_SORT_MODES = ["TYPE", "RARITY", "DMG", "BLK", "RAM", "NAME"];

function sortHandCards(st, modeOverride) {
  const s = st || window.state;
  if (!s || !Array.isArray(s.hand) || s.hand.length <= 1) return;
  const mode = modeOverride !== undefined ? modeOverride : s.handSortMode;
  if (!mode) return;

  const typeOrder = { WEAPON: 1, HACK: 2, CLOTHING: 3 };
  const rarOrder = { Iconic: 5, Epic: 4, Rare: 3, Uncommon: 2, Common: 1, Starter: 1 };
  const dmgOf = c => (c && c.dmg) ? (c.dmg * (c.hits || 1)) : 0;
  const blkOf = c => (c && c.block) ? c.block : 0;
  const ramOf = c => (typeof cardEffectiveCost === "function") ? cardEffectiveCost(c) : (c.cost || 0);
  const nameOf = c => String((c && c.name) || "").toLowerCase();

  s.hand.sort((a, b) => {
    if (mode === "TYPE") {
      const td = (typeOrder[a.type] || 9) - (typeOrder[b.type] || 9);
      if (td !== 0) return td;
      const rd = (rarOrder[b.quality] || 1) - (rarOrder[a.quality] || 1);
      if (rd !== 0) return rd;
      return ramOf(a) - ramOf(b) || nameOf(a).localeCompare(nameOf(b));
    }
    if (mode === "RARITY") {
      const rd = (rarOrder[b.quality] || 1) - (rarOrder[a.quality] || 1);
      if (rd !== 0) return rd;
      const td = (typeOrder[a.type] || 9) - (typeOrder[b.type] || 9);
      return td !== 0 ? td : nameOf(a).localeCompare(nameOf(b));
    }
    if (mode === "DMG") {
      const dd = dmgOf(b) - dmgOf(a);
      if (dd !== 0) return dd;
      return ramOf(a) - ramOf(b) || nameOf(a).localeCompare(nameOf(b));
    }
    if (mode === "BLK") {
      const bd = blkOf(b) - blkOf(a);
      if (bd !== 0) return bd;
      return ramOf(a) - ramOf(b) || nameOf(a).localeCompare(nameOf(b));
    }
    if (mode === "RAM") {
      const cd = ramOf(a) - ramOf(b);
      if (cd !== 0) return cd;
      const td = (typeOrder[a.type] || 9) - (typeOrder[b.type] || 9);
      return td !== 0 ? td : nameOf(a).localeCompare(nameOf(b));
    }
    return nameOf(a).localeCompare(nameOf(b));
  });
}
window.sortHandCards = sortHandCards;

function cycleHandSort() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE") return;
  const curIdx = HAND_SORT_MODES.indexOf(st.handSortMode);
  st.handSortMode = HAND_SORT_MODES[(curIdx + 1) % HAND_SORT_MODES.length];
  sortHandCards(st, st.handSortMode);
  if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.65 });
  if (window.renderApp) window.renderApp();
}
window.cycleHandSort = cycleHandSort;

function getVehicleMods(st) {
  if (!st || !window.NCS_VEHICLES || typeof window.NCS_VEHICLES.getActiveMods !== "function") return {};
  return window.NCS_VEHICLES.getActiveMods(st) || {};
}

// Quest-Depth Scaling + Night City Heat (0-5★):
//   - Depth: +8% Enemy HP & +6% Enemy DMG per cleared contract in current Act (cap +40% HP / +30% DMG)
//   - Heat:  +1★ per cleared contract (+2★ on clean win >=75% HP), max 5★
//            Each ★ adds +8% Enemy HP/DMG AND +12% Eddies + +8% Rare/Epic draft chance
function getDifficultyScaling(st) {
  const s = st || window.state || {};
  const depth = Math.max(0, s.actContractsCleared || 0);
  const heat = Math.max(0, Math.min(5, s.heat || 0));
  const depthHpBonus = Math.min(0.40, depth * 0.08);
  const depthDmgBonus = Math.min(0.30, depth * 0.06);
  const heatHpBonus = heat * 0.08;
  const heatDmgBonus = heat * 0.08;
  return {
    depth: depth,
    heat: heat,
    depthHpBonus: depthHpBonus,
    depthDmgBonus: depthDmgBonus,
    heatHpBonus: heatHpBonus,
    heatDmgBonus: heatDmgBonus,
    hpMult: Number(((1 + depthHpBonus + heatHpBonus) * ((s.legacyModifiers && s.legacyModifiers.enemyHpMult) || 1)).toFixed(2)),
    dmgMult: Number(((1 + depthDmgBonus + heatDmgBonus) * ((s.legacyModifiers && s.legacyModifiers.enemyDmgMult) || 1)).toFixed(2)),
    eddiesBonus: Number((heat * 0.12).toFixed(2)),
    rareBonus: Number((heat * 0.08).toFixed(2)),
    tacticalRamp: depth >= 2 || heat >= 2
  };
}
window.getDifficultyScaling = getDifficultyScaling;

function formatHeatStars(heatVal) {
  const h = Math.max(0, Math.min(5, Math.round(heatVal || 0)));
  return "★".repeat(h) + "☆".repeat(5 - h);
}
window.formatHeatStars = formatHeatStars;

function adjustHeat(delta, reason) {
  const st = window.state;
  if (!st) return 0;
  const before = Math.max(0, Math.min(5, st.heat || 0));
  st.heat = Math.max(0, Math.min(5, before + (delta || 0)));
  if (reason && typeof logMsg === "function") {
    logMsg(">> [NIGHT CITY HEAT] " + reason + " -> " + formatHeatStars(st.heat) + " (" + st.heat + "/5★)");
  }
  return st.heat;
}
window.adjustHeat = adjustHeat;

function rollOriginLoadout(key, lp, prog) {
  const pickOne = arr => (Array.isArray(arr) && arr.length) ? arr[Math.floor(Math.random() * arr.length)] : null;
  const summary = {
    hpDelta: 0,
    eddies: 40,
    attrsRolled: [],
    perksRolled: [],
    beltItems: [],
    wildcardCards: []
  };

  // 1. Vitality & Starting Cash Variance
  const hpDelta = Math.floor(Math.random() * 11) - 3; // -3 to +7 HP variance
  const startEddies = 35 + Math.floor(Math.random() * 36); // E$35 to E$70
  summary.hpDelta = hpDelta;
  summary.eddies = startEddies;

  // 2. Starting Attributes & Rookie Perk Variance (uses exact progression.js keys!)
  const attrPoolByLp = {
    Corpo:        ["intelligence", "intelligence", "cool", "tech", "reflexes", "body"],
    "Street Kid": ["reflexes", "reflexes", "cool", "body", "intelligence", "tech"],
    Nomad:        ["body", "body", "tech", "reflexes", "cool", "intelligence"]
  };
  const allAttrKeys = ["body", "reflexes", "tech", "intelligence", "cool"];
  const weightedAttrs = attrPoolByLp[key] || allAttrKeys;
  if (prog && prog.attrs) {
    // Auto-roll 4-5 background attribute points with lifepath bias + wildcard variance
    const totalAutoPts = 4 + (Math.random() < 0.45 ? 1 : 0);
    const spendable = Math.max(0, (prog.attrPoints || 0));
    const bonusOriginPts = 2; // Extra flavor variance so runs feel distinct right away
    let ptsToDistribute = Math.min(totalAutoPts, Math.max(2, spendable - 1) + bonusOriginPts);
    const consumedFromPool = Math.max(0, Math.min(spendable - 1, ptsToDistribute - bonusOriginPts));
    prog.attrPoints = Math.max(2, spendable - consumedFromPool);

    const addedMap = {};
    for (let i = 0; i < ptsToDistribute; i++) {
      const k = (i === ptsToDistribute - 1)
        ? pickOne(allAttrKeys)
        : pickOne(weightedAttrs);
      if (k && (prog.attrs[k] || 3) < 20) {
        prog.attrs[k] = (prog.attrs[k] || 3) + 1;
        addedMap[k] = (addedMap[k] || 0) + 1;
      }
    }
    const shortLbl = { body: "BOD", reflexes: "REF", tech: "TECH", intelligence: "INT", cool: "COOL" };
    Object.keys(addedMap).forEach(k => summary.attrsRolled.push("+" + addedMap[k] + " " + (shortLbl[k] || k.toUpperCase())));

    // Invest starter Perk Point into 1 random unlocked Rookie Perk (refundable anytime via Free Perk Respec!)
    const PD = window.NCS_PROGRESSION_DATA;
    if (PD && Array.isArray(PD.PERKS)) {
      prog.perks = prog.perks || {};
      const eligible = PD.PERKS.filter(pk =>
        pk && (pk.req || 4) <= ((prog.attrs && prog.attrs[pk.attr]) || 3) && !prog.perks[pk.id]
      );
      const chosenPk = pickOne(eligible);
      if (chosenPk && (prog.perkPoints || 0) > 0) {
        prog.perks[chosenPk.id] = 1;
        prog.perkPoints = Math.max(0, (prog.perkPoints || 1) - 1);
        summary.perksRolled.push(chosenPk.name);
      }
    }
  }

  // 3. Starting Belt Items (1-2 Random Common/Uncommon Consumables)
  const starterBeltPool = [
    "MaxDoc Mk.1", "Bounce Back Mk.1", "Frag Grenade", "EMP Grenade",
    "Breach Shard", "Tyrosine Injector", "Health Booster", "RAM Jolt",
    "Stamina Booster", "Detoxifier Ampoule", "Flashbang Grenade",
    "Char Incendiary Grenade", "Memory Boost Shard"
  ];
  const belt = [null, null, null, null];
  const beltCount = Math.random() < 0.55 ? 2 : 1;
  const bCopy = starterBeltPool.slice();
  for (let i = 0; i < beltCount && bCopy.length; i++) {
    const idx = Math.floor(Math.random() * bCopy.length);
    const itName = bCopy.splice(idx, 1)[0];
    belt[i] = itName;
    summary.beltItems.push(itName);
  }

  // 4. Starting Deck Variety (1 Wildcard Weapon + 1 Wildcard Clothing + 1 Wildcard Quick Hack + Uncommon Lucky Roll)
  const lpWpns = (lp.weapons || []).map((c, i) => ({ ...c, uid: "w" + i }));
  const lpClass = key === "Street Kid" ? "Edged" : (key === "Nomad" ? "Blunt" : "Firearms");
  const wpnPool = REWARD_POOL.filter(c =>
    c.type === "WEAPON" && c.weaponClass === lpClass &&
    (c.quality === "Common" || c.quality === "Uncommon") &&
    (!c.actTier || c.actTier <= 1) &&
    !lpWpns.some(w => w.name.toLowerCase() === c.name.toLowerCase())
  );
  if (lpWpns.length >= 2 && wpnPool.length) {
    const randWpn = { ...pickOne(wpnPool), uid: "w1_rand" };
    lpWpns[1] = randWpn;
    summary.wildcardCards.push(randWpn.name);
  }

  const baseCards = BASE_DECK.map((c, i) => ({ ...c, uid: "b" + i }));

  // Swap 2nd Edgerunner Jacket for a random Common/Uncommon Clothing card (scaled to Common or Uncommon)
  const clothPool = REWARD_POOL.filter(c =>
    c.type === "CLOTHING" && (c.quality === "Common" || c.quality === "Uncommon") && c.name !== "Edgerunner Jacket"
  );
  if (baseCards.length > 1 && clothPool.length) {
    const rawC = pickOne(clothPool);
    const qRoll = Math.random() < 0.45 ? "Uncommon" : (rawC.quality || "Common");
    const scaledC = (window.NCS_CATALOG && typeof window.NCS_CATALOG.scaleClothingToQuality === "function")
      ? window.NCS_CATALOG.scaleClothingToQuality(rawC, qRoll)
      : { ...rawC };
    scaledC.uid = "b1_cloth";
    baseCards[1] = scaledC;
    summary.wildcardCards.push(scaledC.name);
  }

  // Swap last Quick Hack for a random Common/Uncommon Quick Hack (possibly Uncommon tier!)
  const hackPool = REWARD_POOL.filter(c =>
    c.type === "HACK" && (c.quality === "Common" || c.quality === "Uncommon") &&
    c.name !== "Ping" && c.name !== "Short Circuit" && c.name !== "Overheat"
  );
  if (baseCards.length >= 8 && hackPool.length) {
    const rawH = pickOne(hackPool);
    const qRoll = Math.random() < 0.50 ? "Uncommon" : (rawH.quality || "Common");
    const scaledH = (window.NCS_CATALOG && typeof window.NCS_CATALOG.scaleQuickHackToQuality === "function")
      ? window.NCS_CATALOG.scaleQuickHackToQuality(rawH, qRoll)
      : { ...rawH };
    scaledH.uid = "b7_hack";
    baseCards[baseCards.length - 1] = scaledH;
    summary.wildcardCards.push(scaledH.name);
  }

  // 45% lucky chance to upgrade 1 remaining Common starter Quick Hack or Clothing to Uncommon
  if (Math.random() < 0.45 && window.NCS_CATALOG) {
    const candidates = baseCards.map((c, idx) => ({ c, idx })).filter(x => x.c.quality === "Common" && (x.c.type === "HACK" || x.c.type === "CLOTHING"));
    const lucky = pickOne(candidates);
    if (lucky) {
      const up = lucky.c.type === "HACK"
        ? window.NCS_CATALOG.scaleQuickHackToQuality(lucky.c, "Uncommon")
        : window.NCS_CATALOG.scaleClothingToQuality(lucky.c, "Uncommon");
      up.uid = lucky.c.uid;
      baseCards[lucky.idx] = up;
    }
  }

  return {
    deck: [...lpWpns, ...baseCards],
    belt: belt,
    hpDelta: hpDelta,
    eddies: startEddies,
    summary: summary
  };
}

function makeState(lpKey, opts) {
  const o = opts || {};
  const key = (lpKey && LIFEPATHS[lpKey]) ? lpKey : (Object.keys(LIFEPATHS)[0] || "Corpo");
  const lp = LIFEPATHS[key] || { hpBonus: 0, weapons: [] };
  const pw = rollDamageWeather();
  const baseBuffs = window.BeltItems ? window.BeltItems.createEmptyCombatBuffs() : {};
  const prog = window.Progression ? window.Progression.createInitialState(key) : null;
  const origin = rollOriginLoadout(key, lp, prog);
  const startHp = Math.max(60, 75 + (lp.hpBonus || 0) + origin.hpDelta);

  const st = {
    phase: o.skipSplash ? "TITLE" : "SPLASH",
    act: 1,
    actContractsCleared: 0,
    heat: 0,
    lifepath: key,
    selectedLifepath: key,
    originRoll: origin.summary,
    district: "Watson",
    location: "Night City",
    ownedVehicles: ["archer_hella"],
    activeVehicleId: "archer_hella",
    gigRerollUsed: false,
    selectedBoardIdx: null,
    draftRerollUsed: false,
    hp: startHp,
    maxHp: startHp,
    block: 0,
    ram: 3,
    maxRam: 3,
    eddies: origin.eddies,
    xp: 0,
    level: 1,
    levelUpPulseUntil: 0,
    prog: prog,
    _progHpBonus: 0,
    _progRamBonus: 0,
    _cwTarotHpBonus: 0,
    _cwTarotRamBonus: 0,
    turnNum: 0,
    cardsPlayedThisTurn: 0,
    weaponsPlayedThisTurn: 0,
    killsThisCombat: 0,
    lastHackBuffsWpn: 0,
    firstBattleGraceUsed: false,
    isFirstBattleGrace: false,
    firstHackPlayedInCombat: false,
    firstClothingPlayedInCombat: false,
    firstClothingPlayedThisTurn: false,
    biomonitorUsedInCombat: false,
    judgementUsedInCombat: false,
    retainedRamForNextTurn: 0,
    sameTypeRamUsedTurn: false,
    cardTypeCountsTurn: {},
    handBuffPulseUntil: 0,
    handBuffPulseTarget: null,
    enemyRowFx: {},
    secondHeartUsedInRun: false,
    _selfIceUsed: false,
    _revulsorUsed: false,
    _reflexTunerUsed: false,
    _ramReallocUsed: false,
    _camilloUsed: false,
    cyberware: [],
    tarots: [],
    playerStatus: {},
    playerStatusAt: {},
    combatBuffs: baseBuffs,
    weatheringStyle: pw.style,
    weatheringSeed: pw.seed,
    belt: origin.belt,
    deck: origin.deck,
    droppedIconics: [],
    drawPile: [],
    hand: [],
    handSortMode: null,
    discardPile: [],
    mainIdx: 0,
    gigPool: [...SIDE_GIGS],
    options: [],
    active: null,
    battleIdx: 1,
    battleTotal: 1,
    battleIntroUntil: 0,
    battleTicker: "SYS.NET // HOSTILES LOCKED — TAP TARGET",
    battleTickerTone: "cyan",
    enemies: [],
    targetIdx: 0,
    relicUnlocked: false,
    glitchTier: 0,
    lethalOverrideUsed: false,
    victory: null,
    hubs: [],
    activeHub: "V's Apartment",
    hubPicks: 0,
    hubsUsed: [],
    hubSession: null,
    postHeistFree: false,
    cycleCount: 0,
    activeEndingId: null,
    legacyModifiers: {},
    quest1StimGranted: false,
    quietExitHeatCooled: false,
    signalDrawUsedTurn: false,
    logs: []
  };

  // Apply persisted New Game+ / Loop Legacy modifiers (Cycle +N)
  const leg = (window.SaveSystem && typeof window.SaveSystem.getLoopLegacy === "function")
    ? window.SaveSystem.getLoopLegacy()
    : null;
  if (leg && leg.cycleCount > 0) {
    const lm = (leg.legacyModifiers && typeof leg.legacyModifiers === "object") ? { ...leg.legacyModifiers } : {};
    st.cycleCount = leg.cycleCount;
    st.activeEndingId = leg.activeEndingId || null;
    st.legacyModifiers = lm;

    // 1. Flatline Protocol (The Devil): +2 INT, -15% Starting E$, Relic Glitch T1 on Floor 1
    if (lm.bonusInt > 0 && st.prog && st.prog.attrs) {
      st.prog.attrs.intelligence = Math.min(20, (st.prog.attrs.intelligence || 3) + lm.bonusInt);
    }
    if (lm.startEddiesMult && lm.startEddiesMult !== 1) {
      st.eddies = Math.max(10, Math.round(st.eddies * lm.startEddiesMult));
    }
    if (lm.startGlitchTier > 0) {
      st.glitchTier = Math.max(st.glitchTier || 0, lm.startGlitchTier);
      st.playerStatus.GLITCH = st.glitchTier;
    }

    // 2. Redline Encore (The Sun): +1 Street Cred Milestone (SC 10 Known Merc) & +1 Heat ★
    if (lm.startStreetCred > 0 && st.prog) {
      st.prog.streetCred = Math.max(st.prog.streetCred || 1, lm.startStreetCred);
      if (st.prog.streetCred >= 10 && st.belt.length < 5) st.belt.push(null);
    }
    if (lm.startHeatBonus > 0) {
      st.heat = Math.min(5, (st.heat || 0) + lm.startHeatBonus);
    }

    // 3. Dust on the Windshield (The Star): +15% Max HP
    if (lm.maxHpMult && lm.maxHpMult > 1) {
      st.maxHp = Math.round(st.maxHp * lm.maxHpMult);
      st.hp = st.maxHp;
    }

    // 4. Signal in the Static (Temperance): Early Relic Tree + Malorian Arms 3516
    if (lm.earlyRelicAndMalorian) {
      st.relicUnlocked = true;
      if (st.prog) st.prog.relicPoints = (st.prog.relicPoints || 0) + 1;
      if (window.NCS_CATALOG && typeof window.NCS_CATALOG.getQuestRewardCard === "function") {
        const mal = window.NCS_CATALOG.getQuestRewardCard("Malorian Arms 3516");
        if (mal && !st.deck.some(c => c && c.name === mal.name)) {
          st.deck.unshift({ ...mal, uid: "loop_malorian_" + Date.now() });
          if (typeof window.NCS_CATALOG.markIconicDropped === "function") {
            window.NCS_CATALOG.markIconicDropped(st, mal);
          }
        }
      }
    }

    // 6. XXI : The World (True Loop): +1 Permanent Max RAM
    if (lm.bonusMaxRam > 0) {
      st.maxRam += lm.bonusMaxRam;
      st.ram = st.maxRam;
    }
  }

  if (window.Progression) window.Progression.syncPlayerVitals(st);
  if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
  return st;
}

function hasCyberware(st, idOrName) {
  if (!st || !Array.isArray(st.cyberware)) return false;
  const low = String(idOrName).toLowerCase();
  return st.cyberware.some(c =>
    String(c.id || "").toLowerCase() === low ||
    String(c.name || "").toLowerCase() === low
  );
}

// Bottom TELEMETRY log stays plain static action history (no typing animations)
function logMsg(msg) {
  if (!window.state) return;
  window.state.logs.unshift(msg);
  if (window.state.logs.length > 50) window.state.logs.pop();
}

// Animated Dynamic Battle Telemetry Line (sits left of TURN X in Hostiles header)
function emitBattleTicker(text, tone) {
  if (!window.state) return;
  window.state.battleTicker = text;
  window.state.battleTickerTone = tone || "cyan";
  if (window.startBattleTicker) {
    window.startBattleTicker(text, tone || "cyan");
  }
}

function logDaemonUpload(hackName, targetName) {
  logMsg(">> BREACH PROTOCOL: " + hackName + " executed on [" + targetName + "]");
  emitBattleTicker("[>..] UPLOADING_DAEMON: " + hackName.toUpperCase() + " -> " + targetName.toUpperCase(), "cyan");
}

function applyStatusToUnit(unit, statusKey, stacks, isPlayer) {
  if (isPlayer && window.state && window.state.turnNum === 1) {
    const vm = getVehicleMods(window.state);
    if (vm.turn1ImmuneDebuff) {
      logMsg(">> [DEMIURGE] Turn 1 Chassis Shield blocked " + statusKey + "!");
      return { applied: false, immune: true };
    }
  }
  if (window.CombatRules) {
    return window.CombatRules.applyStatus(unit, statusKey, stacks, isPlayer, {
      logMsg: logMsg,
      emitBattleTicker: emitBattleTicker
    });
  }
  if (!unit || !statusKey) return { applied: false };
  const map = isPlayer ? unit.playerStatus : unit.status;
  map[statusKey] = (map[statusKey] || 0) + (stacks || 1);
  return { applied: true };
}

function tryShockChainArc(primaryEnemy, baseDmg, baseStacks, quality, forceArc) {
  if (!window.state || !window.CombatRules) return;
  window.CombatRules.tryShockChainArc(
    window.state, primaryEnemy, baseDmg, baseStacks, quality, forceArc,
    { logMsg: logMsg, emitBattleTicker: emitBattleTicker, hitEnemy: hitEnemy }
  );
}

function dismissSplash() {
  if (!window.state) window.state = makeState("Corpo", { skipSplash: true });
  else window.state.phase = "TITLE";
  window.state.location = "Lifepath Selection";
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  if (window.GameMusic) window.GameMusic.syncToState(window.state);
  if (window.renderApp) window.renderApp();
}

function showActSplash(actNum, nextPhase) {
  const st = window.state;
  if (!st) return;
  const num = Math.max(1, Math.min(3, Number(actNum) || 1));
  st.actSplashNum = num;
  st.actSplashNextPhase = nextPhase || "BOARD";
  st.phase = "ACT_SPLASH";
  if (typeof window.rollActSplashAsset === "function") window.rollActSplashAsset(num);
  if (window.BgEngine) window.BgEngine.syncPhase(st);
  if (window.GameAudio) window.GameAudio.playEvent(num >= 2 ? "relic_glitch" : "ui_select");
  if (window.GameMusic) window.GameMusic.syncToState(st);
  if (window.renderApp) window.renderApp();
}
window.showActSplash = showActSplash;

function dismissActSplash() {
  const st = window.state;
  if (!st) return;
  const next = st.actSplashNextPhase || "BOARD";
  st.actSplashNextPhase = null;
  st.phase = next;
  if (next === "BOARD" && (!Array.isArray(st.options) || !st.options.length)) {
    rollOptions();
  }
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  if (window.BgEngine) window.BgEngine.syncPhase(st);
  if (window.GameMusic) window.GameMusic.syncToState(st);
  if (window.renderApp) window.renderApp();
}
window.dismissActSplash = dismissActSplash;

function rollOptions(keepRerollFlag) {
  const st = window.state;
  const mainList = getActMainQuests(st.act || 1);
  const main = mainList[st.mainIdx] || null;
  const copy = [...st.gigPool];
  const gigSlots = (st.act || 1) >= 2 ? 3 : 2;
  const picks = [];
  for (let i = 0; i < Math.min(gigSlots, copy.length); i++) {
    picks.push({ kind: "GIG", quest: copy.splice(Math.floor(Math.random() * copy.length), 1)[0] });
  }
  st.options = [...(main ? [{ kind: "MAIN", quest: main }] : []), ...picks];
  if (window.GigMutators) {
    st.options.forEach(opt => { opt.mutators = window.GigMutators.rollMutatorsForOption(opt, st); });
  }
  if (!keepRerollFlag) st.gigRerollUsed = false;
  st.selectedBoardIdx = null;
  st.location = "Gig Board";
  if (window.BoardMap && typeof window.BoardMap.resetToDistrict === "function") {
    window.BoardMap.resetToDistrict(st.district || "Watson", st.act || 1);
  }
}

function selectBoardQuest(idx) {
  const st = window.state;
  if (!st || st.phase !== "BOARD" || !Array.isArray(st.options) || !st.options[idx]) return;
  st.selectedBoardIdx = idx;
  const opt = st.options[idx];
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  if (window.GameVoice) window.GameVoice.triggerEvent("fixer_intercept", { quest: opt.quest });
  if (window.BoardMap && typeof window.BoardMap.focusQuest === "function") {
    window.BoardMap.focusQuest(opt.quest, opt.kind);
  }
  if (window.renderApp) window.renderApp();
}

function acceptSelectedQuest() {
  const st = window.state;
  if (!st || st.phase !== "BOARD") return;
  if (typeof st.selectedBoardIdx !== "number" || !st.options || !st.options[st.selectedBoardIdx]) return;
  startQuest(st.selectedBoardIdx);
}
window.selectBoardQuest = selectBoardQuest;
window.acceptSelectedQuest = acceptSelectedQuest;

function startAct2() {
  const st = window.state;
  if (!st) return;
  st.act = 2;
  st.actContractsCleared = 0;
  st.heat = Math.max(0, (st.heat || 0) - 2); // Laid low after Konpeki Plaza (-2★ Heat)
  st.mainIdx = 0;
  st.active = null;
  st.victory = null;
  st.district = "Badlands";
  st.location = "Gig Board";
  st.gigPool = [...(window.NCS_CATALOG && window.NCS_CATALOG.getSideGigs ? window.NCS_CATALOG.getSideGigs(2) : ACT2_SIDE_GIGS)];
  st.hp = st.maxHp; // Full recovery entering Act 2

  // Ensure Relic Biochip is unlocked & grant Jackie's Arch (Heroes memorial unlock)
  if (!st.relicUnlocked) {
    st.relicUnlocked = true;
    const relicCw = window.NCS_CYBERWARE && window.NCS_CYBERWARE.get("relic_biochip");
    if (relicCw && !st.cyberware.some(x => x.id === "relic_biochip")) {
      st.cyberware.push({ ...relicCw });
      if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    }
  }
  if (!Array.isArray(st.ownedVehicles)) st.ownedVehicles = ["archer_hella"];
  if (!st.ownedVehicles.includes("jackies_arch")) {
    st.ownedVehicles.push("jackies_arch");
    logMsg(">> [HEROES] Unlocked iconic ride: [Jackie's Arch] added to The Garage!");
  }

  rollOptions();
  logMsg(">> ══ ACT 2: NIGHT CITY UNLOCKED ══ Badlands, Westbrook, Heywood, Santo Domingo & Pacifica open!");
  showActSplash(2, "BOARD");
}
window.startAct2 = startAct2;

function startAct3() {
  const st = window.state;
  if (!st) return;
  st.act = 3;
  st.actContractsCleared = 0;
  st.heat = Math.max(0, (st.heat || 0) - 2); // Slipped past NCPD perimeter into Dogtown (-2★ Heat)
  st.mainIdx = 0;
  st.active = null;
  st.victory = null;
  st.district = "Dogtown";
  st.location = "Gig Board";
  st.gigPool = [...(window.NCS_CATALOG && window.NCS_CATALOG.getSideGigs ? window.NCS_CATALOG.getSideGigs(3) : ACT3_SIDE_GIGS)];
  st.hp = st.maxHp; // Full recovery entering Act 3 Endgame

  if (!st.relicUnlocked) {
    st.relicUnlocked = true;
    const relicCw = window.NCS_CYBERWARE && window.NCS_CYBERWARE.get("relic_biochip");
    if (relicCw && !st.cyberware.some(x => x.id === "relic_biochip")) {
      st.cyberware.push({ ...relicCw });
      if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    }
  }

  rollOptions();
  logMsg(">> ══ ACT 3: DOGTOWN & ARASAKA TOWER ENDGAME ══ Afterlife, Embers & Dogtown Black Market open!");
  showActSplash(3, "BOARD");
}
window.startAct3 = startAct3;

function rerollGigBoard() {
  const st = window.state;
  if (!st || st.phase !== "BOARD" || st.gigRerollUsed) return;
  const vm = getVehicleMods(st);
  const tm = getTarotMods(st);
  if (!vm.gigReroll && !(tm.freeReroll > 0)) return;
  st.gigRerollUsed = true;
  rollOptions(true);
  const v = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
  const srcName = vm.gigReroll ? (v ? v.name.toUpperCase() : "VEHICLE") : "WHEEL OF FORTUNE";
  logMsg(">> [" + srcName + "] Rerolled Gig Board contracts!");
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  if (window.renderApp) window.renderApp();
}

function startRun(lpKey, opts) {
  const o = opts || {};
  window.state = makeState(lpKey, { skipSplash: true });
  rollOptions();
  const or = window.state.originRoll || {};
  const perkTxt = (or.perksRolled && or.perksRolled.length) ? ("PERK: " + or.perksRolled.join(", ")) : "PERK: +1 PT";
  const attrTxt = (or.attrsRolled && or.attrsRolled.length) ? ("ATTRS: " + or.attrsRolled.join(" ")) : "";
  const gearTxt = (or.beltItems && or.beltItems.length) ? ("BELT: " + or.beltItems.join(" + ")) : "BELT: EMPTY";
  logMsg(">> JACKED IN // " + window.state.lifepath.toUpperCase() + " | " + attrTxt + " | " + perkTxt);
  logMsg(">> ORIGIN GEAR // " + gearTxt + (or.wildcardCards && or.wildcardCards.length ? (" | DECK WILDCARDS: " + or.wildcardCards.join(", ")) : ""));
  if (o.skipActSplash) {
    window.state.phase = "BOARD";
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.syncToState(window.state);
    if (window.renderApp) window.renderApp();
  } else {
    showActSplash(1, "BOARD");
  }
}

function startQuest(idx) {
  const st = window.state;
  const opt = st.options[idx];
  if (!opt) return;
  st.lastDistrict = st.district || "Watson";
  st.active = opt;
  st.district = opt.quest.district || "Watson";
  st.hotDistrict = st.district;
  st.location = opt.quest.location || opt.quest.name || st.district;

  // Vehicle quest-start supply perk (e.g. Colby "Gran Butte" free MaxDoc Mk.1)
  const vm = getVehicleMods(st);
  if (vm.questStartMed && window.BeltItems && Array.isArray(st.belt) && st.belt.includes(null)) {
    window.BeltItems.addToBelt(st, vm.questStartMed, logMsg);
    logMsg(">> [VEHICLE SUPPLY] Stashed free " + vm.questStartMed + " from trunk!");
  }
  const lmQ = st.legacyModifiers || {};
  if (lmQ.quest1FreeStim && !st.quest1StimGranted && window.BeltItems && Array.isArray(st.belt) && st.belt.includes(null)) {
    st.quest1StimGranted = true;
    window.BeltItems.addToBelt(st, lmQ.quest1FreeStim, logMsg);
    logMsg(">> [★ STAR LEGACY] Aldecaldos trunk supply: free [" + lmQ.quest1FreeStim + "] stashed!");
  }

  const maxCap = opt.kind === "MAIN" ? 20 : 10;
  const lo = opt.quest.battlesMin != null ? opt.quest.battlesMin : (opt.quest.battles || 3);
  const hi = opt.quest.battlesMax != null ? opt.quest.battlesMax : (opt.quest.battles || 3);
  const rolledBattles = lo + Math.floor(Math.random() * (Math.max(0, hi - lo) + 1));
  st.battleTotal = Math.min(maxCap, Math.max(1, rolledBattles));
  st.battleIdx = 1;

  if (opt.kind === "GIG") st.gigPool = st.gigPool.filter(g => g.id !== opt.quest.id);
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  setupBattle();
  st.phase = "BATTLE";
  if (window.GameMusic) window.GameMusic.syncToState(st);
  if (window.renderApp) window.renderApp();
}

function pickNextBattleTrack(st) {
  const hasBossOrElite = Array.isArray(st.enemies) && st.enemies.some(e => e && (e.tier === "BOSS" || e.tier === "ELITE"));
  const q = st.active && st.active.quest ? st.active.quest : {};
  const fac = String(q.faction || "").toLowerCase();
  const dist = String(st.district || q.district || "").toLowerCase();

  const stdPool = [
    "zero-breach_136B_Gm_CAP8.json",
    "tyger-chrome_122B_Dm_CAP8.json",
    "japantown-raid_155B_Em_CAP8.json",
    "arasaka-echo_88B_Bm_CAP8.json"
  ];
  const fullPool = hasBossOrElite
    ? ["blackwall-spike_145B_Dm_CAP8.json"].concat(stdPool)
    : stdPool.concat(["blackwall-spike_145B_Dm_CAP8.json"]);

  const prevBattle = window._lastBattleTrackFile || null;
  const curPlaying = (window.GameMusic && typeof window.GameMusic.getStatus === "function")
    ? (window.GameMusic.getStatus().currentFile || null)
    : null;
  const avoid = new Set([prevBattle, curPlaying].filter(Boolean));

  // Prefer thematic track only when it wasn't just played on the previous battle
  let preferred = null;
  if (hasBossOrElite) preferred = "blackwall-spike_145B_Dm_CAP8.json";
  else if (fac.indexOf("arasaka") !== -1) preferred = "arasaka-echo_88B_Bm_CAP8.json";
  else if (dist.indexOf("japantown") !== -1) preferred = "japantown-raid_155B_Em_CAP8.json";
  else if (fac.indexOf("tyger") !== -1) preferred = "tyger-chrome_122B_Dm_CAP8.json";

  let chosen = null;
  if (preferred && !avoid.has(preferred) && Math.random() < 0.65) {
    chosen = preferred;
  } else {
    const fresh = fullPool.filter(t => !avoid.has(t));
    const pool = fresh.length ? fresh : fullPool;
    chosen = pool[Math.floor(Math.random() * pool.length)];
  }
  window._lastBattleTrackFile = chosen;
  return chosen;
}

function setupBattle() {
  const st = window.state;
  const q = st.active.quest;
  st.battleIntroUntil = performance.now() + (500 + Math.floor(Math.random() * 301));

  st.enemies = window.EnemyAI ? window.EnemyAI.spawnEncounter(q, st.battleIdx, st.battleTotal) : [];
  st.battleNonce = (st.battleNonce || 0) + 1;
  st.battleTrackFile = pickNextBattleTrack(st);

  // First Battle Grace removed for tighter roguelike difficulty
  st.isFirstBattleGrace = false;
  st.firstBattleGraceUsed = true;

  st.targetIdx = 0;
  st.turnNum = 0;
  st.killsThisCombat = 0;
  st.lastHackBuffsWpn = 0;
  st.firstHackPlayedInCombat = false;
  st.firstClothingPlayedInCombat = false;
  st.biomonitorUsedInCombat = false;
  st.judgementUsedInCombat = false;
  st.retainedRamForNextTurn = 0;
  st.enemyRowFx = {};
  st._selfIceUsed = false;
  st._revulsorUsed = false;
  st._reflexTunerUsed = false;
  st._ramReallocUsed = false;
  st._camilloUsed = false;
  st.combatBuffs = window.BeltItems ? window.BeltItems.createEmptyCombatBuffs() : {};

  if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
  const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
  const tm = getTarotMods(st);
  const vm = getVehicleMods(st);
  const lmBlk = (st.legacyModifiers && st.legacyModifiers.startBlockBonus) || 0;
  st.block = (tm.noTurn1Block > 0) ? 0 : Math.max(0, (cw.startBlock || 0) + (vm.startBlock || 0) + lmBlk);

  if (cw.battleStartHeal > 0) {
    st.hp = Math.min(st.maxHp, st.hp + cw.battleStartHeal);
    logMsg(">> [THE EMPRESS] Battle start heal: +" + cw.battleStartHeal + " HP");
  }
  // Relic Biochip no longer erodes Max HP per battle (preserves player total HP across Acts)
  if (cw.turn1Camo > 0) st.combatBuffs.dodgeHalf = true;

  if (window.Progression) window.Progression.onCombatStart(st, logMsg);

  st.drawPile = shuffle(st.deck.map(c => ({ ...c })));
  st.discardPile = [];
  st.hand = [];

  if (cw.turn1PingAll > 0 || vm.turn1RevealIntents > 0) {
    st.enemies.forEach(e => { if (e && e.hp > 0) applyStatusToUnit(e, "PING", 1, false); });
    logMsg(vm.turn1RevealIntents > 0 ? ">> [MURKMOBILE SCANNER] Turn 1 enemy intents revealed!" : ">> [KIROSHI OPTICS] Turn 1 PING applied to all hostiles!");
  }
  if (cw.turn1AoeDmg > 0) {
    st.enemies.forEach(e => {
      if (e && e.hp > 0) {
        hitEnemy(e, cw.turn1AoeDmg);
        if (cw.turn1AoeStatus) applyStatusToUnit(e, cw.turn1AoeStatus, 2, false);
        if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + e.id, "explode", { duration: 480 });
      }
    });
    logMsg(">> [PROJECTILE LAUNCH SYSTEM] Opening wrist salvo: " + cw.turn1AoeDmg + " AoE DMG!");
  }
  if (vm.turn1AoeDmg > 0) {
    st.enemies.forEach(e => {
      if (e && e.hp > 0) {
        hitEnemy(e, vm.turn1AoeDmg);
        if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + e.id, "explode", { duration: 480 });
      }
    });
    logMsg(">> [MILITECH BASILISK] Opening hover-tank barrage: " + vm.turn1AoeDmg + " AoE DMG!");
  }
  if (vm.turn1DmgRandom > 0) {
    const alive = st.enemies.filter(e => e && e.hp > 0);
    if (alive.length) {
      const pick = alive[Math.floor(Math.random() * alive.length)];
      hitEnemy(pick, vm.turn1DmgRandom);
      if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + pick.id, "bullet", { duration: 450 });
      logMsg(">> [QUADRA HOON] Opening salvo: " + pick.name + " -" + vm.turn1DmgRandom + " DMG!");
    }
  }
  if (vm.turn1BurnAll > 0) {
    st.enemies.forEach(e => { if (e && e.hp > 0) applyStatusToUnit(e, "BURN", vm.turn1BurnAll, false); });
    triggerEnemyRowFx(st.enemies.filter(e => e && e.hp > 0), { kind: "burn", label: "THERMAL", tagText: "+BURN" });
    logMsg(">> [QUADRA CHARON] Thermal exhaust applied +" + vm.turn1BurnAll + " BURN to all hostiles!");
  }
  if (tm.towerStartAoe > 0 || tm.towerStartStrip > 0) {
    const aliveT = st.enemies.filter(e => e && e.hp > 0);
    aliveT.forEach(e => {
      if (tm.towerStartStrip > 0) e.armor = Math.max(0, e.armor - tm.towerStartStrip);
      if (tm.towerStartAoe > 0) hitEnemy(e, tm.towerStartAoe);
      if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + e.id, "explode", { duration: 480 });
    });
    triggerEnemyRowFx(aliveT.map(e => ({ enemy: e, dmg: tm.towerStartAoe })), { kind: "blast", label: "TOWER SHATTER" });
    logMsg(">> [THE TOWER] Shattered -" + (tm.towerStartStrip || 0) + " ARM & dealt " + (tm.towerStartAoe || 0) + " AoE DMG!");
  }
  if (tm.startSelfBurn > 0) {
    applyStatusToUnit(st, "BURN", tm.startSelfBurn, true);
    logMsg(">> [KNIGHT OF WANDS] Ignited +" + tm.startSelfBurn + " BURN on V!");
  }

  if (window.GigMutators) window.GigMutators.applyBattleStart(st, logMsg);
  if (window.CombatRhythm) window.CombatRhythm.onBattleStart();
  if (st.block > 0) logMsg(">> STARTING DEFENSE: +" + st.block + " BLK");
  emitBattleTicker("HOSTILES ENGAGED // " + st.enemies.map(e => e.name.toUpperCase()).join(" + "), "pink");
  if (window.GameVoice && st.enemies.length) {
    const leadFoe = st.enemies.find(e => e && e.tier === "BOSS") || st.enemies.find(e => e && e.tier === "ELITE") || st.enemies[0];
    const introEv = leadFoe && leadFoe.tier === "BOSS"
      ? "boss_intro"
      : (leadFoe && leadFoe.tier === "ELITE" ? "elite_intro" : "battle_start");
    window.GameVoice.triggerEvent(introEv, { enemy: leadFoe });
  }
  startTurn();
}

function drawCards(n) {
  const st = window.state;
  const count = Math.max(0, n || 0);
  for (let i = 0; i < count; i++) {
    if (!st.drawPile.length) {
      if (!st.discardPile.length) break;
      st.drawPile = shuffle(st.discardPile);
      st.discardPile = [];
      logMsg(">> DECK RESHUFFLED FROM DISCARD");
    }
    st.hand.push(st.drawPile.pop());
  }
  if (st.handSortMode) sortHandCards(st, st.handSortMode);
}

function applyTurnRelicGlitch() {
  const st = window.state;
  st.hand.forEach(c => { delete c.tempCost; delete c.glitchScramble; });

  const hpPct = st.hp / Math.max(1, st.maxHp);
  let effectiveTier = st.glitchTier || 0;
  if (hpPct < 0.15) effectiveTier = Math.max(effectiveTier, 3);
  else if (hpPct < 0.35 && Math.random() < 0.25) effectiveTier = Math.max(effectiveTier, 2);
  else if (hpPct < 0.60 && Math.random() < 0.15) effectiveTier = Math.max(effectiveTier, 1);

  if (effectiveTier >= 1 && st.hand.length) {
    const pick = st.hand[Math.floor(Math.random() * st.hand.length)];
    pick.glitchScramble = true;
  }
  const forceFlux = !!(st.legacyModifiers && st.legacyModifiers.ramFluxPerTurn);
  if ((effectiveTier >= 2 || forceFlux) && st.hand.length) {
    const pick = st.hand[Math.floor(Math.random() * st.hand.length)];
    const delta = Math.random() < 0.5 ? -1 : 1;
    pick.tempCost = Math.max(0, pick.cost + delta);
    logMsg((forceFlux ? "[⚡ STATIC FLUX] " : "[!RELIC!] RAM_FLUX // ") + pick.name + " cost -> " + pick.tempCost + "R");
    emitBattleTicker("[!RELIC!] RAM_FLUX // " + pick.name.toUpperCase() + " -> " + pick.tempCost + "R", "pink");
    if (window.GameAudio) window.GameAudio.playEvent("relic_glitch", { gainScale: 0.7 });
    if (window.GameMusic) window.GameMusic.triggerRelicGlitch(900);
  }
}

function startTurn() {
  const st = window.state;
  st.turnNum = (st.turnNum || 0) + 1;
  st.cardsPlayedThisTurn = 0;
  st.weaponsPlayedThisTurn = 0;
  st.bluntPlayedThisTurn = 0;
  st.firstClothingPlayedThisTurn = false;
  st.sameTypeRamUsedTurn = false;
  st.signalDrawUsedTurn = false;
  st.cardTypeCountsTurn = {};

  const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
  const tm = getTarotMods(st);
  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});
  const retain = !!buffs.retainBlock && !cw.noRetainBlock;
  buffs.retainBlock = false;
  buffs.turnThornsDmg = 0;
  buffs.turnCounterDmg = 0;
  if (!retain && st.turnNum > 1) {
    if (!cw.noRetainBlock && window.Progression && window.Progression.getSkillRank(st, "solo") >= 55 && st.block > 0) {
      st.block = Math.floor(st.block * 0.5);
    } else if (!cw.noRetainBlock && cw.retainBlockCap > 0 && st.block > 0) {
      st.block = Math.min(st.block, cw.retainBlockCap);
    } else {
      st.block = 0;
    }
  }

  const turnMods = window.BeltItems ? window.BeltItems.onTurnStart(st, { logMsg: logMsg }) : { extraRam: 0, drawPenalty: 0 };
  const progMods = window.Progression ? window.Progression.onTurnStart(st, logMsg) : { extraDraw: 0, extraRam: 0, extraBlock: 0 };

  let extraRam = (turnMods.extraRam || 0) + (progMods.extraRam || 0);
  let extraDraw = (progMods.extraDraw || 0);

  if (st.turnNum === 1) {
    const vm = getVehicleMods(st);
    const lmT1 = st.legacyModifiers || {};
    extraRam += (cw.startRam || 0) + (vm.turn1Ram || 0) + (lmT1.turn1BonusRam || 0);
    extraDraw += (cw.turn1Draw || 0) + (vm.turn1Draw || 0) + (window.GigMutators ? window.GigMutators.getTurn1ExtraDraw(st) : 0);
    const hasBoss = Array.isArray(st.enemies) && st.enemies.some(e => e && e.hp > 0 && e.tier === "BOSS");
    const hasElite = Array.isArray(st.enemies) && st.enemies.some(e => e && e.hp > 0 && e.tier === "ELITE");
    if (hasBoss && cw.bossTurn1Ram > 0) extraRam += cw.bossTurn1Ram;
    if (hasBoss && tm.bossTurn1Draw > 0) extraDraw += tm.bossTurn1Draw;
    if (!hasBoss && !hasElite && tm.normalTurn1DrawPenalty > 0) extraDraw -= tm.normalTurn1DrawPenalty;
    if (tm.lowHpTurn1Ram > 0 && st.hp < Math.floor(st.maxHp * 0.60)) {
      extraRam += tm.lowHpTurn1Ram;
      logMsg(">> [THE HANGED MAN] Low-HP surge: +" + tm.lowHpTurn1Ram + " RAM!");
    }
  } else if (st.retainedRamForNextTurn > 0) {
    extraRam += st.retainedRamForNextTurn;
    logMsg(">> [TEMPERANCE] Retained +" + st.retainedRamForNextTurn + " unused RAM!");
    st.retainedRamForNextTurn = 0;
  }

  if (tm.turnStartCleanse > 0 && st.playerStatus) {
    const debuffKeys = Object.keys(st.playerStatus).filter(k => st.playerStatus[k] > 0 && k !== "GLITCH");
    if (debuffKeys.length) {
      const ck = debuffKeys[0];
      st.playerStatus[ck] -= tm.turnStartCleanse;
      if (st.playerStatus[ck] <= 0) delete st.playerStatus[ck];
      logMsg(">> [QUEEN OF CUPS] Cleansed 1 " + ck + " stack!");
    }
  }

  const canGainTurnBlock = !(st.turnNum === 1 && tm.noTurn1Block > 0);
  if (canGainTurnBlock && cw.turnBlock > 0) st.block += cw.turnBlock;
  if (canGainTurnBlock && cw.lowHpBlock > 0 && st.hp < Math.floor(st.maxHp * 0.5)) st.block += cw.lowHpBlock;
  if (cw.lowHpDraw > 0 && st.hp < Math.floor(st.maxHp * 0.3)) extraDraw += cw.lowHpDraw;
  if (cw.turnHeal > 0) st.hp = Math.min(st.maxHp, st.hp + cw.turnHeal);

  if (cw.sandyTurn > 0 && st.turnNum % cw.sandyTurn === 0) {
    extraRam += (cw.sandyRam || 1);
    extraDraw += (cw.sandyDraw || 0);
    if (canGainTurnBlock && cw.sandyBlock > 0) st.block += cw.sandyBlock;
    logMsg(">> [SANDEVISTAN] Time Dilated: +" + (cw.sandyRam || 1) + " RAM" + (cw.sandyDraw ? (", +" + cw.sandyDraw + " Draw") : "") + "!");
    emitBattleTicker("[>>>⚡<<<] SANDEVISTAN OVERCLOCK!", "yellow");
  }

  st.ram = st.maxRam + extraRam;

  if (st.hand.length) {
    st.discardPile.push(...st.hand);
    st.hand = [];
  }
  drawCards(Math.max(1, 5 + extraDraw - (turnMods.drawPenalty || 0)));
  applyTurnRelicGlitch();

  // Wheel of Fortune Turn 1 tax (+1 RAM on 1 random card in opening hand)
  if (st.turnNum === 1 && tm.turn1TaxCard > 0 && st.hand.length) {
    const taxPick = st.hand[Math.floor(Math.random() * st.hand.length)];
    taxPick.tempCost = (typeof taxPick.tempCost === "number" ? taxPick.tempCost : (taxPick.cost || 0)) + 1;
    logMsg(">> [WHEEL OF FORTUNE] Opening tax: " + taxPick.name + " costs +1 RAM this turn.");
  }
  // Queen of Wands Turn 1 random discard
  if (st.turnNum === 1 && tm.turn1DiscardRandom > 0 && st.hand.length > 1) {
    const dIdx = Math.floor(Math.random() * st.hand.length);
    const dropped = st.hand.splice(dIdx, 1)[0];
    if (dropped) {
      st.discardPile.push(dropped);
      logMsg(">> [QUEEN OF WANDS] Turn 1 discard: " + dropped.name);
    }
  }

  // Low-HP Turn-Start Music Bitcrush (when V is in the red <= 30% HP, gets heavier closer to death)
  const hpRatio = (st.hp || 0) / Math.max(1, st.maxHp || 1);
  if (hpRatio <= 0.30 && window.GameMusic && typeof window.GameMusic.triggerLowHpBitcrush === "function") {
    window.GameMusic.triggerLowHpBitcrush(hpRatio);
  }

  // ANM-044: Trigger post-action active status animations on sprites once at Beginning of Turn
  if (window.SpriteAnim && typeof window.SpriteAnim.triggerTurnStartStatuses === "function") {
    window.SpriteAnim.triggerTurnStartStatuses("player-v", st.playerStatus);
    (st.enemies || []).forEach(e => {
      if (e && e.hp > 0) window.SpriteAnim.triggerTurnStartStatuses("enemy-" + e.id, e.status);
    });
  }
}

function autoTarget() {
  const st = window.state;
  if (!st || !Array.isArray(st.enemies)) return;
  if (!st.enemies[st.targetIdx] || st.enemies[st.targetIdx].hp <= 0) {
    const nxt = st.enemies.findIndex(e => e.hp > 0);
    if (nxt !== -1) {
      st.targetIdx = nxt;
      logMsg(">> AUTO-TARGET: " + st.enemies[nxt].name);
    }
  }
}

function hitEnemy(e, dmg, opts) {
  if (!e || e.hp <= 0 || !dmg || dmg <= 0) return { armorBroken: false, hpLost: 0, totalDealt: 0 };
  const hadArmor = e.armor > 0;
  const ignorePct = (opts && opts.armorIgnorePct) ? Math.max(0, Math.min(1, opts.armorIgnorePct)) : 0;
  let r = dmg;
  if (e.armor > 0) {
    const effectiveArm = ignorePct > 0 ? Math.floor(e.armor * (1 - ignorePct)) : e.armor;
    const absorbed = Math.min(effectiveArm, r);
    e.armor = Math.max(0, e.armor - absorbed);
    r -= absorbed;
  }
  const beforeHp = e.hp;
  const excess = Math.max(0, r - beforeHp);
  e.hp = Math.max(0, e.hp - r);
  if (e.hp <= 0 && excess > 0 && window.CombatRhythm) window.CombatRhythm.recordOverkill(excess);
  return { armorBroken: hadArmor && e.armor <= 0, hpLost: beforeHp - e.hp, totalDealt: dmg };
}

function cardEffectiveCost(c) {
  const st = window.state;
  let base = (typeof c.tempCost === "number") ? c.tempCost : (c.cost || 0);
  if (!st) return base;

  const P = window.Progression;
  const f = (st.prog && st.prog.combatFlags) ? st.prog.combatFlags : {};
  const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};

  const buffs = st.combatBuffs || {};
  const allDisc = buffs.turnAllCardDiscount || 0;
  if (c.type === "HACK") {
    if (buffs.nextHackZeroCost) return 0;
    if (cw.firstHackFree > 0 && !st.firstHackPlayedInCombat) return 0;
    if (P && P.getPerkRank(st, "int_queue_mastery") && f.hacksThisTurn === 2) return 0;
    let disc = (buffs.turnHackDiscount || 0) + (buffs.nextHackDiscount || 0) + allDisc;
    if (P && P.getPerkRank(st, "int_queue_accel") && f.hacksThisTurn % 2 === 1) disc += 1;
    if (cw.covertDiscount > 0 && (c.name === "Ping" || c.name === "Bait" || c.name === "Sonic Shock" || c.name === "Memory Wipe" || c.name === "Request Backup")) {
      disc += cw.covertDiscount;
    }
    const vm = getVehicleMods(st);
    if (vm.firstHackDiscount > 0 && !st.firstHackPlayedInCombat) disc += vm.firstHackDiscount;
    base = Math.max(0, base - disc);
  } else if (c.type === "WEAPON") {
    let disc = allDisc;
    if (P && c.weaponClass === "Firearms" && P.getPerkRank(st, "cool_run_n_gun") && !f.firstFirearmDoneTurn) disc += 1;
    if (cw.firstWpnDiscount > 0 && !f.firstWeaponDoneTurn) disc += cw.firstWpnDiscount;
    if (cw.clothingWpnDiscount > 0 && f.playedClothingBeforeWpn) disc += cw.clothingWpnDiscount;
    base = Math.max(0, base - disc);
  } else if (allDisc > 0) {
    base = Math.max(0, base - allDisc);
  }
  return base;
}

function pickEnemyActionForV(enemy) {
  if (!enemy) return "impact";
  if (enemy.intent && enemy.intent.actionFx) return enemy.intent.actionFx;
  if (enemy.faction === "Maelstrom" || enemy.faction === "Arasaka") return Math.random() < 0.45 ? "shock" : "bullet";
  if (enemy.faction === "Tyger Claws") return Math.random() < 0.55 ? "blood" : "impact";
  if (enemy.faction === "Militech") return Math.random() < 0.4 ? "explode" : "bullet";
  return Math.random() < 0.5 ? "blood" : "impact";
}

function detectEnemyBulletSweep(enemy) {
  if (!enemy || !enemy.intent || enemy.intent.actionFx !== "bullet" || (enemy.intent.hits || 1) < 2) return null;
  const nm = String(enemy.intent.name || "").toLowerCase();
  if (nm.indexOf("hmg") !== -1 || nm.indexOf("lmg") !== -1 || nm.indexOf("autocannon") !== -1 || nm.indexOf("ajax") !== -1 || nm.indexOf("gatling") !== -1 || nm.indexOf("defender") !== -1) {
    return "heavy";
  }
  return "smg";
}

function useBeltSlot(slotIdx) {
  const st = window.state;
  if (!st || !window.BeltItems) return false;
  const rawItem = st.belt[slotIdx];
  const itemDef = rawItem && window.BeltItems.getCatalogItem(rawItem);

  let savedRamCost = null;
  if (itemDef && window.Progression && window.Progression.getPerkRank(st, "tech_health_freak") && itemDef.category === "Medical Inhaler" && itemDef.ramCost > 0) {
    savedRamCost = itemDef.ramCost;
    itemDef.ramCost = 0;
  }

  const hpBeforeUse = st.hp;
  const enemySnap = Array.isArray(st.enemies) ? st.enemies.map(e => ({ e: e, hp: e.hp, arm: e.armor })) : [];
  const ok = window.BeltItems.useSlot(st, slotIdx, {
    logMsg: logMsg,
    drawCards: drawCards,
    hitEnemy: hitEnemy,
    applyStatusToUnit: applyStatusToUnit,
    tryShockChainArc: tryShockChainArc,
    autoTarget: autoTarget,
    checkClear: checkClear
  });

  if (savedRamCost !== null && itemDef) itemDef.ramCost = savedRamCost;

  if (ok) {
    const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
    const tm = getTarotMods(st);
    const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});
    const healedAmt = Math.max(0, st.hp - hpBeforeUse);
    if (healedAmt > 0) {
      let healMod = 0;
      if (itemDef && itemDef.category === "Medical Inhaler" && tm.medHealMult > 0) healMod += tm.medHealMult;
      if (tm.healEffPenalty > 0) healMod -= tm.healEffPenalty;
      if (healMod !== 0) {
        const delta = Math.round(healedAmt * healMod);
        st.hp = Math.max(1, Math.min(st.maxHp, st.hp + delta));
      }
    }
    if (itemDef && itemDef.category === "Throwable") {
      const hitRows = [];
      enemySnap.forEach(s => {
        const dealt = (s.hp - s.e.hp) + Math.max(0, s.arm - s.e.armor);
        if (dealt > 0) hitRows.push({ enemy: s.e, dmg: dealt });
      });
      if (hitRows.length) {
        const fxKind = itemDef.vfxType === "contagion" ? "contagion" : (itemDef.actionFx === "shock" ? "shock" : "blast");
        triggerEnemyRowFx(hitRows, { kind: fxKind, label: itemDef.name.toUpperCase() });
        if (window.GameVoice && typeof window.GameVoice.triggerComicSfx === "function") {
          window.GameVoice.triggerComicSfx(fxKind === "shock" ? "hack" : "explode");
        }
      } else if (itemDef.effect && itemDef.effect.aoeStatusAll && Array.isArray(st.enemies)) {
        const living = st.enemies.filter(e => e && e.hp > 0);
        triggerEnemyRowFx(living.map(e => ({ enemy: e, dmg: null })), { kind: "shock", label: itemDef.name.toUpperCase(), tagText: "+" + itemDef.effect.aoeStatusAll });
      }
    } else if (itemDef && itemDef.effect && itemDef.effect.pingAllEnemies && Array.isArray(st.enemies)) {
      const living = st.enemies.filter(e => e && e.hp > 0);
      triggerEnemyRowFx(living.map(e => ({ enemy: e, dmg: null })), { kind: "ping", label: itemDef.name.toUpperCase(), tagText: "+PING" });
    }
    if (itemDef && itemDef.id === "glitter") {
      pulseHandBuff(st, "ALL");
    } else if (itemDef && (itemDef.id === "black_lace" || itemDef.id === "tyrosine_injector" || itemDef.id === "synaptic_accelerator_vial")) {
      pulseHandBuff(st, "WEAPON");
    } else if (itemDef && (itemDef.id === "breach_shard" || itemDef.id === "ice_breaker_daemon_shard")) {
      pulseHandBuff(st, "HACK");
    }
    if (cw.beltBlock > 0 && st.phase === "BATTLE" && !buffs.noBeltBlockTurn) st.block += cw.beltBlock;
    if (itemDef) emitBattleTicker("[BELT] " + itemDef.icon + " " + itemDef.name.toUpperCase() + " ACTIVATED!", "green");
    if (window.Progression) {
      window.Progression.awardSkillXp(st, "engineer", 10, logMsg);
      if (window.Progression.getPerkRank(st, "tech_field_medic") && st.phase === "BATTLE" && !buffs.noBeltBlockTurn) {
        st.block += 4;
        logMsg(">> [FIELD MEDIC] +4 BLK from Belt Item!");
      }
    }
    if (window.renderApp) window.renderApp();
  }
  return ok;
}

function handleEnemyKilled(st, card, deadEnemy, cw) {
  if (!deadEnemy) return;
  st.killsThisCombat = (st.killsThisCombat || 0) + 1;
  if (window.GameVoice) {
    const deathEv = deadEnemy.tier === "BOSS" ? "boss_death" : (deadEnemy.tier === "ELITE" ? "elite_death" : "enemy_death");
    window.GameVoice.triggerEvent(deathEv, { enemy: deadEnemy });
  }
  if (window.DamagePopups) window.DamagePopups.spawnKillStamp(deadEnemy.name);
  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});

  if (cw.ramOnKill > 0) st.ram += cw.ramOnKill;
  if (cw.ramOnKillNext > 0) buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + cw.ramOnKillNext;
  if (cw.healOnKill > 0) st.hp = Math.min(st.maxHp, st.hp + cw.healOnKill);
  if (cw.blockOnKill > 0) st.block += cw.blockOnKill;
  if (card && card.healOnKill > 0) {
    st.hp = Math.min(st.maxHp, st.hp + card.healOnKill);
    logMsg(">> [" + card.name.toUpperCase() + "] Kill heal: +" + card.healOnKill + " HP!");
  }
  if (deadEnemy.status && deadEnemy.status.ROOT) {
    st.hp = Math.min(st.maxHp, st.hp + 6);
    st.ram += 1;
    logMsg(">> [CRIPPLE MOVEMENT] Rooted kill bonus: +6 HP & +1 RAM!");
  }
  if (cw.newtonBonus > 0 && st.killsThisCombat % 2 === 0) {
    st.ram += 1;
    st.block += 3;
    logMsg(">> [NEWTON MODULE] 2nd kill surge: +1 RAM & +3 BLK!");
  }

  const P = window.Progression;
  if (!P) return;
  if (P.getPerkRank(st, "bod_pain_to_gain") && st.block > 0) {
    st.hp = Math.min(st.maxHp, st.hp + 8);
    logMsg(">> [PAIN TO GAIN] Shielded kill: +8 HP!");
  }
  if (P.getPerkRank(st, "bod_savage_sling") && card.weaponClass === "Blunt") {
    const heal = Math.round(st.maxHp * 0.15);
    st.hp = Math.min(st.maxHp, st.hp + heal);
    st.enemies.filter(o => o !== deadEnemy && o.hp > 0).forEach(o => hitEnemy(o, 10));
    logMsg(">> [SAVAGE SLING] +" + heal + " HP & 10 AoE Blunt splash!");
  }
  if (P.getPerkRank(st, "ref_slaughterhouse") && deadEnemy.status && deadEnemy.status.BLEED) {
    st.ram += 1;
    drawCards(1);
    logMsg(">> [SLAUGHTERHOUSE] Bleeding kill: +1 RAM & Draw 1!");
  }
  if (P.getPerkRank(st, "tech_glutton") && Math.random() < 0.20 && window.BeltItems) {
    window.BeltItems.addToBelt(st, "Frag Grenade", logMsg);
  }
  if (P.hasRelic(st, "rel_limiter_rem") && card.weaponClass === "Blunt") {
    st.enemies.filter(o => o !== deadEnemy && o.hp > 0).forEach(o => hitEnemy(o, 6));
    logMsg(">> [RELIC: LIMITER REMOVAL] 6 AoE shockwave!");
  }
  if (P.getSkillRank(st, "engineer") >= 60) {
    st.enemies.filter(o => o !== deadEnemy && o.hp > 0).forEach(o => {
      hitEnemy(o, 8);
      applyStatusToUnit(o, "SHOCK", 1, false);
    });
    logMsg(">> [ENGINEER R60] Kill EMP: 8 AoE Shock!");
  }
}

function playCard(idx) {
  const st = window.state;
  const card = st.hand[idx];
  if (!card) return;
  const cost = cardEffectiveCost(card);
  if (cost > st.ram) return;

  // Remove played card from hand BEFORE resolving effects/draws/sorts so
  // sorting or drawing mid-play can never shift indices and splice the wrong card.
  st.hand.splice(idx, 1);

  const ramBefore = st.ram;
  autoTarget();
  st.ram -= cost;
  st.cardsPlayedThisTurn = (st.cardsPlayedThisTurn || 0) + 1;

  const P = window.Progression;
  const CR = window.CombatRules;
  const cw = CR ? CR.aggregatePassives(st) : {};
  const tm = getTarotMods(st);
  const pStats = P ? P.getDerivedStats(st) : { bonusCritChance: 0, bonusCritDmg: 0 };
  const pFlags = (st.prog && st.prog.combatFlags) ? st.prog.combatFlags : {};
  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});
  const primaryEnemy = st.enemies[st.targetIdx] || st.enemies.find(x => x.hp > 0);
  let returnToHand = false;
  let didCrit = false;

  // Queen of Wands: 2+ cards of same type in a turn grants +1 RAM (once/turn)
  st.cardTypeCountsTurn = st.cardTypeCountsTurn || {};
  st.cardTypeCountsTurn[card.type] = (st.cardTypeCountsTurn[card.type] || 0) + 1;
  if (tm.sameTypeRamOnce > 0 && !st.sameTypeRamUsedTurn && st.cardTypeCountsTurn[card.type] >= 2) {
    st.sameTypeRamUsedTurn = true;
    st.ram += 1;
    logMsg(">> [QUEEN OF WANDS] 2x " + card.type + " combo: +1 RAM!");
  }
  // Knight of Wands: Every 3rd card played deals 5 AoE Thermal DMG
  if (tm.thirdCardThermalAoe > 0 && st.cardsPlayedThisTurn % 3 === 0) {
    const aliveW = st.enemies.filter(o => o && o.hp > 0);
    aliveW.forEach(o => hitEnemy(o, tm.thirdCardThermalAoe));
    triggerEnemyRowFx(aliveW.map(o => ({ enemy: o, dmg: tm.thirdCardThermalAoe })), { kind: "burn", label: "THERMAL SURGE" });
    logMsg(">> [KNIGHT OF WANDS] 3rd-card thermal burst: " + tm.thirdCardThermalAoe + " AoE DMG!");
  }

  if (cw.fourthCardBlock > 0 && st.cardsPlayedThisTurn % 4 === 0) {
    st.block += cw.fourthCardBlock;
    logMsg(">> [REINFORCED TENDONS] 4th card evasion: +" + cw.fourthCardBlock + " BLK");
  }
  if (P && P.getPerkRank(st, "ref_tailwind") && st.cardsPlayedThisTurn % 4 === 0 && !pFlags.tailwindUsedTurn) {
    pFlags.tailwindUsedTurn = true;
    st.ram += 1;
    logMsg(">> [TAILWIND] 4th card tempo: +1 RAM!");
  }
  if (P && P.getSkillRank(st, "shinobi") >= 40) st.block += 1;
  if (P && P.getSkillRank(st, "shinobi") >= 50 && st.cardsPlayedThisTurn === 3) drawCards(1);

  if (card.type === "WEAPON") {
    st.weaponsPlayedThisTurn = (st.weaponsPlayedThisTurn || 0) + 1;

    // Targeting:
    //  - Shotguns (blastAdjacent): Target + 1 unit immediately above & below
    //  - Sweep (SMGs/ARs/LMGs): Bottom-Up sweep from Target upward (targetIdx -> 0)
    const isShotgunBlast = !!(card.blastAdjacent || /shotgun/i.test(card.name || ""));
    const isTwinPierce = !!(card.twinPierce || /rasetsu/i.test(card.name || ""));
    let targets;
    if (isShotgunBlast && CR && typeof CR.resolveAdjacentTargets === "function") {
      targets = CR.resolveAdjacentTargets(st.enemies, st.targetIdx);
    } else if (isTwinPierce && primaryEnemy) {
      const secondary = (st.enemies || []).find(o => o && o !== primaryEnemy && o.hp > 0);
      targets = secondary ? [primaryEnemy, secondary] : [primaryEnemy];
    } else if (card.bulletSweep && CR) {
      targets = CR.resolveSweepTargets(st.enemies, st.targetIdx, card.quality || "Common");
    } else {
      targets = primaryEnemy ? [primaryEnemy] : [];
    }

    const vm = getVehicleMods(st);
    const rhythmMod = (window.CombatRhythm && typeof window.CombatRhythm.getCombatBonus === "function") ? window.CombatRhythm.getCombatBonus() : { bonusDmg: 0, bonusCrit: 0 };
    let critChance = 0.08 + (card.critBonus || 0) + (buffs.tempCritBonus || 0) + (buffs.nextWpnCritBonus || 0) + (pStats.bonusCritChance || 0) + (cw.critChance || 0) + (st.turnNum === 1 ? (vm.turn1Crit || 0) : 0) + (rhythmMod.bonusCrit || 0);
    if ((card.dmg || 0) > 0 && !(tm.noCrits > 0)) buffs.nextWpnCritBonus = 0;
    if (card.weaponClass === "Firearms" && primaryEnemy && primaryEnemy.status && primaryEnemy.status.JAMMED) {
      critChance += 0.20;
    }
    if (card.weaponClass === "Firearms") critChance += (cw.firearmsCrit || 0);
    if (card.weaponClass === "Edged") critChance += (cw.edgedCrit || 0);
    if (P) {
      if (P.getSkillRank(st, "headhunter") >= 20 && !pFlags.firstWeaponDoneTurn) critChance += 0.10;
      if (P.getSkillRank(st, "shinobi") >= 20 && pFlags.playedClothingBeforeWpn) critChance += 0.15;
      if (P.getSkillRank(st, "solo") >= 40 && (card.weaponClass === "Blunt" || card.weaponClass === "Edged")) critChance += 0.10;
      if (P.getPerkRank(st, "ref_sharpshooter") && (card.hits || 1) > 1) critChance += P.getPerkRank(st, "ref_sharpshooter") * 0.05;
      if (P.getPerkRank(st, "cool_focus") && card.weaponClass === "Firearms" && !pFlags.firstFirearmDoneTurn && ramBefore >= st.maxRam) {
        critChance += P.getPerkRank(st, "cool_focus") * 0.10;
      }
      if (P.getPerkRank(st, "cool_deadeye") && st.hp >= Math.floor(st.maxHp * 0.75)) {
        critChance += P.getPerkRank(st, "cool_deadeye") * 0.05;
      }
      if (P.hasRelic(st, "rel_vuln_analytic") && !pFlags.vulnUsedTurn) critChance += 0.25;
      if (P.getPerkRank(st, "cool_tungsten") && st.hp >= Math.floor(st.maxHp * 0.75) && (card.cost || 0) >= 2) {
        critChance = 1.0;
      }
    }

    const isCrit = (tm.noCrits > 0) ? false : (Math.random() < critChance);
    didCrit = isCrit;
    if (isCrit) pFlags.critsThisCombat = (pFlags.critsThisCombat || 0) + 1;
    if (tm.weaponHpCost > 0) st.hp = Math.max(1, st.hp - tm.weaponHpCost);

    let critMult = 1.5 + (pStats.bonusCritDmg || 0) + (cw.critDmg || 0);
    if (P) {
      if (P.getPerkRank(st, "cool_deadeye") && st.hp >= Math.floor(st.maxHp * 0.75)) critMult += P.getPerkRank(st, "cool_deadeye") * 0.10;
      if (P.hasRelic(st, "rel_spatial_map") && card.weaponClass === "Edged") critMult += 0.25;
      if (P.hasRelic(st, "rel_machine_learn")) critMult += Math.min(5, pFlags.critsThisCombat || 0) * 0.10;
    }

    let flatBonus = (buffs.tempBonusDmg || 0) + (buffs.nextWpnBonusDmg || 0) + (buffs.combatFirepower || 0) + (cw.allWpnDmg || 0) + (cw.wpnFlatDmg || 0) + (st.lastHackBuffsWpn || 0) + (rhythmMod.bonusDmg || 0);
    if (!isCrit && tm.nonCritDmgPenalty > 0) flatBonus -= tm.nonCritDmgPenalty;
    st.lastHackBuffsWpn = 0;
    buffs.nextWpnBonusDmg = 0;
    if (st.turnNum === 1) flatBonus += (cw.turn1Dmg || 0) + (vm.turn1WpnDmg || 0);
    if (card.weaponClass === "Firearms") flatBonus += (cw.firearmsDmg || 0);
    if (card.weaponClass === "Edged" || card.weaponClass === "Blunt") flatBonus += (cw.meleeDmg || 0);
    if (card.weaponClass === "Edged") flatBonus += (cw.edgedDmg || 0);
    if ((card.hits || 1) > 1 && card.weaponClass === "Firearms") flatBonus += (cw.multiHitDmg || 0);
    if (card.weaponClass === "Blunt") {
      if (card.consecBluntBonus > 0 && (st.bluntPlayedThisTurn || 0) > 0) {
        flatBonus += card.consecBluntBonus * st.bluntPlayedThisTurn;
      }
      st.bluntPlayedThisTurn = (st.bluntPlayedThisTurn || 0) + 1;
    }

    let stripAmt = (card.stripArmor || 0) + (cw.stripArmor || 0);
    if (isCrit && tm.critStripArmor > 0 && (card.weaponClass === "Edged" || card.weaponClass === "Firearms")) {
      stripAmt += tm.critStripArmor;
    }
    if (P && P.getPerkRank(st, "tech_bolt")) stripAmt += P.getPerkRank(st, "tech_bolt") * 2;
    if (P && P.hasRelic(st, "rel_vuln_analytic") && !pFlags.vulnUsedTurn) {
      pFlags.vulnUsedTurn = true;
      stripAmt += 4;
    }
    if (P && P.getPerkRank(st, "ref_ready_reloaded") && card.weaponClass === "Firearms" && !pFlags.firstFirearmDoneTurn && ramBefore >= 2) {
      drawCards(1);
      if (P.getPerkRank(st, "ref_ready_reloaded") >= 2) flatBonus += 2;
    }
    if (P && P.getPerkRank(st, "ref_lead_steel") && card.weaponClass === "Edged") {
      st.block += P.getPerkRank(st, "ref_lead_steel") * 2;
    }
    if (card.block && !(st.turnNum === 1 && tm.noTurn1Block > 0)) st.block += card.block;

    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", isCrit ? "crit" : (card.vfx || "slash"), isCrit);

    let anyArmorBroken = false;
    let displayHitDmg = 0;
    const rowFxEntries = [];

    targets.forEach((e, tIdx) => {
      if (!e || e.hp <= 0) return;
      const wasAlive = e.hp > 0;
      const eUid = "enemy-" + e.id;

      if (stripAmt > 0) {
        const had = e.armor > 0;
        e.armor = Math.max(0, e.armor - stripAmt);
        if (had && e.armor <= 0) anyArmorBroken = true;
      }

      let baseHit = Math.max(1, (card.dmg || 0) + flatBonus);
      if (card.name === "M251s Ajax" && GANG_FACTIONS.includes(e.faction)) baseHit += 2;
      if (card.name === "Satori" && e.status && e.status.BLEED) baseHit += 6;

      let dmgMult = 1.0;
      if (card.status === "SHOCK" && (e.augmented || (CR && CR.isMechanicalUnit(e)))) dmgMult *= 1.5;
      if (cw.vsMachineMult > 0 && CR && CR.isMechanicalUnit(e)) dmgMult += cw.vsMachineMult;
      if (cw.vsContagionMult > 0 && e.status && e.status.CONTAGION) dmgMult += cw.vsContagionMult;
      if (card.weaponClass === "Edged" || card.weaponClass === "Blunt") dmgMult += (cw.meleeMult || 0);
      if (card.weaponClass === "Firearms") dmgMult += (cw.firearmsMult || 0);
      if (st.turnNum === 1 && !pFlags.firstWeaponDoneTurn && cw.turn1WpnMult > 0) dmgMult += cw.turn1WpnMult;
      if (tm.devilDmgMult > 0) dmgMult += tm.devilDmgMult;
      if (tm.aoeMultiDmgMult > 0 && (targets.length > 1 || (card.hits || 1) > 1)) dmgMult += tm.aoeMultiDmgMult;

      if (P) {
        if (P.getPerkRank(st, "cool_killer_inst") && st.turnNum === 1 && !pFlags.firstWeaponDoneTurn) dmgMult += 0.25;
        if (P.getPerkRank(st, "bod_juggernaut") && st.block > 0) dmgMult += 0.15;
        if (P.getPerkRank(st, "bod_wrecking_ball") && card.weaponClass === "Blunt" && pFlags.playedClothingBeforeWpn) {
          dmgMult += P.getPerkRank(st, "bod_wrecking_ball") * 0.15;
        }
        if (P.getPerkRank(st, "bod_die_die_die") && card.weaponClass === "Firearms" && st.ram <= 1) {
          dmgMult += P.getPerkRank(st, "bod_die_die_die") * 0.15;
        }
        if (P.getPerkRank(st, "int_smart_synergy") && card.weaponClass === "Firearms" && Object.keys(e.status || {}).length > 0) {
          dmgMult += 0.30;
        }
        if (P.getSkillRank(st, "solo") >= 20 && card.weaponClass === "Blunt") dmgMult += 0.20;
        if (P.getSkillRank(st, "shinobi") >= 45 && ((card.cost || 0) <= 1 || (card.hits || 1) > 1)) dmgMult += 0.20;
      }

      const scaledHit = Math.max(1, Math.round(baseHit * Math.max(0.25, dmgMult)));
      const hitDmg = isCrit ? Math.round(scaledHit * critMult) : scaledHit;
      if (tIdx === 0) displayHitDmg = hitDmg;

      const qSwordsIgnore = (tm.armorIgnoreTagged > 0 && e.status && (e.status.PING || e.status.BLEED)) ? tm.armorIgnoreTagged : 0;
      let totalOnThisEnemy = 0;
      for (let h = 0; h < (card.hits || 1); h++) {
        const res = hitEnemy(e, hitDmg, qSwordsIgnore > 0 ? { armorIgnorePct: qSwordsIgnore } : undefined);
        totalOnThisEnemy += hitDmg;
        if (res.armorBroken) anyArmorBroken = true;
      }
      rowFxEntries.push({ enemy: e, dmg: totalOnThisEnemy });

      // Microgenerator every 3rd Weapon
      if (tIdx === 0 && cw.microgen > 0 && st.weaponsPlayedThisTurn % 3 === 0 && e.hp > 0) {
        hitEnemy(e, cw.microgen);
        applyStatusToUnit(e, "SHOCK", 1, false);
        logMsg(">> [MICROGENERATOR] Kinetic EMP: +" + cw.microgen + " Shock DMG!");
      }

      // Execution perks
      if (P && e.hp > 0 && e.tier !== "BOSS") {
        const hpRatio = e.hp / Math.max(1, e.maxHp);
        const oblit = P.getPerkRank(st, "bod_obliterate");
        const bladeF = P.getPerkRank(st, "ref_bladerunner");
        if (oblit > 0 && (card.weaponClass === "Blunt" || card.heavy) && hpRatio <= (0.10 + oblit * 0.04)) {
          e.hp = 0; logMsg("[*X*] OBLITERATE! Executed " + e.name + "!");
        } else if (bladeF > 0 && card.weaponClass === "Edged" && hpRatio <= (0.12 + bladeF * 0.03)) {
          e.hp = 0;
          const hAmt = Math.round(st.maxHp * 0.10);
          st.hp = Math.min(st.maxHp, st.hp + hAmt);
          logMsg("[///] BLADERUNNER FINISHER! Executed " + e.name + " (+" + hAmt + " HP)!");
        }
      }

      // Status applications + Cyberware arm riders (auto-checks Machine Immunity)
      let extraBleed = 0;
      if (P && P.getPerkRank(st, "ref_slaughterhouse") && card.weaponClass === "Edged") extraBleed += 2;
      if (P && P.getSkillRank(st, "solo") >= 20 && card.weaponClass === "Blunt") extraBleed += 1;
      if (cw.edgedBleed > 0 && card.weaponClass === "Edged") extraBleed += cw.edgedBleed;

      if (card.status) {
        const stCount = (card.stacks || 1) + (card.status === "BLEED" ? extraBleed : 0);
        applyStatusToUnit(e, card.status, stCount, false);
        if (card.status === "SHOCK") {
          tryShockChainArc(e, hitDmg, stCount, card.quality || "Common", false);
          if (cw.shockHeal > 0) st.hp = Math.min(st.maxHp, st.hp + cw.shockHeal);
        }
      } else if (extraBleed > 0 && e.hp > 0) {
        applyStatusToUnit(e, "BLEED", extraBleed, false);
      }

      if (e.hp > 0 && (card.weaponClass === "Blunt" || card.weaponClass === "Edged") && cw.meleeStatus) {
        applyStatusToUnit(e, cw.meleeStatus, 1, false);
      }
      if (e.hp > 0 && card.weaponClass === "Edged" && cw.edgedStatus) {
        applyStatusToUnit(e, cw.edgedStatus, 1, false);
      }
      if (P && isCrit && P.getPerkRank(st, "cool_scorpion") && card.weaponClass === "Edged" && e.hp > 0) {
        applyStatusToUnit(e, "CONTAGION", P.getPerkRank(st, "cool_scorpion"), false);
      }
      if (isCrit && tm.critApplyBleed > 0 && e.hp > 0) {
        applyStatusToUnit(e, "BLEED", tm.critApplyBleed, false);
      }
      if (card.secondaryStatus && e.hp > 0) {
        applyStatusToUnit(e, card.secondaryStatus, Math.max(1, (card.stacks || 2) - 1), false);
      }
      if (card.stunTarget && e.hp > 0 && e.tier !== "BOSS" && window.EnemyAI) {
        window.EnemyAI.cancelIntent(e, "STUNNED");
      }

      // Action Overlays on every swept target (ANM-069 directional MG/SMG sweeps)
      if (window.ActionOverlays) {
        const lethal = wasAlive && e.hp <= 0;
        if (tIdx === 0 && (isCrit || lethal)) {
          window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
        } else if (tIdx === 0 && (card.heavy || card.cost >= 2)) {
          window.ActionOverlays.trigger(eUid, "special", { variantIndex: 1, duration: 500 });
        }
        if (isShotgunBlast && typeof window.ActionOverlays.triggerShotgunCluster === "function") {
          window.ActionOverlays.triggerShotgunCluster(eUid, { count: 7, duration: 540 });
        } else if (card.actionFx === "bullet" && card.bulletSweep) {
          window.ActionOverlays.triggerBulletSweep(eUid, card.bulletSweep, { count: Math.max(3, card.hits || 3) });
        } else if (card.actionFx) {
          window.ActionOverlays.trigger(eUid, card.actionFx, { duration: 500 });
        }
      }

      // Counter-Stance retaliation
      if (e.hp > 0 && e.counterDmg > 0) {
        let cd = e.counterDmg;
        if (st.block > 0) { const a = Math.min(st.block, cd); st.block -= a; cd -= a; }
        st.hp = Math.max(0, st.hp - cd);
        if (cd > 0 && window.BgEngine) window.BgEngine.triggerDamageGlitch(850);
        logMsg("<< [COUNTER] " + e.name + " retaliates for -" + cd + " HP!");
      }

      if (wasAlive && e.hp <= 0) handleEnemyKilled(st, card, e, cw);
    });

    if (rowFxEntries.length) {
      let rowKind = "bullet";
      if (isShotgunBlast) rowKind = "blast";
      else if (card.bulletSweep === "heavy") rowKind = "heavy";
      else if (card.bulletSweep === "smg" || (card.hits || 1) > 1) rowKind = "smg";
      else if (card.weaponClass === "Edged") rowKind = "slash";
      else if (card.weaponClass === "Blunt") rowKind = "slam";
      else if (card.status === "SHOCK") rowKind = "shock";
      triggerEnemyRowFx(rowFxEntries, {
        kind: rowKind,
        label: card.name.toUpperCase(),
        isCrit: isCrit,
        staggerMs: rowFxEntries.length > 1 ? 85 : 0
      });
    }
    if (window.GameAudio) window.GameAudio.playWeaponCard(card, isCrit, anyArmorBroken);
    if (window.GameVoice) {
      let playedComic = false;
      if (typeof window.GameVoice.triggerComicSfx === "function") {
        if (isCrit) playedComic = window.GameVoice.triggerComicSfx("crit");
        else if (anyArmorBroken) playedComic = window.GameVoice.triggerComicSfx("armor_break");
        else if (isShotgunBlast) playedComic = window.GameVoice.triggerComicSfx("shotgun");
        else if (card.weaponClass === "Edged") playedComic = window.GameVoice.triggerComicSfx("blade");
        else if (card.weaponClass === "Blunt") playedComic = window.GameVoice.triggerComicSfx("blunt");
        else playedComic = window.GameVoice.triggerComicSfx("firearm");
      }
      if (!playedComic && primaryEnemy && primaryEnemy.hp > 0) {
        window.GameVoice.triggerEvent("enemy_hit", { enemy: primaryEnemy });
      }
    }
    if (window.DamagePopups && displayHitDmg > 0) {
      window.DamagePopups.spawnWeaponHit({ card: card, dmg: displayHitDmg, hits: card.hits || 1, isCrit: isCrit, stripArmor: stripAmt });
    }
    if (window.CombatRhythm) {
      const anyKilled = targets.some(x => x && x.hp <= 0);
      window.CombatRhythm.onCardPlayed({ isCrit: isCrit, armorBroken: anyArmorBroken, killed: anyKilled });
    }

    // Kongou ricochet
    if (card.ricochetDmg && primaryEnemy && st.enemies) {
      const others = st.enemies.filter(o => o && o !== primaryEnemy && o.hp > 0);
      if (others.length) {
        const ric = others[Math.floor(Math.random() * others.length)];
        hitEnemy(ric, card.ricochetDmg);
        if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + ric.id, "bullet", { duration: 450 });
        logMsg(">> KONGOU RICOCHET: " + ric.name + " -" + card.ricochetDmg + " DMG");
      }
    }

    // Nehan x Satori synergy
    if (card.name === "Nehan" && st.deck.some(c => c.name === "Satori")) {
      returnToHand = true;
      logMsg(">> NEHAN x SATORI SYNERGY: Nehan returns to hand!");
    }

    pFlags.firstWeaponDoneTurn = true;
    if (card.weaponClass === "Firearms") pFlags.firstFirearmDoneTurn = true;
    pFlags.playedClothingBeforeWpn = false;

    const tgtLabel = targets.length > 1
      ? ((isShotgunBlast ? "BLAST x" : (isTwinPierce ? "RAIL-PIERCE x" : "SWEEP x")) + targets.length + " FOES")
      : (primaryEnemy ? primaryEnemy.name.toUpperCase() : "TARGET");
    const strikeLine = (isCrit ? "[*X*] CRIT!! " : "[===>] ") + card.name.toUpperCase() + " -> " + tgtLabel + " -" + displayHitDmg + ((card.hits || 1) > 1 ? ("x" + card.hits) : "") + " DMG";
    logMsg(strikeLine);
    emitBattleTicker(strikeLine, isCrit ? "yellow" : "cyan");

  } else if (card.type === "CLOTHING") {
    if (window.fireVfx) window.fireVfx("v-vfx", "v-box", card.vfx || "shield", false);
    if (window.GameAudio) window.GameAudio.playEvent("clothing_block");

    let blk = (card.block || 0) + (cw.clothingBlock || 0);
    let drawAmt = card.draw || 0;
    if (P) {
      if (P.getSkillRank(st, "shinobi") >= 10) blk += 1;
      if (P.getSkillRank(st, "shinobi") >= 30) blk += 2;
    }
    if (cw.kerenzikov > 0 && !st.firstClothingPlayedThisTurn) {
      blk += 3;
      drawAmt += 1;
      st.firstClothingPlayedThisTurn = true;
      logMsg(">> [KERENZIKOV] +3 Bonus BLK & Draw 1");
    }
    if (!st.firstClothingPlayedInCombat && tm.firstClothingBlkPenalty > 0) {
      blk = Math.max(0, blk - tm.firstClothingBlkPenalty);
      st.firstClothingPlayedInCombat = true;
    }
    if (cw.blockMult !== 0) blk = Math.max(0, Math.round(blk * Math.max(0.2, 1 + (cw.blockMult || 0))));
    if (st.turnNum === 1 && tm.noTurn1Block > 0) {
      blk = 0;
      logMsg(">> [KNIGHT OF SWORDS] Cannot gain Block on Turn 1!");
    }
    st.block += blk;

    if (cw.clothingHpCost > 0) {
      st.hp = Math.max(1, st.hp - cw.clothingHpCost);
    }

    pFlags.playedClothingBeforeWpn = true;
    if (card.retainBlock && !cw.noRetainBlock) buffs.retainBlock = true;
    if (card.nextTurnRam) buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + card.nextTurnRam;
    let pulsedWeapon = false;
    let pulsedHack = false;
    if (card.nextHackDiscount) {
      buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + card.nextHackDiscount;
      pulsedHack = true;
    }
    if (card.nextHackBonusDmg) {
      buffs.nextHackBonusDmg = (buffs.nextHackBonusDmg || 0) + card.nextHackBonusDmg;
      pulsedHack = true;
    }
    const wpnBonusFromCard = card.nextWpnBonusDmg || (/semurai/i.test(card.name || "") ? 3 : 0);
    if (wpnBonusFromCard > 0) {
      buffs.nextWpnBonusDmg = (buffs.nextWpnBonusDmg || 0) + wpnBonusFromCard;
      pulsedWeapon = true;
      logMsg(">> [" + card.name.toUpperCase() + "] Next Weapon in hand buffed: +" + wpnBonusFromCard + " DMG!");
    }
    if (card.nextWpnCritBonus > 0) {
      buffs.nextWpnCritBonus = (buffs.nextWpnCritBonus || 0) + card.nextWpnCritBonus;
      pulsedWeapon = true;
      logMsg(">> [" + card.name.toUpperCase() + "] Next Weapon gains +" + Math.round(card.nextWpnCritBonus * 100) + "% Crit Chance!");
    }
    if (card.combatFirepower > 0) {
      buffs.combatFirepower = (buffs.combatFirepower || 0) + card.combatFirepower;
      pulsedWeapon = true;
      pulsedHack = true;
      logMsg(">> [" + card.name.toUpperCase() + "] +" + card.combatFirepower + " Firepower active for combat!");
    }
    if (card.thornsDmg > 0) {
      buffs.turnThornsDmg = (buffs.turnThornsDmg || 0) + card.thornsDmg;
    }
    if (card.counterDmg > 0) {
      buffs.turnCounterDmg = (buffs.turnCounterDmg || 0) + card.counterDmg;
    }
    if (card.cleanseDebuff > 0 && st.playerStatus) {
      let left = card.cleanseDebuff;
      Object.keys(st.playerStatus).filter(k => k !== "GLITCH" && st.playerStatus[k] > 0).forEach(k => {
        if (left <= 0) return;
        const rm = Math.min(left, st.playerStatus[k]);
        st.playerStatus[k] -= rm;
        left -= rm;
        if (st.playerStatus[k] <= 0) delete st.playerStatus[k];
        logMsg(">> [" + card.name.toUpperCase() + "] Cleansed " + rm + " " + k + "!");
      });
    }
    if (!pulsedWeapon && (cw.clothingWpnDiscount > 0 || (P && (P.getSkillRank(st, "shinobi") >= 20 || P.getPerkRank(st, "bod_wrecking_ball") > 0)))) {
      pulsedWeapon = true;
    }
    if (pulsedWeapon && pulsedHack) pulseHandBuff(st, "ALL");
    else if (pulsedWeapon) pulseHandBuff(st, "WEAPON");
    else if (pulsedHack) pulseHandBuff(st, "HACK");
    if (card.dodgeHalf) buffs.dodgeHalf = true;
    if (card.healBelowHalf && st.hp < Math.floor(st.maxHp * 0.5)) {
      st.hp = Math.min(st.maxHp, st.hp + card.healBelowHalf);
      logMsg(">> [TRAUMA VEST] Emergency heal +" + card.healBelowHalf + " HP!");
    }
    if (drawAmt) drawCards(drawAmt);
    logMsg(">> +" + blk + " BLK (" + card.name + ")");
    emitBattleTicker("[+ARMOR] " + card.name.toUpperCase() + " -> +" + blk + " BLK", "purple");
    if (window.CombatRhythm) window.CombatRhythm.onCardPlayed({ isCrit: false });

  } else if (card.type === "HACK") {
    const preDiscCost = (typeof card.tempCost === "number") ? card.tempCost : (card.cost || 0);
    const iceBreakerMult = buffs.nextHackDmgMult || 0;
    const iceBreakerStrip = buffs.nextHackExtraStrip || 0;
    const usedIceBreaker = !!(buffs.nextHackZeroCost || iceBreakerMult > 0 || iceBreakerStrip > 0);
    if (preDiscCost > 0) {
      st.firstHackPlayedInCombat = true;
      if (buffs.nextHackDiscount > 0) buffs.nextHackDiscount = 0;
    }
    if (usedIceBreaker) {
      buffs.nextHackZeroCost = false;
      buffs.nextHackDmgMult = 0;
      buffs.nextHackExtraStrip = 0;
    }
    const consumeHackBonus = ((card.dmg || 0) > 0 && buffs.nextHackBonusDmg > 0) ? buffs.nextHackBonusDmg : 0;
    if (tm.hackCastHeal > 0) {
      st.hp = Math.min(st.maxHp, st.hp + tm.hackCastHeal);
      logMsg(">> [KING OF CUPS] Quick Hack heal: +" + tm.hackCastHeal + " HP");
    }
    if (cw.hackBuffsWpn > 0) {
      st.lastHackBuffsWpn = (st.lastHackBuffsWpn || 0) + cw.hackBuffsWpn;
      pulseHandBuff(st, "WEAPON");
    }

    if (P && P.getPerkRank(st, "int_overclock") && !pFlags.firstHackCombatDone) {
      pFlags.firstHackCombatDone = true;
      st.ram += 1;
      logMsg(">> [OVERCLOCK] First Quick Hack refund: +1 RAM!");
    }

    const hackFx = window.QUICK_HACK_FX && window.QUICK_HACK_FX[card.name];
    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", card.vfx || "hack", false);
    if (window.GameAudio) window.GameAudio.playQuickHack(card.name);
    if (window.GameVoice) {
      const firedHackComic = (card.actionFx === "explode" && typeof window.GameVoice.triggerComicSfx === "function")
        ? window.GameVoice.triggerComicSfx("explode")
        : ((Math.random() < 0.45 && typeof window.GameVoice.triggerComicSfx === "function") ? window.GameVoice.triggerComicSfx("hack") : false);
      if (!firedHackComic && primaryEnemy && primaryEnemy.hp > 0) {
        window.GameVoice.triggerEvent("enemy_hacked", { enemy: primaryEnemy });
      }
    }
    if (window.GameMusic) window.GameMusic.triggerNetHackSweep();
    if (window.BgEngine) window.BgEngine.triggerHackSurge(1500);

    let hackMult = 1.0 + (cw.hackDmgMult || 0) + iceBreakerMult;
    if (P) {
      if (P.getPerkRank(st, "int_overclock")) hackMult += P.getPerkRank(st, "int_overclock") * 0.10;
      if (P.getPerkRank(st, "int_hack_queue") && pFlags.hacksThisTurn >= 1) hackMult += P.getPerkRank(st, "int_hack_queue") * 0.15;
      if (P.getPerkRank(st, "int_queue_mastery") && pFlags.hacksThisTurn >= 2) hackMult += 0.20;
      if (P.getSkillRank(st, "netrunner") >= 45) hackMult += 0.15;
    }
    if (tm.devilDmgMult > 0) hackMult += tm.devilDmgMult;
    if (tm.aoeMultiDmgMult > 0 && card.aoe) hackMult += tm.aoeMultiDmgMult;
    const hackCrit = (tm.noCrits > 0) ? false : ((cw.hackCrit > 0) && (Math.random() < cw.hackCrit));
    if (hackCrit) hackMult *= 1.5;

    const hackTargets = card.aoe
      ? st.enemies.filter(x => x && x.hp > 0)
      : (primaryEnemy ? [primaryEnemy] : []);
    const hackRowFx = [];

    hackTargets.forEach(e => {
      const wasAlive = e.hp > 0;
      const eUid = "enemy-" + e.id;
      const totalHackStrip = (card.stripArmor || 0) + iceBreakerStrip + ((st.legacyModifiers && st.legacyModifiers.hackExtraStrip) || 0);
      if (totalHackStrip > 0) e.armor = Math.max(0, e.armor - totalHackStrip);
      const mutHackBonus = window.GigMutators ? window.GigMutators.getHackDmgBonus(st) : 0;
      const rhythmHackMod = (window.CombatRhythm && typeof window.CombatRhythm.getCombatBonus === "function") ? window.CombatRhythm.getCombatBonus() : { bonusDmg: 0 };
      let d = card.dmg ? (card.dmg + (cw.hackFlatDmg || 0) + (buffs.nextHackBonusDmg || 0) + (buffs.combatFirepower || 0) + mutHackBonus + (rhythmHackMod.bonusDmg || 0)) : 0;
      if (d > 0) {
        let em = hackMult;
        if (card.status === "SHOCK" && (e.augmented || (CR && CR.isMechanicalUnit(e)))) em *= 1.5;
        if (P && P.getPerkRank(st, "int_drone_hijack") && (e.augmented || (CR && CR.isMechanicalUnit(e)))) em += 0.25;
        if (P && P.getPerkRank(st, "int_embedded") && e.status && (e.status.PING || e.status.BLIND || e.status.MALFUNCTION)) {
          em += P.getPerkRank(st, "int_embedded") * 0.20;
        }
        if (card.name.indexOf("Short Circuit") === 0 && e.status && e.status.MALFUNCTION) {
          em += 0.25 * e.status.MALFUNCTION;
        }
        d = Math.round(d * em);
        hitEnemy(e, d);
        hackRowFx.push({ enemy: e, dmg: d });

        // NetWatch Netdriver / Canto splash
        if (!card.aoe && (cw.hackSplash > 0 || cw.hackSplashPct > 0)) {
          const splash = Math.max(cw.hackSplash || 0, Math.round(d * (cw.hackSplashPct || 0)));
          st.enemies.filter(o => o !== e && o.hp > 0).slice(0, cw.hackSplash > 0 ? 99 : 1).forEach(o => hitEnemy(o, splash));
        }
      }
      if (card.status) {
        applyStatusToUnit(e, card.status, card.stacks || 1, false);
        if (card.status === "SHOCK") tryShockChainArc(e, d, card.stacks || 1, card.quality || "Common", false);
      } else if (hackFx && window.SpriteAnim) {
        window.SpriteAnim.triggerCast(eUid, hackFx.pattern, { duration: 1000 });
      }
      if (card.cancelIntent && window.EnemyAI) window.EnemyAI.cancelIntent(e, card.name.toUpperCase());
      if (card.cancelBuff && window.EnemyAI) window.EnemyAI.silenceBuffs(e);

      // Cripple Movement: Root & cancel melee/charge attacks
      if (card.cancelMelee && e.hp > 0 && window.EnemyAI) {
        const intentNm = String((e.intent && e.intent.name) || "").toLowerCase();
        const isMelee = /slash|cleave|rush|charge|slam|hammer|blade|mantis|katana|saw|baton|hug|haymaker|combo|flurry|shiv|punch|bash/i.test(intentNm) || (e.intent && (e.intent.actionFx === "blood" || e.intent.actionFx === "impact"));
        if (isMelee && e.tier !== "BOSS") {
          window.EnemyAI.cancelIntent(e, "ROOTED");
          logMsg(">> [CRIPPLE MOVEMENT] Rooted " + e.name + " — melee attack cancelled!");
        }
      }

      // Weapon Glitch: Jam weapon (-4 ATK & disable multi-hit)
      if (card.jamAtkPenalty && e.hp > 0) {
        e.bonusDmg = (e.bonusDmg || 0) - card.jamAtkPenalty;
        if (e.intent && (e.intent.hits || 1) > 1) {
          e.intent.hits = 1;
          e.intent.totalDmg = Math.max(1, (e.intent.dmgPerHit || e.intentDmg || 4) - card.jamAtkPenalty);
          e.intentDmg = e.intent.totalDmg;
          e.intentDetail = "[JAMMED] " + e.intent.name + " -> " + e.intentDmg + " DMG";
        }
        logMsg(">> [WEAPON GLITCH] Jammed " + e.name + " (-" + card.jamAtkPenalty + " ATK, multi-hit disabled)!");
      }

      // Cyberpsychosis: Force enemy to immediately strike an ally (or self) at +40% DMG & cancel intent vs V
      if (card.psychosisMult && e.hp > 0) {
        const baseAtk = Math.max(8, e.intentDmg || 12);
        const psyDmg = Math.round(baseAtk * card.psychosisMult);
        const allies = st.enemies.filter(o => o && o !== e && o.hp > 0);
        const victim = allies.length ? allies[Math.floor(Math.random() * allies.length)] : e;
        const vWasAlive = victim.hp > 0;
        hitEnemy(victim, psyDmg);
        hackRowFx.push({ enemy: victim, dmg: psyDmg });
        if (window.EnemyAI) window.EnemyAI.cancelIntent(e, "CYBERPSYCHOSIS");
        if (vWasAlive && victim.hp <= 0) handleEnemyKilled(st, card, victim, cw);
        logMsg(">> [CYBERPSYCHOSIS] " + e.name + " went cyberpsycho -> hit " + (victim === e ? "ITSELF" : victim.name) + " for -" + psyDmg + " DMG!");
      }

      // Suicide: Non-Boss shoots self for 2x attack DMG (45 DMG to Boss); Heal 15% Max HP
      if (card.suicideHack && e.hp > 0) {
        const suiDmg = (e.tier === "BOSS") ? (card.bossDmg || 45) : Math.max(22, (e.intentDmg || 14) * 2);
        hitEnemy(e, suiDmg);
        hackRowFx.push({ enemy: e, dmg: suiDmg });
        if (card.healPct > 0) {
          const healAmt = Math.max(4, Math.round(st.maxHp * card.healPct));
          st.hp = Math.min(st.maxHp, st.hp + healAmt);
          logMsg(">> [SUICIDE] " + e.name + " self-terminated (-" + suiDmg + " DMG) | V healed +" + healAmt + " HP!");
        }
      }

      // System Collapse: Silently neutralize non-Boss below 45% HP (or 40 DMG & Stun Boss)
      if (card.collapseThreshold && e.hp > 0) {
        const hpRatioE = e.hp / Math.max(1, e.maxHp);
        if (e.tier !== "BOSS" && hpRatioE <= card.collapseThreshold) {
          const killDmg = e.hp + e.armor;
          e.armor = 0;
          e.hp = 0;
          hackRowFx.push({ enemy: e, dmg: killDmg });
          logMsg(">> [SYSTEM COLLAPSE] Silently neutralized " + e.name + "!");
        } else {
          const colDmg = card.bossDmg || 40;
          hitEnemy(e, colDmg);
          hackRowFx.push({ enemy: e, dmg: colDmg });
          logMsg(">> [SYSTEM COLLAPSE] Heavy neural shock on " + e.name + " (-" + colDmg + " DMG & STUNNED)!");
        }
      }
      if (card.refundOnKill && wasAlive && e.hp <= 0) {
        st.ram += card.refundOnKill;
        logMsg(">> " + card.name.toUpperCase() + " KILL REFUND: +" + card.refundOnKill + " RAM!");
      }
      if (window.ActionOverlays && card.actionFx) window.ActionOverlays.trigger(eUid, card.actionFx, { duration: 500 });
      if (wasAlive && e.hp <= 0) handleEnemyKilled(st, card, e, cw);
    });

    if (consumeHackBonus > 0 && buffs.nextHackBonusDmg > 0) buffs.nextHackBonusDmg = 0;
    if (hackRowFx.length || (card.aoe && hackTargets.length)) {
      const hKind = card.status === "CONTAGION" ? "contagion"
        : (card.status === "PING" ? "ping"
        : (card.status === "SHOCK" ? "shock"
        : (card.actionFx === "explode" ? "blast" : "hack")));
      const listForFx = hackRowFx.length ? hackRowFx : hackTargets.map(e => ({ enemy: e, dmg: null }));
      triggerEnemyRowFx(listForFx, {
        kind: hKind,
        label: card.name.toUpperCase(),
        tagText: card.status ? ("+" + card.status) : "HACK",
        isCrit: hackCrit,
        staggerMs: listForFx.length > 1 ? 75 : 0
      });
    }
    logDaemonUpload(card.name + (hackCrit ? " [CRIT]" : ""), card.aoe ? "ALL HOSTILES" : (primaryEnemy ? primaryEnemy.name : "TARGET"));
    if (window.DamagePopups) {
      const firstH = hackRowFx[0];
      window.DamagePopups.spawnHackHit({ dmg: firstH ? firstH.dmg : 0, status: card.status });
      if (card.status === "SHOCK" && hackTargets.length > 1) window.DamagePopups.spawnShockArc(firstH ? Math.round((firstH.dmg || 0) * 0.5) : 0);
    }
    if (window.CombatRhythm) {
      const anyHackKill = hackTargets.some(x => x && x.hp <= 0);
      window.CombatRhythm.onCardPlayed({ isCrit: hackCrit, killed: anyHackKill });
    }

    if (P && card.name === "Ping" && P.getPerkRank(st, "int_eye_sky")) {
      drawCards(1);
      buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + 1;
      pulseHandBuff(st, "HACK");
    }

    pFlags.hacksThisTurn = (pFlags.hacksThisTurn || 0) + 1;
    if (P && (P.getPerkRank(st, "int_hack_queue") > 0 || P.getPerkRank(st, "int_queue_accel") > 0 || P.getPerkRank(st, "int_queue_mastery") > 0)) {
      pulseHandBuff(st, "HACK");
    }
    if (card.nextTurnRam) buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + card.nextTurnRam;
    if (card.nextHackDiscount) {
      buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + card.nextHackDiscount;
      pulseHandBuff(st, "HACK");
    }
    if (card.draw) drawCards(card.draw);
  }

  const lmPlay = st.legacyModifiers || {};
  if (lmPlay.drawOnBleedOrCrit > 0 && !st.signalDrawUsedTurn && (didCrit || (card.status === "BLEED" && card.type === "WEAPON"))) {
    st.signalDrawUsedTurn = true;
    drawCards(lmPlay.drawOnBleedOrCrit);
    logMsg(">> [⚡ TEMPERANCE] Bleed/Crit tempo surge: Draw +" + lmPlay.drawOnBleedOrCrit + "!");
  }
  if (P) P.onCardPlayedSkillXp(st, card, didCrit, logMsg);
  if (CR) CR.checkEmergencyRam(st, { logMsg: logMsg });

  if (returnToHand) {
    st.hand.push(card);
    if (st.handSortMode) sortHandCards(st, st.handSortMode);
  } else if (card.exhaust) {
    logMsg(">> [EXHAUST] " + card.name + " purged from combat deck.");
  } else {
    st.discardPile.push(card);
  }
  autoTarget();
  checkClear();
  if (window.renderApp) window.renderApp();
}

function endTurn() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE") return;
  if (window.CombatRhythm) window.CombatRhythm.onTurnEnd();

  const P = window.Progression;
  const CR = window.CombatRules;
  const cw = CR ? CR.aggregatePassives(st) : {};
  const tm = getTarotMods(st);
  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});

  if (tm.retainRamCap > 0 && st.ram > 0) {
    st.retainedRamForNextTurn = Math.min(tm.retainRamCap, st.ram);
  }
  if (tm.unspentRamHpLoss > 0 && st.ram > 0) {
    st.hp = Math.max(0, st.hp - tm.unspentRamHpLoss);
    logMsg(">> [KING OF WANDS] Unspent RAM burn: -" + tm.unspentRamHpLoss + " HP");
  }
  if (tm.endTurnHpLoss > 0) {
    st.hp = Math.max(0, st.hp - tm.endTurnHpLoss);
    logMsg(">> [THE DEVIL] Pact toll: -" + tm.endTurnHpLoss + " HP");
  }

  if (P && P.getPerkRank(st, "ref_slippery") && (st.cardsPlayedThisTurn || 0) >= 3) {
    st.block += 4;
    logMsg(">> [SLIPPERY] High tempo evasion: +4 BLK");
  }
  if (cw.feenX > 0 && st.ram <= 0) {
    buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + 1;
    logMsg(">> [FEEN-X] Zero-RAM reserve: +1 RAM next turn!");
  }

  if (window.BeltItems) {
    window.BeltItems.onTurnEnd(st, { logMsg: logMsg, applyStatusToUnit: applyStatusToUnit });
  }

  if (st.playerStatus.BURN) {
    const pd = Math.round(st.playerStatus.BURN * 2 * (1 + (tm.burnTakenMult || 0)));
    st.hp = Math.max(0, st.hp - pd);
    logMsg("[^~^] V STATUS TICK: -" + pd + " BURN");
    st.playerStatus.BURN--;
    if (st.playerStatus.BURN <= 0) delete st.playerStatus.BURN;
  }
  if (st.playerStatus.BLEED) {
    const bd = 2 + (tm.bleedTakenBonus || 0);
    st.hp = Math.max(0, st.hp - bd);
    logMsg("[///] V STATUS TICK: -" + bd + " BLEED");
    st.playerStatus.BLEED--;
    if (st.playerStatus.BLEED <= 0) delete st.playerStatus.BLEED;
  }

  let incoming = 0;
  let lastActionFx = null;
  let lastAttacker = null;
  let lastEnemySweep = null;

  for (const e of st.enemies) {
    if (e.hp <= 0) continue;

    if (e.status.BURN) {
      const dmg = e.status.BURN * 2 + (cw.dotBonus || 0);
      hitEnemy(e, dmg);
      logMsg("[^~^] STATUS TICK: " + e.name + " -" + dmg + " BURN");
      if (window.GameAudio) window.GameAudio.playEvent("status_burn", { gainScale: 0.7 });
      e.status.BURN--;
      if (e.status.BURN <= 0) delete e.status.BURN;
    }
    if (e.status.OVERHEAT) {
      hitEnemy(e, 4 + (cw.dotBonus || 0));
      logMsg("[!RAM!] STATUS TICK: " + e.name + " -" + (4 + (cw.dotBonus || 0)) + " OVERHEAT");
      e.status.OVERHEAT--;
      if (e.status.OVERHEAT <= 0) delete e.status.OVERHEAT;
    }
    if (e.status.CONTAGION) {
      if (CR && CR.isStatusImmune(e, "CONTAGION", false)) {
        delete e.status.CONTAGION;
      } else {
        const wasAlive = e.hp > 0;
        const cdmg = 3 + (cw.dotBonus || 0);
        hitEnemy(e, cdmg);
        logMsg("[☣☣] STATUS TICK: " + e.name + " -" + cdmg + " CONTAGION");
        if (window.GameAudio) window.GameAudio.playEvent("status_contagion", { gainScale: 0.7 });
        e.status.CONTAGION--;
        if (e.status.CONTAGION <= 0) delete e.status.CONTAGION;
        if (wasAlive && e.hp <= 0) {
          st.enemies.filter(o => o !== e && o.hp > 0).forEach(o => {
            const res = applyStatusToUnit(o, "CONTAGION", 2, false);
            if (res && res.applied) logMsg("[☣☣] CONTAGION SPREAD -> " + o.name + " (+2)");
          });
        }
      }
    }

    if (e.hp <= 0) continue;

    // Cyberpsychosis ongoing friendly fire (replaces normal attack against V while active)
    if (e.status.PSYCHOSIS) {
      const psyDmg = Math.round(Math.max(8, e.intentDmg || 12) * 1.4);
      const allies = st.enemies.filter(o => o && o !== e && o.hp > 0);
      const victim = allies.length ? allies[Math.floor(Math.random() * allies.length)] : e;
      hitEnemy(victim, psyDmg);
      triggerEnemyRowFx([{ enemy: victim, dmg: psyDmg }], { kind: "shock", label: "PSYCHOSIS" });
      logMsg("[☠] CYBERPSYCHOSIS: " + e.name + " attacks " + (victim === e ? "ITSELF" : victim.name) + " (-" + psyDmg + " DMG)!");
      e.status.PSYCHOSIS--;
      if (e.status.PSYCHOSIS <= 0) delete e.status.PSYCHOSIS;
      if (window.EnemyAI) window.EnemyAI.rollNextIntent(e);
      continue;
    }
    if (e.status.ROOT) {
      e.status.ROOT--;
      if (e.status.ROOT <= 0) delete e.status.ROOT;
    }
    if (e.status.JAMMED) {
      e.status.JAMMED--;
      if (e.status.JAMMED <= 0) delete e.status.JAMMED;
    }

    const sweepHint = detectEnemyBulletSweep(e);
    if (window.EnemyAI) {
      const hpBefore = st.hp;
      const res = window.EnemyAI.executeEnemyAction(e, st, {
        logMsg: logMsg,
        hitEnemy: hitEnemy,
        applyStatusToUnit: applyStatusToUnit
      });

      // Apply Cyberware mitigation & Tarot incoming modifiers (Death, King of Swords, Justice)
      let actualLost = Math.max(0, hpBefore - st.hp);
      if (actualLost > 0) {
        let adjusted = actualLost;
        if (cw.flatDmgReduce > 0 || cw.dmgReducePct > 0) {
          adjusted = Math.max(1, Math.round(adjusted * (1 - (cw.dmgReducePct || 0))) - (cw.flatDmgReduce || 0));
        }
        if (tm.dmgTakenMult > 0) adjusted = Math.round(adjusted * (1 + tm.dmgTakenMult));
        if (tm.fullHpExtraDmgTaken > 0 && hpBefore >= st.maxHp) adjusted += tm.fullHpExtraDmgTaken;
        if (adjusted !== actualLost) {
          st.hp = Math.max(0, Math.min(st.maxHp, hpBefore - adjusted));
          actualLost = Math.max(0, hpBefore - st.hp);
        }
      }

      if (actualLost > 0 || res.hpDamageDealt > 0) {
        const dealt = actualLost > 0 ? actualLost : res.hpDamageDealt;
        incoming += dealt;
        lastActionFx = res.actionFx || pickEnemyActionForV(e);
        lastAttacker = e;
        if (sweepHint) lastEnemySweep = sweepHint;

        if (CR) CR.onEnemyHitPlayer(st, e, dealt, { logMsg: logMsg, hitEnemy: hitEnemy });
        if (tm.reflectHpDmg > 0 && e.hp > 0) {
          hitEnemy(e, tm.reflectHpDmg);
          triggerEnemyRowFx([{ enemy: e, dmg: tm.reflectHpDmg }], { kind: "shock", label: "JUSTICE" });
          logMsg(">> [JUSTICE] Reflected " + tm.reflectHpDmg + " DMG back to " + e.name + "!");
        }

        if ((buffs.turnThornsDmg || 0) + (buffs.turnCounterDmg || 0) > 0 && e.hp > 0) {
          const retal = (buffs.turnThornsDmg || 0) + (buffs.turnCounterDmg || 0);
          hitEnemy(e, retal);
          triggerEnemyRowFx([{ enemy: e, dmg: retal }], { kind: "slash", label: "COUNTER" });
          logMsg(">> [APPAREL COUNTER/THORNS] Struck " + e.name + " back for -" + retal + " DMG!");
        }
        if (P && st.turnNum === 1 && P.getPerkRank(st, "bod_juggernaut_ent") && e.hp > 0) {
          hitEnemy(e, 5);
          logMsg(">> [JUGGERNAUT ENTRY] Turn 1 Thorns: " + e.name + " -5 DMG!");
        }
      }
    }
  }

  if (incoming > 0 && P) P.onPlayerDamaged(st, incoming, logMsg);
  if (incoming > 0 && lastAttacker && window.GameVoice) window.GameVoice.triggerEvent("enemy_attack", { enemy: lastAttacker });

  if (st.hp > 0 && st.hp < Math.ceil(st.maxHp * 0.30) && cw.biomonitor > 0 && !st.biomonitorUsedInCombat) {
    st.biomonitorUsedInCombat = true;
    st.hp = Math.min(st.maxHp, st.hp + cw.biomonitor);
    logMsg(">> [BIOMONITOR] Emergency adrenaline pump: +" + cw.biomonitor + " HP!");
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
  }

  if (st.hp <= 0 && tm.combatRevive > 0 && !st.judgementUsedInCombat) {
    st.judgementUsedInCombat = true;
    st.hp = Math.max(1, Math.round(st.maxHp * 0.25));
    const aliveJ = st.enemies.filter(o => o && o.hp > 0);
    aliveJ.forEach(o => {
      hitEnemy(o, 12);
      applyStatusToUnit(o, "SHOCK", 1, false);
    });
    triggerEnemyRowFx(aliveJ.map(o => ({ enemy: o, dmg: 12 })), { kind: "shock", label: "JUDGEMENT" });
    logMsg(">> [XX : JUDGEMENT] Revived at " + st.hp + " HP & blasted 12 AoE Shock DMG!");
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
  }

  if (st.hp <= 0 && cw.secondHeart > 0 && !st.secondHeartUsedInRun) {
    st.secondHeartUsedInRun = true;
    st.hp = Math.max(1, Math.round(st.maxHp * 0.25));
    logMsg(">> [<3+3> SECOND HEART] Defib surge — revived at " + st.hp + " HP!");
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
  }

  if (st.hp <= 0 && st.glitchTier >= 3 && !st.lethalOverrideUsed) {
    st.lethalOverrideUsed = true;
    st.hp = 1;
    st.ram = Math.min(st.maxRam + 2, st.ram + 2);
    applyStatusToUnit(st, "BURN", 2, true);
    logMsg('[█▓▒░] JOHNNY_OVERRIDE: "Wake the f*** up, Samurai." (1 HP, +2 RAM)');
    if (window.GameAudio) window.GameAudio.playEvent("relic_glitch");
  }

  if (st.hp <= 0) {
    st.phase = "FLATLINE";
    if (window.BeltItems) window.BeltItems.onCombatEnd(st);
    if (window.GameAudio) window.GameAudio.playEvent("flatline");
    if (window.GameVoice) window.GameVoice.triggerEvent("player_flatline", {}, { force: true });
    if (window.GameMusic) window.GameMusic.syncToState(st);
    if (window.renderApp) window.renderApp();
    return;
  }

  autoTarget();
  checkClear();
  if (st.phase === "BATTLE") {
    startTurn();
    if (window.GameMusic) window.GameMusic.syncToState(st);
  }

  if (incoming > 0) {
    emitBattleTicker("<< INCOMING FIRE: -" + incoming + " HP" + (lastAttacker ? (" [" + lastAttacker.name.toUpperCase() + "]") : ""), "pink");
    if (window.BgEngine) window.BgEngine.triggerDamageGlitch(1200);
    if (window.ActionOverlays) {
      if (lastEnemySweep) window.ActionOverlays.triggerBulletSweep("player-v", lastEnemySweep, { count: 3 });
      else window.ActionOverlays.trigger("player-v", lastActionFx || pickEnemyActionForV(lastAttacker), { duration: 500 });
    }
    if (window.fireVfx) window.fireVfx("v-vfx", "v-box", "hitV", false);
  } else if (st.phase === "BATTLE") {
    emitBattleTicker("TURN " + st.turnNum + " READY // " + st.ram + " RAM AVAILABLE", "green");
  }
  if (window.renderApp) window.renderApp();
}

function checkClear() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE" || !st.enemies || !st.enemies.length) return;
  if (st.enemies.every(e => e.hp <= 0)) {
    if (window.BeltItems) window.BeltItems.onCombatEnd(st, logMsg);

    const hasBoss = st.enemies.some(e => e && e.tier === "BOSS");
    const hasElite = st.enemies.some(e => e && e.tier === "ELITE");
    const allowIconic = hasBoss || hasElite;
    const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};

    let enemyEd = st.enemies.reduce((s, e) => s + (e.eddiesReward || 20), 0);
    const rawEnemyXp = st.enemies.reduce((s, e) => s + (e.xpReward || 30), 0);

    // Eddies bonuses (Solo Passive + Cyberware + The High Priestess + Active Vehicle + Night City Heat + Gig Mutators)
    const vm = getVehicleMods(st);
    const diffScale = getDifficultyScaling(st);
    const mutRewards = window.GigMutators ? window.GigMutators.getRewardBonuses(st, hasBoss) : { eddiesMult: 0, rareBonus: 0, guaranteeBeltDrop: false, extractionBonusEd: 0, extractionHit: false };
    let edMult = 1.0 + (cw.eddiesMult || 0) + (vm.eddiesMult || 0) + (diffScale.eddiesBonus || 0) + (mutRewards.eddiesMult || 0);
    if (window.Progression) {
      const sr = window.Progression.getSkillRank(st, "solo");
      if (sr >= 25) edMult += 0.25;
      else if (sr >= 5) edMult += 0.10;
    }

    // Eddies Economy (0.40x battle cash, floor E$4) + Extraction Par bonus
    const ed = Math.max(4, Math.round(Math.max(10 + st.battleIdx * 2, enemyEd) * 0.40 * edMult)) + (mutRewards.extractionBonusEd || 0);
    if (mutRewards.extractionHit) logMsg(">> [EXTRACT PAR HIT] Rapid clear bonus: +E$" + mutRewards.extractionBonusEd + "!");

    const tm = getTarotMods(st);
    if (tm.victoryHeal > 0 && st.hp > 0) {
      st.hp = Math.min(st.maxHp, st.hp + tm.victoryHeal);
      logMsg(">> [KNIGHT OF CUPS] Victory recovery: +" + tm.victoryHeal + " HP");
    }

    // XP Pacing Tuning (0.25x XP, floor 3 XP)
    let xpBase = Math.max(10 + st.battleIdx * 2, rawEnemyXp) * XP_SCALE_MULTIPLIER;
    if (!hasBoss && !hasElite && cw.normalXpPenalty > 0) xpBase *= (1 - cw.normalXpPenalty);
    if (tm.allXpPenalty > 0) xpBase *= Math.max(0.5, 1 - tm.allXpPenalty);
    const xp = Math.max(3, Math.round(xpBase));
    const scXp = Math.round(xp * (hasBoss ? 1.0 : (hasElite ? 0.85 : 0.6)) * (1 + (vm.streetCredMult || 0) + (tm.streetCredMult || 0)));

    st.eddies += ed;
    st.xp += xp;

    if (window.Progression) {
      const gainedLvls = window.Progression.awardXp(st, xp, logMsg);
      window.Progression.awardStreetCred(st, scXp, logMsg);
      if (hasBoss && st.relicUnlocked) window.Progression.awardRelicPoints(st, 1, logMsg);
      if (gainedLvls > 0) {
        st.levelUpPulseUntil = performance.now() + 10000;
        emitBattleTicker("[▲▲▲] LEVEL UP! LVL " + st.level + " — CLICK V AVATAR!", "yellow");
      }
    }

    // Combat Belt Consumable Salvage Drop (22% Normal / 35% Elite-Boss when Belt has an open slot)
    if (window.BeltItems && window.NCS_CATALOG && Array.isArray(window.NCS_CATALOG.BELT_ITEMS) && Array.isArray(st.belt) && st.belt.includes(null)) {
      const dropChance = mutRewards.guaranteeBeltDrop ? 1.0 : ((hasBoss || hasElite) ? 0.35 : 0.22);
      if (Math.random() < dropChance) {
        const allowRareDrop = hasBoss || hasElite || (st.act || 1) >= 2;
        const lootPool = window.NCS_CATALOG.BELT_ITEMS.filter(it =>
          it && it.category !== "Quest / Currency" && it.rarity !== "Iconic" &&
          (allowRareDrop || it.rarity !== "Rare")
        );
        if (lootPool.length) {
          const dropIt = lootPool[Math.floor(Math.random() * lootPool.length)];
          window.BeltItems.addToBelt(st, dropIt.name, logMsg);
        }
      }
    }

    // Elite & Boss Major Arcana Tarot drop chance (35% Boss / 20% Elite)
    let droppedTarot = null;
    if ((hasBoss || hasElite) && window.NCS_TAROT && Math.random() < (hasBoss ? 0.35 : 0.20)) {
      const unowned = window.NCS_TAROT.LIST.filter(t => !(st.tarots || []).some(o => o.id === t.id));
      if (unowned.length) {
        droppedTarot = { ...unowned[Math.floor(Math.random() * unowned.length)] };
        st.tarots.push(droppedTarot);
        if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
        logMsg(">> TAROT DROP: Acquired Major Arcana [" + droppedTarot.name + "]!");
      }
    }

    // Iconic Weapons Drop Restriction + 50% reduced random Iconic chance on Boss/Elite
    const scTier = window.Progression ? window.Progression.getStreetCredTier(st) : null;
    const preferRare = !!(scTier && scTier.blackMarket);
    const heatRareBonus = (diffScale.rareBonus || 0) + (tm.rareDraftBonus || 0) + (mutRewards.rareBonus || 0);
    const pool = (window.NCS_CATALOG && window.NCS_CATALOG.rollDraftCards)
      ? window.NCS_CATALOG.rollDraftCards(3, { act: st.act || 1, allowIconic: allowIconic, isBoss: hasBoss, preferRare: preferRare, heatRareBonus: heatRareBonus })
      : shuffle(REWARD_POOL.filter(c => allowIconic || c.quality !== "Iconic")).slice(0, 3);

    const finisherBadge = window.CombatRhythm ? window.CombatRhythm.evaluateBattleFinisher(st) : null;
    st.draftRerollUsed = false;
    st.victory = {
      finisherBadge: finisherBadge,
      extractBonus: mutRewards.extractionBonusEd || 0,
      ed: ed,
      xp: xp,
      scXp: scXp,
      heatStars: diffScale.heat,
      isBoss: hasBoss,
      allowIconic: allowIconic,
      preferRare: preferRare,
      heatRareBonus: heatRareBonus,
      droppedTarot: droppedTarot,
      cards: pool,
      final: st.battleIdx >= st.battleTotal
    };
    st.phase = "VICTORY_SCREEN";
    if (window.GameAudio) window.GameAudio.playEvent("victory");
    if (window.GameMusic) window.GameMusic.syncToState(st);
  }
}

function claimCard(i) {
  const st = window.state;
  if (st && st.victory && st.victory.cards[i]) {
    const picked = { ...st.victory.cards[i], uid: "rw_" + Date.now() };
    const cat = window.NCS_CATALOG;
    if (picked.quality === "Iconic" && cat && typeof cat.isIconicAvailable === "function" && !cat.isIconicAvailable(picked, st)) {
      st.eddies += 60;
      logMsg(">> ICONIC ALREADY ACQUIRED: [" + picked.name + "] converted to +E$60 salvage!");
    } else {
      st.deck.push(picked);
      if (cat && typeof cat.markIconicDropped === "function") cat.markIconicDropped(st, picked);
    }
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  }
  nextAfterVictory();
}

function skipCard() {
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  nextAfterVictory();
}

function rerollVictoryDraft() {
  const st = window.state;
  if (!st || st.phase !== "VICTORY_SCREEN" || !st.victory || st.draftRerollUsed) return;
  const vm = getVehicleMods(st);
  const tm = getTarotMods(st);
  if (!vm.draftReroll && !(tm.freeReroll > 0)) return;
  st.draftRerollUsed = true;
  const w = st.victory;
  w.cards = (window.NCS_CATALOG && window.NCS_CATALOG.rollDraftCards)
    ? window.NCS_CATALOG.rollDraftCards(3, { act: st.act || 1, allowIconic: w.allowIconic, isBoss: w.isBoss, preferRare: w.preferRare, heatRareBonus: w.heatRareBonus || 0 })
    : shuffle(REWARD_POOL.filter(c => w.allowIconic || c.quality !== "Iconic")).slice(0, 3);
  logMsg(">> [" + (vm.draftReroll ? "QUADRA BULITT" : "WHEEL OF FORTUNE") + "] Rerolled Victory Card Draft!");
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  if (window.renderApp) window.renderApp();
}

function grantQuestCompletionRewards(st, opt) {
  if (!opt || !opt.quest) return;
  const q = opt.quest;

  if (q.rewardEddies) {
    const heatMult = 1 + (getDifficultyScaling(st).eddiesBonus || 0);
    const scaledBounty = Math.max(8, Math.round(q.rewardEddies * 0.40 * heatMult));
    st.eddies += scaledBounty;
    logMsg(">> QUEST BOUNTY: +E$" + scaledBounty + (st.heat > 0 ? (" [HEAT " + formatHeatStars(st.heat) + "]") : ""));
  }
  if (q.rewardItem && window.BeltItems) {
    window.BeltItems.addToBelt(st, q.rewardItem, logMsg);
  }
  const rewardCardList = [];
  if (q.rewardCard) rewardCardList.push(q.rewardCard);
  if (Array.isArray(q.rewardCards)) q.rewardCards.forEach(nm => rewardCardList.push(nm));
  if (rewardCardList.length && window.NCS_CATALOG) {
    rewardCardList.forEach((cName, ci) => {
      const card = window.NCS_CATALOG.getQuestRewardCard(cName);
      if (card) {
        if (card.quality === "Iconic" && typeof window.NCS_CATALOG.isIconicAvailable === "function" && !window.NCS_CATALOG.isIconicAvailable(card, st)) {
          st.eddies += 60;
          logMsg(">> QUEST ICONIC DUPLICATE: [" + card.name + "] already acquired — converted to +E$60 salvage!");
        } else {
          st.deck.push({ ...card, uid: "qrw_" + Date.now() + "_" + ci });
          if (typeof window.NCS_CATALOG.markIconicDropped === "function") window.NCS_CATALOG.markIconicDropped(st, card);
          logMsg(">> QUEST REWARD CARD: [" + card.name + "] added to Deck!");
        }
      }
    });
  }
  if (q.lifepathRewardCard && window.NCS_CATALOG) {
    const lpCardName = q.lifepathRewardCard[st.lifepath];
    const lpCard = window.NCS_CATALOG.getQuestRewardCard(lpCardName);
    if (lpCard) {
      if (lpCard.quality === "Iconic" && typeof window.NCS_CATALOG.isIconicAvailable === "function" && !window.NCS_CATALOG.isIconicAvailable(lpCard, st)) {
        st.eddies += 60;
        logMsg(">> ICONIC DUPLICATE: [" + lpCard.name + "] already acquired — converted to +E$60 salvage!");
      } else {
        st.deck.push({ ...lpCard, uid: "heist_" + Date.now() });
        if (typeof window.NCS_CATALOG.markIconicDropped === "function") window.NCS_CATALOG.markIconicDropped(st, lpCard);
        logMsg(">> HEIST ICONIC REWARD (" + st.lifepath.toUpperCase() + "): [" + lpCard.name + "] added to Deck!");
      }
    }
  }
  if (q.id === "q4" && !st.relicUnlocked) {
    st.relicUnlocked = true;
    const relicCw = window.NCS_CYBERWARE && window.NCS_CYBERWARE.get("relic_biochip");
    if (relicCw && !st.cyberware.some(x => x.id === "relic_biochip")) {
      st.cyberware.push({ ...relicCw });
      if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    }
    if (window.Progression) window.Progression.awardRelicPoints(st, 1, logMsg);
    logMsg(">> [THE HEIST COMPLETE] RELIC BIOCHIP (JOHNNY) INSTALLED! Relic Tree & Misty's Relic services unlocked.");
  }
  const rewardVehList = [];
  if (q.rewardVehicle) rewardVehList.push(q.rewardVehicle);
  if (Array.isArray(q.rewardVehicles)) q.rewardVehicles.forEach(vid => rewardVehList.push(vid));
  if (rewardVehList.length && window.NCS_VEHICLES) {
    if (!Array.isArray(st.ownedVehicles)) st.ownedVehicles = ["archer_hella"];
    rewardVehList.forEach(vid => {
      const veh = window.NCS_VEHICLES.get(vid);
      if (veh && !st.ownedVehicles.includes(veh.id)) {
        st.ownedVehicles.push(veh.id);
        logMsg(">> VEHICLE UNLOCKED: [" + veh.name + "] added to The Garage!");
      }
    });
  }
  if (window.Progression) {
    const vm = getVehicleMods(st);
    const scGain = Math.max(5, Math.round((opt.kind === "MAIN" ? 28 : 20) * XP_SCALE_MULTIPLIER * (1 + (vm.streetCredMult || 0))));
    window.Progression.awardStreetCred(st, scGain, logMsg);
  }
}

function nextAfterVictory() {
  const st = window.state;
  const wasFinal = st.victory && st.victory.final;
  st.victory = null;

  if (!wasFinal) {
    st.battleIdx++;
    setupBattle();
    st.phase = "BATTLE";
  } else {
    const opt = st.active;
    grantQuestCompletionRewards(st, opt);
    if (opt && opt.kind === "MAIN") st.mainIdx++;

    // Quest-Depth & Night City Heat Progression (checked before between-quest vehicle recovery)
    st.actContractsCleared = (st.actContractsCleared || 0) + 1;
    const endHpPct = st.hp / Math.max(1, st.maxHp || 1);
    const cleanSweep = endHpPct >= 0.75;
    const tmNav = getTarotMods(st);
    const hadBossInQuest = !!(opt && opt.quest && opt.quest.boss);
    const tarotExtraHeat = (tmNav.extraHeatOnClear || 0) + (hadBossInQuest ? (tmNav.bossExtraHeat || 0) : 0);
    const heatGain = (cleanSweep ? 2 : 1) + tarotExtraHeat;
    st.heat = Math.min(5, (st.heat || 0) + heatGain);
    if (st.legacyModifiers && st.legacyModifiers.coolHeatOnStart > 0 && !st.quietExitHeatCooled) {
      st.quietExitHeatCooled = true;
      st.heat = Math.max(0, st.heat - st.legacyModifiers.coolHeatOnStart);
      logMsg(">> [☾ QUIET EXIT] Mercy Reset wiped -" + st.legacyModifiers.coolHeatOnStart + "★ Night City Heat!");
    }
    const scNow = getDifficultyScaling(st);
    logMsg(
      ">> [HEAT " + formatHeatStars(st.heat) + "] " +
      (cleanSweep ? "CLEAN SWEEP (≥75% HP): +" + heatGain + "★" : "CONTRACT CLEARED: +" + heatGain + "★") +
      " | FOES +" + Math.round((scNow.hpMult - 1) * 100) + "% HP/+" + Math.round((scNow.dmgMult - 1) * 100) + "% DMG" +
      " | LOOT +" + Math.round(scNow.eddiesBonus * 100) + "% E$, +" + Math.round(scNow.rareBonus * 100) + "% RARE"
    );

    // Between-Quest Vehicle Travel Recovery (Archer Hella, Delamain No. 21, Scorpion's Apollo)
    const vm = getVehicleMods(st);
    const flatHeal = vm.travelHeal || 0;
    const pctHeal = vm.travelHealPct ? Math.round(st.maxHp * vm.travelHealPct) : 0;
    const totalTravelHeal = flatHeal + pctHeal;
    if (totalTravelHeal > 0 && st.hp > 0 && st.hp < st.maxHp) {
      const before = st.hp;
      st.hp = Math.min(st.maxHp, st.hp + totalTravelHeal);
      const av = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
      logMsg(">> [" + (av ? av.name.toUpperCase() : "VEHICLE") + "] Transit recovery: +" + (st.hp - before) + " HP.");
    }

    if (window.HubServices) {
      window.HubServices.initPostQuestHubs(st, opt);
    } else {
      st.hubs = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica"];
      st.activeHub = st.hubs[0];
      st.hubPicks = 1;
      st.hubsUsed = [];
    }
    st.phase = "HUB";
  }
  if (window.GameMusic) window.GameMusic.syncToState(st);
  if (window.renderApp) window.renderApp();
}

// Interactive Hub wrappers delegated cleanly to window.HubServices
function selectHub(h) {
  if (window.HubServices) window.HubServices.selectHub(window.state, h);
}

function selectHubIdx(i) {
  const st = window.state;
  if (!st || !st.hubs || !st.hubs[i]) return;
  selectHub(st.hubs[i]);
}

function useActiveHub() {
  const st = window.state;
  if (!st) return;
  const target = st.activeHub || (st.hubs && st.hubs[0]);
  if (target && window.HubServices) window.HubServices.enterHub(st, target);
}

function useHub(h) {
  if (window.HubServices) window.HubServices.enterHub(window.state, h);
}

function leaveCurrentHub() {
  if (window.HubServices) window.HubServices.leaveCurrentHub(window.state, getActMainQuests(window.state && window.state.act).length);
}

function skipRemainingHubs() {
  if (window.HubServices) window.HubServices.skipRemainingHubs(window.state, getActMainQuests(window.state && window.state.act).length);
}

function toggleGlitch() {
  const st = window.state;
  if (!st) return;
  st.glitchTier = (st.glitchTier % 3) + 1;
  applyStatusToUnit(st, "GLITCH", st.glitchTier, true);
  if (window.GameAudio) window.GameAudio.playEvent("relic_glitch");
  if (window.GameMusic) window.GameMusic.triggerRelicGlitch(1100);
  logMsg("[░▒▓] RELIC GLITCH T" + st.glitchTier + " ACTIVE");
  emitBattleTicker("[░▒▓] RELIC GLITCH T" + st.glitchTier + " ACTIVE", "pink");
  applyTurnRelicGlitch();
  if (window.renderApp) window.renderApp();
}


function startLoopReboot(endingId) {
  let leg = null;
  if (window.SaveSystem && typeof window.SaveSystem.recordEndingAndReboot === "function") {
    leg = window.SaveSystem.recordEndingAndReboot(endingId);
  }
  const endDef = (window.NCS_ENDINGS && endingId) ? window.NCS_ENDINGS.get(endingId) : null;
  const keepLp = (window.state && window.state.lifepath) || "Corpo";
  window.state = makeState(keepLp, { skipSplash: true });
  window.state.phase = "TITLE";
  window.state.location = "Lifepath Selection";
  if (window.EndingScreen && typeof window.EndingScreen.resetSelection === "function") {
    window.EndingScreen.resetSelection();
  }
  if (window.TitleScreen) {
    if (typeof window.TitleScreen.resetBootDissolve === "function") window.TitleScreen.resetBootDissolve();
    if (typeof window.TitleScreen.startBiosBootStream === "function") window.TitleScreen.startBiosBootStream();
  }
  if (window.BgEngine && typeof window.BgEngine.rerollForReboot === "function") {
    window.BgEngine.rerollForReboot();
  }
  if (window.GameAudio) window.GameAudio.playEvent("relic_glitch");
  if (window.GameMusic) window.GameMusic.syncToState(window.state);
  const cycNum = (leg && leg.cycleCount) || (window.state.cycleCount || 1);
  logMsg(">> [LOOP REBOOT // CYCLE +" + cycNum + "] " + (endDef ? (endDef.glyph + " " + endDef.name.toUpperCase() + " — " + endDef.carryoverSummary) : "New Cycle active!"));
  if (window.renderApp) window.renderApp();
}
window.startLoopReboot = startLoopReboot;
