// Night City Slay - Core Game Engine (src/engine.js)
window.NCS_CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
window.ECG_FRAMES = [
  "───/\\/\\───|___________|───/\\/\\───",
  "________|───/\\/\\───|___________|__",
  "___________________|___FLATLINE___"
];

const DAMAGE_WEATHER_STYLES = ["grunge", "wear", "rust"];

// Quality-based Shock 35% Chain Arc scaling:
// Common (Tier 1) = 1 stack only (0 dmg) -> Uncommon -> Rare -> Epic / Iconic = full dmg + full stacks
const SHOCK_ARC_SCALING = {
  Common:   { dmgMult: 0.00, stackMode: "one"  },
  Uncommon: { dmgMult: 0.35, stackMode: "one"  },
  Rare:     { dmgMult: 0.65, stackMode: "half" },
  Epic:     { dmgMult: 0.85, stackMode: "full" },
  Iconic:   { dmgMult: 1.00, stackMode: "full" }
};

function rollDamageWeather() {
  return {
    style: DAMAGE_WEATHER_STYLES[Math.floor(Math.random() * DAMAGE_WEATHER_STYLES.length)],
    seed: Math.floor(Math.random() * 900) + 17
  };
}

const LIFEPATHS = {
  Corpo: {
    label: "Corpo (Firearms)", hpBonus: 0,
    weapons: [
      { name: "Arasaka Unity", type: "WEAPON", quality: "Common", cost: 1, dmg: 8, hits: 1, vfx: "slash", actionFx: "bullet", desc: "8 DMG." },
      { name: "Militech Saratoga", type: "WEAPON", quality: "Uncommon", cost: 1, dmg: 5, hits: 2, status: "BLEED", stacks: 2, vfx: "burst", actionFx: "bullet", desc: "5x2 DMG, +2 BLEED." }
    ]
  },
  "Street Kid": {
    label: "Street Kid (Edged)", hpBonus: 0,
    weapons: [
      { name: "Street Katana", type: "WEAPON", quality: "Uncommon", cost: 1, dmg: 9, hits: 1, status: "BLEED", stacks: 2, vfx: "slash", actionFx: "blood", desc: "9 DMG, +2 BLEED." },
      { name: "Punknife", type: "WEAPON", quality: "Common", cost: 1, dmg: 6, hits: 1, status: "BLEED", stacks: 2, vfx: "slash", actionFx: "blood", desc: "6 DMG, +2 BLEED." }
    ]
  },
  Nomad: {
    label: "Nomad (Blunt)", hpBonus: 10,
    weapons: [
      { name: "Reinforced Pipe", type: "WEAPON", quality: "Uncommon", cost: 1, dmg: 9, hits: 1, status: "SHOCK", stacks: 2, vfx: "shock", actionFx: "shock", desc: "9 DMG, +2 SHOCK (35% Arc)." },
      { name: "Neon Bat", type: "WEAPON", quality: "Common", cost: 1, dmg: 11, hits: 1, vfx: "burst", actionFx: "impact", desc: "11 DMG blunt." }
    ]
  }
};

const BASE_DECK = [
  { name: "Edgerunner Jacket", type: "CLOTHING", quality: "Common", cost: 1, block: 6, draw: 1, vfx: "shield", desc: "+6 BLK, Draw 1." },
  { name: "Subdermal Vest", type: "CLOTHING", quality: "Common", cost: 1, block: 7, vfx: "shield", desc: "+7 BLK." },
  { name: "Ping", type: "HACK", quality: "Common", cost: 0, draw: 1, status: "PING", stacks: 1, vfx: "ping", desc: "+1 PING, Draw 1." },
  { name: "Short Circuit", type: "HACK", quality: "Common", cost: 1, dmg: 8, status: "SHOCK", stacks: 2, vfx: "shock", actionFx: "shock", desc: "8 DMG, +2 SHOCK (35% Arc)." },
  { name: "Overheat", type: "HACK", quality: "Common", cost: 1, dmg: 6, status: "BURN", stacks: 3, vfx: "burn", actionFx: "explode", desc: "6 DMG, +3 BURN." }
];

