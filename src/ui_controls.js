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

        function buildDeckBreakdownHtml(c) {
          const chips = [];
          const notes = [];
          const stKey = c.status ? String(c.status).toUpperCase() : "";
          const STATUS_META = {
            BLEED:       { cls: "kw-bleed",  txt: "BLEED: Deals 2 HP damage per stack (organic targets; Machines immune)." },
            BURN:        { cls: "kw-burn",   txt: "BURN: Deals 2x stacks Thermal damage at enemy turn end, decaying by 1." },
            SHOCK:       { cls: "kw-shock",  txt: "SHOCK: +50% damage vs Machines/Augmented & arcs to nearby foes by rarity." },
            CONTAGION:   { cls: "kw-toxic",  txt: "CONTAGION: Deals 3 Bio-DMG/turn & spreads +2 stacks on kill (Machines immune)." },
            BLIND:       { cls: "kw-purple", txt: "BLIND: Cuts affected enemy's attack damage by 50%." },
            MALFUNCTION: { cls: "kw-purple", txt: "MALFUNCTION: Disrupts enemy cyberware & amplifies Short Circuit (+25%/stack)." },
            PING:        { cls: "kw-green",  txt: "PING: Reveals obscured enemy intents & unlocks embedded crit/armor synergies." }
          };

          if (c.dmg) {
            const hitsStr = (c.hits || 1) > 1 ? (c.hits + "x" + c.dmg + " (" + (c.hits * c.dmg) + " total)") : (c.dmg + " DMG");
            chips.push('<span class="kw-chip kw-dmg">DMG: ' + escAttr(hitsStr) + "</span>");
          }
          if (c.block) {
            chips.push('<span class="kw-chip kw-blk">+' + c.block + " BLK</span>");
            notes.push('<span class="kw-txt-blk">BLOCK:</span> Absorbs ' + c.block + " incoming damage until your next turn.");
          }
          if (c.stripArmor) {
            chips.push('<span class="kw-chip kw-amber">-' + c.stripArmor + " ARM</span>");
            notes.push('<span class="kw-txt-amber">ARMOR STRIP:</span> Removes ' + c.stripArmor + " enemy Armor before damage is applied.");
          }
          if (stKey && STATUS_META[stKey]) {
            const sm = STATUS_META[stKey];
            chips.push('<span class="kw-chip ' + sm.cls + '">+' + (c.stacks || 1) + " " + stKey + "</span>");
            notes.push(sm.txt);
          }
          if (c.blastAdjacent) {
            chips.push('<span class="kw-chip kw-burn">BLAST ±1</span>');
            notes.push('<span class="kw-txt-burn">ADJACENT BLAST:</span> Hits your selected target plus 1 enemy directly above &amp; below.');
          } else if (c.bulletSweep) {
            const sweepCount = (window.NCS_CATALOG && window.NCS_CATALOG.getSweepTargetCount) ? window.NCS_CATALOG.getSweepTargetCount(c.quality) : 1;
            const swLbl = sweepCount >= 99 ? "ALL FOES" : ("UP TO " + sweepCount);
            chips.push('<span class="kw-chip kw-amber">SWEEP (' + swLbl + ")</span>");
            notes.push('<span class="kw-txt-amber">BOTTOM-UP SWEEP:</span> Cleaves from selected target upward (' + swLbl + " based on " + escAttr(c.quality || "Common") + " rarity).");
          } else if (c.aoe) {
            chips.push('<span class="kw-chip kw-cyan">AOE ALL</span>');
            notes.push('<span class="kw-txt-cyan">AREA EFFECT:</span> Affects every living enemy on the field.');
          }
          if (c.draw) {
            chips.push('<span class="kw-chip kw-yellow">DRAW +' + c.draw + "</span>");
            notes.push('<span class="kw-txt-yellow">DRAW:</span> Pulls ' + c.draw + " additional card(s) into hand immediately.");
          }
          if (c.nextTurnRam) {
            chips.push('<span class="kw-chip kw-cyan">+' + c.nextTurnRam + " RAM NEXT</span>");
            notes.push('<span class="kw-txt-cyan">RAM BOOST:</span> Grants +' + c.nextTurnRam + " bonus RAM at the start of your next turn.");
          }
          if (c.nextHackDiscount) {
            chips.push('<span class="kw-chip kw-cyan">NEXT HACK -' + c.nextHackDiscount + "R</span>");
            notes.push('<span class="kw-txt-cyan">COST REDUCTION:</span> Pulses Quick Hacks in hand; next Hack costs -' + c.nextHackDiscount + " RAM.");
          }
          if (c.nextWpnBonusDmg || /semurai/i.test(c.name || "")) {
            const wb = c.nextWpnBonusDmg || 3;
            chips.push('<span class="kw-chip kw-yellow">NEXT WPN +' + wb + ' DMG</span>');
            notes.push('<span class="kw-txt-yellow">WEAPON BUFF:</span> Pulses Weapons in hand; your next Weapon played gains +' + wb + ' DMG.');
          }
          if (c.nextWpnCritBonus) {
            const cp = Math.round(c.nextWpnCritBonus * 100);
            chips.push('<span class="kw-chip kw-yellow">NEXT CRIT +' + cp + '%</span>');
            notes.push('<span class="kw-txt-yellow">CRIT SURGE:</span> Pulses Weapons in hand; your next Weapon gains +' + cp + '% Crit Chance.');
          }
          if (c.nextHackBonusDmg) {
            chips.push('<span class="kw-chip kw-cyan">NEXT HACK +' + c.nextHackBonusDmg + ' DMG</span>');
            notes.push('<span class="kw-txt-cyan">DAEMON SURGE:</span> Pulses Quick Hacks in hand; next Hack deals +' + c.nextHackBonusDmg + ' DMG.');
          }
          if (c.combatFirepower) {
            chips.push('<span class="kw-chip kw-yellow">+' + c.combatFirepower + ' FIREPOWER</span>');
            notes.push('<span class="kw-txt-yellow">FIREPOWER:</span> Grants +' + c.combatFirepower + ' bonus DMG to all attacks for the rest of combat.');
          }
          if (c.thornsDmg) {
            chips.push('<span class="kw-chip kw-bleed">THORNS ' + c.thornsDmg + '</span>');
            notes.push('<span class="kw-txt-burn">THORNS:</span> Reflects ' + c.thornsDmg + ' DMG back to enemies that attack V this turn.');
          }
          if (c.counterDmg) {
            chips.push('<span class="kw-chip kw-bleed">COUNTER ' + c.counterDmg + '</span>');
            notes.push('<span class="kw-txt-burn">COUNTER-ATTACK:</span> Retaliates for ' + c.counterDmg + ' DMG when struck this turn.');
          }
          if (c.cleanseDebuff) {
            chips.push('<span class="kw-chip kw-green">CLEANSE ' + c.cleanseDebuff + '</span>');
            notes.push('<span class="kw-txt-green">CLEANSE:</span> Purges ' + c.cleanseDebuff + ' active debuff stack(s) on V.');
          }
          if (c.retainBlock) {
            chips.push('<span class="kw-chip kw-blk">RETAIN BLK</span>');
            notes.push('<span class="kw-txt-blk">RETAIN:</span> Keeps unused Block into your next turn.');
          }
          if (c.dodgeHalf) {
            chips.push('<span class="kw-chip kw-purple">CAMO -50% DMG</span>');
            notes.push('<span class="kw-txt-purple">OPTICAL CAMO:</span> Cuts all incoming enemy attack damage in half this turn.');
          }
          if (c.healBelowHalf) {
            chips.push('<span class="kw-chip kw-green">HEAL +' + c.healBelowHalf + " HP</span>");
            notes.push('<span class="kw-txt-green">EMERGENCY HEAL:</span> Restores +' + c.healBelowHalf + " HP if V is below 50% Max HP.");
          }
          if (c.cancelIntent) {
            chips.push('<span class="kw-chip kw-purple">CANCEL INTENT</span>');
            notes.push('<span class="kw-txt-purple">DISRUPTION:</span> Cancels the target enemy\'s queued action this turn.');
          }
          if (c.cancelBuff) {
            chips.push('<span class="kw-chip kw-purple">SILENCE BUFF</span>');
            notes.push('<span class="kw-txt-purple">SONIC SILENCE:</span> Prevents enemy Buff/Heal actions.');
          }
          if (c.refundOnKill) {
            chips.push('<span class="kw-chip kw-yellow">KILL +' + c.refundOnKill + "R</span>");
            notes.push('<span class="kw-txt-yellow">KILL REFUND:</span> Restores +' + c.refundOnKill + " RAM if this card flatlines the target.");
          }
          if (c.ricochetDmg) {
            chips.push('<span class="kw-chip kw-yellow">RICOCHET ' + c.ricochetDmg + "</span>");
            notes.push('<span class="kw-txt-yellow">RICOCHET:</span> Bounces ' + c.ricochetDmg + " bonus DMG onto a second living enemy.");
          }
          if (!notes.length) {
            notes.push("Standard " + escAttr(c.quality || "Common") + " " + escAttr(c.weaponClass || c.type || "Action") + " card.");
          }

          return (
            '<div class="deck-detail">' +
              '<div class="deck-detail-meta">' +
                '<span class="' + getRarityCls(c.quality) + '">' + escAttr((c.quality || "Common").toUpperCase()) + "</span>" +
                (c.weaponClass ? (' • <span>' + escAttr(c.weaponClass.toUpperCase()) + "</span>") : "") +
                ' • <span>COST: ' + (c.cost || 0) + " RAM</span>" +
              "</div>" +
              (chips.length ? ('<div class="deck-kw-row">' + chips.join("") + "</div>") : "") +
              '<div class="deck-note-list">' + notes.map(n => "<div>• " + n + "</div>").join("") + "</div>" +
            "</div>"
          );
        }

        const deckHint = '<div class="deck-tap-hint">TAP ANY CARD TO EXPAND COLOR-CODED BUFF / DEBUFF DETAILS</div>';
        gridEl.innerHTML = cwBlock + tarotBlock + deckHint + st.deck.map((c, idx) => {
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
            '<div class="card victory-card deck-card ' + c.type + '" data-deck-idx="' + idx + '">' +
              '<div class="card-hdr">' +
                '<span class="card-hdr-left">' + typeTag(c) + nameHtml(c, c.name, "", false) + "</span>" +
                '<span class="ram-tag">' + c.cost + "R</span>" +
              "</div>" +
              '<div class="victory-card-body">' +
                artSlot +
                '<div class="victory-card-desc">' + c.desc + '<div class="deck-expand-cue">[+ DETAILS]</div></div>' +
              "</div>" +
              buildDeckBreakdownHtml(c) +
            "</div>"
          );
        }).join("");

        gridEl.querySelectorAll(".deck-card").forEach(cardEl => {
          cardEl.onclick = () => {
            const wasOpen = cardEl.classList.contains("is-expanded");
            gridEl.querySelectorAll(".deck-card.is-expanded").forEach(o => o.classList.remove("is-expanded"));
            if (!wasOpen) cardEl.classList.add("is-expanded");
            if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.5 });
          };
        });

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
