// ============================================================================
// NIGHT CITY SLAY // CORE COMBAT & PROGRESSION ENGINE (src/engine.js)
// Slimmed, drift-proof orchestrator wired to:
//   - data/game_catalog.js   (window.NCS_CATALOG)
//   - data/enemies_roster.js (window.NCS_ENEMIES)
//   - src/belt_items.js      (window.BeltItems)
//   - src/enemy_ai.js        (window.EnemyAI)
//   - src/game_audio.js      (window.GameAudio)
// Preserves all global hooks used by render.js, title_screen.js & ui_controls.js.
// ============================================================================

window.NCS_CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
window.ECG_FRAMES = [
  "───/\\/\\───|___________|───/\\/\\───",
  "________|───/\\/\\───|___________|__",
  "___________________|___FLATLINE___"
];

const DAMAGE_WEATHER_STYLES = ["grunge", "wear", "rust"];
const GANG_FACTIONS = ["Scavengers", "Maelstrom", "Tyger Claws", "Animals"];

// Aliases from data/game_catalog.js (kept global for backwards compatibility)
const CAT = window.NCS_CATALOG || {};
const SHOCK_ARC_SCALING = CAT.SHOCK_ARC_SCALING || {
  Common:   { dmgMult: 0.00, stackMode: "one"  },
  Uncommon: { dmgMult: 0.35, stackMode: "one"  },
  Rare:     { dmgMult: 0.65, stackMode: "half" },
  Epic:     { dmgMult: 0.85, stackMode: "full" },
  Iconic:   { dmgMult: 1.00, stackMode: "full" }
};
const LIFEPATHS   = CAT.LIFEPATHS   || {};
const BASE_DECK   = CAT.BASE_DECK   || [];
const REWARD_POOL = CAT.REWARD_POOL || [];
const MAIN_QUESTS = CAT.MAIN_QUESTS || [];
const SIDE_GIGS   = CAT.SIDE_GIGS   || [];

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

function makeState(lpKey) {
  const key = (lpKey && LIFEPATHS[lpKey]) ? lpKey : (Object.keys(LIFEPATHS)[0] || "Corpo");
  const lp = LIFEPATHS[key] || { hpBonus: 0, weapons: [] };
  const deck = [
    ...(lp.weapons || []).map((c, i) => ({ ...c, uid: "w" + i })),
    ...BASE_DECK.map((c, i) => ({ ...c, uid: "b" + i }))
  ];
  const pw = rollDamageWeather();
  const baseBuffs = window.BeltItems ? window.BeltItems.createEmptyCombatBuffs() : {};

  return {
    phase: "TITLE",
    lifepath: key,
    selectedLifepath: key,
    district: "Watson",
    hp: 75 + (lp.hpBonus || 0),
    maxHp: 75 + (lp.hpBonus || 0),
    block: 0,
    ram: 3,
    maxRam: 3,
    eddies: 100,
    xp: 0,
    level: 1,
    turnNum: 0,
    cardsPlayedThisTurn: 0,
    firstHackPlayedInCombat: false,
    firstClothingPlayedThisTurn: false,
    biomonitorUsedInCombat: false,
    secondHeartUsedInRun: false,
    cyberware: [],
    playerStatus: {},
    playerStatusAt: {},
    combatBuffs: baseBuffs,
    weatheringStyle: pw.style,
    weatheringSeed: pw.seed,
    belt: [null, null, null, null],
    deck: deck,
    drawPile: [],
    hand: [],
    discardPile: [],
    mainIdx: 0,
    gigPool: [...SIDE_GIGS],
    options: [],
    active: null,
    battleIdx: 1,
    battleTotal: 1,
    battleIntroUntil: 0,
    enemies: [],
    targetIdx: 0,
    glitchTier: 0,
    lethalOverrideUsed: false,
    victory: null,
    hubs: [],
    activeHub: "V's Apartment",
    hubPicks: 0,
    hubsUsed: [],
    postHeistFree: false,
    logs: []
  };
}

function hasCyberware(st, idOrName) {
  if (!st || !Array.isArray(st.cyberware)) return false;
  const low = String(idOrName).toLowerCase();
  return st.cyberware.some(c =>
    String(c.id || "").toLowerCase() === low ||
    String(c.name || "").toLowerCase() === low
  );
}

function logMsg(msg) {
  if (!window.state) return;
  window.state.logs.unshift(msg);
  if (window.state.logs.length > 50) window.state.logs.pop();
}

