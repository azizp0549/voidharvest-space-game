// VOIDHARVEST — ship.js
// The survey ship KESTREL: thrust physics, docking, mining, the four ship
// systems, and every way the hull can be hurt.

'use strict';

function newShip() {
  return {
    x: STATION.x + 90, y: STATION.y + 30,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: START_FUEL, hull: START_HULL,
    crystal: 0, alloy: 0, credits: 0, fuelOre: 0,
    charted: [],            // world ids already charted
    minedSites: {},         // site id -> ore taken
    systems: {
      scanner: { active: false, timer: 0, cooldown: 0 },
      shield: { active: false, timer: 0, cooldown: 0 },
      booster: { active: false, timer: 0, cooldown: 0 },
      repair: { active: false, timer: 0, cooldown: 0 },
    },
    autopilot: null,        // {x, y} or null
    dockedSite: null,       // site object the beam is locked to
    dockedStation: false,
    mining: false,
    mineAcc: 0,             // fractional ore since the last popup
    thrusting: false,
    hitFlash: 0,            // seconds of red flash after damage
    dead: false, deadReason: '',
  };
}

// One physics step. `keys` is the live keyboard state, `dt` seconds.
function updateShip(ship, keys, dt, world, game) {
  if (ship.dead) return;

  const sys = ship.systems;
  const boosting = sys.booster.active && ship.fuel > 0;
  const maxSpeed = boosting ? SHIP.boostSpeed : SHIP.maxSpeed;

  // Steering: A/D or arrows turn, W/up thrusts forward.
  let turning = 0;
  if (keys.left) turning -= 1;
  if (keys.right) turning += 1;
  ship.angle += turning * SHIP.turnRate * dt;

  ship.thrusting = false;
  if (keys.up) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.thrusting = true;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnThrust * dt);
  }

  // Mouse autopilot: steer toward the clicked point, thrust when far.
  if (ship.autopilot) {
    const d = dist(ship.x, ship.y, ship.autopilot.x, ship.autopilot.y);
    if (d < 26) {
      ship.autopilot = null;
    } else {
      const want = angleTo(ship.x, ship.y, ship.autopilot.x, ship.autopilot.y);
      ship.angle += clamp(angleDiff(ship.angle, want), -SHIP.turnRate * dt, SHIP.turnRate * dt);
      if (Math.abs(angleDiff(ship.angle, want)) < 0.6) {
        ship.vx += Math.cos(ship.angle) * SHIP.thrust * 0.8 * dt;
        ship.vy += Math.sin(ship.angle) * SHIP.thrust * 0.8 * dt;
        ship.thrusting = true;
        ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnThrust * 0.8 * dt);
      }
    }
  }

  // Booster burns extra fuel; it dies when the tank is empty.
  if (boosting) {
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnBoost * dt);
    if (ship.fuel <= 0) sys.booster.active = false;
  }

  // Drag + speed cap + world bounds.
  ship.vx *= Math.pow(1 - SHIP.drag, dt);
  ship.vy *= Math.pow(1 - SHIP.drag, dt);
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > maxSpeed) {
    ship.vx = (ship.vx / sp) * maxSpeed;
    ship.vy = (ship.vy / sp) * maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 30, WORLD_W - 30);
  ship.y = clamp(ship.y + ship.vy * dt, 30, WORLD_H - 30);

  // Gravity wells pull the ship.
  for (const w of world.wells) {
    const d = dist(ship.x, ship.y, w.x, w.y);
    if (d < w.r * 2.4 && d > 12) {
      const pull = w.pull * (1 - d / (w.r * 2.4)) * dt;
      ship.vx += ((w.x - ship.x) / d) * pull;
      ship.vy += ((w.y - ship.y) / d) * pull;
    }
  }

  // Charting: pass close to a world centre and it joins the survey.
  for (const w of WORLDS) {
    if (ship.charted.includes(w.id)) continue;
    const range = SHIP.chartRadius + (sys.scanner.active ? 220 : 0);
    if (dist(ship.x, ship.y, w.x, w.y) < w.r + range) {
      ship.charted.push(w.id);
      game.log('CHARTED ' + w.name + ' — ' + w.kind.toUpperCase());
      game.popup('WORLD CHARTED: ' + w.name, '#6ee7ff');
      game.audio.blip(880, 0.12, 'sine');
    }
  }

  // Docking: near a site (mining) or near the station (home).
  ship.dockedSite = null;
  ship.dockedStation = false;
  for (const s of world.sites) {
    if (!s.depleted && dist(ship.x, ship.y, s.x, s.y) < SHIP.dockRadius) {
      ship.dockedSite = s;
      break;
    }
  }
  if (dist(ship.x, ship.y, STATION.x, STATION.y) < SHIP.dockRadius + 30) {
    ship.dockedStation = true;
  }

  // Mining: hold the beam on a docked site; ore flows in batches of 25.
  ship.mining = false;
  if (ship.dockedSite) {
    ship.mining = true;
    const site = ship.dockedSite;
    const gain = MINE_RATE * dt;
    ship.mineAcc += gain;
    site.mined += gain;
    if (site.ore === 'fuel') {
      ship.fuelOre += gain;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + (gain / MINE_TICK) * FUEL_PICKUP * 0.2);
    } else if (site.ore === 'relic') {
      ship.credits += gain * (ORES.relic.value / MINE_TICK);
    } else if (site.ore === 'crystal') {
      ship.crystal += gain;
    } else {
      ship.alloy += gain;
    }
    if (ship.mineAcc >= MINE_TICK) {
      ship.mineAcc -= MINE_TICK;
      ship.minedSites[site.id] = (ship.minedSites[site.id] || 0) + MINE_TICK;
      const ore = ORES[site.ore];
      if (site.ore === 'relic') {
        game.popup('+' + ORES.relic.value + ' CR — RELIC SOLD', '#ff5d8f');
        game.log('Relic sold from ' + site.name + ' (+' + ORES.relic.value + ' CR)');
      } else if (site.ore === 'fuel') {
        game.popup('+FUEL REFINED', '#8dff6e');
        game.log('Fuel refined at ' + site.name);
      } else {
        game.popup('+' + MINE_TICK + ' ' + ore.name, ore.color);
        game.log('Mined +' + MINE_TICK + ' ' + ore.name + ' at ' + site.name);
      }
      game.audio.blip(520, 0.08, 'square');
      if (site.mined >= 120) {
        site.depleted = true;
        game.log(site.name + ' depleted — move on');
      }
    }
  } else {
    ship.mineAcc = 0;
  }

  // System timers.
  for (const id of Object.keys(sys)) {
    const s = sys[id];
    if (s.cooldown > 0) s.cooldown -= dt;
    if (s.timer > 0) {
      s.timer -= dt;
      if (s.timer <= 0) s.active = false;
    }
  }
  if (sys.shield.active) ship.fuel = Math.max(0, ship.fuel - 0.9 * dt);
  if (sys.shield.active && ship.fuel <= 0) sys.shield.active = false;

  if (ship.hitFlash > 0) ship.hitFlash -= dt;

  // Out of fuel, far from home: the survey ends here.
  if (ship.fuel <= 0 && !ship.dockedStation && !ship.dockedSite) {
    const dHome = dist(ship.x, ship.y, STATION.x, STATION.y);
    if (dHome > 500) {
      ship.dead = true;
      ship.deadReason = 'OUT OF FUEL — lost in the dark, ' + Math.round(dHome) + 'm from home';
    }
  }
}

