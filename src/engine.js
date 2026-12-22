// ============================================================================
// NIGHT CITY SLAY // CORE COMBAT & PROGRESSION ENGINE (src/engine.js)
// Drift-proof orchestrator wired to:
//   - data/game_catalog.js       (window.NCS_CATALOG)
//   - data/enemies_roster.js     (window.NCS_ENEMIES)
//   - data/progression_data.js   (window.NCS_PROGRESSION_DATA)
//   - src/progression.js         (window.Progression)
//   - src/belt_items.js          (window.BeltItems)
//   - src/enemy_ai.js            (window.EnemyAI)
//   - src/game_audio.js          (window.GameAudio)
//   - src/game_music.js          (window.GameMusic)
//
// Build Updates Included:
//   - Iconic Weapons NEVER drop from Normal enemies (Bosses / noted Elites only)
//   - First Battle Opening Grace (-25% HP & -25% DMG on first battle of 1st quest)
//   - Secret Battle Count Roll inside quest [battlesMin..battlesMax] range
//   - Request Backup: Skip target action & +2 RAM next turn
//   - Post-action status sprite animations trigger once at Beginning of Turn (ANM-044)
//   - Directional MG/Heavy (vertical) vs SMG (horizontal) bullet sweeps (ANM-069)
//   - Animated Dynamic Battle Telemetry Ticker beside TURN X + plain static bottom log
//   - Full CP2077 2.0+ / Option B Leveling, Street Cred, Attributes, Perks & Relic hooks
//   - 5-Track 8-Bit Soundtrack routing via GameMusic.syncToState()
// ============================================================================

window.NCS_CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
window.ECG_FRAMES = [
  "───/\\/\\───|___________|───/\\/\\───",
  "________|───/\\/\\───|___________|__",
  "___________________|___FLATLINE___"
];

