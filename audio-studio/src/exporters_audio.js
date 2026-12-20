// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — WAV, GAME JSON & BRIDGE
// File 4: audio-studio/src/exporters_audio.js
// Handles all exports on BOTH sides (SFX Lab left, Music Lab right):
// - Auto-normalized 16-bit & 8-bit .WAV encoding (with DC-offset & peak guard)
// - Game-ready sfx_bank.json & single cue .JSON exports (schema validated)
// - Game-ready track.json exports across all 4 save scopes:
//   instrument | drum_bus | synth_bus | full_track
// - Composable filenames via Preset Slug OR Cyberpunk Name Library fallback
// - Same-origin localStorage "Test in Live Game" audio bridge
// Depends on: audio-studio/src/audio_schema.js, audio-studio/src/audio_engine.js
// ============================================================================
window.NCS_AUDIO_EXPORT = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const ENG = window.NCS_AUDIO_ENGINE;
  const AUDIO_BRIDGE_KEY = 'ncs_audio_live_bridge';

  // --------------------------------------------------------------------------
  // WAV ENCODER (AUTO-NORMALIZED PEAK GUARD + DC OFFSET REMOVAL)
  // --------------------------------------------------------------------------
  function encodeAudioBufferToWavBlob(audioBuffer, opts) {
    const o = opts || {};
    const bitDepth = (o.bitDepth === 8) ? 8 : 16;
    const normalize = o.normalize !== false;
    const numCh = Math.min(2, audioBuffer.numberOfChannels || 1);
    const sr = audioBuffer.sampleRate || 44100;
    const len = audioBuffer.length;

    // Copy channels, remove subtle DC offset, measure peak
    const channels = [];
    let peak = 0;
    for (let ch = 0; ch < numCh; ch++) {
      const src = audioBuffer.getChannelData(ch);
      const copy = new Float32Array(len);
      let sum = 0;
      for (let i = 0; i < len; i++) sum += src[i];
      const dc = len > 0 ? (sum / len) : 0;
      for (let i = 0; i < len; i++) {
        const v = src[i] - dc;
        copy[i] = v;
        const a = Math.abs(v);
        if (a > peak) peak = a;
      }
      channels.push(copy);
    }

    // Peak guard: normalize to -0.5 dB (0.94) if normalize ON, or softly clamp if clipping
    let scale = 1.0;
    if (normalize && peak > 0.0001) {
      scale = 0.94 / peak;
    } else if (peak > 0.98) {
      scale = 0.96 / peak;
    }

    const bytesPerSample = bitDepth === 8 ? 1 : 2;
    const blockAlign = numCh * bytesPerSample;
    const dataByteLen = len * blockAlign;
    const buffer = new ArrayBuffer(44 + dataByteLen);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    // Standard RIFF/WAVE header
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataByteLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);                // PCM chunk size
    view.setUint16(20, 1, true);                 // PCM format
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * blockAlign, true);   // Byte rate
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeStr(36, 'data');
    view.setUint32(40, dataByteLen, true);

    let offset = 44;
    if (bitDepth === 8) {
      for (let i = 0; i < len; i++) {
        for (let ch = 0; ch < numCh; ch++) {
          const s = S.clamp(channels[ch][i] * scale, -1, 1);
          view.setUint8(offset++, Math.round((s * 0.5 + 0.5) * 255));
        }
      }
    } else {
      for (let i = 0; i < len; i++) {
        for (let ch = 0; ch < numCh; ch++) {
          const s = S.clamp(channels[ch][i] * scale, -1, 1);
          view.setInt16(offset, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
          offset += 2;
        }
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  // --------------------------------------------------------------------------
  // FILENAME BUILDERS (SHARED BY UI PREVIEWS & ACTUAL DOWNLOADS)
  // --------------------------------------------------------------------------
  function getSfxExportBaseName(cue, polyCapVoices) {
    const meta = cue.exportMeta || {};
    if (!S.sanitizeSlug(meta.presetSlug) && !meta.lockedFallbackName) {
      meta.lockedFallbackName = S.rollCyberpunkName();
    }
    const wave = cue.sourceMode === 'wav_import'
      ? 'wav'
      : (cue.synthEnvelope ? cue.synthEnvelope.wave : 'square');
    const bitDepth = (cue.waveformImport && cue.waveformImport.bitDepth) ? cue.waveformImport.bitDepth : 8;
    const sampleRateHz = (cue.waveformImport && cue.waveformImport.targetRate) ? cue.waveformImport.targetRate : 22050;

    return S.buildExportBaseName({
      mode: 'sfx',
      presetSlug: meta.presetSlug,
      lockedFallbackName: meta.lockedFallbackName,
      tokenFlags: meta.tokenFlags || ['wave', 'fx'],
      wave,
      bitDepth,
      sampleRateHz,
      fxChain: cue.fxChain,
      mut8Count: (cue.mut8Variants && cue.mut8Variants.enabled) ? cue.mut8Variants.count : 0,
      capVoices: polyCapVoices || 12
    });
  }

  function getTrackExportBaseName(track, activeLane) {
    const en = track.exportNaming || {};
    if (!S.sanitizeSlug(en.presetSlug) && !en.lockedFallbackName) {
      en.lockedFallbackName = S.rollCyberpunkName();
    }
    const scope = (track.saveScopes && track.saveScopes.scope) ? track.saveScopes.scope : 'full_track';
    const fxSource = scope === 'drum_bus'
      ? (track.busFx && track.busFx.drumBus)
      : (activeLane && scope === 'instrument' ? activeLane.fxChain : (track.busFx && track.busFx.synthBus));

    return S.buildExportBaseName({
      mode: 'music',
      presetSlug: en.presetSlug,
      lockedFallbackName: en.lockedFallbackName,
      tokenFlags: en.tokenFlags || ['bpm', 'key', 'cap'],
      bpm: track.header ? track.header.bpm : 136,
      key: track.header ? track.header.key : 'Cm',
      octShift: activeLane ? activeLane.octaveOffset : 0,
      wave: activeLane ? activeLane.wave : 'square',
      fxChain: fxSource,
      capVoices: (track.hardwareCap && track.hardwareCap.enabled) ? track.hardwareCap.maxVoices : 0,
      saveScope: scope
    });
  }

  // --------------------------------------------------------------------------
  // SFX EXPORTERS (GAME JSON BANK + .WAV)
  // --------------------------------------------------------------------------
  function exportSfxJson(sfxBank, activeCue, singleCueOnly) {
    const baseName = getSfxExportBaseName(activeCue, sfxBank && sfxBank.engineConfig && sfxBank.engineConfig.polyphonyCap ? sfxBank.engineConfig.polyphonyCap.maxVoices : 12);
    const filename = `${baseName}.json`;

    let payload;
    if (singleCueOnly) {
      const bank = S.createDefaultSfxBank(baseName.replace(/-/g, '_'));
      if (sfxBank && sfxBank.engineConfig) {
        bank.engineConfig = JSON.parse(JSON.stringify(sfxBank.engineConfig));
      }
      const cloned = JSON.parse(JSON.stringify(activeCue));
      cloned.exportMeta.lastExport = filename;
      bank.cues[cloned.cueId || baseName] = cloned;
      payload = bank;
    } else {
      payload = JSON.parse(JSON.stringify(sfxBank));
      if (activeCue && activeCue.cueId) {
        const cloned = JSON.parse(JSON.stringify(activeCue));
        cloned.exportMeta.lastExport = filename;
        payload.cues[cloned.cueId] = cloned;
      }
    }

    const check = S.validateSfxBank(payload);
    if (!check.ok) {
      S.showToast(`Schema warning: ${check.errors[0]}`, 3200);
      console.warn('SFX Bank validation:', check.errors);
    }

    S.downloadFile(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8');
    if (activeCue.exportMeta) activeCue.exportMeta.lastExport = filename;
    S.showToast(`Exported SFX Game JSON: ${filename}`);
    return filename;
  }

  async function exportSfxWav(sfxBank, activeCue, opts) {
    const o = opts || {};
    const baseName = getSfxExportBaseName(activeCue, sfxBank && sfxBank.engineConfig && sfxBank.engineConfig.polyphonyCap ? sfxBank.engineConfig.polyphonyCap.maxVoices : 12);
    const filename = `${baseName}.wav`;
    const sampleRate = (activeCue.waveformImport && activeCue.waveformImport.targetRate)
      ? activeCue.waveformImport.targetRate
      : (o.sampleRate || 44100);
    const bitDepth = (activeCue.waveformImport && activeCue.waveformImport.bitDepth === 8) ? 8 : 16;

    S.showToast('Rendering SFX .WAV...', 1200);
    const renderedBuf = await ENG.renderSfxToBuffer(activeCue, {
      sampleRate,
      previewShockChain: !!o.previewShockChain,
      variantIndex: o.variantIndex
    });
    const blob = encodeAudioBufferToWavBlob(renderedBuf, { bitDepth, normalize: true });
    S.downloadFile(blob, filename, 'audio/wav');
    if (activeCue.exportMeta) activeCue.exportMeta.lastExport = filename;
    S.showToast(`Exported SFX .WAV: ${filename}`);
    return filename;
  }

  // --------------------------------------------------------------------------
  // MUSIC EXPORTERS (4 SAVE SCOPES GAME JSON + .WAV)
  // --------------------------------------------------------------------------
  function buildScopedMusicPayload(track, scope, activeLane) {
    const cloned = JSON.parse(JSON.stringify(track));
    if (scope === 'instrument' && activeLane) {
      return {
        schemaVersion: S.SCHEMA_VERSION,
        scope: 'instrument',
        savedAt: new Date().toISOString(),
        lane: JSON.parse(JSON.stringify(activeLane))
      };
    }
    if (scope === 'drum_bus') {
      return {
        schemaVersion: S.SCHEMA_VERSION,
        scope: 'drum_bus',
        savedAt: new Date().toISOString(),
        bpm: cloned.header.bpm,
        loopBars: cloned.header.loopBars,
        drumBus: cloned.drumBus,
        drumBusFx: cloned.busFx.drumBus
      };
    }
    if (scope === 'synth_bus') {
      return {
        schemaVersion: S.SCHEMA_VERSION,
        scope: 'synth_bus',
        savedAt: new Date().toISOString(),
        header: cloned.header,
        hardwareCap: cloned.hardwareCap,
        synthLanes: cloned.synthLanes,
        synthBusFx: cloned.busFx.synthBus
      };
    }
    return cloned;
  }

  function exportTrackJson(track, activeLane) {
    const scope = (track.saveScopes && track.saveScopes.scope) ? track.saveScopes.scope : 'full_track';
    const baseName = getTrackExportBaseName(track, activeLane);
    const filename = `${baseName}.json`;

    if (scope === 'full_track') {
      track.exportNaming.jsonExport = filename;
      const check = S.validateTrack(track);
      if (!check.ok) {
        S.showToast(`Track schema warning: ${check.errors[0]}`, 3200);
        console.warn('Track validation:', check.errors);
      }
    }

    const payload = buildScopedMusicPayload(track, scope, activeLane);
    S.downloadFile(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8');
    S.showToast(`Exported Music JSON (${scope}): ${filename}`);
    return filename;
  }

  async function exportTrackWav(track, activeLane, opts) {
    const o = opts || {};
    const baseName = getTrackExportBaseName(track, activeLane);
    const filename = `${baseName}.wav`;
    S.showToast('Rendering Multi-Track .WAV...', 1800);

    const renderedBuf = await ENG.renderTrackToBuffer(track, {
      sampleRate: o.sampleRate || 44100,
      includeTail: o.includeTail !== false
    });
    const blob = encodeAudioBufferToWavBlob(renderedBuf, { bitDepth: 16, normalize: true });
    S.downloadFile(blob, filename, 'audio/wav');
    if (track.exportNaming) track.exportNaming.wavExport = filename;
    S.showToast(`Exported Music .WAV: ${filename}`);
    return filename;
  }

  // --------------------------------------------------------------------------
  // SAME-ORIGIN LOCALSTORAGE BRIDGE ("SEND TO LIVE GAME")
  // --------------------------------------------------------------------------
  function sendToLiveGame(kind, payload, slotName) {
    try {
      const existing = JSON.parse(localStorage.getItem(AUDIO_BRIDGE_KEY) || '{}');
      existing[kind] = {
        slot: slotName || kind,
        updatedAt: Date.now(),
        payload: JSON.parse(JSON.stringify(payload))
      };
      localStorage.setItem(AUDIO_BRIDGE_KEY, JSON.stringify(existing));
      S.showToast(`Sent ${kind.toUpperCase()} live to Game tab!`, 2400);
      return true;
    } catch (err) {
      console.error('sendToLiveGame audio error:', err);
      S.showToast('Storage blocked or payload too large');
      return false;
    }
  }

  function buildManifestSnippet(kind, filename, slotKey) {
    if (kind === 'sfx') {
      return `"${slotKey || 'sfx_cue'}": "data/audio/${filename}"`;
    }
    return `"${slotKey || 'track'}": "data/audio/tracks/${filename}"`;
  }

  return {
    AUDIO_BRIDGE_KEY,
    encodeAudioBufferToWavBlob,
    getSfxExportBaseName,
    getTrackExportBaseName,
    exportSfxJson,
    exportSfxWav,
    buildScopedMusicPayload,
    exportTrackJson,
    exportTrackWav,
    sendToLiveGame,
    buildManifestSnippet
  };
})();
