// ============================================================================
// NIGHT CITY SLAY // COMBAT CALLOUT VFX REGISTRY (data/vfx_registry.js)
// Covers Weapon hits/crits, Quick Hacks, Clothing Block, ANM-028 ([+ARMOR]/[+HP]),
// ANM-049 (Belt Item Activation FX), and ANM-068 (Enemy Defense/Heal/Buff/Daemon).
// ============================================================================
window.VFX_REGISTRY = {
  // Weapons & Direct Hits
  slash: {
    color: "#fcee0a",
    lines: ["[===>] >> HIT!", "  STRIKE CONFIRMED"]
  },
  crit: {
    color: "#00f0ff",
    lines: ["[*X*] CRIT!! >> 2X", "  WEAKPOINT BREACHED"]
  },
  burst: {
    color: "#ffaa00",
    lines: ["[===>] >> BURST!", "  DOUBLE TAP"]
  },
  shock: {
    color: "#00f0ff",
    lines: ["[⚡⚡] SHORT CIRCUIT", "  EMP SURGE"]
  },
  burn: {
    color: "#ff6a00",
    lines: ["[^~^] THERMAL SPIKE", "  BURN APPLIED"]
  },
  ping: {
    color: "#00ff9d",
    lines: ["[(((o)))] PING SWEEP", "  WEAKPOINT LOCKED"]
  },
  hack: {
    color: "#00f0ff",
    lines: ["[>..] DAEMON UPLOAD", "  BREACH EXECUTED"]
  },
  shield: {
    color: "#b829ff",
    lines: ["╔═[+ARMOR]═╗", "║ BLOCK UP ║"]
  },
  hitV: {
    color: "#ff0055",
    lines: ["!! HIT !!", "  [░▒▓]"]
  },

  // ANM-028: Generic Armor / HP Callouts
  armorGain: {
    color: "#b829ff",
    lines: ["[+ARMOR] SHIELD UP", "  PLATING ACTIVE"]
  },
  hpGain: {
    color: "#00ff9d",
    lines: ["[+HP] VITALS UP", "  BIO-REPAIR"]
  },

  // ANM-049: Belt Item Activation Callouts
  itemHeal: {
    color: "#00ff9d",
    lines: ["[+HP] BIO-INHALER", "  VITALS RESTORED"]
  },
  itemBoost: {
    color: "#fcee0a",
    lines: ["[!STIM!] OVERDRIVE", "  COMBAT BOOST ON"]
  },
  itemRam: {
    color: "#00f0ff",
    lines: ["[⚡RAM] NEURAL SURGE", "  RAM OVERCLOCKED"]
  },

  // ANM-068: Enemy Intent Action Callouts
  enemyArmor: {
    color: "#38bdf8",
    lines: ["[+ARMOR] FORTIFY", "  HOSTILE PLATING"]
  },
  enemyHeal: {
    color: "#00ff9d",
    lines: ["[+HP] SELF-REPAIR", "  HOSTILE MENDING"]
  },
  enemyBuff: {
    color: "#ffaa00",
    lines: ["[▲BUFF] OVERCLOCK", "  ATK POWER UP"]
  },
  enemyDaemon: {
    color: "#ff0055",
    lines: ["[>ERR<] HOSTILE HACK", "  DAEMON INBOUND"]
  }
};
