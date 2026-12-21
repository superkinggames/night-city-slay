// ============================================================================
// NIGHT CITY SLAY // TOPBAR & DRAWER CONTROLS (src/ui_controls.js)
// Slimmed UI controller delegating FX/SFX Lab rendering to window.FxLab
// (src/fx_lab.js). Wires Pixel 11 XL toggle, CRT, SFX Mute, Deck Drawer
// (with Cyberware & Quality badges), FX Lab Drawer, Glitch, and Reset.
// ============================================================================
(function () {
  function refitAll() {
    if (window.fitArt) window.fitArt();
  }

  function syncSfxButton() {
    const btnSfx = document.getElementById("btnSfx");
    if (!btnSfx || !window.GameAudio) return;
    const muted = window.GameAudio.getStatus().muted;
    btnSfx.textContent = muted ? "SFX:OFF" : "SFX:ON";
    btnSfx.classList.toggle("danger", muted);
    btnSfx.classList.toggle("cyan-btn", !muted);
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
        const qTag = (window.RenderViews && window.RenderViews.renderCardQualityTag)
          ? window.RenderViews.renderCardQualityTag
          : (() => "");
        const cwBlock = (Array.isArray(st.cyberware) && st.cyberware.length)
          ? ('<div class="deck-cw-banner">INSTALLED CYBERWARE: ' +
              st.cyberware.map(cw => '<strong>' + (cw.icon || "[CW]") + ' ' + cw.name + '</strong>').join(" • ") +
            '</div>')
          : "";
        gridEl.innerHTML = cwBlock + st.deck.map(c =>
          '<div class="card ' + c.type + '">' +
            '<div class="card-hdr"><span>' + qTag(c) + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div>' +
            '<div style="font-size:9px;color:var(--muted);">' + c.desc + '</div>' +
          '</div>'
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

  window.addEventListener("resize", refitAll);
})();