function logDaemonUpload(hackName, targetName) {
  logMsg(">> BREACH PROTOCOL: " + hackName + " executed on [" + targetName + "]");
  if (window.startDaemonTyping) {
    window.startDaemonTyping("[>..] UPLOADING_DAEMON: " + hackName.toUpperCase() + "...");
  }
}

function applyStatusToUnit(unit, statusKey, stacks, isPlayer) {
  if (!unit || !statusKey) return;
  const map = isPlayer ? unit.playerStatus : unit.status;
  const tsMap = isPlayer ? unit.playerStatusAt : unit.statusAt;
  const isNew = !map[statusKey];
  map[statusKey] = (map[statusKey] || 0) + (stacks || 1);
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
}

// Quality-Scaled Shock 35% Chain Arc across other living enemies in battle
function tryShockChainArc(primaryEnemy, baseDmg, baseStacks, quality, forceArc) {
  const st = window.state;
  if (!st || !st.enemies) return;
  const qKey = SHOCK_ARC_SCALING[quality] ? quality : "Common";
  const rule = SHOCK_ARC_SCALING[qKey];
  const others = st.enemies.filter(other => other && other !== primaryEnemy && other.hp > 0);
  if (!others.length) return;

  let hop = 0;
  others.forEach(other => {
    if (!forceArc && Math.random() >= 0.35) return;
    hop++;
    let arcDmg = rule.dmgMult > 0 ? Math.max(1, Math.round((baseDmg || 0) * rule.dmgMult)) : 0;
    if (arcDmg > 0 && other.augmented) arcDmg = Math.round(arcDmg * 1.5);
    const arcStacks = rule.stackMode === "full"
      ? Math.max(1, baseStacks || 1)
      : (rule.stackMode === "half" ? Math.max(1, Math.ceil((baseStacks || 1) * 0.5)) : 1);

    if (arcDmg > 0) hitEnemy(other, arcDmg);
    applyStatusToUnit(other, "SHOCK", arcStacks, false);

    if (window.ActionOverlays) {
      window.ActionOverlays.trigger("enemy-" + other.id, "shock", { duration: 500 });
    }
    if (window.GameAudio) {
      window.GameAudio.playEvent("hack_shock_arc", { chainHop: hop, delaySec: hop * 0.085 });
    }
    logMsg("[⚡⚡] SHOCK ARC (" + qKey.toUpperCase() + "): Chained to " + other.name + " (+" + arcStacks + " SHOCK" + (arcDmg > 0 ? ", -" + arcDmg + " DMG" : "") + ")");
  });
}

function rollOptions() {
  const st = window.state;
  const main = MAIN_QUESTS[st.mainIdx] || null;
  const copy = [...st.gigPool];
  const picks = [];
  for (let i = 0; i < Math.min(2, copy.length); i++) {
    picks.push({ kind: "GIG", quest: copy.splice(Math.floor(Math.random() * copy.length), 1)[0] });
  }
  st.options = [...(main ? [{ kind: "MAIN", quest: main }] : []), ...picks];
}

function startRun(lpKey) {
  window.state = makeState(lpKey);
  rollOptions();
  window.state.phase = "BOARD";
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  logMsg(">> JACKED IN // LIFEPATH: " + window.state.lifepath.toUpperCase() + " (3 RAM • 0 ITEMS)");
  if (window.renderApp) window.renderApp();
}

function startQuest(idx) {
  const st = window.state;
  const opt = st.options[idx];
  if (!opt) return;
  st.active = opt;
  st.district = opt.quest.district || "Watson";
  st.battleTotal = Math.min(opt.kind === "MAIN" ? 20 : 10, opt.quest.battles || 3);
  st.battleIdx = 1;
  if (opt.kind === "GIG") st.gigPool = st.gigPool.filter(g => g.id !== opt.quest.id);
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  setupBattle();
  st.phase = "BATTLE";
  if (window.renderApp) window.renderApp();
}

function setupBattle() {
  const st = window.state;
  const q = st.active.quest;
  // Battle-start ONLY Faction Logo flash: rolled 0.5-0.8s before snapping to Unit Portrait
  st.battleIntroUntil = performance.now() + (500 + Math.floor(Math.random() * 301));

  if (window.EnemyAI) {
    st.enemies = window.EnemyAI.spawnEncounter(q, st.battleIdx, st.battleTotal);
  } else {
    st.enemies = [];
  }

  st.targetIdx = 0;
  st.turnNum = 0;
  st.firstHackPlayedInCombat = false;
  st.biomonitorUsedInCombat = false;
  st.combatBuffs = window.BeltItems ? window.BeltItems.createEmptyCombatBuffs() : {};
  st.block = hasCyberware(st, "subdermal_armor") ? 6 : 0;

  st.drawPile = shuffle(st.deck.map(c => ({ ...c })));
  st.discardPile = [];
  st.hand = [];

  if (st.block > 0) logMsg(">> [CYBERWARE] Subdermal Armor: +6 Starting BLK");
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
}

