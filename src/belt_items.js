// ============================================================================
// NIGHT CITY SLAY // BELT CONSUMABLES RUNTIME ENGINE (src/belt_items.js)
// Resolves CP - MDS Items!J8 ([OPEN - RUNTIME GAP]) with full execution,
// primary effects, tradeoffs, combat-only expiry, ANM-049 VFX, and SFX hooks.
// Pure logic module — item definitions stay in data/game_catalog.js.
// ============================================================================
window.BeltItems = (() => {
  function getCatalogItem(nameOrId) {
    if (!window.NCS_CATALOG || !window.NCS_CATALOG.getBeltItem) return null;
    return window.NCS_CATALOG.getBeltItem(nameOrId);
  }

  function createEmptyCombatBuffs() {
    return {
      tempBonusDmg: 0,
      tempCritBonus: 0,
      turnHackDiscount: 0,
      nextHackDiscount: 0,
      turnAllCardDiscount: 0,
      nextHackZeroCost: false,
      nextHackDmgMult: 0,
      nextHackExtraStrip: 0,
      noBeltBlockTurn: false,
      nextTurnRamBonus: 0,
      ramPerTurn: 0,
      ramPerTurnTurns: 0,
      nextTurnDrawPenalty: 0,
      pendingEndTurnDiscard: 0,
      dodgeHalf: false,
      retainBlock: false,
      regenPerTurn: 0,
      regenTurns: 0,
      combatMaxHpBonus: 0,
      combatMaxRamBonus: 0,
      pendingSelfBurnDmg: 0,
      pendingSelfStatus: []
    };
  }

  function ensureCombatBuffs(st) {
    if (!st) return createEmptyCombatBuffs();
    if (!st.combatBuffs) st.combatBuffs = createEmptyCombatBuffs();
    return st.combatBuffs;
  }

  function addToBelt(st, itemName, logFn) {
    if (!st || !Array.isArray(st.belt) || !itemName) return -1;
    const item = getCatalogItem(itemName);
    const label = item ? item.name : itemName;
    const slot = st.belt.findIndex(x => x === null || x === undefined);
    if (slot === -1) {
      if (logFn) logFn(">> BELT FULL (" + st.belt.length + "/" + st.belt.length + ") — Could not stash " + label + ".");
      return -1;
    }
    st.belt[slot] = label;
    if (logFn) logFn(">> BELT STASH [SLOT " + (slot + 1) + "]: " + label);
    return slot;
  }

  function canUseSlot(st, slotIdx) {
    if (!st || !Array.isArray(st.belt)) {
      return { ok: false, reason: "No active run.", item: null, ramCost: 0 };
    }
    const raw = st.belt[slotIdx];
    if (!raw) {
      return { ok: false, reason: "Empty belt slot.", item: null, ramCost: 0 };
    }
    const item = getCatalogItem(raw);
    if (!item) {
      return { ok: false, reason: "Unknown item: " + raw, item: null, ramCost: 0 };
    }
    if (st.phase === "SPLASH" || st.phase === "TITLE" || st.phase === "FLATLINE" || st.phase === "ACT_DONE") {
      return { ok: false, reason: "Unavailable in current phase.", item: item, ramCost: 0 };
    }
    const inCombat = st.phase === "BATTLE";
    if (item.inCombatOnly && !inCombat) {
      return { ok: false, reason: "Usable during combat only.", item: item, ramCost: 0 };
    }
    const ramCost = inCombat ? (item.ramCost || 0) : 0;
    if (inCombat && ramCost > st.ram) {
      return { ok: false, reason: "Need " + ramCost + " RAM.", item: item, ramCost: ramCost };
    }
    if (inCombat && item.effect && (item.effect.aoeDmg || item.effect.aoeStatusAll) && (!st.enemies || !st.enemies.some(e => e.hp > 0))) {
      return { ok: false, reason: "No living hostiles.", item: item, ramCost: ramCost };
    }
    return { ok: true, reason: "", item: item, ramCost: ramCost };
  }

  function useSlot(st, slotIdx, hooks) {
    const h = hooks || {};
    const log = h.logMsg || window.logMsg || function () {};
    const check = canUseSlot(st, slotIdx);
    if (!check.ok) {
      if (check.item) log(">> [BELT] " + check.item.name + ": " + check.reason);
      return false;
    }

    const item = check.item;
    const fx = item.effect || {};
    const buffs = ensureCombatBuffs(st);
    const inCombat = st.phase === "BATTLE";

    if (inCombat && check.ramCost > 0) {
      st.ram -= check.ramCost;
    }

    // Consume the belt slot
    st.belt[slotIdx] = null;

    // Trigger SFX (Audio Spec §5)
    if (window.GameAudio && item.sfxEvent) {
      window.GameAudio.playEvent(item.sfxEvent);
    }

    // Trigger ANM-049 Belt Item Activation FX on V Avatar / Enemy
    if ((fx.aoeDmg || fx.aoeStatusAll) && inCombat) {
      if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", item.vfxType || "burn", !!fx.comicFlash);
    } else {
      if (window.fireVfx) window.fireVfx("v-vfx", "v-box", item.vfxType || "itemHeal", false);
      if (window.SpriteAnim) {
        const animPattern = (fx.gainRam || fx.combatMaxRam || fx.turnHackDiscount || fx.turnAllCardDiscount || fx.nextHackZeroCost || fx.ramPerTurn)
          ? "item_ram"
          : (fx.tempBonusDmg || fx.tempCritBonus || fx.drawCards ? "item_boost" : "item_heal");
        window.SpriteAnim.triggerCast("player-v", animPattern, { duration: 750, cryptic: false });
      }
    }

    const notes = [];

    // 1. Combat Max HP Boost (expires at combat end)
    if (fx.combatMaxHp) {
      buffs.combatMaxHpBonus += fx.combatMaxHp;
      st.maxHp += fx.combatMaxHp;
      notes.push("+" + fx.combatMaxHp + " Max HP");
    }

    // 2. Instant Healing
    if (fx.heal) {
      const before = st.hp;
      st.hp = Math.min(st.maxHp, st.hp + fx.heal);
      const gained = st.hp - before;
      notes.push("+" + gained + " HP");
    }

    // 3. Turn-start Regen (Bounce Back)
    if (fx.regenPerTurn && fx.regenTurns) {
      buffs.regenPerTurn = Math.max(buffs.regenPerTurn, fx.regenPerTurn);
      buffs.regenTurns += fx.regenTurns;
      notes.push("Regen " + fx.regenPerTurn + " HP/" + fx.regenTurns + "T");
    }

    // 4. Temp Attack Damage & Crit Bonuses (Black Lace / Tyrosine Injector)
    if (fx.tempBonusDmg) {
      buffs.tempBonusDmg += fx.tempBonusDmg;
      notes.push("+" + fx.tempBonusDmg + " ATK DMG (1T)");
    }
    if (fx.tempCritBonus) {
      buffs.tempCritBonus += fx.tempCritBonus;
      notes.push("+" + Math.round(fx.tempCritBonus * 100) + "% CRIT (1T)");
    }

    // 5. RAM & Quick Hack Cost Modifiers
    if (fx.combatMaxRam) {
      buffs.combatMaxRamBonus += fx.combatMaxRam;
      st.maxRam += fx.combatMaxRam;
      notes.push("+" + fx.combatMaxRam + " Max RAM");
    }
    if (fx.gainRam && inCombat) {
      st.ram += fx.gainRam;
      notes.push("+" + fx.gainRam + " RAM");
    }
    if (fx.turnHackDiscount && inCombat) {
      buffs.turnHackDiscount += fx.turnHackDiscount;
      notes.push("Hacks -" + fx.turnHackDiscount + " RAM (1T)");
    }
    if (fx.turnAllCardDiscount && inCombat) {
      buffs.turnAllCardDiscount = (buffs.turnAllCardDiscount || 0) + fx.turnAllCardDiscount;
      notes.push("All Cards -" + fx.turnAllCardDiscount + " RAM (1T)");
    }
    if (fx.ramPerTurn && fx.ramPerTurnTurns && inCombat) {
      buffs.ramPerTurn = Math.max(buffs.ramPerTurn || 0, fx.ramPerTurn);
      buffs.ramPerTurnTurns = (buffs.ramPerTurnTurns || 0) + fx.ramPerTurnTurns;
      notes.push("+" + fx.ramPerTurn + " RAM next " + fx.ramPerTurnTurns + "T");
    }
    if (fx.nextHackZeroCost && inCombat) {
      buffs.nextHackZeroCost = true;
      if (fx.nextHackDmgMult) buffs.nextHackDmgMult = (buffs.nextHackDmgMult || 0) + fx.nextHackDmgMult;
      if (fx.nextHackExtraStrip) buffs.nextHackExtraStrip = (buffs.nextHackExtraStrip || 0) + fx.nextHackExtraStrip;
      notes.push("Next Hack: 0R, +" + Math.round((fx.nextHackDmgMult || 0) * 100) + "% DMG, +" + (fx.nextHackExtraStrip || 0) + " ARM Strip");
    }

    // 5B. Cleanse & Defensive Block (MaxDoc Mk.2 / Detoxifier Ampoule)
    if (fx.cleanseCount && st.playerStatus) {
      let rem = fx.cleanseCount;
      const cleansed = [];
      Object.keys(st.playerStatus).filter(k => k !== "GLITCH" && st.playerStatus[k] > 0).forEach(k => {
        if (rem <= 0) return;
        const take = Math.min(rem, st.playerStatus[k]);
        st.playerStatus[k] -= take;
        rem -= take;
        if (st.playerStatus[k] <= 0) delete st.playerStatus[k];
        cleansed.push(take + " " + k);
      });
      if (cleansed.length) notes.push("Cleansed " + cleansed.join(", "));
    }
    if (Array.isArray(fx.cleanseStatuses) && st.playerStatus) {
      const removed = [];
      fx.cleanseStatuses.forEach(k => {
        if (st.playerStatus[k] > 0) {
          removed.push(st.playerStatus[k] + " " + k);
          delete st.playerStatus[k];
        }
      });
      notes.push(removed.length ? ("Cleansed " + removed.join(", ")) : "Status Clear");
    }
    if (fx.noBeltBlockTurn && inCombat) {
      buffs.noBeltBlockTurn = true;
      notes.push("Tradeoff: No Belt BLK this turn");
    }
    if (fx.gainBlock && inCombat) {
      if (buffs.noBeltBlockTurn) {
        notes.push("BLK blocked (Memory Boost)");
      } else {
        st.block = (st.block || 0) + fx.gainBlock;
        notes.push("+" + fx.gainBlock + " BLK");
      }
    }

    // 5C. Hand Cycling & Card Draw (Stamina Booster / Synaptic Vial / Glitter / Militech Tactical Shard / Flashbang)
    if (fx.discardUpTo && inCombat && Array.isArray(st.hand) && st.hand.length) {
      const toDrop = Math.min(fx.discardUpTo, st.hand.length);
      const dropped = [];
      for (let d = 0; d < toDrop; d++) {
        // Discard highest-cost cards first to maximize tactical hand cycling
        let dropIdx = 0;
        let maxC = -1;
        st.hand.forEach((c, ci) => {
          const cc = (c && typeof c.cost === "number") ? c.cost : 0;
          if (cc > maxC) { maxC = cc; dropIdx = ci; }
        });
        const cardOut = st.hand.splice(dropIdx, 1)[0];
        if (cardOut) {
          if (Array.isArray(st.discardPile)) st.discardPile.push(cardOut);
          dropped.push(cardOut.name);
        }
      }
      if (dropped.length) notes.push("Cycled " + dropped.length + " card" + (dropped.length === 1 ? "" : "s"));
    }
    // Universal Combat Card Draw: using ANY Belt item in combat draws at least 1 card
    // (Multi-draw items draw their higher fx.drawCards value, e.g. 2-4 cards)
    if (inCombat) {
      const totalDraw = Math.max(1, fx.drawCards || 0);
      const drawFn = h.drawCards || window.drawCards;
      if (typeof drawFn === "function" && totalDraw > 0) {
        drawFn(totalDraw);
        notes.push("Draw " + totalDraw);
      }
    }
    if (fx.pingAllEnemies && inCombat && Array.isArray(st.enemies)) {
      const living = st.enemies.filter(e => e && e.hp > 0);
      living.forEach(e => {
        if (h.applyStatusToUnit) h.applyStatusToUnit(e, "PING", 1, false);
      });
      if (living.length) notes.push("PING All (x" + living.length + ")");
    }

    // 6. Currency / Quest Card Redemption (Militech Credchip)
    if (fx.eddies) {
      st.eddies += fx.eddies;
      notes.push("+E$" + fx.eddies);
    }
    if (fx.grantCard && window.NCS_CATALOG) {
      const card = window.NCS_CATALOG.getQuestRewardCard(fx.grantCard);
      if (card) {
        st.deck.push({ ...card, uid: "item_" + Date.now() });
        notes.push("Unlocked [" + card.name + "]");
      }
    }

    // 7. Grenade Blast Damage (hits Target + 1 unit above & 1 unit below)
    if (fx.aoeDmg && inCombat && Array.isArray(st.enemies)) {
      const blastTargets = (window.CombatRules && typeof window.CombatRules.resolveAdjacentTargets === "function")
        ? window.CombatRules.resolveAdjacentTargets(st.enemies, st.targetIdx)
        : st.enemies.filter(e => e.hp > 0);
      blastTargets.forEach((enemy, idx) => {
        const wasAlive = enemy.hp > 0;
        let dmg = fx.aoeDmg;
        if (fx.aoeStatus === "SHOCK" && enemy.augmented) {
          dmg = Math.round(dmg * 1.5);
        }
        if (h.hitEnemy) h.hitEnemy(enemy, dmg);
        if (fx.aoeStatus && h.applyStatusToUnit) {
          h.applyStatusToUnit(enemy, fx.aoeStatus, fx.aoeStacks || 1, false);
          if (fx.aoeStatus === "SHOCK" && h.tryShockChainArc) {
            h.tryShockChainArc(enemy, dmg, fx.aoeStacks || 1, fx.shockQuality || "Uncommon", false);
          }
        }
        if (window.ActionOverlays) {
          const eUid = "enemy-" + enemy.id;
          if (fx.comicFlash && idx === 0) {
            window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
          } else if (wasAlive && enemy.hp <= 0) {
            window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
          }
          if (item.actionFx) {
            window.ActionOverlays.trigger(eUid, item.actionFx, { duration: 500 });
          }
        }
      });
      notes.push(fx.aoeDmg + " Blast DMG (x" + blastTargets.length + " adj)" + (fx.aoeStatus ? " +" + (fx.aoeStacks || 1) + " " + fx.aoeStatus : ""));
    }
    if (fx.aoeStatusAll && inCombat && Array.isArray(st.enemies)) {
      const living = st.enemies.filter(e => e && e.hp > 0);
      living.forEach(enemy => {
        if (h.applyStatusToUnit) {
          h.applyStatusToUnit(enemy, fx.aoeStatusAll, fx.aoeStacks || 1, false);
        }
        if (window.ActionOverlays && item.actionFx) {
          window.ActionOverlays.trigger("enemy-" + enemy.id, item.actionFx, { duration: 480 });
        }
      });
      if (living.length) notes.push("+" + (fx.aoeStacks || 1) + " " + fx.aoeStatusAll + " All (x" + living.length + ")");
    }

    // 8. Immediate & Delayed Tradeoffs
    if (fx.stripSelfBlock && inCombat) {
      const stripped = Math.min(st.block, fx.stripSelfBlock);
      st.block = Math.max(0, st.block - fx.stripSelfBlock);
      if (stripped > 0) notes.push("-" + stripped + " Self BLK");
    }
    if (fx.nextTurnDrawPenalty && inCombat) {
      buffs.nextTurnDrawPenalty += fx.nextTurnDrawPenalty;
      notes.push("-" + fx.nextTurnDrawPenalty + " Draw next turn");
    }
    if (fx.selfStatusEndTurn && inCombat) {
      buffs.pendingSelfStatus.push({ ...fx.selfStatusEndTurn });
      notes.push("Tradeoff: +" + fx.selfStatusEndTurn.stacks + " self " + fx.selfStatusEndTurn.key + " at turn end");
    }
    if (fx.selfSplashDmg && inCombat) {
      st.hp = Math.max(1, st.hp - fx.selfSplashDmg);
      if (window.BgEngine) window.BgEngine.triggerDamageGlitch(700);
      notes.push("Splash: -" + fx.selfSplashDmg + " self HP");
    }
    if (fx.selfBurnDmgEndTurn && inCombat) {
      buffs.pendingSelfBurnDmg += fx.selfBurnDmgEndTurn;
      notes.push("Tradeoff: -" + fx.selfBurnDmgEndTurn + " Burn HP at turn end");
    }
    if (fx.selfHpLoss && inCombat) {
      st.hp = Math.max(1, st.hp - fx.selfHpLoss);
      if (window.BgEngine) window.BgEngine.triggerDamageGlitch(700);
      notes.push("Overload: -" + fx.selfHpLoss + " HP");
    }
    if (fx.endTurnRandomDiscard && inCombat) {
      buffs.pendingEndTurnDiscard = (buffs.pendingEndTurnDiscard || 0) + fx.endTurnRandomDiscard;
      notes.push("Tradeoff: Discard " + fx.endTurnRandomDiscard + " at turn end");
    }

    log(">> [BELT] " + item.icon + " " + item.name + ": " + notes.join(" | "));

    if (inCombat) {
      if (h.autoTarget) h.autoTarget();
      if (h.checkClear) h.checkClear();
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function onTurnStart(st, hooks) {
    const h = hooks || {};
    const log = h.logMsg || window.logMsg || function () {};
    const buffs = ensureCombatBuffs(st);

    // Reset single-turn modifiers
    buffs.tempBonusDmg = 0;
    buffs.tempCritBonus = 0;
    buffs.turnHackDiscount = 0;
    buffs.turnAllCardDiscount = 0;
    buffs.nextHackZeroCost = false;
    buffs.nextHackDmgMult = 0;
    buffs.nextHackExtraStrip = 0;
    buffs.noBeltBlockTurn = false;
    buffs.dodgeHalf = false;

    // Apply turn-start regen (Bounce Back Mk.1)
    if (buffs.regenTurns > 0 && buffs.regenPerTurn > 0) {
      const before = st.hp;
      st.hp = Math.min(st.maxHp, st.hp + buffs.regenPerTurn);
      const healed = st.hp - before;
      buffs.regenTurns--;
      if (buffs.regenTurns <= 0) buffs.regenPerTurn = 0;
      if (healed > 0) {
        log("[~HP~] BOUNCE BACK REGEN: +" + healed + " HP (" + buffs.regenTurns + "T left)");
        if (window.GameAudio) window.GameAudio.playEvent("item_heal", { gainScale: 0.7 });
      }
    }

    // Multi-turn RAM supply (Memory Boost Shard)
    let sustainedRam = 0;
    if ((buffs.ramPerTurnTurns || 0) > 0 && (buffs.ramPerTurn || 0) > 0) {
      sustainedRam = buffs.ramPerTurn;
      buffs.ramPerTurnTurns--;
      if (buffs.ramPerTurnTurns <= 0) buffs.ramPerTurn = 0;
      log("[+R2T] MEMORY BOOST SHARD: +" + sustainedRam + " RAM (" + buffs.ramPerTurnTurns + "T left)");
    }

    // Consume next-turn RAM bonus and draw penalty
    const extraRam = (buffs.nextTurnRamBonus || 0) + sustainedRam;
    buffs.nextTurnRamBonus = 0;
    const drawPenalty = buffs.nextTurnDrawPenalty || 0;
    buffs.nextTurnDrawPenalty = 0;

    return { extraRam: extraRam, drawPenalty: drawPenalty };
  }

  function onTurnEnd(st, hooks) {
    const h = hooks || {};
    const log = h.logMsg || window.logMsg || function () {};
    const buffs = ensureCombatBuffs(st);

    // Self-Burn from RAM Jolt
    if (buffs.pendingSelfBurnDmg > 0) {
      const dmg = buffs.pendingSelfBurnDmg;
      buffs.pendingSelfBurnDmg = 0;
      st.hp = Math.max(0, st.hp - dmg);
      log("[⚡RAM] RAM JOLT OVERLOAD: -" + dmg + " Burn HP");
      if (window.GameAudio) window.GameAudio.playEvent("status_burn");
    }

    // End-turn random discard (Synaptic Accelerator Vial)
    if ((buffs.pendingEndTurnDiscard || 0) > 0) {
      const dropCnt = buffs.pendingEndTurnDiscard;
      buffs.pendingEndTurnDiscard = 0;
      if (Array.isArray(st.hand) && st.hand.length) {
        for (let i = 0; i < dropCnt && st.hand.length; i++) {
          const rIdx = Math.floor(Math.random() * st.hand.length);
          const dropped = st.hand.splice(rIdx, 1)[0];
          if (dropped) {
            if (Array.isArray(st.discardPile)) st.discardPile.push(dropped);
            log("[>>3] SYNAPTIC CRASH: Discarded [" + dropped.name + "]");
          }
        }
      }
    }

    // Self-Status from Black Lace (+2 BLEED) / Glitter (+2 BURN)
    if (buffs.pendingSelfStatus && buffs.pendingSelfStatus.length) {
      const list = buffs.pendingSelfStatus.slice();
      buffs.pendingSelfStatus = [];
      list.forEach(s => {
        if (h.applyStatusToUnit) h.applyStatusToUnit(st, s.key, s.stacks, true);
        const tag = s.key === "BURN" ? "[*GL*] STIM OVERHEAT" : "[!BL!] STIM CRASH";
        log(tag + ": +" + s.stacks + " self " + s.key);
      });
    }
  }

  function onCombatEnd(st, logFn) {
    if (!st || !st.combatBuffs) return;
    const buffs = st.combatBuffs;
    if (buffs.combatMaxHpBonus > 0) {
      st.maxHp = Math.max(1, st.maxHp - buffs.combatMaxHpBonus);
      st.hp = Math.min(st.hp, st.maxHp);
      if (logFn) logFn(">> Health Booster expired (Max HP -> " + st.maxHp + ").");
    }
    if (buffs.combatMaxRamBonus > 0) {
      st.maxRam = Math.max(1, st.maxRam - buffs.combatMaxRamBonus);
      st.ram = Math.min(st.ram, st.maxRam);
    }
    st.combatBuffs = createEmptyCombatBuffs();
  }

  return {
    createEmptyCombatBuffs,
    ensureCombatBuffs,
    getCatalogItem,
    addToBelt,
    canUseSlot,
    useSlot,
    onTurnStart,
    onTurnEnd,
    onCombatEnd
  };
})();
