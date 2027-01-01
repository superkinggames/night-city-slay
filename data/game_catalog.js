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
    { name: "Militech Combat Boots", type: "CLOTHING", slot: "Footwear", quality: "Common", cost: 1, block: 5, thornsDmg: 3, vfx: "shield", desc: "+5 BLK & reflect 3 Thorns DMG to attackers." },
    { name: "Kiroshi Visor", type: "CLOTHING", quality: "Common", cost: 0, block: 2, draw: 1, vfx: "shield", desc: "0R: +2 BLK & Draw 1 card." },
    { name: "Ping", type: "HACK", quality: "Common", cost: 0, aoe: true, status: "PING", stacks: 1, draw: 1, vfx: "hack", desc: "0R: Reveal all enemy intents & Draw 1." },
    { name: "Short Circuit", type: "HACK", quality: "Common", cost: 1, dmg: 7, status: "SHOCK", stacks: 1, actionFx: "shock", vfx: "shock", desc: "7 Shock DMG (+50% vs Machines) & 1 SHOCK." },
    { name: "Overheat", type: "HACK", quality: "Common", cost: 1, dmg: 3, status: "BURN", stacks: 3, actionFx: "explode", vfx: "burn", desc: "3 DMG & apply 3 BURN." },
    { name: "Reboot Optics", type: "HACK", quality: "Common", cost: 1, status: "BLIND", stacks: 1, actionFx: "shock", vfx: "hack", desc: "Apply BLIND (-50% enemy attack DMG)." }
  ];

  // --------------------------------------------------------------------------
  // 2. ALL 25 BELT ITEMS (Non-Deck Consumables — 1 RAM default in combat)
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
      effect: { aoeDmg: 18, comicFlash: true },
      desc: "Deal 18 explosive DMG to target + 1 unit above & below.",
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
    },
    // --- 12 EXPANDED BELT ITEMS (Card Draw, RAM Fuel, Cleanse, Upgraded Meds & Throwables) ---
    {
      id: "stamina_booster", name: "Stamina Booster", category: "Combat Booster", rarity: "Common",
      cost: 40, ramCost: 0, inCombatOnly: true, icon: "[+DRW]",
      spriteAsset: "items/stamina_booster_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { drawCards: 2 },
      desc: "Immediately Draw 2 cards (0 RAM in combat).",
      tradeoff: "Single-use; exhausts on play."
    },
    {
      id: "synaptic_accelerator_vial", name: "Synaptic Accelerator Vial", category: "Combat Stim", rarity: "Uncommon",
      cost: 60, ramCost: 1, inCombatOnly: true, icon: "[>>3]",
      spriteAsset: "items/synaptic_accelerator_vial_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemBoost",
      effect: { drawCards: 3, tempCritBonus: 0.10, endTurnRandomDiscard: 1 },
      desc: "Draw 3 cards & gain +10% Crit Chance for 1 turn.",
      tradeoff: "Discard 1 random card at end of turn; costs 1 RAM in combat."
    },
    {
      id: "glitter", name: "Glitter", category: "Combat Stim", rarity: "Rare",
      cost: 75, ramCost: 1, inCombatOnly: true, icon: "[*GL*]",
      spriteAsset: "items/glitter_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemRam",
      effect: { drawCards: 3, turnAllCardDiscount: 1, selfStatusEndTurn: { key: "BURN", stacks: 2 }, nextTurnDrawPenalty: 1 },
      desc: "Draw 3 cards & all cards cost -1 RAM for the rest of this turn.",
      tradeoff: "Inflicts 2 BURN on self at turn end & -1 Draw next turn; costs 1 RAM."
    },
    {
      id: "militech_tactical_shard", name: "Militech Tactical Shard", category: "Data Shard", rarity: "Rare",
      cost: 70, ramCost: 1, inCombatOnly: true, icon: "[0xDR]",
      spriteAsset: "items/militech_tactical_shard_runner_v_emblem_22x16.json",
      sfxEvent: "hack_cast", vfxType: "itemRam",
      effect: { discardUpTo: 2, drawCards: 3, pingAllEnemies: true },
      desc: "Discard up to 2 cards from hand, Draw 3 fresh cards & Ping all enemies.",
      tradeoff: "Exhausts permanently after single use; costs 1 RAM in combat."
    },
    {
      id: "overclock_cell", name: "Overclock Cell", category: "Combat Booster", rarity: "Rare",
      cost: 85, ramCost: 0, inCombatOnly: true, icon: "[+3R!]",
      spriteAsset: "items/overclock_cell_runner_v_emblem_22x16.json",
      sfxEvent: "item_boost", vfxType: "itemRam",
      effect: { gainRam: 3, selfHpLoss: 6 },
      desc: "Immediately gain +3 RAM for the current turn (0 RAM activation).",
      tradeoff: "Lose 6 HP (neural overload) immediately on activation."
    },
    {
      id: "memory_boost_shard", name: "Memory Boost Shard", category: "Data Shard", rarity: "Uncommon",
      cost: 55, ramCost: 0, inCombatOnly: true, icon: "[+R2T]",
      spriteAsset: "items/memory_boost_shard_runner_v_emblem_22x16.json",
      sfxEvent: "hack_cast", vfxType: "itemRam",
      effect: { gainRam: 1, ramPerTurn: 1, ramPerTurnTurns: 2, noBeltBlockTurn: true },
      desc: "Gain +1 RAM now & +1 RAM at the start of your next 2 turns (0 RAM).",
      tradeoff: "Cannot gain Block from Belt Items this turn; single-use."
    },
    {
      id: "ice_breaker_daemon_shard", name: "ICE-Breaker Daemon Shard", category: "Data Shard", rarity: "Rare",
      cost: 80, ramCost: 1, inCombatOnly: true, icon: "[0x0R]",
      spriteAsset: "items/ice-breaker_daemon_shard_runner_v_emblem_22x16.json",
      sfxEvent: "hack_cast", vfxType: "itemRam",
      effect: { nextHackZeroCost: true, nextHackDmgMult: 0.50, nextHackExtraStrip: 4 },
      desc: "Next Quick Hack played this turn costs 0 RAM, +50% DMG & strips +4 ARM.",
      tradeoff: "Exhausts permanently after single use; costs 1 RAM in combat."
    },
    {
      id: "maxdoc_mk2", name: "MaxDoc Mk.2", category: "Medical Inhaler", rarity: "Uncommon",
      cost: 75, ramCost: 1, inCombatOnly: false, icon: "[++HP]",
      spriteAsset: "items/maxdoc_mk-2_runner_v_emblem_22x16.json",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { heal: 35, cleanseCount: 1 },
      desc: "Immediately restore 35 HP & cleanse 1 debuff stack (combat or map).",
      tradeoff: "Costs 1 RAM in combat (0 RAM with Health Freak)."
    },
    {
      id: "detoxifier_ampoule", name: "Detoxifier Ampoule", category: "Medical Inhaler", rarity: "Common",
      cost: 45, ramCost: 1, inCombatOnly: true, icon: "[CLNS]",
      spriteAsset: "items/detoxifier_ampoule_runner_v_emblem_22x16.json",
      sfxEvent: "item_heal", vfxType: "itemHeal",
      effect: { cleanseStatuses: ["BURN", "BLEED", "CONTAGION", "BLIND"], gainBlock: 6 },
      desc: "Cleanse all Burn, Bleed, Contagion & Blind debuffs on V & gain +6 BLK.",
      tradeoff: "Does not restore HP; costs 1 RAM in combat (0 RAM with Health Freak)."
    },
    {
      id: "char_incendiary_grenade", name: "Char Incendiary Grenade", category: "Throwable", rarity: "Uncommon",
      cost: 50, ramCost: 1, inCombatOnly: true, icon: "[^*^]",
      spriteAsset: "items/char_incendiary_grenade_runner_v_emblem_22x16.json",
      sfxEvent: "item_frag", vfxType: "burn", actionFx: "explode",
      effect: { aoeDmg: 10, aoeStatus: "BURN", aoeStacks: 3, comicFlash: true },
      desc: "Deal 10 Thermal DMG & apply 3 BURN to target + 1 unit above & below.",
      tradeoff: "Lower upfront burst than Frag; costs 1 RAM in combat."
    },
    {
      id: "biohaz_grenade", name: "BioHaz Grenade", category: "Throwable", rarity: "Rare",
      cost: 65, ramCost: 1, inCombatOnly: true, icon: "[☣*☣]",
      spriteAsset: "items/biohaz_grenade_runner_v_emblem_22x16.json",
      sfxEvent: "item_frag", vfxType: "contagion", actionFx: "explode",
      effect: { aoeDmg: 8, aoeStatus: "CONTAGION", aoeStacks: 3, comicFlash: true },
      desc: "Deal 8 Bio DMG & apply 3 CONTAGION to target ±1 adjacent (spreads on kill).",
      tradeoff: "Mechs/Bots/Drones immune to Contagion; costs 1 RAM in combat."
    },
    {
      id: "flashbang_grenade", name: "Flashbang Grenade", category: "Throwable", rarity: "Common",
      cost: 40, ramCost: 1, inCombatOnly: true, icon: "[X*X]",
      spriteAsset: "items/flashbang_grenade_runner_v_emblem_22x16.json",
      sfxEvent: "item_emp", vfxType: "shock", actionFx: "shock",
      effect: { aoeStatusAll: "BLIND", aoeStacks: 1, drawCards: 1 },
      desc: "Apply 1 BLIND (-50% enemy attack DMG) to ALL living enemies & Draw 1 card.",
      tradeoff: "Deals 0 direct DMG; costs 1 RAM in combat."
    }
  ];

  // --------------------------------------------------------------------------
  // 3. REWARD POOL & NAMED QUEST REWARD CARDS
  // --------------------------------------------------------------------------
  const REWARD_POOL = [
    // Common / Uncommon / Rare Weapons
    { name: "Lexington", type: "WEAPON", weaponClass: "Firearms", quality: "Common", cost: 1, dmg: 3, hits: 2, actionFx: "bullet", vfx: "shot", desc: "2x3 rapid pistol burst." },
    { name: "Lexington", type: "WEAPON", weaponClass: "Firearms", quality: "Rare", cost: 1, dmg: 4, hits: 3, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "3x4 auto-pistol sweep." },
    { name: "Nue", type: "WEAPON", weaponClass: "Firearms", quality: "Rare", cost: 1, dmg: 10, hits: 1, stripArmor: 2, actionFx: "bullet", vfx: "shot", desc: "Heavy Arasaka sidearm: 10 DMG, Strip 2 ARM." },
    { name: "M251s Ajax", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon", cost: 2, dmg: 5, hits: 2, stripArmor: 3, bulletSweep: "heavy", actionFx: "bullet", vfx: "shot", desc: "2x5 AR sweep; Strip 3 ARM; +2 DMG vs Gangs." },
    { name: "DS1 Pulsar", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon", cost: 1, dmg: 3, hits: 3, bulletSweep: "smg", actionFx: "bullet", vfx: "shot", desc: "3x3 SMG sweep across targets." },
    { name: "M2067 Defender", type: "WEAPON", weaponClass: "Firearms", quality: "Rare", cost: 2, dmg: 4, hits: 4, heavy: true, bulletSweep: "heavy", actionFx: "bullet", vfx: "shot", desc: "4x4 LMG suppression sweep." },
    { name: "Tactician Shotgun", type: "WEAPON", weaponClass: "Firearms", quality: "Uncommon", cost: 2, dmg: 13, hits: 1, heavy: true, blastAdjacent: true, stripArmor: 4, actionFx: "explode", vfx: "shot", desc: "13 buckshot DMG (Target ±1 Adj); Strip 4 ARM." },
    { name: "Thermal Katana", type: "WEAPON", weaponClass: "Edged", quality: "Uncommon", cost: 1, dmg: 6, hits: 1, status: "BURN", stacks: 2, actionFx: "blood", vfx: "slash", desc: "6 DMG & apply 2 BURN." },
    { name: "Tanto Blade", type: "WEAPON", weaponClass: "Edged", quality: "Common", cost: 1, dmg: 5, hits: 1, status: "BLEED", stacks: 2, actionFx: "blood", vfx: "slash", desc: "5 DMG & apply 2 BLEED." },
    { name: "Kanabo Club", type: "WEAPON", weaponClass: "Blunt", quality: "Uncommon", cost: 2, dmg: 12, hits: 1, block: 3, heavy: true, actionFx: "impact", vfx: "bash", desc: "12 heavy Blunt DMG & +3 BLK." },
    { name: "Electric Baton Gamma", type: "WEAPON", weaponClass: "Blunt", quality: "Rare", cost: 1, dmg: 7, hits: 1, status: "SHOCK", stacks: 2, actionFx: "shock", vfx: "shock", desc: "7 Blunt DMG & 2 SHOCK (+50% vs Machines)." },

    // Clothing Cards (All 28 from CP - MDS — supports 5-Tier Quality Scaling Common -> Epic + Iconic)
    // Original 12 Apparel Items (fully wired incl. Thorns, Firepower, Counter-Attack)
    { name: "Edgerunner Jacket", type: "CLOTHING", slot: "Outerwear", quality: "Common", cost: 1, block: 5, draw: 1, vfx: "shield", desc: "+5 BLK & Draw 1 card.", upgradeDesc: "+8 BLK & Draw 1 card." },
    { name: "Militech Combat Boots", type: "CLOTHING", slot: "Footwear", quality: "Common", cost: 1, block: 5, thornsDmg: 3, vfx: "shield", desc: "+5 BLK & reflect 3 Thorns DMG to attackers.", upgradeDesc: "+7 BLK & reflect 5 Thorns DMG." },
    { name: "Kiroshi Visor", type: "CLOTHING", slot: "Headwear", quality: "Common", cost: 0, block: 2, draw: 1, vfx: "shield", desc: "0R: +2 BLK & Draw 1 card.", upgradeDesc: "0R: +4 BLK & Draw 1 card." },
    { name: "Netrunner Suit", type: "CLOTHING", slot: "Innerwear", quality: "Uncommon", cost: 1, block: 4, nextHackDiscount: 1, vfx: "shield", desc: "+4 BLK; next Quick Hack costs -1 RAM.", upgradeDesc: "+6 BLK; next Quick Hack costs -2 RAM." },
    { name: "Arasaka Tactical Vest", type: "CLOTHING", slot: "Outerwear", quality: "Rare", cost: 2, block: 12, retainBlock: true, vfx: "shield", desc: "+12 BLK & Retain unused Block next turn.", upgradeDesc: "+16 BLK & Retain unused Block." },
    { name: "Reinforced Exo-Jacks", type: "CLOTHING", slot: "Footwear", quality: "Uncommon", cost: 1, block: 6, nextTurnRam: 1, vfx: "shield", desc: "+6 BLK & +1 RAM next turn.", upgradeDesc: "+9 BLK & +1 RAM next turn." },
    { name: "Optical Camo Cloak", type: "CLOTHING", slot: "Outerwear", quality: "Rare", cost: 2, block: 10, dodgeHalf: true, vfx: "shield", desc: "+10 BLK; enemy attacks deal 50% less DMG this turn.", upgradeDesc: "+14 BLK & 50% Dodge." },
    { name: "Trauma Synth-Vest", type: "CLOTHING", slot: "Outerwear", quality: "Uncommon", cost: 1, block: 7, healBelowHalf: 4, vfx: "shield", desc: "+7 BLK; if HP < 50%, heal +4 HP.", upgradeDesc: "+10 BLK; heal +6 HP below 50%." },
    { name: "SEMURAI crystaljock bomber", type: "CLOTHING", slot: "Outerwear", quality: "Rare", cost: 1, block: 8, nextWpnBonusDmg: 3, vfx: "shield", desc: "+8 BLK; next Weapon played deals +3 DMG.", upgradeDesc: "+11 BLK; next Weapon +4 DMG." },
    { name: "Johnny's Aviators", type: "CLOTHING", slot: "Headwear", quality: "Iconic", cost: 1, block: 6, combatFirepower: 1, draw: 1, vfx: "shield", desc: "+6 BLK, Draw 1 & +1 Firepower (+1 DMG all combat).", upgradeDesc: "+8 BLK & +2 Firepower." },
    { name: "Silverhand's Leather Vest", type: "CLOTHING", slot: "Outerwear", quality: "Iconic", cost: 2, block: 10, retainBlock: true, counterDmg: 8, vfx: "shield", desc: "+10 BLK, Retain Block & Counter-Attack 8 DMG when struck.", upgradeDesc: "+14 BLK & Counter-Attack 12 DMG." },
    { name: "Replica of Johnny's Samurai jacket", type: "CLOTHING", slot: "Outerwear", quality: "Iconic", cost: 2, block: 12, combatFirepower: 1, nextTurnRam: 1, vfx: "shield", desc: "+12 BLK, +1 Firepower & +1 RAM next turn.", upgradeDesc: "+16 BLK, +2 Firepower & +1 RAM next turn." },

    // 16 New Expanded Night City Apparel Cards (Build v22)
    { name: "Nomad Duster", type: "CLOTHING", slot: "Outerwear", quality: "Common", cost: 1, block: 5, cleanseDebuff: 1, vfx: "shield", desc: "+5 BLK & cleanse 1 debuff stack on V.", upgradeDesc: "+8 BLK, cleanse 2 debuffs & Draw 1." },
    { name: "Maelstrom Chrome Vest", type: "CLOTHING", slot: "Outerwear", quality: "Common", cost: 1, block: 6, thornsDmg: 4, vfx: "shield", desc: "+6 BLK & reflect 4 Thorns DMG to attackers.", upgradeDesc: "+9 BLK & reflect 6 Thorns DMG." },
    { name: "Tyger Claw Oni Mask", type: "CLOTHING", slot: "Headwear", quality: "Common", cost: 1, block: 3, nextWpnCritBonus: 0.15, vfx: "shield", desc: "+3 BLK; next Weapon gains +15% Crit Chance.", upgradeDesc: "+5 BLK; next Weapon gains +25% Crit." },
    { name: "Kevlar Cargo Pants", type: "CLOTHING", slot: "Legs", quality: "Common", cost: 1, block: 5, retainBlock: true, vfx: "shield", desc: "+5 BLK & Retain unused Block next turn.", upgradeDesc: "+8 BLK, Retain Block & Draw 1." },
    { name: "Badlands Dust-Goggles", type: "CLOTHING", slot: "Face", quality: "Common", cost: 0, block: 2, draw: 1, cleanseDebuff: 1, vfx: "shield", desc: "0R: +2 BLK, Draw 1 & cleanse 1 debuff.", upgradeDesc: "0R: +4 BLK, Draw 1 & cleanse 2 debuffs." },
    { name: "6th Street Flak Harness", type: "CLOTHING", slot: "Outerwear", quality: "Common", cost: 2, block: 9, thornsDmg: 2, retainBlock: true, vfx: "shield", desc: "+9 BLK, Retain Block & reflect 2 Thorns DMG.", upgradeDesc: "+13 BLK, Retain Block & 4 Thorns." },
    { name: "Wraiths Spiked Jacket", type: "CLOTHING", slot: "Outerwear", quality: "Uncommon", cost: 1, block: 6, combatFirepower: 1, thornsDmg: 3, vfx: "shield", desc: "+6 BLK, +1 Firepower & reflect 3 Thorns DMG.", upgradeDesc: "+9 BLK, +2 Firepower & 5 Thorns." },
    { name: "Voodoo Boys Net-Hood", type: "CLOTHING", slot: "Headwear", quality: "Uncommon", cost: 1, block: 4, nextHackDiscount: 1, nextHackBonusDmg: 3, vfx: "shield", desc: "+4 BLK; next Quick Hack costs -1R & deals +3 DMG.", upgradeDesc: "+6 BLK; next Hack -1R & +6 DMG." },
    { name: "Valentinos Gold Blazer", type: "CLOTHING", slot: "Outerwear", quality: "Uncommon", cost: 1, block: 7, nextWpnCritBonus: 0.20, draw: 1, vfx: "shield", desc: "+7 BLK, Draw 1 & next Weapon +20% Crit.", upgradeDesc: "+10 BLK, Draw 1 & +30% Crit." },
    { name: "Arasaka Cyber-Mesh Shirt", type: "CLOTHING", slot: "Innerwear", quality: "Uncommon", cost: 1, block: 5, nextTurnRam: 1, cleanseDebuff: 1, vfx: "shield", desc: "+5 BLK, +1 RAM next turn & cleanse 1 debuff.", upgradeDesc: "+8 BLK, +1 RAM & cleanse 2 debuffs." },
    { name: "Militech Exo-Greaves", type: "CLOTHING", slot: "Legs", quality: "Uncommon", cost: 2, block: 9, counterDmg: 5, vfx: "shield", desc: "+9 BLK & Counter-Attack 5 DMG when struck.", upgradeDesc: "+13 BLK & Counter-Attack 8 DMG." },
    { name: "Kang Tao Smart-Weave Suit", type: "CLOTHING", slot: "Innerwear", quality: "Rare", cost: 1, block: 7, nextWpnBonusDmg: 3, nextHackDiscount: 1, vfx: "shield", desc: "+7 BLK; next Weapon +3 DMG & next Hack -1R.", upgradeDesc: "+10 BLK; next Weapon +5 DMG & Hack -1R." },
    { name: "David's Edgerunner Jacket", type: "CLOTHING", slot: "Outerwear", quality: "Iconic", cost: 2, block: 12, nextTurnRam: 1, draw: 2, vfx: "shield", desc: "+12 BLK, Draw 2 cards & +1 RAM next turn.", upgradeDesc: "+16 BLK, Draw 2 & +2 RAM next turn." },
    { name: "MaxTac Tactical Rig", type: "CLOTHING", slot: "Outerwear", quality: "Iconic", cost: 2, block: 16, retainBlock: true, thornsDmg: 6, vfx: "shield", desc: "+16 BLK, Retain Block & reflect 6 Thorns DMG.", upgradeDesc: "+20 BLK, Retain Block & 9 Thorns." },
    { name: "Yorinobu's Corporate Coat", type: "CLOTHING", slot: "Outerwear", quality: "Iconic", cost: 1, block: 10, nextTurnRam: 1, nextHackDiscount: 2, vfx: "shield", desc: "+10 BLK, +1 RAM next turn & next Hack -2R.", upgradeDesc: "+14 BLK, +1 RAM & next Hack -3R." },
    { name: "Mox Neon Corset", type: "CLOTHING", slot: "Innerwear", quality: "Iconic", cost: 1, block: 8, nextWpnBonusDmg: 4, nextWpnCritBonus: 0.25, vfx: "shield", desc: "+8 BLK; next Weapon gains +4 DMG & +25% Crit.", upgradeDesc: "+11 BLK; next Weapon +6 DMG & +35% Crit." },

    // Quick Hacks (All 17 CP - MDS Programs — scaled across Common / Uncommon / Rare / Epic + Iconic!)
    { name: "Short Circuit", type: "HACK", quality: "Common", cost: 1, dmg: 7, status: "SHOCK", stacks: 1, actionFx: "shock", vfx: "shock", desc: "7 Shock DMG (+50% vs Machines) & 1 SHOCK.", upgradeDesc: "10 Shock DMG & 2 SHOCK." },
    { name: "Overheat", type: "HACK", quality: "Common", cost: 1, dmg: 3, status: "BURN", stacks: 3, actionFx: "explode", vfx: "burn", desc: "3 DMG & apply 3 BURN.", upgradeDesc: "6 DMG & apply 5 BURN." },
    { name: "Reboot Optics", type: "HACK", quality: "Common", cost: 1, status: "BLIND", stacks: 1, actionFx: "shock", vfx: "hack", desc: "Apply BLIND (-50% enemy attack DMG).", upgradeDesc: "Apply 2 BLIND & Strip 4 ARM." },
    { name: "Ping", type: "HACK", quality: "Common", cost: 0, aoe: true, status: "PING", stacks: 1, draw: 1, vfx: "hack", desc: "0R: Reveal all enemy intents & Draw 1.", upgradeDesc: "0R: Reveal all intents, Draw 2 & next Hack -1R." },
    { name: "Contagion", type: "HACK", quality: "Rare", cost: 2, aoe: true, dmg: 3, status: "CONTAGION", stacks: 3, actionFx: "shock", vfx: "contagion", desc: "All foes: 3 DMG & 3 CONTAGION (spreads on kill).", upgradeDesc: "All foes: 5 DMG & 5 CONTAGION." },
    { name: "Synapse Burnout", type: "HACK", quality: "Rare", cost: 2, dmg: 12, refundOnKill: 2, actionFx: "shock", vfx: "hack", desc: "12 Neural DMG; refund +2 RAM on kill.", upgradeDesc: "16 Neural DMG; refund +3 RAM on kill." },
    { name: "Cyberware Malfunction", type: "HACK", quality: "Uncommon", cost: 1, stripArmor: 10, status: "MALFUNCTION", stacks: 2, actionFx: "shock", vfx: "shock", desc: "Strip 10 ARM & apply 2 MALFUNCTION.", upgradeDesc: "Strip 16 ARM & apply 3 MALFUNCTION." },
    { name: "Sonic Shock", type: "HACK", quality: "Uncommon", cost: 1, cancelBuff: true, stripArmor: 4, vfx: "hack", desc: "Silence enemy Buff/Heal & Strip 4 ARM.", upgradeDesc: "0R: Silence Buff/Heal & Strip 8 ARM." },
    { name: "Memory Wipe", type: "HACK", quality: "Rare", cost: 2, cancelIntent: true, draw: 1, vfx: "hack", desc: "Cancel target enemy's current intent & Draw 1.", upgradeDesc: "1R: Cancel intent & Draw 2." },
    { name: "Request Backup", type: "HACK", quality: "Uncommon", cost: 1, cancelIntent: true, nextTurnRam: 2, vfx: "hack", desc: "Disrupt enemy comms (cancel intent) & +2 RAM next turn.", upgradeDesc: "Cancel intent & +3 RAM next turn." },
    { name: "Cripple Movement", type: "HACK", quality: "Common", cost: 1, status: "ROOT", stacks: 1, cancelMelee: true, rootKillHeal: 6, rootKillRam: 1, actionFx: "shock", vfx: "hack", desc: "Root target (cancels melee/charge); killing rooted foe heals +6 HP & +1 RAM.", upgradeDesc: "Also strips 4 ARM; heals 10 HP on kill." },
    { name: "Weapon Glitch", type: "HACK", quality: "Uncommon", cost: 1, status: "JAMMED", stacks: 1, jamAtkPenalty: 4, actionFx: "shock", vfx: "shock", desc: "Jam weapon (-4 ATK & disables multi-hit); Firearms gain +20% Crit vs target.", upgradeDesc: "Jams for 2 turns; weapon explodes for 8 DMG." },
    { name: "Bait", type: "HACK", quality: "Common", cost: 0, stripArmor: 4, draw: 1, vfx: "hack", desc: "0R: Strip 4 ARM & Draw 1 card.", upgradeDesc: "Strip 8 ARM & Draw 1 card." },
    { name: "Detonate Grenade", type: "HACK", quality: "Iconic", cost: 3, aoe: true, dmg: 22, nextHackDiscount: 2, actionFx: "explode", vfx: "burn", desc: "22 AoE DMG to all foes; next Quick Hack -2 RAM.", upgradeDesc: "30 AoE DMG; next Quick Hack costs 0 RAM." },
    { name: "Cyberpsychosis", type: "HACK", quality: "Iconic", cost: 3, status: "PSYCHOSIS", stacks: 2, psychosisMult: 1.4, actionFx: "shock", vfx: "hack", desc: "Force enemy to attack its own allies at +40% DMG for 2 turns (or self if alone).", upgradeDesc: "+75% DMG; if alone hits self twice." },
    { name: "Suicide", type: "HACK", quality: "Iconic", cost: 3, suicideHack: true, bossDmg: 45, healPct: 0.15, actionFx: "explode", vfx: "burn", desc: "Non-Boss shoots self for 2x its attack DMG (45 DMG to Boss); Heal 15% Max HP.", upgradeDesc: "Heal 25% Max HP; 60 DMG to Boss." },
    { name: "System Collapse", type: "HACK", quality: "Iconic", cost: 4, collapseThreshold: 0.45, bossDmg: 40, cancelIntent: true, exhaust: true, actionFx: "shock", vfx: "shock", desc: "Silently neutralize non-Boss below 45% HP (or 40 DMG & Stun Boss); Exhausts.", upgradeDesc: "Threshold 60% HP; 55 DMG to Boss." },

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
      id: "q1", name: "1. The Rescue", location: "Scavenger Den (Japantown)", district: "Westbrook",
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
      rewardEddies: 150, rewardItem: "Black Lace", rewardCard: "Chaos", pickCount: 1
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
    { id: "g_rite", name: "Gig: Rite of Passage", location: "HeavenMed Clinic", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Othmar Brasi", boss: "Brandon Frost", rewardEddies: 120 },
    { id: "g_keeps", name: "Gig: Playing for Keeps", location: "Kashuu Hanten Bar", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: null, boss: "Keisuke Kagawa", rewardEddies: 100 },
    { id: "g_charter1", name: "Assault in Progress, Charter St.", location: "Charter Street", district: "Watson", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardItem: "Health Booster" },
    { id: "g_charter2", name: "Assault in Progress, Industrial Site", location: "Industrial Site", district: "Watson", faction: "Scavengers", secondaryFaction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Tyger Claws Ozeki", boss: "Peter Upmann", rewardCard: "M251s Ajax" },
    { id: "g_malley", name: "Assault in Progress, Malley Place", location: "Malley Place Rooftop", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Tyger Claws Netrunner", boss: null, rewardItem: "RAM Jolt" },

    // 5 Act 1-Available Watson Quests Moved from Act 2
    { id: "g_sacrum", name: "Sacrum Profanum / Losing My Religion", location: "Northside Docks", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Maelstrom Berserker", boss: "Maelstrom Warehouse Leader", rewardCard: "Fenrir" },
    { id: "g_dirtybiz", name: "Gig: Dirty Biz", location: "Shipyard Way BD Studio", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 5, elite: "Maelstrom Raven", boss: "Gottfrid & Fredrik Persson", rewardEddies: 140 },
    { id: "g_neighbors", name: "Gig: Troublesome Neighbors", location: "Kabuki Residence", district: "Watson", faction: "Tyger Claws", battlesMin: 3, battlesMax: 5, elite: "Kenji Sakura", boss: "Taki Kenmochi", rewardEddies: 130 },
    { id: "g_america", name: "Gig: Welcome to America, Comrade", location: "Kabuki Port", district: "Watson", faction: "Militech", battlesMin: 3, battlesMax: 5, elite: "Militech Field Engineer", boss: "Rick Young", rewardCard: "Lexington (Rare)" },
    { id: "g_shark", name: "Gig: Shark In The Water", location: "Aoba (Kabuki)", district: "Watson", faction: "Animals", battlesMin: 3, battlesMax: 5, elite: "Animals Ogre", boss: "Blake Croyle", rewardEddies: 140 },

    // 10 Curated Act 1 Watson Combat Encounters Added from Wiki (with Uploaded Portraits!)
    { id: "g_psy_mower", name: "Cyberpsycho Sighting: Lt. Mower", location: "Kabuki Market Alley", district: "Watson", faction: "Militech", battlesMin: 1, battlesMax: 2, elite: null, boss: "Cyberpsycho: Lt. Mower", rewardEddies: 150 },
    { id: "g_psy_demons", name: "Cyberpsycho Sighting: Demons of War", location: "Northside Overpass", district: "Watson", faction: "Militech", battlesMin: 1, battlesMax: 2, elite: null, boss: "Matt Liaw", rewardEddies: 140 },
    { id: "g_psy_ticket", name: "Cyberpsycho Sighting: Ticket to the Major Leagues", location: "Northside Pier", district: "Watson", faction: "Militech", battlesMin: 1, battlesMax: 2, elite: null, boss: "Alec Johnson", rewardEddies: 150 },
    { id: "g_psy_sixfeet", name: "Cyberpsycho Sighting: Six Feet Under", location: "Little China Railroad", district: "Watson", faction: "Maelstrom", battlesMin: 1, battlesMax: 2, elite: null, boss: "Lely Hein", rewardEddies: 140 },
    { id: "g_psy_bodies", name: "Cyberpsycho Sighting: Where the Bodies Hit the Floor", location: "Northside Alley", district: "Watson", faction: "Maelstrom", battlesMin: 1, battlesMax: 2, elite: null, boss: "Ellis Carter", rewardEddies: 140 },
    { id: "g_brat_kabuki", name: "Beat on the Brat: Kabuki", location: "Kabuki Rooftop Ring", district: "Watson", faction: "Unaffiliated", secondaryFaction: "Tyger Claws", battlesMin: 1, battlesMax: 1, elite: null, boss: "The Twins", rewardEddies: 150 },
    { id: "g_oca_psalm", name: "Organized Crime: Just Say No", location: "Richmond St. (Northside)", district: "Watson", faction: "Maelstrom", battlesMin: 3, battlesMax: 4, elite: "Maelstrom Berserker", boss: "Tom Ayer", rewardCard: "Psalm 11:6" },
    { id: "g_oca_buzzsaw", name: "Organized Crime: Vice Control", location: "Ross St., Northside", district: "Watson", faction: "Scavengers", battlesMin: 3, battlesMax: 4, elite: "Scav Ripper", boss: "Yelena Sidorova", rewardCard: "Buzzsaw" },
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
      id: "a2_m5", act: 2, name: "5. Automatic Love", location: "Clouds (Japantown)", district: "Westbrook",
      faction: "Tyger Claws", battlesMin: 4, battlesMax: 5, elite: "Tyger Claws Blitzer", boss: "Woodman",
      rewardEddies: 200,
      lifepathRewardCard: { Corpo: "Lizzie", "Street Kid": "Cocktail Stick", Nomad: "Cocktail Stick" },
      pickCount: 1
    },
    {
      id: "a2_m6", act: 2, name: "6. Disasterpiece", location: "Electric Corp Powerplant (Arroyo)", district: "Santo Domingo",
      faction: "Scavengers", battlesMin: 4, battlesMax: 6, elite: "Scav Ripper", boss: "Scav Powerplant Boss",
      rewardEddies: 220, rewardCard: "Errata", pickCount: 1
    },
    {
      id: "a2_m7", act: 2, name: "7. I Walk The Line", location: "Grand Imperial Mall", district: "Pacifica",
      faction: "Animals", secondaryFaction: "Voodoo Boys", battlesMin: 4, battlesMax: 6, elite: "Animals Ogre", boss: "Sasquatch",
      rewardEddies: 260, rewardCard: "Sasquatch's Hammer", pickCount: 2
    },
    {
      id: "a2_m8", act: 2, name: "8. Gimme Danger", location: "Arasaka Industrial Park (Arroyo)", district: "Santo Domingo",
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
    { id: "a2_space", act: 2, name: "Space Oddity", location: "Rancho Coronado → Jackson Plains", district: "Santo Domingo", faction: "Militech", battlesMin: 3, battlesMax: 4, elite: "Militech Heavy Gunner", boss: null, rewardItem: "Untitled 18 - Brancesi, 2021" },
    { id: "a2_smallman", act: 2, name: "Small Man, Big Mouth", location: "Tirempire Auto Shop (Arroyo)", district: "Santo Domingo", faction: "Valentinos", battlesMin: 2, battlesMax: 4, elite: "Valentinos Sanguinario", boss: null, rewardCard: "SEMURAI crystaljock bomber" },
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
    { id: "a2_clowns", act: 2, name: "Send In The Clowns", location: "Little China (Pickup: Cherry Blossom)", district: "Watson", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardItem: "Ozob's Nose" },
    { id: "a2_stadium", act: 2, name: "Stadium Love", location: "Rancho Coronado", district: "Santo Domingo", faction: "6th Street", battlesMin: 3, battlesMax: 5, elite: "6th Street Heavy Gunner", boss: "6th Street Gang Leader", rewardCard: "Divided We Stand" },
    { id: "a2_twowrongs", act: 2, name: "Gig: Two Wrongs Makes Us Right", location: "Pacifica Chapel", district: "Pacifica", faction: "Animals", battlesMin: 3, battlesMax: 5, elite: "Animals Ogre", boss: null, rewardEddies: 185 },
    { id: "a2_clampdown", act: 2, name: "Clampdown", location: "NC Prison", district: "Santo Domingo", faction: "NCPD", battlesMin: 4, battlesMax: 6, elite: "NCPD Tactical Officer", boss: "Prison Warden", rewardCard: "Coronation" },
    { id: "a2_vdb_net", act: 2, name: "Transmission: Pacifica Net", location: "Batty's Hotel Crypt", district: "Pacifica", faction: "Voodoo Boys", battlesMin: 3, battlesMax: 5, elite: "Voodoo Boys Netrunner", boss: "Placide", rewardEddies: 220, rewardCard: "Yinglong" },
    { id: "a2_hoon", act: 2, name: "I'm in Love with My Car", location: "Northside Warehouse", district: "Watson", faction: "Maelstrom", battlesMin: 2, battlesMax: 4, elite: "Maelstrom Berserker", boss: null, rewardVehicle: "quadra_hoon" },
    { id: "a2_boots", act: 2, name: "These Boots Are Made for Walkin'", location: "Badlands Landfill", district: "Badlands", faction: "Wraiths", battlesMin: 2, battlesMax: 3, elite: "Wraith Bruiser", boss: null, rewardVehicle: "thorton_rattler" },
    { id: "a2_lifeswork", act: 2, name: "Gig: Life's Work", location: "The Glen Auto Shop", district: "Heywood", faction: "6th Street", battlesMin: 3, battlesMax: 4, elite: "6th Street Veteran", boss: null, rewardEddies: 180 },
    { id: "a2_sexwheels", act: 2, name: "Sex on Wheels", location: "Rancho Coronado Garage", district: "Santo Domingo", faction: "Scavengers", battlesMin: 2, battlesMax: 4, elite: "Scav Ripper", boss: null, rewardVehicle: "quadra_vtech" },
    { id: "a2_highwayman", act: 2, name: "The Highwayman", location: "Rancho Coronado Garage", district: "Santo Domingo", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardVehicle: "arch_itsumade" },
    { id: "a2_murkman", act: 2, name: "Murk Man Returns Again Once More Forever", location: "Raffen Tunnel Cave", district: "Badlands", faction: "Wraiths", battlesMin: 2, battlesMax: 4, elite: "Wraiths Goliath", boss: null, rewardVehicle: "caliburn_murkmobile" },
    { id: "a2_glen", act: 2, name: "Beat on the Brat: The Glen", location: "The Glen Rooftop", district: "Heywood", faction: "Valentinos", battlesMin: 1, battlesMax: 1, elite: null, boss: "Cesar Diego Ruiz", rewardVehicle: "villefort_vato" },
    { id: "a2_beast", act: 2, name: "The Beast in Me", location: "Night City Circuit", district: "City Center", faction: "Militech", battlesMin: 3, battlesMax: 4, elite: "Armored Racer", boss: "Peter Sampson", rewardVehicles: ["mackinaw_beast", "quadra_cthulhu"] },
    { id: "a2_dogtown", act: 2, name: "Baby Let Me Take You", location: "Arasaka Docks (Waterfront)", district: "Santo Domingo", faction: "Arasaka", battlesMin: 3, battlesMax: 5, elite: "Arasaka Armored Enforcer", boss: null, rewardVehicle: "herrera_weiler" },
    // 3 Wakako Okada Westbrook Gigs (unlocked post-Watson lockdown in Act 2)
    { id: "g_wife", act: 2, name: "Gig: We Have Your Wife", location: "Monokatana Workshop", district: "Westbrook", faction: "Tyger Claws", battlesMin: 3, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardCard: "Nue (Rare)" },
    { id: "g_olive", act: 2, name: "Gig: Olive Branch", location: "Japantown Diner", district: "Westbrook", faction: "Tyger Claws", battlesMin: 2, battlesMax: 3, elite: "Tyger Claws Blitzer", boss: null, rewardEddies: 155 },
    { id: "g_death", act: 2, name: "Gig: Until Death Do Us Part", location: "North Oak Penthouse", district: "Westbrook", faction: "Tyger Claws", battlesMin: 2, battlesMax: 4, elite: "Tyger Claws Blitzer", boss: null, rewardEddies: 165 },
    // Additional Wiki Act 2 Side Jobs
    { id: "a2_ezekiel", act: 2, name: "Ezekiel Saw The Wheel", location: "BuryGer Diner (Arroyo)", district: "Santo Domingo", faction: "Scavengers", battlesMin: 2, battlesMax: 3, elite: "Scav Butcher", boss: null, rewardEddies: 160 },
    { id: "a2_pony", act: 2, name: "Shape of a Pony", location: "Rancho Coronado (Muamar Reyes)", district: "Santo Domingo", faction: "6th Street", battlesMin: 2, battlesMax: 4, elite: "6th Street Heavy Gunner", boss: null, rewardEddies: 175 }
  ];

  const ACT2_VEHICLE_QUESTS = ACT2_SIDE_GIGS.filter(q => q.rewardVehicle || q.rewardVehicles);

  // --------------------------------------------------------------------------
  // 6B. FULL ACT 3 CAMPAIGN — DOGTOWN & ARASAKA TOWER ENDGAME (5 MAIN + 8 GIGS)
  // --------------------------------------------------------------------------
  const ACT3_MAIN_QUESTS = [
    {
      id: "a3_m1", act: 3, name: "1. Dog Eat Dog", location: "Dogtown Stadium", district: "Dogtown",
      faction: "BARGHEST", secondaryFaction: "Unaffiliated", battlesMin: 4, battlesMax: 5,
      elite: "BARGHEST Enforcer", boss: "Chimera",
      rewardEddies: 320, rewardCard: "Hawk", allHubsAllowed: true, pickCount: 2
    },
    {
      id: "a3_m2", act: 3, name: "2. You Know My Name", location: "Black Sapphire", district: "Dogtown",
      faction: "BARGHEST", battlesMin: 4, battlesMax: 6,
      elite: "BARGHEST Enforcer", boss: "Colonel Kurt Hansen",
      rewardEddies: 380, rewardCards: ["Tsunami Rasetsu", "Bald Eagle"], pickCount: 2
    },
    {
      id: "a3_m3", act: 3, name: "3. Somewhat Damaged", location: "Cynosure Facility", district: "Dogtown",
      faction: "Militech", battlesMin: 4, battlesMax: 6,
      elite: "Militech Minotaur Mech", boss: "Cerberus",
      rewardEddies: 420, rewardCards: ["Erebus", "Crowbar (Iconic)"], pickCount: 2
    },
    {
      id: "a3_m4", act: 3, name: "4. Nocturne Op55N1", location: "Embers", district: "Corpo Plaza",
      faction: "Arasaka", secondaryFaction: "NCPD", battlesMin: 4, battlesMax: 6,
      elite: "Arasaka Elite Spec-Ops", boss: "MaxTac Officer",
      rewardEddies: 450, rewardCard: "Pride", allHubsAllowed: true, embersPrep: true, pickCount: 3
    },
    {
      id: "a3_m5", act: 3, name: "5. (Don't Fear) The Reaper", location: "Arasaka Tower", district: "Corpo Plaza",
      faction: "Arasaka", battlesMin: 5, battlesMax: 7,
      elite: "Arasaka Juggernaut", boss: "Adam Smasher",
      rewardEddies: 600, rewardCards: ["Ba Xing Chong", "Caretaker's Spade"],
      allHubsAllowed: true, pickCount: 3, finalCampaignBoss: true
    }
  ];

  const ACT3_SIDE_GIGS = [
    { id: "a3_g1", act: 3, name: "Firestarter", location: "Dogtown Stadium Core", district: "Dogtown", faction: "BARGHEST", battlesMin: 3, battlesMax: 5, elite: "BARGHEST Enforcer", boss: null, rewardCards: ["Fang", "Wild Dog"], rewardEddies: 240 },
    { id: "a3_g2", act: 3, name: "The Killing Moon", location: "NCX Orbital Spaceport", district: "Pacifica", faction: "Militech", battlesMin: 4, battlesMax: 6, elite: "Militech Minotaur Mech", boss: "Militech Convoy Commander", rewardCard: "Pariah", rewardEddies: 280 },
    { id: "a3_g3", act: 3, name: "Black Steel in the Hour of Chaos", location: "Dogtown Convoy Highway", district: "Dogtown", faction: "NCPD", secondaryFaction: "BARGHEST", battlesMin: 3, battlesMax: 5, elite: "NCPD Tactical Officer", boss: "MaxTac Officer", rewardCard: "MaxTac Tactical Rig", rewardEddies: 260 },
    { id: "a3_g4", act: 3, name: "Birds with Broken Wings", location: "Dogtown Stacks", district: "Dogtown", faction: "BARGHEST", battlesMin: 3, battlesMax: 4, elite: "BARGHEST Enforcer", boss: null, rewardCard: "NDI Osprey", rewardEddies: 220 },
    { id: "a3_g5", act: 3, name: "Gig: Waiting for Dodger", location: "Dogtown Police Precinct", district: "Dogtown", faction: "BARGHEST", battlesMin: 3, battlesMax: 4, elite: "BARGHEST Enforcer", boss: null, rewardCards: ["Volkodav", "Rosco"], rewardEddies: 210 },
    { id: "a3_g6", act: 3, name: "Gig: Spy in the Jungle", location: "Terra Cognita Museum", district: "Dogtown", faction: "Scavengers", secondaryFaction: "BARGHEST", battlesMin: 3, battlesMax: 5, elite: "Scav Ripper", boss: "Scav Powerplant Boss", rewardCard: "Pizdets", rewardEddies: 230 },
    { id: "a3_g7", act: 3, name: "Gig: Roads to Redemption", location: "Dogtown Black Market Vault", district: "Dogtown", faction: "BARGHEST", battlesMin: 3, battlesMax: 5, elite: "BARGHEST Enforcer", boss: null, rewardCard: "Hercules 3AX", rewardEddies: 250 },
    { id: "a3_g8", act: 3, name: "Arasaka Counter-Intel Raid", location: "Corpo Plaza Datacenter", district: "Corpo Plaza", faction: "Arasaka", battlesMin: 3, battlesMax: 5, elite: "Arasaka Elite Spec-Ops", boss: "Arasaka Strike Commander", rewardCard: "Yorinobu's Corporate Coat", rewardEddies: 270 }
  ];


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

  const QUALITY_RANK = { Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Iconic: 5 };

  function stripQualitySuffix(name) {
    const s = String(name || "").trim();
    const plusMatch = s.match(/(\++)$/);
    const plus = plusMatch ? plusMatch[1] : "";
    const core = plus ? s.slice(0, -plus.length).trim() : s;
    const cleaned = core.replace(/\s*\((Common|Uncommon|Rare|Epic|Iconic|Starter)\)\s*$/i, "").trim();
    return cleaned + plus;
  }

  function getQuestRewardCard(name) {
    if (!name) return null;
    const raw = String(name).trim();
    const qMatch = raw.match(/^(.*?)\s*\((Common|Uncommon|Rare|Epic|Iconic|Starter)\)\s*$/i);
    const wantBase = (qMatch ? qMatch[1] : raw).trim().toLowerCase();
    const wantQual = qMatch ? qMatch[2].toLowerCase() : null;

    if (wantQual) {
      const exactQ = REWARD_POOL.find(c =>
        stripQualitySuffix(c.name).toLowerCase() === wantBase &&
        String(c.quality || "Common").toLowerCase() === wantQual
      );
      if (exactQ) return { ...exactQ, name: stripQualitySuffix(exactQ.name) };
    }
    const exactName = REWARD_POOL.find(c => stripQualitySuffix(c.name).toLowerCase() === wantBase);
    if (exactName) return { ...exactName, name: stripQualitySuffix(exactName.name) };
    const partial = REWARD_POOL.find(c => {
      const cn = stripQualitySuffix(c.name).toLowerCase();
      return cn.indexOf(wantBase) !== -1 || wantBase.indexOf(cn) !== -1;
    });
    return partial ? { ...partial, name: stripQualitySuffix(partial.name) } : null;
  }

  // Merge all 174 uploaded CP - MDS weapons from data/weapons_catalog.js into REWARD_POOL
  // Strip quality tags from names (text color indicates rarity) while keeping distinct quality tiers!
  (function mergeExtendedWeapons() {
    REWARD_POOL.forEach(c => {
      if (c && c.name) c.name = stripQualitySuffix(c.name);
    });
    if (!window.NCS_WEAPONS || !Array.isArray(window.NCS_WEAPONS.LIST)) return;
    const keyOf = c => stripQualitySuffix(c && c.name).toLowerCase() + "|" + String((c && c.quality) || "Common").toLowerCase();
    const existing = new Map();
    REWARD_POOL.forEach(c => existing.set(keyOf(c), c));

    window.NCS_WEAPONS.LIST.forEach(w => {
      if (!w || !w.name) return;
      w.name = stripQualitySuffix(w.name);
      const k = keyOf(w);
      const match = existing.get(k);
      if (!match) {
        const copy = { ...w, name: w.name };
        REWARD_POOL.push(copy);
        existing.set(k, copy);
      } else {
        if (!match.spriteAsset && w.spriteAsset) match.spriteAsset = w.spriteAsset;
        if (!match.upgradeDesc && w.upgradeDesc) match.upgradeDesc = w.upgradeDesc;
        if (!match.subType && w.subType) match.subType = w.subType;
        if (!match.source && w.source) match.source = w.source;
        if (!match.actTier && w.actTier) match.actTier = w.actTier;
      }
    });
  })();

  // --------------------------------------------------------------------------
  // QUALITY TIER SCALING ENGINE (Build v22): Clothing & Quick Hack Tiers
  // Scales non-Iconic Clothing & Quick Hacks cleanly across Common -> Epic
  // without appending quality text to item names (indicated by text color).
  // --------------------------------------------------------------------------

  // Iconic Uniqueness: only 1 copy of any Iconic card (Weapon, Clothing, or Quick Hack) can ever drop in a run
  function getIconicKey(cardOrName) {
    if (!cardOrName) return "";
    const raw = (typeof cardOrName === "object") ? (cardOrName.name || "") : String(cardOrName);
    return stripQualitySuffix(raw.replace(/\++\s*$/, "").trim()).toLowerCase();
  }

  function getDroppedIconicSet(st) {
    const s = st || window.state;
    const set = new Set();
    if (!s) return set;
    if (Array.isArray(s.droppedIconics)) {
      s.droppedIconics.forEach(k => { if (k) set.add(getIconicKey(k)); });
    }
    const piles = [s.deck, s.hand, s.drawPile, s.discardPile];
    piles.forEach(pile => {
      if (!Array.isArray(pile)) return;
      pile.forEach(c => {
        if (c && c.quality === "Iconic") {
          const k = getIconicKey(c);
          if (k) set.add(k);
        }
      });
    });
    return set;
  }

  function isIconicAvailable(card, st) {
    if (!card || card.quality !== "Iconic") return true;
    const key = getIconicKey(card);
    if (!key) return true;
    return !getDroppedIconicSet(st).has(key);
  }

  function markIconicDropped(st, cardOrName) {
    const s = st || window.state;
    if (!s || !cardOrName) return false;
    if (typeof cardOrName === "object" && cardOrName.quality !== "Iconic") return false;
    const key = getIconicKey(cardOrName);
    if (!key) return false;
    if (!Array.isArray(s.droppedIconics)) s.droppedIconics = [];
    if (!s.droppedIconics.includes(key)) {
      s.droppedIconics.push(key);
      return true;
    }
    return false;
  }

  function scaleClothingToQuality(baseCard, targetQuality) {
    if (!baseCard || baseCard.quality === "Iconic") return { ...baseCard };
    const baseR = QUALITY_RANK[baseCard.quality || "Common"] || 1;
    const tgtR = Math.max(baseR, Math.min(4, QUALITY_RANK[targetQuality] || baseR));
    const tiers = ["", "Common", "Uncommon", "Rare", "Epic"];
    const finalQ = tiers[tgtR];
    const delta = tgtR - baseR;
    const out = { ...baseCard, quality: finalQ };
    if (delta <= 0) return out;

    const cleanName = stripQualitySuffix(baseCard.name);
    out.name = cleanName;
    out.block = (out.block || 0) + delta * 2;

    const extras = [];
    if (out.thornsDmg) { out.thornsDmg += delta; extras.push("Reflect " + out.thornsDmg + " Thorns"); }
    if (out.counterDmg) { out.counterDmg += delta * 2; extras.push("Counter " + out.counterDmg + " DMG"); }
    if (out.healBelowHalf) { out.healBelowHalf += delta * 2; extras.push("Heal +" + out.healBelowHalf + " HP <50%"); }
    if (out.nextWpnBonusDmg) { out.nextWpnBonusDmg += delta; extras.push("Next Wpn +" + out.nextWpnBonusDmg + " DMG"); }
    if (out.nextWpnCritBonus) { out.nextWpnCritBonus = Number((out.nextWpnCritBonus + delta * 0.05).toFixed(2)); extras.push("Next Wpn +" + Math.round(out.nextWpnCritBonus * 100) + "% Crit"); }
    if (out.nextHackBonusDmg) { out.nextHackBonusDmg += delta * 2; extras.push("Next Hack +" + out.nextHackBonusDmg + " DMG"); }
    if (out.cleanseDebuff) { out.cleanseDebuff += (delta >= 2 ? 1 : 0); extras.push("Cleanse " + out.cleanseDebuff); }
    if (out.combatFirepower) { out.combatFirepower += (delta >= 2 ? 1 : 0); extras.push("+" + out.combatFirepower + " Firepower"); }
    if (out.nextHackDiscount) extras.push("Next Hack -" + out.nextHackDiscount + "R");
    if (out.nextTurnRam) extras.push("+" + out.nextTurnRam + " RAM next turn");
    if (out.retainBlock) extras.push("Retain BLK");
    if (out.dodgeHalf) extras.push("50% Dodge");

    // Rare & Epic Clothing bonus tactical riders
    if (tgtR >= 3 && !out.draw && !out.retainBlock && !out.dodgeHalf) {
      out.draw = 1;
    }
    if (tgtR >= 4 && !out.retainBlock && !out.nextTurnRam) {
      out.retainBlock = true;
      extras.push("Retain BLK");
    }
    if (out.draw) extras.push("Draw " + out.draw);

    out.desc = (out.cost === 0 ? "0R: " : "") + "+" + out.block + " BLK" + (extras.length ? ("; " + extras.join(" & ") + ".") : ".");
    return out;
  }

  function scaleQuickHackToQuality(baseCard, targetQuality) {
    if (!baseCard || baseCard.quality === "Iconic") return { ...baseCard };
    const baseR = QUALITY_RANK[baseCard.quality || "Common"] || 1;
    const tgtR = Math.max(baseR, Math.min(4, QUALITY_RANK[targetQuality] || baseR));
    const tiers = ["", "Common", "Uncommon", "Rare", "Epic"];
    const finalQ = tiers[tgtR];
    const delta = tgtR - baseR;
    const out = { ...baseCard, quality: finalQ };
    if (delta <= 0) return out;

    const cleanName = stripQualitySuffix(baseCard.name);
    out.name = cleanName;

    if (out.dmg) out.dmg += delta * (out.aoe ? 2 : 3);
    if (out.stacks) out.stacks += (delta >= 2 ? 2 : 1);
    if (out.stripArmor) out.stripArmor += delta * 3;
    if (out.jamAtkPenalty) out.jamAtkPenalty += delta;
    if (out.refundOnKill && delta >= 1) out.refundOnKill += 1;
    if (out.nextTurnRam && delta >= 2) out.nextTurnRam += 1;
    if (tgtR >= 3 && !out.draw && (cleanName === "Ping" || cleanName === "Bait" || cleanName === "Memory Wipe")) {
      out.draw = (out.draw || 0) + 1;
    }
    if (tgtR >= 4 && !out.nextHackDiscount && out.cost >= 1) {
      out.nextHackDiscount = 1;
    }

    const parts = [];
    if (out.aoe) parts.push("All foes");
    if (out.dmg) parts.push(out.dmg + " DMG");
    if (out.stripArmor) parts.push("Strip " + out.stripArmor + " ARM");
    if (out.status) parts.push("+" + (out.stacks || 1) + " " + out.status);
    if (out.cancelIntent) parts.push("Cancel Intent");
    if (out.cancelBuff) parts.push("Silence Buff");
    if (out.cancelMelee) parts.push("Cancel Melee (+6HP/+1R kill)");
    if (out.jamAtkPenalty) parts.push("-" + out.jamAtkPenalty + " ATK & +20% Gun Crit");
    if (out.refundOnKill) parts.push("+" + out.refundOnKill + "R on kill");
    if (out.nextTurnRam) parts.push("+" + out.nextTurnRam + " RAM next turn");
    if (out.nextHackDiscount) parts.push("Next Hack -" + out.nextHackDiscount + "R");
    if (out.draw) parts.push("Draw " + out.draw);
    out.desc = (out.cost === 0 ? "0R: " : "") + parts.join(" • ") + ".";
    return out;
  }

  function rollDynamicQuality(opts) {
    const o = opts || {};
    const curAct = o.act || (window.state && window.state.act) || 1;
    const isBoss = !!o.isBoss;
    const allowIconic = !!o.allowIconic;
    const preferRare = !!o.preferRare;
    const heatRareBonus = Math.max(0, Number(o.heatRareBonus) || 0);
    const stage = (window.state && window.state.battleIdx) || 1;

    // Base rarity weights ensure healthy Uncommon / Rare / Epic variety even in Act 1!
    let wCom = (isBoss || allowIconic) ? 0.04 : (curAct >= 2 ? 0.10 : Math.max(0.10, 0.28 - stage * 0.04));
    let wUnc = (isBoss || allowIconic) ? 0.22 : 0.38;
    let wRar = (isBoss || allowIconic) ? 0.42 : (0.26 + (preferRare ? 0.12 : 0) + heatRareBonus * 0.6);
    let wEpi = (isBoss || allowIconic) ? 0.32 : (0.08 + (curAct >= 2 ? 0.10 : 0) + (preferRare ? 0.10 : 0) + heatRareBonus * 0.5);

    const total = wCom + wUnc + wRar + wEpi;
    let r = Math.random() * total;
    if ((r -= wCom) <= 0) return "Common";
    if ((r -= wUnc) <= 0) return "Uncommon";
    if ((r -= wRar) <= 0) return "Rare";
    return "Epic";
  }

  function rollDraftCards(count, opts) {
    const o = opts || {};
    const allowIconic = !!o.allowIconic;
    const isBoss = !!o.isBoss;
    const curAct = o.act || (window.state && window.state.act) || 1;
    const n = count || 3;

    const actAllowed = REWARD_POOL.filter(c => !c.actTier || c.actTier <= curAct || (isBoss && c.actTier <= curAct + 1));
    const nonIconicByType = {
      WEAPON:   actAllowed.filter(c => c.type === "WEAPON" && c.quality !== "Iconic"),
      HACK:     actAllowed.filter(c => c.type === "HACK" && c.quality !== "Iconic"),
      CLOTHING: actAllowed.filter(c => c.type === "CLOTHING" && c.quality !== "Iconic")
    };
    const droppedIconics = getDroppedIconicSet(o.state || window.state);
    const isFreshIconic = c => c.quality === "Iconic" && !droppedIconics.has(getIconicKey(c));
    const iconicByType = {
      WEAPON:   actAllowed.filter(c => c.type === "WEAPON" && isFreshIconic(c)),
      HACK:     actAllowed.filter(c => c.type === "HACK" && isFreshIconic(c)),
      CLOTHING: actAllowed.filter(c => c.type === "CLOTHING" && isFreshIconic(c))
    };

    // Guaranteed 3-Category Variety (Weapon + Quick Hack + Clothing) shuffled cleanly!
    const slotTypes = ["WEAPON", "HACK", "CLOTHING"];
    for (let i = slotTypes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = slotTypes[i]; slotTypes[i] = slotTypes[j]; slotTypes[j] = tmp;
    }

    const picked = [];
    const usedBaseNames = new Set();
    let iconicAllowedLeft = allowIconic ? 1 : 0;
    const iconicChance = allowIconic ? (isBoss ? 0.30 : 0.18) : 0;

    for (let i = 0; i < n; i++) {
      const wantType = slotTypes[i % slotTypes.length];
      if (iconicAllowedLeft > 0 && iconicByType[wantType] && iconicByType[wantType].length && Math.random() < iconicChance) {
        const icAvail = iconicByType[wantType].filter(c => !usedBaseNames.has(stripQualitySuffix(c.name).toLowerCase()));
        if (icAvail.length) {
          const icPick = { ...icAvail[Math.floor(Math.random() * icAvail.length)] };
          picked.push(icPick);
          usedBaseNames.add(stripQualitySuffix(icPick.name).toLowerCase());
          iconicAllowedLeft--;
          continue;
        }
      }

      const targetQ = rollDynamicQuality(o);
      let pool = (nonIconicByType[wantType] || []).filter(c => !usedBaseNames.has(stripQualitySuffix(c.name).toLowerCase()));
      if (!pool.length) pool = actAllowed.filter(c => c.quality !== "Iconic" && !usedBaseNames.has(stripQualitySuffix(c.name).toLowerCase()));
      if (!pool.length) break;

      if (wantType === "WEAPON") {
        const matchedQ = pool.filter(c => c.quality === targetQ || (targetQ === "Epic" && c.quality === "Rare"));
        const wPool = matchedQ.length ? matchedQ : pool;
        const chosen = { ...wPool[Math.floor(Math.random() * wPool.length)] };
        picked.push(chosen);
        usedBaseNames.add(stripQualitySuffix(chosen.name).toLowerCase());
      } else if (wantType === "HACK") {
        // Pick from all 13 non-iconic Quick Hacks and scale up to rolled targetQ (Uncommon/Rare/Epic)!
        const maxRank = QUALITY_RANK[targetQ] || 2;
        const eligible = pool.filter(c => (QUALITY_RANK[c.quality || "Common"] || 1) <= maxRank);
        const hPool = eligible.length ? eligible : pool;
        const base = hPool[Math.floor(Math.random() * hPool.length)];
        const scaled = scaleQuickHackToQuality(base, targetQ);
        picked.push(scaled);
        usedBaseNames.add(stripQualitySuffix(base.name).toLowerCase());
      } else {
        // Pick from all 21 non-iconic Clothing cards and scale up to rolled targetQ (Common/Uncommon/Rare/Epic)!
        const maxRank = QUALITY_RANK[targetQ] || 2;
        const eligible = pool.filter(c => (QUALITY_RANK[c.quality || "Common"] || 1) <= maxRank);
        const cPool = eligible.length ? eligible : pool;
        const base = cPool[Math.floor(Math.random() * cPool.length)];
        const scaled = scaleClothingToQuality(base, targetQ);
        picked.push(scaled);
        usedBaseNames.add(stripQualitySuffix(base.name).toLowerCase());
      }
    }
    return picked;
  }

  function getMainQuests(act) {
    if (act === 3) return ACT3_MAIN_QUESTS;
    if (act === 2) return ACT2_MAIN_QUESTS;
    return MAIN_QUESTS;
  }

  function getSideGigs(act) {
    if (act === 3) return ACT3_SIDE_GIGS;
    if (act === 2) return ACT2_SIDE_GIGS;
    return SIDE_GIGS;
  }

  function rollWeaponStock(count, act, st) {
    const n = count || 3;
    const allowIconic = (act || 1) >= 2;
    const droppedIconics = getDroppedIconicSet(st || window.state);
    const pool = REWARD_POOL.filter(c =>
      c.type === "WEAPON" &&
      (c.quality !== "Iconic" || (allowIconic && !droppedIconics.has(getIconicKey(c))))
    );
    const copy = pool.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    const picked = [];
    const seenKeys = new Set();
    for (let i = 0; i < copy.length && picked.length < n; i++) {
      const key = getIconicKey(copy[i]);
      if (copy[i].quality === "Iconic" && seenKeys.has(key)) continue;
      seenKeys.add(key);
      picked.push(copy[i]);
    }
    const priceByQual = { Common: 55, Uncommon: 90, Rare: 145, Epic: 210, Iconic: 320 };
    return picked.map(w => ({ ...w, shopPrice: priceByQual[w.quality] || 95 }));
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
    "tsunami rasetsu": "weapons/firearms/tsunami_rasetsu_runner_v_emblem_22x16.json",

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
    // 16 Bespoke Expanded Apparel Cards (28 / 28 unique uploaded 22x16 sprites)
    "nomad duster": "clothes/nomad_duster_runner_v_emblem_22x16.json",
    "maelstrom chrome vest": "clothes/maelstrom_chrome_vest_runner_v_emblem_22x16.json",
    "tyger claw oni mask": "clothes/tyger_claw_oni_mask_runner_v_emblem_22x16.json",
    "kevlar cargo pants": "clothes/kevlar_cargo_pants_runner_v_emblem_22x16.json",
    "badlands dust-goggles": "clothes/badlands_dust-goggles_runner_v_emblem_22x16.json",
    "6th street flak harness": "clothes/6th_street_flak_harness_runner_v_emblem_22x16.json",
    "wraiths spiked jacket": "clothes/wraiths_spiked_jacket_runner_v_emblem_22x16.json",
    "voodoo boys net-hood": "clothes/voodoo_boys_net-hood_runner_v_emblem_22x16.json",
    "valentinos gold blazer": "clothes/valentinos_gold_blazer_runner_v_emblem_22x16.json",
    "arasaka cyber-mesh shirt": "clothes/arasaka_cyber-mesh_shirt_runner_v_emblem_22x16.json",
    "militech exo-greaves": "clothes/militech_exo-greaves_runner_v_emblem_22x16.json",
    "kang tao smart-weave suit": "clothes/kang_tao_smart-weave_suit_runner_v_emblem_22x16.json",
    "david's edgerunner jacket": "clothes/david_s_edgerunner_jacket_runner_v_emblem_22x16.json",
    "maxtac tactical rig": "clothes/maxtac_tactical_rig_runner_v_emblem_22x16.json",
    "yorinobu's corporate coat": "clothes/yorinobu_s_corporate_coat_runner_v_emblem_22x16.json",
    "mox neon corset": "clothes/mox_neon_corset_runner_v_emblem_22x16.json",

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
    if (window.NCS_WEAPONS && typeof window.NCS_WEAPONS.get === "function") {
      const wHit = window.NCS_WEAPONS.get(rawName) || window.NCS_WEAPONS.get(baseOnly);
      if (wHit && wHit.spriteAsset) return wHit.spriteAsset;
    }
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
    ACT3_MAIN_QUESTS,
    ACT3_SIDE_GIGS,
    getMainQuests,
    getSideGigs,
    rollWeaponStock,
    listBeltItemNames,
    getBeltItem,
    getQuestRewardCard,
    getIconicKey,
    getDroppedIconicSet,
    isIconicAvailable,
    markIconicDropped,
    stripQualitySuffix,
    scaleClothingToQuality,
    scaleQuickHackToQuality,
    rollDraftCards,
    formatQuestBoardTitle,
    formatBattleRange
  };
})();
