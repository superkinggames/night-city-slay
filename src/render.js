// Night City Slay - Modular Canvas Renderer (src/render.js)

  "───/\\/\\───|___________|───/\\/\\───",
  "________|───/\\/\\───|___________|__",
  "___________________|___FLATLINE___"
];

let manifest = null;
const assetCache = {};
let tick = 0;

async function loadManifestAndUi() {
  const pill = document.getElementById("hdr-pill");
  try {
    const res = await fetch("./data/manifest.json");
    if (!res.ok) throw new Error("manifest HTTP " + res.status);
    manifest = await res.json();
    await Promise.all([
      fetchAsset(manifest.ui.header),
      fetchAsset(manifest.ui.v_avatar)
    ]);
    if (pill) pill.textContent = "ASSETS:OK";
    window.renderApp();
  } catch (err) {
    if (pill) pill.textContent = "ASSETS:LOCAL";
    if (typeof logMsg === "function") logMsg("Manifest fetch note: " + err.message);
  }
}

async function fetchAsset(filename) {
  if (!filename || assetCache[filename]) return assetCache[filename] || null;
  const base = (manifest && manifest.assetsBaseUrl) ? manifest.assetsBaseUrl : "./assets/";
  try {
    const res = await fetch(base + encodeURIComponent(filename));
    if (!res.ok) return null;
    const html = await res.text();
    assetCache[filename] = html;
    return html;
  } catch (_) {
    return null;
  }
}

function getEnemyAssetName(enemy) {
  if (!manifest || !manifest.enemies || !enemy) return null;
  const fac = manifest.enemies[enemy.faction] || manifest.enemies["Tyger Claws"];
  const slot = fac ? (fac[enemy.tier] || fac["NORM"]) : null;
  if (Array.isArray(slot)) return slot[(enemy.spriteVariant || 0) % slot.length];
  return slot;
}

window.fitArt = function () {
  drawAllCanvases();
};

window.fireVfx = function (targetId, frameId, type) {
  const reg = window.VFX_REGISTRY || {};
  const fx = reg[type] || { color: "#fcee0a", lines: ["/// HIT ///"] };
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
    frameEl.classList.remove("shake-now");
    void frameEl.offsetWidth;
    frameEl.classList.add("shake-now");
  }
};

