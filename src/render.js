// ============================================================================
// NIGHT CITY SLAY // CANVAS ORCHESTRATOR, ASSET LOADER & LIVE LOOP (src/render.js)
// Delegating HTML templates to window.RenderViews (src/render_views.js) &
// window.HubViews (src/hub_views.js).
//
// Build Updates Included:
//   - Segment-safe subfolder fetchAsset() supporting assets/items/,
//     assets/cyberware/, and assets/tarot/ without %2F encoding errors
//   - ANM-057 Strictly Static Portrait Damage Weathering (animated: false at
//     ALL HP thresholds & Malfunction; scales only in static intensity as HP drops)
//   - Automatic ItemModal.renderShopCanvases() hydration for Viktor's Clinic
//     (22x16 Cyberware), Misty's Esoterica (36x18 Tarot) & Victory Tarot drops
//   - ANM-070 Staggered 8-12s Hand Card Title Glitch Sweep
//   - ANM-071 Level-Up V Avatar Pulse live expiry check
//   - Animated Dynamic Battle Telemetry Ticker beside TURN X + plain static log
//   - 7-Track 8-Bit Music sync + topbar track/volume readout bridge
// ============================================================================
let manifest = null;
const assetCache = {};
let tick = 0;

// Dynamic Battle Telemetry Ticker state (Hostiles header left slot)
let tickerTimer = null;
let tickerFullText = "";
let tickerCurrentText = "";
let tickerTone = "cyan";

// ANM-070: Per-card staggered 8-12s Hand Card title glitch schedule
const cardGlitchSched = {};

const STUDIO_BRIDGE_KEY = "ncs_studio_live_bridge";
window.studioOverrides = {};
window.weatheringOverride = { mode: "auto", animated: false };

