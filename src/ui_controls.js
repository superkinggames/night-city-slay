// ============================================================================
// NIGHT CITY SLAY // TOPBAR & DRAWER CONTROLS (src/ui_controls.js)
// Slimmed UI controller delegating FX/Music/SFX Lab to window.FxLab
// (src/fx_lab.js) and Item/Character modals to window.Modals (src/modals.js).
// Wires Pixel 11 XL toggle, CRT, BGM Mute, SFX Mute, Deck Drawer (Card Type
// badges + Rarity-colored titles + Installed Cyberware), FX Lab, Glitch,
// Reset, ESC close, and backdrop click-to-close.
// ============================================================================
(function () {
  function refitAll() {
    if (window.fitArt) window.fitArt();
  }

  function syncBgmButton() {
    const btnBgm = document.getElementById("btnBgm");
    if (!btnBgm || !window.GameMusic) return;
    const muted = window.GameMusic.getStatus().muted;
    btnBgm.textContent = muted ? "BGM:OFF" : "BGM:ON";
    btnBgm.classList.toggle("danger", muted);
    btnBgm.classList.toggle("cyan-btn", !muted);
  }

  function syncSfxButton() {
    const btnSfx = document.getElementById("btnSfx");
    if (!btnSfx || !window.GameAudio) return;
    const muted = window.GameAudio.getStatus().muted;
    btnSfx.textContent = muted ? "SFX:OFF" : "SFX:ON";
    btnSfx.classList.toggle("danger", muted);
    btnSfx.classList.toggle("cyan-btn", !muted);
  }

  function closeAllDrawers() {
    ["drawer-deck", "drawer-fx"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.remove("open");
    });
    if (window.Modals && typeof window.Modals.closeAll === "function") {
      window.Modals.closeAll();
    }
  }

  const btnView = document.getElementById("btnView");
  if (btnView) {
    btnView.onclick = () => {
      const shell = document.getElementById("shell");
      if (!shell) return;
      const p11 = shell.classList.toggle("pixel11xl");
      btnView.textContent = p11 ? "PIXEL 11 XL" : "FULL";
      setTimeout(refitAll, 40);
    };
  }

  const btnCrt = document.getElementById("btnCrt");
  if (btnCrt) {
    btnCrt.onclick = () => {
      const on = document.body.classList.toggle("crt");
      btnCrt.textContent = "CRT:" + (on ? "ON" : "OFF");
    };
  }

  const btnBgm = document.getElementById("btnBgm");
  if (btnBgm) {
    syncBgmButton();
    btnBgm.onclick = () => {
      if (!window.GameMusic) return;
      const muted = window.GameMusic.toggleMute();
      syncBgmButton();
      if (!muted && window.state) window.GameMusic.syncToState(window.state);
    };
  }

  const btnSfx = document.getElementById("btnSfx");
  if (btnSfx) {
    syncSfxButton();
    btnSfx.onclick = () => {
      if (!window.GameAudio) return;
      const muted = window.GameAudio.toggleMute();
      syncSfxButton();
      if (!muted) window.GameAudio.playEvent("ui_select");
    };
  }

  const btnDeck = document.getElementById("btnDeck");
  if (btnDeck) {
    btnDeck.onclick = () => {
      const st = window.state;
      if (!st) return;
      const cntEl = document.getElementById("deck-cnt");
      const gridEl = document.getElementById("deck-grid");
      if (cntEl) cntEl.textContent = st.deck.length;
      if (gridEl) {
        const RV = window.RenderViews || {};
        const typeTag = RV.renderCardTypeTag || (() => "");
        const nameHtml = RV.renderCardNameHtml || (c => c.name);
        const cwBlock = (Array.isArray(st.cyberware) && st.cyberware.length)
          ? ('<div class="deck-cw-banner">INSTALLED CYBERWARE: ' +
              st.cyberware.map(cw => "<strong>" + (cw.icon || "[CW]") + " " + cw.name + "</strong>").join(" • ") +
            "</div>")
          : "";
        gridEl.innerHTML = cwBlock + st.deck.map(c =>
          '<div class="card ' + c.type + '">' +
            '<div class="card-hdr">' +
              '<span class="card-hdr-left">' + typeTag(c) + nameHtml(c, c.name, "", false) + "</span>" +
              '<span class="ram-tag">' + c.cost + "R</span>" +
            "</div>" +
            '<div style="font-size:9px;color:var(--muted);">' + c.desc + "</div>" +
          "</div>"
        ).join("");
      }
      const drawer = document.getElementById("drawer-deck");
      if (drawer) drawer.classList.add("open");
      if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    };
  }

  const btnCloseDeck = document.getElementById("btnCloseDeck");
  if (btnCloseDeck) {
    btnCloseDeck.onclick = () => {
      const drawer = document.getElementById("drawer-deck");
      if (drawer) drawer.classList.remove("open");
    };
  }

  const btnFxLab = document.getElementById("btnFxLab");
  if (btnFxLab) {
    btnFxLab.onclick = () => {
      if (window.FxLab && typeof window.FxLab.build === "function") {
        window.FxLab.build();
      }
      const drawer = document.getElementById("drawer-fx");
      if (drawer) drawer.classList.add("open");
      if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    };
  }

  const btnCloseFx = document.getElementById("btnCloseFx");
  if (btnCloseFx) {
    btnCloseFx.onclick = () => {
      const drawer = document.getElementById("drawer-fx");
      if (drawer) drawer.classList.remove("open");
    };
  }

  const btnGlitch = document.getElementById("btnGlitch");
  if (btnGlitch) {
    btnGlitch.onclick = () => {
      if (window.toggleGlitch) window.toggleGlitch();
    };
  }

  const btnReset = document.getElementById("btnReset");
  if (btnReset) {
    btnReset.onclick = () => {
      if (window.rebootToTitle) window.rebootToTitle();
    };
  }

  // Click dark backdrop outside modal box or press Escape to close drawers/modals
  document.addEventListener("click", e => {
    if (e.target && e.target.classList && e.target.classList.contains("drawer")) {
      if (e.target.id === "drawer-item" && window.Modals) window.Modals.closeBeltItem();
      else if (e.target.id === "drawer-char" && window.Modals) window.Modals.closeCharModal();
      else e.target.classList.remove("open");
    }
  });

  window.addEventListener("keydown", e => {
    if (e.key === "Escape") closeAllDrawers();
  });

  window.addEventListener("resize", refitAll);
})();
