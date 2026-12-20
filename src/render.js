// Night City Slay - Modular Canvas Renderer + Title Dossier + Portraits + Hubs + Studio Bridge (src/render.js)
let manifest = null;
const assetCache = {};
let tick = 0;
let typingTimer = null;
let activeTypingText = "";

const STUDIO_BRIDGE_KEY = "ncs_studio_live_bridge";
window.studioOverrides = {};
window.weatheringOverride = { mode: "auto", animated: false };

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
    if (window.SpriteCanvas) {
      ["studio:header", "studio:district", "studio:enemy", "studio:v_avatar", "studio:victory", "studio:defeat"].forEach(k => {
        window.SpriteCanvas.invalidateKey(k);
      });
    }
    if (typeof logMsg === "function") logMsg(">> STUDIO BRIDGE: Live sprite updated!");
    if (window.renderApp) window.renderApp();
  }
});

async function loadManifestAndUi() {
  const pill = document.getElementById("hdr-pill");
  try {
    const res = await fetch("./data/manifest.json");
    if (!res.ok) throw new Error("manifest HTTP " + res.status);
    manifest = await res.json();

    if (window.ActionOverlays && manifest.actions) {
      window.ActionOverlays.setCategories(manifest.actions);
    }

    const corePreload = [
      manifest.ui.header,
      manifest.ui.lifepath_header,
      manifest.ui.v_avatar,
      manifest.ui.victory,
      manifest.ui.defeat,
      manifest.districts && manifest.districts.Watson,
      manifest.districts && manifest.districts.Japantown
    ].filter(Boolean);
    await Promise.all(corePreload.map(fetchAsset));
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

  // Load actions first so Title screen Lifepath selection flashes immediately
  await Promise.all(actionFiles.map(async fn => {
    const raw = await fetchAsset(fn);
    if (raw && window.SpriteCanvas && window.ActionOverlays) {
      const parsed = window.SpriteCanvas.parseHtmlToGrid(raw, "FX");
      window.ActionOverlays.registerGrid(fn, parsed);
    }
  }));

  await Promise.all(secondaryFiles.map(fetchAsset));
  drawAllCanvases();
}

async function fetchAsset(filename) {
  if (!filename || assetCache[filename]) return assetCache[filename] || null;
  const base = (manifest && manifest.assetsBaseUrl) ? manifest.assetsBaseUrl : "./assets/";
  try {
    const res = await fetch(base + encodeURIComponent(filename));
    if (!res.ok) return null;
    const text = await res.text();
    assetCache[filename] = text;
    return text;
  } catch (_) {
    return null;
  }
}

function getEnemyLogoAssetName(enemy) {
  if (!manifest || !manifest.enemies || !enemy) return null;
  const fac = manifest.enemies[enemy.faction] || manifest.enemies["Tyger Claws"];
  const slot = fac ? (fac[enemy.tier] || fac["NORM"]) : null;
  if (Array.isArray(slot)) return slot[(enemy.spriteVariant || 0) % slot.length];
  return slot;
}

function getEnemyPortraitAssetName(enemy) {
  if (!manifest || !manifest.portraits || !enemy) return null;
  const list = manifest.portraits[enemy.faction];
  if (!Array.isArray(list) || !list.length) return null;
  const idx = (typeof enemy.portraitVariant === "number" ? enemy.portraitVariant : (enemy.spriteVariant || 0)) % list.length;
  return list[idx];
}

// Battle-Start Only Logo Flash (0.5-0.8s) -> Unit Portrait (with Faction Logo fallback)
function getActiveEnemyVisualFile(enemy, now) {
  const st = window.state;
  const logoFile = getEnemyLogoAssetName(enemy);
  if (st && st.battleIntroUntil && now < st.battleIntroUntil) {
    return logoFile;
  }
  const portraitFile = getEnemyPortraitAssetName(enemy);
  if (portraitFile) {
    if (!assetCache[portraitFile]) {
      fetchAsset(portraitFile).then(() => drawAllCanvases());
      return logoFile;
    }
    return portraitFile;
  }
  return logoFile;
}

function getGridOrStudio(slotKey, fileKey, fallbackText) {
  const ov = window.studioOverrides && window.studioOverrides[slotKey];
  if (ov && Array.isArray(ov.grid)) {
    return window.SpriteCanvas.normalizeGridObject(ov, fallbackText);
  }
  return window.SpriteCanvas.getGrid(fileKey || slotKey, fileKey ? assetCache[fileKey] : null, fallbackText);
}

// Rolled Progressive HP Damage Weathering (ANM-057) for BOTH Enemies and V; Grunge is static-only (ANM-039)
function resolveUnitDamageShaders(unit, isPlayer) {
  const ov = window.weatheringOverride || { mode: "auto", animated: false };
  if (ov.mode === "off") return [];
  if (ov.mode && ov.mode !== "auto") {
    const isAnim = (ov.mode === "grunge") ? false : !!ov.animated;
    return [{ mode: ov.mode, intensity: 0.68, animated: isAnim, seed: unit ? unit.weatheringSeed : 42 }];
  }
  if (!unit) return [];
  if (!isPlayer && unit.hp <= 0) return [];

  const hpPct = unit.hp / Math.max(1, unit.maxHp);
  const rolled = unit.weatheringStyle || "wear";
  const seed = unit.weatheringSeed || 42;
  const out = [];

  if (hpPct < 0.75) {
    const intensity = hpPct < 0.25 ? 0.82 : (hpPct < 0.50 ? 0.60 : 0.38);
    const anim = (rolled === "rust" && hpPct < 0.25);
    out.push({ mode: rolled, intensity: intensity, animated: anim, seed: seed });
  }
  if (!isPlayer && unit.status && unit.status.MALFUNCTION && rolled !== "rust") {
    out.push({ mode: "rust", intensity: 0.55, animated: true, seed: seed + 19 });
  }
  return out.slice(0, 2);
}

window.fitArt = function () {
  drawAllCanvases();
};

window.startDaemonTyping = function (fullText) {
  if (typingTimer) clearInterval(typingTimer);
  let i = 0;
  activeTypingText = "";
  typingTimer = setInterval(() => {
    i++;
    activeTypingText = fullText.slice(0, i);
    renderLog();
    if (i >= fullText.length) {
      clearInterval(typingTimer);
      typingTimer = null;
      setTimeout(() => { activeTypingText = ""; renderLog(); }, 800);
    }
  }, 30);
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

function incomingThreatTotal() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE") return 0;
  const sum = st.enemies.filter(e => e.hp > 0).reduce((a, b) => a + (b.status.BLIND ? Math.floor(b.intentDmg * 0.5) : b.intentDmg), 0);
  return Math.max(0, sum - st.block);
}

function buildHpBar() {
  const st = window.state;
  const len = 16;
  const hpCells = Math.round((st.hp / st.maxHp) * len);
  const threat = incomingThreatTotal();
  const threatCells = Math.min(hpCells, Math.round((threat / st.maxHp) * len));
  const safeCells = Math.max(0, hpCells - threatCells);
  const cls = st.hp / st.maxHp > 0.55 ? "hp-ok" : (st.hp / st.maxHp > 0.3 ? "hp-mid" : "hp-low");
  return '<span class="meter-line ' + cls + '">HP [' + "█".repeat(safeCells) + (threatCells > 0 ? '<span class="hp-threat">' + "▒".repeat(threatCells) + "</span>" : "") + "░".repeat(Math.max(0, len - hpCells)) + "] " + st.hp + "/" + st.maxHp + (threat > 0 ? " (-" + threat + "!)" : "") + "</span>";
}

function buildRamBar() {
  const st = window.state;
  const segs = Array.from({ length: st.maxRam }, (_, i) => '<span class="ram-seg ' + (i < st.ram ? "active" : "empty") + '">' + (i < st.ram ? "▮" : "·") + "</span>").join("");
  return '<div class="ram-2077"><span>RAM</span>' + segs + "<strong>" + st.ram + "/" + st.maxRam + "</strong></div>";
}

function formatBadgeLabel(k, stacks, appliedAt, now) {
  const meta = (window.STATUS_EFFECTS && window.STATUS_EFFECTS[k]) || { hud: "[" + k + "]" };
  const frames = meta.frames;
  if (frames && frames.length && appliedAt) {
    const elapsed = now - appliedAt;
    const stepMs = 260;
    const totalIntro = frames.length * stepMs;
    if (elapsed >= 0 && elapsed < totalIntro) {
      const idx = Math.min(frames.length - 1, Math.floor(elapsed / stepMs));
      return { text: frames[idx], intro: true };
    }
  }
  return { text: meta.hud + " x" + stacks, intro: false };
}

function renderStatusPills(statusObj, statusAtMap, unitKey) {
  const keys = Object.keys(statusObj || {});
  if (!keys.length) return "";
  const now = performance.now();
  return '<div class="status-row">' + keys.map(k => {
    const meta = (window.STATUS_EFFECTS && window.STATUS_EFFECTS[k]) || { hud: "[" + k + "]", color: "#00f0ff" };
    const badge = formatBadgeLabel(k, statusObj[k], statusAtMap && statusAtMap[k], now);
    return '<span class="st-badge ' + (badge.intro ? "intro-active" : "") + '" data-unit="' + unitKey + '" data-status="' + k + '" style="color:' + meta.color + ';border-color:' + meta.color + ';">' + badge.text + "</span>";
  }).join("") + "</div>";
}

function updateLiveStatusBadges(now) {
  const st = window.state;
  if (!st) return;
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
    const badge = formatBadgeLabel(sKey, map[sKey], atMap && atMap[sKey], ts);
    if (el.textContent !== badge.text) el.textContent = badge.text;
    el.classList.toggle("intro-active", badge.intro);
  });
}