function escLog(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function encodeAssetPath(relPath) {
  return String(relPath || "")
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
}

function loadStudioBridge() {
  try {
    const raw = localStorage.getItem(STUDIO_BRIDGE_KEY);
    if (!raw) {
      window.studioOverrides = {};
    } else {
      const parsed = JSON.parse(raw);
      window.studioOverrides = (parsed && typeof parsed === "object") ? parsed : {};
    }
  } catch (_) {
    window.studioOverrides = {};
  }
  const pill = document.getElementById("studio-live-pill");
  const count = Object.keys(window.studioOverrides).length;
  if (pill) {
    pill.classList.toggle("hidden", count === 0);
    pill.textContent = count > 0 ? ("STUDIO:LIVE(" + count + ")") : "STUDIO:LIVE";
  }
}

window.clearStudioBridge = function () {
  try { localStorage.removeItem(STUDIO_BRIDGE_KEY); } catch (_) {}
  window.studioOverrides = {};
  loadStudioBridge();
  if (window.renderApp) window.renderApp();
};

window.addEventListener("storage", function (e) {
  if (e.key === STUDIO_BRIDGE_KEY) {
    loadStudioBridge();
    if (window.SpriteCanvas && typeof window.SpriteCanvas.invalidateKey === "function") {
      ["studio:header", "studio:district", "studio:enemy", "studio:v_avatar", "studio:victory", "studio:defeat"].forEach(k => {
        window.SpriteCanvas.invalidateKey(k);
      });
    }
    if (typeof logMsg === "function") logMsg(">> STUDIO BRIDGE: Live sprite updated!");
    if (window.renderApp) window.renderApp();
  }
});

async function fetchAsset(filename) {
  if (!filename) return null;
  if (assetCache[filename]) return assetCache[filename];
  const base = (manifest && manifest.assetsBaseUrl) ? manifest.assetsBaseUrl : "./assets/";
  try {
    const res = await fetch(base + encodeAssetPath(filename));
    if (!res.ok) return null;
    const text = await res.text();
    assetCache[filename] = text;
    return text;
  } catch (_) {
    return null;
  }
}

// Shared asset helper for ItemModal, CharModal, Hub shops & FX Lab
window.RenderAssets = {
  fetchAsset: fetchAsset,
  getCachedAsset: function (filename) { return filename ? (assetCache[filename] || null) : null; },
  getCachedGrid: function (filename) {
    if (!filename || !assetCache[filename] || !window.SpriteCanvas) return null;
    return window.SpriteCanvas.getGrid("asset:" + filename, assetCache[filename], filename);
  },
  getManifest: function () { return manifest; }
};

// Opening Splash & Act 1/2/3 Splash Screen randomizers (follow identical pool/no-repeat rules)
let splashPathActive = null;
let splashGrid = null;
const actSplashPathActive = {};
const actSplashGridCache = {};

function rollSplashAsset() {
  const pool = (manifest && manifest.ui && Array.isArray(manifest.ui.splashPool) && manifest.ui.splashPool.length)
    ? manifest.ui.splashPool
    : ((manifest && manifest.ui && manifest.ui.splash) ? [manifest.ui.splash] : []);
  if (!pool.length) return;
  const filtered = (pool.length > 1 && splashPathActive) ? pool.filter(p => p !== splashPathActive) : pool;
  splashPathActive = filtered[Math.floor(Math.random() * filtered.length)];
  splashGrid = window.RenderAssets.getCachedGrid(splashPathActive);
  if (!splashGrid) {
    const target = splashPathActive;
    fetchAsset(target).then(raw => {
      if (raw && splashPathActive === target) {
        splashGrid = window.RenderAssets.getCachedGrid(target);
        drawAllCanvases();
      }
    });
  }
}

function rollActSplashAsset(actNum) {
  const key = String(Math.max(1, Math.min(3, Number(actNum) || 1)));
  const pools = (manifest && manifest.ui && manifest.ui.actSplashPools) ? manifest.ui.actSplashPools : null;
  const pool = (pools && Array.isArray(pools[key]) && pools[key].length)
    ? pools[key]
    : ((manifest && manifest.ui && Array.isArray(manifest.ui.splashPool)) ? manifest.ui.splashPool : []);
  if (!pool.length) return;
  const prev = actSplashPathActive[key];
  const filtered = (pool.length > 1 && prev) ? pool.filter(p => p !== prev) : pool;
  const picked = filtered[Math.floor(Math.random() * filtered.length)];
  actSplashPathActive[key] = picked;
  actSplashGridCache[key] = window.RenderAssets.getCachedGrid(picked);
  if (!actSplashGridCache[key]) {
    fetchAsset(picked).then(raw => {
      if (raw && actSplashPathActive[key] === picked) {
        actSplashGridCache[key] = window.RenderAssets.getCachedGrid(picked);
        drawAllCanvases();
      }
    });
  }
}
window.rollActSplashAsset = rollActSplashAsset;

// 30-Frame 80x22 Animated Hub Location Sprite Streamer (5 fps + f27-f30 loop-seam glitch)
const hubAnimSeqCache = {};
let activeHubAnimId = null;
let activeHubAnimStartMs = 0;

function buildHubAnimPaths(cfg) {
  if (!cfg || !cfg.dir || !cfg.prefix) return [];
  const count = cfg.count || 30;
  const suffix = cfg.suffix || "80x22";
  const out = [];
  for (let i = 1; i <= count; i++) {
    const num = i < 10 ? ("0" + i) : String(i);
    out.push(cfg.dir + "/" + cfg.prefix + "_f" + num + "_" + suffix + ".json");
  }
  return out;
}

function preloadHubAnimSequence(cfg) {
  if (!cfg || !cfg.id) return null;
  if (hubAnimSeqCache[cfg.id]) return hubAnimSeqCache[cfg.id];
  const paths = buildHubAnimPaths(cfg);
  const entry = {
    id: cfg.id,
    paths: paths,
    loaded: 0,
    total: paths.length,
    loading: true
  };
  hubAnimSeqCache[cfg.id] = entry;

  const concurrency = 6;
  let cursor = 0;
  async function worker() {
    while (cursor < paths.length) {
      const idx = cursor++;
      const raw = await fetchAsset(paths[idx]);
      if (raw) entry.loaded++;
    }
  }
  Promise.all(Array.from({ length: Math.min(concurrency, paths.length) }, worker)).then(() => {
    entry.loading = false;
  });
  return entry;
}

function resolveAnimatedHubFrame(hubKey, cfg, nowMs) {
  if (!cfg || !cfg.id) return null;
  const entry = hubAnimSeqCache[cfg.id] || preloadHubAnimSequence(cfg);
  if (!entry || !entry.paths.length) return null;

  if (activeHubAnimId !== cfg.id) {
    activeHubAnimId = cfg.id;
    activeHubAnimStartMs = nowMs;
  }

  const fps = cfg.fps || 5;
  const total = entry.total || 30;
  const elapsedFrames = Math.max(0, Math.floor(((nowMs - activeHubAnimStartMs) * fps) / 1000));
  const idx = elapsedFrames % total;
  const loopCount = Math.floor(elapsedFrames / total);

  // Same f27..f30 + wrap-in loop-seam glitch mask curve as BgEngine splash backgrounds
  let seamGlitch = 0;
  const distFromEnd = (total - 1) - idx;
  if (distFromEnd === 0) seamGlitch = 1.00;
  else if (distFromEnd === 1) seamGlitch = 0.84;
  else if (distFromEnd === 2) seamGlitch = 0.56;
  else if (distFromEnd === 3) seamGlitch = 0.30;
  else if (loopCount > 0 && idx === 0) seamGlitch = 0.58;
  else if (loopCount > 0 && idx === 1) seamGlitch = 0.22;

  let chosenPath = assetCache[entry.paths[idx]] ? entry.paths[idx] : null;
  if (!chosenPath) {
    for (let d = 1; d < total; d++) {
      const b = (idx - d + total) % total;
      if (assetCache[entry.paths[b]]) { chosenPath = entry.paths[b]; break; }
      const f = (idx + d) % total;
      if (assetCache[entry.paths[f]]) { chosenPath = entry.paths[f]; break; }
    }
  }
  if (!chosenPath) return null;
  const grid = window.SpriteCanvas.getGrid("asset:" + chosenPath, assetCache[chosenPath], hubKey.toUpperCase());
  return { grid: grid, seamGlitch: seamGlitch };
}

function resolveDynamicBannerLabels(st) {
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
    loc = "Act " + (st.act || 1) + " Complete";
  }
  return {
    district: dist,
    location: loc,
    corner: st.phase === "BATTLE" ? ("ACT " + (st.act || 1) + " • " + st.battleIdx + "/" + st.battleTotal) : ("ACT " + (st.act || 1))
  };
}

async function loadManifestAndUi() {
  const pill = document.getElementById("hdr-pill");
  try {
    const res = await fetch("./data/manifest.json?v=" + Date.now());
    if (!res.ok) throw new Error("manifest HTTP " + res.status);
    manifest = await res.json();

    if (window.ActionOverlays && manifest.actions) {
      window.ActionOverlays.setCategories(manifest.actions);
    }
    if (window.GameMusic) {
      window.GameMusic.configureFromManifest(manifest);
      if (window.state) window.GameMusic.syncToState(window.state, manifest);
    }

    const corePreload = [
      manifest.ui && manifest.ui.header,
      manifest.ui && manifest.ui.lifepath_header,
      manifest.ui && manifest.ui.v_avatar,
      manifest.ui && manifest.ui.victory,
      manifest.ui && manifest.ui.defeat,
      manifest.ui && manifest.ui.cyberware_body,
      manifest.districts && manifest.districts.Watson,
      manifest.districts && manifest.districts.Japantown
    ].filter(Boolean);
    await Promise.all(corePreload.map(fetchAsset));
    rollSplashAsset();
    if (window.BoardMap && typeof window.BoardMap.preload === "function") window.BoardMap.preload();
    if (window.BgEngine && window.state) window.BgEngine.syncPhase(window.state);
    if (pill) pill.textContent = "ASSETS:OK";
    window.renderApp();

    preloadSecondaryAssets();
  } catch (err) {
    if (pill) pill.textContent = "ASSETS:LOCAL";
    if (typeof logMsg === "function") logMsg("Manifest fetch note: " + err.message);
  }
}

