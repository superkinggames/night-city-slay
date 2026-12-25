// ============================================================================
// NIGHT CITY SLAY // SPECIAL & ICONIC VEHICLES CATALOG (data/vehicles_catalog.js)
// All 22 CP - MDS Vehicles mapped 1:1 to uploaded 80x22 sprites in assets/vehicle/.
// 1-slot active Ride providing Between-Quest, Map, and Turn-1 perks.
// Managed via "The Garage" Hub & displayed in V's Character Modal (VEHICLE tab).
// ============================================================================
window.NCS_VEHICLES = (() => {
  const LIST = [
  {
    "id": "archer_hella",
    "name": "Archer Hella EC-D i360",
    "vClass": "Economy Sedan",
    "rarity": "Starter",
    "act": 1,
    "unlockSource": "Quest: Human Nature (Starter Ride)",
    "cost": 0,
    "perk": "+5 HP travel recovery between quests",
    "spriteAsset": "vehicle/archer_hella_ec-d_i360_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "travelHeal": 5
    }
  },
  {
    "id": "thorton_rattler",
    "name": "Thorton Galena \"Rattler\"",
    "vClass": "Nomad Hatchback",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: These Boots Are Made for Walkin'",
    "cost": 0,
    "perk": "+10% Eddies from combat & +2 Starting Block",
    "spriteAsset": "vehicle/thorton_galena_rattler_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "eddiesMult": 0.1,
      "startBlock": 2
    }
  },
  {
    "id": "jackies_arch",
    "name": "Jackie's Arch",
    "vClass": "Motorcycle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Heroes",
    "cost": 0,
    "perk": "Reroll the Gig Board 1x free per visit",
    "spriteAsset": "vehicle/jackie_s_arch_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "gigReroll": 1
    }
  },
  {
    "id": "delamain_no_21",
    "name": "Delamain No. 21",
    "vClass": "Executive Cab",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Don't Lose Your Mind",
    "cost": 0,
    "perk": "+1 free Hub pick after Main Quests & +10 HP travel recovery",
    "spriteAsset": "vehicle/delamain_no-_21_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "extraMainHubPick": 1,
      "travelHeal": 10
    }
  },
  {
    "id": "porsche_911_turbo",
    "name": "Porsche 911 II (930) Turbo",
    "vClass": "Classic Sport",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Chippin' In",
    "cost": 0,
    "perk": "+10% Crit Chance on Turn 1 & +10% Street Cred XP",
    "spriteAsset": "vehicle/porsche_911_ii_930_turbo_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1Crit": 0.1,
      "streetCredMult": 0.1
    }
  },
  {
    "id": "scorpions_apollo",
    "name": "Scorpion's Apollo",
    "vClass": "Nomad Motorcycle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: 4. Life During Wartime",
    "cost": 0,
    "perk": "Free +15% Max HP travel rest between quests",
    "spriteAsset": "vehicle/scorpion_s_apollo_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "travelHealPct": 0.15
    }
  },
  {
    "id": "quadra_vtech",
    "name": "Quadra Turbo-R V-Tech",
    "vClass": "Sport Muscle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Gig: Life's Work / Sex on Wheels",
    "cost": 0,
    "perk": "+1 Card Draw on Turn 1 of every combat",
    "spriteAsset": "vehicle/quadra_turbo-r_v-tech_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1Draw": 1
    }
  },
  {
    "id": "caliburn_murkmobile",
    "name": "Rayfield Caliburn \"Murkmobile\"",
    "vClass": "Hypercar",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Murk Man Returns Again Once More Forever",
    "cost": 0,
    "perk": "Reveal all Enemy Intents on Turn 1 (built-in Tactical Scanner)",
    "spriteAsset": "vehicle/rayfield_caliburn_murkmobile_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1RevealIntents": 1
    }
  },
  {
    "id": "archer_bandit",
    "name": "Archer Quartz \"Bandit\"",
    "vClass": "Custom Sport",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: 2. Ghost Town (Alt) / The Garage",
    "cost": 350,
    "perk": "-15% Shop Prices at all Hubs & +1 Turn 1 Draw",
    "spriteAsset": "vehicle/archer_quartz_bandit_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "shopDiscount": 0.15,
      "turn1Draw": 1
    }
  },
  {
    "id": "quadra_hoon",
    "name": "Quadra Type-66 \"Hoon\"",
    "vClass": "Weaponized Muscle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: I'm in Love with My Car",
    "cost": 0,
    "perk": "Turn 1 Opening Salvo: deal 6 DMG to a random enemy",
    "spriteAsset": "vehicle/quadra_type-66_hoon_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1DmgRandom": 6
    }
  },
  {
    "id": "arch_itsumade",
    "name": "Arch Nazar\u00e9 \"Itsumade\"",
    "vClass": "Secret Motorcycle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: The Highwayman",
    "cost": 0,
    "perk": "First Quick Hack played each combat costs -1 RAM (min 0)",
    "spriteAsset": "vehicle/arch_nazar_itsumade_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "firstHackDiscount": 1
    }
  },
  {
    "id": "villefort_vato",
    "name": "Villefort Alvarado V4FC 580 \"Vato\"",
    "vClass": "Gold Lowrider",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Beat on the Brat: The Glen",
    "cost": 0,
    "perk": "+20% Eddies from all combat victories",
    "spriteAsset": "vehicle/villefort_alvarado_v4fc_580_vato_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "eddiesMult": 0.2
    }
  },
  {
    "id": "mackinaw_beast",
    "name": "Thorton Mackinaw \"Beast\"",
    "vClass": "Armored Pickup",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: The Beast in Me",
    "cost": 0,
    "perk": "Start every combat with +6 Block automatically",
    "spriteAsset": "vehicle/thorton_mackinaw_beast_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "startBlock": 6
    }
  },
  {
    "id": "quadra_cthulhu",
    "name": "Quadra Type-66 \"Cthulhu\"",
    "vClass": "Racing Muscle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: The Beast in Me",
    "cost": 0,
    "perk": "+2 Weapon DMG on Turn 1 of every combat",
    "spriteAsset": "vehicle/quadra_type-66_cthulhu_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1WpnDmg": 2
    }
  },
  {
    "id": "quadra_bulitt",
    "name": "Quadra Type-66 \"Bulitt\"",
    "vClass": "Custom Muscle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Gas Gas Gas",
    "cost": 0,
    "perk": "Reroll Victory Card Draft 1x free per battle",
    "spriteAsset": "vehicle/quadra_type-66_bulitt_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "draftReroll": 1
    }
  },
  {
    "id": "colby_gran_butte",
    "name": "Thorton Colby CX410 \"Gran Butte\"",
    "vClass": "Nomad Truck",
    "rarity": "Rare",
    "act": 2,
    "unlockSource": "Hidden Cache (Badlands) / The Garage",
    "cost": 280,
    "perk": "Start each quest with 1 free MaxDoc Mk.1 (if Belt has space)",
    "spriteAsset": "vehicle/thorton_colby_cx410_gran_butte_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "questStartMed": "MaxDoc Mk.1"
    }
  },
  {
    "id": "militech_basilisk",
    "name": "Militech Basilisk",
    "vClass": "Hover-Tank",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: With A Little Help From My Friends",
    "cost": 0,
    "perk": "Turn 1 Heavy Barrage: +8 Starting Block & 8 AoE DMG to all enemies",
    "spriteAsset": "vehicle/militech_basilisk_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "startBlock": 8,
      "turn1AoeDmg": 8
    }
  },
  {
    "id": "shion_coyote",
    "name": "Mizutani Shion \"Coyote\"",
    "vClass": "Nomad Hyper-Sport",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "The Garage (Dakota Fixer Stock)",
    "cost": 520,
    "perk": "+1 bonus RAM on Turn 1 of every combat",
    "spriteAsset": "vehicle/mizutani_shion_coyote_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1Ram": 1
    }
  },
  {
    "id": "mackinaw_demiurge",
    "name": "Thorton Mackinaw \"Demiurge\"",
    "vClass": "Monster Truck",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Secret: FF:06:B5 / The Garage",
    "cost": 600,
    "perk": "Immune to Turn 1 enemy debuffs & +5 Starting Block",
    "spriteAsset": "vehicle/thorton_mackinaw_demiurge_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1ImmuneDebuff": 1,
      "startBlock": 5
    }
  },
  {
    "id": "quadra_charon",
    "name": "Quadra Sport R-7 \"Charon\"",
    "vClass": "Custom Muscle",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Moving Heat / The Garage",
    "cost": 560,
    "perk": "Turn 1 Thermal Exhaust: apply +1 BURN to all enemies",
    "spriteAsset": "vehicle/quadra_sport_r-7_charon_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "turn1BurnAll": 1
    }
  },
  {
    "id": "herrera_weiler",
    "name": "Herrera Outlaw \"Weiler\"",
    "vClass": "Armored Executive",
    "rarity": "Iconic",
    "act": 2,
    "unlockSource": "Quest: Baby Let Me Take You Home",
    "cost": 0,
    "perk": "+5 Starting Block & -15% Hub shop prices",
    "spriteAsset": "vehicle/herrera_outlaw_weiler_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "startBlock": 5,
      "shopDiscount": 0.15
    }
  },
  {
    "id": "yaiba_kusanagi",
    "name": "Yaiba Kusanagi CT-3X",
    "vClass": "Street Motorcycle",
    "rarity": "Rare",
    "act": 2,
    "unlockSource": "The Garage (Wakako / Autofixer Stock)",
    "cost": 450,
    "perk": "Reroll Gig Board 1x free & +1 Card Draw on Turn 1",
    "spriteAsset": "vehicle/yaiba_kusanagi_ct-3x_enemy_sprite_full-width_stacked_80x22.json",
    "mods": {
      "gigReroll": 1,
      "turn1Draw": 1
    }
  }
];

  const BY_ID = {};
  const BY_NAME = {};
  LIST.forEach(v => {
    BY_ID[v.id.toLowerCase()] = v;
    BY_NAME[v.name.toLowerCase()] = v;
  });

  function get(idOrName) {
    if (!idOrName) return null;
    const low = String(idOrName).trim().toLowerCase();
    return BY_ID[low] || BY_NAME[low] || null;
  }

  function getActive(st) {
    if (!st || !st.activeVehicleId) return null;
    return get(st.activeVehicleId);
  }

  function getActiveMods(st) {
    const v = getActive(st);
    return (v && v.mods) ? v.mods : {};
  }

  function getGarageStock(st, count) {
    const owned = new Set(Array.isArray(st && st.ownedVehicles) ? st.ownedVehicles : []);
    const purchasable = LIST.filter(v => v.cost > 0 && !owned.has(v.id));
    const copy = purchasable.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy.slice(0, count || 3);
  }

  return {
    LIST,
    get,
    getActive,
    getActiveMods,
    getGarageStock
  };
})();