function applyTurnRelicGlitch() {
  const st = window.state;
  st.hand.forEach(c => { delete c.tempCost; delete c.glitchScramble; });

  // Automatic Relic stress tiering from HP thresholds (never lowers manually toggled tier)
  const hpPct = st.hp / Math.max(1, st.maxHp);
  let effectiveTier = st.glitchTier || 0;
  if (hpPct < 0.15) effectiveTier = Math.max(effectiveTier, 3);
  else if (hpPct < 0.35 && Math.random() < 0.25) effectiveTier = Math.max(effectiveTier, 2);
  else if (hpPct < 0.60 && Math.random() < 0.15) effectiveTier = Math.max(effectiveTier, 1);

  if (effectiveTier >= 1 && st.hand.length) {
    const pick = st.hand[Math.floor(Math.random() * st.hand.length)];
    pick.glitchScramble = true;
  }
  if (effectiveTier >= 2 && st.hand.length) {
    const pick = st.hand[Math.floor(Math.random() * st.hand.length)];
    const delta = Math.random() < 0.5 ? -1 : 1;
    pick.tempCost = Math.max(0, pick.cost + delta);
    logMsg("[!RELIC!] RAM_FLUX // " + pick.name + " cost -> " + pick.tempCost + "R");
    if (window.GameAudio) window.GameAudio.playEvent("relic_glitch", { gainScale: 0.7 });
  }
}

function startTurn() {
  const st = window.state;
  st.turnNum = (st.turnNum || 0) + 1;
  st.cardsPlayedThisTurn = 0;
  st.firstClothingPlayedThisTurn = false;

  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});
  const retain = !!buffs.retainBlock;
  buffs.retainBlock = false;
  if (!retain && st.turnNum > 1) st.block = 0;

  const turnMods = window.BeltItems
    ? window.BeltItems.onTurnStart(st, { logMsg: logMsg })
    : { extraRam: 0, drawPenalty: 0 };

  st.ram = st.maxRam + (turnMods.extraRam || 0);

  // Sandevistan OS passive: every 3rd turn +2 RAM and Draw 2 extra cards
  let extraDraw = 0;
  if (hasCyberware(st, "sandevistan") && st.turnNum % 3 === 0) {
    st.ram += 2;
    extraDraw += 2;
    logMsg(">> [SANDEVISTAN] Time Dilated: +2 RAM, +2 Draw!");
  }

  if (st.hand.length) {
    st.discardPile.push(...st.hand);
    st.hand = [];
  }
  const drawCount = Math.max(1, 5 + extraDraw - (turnMods.drawPenalty || 0));
  drawCards(drawCount);
  applyTurnRelicGlitch();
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

function hitEnemy(e, dmg) {
  if (!e || e.hp <= 0 || !dmg || dmg <= 0) return { armorBroken: false, hpLost: 0 };
  const hadArmor = e.armor > 0;
  let r = dmg;
  if (e.armor > 0) {
    const a = Math.min(e.armor, r);
    e.armor -= a;
    r -= a;
  }
  const beforeHp = e.hp;
  e.hp = Math.max(0, e.hp - r);
  return { armorBroken: hadArmor && e.armor <= 0, hpLost: beforeHp - e.hp };
}

function cardEffectiveCost(c) {
  const st = window.state;
  let base = (typeof c.tempCost === "number") ? c.tempCost : (c.cost || 0);
  if (c.type === "HACK" && st) {
    if (hasCyberware(st, "tetratronic_rippler") && !st.firstHackPlayedInCombat) {
      return 0;
    }
    const buffs = st.combatBuffs || {};
    const disc = (buffs.turnHackDiscount || 0) + (buffs.nextHackDiscount || 0);
    base = Math.max(0, base - disc);
  }
  return base;
}

