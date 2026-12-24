// ============================================================================
// NIGHT CITY SLAY // ENEMY ROSTER & ACTION ROLL POOLS (data/enemies_roster.js)
// Pure data module — all 32 CP - MDS combatants + Act 1 named quest bosses.
// Balance Pass: +50% Enemy HP/Armor/Intents (1.5x) & -50% XP/Eddies (0.5x) synced with CP - MDS.
// Includes per-encounter HP/Armor roll variance (Enemies!K8:K39), weighted
// roguelike action pools (Attack, Defend, Heal, Buff, Daemon — Enemies!G8:G39),
// and exact named portrait filenames from assets/ where available.
// Edit stats, weights, or add Act 2/3 enemies here without engine drift.
// ============================================================================
window.NCS_ENEMIES = (() => {
  // Action kinds:
  //   ATTACK : deals dmgMin..dmgMax x hits (optional status, stripArmor, stealEddies, piercing)
  //   DEFEND : gains armorMin..armorMax (optional buffDmg, counter, dodge)
  //   HEAL   : heals healMin..healMax (optional armorMin..armorMax)
  //   BUFF   : gains buffDmgMin..buffDmgMax or buffDmgPct (optional armorMin..armorMax)
  //   DAEMON : status/utility cast (optional dmgMin..dmgMax, armor, discardCard, stripArmor)

  const ROSTER = [
    // ========================================================================
    // SCAVENGERS (Act 1-2)
    // ========================================================================
    {
      id: "scav_thug", name: "Scav Thug", faction: "Scavengers", tier: "NORM", act: 1, augmented: false,
      hpBase: 51, hpMin: 42, hpMax: 60, armorBase: 0, armorMin: 0, armorMax: 4,
      xp: 15, eddies: 8, ascii: "(x_o) [Scav]",
      actions: [
        { weight: 45, name: "Scrap Volley",   kind: "ATTACK", dmgMin: 4, dmgMax: 8, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Desperate Rush", kind: "ATTACK", dmgMin: 9, dmgMax: 15, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Salvage Cover",  kind: "DEFEND", armorMin: 8, armorMax: 14, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_butcher", name: "Scav Butcher", faction: "Scavengers", tier: "NORM", act: 1, augmented: false,
      hpBase: 57, hpMin: 48, hpMax: 66, armorBase: 0, armorMin: 0, armorMax: 6,
      xp: 18, eddies: 9, ascii: "c(x_x)o [Scav]",
      actions: [
        { weight: 40, name: "Cleaver Slash",   kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 1, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Harvest Organs",  kind: "ATTACK", dmgMin: 10, dmgMax: 15, hits: 1, stealEddiesMin: 3, stealEddiesMax: 7, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Butcher's Guard", kind: "DEFEND", armorMin: 9, armorMax: 15, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_netrunner", name: "Scav Netrunner", faction: "Scavengers", tier: "NORM", act: 1, augmented: true,
      hpBase: 48, hpMin: 40, hpMax: 56, armorBase: 6, armorMin: 3, armorMax: 9,
      xp: 20, eddies: 11, ascii: "[x.o] [S-Net]",
      actions: [
        { weight: 40, name: "Scrap Short Circuit", kind: "DAEMON", dmgMin: 8, dmgMax: 14, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Ping Target",         kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Proxy Firewall",      kind: "DEFEND", armorMin: 9, armorMax: 15, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_sniper", name: "Scav Sniper", faction: "Scavengers", tier: "NORM", act: 2, augmented: false,
      hpBase: 72, hpMin: 60, hpMax: 84, armorBase: 9, armorMin: 6, armorMax: 12,
      xp: 28, eddies: 16, ascii: "--o[x_x] [Snp]",
      actions: [
        { weight: 45, name: "Aimed Scrap Rifle", kind: "ATTACK", dmgMin: 16, dmgMax: 26, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Smoke Reposition",  kind: "DEFEND", armorMin: 12, armorMax: 20, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Suppressing Shot",  kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "bullet", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "peter_upmann", name: "Peter Upmann (Scav Ripper)", aliases: ["Peter Upmann"], faction: "Scavengers", tier: "ELITE", act: 1, augmented: true,
      hpBase: 158, hpMin: 135, hpMax: 180, armorBase: 24, armorMin: 18, armorMax: 30,
      xp: 62, eddies: 45, ascii: "<[X_X]> [Upm]",
      portraitAsset: "peter_upmann_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Cyber-Cleaver Frenzy", kind: "ATTACK", dmgMin: 9, dmgMax: 15, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Painkiller Heal",      kind: "HEAL",   healMin: 15, healMax: 22, armorMin: 9, armorMax: 9, sfxEvent: "enemy_heal" },
        { weight: 30, name: "Ripper Guard",         kind: "DEFEND", armorMin: 18, armorMax: 27, counter: 6, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "cyber_butcher", name: "Cyber-Butcher", faction: "Scavengers", tier: "BOSS", act: 1, augmented: true,
      hpBase: 192, hpMin: 168, hpMax: 216, armorBase: 27, armorMin: 21, armorMax: 33,
      xp: 85, eddies: 65, ascii: "[[X_X]] [Btch]",
      portraitAsset: "cyber_butcher_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "HMG Ripper Burst",   kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Butcher's Cleave",   kind: "ATTACK", dmgMin: 16, dmgMax: 24, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Chrome Adrenaline",  kind: "DEFEND", armorMin: 18, armorMax: 27, healMin: 9, healMax: 15, sfxEvent: "enemy_heal" }
      ]
    },

    // ========================================================================
    // MAELSTROM (Act 1)
    // ========================================================================
    {
      id: "maelstrom_grunt", name: "Maelstrom Grunt", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 63, hpMin: 52, hpMax: 74, armorBase: 12, armorMin: 9, armorMax: 15,
      xp: 20, eddies: 11, ascii: "(o_O) [Mael]",
      portraitAsset: "maelstrom_goon_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Submachine Burst", kind: "ATTACK", dmgMin: 3, dmgMax: 6, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Chrome Plating",   kind: "DEFEND", armorMin: 8, armorMax: 14, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Reckless Charge",  kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "maelstrom_netrunner", name: "Maelstrom Netrunner", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 54, hpMin: 45, hpMax: 63, armorBase: 8, armorMin: 4, armorMax: 10,
      xp: 24, eddies: 14, ascii: "[o.O] [M-Net]",
      actions: [
        { weight: 40, name: "Overheat Daemon",  kind: "DAEMON", dmgMin: 6, dmgMax: 12, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Ping Target",      kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Subdermal Shield", kind: "DEFEND", armorMin: 9, armorMax: 15, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "maelstrom_berserker", name: "Maelstrom Berserker", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 82, hpMin: 69, hpMax: 96, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 28, eddies: 16, ascii: "\\(O_O)/ [Brsk]",
      actions: [
        { weight: 45, name: "Mantis Charge",  kind: "ATTACK", dmgMin: 14, dmgMax: 21, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Pain Editor",    kind: "DEFEND", armorMin: 10, armorMax: 18, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Berserk Flurry", kind: "ATTACK", dmgMin: 8, dmgMax: 10, hits: 2, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "maelstrom_psycho", name: "Maelstrom Psycho", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 69, hpMin: 58, hpMax: 80, armorBase: 15, armorMin: 12, armorMax: 18,
      xp: 22, eddies: 12, ascii: "(o.o.o) [Mael]",
      actions: [
        { weight: 40, name: "Berserk Frenzy", kind: "ATTACK", dmgMin: 3, dmgMax: 6, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Overheat Blast", kind: "DAEMON", dmgMin: 6, dmgMax: 10, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Brace",   kind: "DEFEND", armorMin: 10, armorMax: 16, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "dum_dum", name: "Dum Dum", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 165, hpMin: 142, hpMax: 188, armorBase: 33, armorMin: 27, armorMax: 39,
      xp: 70, eddies: 55, ascii: "[o_O_o] [Dum]",
      portraitAsset: "dum_dum_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Doom Doom Revolver", kind: "ATTACK", dmgMin: 10, dmgMax: 16, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Black Lace Boost",   kind: "BUFF",   buffDmgMin: 4, buffDmgMax: 8, armorMin: 12, armorMax: 12, sfxEvent: "enemy_buff" },
        { weight: 30, name: "Kevlar Stance",      kind: "DEFEND", armorMin: 18, armorMax: 27, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hans_otto", name: "Hans Otto", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 147, hpMin: 128, hpMax: 168, armorBase: 24, armorMin: 18, armorMax: 30,
      xp: 60, eddies: 42, ascii: "[o_X] [Hans]",
      portraitAsset: "hans_otto_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Clinic Saw Strike", kind: "ATTACK", dmgMin: 14, dmgMax: 21, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Stim Patch",        kind: "HEAL",   healMin: 14, healMax: 21, armorMin: 9, armorMax: 15, sfxEvent: "enemy_heal" },
        { weight: 25, name: "Chrome Lock",       kind: "DEFEND", armorMin: 15, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "othmar_brasi", name: "Othmar Brasi", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 153, hpMin: 132, hpMax: 174, armorBase: 27, armorMin: 21, armorMax: 33,
      xp: 62, eddies: 46, ascii: "[o_O] [Brasi]",
      portraitAsset: "othmar_brasi_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Maelstrom Shotgun", kind: "ATTACK", dmgMin: 15, dmgMax: 22, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Black Lace Surge",  kind: "BUFF",   buffDmgMin: 3, buffDmgMax: 6, armorMin: 12, armorMax: 18, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Iron Brace",        kind: "DEFEND", armorMin: 18, armorMax: 26, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "brandon_frost", name: "Brandon Frost", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 218, hpMin: 192, hpMax: 243, armorBase: 39, armorMin: 30, armorMax: 48,
      xp: 95, eddies: 78, ascii: "<[O_O]> [Frost]",
      portraitAsset: "brandon_frost_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Pulse Carbine Salvo", kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Thermal Overdrive",   kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Fortress",     kind: "DEFEND", armorMin: 22, armorMax: 33, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "royce", name: "Royce", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 285, hpMin: 255, hpMax: 315, armorBase: 63, armorMin: 54, armorMax: 72,
      xp: 125, eddies: 105, ascii: "|[O_O]| [Boss]",
      portraitAsset: "royce_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Heavy Cannon",  kind: "ATTACK", dmgMin: 22, dmgMax: 32, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Thermal Laser", kind: "DAEMON", dmgMin: 15, dmgMax: 22, hits: 1, status: "BURN", statusStacks: 3, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Exo-Shield",    kind: "DEFEND", armorMin: 36, armorMax: 52, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // TYGER CLAWS (Act 1-2)
    // ========================================================================
    {
      id: "tyger_thug", name: "Tyger Claws Thug", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: false,
      hpBase: 60, hpMin: 51, hpMax: 69, armorBase: 9, armorMin: 6, armorMax: 12,
      xp: 19, eddies: 10, ascii: ">[o_o]< [Tygr]",
      actions: [
        { weight: 45, name: "Smart SMG Burst", kind: "ATTACK", dmgMin: 3, dmgMax: 6, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Street Taunt",    kind: "DEFEND", armorMin: 8, armorMax: 14, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Quick Slash",     kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 1, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "tyger_racketeer", name: "Tyger Claws Racketeer", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: false,
      hpBase: 66, hpMin: 56, hpMax: 76, armorBase: 12, armorMin: 9, armorMax: 15,
      xp: 22, eddies: 13, ascii: "/[o_o]\\ [Rack]",
      actions: [
        { weight: 45, name: "Katana Slash", kind: "ATTACK", dmgMin: 10, dmgMax: 16, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Evasive Step", kind: "DEFEND", armorMin: 10, armorMax: 16, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Twin Kunai",   kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "tyger_netrunner", name: "Tyger Claws Netrunner", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: true,
      hpBase: 60, hpMin: 51, hpMax: 69, armorBase: 8, armorMin: 4, armorMax: 10,
      xp: 25, eddies: 15, ascii: ">[o_o]< [T-Net]",
      actions: [
        { weight: 40, name: "Upload Short Circuit", kind: "DAEMON", dmgMin: 9, dmgMax: 15, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Ping + Shield",        kind: "DEFEND", armorMin: 9, armorMax: 15, buffDmgPct: 0.15, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Reboot Optics",        kind: "DAEMON", dmgMin: 6, dmgMax: 9, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "tyger_hunter", name: "Tyger Claws Hunter", faction: "Tyger Claws", tier: "NORM", act: 2, augmented: false,
      hpBase: 102, hpMin: 87, hpMax: 117, armorBase: 21, armorMin: 16, armorMax: 26,
      xp: 38, eddies: 24, ascii: "=[o_o]= [Hunt]",
      actions: [
        { weight: 45, name: "Precision Rifle", kind: "ATTACK", dmgMin: 20, dmgMax: 28, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Thermal Grenade", kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 25, name: "Roof Camo",       kind: "DEFEND", armorMin: 15, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "tyger_blitzer", name: "Tyger Claws Blitzer", aliases: ["Blitzer", "Sobotka"], faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 158, hpMin: 135, hpMax: 180, armorBase: 27, armorMin: 21, armorMax: 33,
      xp: 65, eddies: 48, ascii: "<<o_o>> [Bltz]",
      actions: [
        { weight: 40, name: "Sandevistan Rush", kind: "ATTACK", dmgMin: 9, dmgMax: 15, hits: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart-Link Volley", kind: "ATTACK", dmgMin: 16, dmgMax: 24, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Kerenzikov Dodge",  kind: "DEFEND", armorMin: 18, armorMax: 27, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hiroto_saiki", name: "Hiroto Saiki", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 202, hpMin: 177, hpMax: 228, armorBase: 33, armorMin: 27, armorMax: 39,
      xp: 90, eddies: 72, ascii: "{o_O} [Saiki]",
      portraitAsset: "hiroto_saiki_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Pinewood Katana Flurry", kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart Pistol Lock",      kind: "ATTACK", dmgMin: 16, dmgMax: 22, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Neon Counter-Stance",    kind: "DEFEND", armorMin: 21, armorMax: 30, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "keisuke_kagawa", name: "Keisuke Kagawa", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 213, hpMin: 188, hpMax: 240, armorBase: 36, armorMin: 28, armorMax: 44,
      xp: 92, eddies: 75, ascii: "{O_o} [Kagawa]",
      portraitAsset: "keisuke_kagawa_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Backroom SMG Sweep", kind: "ATTACK", dmgMin: 8, dmgMax: 10, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Yakuza Blade Draw",  kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Barroom Guard",      kind: "DEFEND", armorMin: 21, armorMax: 33, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "jotaro_shobo", name: "Jotaro Shobo", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 248, hpMin: 222, hpMax: 273, armorBase: 45, armorMin: 38, armorMax: 52,
      xp: 110, eddies: 95, ascii: "{O_O} [Shobo]",
      portraitAsset: "jotaro_shobo_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "BD Torture Shock", kind: "DAEMON", dmgMin: 16, dmgMax: 26, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Guard Summon",     kind: "DEFEND", armorMin: 24, armorMax: 36, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Katana Execute",   kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },

    // ========================================================================
    // MILITECH (Act 1-3)
    // ========================================================================
    {
      id: "militech_trooper", name: "Militech Trooper", faction: "Militech", tier: "NORM", act: 1, augmented: false,
      hpBase: 72, hpMin: 60, hpMax: 84, armorBase: 22, armorMin: 18, armorMax: 27,
      xp: 25, eddies: 15, ascii: "[===] [Mil]",
      actions: [
        { weight: 45, name: "Ajax Rifle",     kind: "ATTACK", dmgMin: 8, dmgMax: 10, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Tactical Cover", kind: "DEFEND", armorMin: 12, armorMax: 20, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Flashbang",      kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "explode", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "militech_drone", name: "Militech Combat Drone", faction: "Militech", tier: "NORM", act: 1, augmented: true,
      hpBase: 48, hpMin: 40, hpMax: 56, armorBase: 22, armorMin: 18, armorMax: 27,
      xp: 20, eddies: 11, ascii: "[=o=] [Drone]",
      portraitAsset: "security_turret_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Gatling Burst", kind: "ATTACK", dmgMin: 4, dmgMax: 8, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Self-Repair",   kind: "HEAL",   healMin: 9, healMax: 15, armorMin: 8, armorMax: 12, sfxEvent: "enemy_heal" },
        { weight: 20, name: "Target Lock",   kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "militech_heavy", name: "Militech Heavy Gunner", faction: "Militech", tier: "NORM", act: 2, augmented: true,
      hpBase: 123, hpMin: 105, hpMax: 141, armorBase: 38, armorMin: 30, armorMax: 45,
      xp: 42, eddies: 28, ascii: "[[O_O]] [Hvy]",
      actions: [
        { weight: 45, name: "HMG Suppression",  kind: "ATTACK", dmgMin: 4, dmgMax: 8, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Riot Shield",      kind: "DEFEND", armorMin: 21, armorMax: 33, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Concussion Blast", kind: "ATTACK", dmgMin: 15, dmgMax: 21, hits: 1, actionFx: "explode", sfxEvent: "item_frag" }
      ]
    },
    {
      id: "militech_sniper", name: "Militech Sniper", faction: "Militech", tier: "NORM", act: 2, augmented: true,
      hpBase: 96, hpMin: 81, hpMax: 111, armorBase: 21, armorMin: 16, armorMax: 26,
      xp: 40, eddies: 25, ascii: "--[o_o] [M-Snp]",
      actions: [
        { weight: 45, name: "Achilles Tech Shot", kind: "ATTACK", dmgMin: 24, dmgMax: 36, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Optical Cloak",      kind: "DEFEND", armorMin: 15, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "EMP Round",          kind: "DAEMON", dmgMin: 15, dmgMax: 21, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "militech_minotaur", name: "Militech Minotaur Mech", faction: "Militech", tier: "ELITE", act: 3, augmented: true,
      hpBase: 315, hpMin: 278, hpMax: 352, armorBase: 75, armorMin: 63, armorMax: 87,
      xp: 150, eddies: 125, ascii: "[|M_M|] [Mech]",
      actions: [
        { weight: 35, name: "Autocannon",    kind: "ATTACK", dmgMin: 27, dmgMax: 39, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Rocket Barrage", kind: "ATTACK", dmgMin: 9, dmgMax: 15, hits: 3, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 35, name: "Armor Plating", kind: "DEFEND", armorMin: 30, armorMax: 45, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "meredith_stout", name: "Meredith Stout / Tactical Squad", faction: "Militech", tier: "BOSS", act: 1, augmented: false,
      hpBase: 262, hpMin: 232, hpMax: 292, armorBase: 52, armorMin: 44, armorMax: 62,
      xp: 125, eddies: 120, ascii: "{M_S} [Boss]",
      actions: [
        { weight: 35, name: "Squad Volley",     kind: "ATTACK", dmgMin: 8, dmgMax: 10, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Corpo Strike",     kind: "ATTACK", dmgMin: 22, dmgMax: 32, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Tactical Phalanx", kind: "DEFEND", armorMin: 27, armorMax: 39, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // ARASAKA (Act 1-3)
    // ========================================================================
    {
      id: "arasaka_guard", name: "Arasaka Guard", faction: "Arasaka", tier: "NORM", act: 1, augmented: false,
      hpBase: 78, hpMin: 66, hpMax: 90, armorBase: 24, armorMin: 20, armorMax: 28,
      xp: 28, eddies: 18, ascii: "[o_o] [Aras]",
      portraitAsset: "arasaka_guard_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Masamune Burst", kind: "ATTACK", dmgMin: 4, dmgMax: 8, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Ballistic Vest", kind: "DEFEND", armorMin: 15, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Baton Strike",   kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "arasaka_enforcer", name: "Arasaka Armored Enforcer", aliases: ["Arasaka Enforcer"], faction: "Arasaka", tier: "ELITE", act: 1, augmented: true,
      hpBase: 177, hpMin: 150, hpMax: 202, armorBase: 39, armorMin: 30, armorMax: 48,
      xp: 72, eddies: 58, ascii: "[[o_o]] [Enf]",
      portraitAsset: "arasaka_guard_02_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Shingen Smart Burst", kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Arasaka Riot Wall",   kind: "DEFEND", armorMin: 21, armorMax: 33, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shock Baton Slam",    kind: "DAEMON", dmgMin: 14, dmgMax: 20, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "arasaka_heavy_mech", name: "Arasaka Heavy Mech", faction: "Arasaka", tier: "BOSS", act: 1, augmented: true,
      hpBase: 322, hpMin: 285, hpMax: 360, armorBase: 69, armorMin: 57, armorMax: 81,
      xp: 140, eddies: 120, ascii: "[|A_M|] [MECH]",
      portraitAsset: "arasaka_heavy_mech_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Lobby Autocannon",    kind: "ATTACK", dmgMin: 12, dmgMax: 16, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "EMP Shockwave",       kind: "DAEMON", dmgMin: 16, dmgMax: 24, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Titanium Bulwark",    kind: "DEFEND", armorMin: 33, armorMax: 51, buffDmgMin: 3, buffDmgMax: 4, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "arasaka_netrunner", name: "Arasaka Netrunner", faction: "Arasaka", tier: "NORM", act: 2, augmented: true,
      hpBase: 99, hpMin: 84, hpMax: 114, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 45, eddies: 30, ascii: "{o.o} [A-Net]",
      actions: [
        { weight: 35, name: "Cyberware Malfunction", kind: "DAEMON", dmgMin: 9, dmgMax: 14, hits: 1, stripArmor: 12, status: "MALFUNCTION", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Memory Wipe",           kind: "DAEMON", armorMin: 15, armorMax: 22, discardCard: 1, sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Synapse Burn",          kind: "DAEMON", dmgMin: 15, dmgMax: 22, hits: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "arasaka_robot", name: "Arasaka Robot (R-12)", faction: "Arasaka", tier: "NORM", act: 2, augmented: true,
      hpBase: 117, hpMin: 99, hpMax: 135, armorBase: 36, armorMin: 30, armorMax: 42,
      xp: 42, eddies: 26, ascii: "[=O=] [A-Bot]",
      actions: [
        { weight: 45, name: "Smart Salvo",      kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Optical Scan",     kind: "BUFF",   buffDmgPct: 0.25, armorMin: 15, armorMax: 22, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Reactive Plating", kind: "DEFEND", armorMin: 21, armorMax: 30, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "arasaka_specops", name: "Arasaka Elite Spec-Ops", faction: "Arasaka", tier: "NORM", act: 3, augmented: true,
      hpBase: 135, hpMin: 114, hpMax: 156, armorBase: 38, armorMin: 30, armorMax: 45,
      xp: 55, eddies: 35, ascii: "-(o_o)- [Aras]",
      actions: [
        { weight: 45, name: "High-Frequency Blade", kind: "ATTACK", dmgMin: 22, dmgMax: 32, hits: 1, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 35, name: "Tactical Smoke",       kind: "DEFEND", armorMin: 18, armorMax: 27, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Shuriken Fan",         kind: "ATTACK", dmgMin: 8, dmgMax: 10, hits: 3, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "arasaka_juggernaut", name: "Arasaka Juggernaut", faction: "Arasaka", tier: "NORM", act: 3, augmented: true,
      hpBase: 180, hpMin: 153, hpMax: 207, armorBase: 57, armorMin: 48, armorMax: 66,
      xp: 68, eddies: 45, ascii: "[[X_X]] [Jugg]",
      actions: [
        { weight: 40, name: "Defender LMG",          kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Heavy Arasaka Plating", kind: "DEFEND", armorMin: 27, armorMax: 39, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shield Bash",           kind: "ATTACK", dmgMin: 21, dmgMax: 28, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "sandayu_oda", name: "Sandayu Oda", faction: "Arasaka", tier: "ELITE", act: 2, augmented: true,
      hpBase: 330, hpMin: 292, hpMax: 368, armorBase: 52, armorMin: 44, armorMax: 62,
      xp: 160, eddies: 140, ascii: "<{x_x}> [Oda]",
      actions: [
        { weight: 35, name: "Active Camo", kind: "DEFEND", armorMin: 24, armorMax: 36, sfxEvent: "enemy_armor_up" },
        { weight: 35, name: "Smart SMG",   kind: "ATTACK", dmgMin: 4, dmgMax: 8, hits: 5, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Mantis Leap", kind: "ATTACK", dmgMin: 34, dmgMax: 48, hits: 1, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "adam_smasher", name: "Adam Smasher", faction: "Arasaka", tier: "BOSS", act: 3, augmented: true,
      hpBase: 675, hpMin: 608, hpMax: 742, armorBase: 120, armorMin: 105, armorMax: 135,
      xp: 400, eddies: 375, ascii: "[==[X_X]==] [SMASH]",
      actions: [
        { weight: 35, name: "Missile Pods",    kind: "ATTACK", dmgMin: 9, dmgMax: 15, hits: 4, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 30, name: "Sandevistan Slam", kind: "ATTACK", dmgMin: 42, dmgMax: 60, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Adamant Plating", kind: "DEFEND", armorMin: 45, armorMax: 68, buffDmgMin: 6, buffDmgMax: 6, sfxEvent: "enemy_buff" }
      ]
    },

    // ========================================================================
    // CYBERPSYCHO & ANIMALS (Act 1-2)
    // ========================================================================
    {
      id: "lt_mower", name: "Cyberpsycho: Lt. Mower", faction: "Cyberpsycho", tier: "ELITE", act: 1, augmented: true,
      hpBase: 142, hpMin: 120, hpMax: 165, armorBase: 30, armorMin: 24, armorMax: 36,
      xp: 60, eddies: 42, ascii: "<<[\\o/]>> [Psy]",
      actions: [
        { weight: 35, name: "Sandevistan Dash", kind: "ATTACK", dmgMin: 15, dmgMax: 22, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 35, name: "EMP Wave",         kind: "DAEMON", dmgMin: 9, dmgMax: 15, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Mantis Evade",     kind: "DEFEND", armorMin: 15, armorMax: 24, dmgMin: 4, dmgMax: 8, hits: 2, actionFx: "blood", sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "animals_bouncer", name: "Animals Bouncer", faction: "Animals", tier: "NORM", act: 2, augmented: true,
      hpBase: 112, hpMin: 96, hpMax: 129, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 40, eddies: 22, ascii: "( O_O ) [Anim]",
      actions: [
        { weight: 30, name: "Juice Up",          kind: "BUFF",   buffDmgMin: 4, buffDmgMax: 8, armorMin: 12, armorMax: 18, sfxEvent: "enemy_buff" },
        { weight: 40, name: "Crushing Haymaker", kind: "ATTACK", dmgMin: 27, dmgMax: 39, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Bear Hug",          kind: "ATTACK", dmgMin: 18, dmgMax: 24, hits: 1, armorMin: 9, armorMax: 15, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    }
  ];

  function getByName(name) {
    if (!name) return null;
    const low = String(name).trim().toLowerCase();
    return ROSTER.find(u =>
      u.id === low ||
      u.name.toLowerCase() === low ||
      (Array.isArray(u.aliases) && u.aliases.some(a => a.toLowerCase() === low))
    ) || null;
  }

  function getPoolByFactionAndTier(faction, tier, maxAct) {
    const actCap = maxAct || 1;
    const exact = ROSTER.filter(u => u.faction === faction && u.tier === tier && u.act <= actCap);
    if (exact.length) return exact;
    const anyAct = ROSTER.filter(u => u.faction === faction && u.tier === tier);
    if (anyAct.length) return anyAct;
    const fallbackNorm = ROSTER.filter(u => u.faction === faction && u.tier === "NORM");
    if (fallbackNorm.length) return fallbackNorm;
    return ROSTER.filter(u => u.tier === "NORM" && u.act <= 1);
  }

  function listFactions() {
    return Array.from(new Set(ROSTER.map(u => u.faction)));
  }

  return {
    ROSTER,
    getByName,
    getPoolByFactionAndTier,
    listFactions
  };
})();
