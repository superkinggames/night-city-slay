// ============================================================================
// NIGHT CITY SLAY // CONSOLIDATED AUDIO SETTINGS MODAL (src/audio_modal.js)
// Opened via the single topbar Speaker button (#btnAudio). Houses ALL audio
// controls in one modular panel to keep the topbar clean and prevent drift:
//   - Master Mute All quick button
//   - 8-Bit Music (BGM): Mute, Volume %, Live Track Readout, Track Switcher,
//       Procedural Engine Mode (AUTO / PROC / FILE) & Reroll
//   - 8-Bit SFX: Mute, Volume %, Test SFX button
//   - SAM Voice & Narration: Mute, Volume %, Enemy Barks toggle, Ending
//       Narration toggle, Test Enemy Bark & Test Narration buttons
// ============================================================================
window.AudioModal = (function () {
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSnapshot() {
    const bgm = (window.GameMusic && typeof window.GameMusic.getStatus === "function")
      ? window.GameMusic.getStatus()
      : { muted: false, volume: 0.56, displayName: "READY", currentFile: "", playing: false, procMode: "auto" };
    const sfx = (window.GameAudio && typeof window.GameAudio.getStatus === "function")
      ? window.GameAudio.getStatus()
      : { muted: false, masterVolume: 0.78, cueCount: 0, bridgeCueCount: 0 };
    const vox = (window.GameVoice && typeof window.GameVoice.getStatus === "function")
      ? window.GameVoice.getStatus()
      : { muted: false, volume: 0.76, barksEnabled: true, narrationEnabled: true, voiceCount: 0, bankCount: 0, bridgeActive: false };
    const allMuted = !!(bgm.muted && sfx.muted && vox.muted);
    const anyMuted = !!(bgm.muted || sfx.muted || vox.muted);
    return { bgm, sfx, vox, allMuted, anyMuted };
  }

  function syncButton() {
    const btn = document.getElementById("btnAudio");
    if (!btn) return;
    const snap = getSnapshot();
    if (snap.allMuted) {
      btn.textContent = "🔇";
      btn.title = "Audio Settings (ALL MUTED)";
      btn.classList.add("danger");
      btn.classList.remove("cyan-btn");
    } else if (snap.anyMuted) {
      btn.textContent = "🔉";
      btn.title = "Audio Settings (Partial Mute — Click to configure BGM, SFX & SAM Voice)";
      btn.classList.remove("danger");
      btn.classList.add("cyan-btn");
    } else {
      btn.textContent = "🔊";
      btn.title = "Audio Settings — BGM: " + (snap.bgm.displayName || "ON") + " • SFX & SAM Voice ON";
      btn.classList.remove("danger");
      btn.classList.add("cyan-btn");
    }

    // If modal is open, keep live readouts in sync without tearing down sliders mid-drag
    const drawer = document.getElementById("drawer-audio");
    if (drawer && drawer.classList.contains("open")) {
      const trk = document.getElementById("audioModalTrack");
      if (trk) {
        const name = snap.bgm.displayName || "READY";
        trk.textContent = snap.bgm.muted ? ("♪ " + name + " [MUTED]") : ("♪ " + name);
        trk.classList.toggle("is-muted", !!snap.bgm.muted);
      }
      const bPct = Math.round((snap.bgm.volume != null ? snap.bgm.volume : 0.56) * 100);
      const bLbl = document.getElementById("audioModalBgmLbl");
      if (bLbl) bLbl.textContent = bPct + "%";
      const sPct = Math.round((snap.sfx.masterVolume != null ? snap.sfx.masterVolume : 0.78) * 100);
      const sLbl = document.getElementById("audioModalSfxLbl");
      if (sLbl) sLbl.textContent = sPct + "%";
      const vPct = Math.round((snap.vox.volume != null ? snap.vox.volume : 0.76) * 100);
      const vLbl = document.getElementById("audioModalVoxLbl");
      if (vLbl) vLbl.textContent = vPct + "%";
    }
  }

  function render() {
    const body = document.getElementById("audio-modal-body");
    if (!body) return;
    const { bgm, sfx, vox, allMuted } = getSnapshot();
    const bPct = Math.round((bgm.volume != null ? bgm.volume : 0.56) * 100);
    const sPct = Math.round((sfx.masterVolume != null ? sfx.masterVolume : 0.78) * 100);
    const vPct = Math.round((vox.volume != null ? vox.volume : 0.76) * 100);
    const procMode = (window.GameMusic && typeof window.GameMusic.getProcMode === "function")
      ? window.GameMusic.getProcMode()
      : "hybrid";
    const rawTracks = (window.GameMusic && typeof window.GameMusic.listManifestTracks === "function")
      ? window.GameMusic.listManifestTracks()
      : {};
    const seenFiles = new Set();
    const trackList = [];
    if (Array.isArray(rawTracks)) {
      rawTracks.forEach(t => {
        const file = (typeof t === "string") ? t : (t && (t.file || t.filename) || "");
        if (!file || seenFiles.has(file)) return;
        seenFiles.add(file);
        const label = (typeof t === "string") ? t.replace(/\.json$/i, "").replace(/[_-]+/g, " ").toUpperCase() : (t.label || file);
        trackList.push({ file, label });
      });
    } else if (rawTracks && typeof rawTracks === "object") {
      Object.keys(rawTracks).forEach(k => {
        const file = rawTracks[k];
        if (!file || typeof file !== "string" || seenFiles.has(file)) return;
        seenFiles.add(file);
        const clean = file.replace(/\.json$/i, "").replace(/_\d+B_[A-Za-z#]+_CAP\d+$/i, "").replace(/[_-]+/g, " ").toUpperCase();
        trackList.push({ file, label: clean + " (" + k.toUpperCase() + ")" });
      });
    }

    const trackOpts = trackList.map(t => {
      const sel = t.file && bgm.currentFile === t.file ? "selected" : "";
      return '<option value="' + escHtml(t.file) + '" ' + sel + ">" + escHtml(t.label) + "</option>";
    }).join("");

    body.innerHTML =
      '<div class="audio-modal-stack">' +
        '<div class="audio-modal-top-bar">' +
          '<span id="audioModalTrack" class="audio-track-pill' + (bgm.muted ? " is-muted" : "") + '">♪ ' + escHtml(bgm.displayName || "READY") + (bgm.muted ? " [MUTED]" : "") + "</span>" +
          '<button type="button" id="btnAudioMuteAll" class="' + (allMuted ? "primary" : "danger") + '">' + (allMuted ? "🔊 UNMUTE ALL" : "🔇 MUTE ALL") + "</button>" +
        "</div>" +

        // 1. 8-BIT MUSIC (BGM)
        '<div class="audio-channel-card">' +
          '<div class="audio-ch-hdr">' +
            '<span class="audio-ch-title">♫ 8-BIT SOUNDTRACK (BGM)</span>' +
            '<button type="button" id="btnAudioBgmMute" class="' + (bgm.muted ? "danger" : "cyan-btn") + '">' + (bgm.muted ? "BGM:OFF" : "BGM:ON") + "</button>" +
          "</div>" +
          '<div class="audio-slider-row">' +
            '<span class="audio-slider-lbl">VOLUME</span>' +
            '<input id="rngAudioBgmVol" class="audio-range" type="range" min="0" max="100" step="2" value="' + bPct + '" />' +
            '<span id="audioModalBgmLbl" class="audio-pct">' + bPct + "%</span>" +
          "</div>" +
          '<div class="audio-sub-row">' +
            '<span class="audio-slider-lbl">ENGINE</span>' +
            '<div class="hub-inline-btns">' +
              ["hybrid", "proc", "curated"].map(m =>
                '<button type="button" class="audio-mode-btn ' + (procMode === m ? "primary" : "") + '" data-audio-procmode="' + m + '">' + m.toUpperCase() + "</button>"
              ).join("") +
              '<button type="button" id="btnAudioProcReroll" class="cyan-btn" title="Roll a fresh procedural soundtrack">🎲 REROLL</button>' +
            "</div>" +
          "</div>" +
          (trackOpts
            ? ('<div class="audio-sub-row">' +
                '<span class="audio-slider-lbl">TRACK</span>' +
                '<select id="selAudioTrack" class="audio-select">' +
                  '<option value="">-- Auto-Sync To Screen --</option>' + trackOpts +
                "</select>" +
              "</div>")
            : "") +
        "</div>" +

        // 2. 8-BIT SOUND EFFECTS (SFX)
        '<div class="audio-channel-card">' +
          '<div class="audio-ch-hdr">' +
            '<span class="audio-ch-title">⚡ 8-BIT SOUND EFFECTS (SFX)</span>' +
            '<div class="hub-inline-btns">' +
              '<button type="button" id="btnAudioTestSfx">TEST</button>' +
              '<button type="button" id="btnAudioSfxMute" class="' + (sfx.muted ? "danger" : "cyan-btn") + '">' + (sfx.muted ? "SFX:OFF" : "SFX:ON") + "</button>" +
            "</div>" +
          "</div>" +
          '<div class="audio-slider-row">' +
            '<span class="audio-slider-lbl">VOLUME</span>' +
            '<input id="rngAudioSfxVol" class="audio-range" type="range" min="0" max="100" step="2" value="' + sPct + '" />' +
            '<span id="audioModalSfxLbl" class="audio-pct">' + sPct + "%</span>" +
          "</div>" +
        "</div>" +

        // 3. SAM VOICE, ENEMY BARKS & ENDING NARRATION
        '<div class="audio-channel-card is-voice">' +
          '<div class="audio-ch-hdr">' +
            '<span class="audio-ch-title">🗣 SAM VOICE &amp; NARRATION</span>' +
            '<div class="hub-inline-btns">' +
              (vox.bridgeActive ? '<span class="pill" style="color:var(--green);">STUDIO LIVE</span>' : "") +
              '<button type="button" id="btnAudioVoxMute" class="' + (vox.muted ? "danger" : "cyan-btn") + '">' + (vox.muted ? "VOICE:OFF" : "VOICE:ON") + "</button>" +
            "</div>" +
          "</div>" +
          '<div class="audio-slider-row">' +
            '<span class="audio-slider-lbl">VOLUME</span>' +
            '<input id="rngAudioVoxVol" class="audio-range" type="range" min="0" max="100" step="2" value="' + vPct + '" />' +
            '<span id="audioModalVoxLbl" class="audio-pct">' + vPct + "%</span>" +
          "</div>" +
          '<div class="audio-toggle-grid">' +
            '<label class="audio-chk"><input type="checkbox" id="chkAudioBarks" ' + (vox.barksEnabled ? "checked" : "") + ' /> Enemy Barks &amp; SFX</label>' +
            '<label class="audio-chk"><input type="checkbox" id="chkAudioNarr" ' + (vox.narrationEnabled ? "checked" : "") + ' /> Ending Narration</label>' +
          "</div>" +
          '<div class="audio-sub-row">' +
            '<span class="audio-meta-note">' + (vox.voiceCount || 0) + " profiles • " + (vox.bankCount || 0) + " banks loaded</span>" +
            '<div class="hub-inline-btns">' +
              '<button type="button" id="btnAudioTestBark" class="cyan-btn">TEST BARK</button>' +
              '<button type="button" id="btnAudioTestNarr" class="primary">TEST NARRATOR</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    bindEvents();
  }

  function bindEvents() {
    const muteAll = document.getElementById("btnAudioMuteAll");
    if (muteAll) {
      muteAll.onclick = () => {
        const snap = getSnapshot();
        const nextMuted = !snap.allMuted;
        if (window.GameMusic) {
          window.GameMusic.setMuted(nextMuted);
          if (!nextMuted && window.state) window.GameMusic.syncToState(window.state);
        }
        if (window.GameAudio) window.GameAudio.setMuted(nextMuted);
        if (window.GameVoice) window.GameVoice.setMuted(nextMuted);
        render();
        syncButton();
      };
    }

    const bgmMute = document.getElementById("btnAudioBgmMute");
    if (bgmMute) {
      bgmMute.onclick = () => {
        if (!window.GameMusic) return;
        const m = window.GameMusic.toggleMute();
        if (!m && window.state) window.GameMusic.syncToState(window.state);
        render();
        syncButton();
      };
    }

    const rngBgm = document.getElementById("rngAudioBgmVol");
    if (rngBgm) {
      rngBgm.oninput = () => {
        if (!window.GameMusic) return;
        const pct = parseInt(rngBgm.value, 10) || 0;
        window.GameMusic.setVolume(pct / 100);
        if (pct > 0 && window.GameMusic.getStatus().muted) window.GameMusic.setMuted(false);
        syncButton();
      };
    }

    document.querySelectorAll("[data-audio-procmode]").forEach(btn => {
      btn.onclick = () => {
        if (!window.GameMusic || typeof window.GameMusic.setProcMode !== "function") return;
        window.GameMusic.setProcMode(btn.getAttribute("data-audio-procmode"));
        if (window.state) window.GameMusic.syncToState(window.state);
        render();
        syncButton();
      };
    });

    const btnReroll = document.getElementById("btnAudioProcReroll");
    if (btnReroll) {
      btnReroll.onclick = () => {
        if (window.GameMusic && typeof window.GameMusic.rerollProcedural === "function") {
          window.GameMusic.rerollProcedural();
        }
        render();
        syncButton();
      };
    }

    const selTrack = document.getElementById("selAudioTrack");
    if (selTrack) {
      selTrack.onchange = () => {
        if (!window.GameMusic) return;
        if (selTrack.value) {
          window.GameMusic.playFile(selTrack.value);
        } else if (window.state) {
          window.GameMusic.syncToState(window.state);
        }
        syncButton();
      };
    }

    const sfxMute = document.getElementById("btnAudioSfxMute");
    if (sfxMute) {
      sfxMute.onclick = () => {
        if (!window.GameAudio) return;
        const m = window.GameAudio.toggleMute();
        if (!m) window.GameAudio.playEvent("ui_select");
        render();
        syncButton();
      };
    }

    const rngSfx = document.getElementById("rngAudioSfxVol");
    if (rngSfx) {
      rngSfx.oninput = () => {
        if (!window.GameAudio) return;
        const pct = parseInt(rngSfx.value, 10) || 0;
        window.GameAudio.setMasterVolume(pct / 100);
        if (pct > 0 && window.GameAudio.getStatus().muted) window.GameAudio.setMuted(false);
        syncButton();
      };
    }

    const testSfx = document.getElementById("btnAudioTestSfx");
    if (testSfx) {
      testSfx.onclick = () => {
        if (window.GameAudio) window.GameAudio.playEvent("weapon_crit");
      };
    }

    const voxMute = document.getElementById("btnAudioVoxMute");
    if (voxMute) {
      voxMute.onclick = () => {
        if (!window.GameVoice) return;
        window.GameVoice.toggleMute();
        render();
        syncButton();
      };
    }

    const rngVox = document.getElementById("rngAudioVoxVol");
    if (rngVox) {
      rngVox.oninput = () => {
        if (!window.GameVoice) return;
        const pct = parseInt(rngVox.value, 10) || 0;
        window.GameVoice.setVolume(pct / 100);
        if (pct > 0 && window.GameVoice.getStatus().muted) window.GameVoice.setMuted(false);
        syncButton();
      };
    }

    const chkBarks = document.getElementById("chkAudioBarks");
    if (chkBarks) {
      chkBarks.onchange = () => {
        if (window.GameVoice) window.GameVoice.setBarksEnabled(chkBarks.checked);
        syncButton();
      };
    }

    const chkNarr = document.getElementById("chkAudioNarr");
    if (chkNarr) {
      chkNarr.onchange = () => {
        if (window.GameVoice) window.GameVoice.setNarrationEnabled(chkNarr.checked);
        syncButton();
      };
    }

    const testBark = document.getElementById("btnAudioTestBark");
    if (testBark) {
      testBark.onclick = () => {
        if (!window.GameVoice) return;
        if (window.GameVoice.getStatus().muted) { window.GameVoice.setMuted(false); render(); syncButton(); }
        window.GameVoice.triggerEvent("boss_intro", { unit: "Adam Smasher" }, { force: true });
      };
    }

    const testNarr = document.getElementById("btnAudioTestNarr");
    if (testNarr) {
      testNarr.onclick = () => {
        if (!window.GameVoice) return;
        if (window.GameVoice.getStatus().muted) { window.GameVoice.setMuted(false); render(); syncButton(); }
        window.GameVoice.speakDirect("Night City Slay. Neural link online.", "mikoshi_narrator", { noJitter: true });
      };
    }
  }

  function open() {
    try { render(); } catch (err) { console.error("AudioModal render error:", err); }
    const drawer = document.getElementById("drawer-audio");
    if (drawer) drawer.classList.add("open");
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  }

  function close() {
    const drawer = document.getElementById("drawer-audio");
    if (drawer) drawer.classList.remove("open");
  }

  if (window.GameMusic && typeof window.GameMusic.onStatusChange === "function") {
    window.GameMusic.onStatusChange(syncButton);
  }
  if (window.GameVoice && typeof window.GameVoice.onStatusChange === "function") {
    window.GameVoice.onStatusChange(syncButton);
  }

  return {
    open,
    close,
    render,
    syncButton
  };
})();
