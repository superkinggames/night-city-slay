// ============================================================================
// NIGHT CITY SLAY // RUNTIME RENDERER & ASSET ORCHESTRATOR (src/render.js)
// Coordinates:
//   - window.RenderAssets (manifest fetch, asset cache, JSON/HTML grid parser,
//     shop/vehicle/tarot/cyberware canvas hydration)
//   - Opening Splash Screen (80x68 Half-Block placeholder -> auto-upgrades to
//     assets/ui/splash_screen_80x68.json once uploaded)
//   - Dynamic Colored ASCII District & Mission Location Banners (ANM-077)
//   - Live 90ms animation loop (Sprites, CellShaders, ActionOverlays,
//     CyberwareScreen, Obscured Enemy Intents ANM-075, Flatline ECG)
// ============================================================================
window.revealIntentsOverride = null;

window.RenderAssets = (function () {
  let manifest = null;
  const rawCache = new Map();
  const gridCache = new Map();
  const pendingFetches = new Map();
  const missingAssets = new Set();

  function encodeAssetPath(relPath) {
    return String(relPath || "")
      .split("/")
      .filter(Boolean)
      .map(seg => encodeURIComponent(seg))
      .join("/");
  }

  async function loadManifest() {
    if (manifest) return manifest;
    try {
      const res = await fetch("./data/manifest.json?v=" + Date.now());
      if (res.ok) manifest = await res.json();
    } catch (_) {}
    manifest = manifest || { assetsBaseUrl: "./assets/", ui: {}, districts: {}, hubs: {}, enemies: {}, portraits: {}, actions: {} };
    window.NCS_MANIFEST = manifest;
    return manifest;
  }

  function getManifest() {
    return manifest;
  }

  function getCachedAsset(relPath) {
    return rawCache.has(relPath) ? rawCache.get(relPath) : null;
  }

  function getCachedGrid(relPath) {
    return gridCache.has(relPath) ? gridCache.get(relPath) : null;
  }

  function parseHtmlToGrid(htmlStr) {
    try {
      const doc = new DOMParser().parseFromString(htmlStr, "text/html");
      const pre = doc.querySelector("pre") || doc.body;
      if (!pre) return null;
      const lines = [];
      let row = [];

      function pushText(txt, fg, bg) {
        for (let i = 0; i < txt.length; i++) {
          const ch = txt[i];
          if (ch === "\r") continue;
          if (ch === "\n") {
            lines.push(row);
            row = [];
          } else {
            row.push({ ch: ch, fg: fg || "#e6f4ff", bg: bg || null });
          }
        }
      }

      function walk(node, fg, bg) {
        if (!node) return;
        if (node.nodeType === 3) {
          pushText(node.nodeValue || "", fg, bg);
          return;
        }
        if (node.nodeType === 1) {
          if (node.tagName === "BR") {
            lines.push(row);
            row = [];
            return;
          }
          const st = node.getAttribute("style") || "";
          const mFg = st.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
          const mBg = st.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
          const nFg = mFg ? mFg[1].trim() : fg;
          const nBg = mBg ? mBg[1].trim() : bg;
          for (let i = 0; i < node.childNodes.length; i++) {
            walk(node.childNodes[i], nFg, nBg);
          }
        }
      }

      walk(pre, "#e6f4ff", null);
      if (row.length) lines.push(row);
      const nonEmpty = lines.filter(r => r.length > 0);
      if (!nonEmpty.length) return null;
      const maxCols = Math.max(...nonEmpty.map(r => r.length));
      return nonEmpty.map(r => {
        if (r.length < maxCols) {
          while (r.length < maxCols) r.push({ ch: " ", fg: "#e6f4ff", bg: null });
        }
        return r;
      });
    } catch (_) {
      return null;
    }
  }

  function wrapRowMatrix(rowsArr) {
    if (!Array.isArray(rowsArr) || !rowsArr.length) return null;
    const cols = Math.max.apply(null, rowsArr.map(r => (Array.isArray(r) ? r.length : 0)).concat([1]));
    const cells = rowsArr.map(r => {
      const out = [];
      for (let c = 0; c < cols; c++) {
        const cell = (r && r[c]) || {};
        out.push({ ch: cell.ch || " ", fg: cell.fg || "#e6f4ff", bg: cell.bg || null });
      }
      return out;
    });
    return { cols: cols, rows: cells.length, cells: cells };
  }

  function parseGrid(raw, relPath) {
    if (!raw) return null;
    // Primary path: use shared SpriteCanvas.parseHtmlToGrid so { cols, rows, cells } matches 1:1
    if (window.SpriteCanvas && typeof window.SpriteCanvas.parseHtmlToGrid === "function") {
      try {
        const g = window.SpriteCanvas.parseHtmlToGrid(raw, relPath || "SPRITE");
        if (g && Array.isArray(g.cells) && g.cells.length && g.cols > 0) return g;
      } catch (_) {}
    }
    const trimmed = String(raw).trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        const obj = JSON.parse(trimmed);
        if (Array.isArray(obj)) return wrapRowMatrix(obj);
        if (obj && Array.isArray(obj.grid)) return wrapRowMatrix(obj.grid);
        if (obj && Array.isArray(obj.cells)) return wrapRowMatrix(obj.cells);
      } catch (_) {}
    }
    if (trimmed.indexOf("<") !== -1) {
      return wrapRowMatrix(parseHtmlToGrid(trimmed));
    }
    return wrapRowMatrix(
      trimmed.split(/\r?\n/).map(line =>
        line.split("").map(ch => ({ ch: ch, fg: "#00f0ff", bg: null }))
      )
    );
  }

  async function fetchAsset(relPath) {
    if (!relPath || missingAssets.has(relPath)) return null;
    if (rawCache.has(relPath)) return rawCache.get(relPath);
    if (pendingFetches.has(relPath)) return pendingFetches.get(relPath);

    const base = (manifest && manifest.assetsBaseUrl) || "./assets/";
    const url = base + encodeAssetPath(relPath);
    const p = fetch(url)
      .then(res => {
        if (!res.ok) {
          missingAssets.add(relPath);
          return null;
        }
        return res.text();
      })
      .then(text => {
        pendingFetches.delete(relPath);
        if (text != null) {
          rawCache.set(relPath, text);
          const grid = parseGrid(text, relPath);
          if (grid) gridCache.set(relPath, grid);
        }
        return text;
      })
      .catch(() => {
        pendingFetches.delete(relPath);
        missingAssets.add(relPath);
        return null;
      });

    pendingFetches.set(relPath, p);
    return p;
  }

  function drawFallbackCanvas(canvas, label) {
    if (!canvas) return;
    const w = Math.max(80, canvas.clientWidth || 180);
    const h = Math.max(48, Math.round(w * 0.4));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#090A0F";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#00f0ff";
    ctx.font = '900 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(label || "[SPRITE]").slice(0, 26), w / 2, h / 2);
  }

  function drawGridToCanvas(canvas, grid, opts) {
    if (!canvas || !grid) return;
    const normalized = Array.isArray(grid) ? wrapRowMatrix(grid) : grid;
    if (!normalized || !Array.isArray(normalized.cells) || !normalized.cells.length) return;
    if (window.SpriteCanvas && typeof window.SpriteCanvas.draw === "function") {
      window.SpriteCanvas.draw(canvas, normalized, opts || {});
      return;
    }
    // Lightweight fallback half-block renderer if SpriteCanvas is absent
    const rowMatrix = normalized.cells;
    const rows = rowMatrix.length;
    const cols = normalized.cols || (Array.isArray(rowMatrix[0]) ? rowMatrix[0].length : 1);
    const sub = 4;
    if (canvas.width !== cols * sub || canvas.height !== rows * sub * 2) {
      canvas.width = cols * sub;
      canvas.height = rows * sub * 2;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#090A0F";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < rows; r++) {
      const rowArr = rowMatrix[r];
      if (!Array.isArray(rowArr)) continue;
      for (let c = 0; c < rowArr.length; c++) {
        const cell = rowArr[c];
        if (!cell) continue;
        const ch = cell.ch || " ";
        const fg = cell.fg || null;
        const bg = cell.bg || null;
        let top = bg, bot = bg;
        if (ch === "▀") { top = fg; bot = bg; }
        else if (ch === "▄") { top = bg; bot = fg; }
        else if (ch === "█") { top = fg; bot = fg; }
        if (top) { ctx.fillStyle = top; ctx.fillRect(c * sub, r * sub * 2, sub, sub); }
        if (bot) { ctx.fillStyle = bot; ctx.fillRect(c * sub, r * sub * 2 + sub, sub, sub); }
      }
    }
  }

  function drawAssetToCanvas(canvasIdOrEl, relPath, opts) {
    const canvas = (typeof canvasIdOrEl === "string") ? document.getElementById(canvasIdOrEl) : canvasIdOrEl;
    if (!canvas) return;
    if (!relPath) {
      drawFallbackCanvas(canvas, (opts && opts.fallback) || "[NO ART]");
      return;
    }
    const cachedGrid = getCachedGrid(relPath);
    if (cachedGrid) {
      drawGridToCanvas(canvas, cachedGrid, opts);
      return;
    }
    if (missingAssets.has(relPath)) {
      drawFallbackCanvas(canvas, (opts && opts.fallback) || relPath);
      return;
    }
    fetchAsset(relPath).then(() => {
      const g = getCachedGrid(relPath);
      const liveCanvas = (typeof canvasIdOrEl === "string") ? document.getElementById(canvasIdOrEl) : canvasIdOrEl;
      if (!liveCanvas) return;
      if (g) drawGridToCanvas(liveCanvas, g, opts);
      else drawFallbackCanvas(liveCanvas, (opts && opts.fallback) || relPath);
    });
  }

  function paintShopSprites(scopeEl) {
    const scope = scopeEl || document;
    const nodes = scope.querySelectorAll ? scope.querySelectorAll("canvas[data-shop-sprite]") : [];
    nodes.forEach(cv => {
      const rel = cv.getAttribute("data-shop-sprite");
      const fb = cv.getAttribute("data-shop-fallback") || "[ITEM]";
      if (rel) drawAssetToCanvas(cv, rel, { fallback: fb });
      else drawFallbackCanvas(cv, fb);
    });
  }

  return {
    encodeAssetPath,
    loadManifest,
    getManifest,
    getCachedAsset,
    getCachedGrid,
    parseGrid,
    fetchAsset,
    drawGridToCanvas,
    drawAssetToCanvas,
    paintShopSprites
  };
})();

