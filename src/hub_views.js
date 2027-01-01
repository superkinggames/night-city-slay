// ============================================================================
// NIGHT CITY SLAY // INTERACTIVE HUB VIEW TEMPLATES (src/hub_views.js)
// Split out of src/render_views.js to prevent view drift.
// Renders both the Hub Selector (80x14 location banner + 80x22 hub sprite +
// animated ENTER [HUB] CTA ANM-074) AND full interactive interior screens:
//   - V's Apartment: Full HP Rest (+The Hermit bonus) & Workbench Card Upgrade
//   - Viktor's Clinic: Full 2.0+ Cyberware Screen (window.CyberwareScreen) with
//       1-removal-per-visit rule, Free Tune-Up & Clinic Meds
//   - Misty's Esoterica: Major Arcana shop (36x18 assets/tarot/ sprites),
//       Sell 1 Action Card per visit, Free Reading, and Post-Heist-only Relic
//       Omega Blocker stabilizer (hidden before Main Quest 4: The Heist)
// All Eddies (E$) readouts render in neon green + pulsing Hub glow (ANM-073).
// ============================================================================
window.HubViews = (function () {
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rarityCls(r) {
    return "rarity-" + escHtml(r || "Common");
  }

  function cleanName(str) {
    if (window.NCS_CATALOG && typeof window.NCS_CATALOG.stripQualitySuffix === "function") {
      return window.NCS_CATALOG.stripQualitySuffix(str);
    }
    const s = String(str == null ? "" : str).trim();
    const pm = s.match(/(\++)$/);
    const plus = pm ? pm[1] : "";
    const core = plus ? s.slice(0, -plus.length).trim() : s;
    return core.replace(/\s*\((Common|Uncommon|Rare|Epic|Iconic|Starter)\)\s*$/i, "").trim() + plus;
  }

  function eddiesSpan(amount, pulse) {
    return '<span class="eddies-text' + (pulse ? " eddies-hub-pulse" : "") + '">E$' + amount + "</span>";
  }

  function priceOf(st, baseCost) {
    if (window.HubServices && typeof window.HubServices.getAdjustedPrice === "function") {
      return window.HubServices.getAdjustedPrice(st, baseCost);
    }
    return baseCost || 0;
  }

  function renderPriceModifierPill(st) {
    const scTier = (window.Progression && window.Progression.getStreetCredTier)
      ? window.Progression.getStreetCredTier(st)
      : null;
    const vDisc = (window.NCS_VEHICLES && window.NCS_VEHICLES.getActiveMods)
      ? Math.round((window.NCS_VEHICLES.getActiveMods(st).shopDiscount || 0) * 100)
      : 0;
    const discPct = (scTier ? Math.round((scTier.discount || 0) * 100) : 0) + vDisc;
    const markupPct = (window.CombatRules && window.CombatRules.aggregatePassives)
      ? Math.round((window.CombatRules.aggregatePassives(st).shopMarkup || 0) * 100)
      : 0;
    const parts = [];
    if (discPct > 0) parts.push("SC -" + discPct + "%");
    if (markupPct > 0) parts.push("PRIESTESS +" + markupPct + "%");
    return parts.length ? ('<span class="pill">' + parts.join(" • ") + "</span>") : "";
  }

  function renderLayLowRow(st, sess, opts) {
    const heat = Math.max(0, Math.min(5, (st && st.heat) || 0));
    const stars = window.formatHeatStars ? window.formatHeatStars(heat) : ("★".repeat(heat) + "☆".repeat(5 - heat));
    const sc = (typeof window.getDifficultyScaling === "function") ? window.getDifficultyScaling(st) : { hpMult: 1, dmgMult: 1, eddiesBonus: 0, rareBonus: 0 };
    const desc = heat > 0
      ? ("Current Heat: " + stars + " (Foes +" + Math.round((sc.hpMult - 1) * 100) + "% HP/+" + Math.round((sc.dmgMult - 1) * 100) + "% DMG • +" + Math.round(sc.eddiesBonus * 100) + "% E$). Drop 2★ to cool off.")
      : ("Current Heat: " + stars + " — Streets are quiet. No heat to shed.");
    const disabled = sess.didLayLow || heat <= 0;
    const pulseCls = (opts && opts.pulse) ? " apt-laylow-pulse" : "";
    return (
      '<div class="hub-service-row">' +
        '<div><strong>LAY LOW // COOL NIGHT CITY HEAT</strong><div class="hub-card-desc">' + escHtml(desc) + "</div></div>" +
        '<button type="button" class="cyan-btn' + pulseCls + '" ' + (disabled ? "disabled" : "") + ' onclick="window.HubServices.layLow(window.state)">' +
          (sess.didLayLow ? "COOLED ✓" : (heat > 0 ? "LAY LOW (-2★)" : "HEAT: 0★")) +
        "</button>" +
      "</div>"
    );
  }

  const WB_SORT_MODES = ["DEFAULT", "TYPE", "RARITY", "DMG", "BLK", "RAM", "NAME"];

  function sortWorkbenchEntries(entries, mode) {
    const list = (entries || []).slice();
    const m = String(mode || "DEFAULT").toUpperCase();
    if (m === "DEFAULT") return list;

    const typeOrder = { WEAPON: 1, HACK: 2, CLOTHING: 3 };
    const rarOrder = { Iconic: 5, Epic: 4, Rare: 3, Uncommon: 2, Common: 1, Starter: 1 };
    const dmgOf = c => (c && c.dmg) ? (c.dmg * (c.hits || 1)) : 0;
    const blkOf = c => (c && c.block) ? c.block : 0;
    const ramOf = c => (c && typeof c.cost === "number") ? c.cost : 0;
    const nameOf = c => String((c && c.name) || "").toLowerCase();

    list.sort((a, b) => {
      const ca = a.c || {};
      const cb = b.c || {};
      if (m === "TYPE") {
        const td = (typeOrder[ca.type] || 9) - (typeOrder[cb.type] || 9);
        if (td !== 0) return td;
        const rd = (rarOrder[cb.quality] || 1) - (rarOrder[ca.quality] || 1);
        if (rd !== 0) return rd;
        return ramOf(ca) - ramOf(cb) || nameOf(ca).localeCompare(nameOf(cb));
      }
      if (m === "RARITY") {
        const rd = (rarOrder[cb.quality] || 1) - (rarOrder[ca.quality] || 1);
        if (rd !== 0) return rd;
        const td = (typeOrder[ca.type] || 9) - (typeOrder[cb.type] || 9);
        return td !== 0 ? td : nameOf(ca).localeCompare(nameOf(cb));
      }
      if (m === "DMG") {
        const dd = dmgOf(cb) - dmgOf(ca);
        if (dd !== 0) return dd;
        return ramOf(ca) - ramOf(cb) || nameOf(ca).localeCompare(nameOf(cb));
      }
      if (m === "BLK") {
        const bd = blkOf(cb) - blkOf(ca);
        if (bd !== 0) return bd;
        return ramOf(ca) - ramOf(cb) || nameOf(ca).localeCompare(nameOf(cb));
      }
      if (m === "RAM") {
        const cd = ramOf(ca) - ramOf(cb);
        if (cd !== 0) return cd;
        const td = (typeOrder[ca.type] || 9) - (typeOrder[cb.type] || 9);
        return td !== 0 ? td : nameOf(ca).localeCompare(nameOf(cb));
      }
      return nameOf(ca).localeCompare(nameOf(cb));
    });
    return list;
  }

  function renderWorkbenchSortBar(sess) {
    const activeMode = String((sess && sess.aptSortMode) || "DEFAULT").toUpperCase();
    return (
      '<div class="apt-sort-bar">' +
        '<span class="hub-meta-txt">SORT DECK:</span>' +
        '<div class="apt-sort-pills">' +
          WB_SORT_MODES.map(m => (
            '<button type="button" class="apt-sort-pill' + (activeMode === m ? " is-active" : "") + '" onclick="window.HubServices.setApartmentSort(window.state,\'' + m + '\')">' + m + "</button>"
          )).join("") +
        "</div>" +
      "</div>"
    );
  }

  // --- V'S APARTMENT INTERIOR ---
  function renderApartmentInterior(st, sess) {
    const passives = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
    const restDesc = passives.safehouseBonus
      ? "Recover +30% Max HP + [THE HERMIT] +5 Max HP"
      : "Recover +30% Max HP (" + st.hp + "/" + st.maxHp + " HP)";

    const deckList = Array.isArray(st.deck) ? st.deck : [];
    const sortedEntries = sortWorkbenchEntries(
      deckList.map((c, idx) => ({ c, idx })),
      sess.aptSortMode || "DEFAULT"
    );
    const canDestroyMore = deckList.length > 5;
    const statusLabel = (sess.didUpgrade ? "UPG ✓" : "UPG: 1") + " • " + (sess.didDestroy ? "DEL ✓" : "DEL: 1");
    const upgPreviewFn = (window.HubServices && window.HubServices.getCardUpgradePreview) || (() => "+UPGRADE");

    const cardRows = sortedEntries.length
      ? sortedEntries.map(({ c, idx }) => {
          const isUpgraded = !!c.upgraded;
          const upgDisabled = !!sess.didUpgrade || isUpgraded;
          const destDisabled = !!sess.didDestroy || !canDestroyMore;
          const upgLbl = isUpgraded ? "MAX +" : (sess.didUpgrade ? "DONE ✓" : "UPGRADE +");
          const destLbl = sess.didDestroy ? "DONE ✓" : (canDestroyMore ? "DESTROY" : "MIN 5");
          const badgeHtml = isUpgraded
            ? '<span class="pill" style="color:var(--cyan);">UPGRADED</span>'
            : '<span class="pill" style="color:var(--green);">' + escHtml(upgPreviewFn(c)) + "</span>";
          return (
            '<div class="hub-card-row">' +
              '<div class="hub-card-info">' +
                '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
                '<strong class="' + rarityCls(c.quality) + '">' + escHtml(cleanName(c.name)) + "</strong> " +
                '<span class="pill" style="color:var(--yellow);">' + (c.cost || 0) + "R</span> " +
                badgeHtml +
                '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
              "</div>" +
              '<div class="hub-inline-btns" style="flex-shrink:0;">' +
                '<button type="button" class="primary" ' + (upgDisabled ? "disabled" : "") + ' onclick="window.HubServices.apartmentUpgradeCard(window.state,' + idx + ')">' + upgLbl + "</button>" +
                '<button type="button" class="danger" ' + (destDisabled ? "disabled" : "") + ' onclick="window.HubServices.apartmentDestroyCard(window.state,' + idx + ')">' + destLbl + "</button>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">No cards available in deck.</div>';

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>SLEEP &amp; RECOVERY</strong><div class="hub-card-desc">' + escHtml(restDesc) + "</div></div>" +
          '<button type="button" class="primary apt-rest-pulse" ' + (sess.didRest ? "disabled" : "") + ' onclick="window.HubServices.apartmentRest(window.state)">' + (sess.didRest ? "RESTED ✓" : "REST (FREE)") + "</button>" +
        "</div>" +
        renderLayLowRow(st, sess, { pulse: true }) +
        '<div class="hub-sub-hdr"><span>WORKBENCH // UPGRADE 1 &amp; DESTROY 1 (DECK: ' + deckList.length + ' • MIN 5)</span><span>' + statusLabel + "</span></div>" +
        renderWorkbenchSortBar(sess) +
        '<div class="hub-list">' + cardRows + "</div>" +
      "</div>"
    );
  }

  function highlightViktorSwapButtons(html) {
    if (!html) return "";
    return String(html).replace(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi, (match, attrs, inner) => {
      const plain = String(inner || "").replace(/<[^>]+>/g, " ");
      if (!/\bswap\b/i.test(plain)) return match;
      if (/\bviktor-swap-flash\b/.test(attrs)) return match;
      if (/\bclass\s*=\s*"([^"]*)"/i.test(attrs)) {
        const nextAttrs = attrs.replace(/\bclass\s*=\s*"([^"]*)"/i, 'class="$1 viktor-swap-flash"');
        return "<button" + nextAttrs + ">" + inner + "</button>";
      }
      if (/\bclass\s*=\s*'([^']*)'/i.test(attrs)) {
        const nextAttrs = attrs.replace(/\bclass\s*=\s*'([^']*)'/i, "class='$1 viktor-swap-flash'");
        return "<button" + nextAttrs + ">" + inner + "</button>";
      }
      return '<button class="viktor-swap-flash"' + attrs + ">" + inner + "</button>";
    });
  }

  function syncViktorSwapFlash(root) {
    if (typeof document === "undefined") return;
    const scope = (root && typeof root.querySelectorAll === "function") ? root : document;
    scope.querySelectorAll(".viktor-cw-wrap button").forEach(btn => {
      const isSwap = /\bswap\b/i.test(btn.textContent || "");
      btn.classList.toggle("viktor-swap-flash", isSwap);
    });
  }

  if (window.CyberwareScreen && typeof window.CyberwareScreen.mount === "function" && !window.CyberwareScreen._swapFlashWrapped) {
    const origMount = window.CyberwareScreen.mount;
    window.CyberwareScreen.mount = function (root) {
      const res = origMount.apply(this, arguments);
      syncViktorSwapFlash(root);
      return res;
    };
    window.CyberwareScreen._swapFlashWrapped = true;
  }

  if (typeof document !== "undefined" && !window._viktorSwapFlashListenerAttached) {
    document.addEventListener("click", ev => {
      if (ev && ev.target && ev.target.closest && ev.target.closest(".viktor-cw-wrap")) {
        setTimeout(() => syncViktorSwapFlash(document), 0);
      }
    });
    window._viktorSwapFlashListenerAttached = true;
  }

  // --- VIKTOR'S CLINIC (RIPPERDOC) INTERIOR ---
  function renderViktorInterior(st, sess) {
    const maxDocPrice = priceOf(st, 40);
    const bouncePrice = priceOf(st, 45);
    const detoxPrice = priceOf(st, 45);
    const maxDoc2Price = priceOf(st, 75);
    const staminaPrice = priceOf(st, 40);
    const memBoostPrice = priceOf(st, 55);
    const beltFull = Array.isArray(st.belt) && !st.belt.includes(null);
    const rerollCost = (window.HubServices && typeof window.HubServices.getViktorRerollCost === "function")
      ? window.HubServices.getViktorRerollCost(st)
      : (st.eddies > 0 ? Math.max(1, Math.round(st.eddies * 0.25)) : 0);
    const canReroll = !sess.didViktorReroll && rerollCost > 0 && st.eddies >= rerollCost;
    const rawCwHtml = (window.CyberwareScreen && typeof window.CyberwareScreen.renderHtml === "function")
      ? window.CyberwareScreen.renderHtml(st, { mode: "viktor", sess: sess })
      : '<div class="hub-empty-note">Cyberware Screen module not loaded.</div>';
    const cwScreenHtml = '<div class="viktor-cw-wrap">' + highlightViktorSwapButtons(rawCwHtml) + "</div>";

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>VIKTOR&apos;S FREE TUNE-UP</strong><div class="hub-card-desc">Heal +10 HP cyberware patch (once per clinic visit).</div></div>' +
          '<button type="button" class="primary" ' + (sess.didTuneUp ? "disabled" : "") + ' onclick="window.HubServices.viktorTuneUp(window.state)">' + (sess.didTuneUp ? "TUNED ✓" : "TUNE-UP (FREE)") + "</button>" +
        "</div>" +
        '<div class="hub-service-row">' +
          '<div><strong>CLINIC MEDICAL SUPPLIES (BELT)</strong><div class="hub-card-desc">' + (beltFull ? "Belt full — use or clear a slot first." : "Restock inhalers directly into your Belt.") + "</div></div>" +
          '<div class="hub-inline-btns">' +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < maxDocPrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'MaxDoc Mk.1\')">MAXDOC ' + eddiesSpan(maxDocPrice, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < bouncePrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'Bounce Back Mk.1\')">BOUNCE ' + eddiesSpan(bouncePrice, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < detoxPrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'Detoxifier Ampoule\')">DETOX ' + eddiesSpan(detoxPrice, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < maxDoc2Price ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'MaxDoc Mk.2\')">MAXDOC MK.2 ' + eddiesSpan(maxDoc2Price, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < staminaPrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'Stamina Booster\')">DRAW +2 ' + eddiesSpan(staminaPrice, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < memBoostPrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'Memory Boost Shard\')">MEM BOOST ' + eddiesSpan(memBoostPrice, false) + "</button>" +
          "</div>" +
        "</div>" +
        '<div class="hub-service-row">' +
          '<div><strong>RIPPERDOC STOCK REROLL (1 / VISIT)</strong><div class="hub-card-desc">' +
            (sess.didViktorReroll
              ? "Cyberware stock already refreshed for this clinic visit."
              : (rerollCost > 0
                  ? ("Roll a fresh batch of cyberware implants for 25% of your Eddies (" + eddiesSpan(rerollCost, false) + ").")
                  : "Need Eddies to reroll Ripperdoc stock (25% of current Eddies).")) +
          "</div></div>" +
          '<button type="button" class="cyan-btn" ' + (canReroll ? "" : "disabled") + ' onclick="window.HubServices.viktorRerollStock(window.state)">' +
            (sess.didViktorReroll ? "REROLLED ✓" : ("↻ REROLL (25% • " + eddiesSpan(rerollCost, false) + ")")) +
          "</button>" +
        "</div>" +
        cwScreenHtml +
      "</div>"
    );
  }

  // --- MISTY'S ESOTERICA (TAROT & CARD BROKER) INTERIOR ---
  function renderMistyInterior(st, sess) {
    const stock = Array.isArray(sess.mistyStock) ? sess.mistyStock : [];
    const owned = Array.isArray(st.tarots) ? st.tarots : [];
    const sellValFn = (window.HubServices && window.HubServices.getCardSellValue) || (() => 30);

    const buyGrid = stock.length
      ? stock.map((tc, i) => {
          const cost = priceOf(st, tc.buyPrice);
          const afford = st.eddies >= cost;
          const canvasId = "canvas-hub-tarot-" + i;
          return (
            '<div class="hub-tarot-card">' +
              '<div class="hub-tarot-sprite-36">' +
                '<canvas id="' + canvasId + '" class="sprite-canvas" data-shop-sprite="' + escHtml(tc.spriteAsset || "") + '" data-shop-fallback="' + escHtml(tc.symbol || "[TAROT]") + '" data-shop-w="118"></canvas>' +
              "</div>" +
              '<div class="hub-shop-body">' +
                '<div class="hub-shop-title">' +
                  '<strong class="rarity-Iconic">' + escHtml(tc.name) + "</strong>" +
                  '<span class="hub-slot-pill">' + escHtml(tc.arcana) + "</span>" +
                "</div>" +
                '<div class="hub-tarot-buff">+ ' + escHtml(tc.buff) + "</div>" +
                '<div class="hub-tarot-debuff">- ' + escHtml(tc.debuff) + "</div>" +
                '<div class="hub-shop-foot">' +
                  '<span class="hub-meta-txt">SELL: ' + eddiesSpan(tc.sellPrice || 60, false) + "</span>" +
                  '<button type="button" class="primary" ' + (afford ? "" : "disabled") + ' onclick="window.HubServices.mistyBuyTarot(window.state,\'' + escHtml(tc.id) + '\')">BUY ' + eddiesSpan(cost, false) + "</button>" +
                "</div>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">Misty has no additional unowned Major Arcana right now.</div>';

    const canSellTarot = !sess.didSellTarot;
    const ownedRows = owned.length
      ? owned.map(tc => (
          '<div class="hub-card-row">' +
            '<div class="hub-card-info">' +
              '<strong class="rarity-Iconic">' + escHtml(tc.symbol + " " + tc.name) + "</strong>" +
              '<div class="hub-card-desc">+ ' + escHtml(tc.buff) + " / - " + escHtml(tc.debuff) + "</div>" +
            "</div>" +
            '<button type="button" class="danger" ' + (canSellTarot ? "" : "disabled") + ' onclick="window.HubServices.mistySellTarot(window.state,\'' + escHtml(tc.id) + '\')">' +
              (sess.didSellTarot ? "SOLD (1/1)" : ("SELL +" + eddiesSpan(tc.sellPrice || 60, false))) +
            "</button>" +
          "</div>"
        )).join("")
      : '<div class="hub-empty-note">No Tarot relics carried yet. Buy here or defeat Elites &amp; Bosses.</div>';

    // Sell 1 Action Card per visit (minimum 5 cards kept in deck)
    const canSellCard = !sess.didSellCard && Array.isArray(st.deck) && st.deck.length > 5;
    const sellCardRows = (Array.isArray(st.deck) && st.deck.length)
      ? st.deck.slice(0, 10).map((c, idx) => {
          const val = sellValFn(c);
          return (
            '<div class="hub-card-row">' +
              '<div class="hub-card-info">' +
                '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
                '<strong class="' + rarityCls(c.quality) + '">' + escHtml(cleanName(c.name)) + "</strong>" +
                '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
              "</div>" +
              '<button type="button" class="danger" ' + (canSellCard ? "" : "disabled") + ' onclick="window.HubServices.mistySellCard(window.state,' + idx + ')">' +
                (sess.didSellCard ? "SOLD (1/1)" : ("SELL +" + eddiesSpan(val, false))) +
              "</button>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">No action cards available to sell.</div>';

    // Hide Relic / Omega Blocker service completely until Main Quest 4 (The Heist) is cleared
    const relicRow = st.relicUnlocked
      ? (
          '<div class="hub-service-row">' +
            '<div><strong>OMEGA BLOCKERS (RELIC STABILIZER)</strong><div class="hub-card-desc">Reduce active Relic Glitch Tier by 1 (Current: T' + (st.glitchTier || 0) + ").</div></div>" +
            '<button type="button" class="cyan-btn" ' + (sess.didStabilize || (st.glitchTier || 0) <= 0 ? "disabled" : "") + ' onclick="window.HubServices.mistyStabilizeRelic(window.state)">' + (sess.didStabilize ? "STABILIZED ✓" : "STABILIZE") + "</button>" +
          "</div>"
        )
      : "";

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>MISTY&apos;S TAROT READING</strong><div class="hub-card-desc">Receive +' + eddiesSpan(15, false) + " &amp; a random Belt consumable (if slot free).</div></div>" +
          '<button type="button" class="primary" ' + (sess.didReading ? "disabled" : "") + ' onclick="window.HubServices.mistyReading(window.state)">' + (sess.didReading ? "READ ✓" : "READING (FREE)") + "</button>" +
        "</div>" +
        relicRow +
        '<div class="hub-sub-hdr"><span>MAJOR ARCANA FOR SALE (' + eddiesSpan(st.eddies, true) + ")</span>" + renderPriceModifierPill(st) + "</div>" +
        '<div class="hub-tarot-list">' + buyGrid + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>SELL 1 ACTION CARD PER VISIT (DECK: ' + (st.deck ? st.deck.length : 0) + ")</span><span>" + (sess.didSellCard ? "0/1 LEFT" : "1/1 LEFT") + "</span></div>" +
        '<div class="hub-list">' + sellCardRows + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>SELL 1 TAROT CARD PER VISIT (' + owned.length + ")</span><span>" + (sess.didSellTarot ? "0/1 LEFT" : "1/1 LEFT") + "</span></div>" +
        '<div class="hub-list">' + ownedRows + "</div>" +
      "</div>"
    );
  }

  // --- THE GARAGE (VEHICLES & AUTOFIXER DEALERSHIP) INTERIOR ---
  function renderGarageInterior(st, sess) {
    const activeVeh = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
    const ownedIds = Array.isArray(st.ownedVehicles) ? st.ownedVehicles : ["archer_hella"];
    const ownedList = ownedIds.map(id => (window.NCS_VEHICLES ? window.NCS_VEHICLES.get(id) : null)).filter(Boolean);
    const stock = Array.isArray(sess.garageStock) ? sess.garageStock : [];

    const activeHero = activeVeh
      ? (
          '<div class="garage-vehicle-card is-equipped">' +
            '<div class="garage-vehicle-hdr">' +
              '<strong class="' + rarityCls(activeVeh.rarity) + '">ACTIVE RIDE // ' + escHtml(activeVeh.name) + "</strong>" +
              '<span class="hub-slot-pill">' + escHtml(activeVeh.vClass) + " • 80×22</span>" +
            "</div>" +
            '<div class="vehicle-portrait-box">' +
              '<canvas id="canvas-garage-active" class="sprite-canvas" data-shop-sprite="' + escHtml(activeVeh.spriteAsset || "") + '" data-shop-fallback="' + escHtml(activeVeh.name) + '" data-shop-w="auto"></canvas>' +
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
            '<canvas id="canvas-garage-owned-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(v.spriteAsset || "") + '" data-shop-fallback="' + escHtml(v.name) + '" data-shop-w="auto"></canvas>' +
          "</div>" +
          '<div class="garage-vehicle-perk">' + escHtml(v.perk) + "</div>" +
          '<div class="garage-vehicle-foot">' +
            '<span class="hub-meta-txt">' + escHtml(v.rarity.toUpperCase()) + " • OWNED</span>" +
            '<button type="button" class="' + (isEq ? "" : "primary") + '" ' + (isEq ? "disabled" : "") + ' onclick="window.HubServices.garageEquipVehicle(window.state,\'' + escHtml(v.id) + '\')">' +
              (isEq ? "EQUIPPED ✓" : "DRIVE THIS RIDE") +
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
                '<canvas id="canvas-garage-buy-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(v.spriteAsset || "") + '" data-shop-fallback="' + escHtml(v.name) + '" data-shop-w="auto"></canvas>' +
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
        '<div class="hub-sub-hdr"><span>OWNED GARAGE FLEET (' + ownedList.length + " / 22)</span>" + renderPriceModifierPill(st) + "</div>" +
        '<div class="garage-vehicle-list">' + ownedCards + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>AUTOFIXER DEALERSHIP // STOCK (' + eddiesSpan(st.eddies, true) + ")</span><span>80×22</span></div>" +
        '<div class="garage-vehicle-list">' + stockCards + "</div>" +
      "</div>"
    );
  }

  // --- ACT 2: SUNSET MOTEL (REST + MOBILE GUN STORE) INTERIOR ---
  function renderSunsetMotelInterior(st, sess) {
    const stock = Array.isArray(sess.motelWeapons) ? sess.motelWeapons : [];
    const bought = sess.motelBoughtCount || 0;
    const canBuyMore = bought < 3;
    const sellValFn = (window.HubServices && window.HubServices.getCardSellValue) || (() => 20);
    const weaponsInDeck = (st.deck || []).map((c, idx) => ({ c, idx })).filter(x => x.c && x.c.type === "WEAPON");
    const canSell = !sess.didSellWeapon && (st.deck || []).length > 5;

    const buyRows = stock.length
      ? stock.map((w, i) => {
          const cost = priceOf(st, w.shopPrice || 95);
          const ok = canBuyMore && st.eddies >= cost;
          return (
            '<div class="hub-card-row">' +
              '<div class="hub-card-info">' +
                '<span class="type-tag type-WEAPON">WEAPON</span> ' +
                '<strong class="' + rarityCls(w.quality) + '">' + escHtml(cleanName(w.name)) + "</strong> [" + (w.cost || 0) + "R]" +
                '<div class="hub-card-desc">' + escHtml(w.desc) + "</div>" +
              "</div>" +
              '<button type="button" class="primary" ' + (ok ? "" : "disabled") + ' onclick="window.HubServices.sunsetMotelBuyWeapon(window.state,' + i + ')">' +
                (canBuyMore ? ("BUY " + eddiesSpan(cost, false)) : "LIMIT (3/3)") +
              "</button>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">Mobile Gun Store stock sold out for this visit.</div>';

    const sellRows = weaponsInDeck.length
      ? weaponsInDeck.map(({ c, idx }) => {
          const val = sellValFn(c) + 10;
          return (
            '<div class="hub-card-row">' +
              '<div class="hub-card-info">' +
                '<span class="type-tag type-WEAPON">WEAPON</span> ' +
                '<strong class="' + rarityCls(c.quality) + '">' + escHtml(cleanName(c.name)) + "</strong>" +
                '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
              "</div>" +
              '<button type="button" class="danger" ' + (canSell ? "" : "disabled") + ' onclick="window.HubServices.sunsetMotelSellWeapon(window.state,' + idx + ')">' +
                (sess.didSellWeapon ? "SOLD (1/1)" : ("SELL +" + eddiesSpan(val, false))) +
              "</button>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">No weapons available to sell.</div>';

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>SUNSET MOTEL ROOM REST</strong><div class="hub-card-desc">Full HP Recovery (' + st.hp + " -> " + st.maxHp + " HP).</div></div>" +
          '<button type="button" class="primary" ' + (sess.didRest ? "disabled" : "") + ' onclick="window.HubServices.sunsetMotelRest(window.state)">' + (sess.didRest ? "RESTED ✓" : "FULL REST (FREE)") + "</button>" +
        "</div>" +
        renderLayLowRow(st, sess) +
        '<div class="hub-sub-hdr"><span>MOBILE GUN STORE // BUY WEAPONS (' + bought + "/3 BOUGHT • " + eddiesSpan(st.eddies, true) + ")</span>" + renderPriceModifierPill(st) + "</div>" +
        '<div class="hub-list">' + buyRows + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>TRADE IN 1 WEAPON PER VISIT</span><span>' + (sess.didSellWeapon ? "0/1 LEFT" : "1/1 LEFT") + "</span></div>" +
        '<div class="hub-list">' + sellRows + "</div>" +
      "</div>"
    );
  }

  function renderShopCardWithArtRow(st, c, idx, buyFnName, canBuyMore, limitLabel) {
    const cost = priceOf(st, c.shopPrice || 140);
    const ok = canBuyMore && st.eddies >= cost;
    const sprPath = (window.NCS_CATALOG && typeof window.NCS_CATALOG.getCardSpriteAsset === "function")
      ? window.NCS_CATALOG.getCardSpriteAsset(c)
      : (c.spriteAsset || null);
    const artHtml = sprPath
      ? (
          '<div class="victory-card-art ' + rarityCls(c.quality) + '">' +
            '<canvas class="sprite-canvas" data-shop-sprite="' + escHtml(sprPath) + '" data-shop-fallback="' + escHtml("[" + (c.type || "CARD") + "]") + '" data-shop-w="88"></canvas>' +
          "</div>"
        )
      : "";
    return (
      '<div class="hub-card-row">' +
        '<div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">' +
          artHtml +
          '<div class="hub-card-info">' +
            '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
            '<strong class="' + rarityCls(c.quality) + '">' + escHtml(cleanName(c.name)) + "</strong> [" + (c.cost || 0) + "R]" +
            '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
          "</div>" +
        "</div>" +
        '<button type="button" class="primary" ' + (ok ? "" : "disabled") + ' onclick="window.HubServices.' + buyFnName + '(window.state,' + idx + ')">' +
          (canBuyMore ? ("BUY " + eddiesSpan(cost, false)) : limitLabel) +
        "</button>" +
      "</div>"
    );
  }

  // --- ACT 3: AFTERLIFE (LEGEND HQ) INTERIOR ---
  function renderAfterlifeInterior(st, sess) {
    const stock = Array.isArray(sess.afterlifeStock) ? sess.afterlifeStock : [];
    const bought = sess.afterlifeBoughtCount || 0;
    const canBuyMore = bought < 3;
    const drinkDesc = st.afterlifeMhpBoosted
      ? "Full HP Recovery + free [Black Lace] stim (if Belt slot free)."
      : "Full HP Recovery + permanent +10 Max HP (First Legend Toast!).";

    const buyRows = stock.length
      ? stock.map((c, i) => renderShopCardWithArtRow(st, c, i, "afterlifeBuyCard", canBuyMore, "LIMIT (3/3)")).join("")
      : '<div class="hub-empty-note">Afterlife Legend Armory stock cleared for this visit.</div>';

    const sellValFn = (window.HubServices && window.HubServices.getCardSellValue) || (() => 20);
    const canSell = !sess.didSellCard && Array.isArray(st.deck) && st.deck.length > 5;
    const sellRows = (st.deck || []).slice(0, 8).map((c, idx) => (
      '<div class="hub-card-row">' +
        '<div class="hub-card-info">' +
          '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
          '<strong class="' + rarityCls(c.quality) + '">' + escHtml(cleanName(c.name)) + "</strong>" +
          '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
        "</div>" +
        '<button type="button" class="danger" ' + (canSell ? "" : "disabled") + ' onclick="window.HubServices.mistySellCard(window.state,' + idx + ')">' +
          (sess.didSellCard ? "SOLD (1/1)" : ("SELL +" + eddiesSpan(sellValFn(c), false))) +
        "</button>" +
      "</div>"
    )).join("");

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>CLAIRE&apos;S BAR // JOHNNY SILVERHAND</strong><div class="hub-card-desc">' + escHtml(drinkDesc) + "</div></div>" +
          '<button type="button" class="primary" ' + (sess.didAfterlifeDrink ? "disabled" : "") + ' onclick="window.HubServices.afterlifeDrink(window.state)">' +
            (sess.didAfterlifeDrink ? "TOASTED ✓" : "DRINK (FREE)") +
          "</button>" +
        "</div>" +
        renderLayLowRow(st, sess) +
        '<div class="hub-sub-hdr"><span>LEGEND ARMORY // RARE, EPIC &amp; ICONIC GEAR (' + bought + "/3 • " + eddiesSpan(st.eddies, true) + ")</span>" + renderPriceModifierPill(st) + "</div>" +
        '<div class="hub-list">' + buyRows + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>FIXER TRADE-IN // SELL 1 CARD</span><span>' + (sess.didSellCard ? "0/1 LEFT" : "1/1 LEFT") + "</span></div>" +
        '<div class="hub-list">' + sellRows + "</div>" +
      "</div>"
    );
  }

  // --- ACT 3: EMBERS (POINT OF NO RETURN PREP) INTERIOR ---
  function renderEmbersInterior(st, sess) {
    const upgLeft = typeof sess.embersUpgradesLeft === "number" ? sess.embersUpgradesLeft : 2;
    const prepDesc = st.embersRamPrepDone
      ? "Full HP Recovery before launching the Arasaka Tower assault."
      : "Full HP Recovery + permanent +1 Max RAM (Point of No Return Finale Prep!).";

    const upgradable = sortWorkbenchEntries(
      (st.deck || []).map((c, idx) => ({ c, idx })).filter(x => x.c && !x.c.upgraded),
      sess.aptSortMode || "DEFAULT"
    );
    const upgPreviewFn = (window.HubServices && window.HubServices.getCardUpgradePreview) || (() => "+UPGRADE");
    const upgradeRows = upgradable.length
      ? upgradable.map(({ c, idx }) => (
          '<div class="hub-card-row">' +
            '<div class="hub-card-info">' +
              '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
              '<strong class="' + rarityCls(c.quality) + '">' + escHtml(cleanName(c.name)) + "</strong> " +
              '<span class="pill" style="color:var(--green);">' + escHtml(upgPreviewFn(c)) + "</span>" +
              '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
            "</div>" +
            '<button type="button" class="primary" ' + (upgLeft <= 0 ? "disabled" : "") + ' onclick="window.HubServices.embersUpgradeCard(window.state,' + idx + ')">' +
              (upgLeft <= 0 ? "DONE" : "UPGRADE +") +
            "</button>" +
          "</div>"
        )).join("")
      : '<div class="hub-empty-note">Every card in your deck is already upgraded (+).</div>';

    const relicRow = st.relicUnlocked
      ? (
          '<div class="hub-service-row">' +
            '<div><strong>OMEGA BLOCKERS // STABILIZE RELIC</strong><div class="hub-card-desc">Drop active Relic Glitch Tier by 1 before Mikoshi (Current: T' + (st.glitchTier || 0) + ").</div></div>" +
            '<button type="button" class="cyan-btn" ' + (sess.didStabilize || (st.glitchTier || 0) <= 0 ? "disabled" : "") + ' onclick="window.HubServices.mistyStabilizeRelic(window.state)">' +
              (sess.didStabilize ? "STABILIZED ✓" : "STABILIZE") +
            "</button>" +
          "</div>"
        )
      : "";

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row" style="border-color:var(--yellow);">' +
          '<div><strong style="color:var(--yellow);">EMBERS // POINT OF NO RETURN PREP</strong><div class="hub-card-desc">' + escHtml(prepDesc) + "</div></div>" +
          '<button type="button" class="primary" ' + (sess.didEmbersPrep ? "disabled" : "") + ' onclick="window.HubServices.embersFinalePrep(window.state)">' +
            (sess.didEmbersPrep ? "READY ✓" : "PREPARE (FREE)") +
          "</button>" +
        "</div>" +
        relicRow +
        renderLayLowRow(st, sess) +
        '<div class="hub-sub-hdr"><span>FINALE WORKBENCH // UPGRADE UP TO 2 CARDS</span><span>' + upgLeft + " / 2 LEFT</span></div>" +
        renderWorkbenchSortBar(sess) +
        '<div class="hub-list">' + upgradeRows + "</div>" +
      "</div>"
    );
  }

  // --- ACT 3: DOGTOWN BLACK MARKET INTERIOR ---
  function renderBlackMarketInterior(st, sess) {
    const stock = Array.isArray(sess.blackMarketCards) ? sess.blackMarketCards : [];
    const bought = sess.blackMarketBoughtCount || 0;
    const canBuyMore = bought < 4;
    const beltFull = Array.isArray(st.belt) && !st.belt.includes(null);

    const buyRows = stock.length
      ? stock.map((c, i) => renderShopCardWithArtRow(st, c, i, "blackMarketBuyCard", canBuyMore, "LIMIT (4/4)")).join("")
      : '<div class="hub-empty-note">Contraband shipment sold out for this visit.</div>';

    const bmItems = [
      { id: "ozobs_nose", base: 95, lbl: "OZOB'S NOSE" },
      { id: "glitter", base: 75, lbl: "GLITTER" },
      { id: "overclock_cell", base: 85, lbl: "OVERCLOCK (+3R)" },
      { id: "ice_breaker_daemon_shard", base: 80, lbl: "ICE-BREAKER" },
      { id: "militech_tactical_shard", base: 70, lbl: "TACTICAL SHARD" },
      { id: "synaptic_accelerator_vial", base: 60, lbl: "SYNAPTIC (+3 DRW)" },
      { id: "biohaz_grenade", base: 65, lbl: "BIOHAZ GREN" },
      { id: "char_incendiary_grenade", base: 50, lbl: "CHAR INCEND" },
      { id: "flashbang_grenade", base: 40, lbl: "FLASHBANG" },
      { id: "black_lace", base: 65, lbl: "BLACK LACE" },
      { id: "capacity_booster", base: 80, lbl: "+1 MAX RAM" },
      { id: "ram_jolt", base: 55, lbl: "RAM JOLT" }
    ];

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>STADIUM CONTRABAND // BELT GEAR</strong><div class="hub-card-desc">' + (beltFull ? "Belt full — consume a slot before buying." : "Military-grade stims, boosters &amp; iconic throwables.") + "</div></div>" +
          '<div class="hub-inline-btns">' +
            bmItems.map(it => {
              const p = priceOf(st, it.base);
              return '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < p ? "disabled" : "") + ' onclick="window.HubServices.blackMarketBuyItem(window.state,\'' + it.id + '\')">' + it.lbl + " " + eddiesSpan(p, false) + "</button>";
            }).join("") +
          "</div>" +
        "</div>" +
        '<div class="hub-sub-hdr"><span>BLACK MARKET VAULT // WEAPONS, EPIC APPAREL &amp; HACKS (' + bought + "/4 • " + eddiesSpan(st.eddies, true) + ")</span>" + renderPriceModifierPill(st) + "</div>" +
        '<div class="hub-list">' + buyRows + "</div>" +
      "</div>"
    );
  }

  // --- ACT 3: DOGTOWN STADIUM SAFE ZONE INTERIOR ---
  function renderStadiumInterior(st, sess) {
    const beltFull = Array.isArray(st.belt) && !st.belt.includes(null);
    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>STADIUM FIELD MEDIC</strong><div class="hub-card-desc">Recover +50% Max HP (' + st.hp + "/" + st.maxHp + " HP).</div></div>" +
          '<button type="button" class="primary" ' + (sess.didRest ? "disabled" : "") + ' onclick="window.HubServices.stadiumRest(window.state)">' + (sess.didRest ? "HEALED ✓" : "HEAL (FREE)") + "</button>" +
        "</div>" +
        '<div class="hub-service-row">' +
          '<div><strong>BARGHEST SUPPLY CRATE</strong><div class="hub-card-desc">' + (beltFull ? "Belt full — free a slot first." : "Loot 1 random tactical Belt consumable (free).") + "</div></div>" +
          '<button type="button" class="cyan-btn" ' + (sess.didStadiumSupply || beltFull ? "disabled" : "") + ' onclick="window.HubServices.stadiumSupply(window.state)">' + (sess.didStadiumSupply ? "LOOTED ✓" : "LOOT CRATE") + "</button>" +
        "</div>" +
        renderLayLowRow(st, sess) +
      "</div>"
    );
  }

  function renderHubHtml(st, manifest, now, vHudHtml) {
    const sess = window.HubServices ? window.HubServices.ensureHubSession(st) : { inside: null };
    const insideHub = sess && sess.inside ? sess.inside : null;
    const curHub = insideHub || st.activeHub || (st.hubs && st.hubs[0]) || "V's Apartment";
    const picksExhausted = (st.hubPicks || 0) <= 0 || (!!st.hubIsSinglePickGig && Array.isArray(st.hubsUsed) && st.hubsUsed.length >= 1);
    const used = picksExhausted || (Array.isArray(st.hubsUsed) && st.hubsUsed.includes(curHub));
    const hubMeta = manifest && manifest.hubs ? manifest.hubs[curHub] : null;
    const hubDesc = (hubMeta && hubMeta.desc) ? hubMeta.desc : "Safehouse stop.";

    if (insideHub) {
      let interiorHtml = "";
      if (insideHub === "V's Apartment") interiorHtml = renderApartmentInterior(st, sess);
      else if (insideHub === "Viktor's Clinic") interiorHtml = renderViktorInterior(st, sess);
      else if (insideHub === "The Garage") interiorHtml = renderGarageInterior(st, sess);
      else if (insideHub === "Sunset Motel") interiorHtml = renderSunsetMotelInterior(st, sess);
      else if (insideHub === "Afterlife") interiorHtml = renderAfterlifeInterior(st, sess);
      else if (insideHub === "Embers") interiorHtml = renderEmbersInterior(st, sess);
      else if (insideHub === "Dogtown Black Market") interiorHtml = renderBlackMarketInterior(st, sess);
      else if (insideHub === "Dogtown Stadium") interiorHtml = renderStadiumInterior(st, sess);
      else interiorHtml = renderMistyInterior(st, sess);

      return (
        '<div class="ascii-box green">' +
          '<div class="ascii-box-hdr">' +
            "<span>╔═INSIDE // " + escHtml(insideHub.toUpperCase()) + "═╗</span>" +
            '<button type="button" class="danger" onclick="leaveCurrentHub()">[ LEAVE HUB ]</button>' +
          "</div>" +
          '<div class="canvas-slot hub-header-slot"><canvas id="canvas-hub-header" class="sprite-canvas"></canvas></div>' +
          interiorHtml +
          '<div class="hub-action-bar">' +
            '<span style="font-size:9px;color:var(--muted);">PICKS LEFT AFTER EXIT: ' + Math.max(0, (st.hubPicks || 1) - 1) + " • EDDIES: " + eddiesSpan(st.eddies, true) + "</span>" +
            '<button type="button" class="primary" onclick="leaveCurrentHub()">[ LEAVE ' + escHtml(insideHub.toUpperCase()) + " ]</button>" +
          "</div>" +
        "</div>" +
        (vHudHtml || "")
      );
    }

    // Hub Selector View (ANM-074 animated ENTER [HUB] CTA text)
    return (
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr">' +
          "<span>╔═SAFE HUBS // " + escHtml(curHub.toUpperCase()) + "═╗</span>" +
          '<span class="pill">' + (st.hubIsSinglePickGig ? "PICK:1 OF ALL" : ("PICKS:" + st.hubPicks + (st.postHeistFree ? " (FREE)" : ""))) + "</span>" +
        "</div>" +
        '<div class="canvas-slot hub-header-slot"><canvas id="canvas-hub-header" class="sprite-canvas"></canvas></div>' +
        '<div class="canvas-slot hub-sprite-slot"><canvas id="canvas-hub-sprite" class="sprite-canvas"></canvas></div>' +
        '<div class="hub-tabs">' +
          (st.hubs || []).map((h, hi) => {
            const isSel = h === curHub;
            const isUsed = st.hubsUsed.includes(h);
            return '<button type="button" class="hub-tab-btn ' + (isSel ? "active" : "") + '" onclick="selectHubIdx(' + hi + ')">' + escHtml(h) + (isUsed ? " [✓]" : "") + "</button>";
          }).join("") +
        "</div>" +
        '<div class="hub-action-bar">' +
          '<span style="font-size:9px;color:var(--cyan);">' + escHtml(hubDesc) + "</span>" +
          '<div class="hub-inline-btns">' +
            '<button type="button" class="primary hub-enter-btn" ' + (used ? "disabled" : "") + ' onclick="useActiveHub()">' +
              '<span class="hub-enter-txt">' + (used ? "VISITED" : ("» ENTER " + escHtml(curHub.toUpperCase()) + " «")) + "</span>" +
            "</button>" +
            '<button type="button" onclick="skipRemainingHubs()">QUEST BOARD</button>' +
          "</div>" +
        "</div>" +
      "</div>" +
      (vHudHtml || "")
    );
  }

  return {
    renderHubHtml
  };
})();