const DAMAGE_WEATHER_STYLES = ["grunge", "wear", "rust"];
const GANG_FACTIONS = ["Scavengers", "Maelstrom", "Tyger Claws", "Animals"];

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
  const prog = window.Progression ? window.Progression.createInitialState(key) : null;

  const st = {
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
    prog: prog,
    _progHpBonus: 0,
    _progRamBonus: 0,
    turnNum: 0,
    cardsPlayedThisTurn: 0,
    firstBattleGraceUsed: false,
    isFirstBattleGrace: false,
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
    battleTicker: "SYS.NET // HOSTILES LOCKED — TAP TARGET",
    battleTickerTone: "cyan",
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

  if (window.Progression) window.Progression.syncPlayerVitals(st);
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

// Bottom TELEMETRY log receives plain static action history (no animations)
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

// Quality-Scaled Shock 35% Chain Arc (Tech Legend Chain Lightning = 100%, Engineer R40 = 50%)
function tryShockChainArc(primaryEnemy, baseDmg, baseStacks, quality, forceArc) {
  const st = window.state;
  if (!st || !st.enemies) return;
  const qKey = SHOCK_ARC_SCALING[quality] ? quality : "Common";
  const rule = SHOCK_ARC_SCALING[qKey];
  const others = st.enemies.filter(other => other && other !== primaryEnemy && other.hp > 0);
  if (!others.length) return;

  let arcChance = 0.35;
  if (window.Progression) {
    if (window.Progression.getPerkRank(st, "tech_chain_light")) arcChance = 1.0;
    else if (window.Progression.getSkillRank(st, "engineer") >= 40) arcChance = 0.50;
  }
  const engBurn = window.Progression && window.Progression.getSkillRank(st, "engineer") >= 55;

  let hop = 0;
  others.forEach(other => {
    if (!forceArc && Math.random() >= arcChance) return;
    hop++;
    let arcDmg = rule.dmgMult > 0 ? Math.max(1, Math.round((baseDmg || 0) * rule.dmgMult)) : 0;
    if (arcDmg > 0 && other.augmented) arcDmg = Math.round(arcDmg * 1.5);
    const arcStacks = rule.stackMode === "full"
      ? Math.max(1, baseStacks || 1)
      : (rule.stackMode === "half" ? Math.max(1, Math.ceil((baseStacks || 1) * 0.5)) : 1);

    if (arcDmg > 0) hitEnemy(other, arcDmg);
    applyStatusToUnit(other, "SHOCK", arcStacks, false);
    if (engBurn) applyStatusToUnit(other, "BURN", 1, false);

    if (window.ActionOverlays) {
      window.ActionOverlays.trigger("enemy-" + other.id, "shock", { duration: 500 });
    }
    if (window.GameAudio) {
      window.GameAudio.playEvent("hack_shock_arc", { chainHop: hop, delaySec: hop * 0.085 });
    }
    const arcLine = "[⚡⚡] SHOCK ARC (" + qKey.toUpperCase() + ") -> " + other.name + " (+" + arcStacks + " SHOCK" + (arcDmg > 0 ? ", -" + arcDmg + " DMG" : "") + ")";
    logMsg(arcLine);
    emitBattleTicker(arcLine, "cyan");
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
  if (window.GameMusic) window.GameMusic.syncToState(window.state);
  logMsg(">> JACKED IN // LIFEPATH: " + window.state.lifepath.toUpperCase() + " (3 RAM • 0 ITEMS • CLICK V AVATAR TO ASSIGN STATS)");
  if (window.renderApp) window.renderApp();
}

function startQuest(idx) {
  const st = window.state;
  const opt = st.options[idx];
  if (!opt) return;
  st.active = opt;
  st.district = opt.quest.district || "Watson";

  // Roll hidden battle count inside [battlesMin..battlesMax] so player only sees the range on the Board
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

function setupBattle() {
  const st = window.state;
  const q = st.active.quest;
  st.battleIntroUntil = performance.now() + (500 + Math.floor(Math.random() * 301));

  if (window.EnemyAI) {
    st.enemies = window.EnemyAI.spawnEncounter(q, st.battleIdx, st.battleTotal);
  } else {
    st.enemies = [];
  }

  // First Battle Opening Grace Scaling: -25% HP & -25% DMG on first battle of first chosen quest/gig ONLY
  st.isFirstBattleGrace = !st.firstBattleGraceUsed;
  if (st.isFirstBattleGrace) {
    st.firstBattleGraceUsed = true;
    st.enemies.forEach(e => {
      e.maxHp = Math.max(1, Math.round(e.maxHp * 0.75));
      e.hp = e.maxHp;
      e.dmgMult = Number(((e.dmgMult || 1.0) * 0.75).toFixed(2));
      if (window.EnemyAI) window.EnemyAI.rollNextIntent(e);
    });
    logMsg(">> OPENING ENGAGEMENT: Hostiles off-guard (-25% HP, -25% DMG this battle).");
  }

  st.targetIdx = 0;
  st.turnNum = 0;
  st.firstHackPlayedInCombat = false;
  st.biomonitorUsedInCombat = false;
  st.combatBuffs = window.BeltItems ? window.BeltItems.createEmptyCombatBuffs() : {};
  st.block = hasCyberware(st, "subdermal_armor") ? 6 : 0;

  if (window.Progression) {
    window.Progression.onCombatStart(st, logMsg);
  }

  st.drawPile = shuffle(st.deck.map(c => ({ ...c })));
  st.discardPile = [];
  st.hand = [];

  if (st.block > 0) logMsg(">> STARTING DEFENSE: +" + st.block + " BLK");
  emitBattleTicker("HOSTILES ENGAGED // " + st.enemies.map(e => e.name.toUpperCase()).join(" + "), "pink");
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
    emitBattleTicker("[!RELIC!] RAM_FLUX // " + pick.name.toUpperCase() + " -> " + pick.tempCost + "R", "pink");
    if (window.GameAudio) window.GameAudio.playEvent("relic_glitch", { gainScale: 0.7 });
    if (window.GameMusic) window.GameMusic.triggerRelicGlitch(900);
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
  if (!retain && st.turnNum > 1) {
    // Solo R55 retains 50% of unused Block
    if (window.Progression && window.Progression.getSkillRank(st, "solo") >= 55 && st.block > 0) {
      st.block = Math.floor(st.block * 0.5);
    } else {
      st.block = 0;
    }
  }

  const turnMods = window.BeltItems
    ? window.BeltItems.onTurnStart(st, { logMsg: logMsg })
    : { extraRam: 0, drawPenalty: 0 };

  const progMods = window.Progression
    ? window.Progression.onTurnStart(st, logMsg)
    : { extraDraw: 0, extraRam: 0, extraBlock: 0 };

  st.ram = st.maxRam + (turnMods.extraRam || 0) + (progMods.extraRam || 0);

  let extraDraw = progMods.extraDraw || 0;
  if (hasCyberware(st, "sandevistan") && st.turnNum % 3 === 0) {
    st.ram += 2;
    extraDraw += 2;
    logMsg(">> [SANDEVISTAN] Time Dilated: +2 RAM, +2 Draw!");
    emitBattleTicker("[>>>⚡<<<] SANDEVISTAN OVERCLOCK: +2 RAM, +2 DRAW!", "yellow");
  }

  if (st.hand.length) {
    st.discardPile.push(...st.hand);
    st.hand = [];
  }
  const drawCount = Math.max(1, 5 + extraDraw - (turnMods.drawPenalty || 0));
  drawCards(drawCount);
  applyTurnRelicGlitch();

  // ANM-044: Trigger post-action active status animations on sprites once at Beginning of Turn
  if (window.SpriteAnim && typeof window.SpriteAnim.triggerTurnStartStatuses === "function") {
    window.SpriteAnim.triggerTurnStartStatuses("player-v", st.playerStatus);
    (st.enemies || []).forEach(e => {
      if (e && e.hp > 0) {
        window.SpriteAnim.triggerTurnStartStatuses("enemy-" + e.id, e.status);
      }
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
  if (!st) return base;

  const P = window.Progression;
  const f = (st.prog && st.prog.combatFlags) ? st.prog.combatFlags : {};

  if (c.type === "HACK") {
    if (hasCyberware(st, "tetratronic_rippler") && !st.firstHackPlayedInCombat) return 0;
    if (P && P.getPerkRank(st, "int_queue_mastery") && f.hacksThisTurn === 2) return 0;
    const buffs = st.combatBuffs || {};
    let disc = (buffs.turnHackDiscount || 0) + (buffs.nextHackDiscount || 0);
    if (P && P.getPerkRank(st, "int_queue_accel") && f.hacksThisTurn % 2 === 1) disc += 1;
    base = Math.max(0, base - disc);
  } else if (c.type === "WEAPON" && c.weaponClass === "Firearms") {
    if (P && P.getPerkRank(st, "cool_run_n_gun") && !f.firstFirearmDoneTurn) {
      base = Math.max(0, base - 1);
    }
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

  // Health Freak perk: medical belt items cost 0 RAM in combat
  let savedRamCost = null;
  if (itemDef && window.Progression && window.Progression.getPerkRank(st, "tech_health_freak") && itemDef.category === "Medical Inhaler" && itemDef.ramCost > 0) {
    savedRamCost = itemDef.ramCost;
    itemDef.ramCost = 0;
  }

  const ok = window.BeltItems.useSlot(st, slotIdx, {
    logMsg: logMsg,
    hitEnemy: hitEnemy,
    applyStatusToUnit: applyStatusToUnit,
    tryShockChainArc: tryShockChainArc,
    autoTarget: autoTarget,
    checkClear: checkClear
  });

  if (savedRamCost !== null && itemDef) itemDef.ramCost = savedRamCost;

  if (ok) {
    if (itemDef) emitBattleTicker("[BELT] " + itemDef.icon + " " + itemDef.name.toUpperCase() + " ACTIVATED!", "green");
    if (window.Progression) {
      window.Progression.awardSkillXp(st, "engineer", 10, logMsg);
      if (window.Progression.getPerkRank(st, "tech_field_medic") && st.phase === "BATTLE") {
        st.block += 4;
        logMsg(">> [FIELD MEDIC] +4 BLK from Belt Item!");
      }
    }
    if (window.renderApp) window.renderApp();
  }
  return ok;
}

function handleEnemyKilledPerks(st, card, deadEnemy) {
  if (!window.Progression || !deadEnemy) return;
  const P = window.Progression;

  // Pain to Gain (Body Legend)
  if (P.getPerkRank(st, "bod_pain_to_gain") && st.block > 0) {
    st.hp = Math.min(st.maxHp, st.hp + 8);
    logMsg(">> [PAIN TO GAIN] Shielded kill: +8 HP!");
  }
  // Savage Sling (Body Legend)
  if (P.getPerkRank(st, "bod_savage_sling") && card.weaponClass === "Blunt") {
    const heal = Math.round(st.maxHp * 0.15);
    st.hp = Math.min(st.maxHp, st.hp + heal);
    st.enemies.filter(o => o !== deadEnemy && o.hp > 0).forEach(o => hitEnemy(o, 10));
    logMsg(">> [SAVAGE SLING] +" + heal + " HP & 10 AoE Blunt splash!");
  }
  // Slaughterhouse (Reflexes Legend)
  if (P.getPerkRank(st, "ref_slaughterhouse") && deadEnemy.status && deadEnemy.status.BLEED) {
    st.ram += 1;
    drawCards(1);
    logMsg(">> [SLAUGHTERHOUSE] Bleeding kill: +1 RAM & Draw 1!");
  }
  // Glutton for War (Tech Rookie)
  if (P.getPerkRank(st, "tech_glutton") && Math.random() < 0.20 && window.BeltItems) {
    window.BeltItems.addToBelt(st, "Frag Grenade", logMsg);
  }
  // Relic Limiter Removal
  if (P.hasRelic(st, "rel_limiter_rem") && card.weaponClass === "Blunt") {
    st.enemies.filter(o => o !== deadEnemy && o.hp > 0).forEach(o => hitEnemy(o, 6));
    logMsg(">> [RELIC: LIMITER REMOVAL] 6 AoE shockwave!");
  }
  // Engineer R60 EMP kill blast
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

  const ramBefore = st.ram;
  autoTarget();
  st.ram -= cost;
  st.cardsPlayedThisTurn = (st.cardsPlayedThisTurn || 0) + 1;

  const P = window.Progression;
  const pStats = P ? P.getDerivedStats(st) : { bonusCritChance: 0, bonusCritDmg: 0 };
  const pFlags = (st.prog && st.prog.combatFlags) ? st.prog.combatFlags : {};
  const buffs = window.BeltItems ? window.BeltItems.ensureCombatBuffs(st) : (st.combatBuffs || {});
  const e = st.enemies[st.targetIdx] || st.enemies.find(x => x.hp > 0);
  const eUid = e ? ("enemy-" + e.id) : null;
  let returnToHand = false;
  let didCrit = false;

  // Reinforced Tendons passive & Tailwind Legend perk
  if (hasCyberware(st, "reinforced_tendons") && st.cardsPlayedThisTurn % 4 === 0) {
    st.block += 4;
    logMsg(">> [REINFORCED TENDONS] 4th card evasion: +4 BLK");
  }
  if (P && P.getPerkRank(st, "ref_tailwind") && st.cardsPlayedThisTurn % 4 === 0 && !pFlags.tailwindUsedTurn) {
    pFlags.tailwindUsedTurn = true;
    st.ram += 1;
    logMsg(">> [TAILWIND] 4th card tempo: +1 RAM!");
  }
  if (P && P.getSkillRank(st, "shinobi") >= 40) st.block += 1;
  if (P && P.getSkillRank(st, "shinobi") >= 50 && st.cardsPlayedThisTurn === 3) drawCards(1);

  if (card.type === "WEAPON") {
    let critChance = 0.15 + (buffs.tempCritBonus || 0) + (pStats.bonusCritChance || 0);
    if (card.weaponClass === "Firearms" && hasCyberware(st, "ballistic_coprocessor")) critChance += 0.10;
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

    const isCrit = Math.random() < critChance;
    didCrit = isCrit;
    const wasAlive = e && e.hp > 0;

    let bonusDmg = buffs.tempBonusDmg || 0;
    if (card.weaponClass === "Firearms" && hasCyberware(st, "ballistic_coprocessor")) bonusDmg += 2;
    if ((card.weaponClass === "Edged" || card.weaponClass === "Blunt") && hasCyberware(st, "gorilla_arms_cw")) bonusDmg += 3;
    if (card.name === "M251s Ajax" && e && GANG_FACTIONS.includes(e.faction)) bonusDmg += 2;
    if (P && P.hasRelic(st, "rel_jailbreak") && (card.weaponClass === "Edged" || card.weaponClass === "Blunt")) bonusDmg += 3;

    let armorBroken = false;
    let stripAmt = card.stripArmor || 0;
    if (P && P.getPerkRank(st, "tech_bolt")) stripAmt += P.getPerkRank(st, "tech_bolt") * 2;
    if (P && P.hasRelic(st, "rel_vuln_analytic") && !pFlags.vulnUsedTurn) {
      pFlags.vulnUsedTurn = true;
      stripAmt += 4;
    }
    if (stripAmt > 0 && e) {
      const had = e.armor > 0;
      e.armor = Math.max(0, e.armor - stripAmt);
      if (had && e.armor <= 0) armorBroken = true;
    }

    let baseHit = (card.dmg || 0) + bonusDmg;
    let dmgMult = 1.0;

    if (card.name === "Satori" && e && e.status && e.status.BLEED) {
      baseHit += 6;
      logMsg("[///] SATORI HEMORRHAGE: +6 bonus DMG on Bleeding target!");
    }
    if (card.status === "SHOCK" && e && e.augmented) dmgMult *= 1.5;

    if (P) {
      if (P.getPerkRank(st, "cool_killer_inst") && st.turnNum === 1 && !pFlags.firstWeaponDoneTurn) dmgMult += 0.25;
      if (P.getPerkRank(st, "bod_juggernaut") && st.block > 0) dmgMult += 0.15;
      if (P.getPerkRank(st, "bod_wrecking_ball") && card.weaponClass === "Blunt" && pFlags.playedClothingBeforeWpn) {
        dmgMult += P.getPerkRank(st, "bod_wrecking_ball") * 0.15;
      }
      if (P.getPerkRank(st, "bod_die_die_die") && card.weaponClass === "Firearms" && st.ram <= 1) {
        dmgMult += P.getPerkRank(st, "bod_die_die_die") * 0.15;
      }
      if (P.getPerkRank(st, "int_smart_synergy") && card.weaponClass === "Firearms" && e && Object.keys(e.status || {}).length > 0) {
        dmgMult += 0.30;
      }
      if (P.getSkillRank(st, "solo") >= 20 && card.weaponClass === "Blunt") dmgMult += 0.20;
      if (P.getSkillRank(st, "shinobi") >= 45 && ((card.cost || 0) <= 1 || (card.hits || 1) > 1)) dmgMult += 0.20;
      if (P.getPerkRank(st, "ref_ready_reloaded") && card.weaponClass === "Firearms" && !pFlags.firstFirearmDoneTurn && ramBefore >= 2) {
        drawCards(1);
        if (P.getPerkRank(st, "ref_ready_reloaded") >= 2) baseHit += 2;
      }
      if (P.getPerkRank(st, "ref_lead_steel") && card.weaponClass === "Edged") {
        st.block += P.getPerkRank(st, "ref_lead_steel") * 2;
      }
    }

    let critMult = 2.0 + (pStats.bonusCritDmg || 0);
    if (P) {
      if (P.getPerkRank(st, "cool_deadeye") && st.hp >= Math.floor(st.maxHp * 0.75)) critMult += P.getPerkRank(st, "cool_deadeye") * 0.10;
      if (P.hasRelic(st, "rel_spatial_map") && card.weaponClass === "Edged") critMult += 0.25;
      if (P.hasRelic(st, "rel_machine_learn")) critMult += Math.min(5, pFlags.critsThisCombat || 0) * 0.10;
    }

    const scaledHit = Math.max(1, Math.round(baseHit * dmgMult));
    const hitDmg = isCrit ? Math.round(scaledHit * critMult) : scaledHit;
    if (isCrit) pFlags.critsThisCombat = (pFlags.critsThisCombat || 0) + 1;

    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", isCrit ? "crit" : (card.vfx || "slash"), isCrit);

    for (let h = 0; h < (card.hits || 1); h++) {
      const res = hitEnemy(e, hitDmg);
      if (res.armorBroken) armorBroken = true;
    }

    // Card inline Block (e.g., Reinforced Bat)
    if (card.block) st.block += card.block;

    // Execution thresholds (Spontaneous Obliteration / Finisher: Bladerunner)
    if (P && e && e.hp > 0 && e.tier !== "BOSS") {
      const hpRatio = e.hp / Math.max(1, e.maxHp);
      const oblit = P.getPerkRank(st, "bod_obliterate");
      const bladeF = P.getPerkRank(st, "ref_bladerunner");
      if (oblit > 0 && (card.weaponClass === "Blunt" || card.heavy) && hpRatio <= (0.10 + oblit * 0.04)) {
        e.hp = 0;
        logMsg("[*X*] OBLITERATE! Executed " + e.name + "!");
      } else if (bladeF > 0 && card.weaponClass === "Edged" && hpRatio <= (0.12 + bladeF * 0.03)) {
        e.hp = 0;
        const hAmt = Math.round(st.maxHp * 0.10);
        st.hp = Math.min(st.maxHp, st.hp + hAmt);
        logMsg("[///] BLADERUNNER FINISHER! Executed " + e.name + " (+" + hAmt + " HP)!");
      }
    }

    if (window.GameAudio) window.GameAudio.playWeaponCard(card, isCrit, armorBroken);

    // Kongou ricochet
    if (card.ricochetDmg && st.enemies) {
      const others = st.enemies.filter(o => o && o !== e && o.hp > 0);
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

    // Status applications + perk riders
    let extraBleed = 0;
    if (P && P.getPerkRank(st, "ref_slaughterhouse") && card.weaponClass === "Edged") extraBleed += 2;
    if (P && P.getSkillRank(st, "solo") >= 20 && card.weaponClass === "Blunt") extraBleed += 1;

    if (card.status && e) {
      const stCount = (card.stacks || 1) + (card.status === "BLEED" ? extraBleed : 0);
      applyStatusToUnit(e, card.status, stCount, false);
      if (card.status === "SHOCK") tryShockChainArc(e, hitDmg, stCount, card.quality || "Common", false);
    } else if (extraBleed > 0 && e && e.hp > 0) {
      applyStatusToUnit(e, "BLEED", extraBleed, false);
    }

    if (P && isCrit && P.getPerkRank(st, "cool_scorpion") && card.weaponClass === "Edged" && e && e.hp > 0) {
      applyStatusToUnit(e, "CONTAGION", P.getPerkRank(st, "cool_scorpion"), false);
    }

    // Relic Data Tunneling: spread status to other hostiles on hit
    if (P && P.hasRelic(st, "rel_data_tunnel") && e && Object.keys(e.status || {}).length > 0 && Math.random() < 0.40) {
      const firstSt = Object.keys(e.status)[0];
      st.enemies.filter(o => o !== e && o.hp > 0).forEach(o => applyStatusToUnit(o, firstSt, 1, false));
      logMsg(">> [RELIC: DATA TUNNELING] Spread " + firstSt + " to all hostiles!");
    }

    // Enemy Counter-Stance retaliation
    if (e && e.hp > 0 && e.counterDmg > 0) {
      let cd = e.counterDmg;
      if (st.block > 0) { const a = Math.min(st.block, cd); st.block -= a; cd -= a; }
      st.hp = Math.max(0, st.hp - cd);
      logMsg("<< [COUNTER] " + e.name + " retaliates for -" + cd + " HP!");
      if (window.GameAudio) window.GameAudio.playEvent("player_hit");
    }

    // Action Overlays (including ANM-069 directional MG/Heavy vertical vs SMG horizontal bullet sweeps)
    if (window.ActionOverlays && eUid) {
      const lethal = wasAlive && e.hp <= 0;
      if (isCrit || lethal) {
        window.ActionOverlays.trigger(eUid, "special", { variantIndex: 0, duration: 500 });
      } else if (card.heavy || card.cost >= 2) {
        window.ActionOverlays.trigger(eUid, "special", { variantIndex: 1, duration: 500 });
      }
      if (card.actionFx === "bullet" && card.bulletSweep) {
        window.ActionOverlays.triggerBulletSweep(eUid, card.bulletSweep, { count: Math.max(3, card.hits || 3) });
      } else if (card.actionFx) {
        window.ActionOverlays.trigger(eUid, card.actionFx, { duration: 500 });
        if ((card.hits || 1) > 1 && card.actionFx !== "shock") {
          window.ActionOverlays.trigger(eUid, card.status === "BLEED" ? "blood" : card.actionFx, { duration: 500 });
        }
      }
    }

    if (wasAlive && e && e.hp <= 0) handleEnemyKilledPerks(st, card, e);

    pFlags.firstWeaponDoneTurn = true;
    if (card.weaponClass === "Firearms") pFlags.firstFirearmDoneTurn = true;
    pFlags.playedClothingBeforeWpn = false;

    const strikeLine = isCrit
      ? ("[*X*] CRIT!! " + card.name.toUpperCase() + " -> " + (e ? e.name : "") + " -" + hitDmg + " DMG")
      : ("[===>] " + card.name.toUpperCase() + " -> " + (e ? e.name : "") + " -" + hitDmg + ((card.hits || 1) > 1 ? ("x" + card.hits) : "") + " DMG");
    logMsg(strikeLine);
    emitBattleTicker(strikeLine, isCrit ? "yellow" : "cyan");

  } else if (card.type === "CLOTHING") {
    if (window.fireVfx) window.fireVfx("v-vfx", "v-box", card.vfx || "shield", false);
    if (window.GameAudio) window.GameAudio.playEvent("clothing_block");

    let blk = card.block || 0;
    let drawAmt = card.draw || 0;
    if (P) {
      if (P.getSkillRank(st, "shinobi") >= 10) blk += 1;
      if (P.getSkillRank(st, "shinobi") >= 30) blk += 2;
    }
    if (hasCyberware(st, "kerenzikov") && !st.firstClothingPlayedThisTurn) {
      blk += 3;
      drawAmt += 1;
      st.firstClothingPlayedThisTurn = true;
      logMsg(">> [KERENZIKOV] +3 Bonus BLK & Draw 1");
    }
    st.block += blk;
    pFlags.playedClothingBeforeWpn = true;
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
    emitBattleTicker("[+ARMOR] " + card.name.toUpperCase() + " -> +" + blk + " BLK", "purple");

  } else if (card.type === "HACK") {
    st.firstHackPlayedInCombat = true;
    if (buffs.nextHackDiscount > 0) buffs.nextHackDiscount = 0;

    // Overclock Phenom perk: first hack each combat refunds +1 RAM
    if (P && P.getPerkRank(st, "int_overclock") && !pFlags.firstHackCombatDone) {
      pFlags.firstHackCombatDone = true;
      st.ram += 1;
      logMsg(">> [OVERCLOCK] First Quick Hack refund: +1 RAM!");
    }

    const hackFx = window.QUICK_HACK_FX && window.QUICK_HACK_FX[card.name];
    if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", card.vfx || "hack", false);
    if (window.GameAudio) window.GameAudio.playQuickHack(card.name);
    if (window.GameMusic) window.GameMusic.triggerNetHackSweep();

    let hackMult = 1.0;
    if (P) {
      if (P.getPerkRank(st, "int_overclock")) hackMult += P.getPerkRank(st, "int_overclock") * 0.10;
      if (P.getPerkRank(st, "int_hack_queue") && pFlags.hacksThisTurn >= 1) hackMult += P.getPerkRank(st, "int_hack_queue") * 0.15;
      if (P.getPerkRank(st, "int_queue_mastery") && pFlags.hacksThisTurn >= 2) hackMult += 0.20;
      if (P.getSkillRank(st, "netrunner") >= 45) hackMult += 0.15;
    }

    if (card.aoe) {
      st.enemies.forEach(x => {
        if (x.hp > 0) {
          if (card.stripArmor) x.armor = Math.max(0, x.armor - card.stripArmor);
          let d = card.dmg || 0;
          if (d > 0) {
            let em = hackMult;
            if (card.status === "SHOCK" && x.augmented) em *= 1.5;
            if (P && P.getPerkRank(st, "int_drone_hijack") && x.augmented) em += 0.25;
            d = Math.round(d * em);
            hitEnemy(x, d);
          }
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
      if (d > 0) {
        let em = hackMult;
        if (card.status === "SHOCK" && e.augmented) em *= 1.5;
        if (P && P.getPerkRank(st, "int_drone_hijack") && e.augmented) em += 0.25;
        if (P && P.getPerkRank(st, "int_embedded") && e.status && (e.status.PING || e.status.BLIND || e.status.MALFUNCTION)) {
          em += P.getPerkRank(st, "int_embedded") * 0.20;
        }
        if (card.name.indexOf("Short Circuit") === 0 && e.status && e.status.MALFUNCTION) {
          em += 0.25 * e.status.MALFUNCTION;
        }
        d = Math.round(d * em);
        hitEnemy(e, d);
      }

      if (card.status) {
        applyStatusToUnit(e, card.status, card.stacks || 1, false);
        if (card.status === "SHOCK") tryShockChainArc(e, d, card.stacks || 1, card.quality || "Common", false);
      }
      if (card.cancelIntent && window.EnemyAI) window.EnemyAI.cancelIntent(e, card.name.toUpperCase());
      if (card.cancelBuff && window.EnemyAI) window.EnemyAI.silenceBuffs(e);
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
      if (wasAlive && e.hp <= 0) handleEnemyKilledPerks(st, card, e);
      logDaemonUpload(card.name, e.name);
    }

    // Eye in the Sky perk: Ping grants +1 extra Draw & -1 next hack RAM
    if (P && card.name === "Ping" && P.getPerkRank(st, "int_eye_sky")) {
      drawCards(1);
      buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + 1;
    }

    pFlags.hacksThisTurn = (pFlags.hacksThisTurn || 0) + 1;
    if (card.nextTurnRam) buffs.nextTurnRamBonus = (buffs.nextTurnRamBonus || 0) + card.nextTurnRam;
    if (card.nextHackDiscount) buffs.nextHackDiscount = (buffs.nextHackDiscount || 0) + card.nextHackDiscount;
    if (card.draw) drawCards(card.draw);
  }

  if (P) P.onCardPlayedSkillXp(st, card, didCrit, logMsg);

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

  const P = window.Progression;
  // Slippery perk: 3+ cards played grants +4 Block at turn end
  if (P && P.getPerkRank(st, "ref_slippery") && (st.cardsPlayedThisTurn || 0) >= 3) {
    st.block += 4;
    logMsg(">> [SLIPPERY] High tempo evasion: +4 BLK");
  }

  // 1. Player end-of-turn belt tradeoffs
  if (window.BeltItems) {
    window.BeltItems.onTurnEnd(st, { logMsg: logMsg, applyStatusToUnit: applyStatusToUnit });
  }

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

  // 2. Enemy DoT ticks + Weighted Action Execution
  let incoming = 0;
  let lastActionFx = null;
  let lastAttacker = null;
  let lastEnemySweep = null;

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
      if (wasAlive && e.hp <= 0) {
        st.enemies.filter(o => o !== e && o.hp > 0).forEach(o => {
          applyStatusToUnit(o, "CONTAGION", 2, false);
          logMsg("[☣☣] CONTAGION SPREAD -> " + o.name + " (+2)");
        });
      }
    }

    if (e.hp <= 0) continue;

    const sweepHint = detectEnemyBulletSweep(e);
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
        if (sweepHint) lastEnemySweep = sweepHint;

        // Option B Juggernaut Entry Turn-1 Thorns
        if (P && st.turnNum === 1 && P.getPerkRank(st, "bod_juggernaut_ent") && e.hp > 0) {
          hitEnemy(e, 5);
          logMsg(">> [JUGGERNAUT ENTRY] Turn 1 Thorns: " + e.name + " -5 DMG!");
        }
      }
    }
  }

  if (incoming > 0 && P) {
    P.onPlayerDamaged(st, incoming, logMsg);
  }

  if (st.hp > 0 && st.hp < Math.ceil(st.maxHp * 0.30) && hasCyberware(st, "biomonitor") && !st.biomonitorUsedInCombat) {
    st.biomonitorUsedInCombat = true;
    st.hp = Math.min(st.maxHp, st.hp + 12);
    logMsg(">> [BIOMONITOR] Emergency adrenaline pump: +12 HP!");
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
  }

  if (st.hp <= 0 && hasCyberware(st, "second_heart") && !st.secondHeartUsedInRun) {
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

    let enemyEd = st.enemies.reduce((s, e) => s + (e.eddiesReward || 20), 0);
    const enemyXp = st.enemies.reduce((s, e) => s + (e.xpReward || 30), 0);

    // Solo Passive Skill Eddie bonus
    if (window.Progression) {
      const sr = window.Progression.getSkillRank(st, "solo");
      if (sr >= 25) enemyEd = Math.round(enemyEd * 1.25);
      else if (sr >= 5) enemyEd = Math.round(enemyEd * 1.10);
    }

    const ed = Math.max(30 + st.battleIdx * 8, enemyEd);
    const xp = Math.max(25 + st.battleIdx * 5, enemyXp);
    const scXp = Math.round(xp * (hasBoss ? 1.0 : (hasElite ? 0.85 : 0.6)));
    st.eddies += ed;
    st.xp += xp;

    if (window.Progression) {
      window.Progression.awardXp(st, xp, logMsg);
      window.Progression.awardStreetCred(st, scXp, logMsg);
      if (hasBoss) window.Progression.awardRelicPoints(st, 1, logMsg);
    }

    // Iconic Weapons Drop Restriction: Normal units NEVER drop Iconic cards
    const scTier = window.Progression ? window.Progression.getStreetCredTier(st) : null;
    const preferRare = !!(scTier && scTier.blackMarket);
    const eligible = (window.NCS_CATALOG && window.NCS_CATALOG.getDraftPool)
      ? window.NCS_CATALOG.getDraftPool(allowIconic, preferRare)
      : REWARD_POOL.filter(c => allowIconic || c.quality !== "Iconic");

    const pool = shuffle(eligible).slice(0, 3);
    st.victory = {
      ed: ed,
      xp: xp,
      scXp: scXp,
      allowIconic: allowIconic,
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
  if (window.Progression) {
    window.Progression.awardStreetCred(st, opt.kind === "MAIN" ? 55 : 40, logMsg);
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

    const scStats = window.Progression ? window.Progression.getDerivedStats(st) : { extraGigHubPicks: 0 };
    if (opt.kind === "MAIN") {
      st.mainIdx++;
      st.postHeistFree = !!(opt.quest.postHeistFree || opt.quest.allHubsAllowed);
      st.hubs = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica"];
      st.hubPicks = st.postHeistFree ? 3 : (opt.quest.pickCount || 1);
    } else {
      st.postHeistFree = false;
      st.hubs = ["Viktor's Clinic", "V's Apartment", "Misty's Esoterica"];
      st.hubPicks = 1 + (scStats.extraGigHubPicks || 0);
    }
    st.activeHub = st.hubs[0];
    st.hubsUsed = [];
    st.phase = "HUB";
  }
  if (window.GameMusic) window.GameMusic.syncToState(st);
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
    if (window.GameMusic) window.GameMusic.syncToState(st);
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
  if (window.GameMusic) window.GameMusic.triggerRelicGlitch(1100);
  logMsg("[░▒▓] RELIC GLITCH T" + st.glitchTier + " ACTIVE");
  emitBattleTicker("[░▒▓] RELIC GLITCH T" + st.glitchTier + " ACTIVE", "pink");
  applyTurnRelicGlitch();
  if (window.renderApp) window.renderApp();
}