const REWARD_POOL = [
  { name: "Satori", type: "WEAPON", quality: "Iconic", cost: 2, dmg: 14, hits: 1, status: "BLEED", stacks: 4, vfx: "slash", actionFx: "blood", heavy: true, desc: "14 DMG, +4 BLEED." },
  { name: "Tinker Bell", type: "WEAPON", quality: "Iconic", cost: 1, dmg: 10, hits: 1, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "10 DMG, +3 SHOCK (Full Arc)." },
  { name: "Gorilla Arms", type: "WEAPON", quality: "Rare", cost: 1, dmg: 7, hits: 2, status: "BURN", stacks: 2, vfx: "burn", actionFx: "explode", desc: "7x2 DMG, +2 BURN." },
  { name: "Iconic Crowbar", type: "WEAPON", quality: "Rare", cost: 1, dmg: 9, hits: 1, stripArmor: 8, vfx: "burst", actionFx: "impact", desc: "Strip 8 ARM, 9 DMG." },
  { name: "Short Circuit Mk.4", type: "HACK", quality: "Epic", cost: 1, dmg: 12, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "12 DMG, +3 SHOCK (Epic Arc)." },
  { name: "Contagion", type: "HACK", quality: "Rare", cost: 2, dmg: 7, aoe: true, status: "CONTAGION", stacks: 2, vfx: "hack", actionFx: "explode", heavy: true, desc: "7 AoE, +2 CONTAGION." },
  { name: "Synapse Burnout", type: "HACK", quality: "Epic", cost: 2, dmg: 15, vfx: "hack", actionFx: "shock", heavy: true, desc: "15 Neural DMG." },
  { name: "Reboot Optics", type: "HACK", quality: "Uncommon", cost: 1, status: "BLIND", stacks: 1, vfx: "hack", actionFx: "shock", desc: "Apply BLIND 1T." },
  { name: "Cyberware Malfunction", type: "HACK", quality: "Rare", cost: 1, stripArmor: 10, status: "MALFUNCTION", stacks: 2, vfx: "hack", actionFx: "shock", desc: "Strip 10 ARM, MALFUNCTION." },
  { name: "Arasaka Tac-Vest", type: "CLOTHING", quality: "Rare", cost: 2, block: 14, vfx: "shield", desc: "+14 BLK." },
  { name: "Exo-Jacks", type: "CLOTHING", quality: "Uncommon", cost: 1, block: 6, draw: 1, vfx: "shield", desc: "+6 BLK, Draw 1." }
];

const MAIN_QUESTS = [
  { id: "q1", name: "1. The Rescue", district: "Watson", faction: "Scavengers", battles: 5, elite: "Peter Upmann", boss: "Cyber-Butcher", pickCount: 1 },
  { id: "q2", name: "2. The Ripperdoc", district: "Watson", faction: "Maelstrom", battles: 4, elite: null, boss: null, pickCount: 3 },
  { id: "q3", name: "3. The Pickup", district: "Watson", faction: "Maelstrom", battles: 8, elite: "Dum Dum", boss: "Royce", pickCount: 1 },
  { id: "q4", name: "4. The Heist", district: "Watson", faction: "Arasaka", battles: 10, elite: "Arasaka Enforcer", boss: "Arasaka Heavy Mech", pickCount: 3 }
];

const SIDE_GIGS = [
  { id: "g1", name: "Assault: Pinewood St.", district: "Watson", faction: "Tyger Claws", battles: 3, elite: "Blitzer", boss: "Hiroto Saiki", rewardItem: "Tyrosine Injector" },
  { id: "g2", name: "Gig: Hippocratic Oath", district: "Watson", faction: "Maelstrom", battles: 4, elite: "Hans Otto", boss: null },
  { id: "g3", name: "Gig: Monster Hunt", district: "Japantown", faction: "Tyger Claws", battles: 5, elite: "Hunter", boss: "Jotaro Shobo" },
  { id: "g4", name: "Gig: Rite of Passage", district: "Watson", faction: "Militech", battles: 4, elite: "Militech Heavy", boss: "Militech Squad" },
  { id: "g5", name: "Assault: Charter St.", district: "Japantown", faction: "Tyger Claws", battles: 3, elite: "Blitzer", rewardItem: "Health Booster" }
];

window.state = null;