async function preloadSecondaryAssets() {
  if (!manifest) return;
  const secondaryFiles = [];
  if (manifest.hubs) {
    Object.keys(manifest.hubs).forEach(k => {
      const h = manifest.hubs[k];
      if (h.header) secondaryFiles.push(h.header);
      if (h.sprite) secondaryFiles.push(h.sprite);
      if (h.spriteAnim && h.spriteAnim.dir && h.spriteAnim.prefix) {
        secondaryFiles.push(h.spriteAnim.dir + "/" + h.spriteAnim.prefix + "_f01_" + (h.spriteAnim.suffix || "80x22") + ".json");
      }
    });
  }
  if (manifest.portraits) {
    Object.keys(manifest.portraits).forEach(fac => {
      const list = manifest.portraits[fac];
      if (Array.isArray(list)) list.forEach(f => secondaryFiles.push(f));
    });
  }
  const actionFiles = [];
  if (manifest.actions) {
    Object.keys(manifest.actions).forEach(cat => {
      const list = manifest.actions[cat];
      if (Array.isArray(list)) list.forEach(f => actionFiles.push(f));
      else if (list) actionFiles.push(list);
    });
  }

  await Promise.all(actionFiles.map(async fn => {
    const raw = await fetchAsset(fn);
    if (raw && window.SpriteCanvas && window.ActionOverlays) {
      const parsed = window.SpriteCanvas.parseHtmlToGrid(raw, "FX");
      window.ActionOverlays.registerGrid(fn, parsed);
    }
  }));

  if (manifest.ui && manifest.ui.actSplashPools) {
    Object.keys(manifest.ui.actSplashPools).forEach(k => {
      const arr = manifest.ui.actSplashPools[k];
      if (Array.isArray(arr) && arr.length) secondaryFiles.push(arr[0]);
    });
  }
  await Promise.all(secondaryFiles.map(fetchAsset));
  drawAllCanvases();
}

function getEnemyLogoAssetName(enemy) {
  if (!manifest || !manifest.enemies || !enemy) return null;
  const fac = manifest.enemies[enemy.faction] || manifest.enemies["Tyger Claws"];
  const slot = fac ? (fac[enemy.tier] || fac["NORM"]) : null;
  if (Array.isArray(slot)) return slot[(enemy.spriteVariant || 0) % slot.length];
  return slot;
}

function getEnemyPortraitAssetName(enemy) {
  if (!enemy) return null;
  if (enemy.portraitAsset) return enemy.portraitAsset;
  if (!manifest || !manifest.portraits) return null;
  const list = manifest.portraits[enemy.faction];
  if (!Array.isArray(list) || !list.length) return null;
  const idx = (typeof enemy.portraitVariant === "number" ? enemy.portraitVariant : (enemy.spriteVariant || 0)) % list.length;
  return list[idx];
}

function getActiveEnemyVisualFile(enemy, now) {
  const st = window.state;
  const logoFile = getEnemyLogoAssetName(enemy);
  if (st && st.battleIntroUntil && now < st.battleIntroUntil) {
    return logoFile;
  }
  const portraitFile = getEnemyPortraitAssetName(enemy);
  if (portraitFile) {
    if (!assetCache[portraitFile]) {
      fetchAsset(portraitFile).then(raw => { if (raw) drawAllCanvases(); });
      return logoFile;
    }
    return portraitFile;
  }
  return logoFile;
}

function getGridOrStudio(slotKey, fileKey, fallbackText) {
  const ov = window.studioOverrides && window.studioOverrides[slotKey];
  if (ov && Array.isArray(ov.grid) && window.SpriteCanvas && typeof window.SpriteCanvas.normalizeGridObject === "function") {
    return window.SpriteCanvas.normalizeGridObject(ov, fallbackText);
  }
  return window.SpriteCanvas.getGrid(fileKey || slotKey, fileKey ? assetCache[fileKey] : null, fallbackText);
}

// ANM-057: Strictly Static Progressive HP Damage Weathering on Portraits
// Grunge, Scratched Wear, and Rust & Corrosion NEVER animate on portraits —
// they only increase in static intensity/coverage as HP drops, masked to non-dark colors.
function resolveUnitDamageShaders(unit, isPlayer) {
  const ov = window.weatheringOverride || { mode: "auto", animated: false };
  if (ov.mode === "off") return [];
  if (ov.mode && ov.mode !== "auto") {
    const isDamageWear = (ov.mode === "grunge" || ov.mode === "wear" || ov.mode === "rust");
    return [{
      mode: ov.mode,
      intensity: 0.68,
      animated: isDamageWear ? false : !!ov.animated,
      seed: unit ? unit.weatheringSeed : 42,
      maskDark: true,
      minLuma: 30
    }];
  }
  if (!unit) return [];
  if (!isPlayer && unit.hp <= 0) return [];

  const hpPct = unit.hp / Math.max(1, unit.maxHp);
  const rolled = unit.weatheringStyle || "wear";
  const seed = unit.weatheringSeed || 42;
  const out = [];

  if (hpPct < 0.75) {
    // Progressive static intensity: 0.35 (<75%) -> 0.58 (<50%) -> 0.84 (<25%)
    const intensity = hpPct < 0.25 ? 0.84 : (hpPct < 0.50 ? 0.58 : 0.35);
    out.push({ mode: rolled, intensity: intensity, animated: false, seed: seed, maskDark: true, minLuma: 30 });
  }
  if (!isPlayer && unit.status && unit.status.MALFUNCTION && rolled !== "rust") {
    out.push({ mode: "rust", intensity: 0.50, animated: false, seed: seed + 19, maskDark: true, minLuma: 30 });
  }
  return out.slice(0, 2);
}