function pickEnemyActionForV(enemy) {
  if (!enemy) return "impact";
  if (enemy.intent && enemy.intent.actionFx) return enemy.intent.actionFx;
  if (enemy.faction === "Maelstrom" || enemy.faction === "Arasaka") {
    return Math.random() < 0.45 ? "shock" : "bullet";
  }
  if (enemy.faction === "Tyger Claws") return Math.random() < 0.55 ? "blood" : "impact";
  if (enemy.faction === "Militech") return Math.random() < 0.4 ? "explode" : "bullet";
  return Math.random() < 0.5 ? "blood" : "impact";
}

function useBeltSlot(slotIdx) {
  const st = window.state;
  if (!st || !window.BeltItems) return false;
  return window.BeltItems.useSlot(st, slotIdx, {
    logMsg: logMsg,
    hitEnemy: hitEnemy,
    applyStatusToUnit: applyStatusToUnit,
    tryShockChainArc: tryShockChainArc,
    autoTarget: autoTarget,
    checkClear: checkClear
  });
}

function playCard(idx) {
  const st = window.state;
  const card = st.hand[idx];
  if (!card) return;
  const cost = cardEffectiveCost(card);
  if (cost > st.ram) return;

  autoTarget();
  st.ram -= cost;
  st.cardsPlayedThisTurn = (st.cardsPlayedThisTurn || 0) + 1;

  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});
  const e = st.enemies[st.targetIdx] || st.enemies.find(x => x.hp > 0);
  const eUid = e ? ("enemy-" + e.id) : null;
  let returnToHand = false;

  // Reinforced Tendons passive: every 4th card grants +4 Block
  if (hasCyberware(st, "reinforced_tendons") && st.cardsPlayedThisTurn % 4 === 0) {
    st.block += 4;
    logMsg(">> [REINFORCED TENDONS] 4th card evasion: +4 BLK");
  }

  if (card.type === "WEAPON") {
    let critChance = 0.15 + (buffs.tempCritBonus || 0);
    if (card.weaponClass === "Firearms" && hasCyberware(st, "ballistic_coprocessor")) critChance += 0.10;
    const isCrit = Math.random() < critChance;
    const wasAlive = e && e.hp > 0;

    let bonusDmg = buffs.tempBonusDmg || 0;
    if (card.weaponClass === "Firearms" && hasCyberware(st, "ballistic_coprocessor")) bonusDmg += 2;
    if ((card.weaponClass === "Edged" || card.weaponClass === "Blunt") && hasCyberware(st, "gorilla_arms_cw")) bonusDmg += 3;
    if (card.name === "M251s Ajax" && e && GANG_FACTIONS.includes(e.faction)) bonusDmg += 2;

    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", isCrit ? "crit" : (card.vfx || "slash"), isCrit);

    let armorBroken = false;
    if (card.stripArmor && e) {
      const had = e.armor > 0;
      e.armor = Math.max(0, e.armor - card.stripArmor);
      if (had && e.armor <= 0) armorBroken = true;
    }

    let baseHit = (card.dmg || 0) + bonusDmg;
    // Satori Hemorrhage bonus vs already Bleeding target
    if (card.name === "Satori" && e && e.status && e.status.BLEED) {
      baseHit += 6;
      logMsg("[///] SATORI HEMORRHAGE: +6 bonus DMG on Bleeding target!");
    }
    if (card.status === "SHOCK" && e && e.augmented) {
      baseHit = Math.round(baseHit * 1.5);
    }

    const hitDmg = isCrit ? baseHit * 2 : baseHit;
    for (let h = 0; h < (card.hits || 1); h++) {
      const res = hitEnemy(e, hitDmg);
      if (res.armorBroken) armorBroken = true;
    }

    if (window.GameAudio) window.GameAudio.playWeaponCard(card, isCrit, armorBroken);

    // Kongou ricochet hits a second random living enemy
    if (card.ricochetDmg && st.enemies) {
      const others = st.enemies.filter(o => o && o !== e && o.hp > 0);
      if (others.length) {
        const ric = others[Math.floor(Math.random() * others.length)];
        hitEnemy(ric, card.ricochetDmg);
        if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + ric.id, "bullet", { duration: 450 });
        logMsg(">> KONGOU RICOCHET: " + ric.name + " -" + card.ricochetDmg + " DMG");
      }
    }

    // Nehan returns to hand if Satori is anywhere in deck
    if (card.name === "Nehan" && st.deck.some(c => c.name === "Satori")) {
      returnToHand = true;
      logMsg(">> NEHAN x SATORI SYNERGY: Nehan returns to hand!");
    }

    if (card.status && e) {
      applyStatusToUnit(e, card.status, card.stacks || 1, false);
      if (card.status === "SHOCK") {
        tryShockChainArc(e, hitDmg, card.stacks || 1, card.quality || "Common", false);
      }
    }

    // Enemy Counter-Stance retaliation (e.g. Peter Upmann Ripper Guard)
    if (e && e.hp > 0 && e.counterDmg > 0) {
      let cd = e.counterDmg;
      if (st.block > 0) { const a = Math.min(st.block, cd); st.block -= a; cd -= a; }
      st.hp = Math.max(0, st.hp - cd);
      logMsg("<< [COUNTER] " + e.name + " retaliates for -" + cd + " HP!");
      if (window.GameAudio) window.GameAudio.playEvent("player_hit");
    }

    if (window.ActionOverlays && eUid) {
      const lethal = wasAlive && e.hp <= 0;
      if (isCrit || lethal) {
        window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
      } else if (card.heavy || card.cost >= 2) {
        window.ActionOverlays.trigger(eUid, "special", { variantIndex: 1, duration: 500 });
      }
      if (card.actionFx) {
        window.ActionOverlays.trigger(eUid, card.actionFx, { duration: 500 });
        if ((card.hits || 1) > 1 && card.actionFx !== "shock") {
          window.ActionOverlays.trigger(eUid, card.status === "BLEED" ? "blood" : card.actionFx, { duration: 500 });
        }
      }
    }

    if (isCrit) logMsg("[*X*] CRIT!! >> WEAKPOINT BREACHED: " + card.name + " (" + hitDmg + " DMG)");
    else logMsg("[===>] STRIKE CONFIRMED: " + (e ? e.name : "") + " -" + hitDmg + ((card.hits || 1) > 1 ? ("x" + card.hits) : "") + " DMG");

  } else if (card.type === "CLOTHING") {
    if (window.fireVfx) window.fireVfx("v-vfx", "v-box", card.vfx || "shield", false);
    if (window.GameAudio) window.GameAudio.playEvent("clothing_block");

    let blk = card.block || 0;
    let drawAmt = card.draw || 0;
    if (hasCyberware(st, "kerenzikov") && !st.firstClothingPlayedThisTurn) {
      blk += 3;
      drawAmt += 1;
      st.firstClothingPlayedThisTurn = true;
      logMsg(">> [KERENZIKOV] +3 Bonus BLK & Draw 1");
    }
    st.block += blk;
    if (card.retainBlock) buffs.retainBlock = true;
    if (card.nextTurnRam) buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + card.nextTurnRam;
    if (card.nextHackDiscount) buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + card.nextHackDiscount;
    if (card.dodgeHalf) buffs.dodgeHalf = true;
    if (card.healBelowHalf && st.hp < Math.floor(st.maxHp * 0.5)) {
      st.hp = Math.min(st.maxHp, st.hp + card.healBelowHalf);
      logMsg(">> [TRAUMA VEST] Emergency heal +" + card.healBelowHalf + " HP!");
    }
    if (drawAmt) drawCards(drawAmt);
    logMsg(">> +" + blk + " BLK (" + card.name + ")");

  } else if (card.type === "HACK") {
    st.firstHackPlayedInCombat = true;
    if (buffs.nextHackDiscount > 0) buffs.nextHackDiscount = 0;

    const hackFx = window.QUICK_HACK_FX && window.QUICK_HACK_FX[card.name];
    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", card.vfx || "hack", false);
    if (window.GameAudio) window.GameAudio.playQuickHack(card.name);

    if (card.aoe) {
      st.enemies.forEach(x => {
        if (x.hp > 0) {
          if (card.stripArmor) x.armor = Math.max(0, x.armor - card.stripArmor);
          let d = card.dmg || 0;
          if (card.status === "SHOCK" && x.augmented) d = Math.round(d * 1.5);
          if (d > 0) hitEnemy(x, d);
          if (card.status) applyStatusToUnit(x, card.status, card.stacks || 1, false);
          else if (hackFx && window.SpriteAnim) window.SpriteAnim.triggerCast("enemy-" + x.id, hackFx.pattern, { duration: 1000 });
          if (window.ActionOverlays && card.actionFx) window.ActionOverlays.trigger("enemy-" + x.id, card.actionFx, { duration: 500 });
        }
      });
      logDaemonUpload(card.name, "ALL HOSTILES");
    } else if (e) {
      const wasAlive = e.hp > 0;
      if (card.stripArmor) e.armor = Math.max(0, e.armor - card.stripArmor);
      let d = card.dmg || 0;
      if (card.status === "SHOCK" && e.augmented) d = Math.round(d * 1.5);
      // Short Circuit bonus vs Malfunction stacks
      if (card.name.indexOf("Short Circuit") === 0 && e.status && e.status.MALFUNCTION) {
        d = Math.round(d * (1 + 0.25 * e.status.MALFUNCTION));
      }
      if (d > 0) hitEnemy(e, d);

      if (card.status) {
        applyStatusToUnit(e, card.status, card.stacks || 1, false);
        if (card.status === "SHOCK") {
          tryShockChainArc(e, d, card.stacks || 1, card.quality || "Common", false);
        }
      }
      if (card.cancelIntent && window.EnemyAI) {
        window.EnemyAI.cancelIntent(e, card.name.toUpperCase());
      }
      if (card.cancelBuff && window.EnemyAI) {
        window.EnemyAI.silenceBuffs(e);
      }
      if (card.refundOnKill && wasAlive && e.hp <= 0) {
        st.ram += card.refundOnKill;
        logMsg(">> " + card.name.toUpperCase() + " KILL REFUND: +" + card.refundOnKill + " RAM!");
      }
      if (hackFx && window.SpriteAnim) window.SpriteAnim.triggerCast(eUid, hackFx.pattern, { duration: 1000 });
      if (window.ActionOverlays) {
        if (wasAlive && e.hp <= 0) window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
        else if (card.heavy || card.cost >= 2) window.ActionOverlays.trigger(eUid, "special", { variantIndex: 1, duration: 500 });
        if (card.actionFx) window.ActionOverlays.trigger(eUid, card.actionFx, { duration: 500 });
      }
      logDaemonUpload(card.name, e.name);
    }

    if (card.nextTurnRam) buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + card.nextTurnRam;
    if (card.nextHackDiscount) buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + card.nextHackDiscount;
    if (card.draw) drawCards(card.draw);
  }

  if (!returnToHand) {
    st.discardPile.push(st.hand.splice(idx, 1)[0]);
  }
  autoTarget();
  checkClear();
  if (window.renderApp) window.renderApp();
}