function renderRunStrip() {
  const el = document.getElementById("run-strip");
  const st = window.state;
  if (!el || !st) return;
  if (st.phase === "TITLE") {
    const sel = (st.selectedLifepath || "Corpo").toUpperCase();
    el.textContent = "╔═ NCS.OS // LIFEPATH DOSSIER: " + sel + " // 3 RAM • 0 ITEMS ═╗";
    return;
  }
  const qName = st.active ? st.active.quest.name : ("MAIN " + st.mainIdx + "/4");
  const stage = st.phase === "BATTLE" ? ("STAGE " + st.battleIdx + "/" + st.battleTotal) : st.phase;
  el.textContent = "╔═ " + (st.district || "WATSON").toUpperCase() + " // " + st.lifepath.toUpperCase() + " // " + qName + " // " + stage + " ═╗";
}

function renderLog() {
  const st = window.state;
  const el = document.getElementById("log");
  if (!st || !el) return;
  const top = activeTypingText ? '<div class="typing-line">' + activeTypingText + "</div>" : "";
  el.innerHTML = top + st.logs.map(l => "<div>" + l + "</div>").join("");
}
window.renderLogOnly = renderLog;

function scrambleTitle(name) {
  const chars = name.split("");
  const glyphs = window.NCS_CRYPTIC || ["░", "▒", "▓"];
  for (let i = 0; i < Math.min(3, chars.length); i++) {
    const pos = (i * 3 + tick) % chars.length;
    if (chars[pos] !== " ") chars[pos] = glyphs[(pos + tick) % glyphs.length];
  }
  return chars.join("");
}

