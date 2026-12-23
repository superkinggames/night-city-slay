// ============================================================================
// NIGHT CITY SLAY // GAME CATALOG DATA MODULE (data/game_catalog.js)
// Pure data module — lifepaths, decks, reward pool, quality-scaled Sweep
// cleave & Shock Chain Arc tables, all 11 Belt Consumables (mapped to exact
// assets/items/ 22x16 JSONs), Act 1 sequential quests, and rollable side gigs.
// Cyberware (118 implants) -> data/cyberware_catalog.js (window.NCS_CYBERWARE)
// Tarot (10 Major Arcana)  -> data/tarot_catalog.js     (window.NCS_TAROT)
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

  // Quality-based Sweep Weapon Multi-Target Scaling (Core Mechanics!A74 / ANM-069)
  // Common (lowest) = 1 enemy (primary only); Iconic = all living enemies
  const SWEEP_TARGETS_BY_QUALITY = {
    Common:   1,
    Starter:  1,
    Uncommon: 2,
    Rare:     3,
    Epic:     4,
    Iconic:   99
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
          bulletSweep: "smg",
          desc: "5x2 SMG sweep (hits 2 foes), +2 BLEED."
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
      cost: 2, dmg: 5, hits: 2, stripArmor: 3, vfx: "burst", actionFx: "bullet",
      bulletSweep: "heavy", heavy: true,
      desc: "5x2 AR sweep (hits 2 foes), Strip 3 ARM (+2 vs Gangs)."
    }
  };

  // Draftable battle & gig card reward pool (Weapons, Quick Hacks, Clothing)
  // Iconic drops are strictly gated to Boss & noted Elite encounters at 0.5x chance
  const REWARD_POOL = [
    // --- Standard / Non-Iconic Weapons (Normal, Elite & Boss drafts) ---
    QUEST_REWARD_CARDS["M251s Ajax"],
    { name: "Pulsar SMG",            type: "WEAPON",   weaponClass: "Firearms", quality: "Common",   cost: 1, dmg: 3,  hits: 3, vfx: "burst", actionFx: "bullet", bulletSweep: "smg", desc: "3x3 SMG sweep (1 target)." },
    { name: "Saratoga Mk.2",         type: "WEAPON",   weaponClass: "Firearms", quality: "Rare",     cost: 1, dmg: 3,  hits: 4, status: "BLEED", stacks: 1, vfx: "burst", actionFx: "bullet", bulletSweep: "smg", desc: "3x4 SMG sweep (hits 3 foes), +1 BLEED." },
    { name: "Masamune Rifle",        type: "WEAPON",   weaponClass: "Firearms", quality: "Uncommon", cost: 2, dmg: 5,  hits: 3, vfx: "burst", actionFx: "bullet", bulletSweep: "heavy", heavy: true, desc: "5x3 AR vertical sweep (hits 2 foes)." },
    { name: "Defender LMG",          type: "WEAPON",   weaponClass: "Firearms", quality: "Rare",     cost: 2, dmg: 4,  hits: 4, stripArmor: 4, vfx: "burst", actionFx: "bullet", bulletSweep: "heavy", heavy: true, desc: "4x4 Heavy MG sweep (hits 3 foes), Strip 4 ARM." },
    { name: "G-58 Dian Mk.4",        type: "WEAPON",   weaponClass: "Firearms", quality: "Epic",     cost: 2, dmg: 4,  hits: 3, vfx: "burst", actionFx: "bullet", bulletSweep: "smg", desc: "4x3 Smart SMG sweep (hits 4 foes)." },
    { name: "Combat Knife",          type: "WEAPON",   weaponClass: "Edged",    quality: "Rare",     cost: 1, dmg: 7,  hits: 1, status: "BLEED", stacks: 3, vfx: "slash", actionFx: "blood", desc: "7 DMG, +3 BLEED." },
    { name: "Katana Mk.3",           type: "WEAPON",   weaponClass: "Edged",    quality: "Rare",     cost: 1, dmg: 10, hits: 1, status: "BLEED", stacks: 3, vfx: "slash", actionFx: "blood", desc: "10 DMG, +3 BLEED." },
    { name: "Crowbar",               type: "WEAPON",   weaponClass: "Blunt",    quality: "Common",   cost: 1, dmg: 6,  hits: 1, stripArmor: 5, vfx: "burst", actionFx: "impact", desc: "Strip 5 ARM, 6 DMG." },
    { name: "Electric Baton",        type: "WEAPON",   weaponClass: "Blunt",    quality: "Uncommon", cost: 1, dmg: 7,  hits: 1, status: "SHOCK", stacks: 2, vfx: "shock", actionFx: "shock", desc: "7 DMG, +2 SHOCK (Uncommon Arc)." },
    { name: "Gorilla Arms",          type: "WEAPON",   weaponClass: "Blunt",    quality: "Rare",     cost: 1, dmg: 7,  hits: 2, status: "BURN", stacks: 2, vfx: "burn", actionFx: "explode", desc: "7x2 DMG, +2 BURN." },
    { name: "Reinforced Bat",        type: "WEAPON",   weaponClass: "Blunt",    quality: "Rare",     cost: 2, dmg: 11, hits: 1, block: 4, vfx: "burst", actionFx: "impact", heavy: true, desc: "11 DMG, +4 BLK." },

    // --- Iconic Weapons (BOSS & SHEET-NOTED ELITE DROPS ONLY • 0.5x RANDOM WEIGHT) ---
    QUEST_REWARD_CARDS["Satori"],
    QUEST_REWARD_CARDS["Kongou"],
    QUEST_REWARD_CARDS["Nehan"],
    { name: "Fenrir",                type: "WEAPON",   weaponClass: "Firearms", quality: "Iconic",   cost: 2, dmg: 4,  hits: 3, status: "BURN", stacks: 2, vfx: "burn", actionFx: "bullet", bulletSweep: "smg", desc: "4x3 SMG sweep (ALL foes), +2 BURN." },
    { name: "Tinker Bell",           type: "WEAPON",   weaponClass: "Blunt",    quality: "Iconic",   cost: 1, dmg: 10, hits: 1, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "10 DMG, +3 SHOCK (Iconic Full Arc)." },
    { name: "Electric Baton Gamma",  type: "WEAPON",   weaponClass: "Blunt",    quality: "Iconic",   cost: 1, dmg: 7,  hits: 1, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "7 DMG, +3 SHOCK (Iconic Full Arc)." },

    // --- Quick Hacks ---
    { name: "Short Circuit Mk.4",    type: "HACK",     quality: "Epic",     cost: 1, dmg: 12, status: "SHOCK", stacks: 3, vfx: "shock", actionFx: "shock", desc: "12 DMG, +3 SHOCK (Epic Arc)." },
    { name: "Contagion",             type: "HACK",     quality: "Rare",     cost: 2, dmg: 7,  aoe: true, status: "CONTAGION", stacks: 2, vfx: "hack", actionFx: "explode", heavy: true, desc: "7 AoE, +2 CONTAGION (organic)." },
    { name: "Synapse Burnout",       type: "HACK",     quality: "Epic",     cost: 2, dmg: 15, refundOnKill: 2, vfx: "hack", actionFx: "shock", heavy: true, desc: "15 Neural DMG (+2 RAM on kill)." },
    { name: "Reboot Optics",         type: "HACK",     quality: "Uncommon", cost: 1, status: "BLIND", stacks: 1, vfx: "hack", actionFx: "shock", desc: "Apply BLIND 1T (-50% enemy DMG)." },
    { name: "Cyberware Malfunction", type: "HACK",     quality: "Rare",     cost: 1, stripArmor: 10, status: "MALFUNCTION", stacks: 2, vfx: "hack", actionFx: "shock", desc: "Strip 10 ARM, MALFUNCTION 2T." },
    { name: "Cripple Movement",      type: "HACK",     quality: "Common",   cost: 1, dmg: 4, status: "BLIND", stacks: 1, vfx: "hack", actionFx: "impact", desc: "4 DMG, Disrupt melee/charge." },
    { name: "Bait",                  type: "HACK",     quality: "Common",   cost: 0, stripArmor: 4, draw: 1, vfx: "ping", desc: "Strip 4 ARM, Draw 1." },
    { name: "Sonic Shock",           type: "HACK",     quality: "Uncommon", cost: 1, stripArmor: 5, cancelBuff: true, vfx: "hack", desc: "Strip 5 ARM, silence enemy buffs." },
    { name: "Memory Wipe",           type: "HACK",     quality: "Rare",     cost: 2, cancelIntent: true, vfx: "hack", desc: "Reset target intent this turn." },
    { name: "Request Backup",        type: "HACK",     quality: "Uncommon", cost: 1, cancelIntent: true, nextTurnRam: 2, vfx: "hack", desc: "Skip target action, +2 RAM next turn." },
    { name: "Detonate Grenade",      type: "HACK",     quality: "Iconic",   cost: 3, dmg: 22, aoe: true, nextHackDiscount: 2, vfx: "burn", actionFx: "explode", heavy: true, desc: "22 AoE DMG, next Hack -2 RAM." },

    // --- Clothing / Defense ---
    { name: "Arasaka Tactical Vest", type: "CLOTHING", quality: "Rare",     cost: 2, block: 14, retainBlock: true, vfx: "shield", desc: "+14 BLK, Retain unused BLK." },
    { name: "Reinforced Exo-Jacks",  type: "CLOTHING", quality: "Uncommon", cost: 1, block: 6, draw: 1, nextTurnRam: 1, vfx: "shield", desc: "+6 BLK, Draw 1, +1 RAM next turn." },
    { name: "Netrunner Suit",        type: "CLOTHING", quality: "Uncommon", cost: 1, block: 5, nextHackDiscount: 1, vfx: "shield", desc: "+5 BLK, Next Hack -1 RAM." },
    { name: "Trauma Synth-Vest",     type: "CLOTHING", quality: "Uncommon", cost: 1, block: 7, healBelowHalf: 4, vfx: "shield", desc: "+7 BLK; Heal 4 HP if <50% HP." },
    { name: "Optical Camo Cloak",    type: "CLOTHING", quality: "Rare",     cost: 2, block: 10, dodgeHalf: true, vfx: "shield", desc: "+10 BLK, -50% enemy DMG this turn." }
  ];

  // All 11 Belt Consumables mapped to exact assets/items/*_runner_v_emblem_22x16.json files
  const BELT_ITEMS = {
    "Black Lace": {
      id: "black_lace", name: "Black Lace", category: "Combat Stim", rarity: "Rare",
      cost: 65, ramCost: 1, icon: "[!BL!]", inCombatOnly: true,
      spriteAsset: "items/black_lace_runner_v_emblem_22x16.json",
      desc: "Heal 8 HP & +2 Attack DMG this turn.",
      tradeoff: "+2 self-BLEED at turn end.",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { heal: 8, tempBonusDmg: 2, selfStatusEndTurn: { key: "BLEED", stacks: 2 } }
    },
    "MaxDoc Mk.1": {
      id: "maxdoc_mk1", name: "MaxDoc Mk.1", category: "Medical Inhaler", rarity: "Common",
      cost: 40, ramCost: 1, icon: "[+HP+]", inCombatOnly: false,
      spriteAsset: "items/maxdoc_mk-1_runner_v_emblem_22x16.json",
      desc: "Restore 20 HP (costs 1 RAM in combat).",
      tradeoff: "1 RAM cost mid-combat.",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { heal: 20 }
    },
    "Bounce Back Mk.1": {
      id: "bounce_back_mk1", name: "Bounce Back Mk.1", category: "Medical Inhaler", rarity: "Common",
      cost: 45, ramCost: 1, icon: "[~HP~]", inCombatOnly: true,
      spriteAsset: "items/bounce_back_mk-1_runner_v_emblem_22x16.json",
      desc: "Regenerate 6 HP at turn start for 3 turns.",
      tradeoff: "No instant burst heal.",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { regenPerTurn: 6, regenTurns: 3 }
    },
    "Frag Grenade": {
      id: "frag_grenade", name: "Frag Grenade", category: "Throwable", rarity: "Common",
      cost: 35, ramCost: 1, icon: "(*o*)", inCombatOnly: true,
      spriteAsset: "items/frag_grenade_runner_v_emblem_22x16.json",
      desc: "Deal 14 physical DMG to all enemies.",
      tradeoff: "Ignores single-target buffs.",
      sfxEvent: "item_frag", vfxType: "burn", actionFx: "explode",
      effect: { aoeDmg: 14, comicFlash: true }
    },
    "EMP Grenade": {
      id: "emp_grenade", name: "EMP Grenade", category: "Throwable", rarity: "Uncommon",
      cost: 55, ramCost: 1, icon: "[⚡*⚡]", inCombatOnly: true,
      spriteAsset: "items/emp_grenade_runner_v_emblem_22x16.json",
      desc: "10 AoE DMG + 2 SHOCK (Uncommon 35% Arc).",
      tradeoff: "Strips 4 of your current Block.",
      sfxEvent: "item_emp", vfxType: "shock", actionFx: "shock",
      effect: { aoeDmg: 10, aoeStatus: "SHOCK", aoeStacks: 2, shockQuality: "Uncommon", stripSelfBlock: 4 }
    },
    "Capacity Booster": {
      id: "capacity_booster", name: "Capacity Booster", category: "Combat Booster", rarity: "Uncommon",
      cost: 80, ramCost: 1, icon: "[+RAM]", inCombatOnly: true,
      spriteAsset: "items/capacity_booster_runner_v_emblem_22x16.json",
      desc: "+1 Max RAM for this combat (+1 RAM now).",
      tradeoff: "-1 Card Draw next turn.",
      sfxEvent: "item_ram_jolt", vfxType: "itemRam",
      effect: { combatMaxRam: 1, gainRam: 1, nextTurnDrawPenalty: 1 }
    },
    "Militech Credchip": {
      id: "militech_credchip", name: "Militech Credchip", category: "Quest / Currency", rarity: "Rare",
      cost: 0, ramCost: 1, icon: "[$CHIP$]", inCombatOnly: false,
      spriteAsset: "items/militech_credchip_runner_v_emblem_22x16.json",
      desc: "Redeem for +150 E$ & add Synapse Burnout to deck.",
      tradeoff: "Single use.",
      sfxEvent: "victory", vfxType: "itemRam",
      effect: { eddies: 150, grantCard: "Synapse Burnout" }
    },
    "Breach Shard": {
      id: "breach_shard", name: "Breach Shard", category: "Data Shard", rarity: "Uncommon",
      cost: 50, ramCost: 1, icon: "[0x1F]", inCombatOnly: true,
      spriteAsset: "items/breach_shard_runner_v_emblem_22x16.json",
      desc: "All Quick Hacks cost -1 RAM this turn.",
      tradeoff: "Single use.",
      sfxEvent: "item_ram_jolt", vfxType: "hack",
      effect: { turnHackDiscount: 1 }
    },
    "Tyrosine Injector": {
      id: "tyrosine_injector", name: "Tyrosine Injector", category: "Combat Booster", rarity: "Uncommon",
      cost: 50, ramCost: 1, icon: "[+INJ]", inCombatOnly: true,
      spriteAsset: "items/tyrosine_injector_runner_v_emblem_22x16.json",
      desc: "+20% Crit Chance & +2 Attack DMG this turn.",
      tradeoff: "Single use per combat.",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { tempCritBonus: 0.20, tempBonusDmg: 2 }
    },
    "Health Booster": {
      id: "health_booster", name: "Health Booster", category: "Combat Booster", rarity: "Common",
      cost: 45, ramCost: 1, icon: "[+MHP]", inCombatOnly: true,
      spriteAsset: "items/health_booster_runner_v_emblem_22x16.json",
      desc: "+10 Max HP for combat & heal 10 HP.",
      tradeoff: "Bonus Max HP expires after combat.",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { combatMaxHp: 10, heal: 10 }
    },
    "RAM Jolt": {
      id: "ram_jolt", name: "RAM Jolt", category: "Combat Booster", rarity: "Uncommon",
      cost: 55, ramCost: 1, icon: "[⚡RAM]", inCombatOnly: true,
      spriteAsset: "items/ram_jolt_runner_v_emblem_22x16.json",
      desc: "Immediately gain +2 RAM this turn.",
      tradeoff: "Take 2 Burn DMG at turn end.",
      sfxEvent: "item_ram_jolt", vfxType: "itemRam",
      effect: { gainRam: 2, selfBurnDmgEndTurn: 2 }
    }
  };

  // Act 1 Sequential Main Quests (battlesMin..battlesMax rolled secretly on start)
  const MAIN_QUESTS = [
    {
      id: "q1", name: "1. The Rescue", location: "Scavenger Den", district: "Japantown",
      faction: "Scavengers", battles: 5, battlesMin: 4, battlesMax: 6,
      elite: null, boss: "Cyber-Butcher",
      pickCount: 1, allHubsAllowed: false, rewardItem: "MaxDoc Mk.1"
    },
    {
      id: "q2", name: "2. The Ripperdoc", location: "Viktor's Clinic", district: "Watson",
      faction: "Maelstrom", battles: 3, battlesMin: 2, battlesMax: 4,
      elite: null, boss: null,
      pickCount: 3, allHubsAllowed: true,
      shopCyberware: ["Basic Kiroshi Optics", "Ballistic Coprocessor", "Subdermal Armor"]
    },
    {
      id: "q3", name: "3. The Pickup", location: "All Foods Factory", district: "Watson",
      faction: "Maelstrom", battles: 7, battlesMin: 5, battlesMax: 8,
      elite: "Dum Dum", boss: "Royce",
      pickCount: 1, allHubsAllowed: false, rewardItem: "Black Lace"
    },
    {
      id: "q4", name: "4. The Heist", location: "Konpeki Plaza", district: "Watson",
      faction: "Arasaka", battles: 9, battlesMin: 7, battlesMax: 10,
      elite: "Arasaka Armored Enforcer", boss: "Arasaka Heavy Mech",
      pickCount: 3, allHubsAllowed: true, postHeistFree: true,
      lifepathRewardCard: { Corpo: "Kongou", "Street Kid": "Satori", Nomad: "Nehan" }
    }
  ];

  // All 9 Act 1 Rollable Unnumbered Quests (Gigs & NCPD Assaults)
  const SIDE_GIGS = [
    {
      id: "g1", name: "Assault: Pinewood St.", location: "Pinewood Street", district: "Watson",
      faction: "Tyger Claws", battles: 3, battlesMin: 2, battlesMax: 4,
      elite: "Tyger Claws Blitzer", boss: "Hiroto Saiki",
      rewardItem: "Tyrosine Injector"
    },
    {
      id: "g2", name: "Hippocratic Oath", location: "Clean Cut Clinic", district: "Watson",
      faction: "Maelstrom", battles: 4, battlesMin: 3, battlesMax: 5,
      elite: "Hans Otto", boss: null,
      rewardItem: "Bounce Back Mk.1"
    },
    {
      id: "g3", name: "Many Ways to Skin a Cat", location: "Revere Courier Services", district: "Watson",
      faction: "Tyger Claws", battles: 4, battlesMin: 3, battlesMax: 6,
      elite: "Sobotka", boss: null,
      rewardItem: "Breach Shard"
    },
    {
      id: "g4", name: "Monster Hunt", location: "Ho-Oh Club", district: "Watson",
      faction: "Tyger Claws", battles: 5, battlesMin: 4, battlesMax: 6,
      elite: "Tyger Claws Blitzer", boss: "Jotaro Shobo",
      rewardEddies: 150, rewardItem: "Frag Grenade"
    },
    {
      id: "g5", name: "Rite of Passage", location: "HeavenMed Clinic", district: "Watson",
      faction: "Maelstrom", battles: 4, battlesMin: 3, battlesMax: 5,
      elite: "Othmar Brasi", boss: "Brandon Frost",
      rewardEddies: 120, rewardItem: "EMP Grenade"
    },
    {
      id: "g6", name: "Playing for Keeps", location: "Kashuu Hanten Bar", district: "Watson",
      faction: "Tyger Claws", battles: 4, battlesMin: 3, battlesMax: 5,
      elite: null, boss: "Keisuke Kagawa",
      rewardEddies: 100
    },
    {
      id: "g7", name: "Assault: Charter St.", location: "Charter Street", district: "Watson",
      faction: "Tyger Claws", battles: 3, battlesMin: 2, battlesMax: 4,
      elite: "Tyger Claws Blitzer", boss: null,
      rewardItem: "Health Booster"
    },
    {
      id: "g8", name: "Assault: Charter St. Industrial", location: "Industrial Site", district: "Watson",
      faction: "Scavengers", secondaryFaction: "Tyger Claws", battles: 4, battlesMin: 3, battlesMax: 5,
      elite: "Tyger Claws Blitzer", boss: "Peter Upmann (Scav Ripper)",
      rewardCard: "M251s Ajax"
    },
    {
      id: "g9", name: "Assault: Malley Place", location: "Roof Top", district: "Watson",
      faction: "Tyger Claws", battles: 3, battlesMin: 2, battlesMax: 4,
      elite: "Tyger Claws Blitzer", boss: null,
      rewardItem: "RAM Jolt"
    }
  ];

  function getSweepTargetCount(quality) {
    return SWEEP_TARGETS_BY_QUALITY[quality] || 1;
  }

  // Raw eligible pool (Normal units strictly exclude Iconic cards)
  function getDraftPool(allowIconic, preferRare) {
    const pool = REWARD_POOL.filter(c => allowIconic || c.quality !== "Iconic");
    if (preferRare) {
      const highTier = pool.filter(c => c.quality === "Rare" || c.quality === "Epic" || (allowIconic && c.quality === "Iconic"));
      if (highTier.length >= 3) return highTier;
    }
    return pool;
  }

  // Weighted random draft roller enforcing:
  // 1) Normal units NEVER drop Iconic cards
  // 2) Eligible Boss / noted Elite drops have Iconic random drop weight cut by 50% (0.5x)
  //    and capped to at most 1 Iconic per 3-card draft so Iconics stay genuinely rare
  function rollDraftCards(count, opts) {
    const o = opts || {};
    const n = count || 3;
    const allowIconic = !!o.allowIconic;
    const preferRare = !!o.preferRare;
    const nonIconicPool = REWARD_POOL.filter(c => {
      if (c.quality === "Iconic") return false;
      if (preferRare) return c.quality === "Rare" || c.quality === "Epic" || c.quality === "Uncommon";
      return true;
    });
    const iconicPool = allowIconic ? REWARD_POOL.filter(c => c.quality === "Iconic") : [];

    const picked = [];
    const usedNames = new Set();
    let iconicRolled = false;

    // 50% reduced Iconic probability per Boss/Elite battle (base ~30% -> 15% for Elite, ~50% -> 25% for Boss)
    const iconicSlotChance = o.isBoss ? 0.25 : 0.15;

    for (let i = 0; i < n; i++) {
      let chosen = null;
      if (allowIconic && !iconicRolled && iconicPool.length && Math.random() < iconicSlotChance) {
        const availIconics = iconicPool.filter(c => !usedNames.has(c.name));
        if (availIconics.length) {
          chosen = availIconics[Math.floor(Math.random() * availIconics.length)];
          iconicRolled = true;
        }
      }
      if (!chosen) {
        const availStd = nonIconicPool.filter(c => !usedNames.has(c.name));
        const fallbackPool = availStd.length ? availStd : REWARD_POOL.filter(c => c.quality !== "Iconic" && !usedNames.has(c.name));
        if (fallbackPool.length) {
          chosen = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
        }
      }
      if (chosen) {
        usedNames.add(chosen.name);
        picked.push({ ...chosen });
      }
    }
    return picked;
  }

  function formatQuestBoardTitle(quest) {
    if (!quest || !quest.name) return "CONTRACT";
    return String(quest.name).replace(/^Gig:\s*/i, "").trim();
  }

  function formatBattleRange(quest) {
    if (!quest) return "3-5 BATTLES";
    const lo = quest.battlesMin != null ? quest.battlesMin : Math.max(1, (quest.battles || 3) - 1);
    const hi = quest.battlesMax != null ? quest.battlesMax : ((quest.battles || 3) + 1);
    return lo + "-" + hi + " BATTLES";
  }

  function getBeltItem(nameOrId) {
    if (!nameOrId) return null;
    if (BELT_ITEMS[nameOrId]) return BELT_ITEMS[nameOrId];
    const low = String(nameOrId).toLowerCase();
    return Object.values(BELT_ITEMS).find(x => x.id === low || x.name.toLowerCase() === low) || null;
  }

  function getCyberware(nameOrId) {
    if (window.NCS_CYBERWARE && typeof window.NCS_CYBERWARE.get === "function") {
      return window.NCS_CYBERWARE.get(nameOrId);
    }
    return null;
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
    SWEEP_TARGETS_BY_QUALITY,
    LIFEPATHS,
    BASE_DECK,
    QUEST_REWARD_CARDS,
    REWARD_POOL,
    BELT_ITEMS,
    get CYBERWARE_CATALOG() { return window.NCS_CYBERWARE ? window.NCS_CYBERWARE.LIST : []; },
    MAIN_QUESTS,
    SIDE_GIGS,
    getSweepTargetCount,
    getDraftPool,
    rollDraftCards,
    formatQuestBoardTitle,
    formatBattleRange,
    getBeltItem,
    getCyberware,
    getQuestRewardCard,
    listBeltItemNames
  };
})();
