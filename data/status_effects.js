// Night City Slay - Status Effects & 17 Quick Hack Animation Registry (data/status_effects.js)
window.STATUS_EFFECTS = {
  "BURN": {
    "label": "BURN",
    "hud": "[BURN]",
    "frames": [
      "(^^^)",
      "(^*^)",
      "(^~^)"
    ],
    "color": "#ff6a00",
    "pattern": "burn",
    "mode": "loop",
    "cryptic": true
  },
  "OVERHEAT": {
    "label": "OVERHEAT",
    "hud": "[OVERHEAT]",
    "frames": [
      "[!..]",
      "[!!.]",
      "[!RAM!]"
    ],
    "color": "#ff3b00",
    "pattern": "overheat",
    "mode": "loop",
    "cryptic": true
  },
  "SHOCK": {
    "label": "SHOCK",
    "hud": "[SHOCK]",
    "frames": [
      "[ / ]",
      "[ ⚡ ]",
      "[⚡⚡]"
    ],
    "color": "#00f0ff",
    "pattern": "shock",
    "mode": "loop",
    "cryptic": true
  },
  "BLEED": {
    "label": "BLEED",
    "hud": "[BLEED]",
    "frames": [
      "[/  ]",
      "[// ]",
      "[///]"
    ],
    "color": "#ff0055",
    "pattern": "bleed",
    "mode": "loop",
    "cryptic": false
  },
  "PING": {
    "label": "PING",
    "hud": "[PING]",
    "frames": [
      "[o..]",
      "[o_o]",
      "[O_O]"
    ],
    "color": "#00ff9d",
    "pattern": "ping",
    "mode": "oneshot",
    "cryptic": true
  },
  "BLIND": {
    "label": "BLIND",
    "hud": "[BLIND]",
    "frames": [
      "[o_o]",
      "[-_-]",
      "[X_X]"
    ],
    "color": "#94a3b8",
    "pattern": "blind",
    "mode": "loop",
    "cc": true,
    "cryptic": true
  },
  "CONTAGION": {
    "label": "CONTAGION",
    "hud": "[CONTAGION]",
    "frames": [
      "[.*.]",
      "[☣..]",
      "[☣☣]"
    ],
    "color": "#39ff14",
    "pattern": "contagion",
    "mode": "loop",
    "cryptic": true
  },
  "MALFUNCTION": {
    "label": "MALFUNCTION",
    "hud": "[MALFUNCTION]",
    "frames": [
      "[SYS]",
      "[E#R]",
      "[ERR!]"
    ],
    "color": "#fcee0a",
    "pattern": "malfunction",
    "mode": "loop",
    "cc": true,
    "cryptic": true
  },
  "GLITCH": {
    "label": "GLITCH",
    "hud": "[GLITCH]",
    "frames": [
      "[░..]",
      "[░▒.]",
      "[░▒▓]"
    ],
    "color": "#b829ff",
    "pattern": "cyberpsychosis",
    "mode": "loop",
    "cryptic": true
  }
};

window.QUICK_HACK_FX = {
  "Short Circuit": {
    "pattern": "shock",
    "type": "Combat",
    "mode": "loop",
    "status": "SHOCK"
  },
  "Overheat": {
    "pattern": "overheat",
    "type": "Combat",
    "mode": "loop",
    "status": "OVERHEAT"
  },
  "Contagion": {
    "pattern": "contagion",
    "type": "Combat",
    "mode": "loop",
    "status": "CONTAGION"
  },
  "Synapse Burnout": {
    "pattern": "synapse_burnout",
    "type": "Combat",
    "mode": "loop",
    "status": null
  },
  "Reboot Optics": {
    "pattern": "blind",
    "type": "Control",
    "mode": "loop",
    "status": "BLIND"
  },
  "Cripple Movement": {
    "pattern": "cripple",
    "type": "Control",
    "mode": "loop",
    "status": null
  },
  "Weapon Glitch": {
    "pattern": "weapon_glitch",
    "type": "Control",
    "mode": "loop",
    "status": null
  },
  "Cyberware Malfunction": {
    "pattern": "malfunction",
    "type": "Control",
    "mode": "loop",
    "status": "MALFUNCTION"
  },
  "Ping": {
    "pattern": "ping",
    "type": "Covert",
    "mode": "oneshot",
    "status": "PING"
  },
  "Bait": {
    "pattern": "bait",
    "type": "Covert",
    "mode": "turn",
    "status": null
  },
  "Sonic Shock": {
    "pattern": "sonic_shock",
    "type": "Covert",
    "mode": "loop",
    "status": null
  },
  "Memory Wipe": {
    "pattern": "memory_wipe",
    "type": "Covert",
    "mode": "turn",
    "status": null
  },
  "Request Backup": {
    "pattern": "request_backup",
    "type": "Covert",
    "mode": "turn",
    "status": null
  },
  "Detonate Grenade": {
    "pattern": "detonate",
    "type": "Ultimate",
    "mode": "oneshot",
    "status": null
  },
  "Cyberpsychosis": {
    "pattern": "cyberpsychosis",
    "type": "Ultimate",
    "mode": "turn",
    "status": null
  },
  "Suicide": {
    "pattern": "suicide",
    "type": "Ultimate",
    "mode": "turn",
    "status": null
  },
  "System Collapse": {
    "pattern": "system_collapse",
    "type": "Ultimate",
    "mode": "turn",
    "status": null
  }
};
