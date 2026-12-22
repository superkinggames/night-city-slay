// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — ANIMATION CATALOG (ANM-001..068)
// File 3 of 10: studio/data/anim_catalog.js
//
// Single source of truth for the [Animation Gallery] tab:
//  - Pre-seeds all 68 CP - MDS tracked animations (ANM-001 through ANM-068)
//    with exact playback descriptors mapped to SpriteAnim, CellShaders,
//    ActionOverlays, VFX_REGISTRY, and AnimPlayer custom prototypes.
//  - Merges live custom animations registered in window.AnimPlayer.
//  - Parses exported Google Sheets `Animations.csv` files (RFC-4180 safe)
//    so future CP - MDS updates sync into the Gallery in one click.
//  - Converts any Gallery entry into an editable Animation Creator blueprint.
// ============================================================================
window.NCS_ANIM_CATALOG = (() => {
  const STATUS_ORDER = ['Implemented', 'Requested', 'Prototype', 'Missing', 'Potential', 'Custom'];
  const TARGET_ORDER = ['80x22', '80x12', '80x14', '22x16', 'HUD'];

  // --------------------------------------------------------------------------
  // BASE REGISTRY: ANM-001 through ANM-068 (Synced to CP - MDS & Batches 1-8)
  // --------------------------------------------------------------------------
  const BASE_ITEMS = [
    // --- SECTION 1: STATUS EFFECTS & INTERMITTENT LOOPS (ANM-001..ANM-009) ---
    {
      id: 'ANM-001',
      name: 'Burn Status — Flame Shimmer',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Burn applied & intermittent 4-7s loop (0.55-1.0s pulse)',
      glyphs: '^ ~ * ▓ ░',
      palette: ['#FF1E00', '#FF7B00', '#FCEE0A'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Bottom-to-top clustered flame wave on top 2/3 of target sprite + cryptic glitch.',
      sfxCue: 'sfx_burn_dot',
      playback: { kind: 'status', statusKey: 'BURN', pattern: 'burn', durationMs: 950, cryptic: true }
    },
    {
      id: 'ANM-002',
      name: 'Overheat Status — Thermal Ripple',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Overheat cast & intermittent 4-7s active loop',
      glyphs: '~ ^ * ░',
      palette: ['#DC143C', '#FF6A00', '#FFBF00'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Crimson-to-amber thermal shimmer rippling bottom-to-top across top 2/3.',
      sfxCue: 'sfx_overheat',
      playback: { kind: 'status', statusKey: 'OVERHEAT', pattern: 'overheat', durationMs: 980, cryptic: true }
    },
    {
      id: 'ANM-003',
      name: 'Shock Status — Electric Strobe Bolts',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Shock applied & intermittent 4-7s loop',
      glyphs: '⚡ / \\ | +',
      palette: ['#00F0FF', '#FFFFFF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: '3 jagged vertical lightning bolts strobing electric cyan and stark white.',
      sfxCue: 'sfx_short_circuit',
      playback: { kind: 'status', statusKey: 'SHOCK', pattern: 'shock', durationMs: 900, cryptic: true }
    },
    {
      id: 'ANM-004',
      name: 'Bleed Status — Crimson Drip Trails',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Bleed applied & intermittent 4-7s loop',
      glyphs: '/ | v . ▓',
      palette: ['#FF0055', '#B3002D'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Top-to-bottom red dripping columns trailing across opaque sprite cells.',
      sfxCue: 'sfx_bleed_dot',
      playback: { kind: 'status', statusKey: 'BLEED', pattern: 'bleed', durationMs: 960, cryptic: false }
    },
    {
      id: 'ANM-005',
      name: 'Ping Status — Radar Sweep',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Ping Quick Hack cast (single sweep)',
      glyphs: 'o O 0 ° ●',
      palette: ['#00FF9D', '#B8FFDF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Left-to-right neon green sonar radar sweep with circular glyphs.',
      sfxCue: 'sfx_ping',
      playback: { kind: 'status', statusKey: 'PING', pattern: 'ping', durationMs: 850, cryptic: true }
    },
    {
      id: 'ANM-006',
      name: 'Blind Status — Optics Static Fade',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Reboot Optics cast & intermittent 4-7s loop',
      glyphs: '. - : _ ░',
      palette: ['#CBD5E1', '#64748B'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Grey dot and scan-line slow sinusoidal fade wave dimming target vision.',
      sfxCue: 'sfx_reboot_optics',
      playback: { kind: 'status', statusKey: 'BLIND', pattern: 'blind', durationMs: 1000, cryptic: true }
    },
    {
      id: 'ANM-007',
      name: 'Contagion Status — Toxic Heartbeat Ring',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Contagion cast & intermittent 4-7s loop',
      glyphs: '☣ o O ° ●',
      palette: ['#39FF14', '#A3FF7A'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Biohazard ring pulsing outward from sprite center like a toxic heartbeat.',
      sfxCue: 'sfx_contagion',
      playback: { kind: 'status', statusKey: 'CONTAGION', pattern: 'contagion', durationMs: 1000, cryptic: true }
    },
    {
      id: 'ANM-008',
      name: 'Malfunction Status — Cyberware Glitch Blocks',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Cyberware Malfunction cast & active loop',
      glyphs: '▓ █ ▒ # ? !',
      palette: ['#FCEE0A', '#FFFFFF', '#FF0055'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Strobing chunky yellow/white/crimson corrupted telemetry blocks + rust drift.',
      sfxCue: 'sfx_malfunction',
      playback: { kind: 'status', statusKey: 'MALFUNCTION', pattern: 'malfunction', durationMs: 950, cryptic: true }
    },
    {
      id: 'ANM-009',
      name: 'Relic Glitch Status — Cryptic Biochip Scramble',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'Relic Glitch status / Biochip surge',
      glyphs: '░ ▒ ▓ § Ø ҂ ╳ ╬ ⌘ ¿',
      palette: ['#B829FF', '#FF0055', '#FCEE0A'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Full-sprite cryptic glyph scatter cycling white, crimson, and yellow.',
      sfxCue: 'sfx_relic_glitch',
      playback: { kind: 'status', statusKey: 'GLITCH', pattern: 'cyberpsychosis', durationMs: 950, cryptic: true }
    },

    // --- SECTION 2: 17 QUICK HACK CAST ANIMATIONS (ANM-010..ANM-026) ---
    {
      id: 'ANM-010',
      name: 'QH: Short Circuit (Combat)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Short Circuit card played (+ 35% Chain Arc)',
      glyphs: '⚡ / \\ | +',
      palette: ['#00F0FF', '#FFFFFF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Initial lightning strobe cast burst that hands off to Shock active loop.',
      sfxCue: 'sfx_short_circuit',
      playback: { kind: 'pattern', pattern: 'shock', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-011',
      name: 'QH: Overheat (Combat)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Overheat Quick Hack played',
      glyphs: '~ ^ * ░',
      palette: ['#DC143C', '#FF6A00', '#FFBF00'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Thermal wave surge + Overheat status application.',
      sfxCue: 'sfx_overheat',
      playback: { kind: 'pattern', pattern: 'overheat', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-012',
      name: 'QH: Contagion (Combat)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Contagion Quick Hack played',
      glyphs: '☣ o O ° ●',
      palette: ['#39FF14', '#A3FF7A'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Expanding toxic green bio-ring with spread telemetry.',
      sfxCue: 'sfx_contagion',
      playback: { kind: 'pattern', pattern: 'contagion', durationMs: 1100, cryptic: true }
    },
    {
      id: 'ANM-013',
      name: 'QH: Synapse Burnout (Combat)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Synapse Burnout Quick Hack played',
      glyphs: '| │ ║ ! /',
      palette: ['#FFFFFF', '#E2E8F0'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Violent stark-white vertical line column flashes across target sprite.',
      sfxCue: 'sfx_synapse_burnout',
      playback: { kind: 'pattern', pattern: 'synapse_burnout', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-014',
      name: 'QH: Reboot Optics (Control)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Reboot Optics Quick Hack played',
      glyphs: '. - : _ ░',
      palette: ['#CBD5E1', '#64748B'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Slow grey static wipe blinding enemy optics.',
      sfxCue: 'sfx_reboot_optics',
      playback: { kind: 'pattern', pattern: 'blind', durationMs: 1100, cryptic: true }
    },
    {
      id: 'ANM-015',
      name: 'QH: Cripple Movement (Control)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Cripple Movement Quick Hack played',
      glyphs: '= o - O ⛓ =',
      palette: ['#CBD5E1', '#64748B'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: '3 horizontal metallic chain bands sliding across sprite to lock movement.',
      sfxCue: 'sfx_cripple',
      playback: { kind: 'pattern', pattern: 'cripple', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-016',
      name: 'QH: Weapon Glitch (Control)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Weapon Glitch Quick Hack played',
      glyphs: '[ ] ╔ ╗ ╚ ╝ ╬ #',
      palette: ['#FF0055', '#FF4D79'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Flashing red right-angle bracket cross jamming enemy weapon systems.',
      sfxCue: 'sfx_weapon_glitch',
      playback: { kind: 'pattern', pattern: 'weapon_glitch', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-017',
      name: 'QH: Cyberware Malfunction (Control)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Cyberware Malfunction Quick Hack played',
      glyphs: '▓ █ ▒ # ? !',
      palette: ['#FCEE0A', '#FFFFFF', '#FF0055'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Strobing chunky warning blocks disrupting installed implants.',
      sfxCue: 'sfx_malfunction',
      playback: { kind: 'pattern', pattern: 'malfunction', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-018',
      name: 'QH: Ping (Covert)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Ping Quick Hack played',
      glyphs: 'o O 0 ° ●',
      palette: ['#00FF9D', '#B8FFDF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Single left-to-right neon green sonar scan exposing weakpoints.',
      sfxCue: 'sfx_ping',
      playback: { kind: 'pattern', pattern: 'ping', durationMs: 900, cryptic: true }
    },
    {
      id: 'ANM-019',
      name: 'QH: Bait (Covert)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Turn Burst',
      target: '80x22',
      trigger: 'Bait Quick Hack played (aligned CP-MDS)',
      glyphs: '< + > *',
      palette: ['#FF00CC', '#FFAA00'],
      file: 'src/anim_patterns.js',
      priority: 'Med',
      notes: 'Magenta and amber expanding/contracting target lock-on crosshair sweep.',
      sfxCue: 'sfx_bait',
      playback: { kind: 'pattern', pattern: 'bait', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-020',
      name: 'QH: Sonic Shock (Covert)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Cast + Loop',
      target: '80x22',
      trigger: 'Sonic Shock Quick Hack played (aligned CP-MDS)',
      glyphs: '> [ * ] < /',
      palette: ['#FFAA00', '#00F0FF'],
      file: 'src/anim_patterns.js',
      priority: 'Med',
      notes: 'Inward corner-bracket compression isolating enemy comms.',
      sfxCue: 'sfx_sonic_shock',
      playback: { kind: 'pattern', pattern: 'sonic_shock', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-021',
      name: 'QH: Memory Wipe (Covert)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Turn Burst',
      target: '80x22',
      trigger: 'Memory Wipe Quick Hack played (aligned CP-MDS)',
      glyphs: '@ ~ ░ )',
      palette: ['#B829FF', '#94A3B8'],
      file: 'src/anim_patterns.js',
      priority: 'Med',
      notes: 'Inward violet soundwave collapse with blank-space memory erasure behind ring.',
      sfxCue: 'sfx_memory_wipe',
      playback: { kind: 'pattern', pattern: 'memory_wipe', durationMs: 1100, cryptic: true }
    },
    {
      id: 'ANM-022',
      name: 'QH: Request Backup (Covert)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Turn Burst',
      target: '80x22',
      trigger: 'Request Backup Quick Hack played (aligned CP-MDS)',
      glyphs: '= | ) ~ *',
      palette: ['#00F0FF', '#FFFFFF'],
      file: 'src/anim_patterns.js',
      priority: 'Med',
      notes: 'Top-to-bottom pulsing cyan/white radio scanline wipe.',
      sfxCue: 'sfx_request_backup',
      playback: { kind: 'pattern', pattern: 'request_backup', durationMs: 1050, cryptic: true }
    },
    {
      id: 'ANM-023',
      name: 'QH: Detonate Grenade (Ultimate)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Detonate Grenade Ultimate played (aligned CP-MDS)',
      glyphs: '! # * +',
      palette: ['#FCEE0A', '#FF6A00', '#FF1E00'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Blinking explosive timer core followed by fiery radial shrapnel burst.',
      sfxCue: 'sfx_detonate_grenade',
      playback: { kind: 'pattern', pattern: 'detonate', durationMs: 1150, cryptic: false }
    },
    {
      id: 'ANM-024',
      name: 'QH: Cyberpsychosis (Ultimate)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Turn Burst',
      target: '80x22',
      trigger: 'Cyberpsychosis Ultimate played',
      glyphs: '░ ▒ ▓ § Ø ҂ ╳ ╬ ⌘ ¿',
      palette: ['#FFFFFF', '#FF0055', '#FCEE0A'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Full-sprite frenzied cryptic corruption cycling white, crimson, and yellow.',
      sfxCue: 'sfx_cyberpsychosis',
      playback: { kind: 'pattern', pattern: 'cyberpsychosis', durationMs: 1150, cryptic: true }
    },
    {
      id: 'ANM-025',
      name: 'QH: Suicide (Ultimate)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Turn Burst',
      target: '80x22',
      trigger: 'Suicide Ultimate played',
      glyphs: 'X * ! ░',
      palette: ['#DC143C', '#FFFFFF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'High-contrast crimson and stark white upper crosshair lock-on snap.',
      sfxCue: 'sfx_suicide',
      playback: { kind: 'pattern', pattern: 'suicide', durationMs: 1150, cryptic: true }
    },
    {
      id: 'ANM-026',
      name: 'QH: System Collapse (Ultimate)',
      category: 'Quick Hacks',
      status: 'Implemented',
      mode: 'Turn Burst',
      target: '80x22',
      trigger: 'System Collapse Ultimate played',
      glyphs: 'X # ! ▒',
      palette: ['#DC143C', '#FFFFFF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Center-mass crimson/white shutdown crosshair + static collapse.',
      sfxCue: 'sfx_system_collapse',
      playback: { kind: 'pattern', pattern: 'system_collapse', durationMs: 1150, cryptic: true }
    },

    // --- SECTION 3: COMBAT CALLOUTS, HUD INTROS & SCREEN FX (ANM-027..ANM-045) ---
    {
      id: 'ANM-027',
      name: 'Weapon Hit / Slash Callout + Shake',
      category: 'Combat VFX',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Standard weapon card hit on enemy',
      glyphs: '[===>] >> HIT!',
      palette: ['#FCEE0A'],
      file: 'data/vfx_registry.js',
      priority: 'High',
      notes: 'Yellow hit callout burst + enemy container shake.',
      sfxCue: 'sfx_pistol_shot',
      playback: { kind: 'callout', vfxKey: 'slash', shake: true, durationMs: 650 }
    },
    {
      id: 'ANM-028',
      name: 'Armor Gain & HP Gain Callouts',
      category: 'Combat VFX',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '22x16',
      trigger: 'Clothing block, armor plating, or healing gained',
      glyphs: '[+ARMOR] / [+HP]',
      palette: ['#B829FF', '#00FF9D'],
      file: 'data/vfx_registry.js',
      priority: 'High',
      notes: 'Violet [+ARMOR] SHIELD UP and neon green [+HP] VITALS UP callouts.',
      sfxCue: 'sfx_block_up',
      playback: { kind: 'callout', vfxKey: 'armorGain', shake: false, durationMs: 700 }
    },
    {
      id: 'ANM-029',
      name: 'Critical Hit (2x) Flash & Callout',
      category: 'Combat VFX',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Critical strike landed',
      glyphs: '[*X*] CRIT!! >> 2X',
      palette: ['#00F0FF', '#FFFFFF'],
      file: 'data/vfx_registry.js',
      priority: 'High',
      notes: 'Cyan weakpoint breached callout + white crit flash + heavy shake.',
      sfxCue: 'sfx_crit_hit',
      playback: { kind: 'callout', vfxKey: 'crit', shake: true, critFlash: true, durationMs: 750 }
    },
    {
      id: 'ANM-030',
      name: 'Double-Tap / Burst Fire Callout',
      category: 'Combat VFX',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Multi-hit SMG / Burst weapon card',
      glyphs: '[===>] >> BURST!',
      palette: ['#FFAA00'],
      file: 'data/vfx_registry.js',
      priority: 'Med',
      notes: 'Amber double-tap burst callout paired with sequential bullet overlays.',
      sfxCue: 'sfx_smg_burst',
      playback: { kind: 'callout', vfxKey: 'burst', shake: true, durationMs: 650 }
    },
    {
      id: 'ANM-031',
      name: 'Player V Damaged Hit Flash',
      category: 'Combat VFX',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '22x16',
      trigger: 'Enemy attack damages Runner V',
      glyphs: '!! HIT !! [░▒▓]',
      palette: ['#FF0055'],
      file: 'data/vfx_registry.js',
      priority: 'High',
      notes: 'Crimson hit warning over V Avatar box + shake.',
      sfxCue: 'sfx_hit_v',
      playback: { kind: 'callout', vfxKey: 'hitV', shake: true, durationMs: 650 }
    },
    {
      id: 'ANM-032',
      name: 'HUD Status 3-Frame Intro Badges',
      category: 'HUD & Telemetry',
      status: 'Implemented',
      mode: '3-Frame Intro',
      target: 'HUD',
      trigger: 'First ~900ms after any status effect is applied',
      glyphs: '[🔥..] -> [🔥🔥.] -> [BURN]',
      palette: ['#FF6A00', '#00F0FF', '#FF0055', '#39FF14'],
      file: 'data/status_effects.js',
      priority: 'High',
      notes: 'Cycles 3 compact ASCII intro frames before settling on [STATUS] badge.',
      sfxCue: 'sfx_ui_tick',
      playback: { kind: 'hud_frames', durationMs: 1200 }
    },
    {
      id: 'ANM-033',
      name: 'Daemon Upload Typing Telemetry',
      category: 'HUD & Telemetry',
      status: 'Implemented',
      mode: 'Typewriter',
      target: 'HUD',
      trigger: 'Any Quick Hack cast into telemetry log',
      glyphs: '> UPLOAD // SHORT_CIRCUIT.EXE...',
      palette: ['#00F0FF', '#00FF9D'],
      file: 'src/render.js',
      priority: 'Med',
      notes: '30ms character-by-character typing stream synced with 8-bit ui_tick SFX.',
      sfxCue: 'sfx_ui_tick',
      playback: { kind: 'callout', vfxKey: 'hack', shake: false, durationMs: 850 }
    },
    {
      id: 'ANM-034',
      name: 'Defeated Enemy Scrolling Glitch Name',
      category: 'HUD & Telemetry',
      status: 'Implemented',
      mode: 'Continuous',
      target: 'HUD',
      trigger: 'Enemy HP reaches 0 in multi-enemy encounter',
      glyphs: 'Ø ╳ ╬ ░ ▒ ▓',
      palette: ['#FF0055', '#8492AE'],
      file: 'src/sprite_fx.js',
      priority: 'Med',
      notes: 'Scrolling cryptic replacement sweep across defeated enemy row name.',
      sfxCue: 'sfx_relic_glitch',
      playback: { kind: 'dead', durationMs: 1500 }
    },
    {
      id: 'ANM-035',
      name: 'Defeated Enemy Sprite Dead Glitch',
      category: 'Banners & Headers',
      status: 'Implemented',
      mode: 'Continuous',
      target: '80x22',
      trigger: 'Targeted enemy HP === 0 or Flatline Defeat banner',
      glyphs: '░ ▒ ▓ § Ø ╳',
      palette: ['#FF0055'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Alternating row horizontal offset jitter + heavy crimson cryptic corruption.',
      sfxCue: 'sfx_flatline',
      playback: { kind: 'dead', durationMs: 1600 }
    },
    {
      id: 'ANM-036',
      name: 'Flatline Red Tint + ECG Pulse',
      category: 'Banners & Headers',
      status: 'Implemented',
      mode: 'Continuous',
      target: '80x12',
      trigger: 'Player HP reaches 0 (FLATLINE screen)',
      glyphs: '──/\── ──────',
      palette: ['#FF0055', '#FF4D79'],
      file: 'src/render.js',
      priority: 'High',
      notes: 'Red-tinted header strobe, dead glitch banner, and scrolling flatline ECG line.',
      sfxCue: 'sfx_flatline',
      playback: { kind: 'flatline', durationMs: 1600 }
    },
    {
      id: 'ANM-037',
      name: 'Belt Activity Spinner ([|][/][-][\\])',
      category: 'HUD & Telemetry',
      status: 'Implemented',
      mode: 'Continuous',
      target: 'HUD',
      trigger: 'Active game loop (180ms step)',
      glyphs: '[|] [/] [-] [\\]',
      palette: ['#00F0FF'],
      file: 'src/render.js',
      priority: 'Low',
      notes: 'Classic ASCII terminal spinner in the Consumable Belt box header.',
      sfxCue: '',
      playback: { kind: 'hud_frames', customFrames: ['[|]', '[/]', '[-]', '[\\]'], durationMs: 800 }
    },
    {
      id: 'ANM-038',
      name: 'Header Glitch Tear (Top/District/Victory/Defeat)',
      category: 'Banners & Headers',
      status: 'Implemented',
      mode: 'Periodic + Manual',
      target: '80x12',
      trigger: 'Random 4.8-9.3s interval or manual GLITCH button',
      glyphs: '░ ▒ ▓ § Ø',
      palette: ['#00F0FF', '#FF0055'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Horizontal slice offset + cyan/magenta chromatic edge tear across all 80x12 headers.',
      sfxCue: 'sfx_relic_glitch',
      playback: { kind: 'header_tear', durationMs: 550 }
    },
    {
      id: 'ANM-039',
      name: 'Grunge Weathering (Static on Spawn)',
      category: 'Weathering & Shaders',
      status: 'Implemented',
      mode: 'Static Only',
      target: '80x22',
      trigger: 'Rolled per-unit on spawn / HP damage threshold',
      glyphs: '(Cell Color Shader)',
      palette: ['#2A261E', '#4A443A'],
      file: 'src/cell_shaders.js',
      priority: 'High',
      notes: 'FBM dirt patches & micro-grain; strictly static per unit seed (CP-MDS M79).',
      sfxCue: '',
      playback: { kind: 'shader', shaderMode: 'grunge', intensity: 0.72, animated: false, durationMs: 1200 }
    },
    {
      id: 'ANM-040',
      name: 'Scratched Wear Weathering',
      category: 'Weathering & Shaders',
      status: 'Implemented',
      mode: 'Static / Anim',
      target: '80x22',
      trigger: 'Progressive HP damage (<75% / <50% / <25%)',
      glyphs: '(Cell Color Shader)',
      palette: ['#E4EBF2', '#1C222D'],
      file: 'src/cell_shaders.js',
      priority: 'High',
      notes: 'Diagonal bright metallic battle scrapes and dark paint gouges.',
      sfxCue: '',
      playback: { kind: 'shader', shaderMode: 'wear', intensity: 0.72, animated: false, durationMs: 1200 }
    },
    {
      id: 'ANM-041',
      name: 'Rust & Corrosion Weathering',
      category: 'Weathering & Shaders',
      status: 'Implemented',
      mode: 'Static / Anim (<25% HP)',
      target: '80x22',
      trigger: 'HP damage roll or Cyberware Malfunction',
      glyphs: '(Cell Color Shader)',
      palette: ['#8B3A1A', '#B84E14', '#5E200E', '#A86E30'],
      file: 'src/cell_shaders.js',
      priority: 'High',
      notes: 'Oxidized iron & orange corrosion clusters; animates slow drift below 25% HP.',
      sfxCue: '',
      playback: { kind: 'shader', shaderMode: 'rust', intensity: 0.75, animated: true, durationMs: 1400 }
    },
    {
      id: 'ANM-042',
      name: 'Digital Camo Shader (Militech)',
      category: 'Weathering & Shaders',
      status: 'Implemented',
      mode: 'Static / Anim',
      target: '80x22',
      trigger: 'Militech tactical cloak / Title dossier / FX Lab',
      glyphs: '(Cell Color Shader)',
      palette: ['#2A3426', '#4A563E', '#747056', '#1C2226'],
      file: 'src/cell_shaders.js',
      priority: 'Med',
      notes: 'Blocky multi-scale tactical olive/khaki digital camo overlay.',
      sfxCue: '',
      playback: { kind: 'shader', shaderMode: 'digicamo', intensity: 0.72, animated: true, durationMs: 1400 }
    },
    {
      id: 'ANM-043',
      name: 'Urban Camo Shader (Night City)',
      category: 'Weathering & Shaders',
      status: 'Implemented',
      mode: 'Static / Anim',
      target: '80x22',
      trigger: 'Stealth / Street Kid dossier / FX Lab',
      glyphs: '(Cell Color Shader)',
      palette: ['#181D28', '#3A4454', '#6C7684', '#A4AEBA'],
      file: 'src/cell_shaders.js',
      priority: 'Med',
      notes: 'Angular concrete/slate Night City urban splinter camouflage.',
      sfxCue: '',
      playback: { kind: 'shader', shaderMode: 'urbancamo', intensity: 0.72, animated: true, durationMs: 1400 }
    },
    {
      id: 'ANM-044',
      name: 'Intermittent Active Status Loop (4-7s)',
      category: 'Status Effects',
      status: 'Implemented',
      mode: 'Loop (4-7s)',
      target: '80x22',
      trigger: 'All looping statuses stack independently every 4-7s',
      glyphs: '(Stacked Multi-Status)',
      palette: ['#FF6A00', '#00F0FF', '#FF0055'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Prevents visual clutter: each active status fires a 0.55-1.0s pulse every 4-7s.',
      sfxCue: '',
      playback: { kind: 'stack', patterns: ['burn', 'shock', 'bleed'], durationMs: 1100 }
    },
    {
      id: 'ANM-045',
      name: 'Shock 35% Quality-Scaled Chain Arc',
      category: 'Combat VFX',
      status: 'Implemented',
      mode: 'Sequential Multi-Hop',
      target: '80x22',
      trigger: 'Shock attack arcs to adjacent living enemies',
      glyphs: '⚡ / \\ [SHOCK ARC]',
      palette: ['#00F0FF', '#FFFFFF', '#FCEE0A'],
      file: 'src/engine.js',
      priority: 'High',
      notes: '3-6 sequential shock sprite flashes + pitch-stepped 8-bit zap SFX per hop.',
      sfxCue: 'sfx_shock_arc',
      playback: { kind: 'overlay', category: 'shock', durationMs: 900 }
    },

    // --- SECTION 4: VICTORY, BELT, MISSING & POTENTIAL SPECS (ANM-046..ANM-068) ---
    {
      id: 'ANM-046',
      name: 'Victory Banner Sparkle Sweep',
      category: 'Banners & Headers',
      status: 'Implemented',
      mode: 'Sweep + Shimmer',
      target: '80x12',
      trigger: 'VICTORY_SCREEN mount on victory01 banner',
      glyphs: '* + ✦ ° ·',
      palette: ['#00FF9D', '#FCEE0A', '#00F0FF', '#FFFFFF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: '1.1s bottom-to-top celebratory sparkle wave followed by ongoing twinkle.',
      sfxCue: 'sfx_victory',
      playback: { kind: 'victory', durationMs: 1400 }
    },
    {
      id: 'ANM-047',
      name: 'Armor Shatter Burst',
      category: 'Combat VFX',
      status: 'Prototype',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Enemy or V Armor drops from >0 to 0',
      glyphs: '╳ / \\ # ▓ *',
      palette: ['#FFFFFF', '#00F0FF', '#38BDF8', '#FCEE0A'],
      file: 'data/custom_anims.json',
      priority: 'High',
      notes: 'Prototype wired via AnimPlayer (data/custom_anims.json) — refine in Creator!',
      sfxCue: 'sfx_armor_shatter',
      playback: { kind: 'custom', customId: 'anm047_armor_shatter', durationMs: 720 }
    },
    {
      id: 'ANM-048',
      name: 'Enemy Attack Windup / Lunge Telegraph',
      category: 'Combat VFX',
      status: 'Missing',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Immediately before enemy executes attack intent',
      glyphs: '> >> ! ▓',
      palette: ['#FF0055', '#FCEE0A'],
      file: '(Build in Creator)',
      priority: 'Med',
      notes: 'Brief 350ms forward flash/charge telegraph before enemy damage lands.',
      sfxCue: 'sfx_enemy_buff',
      playback: { kind: 'unbuilt', suggestedMotion: 'sweep_right', durationMs: 550 }
    },
    {
      id: 'ANM-049',
      name: 'Belt Item Activation FX (Heal / Boost / RAM)',
      category: 'Belt & Enemy AI',
      status: 'Implemented',
      mode: 'One-Shot',
      target: '22x16',
      trigger: 'Player taps consumable slot on non-deck Belt',
      glyphs: '+ * ✦ / ▲ ! / 0 1 ⚡',
      palette: ['#00FF9D', '#FCEE0A', '#00F0FF'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Rising bio-heal, overdrive boost, or neural RAM surge across V Emblem.',
      sfxCue: 'sfx_item_heal',
      playback: { kind: 'pattern', pattern: 'item_heal', durationMs: 850, cryptic: false }
    },
    {
      id: 'ANM-050',
      name: 'Tarot Card Flip Reveal (Misty)',
      category: 'Progression & Hubs',
      status: 'Missing',
      mode: 'Keyframe',
      target: '22x16',
      trigger: 'Misty Esoterica Tarot draw / Elite-Boss Arcana reward',
      glyphs: '╔ ═ ╗ ║ ✦ ░',
      palette: ['#FCEE0A', '#B829FF', '#00F0FF'],
      file: '(Build in Creator)',
      priority: 'Med',
      notes: '5-frame horizontal squash-flip reveal of Major Arcana card.',
      sfxCue: 'sfx_victory',
      playback: { kind: 'unbuilt', suggestedMotion: 'sweep_right', durationMs: 750 }
    },
    {
      id: 'ANM-051',
      name: 'Ripperdoc Chrome Install Scan',
      category: 'Progression & Hubs',
      status: 'Prototype',
      mode: 'Keyframe',
      target: '22x16',
      trigger: 'Viktor Clinic Cyberware installation',
      glyphs: '╔ ═ ╗ > SYNC.. [CHROME OK]',
      palette: ['#00F0FF', '#00FF9D', '#FCEE0A', '#FFFFFF'],
      file: 'data/custom_anims.json',
      priority: 'Med',
      notes: 'Mode B 6-frame keyframe flipbook prototype in data/custom_anims.json.',
      sfxCue: 'sfx_ping',
      playback: { kind: 'custom', customId: 'anm051_ripperdoc_scan_kf', durationMs: 780 }
    },
    {
      id: 'ANM-052',
      name: 'District Transition Scanline Wipe',
      category: 'Progression & Hubs',
      status: 'Missing',
      mode: 'One-Shot',
      target: '80x12',
      trigger: 'Entering Watson / Japantown / new Act district',
      glyphs: '█ ▓ ▒ ░ ─',
      palette: ['#00F0FF', '#FCEE0A'],
      file: '(Build in Creator)',
      priority: 'Low',
      notes: 'Horizontal neon scan wipe swapping the 80x12 District header.',
      sfxCue: 'sfx_ui_select',
      playback: { kind: 'unbuilt', suggestedMotion: 'sweep_right', durationMs: 650 }
    },
    {
      id: 'ANM-053',
      name: 'Defeat Banner Bloody Drip',
      category: 'Banners & Headers',
      status: 'Prototype',
      mode: 'Continuous',
      target: '80x12',
      trigger: 'FLATLINE screen defeat_bloody header',
      glyphs: '█ ▓ ▒ | v .',
      palette: ['#FF0055', '#CC0022', '#7A0019'],
      file: 'data/custom_anims.json',
      priority: 'Med',
      notes: 'Slow cascading crimson blood drips + subtle glitch tear (custom_anims.json).',
      sfxCue: 'sfx_bleed_dot',
      playback: { kind: 'custom', customId: 'anm053_defeat_bloody_drip', durationMs: 2200 }
    },
    {
      id: 'ANM-054',
      name: 'Turn-End Quick Hack Hold Shimmer',
      category: 'Quick Hacks',
      status: 'Missing',
      mode: 'Loop',
      target: '80x22',
      trigger: 'Sustained Turn-duration Quick Hacks (Bait/Memory Wipe/Ultimates)',
      glyphs: '░ ▒ : ·',
      palette: ['#00F0FF', '#B829FF'],
      file: '(Build in Creator)',
      priority: 'Low',
      notes: 'Low-density perimeter shimmer signaling active end-of-turn hack lock.',
      sfxCue: '',
      playback: { kind: 'unbuilt', suggestedMotion: 'perimeter', durationMs: 1100 }
    },
    {
      id: 'ANM-055',
      name: 'Sandevistan Time-Dilation Afterimage',
      category: 'Combat VFX',
      status: 'Potential',
      mode: 'One-Shot',
      target: '22x16',
      trigger: 'Sandevistan OS activation / extra action',
      glyphs: '░ ▒ ▓ ▀ ▄',
      palette: ['#FCEE0A', '#00FF9D', '#00F0FF'],
      file: '(Potential)',
      priority: 'Low',
      notes: 'Chromatic horizontal ghost trails on V Avatar during Sandevistan burst.',
      sfxCue: 'sfx_item_boost',
      playback: { kind: 'unbuilt', suggestedMotion: 'glitch_tear', durationMs: 800 }
    },
    {
      id: 'ANM-056',
      name: 'Relic Biochip Critical Overload',
      category: 'Banners & Headers',
      status: 'Potential',
      mode: 'One-Shot',
      target: '80x12',
      trigger: 'V drops below 20% HP',
      glyphs: 'Ø ╳ ▓ ▒ !',
      palette: ['#00F0FF', '#FF0055', '#FFFFFF'],
      file: '(Potential)',
      priority: 'Med',
      notes: 'Aggressive cyan/magenta double-tear across headers when V is critical.',
      sfxCue: 'sfx_relic_glitch',
      playback: { kind: 'header_tear', durationMs: 600 }
    },
    {
      id: 'ANM-057',
      name: 'Progressive HP Damage Weathering',
      category: 'Weathering & Shaders',
      status: 'Implemented',
      mode: 'Dynamic Threshold',
      target: '80x22',
      trigger: 'Unit HP crosses <75% (0.38), <50% (0.60), <25% (0.82)',
      glyphs: '(Rolled Grunge/Wear/Rust)',
      palette: ['#B84E14', '#E4EBF2', '#2A261E'],
      file: 'src/render.js',
      priority: 'High',
      notes: 'Auto-scales rolled per-unit weathering shader intensity as HP drops.',
      sfxCue: '',
      playback: { kind: 'shader', shaderMode: 'wear', intensity: 0.82, animated: false, durationMs: 1200 }
    },
    {
      id: 'ANM-058',
      name: 'Neon Rain / Watson Backdrop Drift',
      category: 'Progression & Hubs',
      status: 'Potential',
      mode: 'Continuous',
      target: '80x14',
      trigger: 'Hub / District ambient mood pass',
      glyphs: '| / · `',
      palette: ['#00F0FF', '#005F73', '#FF0055'],
      file: '(Potential)',
      priority: 'Low',
      notes: 'Subtle diagonal raindrop streaks across Hub location headers.',
      sfxCue: '',
      playback: { kind: 'unbuilt', suggestedMotion: 'drip', durationMs: 1800 }
    },
    {
      id: 'ANM-059',
      name: 'Boss Phase-2 Overdrive Aura',
      category: 'Combat VFX',
      status: 'Prototype',
      mode: 'Loop',
      target: '80x22',
      trigger: 'Boss drops below 50% HP / Phase 2 enrage',
      glyphs: '▓ ▒ ✦ ^ ! ⚡',
      palette: ['#FF0055', '#FCEE0A', '#FF6A00'],
      file: 'data/custom_anims.json',
      priority: 'Med',
      notes: 'Perimeter overdrive surge + chrome voltage arcs (custom_anims.json).',
      sfxCue: 'sfx_enemy_buff',
      playback: { kind: 'custom', customId: 'anm059_boss_phase2_aura', durationMs: 950 }
    },
    {
      id: 'ANM-060',
      name: 'Hex Matrix Breach Cascade',
      category: 'Quick Hacks',
      status: 'Prototype',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Breach Shard / Netrunner daemon cascade',
      glyphs: '0 1 4 9 A E F ═ ─',
      palette: ['#FFFFFF', '#00FF9D', '#00F0FF'],
      file: 'data/custom_anims.json',
      priority: 'Med',
      notes: 'Waterfall hex code cascade + horizontal daemon upload scanbar.',
      sfxCue: 'sfx_ui_tick',
      playback: { kind: 'custom', customId: 'anm060_hex_matrix_cascade', durationMs: 1150 }
    },
    {
      id: 'ANM-061',
      name: 'Optical Camo Cloak Shimmer',
      category: 'Weathering & Shaders',
      status: 'Potential',
      mode: 'Loop',
      target: '22x16',
      trigger: 'Optical Camo Cloak played (evasion active)',
      glyphs: '░ · ▒',
      palette: ['#00F0FF', '#94A3B8'],
      file: '(Potential)',
      priority: 'Low',
      notes: 'Translucent refraction wave making V Emblem flicker half-invisible.',
      sfxCue: 'sfx_block_up',
      playback: { kind: 'shader', shaderMode: 'urbancamo', intensity: 0.65, animated: true, durationMs: 1200 }
    },
    {
      id: 'ANM-062',
      name: 'Credit / Eurodollar Payout Spark',
      category: 'Progression & Hubs',
      status: 'Potential',
      mode: 'One-Shot',
      target: '80x12',
      trigger: 'Militech Credchip / Gig E$ payout',
      glyphs: 'E $ + * ✦',
      palette: ['#FCEE0A', '#00FF9D'],
      file: '(Potential)',
      priority: 'Low',
      notes: 'Rising gold eurodollar glints on payout.',
      sfxCue: 'sfx_victory',
      playback: { kind: 'unbuilt', suggestedMotion: 'sweep_up', durationMs: 800 }
    },
    {
      id: 'ANM-063',
      name: 'Blackwall AI Corruption Wave',
      category: 'Quick Hacks',
      status: 'Potential',
      mode: 'One-Shot',
      target: '80x22',
      trigger: 'Act 3 / Iconic Blackwall quickhack',
      glyphs: '█ ▓ ╳ Ø ╬',
      palette: ['#FF0022', '#8A0018', '#090A0F'],
      file: '(Potential)',
      priority: 'Low',
      notes: 'Crimson-and-void digital tear consuming sprite from edges inward.',
      sfxCue: 'sfx_system_collapse',
      playback: { kind: 'unbuilt', suggestedMotion: 'radial_in', durationMs: 1100 }
    },
    {
      id: 'ANM-064',
      name: 'Action Sprite Overlay (22x16 Rot/Mirror)',
      category: 'Action Overlays',
      status: 'Implemented',
      mode: 'One-Shot (0.5s)',
      target: '22x16',
      trigger: 'Card press / enemy hit (Bullet, Blood, Impact, Shock, Explode)',
      glyphs: '(14 Half-Block .JSON Sprites)',
      palette: ['#FF0055', '#FCEE0A', '#00F0FF'],
      file: 'src/action_overlays.js',
      priority: 'High',
      notes: '0/90/180/270° rotation, H/V mirror, random placement & weathering; Shock fires 3-6 seq.',
      sfxCue: 'sfx_pistol_shot',
      playback: { kind: 'overlay', category: 'impact', durationMs: 550 }
    },
    {
      id: 'ANM-065',
      name: 'Full-Sprite Comic Impact (80x22)',
      category: 'Action Overlays',
      status: 'Implemented',
      mode: 'One-Shot (0.5s)',
      target: '80x22',
      trigger: 'Crits / Heavy Explosives / Special attacks',
      glyphs: '(comics_yellow_dynamic01/02)',
      palette: ['#FCEE0A', '#FF0055', '#FFFFFF'],
      file: 'src/action_overlays.js',
      priority: 'High',
      notes: 'Full 80x22 yellow comic starburst & dynamic border overlay (H/V mirrorable).',
      sfxCue: 'sfx_crit_hit',
      playback: { kind: 'overlay', category: 'special', variantIndex: 0, durationMs: 550 }
    },
    {
      id: 'ANM-066',
      name: 'Title Screen Bayer 4x4 Boot Dissolve',
      category: 'Banners & Headers',
      status: 'Implemented',
      mode: 'One-Shot (Boot)',
      target: '80x12',
      trigger: 'Title Screen BIOS boot sequence',
      glyphs: '(Bayer 4x4 Ordered Reveal)',
      palette: ['#00F0FF', '#FCEE0A'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Ordered Bayer 4x4 pixel-reveal dissolving headers & lifepath dossier in.',
      sfxCue: 'sfx_ui_tick',
      playback: { kind: 'boot_dissolve', durationMs: 1300 }
    },
    {
      id: 'ANM-067',
      name: 'Battle-Start Faction Logo -> Portrait Flash',
      category: 'Banners & Headers',
      status: 'Implemented',
      mode: 'One-Shot (0.5-0.8s)',
      target: '80x22',
      trigger: 'First 500-800ms of every combat encounter',
      glyphs: '(Faction Logo -> Unit Portrait)',
      palette: ['#FCEE0A', '#00F0FF', '#FF0055'],
      file: 'src/render.js',
      priority: 'High',
      notes: 'Flashes faction crest for 0.5-0.8s before cutting to named/faction unit portrait.',
      sfxCue: 'sfx_ui_select',
      playback: { kind: 'logo_flash', durationMs: 750 }
    },
    {
      id: 'ANM-068',
      name: 'Enemy AI Action Telegraphs (Armor/Heal/Buff/Daemon)',
      category: 'Belt & Enemy AI',
      status: 'Implemented',
      mode: 'One-Shot (0.9s)',
      target: '80x22',
      trigger: 'Enemy executes non-attack weighted intent',
      glyphs: '[#═] / +~* / ▲^! / >░▒×',
      palette: ['#38BDF8', '#00FF9D', '#FFAA00', '#FF0055'],
      file: 'src/anim_patterns.js',
      priority: 'High',
      notes: 'Covers enemy_armor, enemy_heal, enemy_buff, and enemy_daemon sprite cues.',
      sfxCue: 'sfx_enemy_armor_up',
      playback: { kind: 'pattern', pattern: 'enemy_armor', durationMs: 900, cryptic: false }
    }
  ];

  // Runtime catalog state (starts as clone of BASE_ITEMS; updated by CSV import & AnimPlayer)
  let catalogItems = BASE_ITEMS.map(item => JSON.parse(JSON.stringify(item)));
  let csvSourceInfo = { loaded: false, filename: '', importedAt: null, rowCount: 0 };

  // --------------------------------------------------------------------------
  // CUSTOM ANIMATION MERGE (Syncs window.AnimPlayer -> Gallery)
  // --------------------------------------------------------------------------
  function getAllItems() {
    const out = catalogItems.map(item => Object.assign({}, item));
    const byId = new Map(out.map(i => [String(i.id || '').toUpperCase(), i]));

    if (window.AnimPlayer && typeof window.AnimPlayer.list === 'function') {
      const customs = window.AnimPlayer.list();
      for (let i = 0; i < customs.length; i++) {
        const anim = customs[i];
        const codeKey = String(anim.anmCode || '').toUpperCase();
        const existing = codeKey && byId.get(codeKey);
        if (existing) {
          existing.status = existing.status === 'Implemented' ? 'Implemented' : (anim.status || 'Prototype');
          existing.playback = { kind: 'custom', customId: anim.id, durationMs: anim.durationMs || 900 };
          existing.customAnimId = anim.id;
          existing.file = existing.file && existing.file !== '(Build in Creator)' && existing.file !== '(Potential)'
            ? existing.file
            : 'data/custom_anims.json';
        } else {
          const entry = {
            id: anim.anmCode || ('ANM-' + String(out.length + 1).padStart(3, '0')),
            name: anim.name || anim.id,
            category: anim.category || 'Custom',
            status: anim.status || 'Custom',
            mode: anim.type === 'keyframe' ? 'Keyframe' : (anim.mode === 'loop' ? 'Loop (4-7s)' : (anim.mode === 'continuous' ? 'Continuous' : 'One-Shot')),
            target: anim.target || '80x22',
            trigger: anim.notes || 'Created in Studio Animation Creator',
            glyphs: anim.type === 'keyframe'
              ? ('(' + (anim.frames ? anim.frames.length : 0) + ' Keyframes)')
              : ((anim.layers || []).map(l => l.glyphs).filter(Boolean).join(' ') || '(Shader / Tint)'),
            palette: (anim.layers && anim.layers[0] && anim.layers[0].colors) ? anim.layers[0].colors.slice() : ['#00F0FF', '#FCEE0A', '#FF0055'],
            file: 'data/custom_anims.json',
            priority: 'Custom',
            notes: anim.notes || '',
            sfxCue: anim.sfxCue || '',
            customAnimId: anim.id,
            playback: { kind: 'custom', customId: anim.id, durationMs: anim.durationMs || 900 }
          };
          out.push(entry);
          if (codeKey) byId.set(codeKey, entry);
        }
      }
    }
    return out;
  }

  function getById(anmId) {
    const key = String(anmId || '').toUpperCase();
    return getAllItems().find(i => String(i.id || '').toUpperCase() === key) || null;
  }

  function getNextCustomAnmCode() {
    const items = getAllItems();
    let maxNum = 68;
    for (let i = 0; i < items.length; i++) {
      const m = /^ANM-(\d+)$/i.exec(String(items[i].id || ''));
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    return 'ANM-' + String(maxNum + 1).padStart(3, '0');
  }

  // --------------------------------------------------------------------------
  // FILTERING & KPI DASHBOARD STATS
  // --------------------------------------------------------------------------
  function getCategories(items) {
    const set = new Set();
    (items || getAllItems()).forEach(i => { if (i.category) set.add(i.category); });
    return Array.from(set);
  }

  function getStats(items) {
    const list = items || getAllItems();
    const counts = {
      total: list.length,
      implemented: 0,
      requested: 0,
      prototype: 0,
      missing: 0,
      potential: 0,
      custom: 0
    };
    for (let i = 0; i < list.length; i++) {
      const s = String(list[i].status || '').toLowerCase();
      if (s.includes('impl') || s === 'done' || s === 'live') counts.implemented++;
      else if (s.includes('req') || s.includes('tun')) counts.requested++;
      else if (s.includes('proto')) counts.prototype++;
      else if (s.includes('miss')) counts.missing++;
      else if (s.includes('pot')) counts.potential++;
      else counts.custom++;
    }
    return counts;
  }

  function filterItems(opts) {
    const o = opts || {};
    const q = String(o.search || '').trim().toLowerCase();
    const statusF = o.status && o.status !== 'ALL' ? String(o.status).toLowerCase() : '';
    const catF = o.category && o.category !== 'ALL' ? String(o.category).toLowerCase() : '';
    const tgtF = o.target && o.target !== 'ALL' ? String(o.target).toLowerCase() : '';

    return getAllItems().filter(item => {
      if (statusF && !String(item.status || '').toLowerCase().includes(statusF)) return false;
      if (catF && String(item.category || '').toLowerCase() !== catF) return false;
      if (tgtF && String(item.target || '').toLowerCase() !== tgtF) return false;
      if (q) {
        const hay = [item.id, item.name, item.category, item.status, item.target, item.trigger, item.glyphs, item.notes, item.file]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  // --------------------------------------------------------------------------
  // RFC-4180 CSV PARSER FOR CP - MDS `Animations.csv` IMPORT
  // --------------------------------------------------------------------------
  function parseCsvRows(csvText) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const text = String(csvText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some(cell => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    row.push(field.trim());
    if (row.some(cell => cell.length > 0)) rows.push(row);
    return rows;
  }

  function normalizeSheetStatus(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return 'Missing';
    if (s.includes('impl') || s.includes('live') || s === 'done' || s === 'yes') return 'Implemented';
    if (s.includes('req') || s.includes('tun') || s.includes('wip')) return 'Requested';
    if (s.includes('proto')) return 'Prototype';
    if (s.includes('pot') || s.includes('idea') || s.includes('backlog')) return 'Potential';
    if (s.includes('miss') || s === 'no') return 'Missing';
    return raw.trim();
  }

  function normalizeSheetTarget(raw) {
    const s = String(raw || '').toLowerCase();
    if (s.includes('80x12') || s.includes('header') || s.includes('banner')) return '80x12';
    if (s.includes('80x14') || s.includes('hub')) return '80x14';
    if (s.includes('22x16') || s.includes('avatar') || s.includes('v ')) return '22x16';
    if (s.includes('hud') || s.includes('log') || s.includes('badge') || s.includes('belt')) return 'HUD';
    return '80x22';
  }

  function extractHexPalette(raw, fallback) {
    const matches = String(raw || '').match(/#[0-9a-fA-F]{6}/g);
    if (matches && matches.length) return matches.slice(0, 5).map(h => h.toUpperCase());
    return Array.isArray(fallback) && fallback.length ? fallback.slice() : ['#00F0FF', '#FCEE0A', '#FF0055'];
  }

  /**
   * Import an exported `CP - MDS` Animations.csv string.
   * Updates existing ANM-XXX rows in-place (preserving live playback bindings)
   * and appends any brand-new ANM rows added in Google Sheets!
   */
  function importCsvText(csvText, filename) {
    const rows = parseCsvRows(csvText);
    if (!rows.length) return { ok: false, updated: 0, added: 0, error: 'CSV is empty' };

    const byId = new Map(catalogItems.map(item => [String(item.id).toUpperCase(), item]));
    let updated = 0;
    let added = 0;

    for (let r = 0; r < rows.length; r++) {
      const cols = rows[r];
      const idCell = String(cols[0] || '').trim().toUpperCase();
      if (!/^ANM-\d+/i.test(idCell)) continue;

      const name = cols[1] || idCell;
      const category = cols[2] || 'General';
      const status = normalizeSheetStatus(cols[3]);
      const mode = cols[4] || 'One-Shot';
      const target = normalizeSheetTarget(cols[5]);
      const trigger = cols[6] || '';
      const glyphs = cols[7] || '';
      const palette = extractHexPalette(cols[8], null);
      const file = cols[9] || '';
      const priority = cols[10] || 'Med';
      const notes = cols[11] || '';

      const existing = byId.get(idCell);
      if (existing) {
        if (name) existing.name = name;
        if (category) existing.category = category;
        existing.status = status;
        if (mode) existing.mode = mode;
        if (cols[5]) existing.target = target;
        if (trigger) existing.trigger = trigger;
        if (glyphs) existing.glyphs = glyphs;
        if (cols[8] && /#[0-9a-fA-F]{6}/.test(cols[8])) existing.palette = palette;
        if (file) existing.file = file;
        if (priority) existing.priority = priority;
        if (notes) existing.notes = notes;
        updated++;
      } else {
        const newItem = {
          id: idCell,
          name: name,
          category: category,
          status: status,
          mode: mode,
          target: target,
          trigger: trigger,
          glyphs: glyphs || '✦*+°·',
          palette: palette,
          file: file || '(Build in Creator)',
          priority: priority,
          notes: notes,
          sfxCue: '',
          playback: { kind: 'unbuilt', suggestedMotion: 'sweep_up', durationMs: 900 }
        };
        catalogItems.push(newItem);
        byId.set(idCell, newItem);
        added++;
      }
    }

    if (updated === 0 && added === 0) {
      return { ok: false, updated: 0, added: 0, error: 'No ANM-### rows found in CSV' };
    }

    csvSourceInfo = {
      loaded: true,
      filename: filename || 'Animations.csv',
      importedAt: new Date().toLocaleTimeString(),
      rowCount: updated + added
    };
    return { ok: true, updated: updated, added: added, total: catalogItems.length };
  }

  function getCsvSourceInfo() {
    return Object.assign({}, csvSourceInfo);
  }

  // --------------------------------------------------------------------------
  // GALLERY -> CREATOR BLUEPRINT CONVERTER ("Clone / Edit in Creator")
  // --------------------------------------------------------------------------
  function inferMotionFromItem(item) {
    const pb = (item && item.playback) || {};
    if (pb.suggestedMotion) return pb.suggestedMotion;
    const pat = String(pb.pattern || '').toLowerCase();
    if (pat === 'burn' || pat === 'overheat' || pat === 'item_heal' || pat === 'item_boost' || pat === 'item_ram' || pat === 'enemy_heal' || pat === 'enemy_buff') return 'sweep_up';
    if (pat === 'ping' || pat === 'cripple') return 'sweep_right';
    if (pat === 'request_backup' || pat === 'enemy_daemon') return 'sweep_down';
    if (pat === 'bleed') return 'drip';
    if (pat === 'shock' || pat === 'synapse_burnout') return 'bolt';
    if (pat === 'contagion' || pat === 'detonate') return 'radial_out';
    if (pat === 'memory_wipe' || pat === 'sonic_shock' || pat === 'bait') return 'radial_in';
    if (pat === 'malfunction' || pat === 'weapon_glitch') return 'strobe_blocks';
    if (pat === 'enemy_armor') return 'perimeter';
    if (pb.kind === 'header_tear' || pb.kind === 'flatline' || pb.kind === 'dead') return 'glitch_tear';
    if (pb.kind === 'shader') return 'weathering';
    if (pb.kind === 'overlay') return 'overlay_stamp';
    if (pb.kind === 'victory') return 'sweep_up';
    return 'scatter';
  }

  function toCreatorBlueprint(item) {
    if (!item) return null;

    // If this item already has a live AnimPlayer custom definition, clone it directly!
    if (item.playback && item.playback.kind === 'custom' && item.playback.customId && window.AnimPlayer) {
      const live = window.AnimPlayer.get(item.playback.customId);
      if (live) return window.AnimPlayer.cloneAnim(live);
    }

    const motion = inferMotionFromItem(item);
    const cleanGlyphs = String(item.glyphs || '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\s+/g, '')
      .slice(0, 12) || '✦*+°·';

    const slug = String(item.id + '_' + item.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 42);

    const isLoop = String(item.mode || '').toLowerCase().includes('loop');
    const isCont = String(item.mode || '').toLowerCase().includes('cont');

    return {
      id: slug || ('custom_' + Date.now()),
      anmCode: item.id || getNextCustomAnmCode(),
      name: item.name || 'Custom Animation',
      category: item.category || 'Custom',
      status: item.status === 'Implemented' ? 'Requested' : 'Prototype',
      target: item.target === 'HUD' ? '80x22' : (item.target || '80x22'),
      type: 'procedural',
      mode: isCont ? 'continuous' : (isLoop ? 'loop' : 'oneshot'),
      durationMs: (item.playback && item.playback.durationMs) || 950,
      loopMinMs: 4000,
      loopMaxMs: 7000,
      fps: 12,
      sfxCue: item.sfxCue || '',
      screenShake: !!(item.playback && item.playback.shake),
      screenFlash: !!(item.playback && item.playback.critFlash),
      notes: item.notes || item.trigger || '',
      layers: [
        {
          id: 'layer_1',
          name: 'Primary Motion',
          enabled: true,
          motion: motion,
          zone: (item.playback && (item.playback.pattern === 'burn' || item.playback.pattern === 'overheat')) ? 'top_2_3' : 'opaque_only',
          glyphs: cleanGlyphs,
          tintOnly: motion === 'weathering',
          blendBg: false,
          colors: (Array.isArray(item.palette) && item.palette.length) ? item.palette.slice() : ['#00F0FF', '#FCEE0A', '#FF0055'],
          colorMode: 'band_v',
          density: 68,
          thickness: 2,
          fadeIn: 0.08,
          fadeOut: 0.16,
          seed: 42,
          shaderMode: (item.playback && item.playback.shaderMode) || 'rust',
          overlayCategory: (item.playback && item.playback.category) || 'impact'
        }
      ],
      frames: []
    };
  }

  return {
    STATUS_ORDER,
    TARGET_ORDER,
    getAllItems,
    getById,
    getNextCustomAnmCode,
    getCategories,
    getStats,
    filterItems,
    importCsvText,
    getCsvSourceInfo,
    toCreatorBlueprint
  };
})();