// Night City Slay - Core Game Engine (src/engine.js)
// Strictly enforces: 3 starting RAM, 0 starting consumables/items, reusable deck cycle,
// sequential numbered main quests + rollable unnumbered gigs, status effects on V & enemies.

const CRYPTIC = ["░","▒","▓","§","Ø","҂","╳","╬","⌘","¿"];
const ECG_FRAMES = [
  "───/\\/\\───|___________|───/\\/\\───",
  "________|───/\\/\\───|___________|__",
  "___________________|___FLATLINE___"
];

const LIFEPATHS = {
  Corpo: {
    label: "Corpo (Firearms)", hpBonus: 0,
    weapons: [
      { name: "Arasaka Unity", type: "WEAPON", cost: 1, dmg: 8, hits: 1, vfx: "slash", desc: "8 DMG." },
      { name: "Militech Saratoga", type: "WEAPON", cost: 1, dmg: 5, hits: 2, status: "BLEED", stacks: 2, vfx: "burst", desc: "5x2 DMG, +2 BLEED." }
    ]
  },
  "Street Kid": {
    label: "Street Kid (Edged)", hpBonus: 0,
    weapons: [
      { name: "Street Katana", type: "WEAPON", cost: 1, dmg: 9, hits: 1, status: "BLEED", stacks: 2, vfx: "slash", desc: "9 DMG, +2 BLEED." },
      { name: "Punknife", type: "WEAPON", cost: 1, dmg: 6, hits: 1, status: "BLEED", stacks: 2, vfx: "slash", desc: "6 DMG, +2 BLEED." }
    ]
  },
  Nomad: {
    label: "Nomad (Blunt)", hpBonus: 10,
    weapons: [
      { name: "Reinforced Pipe", type: "WEAPON", cost: 1, dmg: 9, hits: 1, status: "SHOCK", stacks: 2, vfx: "shock", desc: "9 DMG, +2 SHOCK." },
      { name: "Neon Bat", type: "WEAPON", cost: 1, dmg: 11, hits: 1, vfx: "burst", desc: "11 DMG blunt." }
    ]
  }
};

const BASE_DECK = [
  { name: "Edgerunner Jacket", type: "CLOTHING", cost: 1, block: 6, draw: 1, vfx: "shield", desc: "+6 BLK, Draw 1." },
  { name: "Subdermal Vest", type: "CLOTHING", cost: 1, block: 7, vfx: "shield", desc: "+7 BLK." },
  { name: "Ping", type: "HACK", cost: 0, draw: 1, status: "PING", stacks: 1, vfx: "ping", desc: "+1 PING, Draw 1." },
  { name: "Short Circuit", type: "HACK", cost: 1, dmg: 8, status: "SHOCK", stacks: 2, vfx: "shock", desc: "8 DMG, +2 SHOCK." },
  { name: "Overheat", type: "HACK", cost: 1, dmg: 6, status: "BURN", stacks: 3, vfx: "burn", desc: "6 DMG, +3 BURN." }
];

const REWARD_POOL = [
  { name: "Satori", type: "WEAPON", cost: 2, dmg: 14, hits: 1, status: "BLEED", stacks: 4, vfx: "slash", desc: "14 DMG, +4 BLEED." },
  { name: "Gorilla Arms", type: "WEAPON", cost: 1, dmg: 7, hits: 2, status: "BURN", stacks: 2, vfx: "burn", desc: "7x2 DMG, +2 BURN." },
  { name: "Iconic Crowbar", type: "WEAPON", cost: 1, dmg: 9, hits: 1, stripArmor: 8, vfx: "burst", desc: "Strip 8 ARM, 9 DMG." },
  { name: "Contagion", type: "HACK", cost: 2, dmg: 7, aoe: true, status: "BURN", stacks: 2, vfx: "burn", desc: "7 AoE, +2 BURN." },
  { name: "Synapse Burnout", type: "HACK", cost: 2, dmg: 15, status: "SHOCK", stacks: 2, vfx: "shock", desc: "15 Neural DMG." },
  { name: "Arasaka Tac-Vest", type: "CLOTHING", cost: 2, block: 14, vfx: "shield", desc: "+14 BLK." },
  { name: "Exo-Jacks", type: "CLOTHING", cost: 1, block: 6, draw: 1, vfx: "shield", desc: "+6 BLK, Draw 1." }
];

