// VOIDHARVEST — hud.js
// HUD, discovery log, minimap, objective arrow, threat ticker, title screen
// and end screen. Everything is drawn on the same canvas, monospace type.

'use strict';

function makeHud(canvas) {
  const ctx = canvas.getContext('2d');

  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(4,10,24,' + (alpha || 0.72) + ')';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120,200,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function bar(x, y, w, h, frac, color, label, text) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 4, y + h - 4);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 4, y + h - 4);
    ctx.textAlign = 'left';
  }

  // Top-left: ship status. Top-right: cargo + SOL clock. Centre: banners.
  function drawHud(game, time) {
    const ship = game.ship;
    ctx.textAlign = 'left';

    // --- left status panel ---
    panel(10, 10, 300, 92);
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('KESTREL · SURVEY SHIP', 20, 30);
    bar(20, 38, 280, 16, ship.fuel / SHIP.fuelMax, ship.fuel < 25 ? '#ff5d5d' : '#ffb347', 'FUEL', Math.round(ship.fuel) + '%');
    bar(20, 60, 280, 16, ship.hull / SHIP.hullMax, ship.hull < 30 ? '#ff5d5d' : '#8dff6e', 'HULL', Math.round(ship.hull) + '%');
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px monospace';
    ctx.fillText('WORLDS ' + ship.charted.length + '/6   ·   SITES MINED ' + Object.keys(ship.minedSites).length + '/12', 20, 94);

    // --- right cargo + clock panel ---
    panel(970, 10, 300, 92);
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('◆ CRYSTAL ' + Math.floor(ship.crystal) + ' / ' + WIN.crystal, 982, 30);
    ctx.fillStyle = '#ffb347';
    ctx.fillText('◆ ALLOY ' + Math.floor(ship.alloy), 982, 50);
    ctx.fillStyle = '#ff5d8f';
    ctx.fillText('◆ CREDITS ' + Math.floor(ship.credits) + ' CR', 982, 70);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    const sol = game.solClock;
    ctx.fillText('SOL ' + sol.day + '  ·  ' + fmtTime(Math.max(0, sol.untilStorm)), 982, 90);
    ctx.fillStyle = sol.stormActive ? '#ff5d5d' : sol.warned ? '#ffb347' : 'rgba(255,255,255,0.6)';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(sol.stormActive ? '!! STORM ACTIVE !!' : sol.warned ? 'STORM WARNING' : 'CLEAR SKIES', 1262, 90);
    ctx.textAlign = 'left';

    // --- feature banner, top centre ---
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('6 WORLDS · 12 SITES · 3 ORES · 9 HAZARDS · 4 SYSTEMS · 1 STORM', VIEW_W / 2, 26);
    ctx.textAlign = 'left';

    // --- storm countdown banner ---
    if (game.solClock.warned && !game.solClock.stormActive) {
      const left = Math.max(0, game.solClock.untilStorm);
      panel(VIEW_W / 2 - 190, 44, 380, 30, 0.8);
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('SOLAR STORM IN ' + fmtTime(left), VIEW_W / 2, 65);
    }
    if (game.solClock.stormActive) {
      panel(VIEW_W / 2 - 190, 44, 380, 30, 0.85);
      ctx.fillStyle = '#ff5d5d';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('!! SOLAR STORM — HULL DRAINING !!', VIEW_W / 2, 65);
    }

    // --- minimap, right edge below the cargo panel ---
    drawMinimap(game);

    // --- discovery log, bottom-left ---
    panel(10, 648, 400, 118);
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', 20, 666);
    ctx.font = '12px monospace';
    const entries = game.logLines.slice(-4);
    entries.forEach((line, i) => {
      ctx.fillStyle = i === entries.length - 1 ? '#ffffff' : 'rgba(255,255,255,0.6)';
      ctx.fillText('> ' + line, 20, 686 + i * 18);
    });

    // --- threat ticker, bottom-right ---
    const threat = game.threat;
    panel(870, 648, 400, 118);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('NEAREST THREAT', 882, 666);
    ctx.fillStyle = '#fff';
    ctx.font = '13px monospace';
    if (threat) {
      ctx.fillText(threat.label + '  ' + Math.round(threat.d) + 'm', 882, 690);
      ctx.fillStyle = threat.kind === 'mite' ? '#ff5d5d' : 'rgba(255,255,255,0.7)';
      ctx.font = '12px monospace';
      ctx.fillText(threat.kind === 'mite' ? 'IT IS HUNTING YOU — KEEP MOVING' : 'GIVE IT ROOM OR SHIELD UP', 882, 712);
    } else {
      ctx.fillText('CLEAR SKIES', 882, 690);
    }
    // Objective line.
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('OBJECTIVE', 882, 740);
    ctx.fillStyle = '#fff';
    ctx.font = '12px monospace';
    ctx.fillText(game.objectiveText, 882, 758);

    // --- hotbar, bottom centre ---
    drawHotbar(game);

    // --- dock hint ---
    if (ship.dockedSite) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8dff6e';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('MINING ' + ship.dockedSite.name.toUpperCase() + ' — HOLD POSITION', VIEW_W / 2, 620);
    } else if (ship.dockedStation) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9df0ff';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('DOCKED AT HARBORLIGHT — PRESS ENTER TO FINISH THE SURVEY', VIEW_W / 2, 620);
    }
  }

  function drawHotbar(game) {
    const ship = game.ship;
    const w = 110, gap = 8;
    const total = SYSTEMS.length * w + (SYSTEMS.length - 1) * gap;
    let x = VIEW_W / 2 - total / 2;
    const y = 772;
    SYSTEMS.forEach((s) => {
      const st = ship.systems[s.id];
      panel(x, y, w, 44, st.active ? 0.9 : 0.6);
      if (st.active) {
        ctx.strokeStyle = '#6ee7ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 0.5, y + 0.5, w, 44);
      }
      ctx.fillStyle = st.cooldown > 0 ? '#777' : '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[' + s.key + '] ' + s.name, x + w / 2, y + 18);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '10px monospace';
      ctx.fillText(st.active ? 'ACTIVE' : st.cooldown > 0 ? 'READY IN ' + Math.ceil(st.cooldown) + 's' : 'READY', x + w / 2, y + 34);
      x += w + gap;
    });
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / ARROWS thrust  ·  CLICK autopilot  ·  1-4 systems  ·  M mute', VIEW_W / 2, y + 60);
    ctx.textAlign = 'left';
  }

  function drawMinimap(game) {
    const ship = game.ship;
    const mw = 200, mh = 132;
    const mx = VIEW_W - mw - 10, my = 112;
    panel(mx, my, mw, mh, 0.92);
    const sx = mw / WORLD_W, sy = mh / WORLD_H;
    // Worlds.
    for (const w of WORLDS) {
      ctx.fillStyle = ship.charted.includes(w.id) ? '#8dff6e' : w.color;
      ctx.beginPath();
      ctx.arc(mx + w.x * sx, my + w.y * sy, w.id === 'stormveil' ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Station.
    ctx.fillStyle = '#9df0ff';
    ctx.fillRect(mx + STATION.x * sx - 3, my + STATION.y * sy - 3, 6, 6);
    // Voidmites.
    ctx.fillStyle = '#ff5d5d';
    for (const m of game.world.mites) {
      ctx.fillRect(mx + m.x * sx - 2, my + m.y * sy - 2, 4, 4);
    }
    // Ship.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + ship.x * sx, my + ship.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(mx + ship.x * sx - 6, my + ship.y * sy - 6, 12, 12);
    // Viewport box.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(mx + game.cam.x * sx, my + game.cam.y * sy, VIEW_W * sx, VIEW_H * sy);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('STAR CHART', mx + 4, my + 12);
  }

  // Objective arrow at the screen edge, pointing at the current goal.
  function drawObjectiveArrow(game) {
    const ship = game.ship;
    let tx, ty, label;
    if (ship.charted.length < WORLDS.length) {
      const next = WORLDS.find((w) => !ship.charted.includes(w.id));
      tx = next.x; ty = next.y; label = 'NEXT: ' + next.name;
    } else if (ship.crystal < WIN.crystal) {
      const site = game.world.sites.find((s) => s.ore === 'crystal' && !s.depleted);
      if (site) { tx = site.x; ty = site.y; label = 'MINE CRYSTAL: ' + site.name.toUpperCase(); }
      else { tx = STATION.x; ty = STATION.y; label = 'RETURN HOME'; }
    } else {
      tx = STATION.x; ty = STATION.y; label = 'DOCK AT HARBORLIGHT';
    }
    const sx = tx - game.cam.x;
    const sy = ty - game.cam.y;
    if (sx > 60 && sx < VIEW_W - 60 && sy > 110 && sy < VIEW_H - 90) return;
    const cx = clamp(sx, 70, VIEW_W - 70);
    // Keep the arrow out of the bottom HUD band (log / threat / hotbar).
    const cy = clamp(sy, 120, 600);
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#6ee7ff';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label + '  ' + Math.round(dist(ship.x, ship.y, tx, ty)) + 'm', clamp(cx, 120, VIEW_W - 120), cy - 16);
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(3,5,14,0.92)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 84px monospace';
    ctx.fillText('VOIDHARVEST', VIEW_W / 2, 210);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('chart 6 worlds, mine 3 ores, outrun the solar storm.', VIEW_W / 2, 256);
    ctx.fillStyle = '#fff';
    ctx.font = '16px monospace';
    ctx.fillText('You are the survey ship KESTREL. Chart all six worlds, mine 60 crystal,', VIEW_W / 2, 320);
    ctx.fillText('and dock at Harborlight Station before the storm — or the voidmites — end you.', VIEW_W / 2, 346);
    ctx.fillStyle = '#9df0ff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('WASD / ARROWS — thrust      CLICK — autopilot      1-4 — ship systems', VIEW_W / 2, 420);
    ctx.fillText('DOCK AT A SITE TO MINE  ·  SCANNER REVEALS SITES  ·  SHIELD BLOCKS DAMAGE', VIEW_W / 2, 448);
    ctx.fillStyle = '#8dff6e';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('6 WORLDS · 12 SITES · 3 ORES · 9 HAZARDS · 4 SHIP SYSTEMS · 1 STORM TO OUTRUN', VIEW_W / 2, 500);
    const blink = 0.78 + 0.22 * Math.sin(game.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, 580);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '12px monospace';
    ctx.fillText('A complete space exploration game — art and sound drawn by code, nothing fetched.', VIEW_W / 2, 640);
  }

  function drawEnd(game) {
    const ship = game.ship;
    const won = game.won;
    ctx.fillStyle = won ? 'rgba(3,14,8,0.93)' : 'rgba(14,3,3,0.93)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#8dff6e' : '#ff5d5d';
    ctx.font = 'bold 64px monospace';
    ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION FAILED', VIEW_W / 2, 200);
    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(won ? 'The KESTREL came home. The chart is full.' : ship.deadReason, VIEW_W / 2, 250);
    // Stats table.
    const rows = [
      ['WORLDS CHARTED', ship.charted.length + ' / 6'],
      ['CRYSTAL', Math.floor(ship.crystal) + ''],
      ['ALLOY', Math.floor(ship.alloy) + ''],
      ['CREDITS', Math.floor(ship.credits) + ' CR'],
      ['TIME', fmtTime(game.elapsed)],
      ['RANK', game.rank],
    ];
    ctx.font = 'bold 20px monospace';
    rows.forEach((r, i) => {
      const y = 320 + i * 42;
      ctx.fillStyle = '#6ee7ff';
      ctx.textAlign = 'right';
      ctx.fillText(r[0], VIEW_W / 2 - 20, y);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(r[1], VIEW_W / 2 + 20, y);
    });
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(won ? 'RANK: ' + game.rank : 'PRESS ENTER TO FLY AGAIN', VIEW_W / 2, 620);
    if (!won) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '15px monospace';
      ctx.fillText('The void keeps what it takes. Try a faster route next SOL.', VIEW_W / 2, 660);
    }
  }

  return { drawHud, drawObjectiveArrow, drawTitle, drawEnd };
}
