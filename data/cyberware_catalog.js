// ============================================================================
// NIGHT CITY SLAY // COMPLETE CYBERWARE CATALOG (data/cyberware_catalog.js)
// All 118 Update 2.0+ & Phantom Liberty implants from CP - MDS, mapped to
// exact 22x16 half-block sprites in assets/cyberware/ (including ProxiShield
// sharing peripheral_inverse and exact GitHub filenames).
// Economy: +50% Ripperdoc prices & +50% Capacity Cost (1.5x) synced with CP - MDS.
// Split out of data/game_catalog.js to eliminate catalog drift.
// ============================================================================
window.NCS_CYBERWARE = (() => {
  const SLOT_LIMITS = {
    "Frontal Cortex": 3,
    "Operating System": 1,
    "Arms": 1,
    "Face / Eyes": 1,
    "Hands": 1,
    "Skeleton": 2,
    "Nervous System": 3,
    "Circulatory System": 3,
    "Integumentary System": 3,
    "Legs": 1,
    "Neural / Unique": 1
  };

  const LIST = [
  {
    "id": "axolotl",
    "name": "Axolotl",
    "slot": "Frontal Cortex",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 27,
    "cost": 585,
    "icon": "[~AX~]",
    "spriteAsset": "cyberware/axolotl_runner_v_emblem_22x16.json",
    "desc": "Killing an enemy grants +1 RAM next turn & refreshes cooldowns.",
    "mods": {
      "ramOnKillNext": 1
    }
  },
  {
    "id": "bioconductor",
    "name": "Bioconductor",
    "slot": "Frontal Cortex",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 338,
    "icon": "[<\u26a1>]",
    "spriteAsset": "cyberware/bioconductor_runner_v_emblem_22x16.json",
    "desc": "Quick Hacks gain 25% Crit Chance (1.5x DMG); -1 Max RAM.",
    "mods": {
      "hackCrit": 0.25,
      "maxRam": -1
    }
  },
  {
    "id": "camillo_ram_manager",
    "name": "Camillo RAM Manager",
    "slot": "Frontal Cortex",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 12,
    "cost": 248,
    "icon": "[+2R]",
    "spriteAsset": "cyberware/camillo_ram_manager_runner_v_emblem_22x16.json",
    "desc": "Once/combat: when RAM hits 0, recover +2 RAM.",
    "mods": {
      "ramEmergency": 2
    }
  },
  {
    "id": "cox2_optimizer",
    "name": "COX-2 Cybersomatic Optimizer",
    "slot": "Frontal Cortex",
    "rarity": "Iconic",
    "unlockLevel": 6,
    "capacity": 30,
    "cost": 630,
    "icon": "[CRIT!]",
    "spriteAsset": "cyberware/cox-2_cybersomatic_optimizer_runner_v_emblem_22x16.json",
    "desc": "All Combat Quick Hacks Crit (1.5x DMG); -2 Max RAM.",
    "mods": {
      "hackCrit": 1.0,
      "maxRam": -2
    }
  },
  {
    "id": "ex_disk",
    "name": "Ex-Disk",
    "slot": "Frontal Cortex",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 327,
    "icon": "[EX-D]",
    "spriteAsset": "cyberware/ex-disk_runner_v_emblem_22x16.json",
    "desc": "+2 Max RAM permanently.",
    "mods": {
      "maxRam": 2
    }
  },
  {
    "id": "kerenzikov_boost_system",
    "name": "Kerenzikov Boost System",
    "slot": "Frontal Cortex",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 213,
    "icon": "[K-BS]",
    "spriteAsset": "cyberware/kerenzikov_boost_system_runner_v_emblem_22x16.json",
    "desc": "After playing a Clothing card, next Weapon costs -1 RAM.",
    "mods": {
      "clothingWpnDiscount": 1
    }
  },
  {
    "id": "mechatronic_core",
    "name": "Mechatronic Core",
    "slot": "Frontal Cortex",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 180,
    "icon": "[MECH+]",
    "spriteAsset": "cyberware/mechatronic_core_runner_v_emblem_22x16.json",
    "desc": "+30% bonus DMG vs Drones, Turrets & Mechs.",
    "mods": {
      "vsMachineMult": 0.3
    }
  },
  {
    "id": "memory_boost",
    "name": "Memory Boost",
    "slot": "Frontal Cortex",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 192,
    "icon": "[MEM+]",
    "spriteAsset": "cyberware/memory_boost_runner_v_emblem_22x16.json",
    "desc": "Defeating an enemy immediately restores +1 RAM.",
    "mods": {
      "ramOnKill": 1
    }
  },
  {
    "id": "newton_module",
    "name": "Newton Module",
    "slot": "Frontal Cortex",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 225,
    "icon": "[NWTN]",
    "spriteAsset": "cyberware/newton_module_runner_v_emblem_22x16.json",
    "desc": "Every 2nd kill grants +1 RAM & +3 Block.",
    "mods": {
      "newtonBonus": 1
    }
  },
  {
    "id": "quantum_tuner",
    "name": "Quantum Tuner",
    "slot": "Frontal Cortex",
    "rarity": "Iconic",
    "unlockLevel": 6,
    "capacity": 27,
    "cost": 675,
    "icon": "[Q-TN]",
    "spriteAsset": "cyberware/quantum_tuner_runner_v_emblem_22x16.json",
    "desc": "Start combat with +1 RAM & +1 Draw; doubles OS tempo.",
    "mods": {
      "startRam": 1,
      "turn1Draw": 1
    }
  },
  {
    "id": "ram_reallocator",
    "name": "RAM Reallocator",
    "slot": "Frontal Cortex",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 24,
    "cost": 540,
    "icon": "[MAX-R]",
    "spriteAsset": "cyberware/ram_reallocator_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM; once/combat at 0 RAM refill to full.",
    "mods": {
      "maxRam": 1,
      "ramEmergencyFull": 1
    }
  },
  {
    "id": "ram_upgrade",
    "name": "RAM Upgrade",
    "slot": "Frontal Cortex",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 168,
    "icon": "[+RAM]",
    "spriteAsset": "cyberware/ram_upgrade_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM permanently.",
    "mods": {
      "maxRam": 1
    }
  },
  {
    "id": "self_ice",
    "name": "Self-ICE",
    "slot": "Frontal Cortex",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 202,
    "icon": "[ICE]",
    "spriteAsset": "cyberware/self-ice_runner_v_emblem_22x16.json",
    "desc": "Once/combat: negate the first Enemy Daemon targeting V.",
    "mods": {
      "selfIce": 1
    }
  },
  {
    "id": "militech_paraline",
    "name": "Militech Paraline",
    "slot": "Operating System",
    "rarity": "Starter",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 135,
    "icon": "[PARA]",
    "spriteAsset": "cyberware/militech_paraline_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM; playing a Quick Hack adds +2 DMG to next Weapon.",
    "mods": {
      "maxRam": 1,
      "hackBuffsWpn": 2
    }
  },
  {
    "id": "arasaka_cyberdeck",
    "name": "Arasaka Cyberdeck",
    "slot": "Operating System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 360,
    "icon": "[ARSK]",
    "spriteAsset": "cyberware/arasaka_cyberdeck_runner_v_emblem_22x16.json",
    "desc": "Covert Quick Hacks cost -1 RAM (min 0).",
    "mods": {
      "covertDiscount": 1
    }
  },
  {
    "id": "biotech_sigma",
    "name": "Biotech Sigma",
    "slot": "Operating System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 348,
    "icon": "[BIO-\u03a3]",
    "spriteAsset": "cyberware/biotech_sigma_runner_v_emblem_22x16.json",
    "desc": "Burn, Bleed & Contagion ticks deal +2 extra DMG.",
    "mods": {
      "dotBonus": 2
    }
  },
  {
    "id": "militech_canto_mk6",
    "name": "Militech Canto Mk.6",
    "slot": "Operating System",
    "rarity": "Iconic",
    "unlockLevel": 6,
    "capacity": 30,
    "cost": 720,
    "icon": "[BLKW]",
    "spriteAsset": "cyberware/militech_canto_mk-6_runner_v_emblem_22x16.json",
    "desc": "Quick Hacks deal +30% DMG & splash 4 DMG to all hostiles.",
    "mods": {
      "hackDmgMult": 0.3,
      "hackSplash": 4
    }
  },
  {
    "id": "netwatch_netdriver_mk1",
    "name": "NetWatch Netdriver Mk.1",
    "slot": "Operating System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 27,
    "cost": 585,
    "icon": "[NETW]",
    "spriteAsset": "cyberware/netwatch_netdriver_mk-1_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM; Combat Quick Hacks splash 40% DMG to a 2nd foe.",
    "mods": {
      "maxRam": 1,
      "hackSplashPct": 0.4
    }
  },
  {
    "id": "raven_microcyber",
    "name": "Raven Microcyber",
    "slot": "Operating System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 372,
    "icon": "[RAVN]",
    "spriteAsset": "cyberware/raven_microcyber_runner_v_emblem_22x16.json",
    "desc": "Shock Chain Arc chance +25% (60% total) & boosts Contagion.",
    "mods": {
      "shockArcBonus": 0.25
    }
  },
  {
    "id": "tetratronic_rippler",
    "name": "Tetratronic Rippler",
    "slot": "Operating System",
    "rarity": "Rare",
    "unlockLevel": 2,
    "capacity": 18,
    "cost": 315,
    "icon": "[||||]",
    "spriteAsset": "cyberware/tetratronic_rippler_runner_v_emblem_22x16.json",
    "desc": "First Quick Hack played each combat costs 0 RAM.",
    "mods": {
      "firstHackFree": 1
    }
  },
  {
    "id": "dynalar_sandevistan",
    "name": "Dynalar Sandevistan",
    "slot": "Operating System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 18,
    "cost": 303,
    "icon": "[>DYN>]",
    "spriteAsset": "cyberware/dynalar_sandevistan_runner_v_emblem_22x16.json",
    "desc": "Every 3rd turn: +1 RAM, +1 Draw & +15% Crit.",
    "mods": {
      "sandyTurn": 3,
      "sandyRam": 1,
      "sandyDraw": 1
    }
  },
  {
    "id": "militech_apogee_sandevistan",
    "name": "Militech \"Apogee\" Sandevistan",
    "slot": "Operating System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 33,
    "cost": 652,
    "icon": "[>>>\u26a1<<<]",
    "spriteAsset": "cyberware/imilitech_apogee_sandevistan_runner_v_emblem_22x16.json",
    "desc": "Every 3rd turn: +2 RAM, +2 Draw & +25% Crit Chance.",
    "mods": {
      "sandyTurn": 3,
      "sandyRam": 2,
      "sandyDraw": 2,
      "critChance": 0.1
    }
  },
  {
    "id": "militech_falcon_sandevistan",
    "name": "Militech \"Falcon\" Sandevistan",
    "slot": "Operating System",
    "rarity": "Iconic",
    "unlockLevel": 4,
    "capacity": 27,
    "cost": 540,
    "icon": "[>>FLC>>]",
    "spriteAsset": "cyberware/militech_falcon_sandevistan_runner_v_emblem_22x16.json",
    "desc": "Every 3rd turn: +2 RAM, +2 Draw & Heal 6 HP on kill.",
    "mods": {
      "sandyTurn": 3,
      "sandyRam": 2,
      "sandyDraw": 2,
      "healOnKill": 4
    }
  },
  {
    "id": "qiant_warp_dancer_sandevistan",
    "name": "QianT \"Warp Dancer\" Sandevistan",
    "slot": "Operating System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 21,
    "cost": 393,
    "icon": "[>WRP>]",
    "spriteAsset": "cyberware/qiant_warp_dancer_sandevistan_runner_v_emblem_22x16.json",
    "desc": "Every 3rd turn: +1 RAM, +1 Draw & +6 Block.",
    "mods": {
      "sandyTurn": 3,
      "sandyRam": 1,
      "sandyDraw": 1,
      "sandyBlock": 6
    }
  },
  {
    "id": "zetatech_sandevistan",
    "name": "Zetatech Sandevistan",
    "slot": "Operating System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 15,
    "cost": 213,
    "icon": "[>ZET>]",
    "spriteAsset": "cyberware/zetatech_sandevistan_runner_v_emblem_22x16.json",
    "desc": "Every 3rd turn: +1 RAM & +4 Block.",
    "mods": {
      "sandyTurn": 3,
      "sandyRam": 1,
      "sandyBlock": 4
    }
  },
  {
    "id": "biodyne_berserk",
    "name": "Biodyne Berserk",
    "slot": "Operating System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 360,
    "icon": "[BRSK-B]",
    "spriteAsset": "cyberware/biodyne_berserk_runner_v_emblem_22x16.json",
    "desc": "Melee Weapons deal +25% DMG & +15% Crit Chance.",
    "mods": {
      "meleeMult": 0.25,
      "critChance": 0.15
    }
  },
  {
    "id": "militech_berserk",
    "name": "Militech Berserk",
    "slot": "Operating System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 27,
    "cost": 585,
    "icon": "[BRSK-M]",
    "spriteAsset": "cyberware/militech_berserk_runner_v_emblem_22x16.json",
    "desc": "Melee Weapons deal +35% DMG & Heal 5 HP on kill.",
    "mods": {
      "meleeMult": 0.35,
      "healOnKill": 5
    }
  },
  {
    "id": "moore_tech_berserk",
    "name": "Moore Tech Berserk",
    "slot": "Operating System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 12,
    "cost": 202,
    "icon": "[BRSK-T]",
    "spriteAsset": "cyberware/moore_tech_berserk_runner_v_emblem_22x16.json",
    "desc": "+3 Melee DMG & +4 Starting Block.",
    "mods": {
      "meleeDmg": 3,
      "startBlock": 4
    }
  },
  {
    "id": "zetatech_berserk",
    "name": "Zetatech Berserk",
    "slot": "Operating System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 15,
    "cost": 282,
    "icon": "[BRSK-Z]",
    "spriteAsset": "cyberware/zetatech_berserk_runner_v_emblem_22x16.json",
    "desc": "+4 Melee DMG & -1 incoming enemy DMG.",
    "mods": {
      "meleeDmg": 4,
      "flatDmgReduce": 1
    }
  },
  {
    "id": "chrome_compressor",
    "name": "Chrome Compressor",
    "slot": "Operating System",
    "rarity": "Iconic",
    "unlockLevel": 4,
    "capacity": 0,
    "cost": 495,
    "icon": "[++CAP++]",
    "spriteAsset": "cyberware/chrome_compressor_runner_v_emblem_22x16.json",
    "desc": "+25 Max Cyberware Capacity (stack massive chrome).",
    "mods": {
      "extraCapacity": 25
    }
  },
  {
    "id": "gorilla_arms_cw",
    "name": "Gorilla Arms",
    "slot": "Arms",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 12,
    "cost": 248,
    "icon": "[===o)]",
    "spriteAsset": "cyberware/gorilla_arms_runner_v_emblem_22x16.json",
    "desc": "Blunt & Melee Weapons deal +3 DMG & strip +2 Armor.",
    "mods": {
      "meleeDmg": 3,
      "stripArmor": 2
    }
  },
  {
    "id": "electrifying_gorilla_arms",
    "name": "Electrifying Gorilla Arms",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 338,
    "icon": "[===\u26a1)]",
    "spriteAsset": "cyberware/electrifying_gorilla_arms_runner_v_emblem_22x16.json",
    "desc": "Blunt/Melee deal +3 DMG & apply +1 SHOCK.",
    "mods": {
      "meleeDmg": 3,
      "meleeStatus": "SHOCK"
    }
  },
  {
    "id": "thermal_gorilla_arms",
    "name": "Thermal Gorilla Arms",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 338,
    "icon": "[===\ud83d\udd25)]",
    "spriteAsset": "cyberware/thermal_gorilla_arms_runner_v_emblem_22x16.json",
    "desc": "Blunt/Melee deal +3 DMG & apply +2 BURN.",
    "mods": {
      "meleeDmg": 3,
      "meleeStatus": "BURN"
    }
  },
  {
    "id": "toxic_gorilla_arms",
    "name": "Toxic Gorilla Arms",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 338,
    "icon": "[===\u2623)]",
    "spriteAsset": "cyberware/toxic_gorilla_arms_runner_v_emblem_22x16.json",
    "desc": "Blunt/Melee deal +3 DMG & apply +2 CONTAGION.",
    "mods": {
      "meleeDmg": 3,
      "meleeStatus": "CONTAGION"
    }
  },
  {
    "id": "mantis_blades",
    "name": "Mantis Blades",
    "slot": "Arms",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 12,
    "cost": 258,
    "icon": "[//==>]",
    "spriteAsset": "cyberware/mantis_blades_runner_v_emblem_22x16.json",
    "desc": "Edged Weapons deal +2 DMG, +10% Crit & +1 BLEED.",
    "mods": {
      "edgedDmg": 2,
      "critChance": 0.1,
      "edgedBleed": 1
    }
  },
  {
    "id": "electrifying_mantis_blades",
    "name": "Electrifying Mantis Blades",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[//\u26a1>]",
    "spriteAsset": "cyberware/electrifying_mantis_blades_runner_v_emblem_22x16.json",
    "desc": "Edged Weapons deal +2 DMG & apply +1 SHOCK.",
    "mods": {
      "edgedDmg": 2,
      "edgedStatus": "SHOCK"
    }
  },
  {
    "id": "thermal_mantis_blades",
    "name": "Thermal Mantis Blades",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[//\ud83d\udd25>]",
    "spriteAsset": "cyberware/thermal_mantis_blades_runner_v_emblem_22x16.json",
    "desc": "Edged Weapons deal +2 DMG & apply +2 BURN.",
    "mods": {
      "edgedDmg": 2,
      "edgedStatus": "BURN"
    }
  },
  {
    "id": "toxic_mantis_blades",
    "name": "Toxic Mantis Blades",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[//\u2623>]",
    "spriteAsset": "cyberware/toxic_mantis_blades_runner_v_emblem_22x16.json",
    "desc": "Edged Weapons deal +2 DMG & apply +2 CONTAGION.",
    "mods": {
      "edgedDmg": 2,
      "edgedStatus": "CONTAGION"
    }
  },
  {
    "id": "monowire",
    "name": "Monowire",
    "slot": "Arms",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 12,
    "cost": 258,
    "icon": "[~~~/]",
    "spriteAsset": "cyberware/monowire_runner_v_emblem_22x16.json",
    "desc": "First Weapon each turn restores +1 RAM on kill & +2 Melee DMG.",
    "mods": {
      "meleeDmg": 2,
      "ramOnKill": 1
    }
  },
  {
    "id": "electrifying_monowire",
    "name": "Electrifying Monowire",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[~~\u26a1/]",
    "spriteAsset": "cyberware/electrifying_monowire_runner_v_emblem_22x16.json",
    "desc": "+2 Melee DMG, +1 SHOCK on melee & +1 RAM on kill.",
    "mods": {
      "meleeDmg": 2,
      "meleeStatus": "SHOCK",
      "ramOnKill": 1
    }
  },
  {
    "id": "thermal_monowire",
    "name": "Thermal Monowire",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[~~\ud83d\udd25/]",
    "spriteAsset": "cyberware/thermal_monowire_runner_v_emblem_22x16.json",
    "desc": "+2 Melee DMG, +2 BURN on melee & +1 RAM on kill.",
    "mods": {
      "meleeDmg": 2,
      "meleeStatus": "BURN",
      "ramOnKill": 1
    }
  },
  {
    "id": "toxic_monowire",
    "name": "Toxic Monowire",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[~~\u2623/]",
    "spriteAsset": "cyberware/toxic_monowire_runner_v_emblem_22x16.json",
    "desc": "+2 Melee DMG, +2 CONTAGION on melee & +1 RAM on kill.",
    "mods": {
      "meleeDmg": 2,
      "meleeStatus": "CONTAGION",
      "ramOnKill": 1
    }
  },
  {
    "id": "projectile_launch_system",
    "name": "Projectile Launch System",
    "slot": "Arms",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 12,
    "cost": 270,
    "icon": "[==\ud83d\ude80>]",
    "spriteAsset": "cyberware/projectile_launch_system_runner_v_emblem_22x16.json",
    "desc": "Turn 1 combat salvo: 8 AoE DMG & strip 3 ARM from all foes.",
    "mods": {
      "turn1AoeDmg": 8
    }
  },
  {
    "id": "electrifying_projectile_launch_system",
    "name": "Electrifying Projectile Launch System",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 360,
    "icon": "[==\u26a1\ud83d\ude80]",
    "spriteAsset": "cyberware/electrifying_projectile_launch_system_runner_v_emblem_22x16.json",
    "desc": "Turn 1 EMP salvo: 7 AoE DMG & +2 SHOCK to all foes.",
    "mods": {
      "turn1AoeDmg": 7,
      "turn1AoeStatus": "SHOCK"
    }
  },
  {
    "id": "thermal_projectile_launch_system",
    "name": "Thermal Projectile Launch System",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 360,
    "icon": "[==\ud83d\udd25\ud83d\ude80]",
    "spriteAsset": "cyberware/thermal_projectile_launch_system_runner_v_emblem_22x16.json",
    "desc": "Turn 1 incendiary salvo: 7 AoE DMG & +2 BURN to all foes.",
    "mods": {
      "turn1AoeDmg": 7,
      "turn1AoeStatus": "BURN"
    }
  },
  {
    "id": "toxic_projectile_launch_system",
    "name": "Toxic Projectile Launch System",
    "slot": "Arms",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 360,
    "icon": "[==\u2623\ud83d\ude80]",
    "spriteAsset": "cyberware/toxic_projectile_launch_system_runner_v_emblem_22x16.json",
    "desc": "Turn 1 bio-gas salvo: 6 AoE DMG & +2 CONTAGION to all foes.",
    "mods": {
      "turn1AoeDmg": 6,
      "turn1AoeStatus": "CONTAGION"
    }
  },
  {
    "id": "basic_kiroshi_optics",
    "name": "Basic Kiroshi Optics",
    "slot": "Face / Eyes",
    "rarity": "Starter",
    "unlockLevel": 1,
    "capacity": 3,
    "cost": 135,
    "icon": "(O-O)",
    "spriteAsset": "cyberware/basic_kiroshi_optics_runner_v_emblem_22x16.json",
    "desc": "Reveals exact enemy intent values & +5% Crit Chance.",
    "mods": {
      "critChance": 0.05
    }
  },
  {
    "id": "kiroshi_clairvoyant_optics",
    "name": "Kiroshi \"Clairvoyant\" Optics",
    "slot": "Face / Eyes",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 213,
    "icon": "(\u25ce-\u25ce)",
    "spriteAsset": "cyberware/kiroshi_clairvoyant_optics_runner_v_emblem_22x16.json",
    "desc": "Start every battle with PING applied to all enemies.",
    "mods": {
      "turn1PingAll": 1
    }
  },
  {
    "id": "kiroshi_cockatrice_optics",
    "name": "Kiroshi \"Cockatrice\" Optics",
    "slot": "Face / Eyes",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 21,
    "cost": 562,
    "icon": "(\u2726-\u2726)",
    "spriteAsset": "cyberware/kiroshi_cockatrice_optics_runner_v_emblem_22x16.json",
    "desc": "Permanently grants +25% Crit Chance to all Weapon cards.",
    "mods": {
      "critChance": 0.25
    }
  },
  {
    "id": "kiroshi_doomsayer_optics",
    "name": "Kiroshi \"Doomsayer\" Optics",
    "slot": "Face / Eyes",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 213,
    "icon": "(\u25c9!\u25c9)",
    "spriteAsset": "cyberware/kiroshi_doomsayer_optics_runner_v_emblem_22x16.json",
    "desc": "Grenades deal +25% AoE DMG & +8% Crit Chance.",
    "mods": {
      "grenadeMult": 0.25,
      "critChance": 0.08
    }
  },
  {
    "id": "kiroshi_sentry_optics",
    "name": "Kiroshi \"Sentry\" Optics",
    "slot": "Face / Eyes",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 168,
    "icon": "(\u25a3-\u25a3)",
    "spriteAsset": "cyberware/kiroshi_sentry_optics_runner_v_emblem_22x16.json",
    "desc": "+15% DMG vs Drones & Turrets; +1 Draw on Turn 1.",
    "mods": {
      "vsMachineMult": 0.15,
      "turn1Draw": 1
    }
  },
  {
    "id": "kiroshi_stalker_optics",
    "name": "Kiroshi \"Stalker\" Optics",
    "slot": "Face / Eyes",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 10,
    "cost": 303,
    "icon": "(\u25c8-\u25c8)",
    "spriteAsset": "cyberware/kiroshi_stalker_optics_runner_v_emblem_22x16.json",
    "desc": "Weapons strip +3 Armor & gain +10% Crit Chance.",
    "mods": {
      "stripArmor": 3,
      "critChance": 0.1
    }
  },
  {
    "id": "kiroshi_the_oracle_optics",
    "name": "Kiroshi \"The Oracle\" Optics",
    "slot": "Face / Eyes",
    "rarity": "Rare",
    "unlockLevel": 4,
    "capacity": 15,
    "cost": 393,
    "icon": "(\u2605-\u2605)",
    "spriteAsset": "cyberware/kiroshi_the_oracle_optics_runner_v_emblem_22x16.json",
    "desc": "Turn 1 PING all, +15% Crit DMG & +15% vs Machines.",
    "mods": {
      "turn1PingAll": 1,
      "critDmg": 0.15,
      "vsMachineMult": 0.15
    }
  },
  {
    "id": "behavioral_faceplate",
    "name": "Behavioral Imprint-synced Faceplate",
    "slot": "Face / Eyes",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 0,
    "cost": 495,
    "icon": "[MASK]",
    "spriteAsset": "cyberware/behavioral_imprint-synced_faceplate_runner_v_emblem_22x16.json",
    "desc": "Start Turn 1 with Active Camo (-50% incoming enemy DMG).",
    "mods": {
      "turn1Camo": 1
    }
  },
  {
    "id": "ballistic_coprocessor",
    "name": "Ballistic Coprocessor",
    "slot": "Hands",
    "rarity": "Starter",
    "unlockLevel": 1,
    "capacity": 4,
    "cost": 168,
    "icon": "[>|*|<]",
    "spriteAsset": "cyberware/ballistic_coprocessor_runner_v_emblem_22x16.json",
    "desc": "Firearms deal +2 bonus DMG and gain +10% Crit Chance.",
    "mods": {
      "firearmsDmg": 2,
      "firearmsCrit": 0.1
    }
  },
  {
    "id": "handle_wrap",
    "name": "Handle Wrap",
    "slot": "Hands",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 9,
    "cost": 237,
    "icon": "[=///=]",
    "spriteAsset": "cyberware/handle_wrap_runner_v_emblem_22x16.json",
    "desc": "Edged & Throwable cards gain +15% Crit Chance.",
    "mods": {
      "edgedCrit": 0.15
    }
  },
  {
    "id": "immovable_force",
    "name": "Immovable Force",
    "slot": "Hands",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 21,
    "cost": 528,
    "icon": "[==#==]",
    "spriteAsset": "cyberware/immovable_force_runner_v_emblem_22x16.json",
    "desc": "Multi-hit Firearms deal +2 DMG per hit.",
    "mods": {
      "multiHitDmg": 2
    }
  },
  {
    "id": "microgenerator",
    "name": "Microgenerator",
    "slot": "Hands",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 12,
    "cost": 303,
    "icon": "[~\u26a1~]",
    "spriteAsset": "cyberware/microgenerator_runner_v_emblem_22x16.json",
    "desc": "Every 3rd Weapon played triggers +8 Shock DMG & +1 SHOCK.",
    "mods": {
      "microgen": 8
    }
  },
  {
    "id": "shock_absorber",
    "name": "Shock Absorber",
    "slot": "Hands",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 180,
    "icon": "[||=||]",
    "spriteAsset": "cyberware/shock_absorber_runner_v_emblem_22x16.json",
    "desc": "Multi-hit Firearms (SMGs/ARs/LMGs) deal +1 DMG per hit.",
    "mods": {
      "multiHitDmg": 1
    }
  },
  {
    "id": "smart_link",
    "name": "Smart Link",
    "slot": "Hands",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 225,
    "icon": "[\u25ce==\u25ce]",
    "spriteAsset": "cyberware/smart_link_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM & +15% Firearms Crit DMG.",
    "mods": {
      "maxRam": 1,
      "critDmg": 0.15
    }
  },
  {
    "id": "tyger_dermal_imprint",
    "name": "Tattoo: Tyger Claws Dermal Imprint",
    "slot": "Hands",
    "rarity": "Rare",
    "unlockLevel": 2,
    "capacity": 0,
    "cost": 202,
    "icon": "[~\ud83d\udc2f~]",
    "spriteAsset": "cyberware/tattoo_tyger_claws_dermal_imprint_runner_v_emblem_22x16.json",
    "desc": "0 Capacity: +10% Crit DMG & +15% Eddies from battles.",
    "mods": {
      "critDmg": 0.1,
      "eddiesMult": 0.15
    }
  },
  {
    "id": "bionic_joints",
    "name": "Bionic Joints",
    "slot": "Skeleton",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 158,
    "icon": "[o=o]",
    "spriteAsset": "cyberware/bionic_joints_runner_v_emblem_22x16.json",
    "desc": "Start combat with +4 Block; Clothing cards grant +1 Block.",
    "mods": {
      "startBlock": 4,
      "clothingBlock": 1
    }
  },
  {
    "id": "dense_marrow",
    "name": "Dense Marrow",
    "slot": "Skeleton",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 12,
    "cost": 258,
    "icon": "[\u2261\u2261\u2261]",
    "spriteAsset": "cyberware/dense_marrow_runner_v_emblem_22x16.json",
    "desc": "Melee Weapons deal +25% DMG.",
    "mods": {
      "meleeMult": 0.25
    }
  },
  {
    "id": "epimorphic_skeleton",
    "name": "Epimorphic Skeleton",
    "slot": "Skeleton",
    "rarity": "Rare",
    "unlockLevel": 4,
    "capacity": 24,
    "cost": 450,
    "icon": "[\u2566\u2550\u2566]",
    "spriteAsset": "cyberware/epimorphic_skeleton_runner_v_emblem_22x16.json",
    "desc": "+15 Max HP & +5 Starting Block every combat.",
    "mods": {
      "maxHp": 15,
      "startBlock": 5
    }
  },
  {
    "id": "feen_x",
    "name": "Feen-X",
    "slot": "Skeleton",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 248,
    "icon": "[F-X]",
    "spriteAsset": "cyberware/feen-x_runner_v_emblem_22x16.json",
    "desc": "Ending a turn at 0 RAM grants +1 bonus RAM next turn.",
    "mods": {
      "feenX": 1
    }
  },
  {
    "id": "kinetic_frame",
    "name": "Kinetic Frame",
    "slot": "Skeleton",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 258,
    "icon": "[K-FR]",
    "spriteAsset": "cyberware/kinetic_frame_runner_v_emblem_22x16.json",
    "desc": "+4 Starting Block & +1 Block per turn start.",
    "mods": {
      "startBlock": 4,
      "turnBlock": 1
    }
  },
  {
    "id": "para_bellum",
    "name": "Para Bellum",
    "slot": "Skeleton",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 360,
    "icon": "[P-BL]",
    "spriteAsset": "cyberware/para_bellum_runner_v_emblem_22x16.json",
    "desc": "All Block gained from Clothing cards increased by +20%.",
    "mods": {
      "blockMult": 0.2
    }
  },
  {
    "id": "ram_recoup",
    "name": "RAM Recoup",
    "slot": "Skeleton",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 213,
    "icon": "[R-CP]",
    "spriteAsset": "cyberware/ram_recoup_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM permanently.",
    "mods": {
      "maxRam": 1
    }
  },
  {
    "id": "rara_avis",
    "name": "Rara Avis",
    "slot": "Skeleton",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 30,
    "cost": 618,
    "icon": "[\u2605ARM\u2605]",
    "spriteAsset": "cyberware/rara_avis_runner_v_emblem_22x16.json",
    "desc": "+8 Starting Block & +35% Block gained from Clothing.",
    "mods": {
      "startBlock": 8,
      "blockMult": 0.35
    }
  },
  {
    "id": "scar_coalescer",
    "name": "Scar Coalescer",
    "slot": "Skeleton",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 192,
    "icon": "[SCAR]",
    "spriteAsset": "cyberware/scar_coalescer_runner_v_emblem_22x16.json",
    "desc": "While HP < 50%, gain +6 Block at start of every turn.",
    "mods": {
      "lowHpBlock": 6
    }
  },
  {
    "id": "scarab",
    "name": "Scarab",
    "slot": "Skeleton",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 202,
    "icon": "[SCRB]",
    "spriteAsset": "cyberware/scarab_runner_v_emblem_22x16.json",
    "desc": "+5 Starting Block & +2 Block at turn start.",
    "mods": {
      "startBlock": 5,
      "turnBlock": 2
    }
  },
  {
    "id": "spring_joints",
    "name": "Spring Joints",
    "slot": "Skeleton",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 248,
    "icon": "[~S~]",
    "spriteAsset": "cyberware/spring_joints_runner_v_emblem_22x16.json",
    "desc": "Reduce all incoming enemy attack DMG by 1 (min 1).",
    "mods": {
      "flatDmgReduce": 1
    }
  },
  {
    "id": "titanium_bones",
    "name": "Titanium Bones",
    "slot": "Skeleton",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 168,
    "icon": "[Ti-B]",
    "spriteAsset": "cyberware/titanium_bones_runner_v_emblem_22x16.json",
    "desc": "+3 Starting Block & +15% salvage Eddies.",
    "mods": {
      "startBlock": 3,
      "eddiesMult": 0.15
    }
  },
  {
    "id": "universal_booster",
    "name": "Universal Booster",
    "slot": "Skeleton",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 348,
    "icon": "[U-BS]",
    "spriteAsset": "cyberware/universal_booster_runner_v_emblem_22x16.json",
    "desc": "Using any Belt Item grants +6 Block immediately.",
    "mods": {
      "beltBlock": 6
    }
  },
  {
    "id": "adrenaline_converter",
    "name": "Adrenaline Converter",
    "slot": "Nervous System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 168,
    "icon": "[ADR+]",
    "spriteAsset": "cyberware/adrenaline_converter_runner_v_emblem_22x16.json",
    "desc": "On Turn 1 of every combat: Draw +1 card & +3 Block.",
    "mods": {
      "turn1Draw": 1,
      "startBlock": 3
    }
  },
  {
    "id": "adreno_trigger",
    "name": "Adreno-Trigger",
    "slot": "Nervous System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 15,
    "cost": 507,
    "icon": "[ADR\u26a1]",
    "spriteAsset": "cyberware/adreno-trigger_runner_v_emblem_22x16.json",
    "desc": "On Turn 1: Draw +1 card & +1 bonus RAM.",
    "mods": {
      "turn1Draw": 1,
      "startRam": 1
    }
  },
  {
    "id": "atomic_sensors",
    "name": "Atomic Sensors",
    "slot": "Nervous System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 158,
    "icon": "[ATOM]",
    "spriteAsset": "cyberware/atomic_sensors_runner_v_emblem_22x16.json",
    "desc": "+10% Crit Chance on Turn 1.",
    "mods": {
      "critChance": 0.08
    }
  },
  {
    "id": "deep_field_visual_interface",
    "name": "Deep-Field Visual Interface",
    "slot": "Nervous System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 24,
    "cost": 573,
    "icon": "[DFVI]",
    "spriteAsset": "cyberware/deep-field_visual_interface_runner_v_emblem_22x16.json",
    "desc": "Firearms gain +20% Crit Chance & +25% Crit DMG.",
    "mods": {
      "firearmsCrit": 0.2,
      "critDmg": 0.25
    }
  },
  {
    "id": "kerenzikov",
    "name": "Kerenzikov",
    "slot": "Nervous System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 12,
    "cost": 303,
    "icon": "(>>*<<)",
    "spriteAsset": "cyberware/kerenzikov_runner_v_emblem_22x16.json",
    "desc": "First Clothing card each turn grants +3 Block & Draw 1.",
    "mods": {
      "kerenzikov": 1
    }
  },
  {
    "id": "neofiber",
    "name": "NeoFiber",
    "slot": "Nervous System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 258,
    "icon": "[NEO]",
    "spriteAsset": "cyberware/neofiber_runner_v_emblem_22x16.json",
    "desc": "+3 Block at start of every turn.",
    "mods": {
      "turnBlock": 3
    }
  },
  {
    "id": "reflex_tuner",
    "name": "Reflex Tuner",
    "slot": "Nervous System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 192,
    "icon": "[RFLX]",
    "spriteAsset": "cyberware/reflex_tuner_runner_v_emblem_22x16.json",
    "desc": "Once/combat below 30% HP: +10 Block & +1 RAM.",
    "mods": {
      "reflexTuner": 1
    }
  },
  {
    "id": "revulsor",
    "name": "Revulsor",
    "slot": "Nervous System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 21,
    "cost": 540,
    "icon": "[REVL]",
    "spriteAsset": "cyberware/revulsor_runner_v_emblem_22x16.json",
    "desc": "Once/combat below 30% HP: +16 Block & +2 RAM.",
    "mods": {
      "revulsor": 1
    }
  },
  {
    "id": "stabber",
    "name": "Stabber",
    "slot": "Nervous System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 258,
    "icon": "[STAB]",
    "spriteAsset": "cyberware/stabber_runner_v_emblem_22x16.json",
    "desc": "Edged (Blades & Knives) gain +20% Crit Chance.",
    "mods": {
      "edgedCrit": 0.2
    }
  },
  {
    "id": "synaptic_accelerator",
    "name": "Synaptic Accelerator",
    "slot": "Nervous System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 180,
    "icon": "[SYNC]",
    "spriteAsset": "cyberware/synaptic_accelerator_runner_v_emblem_22x16.json",
    "desc": "+2 Attack DMG on Turn 1 & +3 Starting Block.",
    "mods": {
      "startBlock": 3,
      "turn1Dmg": 2
    }
  },
  {
    "id": "tyrosine_injector_implant",
    "name": "Tyrosine Injector (Implant)",
    "slot": "Nervous System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 9,
    "cost": 237,
    "icon": "[TYR+]",
    "spriteAsset": "cyberware/tyrosine_injector_implant_runner_v_emblem_22x16.json",
    "desc": "+15% Crit DMG permanently.",
    "mods": {
      "critDmg": 0.15
    }
  },
  {
    "id": "visual_cortex_support",
    "name": "Visual Cortex Support",
    "slot": "Nervous System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 327,
    "icon": "[VCS]",
    "spriteAsset": "cyberware/visual_cortex_support_runner_v_emblem_22x16.json",
    "desc": "Firearms gain +15% Crit Chance.",
    "mods": {
      "firearmsCrit": 0.15
    }
  },
  {
    "id": "adrenaline_booster",
    "name": "Adrenaline Booster",
    "slot": "Circulatory System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 258,
    "icon": "[AD-B]",
    "spriteAsset": "cyberware/adrenaline_booster_runner_v_emblem_22x16.json",
    "desc": "Defeating an enemy grants +4 Block & +1 RAM.",
    "mods": {
      "ramOnKill": 1,
      "blockOnKill": 4
    }
  },
  {
    "id": "biomonitor",
    "name": "Biomonitor",
    "slot": "Circulatory System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 202,
    "icon": "[<3]",
    "spriteAsset": "cyberware/biomonitor_runner_v_emblem_22x16.json",
    "desc": "Once/combat: when HP falls below 30%, heal 12 HP.",
    "mods": {
      "biomonitor": 12
    }
  },
  {
    "id": "black_mamba",
    "name": "Black Mamba",
    "slot": "Circulatory System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 14,
    "cost": 327,
    "icon": "[\u2623MB]",
    "spriteAsset": "cyberware/black_mamba_runner_v_emblem_22x16.json",
    "desc": "Weapons deal +25% DMG vs Poisoned/Contagion foes.",
    "mods": {
      "vsContagionMult": 0.25
    }
  },
  {
    "id": "blood_pump",
    "name": "Blood Pump",
    "slot": "Circulatory System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 12,
    "cost": 315,
    "icon": "[PUMP]",
    "spriteAsset": "cyberware/blood_pump_runner_v_emblem_22x16.json",
    "desc": "Heal +3 HP at start of every turn in combat.",
    "mods": {
      "turnHeal": 3
    }
  },
  {
    "id": "clutch_padding",
    "name": "Clutch Padding",
    "slot": "Circulatory System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 9,
    "cost": 237,
    "icon": "[CLCH]",
    "spriteAsset": "cyberware/clutch_padding_runner_v_emblem_22x16.json",
    "desc": "+2 Starting Block & +1 Firearms DMG.",
    "mods": {
      "startBlock": 2,
      "firearmsDmg": 1
    }
  },
  {
    "id": "electromag_recycler",
    "name": "Electromag Recycler",
    "slot": "Circulatory System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 24,
    "cost": 552,
    "icon": "[\u26a1REC]",
    "spriteAsset": "cyberware/electromag_recycler_runner_v_emblem_22x16.json",
    "desc": "Shock hits heal +4 HP & restore +1 RAM (once/turn).",
    "mods": {
      "shockHeal": 4
    }
  },
  {
    "id": "feedback_circuit",
    "name": "Feedback Circuit",
    "slot": "Circulatory System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 258,
    "icon": "[FBC]",
    "spriteAsset": "cyberware/feedback_circuit_runner_v_emblem_22x16.json",
    "desc": "Shock hits restore +3 HP.",
    "mods": {
      "shockHeal": 3
    }
  },
  {
    "id": "heal_on_kill",
    "name": "Heal-on-Kill",
    "slot": "Circulatory System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 192,
    "icon": "[+HOK]",
    "spriteAsset": "cyberware/heal-on-kill_runner_v_emblem_22x16.json",
    "desc": "Restore +5 HP every time you defeat an enemy.",
    "mods": {
      "healOnKill": 5
    }
  },
  {
    "id": "isometric_stabilizer",
    "name": "Isometric Stabilizer",
    "slot": "Circulatory System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 24,
    "cost": 562,
    "icon": "[ISO=]",
    "spriteAsset": "cyberware/isometric_stabilizer_runner_v_emblem_22x16.json",
    "desc": "+3 DMG on all Weapons & +1 Max RAM.",
    "mods": {
      "allWpnDmg": 3,
      "maxRam": 1
    }
  },
  {
    "id": "microrotors",
    "name": "Microrotors",
    "slot": "Circulatory System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 9,
    "cost": 248,
    "icon": "[ROTR]",
    "spriteAsset": "cyberware/microrotors_runner_v_emblem_22x16.json",
    "desc": "Melee Weapons deal +3 bonus DMG.",
    "mods": {
      "meleeDmg": 3
    }
  },
  {
    "id": "second_heart",
    "name": "Second Heart",
    "slot": "Circulatory System",
    "rarity": "Iconic",
    "unlockLevel": 7,
    "capacity": 27,
    "cost": 630,
    "icon": "<3+3>",
    "spriteAsset": "cyberware/second_heart_runner_v_emblem_22x16.json",
    "desc": "Once/run: upon fatal damage, revive at 25% Max HP.",
    "mods": {
      "secondHeart": 1
    }
  },
  {
    "id": "threatevac",
    "name": "ThreatEvac",
    "slot": "Circulatory System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 168,
    "icon": "[EVAC]",
    "spriteAsset": "cyberware/threatevac_runner_v_emblem_22x16.json",
    "desc": "While HP < 30%, Draw +1 extra card at turn start.",
    "mods": {
      "lowHpDraw": 1
    }
  },
  {
    "id": "carapace",
    "name": "Carapace",
    "slot": "Integumentary System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 192,
    "icon": "[CRPC]",
    "spriteAsset": "cyberware/carapace_runner_v_emblem_22x16.json",
    "desc": "Start combat with +5 Block & -1 incoming enemy DMG.",
    "mods": {
      "startBlock": 5,
      "flatDmgReduce": 1
    }
  },
  {
    "id": "cellular_adapter",
    "name": "Cellular Adapter",
    "slot": "Integumentary System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 9,
    "cost": 338,
    "icon": "[CELL]",
    "spriteAsset": "cyberware/cellular_adapter_runner_v_emblem_22x16.json",
    "desc": "+6 Starting Block & +20% Belt Item effectiveness.",
    "mods": {
      "startBlock": 6
    }
  },
  {
    "id": "chitin",
    "name": "Chitin",
    "slot": "Integumentary System",
    "rarity": "Iconic",
    "unlockLevel": 6,
    "capacity": 30,
    "cost": 652,
    "icon": "[CHTN]",
    "spriteAsset": "cyberware/chitin_runner_v_emblem_22x16.json",
    "desc": "+12 Starting Block & heal +3 HP every turn start.",
    "mods": {
      "startBlock": 12,
      "turnHeal": 3
    }
  },
  {
    "id": "countershell",
    "name": "Countershell",
    "slot": "Integumentary System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 12,
    "cost": 327,
    "icon": "[CNTR]",
    "spriteAsset": "cyberware/countershell_runner_v_emblem_22x16.json",
    "desc": "Start combat with +7 Block & reflect 3 DMG when hit.",
    "mods": {
      "startBlock": 7,
      "thorns": 3
    }
  },
  {
    "id": "defenzikov",
    "name": "Defenzikov",
    "slot": "Integumentary System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 15,
    "cost": 348,
    "icon": "[DFNZ]",
    "spriteAsset": "cyberware/defenzikov_runner_v_emblem_22x16.json",
    "desc": "Clothing cards grant +3 bonus Block.",
    "mods": {
      "clothingBlock": 3
    }
  },
  {
    "id": "nano_plating",
    "name": "Nano-Plating",
    "slot": "Integumentary System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 270,
    "icon": "[NANO]",
    "spriteAsset": "cyberware/nano-plating_runner_v_emblem_22x16.json",
    "desc": "Reflect 5 DMG back to attacking enemies (Thorns).",
    "mods": {
      "thorns": 5
    }
  },
  {
    "id": "optical_camo",
    "name": "Optical Camo",
    "slot": "Integumentary System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 14,
    "cost": 372,
    "icon": "[~CAMO]",
    "spriteAsset": "cyberware/optical_camo_runner_v_emblem_22x16.json",
    "desc": "Start Turn 1 with -50% enemy DMG & +10% Crit.",
    "mods": {
      "turn1Camo": 1,
      "critChance": 0.1
    }
  },
  {
    "id": "pain_editor",
    "name": "Pain Editor",
    "slot": "Integumentary System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 9,
    "cost": 213,
    "icon": "[PAIN]",
    "spriteAsset": "cyberware/pain_editor_runner_v_emblem_22x16.json",
    "desc": "Permanently reduce all incoming enemy HP DMG by 1.",
    "mods": {
      "flatDmgReduce": 1
    }
  },
  {
    "id": "painducer",
    "name": "Painducer",
    "slot": "Integumentary System",
    "rarity": "Rare",
    "unlockLevel": 3,
    "capacity": 18,
    "cost": 360,
    "icon": "[P-DC]",
    "spriteAsset": "cyberware/painducer_runner_v_emblem_22x16.json",
    "desc": "+8 Max HP & -2 incoming enemy HP DMG.",
    "mods": {
      "maxHp": 8,
      "flatDmgReduce": 2
    }
  },
  {
    "id": "peripheral_inverse",
    "name": "Peripheral Inverse",
    "slot": "Integumentary System",
    "rarity": "Iconic",
    "unlockLevel": 5,
    "capacity": 24,
    "cost": 562,
    "icon": "[PERI]",
    "spriteAsset": "cyberware/peripheral_inverse_runner_v_emblem_22x16.json",
    "desc": "+6 Starting Block & -25% incoming enemy DMG.",
    "mods": {
      "startBlock": 6,
      "dmgReducePct": 0.25
    }
  },
  {
    "id": "proxishield",
    "name": "ProxiShield",
    "slot": "Integumentary System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 225,
    "icon": "[PROX]",
    "spriteAsset": "cyberware/proxishield_runner_v_emblem_22x16.json",
    "desc": "+4 Starting Block & -15% incoming enemy DMG.",
    "mods": {
      "startBlock": 4,
      "dmgReducePct": 0.15
    }
  },
  {
    "id": "rangeguard",
    "name": "RangeGuard",
    "slot": "Integumentary System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 8,
    "cost": 225,
    "icon": "[RNGG]",
    "spriteAsset": "cyberware/rangeguard_runner_v_emblem_22x16.json",
    "desc": "+4 Starting Block & -15% incoming enemy DMG.",
    "mods": {
      "startBlock": 4,
      "dmgReducePct": 0.15
    }
  },
  {
    "id": "shock_n_awe",
    "name": "Shock-N-Awe",
    "slot": "Integumentary System",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 10,
    "cost": 270,
    "icon": "[\u26a1AWE]",
    "spriteAsset": "cyberware/shock-n-awe_runner_v_emblem_22x16.json",
    "desc": "35% chance on taking HP damage to deal 8 AoE Shock DMG.",
    "mods": {
      "shockNAwe": 8
    }
  },
  {
    "id": "subdermal_armor",
    "name": "Subdermal Armor",
    "slot": "Integumentary System",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 6,
    "cost": 180,
    "icon": "[####]",
    "spriteAsset": "cyberware/subdermal_armor_runner_v_emblem_22x16.json",
    "desc": "Start every combat with +6 Block automatically.",
    "mods": {
      "startBlock": 6
    }
  },
  {
    "id": "fortified_ankles",
    "name": "Fortified Ankles",
    "slot": "Legs",
    "rarity": "Uncommon",
    "unlockLevel": 2,
    "capacity": 9,
    "cost": 248,
    "icon": "[|=|]",
    "spriteAsset": "cyberware/fortified_ankles_runner_v_emblem_22x16.json",
    "desc": "+5 Starting Block & retain up to 5 Block at turn end.",
    "mods": {
      "startBlock": 5,
      "retainBlockCap": 5
    }
  },
  {
    "id": "jenkins_tendons",
    "name": "Jenkins' Tendons",
    "slot": "Legs",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 192,
    "icon": "[>>J>>]",
    "spriteAsset": "cyberware/jenkins_tendons_runner_v_emblem_22x16.json",
    "desc": "Turn 1: Draw +1 extra card & +3 Starting Block.",
    "mods": {
      "turn1Draw": 1,
      "startBlock": 3
    }
  },
  {
    "id": "leeroy_ligament_system",
    "name": "Leeroy Ligament System",
    "slot": "Legs",
    "rarity": "Iconic",
    "unlockLevel": 4,
    "capacity": 12,
    "cost": 438,
    "icon": "[>>L>>]",
    "spriteAsset": "cyberware/leeroy_ligament_system_runner_v_emblem_22x16.json",
    "desc": "Turn 1: Draw +1 card & +3 Block at start of every turn.",
    "mods": {
      "turn1Draw": 1,
      "turnBlock": 3
    }
  },
  {
    "id": "lynx_paws",
    "name": "Lynx Paws",
    "slot": "Legs",
    "rarity": "Common",
    "unlockLevel": 1,
    "capacity": 8,
    "cost": 202,
    "icon": "[~PAW~]",
    "spriteAsset": "cyberware/lynx_paws_runner_v_emblem_22x16.json",
    "desc": "Turn 1 first Weapon deals +20% DMG & +4 Starting Block.",
    "mods": {
      "startBlock": 4,
      "turn1WpnMult": 0.2
    }
  },
  {
    "id": "reinforced_tendons",
    "name": "Reinforced Tendons",
    "slot": "Legs",
    "rarity": "Rare",
    "unlockLevel": 4,
    "capacity": 12,
    "cost": 292,
    "icon": "|/ \\ |",
    "spriteAsset": "cyberware/reinforced_tendons_runner_v_emblem_22x16.json",
    "desc": "Every 4th card played in a turn grants +4 Block.",
    "mods": {
      "fourthCardBlock": 4
    }
  },
  {
    "id": "relic_biochip",
    "name": "Relic Biochip (Johnny)",
    "slot": "Neural / Unique",
    "rarity": "Boss",
    "unlockLevel": 5,
    "capacity": 0,
    "cost": 0,
    "icon": "[~<J>~]",
    "spriteAsset": "cyberware/relic_biochip_johnny_runner_v_emblem_22x16.json",
    "desc": "+1 Max RAM & +3 Weapon DMG (neural-locked Johnny Silverhand Relic).",
    "mods": {
      "maxRam": 1,
      "allWpnDmg": 3
    }
  }
];

  const BY_ID = {};
  const BY_NAME = {};
  LIST.forEach(c => {
    BY_ID[c.id.toLowerCase()] = c;
    BY_NAME[c.name.toLowerCase()] = c;
  });

  function get(idOrName) {
    if (!idOrName) return null;
    const low = String(idOrName).toLowerCase();
    return BY_ID[low] || BY_NAME[low] || null;
  }

  function getSlotLimit(slot, st) {
    let base = SLOT_LIMITS[slot] || 1;
    if (st && window.Progression) {
      if (slot === "Skeleton" && window.Progression.getPerkRank(st, "tech_license_chrome") >= 3) base += 1;
    }
    const lm = (st && st.legacyModifiers) ? st.legacyModifiers : null;
    if (lm && lm.cwSlotPenaltyQuests > 0 && (st.actContractsCleared || 0) < lm.cwSlotPenaltyQuests && base > 1) {
      base = Math.max(1, base - 1);
    }
    return base;
  }

  function getRipperdocStock(st, count) {
    const lvl = (st && st.level) || 1;
    const sc = (st && st.prog && st.prog.streetCred) || 1;
    const installedIds = new Set((st && st.cyberware ? st.cyberware : []).map(c => c.id));
    const maxTierRarity = sc >= 40 ? 5 : (sc >= 30 ? 4 : (sc >= 20 ? 3 : (sc >= 10 ? 2 : 2)));
    const rRank = { Starter: 1, Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Iconic: 5, Boss: 6 };

    // Always surface Viktor's 3 Act 1 starters first until installed
    const starters = ["basic_kiroshi_optics", "ballistic_coprocessor", "subdermal_armor"]
      .map(id => BY_ID[id])
      .filter(c => c && !installedIds.has(c.id));

    const eligible = LIST.filter(c =>
      !installedIds.has(c.id) &&
      c.rarity !== "Boss" &&
      c.cost > 0 &&
      c.unlockLevel <= Math.max(2, lvl + 1) &&
      (rRank[c.rarity] || 1) <= maxTierRarity &&
      !starters.some(s => s.id === c.id)
    );

    // Shuffle eligible
    const copy = eligible.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }

    return starters.concat(copy).slice(0, count || 6);
  }

  return {
    SLOT_LIMITS,
    LIST,
    get,
    getSlotLimit,
    getRipperdocStock
  };
})();
