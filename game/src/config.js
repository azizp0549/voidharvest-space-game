// VOIDHARVEST — config.js
// All tuning numbers, world names, hazard names and ship-system definitions.
// Nothing here is read from the network; everything is plain data.

'use strict';

// Canvas + world geometry
const VIEW_W = 1280;
const VIEW_H = 840;
const WORLD_W = 3400;
const WORLD_H = 2400;

// Time: one SOL is the storm clock. The storm warns, then strikes.
const SOL_LENGTH_S = 360;        // one full SOL, in seconds of play
const STORM_WARN_AT_S = 300;     // warning banner appears, countdown runs
const STORM_HIT_AT_S = 360;      // storm strikes; hull drains until it passes
const STORM_DURATION_S = 45;     // storm lasts this long, then the sky clears

// Ship tuning
const SHIP = {
  radius: 14,
  thrust: 260,          // px/s^2
  maxSpeed: 320,        // px/s
  boostSpeed: 520,      // px/s while BOOSTER is on
  drag: 0.6,            // per-second velocity damping
  turnRate: 4.6,        // rad/s
  fuelMax: 100,
  fuelBurnThrust: 0.55, // fuel per second of thrust
  fuelBurnBoost: 1.6,   // extra fuel per second while boosting
  hullMax: 100,
  dockRadius: 66,       // distance to a site / station that counts as docked
  chartRadius: 150,     // distance to a world centre that charts it
};

// The six original worlds. Each carries two mining sites.
const WORLDS = [
  {
    id: 'emberreach', name: 'EMBERREACH', kind: 'lava world',
    x: 560, y: 520, r: 150, color: '#ff6a2a', glow: '#ff9a3d',
    desc: 'Rivers of molten glass under a black sky.',
    sites: [
      { id: 'cinder-flats', name: 'Cinder Flats', ore: 'crystal', x: 430, y: 640 },
      { id: 'ash-vents', name: 'Ash Vents', ore: 'alloy', x: 700, y: 430 },
    ],
  },
  {
    id: 'glaciara', name: 'GLACIARA', kind: 'ice world',
    x: 2620, y: 480, r: 140, color: '#7fd4ff', glow: '#c8ecff',
    desc: 'Glaciers that sing when the wind crosses them.',
    sites: [
      { id: 'frost-shelf', name: 'Frost Shelf', ore: 'crystal', x: 2500, y: 590 },
      { id: 'blue-crevasse', name: 'Blue Crevasse', ore: 'fuel', x: 2760, y: 380 },
    ],
  },
  {
    id: 'verdant', name: 'VERDANT HOLLOW', kind: 'forest world',
    x: 700, y: 1880, r: 165, color: '#5ed67a', glow: '#9df0a8',
    desc: 'A hollow world, green all the way down.',
    sites: [
      { id: 'moss-basin', name: 'Moss Basin', ore: 'alloy', x: 560, y: 1990 },
      { id: 'canopy-ruin', name: 'Canopy Ruin', ore: 'relic', x: 850, y: 1760 },
    ],
  },
  {
    id: 'rustmire', name: 'RUSTMIRE', kind: 'desert world',
    x: 2680, y: 1900, r: 155, color: '#d98a3d', glow: '#f0b26b',
    desc: 'Red dunes that bury whole machines.',
    sites: [
      { id: 'dune-sea', name: 'Dune Sea', ore: 'alloy', x: 2540, y: 2010 },
      { id: 'salt-flats', name: 'Salt Flats', ore: 'crystal', x: 2830, y: 1780 },
    ],
  },
  {
    id: 'stormveil', name: 'STORMVEIL', kind: 'gas giant',
    x: 1650, y: 1180, r: 210, color: '#b78cff', glow: '#d9b8ff',
    desc: 'A banded giant that never stops turning.',
    sites: [
      { id: 'violet-bands', name: 'Violet Bands', ore: 'fuel', x: 1470, y: 1290 },
      { id: 'eye-of-veil', name: 'Eye of Veil', ore: 'relic', x: 1830, y: 1070 },
    ],
  },
  {
    id: 'the-pale', name: 'THE PALE', kind: 'dead moon',
    x: 1650, y: 260, r: 105, color: '#c9c9c9', glow: '#e8e8e8',
    desc: 'A pale moon. Nothing here has ever spoken.',
    sites: [
      { id: 'grey-maria', name: 'Grey Maria', ore: 'crystal', x: 1560, y: 330 },
      { id: 'silent-crater', name: 'Silent Crater', ore: 'alloy', x: 1750, y: 190 },
    ],
  },
];