window.fitArt = function () {
  drawAllCanvases();
};

// ----------------------------------------------------------------------------
// ANIMATED DYNAMIC BATTLE TELEMETRY TICKER (Replaces "HOSTILES [TAP TO TARGET]")
// ----------------------------------------------------------------------------
function paintBattleTickerDom(isTyping) {
  const el = document.getElementById("battle-ticker");
  if (!el) return;
  el.textContent = tickerCurrentText || tickerFullText || "SYS.NET // HOSTILES LOCKED";
  el.className = "battle-ticker ticker-" + (tickerTone || "cyan") + (isTyping ? " is-typing" : "");
}

window.startBattleTicker = function (fullText, tone) {
  if (tickerTimer) {
    clearInterval(tickerTimer);
    tickerTimer = null;
  }
  tickerFullText = String(fullText || "SYS.NET // READY");
  tickerTone = tone || "cyan";
  let i = 0;
  tickerCurrentText = "";
  paintBattleTickerDom(true);

  tickerTimer = setInterval(() => {
    i += 2;
    if (i >= tickerFullText.length) {
      tickerCurrentText = tickerFullText;
      paintBattleTickerDom(false);
      clearInterval(tickerTimer);
      tickerTimer = null;
      return;
    }
    const glyphs = window.NCS_CRYPTIC || ["░", "▒", "▓"];
    const cursorGlyph = glyphs[i % glyphs.length];
    tickerCurrentText = tickerFullText.slice(0, i) + cursorGlyph;
    paintBattleTickerDom(true);
    if (i % 6 === 2 && window.GameAudio) {
      window.GameAudio.playEvent("ui_tick", { gainScale: 0.28 });
    }
  }, 24);
};

window.startDaemonTyping = function (fullText) {
  window.startBattleTicker(fullText, "cyan");
};

window.fireVfx = function (targetId, frameId, type, isCrit) {
  const reg = window.VFX_REGISTRY || {};
  const fx = reg[type] || { color: "#fcee0a", lines: ["[===>] >> HIT!"] };
  const targetEl = document.getElementById(targetId);
  const frameEl = document.getElementById(frameId);
  if (targetEl) {
    targetEl.style.color = fx.color;
    targetEl.style.textShadow = "0 0 10px " + fx.color + ", 0 0 2px #000";
    targetEl.textContent = fx.lines.join("\n");
    targetEl.classList.remove("go");
    void targetEl.offsetWidth;
    targetEl.classList.add("go");
  }
  if (frameEl) {
    frameEl.classList.remove("shake-now", "crit-flash");
    void frameEl.offsetWidth;
    frameEl.classList.add("shake-now");
    if (isCrit) frameEl.classList.add("crit-flash");
  }
};

// Bottom TELEMETRY log is strictly plain static action history (no animations)
function renderLog() {
  const st = window.state;
  const el = document.getElementById("log");
  if (!st || !el) return;
  el.innerHTML = st.logs.map(l => "<div>" + escLog(l) + "</div>").join("");
}
window.renderLogOnly = renderLog;

function updateLiveStatusBadges(now) {
  const st = window.state;
  const RV = window.RenderViews;
  if (!st || !RV) return;
  const ts = now || performance.now();
  document.querySelectorAll(".st-badge[data-status]").forEach(el => {
    const uKey = el.getAttribute("data-unit");
    const sKey = el.getAttribute("data-status");
    let map = null, atMap = null;
    if (uKey === "player-v") {
      map = st.playerStatus; atMap = st.playerStatusAt;
    } else if (uKey && uKey.indexOf("enemy-") === 0) {
      const eId = uKey.slice(6);
      const found = st.enemies.find(e => e.id === eId);
      if (found) { map = found.status; atMap = found.statusAt; }
    }
    if (!map || !map[sKey]) return;
    const badge = RV.formatBadgeLabel(sKey, map[sKey], atMap && atMap[sKey], ts);
    if (el.textContent !== badge.text) el.textContent = badge.text;
    el.classList.toggle("intro-active", badge.intro);
  });
}

// ANM-070: Hand Card Title Periodic Glitch Sweep (staggered every 8-12s per card)
function updateHandCardTitleGlitches(now) {
  const st = window.state;
  if (!st || st.phase !== "BATTLE") return;
  const glyphs = window.NCS_CRYPTIC || ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
  const frame = Math.floor(now / 90);

  document.querySelectorAll(".card-title-text[data-card-uid]").forEach(el => {
    if (el.getAttribute("data-relic-scramble") === "1") return;
    const uid = el.getAttribute("data-card-uid");
    const orig = el.getAttribute("data-orig-title") || "";
    if (!uid || !orig) return;

    let slot = cardGlitchSched[uid];
    if (!slot) {
      const firstDelay = 3200 + Math.floor(Math.random() * 8800);
      const dur = 440 + Math.floor(Math.random() * 240);
      slot = { nextStart: now + firstDelay, endAt: now + firstDelay + dur, seed: Math.floor(Math.random() * 999) };
      cardGlitchSched[uid] = slot;
    }

    if (now > slot.endAt) {
      const wait = 8000 + Math.floor(Math.random() * 4000);
      const dur = 440 + Math.floor(Math.random() * 240);
      slot.nextStart = now + wait;
      slot.endAt = slot.nextStart + dur;
      slot.seed = (slot.seed + 73) % 999;
    }

    if (now >= slot.nextStart && now <= slot.endAt) {
      const p = (now - slot.nextStart) / Math.max(1, slot.endAt - slot.nextStart);
      const chars = orig.split("");
      const sweepIdx = Math.floor(p * chars.length);
      for (let d = -1; d <= 1; d++) {
        const idx = sweepIdx + d;
        if (idx >= 0 && idx < chars.length && chars[idx] !== " ") {
          chars[idx] = glyphs[(idx + frame + slot.seed) % glyphs.length];
        }
      }
      const nextStr = chars.join("");
      if (el.textContent !== nextStr) el.textContent = nextStr;
      el.classList.add("title-glitching");
    } else {
      if (el.textContent !== orig) el.textContent = orig;
      el.classList.remove("title-glitching");
    }
  });
}

