// ============================================================================
// NIGHT CITY SLAY // 30-FRAME LOOP ENDING ANIMATION PLAYER (src/ending_anim_player.js)
// Streams & pre-rasterizes 80x86 half-block GIF-extracted JSON frames from
// assets/endings/ onto offscreen canvases for smooth playback with:
//   - Cinematic 5 fps frame pacing across all 10 sequences
//   - Intro-then-subloop playback (Claire & Johnny play f01-f20 once, then
//     cycle f21-f30 cleanly)
//   - Heavy loop-seam glitch mask on the last 4 frames (f27-f30) + wrap-around
//     burst to hide loop restarts on every ending animation
//   - Smooth 1.65s glitch-crossfade from Phase 1 -> Phase 2 once typing finishes
//   - Quiet Exit (The Fool): Blackwall background + 7-card choreographed Tarot
//     shuffle using assets/tarot/tarot_card_a_back_tarot_relic_card_art_36x18.json
// ============================================================================
window.EndingAnimPlayer = (function () {
  const FRAME_W = 400;
  const FRAME_H = 688; // Exact 80x86 half-block splash ratio (5px per col, 8px per row)
  const DEFAULT_FPS = 5;
  const FADE_MS = 1650;

  const seqCache = {};    // key -> { frames: [HTMLCanvasElement|null], loaded: 0, total: 30, loading: false }
  const spriteCache = {}; // assetPath -> { canvas: HTMLCanvasElement|null, loading: false }

  const active = {
    endingId: null,
    endDef: null,
    phase: "phase1", // "phase1" | "fading" | "phase2"
    fadeStartMs: 0,
    phase1StartMs: 0,
    phase2StartMs: 0
  };

  function hash2(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
  }

  function easeInOutCubic(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function seqKey(spec) {
    return spec ? (spec.dir + "/" + spec.prefix) : "";
  }

  function rasterizeGridToCanvas(grid, w, h) {
    if (!grid) return null;
    const norm = Array.isArray(grid)
      ? { cols: (grid[0] && grid[0].length) || 80, rows: grid.length, cells: grid }
      : grid;
    const cells = norm.cells;
    if (!Array.isArray(cells) || !cells.length) return null;

    const rows = cells.length;
    const cols = norm.cols || (Array.isArray(cells[0]) ? cells[0].length : 80);
    const off = document.createElement("canvas");
    off.width = w || FRAME_W;
    off.height = h || FRAME_H;
    const ctx = off.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, off.width, off.height);

    const cellW = off.width / Math.max(1, cols);
    const cellH = off.height / Math.max(1, rows);
    const halfH = cellH * 0.5;
    const ceilW = Math.ceil(cellW);
    const ceilH = Math.ceil(cellH);
    const ceilHalf = Math.ceil(halfH);

    let fontReady = false;
    for (let r = 0; r < rows; r++) {
      const rowArr = cells[r];
      if (!Array.isArray(rowArr)) continue;
      const y = r * cellH;
      for (let c = 0; c < cols; c++) {
        const cell = rowArr[c];
        if (!cell) continue;
        const x = c * cellW;
        const ch = cell.ch || " ";
        const fg = cell.fg || null;
        const bg = cell.bg || null;

        if (ch === "▀") {
          if (fg && fg !== "transparent") { ctx.fillStyle = fg; ctx.fillRect(x, y, ceilW, ceilHalf); }
          if (bg && bg !== "transparent") { ctx.fillStyle = bg; ctx.fillRect(x, y + halfH, ceilW, ceilHalf); }
        } else if (ch === "▄") {
          if (bg && bg !== "transparent") { ctx.fillStyle = bg; ctx.fillRect(x, y, ceilW, ceilHalf); }
          if (fg && fg !== "transparent") { ctx.fillStyle = fg; ctx.fillRect(x, y + halfH, ceilW, ceilHalf); }
        } else if (ch === "█") {
          if (fg && fg !== "transparent") { ctx.fillStyle = fg; ctx.fillRect(x, y, ceilW, ceilH); }
        } else if (ch === " ") {
          if (bg && bg !== "transparent") { ctx.fillStyle = bg; ctx.fillRect(x, y, ceilW, ceilH); }
        } else {
          if (bg && bg !== "transparent") { ctx.fillStyle = bg; ctx.fillRect(x, y, ceilW, ceilH); }
          if (fg && fg !== "transparent") {
            if (!fontReady) {
              ctx.font = "bold " + Math.max(7, Math.round(cellH * 0.92)) + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
              ctx.textBaseline = "top";
              ctx.textAlign = "left";
              fontReady = true;
            }
            ctx.fillStyle = fg;
            ctx.fillText(ch, x, y);
          }
        }
      }
    }
    return off;
  }

  async function fetchAndRasterFrame(assetPath, targetW, targetH) {
    if (!assetPath) return null;
    try {
      let raw = null;
      if (window.RenderAssets && typeof window.RenderAssets.fetchAsset === "function") {
        raw = await window.RenderAssets.fetchAsset(assetPath);
      } else {
        const enc = assetPath.split("/").map(encodeURIComponent).join("/");
        const res = await fetch("./assets/" + enc);
        if (res.ok) raw = await res.text();
      }
      if (!raw) return null;

      let grid = null;
      if (window.SpriteCanvas && typeof window.SpriteCanvas.parseHtmlToGrid === "function") {
        grid = window.SpriteCanvas.parseHtmlToGrid(raw, "");
      } else {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.cells)) grid = parsed;
        else if (parsed && Array.isArray(parsed.grid)) grid = { cols: parsed.cols || 80, rows: parsed.rows || 86, cells: parsed.grid };
      }
      return rasterizeGridToCanvas(grid, targetW, targetH);
    } catch (_) {
      return null;
    }
  }

  function preloadSequence(spec) {
    if (!spec || !window.NCS_ENDINGS) return null;
    const key = seqKey(spec);
    if (!key) return null;
    if (seqCache[key]) return seqCache[key];

    const paths = window.NCS_ENDINGS.buildFramePaths(spec);
    const entry = {
      key: key,
      paths: paths,
      frames: new Array(paths.length).fill(null),
      loaded: 0,
      total: paths.length,
      loading: true
    };
    seqCache[key] = entry;

    const concurrency = 6;
    let cursor = 0;

    async function worker() {
      while (cursor < paths.length) {
        const idx = cursor++;
        const cv = await fetchAndRasterFrame(paths[idx], FRAME_W, FRAME_H);
        if (cv) {
          entry.frames[idx] = cv;
          entry.loaded++;
        }
      }
    }

    Promise.all(Array.from({ length: Math.min(concurrency, paths.length) }, worker)).then(() => {
      entry.loading = false;
    });
    return entry;
  }

  function preloadSingleSprite(assetPath, w, h) {
    if (!assetPath) return null;
    if (spriteCache[assetPath]) return spriteCache[assetPath];
    const entry = { canvas: null, loading: true };
    spriteCache[assetPath] = entry;
    fetchAndRasterFrame(assetPath, w || 144, h || 198).then(cv => {
      entry.canvas = cv;
      entry.loading = false;
    });
    return entry;
  }

  function startEnding(endDef) {
    if (!endDef) return;
    const now = performance.now();
    active.endingId = endDef.id;
    active.endDef = endDef;
    active.phase = "phase1";
    active.fadeStartMs = 0;
    active.phase1StartMs = now;
    active.phase2StartMs = now;

    if (endDef.phase1Seq) preloadSequence(endDef.phase1Seq);
    if (endDef.phase2Seq) preloadSequence(endDef.phase2Seq);
    if (endDef.tarotBackAsset) preloadSingleSprite(endDef.tarotBackAsset, 144, 198);
  }

  function preloadMenuBackground() {
    preloadSequence({ dir: "endings/blackwall", prefix: "blackwall", count: 30, fps: DEFAULT_FPS });
  }

  function beginFadeToPhase2(nowMs) {
    if (active.phase === "phase2" || active.phase === "fading") return;
    const t = nowMs || performance.now();
    active.phase = "fading";
    active.fadeStartMs = t;
    active.phase2StartMs = t;
  }

  function jumpToPhase2() {
    const t = performance.now();
    active.phase = "phase2";
    active.phase2StartMs = t;
  }

  function reset() {
    active.endingId = null;
    active.endDef = null;
    active.phase = "phase1";
    active.fadeStartMs = 0;
    active.phase1StartMs = 0;
    active.phase2StartMs = 0;
  }

  function getStatus() {
    const p1 = active.endDef && active.endDef.phase1Seq ? seqCache[seqKey(active.endDef.phase1Seq)] : null;
    const p2 = active.endDef && active.endDef.phase2Seq ? seqCache[seqKey(active.endDef.phase2Seq)] : null;
    return {
      phase: active.phase,
      fps: DEFAULT_FPS,
      p1Loaded: p1 ? p1.loaded : 0,
      p1Total: p1 ? p1.total : 0,
      p2Loaded: p2 ? p2.loaded : 0,
      p2Total: p2 ? p2.total : 0
    };
  }

  // Computes active frame canvas + heavy seam-mask glitch envelope on the last 4 frames of every loop
  function resolveSequenceFrame(spec, startMs, nowMs) {
    if (!spec) return { canvas: null, idx: 0, seamGlitch: 0 };
    const entry = seqCache[seqKey(spec)];
    if (!entry || entry.loaded === 0) return { canvas: null, idx: 0, seamGlitch: 0 };

    const fps = spec.fps || DEFAULT_FPS;
    const total = entry.total || 30;
    const loopStart = (typeof spec.loopStartFrame === "number" && spec.loopStartFrame > 0 && spec.loopStartFrame < total)
      ? spec.loopStartFrame
      : 0;
    const elapsedFrames = Math.max(0, Math.floor(((nowMs - startMs) * fps) / 1000));

    let idx = 0;
    let loopCount = 0;
    if (loopStart > 0) {
      if (elapsedFrames < total) {
        idx = elapsedFrames;
        loopCount = 0;
      } else {
        const subLen = Math.max(1, total - loopStart);
        const past = elapsedFrames - total;
        idx = loopStart + (past % subLen);
        loopCount = 1 + Math.floor(past / subLen);
      }
    } else {
      idx = elapsedFrames % total;
      loopCount = Math.floor(elapsedFrames / total);
    }

    // Heavy glitch envelope across the final 4 frames (f27..f30) + wrap-in snap to hide loop seam
    let seamGlitch = 0;
    const distFromEnd = (total - 1) - idx;
    if (distFromEnd === 0) seamGlitch = 1.00;      // f30 peak tear
    else if (distFromEnd === 1) seamGlitch = 0.84; // f29 heavy glitch
    else if (distFromEnd === 2) seamGlitch = 0.56; // f28 ramp up
    else if (distFromEnd === 3) seamGlitch = 0.30; // f27 warning glitch
    else if (loopCount > 0 && idx === loopStart) seamGlitch = 0.58;     // wrap-around mask
    else if (loopCount > 0 && idx === loopStart + 1) seamGlitch = 0.24; // quick settle

    let cv = entry.frames[idx];
    if (!cv) {
      for (let d = 1; d < total; d++) {
        const b = (idx - d + total) % total;
        if (entry.frames[b]) { cv = entry.frames[b]; break; }
        const f = (idx + d) % total;
        if (entry.frames[f]) { cv = entry.frames[f]; break; }
      }
    }
    return { canvas: cv, idx: idx, seamGlitch: seamGlitch };
  }

  // --------------------------------------------------------------------------
  // QUIET EXIT / THE FOOL: STEPPED-UP 7-CARD CHOREOGRAPHED TAROT SHUFFLE
  // Uses assets/tarot/tarot_card_a_back_tarot_relic_card_art_36x18.json
  // 4-Stage Loop (4.8s): Fan & Split -> Riffle Interleave Cascade ->
  // 3D Orbital Cut Vortex -> Tight Stack Slam & Levitating Hero Card
  // --------------------------------------------------------------------------
  function drawFoolTarotShuffle(ctx, W, H, tSec, alpha, endDef) {
    if (alpha <= 0.01) return;
    const spEntry = endDef && endDef.tarotBackAsset ? spriteCache[endDef.tarotBackAsset] : null;
    const cardImg = spEntry ? spEntry.canvas : null;

    const CARD_COUNT = 7;
    const cardW = Math.round(W * 0.28);
    const cardH = Math.round(cardW * 1.40);
    const cx = W * 0.5;
    const cy = H * 0.35;

    const cycleDur = 4.8;
    const cycT = (tSec % cycleDur) / cycleDur; // 0..1

    // Subtle arcane energy ring behind the shuffling deck
    ctx.save();
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, W * 0.36, cardH * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#fcee0a";
    ctx.globalAlpha = alpha * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, W * 0.24 + Math.sin(tSec * 3.2) * 8, cardH * 0.40, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const cards = [];
    for (let i = 0; i < CARD_COUNT; i++) {
      const side = (i % 2 === 0) ? -1 : 1; // Left stack (0,2,4,6) vs Right stack (1,3,5)
      const stackPos = Math.floor(i / 2);  // 0..3
      const normIdx = (i - (CARD_COUNT - 1) / 2) / ((CARD_COUNT - 1) / 2); // -1..+1

      let ox = 0, oy = 0, rot = 0, scale = 0.94, z = i, glow = false, trail = 0;

      if (cycT < 0.24) {
        // STAGE 1: Fan & Split into Left/Right hands with graceful arc
        const p = easeInOutCubic(cycT / 0.24);
        ox = side * (W * 0.24 + stackPos * 10) * p + normIdx * 10 * p;
        oy = (-stackPos * 7 + Math.abs(normIdx) * 14) * p;
        rot = (side * 0.22 + normIdx * 0.08) * p;
        scale = 0.90 + stackPos * 0.025;
        z = i;
        trail = p * 0.5;
      } else if (cycT < 0.58) {
        // STAGE 2: Staggered Riffle / Interleave Cascade snapping cards center one by one
        const pStage = (cycT - 0.24) / 0.34;
        const delay = i * 0.085;
        const cp = easeInOutCubic((pStage - delay) / 0.46);
        const startX = side * (W * 0.24 + stackPos * 10) + normIdx * 10;
        const startY = -stackPos * 7 + Math.abs(normIdx) * 14;
        const arcLift = Math.sin(cp * Math.PI) * (-42 - stackPos * 6);
        const targetX = (i - 3) * 3.5;
        const targetY = -i * 2.5;
        ox = startX * (1 - cp) + targetX * cp;
        oy = startY * (1 - cp) + targetY * cp + arcLift;
        rot = (side * 0.22 + normIdx * 0.08) * (1 - cp) + Math.sin(cp * Math.PI) * side * 0.14;
        scale = 0.92 + Math.sin(cp * Math.PI) * 0.12;
        z = cp > 0.15 ? (20 + i) : i;
        glow = cp > 0.2 && cp < 0.85;
        trail = Math.sin(cp * Math.PI);
      } else if (cycT < 0.84) {
        // STAGE 3: 3D Orbital Cut Vortex — 7 cards wheeling in an illuminated ring
        const pStage = (cycT - 0.58) / 0.26;
        const env = Math.sin(pStage * Math.PI);
        const angle = (i / CARD_COUNT) * Math.PI * 2 + pStage * Math.PI * 2.25;
        const rx = W * 0.31 * env;
        const ry = cardH * 0.30 * env;
        ox = Math.cos(angle) * rx;
        oy = Math.sin(angle) * ry;
        const depth = (Math.sin(angle) + 1) * 0.5; // 0 (back) .. 1 (front)
        rot = Math.cos(angle) * 0.24 * env;
        scale = 0.78 + depth * 0.30;
        z = Math.round(depth * 100) + i;
        glow = depth > 0.78;
        trail = env * 0.75;
      } else {
        // STAGE 4: Crisp Stack Slam + Levitating Top Card Reveal Pulse
        const pStage = (cycT - 0.84) / 0.16;
        const settle = easeInOutCubic(Math.min(1, pStage * 1.6));
        const isHero = (i === CARD_COUNT - 1);
        ox = (i - 3) * 2.2 * (1 - settle * 0.5);
        oy = -i * 2.2 - (isHero ? Math.sin(pStage * Math.PI) * 26 : 0);
        rot = isHero ? Math.sin(pStage * Math.PI * 2) * 0.05 : 0;
        scale = isHero ? (1.02 + Math.sin(pStage * Math.PI) * 0.10) : (0.92 + i * 0.01);
        z = isHero ? 200 : i;
        glow = isHero;
        trail = isHero ? 0.6 : 0;
      }

      cards.push({ i, ox, oy, rot, scale, z, glow, trail });
    }

    // Painter's algorithm: sort back-to-front by z
    cards.sort((a, b) => a.z - b.z);

    ctx.save();
    cards.forEach(c => {
      const hw = cardW * 0.5;
      const hh = cardH * 0.5;

      // Motion ghost echo when riffle/orbiting fast
      if (c.trail > 0.25) {
        ctx.save();
        ctx.globalAlpha = alpha * c.trail * 0.24;
        ctx.translate(cx + c.ox * 0.86, cy + c.oy * 0.86);
        ctx.rotate(c.rot * 0.9);
        ctx.scale(c.scale * 0.98, c.scale * 0.98);
        ctx.strokeStyle = (c.i % 2 === 0) ? "#00f0ff" : "#ff0055";
        ctx.lineWidth = 2;
        ctx.strokeRect(-hw, -hh, cardW, cardH);
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = alpha * (c.glow ? 0.98 : 0.88);
      ctx.translate(cx + c.ox, cy + c.oy);
      ctx.rotate(c.rot);
      ctx.scale(c.scale, c.scale);

      // Neon aura behind highlighted / front card
      ctx.fillStyle = c.glow ? "rgba(0, 240, 255, 0.28)" : "rgba(252, 238, 10, 0.10)";
      ctx.fillRect(-hw - 3, -hh - 3, cardW + 6, cardH + 6);

      if (cardImg) {
        ctx.drawImage(cardImg, -hw, -hh, cardW, cardH);
      } else {
        ctx.fillStyle = "#0b1020";
        ctx.fillRect(-hw, -hh, cardW, cardH);
        ctx.strokeStyle = "#fcee0a";
        ctx.lineWidth = 2;
        ctx.strokeRect(-hw + 3, -hh + 3, cardW - 6, cardH - 6);
        ctx.fillStyle = "#00f0ff";
        ctx.font = '900 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("░▒ TAROT ▒░", 0, 0);
      }

      ctx.strokeStyle = c.glow ? "#00f0ff" : "rgba(252, 238, 10, 0.72)";
      ctx.lineWidth = c.glow ? 2 : 1;
      ctx.strokeRect(-hw, -hh, cardW, cardH);
      ctx.restore();
    });

    // Riffle spark ticks at center during Stage 2 cascade
    if (cycT >= 0.24 && cycT <= 0.62) {
      const f = Math.floor(tSec * 16);
      ctx.font = '900 12px ui-monospace, "Cascadia Mono", Consolas, monospace';
      for (let s = 0; s < 6; s++) {
        const sx = cx + ((hash2(s, f, 31) / 1000) * 2 - 1) * (W * 0.30);
        const sy = cy + ((hash2(s, f, 73) / 1000) * 2 - 1) * (cardH * 0.45);
        ctx.fillStyle = (s % 2 === 0) ? "#fcee0a" : "#00f0ff";
        ctx.globalAlpha = alpha * 0.75;
        ctx.fillText(s % 2 === 0 ? "✦" : "◈", sx, sy);
      }
    }
    ctx.restore();
  }

  // Universal Cyberpunk Glitch FX layered on ALL ending animations.
  // Ramps heavily during Phase 1 -> Phase 2 fade AND on the final 4 frames (f27..f30)
  // of every loop cycle to mask loop jumps seamlessly!
  function applyEndingGlitch(canvas, nowMs, endDef, boostRaw) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const lvl = (endDef && endDef.glitchIntensity) || 2;
    const boost = Math.max(0, Math.min(1, boostRaw || 0));
    const frame = Math.floor(nowMs / (boost > 0.25 ? 42 : 95));

    const cycle = (nowMs * (0.0022 + lvl * 0.0007)) % 1;
    const duty = Math.min(0.98, 0.24 + lvl * 0.14 + boost * 0.74);
    const inBurst = cycle < duty || boost > 0.28;

    const accent1 = (endDef && endDef.accent) || "#00f0ff";
    const accent2 = (endDef && endDef.accent2) || "#ff0055";
    const accent3 = (endDef && endDef.accent3) || "#fcee0a";

    ctx.save();

    // 1. Horizontal slice tears + chromatic RGB ribbons (heavy on loop seam / crossfade)
    if (inBurst) {
      const tearCount = Math.round(2 + lvl * 1.4 + boost * 13);
      const maxShift = Math.round(6 + lvl * 4 + boost * 36);
      for (let i = 0; i < tearCount; i++) {
        const h1 = hash2(i + 17, frame, lvl * 29);
        const h2 = hash2(i + 43, frame, lvl * 61);
        const sy = Math.floor((h1 / 1000) * Math.max(1, H - 22));
        const sh = Math.max(4, Math.min(36, 5 + (h2 % (10 + Math.round(boost * 24)))));
        const dx = Math.round(((h2 / 1000) * 2 - 1) * maxShift);
        if (dx !== 0) {
          try { ctx.drawImage(canvas, 0, sy, W, sh, dx, sy, W, sh); } catch (_) {}
        }
        ctx.fillStyle = (i % 3 === 0) ? accent2 : (i % 3 === 1 ? accent1 : accent3);
        ctx.globalAlpha = 0.09 + boost * 0.24;
        ctx.fillRect(0, sy, W, Math.max(2, Math.floor(sh * 0.42)));
      }
      ctx.globalAlpha = 1;
    }

    // 2. Heavy seam-mask corruption blocks when near loop end (f27..f30) or crossfade peak
    if (boost >= 0.45) {
      const blkCount = Math.round(4 + boost * 16);
      for (let b = 0; b < blkCount; b++) {
        const bx = Math.floor((hash2(b + 5, frame, 113) / 1000) * (W - 40));
        const by = Math.floor((hash2(b + 19, frame, 199) / 1000) * (H - 18));
        const bw = 24 + (hash2(b, frame, 233) % 90);
        const bh = 6 + (hash2(b, frame, 257) % 18);
        ctx.fillStyle = (b % 3 === 0) ? "#04060c" : (b % 3 === 1 ? accent2 : accent1);
        ctx.globalAlpha = 0.22 + boost * 0.34;
        ctx.fillRect(bx, by, bw, bh);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Rolling CRT / Blackwall interference bar
    const barY = Math.floor(((nowMs * (0.095 + lvl * 0.025 + boost * 0.22)) % (H + 44)) - 22);
    ctx.fillStyle = boost > 0.6 ? accent2 : accent1;
    ctx.globalAlpha = 0.09 + boost * 0.18;
    ctx.fillRect(0, barY, W, 10 + Math.round(boost * 18));

    // 4. Scattered cyberpunk glitch glyphs
    const glyphCount = inBurst ? Math.round(5 + lvl * 4 + boost * 28) : Math.round(lvl * 2);
    if (glyphCount > 0) {
      const glyphs = ["░", "▒", "▓", "█", "§", "Ø", "╳", "╬", "◈", "⚡"];
      ctx.font = '900 12px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      for (let g = 0; g < glyphCount; g++) {
        const gx = Math.floor((hash2(g, frame, 97) / 1000) * Math.max(1, W - 14));
        const gy = Math.floor((hash2(g, frame, 151) / 1000) * Math.max(1, H - 14));
        ctx.fillStyle = (g % 3 === 0) ? accent1 : (g % 3 === 1 ? accent2 : accent3);
        ctx.globalAlpha = 0.34 + boost * 0.50;
        ctx.fillText(glyphs[(g + frame) % glyphs.length], gx, gy);
      }
    }

    // 5. Seam / crossfade flash pulse
    if (boost > 0.68 && frame % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = (boost - 0.55) * 0.24;
      ctx.fillRect(0, 0, W, H);
    }

    // 6. Crisp CRT scanlines
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#000000";
    for (let y = 0; y < H; y += 3) {
      ctx.fillRect(0, y, W, 1);
    }

    ctx.restore();
  }

  function drawLoadingBackdrop(ctx, W, H, tSec, endDef) {
    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, W, H);
    const acc = (endDef && endDef.accent) || "#00f0ff";
    const acc2 = (endDef && endDef.accent2) || "#ff0055";
    ctx.font = 'bold 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    const glyphs = "01░▒▓◈☀★⚡☾✦";
    for (let r = 0; r < 40; r++) {
      for (let c = 0; c < 44; c++) {
        const v = Math.sin(c * 0.3 + tSec * 2.1) * Math.cos(r * 0.3 - tSec * 1.5);
        if (v > 0.55) {
          ctx.fillStyle = v > 0.82 ? acc : acc2;
          ctx.globalAlpha = v > 0.82 ? 0.55 : 0.25;
          ctx.fillText(glyphs[(c + r + Math.floor(tSec * 5)) % glyphs.length], c * 9 + 4, r * 17 + 4);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawMenuBanner(canvas, nowMs) {
    if (!canvas) return;
    if (canvas.width !== FRAME_W || canvas.height !== 140) {
      canvas.width = FRAME_W;
      canvas.height = 140;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bwSpec = { dir: "endings/blackwall", prefix: "blackwall", count: 30, fps: DEFAULT_FPS };
    if (!seqCache[seqKey(bwSpec)]) preloadSequence(bwSpec);
    const res = resolveSequenceFrame(bwSpec, 0, nowMs);

    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (res.canvas) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(res.canvas, 0, Math.floor(FRAME_H * 0.30), FRAME_W, Math.floor(FRAME_H * 0.35), 0, 0, canvas.width, canvas.height);
      ctx.restore();
    } else {
      drawLoadingBackdrop(ctx, canvas.width, canvas.height, nowMs * 0.001, { accent: "#00f0ff", accent2: "#ff0055" });
    }

    ctx.fillStyle = "rgba(4, 6, 12, 0.55)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 14px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#fcee0a";
    ctx.fillText("╔══ MIKOSHI // LOOP RE-INDEX ══╗", canvas.width / 2, 54);
    ctx.font = '800 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#00f0ff";
    ctx.fillText("SELECT AN ENDING VECTOR BELOW", canvas.width / 2, 84);

    applyEndingGlitch(canvas, nowMs, { accent: "#00f0ff", accent2: "#ff0055", glitchIntensity: 1 }, res.seamGlitch * 0.7);
  }

  function drawCutscene(canvas, endDef, nowMs) {
    if (!canvas || !endDef) return;
    if (active.endingId !== endDef.id) startEnding(endDef);

    if (canvas.width !== FRAME_W || canvas.height !== FRAME_H) {
      canvas.width = FRAME_W;
      canvas.height = FRAME_H;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const tSec = nowMs * 0.001;
    let fadeP = 0;
    if (active.phase === "fading") {
      fadeP = Math.max(0, Math.min(1, (nowMs - active.fadeStartMs) / FADE_MS));
      if (fadeP >= 1) {
        active.phase = "phase2";
        fadeP = 1;
      }
    } else if (active.phase === "phase2") {
      fadeP = 1;
    }

    const p1 = (fadeP < 1) ? resolveSequenceFrame(endDef.phase1Seq, active.phase1StartMs, nowMs) : { canvas: null, seamGlitch: 0 };
    const p2 = (fadeP > 0) ? resolveSequenceFrame(endDef.phase2Seq, active.phase2StartMs, nowMs) : { canvas: null, seamGlitch: 0 };

    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, FRAME_W, FRAME_H);

    // Draw Phase 1 (fading out from 1 -> 0 once typing finishes)
    if (fadeP < 1) {
      const p1Alpha = 1 - fadeP;
      ctx.save();
      ctx.globalAlpha = p1Alpha;
      if (p1.canvas) ctx.drawImage(p1.canvas, 0, 0, FRAME_W, FRAME_H);
      else drawLoadingBackdrop(ctx, FRAME_W, FRAME_H, tSec, endDef);
      ctx.restore();

      // Quiet Exit / The Fool: composite 7-card choreographed Tarot shuffle over Blackwall
      if (endDef.tarotShuffleOverlay) {
        drawFoolTarotShuffle(ctx, FRAME_W, FRAME_H, tSec, p1Alpha, endDef);
      }
    }

    // Draw Phase 2 (fading in from 0 -> 1 after text finishes typing)
    if (fadeP > 0) {
      ctx.save();
      ctx.globalAlpha = fadeP;
      if (p2.canvas) ctx.drawImage(p2.canvas, 0, 0, FRAME_W, FRAME_H);
      else drawLoadingBackdrop(ctx, FRAME_W, FRAME_H, tSec, endDef);
      ctx.restore();
    }

    // Combine transition crossfade surge + active sequence's last-4-frame loop-seam mask!
    const transitionBoost = (active.phase === "fading") ? Math.sin(fadeP * Math.PI) : 0;
    const activeSeamBoost = (fadeP < 0.5) ? p1.seamGlitch : p2.seamGlitch;
    applyEndingGlitch(canvas, nowMs, endDef, Math.max(transitionBoost, activeSeamBoost));
  }

  return {
    startEnding,
    preloadMenuBackground,
    beginFadeToPhase2,
    jumpToPhase2,
    reset,
    getStatus,
    drawMenuBanner,
    drawCutscene
  };
})();
