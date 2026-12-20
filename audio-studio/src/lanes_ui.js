// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — CENTER MULTI-TRACK LANES UI
// File 11: audio-studio/src/lanes_ui.js
// Renders & manages the Center Multi-Track Workspace:
// - Top 32-Step x 16-Bar Song Sequencer lane directly above Step/Bar ruler
//   (empty sequence steps wrap playback back to Step 1)
// - Playhead ruler & live step cursor (16th-note strict snap)
// - Polyphonic Synth Lanes with View dropdown:
//     * Default: Fit Notes (displays all octaves containing notes)
//     * 1 Octave (single focused octave)
//     * X Octaves (user-selectable 1..8 octave span)
// - Piano Roll Gestures:
//     * Click empty cell -> add note; Click & drag on empty space -> Marquee Select
//     * Click & drag starting on an existing note -> Erase Sweep (delete notes)
//     * Click & drag on a Selected note -> Move entire selection on 1/16 grid
//     * Arrow Keys -> Nudge selected notes (L/R = ±1 step, U/D = ±1 semi, Shift+U/D = ±1 oct)
//     * Delete/Backspace -> Delete selected notes; Escape -> Clear selection
// - 4-Channel Drum Bus (kick, snare, hats, cymbal) step grid (OFF -> HIT -> ACCENT)
// Depends on: audio_schema.js, audio_engine.js, midi_io.js
// ============================================================================
window.NCS_LANES_UI = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const ENG = window.NCS_AUDIO_ENGINE;
  const MIDI = window.NCS_MIDI_IO;

  const LANE_COLORS = {
    lead: '#00F0FF',
    arp:  '#FCEE0A',
    bass: '#FF0055',
    pad:  '#00FF9D'
  };

  const DRUM_COLORS = {
    kick:   '#FF0055',
    snare:  '#FCEE0A',
    hats:   '#00F0FF',
    cymbal: '#B829FF'
  };

  // Semitones top-to-bottom within an octave (B down to C)
  const PITCH_ROWS = [
    { name: 'B',  sharp: false, semi: 11 },
    { name: 'A#', sharp: true,  semi: 10 },
    { name: 'A',  sharp: false, semi: 9  },
    { name: 'G#', sharp: true,  semi: 8  },
    { name: 'G',  sharp: false, semi: 7  },
    { name: 'F#', sharp: true,  semi: 6  },
    { name: 'F',  sharp: false, semi: 5  },
    { name: 'E',  sharp: false, semi: 4  },
    { name: 'D#', sharp: true,  semi: 3  },
    { name: 'D',  sharp: false, semi: 2  },
    { name: 'C#', sharp: true,  semi: 1  },
    { name: 'C',  sharp: false, semi: 0  }
  ];

  const ui = {
    container: null,
    getTrack: null,
    getActiveLaneId: null,
    setActiveLaneId: null,
    onBeforeEdit: null,
    onTrackChanged: null,
    playheadStep: 0,
    liveStep: -1,
    liveSeqStep: -1,
    liveBarInSeq: 1,
    liveBarsInSeq: 4,
    liveSongMode: true,
    noteDurSteps: 2,
    collapsedLanes: {},
    selectedLaneId: null,
    selectedIndices: new Set(),
    drag: null
  };

  function getLoopSteps(track) {
    return Math.max(16, (track && track.header ? (track.header.loopBars || 4) : 4) * 16);
  }

  function getNoteMidi(note) {
    return S.clamp(S.noteToMidi(note.pitch) + ((note.octShift || 0) * 12), 12, 120);
  }

  function setNoteMidi(note, newMidi) {
    const m = S.clamp(Math.round(newMidi), 12, 120);
    const pc = S.NOTE_NAMES[m % 12];
    const oct = Math.floor(m / 12) - 1;
    note.pitch = `${pc}4`;
    note.octShift = S.clamp(oct - 4, S.OCTAVE_MIN, S.OCTAVE_MAX);
  }

  function clearSelection() {
    ui.selectedLaneId = null;
    ui.selectedIndices.clear();
  }

  function setPlayheadStep(step) {
    const track = ui.getTrack ? ui.getTrack() : null;
    const maxStep = getLoopSteps(track) - 1;
    ui.playheadStep = S.clamp(Math.round(step || 0), 0, maxStep);
    highlightPlayheadDom();
  }

  function getPlayheadStep() {
    return ui.playheadStep;
  }

  function setLiveStep(step, meta) {
    ui.liveStep = step;
    if (meta && typeof meta.seqStep === 'number') {
      ui.liveSeqStep = meta.seqStep;
      ui.liveBarInSeq = meta.barInSeq || 1;
      ui.liveBarsInSeq = meta.barsInSeq || 4;
      ui.liveSongMode = !!meta.songMode;
    } else if (step < 0) {
      ui.liveSeqStep = -1;
      ui.liveBarInSeq = 1;
    }
    highlightLiveStepDom();
  }

  function highlightPlayheadDom() {
    if (!ui.container) return;
    ui.container.querySelectorAll('.ruler-step').forEach(el => {
      const s = parseInt(el.dataset.step, 10);
      el.classList.toggle('is-playhead', s === ui.playheadStep);
    });
    const badge = ui.container.querySelector('#lanesPlayheadBadge');
    if (badge) {
      const bar = Math.floor(ui.playheadStep / 16) + 1;
      const beat = Math.floor((ui.playheadStep % 16) / 4) + 1;
      const sub = (ui.playheadStep % 4) + 1;
      badge.textContent = `PLAYHEAD: BAR ${bar}.${beat}.${sub} (STEP ${ui.playheadStep})`;
    }
  }

  function highlightLiveStepDom() {
    if (!ui.container) return;
    ui.container.querySelectorAll('.is-playing-col').forEach(el => el.classList.remove('is-playing-col'));
    if (ui.liveStep >= 0) {
      ui.container.querySelectorAll(`[data-step="${ui.liveStep}"]`).forEach(el => {
        el.classList.add('is-playing-col');
      });
    }
    ui.container.querySelectorAll('.seq-step-btn').forEach(el => {
      const idx = parseInt(el.dataset.seqStep, 10);
      el.classList.toggle('is-seq-playing', idx === ui.liveSeqStep);
    });
    const seqBadge = ui.container.querySelector('#seqLiveBadge');
    if (seqBadge) {
      const track = ui.getTrack ? ui.getTrack() : null;
      const curBars = (track && track.header && track.header.loopBars) || 4;
      const activeIdx = (track && track.sequencer) ? track.sequencer.activeStep : 0;
      const seqEnabled = !!(track && track.sequencer && track.sequencer.enabled);
      if (ui.liveSeqStep >= 0) {
        const modePrefix = ui.liveSongMode ? 'SONG' : 'LOOP';
        seqBadge.textContent = `${modePrefix} S${ui.liveSeqStep + 1} · BAR ${ui.liveBarInSeq}/${ui.liveBarsInSeq}`;
      } else {
        seqBadge.textContent = seqEnabled
          ? `IDLE · S${activeIdx + 1} (${curBars}B)`
          : `LOOP S${activeIdx + 1} (${curBars}B)`;
      }
    }
  }

  function findNoteIndexAt(lane, midi, step) {
    if (!lane || !Array.isArray(lane.notes)) return -1;
    for (let i = lane.notes.length - 1; i >= 0; i--) {
      const n = lane.notes[i];
      if (getNoteMidi(n) !== midi) continue;
      const nStart = Math.round(n.step);
      const nEnd = nStart + Math.max(1, Math.round(n.durSteps || 1));
      if (step >= nStart && step < nEnd) return i;
    }
    return -1;
  }

  function buildOctaveOffsetOptions(currentVal) {
    let html = '';
    for (let o = S.OCTAVE_MIN; o <= S.OCTAVE_MAX; o++) {
      const label = o > 0 ? `+${o}` : `${o}`;
      html += `<option value="${o}" ${o === currentVal ? 'selected' : ''}>Shift ${label}</option>`;
    }
    return html;
  }

  function buildVisibleOctaveOptions(currentVal) {
    let html = '';
    for (let o = 0; o <= 7; o++) {
      html += `<option value="${o}" ${o === currentVal ? 'selected' : ''}>Oct ${o}</option>`;
    }
    return html;
  }

  function renderOctaveMinimapHtml(lane, visOctaves) {
    const info = MIDI ? MIDI.analyzeLaneOctaves(lane) : { counts: {}, totalOutOfView: 0 };
    const visSet = new Set(visOctaves);
    const pips = [];
    for (let oct = 0; oct <= 7; oct++) {
      const hasNotes = (info.counts[oct] || 0) > 0;
      const isVis = visSet.has(oct);
      const cls = `oct-pip ${hasNotes ? 'has-notes' : ''} ${isVis ? 'is-vis' : ''}`;
      pips.push(`<button type="button" class="${cls}" data-action="set-vis-oct" data-lane="${lane.laneId}" data-oct="${oct}" title="Octave ${oct}: ${info.counts[oct] || 0} notes">${oct}</button>`);
    }
    return `<div class="oct-minimap">${pips.join('')}</div>`;
  }

  function renderSongSequencerHtml(track) {
    const seq = S.ensureTrackSequencer(track);
    if (!seq) return '';
    // Keep active slot's bar length & contents synced when loopBars changes
    S.syncActiveSlotFromTrack(track);
    const active = seq.activeStep;
    const curBars = (track.header && track.header.loopBars) || 4;
    const chain = S.getPlayableSequenceChain(track);

    const cells = [];
    for (let i = 0; i < S.SEQ_STEPS; i++) {
      const slot = seq.slots[i];
      const filled = S.isSlotNonEmpty(slot);
      const slotBars = (slot && slot.bars) ? slot.bars : curBars;
      const isAct = i === active;
      const isLive = i === ui.liveSeqStep;
      const inChain = chain.includes(i);
      const cls = `seq-step-btn ${filled ? 'is-filled' : 'is-empty'} ${isAct ? 'is-active' : ''} ${isLive ? 'is-seq-playing' : ''} ${inChain ? 'in-chain' : ''}`;
      cells.push(
        `<button type="button" class="${cls}" data-action="select-seq-step" data-seq-step="${i}" title="Sequence Step ${i + 1} (${slotBars} bars)${filled ? ' — Has Notes/Drums' : ' — Empty (loops back to 1)'}">${i + 1}</button>`
      );
    }

    const badgeText = ui.liveSeqStep >= 0
      ? `${ui.liveSongMode ? 'SONG' : 'LOOP'} S${ui.liveSeqStep + 1} · BAR ${ui.liveBarInSeq}/${ui.liveBarsInSeq}`
      : (seq.enabled ? `IDLE · S${active + 1} (${curBars}B)` : `LOOP S${active + 1} (${curBars}B)`);

    return (
      `<div class="seq-lane-box">` +
        `<div class="seq-lane-hdr">` +
          `<div class="lanes-toolbar-group">` +
            `<strong class="title-yellow">SONG SEQUENCER (32 STEPS · UP TO 16 BARS/STEP)</strong>` +
            `<label class="tok-chk"><input type="checkbox" id="seqEnableChk" ${seq.enabled ? 'checked' : ''} /> Song Mode</label>` +
            `<span id="seqLiveBadge" class="lanes-pill cyan">${badgeText}</span>` +
            `<span class="lanes-pill">ACTIVE: S${active + 1} (${curBars}B) · CHAIN: ${chain.length} STEP${chain.length > 1 ? 'S' : ''} (Empty→1)</span>` +
          `</div>` +
          `<div class="lanes-toolbar-group">` +
            `<button type="button" class="lanes-mini-btn" data-action="clone-seq-next" title="Copy current sequence step to next step">COPY→NEXT</button>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-seq-step" title="Clear current sequence step">CLR S${active + 1}</button>` +
          `</div>` +
        `</div>` +
        `<div class="seq-steps-grid">${cells.join('')}</div>` +
      `</div>`
    );
  }

  function renderSynthLaneHtml(lane, loopSteps, activeLaneId) {
    const isActive = lane.laneId === activeLaneId;
    const isCollapsed = !!ui.collapsedLanes[lane.laneId];
    const color = LANE_COLORS[lane.laneId] || '#00F0FF';
    const visOctaves = S.computeLaneVisibleOctaves(lane);
    const viewMode = lane.viewMode || 'fit';
    const viewOctCount = S.clamp(lane.viewOctaveCount || 2, 1, 8);
    const waveAbbr = S.WAVE_ABBR[lane.wave] || 'PUL';
    const isSelectedLane = ui.selectedLaneId === lane.laneId;

    const cellMap = new Map();
    lane.notes.forEach((n, idx) => {
      const midi = getNoteMidi(n);
      const start = Math.round(n.step);
      const dur = Math.max(1, Math.round(n.durSteps || 1));
      const isSel = isSelectedLane && ui.selectedIndices.has(idx);
      for (let d = 0; d < dur; d++) {
        const s = start + d;
        if (s < 0 || s >= loopSteps) continue;
        const key = `${midi}:${s}`;
        if (!cellMap.has(key) || d === 0) {
          cellMap.set(key, { isHead: d === 0, noteIdx: idx, isSel });
        }
      }
    });

    let gridHtml = '';
    if (!isCollapsed) {
      const rowsDesc = [];
      for (let oi = visOctaves.length - 1; oi >= 0; oi--) {
        const oct = visOctaves[oi];
        for (const pr of PITCH_ROWS) {
          const midi = (oct + 1) * 12 + pr.semi;
          rowsDesc.push({ oct, name: pr.name, sharp: pr.sharp, midi });
        }
      }
      const rowHeight = rowsDesc.length > 24 ? 12 : (rowsDesc.length > 12 ? 14 : 16);

      const rowsHtml = rowsDesc.map(rObj => {
        const cells = [];
        for (let s = 0; s < loopSteps; s++) {
          const hit = cellMap.get(`${rObj.midi}:${s}`);
          const barStart = (s % 16 === 0) ? 'bar-start' : ((s % 4 === 0) ? 'beat-start' : '');
          const playingCls = (s === ui.liveStep) ? 'is-playing-col' : '';
          let noteCls = '';
          let styleAttr = `style="height:${rowHeight}px;"`;
          if (hit) {
            noteCls = `${hit.isHead ? 'note-head' : 'note-tail'} ${hit.isSel ? 'is-selected-note' : ''}`;
            styleAttr = `style="height:${rowHeight}px;background:${color};opacity:${hit.isHead ? '0.96' : '0.62'};"`;
          }
          cells.push(
            `<div class="pr-cell ${rObj.sharp ? 'sharp-row' : ''} ${barStart} ${noteCls} ${playingCls}" data-lane="${lane.laneId}" data-midi="${rObj.midi}" data-pitch="${rObj.name}" data-oct="${rObj.oct}" data-step="${s}" ${styleAttr}></div>`
          );
        }
        return (
          `<div class="pr-row">` +
            `<button type="button" class="pr-key ${rObj.sharp ? 'is-sharp' : ''}" style="height:${rowHeight}px;" data-action="audition-key" data-lane="${lane.laneId}" data-pitch="${rObj.name}${rObj.oct}">${rObj.name}${rObj.oct}</button>` +
            `<div class="pr-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${cells.join('')}</div>` +
          `</div>`
        );
      }).join('');

      gridHtml =
        `<div class="pr-grid-wrap" data-grid-lane="${lane.laneId}">` +
          rowsHtml +
          `<div class="marquee-box hidden" data-marquee-lane="${lane.laneId}"></div>` +
        `</div>`;
    }

    return (
      `<section class="lane-card ${isActive ? 'is-active-lane' : ''}" data-lane-card="${lane.laneId}" style="--lane-color:${color};">` +
        `<div class="lane-hdr" data-action="select-lane" data-lane="${lane.laneId}">` +
          `<div class="lane-hdr-left">` +
            `<button type="button" class="lanes-mini-btn" data-action="toggle-collapse" data-lane="${lane.laneId}">${isCollapsed ? '▸' : '▾'}</button>` +
            `<span class="lane-dot" style="background:${color};"></span>` +
            `<strong class="lane-title">${lane.name || lane.laneId.toUpperCase()}</strong>` +
            `<span class="lane-badge">${waveAbbr}</span>` +
            `<span class="lane-count">${lane.notes.length}n</span>` +
            `<button type="button" class="lanes-mini-btn ${lane.mute ? 'is-muted' : ''}" data-action="toggle-mute" data-lane="${lane.laneId}">M</button>` +
            `<button type="button" class="lanes-mini-btn ${lane.solo ? 'is-solo' : ''}" data-action="toggle-solo" data-lane="${lane.laneId}">S</button>` +
          `</div>` +
          `<div class="lane-hdr-right">` +
            renderOctaveMinimapHtml(lane, visOctaves) +
            `<select class="lanes-select" data-action="view-mode-select" data-lane="${lane.laneId}" title="Octave View Mode">` +
              `<option value="fit" ${viewMode === 'fit' ? 'selected' : ''}>View: Fit Notes</option>` +
              `<option value="1oct" ${viewMode === '1oct' ? 'selected' : ''}>View: 1 Octave</option>` +
              `<option value="xoct" ${viewMode === 'xoct' ? 'selected' : ''}>View: X Octaves</option>` +
            `</select>` +
            (viewMode === 'xoct'
              ? `<input type="number" class="lanes-num" data-action="view-oct-count" data-lane="${lane.laneId}" min="1" max="8" value="${viewOctCount}" title="Number of octaves to display" />`
              : '') +
            (viewMode !== 'fit'
              ? `<select class="lanes-select" data-action="vis-oct-select" data-lane="${lane.laneId}" title="Base Visible Octave">${buildVisibleOctaveOptions(lane.visibleOctave != null ? lane.visibleOctave : 4)}</select>`
              : '') +
            `<select class="lanes-select" data-action="oct-shift-select" data-lane="${lane.laneId}" title="Lane Octave Shift (-8 to +8)">${buildOctaveOffsetOptions(lane.octaveOffset || 0)}</select>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-lane" data-lane="${lane.laneId}">CLR</button>` +
          `</div>` +
        `</div>` +
        gridHtml +
      `</section>`
    );
  }

  function renderDrumBusHtml(track, loopSteps, activeLaneId) {
    const db = track.drumBus;
    const isActive = activeLaneId === '__drums__';
    const isCollapsed = !!ui.collapsedLanes.__drums__;

    const stepLookup = new Map();
    (db.steps || []).forEach(st => {
      stepLookup.set(`${st.ch}:${Math.round(st.step)}`, st);
    });

    let rowsHtml = '';
    if (!isCollapsed) {
      rowsHtml = S.DRUM_CHANNELS.map(ch => {
        const color = DRUM_COLORS[ch] || '#FCEE0A';
        const chCfg = (db.channelSettings && db.channelSettings[ch]) || {};
        const cells = [];
        for (let s = 0; s < loopSteps; s++) {
          const hit = stepLookup.get(`${ch}:${s}`);
          const barStart = (s % 16 === 0) ? 'bar-start' : ((s % 4 === 0) ? 'beat-start' : '');
          const playingCls = (s === ui.liveStep) ? 'is-playing-col' : '';
          let hitCls = '';
          let styleAttr = '';
          if (hit) {
            hitCls = hit.accent ? 'drum-accent' : 'drum-hit';
            styleAttr = `style="background:${color};opacity:${hit.accent ? '1' : '0.72'};"`;
          }
          cells.push(
            `<div class="drum-cell ${barStart} ${hitCls} ${playingCls}" data-drum-ch="${ch}" data-step="${s}" ${styleAttr}>${hit && hit.accent ? '◆' : ''}</div>`
          );
        }
        return (
          `<div class="drum-row">` +
            `<div class="drum-key">` +
              `<button type="button" class="drum-pad-btn" data-action="audition-drum" data-ch="${ch}" style="border-left:3px solid ${color};">${ch.toUpperCase()}</button>` +
              `<button type="button" class="lanes-mini-btn ${chCfg.mute ? 'is-muted' : ''}" data-action="mute-drum-ch" data-ch="${ch}">M</button>` +
            `</div>` +
            `<div class="drum-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${cells.join('')}</div>` +
          `</div>`
        );
      }).join('');
    }

    return (
      `<section class="lane-card drum-card ${isActive ? 'is-active-lane' : ''}" data-lane-card="__drums__">` +
        `<div class="lane-hdr" data-action="select-lane" data-lane="__drums__">` +
          `<div class="lane-hdr-left">` +
            `<button type="button" class="lanes-mini-btn" data-action="toggle-collapse" data-lane="__drums__">${isCollapsed ? '▸' : '▾'}</button>` +
            `<span class="lane-dot" style="background:#FF0055;"></span>` +
            `<strong class="lane-title">DRUM BUS (4-CH)</strong>` +
            `<span class="lane-count">${(db.steps || []).length} hits</span>` +
            `<button type="button" class="lanes-mini-btn ${db.mute ? 'is-muted' : ''}" data-action="toggle-drum-mute">M</button>` +
            `<button type="button" class="lanes-mini-btn ${db.solo ? 'is-solo' : ''}" data-action="toggle-drum-solo">S</button>` +
          `</div>` +
          `<div class="lane-hdr-right">` +
            `<span class="drum-hint">Click: Hit → Accent ◆ → Off</span>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-drums">CLR</button>` +
          `</div>` +
        `</div>` +
        (isCollapsed ? '' : `<div class="drum-grid-wrap">${rowsHtml}</div>`) +
      `</section>`
    );
  }

  function render() {
    if (!ui.container || !ui.getTrack) return;
    const track = ui.getTrack();
    if (!track) return;

    const loopSteps = getLoopSteps(track);
    if (ui.playheadStep >= loopSteps) ui.playheadStep = 0;
    const activeLaneId = ui.getActiveLaneId ? ui.getActiveLaneId() : track.synthLanes[0].laneId;

    const rulerCells = [];
    for (let s = 0; s < loopSteps; s++) {
      const isBar = (s % 16 === 0);
      const isBeat = (s % 4 === 0);
      const label = isBar ? `B${Math.floor(s / 16) + 1}` : (isBeat ? '·' : '');
      const cls = `ruler-step ${isBar ? 'bar-start' : (isBeat ? 'beat-start' : '')} ${s === ui.playheadStep ? 'is-playhead' : ''} ${s === ui.liveStep ? 'is-playing-col' : ''}`;
      rulerCells.push(`<button type="button" class="${cls}" data-action="set-playhead" data-step="${s}">${label}</button>`);
    }

    const durBtns = [1, 2, 4, 8, 16].map(d =>
      `<button type="button" class="lanes-mini-btn ${ui.noteDurSteps === d ? 'active-dur' : ''}" data-action="set-note-dur" data-dur="${d}">${d === 1 ? '1/16' : (d === 2 ? '1/8' : (d === 4 ? '1/4' : (d === 8 ? '1/2' : '1B')))}</button>`
    ).join('');

    const bar = Math.floor(ui.playheadStep / 16) + 1;
    const beat = Math.floor((ui.playheadStep % 16) / 4) + 1;
    const sub = (ui.playheadStep % 4) + 1;
    const selCount = ui.selectedIndices.size;

    ui.container.innerHTML =
      `<div class="lanes-toolbar">` +
        `<div class="lanes-toolbar-group">` +
          `<span id="lanesPlayheadBadge" class="lanes-pill cyan">PLAYHEAD: BAR ${bar}.${beat}.${sub} (STEP ${ui.playheadStep})</span>` +
          `<span class="lanes-pill">DRAG NOTE: ERASE · DRAG EMPTY: SELECT · ARROWS: MOVE</span>` +
          (selCount > 0 ? `<span class="lanes-pill yellow">SELECTED: ${selCount}</span>` : '') +
        `</div>` +
        `<div class="lanes-toolbar-group">` +
          `<span class="lanes-label">NOTE LEN:</span>${durBtns}` +
        `</div>` +
      `</div>` +
      renderSongSequencerHtml(track) +
      `<div class="lanes-scroll-area">` +
        `<div class="ruler-row">` +
          `<div class="ruler-spacer">STEP / BAR</div>` +
          `<div class="ruler-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${rulerCells.join('')}</div>` +
        `</div>` +
        track.synthLanes.map(lane => renderSynthLaneHtml(lane, loopSteps, activeLaneId)).join('') +
        renderDrumBusHtml(track, loopSteps, activeLaneId) +
      `</div>`;
  }

  function handlePointerDown(e) {
    if (e.button !== 0) return;
    const prCell = e.target.closest('.pr-cell');
    if (!prCell) return;

    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;
    const laneId = prCell.dataset.lane;
    const lane = track.synthLanes.find(l => l.laneId === laneId);
    if (!lane) return;

    e.preventDefault();
    if (ui.setActiveLaneId) ui.setActiveLaneId(laneId);

    const midi = parseInt(prCell.dataset.midi, 10);
    const step = parseInt(prCell.dataset.step, 10);
    const hitIdx = findNoteIndexAt(lane, midi, step);

    if (hitIdx !== -1 && ui.selectedLaneId === laneId && ui.selectedIndices.has(hitIdx)) {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const origins = new Map();
      ui.selectedIndices.forEach(idx => {
        if (lane.notes[idx]) {
          origins.set(idx, {
            step: Math.round(lane.notes[idx].step),
            midi: getNoteMidi(lane.notes[idx])
          });
        }
      });
      ui.drag = {
        mode: 'move',
        laneId,
        startStep: step,
        startMidi: midi,
        lastDstep: 0,
        lastDmidi: 0,
        origins
      };
      return;
    }

    if (hitIdx !== -1) {
      clearSelection();
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      lane.notes.splice(hitIdx, 1);
      S.syncActiveSlotFromTrack(track);
      ui.drag = {
        mode: 'erase',
        laneId,
        deletedAny: true
      };
      render();
      return;
    }

    if (!e.shiftKey) clearSelection();
    const gridWrap = prCell.closest('.pr-grid-wrap');
    const rect = gridWrap ? gridWrap.getBoundingClientRect() : { left: 0, top: 0 };
    ui.drag = {
      mode: 'add_or_marquee',
      laneId,
      startStep: step,
      startMidi: midi,
      startX: e.clientX,
      startY: e.clientY,
      gridLeft: rect.left,
      gridTop: rect.top,
      moved: false
    };
  }

  function handlePointerMove(e) {
    if (!ui.drag) return;
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;
    const lane = track.synthLanes.find(l => l.laneId === ui.drag.laneId);
    if (!lane) return;

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const prCell = el && el.closest ? el.closest('.pr-cell') : null;

    if (ui.drag.mode === 'erase') {
      if (prCell && prCell.dataset.lane === ui.drag.laneId) {
        const midi = parseInt(prCell.dataset.midi, 10);
        const step = parseInt(prCell.dataset.step, 10);
        const hitIdx = findNoteIndexAt(lane, midi, step);
        if (hitIdx !== -1) {
          lane.notes.splice(hitIdx, 1);
          S.syncActiveSlotFromTrack(track);
          render();
        }
      }
      return;
    }

    if (ui.drag.mode === 'move') {
      if (!prCell || prCell.dataset.lane !== ui.drag.laneId) return;
      const curMidi = parseInt(prCell.dataset.midi, 10);
      const curStep = parseInt(prCell.dataset.step, 10);
      const dStep = curStep - ui.drag.startStep;
      const dMidi = curMidi - ui.drag.startMidi;
      if (dStep === ui.drag.lastDstep && dMidi === ui.drag.lastDmidi) return;

      ui.drag.lastDstep = dStep;
      ui.drag.lastDmidi = dMidi;
      const loopSteps = getLoopSteps(track);

      ui.drag.origins.forEach((orig, idx) => {
        const n = lane.notes[idx];
        if (!n) return;
        const maxStep = Math.max(0, loopSteps - Math.max(1, n.durSteps || 1));
        n.step = S.clamp(orig.step + dStep, 0, maxStep);
        setNoteMidi(n, orig.midi + dMidi);
      });
      S.syncActiveSlotFromTrack(track);
      render();
      return;
    }

    if (ui.drag.mode === 'add_or_marquee') {
      const dist = Math.hypot(e.clientX - ui.drag.startX, e.clientY - ui.drag.startY);
      if (dist > 6) {
        ui.drag.moved = true;
      }
      if (ui.drag.moved) {
        const box = ui.container && ui.container.querySelector(`.marquee-box[data-marquee-lane="${ui.drag.laneId}"]`);
        if (box) {
          const x1 = Math.min(ui.drag.startX, e.clientX) - ui.drag.gridLeft;
          const y1 = Math.min(ui.drag.startY, e.clientY) - ui.drag.gridTop;
          const w = Math.abs(e.clientX - ui.drag.startX);
          const h = Math.abs(e.clientY - ui.drag.startY);
          box.classList.remove('hidden');
          box.style.left = `${x1}px`;
          box.style.top = `${y1}px`;
          box.style.width = `${w}px`;
          box.style.height = `${h}px`;
        }
      }
    }
  }

  function handlePointerUp(e) {
    if (!ui.drag) return;
    const drag = ui.drag;
    ui.drag = null;

    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;
    const lane = track.synthLanes.find(l => l.laneId === drag.laneId);
    if (!lane) return;

    if (drag.mode === 'erase' || drag.mode === 'move') {
      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    if (drag.mode === 'add_or_marquee') {
      const box = ui.container && ui.container.querySelector(`.marquee-box[data-marquee-lane="${drag.laneId}"]`);
      if (box) box.classList.add('hidden');

      if (!drag.moved) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        const loopSteps = getLoopSteps(track);
        const dur = Math.min(ui.noteDurSteps, loopSteps - drag.startStep);
        const note = {
          step: drag.startStep,
          pitch: 'C4',
          octShift: 0,
          durSteps: Math.max(1, dur),
          vel: 108
        };
        setNoteMidi(note, drag.startMidi);
        lane.notes.push(note);
        ENG.auditionNote(lane, note.pitch, note.octShift);
        S.syncActiveSlotFromTrack(track);
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      } else {
        const minX = Math.min(drag.startX, e.clientX);
        const maxX = Math.max(drag.startX, e.clientX);
        const minY = Math.min(drag.startY, e.clientY);
        const maxY = Math.max(drag.startY, e.clientY);

        const gridWrap = ui.container.querySelector(`.pr-grid-wrap[data-grid-lane="${drag.laneId}"]`);
        if (gridWrap) {
          const hitSet = new Set(e.shiftKey && ui.selectedLaneId === drag.laneId ? ui.selectedIndices : []);
          gridWrap.querySelectorAll('.pr-cell').forEach(cell => {
            const r = cell.getBoundingClientRect();
            const intersects = !(r.right < minX || r.left > maxX || r.bottom < minY || r.top > maxY);
            if (!intersects) return;
            const cMidi = parseInt(cell.dataset.midi, 10);
            const cStep = parseInt(cell.dataset.step, 10);
            const idx = findNoteIndexAt(lane, cMidi, cStep);
            if (idx !== -1) hitSet.add(idx);
          });
          if (hitSet.size > 0) {
            ui.selectedLaneId = drag.laneId;
            ui.selectedIndices = hitSet;
          } else {
            clearSelection();
          }
        }
        render();
      }
    }
  }

  function handleKeyDown(e) {
    if (!ui.selectedLaneId || ui.selectedIndices.size === 0) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;
    const lane = track.synthLanes.find(l => l.laneId === ui.selectedLaneId);
    if (!lane) return;

    if (e.key === 'Escape') {
      clearSelection();
      render();
      return;
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      lane.notes = lane.notes.filter((_, idx) => !ui.selectedIndices.has(idx));
      clearSelection();
      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    let dStep = 0;
    let dMidi = 0;
    if (e.key === 'ArrowLeft') dStep = -1;
    else if (e.key === 'ArrowRight') dStep = 1;
    else if (e.key === 'ArrowUp') dMidi = e.shiftKey ? 12 : 1;
    else if (e.key === 'ArrowDown') dMidi = e.shiftKey ? -12 : -1;
    else return;

    e.preventDefault();
    if (ui.onBeforeEdit) ui.onBeforeEdit();
    const loopSteps = getLoopSteps(track);

    ui.selectedIndices.forEach(idx => {
      const n = lane.notes[idx];
      if (!n) return;
      if (dStep !== 0) {
        const maxS = Math.max(0, loopSteps - Math.max(1, n.durSteps || 1));
        n.step = S.clamp(Math.round(n.step) + dStep, 0, maxS);
      }
      if (dMidi !== 0) {
        setNoteMidi(n, getNoteMidi(n) + dMidi);
      }
    });

    S.syncActiveSlotFromTrack(track);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
  }

  function handleContainerClick(e) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    const drumCell = e.target.closest('.drum-cell');
    if (drumCell) {
      const ch = drumCell.dataset.drumCh;
      const step = parseInt(drumCell.dataset.step, 10);
      if (ui.setActiveLaneId) ui.setActiveLaneId('__drums__');
      if (ui.onBeforeEdit) ui.onBeforeEdit();

      const steps = track.drumBus.steps || (track.drumBus.steps = []);
      const idx = steps.findIndex(s => s.ch === ch && Math.round(s.step) === step);
      if (idx === -1) {
        steps.push({ ch, step, vel: 106, accent: false });
        ENG.auditionDrum(track.drumBus, ch);
      } else if (!steps[idx].accent) {
        steps[idx].accent = true;
        steps[idx].vel = 124;
        ENG.auditionDrum(track.drumBus, ch);
      } else {
        steps.splice(idx, 1);
      }
      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'select-seq-step') {
      const targetIdx = parseInt(actionEl.dataset.seqStep, 10);
      clearSelection();
      S.switchSequencerStep(track, targetIdx);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'clone-seq-next') {
      const seq = S.ensureTrackSequencer(track);
      const nextIdx = (seq.activeStep + 1) % S.SEQ_STEPS;
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      S.cloneSequencerStep(track, seq.activeStep, nextIdx);
      S.switchSequencerStep(track, nextIdx);
      S.showToast(`Copied S${seq.activeStep} → S${nextIdx + 1}`);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'clear-seq-step') {
      const seq = S.ensureTrackSequencer(track);
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      clearSelection();
      S.clearSequencerStep(track, seq.activeStep);
      S.showToast(`Cleared Sequence Step ${seq.activeStep + 1}`);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    if (action === 'set-playhead') {
      setPlayheadStep(parseInt(actionEl.dataset.step, 10));
      return;
    }
    if (action === 'set-note-dur') {
      ui.noteDurSteps = parseInt(actionEl.dataset.dur, 10) || 2;
      render();
      return;
    }
    if (action === 'audition-key') {
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) ENG.auditionNote(lane, actionEl.dataset.pitch, 0);
      return;
    }
    if (action === 'audition-drum') {
      ENG.auditionDrum(track.drumBus, actionEl.dataset.ch);
      return;
    }
    if (action === 'toggle-collapse') {
      e.stopPropagation();
      const lid = actionEl.dataset.lane;
      ui.collapsedLanes[lid] = !ui.collapsedLanes[lid];
      render();
      return;
    }
    if (action === 'toggle-mute') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) { lane.mute = !lane.mute; render(); if (ui.onTrackChanged) ui.onTrackChanged(); }
      return;
    }
    if (action === 'toggle-solo') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) { lane.solo = !lane.solo; render(); if (ui.onTrackChanged) ui.onTrackChanged(); }
      return;
    }
    if (action === 'set-vis-oct') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) {
        lane.visibleOctave = S.clamp(parseInt(actionEl.dataset.oct, 10), 0, 7);
        if (lane.viewMode === 'fit') lane.viewMode = '1oct';
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }
    if (action === 'clear-lane') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        lane.notes = [];
        if (ui.selectedLaneId === lane.laneId) clearSelection();
        S.syncActiveSlotFromTrack(track);
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }
    if (action === 'toggle-drum-mute') {
      e.stopPropagation();
      track.drumBus.mute = !track.drumBus.mute;
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'toggle-drum-solo') {
      e.stopPropagation();
      track.drumBus.solo = !track.drumBus.solo;
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'mute-drum-ch') {
      e.stopPropagation();
      const ch = actionEl.dataset.ch;
      if (track.drumBus.channelSettings && track.drumBus.channelSettings[ch]) {
        track.drumBus.channelSettings[ch].mute = !track.drumBus.channelSettings[ch].mute;
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }
    if (action === 'clear-drums') {
      e.stopPropagation();
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      track.drumBus.steps = [];
      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'select-lane') {
      if (e.target.closest('select, button, input')) return;
      if (ui.setActiveLaneId) ui.setActiveLaneId(actionEl.dataset.lane);
      render();
    }
  }

  function handleContainerChange(e) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    if (e.target && e.target.id === 'seqEnableChk') {
      const seq = S.ensureTrackSequencer(track);
      seq.enabled = e.target.checked;
      S.showToast(seq.enabled
        ? 'Song Mode ON (Plays S1 → S2 → ... until empty)'
        : `Loop Mode (Loops active S${seq.activeStep + 1} only)`);
      highlightLiveStepDom();
      return;
    }

    const ctrl = e.target.closest('[data-action]');
    if (!ctrl) return;
    const lane = track.synthLanes.find(l => l.laneId === ctrl.dataset.lane);
    if (!lane) return;

    if (ctrl.dataset.action === 'view-mode-select') {
      lane.viewMode = S.LANE_VIEW_MODES.includes(ctrl.value) ? ctrl.value : 'fit';
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (ctrl.dataset.action === 'view-oct-count') {
      lane.viewOctaveCount = S.clamp(parseInt(ctrl.value, 10) || 2, 1, 8);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (ctrl.dataset.action === 'vis-oct-select') {
      lane.visibleOctave = S.clamp(parseInt(ctrl.value, 10), 0, 7);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (ctrl.dataset.action === 'oct-shift-select') {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      lane.octaveOffset = S.clamp(parseInt(ctrl.value, 10), S.OCTAVE_MIN, S.OCTAVE_MAX);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    }
  }

  function init(config) {
    ui.container = config.container;
    ui.getTrack = config.getTrack;
    ui.getActiveLaneId = config.getActiveLaneId;
    ui.setActiveLaneId = config.setActiveLaneId;
    ui.onBeforeEdit = config.onBeforeEdit;
    ui.onTrackChanged = config.onTrackChanged;

    if (ui.container) {
      ui.container.addEventListener('pointerdown', handlePointerDown);
      ui.container.addEventListener('click', handleContainerClick);
      ui.container.addEventListener('change', handleContainerChange);
    }
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    render();
  }

  return {
    init,
    render,
    setPlayheadStep,
    getPlayheadStep,
    setLiveStep,
    clearSelection
  };
})();
