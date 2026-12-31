// ============================================================================
// NIGHT CITY SLAY // 30-FRAME LOOP ENDING ANIMATION PLAYER (src/ending_anim_player.js)
// Streams & pre-rasterizes 80x86 half-block GIF-extracted JSON frames from
// assets/endings/ onto offscreen canvases for smooth 60fps playback with:
//   - Phase 1 narrative animation looping during terminal typewriter
//   - Smooth 1.6s glitch-crossfade into Phase 2 Tarot/Arcana animation once
//     text finishes typing (or on SKIP)
//   - Universal cyberpunk glitch pass on every ending (slice tears, chromatic
//     bars, rolling interference, ASCII glitch ticks & CRT scanlines)
//   - Quiet Exit (The Fool) composite: Blackwall background + 3-card shuffling
//     Tarot spread using assets/tarot/tarot_card_a_back_tarot_relic_card_art_36x18.json
// ============================================================================
window.EndingAnimPlayer = (function () {
  const FRAME_W = 400;
  const FRAME_H = 688; // Exact 80x86 half-block splash ratio (5px per col, 8px per row)
  const FADE_MS = 1650;

  // Global caches across replays
  const seqCache = {}; // key -> { frames: [HTMLCanvasElement|null], loaded: 0, total: 30, loading: false }
  const spriteCache = {}; // assetPath -> { canvas: HTMLCanvasElement|null, loading: false }

  const active = {
    endingId: null,
    endDef: null,
    phase: "phase1", // "phase1" | "fading" | "phase2"
    fadeStartMs: 0,
    startedAtMs: 0
  };

  function hash2(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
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

    // Fast direct half-block / glyph rasterizer (1:1 faithful to SpriteCanvas JSON format)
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

    // Fetch in small parallel batches of 6 so Frame 1..6 appear almost instantly without saturating connections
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
    fetchAndRasterFrame(assetPath, w || 180, h || 180).then(cv => {
      entry.canvas = cv;
      entry.loading = false;
    });
    return entry;
  }

  function startEnding(endDef) {
    if (!endDef) return;
    active.endingId = endDef.id;
    active.endDef = endDef;
    active.phase = "phase1";
    active.fadeStartMs = 0;
    active.startedAtMs = performance.now();

    if (endDef.phase1Seq) preloadSequence(endDef.phase1Seq);
    if (endDef.phase2Seq) preloadSequence(endDef.phase2Seq);
    if (endDef.tarotBackAsset) preloadSingleSprite(endDef.tarotBackAsset, 144, 180);
  }

  function preloadMenuBackground() {
    preloadSequence({ dir: "endings/blackwall", prefix: "blackwall", count: 30, fps: 10 });
  }

  function beginFadeToPhase2(nowMs) {
    if (active.phase === "phase2" || active.phase === "fading") return;
    active.phase = "fading";
    active.fadeStartMs = nowMs || performance.now();
  }

  function jumpToPhase2() {
    active.phase = "phase2";
  }

  function reset() {
    active.endingId = null;
    active.endDef = null;
    active.phase = "phase1";
    active.fadeStartMs = 0;
  }

  function getStatus() {
    const p1 = active.endDef && active.endDef.phase1Seq ? seqCache[seqKey(active.endDef.phase1Seq)] : null;
    const p2 = active.endDef && active.endDef.phase2Seq ? seqCache[seqKey(active.endDef.phase2Seq)] : null;
    return {
      phase: active.phase,
      p1Loaded: p1 ? p1.loaded : 0,
      p1Total: p1 ? p1.total : 0,
      p2Loaded: p2 ? p2.loaded : 0,
      p2Total: p2 ? p2.total : 0
    };
  }

  function pickFrameCanvas(spec, nowMs) {
    if (!spec) return null;
    const entry = seqCache[seqKey(spec)];
    if (!entry || entry.loaded === 0) return null;
    const fps = spec.fps || 10;
    const total = entry.total || 30;
    const rawIdx = Math.floor(((nowMs - active.startedAtMs) * fps) / 1000) % total;
    const idx = ((rawIdx % total) + total) % total;
    if (entry.frames[idx]) return entry.frames[idx];
    // Nearest already-loaded fallback frame while remaining frames stream in
    for (let d = 1; d < total; d++) {
      const b = (idx - d + total) % total;
      if (entry.frames[b]) return entry.frames[b];
      const f = (idx + d) % total;
      if (entry.frames[f]) return entry.frames[f];
    }
    return null;
  }

  // Draw the Quiet Exit / The Fool 3-card Tarot shuffle using tarot_card_a_back_tarot_relic_card_art_36x18.json
  function drawFoolTarotShuffle(ctx, W, H, tSec, alpha, endDef) {
    if (alpha <= 0.01) return;
    const spEntry = endDef && endDef.tarotBackAsset ? spriteCache[endDef.tarotBackAsset] : null;
    const cardImg = spEntry ? spEntry.canvas : null;

    const cardW = Math.round(W * 0.34);
    const cardH = Math.round(cardW * 1.38);
    const cx = W * 0.5;
    const cy = H * 0.36;

    // 3 cards shuffling rhythmically across the center over the Blackwall background
    const shuf = Math.sin(tSec * 4.8);
    const lift = Math.cos(tSec * 4.8);
    const cards = [
      { ox: -cardW * 0.62 * (0.45 + 0.55 * Math.abs(shuf)), oy: lift * 10, rot: -0.14 * shuf, scale: 0.90, a: 0.72 },
      { ox:  cardW * 0.62 * (0.45 + 0.55 * Math.abs(shuf)), oy: -lift * 10, rot:  0.14 * shuf, scale: 0.90, a: 0.72 },
      { ox: Math.sin(tSec * 2.4) * 14, oy: Math.sin(tSec * 3.6) * 6, rot: Math.sin(tSec * 1.9) * 0.04, scale: 1.04, a: 0.98 }
    ];

    ctx.save();
    cards.forEach((c, idx) => {
      ctx.save();
      ctx.globalAlpha = alpha * c.a;
      ctx.translate(cx + c.ox, cy + c.oy);
      ctx.rotate(c.rot);
      ctx.scale(c.scale, c.scale);

      const hw = cardW * 0.5;
      const hh = cardH * 0.5;

      // Subtle neon card aura
      ctx.fillStyle = idx === 2 ? "rgba(0, 240, 255, 0.22)" : "rgba(252, 238, 10, 0.14)";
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
        ctx.font = '900 13px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("░▒▓ TAROT ▓▒░", 0, 0);
      }

      // Crisp border frame
      ctx.strokeStyle = idx === 2 ? "#00f0ff" : "rgba(252, 238, 10, 0.65)";
      ctx.lineWidth = idx === 2 ? 2 : 1;
      ctx.strokeRect(-hw, -hh, cardW, cardH);
      ctx.restore();
    });
    ctx.restore();
  }

  // Universal Cyberpunk Glitch FX layered on ALL ending animations
  // Peaked dramatically during Phase 1 -> Phase 2 fade transition!
  function applyEndingGlitch(canvas, nowMs, endDef, transitionBoost) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const lvl = (endDef && endDef.glitchIntensity) || 2;
    const boost = Math.max(0, Math.min(1, transitionBoost || 0));
    const frame = Math.floor(nowMs / (boost > 0.15 ? 48 : 85));

    const cycle = (nowMs * (0.0024 + lvl * 0.0008)) % 1;
    const duty = Math.min(0.95, 0.24 + lvl * 0.14 + boost * 0.65);
    const inBurst = cycle < duty;

    const accent1 = (endDef && endDef.accent) || "#00f0ff";
    const accent2 = (endDef && endDef.accent2) || "#ff0055";

    ctx.save();

    // 1. Horizontal slice tears
    if (inBurst) {
      const tearCount = Math.round(2 + lvl * 1.5 + boost * 8);
      const maxShift = Math.round(6 + lvl * 4 + boost * 24);
      for (let i = 0; i < tearCount; i++) {
        const h1 = hash2(i + 17, frame, lvl * 29);
        const h2 = hash2(i + 43, frame, lvl * 61);
        const sy = Math.floor((h1 / 1000) * Math.max(1, H - 20));
        const sh = Math.max(4, Math.min(28, 5 + (h2 % (10 + Math.round(boost * 16)))));
        const dx = Math.round(((h2 / 1000) * 2 - 1) * maxShift);
        if (dx !== 0) {
          try { ctx.drawImage(canvas, 0, sy, W, sh, dx, sy, W, sh); } catch (_) {}
        }
        ctx.fillStyle = (i % 2 === 0) ? accent2 : accent1;
        ctx.globalAlpha = 0.10 + boost * 0.18;
        ctx.fillRect(0, sy, W, Math.max(2, Math.floor(sh * 0.35)));
      }
      ctx.globalAlpha = 1;
    }

    // 2. Rolling CRT / Blackwall scanline bar
    const barY = Math.floor(((nowMs * (0.11 + lvl * 0.03 + boost * 0.18)) % (H + 40)) - 20);
    ctx.fillStyle = accent1;
    ctx.globalAlpha = 0.09 + boost * 0.14;
    ctx.fillRect(0, barY, W, 10 + Math.round(boost * 10));

    // 3. Scattered cyberpunk glitch glyphs
    const glyphCount = inBurst ? Math.round(5 + lvl * 4 + boost * 22) : Math.round(lvl * 2);
    if (glyphCount > 0) {
      const glyphs = ["░", "▒", "▓", "█", "§", "Ø", "╳", "╬", "◈"];
      ctx.font = '900 12px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      for (let g = 0; g < glyphCount; g++) {
        const gx = Math.floor((hash2(g, frame, 97) / 1000) * Math.max(1, W - 14));
        const gy = Math.floor((hash2(g, frame, 151) / 1000) * Math.max(1, H - 14));
        ctx.fillStyle = (g % 2 === 0) ? accent1 : accent2;
        ctx.globalAlpha = 0.35 + boost * 0.45;
        ctx.fillText(glyphs[(g + frame) % glyphs.length], gx, gy);
      }
    }

    // 4. Transition flash shimmer right at crossfade midpoint
    if (boost > 0.35 && frame % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = boost * 0.12;
      ctx.fillRect(0, 0, W, H);
    }

    // 5. Crisp CRT scanlines
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#000000";
    for (let y = 0; y < H; y += 3) {
      ctx.fillRect(0, y, W, 1);
    }

    ctx.restore();
  }

  // Fallback ambient animated frame while Frame 1 is fetching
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
        const v = Math.sin(c * 0.3 + tSec * 2.5) * Math.cos(r * 0.3 - tSec * 1.8);
        if (v > 0.55) {
          ctx.fillStyle = v > 0.82 ? acc : acc2;
          ctx.globalAlpha = v > 0.82 ? 0.55 : 0.25;
          ctx.fillText(glyphs[(c + r + Math.floor(tSec * 6)) % glyphs.length], c * 9 + 4, r * 17 + 4);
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

    const bwSpec = { dir: "endings/blackwall", prefix: "blackwall", count: 30, fps: 10 };
    if (!seqCache[seqKey(bwSpec)]) preloadSequence(bwSpec);
    const fr = pickFrameCanvas(bwSpec, nowMs);

    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (fr) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      // Crop middle band of 80x86 Blackwall frame for sleek menu header
      ctx.drawImage(fr, 0, Math.floor(FRAME_H * 0.30), FRAME_W, Math.floor(FRAME_H * 0.35), 0, 0, canvas.width, canvas.height);
      ctx.restore();
    } else {
      drawLoadingBackdrop(ctx, canvas.width, canvas.height, nowMs * 0.001, { accent: "#00f0ff", accent2: "#ff0055" });
    }

    // Subtle dark vignette + centered Mikoshi prompt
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

    applyEndingGlitch(canvas, nowMs, { accent: "#00f0ff", accent2: "#ff0055", glitchIntensity: 1 }, 0);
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

    const p1Canvas = (fadeP < 1) ? pickFrameCanvas(endDef.phase1Seq, nowMs) : null;
    const p2Canvas = (fadeP > 0) ? pickFrameCanvas(endDef.phase2Seq, nowMs) : null;

    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, FRAME_W, FRAME_H);

    // Draw Phase 1 (fading out from 1 -> 0 once typing finishes)
    if (fadeP < 1) {
      const p1Alpha = 1 - fadeP;
      ctx.save();
      ctx.globalAlpha = p1Alpha;
      if (p1Canvas) ctx.drawImage(p1Canvas, 0, 0, FRAME_W, FRAME_H);
      else drawLoadingBackdrop(ctx, FRAME_W, FRAME_H, tSec, endDef);
      ctx.restore();

      // Quiet Exit / The Fool: composite animated Tarot card back shuffle over Blackwall during Phase 1
      if (endDef.tarotShuffleOverlay) {
        drawFoolTarotShuffle(ctx, FRAME_W, FRAME_H, tSec, p1Alpha, endDef);
      }
    }

    // Draw Phase 2 (fading in from 0 -> 1 after text finishes typing)
    if (fadeP > 0) {
      ctx.save();
      ctx.globalAlpha = fadeP;
      if (p2Canvas) ctx.drawImage(p2Canvas, 0, 0, FRAME_W, FRAME_H);
      else drawLoadingBackdrop(ctx, FRAME_W, FRAME_H, tSec, endDef);
      ctx.restore();
    }

    // Universal glitch pass (with dynamic surge peak at midpoint of Phase 1 -> Phase 2 fade!)
    const transitionBoost = (active.phase === "fading") ? Math.sin(fadeP * Math.PI) : 0;
    applyEndingGlitch(canvas, nowMs, endDef, transitionBoost);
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