function incomingThreatTotal() {
  const st = window.state;
  if (!st || st.phase !== "BATTLE") return 0;
  const sum = st.enemies.filter(e => e.hp > 0).reduce((a, b) => a + b.intentDmg, 0);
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

function renderStatusPills(statusObj) {
  const keys = Object.keys(statusObj || {});
  if (!keys.length) return "";
  return '<div class="status-row">' + keys.map(k => {
    const meta = (window.STATUS_EFFECTS && window.STATUS_EFFECTS[k]) || { hud: "[" + k + "]", color: "#00f0ff" };
    return '<span class="st-badge intro-pulse" style="color:' + meta.color + ';border-color:' + meta.color + ';">' + meta.hud + " x" + statusObj[k] + "</span>";
  }).join("") + "</div>";
}

function renderRunStrip() {
  const el = document.getElementById("run-strip");
  const st = window.state;
  if (!el || !st) return;
  const qName = st.active ? st.active.quest.name : ("MAIN " + st.mainIdx + "/4");
  const stage = st.phase === "BATTLE" ? ("STAGE " + st.battleIdx + "/" + st.battleTotal) : st.phase;
  el.textContent = "╔═ RUN: " + st.lifepath.toUpperCase() + " // " + qName + " // " + stage + " ═╗";
}

function drawAllCanvases() {
  const st = window.state;
  if (!st || !window.SpriteCanvas) return;

  const isFlatline = st.phase === "FLATLINE";
  const hdrFile = manifest && manifest.ui ? manifest.ui.header : null;
  const hdrGrid = window.SpriteCanvas.getGrid(hdrFile || "header", hdrFile ? assetCache[hdrFile] : null, "NIGHT CITY SLAY");
  window.SpriteCanvas.draw("canvas-header", hdrGrid, { tick, flatlineTint: isFlatline });

  const vCanvas = document.getElementById("canvas-v");
  if (vCanvas) {
    const vFile = manifest && manifest.ui ? manifest.ui.v_avatar : null;
    const vGrid = window.SpriteCanvas.getGrid(vFile || "v_avatar", vFile ? assetCache[vFile] : null, "V");
    window.SpriteCanvas.draw("canvas-v", vGrid, { tick, status: st.playerStatus });
  }

  const eCanvas = document.getElementById("canvas-enemy");
  if (eCanvas && st.phase === "BATTLE") {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const assetFile = getEnemyAssetName(target);
    const eGrid = window.SpriteCanvas.getGrid(assetFile || "enemy", assetFile ? assetCache[assetFile] : null, target ? target.name : "HOSTILE");
    window.SpriteCanvas.draw("canvas-enemy", eGrid, {
      tick,
      status: target ? target.status : {},
      isDead: target ? target.hp <= 0 : false
    });
  }
}

function renderVHudHtml() {
  const st = window.state;
  return (
    '<div id="v-box" class="ascii-box cyan">' +
      '<div class="ascii-box-hdr"><span>╟─V [' + st.lifepath.toUpperCase() + ']─╢</span><span class="pill">BLK:' + st.block + ' | E$:' + st.eddies + ' | L' + st.level + '</span></div>' +
      '<div class="v-grid"><div>' + buildHpBar() + buildRamBar() + renderStatusPills(st.playerStatus) +
        '<div class="v-mini-row"><div class="v-mini-cell">DECK:' + st.deck.length + '</div><div class="v-mini-cell">DISC:' + st.discardPile.length + '</div><div class="v-mini-cell">GLITCH:T' + st.glitchTier + '</div></div>' +
      '</div><div class="v-avatar-box"><div id="v-vfx" class="vfx-layer"></div><canvas id="canvas-v" class="sprite-canvas"></canvas></div></div></div>'
  );
}

window.renderApp = function () {
  const st = window.state;
  if (!st) return;
  const shell = document.getElementById("shell");
  const isFlatline = st.phase === "FLATLINE";
  shell.classList.toggle("flatline-mode", isFlatline);
  const pill = document.getElementById("hdr-pill");
  if (pill) {
    pill.textContent = isFlatline ? "FLATLINE!" : (manifest ? "ASSETS:OK" : "ASSETS:LOCAL");
    pill.style.color = isFlatline ? "var(--pink)" : "var(--green)";
  }

  renderRunStrip();
  document.getElementById("belt").innerHTML = st.belt.map((x, i) => '<div class="belt-slot ' + (x ? "filled" : "") + '">' + (x || "SLOT " + (i + 1)) + "</div>").join("");

  const v = document.getElementById("view");
  if (st.phase === "TITLE") {
    v.innerHTML = '<div class="ascii-box cyan"><div class="ascii-box-hdr"><span>SELECT LIFEPATH [3 RAM • 0 ITEMS]</span></div><div class="choice-stack">' +
      Object.keys(LIFEPATHS).map(k => '<button class="choice-btn main" onclick="startRun(\'' + k + '\')"><strong>' + LIFEPATHS[k].label + '</strong></button>').join("") + '</div></div>';
  } else if (st.phase === "BOARD") {
    v.innerHTML = renderVHudHtml() + '<div class="ascii-box"><div class="ascii-box-hdr"><span>WATSON BOARD [GIGS:' + st.gigPool.length + ']</span></div><div class="choice-stack">' +
      st.options.map((o, i) => '<button class="choice-btn ' + (o.kind === "MAIN" ? "main" : "") + '" onclick="startQuest(' + i + ')">[' + o.kind + '] ' + o.quest.name + ' (' + o.quest.battles + ' battles)</button>').join("") + '</div></div>';
  } else if (st.phase === "BATTLE") {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const assetFile = getEnemyAssetName(target);
    if (assetFile && !assetCache[assetFile]) fetchAsset(assetFile).then(() => drawAllCanvases());
    v.innerHTML =
      '<div id="enemy-box" class="ascii-box pink"><div class="ascii-box-hdr"><span>[' + target.faction.toUpperCase() + ' // ' + target.tier + '] ' + target.name + '</span><span>STAGE ' + st.battleIdx + '/' + st.battleTotal + '</span></div>' +
      '<div class="canvas-slot enemy-slot"><div id="enemy-vfx" class="vfx-layer"></div><canvas id="canvas-enemy" class="sprite-canvas"></canvas></div></div>' +
      '<div class="ascii-box pink"><div class="ascii-box-hdr"><span>HOSTILES [TAP TO TARGET]</span></div><div class="enemy-list">' +
      st.enemies.map((e, i) => {
        const dead = e.hp <= 0, sel = !dead && i === st.targetIdx;
        const bar = "█".repeat(Math.round((e.hp / e.maxHp) * 12)) + "░".repeat(12 - Math.round((e.hp / e.maxHp) * 12));
        const displayName = dead && window.SpriteFX ? window.SpriteFX.crypticName(e.name, tick) : e.name;
        return '<div class="enemy-row ' + (sel ? "target" : "") + ' ' + (dead ? "defeated" : "") + '" onclick="if(' + !dead + '){window.state.targetIdx=' + i + ';window.renderApp();}">' +
          '<div><strong>' + (sel ? "[X] " : "") + displayName + '</strong> [' + e.tier + '] HP:' + e.hp + '/' + e.maxHp + ' ARM:' + e.armor + '</div>' +
          '<div class="meter-line hp-low">[' + bar + ']</div>' + renderStatusPills(e.status) +
          '<div class="enemy-intent-line">' + (dead ? "// SIGNAL LOST //" : "INTENT: " + e.intentDetail) + '</div></div>';
      }).join("") + '</div></div>' + renderVHudHtml() +
      '<div class="ascii-box cyan"><div class="ascii-box-hdr"><span>HAND [DRAW:' + st.drawPile.length + ' DISC:' + st.discardPile.length + ']</span><button class="primary" onclick="endTurn()">END TURN</button></div><div class="card-grid">' +
      st.hand.map((c, i) => '<div class="card ' + c.type + ' ' + (c.cost > st.ram ? "low-ram" : "") + '" onclick="playCard(' + i + ')"><div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div><div style="color:var(--muted);font-size:9px;">' + c.desc + '</div></div>').join("") + '</div></div>';
  } else if (st.phase === "VICTORY_SCREEN") {
    const w = st.victory;
    const banner = window.SpriteFX ? window.SpriteFX.buildVictoryAscii(w.ed, w.xp, tick) : ("VICTORY +E$" + w.ed + " +" + w.xp + " XP");
    v.innerHTML = '<div class="ascii-box green"><div class="ascii-box-hdr"><span>╔═BATTLE VICTORY═╗</span><button onclick="skipCard()">SKIP</button></div>' +
      '<div id="victory-ascii" class="victory-ascii-box">' + banner + '</div><div class="card-grid">' +
      w.cards.map((c, i) => '<div class="card ' + c.type + '" onclick="claimCard(' + i + ')"><div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div><div style="font-size:9px;color:var(--muted);">' + c.desc + '</div></div>').join("") + '</div></div>';
  } else if (st.phase === "HUB") {
    v.innerHTML = '<div class="ascii-box green"><div class="ascii-box-hdr"><span>HUBS [PICKS:' + st.hubPicks + ']</span></div><div class="choice-stack">' +
      st.hubs.map(h => '<button class="choice-btn" ' + (!st.postHeistFree && st.hubsUsed.includes(h) ? "disabled" : "") + ' onclick="useHub(\'' + h + '\')">' + h + '</button>').join("") + '</div></div>';
  } else if (st.phase === "FLATLINE") {
    v.innerHTML = '<div class="ascii-box pink"><div class="ascii-box-hdr"><span>[ SIGNAL LOST // FLATLINE ]</span><button class="primary" onclick="window.state=makeState(\'Corpo\');window.renderApp();">REBOOT</button></div><div id="flatline-ecg" class="flatline-ecg">' + (window.ECG_FRAMES || []) [0] + '</div></div>';
  } else {
    v.innerHTML = '<div class="ascii-box green"><strong>ACT 1 COMPLETE</strong></div>';
  }

  document.getElementById("log").innerHTML = st.logs.map(l => "<div>" + l + "</div>").join("");
  drawAllCanvases();
};

setInterval(() => {
  tick++;
  const spin = ["[|]", "[/]", "[-]", "[\\]"];
  const bs = document.getElementById("belt-spin");
  if (bs) bs.textContent = spin[tick % 4];
  const st = window.state;
  if (!st) return;

  drawAllCanvases();

  if (st.phase === "BATTLE" && window.SpriteFX) {
    document.querySelectorAll(".enemy-row.defeated strong").forEach((el, idx) => {
      const e = st.enemies[idx];
      if (e && e.hp <= 0) el.textContent = window.SpriteFX.crypticName(e.name, tick);
    });
  }
  if (st.phase === "VICTORY_SCREEN" && st.victory && window.SpriteFX) {
    const va = document.getElementById("victory-ascii");
    if (va) va.textContent = window.SpriteFX.buildVictoryAscii(st.victory.ed, st.victory.xp, tick);
  }
  if (st.phase === "FLATLINE") {
    const ecg = document.getElementById("flatline-ecg");
    if (ecg) ecg.textContent = (window.ECG_FRAMES || [])[tick % (window.ECG_FRAMES || []).length];
  }
}, 240);

window.state = makeState("Corpo");
window.renderApp();
loadManifestAndUi();