function endTurn() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE") return;

  // 1. Player end-of-turn belt tradeoffs (RAM Jolt Burn, Black Lace Self-Bleed)
  if (window.BeltItems) {
    window.BeltItems.onTurnEnd(st, { logMsg: logMsg, applyStatusToUnit: applyStatusToUnit });
  }

  // Player Burn / Bleed status ticks
  if (st.playerStatus.BURN) {
    const pd = st.playerStatus.BURN * 2;
    st.hp = Math.max(0, st.hp - pd);
    logMsg("[^~^] V STATUS TICK: -" + pd + " BURN");
    st.playerStatus.BURN--;
    if (st.playerStatus.BURN <= 0) delete st.playerStatus.BURN;
  }
  if (st.playerStatus.BLEED) {
    st.hp = Math.max(0, st.hp - 2);
    logMsg("[///] V STATUS TICK: -2 BLEED");
    st.playerStatus.BLEED--;
    if (st.playerStatus.BLEED <= 0) delete st.playerStatus.BLEED;
  }

  // 2. Enemy DoT ticks + Weighted Action Execution (EnemyAI)
  let incoming = 0;
  let lastActionFx = null;
  let lastAttacker = null;

  for (const e of st.enemies) {
    if (e.hp <= 0) continue;

    if (e.status.BURN) {
      const dmg = e.status.BURN * 2;
      hitEnemy(e, dmg);
      logMsg("[^~^] STATUS TICK: " + e.name + " -" + dmg + " BURN");
      if (window.GameAudio) window.GameAudio.playEvent("status_burn", { gainScale: 0.7 });
      e.status.BURN--;
      if (e.status.BURN <= 0) delete e.status.BURN;
    }
    if (e.status.OVERHEAT) {
      hitEnemy(e, 4);
      logMsg("[!RAM!] STATUS TICK: " + e.name + " -4 OVERHEAT");
      e.status.OVERHEAT--;
      if (e.status.OVERHEAT <= 0) delete e.status.OVERHEAT;
    }
    if (e.status.CONTAGION) {
      const wasAlive = e.hp > 0;
      hitEnemy(e, 3);
      logMsg("[☣☣] STATUS TICK: " + e.name + " -3 CONTAGION");
      if (window.GameAudio) window.GameAudio.playEvent("status_contagion", { gainScale: 0.7 });
      e.status.CONTAGION--;
      if (e.status.CONTAGION <= 0) delete e.status.CONTAGION;
      // Contagion spreads to living allies upon host death
      if (wasAlive && e.hp <= 0) {
        st.enemies.filter(o => o !== e && o.hp > 0).forEach(o => {
          applyStatusToUnit(o, "CONTAGION", 2, false);
          logMsg("[☣☣] CONTAGION SPREAD -> " + o.name + " (+2)");
        });
      }
    }

    if (e.hp <= 0) continue;

    if (window.EnemyAI) {
      const res = window.EnemyAI.executeEnemyAction(e, st, {
        logMsg: logMsg,
        hitEnemy: hitEnemy,
        applyStatusToUnit: applyStatusToUnit
      });
      if (res.hpDamageDealt > 0) {
        incoming += res.hpDamageDealt;
        lastActionFx = res.actionFx || pickEnemyActionForV(e);
        lastAttacker = e;
      }
    }
  }

  // Biomonitor Cyberware passive: once/combat heal +12 HP when <30% HP
  if (st.hp > 0 && st.hp < Math.ceil(st.maxHp * 0.30) && hasCyberware(st, "biomonitor") && !st.biomonitorUsedInCombat) {
    st.biomonitorUsedInCombat = true;
    st.hp = Math.min(st.maxHp, st.hp + 12);
    logMsg(">> [BIOMONITOR] Emergency adrenaline pump: +12 HP!");
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
  }

  // Second Heart Cyberware passive: revive at 25% Max HP once/run
  if (st.hp <= 0 && hasCyberware(st, "second_heart") && !st.secondHeartUsedInRun) {
    st.secondHeartUsedInRun = true;
    st.hp = Math.max(1, Math.round(st.maxHp * 0.25));
    logMsg(">> [<3+3> SECOND HEART] Defib surge — revived at " + st.hp + " HP!");
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
  }

  // Johnny Relic Lethal Override (Tier 3)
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
    if (window.renderApp) window.renderApp();
    return;
  }

  autoTarget();
  checkClear();
  if (st.phase === "BATTLE") startTurn();

  if (incoming > 0) {
    if (window.ActionOverlays) {
      window.ActionOverlays.trigger("player-v", lastActionFx || pickEnemyActionForV(lastAttacker), { duration: 500 });
    }
    if (window.fireVfx) window.fireVfx("v-vfx", "v-box", "hitV", false);
  }
  if (window.renderApp) window.renderApp();
}

