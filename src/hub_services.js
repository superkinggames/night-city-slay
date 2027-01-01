// ============================================================================
// NIGHT CITY SLAY // INTERACTIVE HUB SERVICES MODULE (src/hub_services.js)
// Split out of src/engine.js to fix the instant kick-to-Quest-Board bug on
// Viktor's Clinic & Misty's Esoterica and deliver rich interactive shops:
//   - V's Apartment: Full HP Rest (+Hermit bonus), Upgrade 1 Card (+2 DMG/BLK)
//   - Viktor's Clinic: Full 118-implant Ripperdoc shop (22x16 sprites),
//       Street Cred vendor discounts (0-15%), Free Clinic Tune-Up (+5 MHP/+15 HP),
//       Medical Belt supply (MaxDoc Mk.1 / Bounce Back Mk.1), Cyberware Swap
//   - Misty's Esoterica: Major Arcana Tarot shop (36x18 sprites), Buy & Sell
//       Tarot cards, Free Tarot Reading (+E$45 + Belt item), Relic Stabilization
//   - Explicit [LEAVE HUB] button so players browse & transact freely before
//       advancing to the next hub pick or returning to the Quest Board.
// ============================================================================
window.HubServices = (() => {
  function ensureHubSession(st) {
    if (!st) return null;
    if (!st.hubSession) {
      st.hubSession = {
        inside: null, // null (Hub Selector) | "V's Apartment" | "Viktor's Clinic" | "Misty's Esoterica" | "The Garage"
        viktorStock: [],
        viktorStockRolled: false,
        mistyStock: [],
        garageStock: [],
        garageStockRolled: false,
        didRest: false,
        didLayLow: false,
        didUpgrade: false,
        didDestroy: false,
        aptTab: "upgrade",
        aptSortMode: "DEFAULT",
        didTuneUp: false,
        didViktorReroll: false,
        didRemoveCyberware: false,
        didReading: false,
        didStabilize: false,
        didSellCard: false,
        didSellTarot: false,
        motelWeapons: [],
        motelBoughtCount: 0,
        didSellWeapon: false,
        afterlifeStock: [],
        afterlifeBoughtCount: 0,
        didAfterlifeDrink: false,
        didEmbersPrep: false,
        embersUpgradesLeft: 2,
        blackMarketCards: [],
        blackMarketBoughtCount: 0,
        didStadiumSupply: false
      };
    }
    return st.hubSession;
  }

  function getPriceMultiplier(st) {
    const pDiscount = (window.Progression && window.Progression.getDerivedStats)
      ? (window.Progression.getDerivedStats(st).vendorDiscount || 0)
      : 0;
    const vDiscount = (window.NCS_VEHICLES && window.NCS_VEHICLES.getActiveMods)
      ? (window.NCS_VEHICLES.getActiveMods(st).shopDiscount || 0)
      : 0;
    const pMarkup = (window.CombatRules && window.CombatRules.aggregatePassives)
      ? (window.CombatRules.aggregatePassives(st).shopMarkup || 0)
      : 0;
    return Math.max(0.45, 1 - pDiscount - vDiscount + pMarkup);
  }

  function getAdjustedPrice(st, baseCost) {
    if (!baseCost || baseCost <= 0) return 0;
    return Math.max(10, Math.round(baseCost * getPriceMultiplier(st)));
  }

  function pickShuffled(arr, n) {
    const a = (Array.isArray(arr) ? arr : []).slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a.slice(0, n || 1);
  }

  function priceForCard(c, mult) {
    const base = { Common: 50, Starter: 50, Uncommon: 85, Rare: 135, Epic: 195, Iconic: 280 };
    return Math.round((base[c && c.quality] || 110) * (mult || 1));
  }

  function isCardStockEligible(cat, st, c) {
    if (!c) return false;
    if (c.quality === "Iconic" && cat && typeof cat.isIconicAvailable === "function") {
      return cat.isIconicAvailable(c, st);
    }
    return true;
  }

  function rollAfterlifeStock(st) {
    const cat = window.NCS_CATALOG;
    if (!cat || !Array.isArray(cat.REWARD_POOL)) return [];
    const pool = cat.REWARD_POOL.filter(c => isCardStockEligible(cat, st, c));
    const wpns = pickShuffled(pool.filter(c => c.type === "WEAPON" && (c.quality === "Rare" || c.quality === "Iconic")), 2);
    const clothRaw = pickShuffled(pool.filter(c => c.type === "CLOTHING"), 2);
    const clothes = clothRaw.map(c => (c.quality === "Iconic" || !cat.scaleClothingToQuality)
      ? { ...c }
      : cat.scaleClothingToQuality(c, Math.random() < 0.5 ? "Epic" : "Rare"));
    return [...wpns, ...clothes].map(c => ({ ...c, shopPrice: priceForCard(c, 0.95) }));
  }

  function rollBlackMarketCards(st) {
    const cat = window.NCS_CATALOG;
    if (!cat || !Array.isArray(cat.REWARD_POOL)) return [];
    const pool = cat.REWARD_POOL.filter(c => isCardStockEligible(cat, st, c));
    const wpns = pickShuffled(pool.filter(c => c.type === "WEAPON" && (c.quality === "Iconic" || c.quality === "Rare")), 2);
    const clothRaw = pickShuffled(pool.filter(c => c.type === "CLOTHING"), 2);
    const clothes = clothRaw.map(c => (c.quality === "Iconic" || !cat.scaleClothingToQuality)
      ? { ...c }
      : cat.scaleClothingToQuality(c, Math.random() < 0.65 ? "Epic" : "Rare"));
    const hackRaw = pickShuffled(pool.filter(c => c.type === "HACK"), 2);
    const hacks = hackRaw.map(c => (c.quality === "Iconic" || !cat.scaleQuickHackToQuality)
      ? { ...c }
      : cat.scaleQuickHackToQuality(c, Math.random() < 0.65 ? "Epic" : "Rare"));
    return [...wpns, ...clothes, ...hacks].map(c => ({ ...c, shopPrice: priceForCard(c, 1.0) }));
  }

  function rollMistyStockForCycle(st) {
    if (!window.NCS_TAROT || typeof window.NCS_TAROT.getMistyStock !== "function") return [];
    const lm = (st && st.legacyModifiers) ? st.legacyModifiers : {};
    const count = lm.scrambleMistyTarot ? 5 : (3 + (lm.mistyExtraTarotStock || 0));
    const list = window.NCS_TAROT.getMistyStock(st, count) || [];
    return list.map(tc => {
      const copy = { ...tc };
      if (lm.scrambleMistyTarot) {
        const mult = 0.65 + Math.random() * 0.60;
        copy.buyPrice = Math.max(25, Math.round((copy.buyPrice || 90) * mult));
        copy.sellPrice = Math.max(30, Math.round((copy.sellPrice || 60) * (0.8 + Math.random() * 0.55)));
      } else if (lm.mistyTarotDiscount > 0) {
        copy.buyPrice = Math.max(20, Math.round((copy.buyPrice || 90) * (1 - lm.mistyTarotDiscount)));
      }
      return copy;
    });
  }

  function initPostQuestHubs(st, opt) {
    const scStats = (window.Progression && window.Progression.getDerivedStats)
      ? window.Progression.getDerivedStats(st)
      : { extraGigHubPicks: 0 };
    const vMods = (window.NCS_VEHICLES && window.NCS_VEHICLES.getActiveMods)
      ? window.NCS_VEHICLES.getActiveMods(st)
      : {};

    const actNum = st.act || 1;
    const isAct3 = actNum >= 3;
    const isAct2 = actNum === 2;
    const qName = String((opt && opt.quest && opt.quest.name) || "");
    const isNumberedMain = !!(opt && opt.kind === "MAIN" && (/^\d+\.\s/.test(qName) || !qName));
    const sunsetOnly = !!(opt && opt.quest && opt.quest.sunsetMotelOnly);
    const embersPrep = !!(opt && opt.quest && opt.quest.embersPrep);

    const actMainHubs = isAct3
      ? ["Afterlife", "Dogtown Black Market", "Viktor's Clinic", "Misty's Esoterica", "The Garage", "Embers"]
      : (isAct2
          ? ["Sunset Motel", "V's Apartment", "Viktor's Clinic", "Misty's Esoterica", "The Garage"]
          : ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica", "The Garage"]);
    const actGigHubs = isAct3
      ? ["Dogtown Black Market", "Afterlife", "Viktor's Clinic", "Misty's Esoterica", "The Garage", "V's Apartment"]
      : (isAct2
          ? ["Sunset Motel", "V's Apartment", "Viktor's Clinic", "Misty's Esoterica", "The Garage"]
          : ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica", "The Garage"]);

    if (sunsetOnly) {
      st.postHeistFree = false;
      st.hubIsSinglePickGig = false;
      st.hubs = ["Sunset Motel"];
      st.hubPicks = 1;
    } else if (embersPrep) {
      st.postHeistFree = true;
      st.hubIsSinglePickGig = false;
      st.hubs = ["Embers", "Afterlife", "Dogtown Black Market", "Viktor's Clinic", "Misty's Esoterica", "The Garage"];
      st.hubPicks = Math.max(3, (opt.quest && opt.quest.pickCount) || 3) + (vMods.extraMainHubPick || 0);
    } else if (isNumberedMain) {
      st.postHeistFree = !!(opt.quest && (opt.quest.postHeistFree || opt.quest.allHubsAllowed));
      st.hubIsSinglePickGig = false;
      st.hubs = actMainHubs.slice();
      st.hubPicks = (st.postHeistFree ? Math.min(st.hubs.length, 4) : ((opt.quest && opt.quest.pickCount) || 1)) + (vMods.extraMainHubPick || 0);
      // Secret True Loop (XXI : The World): 4. The Heist's Post-Hub Free Multi-Hub rules apply to Main Quests from Quest 1
      if (st.legacyModifiers && st.legacyModifiers.allHubsFreeEarly) {
        st.postHeistFree = true;
        st.hubPicks = Math.max(st.hubPicks, Math.min(st.hubs.length, 4));
      }
    } else {
      // Un-numbered Side Gigs: display ALL Act hubs so player can browse and pick ANY 1,
      // and strictly allow ONLY 1 visit before returning to the Gig Board.
      st.postHeistFree = false;
      st.hubIsSinglePickGig = true;
      st.hubs = actGigHubs.slice();
      st.hubPicks = 1;
    }
    st.activeHub = st.hubs[0];
    st.location = st.activeHub;
    st.hubsUsed = [];
    st.hubSession = {
      inside: null,
      viktorStock: window.NCS_CYBERWARE ? window.NCS_CYBERWARE.getRipperdocStock(st, 3) : [],
      viktorStockRolled: true,
      mistyStock: rollMistyStockForCycle(st),
      garageStock: window.NCS_VEHICLES ? window.NCS_VEHICLES.getGarageStock(st, 3) : [],
      garageStockRolled: true,
      motelWeapons: (window.NCS_CATALOG && window.NCS_CATALOG.rollWeaponStock) ? window.NCS_CATALOG.rollWeaponStock(4, actNum, st) : [],
      motelBoughtCount: 0,
      afterlifeStock: rollAfterlifeStock(st),
      afterlifeBoughtCount: 0,
      didAfterlifeDrink: false,
      didEmbersPrep: false,
      embersUpgradesLeft: 2,
      blackMarketCards: rollBlackMarketCards(st),
      blackMarketBoughtCount: 0,
      didStadiumSupply: false,
      didSellWeapon: false,
      didRest: false,
      didLayLow: false,
      didUpgrade: false,
      didDestroy: false,
      aptTab: "upgrade",
      aptSortMode: "DEFAULT",
      didTuneUp: false,
      didViktorReroll: false,
      didRemoveCyberware: false,
      didReading: false,
      didStabilize: false,
      didSellCard: false,
      didSellTarot: false
    };
  }

  function selectHub(st, hubName) {
    if (!st || !hubName) return;
    const sess = ensureHubSession(st);
    if (sess.inside) return; // Must click [LEAVE HUB] before switching hubs
    st.activeHub = hubName;
    st.location = hubName;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.renderApp) window.renderApp();
  }

  function enterHub(st, hubName) {
    if (!st) return;
    if ((st.hubPicks || 0) <= 0) return;
    if (st.hubIsSinglePickGig && Array.isArray(st.hubsUsed) && st.hubsUsed.length >= 1) return;
    const target = hubName || st.activeHub || (st.hubs && st.hubs[0]);
    if (!target) return;
    if (Array.isArray(st.hubsUsed) && st.hubsUsed.includes(target)) return;

    const sess = ensureHubSession(st);
    sess.inside = target;
    st.activeHub = target;
    st.location = target;

    if (target === "Viktor's Clinic" && !sess.viktorStockRolled && window.NCS_CYBERWARE) {
      sess.viktorStock = window.NCS_CYBERWARE.getRipperdocStock(st, 3);
      sess.viktorStockRolled = true;
    }
    if (target === "Misty's Esoterica" && (!sess.mistyStock || !sess.mistyStock.length) && window.NCS_TAROT) {
      sess.mistyStock = rollMistyStockForCycle(st);
    }
    if (target === "The Garage" && !sess.garageStockRolled && window.NCS_VEHICLES) {
      sess.garageStock = window.NCS_VEHICLES.getGarageStock(st, 3);
      sess.garageStockRolled = true;
    }
    if (target === "Afterlife" && (!sess.afterlifeStock || !sess.afterlifeStock.length)) {
      sess.afterlifeStock = rollAfterlifeStock(st);
    }
    if (target === "Dogtown Black Market" && (!sess.blackMarketCards || !sess.blackMarketCards.length)) {
      sess.blackMarketCards = rollBlackMarketCards(st);
    }
    if (target === "Embers" && typeof sess.embersUpgradesLeft !== "number") {
      sess.embersUpgradesLeft = 2;
    }

    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> ENTERED " + target.toUpperCase() + " — Browse services, then click [LEAVE HUB].");
    }
    if (window.renderApp) window.renderApp();
  }

  // --- V'S APARTMENT ACTIONS ---
  function apartmentRest(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didRest) return;
    sess.didRest = true;
    const passives = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
    if (passives.safehouseBonus) {
      st.maxHp += 5;
      if (typeof window.logMsg === "function") window.logMsg(">> [THE HERMIT] Safehouse bonus: +5 Max HP!");
    }
    const healAmt = Math.max(10, Math.round(st.maxHp * 0.30));
    const beforeHp = st.hp;
    st.hp = Math.min(st.maxHp, st.hp + healAmt);
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (typeof window.logMsg === "function") window.logMsg(">> V'S APARTMENT: Rested +" + (st.hp - beforeHp) + " HP (" + st.hp + "/" + st.maxHp + ").");
    if (window.renderApp) window.renderApp();
  }

  function layLow(st, hubName) {
    const sess = ensureHubSession(st);
    if (!st || sess.didLayLow || (st.heat || 0) <= 0) return false;
    sess.didLayLow = true;
    const before = st.heat || 0;
    st.heat = Math.max(0, before - 2);
    const stars = window.formatHeatStars ? window.formatHeatStars(st.heat) : (st.heat + "★");
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> " + String(hubName || sess.inside || st.activeHub || "SAFEHOUSE").toUpperCase() + ": Laid low — Night City Heat cooled (-" + (before - st.heat) + "★ -> " + stars + ").");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function getCardUpgradePreview(c) {
    if (!c) return "+UPGRADE";
    const parts = [];
    if (c.type === "WEAPON") {
      if (c.dmg) parts.push("+" + (c.hits > 1 ? ("2×" + c.hits) : "2") + " DMG");
      if (c.stripArmor) parts.push("+2 STRIP");
      if (c.stacks) parts.push("+1 " + (c.status || "STACK"));
      if (c.block) parts.push("+2 BLK");
    } else if (c.type === "CLOTHING") {
      if (c.block) parts.push("+3 BLK");
      if (c.healBelowHalf) parts.push("+2 HEAL");
      if (!c.block && (c.cost || 0) > 0) parts.push("-1 RAM");
    } else if (c.type === "HACK") {
      if (c.dmg) parts.push("+3 DMG");
      if (c.stacks) parts.push("+1 " + (c.status || "STACK"));
      if (c.stripArmor) parts.push("+3 STRIP");
      if (!c.dmg) {
        if ((c.cost || 0) > 0) parts.push("-1 RAM");
        else parts.push("+1 DRAW");
      }
    }
    return parts.length ? parts.join(", ") : "+2 EFFECT";
  }

  function buildUpgradedDesc(c, notes) {
    const parts = [];
    if (c.type === "WEAPON") {
      const hitStr = (c.hits || 1) > 1 ? (c.hits + "x" + c.dmg + " DMG") : (c.dmg + " DMG");
      parts.push(hitStr);
      if (c.blastAdjacent) parts.push("Target ±1 Adj");
      if (c.bulletSweep) parts.push("Bottom-Up Sweep");
      if (c.stripArmor) parts.push("Strip " + c.stripArmor + " ARM");
      if (c.status && c.stacks) parts.push(c.stacks + " " + c.status);
      if (c.block) parts.push("+" + c.block + " BLK");
      if (c.ricochetDmg) parts.push("Ricochet " + c.ricochetDmg);
      return parts.join("; ") + " [UPG+]";
    }
    if (c.type === "CLOTHING") {
      if (c.block) parts.push("+" + c.block + " BLK");
      if (c.draw) parts.push("Draw " + c.draw);
      if (c.retainBlock) parts.push("Retain BLK");
      if (c.nextTurnRam) parts.push("+" + c.nextTurnRam + " RAM next turn");
      if (c.nextHackDiscount) parts.push("Next Hack -" + c.nextHackDiscount + "R");
      if (c.dodgeHalf) parts.push("50% Enemy DMG");
      if (c.healBelowHalf) parts.push("Heal " + c.healBelowHalf + " if <50% HP");
      return parts.join("; ") + " [UPG+]";
    }
    if (c.type === "HACK") {
      if (c.aoe) parts.push("All foes");
      if (c.dmg) parts.push(c.dmg + " DMG");
      if (c.stripArmor) parts.push("Strip " + c.stripArmor + " ARM");
      if (c.status && c.stacks) parts.push(c.stacks + " " + c.status);
      if (c.cancelIntent) parts.push("Cancel Intent");
      if (c.cancelBuff) parts.push("Silence Buff/Heal");
      if (c.refundOnKill) parts.push("+" + c.refundOnKill + "R on kill");
      if (c.nextTurnRam) parts.push("+" + c.nextTurnRam + " RAM next turn");
      if (c.nextHackDiscount) parts.push("Next Hack -" + c.nextHackDiscount + "R");
      if (c.draw) parts.push("Draw " + c.draw);
      return parts.join("; ") + " [UPG+]";
    }
    return String(c.desc || "") + " (" + notes.join(", ") + ")";
  }

  function apartmentUpgradeCard(st, deckIdx) {
    const sess = ensureHubSession(st);
    if (!st || sess.didUpgrade || !st.deck || !st.deck[deckIdx]) return;
    const c = st.deck[deckIdx];
    if (c.upgraded) return;

    const notes = [];
    c.upgraded = true;
    if (c.name.slice(-1) !== "+") c.name = c.name + "+";

    if (c.type === "WEAPON") {
      if (c.dmg) { c.dmg += 2; notes.push("+2 DMG" + ((c.hits || 1) > 1 ? "/hit" : "")); }
      if (c.stripArmor) { c.stripArmor += 2; notes.push("+2 STRIP"); }
      if (c.stacks) { c.stacks += 1; notes.push("+1 " + (c.status || "STACK")); }
      if (c.block) { c.block += 2; notes.push("+2 BLK"); }
      if (c.ricochetDmg) { c.ricochetDmg += 2; notes.push("+2 RICOCHET"); }
    } else if (c.type === "CLOTHING") {
      if (c.block) { c.block += 3; notes.push("+3 BLK"); }
      if (c.healBelowHalf) { c.healBelowHalf += 2; notes.push("+2 HEAL"); }
      if (!c.block && (c.cost || 0) > 0) { c.cost = Math.max(0, c.cost - 1); notes.push("-1 RAM"); }
    } else if (c.type === "HACK") {
      if (c.dmg) { c.dmg += 3; notes.push("+3 DMG"); }
      if (c.stacks) { c.stacks += 1; notes.push("+1 " + (c.status || "STACK")); }
      if (c.stripArmor) { c.stripArmor += 3; notes.push("+3 STRIP"); }
      if (!c.dmg) {
        if ((c.cost || 0) > 0) {
          c.cost = Math.max(0, c.cost - 1);
          notes.push("-1 RAM");
        } else {
          c.draw = (c.draw || 0) + 1;
          notes.push("+1 DRAW");
        }
      }
    } else {
      if (c.dmg) { c.dmg += 2; notes.push("+2 DMG"); }
      if (c.block) { c.block += 3; notes.push("+3 BLK"); }
    }

    c.desc = buildUpgradedDesc(c, notes);
    sess.didUpgrade = true;
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> WORKBENCH UPGRADE: [" + c.name + "] -> " + (notes.join(", ") || "Enhanced") + "!");
    }
    if (window.renderApp) window.renderApp();
  }

  // --- VIKTOR'S CLINIC (RIPPERDOC) ACTIONS ---
  const WORKBENCH_SORT_MODES = ["DEFAULT", "TYPE", "RARITY", "DMG", "BLK", "RAM", "NAME"];

  function setApartmentTab(st, tabKey) {
    const sess = ensureHubSession(st);
    if (!sess) return;
    sess.aptTab = (tabKey === "destroy") ? "destroy" : "upgrade";
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.65 });
    if (window.renderApp) window.renderApp();
  }

  function setApartmentSort(st, mode) {
    const sess = ensureHubSession(st);
    if (!sess) return;
    const upper = String(mode || "").toUpperCase();
    if (WORKBENCH_SORT_MODES.includes(upper)) {
      sess.aptSortMode = upper;
    } else {
      const curIdx = WORKBENCH_SORT_MODES.indexOf(sess.aptSortMode || "DEFAULT");
      sess.aptSortMode = WORKBENCH_SORT_MODES[(curIdx + 1) % WORKBENCH_SORT_MODES.length];
    }
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.6 });
    if (window.renderApp) window.renderApp();
  }

  function apartmentDestroyCard(st, deckIdx) {
    const sess = ensureHubSession(st);
    if (!st || sess.didDestroy || !Array.isArray(st.deck) || !st.deck[deckIdx]) return false;
    if (st.deck.length <= 5) {
      if (typeof window.logMsg === "function") {
        window.logMsg(">> V'S APARTMENT: Cannot destroy — minimum deck size is 5 cards.");
      }
      return false;
    }
    const removed = st.deck.splice(deckIdx, 1)[0];
    sess.didDestroy = true;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> V'S APARTMENT: Destroyed [" + removed.name + "] — permanently purged from Deck (" + st.deck.length + " cards left).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function viktorTuneUp(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didTuneUp) return;
    sess.didTuneUp = true;
    st.hp = Math.min(st.maxHp, st.hp + 10);
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (typeof window.logMsg === "function") window.logMsg(">> VIKTOR'S CLINIC: Cyberware Tune-Up (+10 HP).");
    if (window.renderApp) window.renderApp();
  }

  function getViktorRerollCost(st) {
    const ed = Math.max(0, Math.floor((st && st.eddies) || 0));
    if (ed <= 0) return 0;
    return Math.max(1, Math.round(ed * 0.25));
  }

  function viktorRerollStock(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didViktorReroll || !window.NCS_CYBERWARE) return false;
    const cost = getViktorRerollCost(st);
    if (cost <= 0 || st.eddies < cost) {
      if (typeof window.logMsg === "function") {
        window.logMsg(">> VIKTOR: Need Eddies to reroll Ripperdoc stock (25% of current Eddies).");
      }
      return false;
    }

    const prevIds = new Set((sess.viktorStock || []).map(x => x && x.id).filter(Boolean));
    const wideRoll = window.NCS_CYBERWARE.getRipperdocStock(st, 9) || [];
    const fresh = wideRoll.filter(x => x && !prevIds.has(x.id));
    let nextStock = fresh.slice(0, 3);
    if (nextStock.length < 3) {
      wideRoll.forEach(x => {
        if (nextStock.length < 3 && x && !nextStock.some(y => y.id === x.id)) nextStock.push(x);
      });
    }
    if (!nextStock.length) nextStock = window.NCS_CYBERWARE.getRipperdocStock(st, 3) || [];

    st.eddies = Math.max(0, st.eddies - cost);
    sess.didViktorReroll = true;
    sess.viktorStock = nextStock;
    sess.viktorStockRolled = true;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> VIKTOR'S CLINIC: Rerolled Ripperdoc cyberware stock (-E$" + cost + " • 25% Eddies).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function viktorBuyCyberware(st, cwId) {
    const sess = ensureHubSession(st);
    if (!st || !window.NCS_CYBERWARE) return false;
    const cw = window.NCS_CYBERWARE.get(cwId);
    if (!cw) return false;
    if (!Array.isArray(st.cyberware)) st.cyberware = [];
    if (st.cyberware.some(x => x.id === cw.id)) return false;

    const price = getAdjustedPrice(st, cw.cost);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") window.logMsg(">> VIKTOR: Need E$" + price + " for " + cw.name + " (have E$" + st.eddies + ").");
      return false;
    }

    // Enforce Cyberware Capacity limit (accounting for freed capacity if swapping a full slot)
    if (window.CyberwareScreen && typeof window.CyberwareScreen.getCapacityStats === "function") {
      const capStats = window.CyberwareScreen.getCapacityStats(st);
      const slotLim = window.NCS_CYBERWARE.getSlotLimit(cw.slot, st);
      const inSlotNow = st.cyberware.filter(x => x.slot === cw.slot);
      const freedCap = (inSlotNow.length >= slotLim && inSlotNow[0]) ? (Number(inSlotNow[0].capacity) || 0) : 0;
      const projectedUsed = capStats.used - freedCap + (Number(cw.capacity) || 0);
      if (projectedUsed > capStats.maxCap) {
        if (typeof window.logMsg === "function") {
          window.logMsg(">> VIKTOR: Insufficient Cyberware Capacity (" + projectedUsed + "/" + capStats.maxCap + ") for " + cw.name + ".");
        }
        return false;
      }
    }

    // Respect Body Slot cap — if full, allow selling/swapping 1 piece per clinic visit
    const limit = window.NCS_CYBERWARE.getSlotLimit(cw.slot, st);
    const inSlot = st.cyberware.filter(x => x.slot === cw.slot);
    if (inSlot.length >= limit) {
      if (sess.didRemoveCyberware) {
        if (typeof window.logMsg === "function") {
          window.logMsg(">> VIKTOR: " + cw.slot + " slot full — already removed/swapped 1 implant this visit.");
        }
        return false;
      }
      const oldest = inSlot[0];
      const idx = st.cyberware.indexOf(oldest);
      if (idx !== -1) {
        const refund = Math.max(0, Math.round((oldest.cost || 0) * 0.5));
        st.cyberware.splice(idx, 1);
        st.eddies += refund;
        sess.didRemoveCyberware = true;
        if (typeof window.logMsg === "function") {
          window.logMsg(">> VIKTOR: Removed & sold [" + oldest.name + "] (+E$" + refund + ") to free " + cw.slot + " slot (1/1 removal used).");
        }
      }
    }

    st.eddies -= price;
    st.cyberware.push({ ...cw });
    if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    if (window.Progression) window.Progression.awardSkillXp(st, "engineer", 12, window.logMsg);
    sess.viktorStock = (sess.viktorStock || []).filter(x => x.id !== cw.id);

    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (typeof window.logMsg === "function") window.logMsg(">> VIKTOR'S CLINIC: Installed [" + cw.name + "] (-E$" + price + ")!");
    if (window.renderApp) window.renderApp();
    return true;
  }

  function viktorRemoveCyberware(st, cwId) {
    const sess = ensureHubSession(st);
    if (!st || !Array.isArray(st.cyberware) || sess.didRemoveCyberware) return false;
    const idx = st.cyberware.findIndex(x => x.id === cwId);
    if (idx === -1) return false;
    const cw = st.cyberware[idx];
    if (cw.id === "relic_biochip" || cw.rarity === "Boss") {
      if (typeof window.logMsg === "function") window.logMsg(">> VIKTOR: Can't remove [" + cw.name + "] — neural-locked!");
      return false;
    }
    st.cyberware.splice(idx, 1);
    const refund = Math.max(15, Math.round((cw.cost || 0) * 0.5));
    st.eddies += refund;
    sess.didRemoveCyberware = true;
    if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> VIKTOR'S CLINIC: Sold & removed [" + cw.name + "] for +E$" + refund + " (1/1 removal used).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function viktorBuyMed(st, itemName) {
    if (!st || !window.NCS_CATALOG || !window.BeltItems) return false;
    const item = window.NCS_CATALOG.getBeltItem(itemName);
    if (!item) return false;
    const price = getAdjustedPrice(st, item.cost || 40);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") window.logMsg(">> VIKTOR: Need E$" + price + " for " + item.name + ".");
      return false;
    }
    const slot = window.BeltItems.addToBelt(st, item.name, window.logMsg);
    if (slot === -1) return false;
    st.eddies -= price;
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (window.renderApp) window.renderApp();
    return true;
  }

  // --- MISTY'S ESOTERICA (TAROT) ACTIONS ---
  function mistyReading(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didReading) return;
    sess.didReading = true;
    st.eddies += 15;
    if (window.BeltItems && Array.isArray(st.belt) && st.belt.includes(null)) {
      const pool = ["MaxDoc Mk.1", "Bounce Back Mk.1", "Tyrosine Injector", "RAM Jolt", "Stamina Booster", "Detoxifier Ampoule", "Memory Boost Shard", "Synaptic Accelerator Vial", "Flashbang Grenade"];
      window.BeltItems.addToBelt(st, pool[Math.floor(Math.random() * pool.length)], window.logMsg);
    }
    if (window.GameAudio) window.GameAudio.playEvent("victory");
    if (typeof window.logMsg === "function") window.logMsg(">> MISTY'S ESOTERICA: Tarot Reading (+E$15).");
    if (window.renderApp) window.renderApp();
  }

  function getCardSellValue(card) {
    if (!card) return 12;
    const map = { Common: 12, Starter: 12, Uncommon: 20, Rare: 30, Epic: 42, Iconic: 60 };
    return map[card.quality] || 15;
  }

  function mistySellCard(st, deckIdx) {
    const sess = ensureHubSession(st);
    if (!st || sess.didSellCard || !Array.isArray(st.deck) || !st.deck[deckIdx]) return false;
    if (st.deck.length <= 5) {
      if (typeof window.logMsg === "function") window.logMsg(">> MISTY: Cannot sell — minimum deck size is 5 cards.");
      return false;
    }
    const card = st.deck.splice(deckIdx, 1)[0];
    const payout = getCardSellValue(card);
    st.eddies += payout;
    sess.didSellCard = true;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> MISTY'S ESOTERICA: Sold action card [" + card.name + "] for +E$" + payout + " (1/1 sale used).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function mistyStabilizeRelic(st) {
    const sess = ensureHubSession(st);
    if (!st || !st.relicUnlocked || sess.didStabilize || (st.glitchTier || 0) <= 0) return;
    sess.didStabilize = true;
    st.glitchTier = Math.max(0, (st.glitchTier || 0) - 1);
    if (st.playerStatus && st.playerStatus.GLITCH) {
      if (st.glitchTier === 0) delete st.playerStatus.GLITCH;
      else st.playerStatus.GLITCH = st.glitchTier;
    }
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (typeof window.logMsg === "function") window.logMsg(">> MISTY'S ESOTERICA: Omega Blockers stabilized Relic -> T" + st.glitchTier + ".");
    if (window.renderApp) window.renderApp();
  }

  function mistyBuyTarot(st, tarotId) {
    const sess = ensureHubSession(st);
    if (!st || !window.NCS_TAROT) return false;
    const tc = window.NCS_TAROT.get(tarotId);
    if (!tc) return false;
    if (!Array.isArray(st.tarots)) st.tarots = [];
    if (st.tarots.some(x => x.id === tc.id)) return false;

    const price = getAdjustedPrice(st, tc.buyPrice);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") window.logMsg(">> MISTY: Need E$" + price + " for " + tc.name + " (have E$" + st.eddies + ").");
      return false;
    }

    st.eddies -= price;
    st.tarots.push({ ...tc });
    if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    sess.mistyStock = (sess.mistyStock || []).filter(x => x.id !== tc.id);
    if (window.GameAudio) window.GameAudio.playEvent("victory");
    if (typeof window.logMsg === "function") window.logMsg(">> MISTY'S ESOTERICA: Acquired Major Arcana [" + tc.name + "] (-E$" + price + ").");
    if (window.renderApp) window.renderApp();
    return true;
  }

  function mistySellTarot(st, tarotId) {
    const sess = ensureHubSession(st);
    if (!st || !Array.isArray(st.tarots) || sess.didSellTarot) {
      if (sess && sess.didSellTarot && typeof window.logMsg === "function") {
        window.logMsg(">> MISTY: Already sold 1 Tarot card this visit (1/1 limit).");
      }
      return false;
    }
    const idx = st.tarots.findIndex(x => x.id === tarotId);
    if (idx === -1) return false;
    const tc = st.tarots.splice(idx, 1)[0];
    const payout = tc.sellPrice || 60;
    st.eddies += payout;
    sess.didSellTarot = true;
    if (window.CombatRules) window.CombatRules.syncPassiveVitals(st);
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") window.logMsg(">> MISTY'S ESOTERICA: Sold [" + tc.name + "] for +E$" + payout + " (1/1 Tarot sale used).");
    if (window.renderApp) window.renderApp();
    return true;
  }

  // --- THE GARAGE (VEHICLES) ACTIONS ---
  function garageEquipVehicle(st, vehicleId) {
    if (!st || !window.NCS_VEHICLES) return false;
    const owned = Array.isArray(st.ownedVehicles) ? st.ownedVehicles : [];
    if (!owned.includes(vehicleId)) return false;
    const veh = window.NCS_VEHICLES.get(vehicleId);
    if (!veh) return false;
    st.activeVehicleId = veh.id;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> THE GARAGE: Active ride set to [" + veh.name + "] (" + veh.perk + ").");
    }
    if (window.renderApp) window.renderApp();
    if (window.CharModal && document.getElementById("drawer-char") && document.getElementById("drawer-char").classList.contains("open")) {
      window.CharModal.render();
    }
    return true;
  }

  function garageBuyVehicle(st, vehicleId) {
    const sess = ensureHubSession(st);
    if (!st || !window.NCS_VEHICLES) return false;
    const veh = window.NCS_VEHICLES.get(vehicleId);
    if (!veh || !veh.cost || veh.cost <= 0) return false;
    if (!Array.isArray(st.ownedVehicles)) st.ownedVehicles = ["archer_hella"];
    if (st.ownedVehicles.includes(veh.id)) return false;

    const price = getAdjustedPrice(st, veh.cost);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") {
        window.logMsg(">> THE GARAGE: Need E$" + price + " for " + veh.name + " (have E$" + st.eddies + ").");
      }
      return false;
    }

    st.eddies -= price;
    st.ownedVehicles.push(veh.id);
    st.activeVehicleId = veh.id;
    sess.garageStock = (sess.garageStock || []).filter(v => v.id !== veh.id);
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> THE GARAGE: Purchased & equipped [" + veh.name + "] (-E$" + price + ")!");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  // --- ACT 2: SUNSET MOTEL (REST + MOBILE GUN STORE) ACTIONS ---
  function sunsetMotelRest(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didRest) return false;
    sess.didRest = true;
    st.hp = st.maxHp;
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> SUNSET MOTEL: Rested to Full HP (" + st.hp + "/" + st.maxHp + ").");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function sunsetMotelBuyWeapon(st, stockIdx) {
    const sess = ensureHubSession(st);
    if (!st || !Array.isArray(sess.motelWeapons) || !sess.motelWeapons[stockIdx]) return false;
    if ((sess.motelBoughtCount || 0) >= 3) {
      if (typeof window.logMsg === "function") window.logMsg(">> MOBILE GUN STORE: Max 3 weapon purchases per visit reached.");
      return false;
    }
    const w = sess.motelWeapons[stockIdx];
    const price = getAdjustedPrice(st, w.shopPrice || 95);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") window.logMsg(">> MOBILE GUN STORE: Need E$" + price + " for " + w.name + ".");
      return false;
    }
    st.eddies -= price;
    const bought = { ...w, uid: "motel_" + Date.now() };
    delete bought.shopPrice;
    st.deck.push(bought);
    if (window.NCS_CATALOG && typeof window.NCS_CATALOG.markIconicDropped === "function") window.NCS_CATALOG.markIconicDropped(st, bought);
    sess.motelWeapons.splice(stockIdx, 1);
    sess.motelBoughtCount = (sess.motelBoughtCount || 0) + 1;
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> MOBILE GUN STORE: Purchased [" + bought.name + "] (-E$" + price + ") (" + sess.motelBoughtCount + "/3).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function sunsetMotelSellWeapon(st, deckIdx) {
    const sess = ensureHubSession(st);
    if (!st || sess.didSellWeapon || !Array.isArray(st.deck) || !st.deck[deckIdx]) return false;
    const c = st.deck[deckIdx];
    if (c.type !== "WEAPON" || st.deck.length <= 5) return false;
    st.deck.splice(deckIdx, 1);
    const payout = getCardSellValue(c) + 10;
    st.eddies += payout;
    sess.didSellWeapon = true;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> MOBILE GUN STORE: Sold [" + c.name + "] for +E$" + payout + " (1/1 sale used).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  // --- ACT 3: AFTERLIFE (LEGEND HQ) ACTIONS ---
  function afterlifeDrink(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didAfterlifeDrink) return false;
    sess.didAfterlifeDrink = true;
    let bonusTxt = "";
    if (!st.afterlifeMhpBoosted) {
      st.afterlifeMhpBoosted = true;
      st.maxHp += 10;
      bonusTxt = " & +10 Permanent Max HP";
    } else if (window.BeltItems && Array.isArray(st.belt) && st.belt.includes(null)) {
      window.BeltItems.addToBelt(st, "Black Lace", window.logMsg);
      bonusTxt = " & free [Black Lace] on the house";
    }
    st.hp = st.maxHp;
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> AFTERLIFE: Ordered a Johnny Silverhand — Full HP (" + st.hp + "/" + st.maxHp + ")" + bonusTxt + "!");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function afterlifeBuyCard(st, stockIdx) {
    const sess = ensureHubSession(st);
    if (!st || !Array.isArray(sess.afterlifeStock) || !sess.afterlifeStock[stockIdx]) return false;
    if ((sess.afterlifeBoughtCount || 0) >= 3) {
      if (typeof window.logMsg === "function") window.logMsg(">> AFTERLIFE ARMORY: Max 3 Legend purchases per visit.");
      return false;
    }
    const c = sess.afterlifeStock[stockIdx];
    const price = getAdjustedPrice(st, c.shopPrice || 140);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") window.logMsg(">> AFTERLIFE: Need E$" + price + " for " + c.name + ".");
      return false;
    }
    st.eddies -= price;
    const bought = { ...c, uid: "aft_" + Date.now() };
    delete bought.shopPrice;
    st.deck.push(bought);
    if (window.NCS_CATALOG && typeof window.NCS_CATALOG.markIconicDropped === "function") window.NCS_CATALOG.markIconicDropped(st, bought);
    sess.afterlifeStock.splice(stockIdx, 1);
    sess.afterlifeBoughtCount = (sess.afterlifeBoughtCount || 0) + 1;
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> AFTERLIFE ARMORY: Acquired [" + bought.name + "] (-E$" + price + ") (" + sess.afterlifeBoughtCount + "/3).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  // --- ACT 3: EMBERS (POINT OF NO RETURN PREP) ACTIONS ---
  function embersFinalePrep(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didEmbersPrep) return false;
    sess.didEmbersPrep = true;
    let ramMsg = "";
    if (!st.embersRamPrepDone) {
      st.embersRamPrepDone = true;
      st.maxRam = (st.maxRam || 3) + 1;
      st.ram = st.maxRam;
      ramMsg = " & +1 Permanent Max RAM (" + st.maxRam + "R)";
    }
    st.hp = st.maxHp;
    if (window.GameAudio) window.GameAudio.playEvent("victory");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> EMBERS: Finale Neural Prep complete — Full HP" + ramMsg + "!");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function embersUpgradeCard(st, deckIdx) {
    const sess = ensureHubSession(st);
    if (!st || !st.deck || !st.deck[deckIdx]) return false;
    const left = typeof sess.embersUpgradesLeft === "number" ? sess.embersUpgradesLeft : 2;
    if (left <= 0 || st.deck[deckIdx].upgraded) return false;
    const prevDid = sess.didUpgrade;
    const prevDest = sess.didDestroy;
    sess.didUpgrade = false;
    sess.didDestroy = false;
    apartmentUpgradeCard(st, deckIdx);
    sess.embersUpgradesLeft = Math.max(0, left - 1);
    sess.didUpgrade = prevDid || (sess.embersUpgradesLeft <= 0);
    sess.didDestroy = prevDest;
    if (window.renderApp) window.renderApp();
    return true;
  }

  // --- ACT 3: DOGTOWN BLACK MARKET ACTIONS ---
  function blackMarketBuyCard(st, stockIdx) {
    const sess = ensureHubSession(st);
    if (!st || !Array.isArray(sess.blackMarketCards) || !sess.blackMarketCards[stockIdx]) return false;
    if ((sess.blackMarketBoughtCount || 0) >= 4) {
      if (typeof window.logMsg === "function") window.logMsg(">> DOGTOWN BLACK MARKET: Max 4 contraband picks per visit.");
      return false;
    }
    const c = sess.blackMarketCards[stockIdx];
    const price = getAdjustedPrice(st, c.shopPrice || 150);
    if (st.eddies < price) {
      if (typeof window.logMsg === "function") window.logMsg(">> BLACK MARKET: Need E$" + price + " for " + c.name + ".");
      return false;
    }
    st.eddies -= price;
    const bought = { ...c, uid: "bm_" + Date.now() };
    delete bought.shopPrice;
    st.deck.push(bought);
    if (window.NCS_CATALOG && typeof window.NCS_CATALOG.markIconicDropped === "function") window.NCS_CATALOG.markIconicDropped(st, bought);
    sess.blackMarketCards.splice(stockIdx, 1);
    sess.blackMarketBoughtCount = (sess.blackMarketBoughtCount || 0) + 1;
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> DOGTOWN BLACK MARKET: Smuggled [" + bought.name + "] (-E$" + price + ") (" + sess.blackMarketBoughtCount + "/4).");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function blackMarketBuyItem(st, itemName) {
    return viktorBuyMed(st, itemName);
  }

  // --- ACT 3: DOGTOWN STADIUM SAFE ZONE ACTIONS ---
  function stadiumRest(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didRest) return false;
    sess.didRest = true;
    const heal = Math.max(15, Math.round(st.maxHp * 0.50));
    const before = st.hp;
    st.hp = Math.min(st.maxHp, st.hp + heal);
    if (window.GameAudio) window.GameAudio.playEvent("item_heal");
    if (typeof window.logMsg === "function") {
      window.logMsg(">> DOGTOWN STADIUM: Field clinic recovery +" + (st.hp - before) + " HP (" + st.hp + "/" + st.maxHp + ").");
    }
    if (window.renderApp) window.renderApp();
    return true;
  }

  function stadiumSupply(st) {
    const sess = ensureHubSession(st);
    if (!st || sess.didStadiumSupply || !window.BeltItems) return false;
    if (!Array.isArray(st.belt) || !st.belt.includes(null)) {
      if (typeof window.logMsg === "function") window.logMsg(">> DOGTOWN STADIUM: Belt full — clear a slot first.");
      return false;
    }
    sess.didStadiumSupply = true;
    const pool = ["EMP Grenade", "Black Lace", "RAM Jolt", "Capacity Booster", "Ozob's Nose", "Glitter", "Overclock Cell", "ICE-Breaker Daemon Shard", "Militech Tactical Shard", "BioHaz Grenade", "Char Incendiary Grenade", "Synaptic Accelerator Vial", "MaxDoc Mk.2"];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    window.BeltItems.addToBelt(st, pick, window.logMsg);
    if (window.GameAudio) window.GameAudio.playEvent("item_boost");
    if (window.renderApp) window.renderApp();
    return true;
  }

  // Explicit [LEAVE HUB] exit — marks hub visited, decrements hubPicks, and transitions cleanly
  function leaveCurrentHub(st, mainQuestCount) {
    if (!st) return;
    const sess = ensureHubSession(st);
    const leftHub = sess.inside;
    sess.inside = null;

    if (leftHub && !st.hubsUsed.includes(leftHub)) {
      st.hubsUsed.push(leftHub);
      st.hubPicks = st.hubIsSinglePickGig ? 0 : Math.max(0, (st.hubPicks || 1) - 1);
    } else if (st.hubIsSinglePickGig && Array.isArray(st.hubsUsed) && st.hubsUsed.length >= 1) {
      st.hubPicks = 0;
    }

    if (window.GameAudio) window.GameAudio.playEvent("ui_select");

    if (st.hubPicks <= 0) {
      if (st.mainIdx >= (mainQuestCount || 4)) {
        st.phase = "ACT_DONE";
      } else {
        if (typeof window.rollOptions === "function") window.rollOptions();
        st.phase = "BOARD";
      }
      if (window.GameMusic) window.GameMusic.syncToState(st);
    } else {
      const nextAvail = (st.hubs || []).find(x => !st.hubsUsed.includes(x));
      if (nextAvail) st.activeHub = nextAvail;
    }
    if (window.renderApp) window.renderApp();
  }

  function skipRemainingHubs(st, mainQuestCount) {
    if (!st) return;
    const sess = ensureHubSession(st);
    sess.inside = null;
    st.hubPicks = 0;
    if (st.mainIdx >= (mainQuestCount || 4)) st.phase = "ACT_DONE";
    else {
      if (typeof window.rollOptions === "function") window.rollOptions();
      st.phase = "BOARD";
    }
    if (window.GameMusic) window.GameMusic.syncToState(st);
    if (window.renderApp) window.renderApp();
  }

  return {
    ensureHubSession,
    getPriceMultiplier,
    getAdjustedPrice,
    initPostQuestHubs,
    selectHub,
    enterHub,
    apartmentRest,
    layLow,
    getCardUpgradePreview,
    apartmentUpgradeCard,
    setApartmentTab,
    setApartmentSort,
    WORKBENCH_SORT_MODES,
    apartmentDestroyCard,
    viktorTuneUp,
    getViktorRerollCost,
    viktorRerollStock,
    viktorBuyCyberware,
    viktorRemoveCyberware,
    viktorBuyMed,
    getCardSellValue,
    mistySellCard,
    mistyReading,
    mistyStabilizeRelic,
    mistyBuyTarot,
    mistySellTarot,
    garageEquipVehicle,
    garageBuyVehicle,
    sunsetMotelRest,
    sunsetMotelBuyWeapon,
    sunsetMotelSellWeapon,
    afterlifeDrink,
    afterlifeBuyCard,
    embersFinalePrep,
    embersUpgradeCard,
    blackMarketBuyCard,
    blackMarketBuyItem,
    stadiumRest,
    stadiumSupply,
    leaveCurrentHub,
    skipRemainingHubs
  };
})();
