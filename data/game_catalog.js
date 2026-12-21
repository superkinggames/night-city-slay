// ============================================================================
// NIGHT CITY SLAY // GAME CATALOG DATA MODULE (data/game_catalog.js)
// Pure data module — lifepaths, decks, reward pool, belt consumables,
// cyberware implants, Act 1 sequential quests, and rollable side gigs.
// Synced to CP - MDS (Weapons, Clothing, Quick Hacks, Cyberware, Items, Quests).
// Edit stats, costs, or rewards here without risking logic drift in engine.js.
// ============================================================================
window.NCS_CATALOG = (() => {
  // Quality-based Shock 35% Chain Arc scaling (Status Effects & Attacks!D4)
  const SHOCK_ARC_SCALING = {
    Common:   { dmgMult: 0.00, stackMode: "one"  }, // 1 stack only, 0 arc dmg
    Uncommon: { dmgMult: 0.35, stackMode: "one"  }, // 35% dmg + 1 stack
    Rare:     { dmgMult: 0.65, stackMode: "half" }, // 65% dmg + ceil(stacks/2)
    Epic:     { dmgMult: 0.85, stackMode: "full" }, // 85% dmg + full stacks
    Iconic:   { dmgMult: 1.00, stackMode: "full" }  // 100% full dmg + full stacks
  };

  // Starter Lifepath origins (Core Mechanics & Weapons)
  const LIFEPATHS = {
    Corpo: {
      label: "Corpo (Firearms)",
      hpBonus: 0,
      weaponClass: "Firearms",
      heistReward: "Kongou",
      weapons: [
        {
          name: "Arasaka Unity", type: "WEAPON", weaponClass: "Firearms", quality: "Common",
          cost: 1, dmg: 8, hits: 1, vfx: "slash", actionFx: "bullet",
          desc: "8 DMG. Reliable Corpo sidearm."
        },
        {
          name: "Militech Saratoga", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon",
          cost: 1, dmg: 5, hits: 2, status: "BLEED", stacks: 2, vfx: "burst", actionFx: "bullet",
          desc: "5x2 DMG, +2 BLEED."
        }
      ]
    },
    "Street Kid": {
      label: "Street Kid (Edged)",
      hpBonus: 0,
      weaponClass: "Edged",
      heistReward: "Satori",
      weapons: [
        {
          name: "Street Katana", type: "WEAPON", weaponClass: "Edged", quality: "Uncommon",
          cost: 1, dmg: 9, hits: 1, status: "BLEED", stacks: 2, vfx: "slash", actionFx: "blood",
          desc: "9 DMG, +2 BLEED."
        },
        {
          name: "Punknife", type: "WEAPON", weaponClass: "Edged", quality: "Common",
          cost: 1, dmg: 6, hits: 1, status: "BLEED", stacks: 2, vfx: "slash", actionFx: "blood",
          desc: "6 DMG, +2 BLEED."
        }
      ]
    },
    Nomad: {
      label: "Nomad (Blunt)",
      hpBonus: 10,
      weaponClass: "Blunt",
      heistReward: "Nehan",
      weapons: [
        {
          name: "Reinforced Pipe", type: "WEAPON", weaponClass: "Blunt", quality: "Uncommon",
          cost: 1, dmg: 9, hits: 1, status: "SHOCK", stacks: 2, vfx: "shock", actionFx: "shock",
          desc: "9 DMG, +2 SHOCK (35% Arc)."
        },
        {
          name: "Neon Bat", type: "WEAPON", weaponClass: "Blunt", quality: "Common",
          cost: 1, dmg: 11, hits: 1, vfx: "burst", actionFx: "impact",
          desc: "11 DMG blunt."
        }
      ]
    }
  };

  // Shared starting cards added to every Lifepath deck
  const BASE_DECK = [
    { name: "Edgerunner Jacket", type: "CLOTHING", quality: "Common", cost: 1, block: 6, draw: 1, vfx: "shield", desc: "+6 BLK, Draw 1." },
    { name: "Subdermal Vest",    type: "CLOTHING", quality: "Common", cost: 1, block: 7, vfx: "shield", desc: "+7 BLK." },
    { name: "Ping",              type: "HACK",     quality: "Common", cost: 0, draw: 1, status: "PING", stacks: 1, aoe: true, vfx: "ping", desc: "+1 PING (All), Draw 1." },
    { name: "Short Circuit",     type: "HACK",     quality: "Common", cost: 1, dmg: 8, status: "SHOCK", stacks: 2, vfx: "shock", actionFx: "shock", desc: "8 DMG, +2 SHOCK (35% Arc)." },
    { name: "Overheat",          type: "HACK",     quality: "Common", cost: 1, dmg: 6, status: "BURN", stacks: 3, vfx: "burn", actionFx: "explode", desc: "6 DMG, +3 BURN." }
  ];

  // Quest-specific named card rewards (CP - MDS Quests & Weapons)
  const QUEST_REWARD_CARDS = {
    "Kongou": {
      name: "Kongou", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic",
      cost: 1, dmg: 7, hits: 1, ricochetDmg: 5, vfx: "burst", actionFx: "bullet",
      desc: "7 DMG + ricochets 5 DMG to another enemy."
    },
    "Satori": {
      name: "Satori", type: "WEAPON", weaponClass: "Edged", quality: "Iconic",
      cost: 2, dmg: 14, hits: 1, status: "BLEED", stacks: 4, vfx: "slash", actionFx: "blood", heavy: true,
      desc: "14 DMG, +4 BLEED (Hemorrhage vs Bleeding)."
    },
    "Nehan": {
      name: "Nehan", type: "WEAPON", weaponClass: "Edged", quality: "Iconic",
      cost: 1, dmg: 5, hits: 1, status: "BLEED", stacks: 3, vfx: "slash", actionFx: "blood",
      desc: "5 DMG, +3 BLEED (Satori synergy)."
    },
    "M251s Ajax": {
      name: "M251s Ajax", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon",
      cost: 2, dmg: 5, hits: 2, stripArmor: 3, vfx: "burst", actionFx: "bullet", heavy: true,
      desc: "5x2 DMG, Strip 3 ARM (+2 DMG vs Gangs)."
    }
  };

  // Draftable battle & gig card reward pool (Weapons, Quick Hacks, Clothing)
  const REWARD_POOL = [
    QUEST_REWARD_CARDS["Satori"],
    QUEST_REWARD_CARDS["Kongou"],
    QUEST_REWARD_CARDS["Nehan"],
    QUEST_REWARD_CARDS["M251s Ajax"],
    { name: "Tinker Bell",           type: "WEAPON",   weaponClass: "Blunt", quality: "Iconic",   cost: 1, dmg: 10, hits: 1, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "10 DMG, +3 SHOCK (Iconic Full Arc)." },
    { name: "Gorilla Arms",          type: "WEAPON",   weaponClass: "Blunt", quality: "Rare",     cost: 1, dmg: 7,  hits: 2, status: "BURN", stacks: 2, vfx: "burn", actionFx: "explode", desc: "7x2 DMG, +2 BURN." },
    { name: "Iconic Crowbar",        type: "WEAPON",   weaponClass: "Blunt", quality: "Rare",     cost: 1, dmg: 9,  hits: 1, stripArmor: 8, vfx: "burst", actionFx: "impact", desc: "Strip 8 ARM, 9 DMG." },
    { name: "Electric Baton Gamma",  type: "WEAPON",   weaponClass: "Blunt", quality: "Iconic",   cost: 1, dmg: 7,  hits: 1, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "7 DMG, +3 SHOCK (Iconic Full Arc)." },
    { name: "Short Circuit Mk.4",    type: "HACK",     quality: "Epic",     cost: 1, dmg: 12, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "12 DMG, +3 SHOCK (Epic Arc)." },
    { name: "Contagion",             type: "HACK",     quality: "Rare",     cost: 2, dmg: 7,  aoe: true, status: "CONTAGION", stacks: 2, vfx: "hack", actionFx: "explode", heavy: true, desc: "7 AoE, +2 CONTAGION." },
    { name: "Synapse Burnout",       type: "HACK",     quality: "Epic",     cost: 2, dmg: 15, refundOnKill: 2, vfx: "hack", actionFx: "shock", heavy: true, desc: "15 Neural DMG (+2 RAM on kill)." },
    { name: "Reboot Optics",         type: "HACK",     quality: "Uncommon", cost: 1, status: "BLIND", stacks: 1, vfx: "hack", actionFx: "shock", desc: "Apply BLIND 1T (-50% enemy DMG)." },
    { name: "Cyberware Malfunction", type: "HACK",     quality: "Rare",     cost: 1, stripArmor: 10, status: "MALFUNCTION", stacks: 2, vfx: "hack", actionFx: "shock", desc: "Strip 10 ARM, MALFUNCTION 2T." },
    { name: "Cripple Movement",      type: "HACK",     quality: "Common",   cost: 1, dmg: 4, status: "BLIND", stacks: 1, vfx: "hack", actionFx: "impact", desc: "4 DMG, Disrupt melee/charge." },
    { name: "Bait",                  type: "HACK",     quality: "Common",   cost: 0, stripArmor: 4, draw: 1, vfx: "ping", desc: "Strip 4 ARM, Draw 1." },
    { name: "Sonic Shock",           type: "HACK",     quality: "Uncommon", cost: 1, stripArmor: 5, cancelBuff: true, vfx: "hack", desc: "Strip 5 ARM, silence enemy buffs." },
    { name: "Memory Wipe",           type: "HACK",     quality: "Rare",     cost: 2, cancelIntent: true, vfx: "hack", desc: "Reset target intent this turn." },
    { name: "Request Backup",        type: "HACK",     quality: "Uncommon", cost: 1, cancelIntent: true, nextTurnRam: 1, vfx: "hack", desc: "Skip target action, +1 RAM next turn." },
    { name: "Detonate Grenade",      type: "HACK",     quality: "Iconic",   cost: 3, dmg: 22, aoe: true, nextHackDiscount: 2, vfx: "burn", actionFx: "explode", heavy: true, desc: "22 AoE DMG, next Hack -2 RAM." },
    { name: "Arasaka Tactical Vest", type: "CLOTHING", quality: "Rare",     cost: 2, block: 14, retainBlock: true, vfx: "shield", desc: "+14 BLK, Retain unused BLK." },
    { name: "Reinforced Exo-Jacks",  type: "CLOTHING", quality: "Uncommon", cost: 1, block: 6, draw: 1, nextTurnRam: 1, vfx: "shield", desc: "+6 BLK, Draw 1, +1 RAM next turn." },
    { name: "Netrunner Suit",        type: "CLOTHING", quality: "Uncommon", cost: 1, block: 5, nextHackDiscount: 1, vfx: "shield", desc: "+5 BLK, Next Hack -1 RAM." },
    { name: "Trauma Synth-Vest",     type: "CLOTHING", quality: "Uncommon", cost: 1, block: 7, healBelowHalf: 4, vfx: "shield", desc: "+7 BLK; Heal 4 HP if <50% HP." },
    { name: "Optical Camo Cloak",    type: "CLOTHING", quality: "Rare",     cost: 2, block: 10, dodgeHalf: true, vfx: "shield", desc: "+10 BLK, -50% enemy DMG this turn." }
  ];

  // All 11 Belt Consumables (CP - MDS Items tab — resolves Items!J8 runtime gap)
  const BELT_ITEMS = {
    "Black Lace": {
      id: "black_lace", name: "Black Lace", category: "Combat Stim", rarity: "Rare",
      cost: 65, ramCost: 0, icon: "[!BL!]", inCombatOnly: true,
      desc: "Heal 8 HP & +2 Attack DMG this turn.",
      tradeoff: "+2 self-BLEED at turn end.",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { heal: 8, tempBonusDmg: 2, selfStatusEndTurn: { key: "BLEED", stacks: 2 } }
    },
    "MaxDoc Mk.1": {
      id: "maxdoc_mk1", name: "MaxDoc Mk.1", category: "Medical Inhaler", rarity: "Common",
      cost: 40, ramCost: 1, icon: "[+HP+]", inCombatOnly: false,
      desc: "Restore 20 HP (costs 1 RAM in combat).",
      tradeoff: "1 RAM cost mid-combat.",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { heal: 20 }
    },
    "Bounce Back Mk.1": {
      id: "bounce_back_mk1", name: "Bounce Back Mk.1", category: "Medical Inhaler", rarity: "Common",
      cost: 45, ramCost: 0, icon: "[~HP~]", inCombatOnly: true,
      desc: "Regenerate 6 HP at turn start for 3 turns.",
      tradeoff: "No instant burst heal.",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { regenPerTurn: 6, regenTurns: 3 }
    },
    "Frag Grenade": {
      id: "frag_grenade", name: "Frag Grenade", category: "Throwable", rarity: "Common",
      cost: 35, ramCost: 0, icon: "(*o*)", inCombatOnly: true,
      desc: "Deal 14 physical DMG to all enemies.",
      tradeoff: "Ignores single-target buffs.",
      sfxEvent: "item_frag", vfxType: "burn", actionFx: "explode",
      effect: { aoeDmg: 14, comicFlash: true }
    },
    "EMP Grenade": {
      id: "emp_grenade", name: "EMP Grenade", category: "Throwable", rarity: "Uncommon",
      cost: 55, ramCost: 0, icon: "[⚡*⚡]", inCombatOnly: true,
      desc: "10 AoE DMG + 2 SHOCK (Uncommon 35% Arc).",
      tradeoff: "Strips 4 of your current Block.",
      sfxEvent: "item_emp", vfxType: "shock", actionFx: "shock",
      effect: { aoeDmg: 10, aoeStatus: "SHOCK", aoeStacks: 2, shockQuality: "Uncommon", stripSelfBlock: 4 }
    },
    "Capacity Booster": {
      id: "capacity_booster", name: "Capacity Booster", category: "Combat Booster", rarity: "Uncommon",
      cost: 80, ramCost: 0, icon: "[+RAM]", inCombatOnly: true,
      desc: "+1 Max RAM for this combat (+1 RAM now).",
      tradeoff: "-1 Card Draw next turn.",
      sfxEvent: "item_ram_jolt", vfxType: "itemRam",
      effect: { combatMaxRam: 1, gainRam: 1, nextTurnDrawPenalty: 1 }
    },
    "Militech Credchip": {
      id: "militech_credchip", name: "Militech Credchip", category: "Quest / Currency", rarity: "Rare",
      cost: 0, ramCost: 0, icon: "[$CHIP$]", inCombatOnly: false,
      desc: "Redeem for +150 E$ & add Synapse Burnout to deck.",
      tradeoff: "Single use.",
      sfxEvent: "victory", vfxType: "itemRam",
      effect: { eddies: 150, grantCard: "Synapse Burnout" }
    },
    "Breach Shard": {
      id: "breach_shard", name: "Breach Shard", category: "Data Shard", rarity: "Uncommon",
      cost: 50, ramCost: 0, icon: "[0x1F]", inCombatOnly: true,
      desc: "All Quick Hacks cost -1 RAM this turn.",
      tradeoff: "Single use.",
      sfxEvent: "item_ram_jolt", vfxType: "hack",
      effect: { turnHackDiscount: 1 }
    },
    "Tyrosine Injector": {
      id: "tyrosine_injector", name: "Tyrosine Injector", category: "Combat Booster", rarity: "Uncommon",
      cost: 50, ramCost: 0, icon: "[+INJ]", inCombatOnly: true,
      desc: "+20% Crit Chance & +2 Attack DMG this turn.",
      tradeoff: "Single use per combat.",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { tempCritBonus: 0.20, tempBonusDmg: 2 }
    },
    "Health Booster": {
      id: "health_booster", name: "Health Booster", category: "Combat Booster", rarity: "Common",
      cost: 45, ramCost: 0, icon: "[+MHP]", inCombatOnly: true,
      desc: "+10 Max HP for combat & heal 10 HP.",
      tradeoff: "Bonus Max HP expires after combat.",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { combatMaxHp: 10, heal: 10 }
    },
    "RAM Jolt": {
      id: "ram_jolt", name: "RAM Jolt", category: "Combat Booster", rarity: "Uncommon",
      cost: 55, ramCost: 0, icon: "[⚡RAM]", inCombatOnly: true,
      desc: "Immediately gain +2 RAM this turn.",
      tradeoff: "Take 2 Burn DMG at turn end.",
      sfxEvent: "item_ram_jolt", vfxType: "itemRam",
      effect: { gainRam: 2, selfBurnDmgEndTurn: 2 }
    }
  };

  // All 11 Cyberware Implants (CP - MDS Cyberware tab)
  const CYBERWARE_CATALOG = [
    { id: "basic_kiroshi_optics", name: "Basic Kiroshi Optics", slot: "Face / Eyes", rarity: "Starter", unlockLevel: 1, cost: 60, icon: "(O-O)", desc: "Reveals exact enemy intent values and status thresholds." },
    { id: "ballistic_coprocessor", name: "Ballistic Coprocessor", slot: "Hands", rarity: "Common", unlockLevel: 1, cost: 75, icon: "[>|*|<]", desc: "Firearms deal +2 bonus DMG and gain +10% Crit chance." },
    { id: "subdermal_armor", name: "Subdermal Armor", slot: "Integumentary", rarity: "Common", unlockLevel: 1, cost: 80, icon: "[####]", desc: "Start every combat with 6 Block automatically." },
    { id: "biomonitor", name: "Biomonitor", slot: "Circulatory", rarity: "Common", unlockLevel: 1, cost: 90, icon: "[<3]", desc: "Once/combat: when HP falls below 30%, heal 12 HP." },
    { id: "tetratronic_rippler", name: "Tetratronic Rippler", slot: "Operating System", rarity: "Rare", unlockLevel: 2, cost: 140, icon: "[||||]", desc: "First Quick Hack played each combat costs 0 RAM." },
    { id: "gorilla_arms_cw", name: "Gorilla Arms", slot: "Arms", rarity: "Uncommon", unlockLevel: 2, cost: 110, icon: "[===o)", desc: "All Edged & Blunt Melee Weapons deal +3 bonus DMG." },
    { id: "sandevistan", name: "Sandevistan", slot: "Operating System", rarity: "Iconic", unlockLevel: 3, cost: 200, icon: ">>>⚡<<<", desc: "Every 3rd turn: +2 RAM and Draw 2 extra cards." },
    { id: "kerenzikov", name: "Kerenzikov", slot: "Nervous System", rarity: "Rare", unlockLevel: 3, cost: 135, icon: "(>>*<<)", desc: "First Clothing card each turn grants +3 Block & Draw 1." },
    { id: "reinforced_tendons", name: "Reinforced Tendons", slot: "Legs", rarity: "Rare", unlockLevel: 4, cost: 130, icon: "|/ \\ |", desc: "Every 4th card played grants +4 Block." },
    { id: "relic_biochip", name: "Relic Biochip (Johnny)", slot: "Neural / Unique", rarity: "Boss", unlockLevel: 5, cost: 0, icon: "[~<J>~]", desc: "Start combat with 0-cost Silverhand Malorian; -1 Max HP/floor." },
    { id: "second_heart", name: "Second Heart", slot: "Circulatory", rarity: "Iconic", unlockLevel: 7, cost: 240, icon: "<3+3>", desc: "Once/run: survive fatal damage and revive at 25% Max HP." }
  ];

  // Act 1 Sequential Main Quests (CP - MDS Quests tab)
  const MAIN_QUESTS = [
    {
      id: "q1", name: "1. The Rescue", location: "Scavenger Den", district: "Japantown",
      faction: "Scavengers", battles: 5, elite: null, boss: "Cyber-Butcher",
      pickCount: 1, allHubsAllowed: false, rewardItem: "MaxDoc Mk.1"
    },
    {
      id: "q2", name: "2. The Ripperdoc", location: "Viktor's Clinic", district: "Watson",
      faction: "Maelstrom", battles: 3, elite: null, boss: null,
      pickCount: 3, allHubsAllowed: true,
      shopCyberware: ["Basic Kiroshi Optics", "Ballistic Coprocessor", "Subdermal Armor"]
    },
    {
      id: "q3", name: "3. The Pickup", location: "All Foods Factory", district: "Watson",
      faction: "Maelstrom", battles: 7, elite: "Dum Dum", boss: "Royce",
      pickCount: 1, allHubsAllowed: false, rewardItem: "Black Lace"
    },
    {
      id: "q4", name: "4. The Heist", location: "Konpeki Plaza", district: "Watson",
      faction: "Arasaka", battles: 9, elite: "Arasaka Armored Enforcer", boss: "Arasaka Heavy Mech",
      pickCount: 3, allHubsAllowed: true, postHeistFree: true,
      lifepathRewardCard: { Corpo: "Kongou", "Street Kid": "Satori", Nomad: "Nehan" }
    }
  ];

  // All 9 Act 1 Rollable Unnumbered Quests (Gigs & NCPD Assaults — CP - MDS Quests tab)
  const SIDE_GIGS = [
    {
      id: "g1", name: "Assault: Pinewood St.", location: "Pinewood Street", district: "Watson",
      faction: "Tyger Claws", battles: 3, elite: "Tyger Claws Blitzer", boss: "Hiroto Saiki",
      rewardItem: "Tyrosine Injector"
    },
    {
      id: "g2", name: "Gig: Hippocratic Oath", location: "Clean Cut Clinic", district: "Watson",
      faction: "Maelstrom", battles: 4, elite: "Hans Otto", boss: null,
      rewardItem: "Bounce Back Mk.1"
    },
    {
      id: "g3", name: "Gig: Many Ways to Skin a Cat", location: "Revere Courier Services", district: "Watson",
      faction: "Tyger Claws", battles: 4, elite: "Sobotka", boss: null,
      rewardItem: "Breach Shard"
    },
    {
      id: "g4", name: "Gig: Monster Hunt", location: "Ho-Oh Club", district: "Watson",
      faction: "Tyger Claws", battles: 5, elite: "Tyger Claws Blitzer", boss: "Jotaro Shobo",
      rewardEddies: 150, rewardItem: "Frag Grenade"
    },
    {
      id: "g5", name: "Gig: Rite of Passage", location: "HeavenMed Clinic", district: "Watson",
      faction: "Maelstrom", battles: 4, elite: "Othmar Brasi", boss: "Brandon Frost",
      rewardEddies: 120, rewardItem: "EMP Grenade"
    },
    {
      id: "g6", name: "Gig: Playing for Keeps", location: "Kashuu Hanten Bar", district: "Watson",
      faction: "Tyger Claws", battles: 4, elite: null, boss: "Keisuke Kagawa",
      rewardEddies: 100
    },
    {
      id: "g7", name: "Assault: Charter St.", location: "Charter Street", district: "Watson",
      faction: "Tyger Claws", battles: 3, elite: "Tyger Claws Blitzer", boss: null,
      rewardItem: "Health Booster"
    },
    {
      id: "g8", name: "Assault: Charter St. Industrial", location: "Industrial Site", district: "Watson",
      faction: "Scavengers", secondaryFaction: "Tyger Claws", battles: 4, elite: "Tyger Claws Blitzer", boss: "Peter Upmann (Scav Ripper)",
      rewardCard: "M251s Ajax"
    },
    {
      id: "g9", name: "Assault: Malley Place", location: "Roof Top", district: "Watson",
      faction: "Tyger Claws", battles: 3, elite: "Tyger Claws Blitzer", boss: null,
      rewardItem: "RAM Jolt"
    }
  ];

  // Read-only helper lookups
  function getBeltItem(nameOrId) {
    if (!nameOrId) return null;
    if (BELT_ITEMS[nameOrId]) return BELT_ITEMS[nameOrId];
    const low = String(nameOrId).toLowerCase();
    return Object.values(BELT_ITEMS).find(x => x.id === low || x.name.toLowerCase() === low) || null;
  }

  function getCyberware(nameOrId) {
    if (!nameOrId) return null;
    const low = String(nameOrId).toLowerCase();
    return CYBERWARE_CATALOG.find(c => c.id === low || c.name.toLowerCase() === low) || null;
  }

  function getQuestRewardCard(name) {
    if (!name) return null;
    if (QUEST_REWARD_CARDS[name]) return { ...QUEST_REWARD_CARDS[name] };
    const found = REWARD_POOL.find(c => c.name === name);
    return found ? { ...found } : null;
  }

  function listBeltItemNames() {
    return Object.keys(BELT_ITEMS);
  }

  return {
    SHOCK_ARC_SCALING,
    LIFEPATHS,
    BASE_DECK,
    QUEST_REWARD_CARDS,
    REWARD_POOL,
    BELT_ITEMS,
    CYBERWARE_CATALOG,
    MAIN_QUESTS,
    SIDE_GIGS,
    getBeltItem,
    getCyberware,
    getQuestRewardCard,
    listBeltItemNames
  };
})();