function checkClear() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE" || !st.enemies || !st.enemies.length) return;
  if (st.enemies.every(e => e.hp <= 0)) {
    if (window.BeltItems) window.BeltItems.onCombatEnd(st, logMsg);

    const enemyEd = st.enemies.reduce((s, e) => s + (e.eddiesReward || 20), 0);
    const enemyXp = st.enemies.reduce((s, e) => s + (e.xpReward || 30), 0);
    const ed = Math.max(30 + st.battleIdx * 8, enemyEd);
    const xp = Math.max(25 + st.battleIdx * 5, enemyXp);
    st.eddies += ed;
    st.xp += xp;

    // Simple level-up check (every 120 XP)
    const nextLvl = 1 + Math.floor(st.xp / 120);
    if (nextLvl > st.level) {
      st.level = nextLvl;
      st.maxHp += 5;
      st.hp = Math.min(st.maxHp, st.hp + 5);
      logMsg(">> LEVEL UP! LVL " + st.level + " (+5 Max HP)");
    }

    const pool = shuffle(REWARD_POOL).slice(0, 3);
    st.victory = { ed: ed, xp: xp, cards: pool, final: st.battleIdx >= st.battleTotal };
    st.phase = "VICTORY_SCREEN";
    if (window.GameAudio) window.GameAudio.playEvent("victory");
  }
}