const MAIN_QUESTS = [
  { id: "q1", name: "1. The Rescue", faction: "Scavengers", battles: 5, elite: "Peter Upmann", boss: "Cyber-Butcher", pickCount: 1 },
  { id: "q2", name: "2. The Ripperdoc", faction: "Maelstrom", battles: 4, elite: null, boss: null, pickCount: 3 },
  { id: "q3", name: "3. The Pickup", faction: "Maelstrom", battles: 8, elite: "Dum Dum", boss: "Royce", pickCount: 1 },
  { id: "q4", name: "4. The Heist", faction: "Arasaka", battles: 10, elite: "Arasaka Enforcer", boss: "Arasaka Heavy Mech", pickCount: 3 }
];

const SIDE_GIGS = [
  { id: "g1", name: "Assault: Pinewood St.", faction: "Tyger Claws", battles: 3, elite: "Blitzer", boss: "Hiroto Saiki", rewardItem: "Tyrosine Injector" },
  { id: "g2", name: "Gig: Hippocratic Oath", faction: "Maelstrom", battles: 4, elite: "Hans Otto", boss: null },
  { id: "g3", name: "Gig: Monster Hunt", faction: "Tyger Claws", battles: 5, elite: "Hunter", boss: "Jotaro Shobo" },
  { id: "g4", name: "Gig: Rite of Passage", faction: "Maelstrom", battles: 4, elite: "Othmar Brasi", boss: "Brandon Frost" },
  { id: "g5", name: "Assault: Charter St.", faction: "Tyger Claws", battles: 3, elite: "Blitzer", rewardItem: "Health Booster" }
];

window.state = null;

function makeState(lpKey = "Corpo") {
  const lp = LIFEPATHS[lpKey] || LIFEPATHS.Corpo;
  const deck = [
    ...lp.weapons.map((c, i) => ({ ...c, uid: "w" + i })),
    ...BASE_DECK.map((c, i) => ({ ...c, uid: "b" + i }))
  ];
  return {
    phase: "TITLE",
    lifepath: lpKey,
    hp: 75 + lp.hpBonus,
    maxHp: 75 + lp.hpBonus,
    block: 0,
    ram: 3,
    maxRam: 3,
    eddies: 100,
    xp: 0,
    level: 1,
    playerStatus: {},
    belt: [null, null, null, null],
    deck,
    drawPile: [],
    hand: [],
    discardPile: [],
    mainIdx: 0,
    gigPool: [...SIDE_GIGS],
    options: [],
    active: null,
    battleIdx: 1,
    battleTotal: 1,
    enemies: [],
    targetIdx: 0,
    glitchTier: 0,
    victory: null,
    hubs: [],
    hubPicks: 0,
    hubsUsed: [],
    postHeistFree: false,
    logs: ["SYS READY // 3 RAM • 0 ITEMS."]
  };
}

function logMsg(msg) {
  if (!window.state) return;
  window.state.logs.unshift(msg);
  if (window.state.logs.length > 40) window.state.logs.pop();
}

function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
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
  logMsg("LIFEPATH: " + lpKey);
  if (window.renderApp) window.renderApp();
}