function drawAllCanvases(now) {
  const st = window.state;
  if (!st || !window.SpriteCanvas) return;
  const ts = now || performance.now();
  const isFlatline = st.phase === "FLATLINE";
  const isTitle = st.phase === "TITLE";
  const isSplash = st.phase === "SPLASH";
  const isActSplash = st.phase === "ACT_SPLASH";
  const bootP = (isTitle && window.TitleScreen) ? window.TitleScreen.getBootProgress(ts) : 1;

  // 0. Opening Splash Screen (80x86 uploaded JSONs from assets/splash/ -> fallback animated placeholder)
  if (isSplash) {
    const cv = document.getElementById("canvas-splash");
    if (cv && window.BannerRenderer) {
      if (!splashPathActive && manifest) rollSplashAsset();
      if (!splashGrid && splashPathActive) splashGrid = window.RenderAssets.getCachedGrid(splashPathActive);
      window.BannerRenderer.drawSplash(cv, ts, splashGrid, { actGlitchLevel: 0 });
    }
    return;
  }

  // 0b. Act 1 / 2 / 3 Splash Screen (same 80x86 splash rules + escalating glitch per Act: 1=Light, 2=Medium, 3=Heavy)
  if (isActSplash) {
    const cv = document.getElementById("canvas-act-splash");
    if (cv && window.BannerRenderer) {
      const actNum = Math.max(1, Math.min(3, Number(st.actSplashNum || st.act) || 1));
      const key = String(actNum);
      if (!actSplashPathActive[key] && manifest) rollActSplashAsset(actNum);
      if (!actSplashGridCache[key] && actSplashPathActive[key]) {
        actSplashGridCache[key] = window.RenderAssets.getCachedGrid(actSplashPathActive[key]);
      }
      window.BannerRenderer.drawSplash(cv, ts, actSplashGridCache[key] || null, {
        actGlitchLevel: actNum,
        actNum: actNum
      });
    }
    return;
  }

  // 1. Dynamic Colored ASCII District + Mission Location Banners (ANM-077)
  //    Replaces static NIGHT CITY SLAY banner with District (top) + Mission Location (sub)
  const distSlot = document.querySelector(".district-slot");
  if (distSlot) distSlot.classList.remove("hidden");

  if (window.BannerRenderer && !(window.studioOverrides && (window.studioOverrides.header || window.studioOverrides.district))) {
    const labels = resolveDynamicBannerLabels(st);
    window.BannerRenderer.drawBanner("canvas-header", labels.district, {
      district: labels.district,
      subText: labels.location,
      cornerTag: labels.corner,
      now: ts
    });
    window.BannerRenderer.drawBanner("canvas-district", labels.location, {
      district: labels.district,
      subText: labels.location,
      isSub: true,
      now: ts
    });
  } else {
    const hdrFile = manifest && manifest.ui ? manifest.ui.header : null;
    const hdrGrid = getGridOrStudio("header", hdrFile, "NIGHT CITY SLAY");
    window.SpriteCanvas.draw("canvas-header", hdrGrid, {
      now: ts, unitId: "header", flatlineTint: isFlatline, headerGlitchTear: true
    });
    const distName = st.district || "Watson";
    const distFile = manifest && manifest.districts ? (manifest.districts[distName] || manifest.districts.Watson) : null;
    const distGrid = getGridOrStudio("district", distFile, distName.toUpperCase());
    window.SpriteCanvas.draw("canvas-district", distGrid, {
      now: ts, unitId: "district", flatlineTint: isFlatline, headerGlitchTear: true
    });
  }

  // 3. Title Screen Interactive Lifepath Dossier + Reactive V Emblem
  if (isTitle && window.TitleScreen) {
    const selLp = st.selectedLifepath || "Corpo";
    const dossier = window.TitleScreen.getDossier(selLp);
    if (document.getElementById("canvas-lifepath-dossier")) {
      const dGrid = window.TitleScreen.buildDossierBannerGrid(selLp);
      window.SpriteCanvas.draw("canvas-lifepath-dossier", dGrid, {
        now: ts, unitId: "title-dossier", shaders: dossier.shaders, bootDissolve: bootP
      });
    }
    if (document.getElementById("canvas-title-v")) {
      const vFile = manifest && manifest.ui ? manifest.ui.v_avatar : null;
      const vGrid = getGridOrStudio("v_avatar", vFile, "V");
      window.SpriteCanvas.draw("canvas-title-v", vGrid, {
        now: ts, unitId: "title-v", shaders: dossier.vShaders, bootDissolve: bootP
      });
    }
  }

  // 3b. Job Board Automatic Half-Block GPS Map (BOARD phase)
  if (st.phase === "BOARD" && document.getElementById("canvas-board-map") && window.BoardMap) {
    window.BoardMap.draw("canvas-board-map", st, ts);
  }

  // 4. V Avatar (HUD)
  if (document.getElementById("canvas-v")) {
    const vFile = manifest && manifest.ui ? manifest.ui.v_avatar : null;
    const vGrid = getGridOrStudio("v_avatar", vFile, "V");
    window.SpriteCanvas.draw("canvas-v", vGrid, {
      now: ts, unitId: "player-v", status: st.playerStatus, shaders: resolveUnitDamageShaders(st, true)
    });
  }

  // 5. Enemy Sprite (Battle-Start 0.5-0.8s Faction Logo Flash -> Named/Faction Unit Portrait)
  if (document.getElementById("canvas-enemy") && st.phase === "BATTLE") {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const visualFile = getActiveEnemyVisualFile(target, ts);
    if (visualFile && !assetCache[visualFile]) fetchAsset(visualFile).then(r => { if (r) drawAllCanvases(); });
    const eGrid = getGridOrStudio("enemy", visualFile, target ? target.name : "HOSTILE");
    const enemySlotEl = document.getElementById("canvas-enemy").parentElement;
    const slotMaxH = (enemySlotEl && enemySlotEl.clientHeight > 40) ? enemySlotEl.clientHeight : 220;
    window.SpriteCanvas.draw("canvas-enemy", eGrid, {
      now: ts,
      unitId: target ? ("enemy-" + target.id) : "enemy-0",
      status: target ? target.status : {},
      isDead: target ? target.hp <= 0 : false,
      maxHeight: slotMaxH,
      pureBlackAlpha: 0.24,
      darkBgAlpha: 0.24,
      darkBgMaxLuma: 30,
      shaders: resolveUnitDamageShaders(target, false)
    });
  }

  // 6. Hubs (80x14 Header + optional 80x22 Exterior Sprite when on Hub Selector)
  if (st.phase === "HUB") {
    const insideHub = (st.hubSession && st.hubSession.inside) ? st.hubSession.inside : null;
    const hubKey = insideHub || st.activeHub || (st.hubs && st.hubs[0]) || "V's Apartment";
    const hubMeta = manifest && manifest.hubs ? manifest.hubs[hubKey] : null;
    if (document.getElementById("canvas-hub-header")) {
      const hhFile = hubMeta ? hubMeta.header : null;
      if (hhFile && !assetCache[hhFile]) fetchAsset(hhFile).then(r => { if (r) drawAllCanvases(); });
      const hhGrid = window.SpriteCanvas.getGrid(hhFile || ("hub_hdr_" + hubKey), hhFile ? assetCache[hhFile] : null, hubKey.toUpperCase());
      window.SpriteCanvas.draw("canvas-hub-header", hhGrid, { now: ts, unitId: "hub-header" });
    }
    if (document.getElementById("canvas-hub-sprite")) {
      const animCfg = hubMeta && hubMeta.spriteAnim ? hubMeta.spriteAnim : null;
      const animFrame = animCfg ? resolveAnimatedHubFrame(hubKey, animCfg, ts) : null;
      if (animFrame && animFrame.grid) {
        window.SpriteCanvas.draw("canvas-hub-sprite", animFrame.grid, {
          now: ts,
          unitId: "hub-sprite",
          loopSeamGlitch: animFrame.seamGlitch
        });
      } else {
        if (!animCfg) activeHubAnimId = null;
        let hsFile = hubMeta ? hubMeta.sprite : null;
        if (hubKey === "The Garage" && !hsFile && window.NCS_VEHICLES) {
          const av = window.NCS_VEHICLES.getActive(st);
          if (av && av.spriteAsset) hsFile = av.spriteAsset;
        }
        if (hsFile && !assetCache[hsFile]) fetchAsset(hsFile).then(r => { if (r) drawAllCanvases(); });
        const hsGrid = window.SpriteCanvas.getGrid(hsFile || ("hub_spr_" + hubKey), hsFile ? assetCache[hsFile] : null, hubKey.toUpperCase());
        window.SpriteCanvas.draw("canvas-hub-sprite", hsGrid, { now: ts, unitId: "hub-sprite" });
      }
    }
  }

  // 7. Victory Banner (ANM-046 Sparkle Sweep + Glitch Tear)
  if (document.getElementById("canvas-victory") && st.phase === "VICTORY_SCREEN") {
    const vicFile = manifest && manifest.ui ? manifest.ui.victory : null;
    const vicGrid = getGridOrStudio("victory", vicFile, "VICTORY");
    window.SpriteCanvas.draw("canvas-victory", vicGrid, {
      now: ts, unitId: "victory-banner", victorySparkle: true, headerGlitchTear: true
    });
  }

  // 8. Defeat Banner (Glitch Tear + Dead Glitch)
  if (document.getElementById("canvas-defeat") && st.phase === "FLATLINE") {
    const defFile = manifest && manifest.ui ? manifest.ui.defeat : null;
    const defGrid = getGridOrStudio("defeat", defFile, "FLATLINED");
    window.SpriteCanvas.draw("canvas-defeat", defGrid, {
      now: ts, unitId: "defeat-banner", isDead: true, headerGlitchTear: true
    });
  }
}

