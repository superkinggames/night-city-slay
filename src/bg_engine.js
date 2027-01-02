// ============================================================================
// NIGHT CITY SLAY // DYNAMIC ASCII BACKGROUND ENGINE (src/bg_engine.js)
// Implements CP - MDS Core Mechanics, ASCII Styles, ANM-078 & ANM-079:
//   - Pools from data/manifest.json ("backgrounds": standard/hacker/glitch/
//     headers + 17 30-frame 80x86 animatedScenes in assets/splash/)
//   - Animated 30-Frame 80x86 Scene Player:
//       * Streams & offscreen-rasterizes frames in 6-wide parallel batches
//       * Plays at cinematic 5 fps with a heavy cyberpunk glitch mask on the
//         last 4 frames (f27-f30) + wrap-in snap to seamlessly hide the loop
//   - Screen Routing:
//       SPLASH / TITLE  -> Random Animated 80x86 Splash Scene (rerolled on reboot)
//       ACT_SPLASH      -> Act-matched Animated 80x86 Scene (Act 1/2/3)
//       BOARD / HUB     -> District-matched Animated 80x86 Scene (fallback: standard)
//       BATTLE          -> Random HACKER scrolling bottom-to-top (croppable);
//                          Quick Hack triggers +3..5 lines/tick surge (ANM-078);
//                          V taking damage triggers random GLITCH flash (ANM-079)
//       VICTORY_SCREEN  -> Random HACKER scrolling bottom-to-top
//       FLATLINE        -> Random GLITCH freeform distortion
//       V CharModal     -> Random GLITCH freeform distortion behind modal
//   - Header Textures: Serves 80x14 uploaded header backgrounds to BannerRenderer
// ============================================================================
window.BgEngine = (function () {
  const ANIM_W = 360;
  const ANIM_H = 620; // Crisp 80x86 half-block portrait aspect ratio
  const DEFAULT_ANIM_FPS = 5;

  // Built-in fallback registry mirroring data/manifest.json backgrounds.animatedScenes
  const FALLBACK_ANIM_SCENES = [
    { id: "city"           , label: "Night City Skyline" , dir: "splash/city"           , prefix: "city_01"          , count: 30, fps: 5, splash: true , acts: [1, 2]   , districts: ["City Center", "Heywood", "Watson"] },
    { id: "sword"          , label: "V Katana Silhouette", dir: "splash/sword"          , prefix: "v_sword"          , count: 30, fps: 5, splash: true , acts: [1]      , districts: ["Watson"] },
    { id: "watsonnight"    , label: "Watson Night"       , dir: "splash/watsonnight"    , prefix: "watson_night"     , count: 30, fps: 5, splash: true , acts: [1]      , districts: ["Watson"] },
    { id: "konpekiplaza"   , label: "Konpeki Plaza"      , dir: "splash/konpekiplaza"   , prefix: "konpeki_plaza"    , count: 30, fps: 5, splash: true , acts: [1]      , districts: ["Watson"] },
    { id: "japantown"      , label: "Japantown Neon"     , dir: "splash/japantown"      , prefix: "japantown_01"     , count: 30, fps: 5, splash: true , acts: [1, 2]   , districts: ["Westbrook", "Japantown"] },
    { id: "citycenternight", label: "City Center Night"  , dir: "splash/citycenternight", prefix: "city_center_night", count: 30, fps: 5, splash: true , acts: [1, 2, 3], districts: ["City Center", "Corpo Plaza"] },
    { id: "badlands"       , label: "Badlands Horizon"   , dir: "splash/badlands"       , prefix: "badlands"         , count: 30, fps: 5, splash: true , acts: [2]      , districts: ["Badlands"] },
    { id: "badlandscamp"   , label: "Aldecaldos Camp"    , dir: "splash/badlandscamp"   , prefix: "aldecado_camp"    , count: 30, fps: 5, splash: false, acts: [2]      , districts: ["Badlands"] },
    { id: "rockyridgeday"  , label: "Rocky Ridge Day"    , dir: "splash/rockyridgeday"  , prefix: "rocky_ridge_day"  , count: 30, fps: 5, splash: false, acts: [2]      , districts: ["Badlands"] },
    { id: "westbrookday"   , label: "Westbrook Day"      , dir: "splash/westbrookday"   , prefix: "westbrook_day"    , count: 30, fps: 5, splash: false, acts: [2]      , districts: ["Westbrook"] },
    { id: "heywoodday"     , label: "Heywood Day"        , dir: "splash/heywoodday"     , prefix: "heywood_day"      , count: 30, fps: 5, splash: false, acts: [2]      , districts: ["Heywood"] },
    { id: "santodomingoday", label: "Santo Domingo Day"  , dir: "splash/santodomingoday", prefix: "santo_domingo_day", count: 30, fps: 5, splash: false, acts: [2]      , districts: ["Santo Domingo"] },
    { id: "pacificaday"    , label: "Pacifica Day"       , dir: "splash/pacificaday"    , prefix: "pacifica_day"     , count: 30, fps: 5, splash: false, acts: [2, 3]   , districts: ["Pacifica"] },
    { id: "corpoplazaday"  , label: "Corpo Plaza Day"    , dir: "splash/corpoplazaday"  , prefix: "corpo_plaza_day"  , count: 30, fps: 5, splash: true , acts: [2, 3]   , districts: ["Corpo Plaza", "City Center"] },
    { id: "dogtowngate"    , label: "Dogtown Gate"       , dir: "splash/dogtowngate"    , prefix: "dogtown_gate"     , count: 30, fps: 5, splash: true , acts: [3]      , districts: ["Dogtown", "Pacifica"] },
    { id: "dogtownnight"   , label: "Dogtown at Night"   , dir: "splash/dogtownnight"   , prefix: "dogtown_at_night" , count: 30, fps: 5, splash: true , acts: [3]      , districts: ["Dogtown"] },
    { id: "arasakatowerday", label: "Arasaka Tower"      , dir: "splash/arasakatowerday", prefix: "arasaka_tower_day", count: 30, fps: 5, splash: true , acts: [3]      , districts: ["Corpo Plaza", "City Center"] }
  ];

  // Offscreen raster cache for animated 30-frame 80x86 sequences
  const animSeqCache = {}; // sceneId -> { frames: [HTMLCanvasElement|null], loaded: 0, total: 30, loading: false }

  const state = {
    lastPhase: null,
    lastSceneKey: null,
    activePath: null,
    activeKind: "standard", // "standard" | "hacker" | "glitch" | "anim"
    activeAnimScene: null,
    activeAnimStartMs: 0,
    splashPath: null,
    splashKind: "anim",
    splashAnimScene: null,
    forcedAnimSceneId: null,
    headerTopPath: null,
    headerSubPath: null,
    charGlitchPath: null,
    damageGlitchPath: null,
    damageGlitchUntil: 0,
    hackSurgeUntil: 0,
    hackSurgeExtraLines: 4,
    rhythmBoostTier: 0,
    scrollOffset: 0,
    mikoshiX: 0,
    mikoshiY: 0,
    mikoshiDx: 0.22,
    mikoshiDy: 0.14,
    mikoshiForPath: null,
    charScrollOffset: 0,
    glitchSeed: 1,
    tickCount: 0
  };

  function hash2(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
  }

  function getPools() {
    const m = window.RenderAssets && window.RenderAssets.getManifest ? window.RenderAssets.getManifest() : (window.NCS_MANIFEST || {});
    const b = (m && m.backgrounds) || {};
    return {
      standard: Array.isArray(b.standard) ? b.standard : [],
      hacker: Array.isArray(b.hacker) ? b.hacker : [],
      glitch: Array.isArray(b.glitch) ? b.glitch : [],
      headers: Array.isArray(b.headers) ? b.headers : [],
      animatedScenes: (Array.isArray(b.animatedScenes) && b.animatedScenes.length)
        ? b.animatedScenes
        : FALLBACK_ANIM_SCENES
    };
  }

  function pickRandom(arr, avoid) {
    if (!Array.isArray(arr) || !arr.length) return null;
    if (arr.length === 1) return arr[0];
    const filtered = avoid ? arr.filter(x => x !== avoid) : arr;
    const pool = filtered.length ? filtered : arr;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function classifyPath(relPath) {
    const low = String(relPath || "").toLowerCase();
    if (low.indexOf("glitch") !== -1) return "glitch";
    if (low.indexOf("hack") !== -1) return "hacker";
    return "standard";
  }

  function unwrapRows(gridObj) {
    if (!gridObj) return null;
    if (Array.isArray(gridObj)) return gridObj;
    if (Array.isArray(gridObj.cells)) return gridObj.cells;
    if (Array.isArray(gridObj.grid)) return gridObj.grid;
    return null;
  }

  function requestAsset(relPath) {
    if (!relPath || !window.RenderAssets) return null;
    const g = window.RenderAssets.getCachedGrid(relPath);
    const rows = unwrapRows(g);
    if (rows && rows.length) return rows;
    window.RenderAssets.fetchAsset(relPath);
    return null;
  }

  // --------------------------------------------------------------------------
  // 30-FRAME 80x86 ANIMATED SCENE LOADER & RASTERIZER (5 FPS + SEAM GLITCH)
  // --------------------------------------------------------------------------
  function buildScenePaths(scene) {
    const count = (scene && scene.count) || 30;
    const out = [];
    for (let i = 1; i <= count; i++) {
      const num = i < 10 ? ("0" + i) : String(i);
      out.push(scene.dir + "/" + scene.prefix + "_f" + num + "_80x86.json");
    }
    return out;
  }

  function rasterizeGridToOffscreen(grid) {
    const rowsArr = unwrapRows(grid);
    if (!rowsArr || !rowsArr.length) return null;
    const rows = rowsArr.length;
    const cols = Array.isArray(rowsArr[0]) ? rowsArr[0].length : 80;
    const off = document.createElement("canvas");
    off.width = ANIM_W;
    off.height = ANIM_H;
    const ctx = off.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, ANIM_W, ANIM_H);

    const cellW = ANIM_W / Math.max(1, cols);
    const cellH = ANIM_H / Math.max(1, rows);
    const halfH = cellH * 0.5;
    const ceilW = Math.ceil(cellW);
    const ceilH = Math.ceil(cellH);
    const ceilHalf = Math.ceil(halfH);

    for (let r = 0; r < rows; r++) {
      const row = rowsArr[r];
      if (!Array.isArray(row)) continue;
      const y = r * cellH;
      for (let c = 0; c < cols; c++) {
        const cell = row[c];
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
          if (fg && fg !== "transparent") { ctx.fillStyle = fg; ctx.fillRect(x, y, ceilW, ceilH); }
        }
      }
    }
    return off;
  }

  async function fetchAndRasterSceneFrame(assetPath) {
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
        grid = JSON.parse(raw);
      }
      return rasterizeGridToOffscreen(grid);
    } catch (_) {
      return null;
    }
  }

  function preloadAnimScene(scene) {
    if (!scene || !scene.id) return null;
    if (animSeqCache[scene.id]) return animSeqCache[scene.id];

    const paths = buildScenePaths(scene);
    const entry = {
      id: scene.id,
      paths: paths,
      frames: new Array(paths.length).fill(null),
      loaded: 0,
      total: paths.length,
      loading: true
    };
    animSeqCache[scene.id] = entry;

    const concurrency = 6;
    let cursor = 0;
    async function worker() {
      while (cursor < paths.length) {
        const idx = cursor++;
        const cv = await fetchAndRasterSceneFrame(paths[idx]);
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

  function resolveAnimFrame(scene, startMs, nowMs) {
    if (!scene || !scene.id) return { canvas: null, seamGlitch: 0 };
    const entry = animSeqCache[scene.id] || preloadAnimScene(scene);
    if (!entry || entry.loaded === 0) return { canvas: null, seamGlitch: 0 };

    const fps = scene.fps || DEFAULT_ANIM_FPS;
    const total = entry.total || 30;
    const elapsedFrames = Math.max(0, Math.floor(((nowMs - startMs) * fps) / 1000));
    const idx = elapsedFrames % total;
    const loopCount = Math.floor(elapsedFrames / total);

    // Heavy glitch mask on the last 4 frames (f27..f30) + wrap-in snap to hide loop point
    let seamGlitch = 0;
    const distFromEnd = (total - 1) - idx;
    if (distFromEnd === 0) seamGlitch = 1.00;
    else if (distFromEnd === 1) seamGlitch = 0.84;
    else if (distFromEnd === 2) seamGlitch = 0.56;
    else if (distFromEnd === 3) seamGlitch = 0.30;
    else if (loopCount > 0 && idx === 0) seamGlitch = 0.58;
    else if (loopCount > 0 && idx === 1) seamGlitch = 0.22;

    let cv = entry.frames[idx];
    if (!cv) {
      for (let d = 1; d < total; d++) {
        const b = (idx - d + total) % total;
        if (entry.frames[b]) { cv = entry.frames[b]; break; }
        const f = (idx + d) % total;
        if (entry.frames[f]) { cv = entry.frames[f]; break; }
      }
    }
    return { canvas: cv, seamGlitch: seamGlitch };
  }

  function drawCoverCanvas(ctx, srcCanvas, dstW, dstH) {
    const sw = srcCanvas.width;
    const sh = srcCanvas.height;
    const srcRatio = sw / Math.max(1, sh);
    const dstRatio = dstW / Math.max(1, dstH);
    let sx = 0, sy = 0, cw = sw, ch = sh;
    if (srcRatio > dstRatio) {
      cw = sh * dstRatio;
      sx = (sw - cw) * 0.5;
    } else {
      ch = sw / dstRatio;
      sy = (sh - ch) * 0.5;
    }
    ctx.drawImage(srcCanvas, sx, sy, cw, ch, 0, 0, dstW, dstH);
  }

  // Heavy cyberpunk loop-seam glitch mask applied over animated 80x86 backgrounds
  function applyAnimLoopGlitch(canvas, ctx, nowMs, seamBoost, ambientLvl) {
    const W = canvas.width;
    const H = canvas.height;
    const boost = Math.max(0, Math.min(1, seamBoost || 0));
    const amb = ambientLvl || 0;
    if (boost <= 0.02 && amb <= 0) return;

    const frame = Math.floor(nowMs / (boost > 0.25 ? 45 : 110));
    const inAmbientPulse = amb > 0 && ((nowMs * 0.0018) % 1) < (0.14 * amb);
    const power = Math.max(boost, inAmbientPulse ? (0.28 * amb) : 0);
    if (power <= 0.02) return;

    ctx.save();

    // 1. Horizontal slice tears + chromatic ribbons
    const tearCount = Math.round(2 + power * 12);
    const maxShift = Math.round(5 + power * 30);
    for (let i = 0; i < tearCount; i++) {
      const h1 = hash2(i + 13, frame, 41);
      const h2 = hash2(i + 37, frame, 83);
      const sy = Math.floor((h1 / 1000) * Math.max(1, H - 18));
      const sh = Math.max(3, Math.min(30, 4 + (h2 % (8 + Math.round(power * 20)))));
      const dx = Math.round(((h2 / 1000) * 2 - 1) * maxShift);
      if (dx !== 0) {
        try { ctx.drawImage(canvas, 0, sy, W, sh, dx, sy, W, sh); } catch (_) {}
      }
      ctx.fillStyle = (i % 3 === 0) ? "#ff0055" : (i % 3 === 1 ? "#00f0ff" : "#fcee0a");
      ctx.globalAlpha = 0.08 + power * 0.22;
      ctx.fillRect(0, sy, W, Math.max(2, Math.floor(sh * 0.38)));
    }

    // 2. Seam corruption blocks when masking f27..f30 loop restart
    if (power >= 0.45) {
      const blkCount = Math.round(4 + power * 14);
      for (let b = 0; b < blkCount; b++) {
        const bx = Math.floor((hash2(b + 7, frame, 127) / 1000) * Math.max(1, W - 36));
        const by = Math.floor((hash2(b + 23, frame, 211) / 1000) * Math.max(1, H - 16));
        const bw = 20 + (hash2(b, frame, 263) % 76);
        const bh = 4 + (hash2(b, frame, 293) % 14);
        ctx.fillStyle = (b % 3 === 0) ? "#04060c" : (b % 3 === 1 ? "#ff0055" : "#00f0ff");
        ctx.globalAlpha = 0.18 + power * 0.30;
        ctx.fillRect(bx, by, bw, bh);
      }
    }

    // 3. Scattered cyberpunk glitch glyphs
    const glyphCount = Math.round(3 + power * 20);
    const glyphs = ["░", "▒", "▓", "█", "§", "Ø", "╳", "╬", "◈"];
    ctx.font = '900 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    for (let g = 0; g < glyphCount; g++) {
      const gx = Math.floor((hash2(g, frame, 97) / 1000) * Math.max(1, W - 12));
      const gy = Math.floor((hash2(g, frame, 151) / 1000) * Math.max(1, H - 12));
      ctx.fillStyle = (g % 2 === 0) ? "#00f0ff" : "#ff0055";
      ctx.globalAlpha = 0.25 + power * 0.45;
      ctx.fillText(glyphs[(g + frame) % glyphs.length], gx, gy);
    }

    // 4. Brief static flash at peak seam wrap (f30)
    if (power > 0.72 && frame % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = (power - 0.60) * 0.20;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  function pickAnimSceneForContext(gameState, phase) {
    const pools = getPools();
    const scenes = pools.animatedScenes;
    if (!scenes || !scenes.length) return null;

    if (state.forcedAnimSceneId) {
      const forced = scenes.find(s => s.id === state.forcedAnimSceneId);
      if (forced) return forced;
    }

    if (phase === "SPLASH" || phase === "TITLE") {
      if (!state.splashAnimScene) {
        const splashPool = scenes.filter(s => s.splash);
        state.splashAnimScene = pickRandom(splashPool.length ? splashPool : scenes, null);
      }
      return state.splashAnimScene;
    }

    if (phase === "ACT_SPLASH") {
      const actNum = Math.max(1, Math.min(3, Number((gameState && (gameState.actSplashNum || gameState.act)) || 1)));
      const actPool = scenes.filter(s => Array.isArray(s.acts) && s.acts.includes(actNum));
      return pickRandom(actPool.length ? actPool : scenes, state.activeAnimScene);
    }

    if (phase === "BOARD" || phase === "HUB") {
      const dist = String((gameState && gameState.district) || "Watson").toLowerCase();
      const actNum = Math.max(1, Math.min(3, Number((gameState && gameState.act) || 1)));
      const distMatches = scenes.filter(s =>
        Array.isArray(s.districts) && s.districts.some(d => d.toLowerCase() === dist)
      );
      if (distMatches.length) return pickRandom(distMatches, state.activeAnimScene);
      const actMatches = scenes.filter(s => Array.isArray(s.acts) && s.acts.includes(actNum));
      return pickRandom(actMatches.length ? actMatches : scenes, state.activeAnimScene);
    }

    return null;
  }

  function rollHeaderTextures() {
    const pools = getPools();
    if (!pools.headers.length) return;
    state.headerTopPath = pickRandom(pools.headers, state.headerTopPath);
    state.headerSubPath = pickRandom(pools.headers, state.headerTopPath);
    requestAsset(state.headerTopPath);
    requestAsset(state.headerSubPath);
  }

  function rerollForReboot() {
    const pools = getPools();
    const all = pools.standard.concat(pools.hacker, pools.glitch);
    state.splashPath = pickRandom(all, state.splashPath);
    state.splashKind = classifyPath(state.splashPath);

    const splashPool = pools.animatedScenes.filter(s => s.splash);
    state.splashAnimScene = pickRandom(splashPool.length ? splashPool : pools.animatedScenes, state.splashAnimScene);
    if (state.splashAnimScene) preloadAnimScene(state.splashAnimScene);

    state.forcedAnimSceneId = null;
    state.lastPhase = null;
    state.lastSceneKey = null;
    state.mikoshiForPath = null;
    state.damageGlitchUntil = 0;
    state.hackSurgeUntil = 0;
    requestAsset(state.splashPath);
    rollHeaderTextures();
  }

  function syncPhase(gameState) {
    if (!gameState) return;
    const phase = gameState.phase || "SPLASH";
    const actTag = (phase === "ACT_SPLASH")
      ? String(gameState.actSplashNum || gameState.act || 1)
      : String(gameState.act || 1);
    const distTag = String(gameState.district || "Watson");
    const sceneKey = phase + "|" + actTag + "|" + ((phase === "BOARD" || phase === "HUB") ? distTag : "") + "|" + (state.forcedAnimSceneId || "");

    if (sceneKey === state.lastSceneKey && (state.activePath || state.activeAnimScene)) return;

    const pools = getPools();
    if (!state.headerTopPath || phase === "BOARD" || phase === "BATTLE" || phase === "HUB") {
      rollHeaderTextures();
    }

    if (phase === "SPLASH" || phase === "TITLE") {
      // Animated 80x86 Night City / V scene (coherent across SPLASH -> TITLE, rerolled on reboot)
      const scene = pickAnimSceneForContext(gameState, phase);
      if (scene) {
        state.activeAnimScene = scene;
        state.activeAnimStartMs = performance.now();
        state.activeKind = "anim";
        preloadAnimScene(scene);
      } else {
        if (!state.splashPath) {
          const all = pools.standard.concat(pools.hacker, pools.glitch);
          state.splashPath = pickRandom(all, null);
          state.splashKind = classifyPath(state.splashPath);
        }
        state.activeAnimScene = null;
        state.activePath = state.splashPath;
        state.activeKind = state.splashKind;
      }
      // Keep static fallback warmed while Frame 1 streams in
      if (!state.splashPath && pools.standard.length) {
        state.splashPath = pickRandom(pools.standard, null);
        requestAsset(state.splashPath);
      }
    } else if (phase === "ACT_SPLASH") {
      const scene = pickAnimSceneForContext(gameState, phase);
      if (scene) {
        state.activeAnimScene = scene;
        state.activeAnimStartMs = performance.now();
        state.activeKind = "anim";
        preloadAnimScene(scene);
      } else {
        state.activeAnimScene = null;
        state.activePath = pickRandom(pools.standard, state.activePath);
        state.activeKind = "standard";
      }
    } else if (phase === "BOARD" || phase === "HUB") {
      // District-matched Animated 80x86 Scene (cleanly falls back to Standard static while streaming)
      const scene = pickAnimSceneForContext(gameState, phase);
      state.activePath = pickRandom(pools.standard, state.activePath);
      if (scene) {
        state.activeAnimScene = scene;
        state.activeAnimStartMs = performance.now();
        state.activeKind = "anim";
        preloadAnimScene(scene);
      } else {
        state.activeAnimScene = null;
        state.activeKind = "standard";
      }
    } else if (phase === "BATTLE" || phase === "VICTORY_SCREEN") {
      // Random Hacker background scrolling bottom-to-top
      state.activeAnimScene = null;
      state.activePath = pickRandom(pools.hacker, state.activePath);
      state.activeKind = "hacker";
    } else if (phase === "FLATLINE") {
      // Random Glitch background
      state.activeAnimScene = null;
      state.activePath = pickRandom(pools.glitch, state.activePath);
      state.activeKind = "glitch";
    } else {
      state.activeAnimScene = null;
      state.activePath = pickRandom(pools.standard, state.activePath);
      state.activeKind = "standard";
    }

    state.lastPhase = phase;
    state.lastSceneKey = sceneKey;
    if (state.activePath) requestAsset(state.activePath);
    if (phase === "BATTLE" && pools.glitch.length) {
      requestAsset(pickRandom(pools.glitch, null));
    }
  }

  function listAnimatedScenes() {
    return getPools().animatedScenes.slice();
  }

  function previewAnimatedScene(sceneId) {
    const scenes = getPools().animatedScenes;
    if (!sceneId) {
      state.forcedAnimSceneId = null;
      state.lastSceneKey = null;
      return null;
    }
    const hit = scenes.find(s => s.id === sceneId);
    if (!hit) return null;
    state.forcedAnimSceneId = hit.id;
    state.splashAnimScene = hit;
    state.activeAnimScene = hit;
    state.activeAnimStartMs = performance.now();
    state.activeKind = "anim";
    state.lastSceneKey = null;
    preloadAnimScene(hit);
    return hit;
  }

  function onCharModalOpen() {
    const pools = getPools();
    state.charGlitchPath = pickRandom(pools.glitch, state.charGlitchPath);
    state.glitchSeed = (state.glitchSeed + 13) % 997;
    requestAsset(state.charGlitchPath);
  }

  // ANM-078: Quick Hack scroll speed burst (+3 to +5 lines faster)
  function setRhythmBoost(tier) {
    state.rhythmBoostTier = Math.max(0, Math.min(3, Math.round(tier || 0)));
  }

  function triggerHackSurge(durationMs) {
    state.hackSurgeExtraLines = 3 + Math.floor(Math.random() * 3);
    state.hackSurgeUntil = performance.now() + (durationMs || 1450);
  }

  // ANM-079: V takes damage -> flash random Glitch background with reactive distortion
  function triggerDamageGlitch(durationMs) {
    const pools = getPools();
    state.damageGlitchPath = pickRandom(pools.glitch, state.damageGlitchPath);
    state.damageGlitchUntil = performance.now() + (durationMs || 1150);
    state.glitchSeed = (state.glitchSeed + 37) % 997;
    requestAsset(state.damageGlitchPath);
  }

  function getHeaderGrid(slot) {
    const path = slot === "sub" ? state.headerSubPath : state.headerTopPath;
    if (!path) return null;
    return requestAsset(path);
  }

  function getSplashBgGrid() {
    if (!state.splashPath) return null;
    return requestAsset(state.splashPath);
  }

  function paintHalfBlockRow(ctx, rowArr, dstY, dstH, srcColStart, srcColCount, dstW, xShiftPx, dimAlpha) {
    if (!Array.isArray(rowArr) || !rowArr.length || dstH <= 0) return;
    const totalCols = rowArr.length;
    const cols = Math.max(1, srcColCount);
    const cellW = dstW / cols;
    const halfH = dstH * 0.5;

    for (let i = 0; i < cols; i++) {
      const cIdx = ((srcColStart + i) % totalCols + totalCols) % totalCols;
      const cell = rowArr[cIdx];
      if (!cell) continue;
      const ch = cell.ch || " ";
      const fg = cell.fg || null;
      const bg = cell.bg || null;
      let top = bg;
      let bot = bg;
      if (ch === "▀") { top = fg; bot = bg; }
      else if (ch === "▄") { top = bg; bot = fg; }
      else if (ch === "█") { top = fg; bot = fg; }
      else if (ch !== " " && fg) { top = fg; bot = bg || fg; }

      const x = Math.floor(i * cellW + xShiftPx);
      const w = Math.ceil(cellW) + 1;
      if (top && top !== "#000000" && top !== "transparent") {
        ctx.fillStyle = top;
        ctx.fillRect(x, dstY, w, Math.ceil(halfH));
      }
      if (bot && bot !== "#000000" && bot !== "transparent") {
        ctx.fillStyle = bot;
        ctx.fillRect(x, dstY + halfH, w, Math.ceil(halfH));
      }
    }

    if (dimAlpha > 0) {
      ctx.fillStyle = "rgba(4, 6, 11, " + dimAlpha.toFixed(2) + ")";
      ctx.fillRect(0, dstY, dstW, dstH);
    }
  }

  function isMikoshiPath(relPath) {
    return String(relPath || "").toLowerCase().indexOf("mikoshi") !== -1;
  }

  function rollMikoshiDirection(relPath) {
    const dirs = [
      [ 0.24,  0.00], [-0.24,  0.00], [ 0.00,  0.22], [ 0.00, -0.22],
      [ 0.20,  0.14], [-0.20,  0.14], [ 0.20, -0.14], [-0.20, -0.14]
    ];
    const d = dirs[Math.floor(Math.random() * dirs.length)];
    state.mikoshiDx = d[0];
    state.mikoshiDy = d[1];
    state.mikoshiForPath = relPath;
  }

  function renderMikoshiScroll(ctx, grid, W, H, offX, offY, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    const rowH = H / rows;
    const colW = W / cols;

    const rInt = Math.floor(offY);
    const rFrac = offY - rInt;
    const cInt = Math.floor(offX);
    const cFrac = offX - cInt;

    const rowShiftPx = -rFrac * rowH;
    const colShiftPx = -cFrac * colW;

    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, W, H);

    for (let vr = 0; vr <= rows; vr++) {
      const sr = ((vr + rInt) % rows + rows) % rows;
      const dstY = vr * rowH + rowShiftPx;
      paintHalfBlockRow(ctx, grid[sr], dstY, Math.ceil(rowH) + 1, cInt, cols + 1, W + colW, colShiftPx, 0);
    }

    ctx.fillStyle = "rgba(5, 7, 13, " + scrimAlpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  function renderStandard(ctx, grid, W, H, now, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    const rowH = H / rows;
    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) {
      paintHalfBlockRow(ctx, grid[r], r * rowH, Math.ceil(rowH), 0, cols, W, 0, 0);
    }
    ctx.fillStyle = "rgba(5, 7, 13, " + scrimAlpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  function renderHackerScroll(ctx, grid, W, H, scrollRows, isSurging, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    const targetRowH = Math.max(4, Math.min(12, Math.round((W / cols) * 2)));
    const visRows = Math.max(12, Math.ceil(H / targetRowH));
    const offset = ((Math.floor(scrollRows) % rows) + rows) % rows;

    ctx.fillStyle = "#04080b";
    ctx.fillRect(0, 0, W, H);

    for (let vr = 0; vr < visRows; vr++) {
      const srcRow = (vr + offset) % rows;
      paintHalfBlockRow(ctx, grid[srcRow], vr * targetRowH, targetRowH, 0, cols, W, 0, 0);
    }

    if (isSurging) {
      ctx.fillStyle = "rgba(0, 240, 255, 0.14)";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "rgba(4, 7, 12, " + Math.max(0.35, scrimAlpha - (isSurging ? 0.14 : 0)).toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  function renderGlitchFreeform(ctx, grid, W, H, tick, seed, intensity, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    ctx.fillStyle = "#07030a";
    ctx.fillRect(0, 0, W, H);

    let y = 0;
    let bandIdx = 0;
    const baseRowH = Math.max(4, Math.round((W / cols) * 1.9));

    while (y < H && bandIdx < 48) {
      const h = ((bandIdx * 73856093) ^ (tick * 19349663) ^ (seed * 83492791)) >>> 0;
      const chunkLines = 2 + (h % 7);
      const srcStart = (Math.floor(tick * (1 + (h % 3))) + (h % rows)) % rows;

      const scaleRoll = (h >> 4) % 10;
      let yScale = 1.0;
      if (scaleRoll <= 1) yScale = 0.55;
      else if (scaleRoll >= 8) yScale = 1.85;
      else if (scaleRoll === 7) yScale = 1.35;

      const cropRoll = (h >> 8) % 5;
      const cropCols = cropRoll === 0 ? Math.max(24, Math.floor(cols * 0.65)) : cols;
      const srcColStart = cropRoll === 0 ? ((h >> 12) % Math.max(1, cols - cropCols)) : 0;
      const tearDir = ((h >> 15) % 2 === 0) ? 1 : -1;
      const maxShift = Math.round(W * 0.16 * intensity);
      const xShift = ((h >> 16) % 3 === 0) ? (tearDir * ((h >> 18) % Math.max(2, maxShift))) : 0;

      const rowH = Math.max(2, baseRowH * yScale);
      for (let i = 0; i < chunkLines && y < H; i++) {
        const sr = (srcStart + i) % rows;
        paintHalfBlockRow(ctx, grid[sr], y, Math.ceil(rowH), srcColStart, cropCols, W, xShift, 0);
        y += rowH;
      }

      if ((h % 13) === 0 && y < H) {
        ctx.fillStyle = (h % 2 === 0) ? "rgba(255, 0, 85, 0.36)" : "rgba(0, 240, 255, 0.30)";
        ctx.fillRect(0, Math.max(0, y - 3), W, 3);
      }
      bandIdx++;
    }

    ctx.fillStyle = "rgba(8, 3, 12, " + scrimAlpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  function resizeBgCanvas(canvas, container) {
    if (!canvas || !container) return null;
    const w = Math.max(200, Math.min(480, container.clientWidth || 440));
    const h = Math.max(240, Math.min(960, container.clientHeight || 820));
    const cw = Math.round(w * 0.75);
    const ch = Math.round(h * 0.75);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    return { cw, ch };
  }

  function tick(gameState, now) {
    const ts = now || performance.now();
    state.tickCount++;
    syncPhase(gameState);

    // 1. Main Shell Background (#canvas-shell-bg)
    const shell = document.getElementById("shell") || document.getElementById("app-shell");
    const shellCv = document.getElementById("canvas-shell-bg");
    if (shell && shellCv) {
      const dims = resizeBgCanvas(shellCv, shell);
      const ctx = dims && shellCv.getContext("2d");
      if (ctx) {
        const phase = (gameState && gameState.phase) || "SPLASH";
        const isDamageFlash = !!(phase === "BATTLE" && ts < state.damageGlitchUntil);
        const isSurging = !!(phase === "BATTLE" && ts < state.hackSurgeUntil);

        if (isDamageFlash) {
          const gGrid = requestAsset(state.damageGlitchPath);
          if (gGrid) {
            renderGlitchFreeform(ctx, gGrid, dims.cw, dims.ch, state.tickCount, state.glitchSeed, 1.35, 0.42);
            ctx.fillStyle = "rgba(255, 0, 85, 0.14)";
            ctx.fillRect(0, 0, dims.cw, dims.ch);
          }
        } else if (state.activeKind === "anim" && state.activeAnimScene) {
          const animRes = resolveAnimFrame(state.activeAnimScene, state.activeAnimStartMs, ts);
          const isHeroSplash = (phase === "SPLASH" || phase === "ACT_SPLASH");
          const scrim = isHeroSplash ? 0.24 : (phase === "TITLE" ? 0.48 : 0.56);

          if (animRes.canvas) {
            ctx.fillStyle = "#04060c";
            ctx.fillRect(0, 0, dims.cw, dims.ch);
            drawCoverCanvas(ctx, animRes.canvas, dims.cw, dims.ch);

            // Apply heavy glitch mask on final 4 frames (f27..f30) + wrap snap to hide loop seam
            const ambientLvl = phase === "ACT_SPLASH"
              ? Math.max(1, Number((gameState && (gameState.actSplashNum || gameState.act)) || 1)) * 0.55
              : (phase === "SPLASH" ? 0.45 : 0.20);
            applyAnimLoopGlitch(shellCv, ctx, ts, animRes.seamGlitch, ambientLvl);

            ctx.fillStyle = "rgba(5, 7, 13, " + scrim.toFixed(2) + ")";
            ctx.fillRect(0, 0, dims.cw, dims.ch);
          } else {
            // Instant fallback while Frame 1 streams in
            const fbGrid = requestAsset(state.activePath || state.splashPath);
            if (fbGrid) renderStandard(ctx, fbGrid, dims.cw, dims.ch, ts, scrim);
          }
        } else {
          const grid = requestAsset(state.activePath);
          const isSplash = phase === "SPLASH" || phase === "ACT_SPLASH";
          const scrim = isSplash ? 0.30 : 0.62;
          if (grid) {
            if (state.activeKind === "hacker") {
              const rhythmAdd = state.rhythmBoostTier >= 3 ? 1.25 : (state.rhythmBoostTier === 2 ? 0.55 : (state.rhythmBoostTier === 1 ? 0.2 : 0));
              const step = (isSurging ? (1 + state.hackSurgeExtraLines) : 0.55) + rhythmAdd;
              state.scrollOffset += step;
              renderHackerScroll(ctx, grid, dims.cw, dims.ch, state.scrollOffset, isSurging, scrim);
            } else if (state.activeKind === "glitch") {
              renderGlitchFreeform(ctx, grid, dims.cw, dims.ch, state.tickCount, state.glitchSeed, 1.0, scrim);
            } else if (isMikoshiPath(state.activePath)) {
              if (state.mikoshiForPath !== state.activePath) rollMikoshiDirection(state.activePath);
              state.mikoshiX += state.mikoshiDx;
              state.mikoshiY += state.mikoshiDy;
              renderMikoshiScroll(ctx, grid, dims.cw, dims.ch, state.mikoshiX, state.mikoshiY, scrim);
            } else {
              renderStandard(ctx, grid, dims.cw, dims.ch, ts, scrim);
            }
          }
        }
      }
    }

    // 2. V Inspection Window Glitch Background (#canvas-char-bg inside open #drawer-char)
    const charDrawer = document.getElementById("drawer-char");
    const charCv = document.getElementById("canvas-char-bg");
    if (charDrawer && charDrawer.classList.contains("open") && charCv) {
      const box = charCv.parentElement;
      const dims = resizeBgCanvas(charCv, box);
      const ctx = dims && charCv.getContext("2d");
      if (ctx) {
        if (!state.charGlitchPath) onCharModalOpen();
        const cg = requestAsset(state.charGlitchPath);
        if (cg) {
          const slowTick = Math.floor(state.tickCount / 2);
          renderGlitchFreeform(ctx, cg, dims.cw, dims.ch, slowTick, state.glitchSeed + 5, 0.85, 0.72);
        }
      }
    }
  }

  return {
    syncPhase,
    rerollForReboot,
    listAnimatedScenes,
    previewAnimatedScene,
    onCharModalOpen,
    setRhythmBoost,
    triggerHackSurge,
    triggerDamageGlitch,
    getHeaderGrid,
    getSplashBgGrid,
    tick
  };
})();
