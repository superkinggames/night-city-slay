// ============================================================================
// NIGHT CITY SLAY // MAJOR ARCANA TAROT CATALOG (data/tarot_catalog.js)
// All 10 Major Arcana passive run relics from CP - MDS mapped to exact 36x18
// half-block card sprites in assets/tarot/.
// Bought & sold at Misty's Esoterica; also dropped by Elites & Bosses.
// ============================================================================
window.NCS_TAROT = (() => {
  const LIST = [
  {
    "id": "the_fool",
    "arcana": "0 - The Fool",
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
    return copy.slice(0, count || 3);
  }

  return {
    LIST,
    get,
    getMistyStock
  };
})();