function renderCardQualityTag(c) {
  if (!c || !c.quality) return "";
  return '<span class="q-tag q-' + c.quality + '">' + c.quality.slice(0, 3).toUpperCase() + '</span>';
}

function drawAllCanvases(now) {
  const st = window.state;
  if (!st || !window.SpriteCanvas) return;
  const ts = now || performance.now();
  const isFlatline = st.phase === "FLATLINE";
  const isTitle = st.phase === "TITLE";
  const bootP = (isTitle && window.TitleScreen) ? window.TitleScreen.getBootProgress(ts) : 1;

  // 1. Top Header (Glitch Tear + Bayer 4x4 Boot Dissolve on Title)
  const hdrFile = manifest && manifest.ui ? manifest.ui.header : null;
  const hdrGrid = getGridOrStudio("header", hdrFile, "NIGHT CITY SLAY");
  window.SpriteCanvas.draw("canvas-header", hdrGrid, {
    now: ts,
    unitId: "header",
    flatlineTint: isFlatline,
    headerGlitchTear: true,
    bootDissolve: bootP
  });

  // 2. Sub-Header Slot: Lifepath Start Screen Header on Title, District Header during Run
  if (isTitle) {
    const lpFile = manifest && manifest.ui ? manifest.ui.lifepath_header : null;
    const lpGrid = getGridOrStudio("district", lpFile, "CHOOSE YOUR PATH");
    window.SpriteCanvas.draw("canvas-district", lpGrid, {
      now: ts,
      unitId: "district",
      headerGlitchTear: true,
      bootDissolve: bootP
    });
  } else {
    const distName = st.district || "Watson";
    const distFile = manifest && manifest.districts ? (manifest.districts[distName] || manifest.districts.Watson) : null;
    const distGrid = getGridOrStudio("district", distFile, distName.toUpperCase());
    window.SpriteCanvas.draw("canvas-district", distGrid, {
      now: ts,
      unitId: "district",
      flatlineTint: isFlatline,
      headerGlitchTear: true
    });
  }

  // 3. Title Screen Interactive Lifepath Dossier + Reactive V Emblem
  if (isTitle && window.TitleScreen) {
    const selLp = st.selectedLifepath || "Corpo";
    const dossier = window.TitleScreen.getDossier(selLp);
    const dCanvas = document.getElementById("canvas-lifepath-dossier");
    if (dCanvas) {
      const dGrid = window.TitleScreen.buildDossierBannerGrid(selLp);
      window.SpriteCanvas.draw("canvas-lifepath-dossier", dGrid, {
        now: ts,
        unitId: "title-dossier",
        shaders: dossier.shaders,
        bootDissolve: bootP
      });
    }
    const tvCanvas = document.getElementById("canvas-title-v");
    if (tvCanvas) {
      const vFile = manifest && manifest.ui ? manifest.ui.v_avatar : null;
      const vGrid = getGridOrStudio("v_avatar", vFile, "V");
      window.SpriteCanvas.draw("canvas-title-v", vGrid, {
        now: ts,
        unitId: "title-v",
        shaders: dossier.vShaders,
        bootDissolve: bootP
      });
    }
  }

  // 4. V Avatar (HUD)
  const vCanvas = document.getElementById("canvas-v");
  if (vCanvas) {
    const vFile = manifest && manifest.ui ? manifest.ui.v_avatar : null;
    const vGrid = getGridOrStudio("v_avatar", vFile, "V");
    window.SpriteCanvas.draw("canvas-v", vGrid, {
      now: ts,
      unitId: "player-v",
      status: st.playerStatus,
      shaders: resolveUnitDamageShaders(st, true)
    });
  }

  // 5. Enemy Sprite (Battle-Start 0.5-0.8s Faction Logo Flash -> Unit Portrait w/ Logo Fallback)
  const eCanvas = document.getElementById("canvas-enemy");
  if (eCanvas && st.phase === "BATTLE") {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const visualFile = getActiveEnemyVisualFile(target, ts);
    if (visualFile && !assetCache[visualFile]) fetchAsset(visualFile).then(() => drawAllCanvases());
    const eGrid = getGridOrStudio("enemy", visualFile, target ? target.name : "HOSTILE");
    window.SpriteCanvas.draw("canvas-enemy", eGrid, {
      now: ts,
      unitId: target ? ("enemy-" + target.id) : "enemy-0",
      status: target ? target.status : {},
      isDead: target ? target.hp <= 0 : false,
      shaders: resolveUnitDamageShaders(target, false)
    });
  }

  // 6. Hubs (80x14 Header directly above 80x22 Sprite)
  if (st.phase === "HUB") {
    const hubKey = st.activeHub || (st.hubs && st.hubs[0]) || "V's Apartment";
    const hubMeta = manifest && manifest.hubs ? manifest.hubs[hubKey] : null;
    const hhCanvas = document.getElementById("canvas-hub-header");
    if (hhCanvas) {
      const hhFile = hubMeta ? hubMeta.header : null;
      if (hhFile && !assetCache[hhFile]) fetchAsset(hhFile).then(() => drawAllCanvases());
      const hhGrid = window.SpriteCanvas.getGrid(hhFile || ("hub_hdr_" + hubKey), hhFile ? assetCache[hhFile] : null, hubKey.toUpperCase());
      window.SpriteCanvas.draw("canvas-hub-header", hhGrid, { now: ts, unitId: "hub-header" });
    }
    const hsCanvas = document.getElementById("canvas-hub-sprite");
    if (hsCanvas) {
      const hsFile = hubMeta ? hubMeta.sprite : null;
      if (hsFile && !assetCache[hsFile]) fetchAsset(hsFile).then(() => drawAllCanvases());
      const hsGrid = window.SpriteCanvas.getGrid(hsFile || ("hub_spr_" + hubKey), hsFile ? assetCache[hsFile] : null, hubKey.toUpperCase());
      window.SpriteCanvas.draw("canvas-hub-sprite", hsGrid, { now: ts, unitId: "hub-sprite" });
    }
  }

  // 7. Victory Banner (Sparkle Sweep + Glitch Tear)
  const vicCanvas = document.getElementById("canvas-victory");
  if (vicCanvas && st.phase === "VICTORY_SCREEN") {
    const vicFile = manifest && manifest.ui ? manifest.ui.victory : null;
    const vicGrid = getGridOrStudio("victory", vicFile, "VICTORY");
    window.SpriteCanvas.draw("canvas-victory", vicGrid, {
      now: ts,
      unitId: "victory-banner",
      victorySparkle: true,
      headerGlitchTear: true
    });
  }

  // 8. Defeat Banner (Glitch Tear + Dead Glitch)
  const defCanvas = document.getElementById("canvas-defeat");
  if (defCanvas && st.phase === "FLATLINE") {
    const defFile = manifest && manifest.ui ? manifest.ui.defeat : null;
    const defGrid = getGridOrStudio("defeat", defFile, "FLATLINED");
    window.SpriteCanvas.draw("canvas-defeat", defGrid, {
      now: ts,
      unitId: "defeat-banner",
      isDead: true,
      headerGlitchTear: true
    });
  }
}

