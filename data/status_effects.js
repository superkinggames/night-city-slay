// ============================================================================
// NIGHT CITY SLAY // STATUS EFFECTS & 17 QUICK HACK REGISTRY (data/status_effects.js)
// Synced to CP - MDS Status Effects & Attacks (HUD frames, 4-7s loop cadence,
// and corrected Bait / Sonic Shock / Memory Wipe / Request Backup / Detonate
// Grenade animation mappings).
// ============================================================================

window.STATUS_ANIM_CONFIG = {
  activeLoopMinMs: 4000,   // ANM-044: intermittent active status cooldown min (4s)
  activeLoopMaxMs: 7000,   // ANM-044: intermittent active status cooldown max (7s)
  pulseDurMinMs:   550,    // 0.55s - 1.0s active pulse duration
  pulseDurMaxMs:   1000
};

window.STATUS_EFFECTS = {
  BURN: {
    label: "BURN",
    hud: "[BURN]",
    frames: ["[🔥..]", "[🔥🔥.]", "[🔥🔥🔥]"],
    color: "#ff6a00",
    pattern: "burn",
    mode: "loop",
    cryptic: true
  },
  OVERHEAT: {
    label: "OVERHEAT",
    hud: "[OVERHEAT]",
    frames: ["[!..]", "[!!.]", "[!RAM!]"],
    color: "#ff3b00",
    pattern: "overheat",
    mode: "loop",
    cryptic: true
  },
  SHOCK: {
    label: "SHOCK",
    hud: "[SHOCK]",
    frames: ["[ / ]", "[ ⚡ ]", "[⚡⚡]"],
    color: "#00f0ff",
    pattern: "shock",
    mode: "loop",
    cryptic: true
  },
  BLEED: {
    label: "BLEED",
    hud: "[BLEED]",
    frames: ["[/  ]", "[// ]", "[///]"],
    color: "#ff0055",
    pattern: "bleed",
    mode: "loop",
    cryptic: false
  },
  PING: {
    label: "PING",
    hud: "[PING]",
    frames: ["[ (o) ]", "[ ((o)) ]", "[(((o)))]"],
    color: "#00ff9d",
    pattern: "ping",
    mode: "oneshot",
    cryptic: true
  },
  BLIND: {
    label: "BLIND",
    hud: "[BLIND]",
    frames: ["[o_o]", "[-_-]", "[X_X]"],
    color: "#94a3b8",
    pattern: "blind",
    mode: "loop",
    cc: true,
    cryptic: true
  },
  CONTAGION: {
    label: "CONTAGION",
    hud: "[CONTAGION]",
    frames: ["[.*.]", "[☣..]", "[☣☣]"],
    color: "#39ff14",
    pattern: "contagion",
    mode: "loop",
    cryptic: true
  },
  MALFUNCTION: {
    label: "MALFUNCTION",
    hud: "[MALFUNCTION]",
    frames: ["[SYS]", "[E#R]", "[ERR!]"],
    color: "#fcee0a",
    pattern: "malfunction",
    mode: "loop",
    cc: true,
    cryptic: true
  },
  GLITCH: {
    label: "GLITCH",
    hud: "[GLITCH]",
    frames: ["[░..]", "[░▒.]", "[░▒▓]"],
    color: "#b829ff",
    pattern: "cyberpsychosis",
    mode: "loop",
    cryptic: true
  }
};

// All 17 Quick Hack programs — aligned to Status Effects & Attacks!A13:I29
window.QUICK_HACK_FX = {
  "Short Circuit": {
    pattern: "shock", type: "Combat", mode: "loop", status: "SHOCK",
    icon: "[~⚡~]", palette: ["#00f0ff", "#ffffff"]
  },
  "Overheat": {
    pattern: "overheat", type: "Combat", mode: "loop", status: "OVERHEAT",
    icon: "[~🔥~]", palette: ["#dc143c", "#ff6a00", "#ffbf00"]
  },
  "Contagion": {
    pattern: "contagion", type: "Combat", mode: "loop", status: "CONTAGION",
    icon: "[~☣️~]", palette: ["#39ff14", "#a3ff7a"]
  },
  "Synapse Burnout": {
    pattern: "synapse_burnout", type: "Combat", mode: "loop", status: null,
    icon: "[~🧠~]", palette: ["#ffffff", "#e2e8f0"]
  },
  "Reboot Optics": {
    pattern: "blind", type: "Control", mode: "loop", status: "BLIND",
    icon: "[~👁️~]", palette: ["#cbd5e1", "#64748b"]
  },
  "Cripple Movement": {
    pattern: "cripple", type: "Control", mode: "loop", status: null,
    icon: "[~⛓️~]", palette: ["#cbd5e1", "#64748b"]
  },
  "Weapon Glitch": {
    pattern: "weapon_glitch", type: "Control", mode: "loop", status: null,
    icon: "[~🔫×~]", palette: ["#ff0055", "#ff4d79"]
  },
  "Cyberware Malfunction": {
    pattern: "malfunction", type: "Control", mode: "loop", status: "MALFUNCTION",
    icon: "[~⚙️×~]", palette: ["#fcee0a", "#ffffff", "#ff0055"]
  },
  "Ping": {
    pattern: "ping", type: "Covert", mode: "oneshot", status: "PING",
    icon: "[~📡~]", palette: ["#00ff9d", "#b8ffdf"]
  },
  "Bait": {
    pattern: "bait", type: "Covert", mode: "turn", status: null,
    icon: "[~🎯~]", palette: ["#ff00cc", "#ffaa00"]
  },
  "Sonic Shock": {
    pattern: "sonic_shock", type: "Covert", mode: "loop", status: null,
    icon: "[~🔇~]", palette: ["#ffaa00", "#00f0ff"]
  },
  "Memory Wipe": {
    pattern: "memory_wipe", type: "Covert", mode: "turn", status: null,
    icon: "[~🌀~]", palette: ["#b829ff", "#94a3b8"]
  },
  "Request Backup": {
    pattern: "request_backup", type: "Covert", mode: "turn", status: null,
    icon: "[~📻~]", palette: ["#00f0ff", "#ffffff"]
  },
  "Detonate Grenade": {
    pattern: "detonate", type: "Ultimate", mode: "oneshot", status: null,
    icon: "[~💣~]", palette: ["#ff6a00", "#ff1e00", "#fcee0a"]
  },
  "Cyberpsychosis": {
    pattern: "cyberpsychosis", type: "Ultimate", mode: "turn", status: null,
    icon: "[~☠️~]", palette: ["#ffffff", "#ff0055", "#fcee0a"]
  },
  "Suicide": {
    pattern: "suicide", type: "Ultimate", mode: "turn", status: null,
    icon: "[~💀~]", palette: ["#dc143c", "#ffffff"]
  },
  "System Collapse": {
    pattern: "system_collapse", type: "Ultimate", mode: "turn", status: null,
    icon: "[~⏻~]", palette: ["#dc143c", "#ffffff"]
  }
};