// Damage the hull. The shield eats the hit; otherwise the hull flashes.
function damageShip(ship, amount, game, cause) {
  if (ship.dead) return;
  if (ship.systems.shield.active) {
    game.popup('SHIELD BLOCKED ' + Math.round(amount), '#9df0ff');
    return;
  }
  ship.hull = Math.max(0, ship.hull - amount);
  ship.hitFlash = 0.35;
  game.audio.blip(140, 0.15, 'sawtooth');
  if (cause) game.popup('-' + Math.round(amount) + ' HULL · ' + cause, '#ff5d5d');
  if (ship.hull <= 0) {
    ship.dead = true;
    ship.deadReason = cause ? 'HULL BREACH — ' + cause : 'HULL BREACH';
  }
}

// Asteroid + voidmite collisions, checked every frame.
function checkCollisions(ship, world, dt, game) {
  if (ship.dead) return;
  for (const a of world.asteroids) {
    if (dist(ship.x, ship.y, a.x, a.y) < a.r + SHIP.radius - 2) {
      damageShip(ship, COLLIDE_DMG, game, 'ASTEROID IMPACT');
      // Bounce off so the ship is not stuck inside the rock.
      const ang = angleTo(a.x, a.y, ship.x, ship.y);
      ship.vx += Math.cos(ang) * 160;
      ship.vy += Math.sin(ang) * 160;
      ship.x += Math.cos(ang) * (a.r + SHIP.radius);
      ship.y += Math.sin(ang) * (a.r + SHIP.radius);
      break;
    }
  }
  for (const m of world.mites) {
    if (dist(ship.x, ship.y, m.x, m.y) < 46) {
      m.chew += dt;
      damageShip(ship, MITE_TOUCH_DMG_S * dt, game, 'VOIDMITE ' + m.name);
      if (m.chew > 0.5) m.chew = 0;
    }
  }
}

// Fire a ship system from the hotbar.
function useSystem(ship, id, game) {
  const s = ship.systems[id];
  if (!s) return false;
  if (s.cooldown > 0) {
    game.popup(SYSTEMS.find((x) => x.id === id).name + ' RECHARGING', '#888');
    return false;
  }
  if (id === 'scanner') {
    s.active = true; s.timer = 10; s.cooldown = SYSTEMS[0].cooldown;
    game.log('Scanner sweep — sites revealed');
    game.popup('SCANNER SWEEP', '#6ee7ff');
    game.audio.blip(1200, 0.1, 'sine');
    return true;
  }
  if (id === 'shield') {
    s.active = !s.active;
    game.popup(s.active ? 'SHIELD UP' : 'SHIELD DOWN', '#9df0ff');
    game.audio.blip(s.active ? 660 : 440, 0.1, 'sine');
    return true;
  }
  if (id === 'booster') {
    s.active = !s.active;
    game.popup(s.active ? 'BOOSTER BURN' : 'BOOSTER OFF', '#ffb347');
    game.audio.blip(s.active ? 300 : 220, 0.1, 'sawtooth');
    return true;
  }
  if (id === 'repair') {
    if (ship.alloy < SYSTEMS[3].cost) {
      game.popup('REPAIR NEEDS 5 ALLOY', '#ff5d5d');
      return false;
    }
    if (ship.hull >= SHIP.hullMax) {
      game.popup('HULL ALREADY FULL', '#888');
      return false;
    }
    ship.alloy -= SYSTEMS[3].cost;
    ship.hull = Math.min(SHIP.hullMax, ship.hull + 25);
    s.cooldown = SYSTEMS[3].cooldown;
    game.popup('+25 HULL REPAIRED', '#8dff6e');
    game.log('Hull repaired (+25) — 5 alloy spent');
    game.audio.blip(500, 0.15, 'triangle');
    return true;
  }
  return false;
}
