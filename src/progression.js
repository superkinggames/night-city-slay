// ============================================================================
// NIGHT CITY SLAY // CHARACTER PROGRESSION ENGINE (src/progression.js)
// Runtime implementation of CP - MDS Leveling & Attributes, Perk Trees
// (Option B Locked), Passive Skills (5 tracks), and Phantom Liberty Relic Tree.
// Pure logic module — static tables live in data/progression_data.js.
// ============================================================================
window.Progression = (() => {
  function D() {
    return window.NCS_PROGRESSION_DATA || {
      CAPS: { maxLevel: 60, maxStreetCred: 50, maxAttribute: 20, baseAttribute: 3, startingAttrPoints: 7, startingPerkPoints: 1, attrPointsPerLevel: 2, perkPointsEveryNLevels: 2, maxPassiveRank: 60, maxRelicPoints: 15 },
      STREET_CRED_TIERS: [{ minSc: 1, maxSc: 50, title: "Street Nobody", discount: 0, logistics: "", extraBeltSlots: 0, extraGigHubPicks: 0 }],
      ATTRIBUTES: [],
      PERKS: [],
      PASSIVE_SKILLS: [],
      RELIC_PERKS: []
    };
  }

  function xpForNextLevel(level) {
    return Math.round(70 + (level - 1) * 35);
  }

  function xpForNextStreetCred(scLevel) {
    return Math.round(60 + (scLevel - 1) * 30);
  }

  function xpForNextSkillRank(rank) {
    return Math.round(25 + (rank - 1) * 10);
  }

  function createInitialState(lifepath) {
    const caps = D().CAPS;
    const base = caps.baseAttribute || 3;
    const attrs = {
      body: base,
      reflexes: base,
      tech: base,
      intelligence: base,
      cool: base
    };
    // Subtle Lifepath flavor bump (keeps all 7 free starting points!)
    if (lifepath === "Nomad") attrs.body += 1;
    else if (lifepath === "Street Kid") attrs.reflexes += 1;
    else if (lifepath === "Corpo") attrs.intelligence += 1;

    return {
      level: 1,
      xp: 0,
      xpNext: xpForNextLevel(1),
      streetCred: 1,
      streetCredXp: 0,
      streetCredNext: xpForNextStreetCred(1),
      attrPoints: caps.startingAttrPoints || 7,
      perkPoints: (caps.startingPerkPoints != null ? caps.startingPerkPoints : 1),
      relicPoints: 0,
      relicPointsTotal: 0,
      attrs: attrs,
      baseAttrs: { ...attrs },
      perks: {},      // perkId -> rank
      relicPerks: {}, // relicPerkId -> 1
      skills: {
        headhunter: { rank: 1, xp: 0, next: xpForNextSkillRank(1), claimed: {} },
        netrunner:  { rank: 1, xp: 0, next: xpForNextSkillRank(1), claimed: {} },
        shinobi:    { rank: 1, xp: 0, next: xpForNextSkillRank(1), claimed: {} },
        solo:       { rank: 1, xp: 0, next: xpForNextSkillRank(1), claimed: {} },
        engineer:   { rank: 1, xp: 0, next: xpForNextSkillRank(1), claimed: {} }
      },
      // Per-combat trackers
      combatFlags: {
        hacksThisTurn: 0,
        critsThisCombat: 0,
        emergCloakUsed: false,
        sensoryUsed: false,
        tailwindUsedTurn: false,
        getawayReady: false,
        tookHpDmgLastTurn: false,
        tookHpDmgThisTurn: false,
        pyromaniaStacks: 0,
        firstWeaponDoneTurn: false,
        firstFirearmDoneTurn: false,
        firstClothingThisTurn: false,
        firstHackCombatDone: false,
        soloHealUsed: false,
        vulnUsedTurn: false,
        playedClothingBeforeWpn: false
      }
    };
  }

  function ensure(st) {
    if (!st) return null;
    if (!st.prog) st.prog = createInitialState(st.lifepath || "Corpo");
    return st.prog;
  }

  function getStreetCredTier(st) {
    const p = ensure(st);
    const sc = p ? p.streetCred : 1;
    const tiers = D().STREET_CRED_TIERS || [];
    return tiers.find(t => sc >= t.minSc && sc <= t.maxSc) || tiers[0];
  }

  function getPerkRank(st, perkId) {
    const p = ensure(st);
    return (p && p.perks && p.perks[perkId]) ? p.perks[perkId] : 0;
  }

  function hasRelic(st, relicId) {
    const p = ensure(st);
    return !!(p && p.relicPerks && p.relicPerks[relicId]);
  }

  function getSkillRank(st, skillId) {
    const p = ensure(st);
    return (p && p.skills && p.skills[skillId]) ? p.skills[skillId].rank : 1;
  }

  // Single source of truth for derived stat bonuses from Attributes, Perks & Passive Skills
  function getDerivedStats(st) {
    const p = ensure(st);
    if (!p) return { bonusMaxHp: 0, bonusMaxRam: 0, bonusStartBlock: 0, bonusCritChance: 0, bonusCritDmg: 0, vendorDiscount: 0, extraBeltSlots: 0 };

    const a = p.attrs;
    const base = D().CAPS.baseAttribute || 3;
    const scTier = getStreetCredTier(st);

    // Body: +2 Max HP per point above base + Adrenaline Rush (+5/rank) + Solo Milestones
    let bonusMaxHp = Math.max(0, (a.body - base) * 2);
    bonusMaxHp += getPerkRank(st, "bod_adrenaline") * 5;
    if (getSkillRank(st, "solo") >= 10) bonusMaxHp += 10;
    if (getSkillRank(st, "solo") >= 30) bonusMaxHp += 15;

    // Intelligence: +1 Max RAM at 4/8/12/16/20 + Netrunner Ranks 10 & 30
    let bonusMaxRam = Math.floor(a.intelligence / 4);
    if (getSkillRank(st, "netrunner") >= 10) bonusMaxRam += 1;
    if (getSkillRank(st, "netrunner") >= 30) bonusMaxRam += 1;

    // Technical Ability: +1 Starting Block per point above base + Perks + Engineer Milestones
    let bonusStartBlock = Math.max(0, a.tech - base);
    if (getPerkRank(st, "bod_juggernaut_ent")) bonusStartBlock += 5;
    if (getPerkRank(st, "tech_armored_rig")) bonusStartBlock += 6;
    bonusStartBlock += getPerkRank(st, "tech_license_chrome") * 4;
    if (getSkillRank(st, "engineer") >= 5) bonusStartBlock += 3;
    if (getSkillRank(st, "engineer") >= 25) bonusStartBlock += 5;
    if (getSkillRank(st, "headhunter") >= 5) bonusStartBlock += 3;
    if (getSkillRank(st, "headhunter") >= 25) bonusStartBlock += 3;

    // Reflexes: +0.5% Crit Chance per point
    let bonusCritChance = a.reflexes * 0.005;

    // Cool: +1.25% Crit Damage per point + Headhunter Milestones
    let bonusCritDmg = a.cool * 0.0125;
    if (getSkillRank(st, "headhunter") >= 10) bonusCritDmg += 0.10;
    if (getSkillRank(st, "headhunter") >= 30) bonusCritDmg += 0.15;

    return {
      bonusMaxHp: bonusMaxHp,
      bonusMaxRam: bonusMaxRam,
      bonusStartBlock: bonusStartBlock,
      bonusCritChance: bonusCritChance,
      bonusCritDmg: bonusCritDmg,
      vendorDiscount: scTier ? scTier.discount : 0,
      extraBeltSlots: scTier ? (scTier.extraBeltSlots || 0) : 0,
      extraGigHubPicks: scTier ? (scTier.extraGigHubPicks || 0) : 0
    };
  }

  // Sync Max HP, Max RAM, and Belt Slot count smoothly whenever attributes/perks/level change
  function syncPlayerVitals(st) {
    const p = ensure(st);
    if (!p || !st) return;
    const stats = getDerivedStats(st);

    const prevHpBonus = st._progHpBonus || 0;
    const hpDiff = stats.bonusMaxHp - prevHpBonus;
    if (hpDiff !== 0) {
      st.maxHp = Math.max(10, (st.maxHp || 75) + hpDiff);
      if (hpDiff > 0) st.hp = Math.min(st.maxHp, (st.hp || 75) + hpDiff);
      else st.hp = Math.min(st.maxHp, st.hp);
      st._progHpBonus = stats.bonusMaxHp;
    }

    const prevRamBonus = st._progRamBonus || 0;
    const ramDiff = stats.bonusMaxRam - prevRamBonus;
    if (ramDiff !== 0) {
      st.maxRam = Math.max(1, (st.maxRam || 3) + ramDiff);
      if (ramDiff > 0 && st.phase === "BATTLE") st.ram += ramDiff;
      st._progRamBonus = stats.bonusMaxRam;
    }

    // Street Cred Option B Logistics T1: expand Belt from 4 -> 5 slots at SC 10+
    const targetBeltLen = 4 + (stats.extraBeltSlots || 0);
    if (Array.isArray(st.belt)) {
      while (st.belt.length < targetBeltLen) st.belt.push(null);
    }

    st.level = p.level;
  }

  // --------------------------------------------------------------------------
  // XP, STREET CRED, PASSIVE SKILLS & RELIC POINT AWARDS
  // --------------------------------------------------------------------------
  function getRemainingAttrRoom(p) {
    if (!p || !p.attrs) return 0;
    const maxA = (D().CAPS && D().CAPS.maxAttribute) || 20;
    const keys = ["body", "reflexes", "tech", "intelligence", "cool"];
    const maxTotal = keys.length * maxA;
    const curTotal = keys.reduce((sum, k) => sum + Math.min(maxA, p.attrs[k] || 0), 0);
    return Math.max(0, maxTotal - curTotal - (p.attrPoints || 0));
  }

  function getRemainingPerkRoom(p) {
    if (!p) return 0;
    const perks = D().PERKS || [];
    const maxRanks = perks.reduce((sum, pk) => sum + (pk.maxRank || 1), 0);
    const spent = Object.keys(p.perks || {}).reduce((sum, k) => sum + (p.perks[k] || 0), 0);
    return Math.max(0, maxRanks - spent - (p.perkPoints || 0));
  }

  function getNextPerkPointLevel(st) {
    const p = ensure(st);
    const caps = D().CAPS;
    const every = Math.max(1, caps.perkPointsEveryNLevels || 2);
    const curLvl = (p && p.level) || 1;
    if (curLvl >= (caps.maxLevel || 60)) return null;
    const nextLvl = Math.floor(curLvl / every) * every + every;
    return nextLvl <= (caps.maxLevel || 60) ? nextLvl : null;
  }

  function awardXp(st, amount, logFn) {
    const p = ensure(st);
    if (!p || !amount || amount <= 0) return 0;
    const caps = D().CAPS;
    const apPerLvl = caps.attrPointsPerLevel != null ? caps.attrPointsPerLevel : 2;
    const ppEvery = Math.max(1, caps.perkPointsEveryNLevels || 2);
    p.xp += Math.round(amount);
    let levelsGained = 0;
    let apGained = 0;
    let ppGained = 0;
    while (p.level < caps.maxLevel && p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level++;
      p.xpNext = xpForNextLevel(p.level);
      const apAdd = Math.min(getRemainingAttrRoom(p), apPerLvl);
      if (apAdd > 0) {
        p.attrPoints += apAdd;
        apGained += apAdd;
      }
      if (p.level % ppEvery === 0) {
        const ppAdd = Math.min(getRemainingPerkRoom(p), 1);
        if (ppAdd > 0) {
          p.perkPoints += ppAdd;
          ppGained += ppAdd;
        }
      }
      levelsGained++;
    }
    syncPlayerVitals(st);
    if (levelsGained > 0 && logFn) {
      const parts = [];
      if (apGained > 0) parts.push("+" + apGained + " Attr Pt" + (apGained === 1 ? "" : "s"));
      if (ppGained > 0) parts.push("+" + ppGained + " Perk Pt" + (ppGained === 1 ? "" : "s"));
      const gainStr = parts.length ? (" (" + parts.join(", ") + " — Click V Avatar!)") : "";
      logFn(">> LEVEL UP! LVL " + p.level + gainStr);
    }
    return levelsGained;
  }

  function awardStreetCred(st, amount, logFn) {
    const p = ensure(st);
    if (!p || !amount || amount <= 0) return 0;
    const caps = D().CAPS;
    const oldTier = getStreetCredTier(st);
    p.streetCredXp += Math.round(amount);
    let gained = 0;
    while (p.streetCred < caps.maxStreetCred && p.streetCredXp >= p.streetCredNext) {
      p.streetCredXp -= p.streetCredNext;
      p.streetCred++;
      p.streetCredNext = xpForNextStreetCred(p.streetCred);
      gained++;
    }
    syncPlayerVitals(st);
    const newTier = getStreetCredTier(st);
    if (gained > 0 && logFn) {
      const tierNote = (newTier && oldTier && newTier.title !== oldTier.title)
        ? (" // RANK UP: " + newTier.title.toUpperCase() + " (" + Math.round(newTier.discount * 100) + "% Discount)")
        : "";
      logFn(">> STREET CRED UP: SC " + p.streetCred + tierNote);
    }
    return gained;
  }

  function awardSkillXp(st, skillId, amount, logFn) {
    const p = ensure(st);
    if (!p || !p.skills || !p.skills[skillId] || !amount || amount <= 0) return 0;
    const caps = D().CAPS;
    const s = p.skills[skillId];
    const def = (D().PASSIVE_SKILLS || []).find(x => x.id === skillId);
    s.xp += Math.round(amount);
    let gained = 0;
    while (s.rank < caps.maxPassiveRank && s.xp >= s.next) {
      s.xp -= s.next;
      s.rank++;
      s.next = xpForNextSkillRank(s.rank);
      gained++;
      if (def && Array.isArray(def.milestones)) {
        const ms = def.milestones.find(m => m.rank === s.rank);
        if (ms && !s.claimed[ms.rank]) {
          s.claimed[ms.rank] = true;
          if (ms.perkPt && getRemainingPerkRoom(p) > 0) p.perkPoints += 1;
          if (logFn) logFn(">> SKILL MILESTONE [" + def.name.toUpperCase() + " R" + s.rank + "]: " + ms.desc);
        }
      }
    }
    if (gained > 0) syncPlayerVitals(st);
    return gained;
  }

  function awardRelicPoints(st, pts, logFn) {
    const p = ensure(st);
    if (!p || !pts || pts <= 0) return 0;
    const caps = D().CAPS;
    const room = Math.max(0, caps.maxRelicPoints - p.relicPointsTotal);
    const add = Math.min(room, pts);
    if (add > 0) {
      p.relicPoints += add;
      p.relicPointsTotal += add;
      if (logFn) logFn(">> MILITECH DATA TERMINAL: +" + add + " Relic Point(s)!");
    }
    return add;
  }

  // --------------------------------------------------------------------------
  // ATTRIBUTE / PERK / RELIC INVESTMENT & FREE RESPEC
  // --------------------------------------------------------------------------
  function investAttribute(st, attrId) {
    const p = ensure(st);
    const caps = D().CAPS;
    if (!p || p.attrPoints <= 0 || p.attrs[attrId] == null) return false;
    if (p.attrs[attrId] >= caps.maxAttribute) return false;
    p.attrs[attrId]++;
    p.attrPoints--;
    syncPlayerVitals(st);
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    return true;
  }

  function canInvestPerk(st, perkId) {
    const p = ensure(st);
    const def = (D().PERKS || []).find(x => x.id === perkId);
    if (!p || !def) return { ok: false, reason: "Unknown perk" };
    const cur = p.perks[perkId] || 0;
    if (cur >= def.maxRank) return { ok: false, reason: "Max Rank" };
    if ((p.attrs[def.attr] || 0) < def.req) return { ok: false, reason: "Needs " + def.attr.toUpperCase() + " " + def.req };
    if (p.perkPoints <= 0) return { ok: false, reason: "No Perk Pts" };
    return { ok: true, reason: "" };
  }

  function investPerk(st, perkId) {
    const check = canInvestPerk(st, perkId);
    if (!check.ok) return false;
    const p = ensure(st);
    p.perks[perkId] = (p.perks[perkId] || 0) + 1;
    p.perkPoints--;
    syncPlayerVitals(st);
    if (window.GameAudio) window.GameAudio.playEvent("item_boost", { gainScale: 0.7 });
    return true;
  }

  function refundPerk(st, perkId) {
    const p = ensure(st);
    if (!p || !p.perks[perkId]) return false;
    p.perks[perkId]--;
    if (p.perks[perkId] <= 0) delete p.perks[perkId];
    p.perkPoints++;
    syncPlayerVitals(st);
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    return true;
  }

  function respecAllPerks(st) {
    const p = ensure(st);
    if (!p) return 0;
    let refunded = 0;
    Object.keys(p.perks).forEach(k => { refunded += p.perks[k] || 0; });
    p.perks = {};
    p.perkPoints += refunded;
    syncPlayerVitals(st);
    if (refunded > 0 && window.GameAudio) window.GameAudio.playEvent("ui_select");
    return refunded;
  }

  function canInvestRelic(st, relicId) {
    const p = ensure(st);
    const def = (D().RELIC_PERKS || []).find(x => x.id === relicId);
    if (!p || !def) return { ok: false, reason: "Unknown Relic" };
    if (p.relicPerks[relicId]) return { ok: false, reason: "Unlocked" };
    if (def.req && !p.relicPerks[def.req]) return { ok: false, reason: "Requires prerequisite" };
    if (p.relicPoints < def.cost) return { ok: false, reason: "Need " + def.cost + " Relic Pt" };
    return { ok: true, reason: "" };
  }

  function investRelic(st, relicId) {
    const check = canInvestRelic(st, relicId);
    if (!check.ok) return false;
    const p = ensure(st);
    const def = (D().RELIC_PERKS || []).find(x => x.id === relicId);
    p.relicPerks[relicId] = 1;
    p.relicPoints -= def.cost;
    if (window.GameAudio) window.GameAudio.playEvent("relic_glitch", { gainScale: 0.75 });
    return true;
  }

  // --------------------------------------------------------------------------
  // COMBAT LIFECYCLE HOOKS (Called by engine.js)
  // --------------------------------------------------------------------------
  function resetCombatFlags(st) {
    const p = ensure(st);
    if (!p) return;
    p.combatFlags = {
      hacksThisTurn: 0,
      critsThisCombat: 0,
      emergCloakUsed: false,
      sensoryUsed: false,
      tailwindUsedTurn: false,
      getawayReady: false,
      tookHpDmgLastTurn: false,
      tookHpDmgThisTurn: false,
      pyromaniaStacks: 0,
      firstWeaponDoneTurn: false,
      firstFirearmDoneTurn: false,
      firstClothingThisTurn: false,
      firstHackCombatDone: false,
      soloHealUsed: false,
      vulnUsedTurn: false,
      playedClothingBeforeWpn: false
    };
  }

  function onCombatStart(st, logFn) {
    resetCombatFlags(st);
    syncPlayerVitals(st);
    const stats = getDerivedStats(st);
    if (stats.bonusStartBlock > 0) {
      st.block = (st.block || 0) + stats.bonusStartBlock;
      if (logFn) logFn(">> [ATTRIBUTES/PERKS] +" + stats.bonusStartBlock + " Starting Block");
    }
  }

  function onTurnStart(st, logFn) {
    const p = ensure(st);
    if (!p) return { extraDraw: 0, extraRam: 0, extraBlock: 0 };
    const f = p.combatFlags;

    f.tookHpDmgLastTurn = f.tookHpDmgThisTurn;
    f.tookHpDmgThisTurn = false;
    f.hacksThisTurn = 0;
    f.tailwindUsedTurn = false;
    f.firstWeaponDoneTurn = false;
    f.firstFirearmDoneTurn = false;
    f.firstClothingThisTurn = false;
    f.vulnUsedTurn = false;
    f.playedClothingBeforeWpn = false;

    let extraDraw = 0;
    let extraRam = 0;
    let extraBlock = 0;

    // Turn 1 bonuses
    if (st.turnNum === 1) {
      if (getPerkRank(st, "ref_quick_draw")) extraDraw += 1;
      if (getSkillRank(st, "shinobi") >= 5) extraDraw += 1;
      if (getSkillRank(st, "headhunter") >= 50) extraDraw += 1;
    }

    // Painkiller + Comeback Kid regen
    if (getPerkRank(st, "bod_painkiller")) {
      let heal = 2;
      if (getPerkRank(st, "bod_comeback_kid") && st.hp < Math.floor(st.maxHp * 0.5)) heal *= 2;
      const before = st.hp;
      st.hp = Math.min(st.maxHp, st.hp + heal);
      if (st.hp > before && logFn) logFn(">> [PAINKILLER] +" + (st.hp - before) + " HP");
    }

    // Getaway Reflex (Option B Cool Rookie)
    if (f.getawayReady) {
      f.getawayReady = false;
      extraDraw += 1;
      if (st.combatBuffs) st.combatBuffs.tempBonusDmg = (st.combatBuffs.tempBonusDmg || 0) + 3;
      if (logFn) logFn(">> [GETAWAY REFLEX] +3 Weapon DMG & +1 Draw!");
    }

    // Ninjutsu (no HP damage taken last turn)
    const ninj = getPerkRank(st, "cool_ninjutsu");
    if (ninj > 0 && st.turnNum > 1 && !f.tookHpDmgLastTurn) {
      extraBlock += ninj * 2;
    }

    // Netrunner Passive RAM milestones
    const netRank = getSkillRank(st, "netrunner");
    if (netRank >= 25 && st.turnNum % 3 === 0) extraRam += 1;
    else if (netRank >= 5 && st.turnNum % 4 === 0) extraRam += 1;

    if (extraBlock > 0) st.block = (st.block || 0) + extraBlock;
    return { extraDraw: extraDraw, extraRam: extraRam, extraBlock: extraBlock };
  }

  function onPlayerDamaged(st, hpLost, logFn) {
    const p = ensure(st);
    if (!p || !hpLost || hpLost <= 0) return;
    p.combatFlags.tookHpDmgThisTurn = true;
    if (getPerkRank(st, "cool_getaway_ref")) {
      p.combatFlags.getawayReady = true;
    }
    // Emergency Cloaking Relic Major Perk
    if (hasRelic(st, "rel_emerg_cloak") && !p.combatFlags.emergCloakUsed && st.hp > 0 && st.hp < Math.ceil(st.maxHp * 0.40)) {
      p.combatFlags.emergCloakUsed = true;
      if (st.combatBuffs) st.combatBuffs.dodgeHalf = true;
      if (typeof window.drawCards === "function") window.drawCards(1);
      if (logFn) logFn(">> [RELIC: EMERGENCY CLOAKING] Active Camo (-50% DMG) & Draw 1!");
    }
  }

  function onCardPlayedSkillXp(st, card, isCrit, logFn) {
    if (!st || !card) return;
    if (card.type === "HACK") {
      awardSkillXp(st, "netrunner", 10, logFn);
    } else if (card.type === "CLOTHING") {
      awardSkillXp(st, "shinobi", 7, logFn);
    } else if (card.type === "WEAPON") {
      if (card.weaponClass === "Blunt") awardSkillXp(st, "solo", 9, logFn);
      else if (card.weaponClass === "Edged") awardSkillXp(st, "shinobi", 9, logFn);
      else awardSkillXp(st, "headhunter", 8, logFn);
      if (card.status === "SHOCK") awardSkillXp(st, "engineer", 5, logFn);
      if (isCrit) awardSkillXp(st, "headhunter", 6, logFn);
    }
  }

  return {
    createInitialState,
    ensure,
    getStreetCredTier,
    getPerkRank,
    hasRelic,
    getSkillRank,
    getDerivedStats,
    syncPlayerVitals,
    getNextPerkPointLevel,
    awardXp,
    awardStreetCred,
    awardSkillXp,
    awardRelicPoints,
    investAttribute,
    canInvestPerk,
    investPerk,
    refundPerk,
    respecAllPerks,
    canInvestRelic,
    investRelic,
    resetCombatFlags,
    onCombatStart,
    onTurnStart,
    onPlayerDamaged,
    onCardPlayedSkillXp
  };
})();
