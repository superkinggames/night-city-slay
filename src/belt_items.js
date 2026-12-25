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
      nextTurnRamBonus: 0,
      nextTurnDrawPenalty: 0,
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
      if (logFn) logFn(">> BELT FULL (4/4) — Could not stash " + label + ".");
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
    if (inCombat && item.effect && item.effect.aoeDmg && (!st.enemies || !st.enemies.some(e => e.hp > 0))) {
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
    if (fx.aoeDmg && inCombat) {
      if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", item.vfxType || "burn", !!fx.comicFlash);
    } else {
      if (window.fireVfx) window.fireVfx("v-vfx", "v-box", item.vfxType || "itemHeal", false);
      if (window.SpriteAnim) {
        const animPattern = (fx.gainRam || fx.combatMaxRam || fx.turnHackDiscount)
          ? "item_ram"
          : (fx.tempBonusDmg || fx.tempCritBonus ? "item_boost" : "item_heal");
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

    // Consume next-turn RAM bonus and draw penalty
    const extraRam = buffs.nextTurnRamBonus || 0;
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

    // Self-Status from Black Lace (+2 BLEED)
    if (buffs.pendingSelfStatus && buffs.pendingSelfStatus.length) {
      const list = buffs.pendingSelfStatus.slice();
      buffs.pendingSelfStatus = [];
      list.forEach(s => {
        if (h.applyStatusToUnit) h.applyStatusToUnit(st, s.key, s.stacks, true);
        log("[!BL!] BLACK LACE CRASH: +" + s.stacks + " self " + s.key);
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
