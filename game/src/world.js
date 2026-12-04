// VOIDHARVEST — world.js
// Builds the star chart: starfield, asteroid belts, voidmites, gravity wells,
// and the mining sites attached to each world. Pure data + motion, no drawing.

'use strict';

function buildWorld(seed) {
  const rng = makeRng(seed);

  // Starfield: 420 stars scattered across the whole chart, with depth layers.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      r: rng.range(0.6, 2.4),
      layer: rng.pick([0.25, 0.5, 1]),
      tw: rng.range(0, Math.PI * 2),
      warm: rng.chance(0.22),
    });
  }

  // Nebula blobs: soft coloured clouds that give the chart its depth.
  const nebulae = [];
  const nebColors = ['#2a1a5e', '#0d3b4d', '#4d1a2a', '#1a3d2a', '#3d2a0d'];
  for (let i = 0; i < 14; i++) {
    nebulae.push({
      x: rng.range(150, WORLD_W - 150),
      y: rng.range(150, WORLD_H - 150),
      r: rng.range(220, 520),
      color: nebColors[i % nebColors.length],
      alpha: rng.range(0.10, 0.20),
    });
  }

  // Asteroids: one rock per belt entry, drifting slowly inside its ellipse.
  const asteroids = [];
  for (const belt of BELTS) {
    for (let i = 0; i < belt.count; i++) {
      const a = rng.range(0, Math.PI * 2);
      const rr = rng.range(0.25, 1);
      asteroids.push({
        belt: belt.id,
        x: belt.cx + Math.cos(a) * belt.rx * rr,
        y: belt.cy + Math.sin(a) * belt.ry * rr,
        r: rng.range(7, 22),
        rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.6, 0.6),
        vx: rng.range(-9, 9),
        vy: rng.range(-9, 9),
        jag: rng.range(0.7, 1.3),
        seed: rng.range(0, 100),
      });
    }
  }

  // Voidmites: living hazards with a home point they drift back toward.
  const mites = VOIDMITES.map((m) => ({
    id: m.id, name: m.name, x: m.x, y: m.y, homeX: m.x, homeY: m.y,
    speed: m.speed, aggro: m.aggro, dmg: m.dmg,
    angle: rng.range(0, Math.PI * 2),
    state: 'drift',       // drift | stalk | strike
    chew: 0,              // seconds spent chewing the hull
    wob: rng.range(0, Math.PI * 2),
  }));

  // Flatten every mining site into one list with its parent world attached.
  const sites = [];
  for (const w of WORLDS) {
    for (const s of w.sites) {
      sites.push({ ...s, worldId: w.id, worldName: w.name, mined: 0, depleted: false });
    }
  }

  return { stars, nebulae, asteroids, mites, sites, wells: WELLS };
}

// Advance the world's moving parts by dt seconds.
function updateWorld(world, ship, dt, time) {
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    // Rocks that wander out of their belt ellipse drift back toward it.
    const belt = BELTS.find((b) => b.id === a.belt);
    const ex = (a.x - belt.cx) / belt.rx;
    const ey = (a.y - belt.cy) / belt.ry;
    if (ex * ex + ey * ey > 1.15) {
      a.vx += (belt.cx - a.x) * 0.02 * dt;
      a.vy += (belt.cy - a.y) * 0.02 * dt;
    }
    a.x = clamp(a.x, 0, WORLD_W);
    a.y = clamp(a.y, 0, WORLD_H);
  }

  // Voidmite behaviour: drift home, stalk when the ship is near, strike.
  for (const m of world.mites) {
    const d = dist(m.x, m.y, ship.x, ship.y);
    m.wob += dt * 2;
    if (d < m.aggro) {
      m.state = d < 90 ? 'strike' : 'stalk';
      const ang = angleTo(m.x, m.y, ship.x, ship.y) + Math.sin(m.wob) * 0.25;
      const sp = m.state === 'strike' ? m.speed * 1.5 : m.speed;
      m.x += Math.cos(ang) * sp * dt;
      m.y += Math.sin(ang) * sp * dt;
      m.angle = ang;
    } else {
      m.state = 'drift';
      const ang = angleTo(m.x, m.y, m.homeX, m.homeY);
      m.x += Math.cos(ang) * m.speed * 0.35 * dt;
      m.y += Math.sin(ang) * m.speed * 0.35 * dt;
      m.angle = ang;
    }
    m.x = clamp(m.x, 40, WORLD_W - 40);
    m.y = clamp(m.y, 40, WORLD_H - 40);
  }
}

// The nearest hazard to the ship, for the threat ticker.
function nearestThreat(world, ship) {
  let best = null;
  let bestD = Infinity;
  const consider = (label, x, y, kind) => {
    const d = dist(ship.x, ship.y, x, y);
    if (d < bestD) { bestD = d; best = { label, d, kind }; }
  };
  for (const m of world.mites) consider('VOIDMITE ' + m.name, m.x, m.y, 'mite');
  for (const w of world.wells) consider('GRAVITY WELL ' + w.name.toUpperCase(), w.x, w.y, 'well');
  for (const a of world.asteroids) {
    const d = dist(ship.x, ship.y, a.x, a.y) - a.r;
    if (d < bestD) { bestD = d; best = { label: 'ASTEROID FIELD', d, kind: 'rock' }; }
  }
  return best;
}