function startQuest(idx) {
  const st = window.state;
  const opt = st.options[idx];
  if (!opt) return;
  st.active = opt;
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
  st.enemies = Array.from({ length: 2 }, (_, i) => {
    const isBoss = isFinal && q.boss && i === 0;
    const isEl = isElite && i === 0;
    const tier = isBoss ? "BOSS" : (isEl ? "ELITE" : "NORM");
    const name = isBoss ? q.boss : (isEl ? q.elite : `${q.faction} #${i + 1}`);
    const intentDmg = isBoss ? 15 : (isEl ? 10 : 7);
    return {
      name,
      faction: q.faction,
      tier,
      hp: isBoss ? 120 : (isEl ? 66 : 36),
      maxHp: isBoss ? 120 : (isEl ? 66 : 36),
      armor: isBoss ? 20 : (isEl ? 8 : 4),
      intentDmg,
      intentDetail: `${i % 2 === 0 ? "STRIKE" : "VOLLEY (2x" + Math.ceil(intentDmg / 2) + ")"} -> ${intentDmg} DMG`,
      status: {}
    };
  });
  st.targetIdx = 0;
  st.block = 0;
  st.drawPile = shuffle(st.deck.map(c => ({ ...c })));
  st.discardPile = [];
  st.hand = [];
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

function startTurn() {
  const st = window.state;
  st.ram = st.maxRam;
  st.block = 0;
  if (st.hand.length) {
    st.discardPile.push(...st.hand);
    st.hand = [];
  }
  drawCards(5);
}

function autoTarget() {
  const st = window.state;
  if (!st.enemies[st.targetIdx] || st.enemies[st.targetIdx].hp <= 0) {
    const nxt = st.enemies.findIndex(e => e.hp > 0);
    if (nxt !== -1) {
      st.targetIdx = nxt;
      logMsg(">> AUTO-TARGET: " + st.enemies[nxt].name);
    }
  }
}

function hitEnemy(e, dmg) {
  if (!e || e.hp <= 0) return;
  let r = dmg;
  if (e.armor > 0) {
    const a = Math.min(e.armor, r);
    e.armor -= a;
    r -= a;
  }
  e.hp = Math.max(0, e.hp - r);
}

function playCard(idx) {
  const st = window.state;
  const card = st.hand[idx];
  if (!card || card.cost > st.ram) return;
  autoTarget();
  st.ram -= card.cost;
  const e = st.enemies[st.targetIdx] || st.enemies.find(x => x.hp > 0);

  if (window.fireVfx) {
    if (card.type === "CLOTHING") window.fireVfx("v-vfx", "v-box", card.vfx || "shield");
    else window.fireVfx("enemy-vfx", "enemy-box", card.vfx || "slash");
  }

  if (card.type === "WEAPON") {
    if (card.stripArmor && e) e.armor = Math.max(0, e.armor - card.stripArmor);
    for (let h = 0; h < (card.hits || 1); h++) hitEnemy(e, card.dmg);
    if (card.status && e) e.status[card.status] = (e.status[card.status] || 0) + (card.stacks || 1);
    logMsg(">> " + card.name + " -> " + (e ? e.name : ""));
  } else if (card.type === "CLOTHING") {
    st.block += card.block || 0;
    if (card.draw) drawCards(card.draw);
    logMsg(">> +" + card.block + " BLK (" + card.name + ")");
  } else if (card.type === "HACK") {
    if (card.aoe) {
      st.enemies.forEach(x => {
        if (x.hp > 0) {
          hitEnemy(x, card.dmg || 0);
          if (card.status) x.status[card.status] = (x.status[card.status] || 0) + (card.stacks || 1);
        }
      });
    } else {
      if (card.dmg && e) hitEnemy(e, card.dmg);
      if (card.status && e) e.status[card.status] = (e.status[card.status] || 0) + (card.stacks || 1);
    }
    if (card.draw) drawCards(card.draw);
    logMsg(">> HACK: " + card.name);
  }

  st.discardPile.push(st.hand.splice(idx, 1)[0]);
  autoTarget();
  checkClear();
  if (window.renderApp) window.renderApp();
}

function endTurn() {
  const st = window.state;
  let incoming = 0;
  for (const e of st.enemies) {
    if (e.hp <= 0) continue;
    // Tick enemy status DoT
    if (e.status.BURN) {
      hitEnemy(e, e.status.BURN * 2);
      logMsg(">> BURN tick on " + e.name);
      e.status.BURN--;
      if (e.status.BURN <= 0) delete e.status.BURN;
    }
    if (e.status.BLEED) {
      hitEnemy(e, e.status.BLEED);
      e.status.BLEED--;
      if (e.status.BLEED <= 0) delete e.status.BLEED;
    }
    if (e.hp <= 0) continue;
    let d = e.intentDmg;
    if (st.block > 0) {
      const a = Math.min(st.block, d);
      st.block -= a;
      d -= a;
    }
    incoming += d;
    st.hp = Math.max(0, st.hp - d);
    logMsg("<< " + e.name + " -" + e.intentDmg);
  }
  if (st.hp <= 0) {
    st.phase = "FLATLINE";
    if (window.renderApp) window.renderApp();
    return;
  }
  autoTarget();
  checkClear();
  if (st.phase === "BATTLE") startTurn();
  if (window.renderApp) window.renderApp();
  if (incoming > 0 && window.fireVfx) window.fireVfx("v-vfx", "v-box", "hitV");
}

function checkClear() {
  const st = window.state;
  if (st.enemies.every(e => e.hp <= 0)) {
    const ed = 30 + st.battleIdx * 8;
    const xp = 25 + st.battleIdx * 5;
    st.eddies += ed;
    st.xp += xp;
    const pool = shuffle(REWARD_POOL).slice(0, 1 + Math.floor(Math.random() * 3));
    st.victory = { ed, xp, cards: pool, final: st.battleIdx >= st.battleTotal };
    st.phase = "VICTORY_SCREEN";
  }
}

function claimCard(i) {
  const st = window.state;
  st.deck.push({ ...st.victory.cards[i], uid: "rw_" + Date.now() });
  nextAfterVictory();
}

function skipCard() {
  nextAfterVictory();
}

function nextAfterVictory() {
  const st = window.state;
  const wasFinal = st.victory.final;
  st.victory = null;
  if (!wasFinal) {
    st.battleIdx++;
    setupBattle();
    st.phase = "BATTLE";
  } else {
    const opt = st.active;
    if (opt.kind === "MAIN") {
      st.mainIdx++;
      st.postHeistFree = opt.quest.id === "q4";
      st.hubs = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica"];
      st.hubPicks = st.postHeistFree ? 3 : (opt.quest.pickCount || 1);
    } else {
      if (opt.quest.rewardItem) {
        const slot = st.belt.findIndex(x => x === null);
        if (slot !== -1) st.belt[slot] = opt.quest.rewardItem;
      }
      st.hubs = ["Viktor's Clinic"];
      st.hubPicks = 1;
    }
    st.hubsUsed = [];
    st.phase = "HUB";
  }
  if (window.renderApp) window.renderApp();
}

function useHub(h) {
  const st = window.state;
  if (h === "V's Apartment") st.hp = st.maxHp;
  else if (h === "Viktor's Clinic") {
    st.maxHp += 5;
    st.hp = Math.min(st.maxHp, st.hp + 15);
  } else st.eddies += 45;
  st.hubsUsed.push(h);
  st.hubPicks--;
  if (st.hubPicks <= 0) {
    if (st.mainIdx >= MAIN_QUESTS.length) st.phase = "ACT_DONE";
    else {
      rollOptions();
      st.phase = "BOARD";
    }
  }
  if (window.renderApp) window.renderApp();
}

function toggleGlitch() {
  const st = window.state;
  st.glitchTier = (st.glitchTier % 3) + 1;
  st.playerStatus.GLITCH = st.glitchTier;
  logMsg("RELIC GLITCH T" + st.glitchTier);
  if (window.renderApp) window.renderApp();
}
