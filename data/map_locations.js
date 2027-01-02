// ============================================================================
// NIGHT CITY SLAY // CANONICAL NIGHT CITY MAP COORDINATES (data/map_locations.js)
// Exact normalized top-left coordinates (0.0 - 1.0) extracted from the
// Night City 2076 CEMK 3944x5175 map & wiki marker dataset for all 65 quests.
// Pure data module — consumed by src/board_map.js.
// ============================================================================
window.NCS_MAP_LOCATIONS = (function () {
  const MAP_IMAGE_PRIMARY = "map/Night_City_Map_2076_CEMK.webp";
  const MAP_IMAGE_FALLBACK = "map/Night_City_Map_2076_CEMK 3944 x 5175.jpg";
  const BOUNDS = { w: 3944, h: 5175 };

  const DISTRICTS = {
    "Watson": { x: 0.455, y: 0.305, zoom: 2.45, label: "WATSON SECTOR" },
    "Japantown": { x: 0.595, y: 0.415, zoom: 3.0, label: "JAPANTOWN SECTOR" },
    "Westbrook": { x: 0.635, y: 0.455, zoom: 2.5, label: "WESTBROOK SECTOR" },
    "City Center": { x: 0.435, y: 0.515, zoom: 3.0, label: "CITY CENTER // CORPO PLAZA" },
    "Heywood": { x: 0.465, y: 0.635, zoom: 2.7, label: "HEYWOOD SECTOR" },
    "Santo Domingo": { x: 0.695, y: 0.715, zoom: 2.5, label: "SANTO DOMINGO SECTOR" },
    "Pacifica": { x: 0.355, y: 0.815, zoom: 2.8, label: "PACIFICA / DOGTOWN SECTOR" },
    "Badlands": { x: 0.825, y: 0.745, zoom: 2.4, label: "BADLANDS PERIMETER" },
    "Corpo Plaza": { x: 0.435, y: 0.515, zoom: 3.1, label: "CORPO PLAZA // ARASAKA TOWER" },
    "Dogtown": { x: 0.345, y: 0.845, zoom: 3.2, label: "DOGTOWN // COMBAT ZONE" }
  };

  const QUESTS = {
    "q1": { x: 0.5757, y: 0.4086, zoom: 4.6, landmark: "Scavenger Den", subDistrict: "Japantown" },
    "q2": { x: 0.4409, y: 0.3683, zoom: 4.8, landmark: "Viktor's Clinic (Little China)", subDistrict: "Little China" },
    "q3": { x: 0.5594, y: 0.2623, zoom: 4.8, landmark: "All Foods Factory", subDistrict: "Northside" },
    "q4": { x: 0.3251, y: 0.3183, zoom: 4.6, landmark: "Konpeki Plaza", subDistrict: "Arasaka Waterfront" },
    "g_pinewood": { x: 0.4757, y: 0.2905, zoom: 4.8, landmark: "Pinewood Street", subDistrict: "Kabuki" },
    "g_hippo": { x: 0.4957, y: 0.2297, zoom: 4.8, landmark: "Clean Cut Clinic", subDistrict: "Northside" },
    "g_cat": { x: 0.4097, y: 0.2818, zoom: 4.8, landmark: "Revere Courier Services", subDistrict: "Northside" },
    "g_monster": { x: 0.5078, y: 0.3599, zoom: 4.8, landmark: "Ho-Oh Club", subDistrict: "Kabuki" },
    "g_wife": { x: 0.642, y: 0.3312, zoom: 4.8, landmark: "Monokatana Workshop", subDistrict: "Japantown" },
    "g_rite": { x: 0.4433, y: 0.1665, zoom: 4.8, landmark: "HeavenMed Clinic", subDistrict: "Northside" },
    "g_keeps": { x: 0.3787, y: 0.3948, zoom: 4.8, landmark: "Kashuu Hanten Bar", subDistrict: "Little China" },
    "g_charter1": { x: 0.5167, y: 0.3516, zoom: 4.8, landmark: "Charter Street", subDistrict: "Kabuki" },
    "g_charter2": { x: 0.3994, y: 0.2628, zoom: 4.6, landmark: "Industrial Site", subDistrict: "Northside" },
    "g_malley": { x: 0.5075, y: 0.3077, zoom: 4.8, landmark: "Malley Place Rooftop", subDistrict: "Kabuki" },
    "g_olive": { x: 0.6094, y: 0.4627, zoom: 4.8, landmark: "Japantown Diner", subDistrict: "Japantown" },
    "g_death": { x: 0.724, y: 0.4134, zoom: 4.6, landmark: "North Oak Penthouse", subDistrict: "North Oak" },
    "g_sacrum": { x: 0.364, y: 0.1748, zoom: 4.6, landmark: "Northside Docks", subDistrict: "Northside" },
    "g_dirtybiz": { x: 0.3747, y: 0.2362, zoom: 4.8, landmark: "Shipyard Way BD Studio", subDistrict: "Northside" },
    "g_neighbors": { x: 0.4948, y: 0.2735, zoom: 4.8, landmark: "Kabuki Residence", subDistrict: "Kabuki" },
    "g_america": { x: 0.5234, y: 0.268, zoom: 4.8, landmark: "Kabuki Port", subDistrict: "Kabuki" },
    "g_shark": { x: 0.5075, y: 0.328, zoom: 4.8, landmark: "Aoba (Kabuki)", subDistrict: "Kabuki" },
    "g_psy_mower": { x: 0.4938, y: 0.2775, zoom: 4.8, landmark: "Kabuki Market Alley", subDistrict: "Kabuki" },
    "g_psy_demons": { x: 0.3792, y: 0.2286, zoom: 4.6, landmark: "Northside Overpass", subDistrict: "Northside" },
    "g_psy_ticket": { x: 0.344, y: 0.1998, zoom: 4.6, landmark: "Northside Pier", subDistrict: "Northside" },
    "g_psy_sixfeet": { x: 0.4719, y: 0.4111, zoom: 4.8, landmark: "Little China Railroad", subDistrict: "Little China" },
    "g_psy_bodies": { x: 0.4558, y: 0.2412, zoom: 4.8, landmark: "Northside Alley", subDistrict: "Northside" },
    "g_brat_kabuki": { x: 0.4881, y: 0.3355, zoom: 4.8, landmark: "Kabuki Rooftop Ring", subDistrict: "Kabuki" },
    "g_oca_psalm": { x: 0.3835, y: 0.226, zoom: 4.8, landmark: "Richmond St. (Northside)", subDistrict: "Northside" },
    "g_oca_buzzsaw": { x: 0.4141, y: 0.1585, zoom: 4.6, landmark: "Ross St., Northside", subDistrict: "Northside" },
    "g_last_login": { x: 0.3777, y: 0.3581, zoom: 4.8, landmark: "Eisenhower St. Housing", subDistrict: "Little China" },
    "g_scrolls": { x: 0.4419, y: 0.2555, zoom: 4.8, landmark: "Northside Warehouse", subDistrict: "Northside" },
    "a2_m1": { x: 0.949, y: 0.7921, zoom: 4.2, landmark: "Municipal Landfill", subDistrict: "Badlands" },
    "a2_m2": { x: 0.9417, y: 0.5866, zoom: 4.2, landmark: "Raffen Shiv Hideout", subDistrict: "Badlands" },
    "a2_m3": { x: 0.6571, y: 0.9017, zoom: 4.4, landmark: "Satwave Power Plant", subDistrict: "Badlands" },
    "a2_m4": { x: 0.8588, y: 0.9387, zoom: 4.2, landmark: "Regional Airport / Badlands", subDistrict: "Badlands" },
    "a2_m5": { x: 0.578, y: 0.4359, zoom: 4.8, landmark: "Clouds (Megabuilding H8)", subDistrict: "Japantown" },
    "a2_m6": { x: 0.665, y: 0.652, zoom: 4.6, landmark: "Electric Corp Powerplant (Arroyo)", subDistrict: "Arroyo" },
    "a2_m7": { x: 0.3028, y: 0.797, zoom: 4.8, landmark: "Grand Imperial Mall", subDistrict: "Pacifica" },
    "a2_m8": { x: 0.6401, y: 0.721, zoom: 4.6, landmark: "Arasaka Industrial Park", subDistrict: "Arroyo" },
    "a2_m9": { x: 0.5963, y: 0.4255, zoom: 4.8, landmark: "Japantown Parade", subDistrict: "Japantown" },
    "a2_m10": { x: 0.4934, y: 0.6591, zoom: 4.8, landmark: "Abandoned Apartment Building", subDistrict: "Vista del Rey" },
    "a2_space": { x: 0.8199, y: 0.6349, zoom: 4.4, landmark: "Jackson Plains", subDistrict: "Santo Domingo" },
    "a2_smallman": { x: 0.635, y: 0.675, zoom: 4.8, landmark: "Tirempire Auto Shop (Arroyo)", subDistrict: "Arroyo" },
    "a2_prophet": { x: 0.4069, y: 0.2855, zoom: 4.8, landmark: "Old Factory (Northside)", subDistrict: "Watson" },
    "a2_bigjapan": { x: 0.4593, y: 0.3963, zoom: 4.8, landmark: "Kabuki Favela", subDistrict: "Kabuki" },
    "a2_warmer": { x: 0.6404, y: 0.4345, zoom: 4.8, landmark: "8ug8ear Apartment", subDistrict: "Japantown" },
    "a2_chippin": { x: 0.4321, y: 0.1405, zoom: 4.6, landmark: "Ebunike Docks", subDistrict: "Northside" },
    "a2_delamain": { x: 0.5322, y: 0.5487, zoom: 4.8, landmark: "Delamain Corp HQ", subDistrict: "Vista del Rey" },
    "a2_hacker": { x: 0.7449, y: 0.6915, zoom: 4.6, landmark: "6th Street Hideout", subDistrict: "Rancho Coronado" },
    "a2_riders": { x: 0.3894, y: 0.0577, zoom: 4.2, landmark: "Corp-Bud Cement Factory", subDistrict: "Badlands" },
    "a2_friends": { x: 0.9267, y: 0.6066, zoom: 4.2, landmark: "Corp-Bud Railroad Station", subDistrict: "Badlands" },
    "a2_queen": { x: 0.8364, y: 0.852, zoom: 4.2, landmark: "Nomad Camp", subDistrict: "Badlands" },
    "a2_fortunate": { x: 0.4621, y: 0.307, zoom: 4.8, landmark: "NC Medical Center", subDistrict: "Little China" },
    "a2_pisces": { x: 0.6513, y: 0.4132, zoom: 4.8, landmark: "Hiromi's Penthouse", subDistrict: "Japantown" },
    "a2_clowns": { x: 0.445, y: 0.355, zoom: 4.8, landmark: "Little China (Send In The Clowns)", subDistrict: "Little China" },
    "a2_stadium": { x: 0.7738, y: 0.7435, zoom: 4.6, landmark: "Rancho Coronado", subDistrict: "Santo Domingo" },
    "a2_twowrongs": { x: 0.4001, y: 0.7839, zoom: 4.8, landmark: "Pacifica Chapel", subDistrict: "Coastview" },
    "a2_clampdown": { x: 0.6189, y: 0.5882, zoom: 4.6, landmark: "Night City Prison", subDistrict: "Arroyo" },
    "a2_vdb_net": { x: 0.3744, y: 0.7807, zoom: 4.8, landmark: "Batty's Hotel Crypt", subDistrict: "Coastview" },
    "a2_hoon": { x: 0.5244, y: 0.2773, zoom: 4.8, landmark: "Northside Warehouse", subDistrict: "Northside" },
    "a2_boots": { x: 0.929, y: 0.8071, zoom: 4.2, landmark: "Badlands Landfill", subDistrict: "Badlands" },
    "a2_lifeswork": { x: 0.468, y: 0.648, zoom: 4.8, landmark: "The Glen Auto Shop (Life's Work)", subDistrict: "The Glen" },
    "a2_sexwheels": { x: 0.755, y: 0.720, zoom: 4.6, landmark: "Rancho Coronado Garage (Sex on Wheels)", subDistrict: "Rancho Coronado" },
    "a2_highwayman": { x: 0.7934, y: 0.817, zoom: 4.6, landmark: "Rancho Coronado Garage", subDistrict: "Rancho Coronado" },
    "a2_murkman": { x: 0.8688, y: 0.9217, zoom: 4.2, landmark: "Raffen Tunnel Cave", subDistrict: "Badlands" },
    "a2_glen": { x: 0.4308, y: 0.6614, zoom: 4.8, landmark: "The Glen Rooftop", subDistrict: "The Glen" },
    "a2_beast": { x: 0.452, y: 0.5162, zoom: 4.6, landmark: "Night City Circuit", subDistrict: "Corpo Plaza" },
    "a2_dogtown": { x: 0.545, y: 0.695, zoom: 4.6, landmark: "Arasaka Docks (Waterfront)", subDistrict: "Arroyo" },
    "a2_ezekiel": { x: 0.652, y: 0.688, zoom: 4.8, landmark: "BuryGer Diner (Arroyo)", subDistrict: "Arroyo" },
    "a2_pony": { x: 0.738, y: 0.735, zoom: 4.6, landmark: "Rancho Coronado (Muamar Reyes)", subDistrict: "Rancho Coronado" },
    "a3_m1": { x: 0.352, y: 0.848, zoom: 4.8, landmark: "Dogtown EBM Petrochem Stadium", subDistrict: "Dogtown" },
    "a3_m2": { x: 0.332, y: 0.862, zoom: 4.8, landmark: "Heavy Hearts / Black Sapphire", subDistrict: "Dogtown" },
    "a3_m3": { x: 0.318, y: 0.884, zoom: 4.8, landmark: "Militech Cynosure Facility", subDistrict: "Dogtown" },
    "a3_m4": { x: 0.448, y: 0.585, zoom: 4.8, landmark: "Embers // City Center", subDistrict: "Corpo Plaza" },
    "a3_m5": { x: 0.432, y: 0.508, zoom: 5.0, landmark: "Arasaka Tower // Mikoshi Core", subDistrict: "Corpo Plaza" },
    "a3_g1": { x: 0.358, y: 0.854, zoom: 4.8, landmark: "Dogtown Stadium Core", subDistrict: "Dogtown" },
    "a3_g2": { x: 0.215, y: 0.655, zoom: 4.6, landmark: "NCX Orbital Spaceport", subDistrict: "Morro Rock" },
    "a3_g3": { x: 0.342, y: 0.835, zoom: 4.8, landmark: "Dogtown Convoy Highway", subDistrict: "Dogtown" },
    "a3_g4": { x: 0.365, y: 0.872, zoom: 4.8, landmark: "Dogtown Longshore Stacks", subDistrict: "Dogtown" },
    "a3_g5": { x: 0.336, y: 0.842, zoom: 4.8, landmark: "Dogtown Police Precinct", subDistrict: "Dogtown" },
    "a3_g6": { x: 0.326, y: 0.870, zoom: 4.8, landmark: "Terra Cognita Museum", subDistrict: "Dogtown" },
    "a3_g7": { x: 0.350, y: 0.858, zoom: 4.8, landmark: "Dogtown Black Market Vault", subDistrict: "Dogtown" },
    "a3_g8": { x: 0.438, y: 0.518, zoom: 4.8, landmark: "Corpo Plaza Datacenter", subDistrict: "Corpo Plaza" }
  };

  const FIXERS = {
    "Watson":        { name: "REGINA JONES",          handle: "FIXER // WATSON",          color: "#00f0ff", lines: ["Scanners lit up in Watson. Zero the targets and stay sharp.", "New contract on the wire, V. Clean sweep pays extra."] },
    "Japantown":     { name: "WAKAKO OKADA",          handle: "FIXER // WESTBROOK",       color: "#ff0055", lines: ["Tyger Claws are restless in Japantown. Handle this quietly.", "A delicate matter in Westbrook. Do not disappoint me."] },
    "Westbrook":     { name: "WAKAKO OKADA",          handle: "FIXER // WESTBROOK",       color: "#ff0055", lines: ["Westbrook sector needs pruning. Coordinates uploaded.", "Proceed to the pin, V. Eddies wait on completion."] },
    "Heywood":       { name: "PADRE IBARRA",          handle: "FIXER // HEYWOOD",         color: "#fcee0a", lines: ["Go with God, V. Heywood needs this stain wiped clean.", "Trouble on the Glen border. Bring judgment."] },
    "Santo Domingo": { name: "EL CAPITAN REYES",      handle: "FIXER // SANTO DOMINGO",   color: "#ffaa00", lines: ["Got a hot gig in Santo Domingo, choom. Burn rubber.", "Wheels and firepower needed in Arroyo. Let's roll."] },
    "Badlands":      { name: "DAKOTA SMITH",          handle: "FIXER // BADLANDS",        color: "#ffaa00", lines: ["Raffen and corps stirring dust out past the wall.", "Badlands telemetry locked. Watch the ridge line."] },
    "Pacifica":      { name: "MR. HANDS",             handle: "FIXER // PACIFICA",        color: "#b829ff", lines: ["Pacifica operates by its own laws. Proceed to the coordinates.", "Discreet work in Coastview. Details on your HUD."] },
    "Dogtown":       { name: "MR. HANDS",             handle: "FIXER // DOGTOWN",         color: "#b829ff", lines: ["BARGHEST patrols are thick tonight. Watch your chrome.", "High-stakes Dogtown vector locked. Execute cleanly."] },
    "City Center":   { name: "ROGUE AMENDIARES",      handle: "QUEEN OF AFTERLIFE",       color: "#fcee0a", lines: ["Corpo Plaza security is tight. Make it count, merc.", "Big-league contract in City Center. Don't flatline."] },
    "Corpo Plaza":   { name: "ROGUE AMENDIARES",      handle: "QUEEN OF AFTERLIFE",       color: "#fcee0a", lines: ["Arasaka's backyard. Check your deck before jacking in.", "Endgame territory, V. Bring everything you've got."] }
  };

  function getFixer(districtName) {
    return (districtName && FIXERS[districtName]) ? FIXERS[districtName] : FIXERS.Watson;
  }

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  function resolveQuest(quest) {
    if (!quest) return DISTRICTS.Watson;
    if (quest.id && QUESTS[quest.id]) return QUESTS[quest.id];
    const d = DISTRICTS[quest.district] || DISTRICTS.Watson;
    const jx = (hashSeed(quest.name + ":x") - 0.5) * 0.08;
    const jy = (hashSeed(quest.name + ":y") - 0.5) * 0.06;
    return {
      x: Math.max(0.06, Math.min(0.94, d.x + jx)),
      y: Math.max(0.06, Math.min(0.94, d.y + jy)),
      zoom: 4.5,
      landmark: quest.location || quest.name || quest.district || "Night City",
      subDistrict: quest.district || "Watson"
    };
  }

  function resolveDistrict(districtName, act) {
    if (districtName && DISTRICTS[districtName]) return DISTRICTS[districtName];
    if ((act || 1) >= 3) return DISTRICTS.Dogtown;
    return (act || 1) >= 2 ? DISTRICTS.Badlands : DISTRICTS.Watson;
  }

  return {
    MAP_IMAGE_PRIMARY,
    MAP_IMAGE_FALLBACK,
    BOUNDS,
    DISTRICTS,
    FIXERS,
    QUESTS,
    resolveQuest,
    resolveDistrict,
    getFixer
  };
})();