(function () {
  let animTick = 0;
  let loopHandle = null;
  let tickerTimer = null;
  let splashPathActive = null;
  let splashGrid = null;

  function rollSplashAsset() {
    const manifest = window.RenderAssets.getManifest();
    const pool = (manifest && manifest.ui && Array.isArray(manifest.ui.splashPool) && manifest.ui.splashPool.length)
      ? manifest.ui.splashPool
      : ((manifest && manifest.ui && manifest.ui.splash) ? [manifest.ui.splash] : []);
    if (!pool.length) return;
    const filtered = pool.length > 1 && splashPathActive ? pool.filter(p => p !== splashPathActive) : pool;
    splashPathActive = filtered[Math.floor(Math.random() * filtered.length)];
    splashGrid = window.RenderAssets.getCachedGrid(splashPathActive);
    if (!splashGrid) {
      const target = splashPathActive;
      window.RenderAssets.fetchAsset(target).then(() => {
        if (splashPathActive === target) {
          splashGrid = window.RenderAssets.getCachedGrid(target);
        }
      });
    }
  }

  function pickEnemySpritePath(enemy, manifest) {
    if (!enemy) return null;
    if (enemy.portraitAsset) return enemy.portraitAsset;
    if (!manifest) return null;

    // Prefer uploaded gang unit portraits for Normal/Elite if available
    const pPool = manifest.portraits && manifest.portraits[enemy.faction];
    if (Array.isArray(pPool) && pPool.length) {
      const idx = Math.abs(enemy.portraitVariant || enemy.spriteVariant || 0) % pPool.length;
      return pPool[idx];
    }

    // Fallback to faction logos
    const fMap = manifest.enemies && manifest.enemies[enemy.faction];
    if (fMap) {
      const tierEntry = fMap[enemy.tier] || fMap.NORM;
      if (Array.isArray(tierEntry) && tierEntry.length) {
        return tierEntry[Math.abs(enemy.spriteVariant || 0) % tierEntry.length];
      }
      if (typeof tierEntry === "string") return tierEntry;
    }
    return null;
  }

  function resolveBannerLabels(st) {
    if (!st) return { district: "NIGHT CITY", location: "BOOTING...", corner: "NCS.OS" };
    if (st.phase === "TITLE") {
      return { district: "NIGHT CITY", location: "CHOOSE YOUR LIFEPATH", corner: "ACT 1" };
    }
    const dist = st.district || "Watson";
    let loc = st.location || "Gig Board";
    if (st.phase === "BOARD") loc = "Gig Board";
    else if (st.phase === "BATTLE" && st.active && st.active.quest) {
      loc = st.active.quest.location || st.active.quest.name || dist;
    } else if (st.phase === "VICTORY_SCREEN") {
      loc = "Contract Victory";
    } else if (st.phase === "HUB") {
      const inside = st.hubSession && st.hubSession.inside;
      loc = inside || st.activeHub || "Night City Hubs";
    } else if (st.phase === "FLATLINE") {
      loc = "Signal Lost // Flatline";
    } else if (st.phase === "ACT_DONE") {
      loc = "Act 1 Complete";
    }
    return {
      district: dist,
      location: loc,
      corner: st.phase === "BATTLE" ? ("STAGE " + st.battleIdx + "/" + st.battleTotal) : "ACT 1"
    };
  }

  function renderDynamicBanners(st, now) {
    if (!st || st.phase === "SPLASH" || !window.BannerRenderer) return;
    const labels = resolveBannerLabels(st);
    window.BannerRenderer.drawBanner("canvas-header", labels.district, {
      district: labels.district,
      subText: labels.location,
      cornerTag: labels.corner,
      now: now
    });
    window.BannerRenderer.drawBanner("canvas-district", labels.location, {
      district: labels.district,
      subText: labels.location,
      isSub: true,
      now: now
    });
  }

  function renderSplashCanvas(now) {
    const cv = document.getElementById("canvas-splash");
    if (!cv || !window.BannerRenderer) return;
    if (!splashPathActive) rollSplashAsset();
    if (!splashGrid && splashPathActive) {
      splashGrid = window.RenderAssets.getCachedGrid(splashPathActive);
    }
    window.BannerRenderer.drawSplash(cv, now, splashGrid);
  }

  function drawActiveCanvases(st, now) {
    const manifest = window.RenderAssets.getManifest();
    if (!st) return;

    if (st.phase === "SPLASH") {
      renderSplashCanvas(now);
      return;
    }

    renderDynamicBanners(st, now);

    // V Avatar (Board / Battle / Hub)
    const vPath = manifest && manifest.ui && manifest.ui.v_avatar;
    if (vPath && document.getElementById("canvas-v")) {
      window.RenderAssets.drawAssetToCanvas("canvas-v", vPath, {
        unitId: "player-v",
        hp: st.hp,
        maxHp: st.maxHp,
        status: st.playerStatus,
        weatheringStyle: st.weatheringStyle,
        weatheringSeed: st.weatheringSeed,
        maskDark: true,
        minLuma: 30,
        now: now
      });
    }

    if (st.phase === "TITLE") {
      if (vPath && document.getElementById("canvas-title-v")) {
        window.RenderAssets.drawAssetToCanvas("canvas-title-v", vPath, { unitId: "title-v", now: now });
      }
      if (window.TitleScreen && typeof window.TitleScreen.drawDossierBanner === "function") {
        window.TitleScreen.drawDossierBanner("canvas-lifepath-dossier", st.selectedLifepath || "Corpo", now);
      } else if (window.BannerRenderer) {
        window.BannerRenderer.drawBanner("canvas-lifepath-dossier", (st.selectedLifepath || "Corpo") + " DOSSIER", {
          district: st.selectedLifepath === "Nomad" ? "Badlands" : (st.selectedLifepath === "Street Kid" ? "Heywood" : "City Center"),
          now: now
        });
      }
    }

    if (st.phase === "BATTLE" && Array.isArray(st.enemies) && st.enemies.length) {
      const target = st.enemies[st.targetIdx] || st.enemies[0];
      const ePath = pickEnemySpritePath(target, manifest);
      window.RenderAssets.drawAssetToCanvas("canvas-enemy", ePath, {
        unitId: "enemy-" + target.id,
        hp: target.hp,
        maxHp: target.maxHp,
        isDead: target.hp <= 0,
        status: target.status,
        weatheringStyle: target.weatheringStyle,
        weatheringSeed: target.weatheringSeed,
        maskDark: true,
        minLuma: 30,
        fallback: (target && target.name) || "[HOSTILE]",
        now: now
      });
    }

    if (st.phase === "VICTORY_SCREEN" && manifest && manifest.ui && manifest.ui.victory) {
      window.RenderAssets.drawAssetToCanvas("canvas-victory", manifest.ui.victory, { unitId: "victory-banner", now: now });
    }

    if (st.phase === "FLATLINE" && manifest && manifest.ui && manifest.ui.defeat) {
      window.RenderAssets.drawAssetToCanvas("canvas-defeat", manifest.ui.defeat, { unitId: "defeat-banner", now: now });
    }

    if (st.phase === "HUB") {
      const sess = st.hubSession || {};
      if (!sess.inside && manifest && manifest.hubs) {
        const hubCfg = manifest.hubs[st.activeHub];
        if (hubCfg && hubCfg.header && document.getElementById("canvas-hub-header")) {
          window.RenderAssets.drawAssetToCanvas("canvas-hub-header", hubCfg.header, { unitId: "hub-hdr", now: now });
        }
        if (st.activeHub !== "The Garage" && hubCfg && hubCfg.sprite && document.getElementById("canvas-hub-sprite")) {
          window.RenderAssets.drawAssetToCanvas("canvas-hub-sprite", hubCfg.sprite, { unitId: "hub-spr", now: now });
        }
      }
      if (sess.inside === "Viktor's Clinic" && window.CyberwareScreen) {
        window.CyberwareScreen.tick(now);
      }
    }
  }

  function animateLiveDom(st, now) {
    if (!st) return;

    // ANM-075: Live scrolling cryptic glyph glitch on obscured enemy intents
    if (st.phase === "BATTLE" && window.RenderViews && window.RenderViews.formatObscuredIntent) {
      document.querySelectorAll('.enemy-intent-line[data-obscured-intent="1"]').forEach(el => {
        const kind = el.getAttribute("data-intent-kind") || "ATTACK";
        const seed = Number(el.getAttribute("data-intent-seed")) || 1;
        el.textContent = "INTENT: " + window.RenderViews.formatObscuredIntent(kind, animTick, seed);
      });
    }

    // Flatline ECG animation
    if (st.phase === "FLATLINE" && window.ECG_FRAMES && window.ECG_FRAMES.length) {
      const ecg = document.getElementById("flatline-ecg");
      if (ecg) ecg.textContent = window.ECG_FRAMES[animTick % window.ECG_FRAMES.length];
    }

    // Cyberware Screen animated background (inside Char Modal or Viktor's Clinic)
    if (window.CyberwareScreen && document.getElementById("canvas-cw-bg")) {
      window.CyberwareScreen.tick(now);
    }

    // Sync topbar track label if GameMusic is present
    const trackEl = document.getElementById("topbar-track");
    if (trackEl && window.GameMusic && typeof window.GameMusic.getStatusLabel === "function") {
      trackEl.textContent = window.GameMusic.getStatusLabel();
    }
  }

  window.fireVfx = function (layerId, boxId, kind, isCrit) {
    const layer = document.getElementById(layerId);
    const box = document.getElementById(boxId);
    if (layer) {
      const reg = (window.VFX_REGISTRY && window.VFX_REGISTRY[kind]) || { text: ">> HIT <<", color: "#00f0ff" };
      layer.textContent = reg.text || ">> HIT <<";
      layer.style.color = reg.color || "#00f0ff";
      layer.classList.remove("go");
      void layer.offsetWidth;
      layer.classList.add("go");
    }
    if (box) {
      box.classList.remove("shake-now", "crit-flash");
      void box.offsetWidth;
      box.classList.add("shake-now");
      if (isCrit) box.classList.add("crit-flash");
    }
  };

  window.startBattleTicker = function (text, tone) {
    const el = document.getElementById("battle-ticker");
    if (!el) return;
    if (tickerTimer) clearInterval(tickerTimer);
    el.className = "battle-ticker ticker-" + (tone || "cyan") + " is-typing";
    const full = String(text || "");
    let pos = 0;
    el.textContent = "";
    tickerTimer = setInterval(() => {
      pos += 2;
      el.textContent = full.slice(0, pos);
      if (pos >= full.length) {
        clearInterval(tickerTimer);
        tickerTimer = null;
        el.classList.remove("is-typing");
      }
    }, 24);
  };

  window.rebootToTitle = function () {
    rollSplashAsset();
    if (window.BgEngine) window.BgEngine.rerollForReboot();
    if (typeof makeState === "function") {
      window.state = makeState("Corpo", { skipSplash: true });
    }
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.syncToState(window.state);
    window.renderApp();
  };

  window.renderApp = function () {
    const st = window.state;
    const RV = window.RenderViews;
    if (!st || !RV) return;
    const now = performance.now();
    const manifest = window.RenderAssets.getManifest();

    const shell = document.getElementById("app-shell");
    const hdrBox = document.getElementById("hdr-box");
    const beltBox = document.getElementById("belt-box");
    const logBox = document.getElementById("log-box");
    const screenRoot = document.getElementById("screen-root");
    const runStrip = document.getElementById("run-strip");

    const isSplash = st.phase === "SPLASH";
    if (shell) {
      shell.classList.toggle("flatline-mode", st.phase === "FLATLINE");
      shell.classList.toggle("phase-battle", st.phase === "BATTLE");
    }
    if (hdrBox) hdrBox.classList.toggle("hidden", isSplash);
    if (beltBox) beltBox.classList.toggle("hidden", isSplash || st.phase === "TITLE");
    if (logBox) logBox.classList.toggle("hidden", isSplash || st.phase === "TITLE");
    if (runStrip) runStrip.textContent = RV.renderRunStripText(st);

    if (screenRoot) {
      if (st.phase === "SPLASH") screenRoot.innerHTML = RV.renderSplashHtml();
      else if (st.phase === "TITLE") screenRoot.innerHTML = RV.renderTitleDossierHtml(st);
      else if (st.phase === "BOARD") screenRoot.innerHTML = RV.renderBoardHtml(st, now);
      else if (st.phase === "BATTLE") screenRoot.innerHTML = RV.renderBattleHtml(st, now, animTick);
      else if (st.phase === "VICTORY_SCREEN") screenRoot.innerHTML = RV.renderVictoryHtml(st);
      else if (st.phase === "HUB") screenRoot.innerHTML = RV.renderHubHtml(st, manifest, now);
      else if (st.phase === "FLATLINE") screenRoot.innerHTML = RV.renderFlatlineHtml();
      else if (st.phase === "ACT_DONE") screenRoot.innerHTML = RV.renderActDoneHtml(st);
    }

    // Belt Grid
    const beltGrid = document.getElementById("belt-grid");
    if (beltGrid && !isSplash && st.phase !== "TITLE") {
      beltGrid.className = "belt-grid" + (st.belt && st.belt.length >= 5 ? " belt-cols-5" : "");
      beltGrid.innerHTML = RV.renderBeltHtml(st);
    }

    // Plain Static Telemetry Log
    const logOut = document.getElementById("log-out");
    if (logOut && Array.isArray(st.logs)) {
      logOut.textContent = st.logs.slice(0, 30).join("\n");
    }

    // Sync & paint dynamic screen backgrounds + active canvases
    if (window.BgEngine) window.BgEngine.syncPhase(st);
    if (window.BgEngine) window.BgEngine.tick(st, now);
    drawActiveCanvases(st, now);
    window.RenderAssets.paintShopSprites(screenRoot || document);
    if (st.phase === "HUB" && st.hubSession && st.hubSession.inside === "Viktor's Clinic" && window.CyberwareScreen) {
      window.CyberwareScreen.mount(screenRoot);
    }
  };

  function startRenderLoop() {
    if (loopHandle) clearInterval(loopHandle);
    loopHandle = setInterval(() => {
      animTick++;
      const st = window.state;
      if (!st) return;
      const now = performance.now();
      if (window.BgEngine) window.BgEngine.tick(st, now);
      drawActiveCanvases(st, now);
      animateLiveDom(st, now);
    }, 90);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await window.RenderAssets.loadManifest();
    if (!window.state && typeof makeState === "function") {
      window.state = makeState("Corpo"); // starts on SPLASH
    }
    if (window.UIControls && typeof window.UIControls.init === "function") {
      window.UIControls.init();
    }
    window.renderApp();
    startRenderLoop();
  });
})();