function makeState(lpKey) {
  const key = lpKey || "Corpo";
  const lp = LIFEPATHS[key] || LIFEPATHS.Corpo;
  const deck = [
    ...lp.weapons.map((c, i) => ({ ...c, uid: "w" + i })),
    ...BASE_DECK.map((c, i) => ({ ...c, uid: "b" + i }))
  ];
  const pw = rollDamageWeather();
  return {
    phase: "TITLE", lifepath: key, selectedLifepath: key, district: "Watson",
    hp: 75 + lp.hpBonus, maxHp: 75 + lp.hpBonus,
    block: 0, ram: 3, maxRam: 3, eddies: 100, xp: 0, level: 1,
    playerStatus: {}, playerStatusAt: {},
    weatheringStyle: pw.style, weatheringSeed: pw.seed,
    belt: [null, null, null, null], deck: deck, drawPile: [], hand: [], discardPile: [],
    mainIdx: 0, gigPool: [...SIDE_GIGS], options: [], active: null,
    battleIdx: 1, battleTotal: 1, battleIntroUntil: 0, enemies: [], targetIdx: 0,
    glitchTier: 0, lethalOverrideUsed: false,
    victory: null, hubs: [], activeHub: "V's Apartment", hubPicks: 0, hubsUsed: [], postHeistFree: false,
    logs: []
  };
}

function logMsg(msg) {
  if (!window.state) return;
  window.state.logs.unshift(msg);
  if (window.state.logs.length > 40) window.state.logs.pop();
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
    window.SpriteAnim.triggerCast(uid, meta.pattern, { duration: statusKey === "PING" ? 900 : 1050, cryptic: meta.cryptic });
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

  others.forEach(other => {
    if (!forceArc && Math.random() >= 0.35) return;
    const arcDmg = rule.dmgMult > 0 ? Math.max(1, Math.round((baseDmg || 0) * rule.dmgMult)) : 0;
    const arcStacks = rule.stackMode === "full"
      ? Math.max(1, baseStacks || 1)
      : (rule.stackMode === "half" ? Math.max(1, Math.ceil((baseStacks || 1) * 0.6)) : 1);

    if (arcDmg > 0) hitEnemy(other, arcDmg);
    applyStatusToUnit(other, "SHOCK", arcStacks, false);
    if (window.ActionOverlays) {
      window.ActionOverlays.trigger("enemy-" + other.id, "shock", { duration: 500 });
    }
    logMsg("[⚡⚡] SHOCK ARC (" + qKey.toUpperCase() + "): Chained to " + other.name + " (+" + arcStacks + " SHOCK" + (arcDmg > 0 ? ", -" + arcDmg + " DMG" : "") + ")");
  });
}

function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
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
  logMsg(">> JACKED IN // LIFEPATH: " + lpKey.toUpperCase() + " (3 RAM • 0 ITEMS)");
  if (window.renderApp) window.renderApp();
}

function startQuest(idx) {
  const st = window.state;
  const opt = st.options[idx];
  if (!opt) return;
  st.active = opt;
  st.district = opt.quest.district || "Watson";
  st.battleTotal = Math.min(opt.kind === "MAIN" ? 20 : 10, opt.quest.battles);
  st.battleIdx = 1;
  if (opt.kind === "GIG") st.gigPool = st.gigPool.filter(g => g.id !== opt.quest.id);
  setupBattle();
  st.phase = "BATTLE";
  if (window.renderApp) window.renderApp();
}

function setupBattle() {
  const st = window.state;
  const q = st.active.quest;
  const isFinal = st.battleIdx === st.battleTotal;
  const isElite = !isFinal && q.elite && (st.battleIdx % 3 === 0);
  // Distinct portrait indices shuffled per battle
  const pOrder = shuffle([0, 1, 2, 3]);
  // Battle-start ONLY Faction Logo flash: rolled 0.5-0.8s before snapping to Unit Portrait
  st.battleIntroUntil = performance.now() + (500 + Math.floor(Math.random() * 301));

  st.enemies = Array.from({ length: 2 }, (_, i) => {
    const isBoss = isFinal && q.boss && i === 0;
    const isEl = isElite && i === 0;
    const tier = isBoss ? "BOSS" : (isEl ? "ELITE" : "NORM");
    const name = isBoss ? q.boss : (isEl ? q.elite : (q.faction + " #" + (i + 1)));
    const intentDmg = isBoss ? 15 : (isEl ? 10 : 7);
    const id = "b" + st.battleIdx + "_" + i;
    const ew = rollDamageWeather();
    if (window.SpriteAnim) window.SpriteAnim.clearUnit("enemy-" + id);
    return {
      id: id, name: name, faction: q.faction, tier: tier,
      spriteVariant: i, portraitVariant: pOrder[i % pOrder.length],
      hp: isBoss ? 120 : (isEl ? 66 : 36), maxHp: isBoss ? 120 : (isEl ? 66 : 36),
      armor: isBoss ? 20 : (isEl ? 8 : 4), intentDmg: intentDmg,
      intentKind: (i % 2 === 0 ? "STRIKE" : "VOLLEY"),
      intentDetail: (i % 2 === 0 ? "STRIKE" : "VOLLEY (2x" + Math.ceil(intentDmg / 2) + ")") + " -> " + intentDmg + " DMG",
      weatheringStyle: ew.style, weatheringSeed: ew.seed,
      status: {}, statusAt: {}
    };
  });
  st.targetIdx = 0; st.block = 0;
  st.drawPile = shuffle(st.deck.map(c => ({ ...c })));
  st.discardPile = []; st.hand = [];
  startTurn();
}