let lastSyncedBattleNonce = -1;

function buildEffectiveAudioManifest(st) {
  const baseAudio = (manifest && manifest.audio) ? manifest.audio : {};
  const tracks = Object.assign({}, baseAudio.tracks || {});
  const music = Object.assign({}, baseAudio.music || {});
  // Retire fractured_victory permanently — always route Victory to Neon Victory
  tracks.victory = "neon-victory_136B_Em_CAP8.json";
  tracks.victory_boss = "neon-victory_136B_Em_CAP8.json";
  music.victory = "neon-victory_136B_Em_CAP8.json";
  music.victory_boss = "neon-victory_136B_Em_CAP8.json";

  if (st && st.phase === "BATTLE" && st.battleTrackFile) {
    ["combat", "combat_tyger", "combat_japantown", "combat_arasaka", "boss"].forEach(k => {
      tracks[k] = st.battleTrackFile;
      music[k] = st.battleTrackFile;
    });
  }
  return Object.assign({}, manifest || {}, {
    audio: Object.assign({}, baseAudio, { tracks: tracks, music: music })
  });
}

function syncGameMusicForState(st) {
  if (!window.GameMusic || !st) return;
  const effMan = buildEffectiveAudioManifest(st);
  if (st.phase === "BATTLE" && (st.battleNonce || 0) !== lastSyncedBattleNonce) {
    lastSyncedBattleNonce = st.battleNonce || 0;
  }
  window.GameMusic.syncToState(st, effMan);
}

