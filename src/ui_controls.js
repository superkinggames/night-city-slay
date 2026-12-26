// ============================================================================
// NIGHT CITY SLAY // TOPBAR, LIVE AUDIO BAR & DRAWER CONTROLS (src/ui_controls.js)
// Slimmed UI controller delegating FX/Music/SFX Lab to window.FxLab (src/fx_lab.js),
// Belt Item Inspection to window.ItemModal (src/item_modal.js), and V Character
// Leveling to window.CharModal (src/char_modal.js).
//
// Build Updates Included:
//   - Topbar Current Track Readout (#topbar-track) & Volume Slider (#rngTopBgmVol)
//     live-synced with window.GameMusic.onStatusChange()
//   - Deck Drawer displays Card Type badges, Rarity-colored titles, Installed
//     Cyberware, and Owned Major Arcana Tarot Relics
//   - Pixel 11 XL toggle, CRT, BGM Mute, SFX Mute, FX Lab, Glitch, Reset,
//     Escape key close, and modal backdrop click-to-close
// ============================================================================
(function () {
  function refitAll() {
    if (window.fitArt) window.fitArt();
  }

  function syncTopbarAudio(statusObj) {
    const st = statusObj || (window.GameMusic ? window.GameMusic.getStatus() : null);
    if (!st) return;

    const btnBgm = document.getElementById("btnBgm");
    if (btnBgm) {
      btnBgm.textContent = st.muted ? "BGM:OFF" : "BGM:ON";
      btnBgm.classList.toggle("danger", !!st.muted);
      btnBgm.classList.toggle("cyan-btn", !st.muted);
    }

    const trackEl = document.getElementById("topbar-track");
    if (trackEl) {
      const name = st.displayName || (window.GameMusic ? window.GameMusic.getDisplayTrackName() : "READY");
      trackEl.textContent = st.muted ? ("♪ " + name + " [MUTE]") : ("♪ " + name);
      trackEl.title = "Active 8-Bit Track: " + (st.currentFile || name) + (st.playing ? " (Playing)" : " (Click anywhere to start audio)");
      trackEl.classList.toggle("is-playing", !!st.playing && !st.muted);
      trackEl.classList.toggle("is-muted", !!st.muted);
    }

    const pct = Math.round((st.volume != null ? st.volume : 0.56) * 100);
    const rng = document.getElementById("rngTopBgmVol");
    if (rng && String(rng.value) !== String(pct)) rng.value = pct;

    const volLbl = document.getElementById("topbar-vol-lbl");
    if (volLbl) volLbl.textContent = pct + "%";

    // Keep FX Lab volume slider in sync if the drawer happens to be open
    const fxRng = document.getElementById("rngFxBgmVol");
    const fxLbl = document.getElementById("fxBgmVolLbl");
    if (fxRng && String(fxRng.value) !== String(pct)) fxRng.value = pct;
    if (fxLbl) fxLbl.textContent = pct + "%";
  }

  window.syncTopbarAudio = syncTopbarAudio;

  function syncSfxButton() {
    const btnSfx = document.getElementById("btnSfx");
    if (!btnSfx || !window.GameAudio) return;
    const muted = window.GameAudio.getStatus().muted;
    btnSfx.textContent = muted ? "SFX:OFF" : "SFX:ON";
    btnSfx.classList.toggle("danger", muted);
    btnSfx.classList.toggle("cyan-btn", !muted);
  }

  function closeAllDrawers() {
    ["drawer-deck", "drawer-fx", "drawer-save"].forEach(id => {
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
    btnBgm.onclick = () => {
      if (!window.GameMusic) return;
      const muted = window.GameMusic.toggleMute();
      if (!muted && window.state) window.GameMusic.syncToState(window.state);
      syncTopbarAudio();
    };
  }

  const rngTopVol = document.getElementById("rngTopBgmVol");
  if (rngTopVol) {
    rngTopVol.addEventListener("input", () => {
      if (!window.GameMusic) return;
      const pct = parseInt(rngTopVol.value, 10) || 0;
      window.GameMusic.setVolume(pct / 100);
      if (pct > 0 && window.GameMusic.getStatus().muted) {
        window.GameMusic.setMuted(false);
      }
      syncTopbarAudio();
    });
  }

  if (window.GameMusic && typeof window.GameMusic.onStatusChange === "function") {
    window.GameMusic.onStatusChange(syncTopbarAudio);
  }
  syncTopbarAudio();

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
          ? ('<div class="deck-cw-banner">INSTALLED CYBERWARE (' + st.cyberware.length + "): " +
              st.cyberware.map(cw => "<strong>" + (cw.icon || "[CW]") + " " + cw.name + "</strong>").join(" • ") +
            "</div>")
          : "";
        const tarotBlock = (Array.isArray(st.tarots) && st.tarots.length)
          ? ('<div class="deck-cw-banner" style="border-color:rgba(252,238,10,0.5);color:var(--yellow);">MAJOR ARCANA TAROT (' + st.tarots.length + "): " +
              st.tarots.map(tc => "<strong>" + (tc.symbol || tc.name) + "</strong>").join(" • ") +
            "</div>")
          : "";
        const getRarityCls = RV.getRarityClass || (r => "rarity-" + (r || "Common"));
        const escAttr = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
        gridEl.innerHTML = cwBlock + tarotBlock + st.deck.map(c => {
          const sprPath = (window.NCS_CATALOG && typeof window.NCS_CATALOG.getCardSpriteAsset === "function")
            ? window.NCS_CATALOG.getCardSpriteAsset(c)
            : (c.spriteAsset || null);
          const artSlot = sprPath
            ? (
                '<div class="victory-card-art ' + getRarityCls(c.quality) + '">' +
                  '<canvas class="sprite-canvas" data-shop-sprite="' + escAttr(sprPath) + '" data-shop-fallback="' + escAttr("[" + (c.type || "CARD") + "]") + '" data-shop-w="88"></canvas>' +
                "</div>"
              )
            : "";
          return (
            '<div class="card victory-card ' + c.type + '">' +
              '<div class="card-hdr">' +
                '<span class="card-hdr-left">' + typeTag(c) + nameHtml(c, c.name, "", false) + "</span>" +
                '<span class="ram-tag">' + c.cost + "R</span>" +
              "</div>" +
              '<div class="victory-card-body">' +
                artSlot +
                '<div class="victory-card-desc">' + c.desc + "</div>" +
              "</div>" +
            "</div>"
          );
        }).join("");
        if (window.ItemModal && typeof window.ItemModal.renderShopCanvases === "function") {
          window.ItemModal.renderShopCanvases(gridEl);
        }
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

  const btnSave = document.getElementById("btnSave");
  if (btnSave) {
    btnSave.onclick = () => {
      if (window.SaveSystem && typeof window.SaveSystem.openModal === "function") {
        window.SaveSystem.openModal();
      }
    };
  }

  const btnCloseSave = document.getElementById("btnCloseSave");
  if (btnCloseSave) {
    btnCloseSave.onclick = () => {
      if (window.SaveSystem && typeof window.SaveSystem.closeModal === "function") {
        window.SaveSystem.closeModal();
      } else {
        const drawer = document.getElementById("drawer-save");
        if (drawer) drawer.classList.remove("open");
      }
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

  document.addEventListener("click", e => {
    if (e.target && e.target.classList && e.target.classList.contains("drawer")) {
      if (e.target.id === "drawer-item" && window.ItemModal) window.ItemModal.close();
      else if (e.target.id === "drawer-char" && window.CharModal) window.CharModal.close();
      else e.target.classList.remove("open");
    }
  });

  window.addEventListener("keydown", e => {
    if (e.key === "Escape") closeAllDrawers();
  });

  window.addEventListener("resize", refitAll);
})();
