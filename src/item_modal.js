// ============================================================================
// NIGHT CITY SLAY // BELT ITEM INSPECTION MODAL & SHARED SPRITE LOADER
// File: src/item_modal.js (split out of src/modals.js to prevent drift)
//
// Features:
//   - Click any filled Belt slot to open Belt Item Inspection & Use Modal:
//       * V-Avatar-sized (22x16) sprite preview box loading exact JSON art
//         from assets/items/*_runner_v_emblem_22x16.json (with ASCII fallback)
//       * Rarity-colored Item Name, Category badge, RAM Cost (honoring
//         Health Freak 0-RAM combat inhalers), Primary Effect & Tradeoff
//       * Explicit [USE ITEM] and [CLOSE] buttons to prevent accidental use
//   - Shared Shop & Modal Sprite Renderer (renderShopCanvases / drawAssetToCanvas):
//       * Used by Viktor's Clinic (22x16 assets/cyberware/), Misty's Esoterica
//         (36x18 assets/tarot/), Victory Tarot drops, and CharModal chrome cards
//       * Encodes URL path segments safely (preserving '/' for subfolders)
// ============================================================================
window.ItemModal = (function () {
  let activeSlotIdx = null;
  const localCache = {};

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rarityClass(r) {
    if (window.RenderViews && window.RenderViews.getRarityClass) {
      return window.RenderViews.getRarityClass(r);
    }
    return "rarity-" + escHtml(r || "Common");
  }

  function encodeAssetPath(relPath) {
    return String(relPath || "")
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
  }

  async function loadAssetRaw(relPath) {
    if (!relPath) return null;
    if (window.RenderAssets && typeof window.RenderAssets.getCachedAsset === "function") {
      const hit = window.RenderAssets.getCachedAsset(relPath);
      if (hit) return hit;
    }
    if (localCache[relPath]) return localCache[relPath];

    if (window.RenderAssets && typeof window.RenderAssets.fetchAsset === "function") {
      const fromRender = await window.RenderAssets.fetchAsset(relPath);
      if (fromRender) {
        localCache[relPath] = fromRender;
        return fromRender;
      }
    }

    // Fallback direct fetch with segment-safe encoding
    const man = window.RenderAssets && window.RenderAssets.getManifest ? window.RenderAssets.getManifest() : null;
    const base = (man && man.assetsBaseUrl) ? man.assetsBaseUrl : "./assets/";
    try {
      const res = await fetch(base + encodeAssetPath(relPath));
      if (!res.ok) return null;
      const text = await res.text();
      localCache[relPath] = text;
      return text;
    } catch (_) {
      return null;
    }
  }

  function buildItemFallbackArt(item) {
    const icon = String((item && item.icon) || "[ITM]").slice(0, 14);
    const cat = String((item && item.category) || "ITEM").toUpperCase().slice(0, 18);
    const padCenter = (s, w) => {
      const str = String(s || "").slice(0, w);
      const l = Math.floor((w - str.length) / 2);
      return " ".repeat(Math.max(0, l)) + str + " ".repeat(Math.max(0, w - str.length - l));
    };
    return [
      "╔════════════════════╗",
      "║" + padCenter("22x16 ITEM ART", 20) + "║",
      "╠════════════════════╣",
      "║" + " ".repeat(20) + "║",
      "║" + padCenter("░░▒▒▓▓▒▒░░", 20) + "║",
      "║" + " ".repeat(20) + "║",
      "║" + padCenter(icon, 20) + "║",
      "║" + " ".repeat(20) + "║",
      "║" + padCenter("░░▒▒▓▓▒▒░░", 20) + "║",
      "║" + " ".repeat(20) + "║",
      "╠════════════════════╣",
      "║" + padCenter(cat, 20) + "║",
      "║" + padCenter((item && item.rarity ? item.rarity.toUpperCase() : "COMMON"), 20) + "║",
      "║" + padCenter("STUDIO READY", 20) + "║",
      "║" + " ".repeat(20) + "║",
      "╚════════════════════╝"
    ].join("\n");
  }

  function drawAssetToCanvas(canvasEl, relPath, fallbackText, forceWidth) {
    if (!canvasEl || !window.SpriteCanvas) return;
    const isTransparentAsset = /^(weapons|clothes|quickhacks|items|splash)\//i.test(String(relPath || ""));
    const drawOpts = (uid) => {
      const o = { unitId: uid };
      if (forceWidth) o.forceWidth = forceWidth;
      if (isTransparentAsset) o.transparentBg = true;
      return o;
    };
    const fb = fallbackText || "[ART]";

    // Instant cached hit
    const cached = (relPath && window.RenderAssets && window.RenderAssets.getCachedAsset(relPath)) || (relPath && localCache[relPath]);
    if (cached) {
      const grid = window.SpriteCanvas.getGrid("asset:" + relPath, cached, fb);
      window.SpriteCanvas.draw(canvasEl, grid, drawOpts("spr-" + relPath));
      return;
    }

    // Immediate fallback frame while async fetch resolves
    const fbKey = "fb:" + (relPath || fb);
    const fbGrid = window.SpriteCanvas.getGrid(fbKey, null, fb);
    window.SpriteCanvas.draw(canvasEl, fbGrid, drawOpts(fbKey));

    if (relPath) {
      loadAssetRaw(relPath).then(raw => {
        if (!raw || !canvasEl.isConnected) return;
        const grid = window.SpriteCanvas.getGrid("asset:" + relPath, raw, fb);
        window.SpriteCanvas.draw(canvasEl, grid, drawOpts("spr-" + relPath));
      });
    }
  }

  // Hydrate all [data-shop-sprite] canvases inside Hub shops, Garage, Vehicle tab, Victory Tarot drops & Modals
  function renderShopCanvases(rootEl) {
    const scope = rootEl || document;
    const list = scope.querySelectorAll("canvas[data-shop-sprite]");
    list.forEach(cv => {
      const relPath = cv.getAttribute("data-shop-sprite");
      const fb = cv.getAttribute("data-shop-fallback") || "[ART]";
      const rawW = cv.getAttribute("data-shop-w");
      const w = (rawW === "auto") ? null : (parseInt(rawW, 10) || 84);
      drawAssetToCanvas(cv, relPath, fb, w);
    });
  }

  function ensureDrawerDom() {
    let drawer = document.getElementById("drawer-item");
    if (drawer) return drawer;
    drawer = document.createElement("div");
    drawer.id = "drawer-item";
    drawer.className = "drawer";
    drawer.innerHTML =
      '<div class="drawer-box">' +
        '<div class="ascii-box-hdr">' +
          '<span id="drawer-item-title">BELT ITEM INSPECTION</span>' +
          '<button type="button" id="btnCloseItemModal">X</button>' +
        "</div>" +
        '<div id="item-modal-body"></div>' +
      "</div>";
    document.body.appendChild(drawer);
    return drawer;
  }

  function render() {
    const st = window.state;
    const slotIdx = activeSlotIdx;
    const drawer = ensureDrawerDom();
    const body = document.getElementById("item-modal-body");
    if (!body || !st || slotIdx == null) return;

    const raw = st.belt && st.belt[slotIdx];
    if (!raw) {
      close();
      return;
    }

    const check = window.BeltItems
      ? window.BeltItems.canUseSlot(st, slotIdx)
      : { ok: false, reason: "Belt engine unavailable", item: null, ramCost: 0 };
    const item = check.item || {
      id: "unknown", name: raw, category: "Consumable", rarity: "Common",
      icon: "[ITM]", desc: raw, tradeoff: "None", spriteAsset: null
    };

    const healthFreak = window.Progression && window.Progression.getPerkRank(st, "tech_health_freak") > 0;
    const effRam = (st.phase === "BATTLE" && item.category === "Medical Inhaler" && healthFreak) ? 0 : check.ramCost;
    const canActuallyUse = check.ok || (st.phase === "BATTLE" && effRam === 0 && item.category === "Medical Inhaler");

    const titleEl = document.getElementById("drawer-item-title");
    if (titleEl) titleEl.textContent = "BELT SLOT " + (slotIdx + 1) + " // ITEM INSPECTION";

    body.innerHTML =
      '<div class="item-modal-top">' +
        '<div class="v-avatar-box item-sprite-box" title="22x16 Item Sprite (' + escHtml(item.spriteAsset || "ASCII Fallback") + ')">' +
          '<canvas id="canvas-modal-item" class="sprite-canvas"></canvas>' +
        "</div>" +
        '<div class="item-modal-meta">' +
          '<div class="item-modal-name ' + rarityClass(item.rarity) + '">' + escHtml(item.name) + "</div>" +
          '<div class="item-modal-sub">' +
            '<span class="type-tag type-ITEM">' + escHtml(item.category || "ITEM") + "</span>" +
            '<span class="pill">RARITY: ' + escHtml(item.rarity || "Common") + "</span>" +
            '<span class="pill">COST: ' + (st.phase === "BATTLE" ? (effRam + " RAM") : "0 RAM (MAP)") + "</span>" +
          "</div>" +
          '<div class="item-modal-iconline">HUD ICON: <strong>' + escHtml(item.icon || "[ITM]") + "</strong> • SPRITE: <strong>22×16</strong></div>" +
        "</div>" +
      "</div>" +
      '<div class="item-modal-card">' +
        '<div class="item-field-lbl">PRIMARY EFFECT</div>' +
        '<div class="item-field-val ok">' + escHtml(item.desc || "No description.") + "</div>" +
        '<div class="item-field-lbl" style="margin-top:6px;">SECONDARY / TRADEOFF</div>' +
        '<div class="item-field-val warn">' + escHtml(item.tradeoff || "None.") + "</div>" +
      "</div>" +
      (!canActuallyUse && check.reason ? ('<div class="item-modal-lock">STATUS: ' + escHtml(check.reason) + "</div>") : "") +
      '<div class="modal-btn-row">' +
        '<button type="button" id="btnConfirmUseBelt" class="primary" ' + (canActuallyUse ? "" : "disabled") + '>[ USE ITEM' + (effRam > 0 ? (" • " + effRam + "R") : "") + " ]</button>" +
        '<button type="button" id="btnCancelBeltModal">CLOSE</button>' +
      "</div>";

    const closeBtn = document.getElementById("btnCloseItemModal");
    if (closeBtn) closeBtn.onclick = close;
    const cancelBtn = document.getElementById("btnCancelBeltModal");
    if (cancelBtn) cancelBtn.onclick = close;
    const useBtn = document.getElementById("btnConfirmUseBelt");
    if (useBtn) {
      useBtn.onclick = () => {
        const idx = activeSlotIdx;
        close();
        if (typeof window.useBeltSlot === "function") window.useBeltSlot(idx);
      };
    }

    drawer.classList.add("open");
    const cv = document.getElementById("canvas-modal-item");
    if (cv) drawAssetToCanvas(cv, item.spriteAsset, buildItemFallbackArt(item), 88);
  }

  function open(slotIdx) {
    const st = window.state;
    if (!st || !st.belt || !st.belt[slotIdx]) return;
    activeSlotIdx = slotIdx;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.setDucked(true);
    render();
  }

  function close() {
    activeSlotIdx = null;
    const drawer = document.getElementById("drawer-item");
    if (drawer) drawer.classList.remove("open");
    if (window.GameMusic) window.GameMusic.setDucked(false);
  }

  return {
    open,
    close,
    render,
    drawAssetToCanvas,
    renderShopCanvases,
    encodeAssetPath
  };
})();