function renderVHudHtml() {
  const st = window.state;
  return (
    '<div id="v-box" class="ascii-box cyan">' +
      '<div class="ascii-box-hdr"><span>╟─V [' + st.lifepath.toUpperCase() + ']─╢</span><span class="pill">BLK:' + st.block + ' | E$:' + st.eddies + ' | L' + st.level + '</span></div>' +
      '<div class="v-grid"><div>' + buildHpBar() + buildRamBar() + renderStatusPills(st.playerStatus, st.playerStatusAt, "player-v") +
        '<div class="v-mini-row"><div class="v-mini-cell">DECK:' + st.deck.length + '</div><div class="v-mini-cell">DISC:' + st.discardPile.length + '</div><div class="v-mini-cell">GLITCH:T' + st.glitchTier + '</div></div>' +
      '</div><div class="v-avatar-box"><div id="v-vfx" class="vfx-layer"></div><canvas id="canvas-v" class="sprite-canvas"></canvas></div></div></div>'
  );
}

function renderTitleDossierHtml(st) {
  const sel = st.selectedLifepath || "Corpo";
  const lp = LIFEPATHS[sel] || LIFEPATHS.Corpo;
  const dossier = window.TitleScreen ? window.TitleScreen.getDossier(sel) : { tabCls: "lp-corpo", passive: "", hpLabel: "75 HP • 3 RAM" };
  const keys = Object.keys(LIFEPATHS);
  return (
    '<div class="ascii-box cyan">' +
      '<div class="ascii-box-hdr"><span>╔═SELECT LIFEPATH DOSSIER═╗</span><span class="pill">3 RAM • 0 ITEMS</span></div>' +
      '<div class="lp-tabs">' +
        keys.map(k => {
          const d = window.TitleScreen ? window.TitleScreen.getDossier(k) : { tabCls: "lp-corpo" };
          const active = k === sel ? "active" : "";
          return '<button class="lp-tab-btn ' + d.tabCls + ' ' + active + '" onclick="window.TitleScreen.selectLifepathPreview(\'' + k + '\')">' + k.toUpperCase() + '</button>';
        }).join("") +
      '</div>' +
      '<div class="canvas-slot dossier-banner-slot"><canvas id="canvas-lifepath-dossier" class="sprite-canvas"></canvas></div>' +
      '<div class="dossier-grid">' +
        '<div>' +
          '<div class="dossier-statline">' + dossier.hpLabel + '</div>' +
          '<div class="dossier-passive">' + dossier.passive + '</div>' +
          '<div class="dossier-loadout">' +
            lp.weapons.map(w =>
              '<div class="dossier-weapon-row"><span>' + renderCardQualityTag(w) + '<strong>' + w.name + '</strong></span><span style="color:var(--muted);">' + w.desc + '</span></div>'
            ).join("") +
          '</div>' +
        '</div>' +
        '<div class="v-avatar-box"><canvas id="canvas-title-v" class="sprite-canvas"></canvas></div>' +
      '</div>' +
      '<button class="jack-in-btn" onclick="window.TitleScreen.jackIn()">[ JACK IN // ' + sel.toUpperCase() + ' ]</button>' +
    '</div>'
  );
}

