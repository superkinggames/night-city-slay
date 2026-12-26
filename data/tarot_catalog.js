// ============================================================================
// NIGHT CITY SLAY // FULL TAROT CATALOG — 22 MAJOR + 16 COURT (data/tarot_catalog.js)
// All 38 Tarot passive run relics from CP - MDS mapped 1:1 to uploaded 36x18
// half-block card sprites in assets/tarot/.
// Bought & sold at Misty's Esoterica; also dropped by Elites & Bosses.
// ============================================================================
window.NCS_TAROT = (() => {
  const LIST = [
  {
    "id": "the_fool",
    "arcana": "0 - The Fool",
    "suit": "Major",
    "name": "The Fool",
    "symbol": "[ 0 : FOOL ]",
    "buyPrice": 120,
    "sellPrice": 60,
    "spriteAsset": "tarot/the_fool_tarot_relic_card_art_36x18.json",
    "buff": "+1 Card Draw on Turn 1 of every combat",
    "debuff": "-5 Max HP for the duration of the run",
    "mods": {
      "turn1Draw": 1,
      "maxHp": -5
    }
  },
  {
    "id": "the_magician",
    "arcana": "I - The Magician",
    "suit": "Major",
    "name": "The Magician",
    "symbol": "[ I : MAGE ]",
    "buyPrice": 150,
    "sellPrice": 75,
    "spriteAsset": "tarot/the_magician_tarot_relic_card_art_36x18.json",
    "buff": "Quick Hacks deal +3 bonus damage",
    "debuff": "Weapons deal -1 damage per hit",
    "mods": {
      "hackFlatDmg": 3,
      "wpnFlatDmg": -1
    }
  },
  {
    "id": "the_high_priestess",
    "arcana": "II - High Priestess",
    "suit": "Major",
    "name": "The High Priestess",
    "symbol": "[ II : PRIEST ]",
    "buyPrice": 140,
    "sellPrice": 70,
    "spriteAsset": "tarot/the_high_priestess_tarot_relic_card_art_36x18.json",
    "buff": "+20% Eddies from all combat encounters",
    "debuff": "Ripperdoc & Shop prices +10% higher",
    "mods": {
      "eddiesMult": 0.2,
      "shopMarkup": 0.1
    }
  },
  {
    "id": "the_empress",
    "arcana": "III - The Empress",
    "suit": "Major",
    "name": "The Empress",
    "symbol": "[ III : EMPRS ]",
    "buyPrice": 160,
    "sellPrice": 80,
    "spriteAsset": "tarot/the_empress_tarot_relic_card_art_36x18.json",
    "buff": "Heal 4 HP at the start of every new battle",
    "debuff": "Start each combat with -2 Block",
    "mods": {
      "battleStartHeal": 4,
      "startBlock": -2
    }
  },
  {
    "id": "the_emperor",
    "arcana": "IV - The Emperor",
    "suit": "Major",
    "name": "The Emperor",
    "symbol": "[ IV : EMPRR ]",
    "buyPrice": 160,
    "sellPrice": 80,
    "spriteAsset": "tarot/the_emperor_tarot_relic_card_art_36x18.json",
    "buff": "+4 Base Block at the start of every turn",
    "debuff": "Draw 1 fewer card on Turn 1",
    "mods": {
      "turnBlock": 4,
      "turn1Draw": -1
    }
  },
  {
    "id": "the_hierophant",
    "arcana": "V - Hierophant",
    "suit": "Major",
    "name": "The Hierophant",
    "symbol": "[ V : HIERO ]",
    "buyPrice": 180,
    "sellPrice": 90,
    "spriteAsset": "tarot/the_hierophant_tarot_relic_card_art_36x18.json",
    "buff": "Gain +1 bonus RAM on Turn 1 of Boss fights",
    "debuff": "All Clothing cards cost +1 HP on play",
    "mods": {
      "bossTurn1Ram": 1,
      "clothingHpCost": 1
    }
  },
  {
    "id": "the_lovers",
    "arcana": "VI - The Lovers",
    "suit": "Major",
    "name": "The Lovers",
    "symbol": "[ VI : LOVER ]",
    "buyPrice": 150,
    "sellPrice": 75,
    "spriteAsset": "tarot/the_lovers_tarot_relic_card_art_36x18.json",
    "buff": "Status effects you apply gain +1 extra stack",
    "debuff": "Incoming status effects gain +1 stack",
    "mods": {
      "statusOutBonus": 1,
      "statusInPenalty": 1
    }
  },
  {
    "id": "the_chariot",
    "arcana": "VII - The Chariot",
    "suit": "Major",
    "name": "The Chariot",
    "symbol": "[ VII : CHAR ]",
    "buyPrice": 175,
    "sellPrice": 88,
    "spriteAsset": "tarot/the_chariot_tarot_relic_card_art_36x18.json",
    "buff": "First Weapon played each turn costs -1 RAM",
    "debuff": "Cannot Retain Block between turns",
    "mods": {
      "firstWpnDiscount": 1,
      "noRetainBlock": 1
    }
  },
  {
    "id": "strength",
    "arcana": "VIII - Strength",
    "suit": "Major",
    "name": "Strength",
    "symbol": "[ VIII : STR ]",
    "buyPrice": 165,
    "sellPrice": 82,
    "spriteAsset": "tarot/strength_tarot_relic_card_art_36x18.json",
    "buff": "Blunt & Edged Melee attacks deal +25% damage",
    "debuff": "Ranged Firearms deal -15% damage",
    "mods": {
      "meleeMult": 0.25,
      "firearmsMult": -0.15
    }
  },
  {
    "id": "the_hermit",
    "arcana": "IX - The Hermit",
    "suit": "Major",
    "name": "The Hermit",
    "symbol": "[ IX : HERMT ]",
    "buyPrice": 130,
    "sellPrice": 65,
    "spriteAsset": "tarot/the_hermit_tarot_relic_card_art_36x18.json",
    "buff": "V's Apartment & Safehouses restore +40% bonus HP (+5 Max HP)",
    "debuff": "Gain 15% less XP from normal enemies",
    "mods": {
      "safehouseBonus": 1,
      "normalXpPenalty": 0.15
    }
  },
  {
    "id": "wheel_of_fortune",
    "arcana": "X - Wheel of Fortune",
    "suit": "Major",
    "name": "Wheel of Fortune",
    "symbol": "[ X : WHEEL ]",
    "buyPrice": 150,
    "sellPrice": 75,
    "spriteAsset": "tarot/the_wheel_tarot_relic_card_art_36x18.json",
    "buff": "Gain +1 free Gig Board or Card Draft reroll per quest",
    "debuff": "Start each battle with 1 random card in hand costing +1 RAM",
    "mods": {
      "freeReroll": 1,
      "turn1TaxCard": 1
    }
  },
  {
    "id": "justice",
    "arcana": "XI - Justice",
    "suit": "Major",
    "name": "Justice",
    "symbol": "[ XI : JUST ]",
    "buyPrice": 160,
    "sellPrice": 80,
    "spriteAsset": "tarot/justice_tarot_relic_card_art_36x18.json",
    "buff": "Reflect 4 DMG back to enemies whenever you take unblocked HP damage",
    "debuff": "Gain -20% Block from Clothing cards",
    "mods": {
      "reflectHpDmg": 4,
      "blockMult": -0.2
    }
  },
  {
    "id": "the_hanged_man",
    "arcana": "XII - The Hanged Man",
    "suit": "Major",
    "name": "The Hanged Man",
    "symbol": "[ XII : HANG ]",
    "buyPrice": 145,
    "sellPrice": 72,
    "spriteAsset": "tarot/the_hanged_man_tarot_relic_card_art_36x18.json",
    "buff": "Gain +2 RAM on Turn 1 whenever you enter battle below 60% HP",
    "debuff": "Restoring HP via items or hubs is 20% less effective",
    "mods": {
      "lowHpTurn1Ram": 2,
      "healEffPenalty": 0.2
    }
  },
  {
    "id": "death",
    "arcana": "XIII - Death",
    "suit": "Major",
    "name": "Death",
    "symbol": "[ XIII : DETH ]",
    "buyPrice": 190,
    "sellPrice": 95,
    "spriteAsset": "tarot/death_tarot_relic_card_art_36x18.json",
    "buff": "Killing an enemy restores 5 HP & grants +1 RAM",
    "debuff": "Take +2 damage from all enemy attacks while at 100% HP",
    "mods": {
      "healOnKill": 5,
      "ramOnKill": 1,
      "fullHpExtraDmgTaken": 2
    }
  },
  {
    "id": "temperance",
    "arcana": "XIV - Temperance",
    "suit": "Major",
    "name": "Temperance",
    "symbol": "[ XIV : TEMP ]",
    "buyPrice": 170,
    "sellPrice": 85,
    "spriteAsset": "tarot/temperance_tarot_relic_card_art_36x18.json",
    "buff": "Retain up to 6 unused Block and +1 unused RAM between turns",
    "debuff": "Cannot deal Critical Hits with Weapons or Quick Hacks",
    "mods": {
      "retainBlockCap": 6,
      "retainRamCap": 1,
      "noCrits": 1
    }
  },
  {
    "id": "the_devil",
    "arcana": "XV - The Devil",
    "suit": "Major",
    "name": "The Devil",
    "symbol": "[ XV : DEVL ]",
    "buyPrice": 200,
    "sellPrice": 100,
    "spriteAsset": "tarot/the_devil_tarot_relic_card_art_36x18.json",
    "buff": "All Weapons & Quick Hacks deal +20% bonus damage",
    "debuff": "Lose 2 HP at the end of every turn in combat",
    "mods": {
      "devilDmgMult": 0.2,
      "endTurnHpLoss": 2
    }
  },
  {
    "id": "the_tower",
    "arcana": "XVI - The Tower",
    "suit": "Major",
    "name": "The Tower",
    "symbol": "[ XVI : TOWR ]",
    "buyPrice": 195,
    "sellPrice": 98,
    "spriteAsset": "tarot/the_tower_tarot_relic_card_art_36x18.json",
    "buff": "Start every combat stripping 8 Armor & dealing 6 AoE DMG to all hostiles",
    "debuff": "Night City Heat rises +1 extra \u2605 after every cleared contract",
    "mods": {
      "towerStartStrip": 8,
      "towerStartAoe": 6,
      "extraHeatOnClear": 1
    }
  },
  {
    "id": "the_star",
    "arcana": "XVII - The Star",
    "suit": "Major",
    "name": "The Star",
    "symbol": "[ XVII : STAR ]",
    "buyPrice": 165,
    "sellPrice": 82,
    "spriteAsset": "tarot/the_star_tarot_relic_card_art_36x18.json",
    "buff": "Gain +15% Street Cred XP & +10% Rare/Epic card draft chance",
    "debuff": "Start each battle with -1 Card Draw on Turn 1",
    "mods": {
      "streetCredMult": 0.15,
      "rareDraftBonus": 0.1,
      "turn1Draw": -1
    }
  },
  {
    "id": "the_moon",
    "arcana": "XVIII - The Moon",
    "suit": "Major",
    "name": "The Moon",
    "symbol": "[ XVIII : MOON ]",
    "buyPrice": 160,
    "sellPrice": 80,
    "spriteAsset": "tarot/the_moon_tarot_relic_card_art_36x18.json",
    "buff": "Covert & Control Quick Hacks cost -1 RAM (min 0)",
    "debuff": "Enemy intents remain obscured until Turn 2 (unless Pinged)",
    "mods": {
      "covertDiscount": 1,
      "obscureTurn1Intents": 1
    }
  },
  {
    "id": "the_sun",
    "arcana": "XIX - The Sun",
    "suit": "Major",
    "name": "The Sun",
    "symbol": "[ XIX : SUN ]",
    "buyPrice": 210,
    "sellPrice": 105,
    "spriteAsset": "tarot/the_sun_tarot_relic_card_art_36x18.json",
    "buff": "+15% Crit Chance & +25% Crit Damage on all attacks",
    "debuff": "Take +25% damage from BURN & OVERHEAT status effects",
    "mods": {
      "critChance": 0.15,
      "critDmg": 0.25,
      "burnTakenMult": 0.25
    }
  },
  {
    "id": "judgement",
    "arcana": "XX - Judgement",
    "suit": "Major",
    "name": "Judgement",
    "symbol": "[ XX : JUDG ]",
    "buyPrice": 220,
    "sellPrice": 110,
    "spriteAsset": "tarot/judgement_tarot_relic_card_art_36x18.json",
    "buff": "Once per combat, revive at 25% HP & deal 12 AoE Shock DMG on fatal blow",
    "debuff": "-10 Max HP for the duration of the run",
    "mods": {
      "combatRevive": 1,
      "maxHp": -10
    }
  },
  {
    "id": "the_world",
    "arcana": "XXI - The World",
    "suit": "Major",
    "name": "The World",
    "symbol": "[ XXI : WRLD ]",
    "buyPrice": 220,
    "sellPrice": 110,
    "spriteAsset": "tarot/the_world_tarot_relic_card_art_36x18.json",
    "buff": "+1 Max RAM, +5 Max HP & +1 Card Draw on Turn 1 of Boss fights",
    "debuff": "All Ripperdoc, Dealership & Shop prices are +15% higher",
    "mods": {
      "bossTurn1Ram": 1,
      "bossTurn1Draw": 1,
      "maxHp": 5,
      "shopMarkup": 0.15
    }
  },
  {
    "id": "page_of_cups",
    "arcana": "Court - Cups",
    "suit": "Cups",
    "name": "Page of Cups",
    "symbol": "[ PG : CUPS ]",
    "buyPrice": 115,
    "sellPrice": 58,
    "spriteAsset": "tarot/page_of_cups_tarot_relic_card_art_36x18.json",
    "buff": "Medical Inhalers & Regen effects heal +25% more HP",
    "debuff": "Take +1 damage from BLEED ticks",
    "mods": {
      "medHealMult": 0.25,
      "bleedTakenBonus": 1
    }
  },
  {
    "id": "knight_of_cups",
    "arcana": "Court - Cups",
    "suit": "Cups",
    "name": "Knight of Cups",
    "symbol": "[ KN : CUPS ]",
    "buyPrice": 145,
    "sellPrice": 72,
    "spriteAsset": "tarot/knight_of_cups_tarot_relic_card_art_36x18.json",
    "buff": "Start every combat with +1 RAM & Heal 4 HP on Victory",
    "debuff": "First Clothing card each battle grants -2 Block",
    "mods": {
      "startRam": 1,
      "victoryHeal": 4,
      "firstClothingBlkPenalty": 2
    }
  },
  {
    "id": "queen_of_cups",
    "arcana": "Court - Cups",
    "suit": "Cups",
    "name": "Queen of Cups",
    "symbol": "[ QN : CUPS ]",
    "buyPrice": 175,
    "sellPrice": 88,
    "spriteAsset": "tarot/queen_of_cups_tarot_relic_card_art_36x18.json",
    "buff": "Cleanse 1 debuff stack on V at the start of every turn",
    "debuff": "Max HP reduced by -6 for the run",
    "mods": {
      "turnStartCleanse": 1,
      "maxHp": -6
    }
  },
  {
    "id": "king_of_cups",
    "arcana": "Court - Cups",
    "suit": "Cups",
    "name": "King of Cups",
    "symbol": "[ KG : CUPS ]",
    "buyPrice": 210,
    "sellPrice": 105,
    "spriteAsset": "tarot/king_of_cups_tarot_relic_card_art_36x18.json",
    "buff": "Quick Hacks heal V for 3 HP on cast (Phantom Liberty)",
    "debuff": "Weapons cost +1 HP when played",
    "mods": {
      "hackCastHeal": 3,
      "weaponHpCost": 1
    }
  },
  {
    "id": "page_of_pentacles",
    "arcana": "Court - Pentacles",
    "suit": "Pentacles",
    "name": "Page of Pentacles",
    "symbol": "[ PG : PENT ]",
    "buyPrice": 115,
    "sellPrice": 58,
    "spriteAsset": "tarot/page_of_pentacles_tarot_relic_card_art_36x18.json",
    "buff": "+15% Eddies from all Gig & Quest bounties",
    "debuff": "Start each battle with -1 Block",
    "mods": {
      "eddiesMult": 0.15,
      "startBlock": -1
    }
  },
  {
    "id": "knight_of_pentacles",
    "arcana": "Court - Pentacles",
    "suit": "Pentacles",
    "name": "Knight of Pentacles",
    "symbol": "[ KN : PENT ]",
    "buyPrice": 145,
    "sellPrice": 72,
    "spriteAsset": "tarot/knight_of_pentacles_tarot_relic_card_art_36x18.json",
    "buff": "Gain +5 Starting Block & +10% Ripperdoc discount",
    "debuff": "Draw 1 fewer card on Turn 1 of Normal battles",
    "mods": {
      "startBlock": 5,
      "shopMarkup": -0.1,
      "normalTurn1DrawPenalty": 1
    }
  },
  {
    "id": "queen_of_pentacles",
    "arcana": "Court - Pentacles",
    "suit": "Pentacles",
    "name": "Queen of Pentacles",
    "symbol": "[ QN : PENT ]",
    "buyPrice": 180,
    "sellPrice": 90,
    "spriteAsset": "tarot/queen_of_pentacles_tarot_relic_card_art_36x18.json",
    "buff": "+10 Max Cyberware Capacity & Belt items cost -15% E$",
    "debuff": "Gain 10% less Combat XP",
    "mods": {
      "cwCapBonus": 10,
      "beltShopDiscount": 0.15,
      "allXpPenalty": 0.1
    }
  },
  {
    "id": "king_of_pentacles",
    "arcana": "Court - Pentacles",
    "suit": "Pentacles",
    "name": "King of Pentacles",
    "symbol": "[ KG : PENT ]",
    "buyPrice": 215,
    "sellPrice": 108,
    "spriteAsset": "tarot/king_of_pentacles_tarot_relic_card_art_36x18.json",
    "buff": "Start every combat with +10 Block & +15 Max HP (Phantom Liberty)",
    "debuff": "Night City Heat rises +1 extra \u2605 on Boss clears",
    "mods": {
      "startBlock": 10,
      "maxHp": 15,
      "bossExtraHeat": 1
    }
  },
  {
    "id": "page_of_swords",
    "arcana": "Court - Swords",
    "suit": "Swords",
    "name": "Page of Swords",
    "symbol": "[ PG : SWRD ]",
    "buyPrice": 115,
    "sellPrice": 58,
    "spriteAsset": "tarot/page_of_swords_tarot_relic_card_art_36x18.json",
    "buff": "Edged & Firearm crits strip +3 enemy Armor",
    "debuff": "Non-crit attacks deal -1 damage",
    "mods": {
      "critStripArmor": 3,
      "nonCritDmgPenalty": 1
    }
  },
  {
    "id": "knight_of_swords",
    "arcana": "Court - Swords",
    "suit": "Swords",
    "name": "Knight of Swords",
    "symbol": "[ KN : SWRD ]",
    "buyPrice": 150,
    "sellPrice": 75,
    "spriteAsset": "tarot/knight_of_swords_tarot_relic_card_art_36x18.json",
    "buff": "Turn 1 Weapon cards deal +30% bonus damage",
    "debuff": "Cannot gain Block on Turn 1",
    "mods": {
      "turn1WpnMult": 0.3,
      "noTurn1Block": 1
    }
  },
  {
    "id": "queen_of_swords",
    "arcana": "Court - Swords",
    "suit": "Swords",
    "name": "Queen of Swords",
    "symbol": "[ QN : SWRD ]",
    "buyPrice": 180,
    "sellPrice": 90,
    "spriteAsset": "tarot/queen_of_swords_tarot_relic_card_art_36x18.json",
    "buff": "Attacks ignore 50% of enemy Armor when target has PING or BLEED",
    "debuff": "Clothing cards grant -1 Block",
    "mods": {
      "armorIgnoreTagged": 0.5,
      "clothingBlock": -1
    }
  },
  {
    "id": "king_of_swords",
    "arcana": "Court - Swords",
    "suit": "Swords",
    "name": "King of Swords",
    "symbol": "[ KG : SWRD ]",
    "buyPrice": 215,
    "sellPrice": 108,
    "spriteAsset": "tarot/king_of_swords_tarot_relic_card_art_36x18.json",
    "buff": "+20% Crit Chance & all Crits apply +2 BLEED (Phantom Liberty)",
    "debuff": "Take +15% damage from incoming enemy attacks",
    "mods": {
      "critChance": 0.2,
      "critApplyBleed": 2,
      "dmgTakenMult": 0.15
    }
  },
  {
    "id": "page_of_wands",
    "arcana": "Court - Wands",
    "suit": "Wands",
    "name": "Page of Wands",
    "symbol": "[ PG : WAND ]",
    "buyPrice": 115,
    "sellPrice": 58,
    "spriteAsset": "tarot/page_of_wands_tarot_relic_card_art_36x18.json",
    "buff": "BURN & SHOCK status ticks deal +2 bonus damage",
    "debuff": "Quick Hacks deal -1 base direct damage",
    "mods": {
      "dotBonus": 2,
      "hackFlatDmg": -1
    }
  },
  {
    "id": "knight_of_wands",
    "arcana": "Court - Wands",
    "suit": "Wands",
    "name": "Knight of Wands",
    "symbol": "[ KN : WAND ]",
    "buyPrice": 150,
    "sellPrice": 75,
    "spriteAsset": "tarot/knight_of_wands_tarot_relic_card_art_36x18.json",
    "buff": "Every 3rd card played in a turn deals 5 AoE Thermal DMG",
    "debuff": "Start combat with 1 BURN stack on V",
    "mods": {
      "thirdCardThermalAoe": 5,
      "startSelfBurn": 1
    }
  },
  {
    "id": "queen_of_wands",
    "arcana": "Court - Wands",
    "suit": "Wands",
    "name": "Queen of Wands",
    "symbol": "[ QN : WAND ]",
    "buyPrice": 180,
    "sellPrice": 90,
    "spriteAsset": "tarot/queen_of_wands_tarot_relic_card_art_36x18.json",
    "buff": "Playing 2+ cards of the same type in a turn grants +1 RAM (once/turn)",
    "debuff": "Discard 1 random card on Turn 1",
    "mods": {
      "sameTypeRamOnce": 1,
      "turn1DiscardRandom": 1
    }
  },
  {
    "id": "king_of_wands",
    "arcana": "Court - Wands",
    "suit": "Wands",
    "name": "King of Wands",
    "symbol": "[ KG : WAND ]",
    "buyPrice": 220,
    "sellPrice": 110,
    "spriteAsset": "tarot/king_of_wands_tarot_relic_card_art_36x18.json",
    "buff": "+25% AoE & Multi-Hit damage + +1 Card Draw on Turn 1 (Phantom Liberty)",
    "debuff": "Lose 3 HP whenever you end a turn with unspent RAM",
    "mods": {
      "aoeMultiDmgMult": 0.25,
      "turn1Draw": 1,
      "unspentRamHpLoss": 3
    }
  }
];

  const BY_ID = {};
  LIST.forEach(t => { BY_ID[t.id] = t; });

  function get(idOrName) {
    if (!idOrName) return null;
    const low = String(idOrName).toLowerCase();
    return BY_ID[low] || LIST.find(t => t.name.toLowerCase() === low) || null;
  }

  function getMistyStock(st, count) {
    const owned = new Set((st && st.tarots ? st.tarots : []).map(t => t.id));
    const avail = LIST.filter(t => !owned.has(t.id));
    const copy = avail.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy.slice(0, count || 4);
  }

  function sumMods(st) {
    const out = {};
    const list = (st && Array.isArray(st.tarots)) ? st.tarots : [];
    for (let i = 0; i < list.length; i++) {
      const m = list[i] && list[i].mods;
      if (!m) continue;
      const keys = Object.keys(m);
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        if (typeof m[key] === "number") {
          out[key] = (out[key] || 0) + m[key];
        } else {
          out[key] = m[key];
        }
      }
    }
    return out;
  }

  return {
    LIST,
    get,
    getMistyStock,
    sumMods
  };
})();
