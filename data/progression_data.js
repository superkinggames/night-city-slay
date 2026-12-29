// ============================================================================
// NIGHT CITY SLAY // CHARACTER PROGRESSION DATA (data/progression_data.js)
// Pure data module synced to CP - MDS:
//   - Leveling & Attributes (Update 2.0+ / Phantom Liberty caps, Street Cred
//     1-50 w/ Option B Night City Logistics, 5 Core Attributes)
//   - Perk Trees (5 Attribute trees across Rookie 4 / Pro 9 / Phenom 15 /
//     Legend 20, including all 5 Option B re-themed Rookie perks)
//   - Passive Skills & Relic (Headhunter, Netrunner, Shinobi, Solo, Engineer
//     Ranks 5-60 + all 9 Phantom Liberty Relic Perks)
// Pure data — edit thresholds, bonuses, or add perks here with zero drift.
// ============================================================================
window.NCS_PROGRESSION_DATA = (() => {
  const CAPS = {
    maxLevel: 60,           // Phantom Liberty cap (50 Base / 60 PL)
    maxStreetCred: 50,
    maxAttribute: 20,
    baseAttribute: 3,         // Each of 5 attributes starts at 3 (15 total)
    startingAttrPoints: 7,    // 7 starting points to allocate (22 total at L1)
    startingPerkPoints: 1,    // 1 starting perk point (funded into 1 origin Rookie perk)
    attrPointsPerLevel: 2,    // +2 Attribute Points every level up
    perkPointsEveryNLevels: 2,// +1 Perk Point every 2 levels (even levels: 2, 4, 6, ...)
    maxPassiveRank: 60,
    maxRelicPoints: 15,
    perkTierThresholds: [4, 9, 15, 20]
  };

  // Street Cred Milestones (Option B — Night City Logistics Locked)
  const STREET_CRED_TIERS = [
    {
      minSc: 1, maxSc: 9, title: "Street Nobody", discount: 0.00,
      logistics: "Standard vendor prices & Common draft pool.",
      extraBeltSlots: 0, extraGigHubPicks: 0, blackMarket: false, vipFreeUpgrade: false
    },
    {
      minSc: 10, maxSc: 19, title: "Known Merc", discount: 0.05,
      logistics: "Logistics T1: +1 Belt Slot (5 max) & 5% Vendor Discount.",
      extraBeltSlots: 1, extraGigHubPicks: 0, blackMarket: false, vipFreeUpgrade: false
    },
    {
      minSc: 20, maxSc: 29, title: "Rising Edgerunner", discount: 0.10,
      logistics: "Logistics T2: Black Market Rare Stock & 10% Vendor Discount.",
      extraBeltSlots: 1, extraGigHubPicks: 0, blackMarket: true, vipFreeUpgrade: false
    },
    {
      minSc: 30, maxSc: 39, title: "Night City Fixer Favorite", discount: 0.12,
      logistics: "Logistics T3: +1 Extra Hub Pick after Side Gigs & 12% Discount.",
      extraBeltSlots: 1, extraGigHubPicks: 1, blackMarket: true, vipFreeUpgrade: false
    },
    {
      minSc: 40, maxSc: 50, title: "Afterlife Legend", discount: 0.15,
      logistics: "Logistics T4 (VIP): Free Act Upgrade/Cyberware & 15% Max Discount.",
      extraBeltSlots: 1, extraGigHubPicks: 1, blackMarket: true, vipFreeUpgrade: true
    }
  ];

  // 5 Core Attributes
  const ATTRIBUTES = [
    {
      id: "body", name: "BODY", short: "BOD", color: "#ff5555",
      statRule: "+2 Max HP per point above 3",
      affinities: "Blunt Weapons, Shotguns, LMGs, Gorilla Arms, Adrenaline"
    },
    {
      id: "reflexes", name: "REFLEXES", short: "REF", color: "#00f0ff",
      statRule: "+0.5% Crit Chance per point",
      affinities: "Blades, Katanas, SMGs, Assault Rifles, Dash/Evasion"
    },
    {
      id: "tech", name: "TECHNICAL ABILITY", short: "TECH", color: "#ffaa00",
      statRule: "+1 Starting Combat Block per point above 3",
      affinities: "Tech Weapons, Belt Grenades/Inhalers, Cyberware Capacity"
    },
    {
      id: "intelligence", name: "INTELLIGENCE", short: "INT", color: "#b829ff",
      statRule: "+1 Max RAM at 4 / 8 / 12 / 16 / 20 INT",
      affinities: "Quick Hacks (all 17 programs), Smart Weapons, Overclock"
    },
    {
      id: "cool", name: "COOL", short: "COOL", color: "#00ff9d",
      statRule: "+1.25% Crit Damage per point",
      affinities: "Pistols, Revolvers, Snipers, Throwables, Turn-1 Ambush"
    }
  ];

  // Attribute Perk Trees (Option B re-themed Rookie perks locked; free respec anytime)
  const PERKS = [
    // --- BODY ---
    { id: "bod_painkiller",     attr: "body", req: 4,  tier: "Rookie", name: "Painkiller",            maxRank: 1, desc: "Heal +2 HP at the start of each turn in combat." },
    { id: "bod_comeback_kid",   attr: "body", req: 4,  tier: "Rookie", name: "Comeback Kid",          maxRank: 1, desc: "Double turn-start passive HP regen while below 50% HP." },
    { id: "bod_juggernaut_ent", attr: "body", req: 4,  tier: "Rookie", name: "Juggernaut Entry",      maxRank: 1, optionB: true, desc: "[Option B] Start every combat with +5 Block & deal 5 Thorns DMG on Turn 1." },
    { id: "bod_wrecking_ball",  attr: "body", req: 9,  tier: "Pro",    name: "Wrecking Ball",         maxRank: 2, desc: "Playing a Clothing card grants +15%/rank DMG on your next Blunt Weapon this turn." },
    { id: "bod_die_die_die",    attr: "body", req: 9,  tier: "Pro",    name: "Die! Die! Die!",        maxRank: 2, desc: "At 0-1 RAM left, Firearms/Heavy cards deal +15%/rank bonus DMG." },
    { id: "bod_adrenaline",     attr: "body", req: 15, tier: "Phenom", name: "Adrenaline Rush",       maxRank: 3, desc: "+5 Max HP/rank; heals also grant bonus Block equal to 50% of HP healed." },
    { id: "bod_juggernaut",     attr: "body", req: 15, tier: "Phenom", name: "Juggernaut",            maxRank: 1, desc: "While V has Block > 0: +15% Attack DMG & immune to Blind." },
    { id: "bod_obliterate",     attr: "body", req: 15, tier: "Phenom", name: "Spontaneous Obliteration", maxRank: 3, desc: "Heavy/Blunt weapons execute non-Boss enemies below 10% + 4%/rank HP." },
    { id: "bod_savage_sling",   attr: "body", req: 20, tier: "Legend", name: "Savage Sling",          maxRank: 1, desc: "Killing an enemy with Blunt heals 15% Max HP & splashes 10 DMG to remaining hostiles." },
    { id: "bod_pain_to_gain",   attr: "body", req: 20, tier: "Legend", name: "Pain to Gain",          maxRank: 1, desc: "Killing an enemy while Block > 0 restores +8 HP." },

    // --- REFLEXES ---
    { id: "ref_slippery",       attr: "reflexes", req: 4,  tier: "Rookie", name: "Slippery",          maxRank: 1, desc: "Playing 3+ cards in a turn grants +4 bonus Block at turn end." },
    { id: "ref_quick_draw",     attr: "reflexes", req: 4,  tier: "Rookie", name: "Quick Draw",        maxRank: 1, optionB: true, desc: "[Option B] Draw +1 extra card on Turn 1 of every combat." },
    { id: "ref_lead_steel",     attr: "reflexes", req: 9,  tier: "Pro",    name: "Lead and Steel",    maxRank: 2, desc: "Playing an Edged/Blade card grants +2/rank Block & reflects 2/rank DMG." },
    { id: "ref_ready_reloaded", attr: "reflexes", req: 9,  tier: "Pro",    name: "Ready, Rested, Reloaded", maxRank: 2, desc: "First Firearms card played each turn at >=2 RAM draws 1 card (Rank 2: +2 DMG)." },
    { id: "ref_sharpshooter",   attr: "reflexes", req: 15, tier: "Phenom", name: "Sharpshooter",      maxRank: 3, desc: "Multi-hit Firearms gain +5%/rank Crit Chance." },
    { id: "ref_bladerunner",    attr: "reflexes", req: 15, tier: "Phenom", name: "Finisher: Bladerunner", maxRank: 3, desc: "Edged cards execute non-Bosses below 12% + 3%/rank HP & heal 10% HP." },
    { id: "ref_tailwind",       attr: "reflexes", req: 20, tier: "Legend", name: "Tailwind",          maxRank: 1, desc: "Every 4th card played in a turn refunds +1 RAM (once/turn)." },
    { id: "ref_slaughterhouse", attr: "reflexes", req: 20, tier: "Legend", name: "Slaughterhouse",    maxRank: 1, desc: "All Edged cards apply +2 extra BLEED; killing a Bleeding enemy grants +1 RAM & Draw 1." },

    // --- TECHNICAL ABILITY ---
    { id: "tech_glutton",       attr: "tech", req: 4,  tier: "Rookie", name: "Glutton for War",       maxRank: 1, desc: "20% chance on enemy kill to stash a Frag Grenade into an empty Belt slot." },
    { id: "tech_armored_rig",   attr: "tech", req: 4,  tier: "Rookie", name: "Armored Rig",           maxRank: 1, optionB: true, desc: "[Option B] Start every combat with +6 Block & +20% Throwable Belt DMG." },
    { id: "tech_health_freak",  attr: "tech", req: 9,  tier: "Pro",    name: "Health Freak",          maxRank: 2, desc: "MaxDoc & medical Belt items cost 0 RAM in combat & heal +15%/rank more." },
    { id: "tech_field_medic",   attr: "tech", req: 9,  tier: "Pro",    name: "Field Medic",           maxRank: 1, desc: "Using any Belt Item also grants +4 Block immediately." },
    { id: "tech_pyromania",     attr: "tech", req: 15, tier: "Phenom", name: "Pyromania",             maxRank: 3, desc: "Burn/Explosive/Overheat hits stack +5%/rank bonus DMG for the rest of combat." },
    { id: "tech_license_chrome",attr: "tech", req: 15, tier: "Phenom", name: "License to Chrome",     maxRank: 3, desc: "+4 Starting Combat Block per rank (+12 at Rank 3)." },
    { id: "tech_bolt",          attr: "tech", req: 15, tier: "Phenom", name: "Bolt",                  maxRank: 3, desc: "Weapon cards strip +2/rank extra enemy Armor before dealing DMG." },
    { id: "tech_chain_light",   attr: "tech", req: 20, tier: "Legend", name: "Chain Lightning",       maxRank: 1, desc: "Shock Chain Arc chance increases from 35% to 100% on every Shock hit." },

    // --- INTELLIGENCE ---
    { id: "int_eye_sky",        attr: "intelligence", req: 4,  tier: "Rookie", name: "Eye in the Sky",  maxRank: 1, desc: "Ping draws +1 extra card & lowers your next Quick Hack cost by 1 RAM." },
    { id: "int_drone_hijack",   attr: "intelligence", req: 4,  tier: "Rookie", name: "Drone/Mech Hijack", maxRank: 1, optionB: true, desc: "[Option B] +25% Quick Hack DMG vs Drones, Turrets, Mechs & Augmented foes." },
    { id: "int_hack_queue",     attr: "intelligence", req: 9,  tier: "Pro",    name: "Hack Queue",      maxRank: 2, desc: "2nd Quick Hack played in the same turn deals +15%/rank bonus DMG." },
    { id: "int_embedded",       attr: "intelligence", req: 9,  tier: "Pro",    name: "Embedded Exploit",maxRank: 2, desc: "Combat Quick Hacks deal +20%/rank bonus DMG vs targets with Ping/Blind/Malfunction." },
    { id: "int_queue_accel",    attr: "intelligence", req: 15, tier: "Phenom", name: "Queue Acceleration", maxRank: 3, desc: "Every 2nd Quick Hack played each turn costs -1 RAM (Rank 2+: +2 DMG/rank)." },
    { id: "int_overclock",      attr: "intelligence", req: 15, tier: "Phenom", name: "Overclock",       maxRank: 3, desc: "+10%/rank Quick Hack DMG; first Quick Hack each combat refunds +1 RAM." },
    { id: "int_queue_mastery",  attr: "intelligence", req: 20, tier: "Legend", name: "Queue Mastery",   maxRank: 1, desc: "3rd Quick Hack played in a turn costs 0 RAM & boosts all Hack DMG +20%." },
    { id: "int_smart_synergy",  attr: "intelligence", req: 20, tier: "Legend", name: "Smart Synergy",   maxRank: 1, desc: "Firearms deal +30% bonus DMG against any enemy with an active Quick Hack status." },

    // --- COOL ---
    { id: "cool_killer_inst",   attr: "cool", req: 4,  tier: "Rookie", name: "Killer Instinct",       maxRank: 1, desc: "Turn 1 Ambush: your first Weapon card of every combat deals +25% bonus DMG." },
    { id: "cool_getaway_ref",   attr: "cool", req: 4,  tier: "Rookie", name: "Getaway Reflex",        maxRank: 1, optionB: true, desc: "[Option B] After taking HP damage, start your next turn with +20% Weapon DMG & +1 Draw." },
    { id: "cool_focus",         attr: "cool", req: 9,  tier: "Pro",    name: "Focus",                 maxRank: 2, desc: "First Firearms card played each turn at full RAM gains +10%/rank Crit Chance." },
    { id: "cool_scorpion",      attr: "cool", req: 9,  tier: "Pro",    name: "Scorpion Sting",        maxRank: 2, desc: "Critical hits with Edged/Throwable cards apply +1/rank CONTAGION." },
    { id: "cool_deadeye",       attr: "cool", req: 15, tier: "Phenom", name: "Deadeye",               maxRank: 3, desc: "While above 75% HP: Firearms & Edged gain +10%/rank Crit DMG & +5%/rank Crit." },
    { id: "cool_ninjutsu",      attr: "cool", req: 15, tier: "Phenom", name: "Ninjutsu",              maxRank: 3, desc: "Start each turn with +2/rank Block if you took 0 HP damage last turn." },
    { id: "cool_run_n_gun",     attr: "cool", req: 20, tier: "Legend", name: "Run 'N' Gun",           maxRank: 1, desc: "First Firearms Weapon played each turn costs -1 RAM (min 0)." },
    { id: "cool_tungsten",      attr: "cool", req: 20, tier: "Legend", name: "Nerves of Tungsten-Steel", maxRank: 1, desc: "While above 75% HP: 2+ RAM Weapon cards are Guaranteed Crits." }
  ];

  // 5 Auto-Leveling Passive Skill Tracks (Ranks 1-60; milestones every 5 ranks)
  const PASSIVE_SKILLS = [
    {
      id: "headhunter", name: "Headhunter", color: "#00ff9d",
      xpHint: "Crits, Firearms Pistols/Snipers & Throwables",
      milestones: [
        { rank: 5,  desc: "Turn 1 Ambush: +3 Block on Turn 1" },
        { rank: 10, desc: "+10% Crit DMG & +10% DMG vs Pinged targets" },
        { rank: 15, perkPt: true, desc: "+1 Perk Point" },
        { rank: 20, desc: "First Weapon card each turn gains +10% Crit Chance" },
        { rank: 25, desc: "Turn 1 Ambush: +6 Block total on Turn 1" },
        { rank: 30, desc: "+15% additional Crit DMG" },
        { rank: 35, perkPt: true, desc: "+1 Perk Point" },
        { rank: 40, desc: "Edged/Throwable cards grant +3 Block" },
        { rank: 45, desc: "30% chance for Throwables to return to hand" },
        { rank: 50, desc: "+1 Max Hand Draw on Turn 1" },
        { rank: 55, desc: "First 2 Weapon cards of combat deal +25% DMG" },
        { rank: 60, desc: "Crit kills grant 50% Dodge on next enemy hit" }
      ]
    },
    {
      id: "netrunner", name: "Netrunner", color: "#b829ff",
      xpHint: "Playing Quick Hacks & Status Daemons",
      milestones: [
        { rank: 5,  desc: "+1 bonus RAM every 4th turn" },
        { rank: 10, desc: "+1 Max RAM permanently" },
        { rank: 15, perkPt: true, desc: "+1 Perk Point" },
        { rank: 20, desc: "Quick Hacks deal +10% DMG & ignore Blind" },
        { rank: 25, desc: "+1 bonus RAM every 3rd turn" },
        { rank: 30, desc: "+1 additional Max RAM permanently" },
        { rank: 35, perkPt: true, desc: "+1 Perk Point" },
        { rank: 40, desc: "[Option B] Covert/Control Hacks cost -1 RAM once/turn" },
        { rank: 45, desc: "+15% Combat Quick Hack damage" },
        { rank: 50, desc: "Quick Hack status durations +1 turn" },
        { rank: 55, desc: "First Quick Hack each combat draws 1 card" },
        { rank: 60, desc: "Combat Quick Hacks ignore enemy Armor" }
      ]
    },
    {
      id: "shinobi", name: "Shinobi", color: "#00f0ff",
      xpHint: "Blades, SMGs, ARs & Clothing Cards",
      milestones: [
        { rank: 5,  desc: "+1 Card Draw on Turn 1 of every combat" },
        { rank: 10, desc: "Clothing cards grant +1 bonus Block" },
        { rank: 15, perkPt: true, desc: "+1 Perk Point" },
        { rank: 20, desc: "Next Weapon after a Clothing card gains +15% Crit" },
        { rank: 25, desc: "+2 Starting Block on Turn 1" },
        { rank: 30, desc: "Clothing cards grant +2 additional Block" },
        { rank: 35, perkPt: true, desc: "+1 Perk Point" },
        { rank: 40, desc: "+1 Block per card played this turn" },
        { rank: 45, desc: "0-1 RAM & multi-hit Weapons deal +20% DMG" },
        { rank: 50, desc: "Playing 3+ cards in a turn draws 1 extra card" },
        { rank: 55, desc: "At 0 RAM, free/0-cost attacks deal +25% DMG" },
        { rank: 60, desc: "Every 3rd turn: +40% Crit Chance" }
      ]
    },
    {
      id: "solo", name: "Solo", color: "#ff5555",
      xpHint: "Blunt Weapons, Heavy Strikes & Kills",
      milestones: [
        { rank: 5,  desc: "+10% Eddies from combat salvage" },
        { rank: 10, desc: "+10 Max HP permanently" },
        { rank: 15, perkPt: true, desc: "+1 Perk Point" },
        { rank: 20, desc: "Blunt Weapons deal +20% DMG & apply +1 BLEED" },
        { rank: 25, desc: "+15% additional Eddies from combat" },
        { rank: 30, desc: "+15 Max HP permanently" },
        { rank: 35, perkPt: true, desc: "+1 Perk Point" },
        { rank: 40, desc: "+10% Crit Chance with Melee (Blunt & Edged)" },
        { rank: 45, desc: "2+ RAM Heavy Weapons deal +25% DMG" },
        { rank: 50, desc: "Heavy/Blunt kills heal 10% Max HP (once/battle)" },
        { rank: 55, desc: "Retain 50% of unused Block at turn end" },
        { rank: 60, desc: "Execute non-Bosses below 25% HP with Blunt" }
      ]
    },
    {
      id: "engineer", name: "Engineer", color: "#ffaa00",
      xpHint: "Belt Consumables, Tech/Shock & Cyberware",
      milestones: [
        { rank: 5,  desc: "+3 Starting Block every combat" },
        { rank: 10, desc: "+1 Cyberware Capacity progress" },
        { rank: 15, perkPt: true, desc: "+1 Perk Point" },
        { rank: 20, desc: "Frag & EMP Grenades deal +20% AoE DMG" },
        { rank: 25, desc: "+5 additional Starting Block every combat" },
        { rank: 30, desc: "+1 Cyberware Slot unlocked" },
        { rank: 35, perkPt: true, desc: "+1 Perk Point" },
        { rank: 40, desc: "Shock Chain Arc chance +15% (50% total)" },
        { rank: 45, desc: "Medical Belt items heal +25% more HP" },
        { rank: 50, desc: "Boost installed Cyberware bonuses" },
        { rank: 55, desc: "Shock Chain Arcs also apply +1 BURN" },
        { rank: 60, desc: "On enemy kill: 8 AoE Shock EMP splash" }
      ]
    }
  ];

  // Phantom Liberty Relic Tree (9 Perks, 15 Relic Points Total)
  const RELIC_PERKS = [
    { id: "rel_jailbreak",     tier: "Major", cost: 3, req: null,               name: "Jailbreak",               desc: "Unlocks Arm Cyberware overdrive: +3 bonus DMG on all Melee & Launcher attacks." },
    { id: "rel_spatial_map",   tier: "Minor", cost: 1, req: "rel_jailbreak",    name: "Spatial Mapping",         desc: "Edged/Mantis cards gain +25% Crit DMG." },
    { id: "rel_launch_cap",    tier: "Minor", cost: 1, req: "rel_jailbreak",    name: "Launch Capacity Override",desc: "Throwable Belt items deal +25% AoE DMG & 25% chance not to consume slot." },
    { id: "rel_limiter_rem",   tier: "Minor", cost: 1, req: "rel_jailbreak",    name: "Limiter Removal",         desc: "Blunt finishers splash 6 AoE DMG to all other living enemies." },
    { id: "rel_data_tunnel",   tier: "Minor", cost: 1, req: "rel_jailbreak",    name: "Data Tunneling",          desc: "Attacking a status-afflicted enemy has 40% chance to spread 1 status stack to all hostiles." },
    { id: "rel_emerg_cloak",   tier: "Major", cost: 3, req: null,               name: "Emergency Cloaking",      desc: "Once/combat when HP drops below 40%: gain -50% incoming DMG this turn & Draw 1." },
    { id: "rel_sensory_proto", tier: "Minor", cost: 1, req: "rel_emerg_cloak",  name: "Sensory Protocol",        desc: "Once/combat: heavy enemy hit (>20% Max HP) is reduced by 50% & grants +1 RAM." },
    { id: "rel_vuln_analytic", tier: "Major", cost: 3, req: null,               name: "Vulnerability Analytics", desc: "First attack each turn on targeted enemy strips 4 Armor & gains +25% Crit Chance." },
    { id: "rel_machine_learn", tier: "Minor", cost: 1, req: "rel_vuln_analytic",name: "Machine Learning",        desc: "Each Crit in combat stacks +10% Crit DMG for the rest of combat (max 5x)." }
  ];

  return {
    CAPS,
    STREET_CRED_TIERS,
    ATTRIBUTES,
    PERKS,
    PASSIVE_SKILLS,
    RELIC_PERKS
  };
})();
