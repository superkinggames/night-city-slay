// ============================================================================
// NIGHT CITY SLAY // AUTOMATIC LIVE HALF-BLOCK JOB BOARD MAP (src/board_map.js)
// Read-only (non-manipulable) tactical GPS tracker rendered directly below the
// Job Board contracts:
//   - Loads the single high-res Night City 2076 CEMK map (.webp -> .jpg fallback)
//   - Automatically crops the zoomed-in neighborhood street block around the
//     selected gig's exact coordinates and converts it LIVE on the fly to crisp
//     80x36 half-block ASCII (2 vertical subpixels per cell, Studio-style).
//   - Runs a 420ms satellite zoom-in lock-on animation when a gig is clicked,
//     then caches the settled half-block cell buffer and blinks a high-contrast
//     neon target reticle + expanding radar ping ring on the exact spot.
// ============================================================================
window.BoardMap = (function () {
  const GRID_COLS = 80;
  const GRID_ROWS = 36; // 80 x 72 half-block subpixels
  const SUB_ROWS = GRID_ROWS * 2;
  const LOCK_ANIM_MS = 420;

  let imgObj = null;
  let imgReady = false;
  let imgLoading = false;
  let triedFallback = false;

  // Offscreen 80x72 sampler canvas (reused every conversion — zero GC churn)
  let sampleCv = null;
  let sampleCtx = null;

  // Cached settled half-block raster buffer (Uint8ClampedArray of 80x72 RGB)
  let cacheKey = "";
  let cacheRgb = null;

  // Camera animation state
  let camFrom = { x: 0.455, y: 0.305, zoom: 2.45 };
  let camTo   = { x: 0.455, y: 0.305, zoom: 2.45 };
  let animStart = 0;
  let activeQuestKey = "";

  function encodeAssetPath(relPath) {
    return String(relPath || "")
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
  }

  function getAssetsBase() {
    const man = window.RenderAssets && window.RenderAssets.getManifest ? window.RenderAssets.getManifest() : null;
    return (man && man.assetsBaseUrl) ? man.assetsBaseUrl : "./assets/";
  }

  function ensureImageLoaded() {
    if (imgReady || imgLoading) return;
    const loc = window.NCS_MAP_LOCATIONS;
    const man = window.RenderAssets && window.RenderAssets.getManifest ? window.RenderAssets.getManifest() : null;
    const primary = (man && man.map && man.map.image) || (loc && loc.MAP_IMAGE_PRIMARY) || "map/Night_City_Map_2076_CEMK.webp";
    const fallback = (man && man.map && man.map.fallback) || (loc && loc.MAP_IMAGE_FALLBACK) || "map/Night_City_Map_2076_CEMK 3944 x 5175.jpg";

    imgLoading = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () {
      imgObj = img;
      imgReady = true;
      imgLoading = false;
      cacheKey = "";
      if (window.state && window.state.phase === "BOARD") {
        draw("canvas-board-map", window.state, performance.now());
      }
    };
    img.onerror = function () {
      if (!triedFallback && fallback && fallback !== primary) {
        triedFallback = true;
        img.src = getAssetsBase() + encodeAssetPath(fallback);
      } else {
        imgLoading = false;
      }
    };
    img.src = getAssetsBase() + encodeAssetPath(primary);
  }

  function ensureSampler() {
    if (sampleCv && sampleCtx) return;
    sampleCv = document.createElement("canvas");
    sampleCv.width = GRID_COLS;
    sampleCv.height = SUB_ROWS;
    sampleCtx = sampleCv.getContext("2d", { willReadFrequently: true });
  }

  function easeOutCubic(t) {
    const c = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - c, 3);
  }

  function getCurrentCamera(now) {
    if (!animStart) return { x: camTo.x, y: camTo.y, zoom: camTo.zoom, settled: true };
    const p = (now - animStart) / LOCK_ANIM_MS;
    if (p >= 1) {
      return { x: camTo.x, y: camTo.y, zoom: camTo.zoom, settled: true };
    }
    const e = easeOutCubic(p);
    return {
      x: camFrom.x + (camTo.x - camFrom.x) * e,
      y: camFrom.y + (camTo.y - camFrom.y) * e,
      zoom: camFrom.zoom + (camTo.zoom - camFrom.zoom) * e,
      settled: false
    };
  }

  function focusQuest(quest, kind) {
    ensureImageLoaded();
    const loc = window.NCS_MAP_LOCATIONS;
    if (!loc || !quest) return;
    const pin = loc.resolveQuest(quest);
    const now = performance.now();
    const cur = getCurrentCamera(now);

    // Always step from a slightly wider framing so the lock-on feels like a GPS zoom
    const startZoom = Math.min(cur.zoom, Math.max(2.15, (pin.zoom || 4.6) * 0.56));
    camFrom = { x: cur.x, y: cur.y, zoom: startZoom };
    camTo = { x: pin.x, y: pin.y, zoom: pin.zoom || 4.6 };
    animStart = now;
    activeQuestKey = (quest.id || quest.name || "") + ":" + (kind || "");
    cacheKey = "";
  }

  function resetToDistrict(districtName, act) {
    ensureImageLoaded();
    const loc = window.NCS_MAP_LOCATIONS;
    const d = loc ? loc.resolveDistrict(districtName, act) : { x: 0.455, y: 0.305, zoom: 2.45 };
    camFrom = { x: d.x, y: d.y, zoom: d.zoom };
    camTo = { x: d.x, y: d.y, zoom: d.zoom };
    animStart = 0;
    activeQuestKey = "";
    cacheKey = "";
  }

  // Compute clamped source rectangle on the full map image for a given camera (x, y, zoom)
  function computeCropRect(imgW, imgH, camX, camY, zoom) {
    const z = Math.max(1.2, zoom || 2.5);
    const targetAspect = GRID_COLS / SUB_ROWS; // 80/72 (~1.111)
    let sw = imgW / z;
    let sh = sw / targetAspect;
    if (sh > imgH) {
      sh = imgH;
      sw = sh * targetAspect;
    }
    let sx = camX * imgW - sw * 0.5;
    let sy = camY * imgH - sh * 0.5;
    sx = Math.max(0, Math.min(imgW - sw, sx));
    sy = Math.max(0, Math.min(imgH - sh, sy));
    return { sx, sy, sw, sh };
  }

  // Convert cropped map window into crisp quantized half-block RGB pixels (80x72)
  function sampleHalfBlockPixels(crop) {
    ensureSampler();
    sampleCtx.imageSmoothingEnabled = true;
    sampleCtx.imageSmoothingQuality = "high";
    sampleCtx.fillStyle = "#060910";
    sampleCtx.fillRect(0, 0, GRID_COLS, SUB_ROWS);
    sampleCtx.drawImage(imgObj, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, GRID_COLS, SUB_ROWS);

    const imgData = sampleCtx.getImageData(0, 0, GRID_COLS, SUB_ROWS);
    const d = imgData.data;
    const out = new Uint8ClampedArray(GRID_COLS * SUB_ROWS * 3);

    for (let i = 0, j = 0; i < d.length; i += 4, j += 3) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      if (luma < 36 && sat < 24) {
        // Crush noisy charcoal background to crisp cyber-void
        r = 6; g = 10; b = 18;
      } else if (sat > 38) {
        // Vivid yellow Ringroad highways & colored NCART transit lines: punch up cleanly
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, Math.round(avg + (r - avg) * 1.32 + 12)));
        g = Math.min(255, Math.max(0, Math.round(avg + (g - avg) * 1.32 + 10)));
        b = Math.min(255, Math.max(0, Math.round(avg + (b - avg) * 1.28 + 6)));
      } else {
        // Streets, buildings & shoreline: crisp tactical cool-slate contrast
        const boosted = Math.min(235, Math.max(14, Math.round((luma - 30) * 1.48 + 20)));
        r = Math.round(boosted * 0.72);
        g = Math.round(boosted * 0.90);
        b = Math.min(255, Math.round(boosted * 1.08));
      }

      // Gentle 24-step quantization gives authentic ASCII Studio half-block palette crispness
      out[j]     = (r > 18) ? Math.min(255, Math.round(r / 16) * 16) : r;
      out[j + 1] = (g > 18) ? Math.min(255, Math.round(g / 16) * 16) : g;
      out[j + 2] = (b > 18) ? Math.min(255, Math.round(b / 16) * 16) : b;
    }
    return out;
  }

  function drawLoadingPlaceholder(ctx, W, H, ts) {
    ctx.fillStyle = "#060910";
    ctx.fillRect(0, 0, W, H);
    const step = 16;
    ctx.strokeStyle = "rgba(0, 240, 255, 0.14)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    const pulse = 0.5 + 0.5 * Math.sin(ts * 0.006);
    ctx.font = '900 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0, 240, 255, " + (0.45 + 0.55 * pulse).toFixed(2) + ")";
    ctx.fillText("SYNCING NIGHT CITY SATELLITE FEED...", W * 0.5, H * 0.5);
  }

  function draw(canvasId, st, now) {
    const canvas = (typeof canvasId === "string") ? document.getElementById(canvasId) : canvasId;
    if (!canvas || !st) return;
    ensureImageLoaded();

    const ts = now || performance.now();
    const parent = canvas.parentElement;
    const availW = Math.max(240, (parent ? parent.clientWidth : 420) - 2);
    const cellW = Math.max(3, Math.floor(availW / GRID_COLS));
    const subH = Math.max(2, Math.floor(cellW * 0.68)); // compact 80x36 tactical viewport
    const cellH = subH * 2;
    const W = GRID_COLS * cellW;
    const H = GRID_ROWS * cellH;

    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!imgReady || !imgObj) {
      drawLoadingPlaceholder(ctx, W, H, ts);
      return;
    }

    const loc = window.NCS_MAP_LOCATIONS;
    const selIdx = (typeof st.selectedBoardIdx === "number" && st.options && st.options[st.selectedBoardIdx])
      ? st.selectedBoardIdx
      : null;
    const selOpt = selIdx != null ? st.options[selIdx] : null;

    // Auto-sync camera target if selection changed externally (e.g. reroll / load save)
    if (selOpt) {
      const k = (selOpt.quest.id || selOpt.quest.name || "") + ":" + (selOpt.kind || "");
      if (k !== activeQuestKey) {
        focusQuest(selOpt.quest, selOpt.kind);
      }
    } else if (activeQuestKey !== "" || !animStart && !cacheKey) {
      resetToDistrict(st.district || "Watson", st.act || 1);
    }

    const cam = getCurrentCamera(ts);
    const crop = computeCropRect(imgObj.naturalWidth || imgObj.width, imgObj.naturalHeight || imgObj.height, cam.x, cam.y, cam.zoom);

    const kNow = cam.settled
      ? (Math.round(crop.sx) + ":" + Math.round(crop.sy) + ":" + Math.round(crop.sw) + ":" + Math.round(crop.sh))
      : "";
    let rgb = null;
    if (cam.settled && kNow === cacheKey && cacheRgb) {
      rgb = cacheRgb;
    } else {
      rgb = sampleHalfBlockPixels(crop);
      if (cam.settled) {
        cacheKey = kNow;
        cacheRgb = rgb;
      }
    }

    // 1. Render crisp 80x36 half-block cells (top subpixel + bottom subpixel per cell)
    for (let r = 0; r < GRID_ROWS; r++) {
      const yTop = r * cellH;
      const yBot = yTop + subH;
      const rowTopIdx = (r * 2) * GRID_COLS;
      const rowBotIdx = (r * 2 + 1) * GRID_COLS;
      for (let c = 0; c < GRID_COLS; c++) {
        const x = c * cellW;
        const iTop = (rowTopIdx + c) * 3;
        const iBot = (rowBotIdx + c) * 3;
        const r1 = rgb[iTop], g1 = rgb[iTop + 1], b1 = rgb[iTop + 2];
        const r2 = rgb[iBot], g2 = rgb[iBot + 1], b2 = rgb[iBot + 2];

        if (r1 === r2 && g1 === g2 && b1 === b2) {
          ctx.fillStyle = "rgb(" + r1 + "," + g1 + "," + b1 + ")";
          ctx.fillRect(x, yTop, cellW, cellH);
        } else {
          ctx.fillStyle = "rgb(" + r1 + "," + g1 + "," + b1 + ")";
          ctx.fillRect(x, yTop, cellW, subH);
          ctx.fillStyle = "rgb(" + r2 + "," + g2 + "," + b2 + ")";
          ctx.fillRect(x, yBot, cellW, subH);
        }
      }
    }

    // 2. Subtle tactical scanline + vignette edge frame
    ctx.fillStyle = "rgba(0, 240, 255, 0.05)";
    const sweepY = Math.floor(((ts * 0.04) % GRID_ROWS)) * cellH;
    ctx.fillRect(0, sweepY, W, cellH);

    const imgW = imgObj.naturalWidth || imgObj.width;
    const imgH = imgObj.naturalHeight || imgObj.height;

    function normToCanvas(nx, ny) {
      const px = nx * imgW;
      const py = ny * imgH;
      const cx = ((px - crop.sx) / crop.sw) * W;
      const cy = ((py - crop.sy) / crop.sh) * H;
      return { cx, cy };
    }

    // 2b. Live Night City Heat Fog (pulsing red ASCII ░▒ hazard hatching over hot sector)
    const heatLvl = Math.max(0, Math.min(5, st.heat || 0));
    if (heatLvl >= 1 && loc) {
      const hotDist = loc.resolveDistrict(st.hotDistrict || st.district || "Watson", st.act || 1);
      const hPt = normToCanvas(hotDist.x, hotDist.y);
      const rad = 34 + heatLvl * 14;
      const pulseH = 0.14 + 0.08 * Math.sin(ts * 0.005);
      ctx.save();
      ctx.fillStyle = "rgba(255, 0, 85, " + (pulseH + heatLvl * 0.025).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(hPt.cx, hPt.cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 0, 85, 0.55)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '800 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "rgba(255, 46, 109, 0.65)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const hatch = (Math.floor(ts / 320) % 2 === 0) ? "░▒ BOUNTY SURGE ▒░" : "▒░ HEAT ★" + heatLvl + " ░▒";
      if (hPt.cy - rad * 0.55 > 18 && hPt.cy - rad * 0.55 < H - 22) {
        ctx.fillText(hatch, Math.max(58, Math.min(W - 58, hPt.cx)), hPt.cy - rad * 0.55);
      }
      ctx.restore();
    }

    const GM = window.GigMutators;

    // 3. Draw distinct ASCII pin archetypes for unselected board gigs in viewport
    if (loc && Array.isArray(st.options)) {
      st.options.forEach((opt, idx) => {
        if (idx === selIdx || !opt || !opt.quest) return;
        const p = loc.resolveQuest(opt.quest);
        const pt = normToCanvas(p.x, p.y);
        if (pt.cx < 8 || pt.cx > W - 8 || pt.cy < 8 || pt.cy > H - 20) return;
        const arch = GM ? GM.classifyQuestPin(opt.quest, opt.kind) : { glyph: opt.kind === "MAIN" ? "◈" : "◆", color: opt.kind === "MAIN" ? "#fcee0a" : "#00f0ff" };
        ctx.save();
        ctx.fillStyle = "rgba(5, 6, 11, 0.85)";
        ctx.fillRect(Math.round(pt.cx) - 7, Math.round(pt.cy) - 7, 14, 14);
        ctx.strokeStyle = arch.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(pt.cx) - 7, Math.round(pt.cy) - 7, 14, 14);
        ctx.font = '900 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = arch.color;
        ctx.fillText(arch.glyph, Math.round(pt.cx), Math.round(pt.cy) + 0.5);
        ctx.restore();
      });
    }

    // 4. Selected Gig: Animated GPS Route Trace (····►) + Archetype Radar Signature + Pin
    if (selOpt && loc) {
      const pin = loc.resolveQuest(selOpt.quest);
      const pt = normToCanvas(pin.x, pin.y);
      const bx = Math.round(Math.max(14, Math.min(W - 14, pt.cx)));
      const by = Math.round(Math.max(18, Math.min(H - 24, pt.cy)));
      const arch = GM ? GM.classifyQuestPin(selOpt.quest, selOpt.kind) : { id: "MAIN", glyph: "◈", color: "#fcee0a", radarStyle: "rings", tag: "MAIN" };
      const primaryCol = arch.color;
      const blinkOn = (Math.floor(ts / 240) % 2) === 0;
      const ringFrac = (ts % 1100) / 1100;

      ctx.save();

      // 4a. Animated dotted GPS route trace from previous sector/hub to target pin
      const origDist = loc.resolveDistrict(st.lastDistrict || st.district || "Watson", st.act || 1);
      const oPt = normToCanvas(origDist.x, origDist.y);
      let ox = oPt.cx, oy = oPt.cy;
      const distPx = Math.hypot(bx - ox, by - oy);
      if (distPx < 24) { ox = 16; oy = H - 24; }
      ctx.strokeStyle = primaryCol;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -(ts * 0.028);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4b. Archetype-specific Radar Signature
      let jitterX = 0, jitterY = 0;
      if (arch.radarStyle === "glitch") {
        if ((Math.floor(ts / 110) % 4) === 0) {
          jitterX = ((Math.floor(ts) % 5) - 2);
          jitterY = (((Math.floor(ts / 7)) % 5) - 2);
        }
        ctx.strokeStyle = "#ff0055";
        ctx.globalAlpha = (1 - ringFrac) * 0.9;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 8 - ringFrac * 18, by - 8 - ringFrac * 18, 16 + ringFrac * 36, 16 + ringFrac * 36);
        ctx.font = '900 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = "#ff0055";
        ctx.globalAlpha = 0.85;
        ctx.fillText(blinkOn ? "░▒▓" : "▓░▒", bx + 14, by - 12);
      } else if (arch.radarStyle === "strobe") {
        const strobeCol = blinkOn ? "#ff0055" : "#00f0ff";
        ctx.strokeStyle = strobeCol;
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 15, by - 15, 30, 30);
        ctx.globalAlpha = (1 - ringFrac) * 0.7;
        ctx.beginPath();
        ctx.arc(bx, by, 7 + ringFrac * 22, 0, Math.PI * 2);
        ctx.stroke();
      } else if (arch.radarStyle === "matrix") {
        ctx.font = '900 8px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = "#b829ff";
        const ticks = ["0", "1", "▒", "⚡"];
        for (let k = -1; k <= 1; k++) {
          const dropY = ((ts * 0.04 + (k + 2) * 11) % 28) - 14;
          ctx.globalAlpha = 0.78;
          ctx.fillText(ticks[(Math.floor(ts / 140) + k + 4) % ticks.length], bx + k * 14, by + dropY);
        }
        ctx.strokeStyle = primaryCol;
        ctx.globalAlpha = (1 - ringFrac) * 0.85;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 6 + ringFrac * 22, 0, Math.PI * 2);
        ctx.stroke();
      } else if (arch.radarStyle === "trail") {
        ctx.font = '900 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = "#ffaa00";
        ctx.globalAlpha = 0.85;
        ctx.fillText(blinkOn ? "» » »" : " » » ", bx - 22, by);
        ctx.strokeStyle = "#ffaa00";
        ctx.globalAlpha = (1 - ringFrac) * 0.8;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 6 + ringFrac * 20, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = primaryCol;
        ctx.globalAlpha = (1 - ringFrac) * 0.85;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 6 + ringFrac * 24, 0, Math.PI * 2);
        ctx.stroke();
        if (arch.radarStyle === "rings") {
          const r2 = ((ts + 550) % 1100) / 1100;
          ctx.globalAlpha = (1 - r2) * 0.6;
          ctx.beginPath();
          ctx.arc(bx, by, 6 + r2 * 24, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 0.78;
      ctx.strokeStyle = primaryCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx - 15, by); ctx.lineTo(bx - 9, by);
      ctx.moveTo(bx + 9, by);  ctx.lineTo(bx + 15, by);
      ctx.moveTo(bx, by - 15); ctx.lineTo(bx, by - 9);
      ctx.moveTo(bx, by + 9);  ctx.lineTo(bx, by + 15);
      ctx.stroke();

      const px = bx + jitterX;
      const py = by + jitterY;
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#05060b";
      ctx.fillRect(px - 8, py - 8, 16, 16);
      ctx.strokeStyle = blinkOn ? "#ffffff" : primaryCol;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 8, py - 8, 16, 16);
      ctx.font = '900 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = blinkOn ? primaryCol : "#ffffff";
      ctx.fillText(arch.glyph, px, py + 0.5);
      ctx.restore();

      const fixer = (loc && typeof loc.getFixer === "function") ? loc.getFixer(selOpt.quest.district || st.district) : null;
      const topTag = "[" + arch.glyph + " " + arch.tag + "]" + (fixer ? (" • " + fixer.name) : "");
      ctx.fillStyle = "rgba(5, 8, 16, 0.82)";
      ctx.fillRect(3, 3, Math.min(W - 104, topTag.length * 5.6 + 10), 13);
      ctx.font = '900 8px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = primaryCol;
      ctx.fillText(topTag, 7, 10);

      const mutStr = (Array.isArray(selOpt.mutators) && selOpt.mutators.length)
        ? (" // " + selOpt.mutators.map(m => "[" + m.tag + "]").join(" "))
        : "";
      const tag = "GPS LOCK // " + String(pin.landmark || selOpt.quest.location || selOpt.quest.name).toUpperCase() + mutStr;
      ctx.fillStyle = "rgba(5, 8, 16, 0.86)";
      ctx.fillRect(0, H - 17, W, 17);
      ctx.fillStyle = primaryCol;
      ctx.fillRect(0, H - 17, W, 1);
      ctx.font = '900 8.5px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = primaryCol;
      ctx.fillText(tag.slice(0, 62), 6, H - 8);
    } else {
      const d = loc ? loc.resolveDistrict(st.district || "Watson", st.act || 1) : { label: "WATSON SECTOR" };
      const pulse = 0.65 + 0.35 * Math.sin(ts * 0.005);
      ctx.fillStyle = "rgba(5, 8, 16, 0.82)";
      ctx.fillRect(0, H - 17, W, 17);
      ctx.fillStyle = "rgba(0, 240, 255, 0.5)";
      ctx.fillRect(0, H - 17, W, 1);
      ctx.font = '900 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(0, 240, 255, " + pulse.toFixed(2) + ")";
      ctx.fillText("[ " + d.label + " — TAP A CONTRACT ABOVE TO LOCK TARGET ]", W * 0.5, H - 8);
    }

    // Top-right mini zoom readout pill
    ctx.fillStyle = "rgba(5, 8, 16, 0.78)";
    ctx.fillRect(W - 96, 3, 93, 13);
    ctx.font = '800 8px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = selOpt ? "#00ff9d" : "#7890b3";
    ctx.fillText("ZOOM " + cam.zoom.toFixed(1) + "x • ASCII", W - 6, 10);
  }

  return {
    preload: ensureImageLoaded,
    focusQuest,
    resetToDistrict,
    draw
  };
})();
