// ============================================================================
// NIGHT CITY SLAY // ENEMY SPAWNER & WEIGHTED ACTION AI (src/enemy_ai.js)
// Implements CP - MDS Enemies!L2, Combat Difficulty & Squad Size Scaling:
// - Uses exact stats from data/enemies_roster.js (ENEMY_HP_MULT=1.0, ENEMY_DMG_MULT=1.0 — single source of truth)
// - Act 1 Squad Ramp: Stages 1-2 spawn 1-2 enemies; Stage 3+ spawn 2-3 enemies;
//   Act 1 Elites spawn Elite + 1 escort; Act 1 Bosses spawn Boss + 1-2 escorts
// - Act 2-3 Squad Scaling: Regular battles spawn 2-3 enemies; Bosses spawn 1 Boss + 3 Regulars
// - Per-encounter HP & Armor roll variance around base stats
// - Weighted roguelike action roll pools (Attack, Defend, Heal, Buff, Daemon)
// - Enemy Defense/Heal/Buff/Status-Cast execution with ANM-068 & Audio Spec §5
// - Quick Hack intent disruption (Memory Wipe, Request Backup, Sonic Shock)
// Depends on: data/enemies_roster.js (window.NCS_ENEMIES)
// ============================================================================
window.EnemyAI = (() => {
  const DAMAGE_WEATHER_STYLES = ["grunge", "wear", "rust"];
  const ENEMY_HP_MULT = 1.0;  // Single source of truth: data/enemies_roster.js (no double-stacking)
  const ENEMY_DMG_MULT = 1.0; // Single source of truth: data/enemies_roster.js (no hidden x1.35ATK)

  function randInt(lo, hi) {
    const a = Math.min(lo, hi);
    const b = Math.max(lo, hi);
    return a + Math.floor(Math.random() * (b - a + 1));
  }

  function rollWeather() {
    return {
      style: DAMAGE_WEATHER_STYLES[Math.floor(Math.random() * DAMAGE_WEATHER_STYLES.length)],
      seed: Math.floor(Math.random() * 900) + 17
    };
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function buildFallbackTemplate(name, faction, tier) {
    const isBoss = tier === "BOSS";
    const isEl = tier === "ELITE";
    return {
      id: String(name || "hostile").toLowerCase().replace(/[^a-z0-9]+/g, "_"),
      name: name || (faction + " Unit"),
      faction: faction || "Scavengers",
      tier: tier || "NORM",
      act: 1,
      augmented: isBoss || isEl,
      hpBase: isBoss ? 140 : (isEl ? 90 : 38),
      hpMin: isBoss ? 122 : (isEl ? 78 : 32),
      hpMax: isBoss ? 158 : (isEl ? 102 : 44),
      armorBase: isBoss ? 22 : (isEl ? 12 : 4),
      armorMin: isBoss ? 16 : (isEl ? 8 : 2),
      armorMax: isBoss ? 28 : (isEl ? 16 : 6),
      xp: isBoss ? 180 : (isEl ? 110 : 38),
      eddies: isBoss ? 140 : (isEl ? 85 : 20),
      actions: [
        { weight: 50, name: "Strike", kind: "ATTACK", dmgMin: isBoss ? 12 : (isEl ? 8 : 5), dmgMax: isBoss ? 17 : (isEl ? 12 : 9), hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Burst Fire", kind: "ATTACK", dmgMin: isBoss ? 5 : (isEl ? 4 : 3), dmgMax: isBoss ? 8 : (isEl ? 6 : 5), hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 25, name: "Tactical Cover", kind: "DEFEND", armorMin: isBoss ? 14 : (isEl ? 9 : 5), armorMax: isBoss ? 22 : (isEl ? 14 : 9), sfxEvent: "enemy_armor_up" }
      ]
    };
  }

  function instantiateEnemy(template, slotIdx, battleIdx, portraitIdx, scaleOpts) {
    const tpl = template || buildFallbackTemplate("Hostile #" + (slotIdx + 1), "Scavengers", "NORM");
    const sc = scaleOpts || {};
    const hpMult = ENEMY_HP_MULT * (sc.hpMult || 1.0);
    const dmgMult = Number((ENEMY_DMG_MULT * (sc.dmgMult || 1.0)).toFixed(2));
    const armorMult = 1 + Math.max(0, hpMult - 1) * 0.5;
    const rawHp = randInt(tpl.hpMin != null ? tpl.hpMin : tpl.hpBase, tpl.hpMax != null ? tpl.hpMax : tpl.hpBase);
    const hp = Math.max(1, Math.round(rawHp * hpMult));
    const rawArmor = randInt(tpl.armorMin != null ? tpl.armorMin : tpl.armorBase, tpl.armorMax != null ? tpl.armorMax : tpl.armorBase);
    const armor = Math.max(0, Math.round(rawArmor * armorMult));
    const ew = rollWeather();
    const id = "b" + battleIdx + "_" + slotIdx;

    if (window.SpriteAnim) window.SpriteAnim.clearUnit("enemy-" + id);

    const unit = {
      id: id,
      templateId: tpl.id,
      name: tpl.name,
      faction: tpl.faction,
      tier: tpl.tier,
      augmented: !!tpl.augmented,
      isMachine: !!tpl.isMachine,
      portraitAsset: tpl.portraitAsset || null,
      spriteVariant: slotIdx,
      portraitVariant: portraitIdx,
      hp: hp,
      maxHp: hp,
      armor: armor,
      xpReward: tpl.xp || 35,
      eddiesReward: tpl.eddies || 20,
      bonusDmg: 0,
      dmgMult: dmgMult,
      counterDmg: 0,
      buffSilenced: false,
      actions: Array.isArray(tpl.actions) && tpl.actions.length ? tpl.actions : buildFallbackTemplate(tpl.name, tpl.faction, tpl.tier).actions,
      lastActionName: null,
      repeatUtilityCount: 0,
      intent: null,
      intentKind: "ATTACK",
      intentDmg: 0,
      intentDetail: "",
      weatheringStyle: ew.style,
      weatheringSeed: ew.seed,
      status: {},
      statusAt: {}
    };

    rollNextIntent(unit);
    return unit;
  }

  function spawnEncounter(quest, battleIdx, battleTotal) {
    const roster = window.NCS_ENEMIES;
    const q = quest || { faction: "Scavengers", district: "Watson" };
    const isFinal = battleIdx >= battleTotal;
    const isElite = (!isFinal && q.elite && (battleIdx % 3 === 0)) || (isFinal && !q.boss && !!q.elite);
    const isBoss = isFinal && !!q.boss;
    const pOrder = shuffleArr([0, 1, 2, 3]);

    const poolAct = (q && q.act) ? q.act : ((window.state && window.state.act) ? window.state.act : 1);
    const normPoolPrimary = roster ? roster.getPoolByFactionAndTier(q.faction, "NORM", poolAct) : [];
    const normPoolSecondary = (roster && q.secondaryFaction)
      ? roster.getPoolByFactionAndTier(q.secondaryFaction, "NORM", poolAct)
      : normPoolPrimary;

    const templates = [];

    // Slot 0: Boss, Elite, or Primary Normal
    if (isBoss) {
      const bossTpl = (roster && roster.getByName(q.boss)) || buildFallbackTemplate(q.boss, q.faction, "BOSS");
      templates.push(bossTpl);
    } else if (isElite) {
      const elTpl = (roster && roster.getByName(q.elite)) || buildFallbackTemplate(q.elite, q.faction, "ELITE");
      templates.push(elTpl);
    } else {
      const pick0 = normPoolPrimary.length
        ? normPoolPrimary[Math.floor(Math.random() * normPoolPrimary.length)]
        : buildFallbackTemplate(q.faction + " #1", q.faction, "NORM");
      templates.push(pick0);
    }

    // Squad Size Scaling (Act 1 smooth ramp vs. Act 2-3 full intensity):
    // - Act 1: Stages 1-2 spawn 1-2 regulars; Stage 3+ spawn 2-3 regulars;
    //          Elites spawn Elite + 1 escort; Bosses spawn Boss + 1-2 escorts
    // - Act 2-3: Regulars spawn 2-3; Elites spawn Elite + 1-2; Bosses ALWAYS spawn 1 Boss + 3 Regulars
    const actNum = (q && q.act) ? q.act : ((window.state && window.state.act) ? window.state.act : 1);
    const diffScale = (typeof window.getDifficultyScaling === "function" && window.state)
      ? window.getDifficultyScaling(window.state)
      : { hpMult: 1.0, dmgMult: 1.0, depth: 0, heat: 0, tacticalRamp: false };
    const preferPrimaryEscorts = !!(isBoss && q.secondaryFaction === "Unaffiliated" && normPoolPrimary.length);
    const supportPool = (preferPrimaryEscorts || !normPoolSecondary.length) ? normPoolPrimary : normPoolSecondary;
    let extraCount;
    if (actNum <= 1) {
      if (isBoss) {
        extraCount = (diffScale.tacticalRamp || Math.random() < 0.5) ? 2 : 1; // Boss + 1-2 escorts (2 escorts once ramped)
      } else if (isElite) {
        extraCount = (diffScale.heat >= 3 && Math.random() < 0.5) ? 2 : 1; // Elite + 1 escort (up to 2 at 3★+ Heat)
      } else if (battleIdx <= 2) {
        // Early Act 1 (0-1 cleared gigs): 1-2 enemies; Mid-Act (2+ cleared or 2★+ Heat): 2-3 enemies
        extraCount = diffScale.tacticalRamp
          ? (Math.random() < 0.45 ? 2 : 1)
          : (Math.random() < 0.55 ? 1 : 0);
      } else {
        extraCount = Math.random() < (diffScale.tacticalRamp ? 0.65 : 0.45) ? 2 : 1; // Stage 3+: 2-3 regular enemies
      }
    } else if (actNum >= 3) {
      extraCount = isBoss
        ? (q.finalCampaignBoss ? 3 : 2)
        : (isElite ? 2 : (Math.random() < 0.60 ? 2 : 1));
    } else {
      extraCount = isBoss
        ? 3
        : (isElite ? (Math.random() < 0.5 ? 2 : 1) : (Math.random() < 0.55 ? 2 : 1));
    }

    // Tactical Support Pool (Netrunners / Armored units) for escalated mid-Act squads
    const tacticalSupport = supportPool.filter(u =>
      u && (/netrunner|codefreak|adept|drone|robot|turret|heavy|berserker/i.test(u.name || "") || (u.armorBase || 0) >= 8)
    );

    for (let s = 0; s < extraCount; s++) {
      let pick = null;
      // Once 2+ gigs cleared or 2★+ Heat, guarantee a tactical support/armored unit in the 2nd slot when available
      if (s === 0 && diffScale.tacticalRamp && !isBoss && !isElite && tacticalSupport.length) {
        const diffTac = tacticalSupport.filter(u => u.id !== templates[0].id);
        const tPool = diffTac.length ? diffTac : tacticalSupport;
        pick = tPool[Math.floor(Math.random() * tPool.length)];
      }
      if (!pick) {
        pick = supportPool.length
          ? supportPool[Math.floor(Math.random() * supportPool.length)]
          : buildFallbackTemplate(q.faction + " #" + (s + 2), q.faction, "NORM");
      }

      if (s === 0 && !isBoss && !isElite && supportPool.length > 1 && pick.id === templates[0].id) {
        const alt = supportPool.filter(u => u.id !== templates[0].id);
        if (alt.length) pick = alt[Math.floor(Math.random() * alt.length)];
      }
      templates.push(pick);
    }

    const enemies = templates.map((tpl, idx) => instantiateEnemy(tpl, idx, battleIdx, pOrder[idx % pOrder.length], diffScale));

    // Ensure duplicate unit names get distinct "#1", "#2", "#3" labels
    const nameCounts = {};
    enemies.forEach(e => { nameCounts[e.name] = (nameCounts[e.name] || 0) + 1; });
    const seen = {};
    enemies.forEach(e => {
      if (nameCounts[e.name] > 1) {
        seen[e.name] = (seen[e.name] || 0) + 1;
        e.name = e.name + " #" + seen[e.name];
      }
    });
    return enemies;
  }

  function pickWeightedAction(enemy) {
    let pool = enemy.actions || [];
    if (!pool.length) return { weight: 100, name: "Strike", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" };

    // Avoid Healing when already near full HP (>88%)
    if (enemy.hp >= Math.floor(enemy.maxHp * 0.88)) {
      const nonHeal = pool.filter(a => a.kind !== "HEAL");
      if (nonHeal.length) pool = nonHeal;
    }

    // Prevent repeating the exact same utility move 2+ turns in a row
    if (enemy.repeatUtilityCount >= 1 && enemy.lastActionName) {
      const nonRepeat = pool.filter(a => !(a.name === enemy.lastActionName && a.kind !== "ATTACK"));
      if (nonRepeat.length) pool = nonRepeat;
    }

    const totalWeight = pool.reduce((sum, a) => sum + (a.weight || 10), 0);
    let r = Math.random() * totalWeight;
    for (let i = 0; i < pool.length; i++) {
      r -= (pool[i].weight || 10);
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function formatIntentDetail(intent) {
    if (!intent || intent.kind === "CANCELLED") {
      return "[DISRUPTED] ACTION CANCELLED";
    }
    const parts = [];
    if (intent.totalDmg > 0) {
      if (intent.hits > 1) parts.push(intent.hits + "x" + intent.dmgPerHit + " (" + intent.totalDmg + " DMG" + (intent.piercing ? " PIERCE" : "") + ")");
      else parts.push(intent.totalDmg + " DMG" + (intent.piercing ? " PIERCE" : ""));
    }
    if (intent.status) parts.push("+" + (intent.statusStacks || 1) + " " + intent.status);
    if (intent.armorGain > 0) parts.push("+" + intent.armorGain + " ARM");
    if (intent.healAmt > 0) parts.push("+" + intent.healAmt + " HP");
    if (intent.buffDmg > 0) parts.push("+" + intent.buffDmg + " ATK");
    if (intent.buffDmgPct > 0) parts.push("+" + Math.round(intent.buffDmgPct * 100) + "% ATK");
    if (intent.stripArmor > 0) parts.push("-" + intent.stripArmor + " BLK");
    if (intent.discardCard > 0) parts.push("DISCARD " + intent.discardCard);
    if (intent.stealEddies > 0) parts.push("STEAL E$");

    const tagMap = {
      ATTACK: "[ATK]",
      DEFEND: "[DEF]",
      HEAL:   "[HEAL]",
      BUFF:   "[BUFF]",
      DAEMON: "[HACK]"
    };
    const tag = tagMap[intent.kind] || "[ACT]";
    return tag + " " + intent.name + " -> " + (parts.length ? parts.join(", ") : "READY");
  }

  function rollNextIntent(enemy) {
    if (!enemy || enemy.hp <= 0) return null;
    const act = pickWeightedAction(enemy);
    const hits = act.hits || (act.dmgMin != null ? 1 : 0);
    let dmgPerHit = 0;
    if (act.dmgMin != null && hits > 0) {
      const baseRoll = randInt(act.dmgMin, act.dmgMax != null ? act.dmgMax : act.dmgMin);
      dmgPerHit = Math.max(1, Math.round((baseRoll + (enemy.bonusDmg || 0)) * (enemy.dmgMult || 1)));
    }
    const totalDmg = dmgPerHit * hits;
    const armorGain = act.armorMin != null ? randInt(act.armorMin, act.armorMax != null ? act.armorMax : act.armorMin) : 0;
    const healAmt = act.healMin != null ? randInt(act.healMin, act.healMax != null ? act.healMax : act.healMin) : 0;
    const buffDmg = act.buffDmgMin != null ? randInt(act.buffDmgMin, act.buffDmgMax != null ? act.buffDmgMax : act.buffDmgMin) : 0;
    const stealEddies = act.stealEddiesMin != null ? randInt(act.stealEddiesMin, act.stealEddiesMax != null ? act.stealEddiesMax : act.stealEddiesMin) : 0;

    const intent = {
      name: act.name,
      kind: act.kind || "ATTACK",
      hits: hits,
      dmgPerHit: dmgPerHit,
      totalDmg: totalDmg,
      piercing: !!act.piercing,
      armorGain: armorGain,
      healAmt: healAmt,
      buffDmg: buffDmg,
      buffDmgPct: act.buffDmgPct || 0,
      counter: act.counter || 0,
      status: act.status || null,
      statusStacks: act.statusStacks || 1,
      stripArmor: act.stripArmor || 0,
      discardCard: act.discardCard || 0,
      stealEddies: stealEddies,
      actionFx: act.actionFx || "bullet",
      sfxEvent: act.sfxEvent || "enemy_attack"
    };

    if (enemy.lastActionName === act.name && act.kind !== "ATTACK") enemy.repeatUtilityCount++;
    else enemy.repeatUtilityCount = 0;
    enemy.lastActionName = act.name;

    enemy.intent = intent;
    enemy.intentKind = intent.kind;
    enemy.intentDmg = intent.totalDmg;
    enemy.intentDetail = formatIntentDetail(intent);
    return intent;
  }

  function cancelIntent(enemy, reasonLabel) {
    if (!enemy || enemy.hp <= 0) return;
    enemy.intent = { name: reasonLabel || "Disrupted", kind: "CANCELLED", totalDmg: 0, hits: 0, dmgPerHit: 0 };
    enemy.intentKind = "CANCELLED";
    enemy.intentDmg = 0;
    enemy.intentDetail = "[DISRUPTED] " + (reasonLabel || "ACTION CANCELLED");
  }

  function silenceBuffs(enemy) {
    if (!enemy || enemy.hp <= 0) return;
    enemy.buffSilenced = true;
    if (enemy.intent && (enemy.intent.kind === "BUFF" || enemy.intent.kind === "HEAL")) {
      cancelIntent(enemy, "SONIC SILENCED");
    }
  }

  function getEffectiveEnemyDmg(enemy, st) {
    if (!enemy || enemy.hp <= 0 || !enemy.intent || enemy.intent.kind === "CANCELLED") return 0;
    let d = enemy.intent.totalDmg || 0;
    if (d <= 0) return 0;
    if (enemy.status && enemy.status.BLIND) d = Math.floor(d * 0.5);
    if (st && st.combatBuffs && st.combatBuffs.dodgeHalf) d = Math.floor(d * 0.5);
    return d;
  }

  function getIncomingThreat(st) {
    if (!st || st.phase !== "BATTLE" || !Array.isArray(st.enemies)) return 0;
    let blockable = 0;
    let piercing = 0;
    st.enemies.forEach(e => {
      if (!e || e.hp <= 0) return;
      const d = getEffectiveEnemyDmg(e, st);
      if (d <= 0) return;
      if (e.intent && e.intent.piercing) piercing += d;
      else blockable += d;
    });
    return Math.max(0, blockable - (st.block || 0)) + piercing;
  }

  function executeEnemyAction(enemy, st, hooks) {
    const h = hooks || {};
    const log = h.logMsg || window.logMsg || function () {};
    const intent = enemy.intent;
    const eUid = "enemy-" + enemy.id;
    let hpDamageDealt = 0;
    let lastActionFx = null;

    if (!intent || intent.kind === "CANCELLED") {
      log("<< " + enemy.name + " action disrupted — skips turn.");
      rollNextIntent(enemy);
      return { hpDamageDealt: 0, actionFx: null };
    }

    // Clear per-turn counter before applying new stance
    enemy.counterDmg = 0;

    // 1. Enemy Armor / Defense Gain (ANM-068 + sfx_enemy_armor_up)
    if (intent.armorGain > 0) {
      enemy.armor += intent.armorGain;
      if (intent.counter) enemy.counterDmg = intent.counter;
      if (window.SpriteAnim) window.SpriteAnim.triggerCast(eUid, "enemy_armor", { duration: 800, cryptic: false });
      if (window.fireVfx && intent.kind === "DEFEND") window.fireVfx("enemy-vfx", "enemy-box", "enemyArmor", false);
      if (window.GameAudio && intent.kind === "DEFEND") window.GameAudio.playEvent("enemy_armor_up");
      log("<< [DEF] " + enemy.name + " uses " + intent.name + " (+" + intent.armorGain + " ARM" + (intent.counter ? ", Counter " + intent.counter : "") + ")");
    }

    // 2. Enemy Self-Heal / Repair (ANM-068 + sfx_enemy_heal)
    if (intent.healAmt > 0 && !enemy.buffSilenced) {
      const before = enemy.hp;
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.healAmt);
      const healed = enemy.hp - before;
      if (window.SpriteAnim) window.SpriteAnim.triggerCast(eUid, "enemy_heal", { duration: 850, cryptic: false });
      if (window.fireVfx && intent.kind === "HEAL") window.fireVfx("enemy-vfx", "enemy-box", "enemyHeal", false);
      if (window.GameAudio && intent.kind === "HEAL") window.GameAudio.playEvent("enemy_heal");
      log("<< [HEAL] " + enemy.name + " uses " + intent.name + " (+" + healed + " HP)");
    }

    // 3. Enemy Damage / Enrage Buff (ANM-068 + sfx_enemy_buff)
    if ((intent.buffDmg > 0 || intent.buffDmgPct > 0) && !enemy.buffSilenced) {
      if (intent.buffDmg > 0) enemy.bonusDmg = (enemy.bonusDmg || 0) + intent.buffDmg;
      if (intent.buffDmgPct > 0) enemy.dmgMult = Number(((enemy.dmgMult || 1) + intent.buffDmgPct).toFixed(2));
      if (window.SpriteAnim) window.SpriteAnim.triggerCast(eUid, "enemy_buff", { duration: 850, cryptic: false });
      if (window.fireVfx && intent.kind === "BUFF") window.fireVfx("enemy-vfx", "enemy-box", "enemyBuff", false);
      if (window.GameAudio && intent.kind === "BUFF") window.GameAudio.playEvent(intent.sfxEvent || "enemy_buff");
      const bText = intent.buffDmg > 0 ? ("+" + intent.buffDmg + " ATK") : ("+" + Math.round(intent.buffDmgPct * 100) + "% ATK");
      log("<< [BUFF] " + enemy.name + " uses " + intent.name + " (" + bText + ")");
    }

    // 4. Enemy Daemon Utility (Strip Block / Force Discard / Cast Telegraph)
    if (intent.kind === "DAEMON") {
      if (window.SpriteAnim) window.SpriteAnim.triggerCast(eUid, "enemy_daemon", { duration: 850, cryptic: true });
      if (window.fireVfx && intent.totalDmg <= 0) window.fireVfx("enemy-vfx", "enemy-box", "enemyDaemon", false);
      if (window.GameAudio) window.GameAudio.playEvent(intent.sfxEvent || "enemy_daemon_cast");
      if (intent.stripArmor > 0 && st.block > 0) {
        const lost = Math.min(st.block, intent.stripArmor);
        st.block -= lost;
        log("<< [HACK] " + enemy.name + " strips -" + lost + " BLK!");
      }
      if (intent.discardCard > 0 && st.combatBuffs) {
        st.combatBuffs.nextTurnDrawPenalty = (st.combatBuffs.nextTurnDrawPenalty || 0) + intent.discardCard;
        log("<< [HACK] " + enemy.name + " Memory Wipe: -" + intent.discardCard + " Draw next turn!");
      }
    }

    // 5. Direct Damage Execution (ATTACK or Damaging DAEMON)
    if (intent.totalDmg > 0) {
      let dmg = getEffectiveEnemyDmg(enemy, st);
      if (enemy.status && enemy.status.BLIND) {
        log("[X_X] SYSTEM_ERR: " + enemy.name + " optics offline (-50% DMG)");
      }
      let absorbed = 0;
      if (!intent.piercing && st.block > 0) {
        absorbed = Math.min(st.block, dmg);
        st.block -= absorbed;
        dmg -= absorbed;
      }
      hpDamageDealt = dmg;
      st.hp = Math.max(0, st.hp - dmg);
      lastActionFx = intent.actionFx || "bullet";

      if (window.GameAudio && intent.kind === "ATTACK") {
        window.GameAudio.playEvent(intent.sfxEvent || "enemy_attack");
      }

      if (intent.stealEddies > 0 && st.eddies > 0) {
        const stolen = Math.min(st.eddies, intent.stealEddies);
        st.eddies -= stolen;
        log("<< " + enemy.name + " " + intent.name + ": -" + dmg + " HP (stole E$" + stolen + ")");
      } else {
        log("<< " + enemy.name + " " + intent.name + ": -" + dmg + " HP" + (absorbed > 0 ? " (" + absorbed + " BLK)" : ""));
      }

      if (intent.status && h.applyStatusToUnit) {
        h.applyStatusToUnit(st, intent.status, intent.statusStacks || 1, true);
        log("<< " + enemy.name + " inflicted +" + (intent.statusStacks || 1) + " " + intent.status + " on V!");
      }

      // Enemy BLEED ticks when executing an Attack action (Status Effects & Attacks!D5)
      if (enemy.status && enemy.status.BLEED && h.hitEnemy) {
        h.hitEnemy(enemy, 3);
        log("[///] BLEED TRIGGER: " + enemy.name + " -3 HP on attack");
        enemy.status.BLEED--;
        if (enemy.status.BLEED <= 0) delete enemy.status.BLEED;
      }
    }

    // Decay single-turn CC flags and silence
    enemy.buffSilenced = false;
    if (enemy.status && enemy.status.BLIND) {
      enemy.status.BLIND--;
      if (enemy.status.BLIND <= 0) delete enemy.status.BLIND;
    }
    if (enemy.status && enemy.status.MALFUNCTION) {
      enemy.status.MALFUNCTION--;
      if (enemy.status.MALFUNCTION <= 0) delete enemy.status.MALFUNCTION;
    }

    // Roll next turn's intent if still standing
    if (enemy.hp > 0) {
      rollNextIntent(enemy);
    }

    return { hpDamageDealt: hpDamageDealt, actionFx: lastActionFx };
  }

  return {
    spawnEncounter,
    rollNextIntent,
    cancelIntent,
    silenceBuffs,
    getEffectiveEnemyDmg,
    getIncomingThreat,
    executeEnemyAction
  };
})();
