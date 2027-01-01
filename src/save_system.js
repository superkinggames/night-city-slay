// ============================================================================
// NIGHT CITY SLAY // LOCAL SAVE & LOAD ENGINE (src/save_system.js)
// Persists full roguelike run state in browser localStorage:
//   - Automatic checkpoint save on Board, Battle, Victory, Hub & Act transitions
//   - 3 Manual Local Slots (snapshot before bosses or keep multiple Lifepaths)
//   - Resume Run CTA on Opening Splash & Lifepath Dossier screens
//   - Offline Copy/Paste Save Code export & import for manual device transfer
// ============================================================================
window.SaveSystem = (function () {
  const AUTO_KEY = "ncs_save_v1_auto";
  const SLOT_PREFIX = "ncs_save_v1_slot_";
  const LEGACY_KEY = "ncs_loop_legacy_v1";
  const SAVE_VERSION = 1;
  const ACTIVE_PHASES = { BOARD: true, BATTLE: true, VICTORY_SCREEN: true, HUB: true, ACT_DONE: true };

  let lastAutoSig = "";

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function storageAvailable() {
    try {
      const k = "__ncs_test__";
      localStorage.setItem(k, "1");
      localStorage.removeItem(k);
      return true;
    } catch (_) {
      return false;
    }
  }

  function buildMeta(st) {
    const sc = (st.prog && st.prog.streetCred) ? st.prog.streetCred : 1;
    return {
      savedAt: Date.now(),
      version: SAVE_VERSION,
      lifepath: st.lifepath || "Corpo",
      act: st.act || 1,
      level: st.level || 1,
      streetCred: sc,
      hp: st.hp || 0,
      maxHp: st.maxHp || 75,
      eddies: st.eddies || 0,
      heat: st.heat || 0,
      depth: st.actContractsCleared || 0,
      cycleCount: st.cycleCount || 0,
      endingId: st.activeEndingId || null,
      district: st.district || "Watson",
      phase: st.phase || "BOARD",
      deckCount: Array.isArray(st.deck) ? st.deck.length : 0
    };
  }

  function serializeState(st) {
    if (!st) return null;
    // Strip transient runtime timestamps so restored runs never freeze animations
    const copy = JSON.parse(JSON.stringify(st));
    copy.battleIntroUntil = 0;
    copy.levelUpPulseUntil = 0;
    if (copy.playerStatusAt) copy.playerStatusAt = {};
    if (Array.isArray(copy.enemies)) {
      copy.enemies.forEach(e => { if (e) e.statusAt = {}; });
    }
    if (Array.isArray(copy.logs) && copy.logs.length > 35) {
      copy.logs = copy.logs.slice(0, 35);
    }
    return {
      v: SAVE_VERSION,
      meta: buildMeta(st),
      state: copy
    };
  }

  function readKey(key) {
    if (!storageAvailable()) return null;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state || typeof parsed.state !== "object") return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeKey(key, payload) {
    if (!storageAvailable() || !payload) return false;
    try {
      localStorage.setItem(key, JSON.stringify(payload));
      return true;
    } catch (err) {
      if (typeof window.logMsg === "function") {
        window.logMsg(">> [SAVE ERROR] Browser storage quota reached or blocked.");
      }
      return false;
    }
  }

  function formatTime(ts) {
    if (!ts) return "";
    try {
      const d = new Date(ts);
      const mon = d.toLocaleString("en-US", { month: "short" });
      const day = d.getDate();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      return mon + " " + day + " " + hh + ":" + mm;
    } catch (_) {
      return "";
    }
  }

  function formatSummary(meta) {
    if (!meta) return "EMPTY SLOT";
    const stars = meta.heat > 0 ? (" • " + "★".repeat(Math.min(5, meta.heat))) : "";
    const cycTag = meta.cycleCount > 0 ? (" • CYC+" + meta.cycleCount) : "";
    return (
      String(meta.lifepath || "Corpo").toUpperCase() +
      cycTag +
      " • ACT " + (meta.act || 1) +
      " • L" + (meta.level || 1) +
      " • HP " + (meta.hp || 0) + "/" + (meta.maxHp || 75) +
      " • E$" + (meta.eddies || 0) +
      stars +
      " [" + String(meta.phase || "BOARD") + "]"
    );
  }

  function autoSave(st) {
    const s = st || window.state;
    if (!s || !storageAvailable()) return false;
    if (s.phase === "FLATLINE") {
      clearAutoSave();
      return false;
    }
    if (!ACTIVE_PHASES[s.phase]) return false;

    // Lightweight signature check to avoid unnecessary JSON serialization on identical ticks
    const sig = [
      s.phase, s.act, s.mainIdx, s.battleIdx, s.turnNum,
      s.hp, s.maxHp, s.block, s.ram, s.eddies, s.xp, s.level,
      s.heat || 0, s.actContractsCleared || 0,
      s.deck ? s.deck.length : 0,
      s.hand ? s.hand.length : 0,
      s.enemies ? s.enemies.map(e => e ? (e.hp + ":" + e.armor) : "0").join(",") : "",
      s.hubSession ? (s.hubSession.inside + ":" + s.hubSession.didRest + ":" + s.hubSession.didLayLow + ":" + s.hubSession.didUpgrade) : ""
    ].join("|");
    if (sig === lastAutoSig) return false;
    lastAutoSig = sig;

    const payload = serializeState(s);
    return writeKey(AUTO_KEY, payload);
  }

  function clearAutoSave() {
    lastAutoSig = "";
    if (!storageAvailable()) return;
    try { localStorage.removeItem(AUTO_KEY); } catch (_) {}
  }

  function getAutoSaveMeta() {
    const data = readKey(AUTO_KEY);
    return data ? data.meta : null;
  }

  function getSlotMeta(slotNum) {
    const data = readKey(SLOT_PREFIX + slotNum);
    return data ? data.meta : null;
  }

  function hasAnyResumeSave() {
    if (getAutoSaveMeta()) return true;
    for (let i = 1; i <= 3; i++) {
      if (getSlotMeta(i)) return true;
    }
    return false;
  }

  function getBestResumeInfo() {
    const auto = getAutoSaveMeta();
    if (auto) return { source: "auto", label: formatSummary(auto), meta: auto };
    let best = null;
    for (let i = 1; i <= 3; i++) {
      const m = getSlotMeta(i);
      if (m && (!best || (m.savedAt || 0) > (best.meta.savedAt || 0))) {
        best = { source: "slot", slot: i, label: formatSummary(m), meta: m };
      }
    }
    return best;
  }

  function applyLoadedPayload(payload, sourceLabel) {
    if (!payload || !payload.state) return false;
    const restored = JSON.parse(JSON.stringify(payload.state));

    // Forward-compatibility defaults for older saves
    if (typeof restored.act !== "number") restored.act = 1;
    if (typeof restored.actContractsCleared !== "number") restored.actContractsCleared = 0;
    if (typeof restored.heat !== "number") restored.heat = 0;
    if (!Array.isArray(restored.ownedVehicles)) restored.ownedVehicles = ["archer_hella"];
    if (!restored.activeVehicleId) restored.activeVehicleId = restored.ownedVehicles[0] || "archer_hella";
    if (!Array.isArray(restored.cyberware)) restored.cyberware = [];
    if (!Array.isArray(restored.tarots)) restored.tarots = [];
    if (!Array.isArray(restored.belt)) restored.belt = [null, null, null, null];
    if (!Array.isArray(restored.logs)) restored.logs = [];
    if (!restored.playerStatus) restored.playerStatus = {};
    if (!restored.playerStatusAt) restored.playerStatusAt = {};
    if (!restored.combatBuffs && window.BeltItems) {
      restored.combatBuffs = window.BeltItems.createEmptyCombatBuffs();
    }
    // Strip legacy quality tags from saved card names (color indicates rarity)
    const cleanCardTitle = s => {
      if (window.NCS_CATALOG && typeof window.NCS_CATALOG.stripQualitySuffix === "function") {
        return window.NCS_CATALOG.stripQualitySuffix(s);
      }
      const str = String(s == null ? "" : s).trim();
      const pm = str.match(/(\++)$/);
      const plus = pm ? pm[1] : "";
      const core = plus ? str.slice(0, -plus.length).trim() : str;
      return core.replace(/\s*\((Common|Uncommon|Rare|Epic|Iconic|Starter)\)\s*$/i, "").trim() + plus;
    };
    [restored.deck, restored.hand, restored.drawPile, restored.discardPile, restored.victory && restored.victory.cards].forEach(pile => {
      if (!Array.isArray(pile)) return;
      pile.forEach(c => { if (c && c.name) c.name = cleanCardTitle(c.name); });
    });
    // Enforce strict 1-hub pick if resuming an un-numbered gig HUB save
    if (restored.phase === "HUB" && restored.active && restored.active.kind === "GIG") {
      restored.hubIsSinglePickGig = true;
      const usedCnt = Array.isArray(restored.hubsUsed) ? restored.hubsUsed.length : 0;
      restored.hubPicks = usedCnt >= 1 ? 0 : 1;
    }

    if (window.SpriteAnim && typeof window.SpriteAnim.clearAll === "function") {
      window.SpriteAnim.clearAll();
    }
    if (window.Modals && typeof window.Modals.closeAll === "function") window.Modals.closeAll();
    if (window.ItemModal && typeof window.ItemModal.close === "function") window.ItemModal.close();
    if (window.CharModal && typeof window.CharModal.close === "function") window.CharModal.close();

    window.state = restored;
    if (window.Progression && typeof window.Progression.syncPlayerVitals === "function") {
      window.Progression.syncPlayerVitals(window.state);
    }
    if (window.CombatRules && typeof window.CombatRules.syncPassiveVitals === "function") {
      window.CombatRules.syncPassiveVitals(window.state);
    }

    if (typeof window.logMsg === "function") {
      window.logMsg(">> [SAVE LOADED] Restored " + (sourceLabel || "saved run") + " (" + formatSummary(buildMeta(window.state)) + ").");
    }
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.BgEngine) window.BgEngine.syncPhase(window.state);
    if (window.GameMusic) window.GameMusic.syncToState(window.state);
    closeModal();
    if (window.renderApp) window.renderApp();
    return true;
  }

  function loadAutoSave() {
    const data = readKey(AUTO_KEY);
    if (!data) return false;
    return applyLoadedPayload(data, "Auto-Save");
  }

  function resumeLatest() {
    const best = getBestResumeInfo();
    if (!best) return false;
    if (best.source === "auto") return loadAutoSave();
    return loadSlot(best.slot);
  }

  function saveSlot(slotNum) {
    const st = window.state;
    if (!st || !ACTIVE_PHASES[st.phase]) {
      setModalNote("Start a run first before saving to a slot.", true);
      return false;
    }
    const payload = serializeState(st);
    const ok = writeKey(SLOT_PREFIX + slotNum, payload);
    if (ok) {
      if (window.GameAudio) window.GameAudio.playEvent("ui_select");
      if (typeof window.logMsg === "function") {
        window.logMsg(">> [SAVE] Saved run to Local Slot " + slotNum + ".");
      }
      renderModal("Saved to Slot " + slotNum + " ✓");
    }
    return ok;
  }

  function loadSlot(slotNum) {
    const data = readKey(SLOT_PREFIX + slotNum);
    if (!data) return false;
    return applyLoadedPayload(data, "Slot " + slotNum);
  }

  function deleteSlot(slotNum) {
    if (!storageAvailable()) return;
    try { localStorage.removeItem(SLOT_PREFIX + slotNum); } catch (_) {}
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    renderModal("Cleared Slot " + slotNum + ".");
  }

  function encodeSaveCode(st) {
    const payload = serializeState(st || window.state);
    if (!payload) return "";
    const json = JSON.stringify(payload);
    // UTF-8 safe Base64
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "NCS1:" + btoa(bin);
  }

  function decodeSaveCode(codeStr) {
    const raw = String(codeStr || "").trim();
    if (!raw) return null;
    try {
      if (raw.startsWith("{")) {
        const parsed = JSON.parse(raw);
        return (parsed && parsed.state) ? parsed : null;
      }
      const b64 = raw.startsWith("NCS1:") ? raw.slice(5).trim() : raw;
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      return (parsed && parsed.state) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function copyCurrentCode() {
    const st = window.state;
    if (!st || !ACTIVE_PHASES[st.phase]) {
      setModalNote("No active run to export — jack in first.", true);
      return;
    }
    const code = encodeSaveCode(st);
    const ta = document.getElementById("save-code-box");
    if (ta) {
      ta.value = code;
      ta.select();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(
        () => setModalNote("Save code copied to clipboard! Paste it on another device to transfer.", false),
        () => setModalNote("Save code generated in box below — copy it manually.", false)
      );
    } else {
      setModalNote("Save code generated in box below — copy it manually.", false);
    }
  }

  function importFromBox() {
    const ta = document.getElementById("save-code-box");
    if (!ta || !ta.value.trim()) {
      setModalNote("Paste a Save Code (NCS1:...) into the box first.", true);
      return;
    }
    const payload = decodeSaveCode(ta.value);
    if (!payload) {
      setModalNote("Invalid save code — check that the full code was copied.", true);
      return;
    }
    writeKey(AUTO_KEY, payload);
    applyLoadedPayload(payload, "Imported Save Code");
  }

  function setModalNote(msg, isError) {
    const el = document.getElementById("save-modal-note");
    if (!el) return;
    el.textContent = msg || "";
    el.style.color = isError ? "var(--pink)" : "var(--green)";
  }

  function renderModal(statusNote) {
    const body = document.getElementById("save-modal-body");
    if (!body) return;
    const st = window.state;
    const canSaveNow = !!(st && ACTIVE_PHASES[st.phase]);
    const autoMeta = getAutoSaveMeta();

    const slotRows = [1, 2, 3].map(n => {
      const m = getSlotMeta(n);
      return (
        '<div class="save-slot-row' + (m ? " has-data" : "") + '">' +
          '<div class="save-slot-info">' +
            '<div><strong>LOCAL SLOT ' + n + "</strong>" + (m ? (' <span class="save-ts">' + escHtml(formatTime(m.savedAt)) + "</span>") : "") + "</div>" +
            '<div class="save-slot-meta">' + escHtml(m ? formatSummary(m) : "Empty — click SAVE to snapshot your current run.") + "</div>" +
          "</div>" +
          '<div class="save-slot-btns">' +
            '<button type="button" class="primary" ' + (canSaveNow ? "" : "disabled") + ' onclick="window.SaveSystem.saveSlot(' + n + ')">SAVE</button>' +
            '<button type="button" class="cyan-btn" ' + (m ? "" : "disabled") + ' onclick="window.SaveSystem.loadSlot(' + n + ')">LOAD</button>' +
            '<button type="button" class="danger" ' + (m ? "" : "disabled") + ' onclick="window.SaveSystem.deleteSlot(' + n + ')">DEL</button>' +
          "</div>" +
        "</div>"
      );
    }).join("");

    body.innerHTML =
      '<div style="font-size:9px;color:var(--muted);margin-bottom:6px;">' +
        "Saves are stored locally in this browser (Auto-Save triggers automatically on Board, Battle, Victory &amp; Hub checkpoints)." +
      "</div>" +
      '<div id="save-modal-note" class="save-modal-note">' + escHtml(statusNote || "") + "</div>" +

      '<div class="fx-section-title">AUTO-SAVE CHECKPOINT</div>' +
      '<div class="save-slot-row' + (autoMeta ? " has-data is-auto" : "") + '">' +
        '<div class="save-slot-info">' +
          '<div><strong>AUTO-SAVE</strong>' + (autoMeta ? (' <span class="save-ts">' + escHtml(formatTime(autoMeta.savedAt)) + "</span>") : "") + "</div>" +
          '<div class="save-slot-meta">' + escHtml(autoMeta ? formatSummary(autoMeta) : "No active auto-save yet.") + "</div>" +
        "</div>" +
        '<div class="save-slot-btns">' +
          '<button type="button" class="cyan-btn" ' + (autoMeta ? "" : "disabled") + ' onclick="window.SaveSystem.loadAutoSave()">RESUME</button>' +
          '<button type="button" class="danger" ' + (autoMeta ? "" : "disabled") + ' onclick="window.SaveSystem.clearAutoSave();window.SaveSystem.renderModal(\'Auto-save cleared.\')">CLEAR</button>' +
        "</div>" +
      "</div>" +

      '<div class="fx-section-title">MANUAL LOCAL SLOTS (1-3)</div>' +
      '<div class="save-slot-list">' + slotRows + "</div>" +

      '<div class="fx-section-title">TRANSFER / BACKUP CODE (OPTIONAL LAPTOP ↔ PHONE)</div>' +
      '<textarea id="save-code-box" class="save-code-box" rows="3" placeholder="Click COPY SAVE CODE to export current run, or paste an NCS1:... code here and click IMPORT."></textarea>' +
      '<div class="save-slot-btns" style="margin-top:5px;justify-content:flex-end;">' +
        '<button type="button" class="primary" ' + (canSaveNow ? "" : "disabled") + ' onclick="window.SaveSystem.copyCurrentCode()">COPY SAVE CODE</button>' +
        '<button type="button" class="cyan-btn" onclick="window.SaveSystem.importFromBox()">IMPORT CODE</button>' +
      "</div>";
  }

  function openModal() {
    renderModal("");
    const drawer = document.getElementById("drawer-save");
    if (drawer) drawer.classList.add("open");
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  }

  function closeModal() {
    const drawer = document.getElementById("drawer-save");
    if (drawer) drawer.classList.remove("open");
  }

  // --- LOOP LEGACY / CYCLE +N PERSISTENCE (Survives New Runs & Refreshes) ---
  function defaultLoopLegacy() {
    return {
      cycleCount: 0,
      activeEndingId: null,
      completedEndings: [],
      worldUnlocked: false,
      worldCleared: false,
      legacyModifiers: {}
    };
  }

  function getLoopLegacy() {
    if (!storageAvailable()) return defaultLoopLegacy();
    try {
      const raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return defaultLoopLegacy();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultLoopLegacy();
      const completed = Array.isArray(parsed.completedEndings) ? parsed.completedEndings.filter(Boolean) : [];
      const worldUnlocked = window.NCS_ENDINGS
        ? window.NCS_ENDINGS.isWorldUnlocked(completed)
        : !!parsed.worldUnlocked;
      return {
        cycleCount: Math.max(0, Number(parsed.cycleCount) || 0),
        activeEndingId: parsed.activeEndingId || null,
        completedEndings: completed,
        worldUnlocked: worldUnlocked,
        worldCleared: completed.includes("the_world"),
        legacyModifiers: (parsed.legacyModifiers && typeof parsed.legacyModifiers === "object") ? parsed.legacyModifiers : {}
      };
    } catch (_) {
      return defaultLoopLegacy();
    }
  }

  function saveLoopLegacy(leg) {
    if (!storageAvailable() || !leg) return false;
    try {
      localStorage.setItem(LEGACY_KEY, JSON.stringify(leg));
      return true;
    } catch (_) {
      return false;
    }
  }

  function recordEndingAndReboot(endingId) {
    const leg = getLoopLegacy();
    const endDef = (window.NCS_ENDINGS && endingId) ? window.NCS_ENDINGS.get(endingId) : null;
    if (endingId && !leg.completedEndings.includes(endingId)) {
      leg.completedEndings.push(endingId);
    }
    leg.cycleCount = (leg.cycleCount || 0) + 1;
    leg.activeEndingId = endingId || null;
    leg.legacyModifiers = (endDef && endDef.modifiers) ? { ...endDef.modifiers } : {};
    leg.worldUnlocked = window.NCS_ENDINGS ? window.NCS_ENDINGS.isWorldUnlocked(leg.completedEndings) : false;
    leg.worldCleared = leg.completedEndings.includes("the_world");
    saveLoopLegacy(leg);
    clearAutoSave();
    return leg;
  }

  function resetLoopArchive(resetCycleToo) {
    const cur = getLoopLegacy();
    const next = defaultLoopLegacy();
    if (!resetCycleToo) {
      next.cycleCount = cur.cycleCount || 0;
      next.activeEndingId = cur.activeEndingId || null;
      next.legacyModifiers = cur.legacyModifiers || {};
    }
    saveLoopLegacy(next);
    return next;
  }

  return {
    autoSave,
    getLoopLegacy,
    saveLoopLegacy,
    recordEndingAndReboot,
    resetLoopArchive,
    clearAutoSave,
    getAutoSaveMeta,
    getSlotMeta,
    hasAnyResumeSave,
    getBestResumeInfo,
    loadAutoSave,
    resumeLatest,
    saveSlot,
    loadSlot,
    deleteSlot,
    encodeSaveCode,
    decodeSaveCode,
    copyCurrentCode,
    importFromBox,
    renderModal,
    openModal,
    closeModal
  };
})();