function claimCard(i) {
  const st = window.state;
  if (st && st.victory && st.victory.cards[i]) {
    st.deck.push({ ...st.victory.cards[i], uid: "rw_" + Date.now() });
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  }
  nextAfterVictory();
}

function skipCard() {
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  nextAfterVictory();
}

function grantQuestCompletionRewards(st, opt) {
  if (!opt || !opt.quest) return;
  const q = opt.quest;

  if (q.rewardEddies) {
    st.eddies += q.rewardEddies;
    logMsg(">> QUEST BOUNTY: +E$" + q.rewardEddies);
  }
  if (q.rewardItem && window.BeltItems) {
    window.BeltItems.addToBelt(st, q.rewardItem, logMsg);
  }
  if (q.rewardCard && window.NCS_CATALOG) {
    const card = window.NCS_CATALOG.getQuestRewardCard(q.rewardCard);
    if (card) {
      st.deck.push({ ...card, uid: "qrw_" + Date.now() });
      logMsg(">> QUEST REWARD CARD: [" + card.name + "] added to Deck!");
    }
  }
  if (q.lifepathRewardCard && window.NCS_CATALOG) {
    const lpCardName = q.lifepathRewardCard[st.lifepath];
    const lpCard = window.NCS_CATALOG.getQuestRewardCard(lpCardName);
    if (lpCard) {
      st.deck.push({ ...lpCard, uid: "heist_" + Date.now() });
      logMsg(">> HEIST ICONIC REWARD (" + st.lifepath.toUpperCase() + "): [" + lpCard.name + "] added to Deck!");
    }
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

    if (opt.kind === "MAIN") {
      st.mainIdx++;
      st.postHeistFree = !!(opt.quest.postHeistFree || opt.quest.allHubsAllowed);
      st.hubs = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica"];
      st.hubPicks = st.postHeistFree ? 3 : (opt.quest.pickCount || 1);
    } else {
      st.postHeistFree = false;
      st.hubs = ["Viktor's Clinic", "V's Apartment", "Misty's Esoterica"];
      st.hubPicks = 1;
    }
    st.activeHub = st.hubs[0];
    st.hubsUsed = [];
    st.phase = "HUB";
  }
  if (window.renderApp) window.renderApp();
}

