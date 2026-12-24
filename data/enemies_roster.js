// ============================================================================
// NIGHT CITY SLAY // ENEMY ROSTER & ACTION ROLL POOLS (data/enemies_roster.js)
// Pure data module — all 32 CP - MDS combatants + Act 1 named quest bosses.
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
      hpBase: 34, hpMin: 28, hpMax: 40, armorBase: 0, armorMin: 0, armorMax: 3,
      xp: 30, eddies: 15, ascii: "(x_o) [Scav]",
      actions: [
        { weight: 45, name: "Scrap Volley",   kind: "ATTACK", dmgMin: 3, dmgMax: 5, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Desperate Rush", kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Salvage Cover",  kind: "DEFEND", armorMin: 5, armorMax: 9, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_butcher", name: "Scav Butcher", faction: "Scavengers", tier: "NORM", act: 1, augmented: false,
      hpBase: 38, hpMin: 32, hpMax: 44, armorBase: 0, armorMin: 0, armorMax: 4,
      xp: 35, eddies: 18, ascii: "c(x_x)o [Scav]",
      actions: [
        { weight: 40, name: "Cleaver Slash",   kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 1, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Harvest Organs",  kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 1, stealEddiesMin: 3, stealEddiesMax: 7, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Butcher's Guard", kind: "DEFEND", armorMin: 6, armorMax: 10, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_netrunner", name: "Scav Netrunner", faction: "Scavengers", tier: "NORM", act: 1, augmented: true,
      hpBase: 32, hpMin: 27, hpMax: 37, armorBase: 4, armorMin: 2, armorMax: 6,
      xp: 40, eddies: 22, ascii: "[x.o] [S-Net]",
      actions: [
        { weight: 40, name: "Scrap Short Circuit", kind: "DAEMON", dmgMin: 5, dmgMax: 9, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Ping Target",         kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Proxy Firewall",      kind: "DEFEND", armorMin: 6, armorMax: 10, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_sniper", name: "Scav Sniper", faction: "Scavengers", tier: "NORM", act: 2, augmented: false,
      hpBase: 48, hpMin: 40, hpMax: 56, armorBase: 6, armorMin: 4, armorMax: 8,
      xp: 55, eddies: 32, ascii: "--o[x_x] [Snp]",
      actions: [
        { weight: 45, name: "Aimed Scrap Rifle", kind: "ATTACK", dmgMin: 11, dmgMax: 17, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Smoke Reposition",  kind: "DEFEND", armorMin: 8, armorMax: 13, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Suppressing Shot",  kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "bullet", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "peter_upmann", name: "Peter Upmann (Scav Ripper)", aliases: ["Peter Upmann"], faction: "Scavengers", tier: "ELITE", act: 1, augmented: true,
      hpBase: 105, hpMin: 90, hpMax: 120, armorBase: 16, armorMin: 12, armorMax: 20,
      xp: 125, eddies: 90, ascii: "<[X_X]> [Upm]",
      portraitAsset: "enemies/scavengers/portraits/peter_upmann_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Cyber-Cleaver Frenzy", kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Painkiller Heal",      kind: "HEAL",   healMin: 10, healMax: 15, armorMin: 6, armorMax: 6, sfxEvent: "enemy_heal" },
        { weight: 30, name: "Ripper Guard",         kind: "DEFEND", armorMin: 12, armorMax: 18, counter: 4, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "cyber_butcher", name: "Cyber-Butcher", faction: "Scavengers", tier: "BOSS", act: 1, augmented: true,
      hpBase: 128, hpMin: 112, hpMax: 144, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 170, eddies: 130, ascii: "[[X_X]] [Btch]",
      portraitAsset: "enemies/scavengers/portraits/cyber_butcher_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "HMG Ripper Burst",   kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Butcher's Cleave",   kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Chrome Adrenaline",  kind: "DEFEND", armorMin: 12, armorMax: 18, healMin: 6, healMax: 10, sfxEvent: "enemy_heal" }
      ]
    },

    // ========================================================================
    // MAELSTROM (Act 1)
    // ========================================================================
    {
      id: "maelstrom_grunt", name: "Maelstrom Grunt", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 42, hpMin: 35, hpMax: 49, armorBase: 8, armorMin: 6, armorMax: 10,
      xp: 40, eddies: 22, ascii: "(o_O) [Mael]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_goon_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Submachine Burst", kind: "ATTACK", dmgMin: 2, dmgMax: 4, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Chrome Plating",   kind: "DEFEND", armorMin: 5, armorMax: 9, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Reckless Charge",  kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "maelstrom_netrunner", name: "Maelstrom Netrunner", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 36, hpMin: 30, hpMax: 42, armorBase: 5, armorMin: 3, armorMax: 7,
      xp: 48, eddies: 28, ascii: "[o.O] [M-Net]",
      actions: [
        { weight: 40, name: "Overheat Daemon",  kind: "DAEMON", dmgMin: 4, dmgMax: 8, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Ping Target",      kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Subdermal Shield", kind: "DEFEND", armorMin: 6, armorMax: 10, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "maelstrom_berserker", name: "Maelstrom Berserker", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 55, hpMin: 46, hpMax: 64, armorBase: 12, armorMin: 9, armorMax: 15,
      xp: 55, eddies: 32, ascii: "\\(O_O)/ [Brsk]",
      actions: [
        { weight: 45, name: "Mantis Charge",  kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Pain Editor",    kind: "DEFEND", armorMin: 7, armorMax: 12, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Berserk Flurry", kind: "ATTACK", dmgMin: 5, dmgMax: 7, hits: 2, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "maelstrom_psycho", name: "Maelstrom Psycho", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 46, hpMin: 39, hpMax: 53, armorBase: 10, armorMin: 8, armorMax: 12,
      xp: 45, eddies: 24, ascii: "(o.o.o) [Mael]",
      actions: [
        { weight: 40, name: "Berserk Frenzy", kind: "ATTACK", dmgMin: 2, dmgMax: 4, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Overheat Blast", kind: "DAEMON", dmgMin: 4, dmgMax: 7, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Brace",   kind: "DEFEND", armorMin: 7, armorMax: 11, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "dum_dum", name: "Dum Dum", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 110, hpMin: 95, hpMax: 125, armorBase: 22, armorMin: 18, armorMax: 26,
      xp: 140, eddies: 110, ascii: "[o_O_o] [Dum]",
      portraitAsset: "enemies/maelstrom/portraits/dum_dum_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Doom Doom Revolver", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Black Lace Boost",   kind: "BUFF",   buffDmgMin: 3, buffDmgMax: 5, armorMin: 8, armorMax: 8, sfxEvent: "enemy_buff" },
        { weight: 30, name: "Kevlar Stance",      kind: "DEFEND", armorMin: 12, armorMax: 18, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hans_otto", name: "Hans Otto", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 98, hpMin: 85, hpMax: 112, armorBase: 16, armorMin: 12, armorMax: 20,
      xp: 120, eddies: 85, ascii: "[o_X] [Hans]",
      portraitAsset: "enemies/maelstrom/portraits/hans_otto_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Clinic Saw Strike", kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Stim Patch",        kind: "HEAL",   healMin: 9, healMax: 14, armorMin: 6, armorMax: 10, sfxEvent: "enemy_heal" },
        { weight: 25, name: "Chrome Lock",       kind: "DEFEND", armorMin: 10, armorMax: 15, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "othmar_brasi", name: "Othmar Brasi", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 102, hpMin: 88, hpMax: 116, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 125, eddies: 92, ascii: "[o_O] [Brasi]",
      portraitAsset: "enemies/maelstrom/portraits/othmar_brasi_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Maelstrom Shotgun", kind: "ATTACK", dmgMin: 10, dmgMax: 15, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Black Lace Surge",  kind: "BUFF",   buffDmgMin: 2, buffDmgMax: 4, armorMin: 8, armorMax: 12, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Iron Brace",        kind: "DEFEND", armorMin: 12, armorMax: 17, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "brandon_frost", name: "Brandon Frost", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 145, hpMin: 128, hpMax: 162, armorBase: 26, armorMin: 20, armorMax: 32,
      xp: 190, eddies: 155, ascii: "<[O_O]> [Frost]",
      portraitAsset: "enemies/maelstrom/portraits/brandon_frost_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Pulse Carbine Salvo", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Thermal Overdrive",   kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Fortress",     kind: "DEFEND", armorMin: 15, armorMax: 22, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "royce", name: "Royce", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 190, hpMin: 170, hpMax: 210, armorBase: 42, armorMin: 36, armorMax: 48,
      xp: 250, eddies: 210, ascii: "|[O_O]| [Boss]",
      portraitAsset: "enemies/maelstrom/portraits/royce_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Heavy Cannon",  kind: "ATTACK", dmgMin: 15, dmgMax: 21, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Thermal Laser", kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "BURN", statusStacks: 3, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Exo-Shield",    kind: "DEFEND", armorMin: 24, armorMax: 35, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // TYGER CLAWS (Act 1-2)
    // ========================================================================
    {
      id: "tyger_thug", name: "Tyger Claws Thug", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: false,
      hpBase: 40, hpMin: 34, hpMax: 46, armorBase: 6, armorMin: 4, armorMax: 8,
      xp: 38, eddies: 20, ascii: ">[o_o]< [Tygr]",
      actions: [
        { weight: 45, name: "Smart SMG Burst", kind: "ATTACK", dmgMin: 2, dmgMax: 4, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Street Taunt",    kind: "DEFEND", armorMin: 5, armorMax: 9, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Quick Slash",     kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 1, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "tyger_racketeer", name: "Tyger Claws Racketeer", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: false,
      hpBase: 44, hpMin: 37, hpMax: 51, armorBase: 8, armorMin: 6, armorMax: 10,
      xp: 44, eddies: 26, ascii: "/[o_o]\\ [Rack]",
      actions: [
        { weight: 45, name: "Katana Slash", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Evasive Step", kind: "DEFEND", armorMin: 7, armorMax: 11, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Twin Kunai",   kind: "ATTACK", dmgMin: 4, dmgMax: 6, hits: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "tyger_netrunner", name: "Tyger Claws Netrunner", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: true,
      hpBase: 40, hpMin: 34, hpMax: 46, armorBase: 5, armorMin: 3, armorMax: 7,
      xp: 50, eddies: 30, ascii: ">[o_o]< [T-Net]",
      actions: [
        { weight: 40, name: "Upload Short Circuit", kind: "DAEMON", dmgMin: 6, dmgMax: 10, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Ping + Shield",        kind: "DEFEND", armorMin: 6, armorMax: 10, buffDmgPct: 0.15, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Reboot Optics",        kind: "DAEMON", dmgMin: 4, dmgMax: 6, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "tyger_hunter", name: "Tyger Claws Hunter", faction: "Tyger Claws", tier: "NORM", act: 2, augmented: false,
      hpBase: 68, hpMin: 58, hpMax: 78, armorBase: 14, armorMin: 11, armorMax: 17,
      xp: 75, eddies: 48, ascii: "=[o_o]= [Hunt]",
      actions: [
        { weight: 45, name: "Precision Rifle", kind: "ATTACK", dmgMin: 13, dmgMax: 19, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Thermal Grenade", kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 25, name: "Roof Camo",       kind: "DEFEND", armorMin: 10, armorMax: 15, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "tyger_blitzer", name: "Tyger Claws Blitzer", aliases: ["Blitzer", "Sobotka"], faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 105, hpMin: 90, hpMax: 120, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 130, eddies: 95, ascii: "<<o_o>> [Bltz]",
      actions: [
        { weight: 40, name: "Sandevistan Rush", kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart-Link Volley", kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Kerenzikov Dodge",  kind: "DEFEND", armorMin: 12, armorMax: 18, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hiroto_saiki", name: "Hiroto Saiki", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 135, hpMin: 118, hpMax: 152, armorBase: 22, armorMin: 18, armorMax: 26,
      xp: 180, eddies: 145, ascii: "{o_O} [Saiki]",
      portraitAsset: "enemies/tyger_claws/portraits/hiroto_saiki_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Pinewood Katana Flurry", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart Pistol Lock",      kind: "ATTACK", dmgMin: 11, dmgMax: 15, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Neon Counter-Stance",    kind: "DEFEND", armorMin: 14, armorMax: 20, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "keisuke_kagawa", name: "Keisuke Kagawa", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 142, hpMin: 125, hpMax: 160, armorBase: 24, armorMin: 19, armorMax: 29,
      xp: 185, eddies: 150, ascii: "{O_o} [Kagawa]",
      portraitAsset: "enemies/tyger_claws/portraits/keisuke_kagawa_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Backroom SMG Sweep", kind: "ATTACK", dmgMin: 5, dmgMax: 7, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Yakuza Blade Draw",  kind: "ATTACK", dmgMin: 12, dmgMax: 17, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Barroom Guard",      kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "jotaro_shobo", name: "Jotaro Shobo", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 165, hpMin: 148, hpMax: 182, armorBase: 30, armorMin: 25, armorMax: 35,
      xp: 220, eddies: 190, ascii: "{O_O} [Shobo]",
      portraitAsset: "enemies/tyger_claws/portraits/jotaro_shobo_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "BD Torture Shock", kind: "DAEMON", dmgMin: 11, dmgMax: 17, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Guard Summon",     kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Katana Execute",   kind: "ATTACK", dmgMin: 16, dmgMax: 23, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },

    // ========================================================================
    // MILITECH (Act 1-3)
    // ========================================================================
    {
      id: "militech_trooper", name: "Militech Trooper", faction: "Militech", tier: "NORM", act: 1, augmented: false,
      hpBase: 48, hpMin: 40, hpMax: 56, armorBase: 15, armorMin: 12, armorMax: 18,
      xp: 50, eddies: 30, ascii: "[===] [Mil]",
      actions: [
        { weight: 45, name: "Ajax Rifle",     kind: "ATTACK", dmgMin: 5, dmgMax: 7, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Tactical Cover", kind: "DEFEND", armorMin: 8, armorMax: 13, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Flashbang",      kind: "DAEMON", dmgMin: 5, dmgMax: 8, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "explode", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "militech_drone", name: "Militech Combat Drone", faction: "Militech", tier: "NORM", act: 1, augmented: true,
      hpBase: 32, hpMin: 27, hpMax: 37, armorBase: 15, armorMin: 12, armorMax: 18,
      xp: 40, eddies: 22, ascii: "[=o=] [Drone]",
      portraitAsset: "enemies/militech/portraits/security_turret_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Gatling Burst", kind: "ATTACK", dmgMin: 3, dmgMax: 5, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Self-Repair",   kind: "HEAL",   healMin: 6, healMax: 10, armorMin: 5, armorMax: 8, sfxEvent: "enemy_heal" },
        { weight: 20, name: "Target Lock",   kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "militech_heavy", name: "Militech Heavy Gunner", faction: "Militech", tier: "NORM", act: 2, augmented: true,
      hpBase: 82, hpMin: 70, hpMax: 94, armorBase: 25, armorMin: 20, armorMax: 30,
      xp: 85, eddies: 55, ascii: "[[O_O]] [Hvy]",
      actions: [
        { weight: 45, name: "HMG Suppression",  kind: "ATTACK", dmgMin: 3, dmgMax: 5, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Riot Shield",      kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Concussion Blast", kind: "ATTACK", dmgMin: 10, dmgMax: 14, hits: 1, actionFx: "explode", sfxEvent: "item_frag" }
      ]
    },
    {
      id: "militech_sniper", name: "Militech Sniper", faction: "Militech", tier: "NORM", act: 2, augmented: true,
      hpBase: 64, hpMin: 54, hpMax: 74, armorBase: 14, armorMin: 11, armorMax: 17,
      xp: 80, eddies: 50, ascii: "--[o_o] [M-Snp]",
      actions: [
        { weight: 45, name: "Achilles Tech Shot", kind: "ATTACK", dmgMin: 16, dmgMax: 24, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Optical Cloak",      kind: "DEFEND", armorMin: 10, armorMax: 16, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "EMP Round",          kind: "DAEMON", dmgMin: 10, dmgMax: 14, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "militech_minotaur", name: "Militech Minotaur Mech", faction: "Militech", tier: "ELITE", act: 3, augmented: true,
      hpBase: 210, hpMin: 185, hpMax: 235, armorBase: 50, armorMin: 42, armorMax: 58,
      xp: 300, eddies: 250, ascii: "[|M_M|] [Mech]",
      actions: [
        { weight: 35, name: "Autocannon",    kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Rocket Barrage", kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 3, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 35, name: "Armor Plating", kind: "DEFEND", armorMin: 20, armorMax: 30, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "meredith_stout", name: "Meredith Stout / Tactical Squad", faction: "Militech", tier: "BOSS", act: 1, augmented: false,
      hpBase: 175, hpMin: 155, hpMax: 195, armorBase: 35, armorMin: 29, armorMax: 41,
      xp: 250, eddies: 240, ascii: "{M_S} [Boss]",
      actions: [
        { weight: 35, name: "Squad Volley",     kind: "ATTACK", dmgMin: 5, dmgMax: 7, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Corpo Strike",     kind: "ATTACK", dmgMin: 15, dmgMax: 21, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Tactical Phalanx", kind: "DEFEND", armorMin: 18, armorMax: 26, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // ARASAKA (Act 1-3)
    // ========================================================================
    {
      id: "arasaka_guard", name: "Arasaka Guard", faction: "Arasaka", tier: "NORM", act: 1, augmented: false,
      hpBase: 52, hpMin: 44, hpMax: 60, armorBase: 16, armorMin: 13, armorMax: 19,
      xp: 55, eddies: 35, ascii: "[o_o] [Aras]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_guard_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Masamune Burst", kind: "ATTACK", dmgMin: 3, dmgMax: 5, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Ballistic Vest", kind: "DEFEND", armorMin: 10, armorMax: 15, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Baton Strike",   kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "arasaka_enforcer", name: "Arasaka Armored Enforcer", aliases: ["Arasaka Enforcer"], faction: "Arasaka", tier: "ELITE", act: 1, augmented: true,
      hpBase: 118, hpMin: 100, hpMax: 135, armorBase: 26, armorMin: 20, armorMax: 32,
      xp: 145, eddies: 115, ascii: "[[o_o]] [Enf]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_guard_02_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Shingen Smart Burst", kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Arasaka Riot Wall",   kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shock Baton Slam",    kind: "DAEMON", dmgMin: 9, dmgMax: 13, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "arasaka_heavy_mech", name: "Arasaka Heavy Mech", faction: "Arasaka", tier: "BOSS", act: 1, augmented: true,
      hpBase: 215, hpMin: 190, hpMax: 240, armorBase: 46, armorMin: 38, armorMax: 54,
      xp: 280, eddies: 240, ascii: "[|A_M|] [MECH]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_heavy_mech_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Lobby Autocannon",    kind: "ATTACK", dmgMin: 8, dmgMax: 11, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "EMP Shockwave",       kind: "DAEMON", dmgMin: 11, dmgMax: 16, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Titanium Bulwark",    kind: "DEFEND", armorMin: 22, armorMax: 34, buffDmgMin: 2, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "arasaka_netrunner", name: "Arasaka Netrunner", faction: "Arasaka", tier: "NORM", act: 2, augmented: true,
      hpBase: 66, hpMin: 56, hpMax: 76, armorBase: 12, armorMin: 9, armorMax: 15,
      xp: 90, eddies: 60, ascii: "{o.o} [A-Net]",
      actions: [
        { weight: 35, name: "Cyberware Malfunction", kind: "DAEMON", dmgMin: 6, dmgMax: 9, hits: 1, stripArmor: 8, status: "MALFUNCTION", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Memory Wipe",           kind: "DAEMON", armorMin: 10, armorMax: 15, discardCard: 1, sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Synapse Burn",          kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "arasaka_robot", name: "Arasaka Robot (R-12)", faction: "Arasaka", tier: "NORM", act: 2, augmented: true,
      hpBase: 78, hpMin: 66, hpMax: 90, armorBase: 24, armorMin: 20, armorMax: 28,
      xp: 85, eddies: 52, ascii: "[=O=] [A-Bot]",
      actions: [
        { weight: 45, name: "Smart Salvo",      kind: "ATTACK", dmgMin: 4, dmgMax: 6, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Optical Scan",     kind: "BUFF",   buffDmgPct: 0.25, armorMin: 10, armorMax: 15, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Reactive Plating", kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "arasaka_specops", name: "Arasaka Elite Spec-Ops", faction: "Arasaka", tier: "NORM", act: 3, augmented: true,
      hpBase: 90, hpMin: 76, hpMax: 104, armorBase: 25, armorMin: 20, armorMax: 30,
      xp: 110, eddies: 70, ascii: "-(o_o)- [Aras]",
      actions: [
        { weight: 45, name: "High-Frequency Blade", kind: "ATTACK", dmgMin: 15, dmgMax: 21, hits: 1, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 35, name: "Tactical Smoke",       kind: "DEFEND", armorMin: 12, armorMax: 18, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Shuriken Fan",         kind: "ATTACK", dmgMin: 5, dmgMax: 7, hits: 3, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "arasaka_juggernaut", name: "Arasaka Juggernaut", faction: "Arasaka", tier: "NORM", act: 3, augmented: true,
      hpBase: 120, hpMin: 102, hpMax: 138, armorBase: 38, armorMin: 32, armorMax: 44,
      xp: 135, eddies: 90, ascii: "[[X_X]] [Jugg]",
      actions: [
        { weight: 40, name: "Defender LMG",          kind: "ATTACK", dmgMin: 4, dmgMax: 6, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Heavy Arasaka Plating", kind: "DEFEND", armorMin: 18, armorMax: 26, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shield Bash",           kind: "ATTACK", dmgMin: 14, dmgMax: 19, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "sandayu_oda", name: "Sandayu Oda", faction: "Arasaka", tier: "ELITE", act: 2, augmented: true,
      hpBase: 220, hpMin: 195, hpMax: 245, armorBase: 35, armorMin: 29, armorMax: 41,
      xp: 320, eddies: 280, ascii: "<{x_x}> [Oda]",
      actions: [
        { weight: 35, name: "Active Camo", kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 35, name: "Smart SMG",   kind: "ATTACK", dmgMin: 3, dmgMax: 5, hits: 5, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Mantis Leap", kind: "ATTACK", dmgMin: 23, dmgMax: 32, hits: 1, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "adam_smasher", name: "Adam Smasher", faction: "Arasaka", tier: "BOSS", act: 3, augmented: true,
      hpBase: 450, hpMin: 405, hpMax: 495, armorBase: 80, armorMin: 70, armorMax: 90,
      xp: 800, eddies: 750, ascii: "[==[X_X]==] [SMASH]",
      actions: [
        { weight: 35, name: "Missile Pods",    kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 4, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 30, name: "Sandevistan Slam", kind: "ATTACK", dmgMin: 28, dmgMax: 40, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Adamant Plating", kind: "DEFEND", armorMin: 30, armorMax: 45, buffDmgMin: 4, buffDmgMax: 4, sfxEvent: "enemy_buff" }
      ]
    },

    // ========================================================================
    // CYBERPSYCHO & ANIMALS (Act 1-2)
    // ========================================================================
    {
      id: "lt_mower", name: "Cyberpsycho: Lt. Mower", faction: "Cyberpsycho", tier: "ELITE", act: 1, augmented: true,
      hpBase: 95, hpMin: 80, hpMax: 110, armorBase: 20, armorMin: 16, armorMax: 24,
      xp: 120, eddies: 85, ascii: "<<[\\o/]>> [Psy]",
      actions: [
        { weight: 35, name: "Sandevistan Dash", kind: "ATTACK", dmgMin: 10, dmgMax: 15, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 35, name: "EMP Wave",         kind: "DAEMON", dmgMin: 6, dmgMax: 10, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Mantis Evade",     kind: "DEFEND", armorMin: 10, armorMax: 16, dmgMin: 3, dmgMax: 5, hits: 2, actionFx: "blood", sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "animals_bouncer", name: "Animals Bouncer", faction: "Animals", tier: "NORM", act: 2, augmented: true,
      hpBase: 75, hpMin: 64, hpMax: 86, armorBase: 12, armorMin: 9, armorMax: 15,
      xp: 80, eddies: 45, ascii: "( O_O ) [Anim]",
      actions: [
        { weight: 30, name: "Juice Up",          kind: "BUFF",   buffDmgMin: 3, buffDmgMax: 5, armorMin: 8, armorMax: 12, sfxEvent: "enemy_buff" },
        { weight: 40, name: "Crushing Haymaker", kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Bear Hug",          kind: "ATTACK", dmgMin: 12, dmgMax: 16, hits: 1, armorMin: 6, armorMax: 10, actionFx: "impact", sfxEvent: "enemy_attack" }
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
