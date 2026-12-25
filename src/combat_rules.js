// ============================================================================
// NIGHT CITY SLAY // COMBAT RULES, IMMUNITIES, SWEEP CLEAVE & PASSIVES
// File: src/combat_rules.js (split out of src/engine.js to prevent drift)
//
// Centralizes:
//   - Mechanical / Robotic Status Immunity (Mechs, Bots, Turrets, Drones are
//     immune to BLEED and CONTAGION — zero stacks, zero DoT, [IMMUNE] alert)
//   - Quality-Scaled Sweep Weapon Multi-Target Cleave (ANM-069):
//       Common = 1 enemy (primary), Uncommon = 2 (+1 adj), Rare = 3 (+2 adj),
//       Epic = 4 (+3 adj), Iconic = ALL living enemies
//   - Unified Cyberware (118 implants) & Tarot (10 Major Arcana) passive
//     modifier aggregator + persistent Max HP / Max RAM sync
//   - Shock 35% Quality-Scaled Chain Arc & Incoming Damage Mitigation
// ============================================================================
window.CombatRules = (() => {
  const MACHINE_RE = /\b(mech|bot|robot|turret|drone)\b/i;
  const MACHINE_IMMUNE_STATUSES = { BLEED: true, CONTAGION: true };

  function isMechanicalUnit(unit) {
    if (!unit) return false;
    if (unit.isMachine === true) return true;
    const hay = [unit.name, unit.id, unit.ascii, unit.portraitAsset].filter(Boolean).join(" ");
    return MACHINE_RE.test(hay);
  }

  function isStatusImmune(unit, statusKey, isPlayer) {
    if (isPlayer || !unit || !statusKey) return false;
    return !!MACHINE_IMMUNE_STATUSES[statusKey] && isMechanicalUnit(unit);
  }

  // Aggregate numeric passives across ALL installed Cyberware & owned Tarot cards
  function aggregatePassives(st) {
    const out = {
      maxHp: 0,
      maxRam: 0,
      startBlock: 0,
      turnBlock: 0,
      turnHeal: 0,
      turn1Draw: 0,
      startRam: 0,
      critChance: 0,
      critDmg: 0,
      firearmsDmg: 0,
      firearmsCrit: 0,
      meleeDmg: 0,
      edgedDmg: 0,
      edgedCrit: 0,
      edgedBleed: 0,
      allWpnDmg: 0,
      wpnFlatDmg: 0,
      multiHitDmg: 0,
      stripArmor: 0,
      vsMachineMult: 0,
      vsContagionMult: 0,
      meleeMult: 0,
      firearmsMult: 0,
      turn1WpnMult: 0,
      turn1Dmg: 0,
      hackDmgMult: 0,
      hackFlatDmg: 0,
      hackCrit: 0,
      hackSplash: 0,
      hackSplashPct: 0,
      hackBuffsWpn: 0,
      covertDiscount: 0,
      clothingWpnDiscount: 0,
      firstWpnDiscount: 0,
      dotBonus: 0,
      shockArcBonus: 0,
      shockHeal: 0,
      flatDmgReduce: 0,
      dmgReducePct: 0,
      thorns: 0,
      shockNAwe: 0,
      clothingBlock: 0,
      blockMult: 0,
      clothingHpCost: 0,
      eddiesMult: 0,
      shopMarkup: 0,
      normalXpPenalty: 0,
      grenadeMult: 0,
      beltBlock: 0,
      turn1PingAll: 0,
      turn1Camo: 0,
      turn1AoeDmg: 0,
      turn1AoeStatus: null,
      battleStartHeal: 0,
      bossTurn1Ram: 0,
      statusOutBonus: 0,
      statusInPenalty: 0,
      noRetainBlock: 0,
      retainBlockCap: 0,
      ramOnKill: 0,
      ramOnKillNext: 0,
      healOnKill: 0,
      blockOnKill: 0,
      sandyTurn: 0,
      sandyRam: 0,
      sandyDraw: 0,
      sandyBlock: 0,
      biomonitor: 0,
      secondHeart: 0,
      reflexTuner: 0,
      revulsor: 0,
      selfIce: 0,
      feenX: 0,
      firstHackFree: 0,
      kerenzikov: 0,
      fourthCardBlock: 0,
      lowHpBlock: 0,
      lowHpDraw: 0,
      microgen: 0,
      ramEmergency: 0,
      ramEmergencyFull: 0,
      extraCapacity: 0,
      safehouseBonus: 0,
      meleeStatus: null,
      edgedStatus: null
    };
    if (!st) return out;

    const sources = [];
    if (Array.isArray(st.cyberware)) {
      st.cyberware.forEach(cw => {
        if (!cw) return;
        const full = (cw.mods ? cw : (window.NCS_CYBERWARE && window.NCS_CYBERWARE.get(cw.id || cw.name))) || cw;
        if (full && full.mods) sources.push(full.mods);
      });
    }
    if (Array.isArray(st.tarots)) {
      st.tarots.forEach(tc => {
        if (!tc) return;
        const full = (tc.mods ? tc : (window.NCS_TAROT && window.NCS_TAROT.get(tc.id || tc.name))) || tc;
        if (full && full.mods) sources.push(full.mods);
      });
    }

    for (let i = 0; i < sources.length; i++) {
      const m = sources[i];
      Object.keys(m).forEach(k => {
        const val = m[k];
        if (typeof val === "number") {
          if (k === "sandyTurn") {
            out.sandyTurn = out.sandyTurn ? Math.min(out.sandyTurn, val) : val;
          } else if (k === "hackCrit") {
            out.hackCrit = Math.max(out.hackCrit, val);
          } else {
            out[k] = (out[k] || 0) + val;
          }
        } else if (typeof val === "string" && val) {
          out[k] = val;
        }
      });
    }

    // Cap multiplicative damage reduction safely at 65%
    out.dmgReducePct = Math.min(0.65, Math.max(0, out.dmgReducePct));
    return out;
  }

  // Sync persistent Max HP & Max RAM deltas from Cyberware + Tarot cards
  function syncPassiveVitals(st) {
    if (!st) return;
    const p = aggregatePassives(st);

    const prevHp = st._cwTarotHpBonus || 0;
    const hpDiff = (p.maxHp || 0) - prevHp;
    if (hpDiff !== 0) {
      st.maxHp = Math.max(10, (st.maxHp || 75) + hpDiff);
      if (hpDiff > 0) st.hp = Math.min(st.maxHp, (st.hp || 75) + hpDiff);
      else st.hp = Math.min(st.maxHp, st.hp);
      st._cwTarotHpBonus = p.maxHp || 0;
    }

    const prevRam = st._cwTarotRamBonus || 0;
    const ramDiff = (p.maxRam || 0) - prevRam;
    if (ramDiff !== 0) {
      st.maxRam = Math.max(1, (st.maxRam || 3) + ramDiff);
      if (ramDiff > 0 && st.phase === "BATTLE") st.ram += ramDiff;
      st._cwTarotRamBonus = p.maxRam || 0;
    }
  }

  // Apply status with Machine Immunity (BLEED / CONTAGION) + Tarot The Lovers + Self-ICE
  function applyStatus(unit, statusKey, stacks, isPlayer, hooks) {
    if (!unit || !statusKey) return { applied: false, immune: false };
    const h = hooks || {};
    const st = window.state;
    const passives = aggregatePassives(st);

    if (isStatusImmune(unit, statusKey, isPlayer)) {
      const msg = ">> [IMMUNE] " + unit.name + " (Machine) resists " + statusKey + "!";
      if (h.logMsg) h.logMsg(msg);
      if (h.emitBattleTicker) h.emitBattleTicker("[IMMUNE] " + unit.name.toUpperCase() + " RESISTS " + statusKey, "yellow");
      if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.55 });
      return { applied: false, immune: true };
    }

    // Self-ICE negates first hostile daemon status applied to V per combat
    if (isPlayer && st && passives.selfIce > 0 && !st._selfIceUsed && statusKey !== "GLITCH") {
      st._selfIceUsed = true;
      if (h.logMsg) h.logMsg(">> [SELF-ICE] Firewall blocked incoming " + statusKey + "!");
      if (h.emitBattleTicker) h.emitBattleTicker("[ICE] SELF-ICE BLOCKED " + statusKey + "!", "cyan");
      return { applied: false, blocked: true };
    }

    let finalStacks = Math.max(1, stacks || 1);
    if (!isPlayer && passives.statusOutBonus > 0 && statusKey !== "PING") {
      finalStacks += passives.statusOutBonus;
    } else if (isPlayer && passives.statusInPenalty > 0 && statusKey !== "GLITCH") {
      finalStacks += passives.statusInPenalty;
    }

    const map = isPlayer ? unit.playerStatus : unit.status;
    const tsMap = isPlayer ? unit.playerStatusAt : unit.statusAt;
    const isNew = !map[statusKey];
    map[statusKey] = (map[statusKey] || 0) + finalStacks;
    if (isNew || statusKey === "PING") {
      tsMap[statusKey] = performance.now();
    }

    const meta = window.STATUS_EFFECTS && window.STATUS_EFFECTS[statusKey];
    if (meta && window.SpriteAnim) {
      const uid = isPlayer ? "player-v" : ("enemy-" + unit.id);
      window.SpriteAnim.triggerCast(uid, meta.pattern, {
        duration: statusKey === "PING" ? 900 : 1050,
        cryptic: meta.cryptic
      });
    }
    return { applied: true, stacks: finalStacks, immune: false };
  }

  // Quality-Scaled Bottom-Up Sweep Targeting (ANM-069):
  // Starts at the targeted enemy (bottom/selected) and works UPWARD (startIdx -> 0).
  // Example (3 enemies [0=top, 1=mid, 2=bot]): targeting middle (1) hits ONLY 1 and 0 (never 2 below).
  function resolveSweepTargets(enemies, primaryIdx, quality) {
    if (!Array.isArray(enemies) || !enemies.length) return [];
    const maxTargets = (window.NCS_CATALOG && window.NCS_CATALOG.getSweepTargetCount)
      ? window.NCS_CATALOG.getSweepTargetCount(quality)
      : (quality === "Iconic" ? 99 : (quality === "Epic" ? 4 : (quality === "Rare" ? 3 : (quality === "Uncommon" ? 2 : 1))));

    const startIdx = (enemies[primaryIdx] && enemies[primaryIdx].hp > 0)
      ? primaryIdx
      : enemies.findIndex(e => e && e.hp > 0);
    if (startIdx === -1) return [];

    const chosen = [enemies[startIdx]];
    if (maxTargets <= 1) return chosen;

    // Sweep strictly upward from startIdx toward index 0
    for (let idx = startIdx - 1; idx >= 0 && chosen.length < maxTargets; idx--) {
      if (enemies[idx] && enemies[idx].hp > 0) {
        chosen.push(enemies[idx]);
      }
    }
    return chosen;
  }

  // Shotgun & Grenade Blast Targeting:
  // Hits the targeted enemy plus 1 unit immediately above (idx - 1) and 1 unit immediately below (idx + 1).
  function resolveAdjacentTargets(enemies, primaryIdx) {
    if (!Array.isArray(enemies) || !enemies.length) return [];
    const startIdx = (enemies[primaryIdx] && enemies[primaryIdx].hp > 0)
      ? primaryIdx
      : enemies.findIndex(e => e && e.hp > 0);
    if (startIdx === -1) return [];

    const chosen = [enemies[startIdx]];
    const above = startIdx - 1;
    const below = startIdx + 1;
    if (above >= 0 && enemies[above] && enemies[above].hp > 0) chosen.push(enemies[above]);
    if (below < enemies.length && enemies[below] && enemies[below].hp > 0) chosen.push(enemies[below]);
    return chosen;
  }

  // Quality-Scaled Shock 35% Chain Arc (Raven Microcyber +25%, Engineer R40 50%, Chain Lightning 100%)
  function tryShockChainArc(st, primaryEnemy, baseDmg, baseStacks, quality, forceArc, hooks) {
    if (!st || !st.enemies) return;
    const h = hooks || {};
    const scaling = (window.NCS_CATALOG && window.NCS_CATALOG.SHOCK_ARC_SCALING) || {
      Common:   { dmgMult: 0.00, stackMode: "one"  },
      Uncommon: { dmgMult: 0.35, stackMode: "one"  },
      Rare:     { dmgMult: 0.65, stackMode: "half" },
      Epic:     { dmgMult: 0.85, stackMode: "full" },
      Iconic:   { dmgMult: 1.00, stackMode: "full" }
    };
    const qKey = scaling[quality] ? quality : "Common";
    const rule = scaling[qKey];
    const others = st.enemies.filter(other => other && other !== primaryEnemy && other.hp > 0);
    if (!others.length) return;

    const passives = aggregatePassives(st);
    let arcChance = 0.35 + (passives.shockArcBonus || 0);
    if (window.Progression) {
      if (window.Progression.getPerkRank(st, "tech_chain_light")) arcChance = 1.0;
      else if (window.Progression.getSkillRank(st, "engineer") >= 40) arcChance = Math.max(arcChance, 0.50);
    }
    const engBurn = window.Progression && window.Progression.getSkillRank(st, "engineer") >= 55;

    let hop = 0;
    others.forEach(other => {
      if (!forceArc && Math.random() >= arcChance) return;
      hop++;
      let arcDmg = rule.dmgMult > 0 ? Math.max(1, Math.round((baseDmg || 0) * rule.dmgMult)) : 0;
      if (arcDmg > 0 && (other.augmented || isMechanicalUnit(other))) arcDmg = Math.round(arcDmg * 1.5);
      const arcStacks = rule.stackMode === "full"
        ? Math.max(1, baseStacks || 1)
        : (rule.stackMode === "half" ? Math.max(1, Math.ceil((baseStacks || 1) * 0.5)) : 1);

      if (arcDmg > 0 && h.hitEnemy) h.hitEnemy(other, arcDmg);
      applyStatus(other, "SHOCK", arcStacks, false, h);
      if (engBurn) applyStatus(other, "BURN", 1, false, h);

      if (window.ActionOverlays) {
        window.ActionOverlays.trigger("enemy-" + other.id, "shock", { duration: 500 });
      }
      if (window.GameAudio) {
        window.GameAudio.playEvent("hack_shock_arc", { chainHop: hop, delaySec: hop * 0.085 });
      }
      const arcLine = "[⚡⚡] SHOCK ARC (" + qKey.toUpperCase() + ") -> " + other.name + " (+" + arcStacks + " SHOCK" + (arcDmg > 0 ? ", -" + arcDmg + " DMG" : "") + ")";
      if (h.logMsg) h.logMsg(arcLine);
      if (h.emitBattleTicker) h.emitBattleTicker(arcLine, "cyan");
    });
  }

  // Apply Cyberware & Relic mitigation/retaliation when an enemy damages V
  function onEnemyHitPlayer(st, enemy, hpLost, hooks) {
    if (!st || !hpLost || hpLost <= 0) return;
    const h = hooks || {};
    const p = aggregatePassives(st);

    if (p.thorns > 0 && enemy && enemy.hp > 0 && h.hitEnemy) {
      h.hitEnemy(enemy, p.thorns);
      if (h.logMsg) h.logMsg(">> [THORNS] Reflected " + p.thorns + " DMG -> " + enemy.name);
    }

    if (p.shockNAwe > 0 && Math.random() < 0.35 && h.hitEnemy) {
      (st.enemies || []).forEach(other => {
        if (other && other.hp > 0) {
          h.hitEnemy(other, p.shockNAwe);
          applyStatus(other, "SHOCK", 1, false, h);
        }
      });
      if (h.logMsg) h.logMsg(">> [SHOCK-N-AWE] EMP discharge: " + p.shockNAwe + " AoE Shock!");
      if (window.GameAudio) window.GameAudio.playEvent("item_emp", { gainScale: 0.7 });
    }

    // Reflex Tuner / Revulsor low-HP emergency save
    if (st.hp > 0 && st.hp < Math.ceil(st.maxHp * 0.30)) {
      if (p.revulsor > 0 && !st._revulsorUsed) {
        st._revulsorUsed = true;
        st.block += 16;
        st.ram += 2;
        if (h.logMsg) h.logMsg(">> [REVULSOR] Emergency time-dilation: +16 BLK & +2 RAM!");
      } else if (p.reflexTuner > 0 && !st._reflexTunerUsed) {
        st._reflexTunerUsed = true;
        st.block += 10;
        st.ram += 1;
        if (h.logMsg) h.logMsg(">> [REFLEX TUNER] Emergency surge: +10 BLK & +1 RAM!");
      }
    }
  }

  // Check emergency RAM refills (Camillo RAM Manager / RAM Reallocator)
  function checkEmergencyRam(st, hooks) {
    if (!st || st.ram > 0) return;
    const h = hooks || {};
    const p = aggregatePassives(st);
    if (p.ramEmergencyFull > 0 && !st._ramReallocUsed) {
      st._ramReallocUsed = true;
      st.ram = st.maxRam;
      if (h.logMsg) h.logMsg(">> [RAM REALLOCATOR] Depletion override: RAM refilled to " + st.ram + "!");
    } else if (p.ramEmergency > 0 && !st._camilloUsed) {
      st._camilloUsed = true;
      st.ram += p.ramEmergency;
      if (h.logMsg) h.logMsg(">> [CAMILLO RAM MANAGER] Reserve dump: +" + p.ramEmergency + " RAM!");
    }
  }

  return {
    isMechanicalUnit,
    isStatusImmune,
    aggregatePassives,
    syncPassiveVitals,
    applyStatus,
    resolveSweepTargets,
    resolveAdjacentTargets,
    tryShockChainArc,
    onEnemyHitPlayer,
    checkEmergencyRam
  };
})();