// Harborlight Station — home. Dock here with the survey done to win.
const STATION = { x: 1700, y: 2050, r: 46, name: 'HARBORLIGHT STATION' };

// The three ores. Relics are sold for credits on the spot.
const ORES = {
  crystal: { name: 'CRYSTAL', color: '#6ee7ff', value: 0, goal: 60 },
  alloy:   { name: 'ALLOY',   color: '#ffb347', value: 0, goal: 0 },
  fuel:    { name: 'FUEL',    color: '#8dff6e', value: 0, goal: 0 },
  relic:   { name: 'RELIC',   color: '#ff5d8f', value: 140, goal: 0 },
};

// The nine hazards: 3 asteroid belts, 3 named voidmites, the solar storm,
// 2 gravity wells.
const BELTS = [
  { id: 'shatter-belt', name: 'Shatter Belt', cx: 1150, cy: 700, rx: 330, ry: 150, count: 26 },
  { id: 'gravel-reach', name: 'Gravel Reach', cx: 2150, cy: 1350, rx: 300, ry: 130, count: 22 },
  { id: 'debris-ring', name: 'Debris Ring', cx: 1150, cy: 1650, rx: 280, ry: 120, count: 20 },
];

const VOIDMITES = [
  { id: 'gnasher', name: 'GNASHER', x: 1050, y: 850, speed: 74, aggro: 420, dmg: 6 },
  { id: 'longjaw', name: 'LONGJAW', x: 2300, y: 1150, speed: 88, aggro: 480, dmg: 9 },
  { id: 'hollowteeth', name: 'HOLLOWTEETH', x: 1650, y: 700, speed: 66, aggro: 380, dmg: 5 },
];

const WELLS = [
  { id: 'the-maw', name: 'The Maw', x: 3000, y: 1150, r: 130, pull: 150 },
  { id: 'dark-eddy', name: 'Dark Eddy', x: 400, y: 1150, r: 110, pull: 120 },
];

// The four ship systems on hotbar 1-4.
const SYSTEMS = [
  { key: '1', id: 'scanner', name: 'SCANNER', desc: 'Reveals sites, extends chart range', cost: 0, cooldown: 6 },
  { key: '2', id: 'shield', name: 'SHIELD', desc: 'Blocks damage, drains fuel', cost: 0, cooldown: 0 },
  { key: '3', id: 'booster', name: 'BOOSTER', desc: 'Fast burn, heavy fuel', cost: 0, cooldown: 0 },
  { key: '4', id: 'repair', name: 'REPAIR', desc: 'Spends 5 alloy, restores 25 hull', cost: 5, cooldown: 8 },
];

const WIN = { worlds: 6, crystal: 60 };
const MINE_RATE = 5;          // ore units per second while the beam holds
const MINE_TICK = 25;         // popup fires per 25 ore mined at a site
const COLLIDE_DMG = 8;        // hull lost on an asteroid hit
const STORM_DRAIN = 2.2;      // hull per second during the storm (unshielded)
const MITE_TOUCH_DMG_S = 4;   // hull per second while a voidmite chews the hull
const FUEL_PICKUP = 30;       // fuel gained per fuel-ore tick batch
const START_FUEL = 100;
const START_HULL = 100;