// Multi-Enemy ASCII Row Sweep / Blast / Shock / Hack Overlay Animator (all hit rows, selected or not)
const ROW_FX_FRAMES = {
  smg:       ["·==--»   *   »--==·", "  »--==· * ·==--»  ", "·--» * »--» * »--·"],
  heavy:     ["▓═╬═▓ [BRRRT] ▓═╬═▓", "═╬═▓═ [x4 MG] ═▓═╬═", "╬═▓═╬ [SWEEP] ╬═▓═╬"],
  blast:     ["░▒▓█  BLAST  █▓▒░", "▒▓█▓░  BOOM  ░▓█▓▒", "▓█▒░  SHOCK  ░▒█▓"],
  shock:     ["⚡~/\\/\\/\\~⚡ ARC", "⚡~\\/\\/\\/~⚡ ZAP", "⚡/\\/\\/\\/\\⚡ EMP"],
  contagion: ["☣ ░▒▓ SPREAD ▓▒░ ☣", "☣ ▒▓░ INFECT ░▓▒ ☣", "☣ ▓░▒ TOXIC ▒░▓ ☣"],
  ping:      ["◎━━━ PING ━━━◎", "◎ ━━ LOCK ━━ ◎", "◎━ SCANNING ━◎"],
  slash:     ["///  CLEAVE  ///", "  /// SLASH /// ", "//// BLEED ////"],
  slam:      ["((═  SLAM  ═))", "((( IMPACT )))", "((═ CRUSH ═))"],
  burn:      ["^~^ THERMAL ^~^", "~^~ IGNITE ~^~", "^~^  BURN  ^~^"],
  hack:      [">.. DAEMON ..<", ">> BREACH! <<", "0xFF UPLOAD 0x"],
  bullet:    ["---»  HIT  «---", " --» STRIKE «--", "---» IMPACT «---"]
};

function updateEnemyRowFxOverlays(now) {
  const st = window.state;
  if (!st || st.phase !== "BATTLE" || !st.enemyRowFx) return;
  const ts = now || performance.now();
  const map = st.enemyRowFx;

  document.querySelectorAll(".enemy-row[data-enemy-id]").forEach(row => {
    const eId = row.getAttribute("data-enemy-id");
    const fxEl = row.querySelector(".enemy-row-fx");
    if (!eId || !fxEl) return;
    const fx = map[eId];

    if (!fx || ts > (fx.startedAt + (fx.durationMs || 620))) {
      if (fx && ts > (fx.startedAt + (fx.durationMs || 620))) delete map[eId];
      if (fxEl.classList.contains("active")) {
        fxEl.className = "enemy-row-fx";
        fxEl.innerHTML = "";
        row.classList.remove("row-hit-flash", "row-hit-crit");
      }
      return;
    }

    if (ts < fx.startedAt) return; // Stagger wait

    const elapsed = ts - fx.startedAt;
    const frames = ROW_FX_FRAMES[fx.kind] || ROW_FX_FRAMES.smg;
    const fIdx = Math.floor(elapsed / 85) % frames.length;
    const ribbon = frames[fIdx];
    const dmgHtml = fx.dmgText
      ? ('<span class="row-dmg-pop' + (fx.isCrit ? " is-crit" : "") + '">' + escLog(fx.dmgText) + "</span>")
      : "";

    fxEl.className = "enemy-row-fx active fx-kind-" + (fx.kind || "smg") + (fx.isCrit ? " is-crit" : "");
    fxEl.innerHTML = '<span class="row-fx-ribbon">' + escLog(ribbon) + "</span>" + dmgHtml;
    row.classList.toggle("row-hit-flash", elapsed < 260);
    row.classList.toggle("row-hit-crit", !!fx.isCrit && elapsed < 360);
  });
}

