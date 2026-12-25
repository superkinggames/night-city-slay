// ============================================================================
// NIGHT CITY SLAY // INTERACTIVE HUB VIEWS (src/hub_views.js)
// Renders the 4-Hub Selector & full interactive interiors:
//   1. V's Apartment    (Rest +30% Max HP, Workbench Card Upgrade)
//   2. Viktor's Clinic  (2.0+ Interactive Cyberware Screen, Tune-Up, Meds)
//   3. Misty's Esoterica (Major Arcana 18x36 Tarot Shop, Reading, Sell Card,
//                         Post-Heist Relic Omega Blockers)
//   4. The Garage       (Active Ride 80x22 Portrait, Owned Fleet Switcher,
//                         Autofixer Vehicle Dealership)
// ============================================================================
window.HubViews = (function () {
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function eddiesSpan(amount, pulse) {
    return '<span class="eddies-text' + (pulse ? " eddies-hub-pulse" : "") + '">E$' + amount + "</span>";
  }

  function rarityCls(r) {
    return "rarity-" + escHtml(r || "Common");
  }

  function priceOf(st, baseCost) {
    if (window.HubServices && typeof window.HubServices.getAdjustedPrice === "function") {
      return window.HubServices.getAdjustedPrice(st, baseCost);
    }
    return baseCost || 0;
  }

  function renderApartmentInterior(st, sess) {
    const restPct = (window.CombatRules && window.CombatRules.aggregatePassives(st).safehouseBonus) ? "30% HP + 5 Max HP" : "+30% Max HP";
    const upgradable = (st.deck || [])
      .map((c, idx) => ({ card: c, idx: idx }))
      .filter(x => x.card && !x.card.upgraded);

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          "<div><strong>SAFEHOUSE REST</strong><div class=\"hub-card-desc\">Recover " + escHtml(restPct) + " (" + st.hp + "/" + st.maxHp + " HP).</div></div>" +
          '<button type="button" class="primary" ' + (sess.didRest ? "disabled" : "") + ' onclick="window.HubServices.apartmentRest(window.state)">' +
            (sess.didRest ? "RESTED (1/1)" : "REST") +
          "</button>" +
        "</div>" +
        '<div class="hub-sub-hdr"><span>WORKBENCH // UPGRADE 1 CARD (+2 DMG / +3 BLK)</span><span class="pill">' + (sess.didUpgrade ? "0/1 LEFT" : "1/1 READY") + "</span></div>" +
        '<div class="hub-list">' +
          (upgradable.length
            ? upgradable.map(item => {
                const c = item.card;
                return (
                  '<div class="hub-card-row">' +
                    '<div class="hub-card-info">' +
                      '<strong class="' + rarityCls(c.quality) + '">' + escHtml(c.name) + "</strong> [" + escHtml(c.type) + " • " + (c.cost || 0) + "R]" +
                      '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
                    "</div>" +
                    '<button type="button" class="cyan-btn" ' + (sess.didUpgrade ? "disabled" : "") + ' onclick="window.HubServices.apartmentUpgradeCard(window.state,' + item.idx + ')">UPGRADE+</button>' +
                  "</div>"
                );
              }).join("")
            : '<div class="hub-empty-note">All cards in your deck are already upgraded!</div>') +
        "</div>" +
      "</div>"
    );
  }

  function renderViktorInterior(st, sess) {
    const maxDocCost = priceOf(st, 40);
    const bounceCost = priceOf(st, 45);
    const beltFull = Array.isArray(st.belt) && !st.belt.includes(null);

    const cwHtml = (window.CyberwareScreen && typeof window.CyberwareScreen.renderHtml === "function")
      ? window.CyberwareScreen.renderHtml(st, { mode: "viktor", sess: sess })
      : '<div class="hub-empty-note">Cyberware interface loading...</div>';

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          "<div><strong>CLINIC TUNE-UP &amp; MEDS</strong><div class=\"hub-card-desc\">Free +10 HP patch or stock Belt medical inhalers.</div></div>" +
          '<div class="hub-inline-btns">' +
            '<button type="button" class="primary" ' + (sess.didTuneUp ? "disabled" : "") + ' onclick="window.HubServices.viktorTuneUp(window.state)">' +
              (sess.didTuneUp ? "TUNED (1/1)" : "TUNE-UP +10HP") +
            "</button>" +
            '<button type="button" class="cyan-btn" ' + ((beltFull || st.eddies < maxDocCost) ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'MaxDoc Mk.1\')">MAXDOC ' + eddiesSpan(maxDocCost, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + ((beltFull || st.eddies < bounceCost) ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'Bounce Back Mk.1\')">BOUNCE ' + eddiesSpan(bounceCost, false) + "</button>" +
          "</div>" +
        "</div>" +
        cwHtml +
      "</div>"
    );
  }

  function renderMistyInterior(st, sess) {
    const stock = Array.isArray(sess.mistyStock) ? sess.mistyStock : [];
    const owned = Array.isArray(st.tarots) ? st.tarots : [];
    const deck = Array.isArray(st.deck) ? st.deck : [];
    const canSellCards = !sess.didSellCard && deck.length > 5;

    const relicRow = st.relicUnlocked
      ? (
          '<div class="hub-service-row">' +
            '<div><strong class="rarity-Iconic">OMEGA BLOCKERS (RELIC)</strong><div class="hub-card-desc">Stabilize Relic Glitch tier by -1 (current: T' + (st.glitchTier || 0) + ").</div></div>" +
            '<button type="button" class="cyan-btn" ' + ((sess.didStabilize || (st.glitchTier || 0) <= 0) ? "disabled" : "") + ' onclick="window.HubServices.mistyStabilizeRelic(window.state)">' +
              (sess.didStabilize ? "STABILIZED (1/1)" : "STABILIZE RELIC") +
            "</button>" +
          "</div>"
        )
      : "";

    const stockHtml = stock.length
      ? stock.map((tc, i) => {
          const cost = priceOf(st, tc.buyPrice);
          const canBuy = st.eddies >= cost;
          return (
            '<div class="hub-tarot-card">' +
              '<div class="hub-tarot-sprite-36">' +
                '<canvas id="canvas-hub-tarot-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(tc.spriteAsset || "") + '" data-shop-fallback="' + escHtml(tc.symbol || "[TAROT]") + '" data-shop-w="68"></canvas>' +
              "</div>" +
              '<div class="hub-shop-body">' +
                '<div class="hub-shop-title"><strong class="rarity-Iconic">' + escHtml(tc.name) + '</strong><span class="hub-slot-pill">' + escHtml(tc.arcana || "MAJOR ARCANA") + "</span></div>" +
                '<div class="hub-tarot-buff">+ ' + escHtml(tc.buff) + "</div>" +
                '<div class="hub-tarot-debuff">- ' + escHtml(tc.debuff) + "</div>" +
                '<div class="hub-shop-foot">' +
                  '<span class="hub-meta-txt">PASSIVE RELIC</span>' +
                  '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="window.HubServices.mistyBuyTarot(window.state,\'' + escHtml(tc.id) + '\')">BUY ' + eddiesSpan(cost, false) + "</button>" +
                "</div>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">All Esoterica Tarot stock claimed this visit.</div>';

    const ownedHtml = owned.length
      ? owned.map(tc => (
          '<div class="hub-card-row">' +
            '<div class="hub-card-info"><strong class="rarity-Iconic">' + escHtml(tc.name) + '</strong><div class="hub-card-desc">+ ' + escHtml(tc.buff) + " / - " + escHtml(tc.debuff) + "</div></div>" +
            '<button type="button" class="danger" onclick="window.HubServices.mistySellTarot(window.state,\'' + escHtml(tc.id) + '\')">SELL +' + eddiesSpan(tc.sellPrice || 60, false) + "</button>" +
          "</div>"
        )).join("")
      : '<div class="hub-empty-note">No Major Arcana Tarot cards currently held.</div>';

    const sellCardHtml = deck.map((c, idx) => {
      const val = window.HubServices ? window.HubServices.getCardSellValue(c) : 12;
      return (
        '<div class="hub-card-row">' +
          '<div class="hub-card-info"><strong class="' + rarityCls(c.quality) + '">' + escHtml(c.name) + "</strong> [" + escHtml(c.type) + ']</div>' +
          '<button type="button" class="danger" ' + (canSellCards ? "" : "disabled") + ' onclick="window.HubServices.mistySellCard(window.state,' + idx + ')">SELL +' + eddiesSpan(val, false) + "</button>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          "<div><strong>TAROT READING</strong><div class=\"hub-card-desc\">Receive +E$15 &amp; a random Belt consumable (if space).</div></div>" +
          '<button type="button" class="primary" ' + (sess.didReading ? "disabled" : "") + ' onclick="window.HubServices.mistyReading(window.state)">' +
            (sess.didReading ? "READ (1/1)" : "FREE READING") +
          "</button>" +
        "</div>" +
        relicRow +
        '<div class="hub-sub-hdr"><span>MAJOR ARCANA STOCK</span><span class="eddies-pill eddies-text eddies-hub-pulse">E$' + st.eddies + "</span></div>" +
        '<div class="hub-tarot-list">' + stockHtml + "</div>" +
        '<div class="hub-sub-hdr"><span>OWNED TAROT CARDS (' + owned.length + ")</span></div>" +
        '<div class="hub-list">' + ownedHtml + "</div>" +
        '<div class="hub-sub-hdr"><span>THIN DECK // SELL 1 ACTION CARD</span><span class="pill">' + (sess.didSellCard ? "0/1 LEFT" : "1/1 READY") + "</span></div>" +
        '<div class="hub-list">' + sellCardHtml + "</div>" +
      "</div>"
    );
  }

  function renderGarageInterior(st, sess) {
    const activeVeh = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
    const ownedIds = Array.isArray(st.ownedVehicles) ? st.ownedVehicles : ["archer_hella"];
    const ownedList = ownedIds
      .map(id => (window.NCS_VEHICLES ? window.NCS_VEHICLES.get(id) : null))
      .filter(Boolean);
    const stock = Array.isArray(sess.garageStock) ? sess.garageStock : [];

    const activeHero = activeVeh
      ? (
          '<div class="garage-vehicle-card is-equipped">' +
            '<div class="garage-vehicle-hdr">' +
              '<strong class="' + rarityCls(activeVeh.rarity) + '">ACTIVE RIDE // ' + escHtml(activeVeh.name) + "</strong>" +
              '<span class="hub-slot-pill">' + escHtml(activeVeh.vClass) + "</span>" +
            "</div>" +
            '<div class="vehicle-portrait-box">' +
              '<canvas id="canvas-garage-active" class="sprite-canvas" data-shop-sprite="' + escHtml(activeVeh.spriteAsset || "") + '" data-shop-fallback="' + escHtml(activeVeh.name) + '"></canvas>' +
            "</div>" +
            '<div class="garage-vehicle-perk">PERK: ' + escHtml(activeVeh.perk) + "</div>" +
            '<div class="hub-card-desc">SOURCE: ' + escHtml(activeVeh.unlockSource) + "</div>" +
          "</div>"
        )
      : "";

    const ownedCards = ownedList.map((v, i) => {
      const isEq = activeVeh && activeVeh.id === v.id;
      return (
        '<div class="garage-vehicle-card' + (isEq ? " is-equipped" : "") + '">' +
          '<div class="garage-vehicle-hdr">' +
            '<strong class="' + rarityCls(v.rarity) + '">' + escHtml(v.name) + "</strong>" +
            '<span class="hub-slot-pill">' + escHtml(v.vClass) + "</span>" +
          "</div>" +
          '<div class="vehicle-portrait-box">' +
            '<canvas id="canvas-garage-owned-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(v.spriteAsset || "") + '" data-shop-fallback="' + escHtml(v.name) + '"></canvas>' +
          "</div>" +
          '<div class="garage-vehicle-perk">' + escHtml(v.perk) + "</div>" +
          '<div class="garage-vehicle-foot">' +
            '<span class="hub-meta-txt">' + escHtml(v.rarity.toUpperCase()) + " • OWNED</span>" +
            '<button type="button" class="' + (isEq ? "" : "primary") + '" ' + (isEq ? "disabled" : "") + ' onclick="window.HubServices.garageEquipVehicle(window.state,\'' + escHtml(v.id) + '\')">' +
              (isEq ? "EQUIPPED" : "DRIVE THIS RIDE") +
            "</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    const stockCards = stock.length
      ? stock.map((v, i) => {
          const cost = priceOf(st, v.cost);
          const canBuy = st.eddies >= cost;
          return (
            '<div class="garage-vehicle-card">' +
              '<div class="garage-vehicle-hdr">' +
                '<strong class="' + rarityCls(v.rarity) + '">' + escHtml(v.name) + "</strong>" +
                '<span class="hub-slot-pill">' + escHtml(v.vClass) + "</span>" +
              "</div>" +
              '<div class="vehicle-portrait-box">' +
                '<canvas id="canvas-garage-buy-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(v.spriteAsset || "") + '" data-shop-fallback="' + escHtml(v.name) + '"></canvas>' +
              "</div>" +
              '<div class="garage-vehicle-perk">' + escHtml(v.perk) + "</div>" +
              '<div class="garage-vehicle-foot">' +
                '<span class="hub-meta-txt">' + escHtml(v.unlockSource) + "</span>" +
                '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="window.HubServices.garageBuyVehicle(window.state,\'' + escHtml(v.id) + '\')">BUY ' + eddiesSpan(cost, false) + "</button>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">All Autofixer showroom vehicles owned! Unlock special rides via Quests.</div>';

    return (
      '<div class="hub-interior-panel">' +
        activeHero +
        '<div class="hub-sub-hdr"><span>OWNED GARAGE FLEET (' + ownedList.length + ")</span><span class=\"eddies-pill eddies-text eddies-hub-pulse\">E$" + st.eddies + "</span></div>" +
        '<div class="garage-vehicle-list">' + ownedCards + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>AUTOFIXER DEALERSHIP // SPECIAL STOCK</span><span class="pill">80×22</span></div>' +
        '<div class="garage-vehicle-list">' + stockCards + "</div>" +
      "</div>"
    );
  }

  function renderHubHtml(st, manifest, now, vHudHtml) {
    const sess = window.HubServices ? window.HubServices.ensureHubSession(st) : { inside: null };
    const hubs = Array.isArray(st.hubs) && st.hubs.length
      ? st.hubs
      : ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica", "The Garage"];
    const used = Array.isArray(st.hubsUsed) ? st.hubsUsed : [];
    const active = st.activeHub || hubs[0];

    // Inside a specific Hub -> render interactive interior + explicit [LEAVE HUB]
    if (sess.inside) {
      let body = "";
      if (sess.inside === "V's Apartment") body = renderApartmentInterior(st, sess);
      else if (sess.inside === "Viktor's Clinic") body = renderViktorInterior(st, sess);
      else if (sess.inside === "Misty's Esoterica") body = renderMistyInterior(st, sess);
      else if (sess.inside === "The Garage") body = renderGarageInterior(st, sess);

      return (
        vHudHtml +
        '<div class="ascii-box green">' +
          '<div class="ascii-box-hdr">' +
            "<span>╔═" + escHtml(sess.inside.toUpperCase()) + "═╗</span>" +
            '<span style="display:inline-flex;gap:4px;align-items:center;">' +
              '<span class="eddies-pill eddies-text eddies-hub-pulse">E$' + st.eddies + "</span>" +
              '<button type="button" class="danger" onclick="leaveCurrentHub()">LEAVE HUB</button>' +
            "</span>" +
          "</div>" +
          body +
          '<div class="hub-action-bar">' +
            '<span class="hub-meta-txt">PICKS REMAINING AFTER EXIT: ' + Math.max(0, (st.hubPicks || 1) - 1) + "</span>" +
            '<button type="button" class="primary" onclick="leaveCurrentHub()">[ LEAVE ' + escHtml(sess.inside.toUpperCase()) + " ]</button>" +
          "</div>" +
        "</div>"
      );
    }

    // Hub Selector View (preview header + 80x22 sprite + 4-hub tabs + animated ENTER CTA)
    const activeVeh = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
    const isGarage = active === "The Garage";
    const activeUsed = used.includes(active);
    const garageSpriteAttr = (isGarage && activeVeh && activeVeh.spriteAsset)
      ? (' data-shop-sprite="' + escHtml(activeVeh.spriteAsset) + '" data-shop-fallback="' + escHtml(activeVeh.name) + '"')
      : "";

    return (
      vHudHtml +
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr">' +
          "<span>╔═NIGHT CITY HUBS // PICK " + (st.hubPicks || 1) + "═╗</span>" +
          '<span class="eddies-pill eddies-text eddies-hub-pulse">E$' + st.eddies + "</span>" +
        "</div>" +
        (!isGarage
          ? '<div class="canvas-slot hub-header-slot"><canvas id="canvas-hub-header" class="sprite-canvas"></canvas></div>'
          : '<div class="hub-service-row" style="margin-bottom:4px;"><strong>THE GARAGE // MEGABUILDING H10</strong><span class="hub-slot-pill">OWNED: ' + ((st.ownedVehicles && st.ownedVehicles.length) || 1) + "/22</span></div>") +
        '<div class="canvas-slot hub-sprite-slot"><canvas id="canvas-hub-sprite" class="sprite-canvas"' + garageSpriteAttr + "></canvas></div>" +
        '<div class="hub-tabs">' +
          hubs.map((h, i) => {
            const isSel = h === active;
            const isDone = used.includes(h);
            return (
              '<button type="button" class="hub-tab-btn' + (isSel ? " active" : "") + '" ' + (isDone ? "disabled" : "") + ' onclick="selectHubIdx(' + i + ')">' +
                escHtml(h.toUpperCase()) + (isDone ? " ✓" : "") +
              "</button>"
            );
          }).join("") +
        "</div>" +
        '<div class="hub-action-bar">' +
          '<button type="button" class="hub-enter-btn" ' + (activeUsed ? "disabled" : "") + ' onclick="useActiveHub()">' +
            '<span class="hub-enter-txt">ENTER ' + escHtml(active.toUpperCase()) + "</span>" +
          "</button>" +
          '<button type="button" onclick="skipRemainingHubs()">SKIP TO BOARD</button>' +
        "</div>" +
      "</div>"
    );
  }

  return {
    renderHubHtml
  };
})();
