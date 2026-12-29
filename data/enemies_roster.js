// ============================================================================
// NIGHT CITY SLAY // ENEMY ROSTER & ACTION ROLL POOLS (data/enemies_roster.js)
// Pure data module — all 32 CP - MDS combatants + Act 1 named quest bosses.
// Balance Pass: Act 1 Enemy HP/Armor/Intents scaled -25% (0.75x) for smoother Act 1 pacing; Act 2-3 unchanged.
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
      portraitAsset: "enemies/scavengers/portraits/scavenger_rat_enemy_sprite_side-by-side_56x20.json",
      hpBase: 38, hpMin: 32, hpMax: 45, armorBase: 0, armorMin: 0, armorMax: 3,
      xp: 15, eddies: 8, ascii: "(x_o) [Scav]",
      actions: [
        { weight: 45, name: "Scrap Volley",   kind: "ATTACK", dmgMin: 3, dmgMax: 6, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Desperate Rush", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Salvage Cover",  kind: "DEFEND", armorMin: 6, armorMax: 10, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_butcher", name: "Scav Butcher", faction: "Scavengers", tier: "NORM", act: 1, augmented: false,
      hpBase: 43, hpMin: 36, hpMax: 50, armorBase: 0, armorMin: 0, armorMax: 4,
      xp: 18, eddies: 9, ascii: "c(x_x)o [Scav]",
      portraitAsset: "enemies/scavengers/portraits/scavenger_vulture_enemy_sprite_side-by-side_56x20.json",
      actions: [
        { weight: 40, name: "Cleaver Slash",   kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 1, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Harvest Organs",  kind: "ATTACK", dmgMin: 8, dmgMax: 11, hits: 1, stealEddiesMin: 3, stealEddiesMax: 7, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Butcher's Guard", kind: "DEFEND", armorMin: 7, armorMax: 11, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_netrunner", name: "Scav Netrunner", faction: "Scavengers", tier: "NORM", act: 1, augmented: true,
      hpBase: 36, hpMin: 30, hpMax: 42, armorBase: 4, armorMin: 2, armorMax: 7,
      xp: 20, eddies: 11, ascii: "[x.o] [S-Net]",
      portraitAsset: "enemies/scavengers/portraits/scavenger_netrunner_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Scrap Short Circuit", kind: "DAEMON", dmgMin: 6, dmgMax: 10, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Ping Target",         kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Proxy Firewall",      kind: "DEFEND", armorMin: 7, armorMax: 11, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "scav_sniper", name: "Scav Sniper", faction: "Scavengers", tier: "NORM", act: 2, augmented: false,
      hpBase: 72, hpMin: 60, hpMax: 84, armorBase: 9, armorMin: 6, armorMax: 12,
      xp: 28, eddies: 16, ascii: "--o[x_x] [Snp]",
      portraitAsset: "enemies/scavengers/portraits/scavenger_sniper_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Aimed Scrap Rifle", kind: "ATTACK", dmgMin: 16, dmgMax: 26, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Smoke Reposition",  kind: "DEFEND", armorMin: 12, armorMax: 20, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Suppressing Shot",  kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "bullet", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "peter_upmann", name: "Peter Upmann (Scav Ripper)", aliases: ["Peter Upmann"], faction: "Scavengers", tier: "ELITE", act: 1, augmented: true,
      hpBase: 118, hpMin: 101, hpMax: 135, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 62, eddies: 45, ascii: "<[X_X]> [Upm]",
      portraitAsset: "enemies/scavengers/portraits/peter_upmann_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Cyber-Cleaver Frenzy", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Painkiller Heal",      kind: "HEAL",   healMin: 11, healMax: 16, armorMin: 7, armorMax: 7, sfxEvent: "enemy_heal" },
        { weight: 30, name: "Ripper Guard",         kind: "DEFEND", armorMin: 14, armorMax: 20, counter: 4, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "cyber_butcher", name: "Cyber-Butcher", faction: "Scavengers", tier: "BOSS", act: 1, augmented: true,
      hpBase: 144, hpMin: 126, hpMax: 162, armorBase: 20, armorMin: 16, armorMax: 25,
      xp: 85, eddies: 65, ascii: "[[X_X]] [Btch]",
      portraitAsset: "enemies/scavengers/portraits/cyber_butcher_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "HMG Ripper Burst",   kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Butcher's Cleave",   kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Chrome Adrenaline",  kind: "DEFEND", armorMin: 14, armorMax: 20, healMin: 7, healMax: 11, sfxEvent: "enemy_heal" }
      ]
    },

    // ========================================================================
    // MAELSTROM (Act 1)
    // ========================================================================
    {
      id: "maelstrom_grunt", name: "Maelstrom Grunt", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 47, hpMin: 39, hpMax: 56, armorBase: 9, armorMin: 7, armorMax: 11,
      xp: 20, eddies: 11, ascii: "(o_O) [Mael]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_goon_enemy_sprite_side-by-side_56x20.json",
      actions: [
        { weight: 45, name: "Submachine Burst", kind: "ATTACK", dmgMin: 2, dmgMax: 4, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Chrome Plating",   kind: "DEFEND", armorMin: 6, armorMax: 10, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Reckless Charge",  kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "maelstrom_netrunner", name: "Maelstrom Netrunner", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 40, hpMin: 34, hpMax: 47, armorBase: 6, armorMin: 3, armorMax: 8,
      xp: 24, eddies: 14, ascii: "[o.O] [M-Net]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_codefreak_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Overheat Daemon",  kind: "DAEMON", dmgMin: 4, dmgMax: 9, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Ping Target",      kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Subdermal Shield", kind: "DEFEND", armorMin: 7, armorMax: 11, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "maelstrom_berserker", name: "Maelstrom Berserker", faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 62, hpMin: 52, hpMax: 72, armorBase: 14, armorMin: 10, armorMax: 16,
      xp: 28, eddies: 16, ascii: "\\(O_O)/ [Brsk]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_berserker_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Mantis Charge",  kind: "ATTACK", dmgMin: 10, dmgMax: 16, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Pain Editor",    kind: "DEFEND", armorMin: 8, armorMax: 14, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Berserk Flurry", kind: "ATTACK", dmgMin: 6, dmgMax: 8, hits: 2, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "maelstrom_psycho", name: "Maelstrom Psycho", aliases: ["Maelstrom Maniac"], faction: "Maelstrom", tier: "NORM", act: 1, augmented: true,
      hpBase: 52, hpMin: 44, hpMax: 60, armorBase: 11, armorMin: 9, armorMax: 14,
      xp: 22, eddies: 12, ascii: "(o.o.o) [Mael]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_fiend_enemy_sprite_side-by-side_56x20.json",
      actions: [
        { weight: 40, name: "Berserk Frenzy", kind: "ATTACK", dmgMin: 2, dmgMax: 4, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Overheat Blast", kind: "DAEMON", dmgMin: 4, dmgMax: 8, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Brace",   kind: "DEFEND", armorMin: 8, armorMax: 12, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "dum_dum", name: "Dum Dum", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 124, hpMin: 106, hpMax: 141, armorBase: 25, armorMin: 20, armorMax: 29,
      xp: 70, eddies: 55, ascii: "[o_O_o] [Dum]",
      portraitAsset: "enemies/maelstrom/portraits/dum_dum_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Doom Doom Revolver", kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Black Lace Boost",   kind: "BUFF",   buffDmgMin: 3, buffDmgMax: 6, armorMin: 9, armorMax: 9, sfxEvent: "enemy_buff" },
        { weight: 30, name: "Kevlar Stance",      kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hans_otto", name: "Hans Otto", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 110, hpMin: 96, hpMax: 126, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 60, eddies: 42, ascii: "[o_X] [Hans]",
      portraitAsset: "enemies/maelstrom/portraits/hans_otto_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Clinic Saw Strike", kind: "ATTACK", dmgMin: 10, dmgMax: 16, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Stim Patch",        kind: "HEAL",   healMin: 10, healMax: 16, armorMin: 7, armorMax: 11, sfxEvent: "enemy_heal" },
        { weight: 25, name: "Chrome Lock",       kind: "DEFEND", armorMin: 11, armorMax: 16, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "othmar_brasi", name: "Othmar Brasi", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 115, hpMin: 99, hpMax: 130, armorBase: 20, armorMin: 16, armorMax: 25,
      xp: 62, eddies: 46, ascii: "[o_O] [Brasi]",
      portraitAsset: "enemies/maelstrom/portraits/othmar_brasi_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Maelstrom Shotgun", kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Black Lace Surge",  kind: "BUFF",   buffDmgMin: 2, buffDmgMax: 4, armorMin: 9, armorMax: 14, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Iron Brace",        kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "brandon_frost", name: "Brandon Frost", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 164, hpMin: 144, hpMax: 182, armorBase: 29, armorMin: 22, armorMax: 36,
      xp: 95, eddies: 78, ascii: "<[O_O]> [Frost]",
      portraitAsset: "enemies/maelstrom/portraits/brandon_frost_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Pulse Carbine Salvo", kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Thermal Overdrive",   kind: "DAEMON", dmgMin: 9, dmgMax: 14, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Fortress",     kind: "DEFEND", armorMin: 16, armorMax: 25, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "royce", name: "Royce", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 214, hpMin: 191, hpMax: 236, armorBase: 47, armorMin: 40, armorMax: 54,
      xp: 125, eddies: 105, ascii: "|[O_O]| [Boss]",
      portraitAsset: "enemies/maelstrom/portraits/royce_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Heavy Cannon",  kind: "ATTACK", dmgMin: 16, dmgMax: 24, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Thermal Laser", kind: "DAEMON", dmgMin: 11, dmgMax: 16, hits: 1, status: "BURN", statusStacks: 3, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Exo-Shield",    kind: "DEFEND", armorMin: 27, armorMax: 39, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // TYGER CLAWS (Act 1-2)
    // ========================================================================
    {
      id: "tyger_thug", name: "Tyger Claws Thug", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: false,
      portraitAsset: "enemies/tyger_claws/portraits/tyger_claws_thug_enemy_sprite_side-by-side_56x20.json",
      hpBase: 45, hpMin: 38, hpMax: 52, armorBase: 7, armorMin: 4, armorMax: 9,
      xp: 19, eddies: 10, ascii: ">[o_o]< [Tygr]",
      actions: [
        { weight: 45, name: "Smart SMG Burst", kind: "ATTACK", dmgMin: 2, dmgMax: 4, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Street Taunt",    kind: "DEFEND", armorMin: 6, armorMax: 10, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Quick Slash",     kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 1, status: "BLEED", statusStacks: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "tyger_racketeer", name: "Tyger Claws Racketeer", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: false,
      portraitAsset: "enemies/tyger_claws/portraits/tyger_claws_fang_enemy_sprite_side-by-side_56x20.json",
      hpBase: 50, hpMin: 42, hpMax: 57, armorBase: 9, armorMin: 7, armorMax: 11,
      xp: 22, eddies: 13, ascii: "/[o_o]\\ [Rack]",
      actions: [
        { weight: 45, name: "Katana Slash", kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Evasive Step", kind: "DEFEND", armorMin: 8, armorMax: 12, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Twin Kunai",   kind: "ATTACK", dmgMin: 4, dmgMax: 7, hits: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "tyger_netrunner", name: "Tyger Claws Netrunner", faction: "Tyger Claws", tier: "NORM", act: 1, augmented: true,
      hpBase: 45, hpMin: 38, hpMax: 52, armorBase: 6, armorMin: 3, armorMax: 8,
      xp: 25, eddies: 15, ascii: ">[o_o]< [T-Net]",
      portraitAsset: "enemies/tyger_claws/portraits/tyger_claws_adept_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Upload Short Circuit", kind: "DAEMON", dmgMin: 7, dmgMax: 11, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Ping + Shield",        kind: "DEFEND", armorMin: 7, armorMax: 11, buffDmgPct: 0.15, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Reboot Optics",        kind: "DAEMON", dmgMin: 4, dmgMax: 7, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "tyger_hunter", name: "Tyger Claws Hunter", faction: "Tyger Claws", tier: "NORM", act: 2, augmented: false,
      hpBase: 102, hpMin: 87, hpMax: 117, armorBase: 21, armorMin: 16, armorMax: 26,
      xp: 38, eddies: 24, ascii: "=[o_o]= [Hunt]",
      portraitAsset: "enemies/tyger_claws/portraits/tyger_claws_dragon_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Precision Rifle", kind: "ATTACK", dmgMin: 20, dmgMax: 28, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Thermal Grenade", kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 25, name: "Roof Camo",       kind: "DEFEND", armorMin: 15, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "tyger_blitzer", name: "Tyger Claws Blitzer", aliases: ["Blitzer"], faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 118, hpMin: 101, hpMax: 135, armorBase: 20, armorMin: 16, armorMax: 25,
      xp: 65, eddies: 48, ascii: "<<o_o>> [Bltz]",
      portraitAsset: "enemies/tyger_claws/portraits/tyger_clows_elite_10_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Sandevistan Rush", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart-Link Volley", kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Kerenzikov Dodge",  kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hiroto_saiki", name: "Hiroto Saiki", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 152, hpMin: 133, hpMax: 171, armorBase: 25, armorMin: 20, armorMax: 29,
      xp: 90, eddies: 72, ascii: "{o_O} [Saiki]",
      portraitAsset: "enemies/tyger_claws/portraits/hiroto_saiki_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Pinewood Katana Flurry", kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart Pistol Lock",      kind: "ATTACK", dmgMin: 12, dmgMax: 16, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Neon Counter-Stance",    kind: "DEFEND", armorMin: 16, armorMax: 22, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "keisuke_kagawa", name: "Keisuke Kagawa", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 160, hpMin: 141, hpMax: 180, armorBase: 27, armorMin: 21, armorMax: 33,
      xp: 92, eddies: 75, ascii: "{O_o} [Kagawa]",
      portraitAsset: "enemies/tyger_claws/portraits/keisuke_kagawa_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Backroom SMG Sweep", kind: "ATTACK", dmgMin: 6, dmgMax: 8, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Yakuza Blade Draw",  kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Barroom Guard",      kind: "DEFEND", armorMin: 16, armorMax: 25, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "jotaro_shobo", name: "Jotaro Shobo", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 186, hpMin: 166, hpMax: 205, armorBase: 34, armorMin: 28, armorMax: 39,
      xp: 110, eddies: 95, ascii: "{O_O} [Shobo]",
      portraitAsset: "enemies/tyger_claws/portraits/jotaro_shobo_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "BD Torture Shock", kind: "DAEMON", dmgMin: 12, dmgMax: 20, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Guard Summon",     kind: "DEFEND", armorMin: 18, armorMax: 27, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Katana Execute",   kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },

    // ========================================================================
    // MILITECH (Act 1-3)
    // ========================================================================
    {
      id: "militech_trooper", name: "Militech Trooper", faction: "Militech", tier: "NORM", act: 1, augmented: false,
      portraitAsset: "enemies/militech/portraits/militech_infantry_scout_enemy_sprite_side-by-side_56x20.json",
      hpBase: 54, hpMin: 45, hpMax: 63, armorBase: 16, armorMin: 14, armorMax: 20,
      xp: 25, eddies: 15, ascii: "[===] [Mil]",
      actions: [
        { weight: 45, name: "Ajax Rifle",     kind: "ATTACK", dmgMin: 6, dmgMax: 8, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Tactical Cover", kind: "DEFEND", armorMin: 9, armorMax: 15, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Flashbang",      kind: "DAEMON", dmgMin: 6, dmgMax: 9, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "explode", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "militech_drone", name: "Militech Combat Drone", faction: "Militech", tier: "NORM", act: 1, augmented: true,
      hpBase: 36, hpMin: 30, hpMax: 42, armorBase: 16, armorMin: 14, armorMax: 20,
      xp: 20, eddies: 11, ascii: "[=o=] [Drone]",
      portraitAsset: "enemies/militech/portraits/security_turret_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Gatling Burst", kind: "ATTACK", dmgMin: 3, dmgMax: 6, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Self-Repair",   kind: "HEAL",   healMin: 7, healMax: 11, armorMin: 6, armorMax: 9, sfxEvent: "enemy_heal" },
        { weight: 20, name: "Target Lock",   kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "militech_heavy", name: "Militech Heavy Gunner", faction: "Militech", tier: "NORM", act: 2, augmented: true,
      hpBase: 123, hpMin: 105, hpMax: 141, armorBase: 38, armorMin: 30, armorMax: 45,
      xp: 42, eddies: 28, ascii: "[[O_O]] [Hvy]",
      portraitAsset: "enemies/militech/portraits/militech_heavy_gunner_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/militech/portraits/militech_sniper_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/militech/portraits/militech_minotaur_mech_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Autocannon",    kind: "ATTACK", dmgMin: 27, dmgMax: 39, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Rocket Barrage", kind: "ATTACK", dmgMin: 9, dmgMax: 15, hits: 3, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 35, name: "Armor Plating", kind: "DEFEND", armorMin: 30, armorMax: 45, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "meredith_stout", name: "Meredith Stout / Tactical Squad", faction: "Militech", tier: "BOSS", act: 1, augmented: false,
      hpBase: 196, hpMin: 174, hpMax: 219, armorBase: 39, armorMin: 33, armorMax: 46,
      xp: 125, eddies: 120, ascii: "{M_S} [Boss]",
      portraitAsset: "enemies/militech/portraits/meredith_stout_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Squad Volley",     kind: "ATTACK", dmgMin: 6, dmgMax: 8, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Corpo Strike",     kind: "ATTACK", dmgMin: 16, dmgMax: 24, hits: 1, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Tactical Phalanx", kind: "DEFEND", armorMin: 20, armorMax: 29, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // ARASAKA (Act 1-3)
    // ========================================================================
    {
      id: "arasaka_guard", name: "Arasaka Guard", faction: "Arasaka", tier: "NORM", act: 1, augmented: false,
      hpBase: 58, hpMin: 50, hpMax: 68, armorBase: 18, armorMin: 15, armorMax: 21,
      xp: 28, eddies: 18, ascii: "[o_o] [Aras]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_guard_enemy_sprite_side-by-side_56x20.json",
      actions: [
        { weight: 45, name: "Masamune Burst", kind: "ATTACK", dmgMin: 3, dmgMax: 6, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Ballistic Vest", kind: "DEFEND", armorMin: 11, armorMax: 16, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Baton Strike",   kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "arasaka_enforcer", name: "Arasaka Armored Enforcer", aliases: ["Arasaka Enforcer"], faction: "Arasaka", tier: "ELITE", act: 1, augmented: true,
      hpBase: 133, hpMin: 112, hpMax: 152, armorBase: 29, armorMin: 22, armorMax: 36,
      xp: 72, eddies: 58, ascii: "[[o_o]] [Enf]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_armored_enforcer_hub_location_sprite_80x22.json",
      actions: [
        { weight: 40, name: "Shingen Smart Burst", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Arasaka Riot Wall",   kind: "DEFEND", armorMin: 16, armorMax: 25, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shock Baton Slam",    kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "arasaka_heavy_mech", name: "Arasaka Heavy Mech", faction: "Arasaka", tier: "BOSS", act: 1, augmented: true,
      hpBase: 242, hpMin: 214, hpMax: 270, armorBase: 52, armorMin: 43, armorMax: 61,
      xp: 140, eddies: 120, ascii: "[|A_M|] [MECH]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_heavy_mech_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Lobby Autocannon",    kind: "ATTACK", dmgMin: 9, dmgMax: 12, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "EMP Shockwave",       kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Titanium Bulwark",    kind: "DEFEND", armorMin: 25, armorMax: 38, buffDmgMin: 2, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "arasaka_netrunner", name: "Arasaka Netrunner", faction: "Arasaka", tier: "NORM", act: 2, augmented: true,
      hpBase: 99, hpMin: 84, hpMax: 114, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 45, eddies: 30, ascii: "{o.o} [A-Net]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_netrunner_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/arasaka/portraits/arasaka_security_robot_r-12_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/arasaka/portraits/arasaka_elite_spec-ops_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/arasaka/portraits/arasaka_juggernaut_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/arasaka/portraits/sandayu_oda_enemy_sprite_full-width_stacked_80x22.json",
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
      portraitAsset: "enemies/arasaka/portraits/adam_smasher_enemy_sprite_full-width_stacked_80x22.json",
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
      id: "lt_mower", name: "Cyberpsycho: Lt. Mower", aliases: ["Lt. Mower"], faction: "Cyberpsycho", tier: "ELITE", act: 1, augmented: true,
      hpBase: 106, hpMin: 90, hpMax: 124, armorBase: 22, armorMin: 18, armorMax: 27,
      xp: 60, eddies: 42, ascii: "<<[\\o/]>> [Psy]",
      portraitAsset: "enemies/militech/portraits/lt-_mower_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Sandevistan Dash", kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 35, name: "EMP Wave",         kind: "DAEMON", dmgMin: 7, dmgMax: 11, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Mantis Evade",     kind: "DEFEND", armorMin: 11, armorMax: 18, dmgMin: 3, dmgMax: 6, hits: 2, actionFx: "blood", sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "animals_bouncer", name: "Animals Bouncer", faction: "Animals", tier: "NORM", act: 2, augmented: true,
      portraitAsset: "enemies/animals/portraits/animals_bouncer_enemy_sprite_side-by-side_56x20.json",
      hpBase: 112, hpMin: 96, hpMax: 129, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 40, eddies: 22, ascii: "( O_O ) [Anim]",
      actions: [
        { weight: 30, name: "Juice Up",          kind: "BUFF",   buffDmgMin: 4, buffDmgMax: 8, armorMin: 12, armorMax: 18, sfxEvent: "enemy_buff" },
        { weight: 40, name: "Crushing Haymaker", kind: "ATTACK", dmgMin: 27, dmgMax: 39, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Bear Hug",          kind: "ATTACK", dmgMin: 18, dmgMax: 24, hits: 1, armorMin: 9, armorMax: 15, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },

    // ========================================================================
    // NEW ACT 1 CYBERPSYCHOS, ORGANIZED CRIME & GIG BOSSES (UPLOADED ART)
    // ========================================================================
    {
      id: "matt_liaw", name: "Matt Liaw", aliases: ["Cyberpsycho: Matt Liaw"], faction: "Militech", tier: "BOSS", act: 1, augmented: true,
      hpBase: 131, hpMin: 116, hpMax: 146, armorBase: 24, armorMin: 20, armorMax: 28,
      xp: 80, eddies: 58, ascii: "<<[M_L]>> [Psy]",
      portraitAsset: "enemies/militech/portraits/matt_liaw_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Militech Precision Shot", kind: "ATTACK", dmgMin: 11, dmgMax: 17, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Overwatch Suppression",   kind: "ATTACK", dmgMin: 4, dmgMax: 7, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Combat Stim Brace",       kind: "DEFEND", armorMin: 14, armorMax: 20, healMin: 6, healMax: 10, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "alec_johnson", name: "Alec Johnson", aliases: ["Cyberpsycho: Alec Johnson"], faction: "Militech", tier: "BOSS", act: 1, augmented: true,
      hpBase: 140, hpMin: 124, hpMax: 155, armorBase: 26, armorMin: 21, armorMax: 30,
      xp: 85, eddies: 62, ascii: "<<[A_J]>> [Psy]",
      portraitAsset: "enemies/militech/portraits/alec_johnson_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Mantis Blitz",      kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Optical Shockwave", kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Chrome Surge",      kind: "DEFEND", armorMin: 14, armorMax: 20, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "lely_hein", name: "Lely Hein", aliases: ["Cyberpsycho: Lely Hein"], faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 134, hpMin: 118, hpMax: 148, armorBase: 22, armorMin: 18, armorMax: 27,
      xp: 82, eddies: 60, ascii: "<<[L_H]>> [Psy]",
      portraitAsset: "enemies/maelstrom/portraits/lely_hein_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Rail Tech Burst", kind: "ATTACK", dmgMin: 8, dmgMax: 11, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Arc Discharge",   kind: "DAEMON", dmgMin: 9, dmgMax: 14, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Railroad Cover",  kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "ellis_carter", name: "Ellis Carter", aliases: ["Cyberpsycho: Ellis Carter"], faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 144, hpMin: 128, hpMax: 160, armorBase: 27, armorMin: 22, armorMax: 32,
      xp: 88, eddies: 65, ascii: "<<[E_C]>> [Psy]",
      portraitAsset: "enemies/maelstrom/portraits/ellis_carter_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Carnage Shotgun Blast", kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Berserk Cleave",        kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 25, name: "Black Lace Overdose",   kind: "BUFF",   buffDmgMin: 3, buffDmgMax: 4, armorMin: 12, armorMax: 18, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "the_twins", name: "The Twins (Esoterica Champs)", aliases: ["The Twins", "Esoterica Twins"], faction: "Unaffiliated", tier: "BOSS", act: 1, augmented: true,
      hpBase: 146, hpMin: 131, hpMax: 161, armorBase: 20, armorMin: 15, armorMax: 24,
      xp: 85, eddies: 70, ascii: "(o_o)(o_o) [Twn]",
      portraitAsset: "enemies/unaffiliated/the_twins_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Synced Combo Flurry", kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 3, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Twin Uppercut",       kind: "ATTACK", dmgMin: 12, dmgMax: 17, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Mirrored Guard",      kind: "DEFEND", armorMin: 14, armorMax: 20, counter: 4, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "tom_ayer", name: "Tom Ayer", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 139, hpMin: 123, hpMax: 154, armorBase: 26, armorMin: 21, armorMax: 30,
      xp: 86, eddies: 68, ascii: "[O_O] [Ayer]",
      portraitAsset: "enemies/maelstrom/portraits/tom_ayer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Psalm Incendiary Burst", kind: "ATTACK", dmgMin: 4, dmgMax: 7, hits: 3, status: "BURN", statusStacks: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Thermal Rush",           kind: "DAEMON", dmgMin: 9, dmgMax: 14, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Dockyard Plating",       kind: "DEFEND", armorMin: 15, armorMax: 21, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "yelena_sidorova", name: "Yelena Sidorova", faction: "Scavengers", tier: "BOSS", act: 1, augmented: true,
      hpBase: 134, hpMin: 118, hpMax: 148, armorBase: 21, armorMin: 16, armorMax: 26,
      xp: 84, eddies: 66, ascii: "[X_o] [Yelena]",
      portraitAsset: "enemies/scavengers/portraits/yelena_sidorova_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Buzzsaw Cover-Piercer", kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 3, piercing: true, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Scav Shredder",         kind: "ATTACK", dmgMin: 10, dmgMax: 15, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Barricade Shield",      kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "gottfrid_persson", name: "Gottfrid & Fredrik Persson", aliases: ["Gottfrid Persson", "Fredrik Persson"], faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 111, hpMin: 96, hpMax: 126, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 64, eddies: 48, ascii: "[BD_X] [Persson]",
      portraitAsset: "enemies/maelstrom/portraits/gottfrid_persson_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "BD Neural Spike", kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Panic Sidearm",   kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Studio Lockdown", kind: "DEFEND", armorMin: 12, armorMax: 18, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "taki_kenmochi", name: "Taki Kenmochi", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 147, hpMin: 130, hpMax: 164, armorBase: 24, armorMin: 20, armorMax: 28,
      xp: 90, eddies: 72, ascii: "{T_K} [Taki]",
      portraitAsset: "enemies/tyger_claws/portraits/taki_kenmochi_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Smart Shingen Burst", kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Back-Alley Katana",   kind: "ATTACK", dmgMin: 12, dmgMax: 17, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Kabuki Guard",        kind: "DEFEND", armorMin: 15, armorMax: 21, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "jun_azegami", name: "Jun Azegami", faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 118, hpMin: 104, hpMax: 134, armorBase: 20, armorMin: 16, armorMax: 25,
      xp: 68, eddies: 52, ascii: "{J_A} [Jun]",
      portraitAsset: "enemies/tyger_claws/portraits/jun_azegami_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Crimson Katana Draw", kind: "ATTACK", dmgMin: 10, dmgMax: 16, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart Pistol Volley", kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Neon Evade",          kind: "DEFEND", armorMin: 12, armorMax: 18, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "kenji_sakura", name: "Kenji Sakura", faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 122, hpMin: 106, hpMax: 136, armorBase: 21, armorMin: 16, armorMax: 26,
      xp: 70, eddies: 54, ascii: "{K_S} [Kenji]",
      portraitAsset: "enemies/tyger_claws/portraits/kenji_sakura_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Portside SMG Sweep", kind: "ATTACK", dmgMin: 4, dmgMax: 7, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Wakizashi Slash",    kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 25, name: "Smuggler Brace",     kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "marcus_ichida", name: "Marcus Ichida", faction: "Tyger Claws", tier: "BOSS", act: 1, augmented: true,
      hpBase: 154, hpMin: 136, hpMax: 171, armorBase: 26, armorMin: 21, armorMax: 30,
      xp: 92, eddies: 75, ascii: "{M_I} [Ichida]",
      portraitAsset: "enemies/tyger_claws/portraits/marcus_ichida_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Aoba Katana Storm", kind: "ATTACK", dmgMin: 8, dmgMax: 11, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Optics Disruptor",  kind: "DAEMON", dmgMin: 8, dmgMax: 11, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Dragon Stance",     kind: "DEFEND", armorMin: 16, armorMax: 22, counter: 4, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // ACT 2 GANGS & NAMED BOSSES (6TH STREET, ANIMALS, KANG TAO, VALENTINOS, WRAITHS)
    // ========================================================================
    {
      id: "mantis_blade_assassin", name: "Mantis Blade Assassin", faction: "Arasaka", tier: "ELITE", act: 2, augmented: true,
      hpBase: 210, hpMin: 185, hpMax: 235, armorBase: 34, armorMin: 28, armorMax: 40,
      xp: 100, eddies: 82, ascii: "<<A_X>> [Assn]",
      portraitAsset: "enemies/arasaka/portraits/mantis_blade_assassin_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Highway Mantis Leap", kind: "ATTACK", dmgMin: 14, dmgMax: 21, hits: 2, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Optic Camo Dodge",    kind: "DEFEND", armorMin: 22, armorMax: 32, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Cyber-Execution",     kind: "ATTACK", dmgMin: 26, dmgMax: 36, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "sixth_street_grunt", name: "6th Street Veteran", faction: "6th Street", tier: "NORM", act: 2, augmented: false,
      hpBase: 92, hpMin: 78, hpMax: 106, armorBase: 20, armorMin: 16, armorMax: 24,
      xp: 38, eddies: 24, ascii: "[6TH] [Vet]",
      portraitAsset: "enemies/6th_street/portraits/6th_street_m_unit_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Copperhead Burst", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Patriot Cover",    kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Frag Toss",        kind: "ATTACK", dmgMin: 15, dmgMax: 21, hits: 1, actionFx: "explode", sfxEvent: "item_frag" }
      ]
    },
    {
      id: "captain_sherman", name: "6th Street Gang Leader", aliases: ["Captain Sherman"], faction: "6th Street", tier: "BOSS", act: 2, augmented: true,
      hpBase: 275, hpMin: 245, hpMax: 305, armorBase: 48, armorMin: 40, armorMax: 56,
      xp: 125, eddies: 105, ascii: "[6★6] [Shrm]",
      portraitAsset: "enemies/6th_street/portraits/captain_sherman_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Divided Smart Salvo", kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 3, status: "CONTAGION", statusStacks: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Tactical Barrage",    kind: "ATTACK", dmgMin: 22, dmgMax: 32, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Militia Fortify",     kind: "DEFEND", armorMin: 28, armorMax: 40, buffDmgMin: 3, buffDmgMax: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "lucius_thoran", name: "Lucius Thoran", faction: "6th Street", tier: "ELITE", act: 2, augmented: true,
      hpBase: 215, hpMin: 190, hpMax: 240, armorBase: 38, armorMin: 32, armorMax: 44,
      xp: 98, eddies: 82, ascii: "[6_L] [Thrn]",
      portraitAsset: "enemies/6th_street/portraits/lucius_thoran_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Heavy Rifle Volley", kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Officer Rally",      kind: "BUFF",   buffDmgMin: 4, buffDmgMax: 6, armorMin: 18, armorMax: 26, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Kevlar Wall",        kind: "DEFEND", armorMin: 24, armorMax: 34, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "blake_croyle", name: "Blake Croyle", faction: "Animals", tier: "ELITE", act: 1, augmented: true,
      hpBase: 180, hpMin: 159, hpMax: 201, armorBase: 24, armorMin: 20, armorMax: 28,
      xp: 105, eddies: 88, ascii: "(B_C) [Anim]",
      portraitAsset: "enemies/animals/portraits/blake_croyle_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Gorilla Slam",  kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Juice Overdrive", kind: "BUFF", buffDmgMin: 4, buffDmgMax: 5, healMin: 9, healMax: 14, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Steel Guard",   kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "sasquatch", name: "Matilda K. Rose (Sasquatch)", aliases: ["Sasquatch"], faction: "Animals", tier: "BOSS", act: 2, augmented: true,
      hpBase: 390, hpMin: 350, hpMax: 430, armorBase: 56, armorMin: 46, armorMax: 66,
      xp: 185, eddies: 165, ascii: "[[SASQ]] [BOSS]",
      portraitAsset: "enemies/animals/portraits/sasquatch_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Sasquatch Hammer Smash", kind: "ATTACK", dmgMin: 30, dmgMax: 44, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Juice Injection",        kind: "HEAL",   healMin: 26, healMax: 38, buffDmgMin: 4, buffDmgMax: 6, sfxEvent: "enemy_heal" },
        { weight: 30, name: "Juggernaut Charge",      kind: "DEFEND", armorMin: 32, armorMax: 46, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "kang_tao_operator", name: "Kang Tao Operator", faction: "Kang Tao", tier: "NORM", act: 2, augmented: true,
      hpBase: 98, hpMin: 84, hpMax: 112, armorBase: 26, armorMin: 20, armorMax: 32,
      xp: 42, eddies: 28, ascii: "[K_T] [Oper]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_m_unit_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "G-58 Dian Smart Burst", kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Corpo Shielding",       kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Smart Lock Daemon",     kind: "DAEMON", dmgMin: 10, dmgMax: 16, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "wyvern_drone", name: "Kang Tao Wyvern Drone", aliases: ["Wyvern Drone"], faction: "Kang Tao", tier: "ELITE", act: 2, augmented: true,
      hpBase: 195, hpMin: 170, hpMax: 220, armorBase: 44, armorMin: 36, armorMax: 52,
      xp: 96, eddies: 80, ascii: "<=W=> [Drone]",
      portraitAsset: "enemies/kang_tao/portraits/wyvern_drone_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Twin Aerial Autocannon", kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "EMP Payload",            kind: "DAEMON", dmgMin: 14, dmgMax: 20, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Nano-Repair Shell",      kind: "HEAL",   healMin: 16, healMax: 24, armorMin: 18, armorMax: 26, sfxEvent: "enemy_heal" }
      ]
    },
    {
      id: "militech_griffin", name: "Militech Griffin Mech", aliases: ["Militech Griffin"], faction: "Militech", tier: "ELITE", act: 2, augmented: true,
      hpBase: 265, hpMin: 235, hpMax: 295, armorBase: 58, armorMin: 48, armorMax: 68,
      xp: 120, eddies: 98, ascii: "[|G_M|] [Mech]",
      portraitAsset: "enemies/militech/portraits/militech_griffin_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Griffin Autocannon", kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Micro-Missile Pod",  kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 3, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 30, name: "Reactive Armor",     kind: "DEFEND", armorMin: 28, armorMax: 42, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "peter_sampson", name: "Peter Sampson", faction: "Militech", tier: "BOSS", act: 2, augmented: true,
      hpBase: 260, hpMin: 232, hpMax: 288, armorBase: 44, armorMin: 36, armorMax: 52,
      xp: 118, eddies: 98, ascii: "[P_S] [Corp]",
      portraitAsset: "enemies/militech/portraits/peter_sampson_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Corpo Sidearm Burst", kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Tactical Flash",      kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Executive Guard",     kind: "DEFEND", armorMin: 24, armorMax: 36, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "jeremiah_grayson", name: "Jeremiah Grayson", faction: "Maelstrom", tier: "BOSS", act: 2, augmented: true,
      hpBase: 295, hpMin: 265, hpMax: 325, armorBase: 50, armorMin: 42, armorMax: 58,
      xp: 140, eddies: 125, ascii: "[J_G] [Boss]",
      portraitAsset: "enemies/maelstrom/portraits/jeremiah_grayson_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Malorian Hand Cannon", kind: "ATTACK", dmgMin: 24, dmgMax: 36, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Ebunike Crossfire",    kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Smasher's Chrome",     kind: "DEFEND", armorMin: 28, armorMax: 42, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "woodman", name: "Oswald \"Woodman\" Forrest", aliases: ["Woodman"], faction: "Tyger Claws", tier: "BOSS", act: 2, augmented: true,
      hpBase: 265, hpMin: 238, hpMax: 292, armorBase: 40, armorMin: 34, armorMax: 46,
      xp: 120, eddies: 100, ascii: "{W_M} [Clouds]",
      portraitAsset: "enemies/tyger_claws/portraits/woodman_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Ajax Suppression",  kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Clouds Breach Hack", kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "MALFUNCTION", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Backroom Barricade", kind: "DEFEND", armorMin: 24, armorMax: 34, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "maiko_maeda", name: "Maiko Maeda", faction: "Tyger Claws", tier: "BOSS", act: 2, augmented: true,
      hpBase: 255, hpMin: 228, hpMax: 282, armorBase: 38, armorMin: 32, armorMax: 44,
      xp: 118, eddies: 105, ascii: "{M_M} [Maiko]",
      portraitAsset: "enemies/tyger_claws/portraits/maiko_maeda_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Death & Taxes Twin Shot", kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 2, status: "CONTAGION", statusStacks: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Doll-Chip Reflexes",      kind: "DEFEND", armorMin: 24, armorMax: 34, counter: 6, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Penthouse Katana",        kind: "ATTACK", dmgMin: 20, dmgMax: 28, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "valentinos_brawler", name: "Valentinos Gunner", faction: "Valentinos", tier: "NORM", act: 2, augmented: false,
      hpBase: 90, hpMin: 76, hpMax: 104, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 36, eddies: 24, ascii: "<V_L> [Val]",
      portraitAsset: "enemies/valentinos/portraits/valentinos_m_unit_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Gold Pistol Volley", kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Barrio Hustle",      kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Machete Slash",      kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "cesar_diego_ruiz", name: "Cesar Diego Ruiz", faction: "Valentinos", tier: "BOSS", act: 2, augmented: true,
      hpBase: 268, hpMin: 240, hpMax: 296, armorBase: 36, armorMin: 28, armorMax: 44,
      xp: 120, eddies: 110, ascii: "<C_R> [Glen]",
      portraitAsset: "enemies/valentinos/portraits/cesar_diego_ruiz_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Glen Champion Combo", kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 2, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Haymaker Hook",       kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Boxing Counter",      kind: "DEFEND", armorMin: 22, armorMax: 32, counter: 8, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "wraith_raider", name: "Wraith Raider", aliases: ["Raffen Raider"], faction: "Wraiths", tier: "NORM", act: 2, augmented: false,
      hpBase: 94, hpMin: 80, hpMax: 108, armorBase: 20, armorMin: 16, armorMax: 24,
      xp: 38, eddies: 24, ascii: "{W_R} [Raff]",
      portraitAsset: "enemies/wraiths/portraits/wraiths_marauder_enemy_sprite_side-by-side_56x20.json",
      actions: [
        { weight: 45, name: "Badlands Carbine", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Scrap Plating",    kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shiv Slash",       kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "nash", name: "Nash", aliases: ["Nash (Raffen Shiv)"], faction: "Wraiths", tier: "BOSS", act: 2, augmented: true,
      hpBase: 285, hpMin: 255, hpMax: 315, armorBase: 46, armorMin: 38, armorMax: 54,
      xp: 135, eddies: 118, ascii: "{N_S} [Nash]",
      portraitAsset: "enemies/wraiths/portraits/nash_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Widow Maker Twin Bolt", kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 2, piercing: true, status: "CONTAGION", statusStacks: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Raffen Ambush",         kind: "ATTACK", dmgMin: 20, dmgMax: 28, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Cave Dugout",           kind: "DEFEND", armorMin: 26, armorMax: 38, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "rogue_delamain_core", name: "Rogue Delamain Core", aliases: ["Delamain Core"], faction: "Unaffiliated", tier: "BOSS", act: 2, augmented: true,
      hpBase: 270, hpMin: 242, hpMax: 298, armorBase: 54, armorMin: 44, armorMax: 64,
      xp: 130, eddies: 115, ascii: "[DEL_AI] [CORE]",
      portraitAsset: "enemies/unaffiliated/rogue_delamain_core_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "High-Voltage Arc",    kind: "DAEMON", dmgMin: 16, dmgMax: 24, hits: 1, status: "SHOCK", statusStacks: 3, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Firewall Protocol",   kind: "DEFEND", armorMin: 30, armorMax: 44, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Core Purge",          kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, stripArmor: 10, discardCard: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },

    // ========================================================================
    // V14 NEWLY WIRED ACT 1 BOSSES, ELITES & CANONICAL UNITS (-25% ACT 1 SCALED)
    // ========================================================================
    {
      id: "sobotka", name: "Sobotka", faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 122, hpMin: 106, hpMax: 138, armorBase: 22, armorMin: 18, armorMax: 26,
      xp: 66, eddies: 50, ascii: "{S_B} [Sbtk]",
      portraitAsset: "enemies/tyger_claws/portraits/sobotka_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Courier Katana Blitz", kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Smart Burst",          kind: "ATTACK", dmgMin: 10, dmgMax: 15, hits: 1, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 25, name: "Garage Barricade",     kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "rick_young", name: "Rick Young", faction: "Militech", tier: "BOSS", act: 1, augmented: true,
      hpBase: 148, hpMin: 130, hpMax: 165, armorBase: 28, armorMin: 22, armorMax: 34,
      xp: 88, eddies: 70, ascii: "[R_Y] [Mil]",
      portraitAsset: "enemies/militech/portraits/rick_young_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Kabuki Port Rifle",   kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Militech Flashbang",  kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Tactical Phalanx",    kind: "DEFEND", armorMin: 16, armorMax: 24, buffDmgMin: 2, buffDmgMax: 2, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "maelstrom_warehouse_leader", name: "Maelstrom Warehouse Leader", faction: "Maelstrom", tier: "BOSS", act: 1, augmented: true,
      hpBase: 152, hpMin: 134, hpMax: 170, armorBase: 27, armorMin: 22, armorMax: 32,
      xp: 90, eddies: 72, ascii: "[O_X] [Dock]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_warehouse_leader_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Fenrir Shock Burst",  kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 3, status: "SHOCK", statusStacks: 1, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Chrome Saw Slam",     kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Scrap Bulwark",       kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "tyger_ozeki", name: "Tyger Claws Ozeki", faction: "Tyger Claws", tier: "ELITE", act: 1, augmented: true,
      hpBase: 126, hpMin: 110, hpMax: 142, armorBase: 22, armorMin: 18, armorMax: 27,
      xp: 68, eddies: 52, ascii: "{O_Z} [Ozeki]",
      portraitAsset: "enemies/tyger_claws/portraits/tyger_claws_ozeki_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Ozeki Heavy Cleave",  kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Enforcer Guard",      kind: "DEFEND", armorMin: 15, armorMax: 22, counter: 4, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Neon Rage",           kind: "BUFF",   buffDmgMin: 2, buffDmgMax: 4, armorMin: 10, armorMax: 15, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "militech_field_engineer", name: "Militech Field Engineer", faction: "Militech", tier: "ELITE", act: 1, augmented: true,
      hpBase: 112, hpMin: 96, hpMax: 128, armorBase: 22, armorMin: 18, armorMax: 27,
      xp: 64, eddies: 48, ascii: "[E_N] [Eng]",
      portraitAsset: "enemies/militech/portraits/militech_field_engineer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Tech Arc Carbine",    kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Field Repair Drone",  kind: "HEAL",   healMin: 10, healMax: 15, armorMin: 10, armorMax: 15, sfxEvent: "enemy_heal" },
        { weight: 30, name: "Deployable Shield",   kind: "DEFEND", armorMin: 15, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "fredrik_persson", name: "Fredrik Persson", faction: "Maelstrom", tier: "ELITE", act: 1, augmented: true,
      hpBase: 104, hpMin: 90, hpMax: 118, armorBase: 16, armorMin: 12, armorMax: 20,
      xp: 60, eddies: 44, ascii: "[BD_F] [Fred]",
      portraitAsset: "enemies/maelstrom/portraits/fredrik_persson_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "BD Synapse Spike",    kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 35, name: "Desperate Pistol",    kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Lockdown Panel",      kind: "DEFEND", armorMin: 12, armorMax: 18, sfxEvent: "enemy_armor_up" }
      ]
    },

    // ========================================================================
    // V14 NEWLY WIRED ACT 2-3 BOSSES, ELITES & CANONICAL UNITS (ALL 13 FACTIONS)
    // ========================================================================
    {
      id: "maelstrom_ironstormer", name: "Maelstrom Ironstormer", faction: "Maelstrom", tier: "ELITE", act: 2, augmented: true,
      hpBase: 225, hpMin: 198, hpMax: 252, armorBase: 46, armorMin: 38, armorMax: 54,
      xp: 102, eddies: 84, ascii: "[[I_S]] [Hvy]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_ironstormer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Defender HMG Storm",  kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Exo-Plate Lock",      kind: "DEFEND", armorMin: 26, armorMax: 38, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Thermal Charge",      kind: "DAEMON", dmgMin: 14, dmgMax: 20, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "maelstrom_raven", name: "Maelstrom Raven", faction: "Maelstrom", tier: "NORM", act: 2, augmented: true,
      hpBase: 92, hpMin: 78, hpMax: 106, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 40, eddies: 26, ascii: "--(o_O) [Ravn]",
      portraitAsset: "enemies/maelstrom/portraits/maelstrom_raven_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Tech Sniper Bolt",    kind: "ATTACK", dmgMin: 20, dmgMax: 30, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Optic Camo Shift",    kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Blinding Flare",      kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "jane_john_doe", name: "Jane & John Doe", aliases: ["Jane and John Doe"], faction: "Maelstrom", tier: "BOSS", act: 2, augmented: true,
      hpBase: 265, hpMin: 238, hpMax: 292, armorBase: 44, armorMin: 36, armorMax: 52,
      xp: 122, eddies: 102, ascii: "[J&J] [Prophet]",
      portraitAsset: "enemies/maelstrom/portraits/jane_john_doe_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Synced Crossfire",    kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 35, name: "Blackwall Whisper",   kind: "DAEMON", dmgMin: 14, dmgMax: 20, hits: 1, status: "MALFUNCTION", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Conspiracy Ward",     kind: "DEFEND", armorMin: 24, armorMax: 34, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "hiromi_sato", name: "Hiromi Sato", aliases: ["Hiromi Sata"], faction: "Tyger Claws", tier: "BOSS", act: 2, augmented: true,
      hpBase: 278, hpMin: 248, hpMax: 308, armorBase: 44, armorMin: 36, armorMax: 52,
      xp: 128, eddies: 112, ascii: "{H_S} [Hiromi]",
      portraitAsset: "enemies/tyger_claws/portraits/hiromi_sato_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Tsumetogi Arc Slash", kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 2, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Penthouse Guard",     kind: "DEFEND", armorMin: 26, armorMax: 38, counter: 7, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Smart Shingen Burst", kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" }
      ]
    },
    {
      id: "scav_powerplant_boss", name: "Scav Powerplant Boss", faction: "Scavengers", tier: "BOSS", act: 2, augmented: true,
      hpBase: 285, hpMin: 255, hpMax: 315, armorBase: 42, armorMin: 34, armorMax: 50,
      xp: 132, eddies: 110, ascii: "[[SCV]] [BOSS]",
      portraitAsset: "enemies/scavengers/portraits/scav_powerplant_boss_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Vulture Heavy Shotgun", kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "High-Voltage Rig",      kind: "DAEMON", dmgMin: 14, dmgMax: 20, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Salvage Fortification", kind: "DEFEND", armorMin: 26, armorMax: 36, healMin: 14, healMax: 20, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "militech_convoy_commander", name: "Militech Convoy Commander", faction: "Militech", tier: "BOSS", act: 2, augmented: true,
      hpBase: 305, hpMin: 274, hpMax: 336, armorBase: 54, armorMin: 46, armorMax: 62,
      xp: 145, eddies: 125, ascii: "[|M_C|] [Cmdr]",
      portraitAsset: "enemies/militech/portraits/militech_convoy_commander_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Basilisk Overwatch",  kind: "ATTACK", dmgMin: 13, dmgMax: 19, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Artillery Flare",     kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 30, name: "Armored Escort",      kind: "DEFEND", armorMin: 30, armorMax: 42, buffDmgMin: 3, buffDmgMax: 4, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "arasaka_strike_commander", name: "Arasaka Strike Commander", faction: "Arasaka", tier: "BOSS", act: 2, augmented: true,
      hpBase: 340, hpMin: 306, hpMax: 374, armorBase: 58, armorMin: 48, armorMax: 68,
      xp: 168, eddies: 148, ascii: "[|A_C|] [Cmdr]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_strike_commander_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Tactical Masamune",   kind: "ATTACK", dmgMin: 9, dmgMax: 13, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Thermal Katana Draw", kind: "ATTACK", dmgMin: 26, dmgMax: 36, hits: 1, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Arasaka Aegis",       kind: "DEFEND", armorMin: 32, armorMax: 46, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "kang_tao_av_officer", name: "Kang Tao AV Officer", faction: "Kang Tao", tier: "BOSS", act: 2, augmented: true,
      hpBase: 288, hpMin: 258, hpMax: 318, armorBase: 50, armorMin: 42, armorMax: 58,
      xp: 138, eddies: 120, ascii: "[K_AV] [Offcr]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_av_officer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Smart Yinglong Hail", kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 4, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "weapon_smg" },
        { weight: 30, name: "AV Gunship Strafe",   kind: "ATTACK", dmgMin: 22, dmgMax: 32, hits: 1, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 30, name: "Corpo Shield Array",  kind: "DEFEND", armorMin: 28, armorMax: 40, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "kang_tao_robot", name: "Kang Tao Security Robot", faction: "Kang Tao", tier: "NORM", act: 2, augmented: true,
      hpBase: 112, hpMin: 96, hpMax: 128, armorBase: 34, armorMin: 28, armorMax: 40,
      xp: 44, eddies: 28, ascii: "[=K=] [Bot]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_robot_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Smart Carbine Burst", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Ceramic Plating",     kind: "DEFEND", armorMin: 20, armorMax: 28, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Arc Taser",           kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "kang_tao_droid", name: "Kang Tao Combat Droid", faction: "Kang Tao", tier: "NORM", act: 2, augmented: true,
      hpBase: 104, hpMin: 88, hpMax: 120, armorBase: 30, armorMin: 24, armorMax: 36,
      xp: 42, eddies: 26, ascii: "[=D=] [Droid]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_droid_02_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Twin Smart Pistol",   kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Self-Diagnostic",     kind: "HEAL",   healMin: 12, healMax: 18, armorMin: 10, armorMax: 16, sfxEvent: "enemy_heal" },
        { weight: 25, name: "Target Acquisition",  kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "kang_tao_turret", name: "Kang Tao Security Turret", faction: "Kang Tao", tier: "NORM", act: 2, augmented: true,
      hpBase: 86, hpMin: 74, hpMax: 98, armorBase: 38, armorMin: 32, armorMax: 44,
      xp: 38, eddies: 24, ascii: "[=T=] [Turr]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_turret_01_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 50, name: "Smart Rotary Cannon", kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Armored Shroud",      kind: "DEFEND", armorMin: 20, armorMax: 30, sfxEvent: "enemy_armor_up" },
        { weight: 20, name: "Laser Lock",          kind: "BUFF",   buffDmgPct: 0.25, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "sixth_street_sarge", name: "6th Street Sarge", faction: "6th Street", tier: "NORM", act: 2, augmented: false,
      hpBase: 108, hpMin: 92, hpMax: 124, armorBase: 24, armorMin: 18, armorMax: 30,
      xp: 44, eddies: 28, ascii: "[6_S] [Sarge]",
      portraitAsset: "enemies/6th_street/portraits/6th_street_sarge_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Tactician Buckshot",  kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Squad Orders",        kind: "BUFF",   buffDmgMin: 4, buffDmgMax: 5, armorMin: 14, armorMax: 20, sfxEvent: "enemy_buff" },
        { weight: 25, name: "Bunker Cover",        kind: "DEFEND", armorMin: 18, armorMax: 26, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "sixth_street_sniper", name: "6th Street Sniper", faction: "6th Street", tier: "NORM", act: 2, augmented: false,
      hpBase: 88, hpMin: 74, hpMax: 102, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 40, eddies: 26, ascii: "--[6TH] [Snp]",
      portraitAsset: "enemies/6th_street/portraits/6th_street_sniper_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Grad Sniper Shot",    kind: "ATTACK", dmgMin: 22, dmgMax: 32, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Rooftop Reposition",  kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Tracer Ping",         kind: "BUFF",   buffDmgPct: 0.20, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "animals_jackhammer", name: "Animals Jackhammer", faction: "Animals", tier: "NORM", act: 2, augmented: true,
      hpBase: 132, hpMin: 114, hpMax: 150, armorBase: 22, armorMin: 16, armorMax: 28,
      xp: 46, eddies: 28, ascii: "(J_H) [Anim]",
      portraitAsset: "enemies/animals/portraits/animals_jackhammer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Pneumatic Sledge",    kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Juice Pump",          kind: "HEAL",   healMin: 14, healMax: 20, buffDmgMin: 3, buffDmgMax: 4, sfxEvent: "enemy_heal" },
        { weight: 25, name: "Iron Guard",          kind: "DEFEND", armorMin: 18, armorMax: 26, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "animals_ogre", name: "Animals Ogre", aliases: ["Animals Alpha"], faction: "Animals", tier: "ELITE", act: 2, augmented: true,
      hpBase: 255, hpMin: 226, hpMax: 284, armorBase: 38, armorMin: 30, armorMax: 46,
      xp: 112, eddies: 92, ascii: "((OGR)) [Anim]",
      portraitAsset: "enemies/animals/portraits/animals_ogre_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "HMG Ripper Sweep",    kind: "ATTACK", dmgMin: 7, dmgMax: 10, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Titan Slam",          kind: "ATTACK", dmgMin: 28, dmgMax: 38, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Berserk Juice",       kind: "BUFF",   buffDmgMin: 5, buffDmgMax: 7, armorMin: 22, armorMax: 32, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "valentinos_sanguinario", name: "Valentinos Sanguinario", aliases: ["Valentino Enforcer"], faction: "Valentinos", tier: "ELITE", act: 2, augmented: true,
      hpBase: 215, hpMin: 190, hpMax: 240, armorBase: 34, armorMin: 28, armorMax: 40,
      xp: 98, eddies: 82, ascii: "<S_G> [Val]",
      portraitAsset: "enemies/valentinos/portraits/valentinos_sanguinario_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Gold Machete Flurry", kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Barrio Dual Pistols", kind: "ATTACK", dmgMin: 9, dmgMax: 13, hits: 3, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 25, name: "Santa Muerte Ward",   kind: "DEFEND", armorMin: 22, armorMax: 32, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "valentinos_netrunner", name: "Valentinos Netrunner", faction: "Valentinos", tier: "NORM", act: 2, augmented: true,
      hpBase: 84, hpMin: 72, hpMax: 96, armorBase: 16, armorMin: 12, armorMax: 20,
      xp: 40, eddies: 26, ascii: "<V-N> [Net]",
      portraitAsset: "enemies/valentinos/portraits/valentinos_netrunner_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Overheat Daemon",     kind: "DAEMON", dmgMin: 11, dmgMax: 16, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Optics Reboot",       kind: "DAEMON", dmgMin: 8, dmgMax: 12, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Gold ICE Shield",     kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "wraiths_hunter", name: "Wraiths Hunter", faction: "Wraiths", tier: "NORM", act: 2, augmented: false,
      hpBase: 92, hpMin: 78, hpMax: 106, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 40, eddies: 26, ascii: "--{W_H} [Snp]",
      portraitAsset: "enemies/wraiths/portraits/wraiths_hunter_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Badlands Sniper",     kind: "ATTACK", dmgMin: 21, dmgMax: 31, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Dust Camo",           kind: "DEFEND", armorMin: 14, armorMax: 20, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Poisoned Dart",       kind: "DAEMON", dmgMin: 10, dmgMax: 14, hits: 1, status: "CONTAGION", statusStacks: 2, actionFx: "blood", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "wraiths_devil", name: "Wraiths Devil", faction: "Wraiths", tier: "NORM", act: 2, augmented: true,
      hpBase: 102, hpMin: 88, hpMax: 116, armorBase: 20, armorMin: 16, armorMax: 24,
      xp: 44, eddies: 28, ascii: "{W_D} [Devil]",
      portraitAsset: "enemies/wraiths/portraits/wraiths_devil_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Mantis Desert Rush",  kind: "ATTACK", dmgMin: 11, dmgMax: 16, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Sandevistan Sidestep",kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Sawblade Slash",      kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "blood", sfxEvent: "weapon_edged" }
      ]
    },
    {
      id: "wraiths_goliath", name: "Wraiths Goliath", aliases: ["Wraith Enforcer", "Wraith Heavy Enforcer"], faction: "Wraiths", tier: "ELITE", act: 2, augmented: true,
      hpBase: 245, hpMin: 218, hpMax: 272, armorBase: 46, armorMin: 38, armorMax: 54,
      xp: 110, eddies: 90, ascii: "[[W_G]] [Gol]",
      portraitAsset: "enemies/wraiths/portraits/wraiths_goliath_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Scrap HMG Barrage",   kind: "ATTACK", dmgMin: 6, dmgMax: 10, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Welded Tank Plate",   kind: "DEFEND", armorMin: 28, armorMax: 40, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Incendiary Shell",    kind: "DAEMON", dmgMin: 16, dmgMax: 22, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "item_frag" }
      ]
    },
    {
      id: "wraith_camp_commander", name: "Wraith Camp Commander", faction: "Wraiths", tier: "BOSS", act: 2, augmented: true,
      hpBase: 295, hpMin: 265, hpMax: 325, armorBase: 48, armorMin: 40, armorMax: 56,
      xp: 140, eddies: 120, ascii: "{W_C} [BOSS]",
      portraitAsset: "enemies/wraiths/portraits/wraith_camp_commander_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Problem Solver Spray",kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 5, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Overwatch Shot",      kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Cement Fortify",      kind: "DEFEND", armorMin: 28, armorMax: 40, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "raffen_shiv_warlord", name: "Raffen Shiv Warlord", faction: "Wraiths", tier: "BOSS", act: 2, augmented: true,
      hpBase: 315, hpMin: 282, hpMax: 348, armorBase: 52, armorMin: 44, armorMax: 60,
      xp: 150, eddies: 132, ascii: "{{WAR}} [BOSS]",
      portraitAsset: "enemies/wraiths/portraits/raffen_shiv_warlord_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Warlord Autocannon",  kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 2, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Raider Bloodlust",    kind: "BUFF",   buffDmgMin: 5, buffDmgMax: 7, armorMin: 24, armorMax: 34, sfxEvent: "enemy_buff" },
        { weight: 30, name: "Molotov Volley",      kind: "DAEMON", dmgMin: 16, dmgMax: 24, hits: 1, status: "BURN", statusStacks: 3, actionFx: "explode", sfxEvent: "item_frag" }
      ]
    },
    {
      id: "voodoo_boys_malfini", name: "Voodoo Boys Malfini", faction: "Voodoo Boys", tier: "NORM", act: 2, augmented: true,
      hpBase: 92, hpMin: 78, hpMax: 106, armorBase: 18, armorMin: 14, armorMax: 22,
      xp: 42, eddies: 28, ascii: "~[VDB]~ [Malf]",
      portraitAsset: "enemies/voodoo_boys/portraits/voodoo_boys_malfini_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Smart SMG Burst",     kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Pacifica Hack",       kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 25, name: "Net Barrier",         kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "voodoo_boys_netrunner", name: "Voodoo Boys Netrunner", aliases: ["Voodoo Boys Manbo"], faction: "Voodoo Boys", tier: "ELITE", act: 2, augmented: true,
      hpBase: 190, hpMin: 168, hpMax: 212, armorBase: 30, armorMin: 24, armorMax: 36,
      xp: 96, eddies: 80, ascii: "~{VDB}~ [Net]",
      portraitAsset: "enemies/voodoo_boys/portraits/voodoo_boys_netrunner_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Blackwall Synapse",   kind: "DAEMON", dmgMin: 16, dmgMax: 24, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Contagion Upload",    kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "CONTAGION", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Deep Net ICE",        kind: "DEFEND", armorMin: 22, armorMax: 32, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "placide", name: "Placide", faction: "Voodoo Boys", tier: "BOSS", act: 2, augmented: true,
      hpBase: 345, hpMin: 310, hpMax: 380, armorBase: 54, armorMin: 46, armorMax: 62,
      xp: 165, eddies: 145, ascii: "[[PLCD]] [BOSS]",
      portraitAsset: "enemies/voodoo_boys/portraits/placide_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Butcher's Heavy Slam",kind: "ATTACK", dmgMin: 26, dmgMax: 38, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Killer Daemon Spike", kind: "DAEMON", dmgMin: 18, dmgMax: 26, hits: 1, status: "MALFUNCTION", statusStacks: 2, stripArmor: 10, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Pacifica Juggernaut", kind: "DEFEND", armorMin: 30, armorMax: 44, buffDmgMin: 4, buffDmgMax: 5, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "maman_brigitte", name: "Maman Brigitte", faction: "Voodoo Boys", tier: "BOSS", act: 2, augmented: true,
      hpBase: 295, hpMin: 265, hpMax: 325, armorBase: 46, armorMin: 38, armorMax: 54,
      xp: 155, eddies: 140, ascii: "~[BRGT]~ [BOSS]",
      portraitAsset: "enemies/voodoo_boys/portraits/maman_brigitte_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "Blackwall Breach",    kind: "DAEMON", dmgMin: 20, dmgMax: 30, hits: 1, status: "SHOCK", statusStacks: 3, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Memory Wipe Pulse",   kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, discardCard: 1, armorMin: 20, armorMax: 28, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "VDB Subnet Firewall", kind: "DEFEND", armorMin: 28, armorMax: 40, healMin: 16, healMax: 24, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "ncpd_beat_cop", name: "NCPD Beat Cop", faction: "NCPD", tier: "NORM", act: 2, augmented: false,
      hpBase: 86, hpMin: 74, hpMax: 98, armorBase: 22, armorMin: 18, armorMax: 26,
      xp: 36, eddies: 22, ascii: "[NCPD] [Cop]",
      portraitAsset: "enemies/ncpd/portraits/ncpd_beat_cop_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Lexington Service",   kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 2, actionFx: "bullet", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Cruiser Cover",       kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shock Baton",         kind: "DAEMON", dmgMin: 10, dmgMax: 15, hits: 1, status: "SHOCK", statusStacks: 1, actionFx: "shock", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "ncpd_tactical_officer", name: "NCPD Tactical Officer", aliases: ["NCPD Tactical Enforcer", "NCPD Heavy Enforcer"], faction: "NCPD", tier: "ELITE", act: 2, augmented: true,
      hpBase: 215, hpMin: 190, hpMax: 240, armorBase: 44, armorMin: 36, armorMax: 52,
      xp: 98, eddies: 78, ascii: "[[NCPD]] [SWAT]",
      portraitAsset: "enemies/ncpd/portraits/ncpd_tactical_officer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "SWAT Carbine Burst",  kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Ballistic Riot Shield",kind: "DEFEND", armorMin: 26, armorMax: 38, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Concussion Flash",    kind: "DAEMON", dmgMin: 12, dmgMax: 18, hits: 1, status: "BLIND", statusStacks: 1, actionFx: "explode", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "maxtac_officer", name: "MaxTac Officer", faction: "NCPD", tier: "BOSS", act: 3, augmented: true,
      hpBase: 410, hpMin: 370, hpMax: 450, armorBase: 72, armorMin: 62, armorMax: 82,
      xp: 220, eddies: 195, ascii: "<[MAXTAC]> [BOSS]",
      portraitAsset: "enemies/ncpd/portraits/maxtac_officer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 40, name: "MaxTac Mantis Blitz", kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 2, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "EMP Lockdown Pulse",  kind: "DAEMON", dmgMin: 18, dmgMax: 26, hits: 1, status: "SHOCK", statusStacks: 3, stripArmor: 12, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 30, name: "Cyberpsycho Armor",   kind: "DEFEND", armorMin: 36, armorMax: 52, counter: 8, sfxEvent: "enemy_armor_up" }
      ]
    },
    {
      id: "barghest_soldier", name: "BARGHEST Soldier", faction: "BARGHEST", tier: "NORM", act: 2, augmented: true,
      hpBase: 112, hpMin: 96, hpMax: 128, armorBase: 28, armorMin: 22, armorMax: 34,
      xp: 48, eddies: 32, ascii: "[BRGH] [Sold]",
      portraitAsset: "enemies/barghest/portraits/barghest_soldier_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Dogtown AR Burst",    kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Militia Plating",     kind: "DEFEND", armorMin: 18, armorMax: 26, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Frag Grenade",        kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "explode", sfxEvent: "item_frag" }
      ]
    },
    {
      id: "barghest_enforcer", name: "BARGHEST Enforcer", faction: "BARGHEST", tier: "ELITE", act: 2, augmented: true,
      hpBase: 250, hpMin: 222, hpMax: 278, armorBase: 50, armorMin: 42, armorMax: 58,
      xp: 115, eddies: 96, ascii: "[[BRGH]] [Enf]",
      portraitAsset: "enemies/barghest/portraits/barghest_enforcer_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Heavy Dogtown HMG",   kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Exo-Shield Wall",     kind: "DEFEND", armorMin: 28, armorMax: 42, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Shockwave Slam",      kind: "ATTACK", dmgMin: 24, dmgMax: 34, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "kurt_hansen", name: "Colonel Kurt Hansen", aliases: ["Kurt Hansen"], faction: "BARGHEST", tier: "BOSS", act: 3, augmented: true,
      hpBase: 540, hpMin: 485, hpMax: 595, armorBase: 92, armorMin: 80, armorMax: 104,
      xp: 310, eddies: 280, ascii: "[==[KURT]==] [BOSS]",
      portraitAsset: "enemies/barghest/portraits/kurt_hansen_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 35, name: "Bald Eagle Revolver", kind: "ATTACK", dmgMin: 28, dmgMax: 42, hits: 1, piercing: true, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 35, name: "Fang Knife Flurry",   kind: "ATTACK", dmgMin: 16, dmgMax: 24, hits: 2, status: "BLEED", statusStacks: 3, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Dogtown Commander",   kind: "DEFEND", armorMin: 40, armorMax: 58, buffDmgMin: 5, buffDmgMax: 6, sfxEvent: "enemy_buff" }
      ]
    }    ,
    {
      id: "arasaka_industrial_commander", name: "Arasaka Industrial Commander", faction: "Arasaka", tier: "BOSS", act: 2, augmented: true,
      hpBase: 270, hpMin: 240, hpMax: 300, armorBase: 48, armorMin: 40, armorMax: 56,
      xp: 175, eddies: 155, ascii: "[==[IND]==] [BOSS]",
      portraitAsset: "enemies/arasaka/portraits/arasaka_industrial_commander_hub_location_sprite_80x22.json",
      actions: [
        { weight: 40, name: "Shingen Tactical Burst", kind: "ATTACK", dmgMin: 9, dmgMax: 14, hits: 3, status: "BURN", statusStacks: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Industrial Barrier",     kind: "DEFEND", armorMin: 24, armorMax: 36, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Security Override",      kind: "DAEMON", dmgMin: 14, dmgMax: 20, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" }
      ]
    },
    {
      id: "prison_warden", name: "Prison Warden", aliases: ["Prison Warden / NCPD Captain", "NCPD Captain"], faction: "NCPD", tier: "BOSS", act: 2, augmented: true,
      hpBase: 265, hpMin: 235, hpMax: 295, armorBase: 50, armorMin: 42, armorMax: 58,
      xp: 170, eddies: 150, ascii: "[==[NCPD]==] [BOSS]",
      portraitAsset: "enemies/ncpd/portraits/prison_warden_hub_location_sprite_80x22.json",
      actions: [
        { weight: 40, name: "Riot Shotgun Blast",     kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "explode", sfxEvent: "weapon_shotgun" },
        { weight: 30, name: "Lockdown Protocol",      kind: "DEFEND", armorMin: 24, armorMax: 34, counter: 6, sfxEvent: "enemy_armor_up" },
        { weight: 30, name: "Taser Baton Surge",      kind: "ATTACK", dmgMin: 12, dmgMax: 18, hits: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "armored_racer", name: "Armored Racer", faction: "Wraiths", tier: "ELITE", act: 2, augmented: true,
      hpBase: 175, hpMin: 152, hpMax: 198, armorBase: 36, armorMin: 28, armorMax: 44,
      xp: 115, eddies: 95, ascii: "[[RACE]] [ELITE]",
      portraitAsset: "enemies/wraiths/portraits/armored_racer_hub_location_sprite_80x22.json",
      actions: [
        { weight: 45, name: "Nitro Drive-By",         kind: "ATTACK", dmgMin: 8, dmgMax: 12, hits: 2, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Roll-Cage Plating",      kind: "DEFEND", armorMin: 18, armorMax: 26, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Exhaust Flame Ram",      kind: "ATTACK", dmgMin: 15, dmgMax: 21, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "kang_tao_heavy", name: "Kang Tao Heavy", aliases: ["Kang Tao Heavy / Sniper"], faction: "Kang Tao", tier: "NORM", act: 2, augmented: true,
      hpBase: 112, hpMin: 96, hpMax: 128, armorBase: 26, armorMin: 20, armorMax: 32,
      xp: 64, eddies: 48, ascii: "[KT-HVY] [NORM]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_heavy_hub_location_sprite_80x22.json",
      actions: [
        { weight: 45, name: "Smart LMG Suppression",  kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Ballistic Rig",          kind: "DEFEND", armorMin: 14, armorMax: 22, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Smart Lock-On Shot",     kind: "ATTACK", dmgMin: 14, dmgMax: 20, hits: 1, piercing: true, actionFx: "bullet", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "kang_tao_heavy_mech", name: "Kang Tao Heavy Mech", faction: "Kang Tao", tier: "ELITE", act: 2, augmented: true, isMachine: true,
      hpBase: 210, hpMin: 185, hpMax: 235, armorBase: 46, armorMin: 38, armorMax: 54,
      xp: 130, eddies: 110, ascii: "[==[MECH]==] [ELITE]",
      portraitAsset: "enemies/kang_tao/portraits/kang_tao_heavy_mech_hub_location_sprite_80x22.json",
      actions: [
        { weight: 45, name: "Twin Autocannon Burst",  kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 30, name: "Composite Chassis Lock", kind: "DEFEND", armorMin: 24, armorMax: 34, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Micro-Missile Salvo",    kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_attack" }
      ]
    },
    {
      id: "6th_street_heavy_gunner", name: "6th Street Heavy Gunner", faction: "6th Street", tier: "ELITE", act: 2, augmented: false,
      hpBase: 165, hpMin: 145, hpMax: 185, armorBase: 30, armorMin: 24, armorMax: 36,
      xp: 105, eddies: 85, ascii: "[6TH-HMG] [ELITE]",
      portraitAsset: "enemies/6th_street/portraits/6th_street_heavy_gunner_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 50, name: "Defender HMG Barrage",   kind: "ATTACK", dmgMin: 5, dmgMax: 8, hits: 4, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 25, name: "Militia Barricade",      kind: "DEFEND", armorMin: 16, armorMax: 24, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Suppressive Fire",       kind: "BUFF", buffDmgMin: 3, buffDmgMax: 4, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "wraith_bruiser", name: "Wraith Bruiser", faction: "Wraiths", tier: "ELITE", act: 2, augmented: true,
      hpBase: 170, hpMin: 150, hpMax: 192, armorBase: 28, armorMin: 22, armorMax: 34,
      xp: 108, eddies: 88, ascii: "[WRT-BRS] [ELITE]",
      portraitAsset: "enemies/wraiths/portraits/wraith_bruiser_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Sledgehammer Crush",     kind: "ATTACK", dmgMin: 18, dmgMax: 26, hits: 1, actionFx: "impact", sfxEvent: "enemy_attack" },
        { weight: 30, name: "Scrap Metal Guard",      kind: "DEFEND", armorMin: 16, armorMax: 24, counter: 5, sfxEvent: "enemy_armor_up" },
        { weight: 25, name: "Chem-Rage Surge",        kind: "BUFF", buffDmgMin: 4, buffDmgMax: 5, sfxEvent: "enemy_buff" }
      ]
    }    ,
    {
      id: "scav_ripper", name: "Scav Ripper", aliases: ["Scav Rippers"], faction: "Scavengers", tier: "ELITE", act: 1, augmented: true,
      hpBase: 112, hpMin: 96, hpMax: 128, armorBase: 16, armorMin: 12, armorMax: 20,
      xp: 58, eddies: 40, ascii: "[[x_X]] [Ripr]",
      portraitAsset: "enemies/scavengers/portraits/scav_butcher_enemy_sprite_full-width_stacked_80x22.json",
      actions: [
        { weight: 45, name: "Bone-Saw Flurry",   kind: "ATTACK", dmgMin: 7, dmgMax: 11, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "weapon_edged" },
        { weight: 30, name: "Stolen Stim Pack",  kind: "HEAL",   healMin: 10, healMax: 15, armorMin: 6, armorMax: 10, sfxEvent: "enemy_heal" },
        { weight: 25, name: "Scrap Guard",       kind: "DEFEND", armorMin: 12, armorMax: 18, counter: 3, sfxEvent: "enemy_armor_up" }
      ]
    },
    // === ACT 3 / DOGTOWN MEGA-BOSSES (Build v23) ===
    {
      id: "chimera", name: "Chimera", aliases: ["Militech Chimera", "Chimera Tank"],
      faction: "Unaffiliated", tier: "BOSS", act: 3, augmented: true, isMachine: true,
      portraitAsset: "enemies/unaffiliated/chimera_enemy_sprite_full-width_stacked_80x22.json",
      hpBase: 255, hpMin: 240, hpMax: 270, armorBase: 42, armorMin: 36, armorMax: 48, xp: 340, eddies: 240,
      actions: [
        { weight: 28, name: "Twin Autocannon Sweep", kind: "ATTACK", dmgMin: 6, dmgMax: 9, hits: 3, actionFx: "bullet", sfxEvent: "weapon_smg" },
        { weight: 24, name: "Thermal Laser Beam", kind: "ATTACK", dmgMin: 16, dmgMax: 22, hits: 1, piercing: true, status: "BURN", statusStacks: 2, actionFx: "explode", sfxEvent: "enemy_attack" },
        { weight: 18, name: "Micro-Missile Barrage", kind: "ATTACK", dmgMin: 14, dmgMax: 19, hits: 1, actionFx: "explode", sfxEvent: "item_frag" },
        { weight: 16, name: "Reactive Armor Matrix", kind: "DEFEND", armorMin: 22, armorMax: 30, counter: 6, sfxEvent: "enemy_armor_up" },
        { weight: 14, name: "Core Overdrive", kind: "BUFF", buffDmgMin: 3, buffDmgMax: 5, armorMin: 12, armorMax: 16, sfxEvent: "enemy_buff" }
      ]
    },
    {
      id: "cerberus", name: "Cerberus", aliases: ["Militech Cerberus", "Cynosure Cerberus"],
      faction: "Militech", tier: "BOSS", act: 3, augmented: true, isMachine: true,
      portraitAsset: "enemies/militech/portraits/cerberus_enemy_sprite_full-width_stacked_80x22.json",
      hpBase: 240, hpMin: 225, hpMax: 255, armorBase: 36, armorMin: 30, armorMax: 42, xp: 330, eddies: 230,
      actions: [
        { weight: 28, name: "Blackwall Tendril Pierce", kind: "DAEMON", dmgMin: 15, dmgMax: 20, hits: 1, piercing: true, status: "MALFUNCTION", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 24, name: "Hydraulic Rip-Claws", kind: "ATTACK", dmgMin: 9, dmgMax: 13, hits: 2, status: "BLEED", statusStacks: 2, actionFx: "blood", sfxEvent: "enemy_attack" },
        { weight: 18, name: "Cynosure EMP Pulse", kind: "DAEMON", dmgMin: 10, dmgMax: 14, hits: 1, stripArmor: 10, discardCard: 1, status: "SHOCK", statusStacks: 2, actionFx: "shock", sfxEvent: "enemy_daemon_cast" },
        { weight: 16, name: "Blackwall Armor Lock", kind: "DEFEND", armorMin: 20, armorMax: 28, counter: 5, sfxEvent: "enemy_armor_up" },
        { weight: 14, name: "Self-Repair Nanites", kind: "HEAL", healMin: 18, healMax: 26, sfxEvent: "enemy_heal" }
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
