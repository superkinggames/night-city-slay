// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — CENTER MULTI-TRACK LANES UI
// File 11: audio-studio/src/lanes_ui.js
// Renders & manages the Center Multi-Track Grid:
// - Playhead ruler & live step cursor (16th-note strict snap)
// - Polyphonic Synth Lanes:
//     * -8 to +8 octave shift range per lane
//     * Strictly displays 1 octave (12 semitones B..C) at a time
//     * Octave activity minimap (-4..+8) + out-of-window count & "Jump" button
//     * Click cell to add/remove grid-snapped notes with selectable duration
// - 4-Channel Drum Bus (kick, snare, hats, cymbal) step grid (OFF -> HIT -> ACCENT)
// Depends on: audio-studio/src/audio_schema.js, audio-studio/src/audio_engine.js,
//             audio-studio/src/midi_io.js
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

  // Semitones top-to-bottom within the 1 visible octave (B down to C)
  const PITCH_ROWS = [
    { name: 'B',  sharp: false },
    { name: 'A#', sharp: true  },
    { name: 'A',  sharp: false },
    { name: 'G#', sharp: true  },
    { name: 'G',  sharp: false },
    { name: 'F#', sharp: true  },
    { name: 'F',  sharp: false },
    { name: 'E',  sharp: false },
    { name: 'D#', sharp: true  },
    { name: 'D',  sharp: false },
    { name: 'C#', sharp: true  },
    { name: 'C',  sharp: false }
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
    noteDurSteps: 2,
    collapsedLanes: {} // laneId -> bool
  };

  function getLoopSteps(track) {
    return Math.max(16, (track && track.header ? (track.header.loopBars || 4) : 4) * 16);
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

  function setLiveStep(step) {
    ui.liveStep = step;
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
    if (ui.liveStep < 0) return;
    ui.container.querySelectorAll(`[data-step="${ui.liveStep}"]`).forEach(el => {
      el.classList.add('is-playing-col');
    });
  }

  function getNoteActualOctave(note) {
    const midi = S.noteToMidi(note.pitch) + ((note.octShift || 0) * 12);
    return Math.floor(midi / 12) - 1;
  }

  function getNoteClass(note) {
    const midi = S.noteToMidi(note.pitch);
    return S.NOTE_NAMES[((midi % 12) + 12) % 12];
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
      html += `<option value="${o}" ${o === currentVal ? 'selected' : ''}>View Oct ${o}</option>`;
    }
    return html;
  }

  function renderOctaveMinimapHtml(lane) {
    const info = MIDI ? MIDI.analyzeLaneOctaves(lane) : { counts: {}, visibleOctave: lane.visibleOctave || 4, outBelow: 0, outAbove: 0, minOct: null };
    const pips = [];
    for (let oct = 0; oct <= 7; oct++) {
      const hasNotes = (info.counts[oct] || 0) > 0;
      const isVis = oct === info.visibleOctave;
      const cls = `oct-pip ${hasNotes ? 'has-notes' : ''} ${isVis ? 'is-vis' : ''}`;
      pips.push(`<button type="button" class="${cls}" data-action="set-vis-oct" data-lane="${lane.laneId}" data-oct="${oct}" title="Octave ${oct}: ${info.counts[oct] || 0} notes">${oct}</button>`);
    }
    const outBadge = info.totalOutOfView > 0
      ? `<button type="button" class="lanes-mini-btn warn" data-action="jump-notes" data-lane="${lane.laneId}" title="Jump 1-octave view to active notes">${info.outAbove ? '↑' + info.outAbove : ''}${info.outBelow ? '↓' + info.outBelow : ''} JUMP</button>`
      : '';
    return `<div class="oct-minimap">${pips.join('')}${outBadge}</div>`;
  }

  function renderSynthLaneHtml(lane, loopSteps, activeLaneId) {
    const isActive = lane.laneId === activeLaneId;
    const isCollapsed = !!ui.collapsedLanes[lane.laneId];
    const color = LANE_COLORS[lane.laneId] || '#00F0FF';
    const visOct = S.clamp(lane.visibleOctave != null ? lane.visibleOctave : 4, 0, 7);
    const waveAbbr = S.WAVE_ABBR[lane.wave] || 'PUL';

    // Index visible notes for fast O(1) cell lookup (strictly 1 octave shown)
    const cellMap = new Map(); // "pitchClass:step" -> { isHead, noteIdx, durSteps }
    lane.notes.forEach((n, idx) => {
      const oct = getNoteActualOctave(n);
      if (oct !== visOct) return;
      const pc = getNoteClass(n);
      const start = Math.round(n.step);
      const dur = Math.max(1, Math.round(n.durSteps || 1));
      for (let d = 0; d < dur; d++) {
        const s = start + d;
        if (s < 0 || s >= loopSteps) continue;
        const key = `${pc}:${s}`;
        if (!cellMap.has(key) || d === 0) {
          cellMap.set(key, { isHead: d === 0, noteIdx: idx, durSteps: dur });
        }
      }
    });

    let gridHtml = '';
    if (!isCollapsed) {
      const rowsHtml = PITCH_ROWS.map(pr => {
        const cells = [];
        for (let s = 0; s < loopSteps; s++) {
          const hit = cellMap.get(`${pr.name}:${s}`);
          const barStart = (s % 16 === 0) ? 'bar-start' : ((s % 4 === 0) ? 'beat-start' : '');
          const playingCls = (s === ui.liveStep) ? 'is-playing-col' : '';
          let noteCls = '';
          let styleAttr = '';
          if (hit) {
            noteCls = hit.isHead ? 'note-head' : 'note-tail';
            styleAttr = `style="background:${color};opacity:${hit.isHead ? '0.95' : '0.58'};"`;
          }
          cells.push(
            `<div class="pr-cell ${pr.sharp ? 'sharp-row' : ''} ${barStart} ${noteCls} ${playingCls}" data-lane="${lane.laneId}" data-pitch="${pr.name}" data-step="${s}" ${styleAttr}></div>`
          );
        }
        return (
          `<div class="pr-row">` +
            `<button type="button" class="pr-key ${pr.sharp ? 'is-sharp' : ''}" data-action="audition-key" data-lane="${lane.laneId}" data-pitch="${pr.name}${visOct}">${pr.name}${visOct}</button>` +
            `<div class="pr-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${cells.join('')}</div>` +
          `</div>`
        );
      }).join('');
      gridHtml = `<div class="pr-grid-wrap">${rowsHtml}</div>`;
    }

    return (
      `<section class="lane-card ${isActive ? 'is-active-lane' : ''}" data-lane-card="${lane.laneId}" style="--lane-color:${color};">` +
        `<div class="lane-hdr" data-action="select-lane" data-lane="${lane.laneId}">` +
          `<div class="lane-hdr-left">` +
            `<button type="button" class="lanes-mini-btn" data-action="toggle-collapse" data-lane="${lane.laneId}" title="Expand/Collapse lane">${isCollapsed ? '▸' : '▾'}</button>` +
            `<span class="lane-dot" style="background:${color};"></span>` +
            `<strong class="lane-title">${lane.name || lane.laneId.toUpperCase()}</strong>` +
            `<span class="lane-badge">${waveAbbr}</span>` +
            `<span class="lane-count">${lane.notes.length}n</span>` +
            `<button type="button" class="lanes-mini-btn ${lane.mute ? 'is-muted' : ''}" data-action="toggle-mute" data-lane="${lane.laneId}">M</button>` +
            `<button type="button" class="lanes-mini-btn ${lane.solo ? 'is-solo' : ''}" data-action="toggle-solo" data-lane="${lane.laneId}">S</button>` +
          `</div>` +
          `<div class="lane-hdr-right">` +
            renderOctaveMinimapHtml(lane) +
            `<select class="lanes-select" data-action="vis-oct-select" data-lane="${lane.laneId}" title="1-Octave Visible Window">${buildVisibleOctaveOptions(visOct)}</select>` +
            `<select class="lanes-select" data-action="oct-shift-select" data-lane="${lane.laneId}" title="Lane Octave Shift (-8 to +8)">${buildOctaveOffsetOptions(lane.octaveOffset || 0)}</select>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-lane" data-lane="${lane.laneId}" title="Clear all notes in lane">CLR</button>` +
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
              `<button type="button" class="lanes-mini-btn ${chCfg.mute ? 'is-muted' : ''}" data-action="mute-drum-ch" data-ch="${ch}" title="Mute ${ch}">M</button>` +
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
      rulerCells.push(`<button type="button" class="${cls}" data-action="set-playhead" data-step="${s}" title="Set playhead to step ${s}">${label}</button>`);
    }

    const durBtns = [1, 2, 4, 8, 16].map(d =>
      `<button type="button" class="lanes-mini-btn ${ui.noteDurSteps === d ? 'active-dur' : ''}" data-action="set-note-dur" data-dur="${d}">${d === 1 ? '1/16' : (d === 2 ? '1/8' : (d === 4 ? '1/4' : (d === 8 ? '1/2' : '1B')))}</button>`
    ).join('');

    const bar = Math.floor(ui.playheadStep / 16) + 1;
    const beat = Math.floor((ui.playheadStep % 16) / 4) + 1;
    const sub = (ui.playheadStep % 4) + 1;

    ui.container.innerHTML =
      `<div class="lanes-toolbar">` +
        `<div class="lanes-toolbar-group">` +
          `<span id="lanesPlayheadBadge" class="lanes-pill cyan">PLAYHEAD: BAR ${bar}.${beat}.${sub} (STEP ${ui.playheadStep})</span>` +
          `<span class="lanes-pill">SNAP: 1/16 GRID</span>` +
          `<span class="lanes-pill">1 OCTAVE VIEW</span>` +
        `</div>` +
        `<div class="lanes-toolbar-group">` +
          `<span class="lanes-label">NOTE LEN:</span>${durBtns}` +
        `</div>` +
      `</div>` +
      `<div class="lanes-scroll-area">` +
        `<div class="ruler-row">` +
          `<div class="ruler-spacer">STEP / BAR</div>` +
          `<div class="ruler-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${rulerCells.join('')}</div>` +
        `</div>` +
        track.synthLanes.map(lane => renderSynthLaneHtml(lane, loopSteps, activeLaneId)).join('') +
        renderDrumBusHtml(track, loopSteps, activeLaneId) +
      `</div>`;
  }

  function handleContainerClick(e) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    // 1. Piano roll note cell toggle (strict 16th snap)
    const prCell = e.target.closest('.pr-cell');
    if (prCell) {
      const laneId = prCell.dataset.lane;
      const pitchClass = prCell.dataset.pitch;
      const step = parseInt(prCell.dataset.step, 10);
      const lane = track.synthLanes.find(l => l.laneId === laneId);
      if (!lane) return;

      if (ui.setActiveLaneId) ui.setActiveLaneId(laneId);
      if (ui.onBeforeEdit) ui.onBeforeEdit();

      const visOct = S.clamp(lane.visibleOctave != null ? lane.visibleOctave : 4, 0, 7);
      const targetOctShift = S.clamp(visOct - 4, S.OCTAVE_MIN, S.OCTAVE_MAX);
      const loopSteps = getLoopSteps(track);

      // Check if clicking an existing note spanning this cell -> remove it
      const existingIdx = lane.notes.findIndex(n => {
        if (getNoteActualOctave(n) !== visOct) return false;
        if (getNoteClass(n) !== pitchClass) return false;
        const nStart = Math.round(n.step);
        const nEnd = nStart + Math.max(1, Math.round(n.durSteps || 1));
        return step >= nStart && step < nEnd;
      });

      if (existingIdx !== -1) {
        lane.notes.splice(existingIdx, 1);
      } else {
        const dur = Math.min(ui.noteDurSteps, loopSteps - step);
        lane.notes.push({
          step,
          pitch: `${pitchClass}4`,
          octShift: targetOctShift,
          durSteps: Math.max(1, dur),
          vel: 108
        });
        ENG.auditionNote(lane, `${pitchClass}4`, targetOctShift);
      }
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    // 2. Drum step cell cycle (OFF -> HIT -> ACCENT -> OFF)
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
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    // 3. Action buttons inside lane headers / toolbar / ruler
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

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
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }

    if (action === 'jump-notes') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane && MIDI) {
        const info = MIDI.analyzeLaneOctaves(lane);
        let bestOct = lane.visibleOctave;
        let bestCnt = -1;
        Object.keys(info.counts).forEach(k => {
          const oct = parseInt(k, 10);
          if (oct >= 0 && oct <= 7 && info.counts[k] > bestCnt) {
            bestCnt = info.counts[k];
            bestOct = oct;
          }
        });
        lane.visibleOctave = S.clamp(bestOct, 0, 7);
        render();
      }
      return;
    }

    if (action === 'clear-lane') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        lane.notes = [];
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
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    if (action === 'select-lane') {
      if (e.target.closest('select, button')) return;
      if (ui.setActiveLaneId) ui.setActiveLaneId(actionEl.dataset.lane);
      render();
    }
  }

  function handleContainerChange(e) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;
    const sel = e.target.closest('select[data-action]');
    if (!sel) return;
    const lane = track.synthLanes.find(l => l.laneId === sel.dataset.lane);
    if (!lane) return;

    if (sel.dataset.action === 'vis-oct-select') {
      lane.visibleOctave = S.clamp(parseInt(sel.value, 10), 0, 7);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (sel.dataset.action === 'oct-shift-select') {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      lane.octaveOffset = S.clamp(parseInt(sel.value, 10), S.OCTAVE_MIN, S.OCTAVE_MAX);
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
      ui.container.addEventListener('click', handleContainerClick);
      ui.container.addEventListener('change', handleContainerChange);
    }
    render();
  }

  return {
    init,
    render,
    setPlayheadStep,
    getPlayheadStep,
    setLiveStep
  };
})();