window.renderApp = function () {
  const st = window.state;
  const RV = window.RenderViews;
  if (!st || !RV) return;

  const shell = document.getElementById("shell");
  const isFlatline = st.phase === "FLATLINE";
  const isTitle = st.phase === "TITLE";
  const isSplash = st.phase === "SPLASH";
  const isActSplash = st.phase === "ACT_SPLASH";
  const isAnySplash = isSplash || isActSplash;
  if (shell) {
    shell.classList.toggle("flatline-mode", isFlatline);
    shell.classList.toggle("phase-battle", st.phase === "BATTLE");
  }

  const hdrBox = document.getElementById("hdr-box");
  if (hdrBox) hdrBox.classList.toggle("hidden", isAnySplash);
  const beltBox = document.getElementById("belt-box");
  if (beltBox) beltBox.classList.toggle("hidden", isAnySplash || isTitle);
  const logBox = document.getElementById("log-box");
  if (logBox) logBox.classList.toggle("hidden", isAnySplash || isTitle);

  const pill = document.getElementById("hdr-pill");
  if (pill) {
    pill.textContent = isFlatline ? "FLATLINE!" : (manifest ? "ASSETS:OK" : "ASSETS:LOCAL");
    pill.style.color = isFlatline ? "var(--pink)" : "var(--green)";
  }

  const runStrip = document.getElementById("run-strip");
  if (runStrip) runStrip.textContent = RV.renderRunStripText(st);

  const beltEl = document.getElementById("belt");
  if (beltEl) {
    beltEl.classList.toggle("belt-cols-5", Array.isArray(st.belt) && st.belt.length >= 5);
    beltEl.innerHTML = RV.renderBeltHtml(st);
  }

  const now = performance.now();
  const v = document.getElementById("view");
  if (v) {
    if (isSplash) {
      v.innerHTML = RV.renderSplashHtml ? RV.renderSplashHtml() : RV.renderTitleDossierHtml(st);
    } else if (isActSplash) {
      v.innerHTML = RV.renderActSplashHtml ? RV.renderActSplashHtml(st) : RV.renderBoardHtml(st, now);
    } else if (isTitle) {
      v.innerHTML = RV.renderTitleDossierHtml(st);
    } else if (st.phase === "BOARD") {
      v.innerHTML = RV.renderBoardHtml(st, now);
    } else if (st.phase === "BATTLE") {
      const target = st.enemies[st.targetIdx] || st.enemies[0];
      const logoFile = getEnemyLogoAssetName(target);
      const portFile = getEnemyPortraitAssetName(target);
      if (logoFile && !assetCache[logoFile]) fetchAsset(logoFile).then(r => { if (r) drawAllCanvases(); });
      if (portFile && !assetCache[portFile]) fetchAsset(portFile).then(r => { if (r) drawAllCanvases(); });
      v.innerHTML = RV.renderBattleHtml(st, now, tick);
      paintBattleTickerDom(!!tickerTimer);
    } else if (st.phase === "VICTORY_SCREEN") {
      v.innerHTML = RV.renderVictoryHtml(st);
    } else if (st.phase === "HUB") {
      v.innerHTML = RV.renderHubHtml(st, manifest, now);
    } else if (st.phase === "FLATLINE") {
      v.innerHTML = RV.renderFlatlineHtml();
    } else {
      v.innerHTML = RV.renderActDoneHtml(st);
    }

    // Hydrate all 22x16 Cyberware & 36x18 Tarot canvases in Hub shops & Victory drops
    if (window.ItemModal && typeof window.ItemModal.renderShopCanvases === "function") {
      window.ItemModal.renderShopCanvases(v);
    }
    // Hydrate transparent 40x36 body cutout + live half-block red reticle backdrop if Cyberware Screen is present
    if (window.CyberwareScreen && typeof window.CyberwareScreen.mount === "function") {
      window.CyberwareScreen.mount(v);
    }
  }

  renderLog();
  if (window.BgEngine) { window.BgEngine.syncPhase(st); window.BgEngine.tick(st, now); }
  drawAllCanvases(now);
  updateEnemyRowFxOverlays(now);
  if (window.DamagePopups && typeof window.DamagePopups.syncLayer === "function") window.DamagePopups.syncLayer();
  if (window.CombatRhythm && typeof window.CombatRhythm.syncDom === "function") window.CombatRhythm.syncDom();
  if (window.GameMusic) syncGameMusicForState(st);
  if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
  if (window.SaveSystem && typeof window.SaveSystem.autoSave === "function") {
    window.SaveSystem.autoSave(st);
  }
};

window.rebootToTitle = function () {
  if (window.Modals && typeof window.Modals.closeAll === "function") window.Modals.closeAll();
  if (window.ItemModal && typeof window.ItemModal.close === "function") window.ItemModal.close();
  if (window.CharModal && typeof window.CharModal.close === "function") window.CharModal.close();
  rollSplashAsset();
  if (window.BgEngine) window.BgEngine.rerollForReboot();
  window.state = makeState("Corpo");
  if (window.TitleScreen) {
    window.TitleScreen.resetBootDissolve();
    window.TitleScreen.startBiosBootStream();
  }
  window.renderApp();
};

setInterval(() => {
  tick++;
  const now = performance.now();
  const spin = ["[|]", "[/]", "[-]", "[\\]"];
  const bs = document.getElementById("belt-spin");
  if (bs && tick % 2 === 0) bs.textContent = spin[(tick >> 1) % 4];

  const st = window.state;
  if (!st) return;

  if (window.BgEngine) window.BgEngine.tick(st, now);
  drawAllCanvases(now);
  updateLiveStatusBadges(now);
  updateHandCardTitleGlitches(now);
  updateEnemyRowFxOverlays(now);
  if (window.CyberwareScreen && typeof window.CyberwareScreen.tick === "function") {
    window.CyberwareScreen.tick(now);
  }

  if (st.phase === "BATTLE" && window.RenderViews && window.RenderViews.formatObscuredIntent) {
    document.querySelectorAll(".enemy-intent-line[data-obscured-intent='1']").forEach(el => {
      const kind = el.getAttribute("data-intent-kind") || "ATTACK";
      const seed = parseInt(el.getAttribute("data-intent-seed"), 10) || 1;
      const nextText = "INTENT: " + window.RenderViews.formatObscuredIntent(kind, tick, seed);
      if (el.textContent !== nextText) el.textContent = nextText;
    });
  }

  if (st.phase === "BATTLE" && window.SpriteFX) {
    document.querySelectorAll(".enemy-row.defeated").forEach(row => {
      const eId = row.getAttribute("data-enemy-id");
      const e = st.enemies.find(x => x.id === eId);
      const nameEl = row.querySelector(".enemy-name-text");
      if (e && e.hp <= 0 && nameEl) {
        const nextText = window.SpriteFX.scrollingGlitchName(e.name, now, "dead-" + e.id);
        if (nameEl.textContent !== nextText) nameEl.textContent = nextText;
      }
    });
  }
  if (st.phase === "FLATLINE" && tick % 3 === 0) {
    const ecg = document.getElementById("flatline-ecg");
    if (ecg && window.ECG_FRAMES && window.ECG_FRAMES.length) {
      ecg.textContent = window.ECG_FRAMES[tick % window.ECG_FRAMES.length];
    }
  }
}, 90);

loadStudioBridge();
window.state = makeState("Corpo");
if (window.TitleScreen) {
  window.TitleScreen.resetBootDissolve();
  window.TitleScreen.startBiosBootStream();
}
window.renderApp();
loadManifestAndUi();