function selectHub(h) {
  const st = window.state;
  if (!st) return;
  st.activeHub = h;
  if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  if (window.renderApp) window.renderApp();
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
  if (target) useHub(target);
}

function useHub(h) {
  const st = window.state;
  if (!st) return;
  if (st.hubsUsed.includes(h)) return;

  if (h === "V's Apartment") {
    st.hp = st.maxHp;
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    logMsg(">> V'S APARTMENT: Rested to full HP (" + st.hp + "/" + st.maxHp + ").");
  } else if (h === "Viktor's Clinic") {
    st.maxHp += 5;
    st.hp = Math.min(st.maxHp, st.hp + 15);
    // Grant starter Ripperdoc cyberware if not yet installed
    if (window.NCS_CATALOG) {
      const starterOrder = ["Basic Kiroshi Optics", "Ballistic Coprocessor", "Subdermal Armor"];
      const nextCwName = starterOrder.find(n => !hasCyberware(st, n));
      if (nextCwName) {
        const cw = window.NCS_CATALOG.getCyberware(nextCwName);
        if (cw) {
          st.cyberware.push({ ...cw });
          logMsg(">> VIKTOR'S CLINIC: Installed [" + cw.name + "] +5 Max HP & +15 HP!");
        }
      } else {
        logMsg(">> VIKTOR'S CLINIC: Tune-up (+5 Max HP & +15 HP).");
      }
    }
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
  } else {
    st.eddies += 45;
    if (window.BeltItems && st.belt.includes(null)) {
      const bonusItems = ["MaxDoc Mk.1", "Bounce Back Mk.1", "Tyrosine Injector", "RAM Jolt"];
      const rolled = bonusItems[Math.floor(Math.random() * bonusItems.length)];
      window.BeltItems.addToBelt(st, rolled, logMsg);
    }
    if (window.GameAudio) window.GameAudio.playEvent("victory");
    logMsg(">> MISTY'S ESOTERICA: Tarot reading (+E$45).");
  }

  st.hubsUsed.push(h);
  st.hubPicks--;

  if (st.hubPicks <= 0) {
    if (st.mainIdx >= MAIN_QUESTS.length) st.phase = "ACT_DONE";
    else {
      rollOptions();
      st.phase = "BOARD";
    }
  } else {
    const nextAvail = st.hubs.find(x => !st.hubsUsed.includes(x));
    if (nextAvail) st.activeHub = nextAvail;
  }
  if (window.renderApp) window.renderApp();
}

function toggleGlitch() {
  const st = window.state;
  if (!st) return;
  st.glitchTier = (st.glitchTier % 3) + 1;
  applyStatusToUnit(st, "GLITCH", st.glitchTier, true);
  if (window.GameAudio) window.GameAudio.playEvent("relic_glitch");
  logMsg("[░▒▓] RELIC GLITCH T" + st.glitchTier + " ACTIVE");
  applyTurnRelicGlitch();
  if (window.renderApp) window.renderApp();
}