function drawCards(n) {
  const st = window.state;
  for (let i = 0; i < n; i++) {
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
  if (st.glitchTier >= 1 && st.hand.length) {
    const pick = st.hand[Math.floor(Math.random() * st.hand.length)];
    pick.glitchScramble = true;
  }
  if (st.glitchTier >= 2 && st.hand.length) {
    const pick = st.hand[Math.floor(Math.random() * st.hand.length)];
    const delta = Math.random() < 0.5 ? -1 : 1;
    pick.tempCost = Math.max(0, pick.cost + delta);
    logMsg("[!RELIC!] RAM_FLUX // " + pick.name + " cost -> " + pick.tempCost + "R");
  }
}

function startTurn() {
  const st = window.state;
  st.ram = st.maxRam; st.block = 0;
  if (st.hand.length) { st.discardPile.push(...st.hand); st.hand = []; }
  drawCards(5);
  applyTurnRelicGlitch();
}

function autoTarget() {
  const st = window.state;
  if (!st.enemies[st.targetIdx] || st.enemies[st.targetIdx].hp <= 0) {
    const nxt = st.enemies.findIndex(e => e.hp > 0);
    if (nxt !== -1) { st.targetIdx = nxt; logMsg(">> AUTO-TARGET: " + st.enemies[nxt].name); }
  }
}

function hitEnemy(e, dmg) {
  if (!e || e.hp <= 0) return;
  let r = dmg;
  if (e.armor > 0) { const a = Math.min(e.armor, r); e.armor -= a; r -= a; }
  e.hp = Math.max(0, e.hp - r);
}

function cardEffectiveCost(c) {
  return (typeof c.tempCost === "number") ? c.tempCost : c.cost;
}

function pickEnemyActionForV(enemy) {
  if (!enemy) return "impact";
  if (enemy.intentKind === "VOLLEY") return "bullet";
  if (enemy.faction === "Maelstrom" || enemy.faction === "Arasaka") {
    return Math.random() < 0.45 ? "shock" : "bullet";
  }
  if (enemy.faction === "Tyger Claws") {
    return Math.random() < 0.55 ? "blood" : "impact";
  }
  if (enemy.faction === "Militech") {
    return Math.random() < 0.4 ? "explode" : "bullet";
  }
  return Math.random() < 0.5 ? "blood" : "impact";
}

function playCard(idx) {
  const st = window.state;
  const card = st.hand[idx];
  if (!card) return;
  const cost = cardEffectiveCost(card);
  if (cost > st.ram) return;
  autoTarget();
  st.ram -= cost;
  const e = st.enemies[st.targetIdx] || st.enemies.find(x => x.hp > 0);
  const eUid = e ? ("enemy-" + e.id) : null;

  if (card.type === "WEAPON") {
    const isCrit = Math.random() < 0.15;
    const wasAlive = e && e.hp > 0;
    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", isCrit ? "crit" : (card.vfx || "slash"), isCrit);
    if (card.stripArmor && e) e.armor = Math.max(0, e.armor - card.stripArmor);
    const hitDmg = isCrit ? card.dmg * 2 : card.dmg;
    for (let h = 0; h < (card.hits || 1); h++) hitEnemy(e, hitDmg);
    if (card.status && e) {
      applyStatusToUnit(e, card.status, card.stacks || 1, false);
      if (card.status === "SHOCK") {
        tryShockChainArc(e, hitDmg, card.stacks || 1, card.quality || "Common", false);
      }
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
    else logMsg("[===>] STRIKE CONFIRMED: " + (e ? e.name : "") + " -" + hitDmg + " DMG");
  } else if (card.type === "CLOTHING") {
    if (window.fireVfx) window.fireVfx("v-vfx", "v-box", card.vfx || "shield", false);
    st.block += card.block || 0;
    if (card.draw) drawCards(card.draw);
    logMsg(">> +" + card.block + " BLK (" + card.name + ")");
  } else if (card.type === "HACK") {
    const hackFx = window.QUICK_HACK_FX && window.QUICK_HACK_FX[card.name];
    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", card.vfx || "hack", false);
    if (card.aoe) {
      st.enemies.forEach(x => {
        if (x.hp > 0) {
          if (card.stripArmor) x.armor = Math.max(0, x.armor - card.stripArmor);
          hitEnemy(x, card.dmg || 0);
          if (card.status) applyStatusToUnit(x, card.status, card.stacks || 1, false);
          else if (hackFx && window.SpriteAnim) window.SpriteAnim.triggerCast("enemy-" + x.id, hackFx.pattern, { duration: 1000 });
          if (window.ActionOverlays && card.actionFx) window.ActionOverlays.trigger("enemy-" + x.id, card.actionFx, { duration: 500 });
        }
      });
      logDaemonUpload(card.name, "ALL HOSTILES");
    } else if (e) {
      const wasAlive = e.hp > 0;
      if (card.stripArmor) e.armor = Math.max(0, e.armor - card.stripArmor);
      if (card.dmg) hitEnemy(e, card.dmg);
      if (card.status) {
        applyStatusToUnit(e, card.status, card.stacks || 1, false);
        if (card.status === "SHOCK") {
          tryShockChainArc(e, card.dmg || 0, card.stacks || 1, card.quality || "Common", false);
        }
      }
      if (hackFx && window.SpriteAnim) window.SpriteAnim.triggerCast(eUid, hackFx.pattern, { duration: 1000 });
      if (window.ActionOverlays) {
        if (wasAlive && e.hp <= 0) window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
        else if (card.heavy || card.cost >= 2) window.ActionOverlays.trigger(eUid, "special", { variantIndex: 1, duration: 500 });
        if (card.actionFx) window.ActionOverlays.trigger(eUid, card.actionFx, { duration: 500 });
      }
      logDaemonUpload(card.name, e.name);
    }
    if (card.draw) drawCards(card.draw);
  }

  st.discardPile.push(st.hand.splice(idx, 1)[0]);
  autoTarget();
  checkClear();
  if (window.renderApp) window.renderApp();
}

function endTurn() {
  const st = window.state;
  let incoming = 0;
  let lastAttacker = null;
  for (const e of st.enemies) {
    if (e.hp <= 0) continue;
    if (e.status.BURN) {
      const dmg = e.status.BURN * 2;
      hitEnemy(e, dmg);
      logMsg("[^~^] STATUS TICK: " + e.name + " -" + dmg + " BURN");
      e.status.BURN--; if (e.status.BURN <= 0) delete e.status.BURN;
    }
    if (e.status.OVERHEAT) {
      hitEnemy(e, 4);
      logMsg("[!RAM!] STATUS TICK: " + e.name + " -4 OVERHEAT");
      e.status.OVERHEAT--; if (e.status.OVERHEAT <= 0) delete e.status.OVERHEAT;
    }
    if (e.status.BLEED) {
      hitEnemy(e, 3);
      logMsg("[///] STATUS TICK: " + e.name + " -3 BLEED");
      e.status.BLEED--; if (e.status.BLEED <= 0) delete e.status.BLEED;
    }
    if (e.status.CONTAGION) {
      hitEnemy(e, 3);
      logMsg("[☣☣] STATUS TICK: " + e.name + " -3 CONTAGION");
      e.status.CONTAGION--; if (e.status.CONTAGION <= 0) delete e.status.CONTAGION;
    }
    if (e.hp <= 0) continue;

    let d = e.intentDmg;
    if (e.status.BLIND) {
      d = Math.floor(d * 0.5);
      logMsg("[X_X] SYSTEM_ERR: " + e.name + " optics offline (-50% DMG)");
      e.status.BLIND--; if (e.status.BLIND <= 0) delete e.status.BLIND;
    }
    if (e.status.MALFUNCTION) {
      e.status.MALFUNCTION--; if (e.status.MALFUNCTION <= 0) delete e.status.MALFUNCTION;
    }
    if (st.block > 0) { const a = Math.min(st.block, d); st.block -= a; d -= a; }
    incoming += d;
    lastAttacker = e;
    st.hp = Math.max(0, st.hp - d);
    logMsg("<< " + e.name + " -" + d + " HP");
  }

  if (st.hp <= 0 && st.glitchTier >= 3 && !st.lethalOverrideUsed) {
    st.lethalOverrideUsed = true;
    st.hp = 1;
    st.ram = Math.min(st.maxRam + 2, st.ram + 2);
    applyStatusToUnit(st, "BURN", 2, true);
    logMsg('[█▓▒░] JOHNNY_OVERRIDE: "Wake the f*** up, Samurai." (1 HP, +2 RAM)');
  }

  if (st.hp <= 0) { st.phase = "FLATLINE"; if (window.renderApp) window.renderApp(); return; }
  autoTarget(); checkClear();
  if (st.phase === "BATTLE") startTurn();

  if (incoming > 0 && window.ActionOverlays) {
    window.ActionOverlays.trigger("player-v", pickEnemyActionForV(lastAttacker), { duration: 500 });
  }
  if (window.renderApp) window.renderApp();
  if (incoming > 0 && window.fireVfx) window.fireVfx("v-vfx", "v-box", "hitV", false);
}

function checkClear() {
  const st = window.state;
  if (st.enemies.every(e => e.hp <= 0)) {
    const ed = 30 + st.battleIdx * 8, xp = 25 + st.battleIdx * 5;
    st.eddies += ed; st.xp += xp;
    const pool = shuffle(REWARD_POOL).slice(0, 1 + Math.floor(Math.random() * 3));
    st.victory = { ed: ed, xp: xp, cards: pool, final: st.battleIdx >= st.battleTotal };
    st.phase = "VICTORY_SCREEN";
  }
}

function claimCard(i) { window.state.deck.push({ ...window.state.victory.cards[i], uid: "rw_" + Date.now() }); nextAfterVictory(); }
function skipCard() { nextAfterVictory(); }
function nextAfterVictory() {
  const st = window.state;
  const wasFinal = st.victory.final;
  st.victory = null;
  if (!wasFinal) { st.battleIdx++; setupBattle(); st.phase = "BATTLE"; }
  else {
    const opt = st.active;
    if (opt.kind === "MAIN") {
      st.mainIdx++; st.postHeistFree = opt.quest.id === "q4";
      st.hubs = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica"];
      st.hubPicks = st.postHeistFree ? 3 : (opt.quest.pickCount || 1);
    } else {
      if (opt.quest.rewardItem) { const slot = st.belt.findIndex(x => x === null); if (slot !== -1) st.belt[slot] = opt.quest.rewardItem; }
      st.hubs = ["Viktor's Clinic", "V's Apartment", "Misty's Esoterica"]; st.hubPicks = 1;
    }
    st.activeHub = st.hubs[0];
    st.hubsUsed = []; st.phase = "HUB";
  }
  if (window.renderApp) window.renderApp();
}

function selectHub(h) {
  const st = window.state;
  if (!st) return;
  st.activeHub = h;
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
  if (!st.postHeistFree && st.hubsUsed.includes(h)) return;
  if (h === "V's Apartment") {
    st.hp = st.maxHp;
    logMsg(">> V'S APARTMENT: Rested to full HP (" + st.hp + "/" + st.maxHp + ").");
  } else if (h === "Viktor's Clinic") {
    st.maxHp += 5; st.hp = Math.min(st.maxHp, st.hp + 15);
    logMsg(">> VIKTOR'S CLINIC: +5 Max HP & +15 HP.");
  } else {
    st.eddies += 45;
    logMsg(">> MISTY'S ESOTERICA: Tarot reading (+E$45).");
  }
  st.hubsUsed.push(h); st.hubPicks--;
  if (st.hubPicks <= 0) {
    if (st.mainIdx >= MAIN_QUESTS.length) st.phase = "ACT_DONE";
    else { rollOptions(); st.phase = "BOARD"; }
  } else {
    const nextAvail = st.hubs.find(x => st.postHeistFree || !st.hubsUsed.includes(x));
    if (nextAvail) st.activeHub = nextAvail;
  }
  if (window.renderApp) window.renderApp();
}

function toggleGlitch() {
  const st = window.state;
  st.glitchTier = (st.glitchTier % 3) + 1;
  applyStatusToUnit(st, "GLITCH", st.glitchTier, true);
  logMsg("[░▒▓] RELIC GLITCH T" + st.glitchTier + " ACTIVE");
  applyTurnRelicGlitch();
  if (window.renderApp) window.renderApp();
}
