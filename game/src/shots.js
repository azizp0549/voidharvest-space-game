// VOIDHARVEST — shots.js
// Deterministic screenshot staging for ?shot=cover|mine|storm|end&seed=1.
// Each shot builds a fixed mid-game (or end-game) state and freezes it, so
// the render is identical on every run with the same seed.

'use strict';

function siteById(world, id) {
  return world.sites.find((s) => s.id === id);
}

function miteById(world, id) {
  return world.mites.find((m) => m.id === id);
}

function applyShot(game, name) {
  const ship = game.ship;
  const world = game.world;
  const now = game.time;

  // Common base: a mid-survey ship with a full log.
  function baseLog(lines) {
    game.logLines = lines.slice();
  }
  function popup(text, color) {
    game.popups.push({ text, color, t0: now - 0.6 });
  }

  if (name === 'cover') {
    // Dense mid-game action: the KESTREL between Emberreach and the
    // Shatter Belt, storm warning counting down, a voidmite stalking.
    ship.x = 950; ship.y = 620; ship.vx = 90; ship.vy = -40;
    ship.angle = -0.6; ship.thrusting = true;
    ship.fuel = 68; ship.hull = 81;
    ship.crystal = 34; ship.alloy = 18; ship.credits = 140;
    ship.charted = ['emberreach', 'the-pale', 'stormveil'];
    ship.minedSites = { 'cinder-flats': 25, 'grey-maria': 25 };
    ship.systems.scanner.active = true;
    ship.systems.scanner.timer = 6;
    ship.autopilot = { x: 1180, y: 480 };
    const gnasher = miteById(world, 'gnasher');
    gnasher.x = 1082; gnasher.y = 648; gnasher.state = 'stalk';
    const longjaw = miteById(world, 'longjaw');
    longjaw.x = 2400; longjaw.y = 900; longjaw.state = 'drift';
    const hollow = miteById(world, 'hollowteeth');
    hollow.x = 1650; hollow.y = 900; hollow.state = 'drift';
    game.solClock = { day: 1, elapsed: 300, untilStorm: 41, warned: true, stormActive: false };
    baseLog([
      'CHARTED EMBERREACH — lava world',
      'Mined +25 CRYSTAL at Cinder Flats',
      'Relic sold from Canopy Ruin (+140 CR)',
      'VOIDMITE GNASHER closing in',
    ]);
    popup('+25 CRYSTAL', '#6ee7ff');
    popup('+140 CR', '#ff5d8f');
    game.elapsed = 212;
    game.state = 'play';
    return true;
  }

  if (name === 'mine') {
    // Docked at Frost Shelf on Glaciara, beam on, scanner sweeping.
    const site = siteById(world, 'frost-shelf');
    ship.x = site.x + 42; ship.y = site.y + 18;
    ship.vx = 0; ship.vy = 0; ship.angle = angleTo(ship.x, ship.y, site.x, site.y);
    ship.fuel = 74; ship.hull = 92;
    ship.crystal = 47; ship.alloy = 12; ship.credits = 280;
    ship.charted = ['emberreach', 'glaciara', 'the-pale'];
    ship.minedSites = { 'cinder-flats': 25, 'grey-maria': 25 };
    ship.dockedSite = site;
    ship.mining = true;
    ship.systems.scanner.active = true;
    ship.systems.scanner.timer = 8;
    for (const m of world.mites) { m.x = 2400; m.y = 1500; m.state = 'drift'; }
    game.solClock = { day: 1, elapsed: 180, untilStorm: 180, warned: false, stormActive: false };
    baseLog([
      'CHARTED GLACIARA — ice world',
      'Scanner sweep — sites revealed',
      'Docked at Frost Shelf',
      'Mined +25 CRYSTAL at Frost Shelf',
    ]);
    popup('+25 CRYSTAL', '#6ee7ff');
    game.elapsed = 168;
    game.state = 'play';
    return true;
  }

  if (name === 'storm') {
    // The solar storm is hitting: hull low, shield burning, Longjaw striking.
    ship.x = 1500; ship.y = 1100; ship.vx = -60; ship.vy = 30;
    ship.angle = 2.6; ship.thrusting = true;
    ship.fuel = 41; ship.hull = 23;
    ship.crystal = 52; ship.alloy = 30; ship.credits = 620;
    ship.charted = ['emberreach', 'glaciara', 'stormveil', 'rustmire'];
    ship.minedSites = { 'cinder-flats': 25, 'frost-shelf': 25, 'dune-sea': 25 };
    ship.systems.shield.active = true;
    ship.systems.shield.timer = 4;
    const longjaw = miteById(world, 'longjaw');
    longjaw.x = 1661; longjaw.y = 1100; longjaw.state = 'strike';
    const gnasher = miteById(world, 'gnasher');
    gnasher.x = 800; gnasher.y = 500; gnasher.state = 'drift';
    const hollow = miteById(world, 'hollowteeth');
    hollow.x = 2100; hollow.y = 500; hollow.state = 'drift';
    game.solClock = { day: 1, elapsed: 365, untilStorm: 0, warned: true, stormActive: true };
    game.stormIntensity = 1;
    baseLog([
      'SOLAR STORM WARNING — shield up',
      'VOIDMITE LONGJAW striking!',
      'Hull breach risk — seek cover',
      'CHARTED RUSTMIRE — desert world',
    ]);
    popup('-4 HULL', '#ff5d5d');
    game.elapsed = 301;
    game.state = 'play';
    return true;
  }

  if (name === 'end') {
    // The survey is done: full stats on the end screen.
    ship.x = STATION.x + 90; ship.y = STATION.y + 30;
    ship.fuel = 22; ship.hull = 64;
    ship.crystal = 62; ship.alloy = 44; ship.credits = 1240;
    ship.charted = WORLDS.map((w) => w.id);
    ship.minedSites = { 'cinder-flats': 25, 'frost-shelf': 25, 'dune-sea': 25, 'grey-maria': 25 };
    ship.dockedStation = true;
    game.solClock = { day: 1, elapsed: 342, untilStorm: 18, warned: true, stormActive: false };
    baseLog([
      'CHARTED THE PALE — dead moon',
      'Crystal goal reached: 62',
      'Docked at Harborlight Station',
      'SURVEY COMPLETE',
    ]);
    game.elapsed = 342;
    game.won = true;
    game.rank = 'S-RANK PROSPECTOR';
    game.state = 'end';
    return true;
  }

  return false;
}
