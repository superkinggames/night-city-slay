// ============================================================================
// NIGHT CITY SLAY // 2.0+ INTERACTIVE CYBERWARE SCREEN (src/cyberware_screen.js)
// Reusable anatomical Cyberware UI for both V's Character Modal (field view)
// and Viktor's Clinic (Ripperdoc buy / install / 1-removal-per-visit swap).
//
// Refined Layout & Half-Block Visuals (CP - MDS Core Mechanics & ANM-076):
//   - True Transparent Cutout: Renders assets/cyberware/cyberscreen01_40x36.json
//     directly onto a transparent canvas (no opaque #090A0F box) so the animated
//     backdrop and reticles show cleanly behind V's head, torso, and limbs.
//   - Half-Block ASCII Animated Backdrop (canvas-cw-bg):
//       * Slow shifting black-to-dark-red half-block gradient interference pattern
//       * Concentric counter-rotating red half-block reticles centered on torso
//       * Smaller anatomical red half-block reticles at approximate implant zones
//         (brightening & highlighting the currently selected slot's anatomy)
//   - Mockup-Aligned Shrink-to-Fit Slot Architecture (Pixel 11 Pro XL 448x997):
//       * Top Row: Post-Heist Relic Biochip (top-left) + Operating System (top-right, 1)
//       * Upper 6-Slot Band: Frontal Cortex (3 horiz) + Skeleton (3 horiz: 2+1 lck)
//       * Edge-Anchored Side Columns (inline w/ body, slight overlap allowed):
//           - Left Edge: Face / Eyes (1-2 horiz) + Circulatory (1x3 vertical stack)
//           - Right Edge: Arms (1), Hands (1-2 horiz), Legs (1)
//       * Lower 6-Slot Band: Nervous System (3 horiz) + Integumentary (3 horiz)
//   - Bottom Inspector / Ripperdoc Stock Tray with 1-removal-per-visit rule.
// ============================================================================
window.CyberwareScreen = (function () {
  const ui = {
    selectedSlot: "Frontal Cortex",
    selectedCwId: null
  };

  // Cached parsed JSON grid for assets/cyberware/cyberscreen01_40x36.json
  const bodyCache = {
    grid: null,
    cols: 40,
    rows: 36,
    loading: false,
    failed: false
  };

  // Half-block backdrop buffer dimensions (72 cols x 54 half-block rows = 72x108 subpixels)
  const BG_W = 72;
  const BG_H = 108;
  let bgImageData = null;

  // 6-step black-to-dark-red retro half-block palette [R, G, B]
  const BG_PALETTE = [
    [6,  1,  3],   // 0: void black
    [17, 2,  6],   // 1: obsidian crimson
    [32, 4, 10],   // 2: deep blood
    [48, 6, 15],   // 3: dark red
    [66, 9, 22],   // 4: cyber maroon
    [84, 12, 28]   // 5: dim crimson core
  ];

  // Anatomical mini-reticle anchor coordinates in 72x108 half-block space
  const ANATOMY_RETICLES = [
    { slot: "Frontal Cortex",       x: 36, y: 27, r: 5.5, dir:  1 },
    { slot: "Face / Eyes",          x: 32, y: 31, r: 4.5, dir: -1 },
    { slot: "Operating System",     x: 40, y: 34, r: 4.8, dir:  1 },
    { slot: "Neural / Unique",      x: 36, y: 34, r: 5.2, dir: -1, relicOnly: true },
    { slot: "Skeleton",             x: 36, y: 44, r: 6.2, dir: -1 },
    { slot: "Circulatory System",   x: 32, y: 48, r: 5.4, dir:  1 },
    { slot: "Arms",                 x: 47, y: 49, r: 4.8, dir: -1 },
    { slot: "Hands",                x: 52, y: 58, r: 4.5, dir:  1 },
    { slot: "Nervous System",       x: 36, y: 57, r: 5.8, dir:  1 },
    { slot: "Integumentary System", x: 39, y: 65, r: 5.4, dir: -1 },
    { slot: "Legs",                 x: 41, y: 76, r: 5.4, dir:  1 }
  ];

  const GROUPS = {
    os:            { slot: "Operating System",     label: "OP. SYS",        maxCap: 1, layout: "row" },
    frontal:       { slot: "Frontal Cortex",       label: "FRONTAL CORTEX", maxCap: 3, layout: "row" },
    skeleton:      { slot: "Skeleton",             label: "SKELETON",       maxCap: 3, layout: "row" },
    face:          { slot: "Face / Eyes",          label: "FACE/EYES",      maxCap: 2, layout: "row" },
    circulatory:   { slot: "Circulatory System",   label: "CIRC.",          maxCap: 3, layout: "col" },
    arms:          { slot: "Arms",                 label: "ARMS",           maxCap: 1, layout: "row" },
    hands:         { slot: "Hands",                label: "HANDS",          maxCap: 2, layout: "row" },
    legs:          { slot: "Legs",                 label: "LEGS",           maxCap: 1, layout: "row" },
    nervous:       { slot: "Nervous System",       label: "NERVOUS SYS",    maxCap: 3, layout: "row" },
    integumentary: { slot: "Integumentary System", label: "INTEGUMENTARY",  maxCap: 3, layout: "row" }
  };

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

  function getCapacityStats(st) {
    const installed = Array.isArray(st && st.cyberware) ? st.cyberware : [];
    const used = installed.reduce((sum, c) => sum + (Number(c && c.capacity) || 0), 0);
    const lvl = (st && st.level) || 1;
    const tech = (st && st.prog && st.prog.attrs && st.prog.attrs.tech) || 3;
    const passives = (window.CombatRules && window.CombatRules.aggregatePassives)
      ? window.CombatRules.aggregatePassives(st)
      : {};
    const baseCap = Math.round((35 + lvl * 4 + tech * 2) * 0.5); // -50% available Cyberware Capacity
    const maxCap = Math.max(15, baseCap + (passives.extraCapacity || 0));
    const pct = Math.min(100, Math.round((used / Math.max(1, maxCap)) * 100));
    return { used, maxCap, pct };
  }

  function getSlotLimit(slot, st) {
    if (window.NCS_CYBERWARE && typeof window.NCS_CYBERWARE.getSlotLimit === "function") {
      return window.NCS_CYBERWARE.getSlotLimit(slot, st);
    }
    return 1;
  }

  function priceOf(st, baseCost) {
    if (window.HubServices && typeof window.HubServices.getAdjustedPrice === "function") {
      return window.HubServices.getAdjustedPrice(st, baseCost);
    }
    return baseCost || 0;
  }

  function selectSlot(slotName, cwId) {
    ui.selectedSlot = slotName || "Frontal Cortex";
    ui.selectedCwId = cwId || null;
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.5 });
    if (window.renderApp) window.renderApp();
    if (window.CharModal && document.getElementById("drawer-char") && document.getElementById("drawer-char").classList.contains("open")) {
      window.CharModal.render();
    }
  }

  // --------------------------------------------------------------------------
  // LAYER 1: Half-Block ASCII Animated Background Canvas (Black -> Dark Red
  // shifting interference gradient + Counter-Rotating Red Reticles +
  // Anatomical Implant Mini-Reticles)
  // --------------------------------------------------------------------------
  function putSubPx(data, x, y, r, g, b, alphaBlend) {
    if (x < 0 || x >= BG_W || y < 0 || y >= BG_H) return;
    const idx = (y * BG_W + x) * 4;
    if (alphaBlend == null || alphaBlend >= 1) {
      data[idx]     = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    } else {
      const inv = 1 - alphaBlend;
      data[idx]     = Math.min(255, Math.round(data[idx] * inv + r * alphaBlend));
      data[idx + 1] = Math.min(255, Math.round(data[idx + 1] * inv + g * alphaBlend));
      data[idx + 2] = Math.min(255, Math.round(data[idx + 2] * inv + b * alphaBlend));
      data[idx + 3] = 255;
    }
  }

  function drawHalfBlockRing(data, cx, cy, radius, angleOffset, segments, duty, colMain, colTick, alpha) {
    const steps = Math.max(24, Math.round(radius * 9));
    const twoPi = Math.PI * 2;
    for (let i = 0; i < steps; i++) {
      const theta = (i / steps) * twoPi;
      const rot = (theta + angleOffset) % twoPi;
      const normRot = rot < 0 ? rot + twoPi : rot;
      const segPhase = ((normRot / twoPi) * segments) % 1;
      if (segPhase > duty) continue;

      const px = Math.round(cx + Math.cos(theta) * radius);
      const py = Math.round(cy + Math.sin(theta) * radius);
      const isTick = segPhase < 0.08;
      const col = isTick ? colTick : colMain;
      putSubPx(data, px, py, col[0], col[1], col[2], alpha);
    }
  }

  function drawBackground(canvas, now) {
    if (!canvas) return;
    if (canvas.width !== BG_W || canvas.height !== BG_H) {
      canvas.width = BG_W;
      canvas.height = BG_H;
      bgImageData = null;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!bgImageData || bgImageData.width !== BG_W || bgImageData.height !== BG_H) {
      bgImageData = ctx.createImageData(BG_W, BG_H);
    }
    const data = bgImageData.data;
    const t = (now || performance.now()) * 0.00065;

    // 1. Slow shifting black-to-dark-red half-block gradient pattern
    const cx = BG_W * 0.5;
    const cy = BG_H * 0.51;
    for (let y = 0; y < BG_H; y++) {
      const dy = (y - cy) / (BG_H * 0.56);
      const scanDim = (y & 1) === 0 ? 1.0 : 0.86; // crisp half-block horizontal texture
      for (let x = 0; x < BG_W; x++) {
        const dx = (x - cx) / (BG_W * 0.62);
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Slow drifting diagonal + radial cyber wave
        const wave1 = Math.sin(x * 0.14 + y * 0.09 - t * 1.35) * 0.5 + 0.5;
        const wave2 = Math.cos(x * 0.08 - y * 0.13 + t * 0.95) * 0.5 + 0.5;
        const radial = Math.max(0, 1.0 - dist * 0.92);
        const intensity = Math.max(0, Math.min(1, radial * 0.68 + wave1 * 0.22 + wave2 * 0.14 - 0.12));

        let palIdx = Math.floor(intensity * (BG_PALETTE.length - 0.01));
        if (palIdx < 0) palIdx = 0;
        if (palIdx >= BG_PALETTE.length) palIdx = BG_PALETTE.length - 1;
        const c = BG_PALETTE[palIdx];

        // Subtle dark red tech grid intersections every 12 subpixels
        const isGrid = ((x % 12 === 0) || (y % 12 === 0)) && ((x + y) % 2 === 0);
        const r = Math.min(255, Math.round(c[0] * scanDim) + (isGrid ? 10 : 0));
        const g = Math.min(255, Math.round(c[1] * scanDim) + (isGrid ? 2 : 0));
        const b = Math.min(255, Math.round(c[2] * scanDim) + (isGrid ? 4 : 0));

        const idx = (y * BG_W + x) * 4;
        data[idx]     = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    // 2. Three concentric counter-rotating red half-block reticles centered behind torso
    const rcX = Math.round(cx);
    const rcY = Math.round(cy);
    drawHalfBlockRing(data, rcX, rcY, 29,  t * 0.42, 8,  0.62, [138, 16, 36], [220, 36, 68], 0.82);
    drawHalfBlockRing(data, rcX, rcY, 22, -t * 0.68, 6,  0.54, [168, 22, 46], [248, 52, 86], 0.88);
    drawHalfBlockRing(data, rcX, rcY, 15,  t * 1.05, 10, 0.42, [196, 28, 56], [255, 84, 114], 0.90);
    drawHalfBlockRing(data, rcX, rcY, 9,  -t * 1.40, 4,  0.50, [146, 18, 40], [235, 44, 78], 0.72);

    // Subtle cardinal axis ticks on outer reticle
    for (let k = -33; k <= 33; k += 2) {
      if (Math.abs(k) >= 26 && Math.abs(k) <= 32) {
        putSubPx(data, rcX + k, rcY, 180, 24, 50, 0.65);
        putSubPx(data, rcX, rcY + k, 180, 24, 50, 0.65);
      }
    }

    // 3. Smaller anatomical red half-block reticles at body cyberware zones
    const relicUnlocked = !!(window.state && window.state.relicUnlocked);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.5);

    for (let i = 0; i < ANATOMY_RETICLES.length; i++) {
      const m = ANATOMY_RETICLES[i];
      if (m.relicOnly && !relicUnlocked) continue;
      const isActive = ui.selectedSlot === m.slot;
      const speed = isActive ? 1.9 : 0.75;
      const ang = (t * speed + i * 0.9) * m.dir;
      const colMain = isActive ? [255, 34, 82] : [142, 16, 38];
      const colTick = isActive ? [255, 190, 96] : [206, 30, 60];
      const alpha = isActive ? (0.82 + 0.18 * pulse) : 0.58;

      drawHalfBlockRing(data, m.x, m.y, m.r, ang, isActive ? 4 : 6, isActive ? 0.68 : 0.48, colMain, colTick, alpha);

      if (isActive) {
        // Active slot targeting crosshair + inner counter-ring
        drawHalfBlockRing(data, m.x, m.y, Math.max(2.5, m.r - 2.3), -ang * 1.3, 4, 0.55, [255, 76, 110], [252, 238, 10], 0.92);
        putSubPx(data, m.x, m.y, 252, 238, 10, 0.95);
      } else {
        putSubPx(data, m.x, m.y, 175, 22, 48, 0.55);
      }
    }

    ctx.putImageData(bgImageData, 0, 0);
  }

  // --------------------------------------------------------------------------
  // LAYER 2: True Transparent Cutout Renderer for cyberscreen01_40x36.json
  // Never fills opaque #090A0F; honors bg: null half-block transparency 1:1.
  // --------------------------------------------------------------------------
  function parseBodyAsset(rawText) {
    if (!rawText) return null;
    try {
      const parsed = (typeof rawText === "string") ? JSON.parse(rawText) : rawText;
      if (parsed && Array.isArray(parsed.grid) && parsed.grid.length) {
        const rows = parsed.grid.length;
        const cols = (parsed.meta && parsed.meta.cols) || (Array.isArray(parsed.grid[0]) ? parsed.grid[0].length : 40);
        return { grid: parsed.grid, cols: cols, rows: rows };
      }
    } catch (_) {}
    return null;
  }

  function ensureBodyAssetLoaded() {
    if (bodyCache.grid || bodyCache.loading || bodyCache.failed) return;
    bodyCache.loading = true;
    const relPath = "cyberware/cyberscreen01_40x36.json";

    const cached = (window.RenderAssets && window.RenderAssets.getCachedAsset)
      ? window.RenderAssets.getCachedAsset(relPath)
      : null;
    if (cached) {
      const parsed = parseBodyAsset(cached);
      bodyCache.loading = false;
      if (parsed) {
        bodyCache.grid = parsed.grid;
        bodyCache.cols = parsed.cols;
        bodyCache.rows = parsed.rows;
        drawBodyCutout(document.getElementById("canvas-cw-body"));
      }
      return;
    }

    const fetcher = (window.RenderAssets && window.RenderAssets.fetchAsset)
      ? window.RenderAssets.fetchAsset(relPath)
      : fetch("./assets/" + relPath).then(r => (r.ok ? r.text() : null)).catch(() => null);

    Promise.resolve(fetcher).then(raw => {
      bodyCache.loading = false;
      const parsed = parseBodyAsset(raw);
      if (parsed) {
        bodyCache.grid = parsed.grid;
        bodyCache.cols = parsed.cols;
        bodyCache.rows = parsed.rows;
        drawBodyCutout(document.getElementById("canvas-cw-body"));
      } else {
        bodyCache.failed = true;
      }
    });
  }

  function drawBodyCutout(canvas) {
    if (!canvas) return;
    if (!bodyCache.grid) {
      ensureBodyAssetLoaded();
      return;
    }
    const cols = bodyCache.cols || 40;
    const rows = bodyCache.rows || 36;
    const subPx = 5; // 40x72 half-block pixels -> crisp 200x360 canvas
    const targetW = cols * subPx;
    const targetH = rows * subPx * 2;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, targetW, targetH); // 100% transparent background!

    const grid = bodyCache.grid;
    for (let r = 0; r < rows; r++) {
      const rowArr = grid[r];
      if (!Array.isArray(rowArr)) continue;
      const pyTop = r * subPx * 2;
      const pyBot = pyTop + subPx;

      for (let c = 0; c < cols; c++) {
        const cell = rowArr[c];
        if (!cell) continue;
        const ch = cell.ch || " ";
        const fg = cell.fg || null;
        const bg = cell.bg || null;
        const px = c * subPx;

        let topCol = null;
        let botCol = null;
        if (ch === "▀") {
          topCol = fg;
          botCol = bg;
        } else if (ch === "▄") {
          topCol = bg;
          botCol = fg;
        } else if (ch === "█") {
          topCol = fg;
          botCol = fg;
        } else if (ch === " ") {
          topCol = bg;
          botCol = bg;
        } else {
          topCol = bg || fg;
          botCol = bg || fg;
        }

        if (topCol) {
          ctx.fillStyle = topCol;
          ctx.fillRect(px, pyTop, subPx, subPx);
        }
        if (botCol) {
          ctx.fillStyle = botCol;
          ctx.fillRect(px, pyBot, subPx, subPx);
        }
      }
    }
  }

  function mount(rootEl) {
    const scope = rootEl || document;
    const bgCv = scope.querySelector ? scope.querySelector("#canvas-cw-bg") : document.getElementById("canvas-cw-bg");
    const bodyCv = scope.querySelector ? scope.querySelector("#canvas-cw-body") : document.getElementById("canvas-cw-body");
    if (bgCv) drawBackground(bgCv, performance.now());
    if (bodyCv) drawBodyCutout(bodyCv);
  }

  function tick(now) {
    const bgCv = document.getElementById("canvas-cw-bg");
    if (!bgCv) return;
    drawBackground(bgCv, now || performance.now());
    const bodyCv = document.getElementById("canvas-cw-body");
    if (bodyCv && bodyCache.grid && bodyCv.getAttribute("data-cw-painted") !== "1") {
      drawBodyCutout(bodyCv);
      bodyCv.setAttribute("data-cw-painted", "1");
    } else if (bodyCv && !bodyCache.grid) {
      ensureBodyAssetLoaded();
    }
  }

  // --------------------------------------------------------------------------
  // SHRINK-TO-FIT SLOT GROUPS & MOCKUP-ALIGNED LAYOUT
  // --------------------------------------------------------------------------
  function renderSlotGroup(st, grp, extraCls) {
    const installed = (st && Array.isArray(st.cyberware) ? st.cyberware : []).filter(c => c && c.slot === grp.slot);
    const unlocked = getSlotLimit(grp.slot, st);
    const isSelGrp = ui.selectedSlot === grp.slot;
    const isCol = grp.layout === "col";

    const tiles = [];
    for (let i = 0; i < grp.maxCap; i++) {
      const cw = installed[i] || null;
      const locked = i >= unlocked;
      const isSelected = isSelGrp && ((cw && ui.selectedCwId === cw.id) || (!cw && !ui.selectedCwId && i === installed.length));

      if (locked) {
        tiles.push(
          '<button type="button" class="cw-tile locked" title="Locked slot (unlock via Tech/Cyberware perks)" onclick="window.CyberwareScreen.selectSlot(\'' + escHtml(grp.slot) + '\',null)">' +
            '<span class="cw-tile-lck">LCK</span>' +
          "</button>"
        );
      } else if (cw) {
        const cvId = "canvas-cw-tile-" + escHtml(cw.id) + "-" + i;
        tiles.push(
          '<button type="button" class="cw-tile equipped ' + rarityCls(cw.rarity) + (isSelected ? " selected" : "") + '" ' +
          'title="' + escHtml(cw.name + " (" + cw.rarity + ", CAP " + (cw.capacity || 0) + ")") + '" ' +
          'onclick="window.CyberwareScreen.selectSlot(\'' + escHtml(grp.slot) + '\',\'' + escHtml(cw.id) + '\')">' +
            '<canvas id="' + cvId + '" class="sprite-canvas cw-tile-canvas" data-shop-sprite="' + escHtml(cw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(cw.icon || "[CW]") + '" data-shop-w="36"></canvas>' +
            '<span class="cw-tile-cap">' + (cw.capacity || 0) + "</span>" +
          "</button>"
        );
      } else {
        tiles.push(
          '<button type="button" class="cw-tile empty' + (isSelected ? " selected" : "") + '" ' +
          'title="Empty ' + escHtml(grp.slot) + ' slot" ' +
          'onclick="window.CyberwareScreen.selectSlot(\'' + escHtml(grp.slot) + '\',null)">' +
            '<span class="cw-tile-plus">+</span>' +
          "</button>"
        );
      }
    }

    return (
      '<div class="cw-group' + (isSelGrp ? " active" : "") + (isCol ? " is-col" : "") + (extraCls ? (" " + extraCls) : "") + '">' +
        '<div class="cw-group-hdr">' +
          "<span>" + escHtml(grp.label) + "</span>" +
          '<span class="cw-group-cnt">' + installed.length + "/" + unlocked + "</span>" +
        "</div>" +
        '<div class="' + (isCol ? "cw-tile-col" : "cw-tile-row") + '">' + tiles.join("") + "</div>" +
      "</div>"
    );
  }

  function renderInspectorAndShop(st, opts) {
    const o = opts || {};
    const isViktor = o.mode === "viktor";
    const sess = o.sess || (window.HubServices ? window.HubServices.ensureHubSession(st) : {});
    const slot = ui.selectedSlot || "Frontal Cortex";
    const installedInSlot = (st && Array.isArray(st.cyberware) ? st.cyberware : []).filter(c => c && c.slot === slot);
    const activeCw = installedInSlot.find(c => c.id === ui.selectedCwId) || installedInSlot[0] || null;
    const limit = getSlotLimit(slot, st);
    const canRemove = isViktor && activeCw && activeCw.id !== "relic_biochip" && activeCw.rarity !== "Boss" && !sess.didRemoveCyberware;
    const sellRefund = activeCw ? Math.max(15, Math.round((activeCw.cost || 0) * 0.5)) : 0;

    let inspectorHtml = "";
    if (activeCw) {
      inspectorHtml = (
        '<div class="cw-inspector">' +
          '<div class="cw-insp-sprite portrait-22x16">' +
            '<canvas id="canvas-cw-insp" class="sprite-canvas" data-shop-sprite="' + escHtml(activeCw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(activeCw.icon || "[CW]") + '" data-shop-w="56"></canvas>' +
          "</div>" +
          '<div class="cw-insp-body">' +
            '<div class="cw-insp-title">' +
              '<strong class="' + rarityCls(activeCw.rarity) + '">' + escHtml(activeCw.name) + "</strong>" +
              '<span class="hub-slot-pill">' + escHtml(slot) + " • CAP " + (activeCw.capacity || 0) + "</span>" +
            "</div>" +
            '<div class="hub-card-desc">' + escHtml(activeCw.desc) + "</div>" +
            (isViktor
              ? ('<div class="cw-insp-actions">' +
                  '<button type="button" class="danger" ' + (canRemove ? "" : "disabled") + ' onclick="window.HubServices.viktorRemoveCyberware(window.state,\'' + escHtml(activeCw.id) + '\')">' +
                    (sess.didRemoveCyberware ? "REMOVAL USED (1/1)" : ('REMOVE &amp; SELL +<span class="eddies-text">E$' + sellRefund + "</span>")) +
                  "</button>" +
                "</div>")
              : "") +
          "</div>" +
        "</div>"
      );
    } else {
      inspectorHtml = (
        '<div class="cw-inspector empty-insp">' +
          '<div class="cw-insp-body">' +
            '<div class="cw-insp-title"><strong>' + escHtml(slot.toUpperCase()) + '</strong><span class="hub-slot-pill">0/' + limit + " EQUIPPED</span></div>" +
            '<div class="hub-card-desc">' + (isViktor ? "Empty slot — select an implant below to install at Viktor's Clinic." : "Empty slot — visit Viktor's Clinic after a contract to install chrome.") + "</div>" +
          "</div>" +
        "</div>"
      );
    }

    if (!isViktor) return inspectorHtml;

    const allStock = Array.isArray(sess.viktorStock) ? sess.viktorStock : [];
    const slotStock = allStock.filter(c => c && c.slot === slot);
    const shownStock = slotStock.length ? slotStock : allStock;
    const stockLabel = slotStock.length
      ? ("VIKTOR STOCK // " + slot.toUpperCase() + " (" + slotStock.length + ")")
      : ("VIKTOR STOCK // ALL AVAILABLE (" + allStock.length + ")");

    const stockCards = shownStock.length
      ? shownStock.map((cw, i) => {
          const cost = priceOf(st, cw.cost);
          const afford = st.eddies >= cost;
          const cwLimit = getSlotLimit(cw.slot, st);
          const usedInSlot = (st.cyberware || []).filter(x => x.slot === cw.slot).length;
          const slotFull = usedInSlot >= cwLimit;
          const capStats = getCapacityStats(st);
          const inSlotArr = (st.cyberware || []).filter(x => x.slot === cw.slot);
          const freedCap = (slotFull && inSlotArr[0]) ? (Number(inSlotArr[0].capacity) || 0) : 0;
          const overCap = (capStats.used - freedCap + (Number(cw.capacity) || 0)) > capStats.maxCap;
          const blockedSwap = slotFull && !!sess.didRemoveCyberware;
          const canBuy = afford && !blockedSwap && !overCap;
          const btnLabel = blockedSwap
            ? "SLOT FULL (1/1 SWAP USED)"
            : (overCap
                ? "OVER CAPACITY"
                : ((slotFull ? "SWAP " : "INSTALL ") + '<span class="eddies-text">E$' + cost + "</span>"));

          return (
            '<div class="hub-shop-item">' +
              '<div class="hub-shop-sprite-22 portrait-22x16">' +
                '<canvas id="canvas-hub-cw-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(cw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(cw.icon || "[CW]") + '" data-shop-w="52"></canvas>' +
              "</div>" +
              '<div class="hub-shop-body">' +
                '<div class="hub-shop-title">' +
                  '<strong class="' + rarityCls(cw.rarity) + '">' + escHtml(cw.name) + "</strong>" +
                  '<span class="hub-slot-pill">' + escHtml(cw.slot) + " (" + usedInSlot + "/" + cwLimit + ")</span>" +
                "</div>" +
                '<div class="hub-card-desc">' + escHtml(cw.desc) + "</div>" +
                '<div class="hub-shop-foot">' +
                  '<span class="hub-meta-txt">CAP:' + (cw.capacity || 0) + " • " + escHtml(cw.rarity) + (slotFull ? " • FULL SLOT" : "") + "</span>" +
                  '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="window.HubServices.viktorBuyCyberware(window.state,\'' + escHtml(cw.id) + '\')">' + btnLabel + "</button>" +
                "</div>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">All available clinic stock installed this visit.</div>';

    return (
      inspectorHtml +
      '<div class="hub-sub-hdr" style="margin-top:6px;">' +
        "<span>" + escHtml(stockLabel) + "</span>" +
        '<span class="pill">REMOVALS LEFT: ' + (sess.didRemoveCyberware ? "0/1" : "1/1") + "</span>" +
      "</div>" +
      '<div class="hub-shop-grid">' + stockCards + "</div>"
    );
  }

  function renderHtml(st, opts) {
    if (!st) return "";
    const o = opts || {};
    const isHub = o.mode === "viktor";
    const sc = (st.prog && st.prog.streetCred) || 1;
    const cap = getCapacityStats(st);
    const relicCw = st.relicUnlocked
      ? ((st.cyberware || []).find(c => c.id === "relic_biochip") || (window.NCS_CYBERWARE && window.NCS_CYBERWARE.get("relic_biochip")))
      : null;

    const relicBox = st.relicUnlocked && relicCw
      ? (
          '<button type="button" class="cw-relic-box' + (ui.selectedSlot === "Neural / Unique" ? " active" : "") + '" onclick="window.CyberwareScreen.selectSlot(\'Neural / Unique\',\'relic_biochip\')">' +
            '<div class="cw-relic-txt"><strong class="rarity-Iconic">Relic Biochip (Johnny)</strong><span>POST-HEIST • Tap to inspect</span></div>' +
            '<span class="cw-relic-tag">ACTIVE</span>' +
          "</button>"
        )
      : '<div class="cw-relic-spacer" aria-hidden="true"></div>';

    return (
      '<div class="cw-screen">' +
        '<div class="cw-topbar">' +
          '<div class="cw-top-left">' +
            '<span class="pill">LVL ' + st.level + "</span>" +
            '<span class="pill" style="color:var(--yellow);">SC ' + sc + "</span>" +
          "</div>" +
          '<span class="cw-top-title">CYBERWARE</span>' +
          '<span class="eddies-pill eddies-text' + (isHub ? " eddies-hub-pulse" : "") + '">E$' + st.eddies + "</span>" +
        "</div>" +
        '<div class="cw-cap-bar-wrap">' +
          '<div class="cw-cap-hdr"><span>CAPACITY</span><span>' + cap.used + " / " + cap.maxCap + " (" + cap.pct + "%)</span></div>" +
          '<div class="cw-cap-track"><div class="cw-cap-fill" style="width:' + cap.pct + '%;"></div></div>' +
        "</div>" +
        '<div class="cw-stage">' +
          '<canvas id="canvas-cw-bg" class="cw-bg-canvas" aria-hidden="true"></canvas>' +
          '<div class="cw-stage-fg">' +
            '<div class="cw-band cw-band-top">' +
              relicBox +
              renderSlotGroup(st, GROUPS.os, "cw-os-box") +
            "</div>" +
            '<div class="cw-band cw-band-6 cw-band-upper">' +
              renderSlotGroup(st, GROUPS.frontal) +
              renderSlotGroup(st, GROUPS.skeleton) +
            "</div>" +
            '<div class="cw-mid-stage">' +
              '<div class="cw-body-center">' +
                '<canvas id="canvas-cw-body" class="cw-body-canvas"></canvas>' +
              "</div>" +
              '<div class="cw-edge-col cw-edge-left">' +
                renderSlotGroup(st, GROUPS.face, "cw-pos-face") +
                renderSlotGroup(st, GROUPS.circulatory, "cw-pos-circ") +
              "</div>" +
              '<div class="cw-edge-col cw-edge-right">' +
                renderSlotGroup(st, GROUPS.arms, "cw-pos-arms") +
                renderSlotGroup(st, GROUPS.hands, "cw-pos-hands") +
                renderSlotGroup(st, GROUPS.legs, "cw-pos-legs") +
              "</div>" +
            "</div>" +
            '<div class="cw-band cw-band-6 cw-band-lower">' +
              renderSlotGroup(st, GROUPS.nervous) +
              renderSlotGroup(st, GROUPS.integumentary) +
            "</div>" +
          "</div>" +
        "</div>" +
        renderInspectorAndShop(st, o) +
      "</div>"
    );
  }

  return {
    renderHtml,
    selectSlot,
    getCapacityStats,
    mount,
    tick
  };
})();
