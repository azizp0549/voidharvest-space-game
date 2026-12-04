// VOIDHARVEST — render.js
// All canvas drawing: nebula, starfield, planets, belts, voidmites, the
// KESTREL, the mining beam and the solar storm. Art is code, not images.

'use strict';

function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawStarfield(world, cam, time) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const n of world.nebulae) {
      const sx = (n.x - cam.x * 0.12) % WORLD_W;
      const sy = (n.y - cam.y * 0.12) % WORLD_H;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
      g.addColorStop(0, n.color + 'cc');
      g.addColorStop(1, n.color + '00');
      ctx.globalAlpha = n.alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of world.stars) {
      const sx = s.x - cam.x * s.layer;
      const sy = s.y - cam.y * s.layer;
      if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe9ff';
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBelts(world, cam) {
    ctx.save();
    ctx.setLineDash([10, 14]);
    ctx.lineWidth = 1.5;
    for (const b of BELTS) {
      ctx.strokeStyle = 'rgba(200,180,140,0.28)';
      ctx.beginPath();
      ctx.ellipse(b.cx - cam.x, b.cy - cam.y, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(220,200,150,0.55)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.name.toUpperCase(), clamp(b.cx - cam.x, 90, VIEW_W - 90), clamp(b.cy - b.ry - 10 - cam.y, 16, VIEW_H - 10));
    }
    ctx.restore();
  }

  function drawWells(world, cam, time) {
    for (const w of world.wells) {
      const sx = w.x - cam.x;
      const sy = w.y - cam.y;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, w.r);
      g.addColorStop(0, 'rgba(20,0,40,0.9)');
      g.addColorStop(0.55, 'rgba(80,30,140,0.35)');
      g.addColorStop(1, 'rgba(80,30,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, w.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,140,255,0.5)';
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const rr = w.r * (0.35 + k * 0.22);
        const a0 = time * (0.5 + k * 0.2) + k * 2;
        ctx.beginPath();
        ctx.arc(sx, sy, rr, a0, a0 + Math.PI * 1.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#c9a8ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(w.name.toUpperCase(), sx, sy + w.r + 16);
    }
  }

  function drawPlanet(w, cam, ship, time) {
    const sx = w.x - cam.x;
    const sy = w.y - cam.y;
    if (sx < -w.r - 200 || sx > VIEW_W + w.r + 200 || sy < -w.r - 200 || sy > VIEW_H + w.r + 200) return;
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(sx, sy, w.r * 0.7, sx, sy, w.r * 1.5);
    glow.addColorStop(0, w.glow + '55');
    glow.addColorStop(1, w.glow + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, w.r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    const body = ctx.createRadialGradient(sx - w.r * 0.35, sy - w.r * 0.35, w.r * 0.1, sx, sy, w.r);
    body.addColorStop(0, w.glow);
    body.addColorStop(0.55, w.color);
    body.addColorStop(1, '#0a0a18');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, w.r, 0, Math.PI * 2);
    ctx.fill();
    // Surface bands / texture strokes.
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, w.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 5;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.ellipse(sx, sy + k * w.r * 0.3, w.r * 1.05, w.r * 0.22, 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy - w.r * 0.45, w.r * 0.9, w.r * 0.16, -0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Rings for the gas giant.
    if (w.id === 'stormveil') {
      ctx.strokeStyle = 'rgba(220,190,255,0.5)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(sx, sy, w.r * 1.55, w.r * 0.32, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Charted tick + label.
    const charted = ship.charted.includes(w.id);
    ctx.fillStyle = charted ? '#8dff6e' : '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText((charted ? '✓ ' : '') + w.name, sx, sy - w.r - 14);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '11px monospace';
    ctx.fillText(w.kind.toUpperCase() + '  ·  ' + w.sites.length + ' SITES', sx, sy - w.r + 2);
    // Orbit ring showing the chart radius.
    ctx.strokeStyle = charted ? 'rgba(141,255,110,0.25)' : 'rgba(255,255,255,0.14)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(sx, sy, w.r + SHIP.chartRadius * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawSites(world, cam, ship, time) {
    const showAll = ship.systems.scanner.active;
    for (const s of world.sites) {
      const sx = s.x - cam.x;
      const sy = s.y - cam.y;
      if (sx < -30 || sx > VIEW_W + 30 || sy < -30 || sy > VIEW_H + 30) continue;
      const ore = ORES[s.ore];
      const near = dist(ship.x, ship.y, s.x, s.y) < 320;
      if (!showAll && !near && !ship.minedSites[s.id]) continue;
      const pulse = 0.6 + 0.4 * Math.sin(time * 3 + s.x);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.globalAlpha = s.depleted ? 0.3 : pulse;
      ctx.fillStyle = ore.color;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
      ctx.globalAlpha = 1;
      // No text labels where the minimap sits, or for the site being mined
      // (the beam already names it).
      const underMinimap = sx > 1050 && sy > 100 && sy < 260;
      if (underMinimap || ship.dockedSite === s) continue;
      ctx.fillStyle = s.depleted ? '#777' : ore.color;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.name.toUpperCase() + (s.depleted ? ' (DEPLETED)' : ''), sx, sy - 16);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '10px monospace';
      ctx.fillText(ore.name + (s.depleted ? '' : '  ·  DOCK TO MINE'), sx, sy + 26);
    }
  }

  function drawStation(cam, ship, time) {
    const sx = STATION.x - cam.x;
    const sy = STATION.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.15);
    ctx.strokeStyle = '#9df0ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#12303e';
    ctx.beginPath();
    ctx.arc(0, 0, STATION.r - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9df0ff';
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.fillRect(Math.cos(a) * (STATION.r - 2) - 3, Math.sin(a) * (STATION.r - 2) - 3, 6, 6);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#9df0ff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ship.dockedStation ? '◉ DOCKED — HARBORLIGHT' : 'HARBORLIGHT STATION', sx, sy - STATION.r - 12);
    if (!ship.dockedStation) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '10px monospace';
      ctx.fillText('HOME  ·  DOCK TO FINISH THE SURVEY', sx, sy + STATION.r + 20);
    }
  }

  function drawAsteroids(world, cam) {
    for (const a of world.asteroids) {
      const sx = a.x - cam.x;
      const sy = a.y - cam.y;
      if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a.rot);
      ctx.fillStyle = '#6b6258';
      ctx.strokeStyle = '#a89a85';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const rr = a.r * (0.8 + 0.25 * Math.sin(a.seed + k * 2.7));
        if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(-a.r * 0.25, -a.r * 0.2, a.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawMites(world, cam, time) {
    for (const m of world.mites) {
      const sx = m.x - cam.x;
      const sy = m.y - cam.y;
      if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
      const col = m.state === 'strike' ? '#ff5d5d' : m.state === 'stalk' ? '#ffb347' : '#b78cff';
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(m.angle);
      // Spiky body.
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2;
        const rr = k % 2 === 0 ? 20 : 11;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.arc(4, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      // Eye.
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(10, -3, 3.2, 0, Math.PI * 2);
      ctx.arc(10, 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2222';
      ctx.beginPath();
      ctx.arc(10.8, -3, 1.5, 0, Math.PI * 2);
      ctx.arc(10.8, 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Name + state, clamped so the label never clips off the screen edge.
      ctx.fillStyle = col;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      const tag = m.state === 'drift' ? 'DRIFTING' : m.state === 'stalk' ? 'STALKING YOU' : 'STRIKING!';
      ctx.fillText('VOIDMITE ' + m.name + ' · ' + tag, clamp(sx, 110, VIEW_W - 110), sy - 30);
    }
  }

  function drawShip(ship, cam, time) {
    const sx = ship.x - cam.x;
    const sy = ship.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    // Shield bubble.
    if (ship.systems.shield.active) {
      ctx.strokeStyle = 'rgba(120,220,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 30 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,220,255,0.10)';
      ctx.fill();
    }
    ctx.rotate(ship.angle);
    // Engine flame (length from the clock, so a staged shot is deterministic).
    if (ship.thrusting) {
      const fl = 16 + 8 * Math.abs(Math.sin(time * 9));
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - fl, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a survey dart.
    ctx.fillStyle = '#dfe9ff';
    ctx.strokeStyle = '#4a6a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Canopy.
    ctx.fillStyle = '#6ee7ff';
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Hit flash ring.
    if (ship.hitFlash > 0) {
      ctx.strokeStyle = 'rgba(255,60,60,' + Math.min(1, ship.hitFlash * 3) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Autopilot marker.
    if (ship.autopilot) {
      const tx = ship.autopilot.x - cam.x;
      const ty = ship.autopilot.y - cam.y;
      ctx.strokeStyle = '#6ee7ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx - 18, ty);
      ctx.lineTo(tx + 18, ty);
      ctx.moveTo(tx, ty - 18);
      ctx.lineTo(tx, ty + 18);
      ctx.stroke();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(110,231,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Mining beam.
    if (ship.mining && ship.dockedSite) {
      const tx = ship.dockedSite.x - cam.x;
      const ty = ship.dockedSite.y - cam.y;
      const ore = ORES[ship.dockedSite.ore];
      ctx.save();
      ctx.strokeStyle = ore.color;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
      // Sparks at the impact point (placed from the clock + index, deterministic).
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4 + time * 0.7;
        const rr = 4 + ((k * 7) % 8);
        ctx.fillRect(tx + Math.cos(a) * rr - 1.5, ty + Math.sin(a) * rr - 1.5, 3, 3);
      }
      ctx.fillStyle = ore.color;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MINING ' + ship.dockedSite.name.toUpperCase(), tx, ty - 34);
    }
  }

  // Solar storm: red wash + fast streaks across the whole view.
  function drawStorm(cam, time, intensity) {
    ctx.fillStyle = 'rgba(255,40,20,' + (0.10 * intensity) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.globalAlpha = 0.5 * intensity;
    ctx.strokeStyle = '#ff8a5d';
    ctx.lineWidth = 2;
    for (let k = 0; k < 26; k++) {
      const x = ((k * 211 + time * 900) % (VIEW_W + 200)) - 100;
      const y = (k * 137) % VIEW_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 60 - (k % 5) * 14, y + 22);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPopups(game, time) {
    ctx.textAlign = 'center';
    game.popups.forEach((p, i) => {
      const age = time - p.t0;
      if (age > 2.2) return;
      const alpha = age < 0.2 ? age / 0.2 : age > 1.6 ? (2.2 - age) / 0.6 : 1;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, VIEW_W / 2, 200 - age * 26 - i * 26);
    });
    ctx.globalAlpha = 1;
  }

  return {
    ctx,
    drawStarfield, drawBelts, drawWells, drawPlanet, drawSites,
    drawStation, drawAsteroids, drawMites, drawShip, drawStorm, drawPopups,
  };
}
