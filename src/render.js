// Night City Slay - Asset Loader & Renderer (src/render.js)
// Loads untouched half-block HTML exports directly from /assets/ via data/manifest.json.
// Zero hue-rotate hacks for faction sprites; Quest & Stage live in V's HUD; Status pills on V & Enemies.

const VFX = {
  slash:  { color: "#fcee0a", text: "/// SLASH! ///\n  CRITICAL HIT" },
  burst:  { color: "#ffaa00", text: "*+* BURST *+*\n  DOUBLE TAP" },
  shock:  { color: "#00f0ff", text: ">> SHOCK <<\n  EMP SURGE" },
  burn:   { color: "#ff4d00", text: "^~^ BURN ^~^\n  THERMAL DOT" },
  ping:   { color: "#00f0ff", text: "[o_o] PING!\n  WEAKPOINT" },
  shield: { color: "#b829ff", text: "╔═[BLOCK]═╗\n║ ARMOR+  ║" },
  hitV:   { color: "#ff0055", text: "!! HIT !!\n  [░▒▓]" }
};

let manifest = null;
const assetCache = {};
let tick = 0;

async function loadManifestAndUi() {
  const pill = document.getElementById("hdr-pill");
  try {
    const res = await fetch("./data/manifest.json");
    if (!res.ok) throw new Error("manifest HTTP " + res.status);
    manifest = await res.json();
    await fetchAsset(manifest.ui.header);
    await fetchAsset(manifest.ui.v_avatar);
    if (pill) pill.textContent = "ASSETS:OK";
    window.renderApp();
  } catch (err) {
    if (pill) pill.textContent = "ASSETS:LOCAL";
    logMsg("Manifest fetch note: " + err.message);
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
  return fac ? (fac[enemy.tier] || fac["NORM"]) : null;
}

window.fireVfx = function(targetId, frameId, type) {
  const fx = VFX[type] || VFX.slash;
  const targetEl = document.getElementById(targetId);
  const frameEl = document.getElementById(frameId);
  if (targetEl) {
    targetEl.style.color = fx.color;
    targetEl.style.textShadow = "0 0 10px " + fx.color + ", 0 0 2px #000";
    targetEl.textContent = fx.text.split("\\n").join("\n");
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

function crypticName(name) {
  return name.split("").map((ch, idx) => ch === " " ? " " : CRYPTIC[(idx + tick) % CRYPTIC.length]).join("");
}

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
  const safeStr = "█".repeat(safeCells);
  const blinkStr = threatCells > 0 ? '<span class="hp-threat">' + "▒".repeat(threatCells) + "</span>" : "";
  const emptyStr = "░".repeat(Math.max(0, len - hpCells));
  const cls = st.hp / st.maxHp > 0.55 ? "hp-ok" : (st.hp / st.maxHp > 0.3 ? "hp-mid" : "hp-low");
  return '<span class="meter-line ' + cls + '">HP [' + safeStr + blinkStr + emptyStr + "] " + st.hp + "/" + st.maxHp + (threat > 0 ? " (-" + threat + "!)" : "") + "</span>";
}

function buildRamBar() {
  const st = window.state;
  const segs = Array.from({ length: st.maxRam }, (_, i) =>
    '<span class="ram-seg ' + (i < st.ram ? "active" : "empty") + '">' + (i < st.ram ? "▮" : "·") + "</span>"
  ).join("");
  return '<div class="ram-2077"><span>RAM</span>' + segs + "<strong>" + st.ram + "/" + st.maxRam + "</strong></div>";
}

function renderStatusPills(statusObj) {
  const keys = Object.keys(statusObj || {});
  if (!keys.length) return "";
  return '<div class="status-row">' + keys.map(k =>
    '<span class="st-badge st-' + k + '">' + k + " " + statusObj[k] + "</span>"
  ).join("") + "</div>";
}

function fitArt(outerId, innerId) {
  const outer = document.getElementById(outerId);
  const inner = document.getElementById(innerId);
  if (!outer || !inner) return;
  if (!inner.innerHTML.trim()) { outer.style.height = "0px"; return; }
  inner.style.transform = "none";
  const natW = inner.scrollWidth || 1;
  const natH = inner.scrollHeight || 1;
  const avail = Math.max(60, outer.clientWidth - 2);
  const scale = Math.min(1, avail / natW);
  inner.style.transform = "scale(" + scale.toFixed(4) + ")";
  outer.style.height = Math.max(20, Math.ceil(natH * scale)) + "px";
}

function renderVHudHtml() {
  const st = window.state;
  const vFile = manifest && manifest.ui ? manifest.ui.v_avatar : null;
  const vArt = (vFile && assetCache[vFile]) ? assetCache[vFile] : "<pre>V</pre>";
  const qLabel = st.active ? st.active.quest.name : ("MAIN " + st.mainIdx + "/4");
  const sLabel = st.phase === "BATTLE" ? ("STAGE " + st.battleIdx + "/" + st.battleTotal) : st.phase;
  return (
    '<div id="v-box" class="ascii-box cyan">' +
      '<div class="ascii-box-hdr">' +
        '<span>╟─V [' + st.lifepath.toUpperCase() + ']─╢</span>' +
        '<span class="pill">BLK:' + st.block + ' | E$:' + st.eddies + ' | L' + st.level + '</span>' +
      '</div>' +
      '<div class="v-quest-bar"><span>QUEST: ' + qLabel + '</span><span>' + sLabel + '</span></div>' +
      '<div class="v-grid">' +
        '<div>' +
          buildHpBar() +
          buildRamBar() +
          renderStatusPills(st.playerStatus) +
          '<div class="v-mini-row">' +
            '<div class="v-mini-cell">DECK:' + st.deck.length + '</div>' +
            '<div class="v-mini-cell">DISC:' + st.discardPile.length + '</div>' +
            '<div class="v-mini-cell">GLITCH:T' + st.glitchTier + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v-avatar-box">' +
          '<div id="v-vfx" class="vfx-layer"></div>' +
          '<div id="v-outer" class="art-outer"><div id="v-inner" class="art-inner">' + vArt + '</div></div>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

window.renderApp = async function() {
  const st = window.state;
  if (!st) return;

  const shell = document.getElementById("shell");
  const isFlatline = st.phase === "FLATLINE";
  shell.classList.toggle("flatline-mode", isFlatline);

  const hdrFile = manifest && manifest.ui ? manifest.ui.header : null;
  const hdrArt = (hdrFile && assetCache[hdrFile]) ? assetCache[hdrFile] : "<pre>NIGHT CITY SLAY</pre>";
  document.getElementById("header-inner").innerHTML = hdrArt;
  fitArt("header-outer", "header-inner");

  document.getElementById("belt").innerHTML = st.belt.map((x, i) =>
    '<div class="belt-slot ' + (x ? "filled" : "") + '">' + (x || "SLOT " + (i + 1)) + "</div>"
  ).join("");

  const v = document.getElementById("view");
  if (st.phase === "TITLE") {
    v.innerHTML =
      '<div class="ascii-box cyan">' +
        '<div class="ascii-box-hdr"><span>SELECT LIFEPATH [3 RAM • 0 ITEMS]</span></div>' +
        '<div class="choice-stack">' +
          Object.keys(LIFEPATHS).map(k =>
            '<button class="choice-btn main" onclick="startRun(\'' + k + '\')"><strong>' + LIFEPATHS[k].label + '</strong></button>'
          ).join("") +
        '</div>' +
      '</div>';
  } else if (st.phase === "BOARD") {
    v.innerHTML =
      renderVHudHtml() +
      '<div class="ascii-box">' +
        '<div class="ascii-box-hdr"><span>WATSON BOARD [GIGS:' + st.gigPool.length + ']</span></div>' +
        '<div class="choice-stack">' +
          st.options.map((o, i) =>
            '<button class="choice-btn ' + (o.kind === "MAIN" ? "main" : "") + '" onclick="startQuest(' + i + ')">[' + o.kind + '] ' + o.quest.name + ' (' + o.quest.battles + ' battles)</button>'
          ).join("") +
        '</div>' +
      '</div>';
    fitArt("v-outer", "v-inner");
  } else if (st.phase === "BATTLE") {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const assetFile = getEnemyAssetName(target);
    let eArt = (assetFile && assetCache[assetFile]) ? assetCache[assetFile] : "<pre>[LOADING " + (assetFile || "SPRITE") + "]</pre>";
    if (assetFile && !assetCache[assetFile]) {
      fetchAsset(assetFile).then(() => window.renderApp());
    }
    v.innerHTML =
      '<div id="enemy-box" class="ascii-box pink">' +
        '<div class="ascii-box-hdr"><span>[' + target.faction.toUpperCase() + ' // ' + target.tier + '] ' + target.name + '</span><span>STAGE ' + st.battleIdx + '/' + st.battleTotal + '</span></div>' +
        '<div id="enemy-outer" class="art-outer"><div id="enemy-vfx" class="vfx-layer"></div><div id="enemy-inner" class="art-inner">' + eArt + '</div></div>' +
      '</div>' +
      '<div class="ascii-box pink">' +
        '<div class="ascii-box-hdr"><span>HOSTILES [TAP TO TARGET]</span></div>' +
        '<div class="enemy-list">' +
          st.enemies.map((e, i) => {
            const dead = e.hp <= 0;
            const sel = !dead && i === st.targetIdx;
            const bar = "█".repeat(Math.round((e.hp / e.maxHp) * 12)) + "░".repeat(12 - Math.round((e.hp / e.maxHp) * 12));
            return (
              '<div class="enemy-row ' + (sel ? "target" : "") + ' ' + (dead ? "defeated" : "") + '" onclick="if(' + !dead + '){window.state.targetIdx=' + i + ';window.renderApp();}">' +
                '<div><strong>' + (sel ? "[X] " : "") + (dead ? crypticName(e.name) : e.name) + '</strong> [' + e.tier + '] HP:' + e.hp + '/' + e.maxHp + ' ARM:' + e.armor + '</div>' +
                '<div class="meter-line hp-low">[' + bar + ']</div>' +
                renderStatusPills(e.status) +
                '<div class="enemy-intent-line">' + (dead ? "// SIGNAL LOST //" : "INTENT: " + e.intentDetail) + '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>' +
      '</div>' +
      renderVHudHtml() +
      '<div class="ascii-box cyan">' +
        '<div class="ascii-box-hdr"><span>HAND [DRAW:' + st.drawPile.length + ' DISC:' + st.discardPile.length + ']</span><button class="primary" onclick="endTurn()">END TURN</button></div>' +
        '<div class="card-grid">' +
          st.hand.map((c, i) =>
            '<div class="card ' + c.type + ' ' + (c.cost > st.ram ? "low-ram" : "") + '" onclick="playCard(' + i + ')">' +
              '<div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div>' +
              '<div style="color:var(--muted);font-size:9px;">' + c.desc + '</div>' +
            '</div>'
          ).join("") +
        '</div>' +
      '</div>';
    fitArt("enemy-outer", "enemy-inner");
    fitArt("v-outer", "v-inner");
  } else if (st.phase === "VICTORY_SCREEN") {
    const w = st.victory;
    v.innerHTML =
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr"><span>╔═BATTLE VICTORY═╗</span><button onclick="skipCard()">SKIP</button></div>' +
        '<div style="font-size:10px;color:var(--green);margin-bottom:5px;">+E$' + w.ed + ' | +' + w.xp + ' XP | PICK 1 (' + w.cards.length + ')</div>' +
        '<div class="card-grid">' +
          w.cards.map((c, i) =>
            '<div class="card ' + c.type + '" onclick="claimCard(' + i + ')">' +
              '<div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div>' +
              '<div style="font-size:9px;color:var(--muted);">' + c.desc + '</div>' +
            '</div>'
          ).join("") +
        '</div>' +
      '</div>';
  } else if (st.phase === "HUB") {
    v.innerHTML =
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr"><span>HUBS [PICKS:' + st.hubPicks + ']</span></div>' +
        '<div class="choice-stack">' +
          st.hubs.map(h =>
            '<button class="choice-btn" ' + (!st.postHeistFree && st.hubsUsed.includes(h) ? "disabled" : "") + ' onclick="useHub(\'' + h + '\')">' + h + '</button>'
          ).join("") +
        '</div>' +
      '</div>';
  } else if (st.phase === "FLATLINE") {
    v.innerHTML =
      '<div class="ascii-box pink">' +
        '<div class="ascii-box-hdr"><span>[ SIGNAL LOST // FLATLINE ]</span><button class="primary" onclick="window.state=makeState(\'Corpo\');window.renderApp();">REBOOT</button></div>'
        '<div id="flatline-ecg" class="flatline-ecg">' + ECG_FRAMES[0] + '</div>' +
      '</div>';
  } else {
    v.innerHTML = '<div class="ascii-box green"><strong>ACT 1 COMPLETE</strong></div>';
  }

  document.getElementById("log").innerHTML = st.logs.map(l => "<div>" + l + "</div>").join("");
};

setInterval(() => {
  tick++;
  const spin = ["[|]", "[/]", "[-]", "[\\]"];
  const bs = document.getElementById("belt-spin");
  if (bs) bs.textContent = spin[tick % 4];
  const st = window.state;
  if (st && st.phase === "BATTLE") {
    document.querySelectorAll(".enemy-row.defeated strong").forEach((el, idx) => {
      const e = st.enemies[idx];
      if (e && e.hp <= 0) el.textContent = crypticName(e.name);
    });
  }
  if (st && st.phase === "FLATLINE") {
    const ecg = document.getElementById("flatline-ecg");
    if (ecg) ecg.textContent = ECG_FRAMES[tick % ECG_FRAMES.length];
  }
}, 260);

document.getElementById("btnView").onclick = () => {
  const p7 = document.getElementById("shell").classList.toggle("pixel7");
  document.getElementById("btnView").textContent = p7 ? "PIXEL 7" : "FULL";
  setTimeout(() => { fitArt("header-outer", "header-inner"); fitArt("enemy-outer", "enemy-inner"); fitArt("v-outer", "v-inner"); }, 40);
};
document.getElementById("btnCrt").onclick = () => {
  const on = document.body.classList.toggle("crt");
  document.getElementById("btnCrt").textContent = "CRT:" + (on ? "ON" : "OFF");
};
document.getElementById("btnDeck").onclick = () => {
  const st = window.state;
  document.getElementById("deck-cnt").textContent = st.deck.length;
  document.getElementById("deck-grid").innerHTML = st.deck.map(c =>
    '<div class="card ' + c.type + '"><div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div><div style="font-size:9px;color:var(--muted);">' + c.desc + '</div></div>'
  ).join("");
  document.getElementById("drawer-deck").classList.add("open");
};
document.getElementById("btnGlitch").onclick = toggleGlitch;
document.getElementById("btnReset").onclick = () => { window.state = makeState("Corpo"); window.renderApp(); };
window.addEventListener("resize", () => { fitArt("header-outer", "header-inner"); fitArt("enemy-outer", "enemy-inner"); fitArt("v-outer", "v-inner"); });

window.state = makeState("Corpo");
window.renderApp();
loadManifestAndUi();