window.renderApp = function () {
  const st = window.state;
  if (!st) return;
  const shell = document.getElementById("shell");
  const isFlatline = st.phase === "FLATLINE";
  const isTitle = st.phase === "TITLE";
  shell.classList.toggle("flatline-mode", isFlatline);

  // Hide empty combat Belt panel on Title Screen for clean Pixel 11 Pro XL framing
  const beltBox = document.getElementById("belt-box");
  if (beltBox) beltBox.classList.toggle("hidden", isTitle);

  const pill = document.getElementById("hdr-pill");
  if (pill) {
    pill.textContent = isFlatline ? "FLATLINE!" : (manifest ? "ASSETS:OK" : "ASSETS:LOCAL");
    pill.style.color = isFlatline ? "var(--pink)" : "var(--green)";
  }

  renderRunStrip();
  document.getElementById("belt").innerHTML = st.belt.map((x, i) => '<div class="belt-slot ' + (x ? "filled" : "") + '">' + (x || "SLOT " + (i + 1)) + "</div>").join("");

  const now = performance.now();
  const v = document.getElementById("view");
  if (isTitle) {
    v.innerHTML = renderTitleDossierHtml(st);
  } else if (st.phase === "BOARD") {
    v.innerHTML = renderVHudHtml() + '<div class="ascii-box"><div class="ascii-box-hdr"><span>WATSON BOARD [GIGS:' + st.gigPool.length + ']</span></div><div class="choice-stack">' +
      st.options.map((o, i) => '<button class="choice-btn ' + (o.kind === "MAIN" ? "main" : "") + '" onclick="startQuest(' + i + ')">[' + o.kind + '] ' + o.quest.name + ' [' + (o.quest.district || "Watson") + ' • ' + o.quest.battles + ' battles]</button>').join("") + '</div></div>';
  } else if (st.phase === "BATTLE") {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const logoFile = getEnemyLogoAssetName(target);
    const portFile = getEnemyPortraitAssetName(target);
    if (logoFile && !assetCache[logoFile]) fetchAsset(logoFile).then(() => drawAllCanvases());
    if (portFile && !assetCache[portFile]) fetchAsset(portFile).then(() => drawAllCanvases());

    v.innerHTML =
      '<div id="enemy-box" class="ascii-box pink"><div class="ascii-box-hdr"><span>[' + target.faction.toUpperCase() + ' // ' + target.tier + '] ' + target.name + '</span><span>STAGE ' + st.battleIdx + '/' + st.battleTotal + '</span></div>' +
      '<div class="canvas-slot enemy-slot"><div id="enemy-vfx" class="vfx-layer"></div><canvas id="canvas-enemy" class="sprite-canvas"></canvas></div></div>' +
      '<div class="ascii-box pink"><div class="ascii-box-hdr"><span>HOSTILES [TAP TO TARGET]</span></div><div class="enemy-list">' +
      st.enemies.map((e, i) => {
        const dead = e.hp <= 0, sel = !dead && i === st.targetIdx;
        const bar = "█".repeat(Math.round((e.hp / e.maxHp) * 12)) + "░".repeat(12 - Math.round((e.hp / e.maxHp) * 12));
        const displayName = dead && window.SpriteFX ? window.SpriteFX.scrollingGlitchName(e.name, now, "dead-" + e.id) : e.name;
        const isDisabled = !dead && (e.status.BLIND || e.status.MALFUNCTION);
        const intentText = dead ? "// SIGNAL LOST //" : (isDisabled ? "[DISABLED] " + e.intentDetail : "INTENT: " + e.intentDetail);
        return '<div class="enemy-row ' + (sel ? "target" : "") + ' ' + (dead ? "defeated" : "") + '" data-enemy-id="' + e.id + '" onclick="if(' + !dead + '){window.state.targetIdx=' + i + ';window.renderApp();}">' +
          '<div><strong class="enemy-name-text">' + (sel ? "[X] " : "") + displayName + '</strong> [' + e.tier + '] HP:' + e.hp + '/' + e.maxHp + ' ARM:' + e.armor + '</div>' +
          '<div class="meter-line hp-low">[' + bar + ']</div>' + renderStatusPills(e.status, e.statusAt, "enemy-" + e.id) +
          '<div class="enemy-intent-line ' + (isDisabled ? "disabled-intent" : "") + '">' + intentText + '</div></div>';
      }).join("") + '</div></div>' + renderVHudHtml() +
      '<div class="ascii-box cyan"><div class="ascii-box-hdr"><span>HAND [DRAW:' + st.drawPile.length + ' DISC:' + st.discardPile.length + ']</span><button class="primary" onclick="endTurn()">END TURN</button></div><div class="card-grid">' +
      st.hand.map((c, i) => {
        const effCost = cardEffectiveCost(c);
        const labelName = c.glitchScramble ? scrambleTitle(c.name) : c.name;
        const glitchCls = (c.glitchScramble || typeof c.tempCost === "number") ? "glitch-card" : "";
        return '<div class="card ' + c.type + ' ' + glitchCls + ' ' + (effCost > st.ram ? "low-ram" : "") + '" onclick="playCard(' + i + ')"><div class="card-hdr"><span>' + renderCardQualityTag(c) + labelName + '</span><span class="ram-tag">' + effCost + 'R</span></div><div style="color:var(--muted);font-size:9px;">' + c.desc + '</div></div>';
      }).join("") + '</div></div>';
  } else if (st.phase === "VICTORY_SCREEN") {
    const w = st.victory;
    v.innerHTML = '<div class="ascii-box green"><div class="ascii-box-hdr"><span>╔═BATTLE VICTORY═╗</span><button onclick="skipCard()">SKIP</button></div>' +
      '<div class="canvas-slot banner-slot"><canvas id="canvas-victory" class="sprite-canvas"></canvas></div>' +
      '<div class="victory-ascii-box">PAYOUT: +E$' + w.ed + '  //  XP: +' + w.xp + '  //  SELECT 1 CARD REWARD</div><div class="card-grid">' +
      w.cards.map((c, i) => '<div class="card ' + c.type + '" onclick="claimCard(' + i + ')"><div class="card-hdr"><span>' + renderCardQualityTag(c) + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div><div style="font-size:9px;color:var(--muted);">' + c.desc + '</div></div>').join("") + '</div></div>';
  } else if (st.phase === "HUB") {
    const curHub = st.activeHub || (st.hubs && st.hubs[0]) || "V's Apartment";
    const used = !st.postHeistFree && st.hubsUsed.includes(curHub);
    const hubMeta = manifest && manifest.hubs ? manifest.hubs[curHub] : null;
    const hubDesc = (hubMeta && hubMeta.desc) ? hubMeta.desc : "Safehouse stop.";
    v.innerHTML =
      '<div class="ascii-box green"><div class="ascii-box-hdr"><span>╔═HUB // ' + curHub.toUpperCase() + '═╗</span><span class="pill">PICKS:' + st.hubPicks + '</span></div>' +
        '<div class="canvas-slot hub-header-slot"><canvas id="canvas-hub-header" class="sprite-canvas"></canvas></div>' +
        '<div class="canvas-slot hub-sprite-slot"><canvas id="canvas-hub-sprite" class="sprite-canvas"></canvas></div>' +
        '<div class="hub-tabs">' +
          st.hubs.map((h, hi) => {
            const isSel = h === curHub;
            const isUsed = !st.postHeistFree && st.hubsUsed.includes(h);
            return '<button class="hub-tab-btn ' + (isSel ? "active" : "") + '" onclick="selectHubIdx(' + hi + ')">' + h + (isUsed ? " [✓]" : "") + '</button>';
          }).join("") +
        '</div>' +
        '<div class="hub-action-bar">' +
          '<span style="font-size:9px;color:var(--cyan);">' + hubDesc + '</span>' +
          '<button class="primary" ' + (used ? "disabled" : "") + ' onclick="useActiveHub()">' + (used ? "VISITED" : ("ENTER " + curHub.toUpperCase())) + '</button>' +
        '</div>' +
      '</div>' + renderVHudHtml();
  } else if (st.phase === "FLATLINE") {
    const firstEcg = (window.ECG_FRAMES && window.ECG_FRAMES[0]) || "___FLATLINE___";
    v.innerHTML = '<div class="ascii-box pink"><div class="ascii-box-hdr"><span>[ SIGNAL LOST // FLATLINE ]</span><button class="primary" onclick="rebootToTitle()">REBOOT</button></div>' +
      '<div class="canvas-slot banner-slot"><canvas id="canvas-defeat" class="sprite-canvas"></canvas></div>' +
      '<div id="flatline-ecg" class="flatline-ecg">' + firstEcg + '</div></div>';
  } else {
    v.innerHTML = '<div class="ascii-box green"><strong>ACT 1 COMPLETE</strong></div>';
  }

  renderLog();
  drawAllCanvases(now);
};

window.rebootToTitle = function () {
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

  drawAllCanvases(now);
  updateLiveStatusBadges(now);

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
