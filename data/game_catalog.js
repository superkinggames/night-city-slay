// ============================================================================
// NIGHT CITY SLAY // MASTER GAME CATALOG (data/game_catalog.js)
// Synced 1:1 with CP - MDS (Weapons, Clothing, Quick Hacks, Items, Quests).
// Includes:
//   - All 3 Lifepaths & starter decks
//   - All 13 Belt Items (with 1 RAM combat default & uploaded 22x16 sprites)
//   - All 12 Clothing Cards & 17 Quick Hacks (Request Backup = +2 RAM next turn)
//   - Complete Act 1 Main Quests (4) + Expanded Act 1 Side Gigs / Cyberpsychos /
//     Organized Crime (25 total, including all 5 moved from Act 2 + 10 added)
//   - Act 2 Main Quests & Vehicle Quests catalog (ready for Act 2 transition)
//   - Iconic Drop Cap: 0% Iconic on Normal fights, -50% random Iconic weight
//     (max 1 Iconic per draft) on Boss / Elite encounters.
// ============================================================================
window.NCS_CATALOG = (() => {
  // --------------------------------------------------------------------------
  // 1. LIFEPATHS & STARTER DECKS
  // --------------------------------------------------------------------------
  const LIFEPATHS = {
    Corpo: {
      hpBonus: 0,
      passive: "+1 Max RAM in combat; Armor Penetration bonus",
      weapons: [
        { name: "Arasaka Unity", type: "WEAPON", weaponClass: "Firearms", quality: "Common", cost: 1, dmg: 6, hits: 1, stripArmor: 2, actionFx: "bullet", vfx: "shot", desc: "Deal 6 DMG; Strip 2 ARM." },
        { name: "Militech Saratoga", type: "WEAPON", weaponClass: "Firearms", quality: "Common", cost: 1, dmg: 3, hits: 2, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "2x3 SMG burst (Sweep)." }
      ]
    },
    "Street Kid": {
      hpBonus: 0,
      passive: "+1 Card Draw on Bleed & Crit triggers",
      weapons: [
        { name: "Street Katana", type: "WEAPON", weaponClass: "Edged", quality: "Common", cost: 1, dmg: 5, hits: 1, status: "BLEED", stacks: 2, actionFx: "blood", vfx: "slash", desc: "Deal 5 DMG & apply 2 BLEED." },
        { name: "Punknife", type: "WEAPON", weaponClass: "Edged", quality: "Common", cost: 1, dmg: 4, hits: 1, status: "BLEED", stacks: 1, actionFx: "blood", vfx: "slash", desc: "Deal 4 DMG & apply 1 BLEED." }
      ]
    },
    Nomad: {
      hpBonus: 12,
      passive: "+15% Max HP; +2 Block on Blunt hits",
      weapons: [
        { name: "Reinforced Pipe", type: "WEAPON", weaponClass: "Blunt", quality: "Common", cost: 1, dmg: 5, hits: 1, block: 2, actionFx: "impact", vfx: "bash", desc: "Deal 5 DMG & gain +2 BLK." },
        { name: "Neon Baseball Bat", type: "WEAPON", weaponClass: "Blunt", quality: "Common", cost: 1, dmg: 7, hits: 1, heavy: true, actionFx: "impact", vfx: "bash", desc: "Deal 7 heavy Blunt DMG." }
      ]
    }
  };

  const BASE_DECK = [
    { name: "Edgerunner Jacket", type: "CLOTHING", quality: "Common", cost: 1, block: 5, draw: 1, vfx: "shield", desc: "+5 BLK & Draw 1 card." },
    { name: "Edgerunner Jacket", type: "CLOTHING", quality: "Common", cost: 1, block: 5, draw: 1, vfx: "shield", desc: "+5 BLK & Draw 1 card." },
    { name: "Militech Combat Boots", type: "CLOTHING", quality: "Common", cost: 1, block: 5, vfx: "shield", desc: "+5 BLK (Tactical Boots)." },
    { name: "Kiroshi Visor", type: "CLOTHING", quality: "Common", cost: 0, block: 2, draw: 1, vfx: "shield", desc: "0R: +2 BLK & Draw 1 card." },
    { name: "Ping", type: "HACK", quality: "Common", cost: 0, aoe: true, status: "PING", stacks: 1, draw: 1, vfx: "hack", desc: "0R: Reveal all enemy intents & Draw 1." },
    { name: "Short Circuit", type: "HACK", quality: "Common", cost: 1, dmg: 7, status: "SHOCK", stacks: 1, actionFx: "shock", vfx: "shock", desc: "7 Shock DMG (+50% vs Machines) & 1 SHOCK." },
    { name: "Overheat", type: "HACK", quality: "Common", cost: 1, dmg: 3, status: "BURN", stacks: 3, actionFx: "explode", vfx: "burn", desc: "3 DMG & apply 3 BURN." },
    { name: "Reboot Optics", type: "HACK", quality: "Common", cost: 1, status: "BLIND", stacks: 1, actionFx: "shock", vfx: "hack", desc: "Apply BLIND (-50% enemy attack DMG)." }
  ];

  // --------------------------------------------------------------------------
  // 2. ALL 13 BELT ITEMS (Non-Deck Consumables — 1 RAM default in combat)
  // --------------------------------------------------------------------------
  const BELT_ITEMS = [
    {
      id: "black_lace", name: "Black Lace", category: "Combat Stim", rarity: "Rare",
      cost: 65, ramCost: 1, inCombatOnly: true, icon: "[!BL!]",
      spriteAsset: "items/black_lace_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { heal: 8, tempBonusDmg: 2, selfStatusEndTurn: { key: "BLEED", stacks: 2 } },
      desc: "Heals 8 HP once per battle & +2 Attack DMG for 1 turn.",
      tradeoff: "Inflicts 2 BLEED on self at turn end. (1 RAM in combat)"
    },
    {
      id: "maxdoc_mk1", name: "MaxDoc Mk.1", category: "Medical Inhaler", rarity: "Common",
      cost: 40, ramCost: 1, inCombatOnly: false, icon: "[+HP+]",
      spriteAsset: "items/maxdoc_mk-1_runner_v_emblem_22x16.json",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { heal: 20 },
      desc: "Immediately restore 20 HP during combat or between battles.",
      tradeoff: "Costs 1 RAM if used mid-combat (0 RAM with Health Freak)."
    },
    {
      id: "bounce_back_mk1", name: "Bounce Back Mk.1", category: "Medical Inhaler", rarity: "Common",
      cost: 45, ramCost: 1, inCombatOnly: true, icon: "[~HP~]",
      spriteAsset: "items/bounce_back_mk-1_runner_v_emblem_22x16.json",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { regenPerTurn: 6, regenTurns: 3 },
      desc: "Regenerate 6 HP at turn start for 3 turns (18 HP total).",
      tradeoff: "No immediate burst heal; costs 1 RAM in combat."
    },
    {
      id: "frag_grenade", name: "Frag Grenade", category: "Throwable", rarity: "Common",
      cost: 35, ramCost: 1, inCombatOnly: true, icon: "(*o*)",
      spriteAsset: "items/frag_grenade_runner_v_emblem_22x16.json",
      sfxEvent: "item_frag", vfxType: "burn", actionFx: "explode",
      effect: { aoeDmg: 14, comicFlash: true },
      desc: "Deal 14 explosive DMG to target + 1 unit above & below.",
      tradeoff: "Blast hits target ±1 adjacent; costs 1 RAM in combat."
    },
    {
      id: "emp_grenade", name: "EMP Grenade", category: "Throwable", rarity: "Uncommon",
      cost: 55, ramCost: 1, inCombatOnly: true, icon: "[⚡*⚡]",
      spriteAsset: "items/emp_grenade_runner_v_emblem_22x16.json",
      sfxEvent: "item_emp", vfxType: "shock", actionFx: "shock",
      effect: { aoeDmg: 10, aoeStatus: "SHOCK", aoeStacks: 2, shockQuality: "Uncommon", stripSelfBlock: 4 },
      desc: "Deal 10 DMG & 2 SHOCK to target + 1 unit above & below.",
      tradeoff: "Strips 4 of your own current Block; costs 1 RAM."
    },
    {
      id: "capacity_booster", name: "Capacity Booster", category: "Combat Booster", rarity: "Uncommon",
      cost: 80, ramCost: 1, inCombatOnly: true, icon: "[+RAM]",
      spriteAsset: "items/capacity_booster_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemRam",
      effect: { combatMaxRam: 1, nextTurnDrawPenalty: 1 },
      desc: "+1 Max RAM for the remainder of the current combat.",
      tradeoff: "-1 Card Draw on the next turn; costs 1 RAM."
    },
    {
      id: "militech_credchip", name: "Militech Credchip", category: "Quest / Currency", rarity: "Rare",
      cost: 0, ramCost: 0, inCombatOnly: false, icon: "[$CHIP$]",
      spriteAsset: "items/militech_credchip_runner_v_emblem_22x16.json",
      sfxEvent: "ui_select", vfxType: "itemBoost",
      effect: { eddies: 150 },
      desc: "Redeem for +150 E$ immediately (usable anytime).",
      tradeoff: "Single-use; consumes chip."
    },
    {
      id: "breach_shard", name: "Breach Shard", category: "Data Shard", rarity: "Uncommon",
      cost: 50, ramCost: 1, inCombatOnly: true, icon: "[0x1F]",
      spriteAsset: "items/breach_shard_runner_v_emblem_22x16.json",
      sfxEvent: "hack_cast", vfxType: "itemRam",
      effect: { turnHackDiscount: 1 },
      desc: "All Quick Hacks cost -1 RAM for 1 turn.",
      tradeoff: "Exhausts permanently after single use; costs 1 RAM."
    },
    {
      id: "tyrosine_injector", name: "Tyrosine Injector", category: "Combat Booster", rarity: "Uncommon",
      cost: 50, ramCost: 1, inCombatOnly: true, icon: "[+INJ]",
      spriteAsset: "items/tyrosine_injector_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { tempCritBonus: 0.20, tempBonusDmg: 2 },
      desc: "Grants +20% Crit Chance & +2 Bonus Attack DMG for 1 turn.",
      tradeoff: "Single-use; costs 1 RAM in combat."
    },
    {
      id: "health_booster", name: "Health Booster", category: "Combat Booster", rarity: "Common",
      cost: 45, ramCost: 1, inCombatOnly: true, icon: "[+MHP]",
      spriteAsset: "items/health_booster_runner_v_emblem_22x16.json",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { combatMaxHp: 10, heal: 10 },
      desc: "Increase Max HP by +10 for remainder of combat & heal 10 HP.",
      tradeoff: "Bonus Max HP expires after combat; costs 1 RAM."
    },
    {
      id: "ram_jolt", name: "RAM Jolt", category: "Combat Booster", rarity: "Uncommon",
      cost: 55, ramCost: 0, inCombatOnly: true, icon: "[⚡RAM]",
      spriteAsset: "items/ram_jolt_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemRam",
      effect: { gainRam: 2, selfBurnDmgEndTurn: 2 },
      desc: "Immediately gain +2 RAM for the current turn.",
      tradeoff: "Take 2 Neural/Burn DMG at turn end."
    },
    {
      id: "untitled_18_brancesi", name: "Untitled 18 - Brancesi, 2021", category: "Quest / Currency", rarity: "Iconic",
      cost: 0, ramCost: 0, inCombatOnly: false, icon: "[ART$]",
      spriteAsset: "items/untitled_18_-_brancesi_2021_runner_v_emblem_22x16.json",
      sfxEvent: "ui_select", vfxType: "itemBoost",
      effect: { eddies: 250 },
      desc: "Redeem high-value art piece for +250 E$ anytime.",
      tradeoff: "Single-use; occupies 1 Belt slot until redeemed."
    },
    {
      id: "ozobs_nose", name: "Ozob's Nose", category: "Throwable", rarity: "Iconic",
      cost: 95, ramCost: 1, inCombatOnly: true, icon: "[o*o]",
      spriteAsset: "items/ozob_s_nose_runner_v_emblem_22x16.json",
      sfxEvent: "item_frag", vfxType: "burn", actionFx: "explode",
      effect: { aoeDmg: 24, aoeStatus: "BURN", aoeStacks: 2, comicFlash: true, selfSplashDmg: 4 },
      desc: "Deal 24 Explosive DMG & 2 BURN to target + 1 above & below.",
      tradeoff: "Costs 1 RAM in combat; deals 4 splash DMG to V."
    }
  ];

  // --------------------------------------------------------------------------
  // 3. REWARD POOL & NAMED QUEST REWARD CARDS
  // --------------------------------------------------------------------------
  const REWARD_POOL = [
    // Common / Uncommon / Rare Weapons
    { name: "Lexington (Common)", type: "WEAPON", weaponClass: "Firearms", quality: "Common", cost: 1, dmg: 3, hits: 2, actionFx: "bullet", vfx: "shot", desc: "2x3 rapid pistol burst." },
    { name: "Lexington (Rare)", type: "WEAPON", weaponClass: "Firearms", quality: "Rare", cost: 1, dmg: 4, hits: 3, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "3x4 auto-pistol sweep." },
    { name: "Nue (Rare)", type: "WEAPON", weaponClass: "Firearms", quality: "Rare", cost: 1, dmg: 10, hits: 1, stripArmor: 2, actionFx: "bullet", vfx: "shot", desc: "Heavy Arasaka sidearm: 10 DMG, Strip 2 ARM." },
    { name: "M251s Ajax", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon", cost: 2, dmg: 5, hits: 2, stripArmor: 3, bulletSweep: "heavy", actionFx: "bullet", vfx: "shot", desc: "2x5 AR sweep; Strip 3 ARM; +2 DMG vs Gangs." },
    { name: "DS1 Pulsar", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon", cost: 1, dmg: 3, hits: 3, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "3x3 SMG sweep across targets." },
    { name: "M2067 Defender", type: "WEAPON", weaponClass: "Firearms", quality: "Rare", cost: 2, dmg: 4, hits: 4, heavy: true, bulletSweep: "heavy", actionFx: "bullet", vfx: "shot", desc: "4x4 LMG suppression sweep." },
    { name: "Tactician Shotgun", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon", cost: 2, dmg: 13, hits: 1, heavy: true, blastAdjacent: true, stripArmor: 4, actionFx: "explode", vfx: "shot", desc: "13 buckshot DMG (Target ±1 Adj); Strip 4 ARM." },
    { name: "Thermal Katana", type: "WEAPON", weaponClass: "Edged", quality: "Uncommon", cost: 1, dmg: 6, hits: 1, status: "BURN", stacks: 2, actionFx: "blood", vfx: "slash", desc: "6 DMG & apply 2 BURN." },
    { name: "Tanto Blade", type: "WEAPON", weaponClass: "Edged", quality: "Common", cost: 1, dmg: 5, hits: 1, status: "BLEED", stacks: 2, actionFx: "blood", vfx: "slash", desc: "5 DMG & apply 2 BLEED." },
    { name: "Kanabo Club", type: "WEAPON", weaponClass: "Blunt", quality: "Uncommon", cost: 2, dmg: 12, hits: 1, block: 3, heavy: true, actionFx: "impact", vfx: "bash", desc: "12 heavy Blunt DMG & +3 BLK." },
    { name: "Electric Baton Gamma", type: "WEAPON", weaponClass: "Blunt", quality: "Rare", cost: 1, dmg: 7, hits: 1, status: "SHOCK", stacks: 2, actionFx: "shock", vfx: "shock", desc: "7 Blunt DMG & 2 SHOCK (+50% vs Machines)." },

    // Clothing Cards (All 12 from CP - MDS)
    { name: "Netrunner Suit", type: "CLOTHING", quality: "Uncommon", cost: 1, block: 4, nextHackDiscount: 1, vfx: "shield", desc: "+4 BLK; next Quick Hack costs -1 RAM." },
    { name: "Arasaka Tactical Vest", type: "CLOTHING", quality: "Rare", cost: 2, block: 12, retainBlock: true, vfx: "shield", desc: "+12 BLK & Retain unused Block next turn." },
    { name: "Reinforced Exo-Jacks", type: "CLOTHING", quality: "Uncommon", cost: 1, block: 6, nextTurnRam: 1, vfx: "shield", desc: "+6 BLK & +1 RAM next turn." },
    { name: "Optical Camo Cloak", type: "CLOTHING", quality: "Rare", cost: 2, block: 10, dodgeHalf: true, vfx: "shield", desc: "+10 BLK; enemy attacks deal 50% less DMG this turn." },
    { name: "Trauma Synth-Vest", type: "CLOTHING", quality: "Uncommon", cost: 1, block: 7, healBelowHalf: 4, vfx: "shield", desc: "+7 BLK; if HP < 50%, heal +4 HP." },
    { name: "SEMURAI crystaljock bomber", type: "CLOTHING", quality: "Rare", cost: 1, block: 8, vfx: "shield", desc: "+8 BLK; next Weapon played deals +3 DMG." },
    { name: "Johnny's Aviators", type: "CLOTHING", quality: "Iconic", cost: 1, block: 6, draw: 1, vfx: "shield", desc: "+6 BLK & Draw 1 (Iconic Shade)." },
    { name: "Silverhand's Leather Vest", type: "CLOTHING", quality: "Iconic", cost: 2, block: 10, retainBlock: true, vfx: "shield", desc: "+10 BLK & Retain unused Block." },
    { name: "Replica of Johnny's Samurai jacket", type: "CLOTHING", quality: "Iconic", cost: 2, block: 12, nextTurnRam: 1, vfx: "shield", desc: "+12 BLK & +1 RAM next turn." },

    // Quick Hacks (Full CP - MDS suite)
    { name: "Contagion", type: "HACK", quality: "Rare", cost: 2, aoe: true, dmg: 3, status: "CONTAGION", stacks: 3, actionFx: "shock", vfx: "contagion", desc: "All foes: 3 DMG & 3 CONTAGION (spreads on kill)." },
    { name: "Synapse Burnout", type: "HACK", quality: "Rare", cost: 2, dmg: 12, refundOnKill: 2, actionFx: "shock", vfx: "hack", desc: "12 Neural DMG; refund +2 RAM on kill." },
    { name: "Cyberware Malfunction", type: "HACK", quality: "Uncommon", cost: 1, stripArmor: 10, status: "MALFUNCTION", stacks: 2, actionFx: "shock", vfx: "shock", desc: "Strip 10 ARM & apply 2 MALFUNCTION." },
    { name: "Sonic Shock", type: "HACK", quality: "Uncommon", cost: 1, cancelBuff: true, stripArmor: 4, vfx: "hack", desc: "Silence enemy Buff/Heal & Strip 4 ARM." },
    { name: "Memory Wipe", type: "HACK", quality: "Rare", cost: 2, cancelIntent: true, draw: 1, vfx: "hack", desc: "Cancel target enemy's current intent & Draw 1." },
    { name: "Request Backup", type: "HACK", quality: "Uncommon", cost: 1, cancelIntent: true, nextTurnRam: 2, vfx: "hack", desc: "Disrupt enemy comms (cancel intent) & +2 RAM next turn." },
    { name: "Bait", type: "HACK", quality: "Common", cost: 0, stripArmor: 4, draw: 1, vfx: "hack", desc: "0R: Strip 4 ARM & Draw 1 card." },
    { name: "Detonate Grenade", type: "HACK", quality: "Iconic", cost: 3, aoe: true, dmg: 22, nextHackDiscount: 2, actionFx: "explode", vfx: "burn", desc: "22 AoE DMG to all foes; next Quick Hack -2 RAM." },

    // Iconic Weapons (Boss / Elite Restricted Random Pool + Quest Rewards)
    { name: "Fenrir", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 4, hits: 3, status: "SHOCK", stacks: 2, bulletSweep: "smg", actionFx: "bullet", vfx: "shock", desc: "3x4 SMG sweep; apply 2 SHOCK." },
    { name: "Psalm 11:6", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 5, hits: 2, status: "BURN", stacks: 3, bulletSweep: "heavy", actionFx: "bullet", vfx: "burn", desc: "2x5 Thermal AR sweep; apply 3 BURN." },
    { name: "Buzzsaw", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 4, hits: 3, stripArmor: 6, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "3x4 Cover-piercing SMG; Strip 6 ARM." },
    { name: "Kongou", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 7, hits: 1, ricochetDmg: 5, actionFx: "bullet", vfx: "shot", desc: "7 DMG; ricochets 5 DMG to a 2nd hostile." },
    { name: "Satori", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 2, dmg: 14, hits: 1, status: "BLEED", stacks: 4, actionFx: "blood", vfx: "slash", desc: "14 DMG & 4 BLEED (+6 DMG if target already bleeding)." },
    { name: "Nehan", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 1, dmg: 5, hits: 1, status: "BLEED", stacks: 3, actionFx: "blood", vfx: "slash", desc: "5 DMG & 3 BLEED; returns to hand if Satori in deck." },
    { name: "Scalpel", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 1, dmg: 8, hits: 1, status: "SHOCK", stacks: 2, actionFx: "shock", vfx: "slash", desc: "8 DMG & 2 SHOCK (+50% vs Machines)." },
    { name: "Widow Maker", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 9, hits: 2, stripArmor: 6, status: "CONTAGION", stacks: 3, actionFx: "bullet", vfx: "contagion", desc: "2x9 Tech Rifle; Strip 6 ARM & 3 CONTAGION." },
    { name: "Malorian Arms 3516", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 16, hits: 1, stripArmor: 6, status: "BURN", stacks: 4, actionFx: "explode", vfx: "burn", desc: "Johnny's iron: 16 DMG, Strip 6 ARM & 4 BURN." },
    { name: "Overwatch", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 20, hits: 1, stripArmor: 10, heavy: true, actionFx: "bullet", vfx: "shot", desc: "Panam's Sniper: 20 DMG & Strip 10 ARM." },
    { name: "Problem Solver", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 2, hits: 6, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "6x2 bullet-hose SMG sweep." },
    { name: "Lizzie", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 4, hits: 3, stripArmor: 4, actionFx: "bullet", vfx: "shot", desc: "3x4 Tech Pistol burst; Strip 4 ARM." },
    { name: "Cocktail Stick", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 1, dmg: 8, hits: 1, status: "BLEED", stacks: 3, actionFx: "blood", vfx: "slash", desc: "8 DMG & apply 3 BLEED." },
    { name: "Tsumetogi", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 1, dmg: 8, hits: 1, block: 3, status: "SHOCK", stacks: 3, actionFx: "shock", vfx: "slash", desc: "8 DMG, 3 SHOCK & +3 BLK." },
    { name: "Errata", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 2, dmg: 11, hits: 1, status: "BURN", stacks: 4, actionFx: "blood", vfx: "burn", desc: "Thermal Katana: 11 DMG & 4 BURN." },
    { name: "Divided We Stand", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 4, hits: 3, status: "CONTAGION", stacks: 2, bulletSweep: "heavy", actionFx: "bullet", vfx: "contagion", desc: "3x4 Smart AR sweep & 2 CONTAGION." },
    { name: "Sasquatch's Hammer", type: "WEAPON", weaponClass: "Blunt", quality: "Iconic", cost: 3, dmg: 26, hits: 1, heavy: true, stripArmor: 8, actionFx: "impact", vfx: "bash", desc: "26 crushing Blunt DMG & Strip 8 ARM." },
    { name: "Prototype: Shingen Mark V", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 5, hits: 3, status: "BURN", stacks: 3, bulletSweep: "smg", actionFx: "explode", vfx: "burn", desc: "3x5 Explosive Smart SMG sweep & 3 BURN." },
    { name: "Genjiroh", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 1, dmg: 3, hits: 4, status: "SHOCK", stacks: 2, actionFx: "bullet", vfx: "shock", desc: "4x3 Arasaka Smart Pistol burst & 2 SHOCK." },
    { name: "Jinchu-maru", type: "WEAPON", weaponClass: "Edged", quality: "Iconic", cost: 2, dmg: 13, hits: 1, status: "BLEED", stacks: 3, actionFx: "blood", vfx: "slash", desc: "13 high-precision Katana DMG & 3 BLEED." },
    { name: "Coronation", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 15, hits: 1, stripArmor: 10, heavy: true, actionFx: "bullet", vfx: "shot", desc: "15 Tech Revolver DMG & Strip 10 ARM." },
    { name: "Comrade's Hammer", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 3, dmg: 26, hits: 1, status: "BURN", stacks: 4, heavy: true, stripArmor: 8, actionFx: "explode", vfx: "burn", desc: "26 explosive shell DMG, Strip 8 ARM & 4 BURN." },
    { name: "Yinglong", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 4, hits: 4, status: "SHOCK", stacks: 3, bulletSweep: "smg", actionFx: "shock", vfx: "shock", desc: "4x4 EMP Smart SMG sweep & 3 SHOCK." },
    { name: "Cottonmouth", type: "WEAPON", weaponClass: "Blunt", quality: "Iconic", cost: 1, dmg: 7, hits: 1, status: "SHOCK", stacks: 2, actionFx: "shock", vfx: "bash", desc: "7 Blunt DMG & 2 SHOCK." },
    { name: "Sir John Phallustiff", type: "WEAPON", weaponClass: "Blunt", quality: "Iconic", cost: 1, dmg: 9, hits: 1, status: "SHOCK", stacks: 2, actionFx: "shock", vfx: "bash", desc: "9 vibrating Blunt DMG & 2 SHOCK." },
    { name: "Guts", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 18, hits: 1, heavy: true, blastAdjacent: true, stripArmor: 5, actionFx: "explode", vfx: "shot", desc: "Rebecca's shotgun: 18 DMG (Target ±1 Adj); Strip 5 ARM." },
    { name: "Mox", type: "WEAPON", weaponClass: "Firearms", quality: "Iconic", cost: 2, dmg: 14, hits: 1, heavy: true, blastAdjacent: true, status: "BLEED", stacks: 3, actionFx: "explode", vfx: "shot", desc: "Judy's Carnage: 14 DMG & 3 BLEED (Target ±1 Adj)." }
  ];

  // --------------------------------------------------------------------------
  // 4. ACT 1 MAIN QUESTS (Strict Numerical Order: 1 -> 2 -> 3 -> 4)
  // --------------------------------------------------------------------------
  const MAIN_QUESTS = [
    {
      id: "q1", name: "1. The Rescue", location: "Scavenger Den", district: "Japantown",
      faction: "Scavengers", battlesMin: 4, battlesMax: 5, elite: null, boss: "Cyber-Butcher",
      rewardEddies: 90, allHubsAllowed: true, pickCount: 3
    },
    {
      id: "q2", name: "2. The Ripperdoc", location: "Viktor's Clinic", district: "Watson",
      faction: "Scavengers", battlesMin: 2, battlesMax: 3, elite: "Scav Butcher", boss: null,
      rewardEddies: 100, allHubsAllowed: true, pickCount: 3
    },
    {
      id: "q3", name: "3. The Pickup", location: "All Foods Factory", district: "Watson",
      faction: "Maelstrom", battlesMin: 5, battlesMax: 7, elite: "Dum Dum", boss: "Royce",
      rewardEddies: 150, rewardItem: "Black Lace", pickCount: 1
    },
    {
      id: "q4", name: "4. The Heist", location: "Konpeki Plaza", district: "Watson",
      faction: "Arasaka", battlesMin: 6, battlesMax: 9, elite: "Arasaka Armored Enforcer", boss: "Arasaka Heavy Mech",
      rewardEddies: 250, postHeistFree: true, allHubsAllowed: true, pickCount: 3,
      lifepathRewardCard: { Corpo: "Kongou", "Street Kid": "Satori", Nomad: "Nehan" }
    }
  ];

  // --------------------------------------------------------------------------
  // 5. EXPANDED ACT 1 SIDE GIGS, ASSAULTS, CYBERPSYCHOS & ORGANIZED CRIME (25)
  //    Synced 1:1 with CP - MDS Quests tab (incl. 5 moved + 10 added)
  // --------------------------------------------------------------------------
  const SIDE_GIGS = [
    // Original Act 1 Watson Gigs & Assaults
    { id: "g_pinewood", name: "Assault in Progress, Pinewood St.", location: "Pinewood Street", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: "Hiroto Saiki", rewardItem: "Tyrosine Injector" },
    { id: "g_hippo", name: "Gig: Hippocratic Oath", location: "Clean Cut Clinic", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Hans Otto", boss: null, rewardEddies: 120 },
    { id: "g_cat", name: "Gig: Many Ways to Skin a Cat", location: "Revere Courier Services", district: "Watson", faction: "Tyger Claws", battlesMin: 4, battlesMax: 5, elite: "Sobotka", boss: null, rewardEddies: 130 },
    { id: "g_monster", name: "Gig: Monster Hunt", location: "Ho-Oh Club", district: "Watson", faction: "Tyger Claws", battlesMin: 4, battlesMax: 6, elite: "Tyger Claws Blitzer", boss: "Jotaro Shobo", rewardEddies: 150 },
    { id: "g_wife", name: "Gig: We Have Your Wife", location: "Monkatana Workshop", district: "Westbrook", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardCard: "Nue (Rare)" },
    { id: "g_rite", name: "Gig: Rite of Passage", location: "HeavenMed Clinic", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Othmar Brasi", boss: "Brandon Frost", rewardEddies: 120 },
    { id: "g_keeps", name: "Gig: Playing for Keeps", location: "Kashuu Hanten Bar", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: null, boss: "Keisuke Kagawa", rewardEddies: 100 },
    { id: "g_charter1", name: "Assault in Progress, Charter St.", location: "Charter Street", district: "Watson", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardItem: "Health Booster" },
    { id: "g_charter2", name: "Assault in Progress, Industrial Site", location: "Industrial Site", district: "Watson", faction: "Scavengers", secondaryFaction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Tyger Claws Ozeki", boss: "Peter Upmann", rewardCard: "M251s Ajax" },
    { id: "g_malley", name: "Assault in Progress, Malley Place", location: "Malley Place Rooftop", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Tyger Claws Netrunner", boss: null, rewardItem: "RAM Jolt" },
    { id: "g_olive", name: "Gig: Olive Branch", location: "Kabuki Diner", district: "Westbrook", faction: "Tyger Claws", battlesMin: 2, battlesMax: 3, elite: "Tyger Claws Blitzer", boss: null, rewardEddies: 120 },
    { id: "g_death", name: "Gig: Until Death Do Us Part", location: "Westbrook Penthouse", district: "Westbrook", faction: "Militech", battlesMin: 2, battlesMax: 4, elite: null, boss: null, rewardEddies: 110 },

    // 5 Act 1-Available Watson Quests Moved from Act 2
    { id: "g_sacrum", name: "Sacrum Profanum / Losing My Religion", location: "Northside Docks", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Maelstrom Berserker", boss: "Maelstrom Warehouse Leader", rewardCard: "Fenrir" },
    { id: "g_dirtybiz", name: "Gig: Dirty Biz", location: "Shipyard Way BD Studio", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Maelstrom Raven", boss: "Gottfrid & Fredrik Persson", rewardEddies: 140 },
    { id: "g_neighbors", name: "Gig: Troublesome Neighbors", location: "Kabuki Residence", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Kenji Sakura", boss: "Taki Kenmochi", rewardEddies: 130 },
    { id: "g_america", name: "Gig: Welcome To America", location: "Kabuki Port", district: "Watson", faction: "Militech", battlesMin: 3, battlesMax: 5, elite: "Militech Field Engineer", boss: "Rick Young", rewardCard: "Lexington (Rare)" },
    { id: "g_shark", name: "Gig: Shark In The Water", location: "Aoba (Kabuki)", district: "Watson", faction: "Animals", battlesMin: 3, battlesMax: 5, elite: "Animals Ogre", boss: "Blake Croyle", rewardEddies: 140 },

    // 10 Curated Act 1 Watson Combat Encounters Added from Wiki (with Uploaded Portraits!)
    { id: "g_psy_mower", name: "Cyberpsycho Sighting: Lt. Mower", location: "Kabuki Market Alley", district: "Watson", faction: "Militech", battlesMin: 1, battlesMax: 2, elite: null, boss: "Cyberpsycho: Lt. Mower", rewardEddies: 150 },
    { id: "g_psy_demons", name: "Cyberpsycho Sighting: Demons of War", location: "Northside Overpass", district: "Watson", faction: "Militech", battlesMin: 1, battlesMax: 2, elite: null, boss: "Matt Liaw", rewardEddies: 140 },
    { id: "g_psy_ticket", name: "Cyberpsycho Sighting: Ticket to the Major Leagues", location: "Northside Pier", district: "Watson", faction: "Militech", battlesMin: 1, battlesMax: 2, elite: null, boss: "Alec Johnson", rewardEddies: 150 },
    { id: "g_psy_sixfeet", name: "Cyberpsycho Sighting: Six Feet Under", location: "Little China Railroad", district: "Watson", faction: "Maelstrom", battlesMin: 1, battlesMax: 2, elite: null, boss: "Lely Hein", rewardEddies: 140 },
    { id: "g_psy_bodies", name: "Cyberpsycho Sighting: Where the Bodies Hit the Floor", location: "Northside Alley", district: "Watson", faction: "Maelstrom", battlesMin: 1, battlesMax: 2, elite: null, boss: "Ellis Carter", rewardEddies: 140 },
    { id: "g_brat_kabuki", name: "Beat on the Brat: Kabuki", location: "Kabuki Rooftop Ring", district: "Watson", faction: "Unaffiliated", secondaryFaction: "Tyger Claws", battlesMin: 1, battlesMax: 1, elite: null, boss: "The Twins", rewardEddies: 150 },
    { id: "g_oca_psalm", name: "Organized Crime: Just Say No", location: "Richmond St. (Northside)", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 4, elite: "Maelstrom Berserker", boss: "Tom Ayer", rewardCard: "Psalm 11:6" },
    { id: "g_oca_buzzsaw", name: "Organized Crime: Vice Control", location: "Northside Docks", district: "Watson", faction: "Scavengers", battlesMin: 3, battlesMax: 4, elite: "Scav Ripper", boss: "Yelena Sidorova", rewardCard: "Buzzsaw" },
    { id: "g_last_login", name: "Gig: Last Login", location: "Eisenhower St. Housing", district: "Watson", faction: "Scavengers", battlesMin: 2, battlesMax: 4, elite: "Scav Butcher", boss: null, rewardEddies: 120 },
    { id: "g_scrolls", name: "Gig: Scrolls Before Swine", location: "Northside Warehouse", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 4, elite: "Maelstrom Psycho", boss: null, rewardEddies: 130 }
  ];

  // --------------------------------------------------------------------------
  // 6. FULL ACT 2 CAMPAIGN — 10 SEQUENTIAL MAIN QUESTS & 26 SIDE GIGS / VEHICLE QUESTS
  //    Synced 1:1 with CP - MDS Quests tab & wired to v14 portraits/logos.
  // --------------------------------------------------------------------------
  const ACT2_MAIN_QUESTS = [
    {
      id: "a2_m1", act: 2, name: "1. Playing For Time", location: "Municipal Landfill", district: "Badlands",
      faction: "Arasaka", battlesMin: 3, battlesMax: 4, elite: "Mantis Blade Assassin", boss: null,
      rewardEddies: 150, pickCount: 1
    },
    {
      id: "a2_m2", act: 2, name: "2. Ghost Town", location: "Raffen Shiv Hideout", district: "Badlands",
      faction: "Wraiths", battlesMin: 4, battlesMax: 6, elite: "Wraiths Goliath", boss: "Nash",
      rewardEddies: 190, rewardCard: "Widow Maker", rewardVehicle: "archer_bandit",
      sunsetMotelOnly: true, pickCount: 1
    },
    {
      id: "a2_m3", act: 2, name: "3. Lightning Breaks", location: "Satwave Power Plant", district: "Badlands",
      faction: "Kang Tao", battlesMin: 3, battlesMax: 4, elite: "Wyvern Drone", boss: null,
      rewardEddies: 170, pickCount: 1
    },
    {
      id: "a2_m4", act: 2, name: "4. Life During Wartime", location: "Regional Airport", district: "Badlands",
      faction: "Kang Tao", battlesMin: 4, battlesMax: 6, elite: "Kang Tao Heavy Mech", boss: "Kang Tao AV Officer",
      rewardEddies: 220, rewardVehicle: "scorpions_apollo", pickCount: 2
    },
    {
      id: "a2_m5", act: 2, name: "5. Automatic Love", location: "Clouds", district: "Watson",
      faction: "Tyger Claws", battlesMin: 4, battlesMax: 5, elite: "Tyger Claws Blitzer", boss: "Woodman",
      rewardEddies: 200,
      lifepathRewardCard: { Corpo: "Lizzie", "Street Kid": "Cocktail Stick", Nomad: "Cocktail Stick" },
      pickCount: 1
    },
    {
      id: "a2_m6", act: 2, name: "6. Disasterpiece", location: "Electric Corp Powerplant", district: "Westbrook",
      faction: "Scavengers", battlesMin: 4, battlesMax: 6, elite: "Scav Ripper", boss: "Scav Powerplant Boss",
      rewardEddies: 220, rewardCard: "Errata", pickCount: 1
    },
    {
      id: "a2_m7", act: 2, name: "7. I Walk The Line", location: "Grand Imperial Mall", district: "Pacifica",
      faction: "Animals", secondaryFaction: "Voodoo Boys", battlesMin: 4, battlesMax: 6, elite: "Animals Ogre", boss: "Sasquatch",
      rewardEddies: 260, rewardCard: "Sasquatch's Hammer", pickCount: 2
    },
    {
      id: "a2_m8", act: 2, name: "8. Gimme Danger", location: "Arasaka Industrial Park", district: "Westbrook",
      faction: "Arasaka", battlesMin: 5, battlesMax: 7, elite: "Arasaka Juggernaut", boss: "Arasaka Industrial Commander",
      rewardEddies: 280, rewardCard: "Prototype: Shingen Mark V", pickCount: 2
    },
    {
      id: "a2_m9", act: 2, name: "9. Play It Safe", location: "Japantown Parade", district: "Westbrook",
      faction: "Arasaka", battlesMin: 5, battlesMax: 7, elite: "Arasaka Netrunner", boss: "Sandayu Oda",
      rewardEddies: 320,
      lifepathRewardCard: { Corpo: "Genjiroh", "Street Kid": "Jinchu-maru", Nomad: "Jinchu-maru" },
      pickCount: 2
    },
    {
      id: "a2_m10", act: 2, name: "10. Search and Destroy", location: "Abandoned Apartment Building", district: "Heywood",
      faction: "Arasaka", battlesMin: 5, battlesMax: 7, elite: "Arasaka Juggernaut", boss: "Arasaka Strike Commander",
      rewardEddies: 380, allHubsAllowed: true, pickCount: 4
    }
  ];

  const ACT2_SIDE_GIGS = [
    { id: "a2_space", act: 2, name: "Space Oddity", location: "Jackson Plains", district: "Santo Domingo", faction: "Militech", battlesMin: 3, battlesMax: 4, elite: "Militech Heavy Gunner", boss: null, rewardItem: "Untitled 18 - Brancesi, 2021" },
    { id: "a2_smallman", act: 2, name: "Small Man, Big Mouth", location: "El Coyote Cojo", district: "Heywood", faction: "Valentinos", battlesMin: 2, battlesMax: 4, elite: "Valentinos Sanguinario", boss: null, rewardCard: "SEMURAI crystaljock bomber" },
    { id: "a2_prophet", act: 2, name: "The Prophet's Song", location: "Old Factory", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 4, elite: "Maelstrom Ironstormer", boss: "Jane & John Doe", rewardEddies: 180 },
    { id: "a2_bigjapan", act: 2, name: "Big In Japan", location: "Kabuki Favela", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardCard: "Scalpel" },
    { id: "a2_warmer", act: 2, name: "Gig: Getting Warmer", location: "8ug8ear Apartment", district: "Westbrook", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardEddies: 170 },
    { id: "a2_chippin", act: 2, name: "Chippin' In", location: "Ebunike Docks", district: "Watson", faction: "Maelstrom", battlesMin: 4, battlesMax: 6, elite: "Maelstrom Ironstormer", boss: "Jeremiah Grayson", rewardCards: ["Malorian Arms 3516", "Replica of Johnny's Samurai jacket"], rewardVehicle: "porsche_911_turbo" },
    { id: "a2_delamain", act: 2, name: "Don't Lose Your Mind", location: "Delamain Corp HQ", district: "Heywood", faction: "Unaffiliated", secondaryFaction: "Militech", battlesMin: 3, battlesMax: 5, elite: "Arasaka Robot (R-12)", boss: "Rogue Delamain Core", rewardVehicle: "delamain_no_21" },
    { id: "a2_hacker", act: 2, name: "Gig: Hacking The Hacker", location: "6th Street Hideout", district: "Santo Domingo", faction: "6th Street", battlesMin: 3, battlesMax: 5, elite: "6th Street Heavy Gunner", boss: "Lucius Thoran", rewardEddies: 175 },
    { id: "a2_riders", act: 2, name: "Riders on the Storm", location: "Corp-Bud Cement Factory", district: "Badlands", faction: "Wraiths", battlesMin: 4, battlesMax: 6, elite: "Wraiths Goliath", boss: "Wraith Camp Commander", rewardCards: ["Overwatch", "Problem Solver"] },
    { id: "a2_friends", act: 2, name: "With A Little Help From My Friends", location: "Corp-Bud Railroad Station", district: "Badlands", faction: "Militech", battlesMin: 4, battlesMax: 6, elite: "Militech Griffin", boss: "Militech Convoy Commander", rewardVehicle: "militech_basilisk" },
    { id: "a2_queen", act: 2, name: "Queen of the Highway", location: "Nomad Camp", district: "Badlands", faction: "Wraiths", battlesMin: 4, battlesMax: 6, elite: "Wraiths Goliath", boss: "Raffen Shiv Warlord", rewardEddies: 240 },
    { id: "a2_fortunate", act: 2, name: "Fortunate Son", location: "NC Medical Center", district: "Watson", faction: "NCPD", battlesMin: 2, battlesMax: 4, elite: "NCPD Tactical Officer", boss: null, rewardEddies: 175 },
    { id: "a2_pisces", act: 2, name: "Pisces", location: "Hiromi's Penthouse", district: "Westbrook", faction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Maiko Maeda", boss: "Hiromi Sato", rewardCard: "Tsumetogi" },
    { id: "a2_clowns", act: 2, name: "Send In The Clowns", location: "Cherry Blossom Market", district: "Westbrook", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardItem: "Ozob's Nose" },
    { id: "a2_stadium", act: 2, name: "Stadium Love", location: "Rancho Coronado", district: "Santo Domingo", faction: "6th Street", battlesMin: 3, battlesMax: 5, elite: "6th Street Heavy Gunner", boss: "Captain Sherman", rewardCard: "Divided We Stand" },
    { id: "a2_twowrongs", act: 2, name: "Gig: Two Wrongs Makes Us Right", location: "Pacifica Chapel", district: "Pacifica", faction: "Animals", battlesMin: 3, battlesMax: 5, elite: "Animals Ogre", boss: null, rewardEddies: 185 },
    { id: "a2_clampdown", act: 2, name: "Clampdown", location: "NC Prison", district: "Santo Domingo", faction: "NCPD", battlesMin: 4, battlesMax: 6, elite: "NCPD Tactical Officer", boss: "Prison Warden", rewardCard: "Coronation" },
    { id: "a2_vdb_net", act: 2, name: "Transmission: Pacifica Net", location: "Batty's Hotel Crypt", district: "Pacifica", faction: "Voodoo Boys", battlesMin: 3, battlesMax: 5, elite: "Voodoo Boys Netrunner", boss: "Placide", rewardEddies: 220, rewardCard: "Yinglong" },
    { id: "a2_hoon", act: 2, name: "I'm in Love with My Car", location: "Northside Warehouse", district: "Watson", faction: "Maelstrom", battlesMin: 2, battlesMax: 4, elite: "Maelstrom Berserker", boss: null, rewardVehicle: "quadra_hoon" },
    { id: "a2_boots", act: 2, name: "These Boots Are Made for Walkin'", location: "Badlands Landfill", district: "Badlands", faction: "Wraiths", battlesMin: 2, battlesMax: 3, elite: "Wraith Bruiser", boss: null, rewardVehicle: "thorton_rattler" },
    { id: "a2_sexwheels", act: 2, name: "Gig: Life's Work / Sex on Wheels", location: "Arroyo Garage", district: "Santo Domingo", faction: "6th Street", battlesMin: 3, battlesMax: 4, elite: "6th Street Veteran", boss: null, rewardVehicle: "quadra_vtech" },
    { id: "a2_highwayman", act: 2, name: "The Highwayman", location: "Rancho Coronado Garage", district: "Santo Domingo", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardVehicle: "arch_itsumade" },
    { id: "a2_murkman", act: 2, name: "Murk Man Returns Again Once More Forever", location: "Raffen Tunnel Cave", district: "Badlands", faction: "Wraiths", battlesMin: 2, battlesMax: 4, elite: "Wraiths Goliath", boss: null, rewardVehicle: "caliburn_murkmobile" },
    { id: "a2_glen", act: 2, name: "Beat on the Brat: The Glen", location: "The Glen Rooftop", district: "Heywood", faction: "Valentinos", battlesMin: 1, battlesMax: 1, elite: null, boss: "Cesar Diego Ruiz", rewardVehicle: "villefort_vato" },
    { id: "a2_beast", act: 2, name: "The Beast in Me", location: "Night City Circuit", district: "City Center", faction: "Militech", battlesMin: 3, battlesMax: 4, elite: "Armored Racer", boss: "Peter Sampson", rewardVehicles: ["mackinaw_beast", "quadra_cthulhu"] },
    { id: "a2_dogtown", act: 2, name: "Baby Let Me Take You Home", location: "Santo Domingo Docks", district: "Santo Domingo", faction: "BARGHEST", secondaryFaction: "6th Street", battlesMin: 3, battlesMax: 5, elite: "BARGHEST Enforcer", boss: null, rewardVehicle: "herrera_weiler" }
  ];

  const ACT2_VEHICLE_QUESTS = ACT2_SIDE_GIGS.filter(q => q.rewardVehicle || q.rewardVehicles);

  // --------------------------------------------------------------------------
  // 7. LOOKUP & DRAFT ROLL HELPERS
  // --------------------------------------------------------------------------
  function listBeltItemNames() {
    return BELT_ITEMS.map(it => it.name);
  }

  function getBeltItem(nameOrId) {
    if (!nameOrId) return null;
    const low = String(nameOrId).trim().toLowerCase();
    return BELT_ITEMS.find(it => it.id === low || it.name.toLowerCase() === low) || null;
  }

  function getQuestRewardCard(name) {
    if (!name) return null;
    const low = String(name).trim().toLowerCase();
    const hit = REWARD_POOL.find(c => c.name.toLowerCase() === low);
    if (hit) return { ...hit };
    const partial = REWARD_POOL.find(c => c.name.toLowerCase().indexOf(low) !== -1 || low.indexOf(c.name.toLowerCase()) !== -1);
    return partial ? { ...partial } : null;
  }

  function rollDraftCards(count, opts) {
    const o = opts || {};
    const allowIconic = !!o.allowIconic;
    const isBoss = !!o.isBoss;
    const preferRare = !!o.preferRare;
    const heatRareBonus = Math.max(0, Number(o.heatRareBonus) || 0);
    const rareChance = Math.min(0.85, (preferRare ? 0.45 : 0.0) + heatRareBonus);
    const n = count || 3;

    // Iconic Weapons Drop Restriction: 0% on Normal fights; halved weight & max 1 on Boss/Elite
    const nonIconic = REWARD_POOL.filter(c => c.quality !== "Iconic");
    const iconics = allowIconic ? REWARD_POOL.filter(c => c.quality === "Iconic") : [];
    const picked = [];
    const usedNames = new Set();

    let iconicAllowedLeft = allowIconic ? 1 : 0;
    const iconicChance = allowIconic ? (isBoss ? 0.22 : 0.12) : 0;

    for (let i = 0; i < n; i++) {
      let pool = nonIconic.filter(c => !usedNames.has(c.name));
      if (iconicAllowedLeft > 0 && iconics.length && Math.random() < iconicChance) {
        const icAvail = iconics.filter(c => !usedNames.has(c.name));
        if (icAvail.length) {
          const pick = icAvail[Math.floor(Math.random() * icAvail.length)];
          picked.push({ ...pick });
          usedNames.add(pick.name);
          iconicAllowedLeft--;
          continue;
        }
      }
      if (rareChance > 0 && Math.random() < rareChance) {
        const rares = pool.filter(c => c.quality === "Rare" || c.quality === "Epic");
        if (rares.length) pool = rares;
      }
      if (!pool.length) pool = REWARD_POOL.filter(c => !usedNames.has(c.name));
      if (!pool.length) break;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      picked.push({ ...pick });
      usedNames.add(pick.name);
    }
    return picked;
  }

  function getMainQuests(act) {
    return (act === 2) ? ACT2_MAIN_QUESTS : MAIN_QUESTS;
  }

  function getSideGigs(act) {
    return (act === 2) ? ACT2_SIDE_GIGS : SIDE_GIGS;
  }

  function rollWeaponStock(count, act) {
    const n = count || 3;
    const allowIconic = (act || 1) >= 2;
    const pool = REWARD_POOL.filter(c => c.type === "WEAPON" && (allowIconic || c.quality !== "Iconic"));
    const copy = pool.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    const priceByQual = { Common: 55, Uncommon: 90, Rare: 145, Epic: 210, Iconic: 320 };
    return copy.slice(0, n).map(w => ({ ...w, shopPrice: priceByQual[w.quality] || 95 }));
  }

  function formatQuestBoardTitle(q) {
    if (!q || !q.name) return "UNKNOWN CONTRACT";
    return String(q.name).replace(/^Gig:\s*/i, "");
  }

  function formatBattleRange(q) {
    if (!q) return "2-4 BATTLES";
    const lo = q.battlesMin != null ? q.battlesMin : (q.battles || 2);
    const hi = q.battlesMax != null ? q.battlesMax : (q.battles || lo + 2);
    if (lo === hi) return lo + (lo === 1 ? " BATTLE" : " BATTLES");
    return lo + "-" + hi + " BATTLES";
  }

  const SHOCK_ARC_SCALING = {
    Common:   { dmgMult: 0.00, stackMode: "one"  },
    Uncommon: { dmgMult: 0.35, stackMode: "one"  },
    Rare:     { dmgMult: 0.65, stackMode: "half" },
    Epic:     { dmgMult: 0.85, stackMode: "full" },
    Iconic:   { dmgMult: 1.00, stackMode: "full" }
  };

  function getSweepTargetCount(quality) {
    const q = String(quality || "Common");
    if (q === "Iconic") return 99;
    if (q === "Epic") return 4;
    if (q === "Rare") return 3;
    if (q === "Uncommon") return 2;
    return 1;
  }


  // --------------------------------------------------------------------------
  // 8. 22x16 CARD SPRITE REGISTRY (Weapons, Clothing & Quick Hacks)
  //    Non-iconic quality variants share their canonical base weapon sprite.
  // --------------------------------------------------------------------------
  const CARD_SPRITES = {
    // Lifepath Starter Weapons
    "arasaka unity": "weapons/firearms/unity_runner_v_emblem_22x16.json",
    "militech saratoga": "weapons/firearms/saratoga_runner_v_emblem_22x16.json",
    "street katana": "weapons/blades/katana_runner_v_emblem_22x16.json",
    "punknife": "weapons/blades/punknife_runner_v_emblem_22x16.json",
    "reinforced pipe": "weapons/blunt/reinforced_pipe_runner_v_emblem_22x16.json",
    "neon baseball bat": "weapons/blunt/baseball_bat_runner_v_emblem_22x16.json",

    // Standard / Non-Iconic Weapons (Shared across Common / Uncommon / Rare)
    "lexington (common)": "weapons/firearms/lexington_runner_v_emblem_22x16.json",
    "lexington (rare)": "weapons/firearms/lexington_runner_v_emblem_22x16.json",
    "lexington": "weapons/firearms/lexington_runner_v_emblem_22x16.json",
    "unity (common)": "weapons/firearms/unity_runner_v_emblem_22x16.json",
    "unity (uncommon)": "weapons/firearms/unity_runner_v_emblem_22x16.json",
    "nue (rare)": "weapons/firearms/nue_runner_v_emblem_22x16.json",
    "nue": "weapons/firearms/nue_runner_v_emblem_22x16.json",
    "m251s ajax": "weapons/firearms/m251s_ajax_runner_v_emblem_22x16.json",
    "ajax": "weapons/firearms/ajax_runner_v_emblem_22x16.json",
    "ds1 pulsar": "weapons/firearms/saratoga_runner_v_emblem_22x16.json",
    "m2067 defender": "weapons/firearms/defender_runner_v_emblem_22x16.json",
    "defender": "weapons/firearms/defender_runner_v_emblem_22x16.json",
    "tactician shotgun": "weapons/firearms/tactician_runner_v_emblem_22x16.json",
    "tactician": "weapons/firearms/tactician_runner_v_emblem_22x16.json",
    "thermal katana": "weapons/blades/errata_runner_v_emblem_22x16.json",
    "katana": "weapons/blades/katana_runner_v_emblem_22x16.json",
    "tanto blade": "weapons/blades/knife_runner_v_emblem_22x16.json",
    "kanabo club": "weapons/blunt/kanabo_runner_v_emblem_22x16.json",
    "kanabo": "weapons/blunt/kanabo_runner_v_emblem_22x16.json",
    "electric baton gamma": "weapons/blunt/electric_baton_gamma_iconic_runner_v_emblem_22x16.json",
    "electric baton": "weapons/blunt/electric_baton_runner_v_emblem_22x16.json",

    // Iconic Weapons
    "fenrir": "weapons/firearms/fenrir_runner_v_emblem_22x16.json",
    "psalm 11:6": "weapons/firearms/psalm_11_6_runner_v_emblem_22x16.json",
    "buzzsaw": "weapons/firearms/buzzsaw_runner_v_emblem_22x16.json",
    "kongou": "weapons/firearms/kongou_runner_v_emblem_22x16.json",
    "satori": "weapons/blades/satori_runner_v_emblem_22x16.json",
    "nehan": "weapons/blades/nehan_runner_v_emblem_22x16.json",
    "scalpel": "weapons/blades/scalpel_runner_v_emblem_22x16.json",
    "widow maker": "weapons/firearms/widow_maker_runner_v_emblem_22x16.json",
    "malorian arms 3516": "weapons/firearms/malorian_arms_3516_runner_v_emblem_22x16.json",
    "overwatch": "weapons/firearms/overwatch_runner_v_emblem_22x16.json",
    "problem solver": "weapons/firearms/problem_solver_runner_v_emblem_22x16.json",
    "lizzie": "weapons/firearms/lizzie_runner_v_emblem_22x16.json",
    "cocktail stick": "weapons/blades/cocktail_stick_runner_v_emblem_22x16.json",
    "tsumetogi": "weapons/blades/image_runner_v_emblem_22x16.json",
    "errata": "weapons/blades/errata_runner_v_emblem_22x16.json",
    "divided we stand": "weapons/firearms/divided_we_stand_runner_v_emblem_22x16.json",
    "sasquatch's hammer": "weapons/blunt/sasquatch_s_hammer_runner_v_emblem_22x16.json",
    "prototype: shingen mark v": "weapons/firearms/prototype_shingen_mark_v_runner_v_emblem_22x16.json",
    "genjiroh": "weapons/firearms/genjiroh_runner_v_emblem_22x16.json",
    "jinchu-maru": "weapons/blades/jinchu-maru_runner_v_emblem_22x16.json",
    "coronation": "weapons/firearms/coronation_runner_v_emblem_22x16.json",
    "comrade's hammer": "weapons/firearms/comrade_s_hammer_runner_v_emblem_22x16.json",
    "yinglong": "weapons/firearms/yinglong_runner_v_emblem_22x16.json",
    "cottonmouth": "weapons/blunt/cottonmouth_runner_v_emblem_22x16.json",
    "sir john phallustiff": "weapons/blunt/sir_john_phallustiff_runner_v_emblem_22x16.json",
    "guts": "weapons/firearms/guts_runner_v_emblem_22x16.json",
    "mox": "weapons/firearms/mox_runner_v_emblem_22x16.json",

    // All 12 Clothing Cards
    "edgerunner jacket": "clothes/edgerunner_jacket_01_runner_v_emblem_22x16.json",
    "militech combat boots": "clothes/militech_combat_boots_runner_v_emblem_22x16.json",
    "kiroshi visor": "clothes/kiroshi_visor_01_runner_v_emblem_22x16.json",
    "netrunner suit": "clothes/netrunner_suit_01_runner_v_emblem_22x16.json",
    "arasaka tactical vest": "clothes/arasaka_tactical_vest_runner_v_emblem_22x16.json",
    "reinforced exo-jacks": "clothes/reinforced_exo-jacks_runner_v_emblem_22x16.json",
    "optical camo cloak": "clothes/optical_camo_cloak_runner_v_emblem_22x16.json",
    "trauma synth-vest": "clothes/trauma_synth-vest_runner_v_emblem_22x16.json",
    "semurai crystaljock bomber": "clothes/semurai_crystaljock_bomber_runner_v_emblem_22x16.json",
    "johnny's aviators": "clothes/johnny_s_aviators_runner_v_emblem_22x16.json",
    "silverhand's leather vest": "clothes/silverhand_s_leather_vest_runner_v_emblem_22x16.json",
    "replica of johnny's samurai jacket": "clothes/replica_of_johnny_s_samurai_jacket_runner_v_emblem_22x16.json",

    // All 17 Quick Hacks
    "ping": "quickhacks/ping_runner_v_emblem_22x16.json",
    "short circuit": "quickhacks/short_circuit_runner_v_emblem_22x16.json",
    "overheat": "quickhacks/overheat_runner_v_emblem_22x16.json",
    "reboot optics": "quickhacks/reboot_optics_runner_v_emblem_22x16.json",
    "contagion": "quickhacks/contagion_runner_v_emblem_22x16.json",
    "synapse burnout": "quickhacks/synapse_burnout_runner_v_emblem_22x16.json",
    "cyberware malfunction": "quickhacks/cyberware_malfunction_runner_v_emblem_22x16.json",
    "sonic shock": "quickhacks/sonic_shock_runner_v_emblem_22x16.json",
    "memory wipe": "quickhacks/memory_wipe_runner_v_emblem_22x16.json",
    "request backup": "quickhacks/request_backup_runner_v_emblem_22x16.json",
    "bait": "quickhacks/bait_runner_v_emblem_22x16.json",
    "detonate grenade": "quickhacks/detonate_grenade_runner_v_emblem_22x16.json",
    "cripple movement": "quickhacks/cripple_movement_runner_v_emblem_22x16.json",
    "weapon glitch": "quickhacks/weapon_glitch_runner_v_emblem_22x16.json",
    "cyberpsychosis": "quickhacks/cyberpsychosis_runner_v_emblem_22x16.json",
    "suicide": "quickhacks/suicide_runner_v_emblem_22x16.json",
    "system collapse": "quickhacks/system_collapse_runner_v_emblem_22x16.json"
  };

  function getCardSpriteAsset(cardOrName) {
    if (!cardOrName) return null;
    if (typeof cardOrName === "object" && cardOrName.spriteAsset) return cardOrName.spriteAsset;
    const rawName = (typeof cardOrName === "object") ? (cardOrName.name || "") : String(cardOrName);
    const cleaned = rawName.replace(/\++\s*$/, "").trim().toLowerCase();
    if (CARD_SPRITES[cleaned]) return CARD_SPRITES[cleaned];
    // Strip trailing "(Common)" / "(Uncommon)" / "(Rare)" / "(Epic)" to share base weapon sprite across qualities
    const baseOnly = cleaned.replace(/\s*\((common|uncommon|rare|epic|starter)\)\s*$/, "").trim();
    if (CARD_SPRITES[baseOnly]) return CARD_SPRITES[baseOnly];
    return null;
  }

  return {
    CARD_SPRITES,
    getCardSpriteAsset,
    SHOCK_ARC_SCALING,
    getSweepTargetCount,
    LIFEPATHS,
    BASE_DECK,
    BELT_ITEMS,
    REWARD_POOL,
    MAIN_QUESTS,
    SIDE_GIGS,
    ACT2_MAIN_QUESTS,
    ACT2_SIDE_GIGS,
    ACT2_VEHICLE_QUESTS,
    getMainQuests,
    getSideGigs,
    rollWeaponStock,
    listBeltItemNames,
    getBeltItem,
    getQuestRewardCard,
    rollDraftCards,
    formatQuestBoardTitle,
    formatBattleRange
  };
})();
