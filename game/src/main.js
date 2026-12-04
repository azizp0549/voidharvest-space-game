// VOIDHARVEST — main.js
// Game loop, state machine (title -> play -> end), SOL storm clock,
// win/lose rules, camera, popups, log, and the ?shot= staging entry point.

'use strict';

(function () {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1') || 1;
  const shotName = params.get('shot') || '';

  const renderer = makeRenderer(canvas);
  const hud = makeHud(canvas);
  const audio = makeAudio();
  const world = buildWorld(seed);

  const game = {
    state: 'title',          // title | play | end
    time: 12.5,              // frozen-ish clock; advances in play
    elapsed: 0,              // seconds of play this run
    ship: newShip(),
    world,
    cam: { x: 0, y: 0 },
    logLines: [],
    popups: [],
    threat: null,
    objectiveText: '',
    solClock: { day: 1, elapsed: 0, untilStorm: STORM_WARN_AT_S, warned: false, stormActive: false },
    stormIntensity: 0,
    won: false,
    rank: '',
    shotMode: shotName !== '',
    audio,
    // --- helpers the other modules call back into ---
    log(line) {
      game.logLines.push(line);
      if (game.logLines.length > 40) game.logLines.shift();
    },
    popup(text, color) {
      game.popups.push({ text, color: color || '#fff', t0: game.time });
      if (game.popups.length > 6) game.popups.shift();
    },
    useSystem(id) {
      if (game.state !== 'play') return;
      useSystem(game.ship, id, game);
    },
    toggleMute() {
      const muted = audio.toggleMute();
      game.log(muted ? 'Sound muted' : 'Sound on');
    },
    onEnter() {
      audio.unlock();
      if (game.state === 'title') {
        game.state = 'play';
        game.log('KESTREL launched from Harborlight');
        game.log('Chart 6 worlds, mine 60 crystal, come home');
        return;
      }
      if (game.state === 'end') { resetGame(); return; }
      // In play: docked at the station with the survey done finishes it.
      if (game.state === 'play' && game.ship.dockedStation && canWin()) {
        finishGame(true);
      }
    },
    onSpace() {
      audio.unlock();
      if (game.state === 'title') game.onEnter();
    },
    onEscape() {
      game.ship.autopilot = null;
    },
    onClick(sx, sy) {
      audio.unlock();
      if (game.state === 'title') { game.onEnter(); return; }
      if (game.state === 'end') { resetGame(); return; }
      if (game.state !== 'play') return;
      // Clicks on the hotbar toggle systems instead of steering.
      const hotY = 772;
      if (sy >= hotY && sy <= hotY + 44) {
        const w = 110, gap = 8;
        const total = SYSTEMS.length * w + (SYSTEMS.length - 1) * gap;
        let x = VIEW_W / 2 - total / 2;
        for (const s of SYSTEMS) {
          if (sx >= x && sx <= x + w) { game.useSystem(s.id); return; }
          x += w + gap;
        }
      }
      game.ship.autopilot = { x: sx + game.cam.x, y: sy + game.cam.y };
    },
  };

  const input = makeInput(canvas, game);

  function canWin() {
    return game.ship.charted.length >= WIN.worlds && game.ship.crystal >= WIN.crystal;
  }

  function computeRank() {
    if (game.elapsed < 360 && game.ship.hull > 50) return 'S-RANK PROSPECTOR';
    if (game.elapsed < 480 && game.ship.hull > 25) return 'A-RANK SURVEYOR';
    return 'B-RANK DRIFTER';
  }

  function finishGame(won) {
    game.won = won;
    game.rank = won ? computeRank() : 'NO RANK';
    game.state = 'end';
    if (won) {
      game.log('SURVEY COMPLETE — welcome home, KESTREL');
      audio.blip(880, 0.2, 'sine');
      setTimeout(() => audio.blip(1320, 0.3, 'sine'), 200);
    } else {
      audio.alarm();
    }
  }

  function resetGame() {
    game.ship = newShip();
    game.elapsed = 0;
    game.time = 12.5;
    game.logLines = [];
    game.popups = [];
    game.solClock = { day: 1, elapsed: 0, untilStorm: STORM_WARN_AT_S, warned: false, stormActive: false };
    game.stormIntensity = 0;
    game.won = false;
    game.rank = '';
    game.state = 'title';
  }

  function updateSolClock(dt) {
    const sc = game.solClock;
    if (sc.stormActive) {
      // Storm is raging: hull drains unless the shield holds.
      game.stormIntensity = Math.min(1, game.stormIntensity + dt);
      if (!game.ship.systems.shield.active) {
        damageShip(game.ship, STORM_DRAIN * dt, game, 'SOLAR STORM');
      }
      sc.elapsed += dt;
      if (sc.elapsed >= STORM_HIT_AT_S + STORM_DURATION_S) {
        sc.stormActive = false;
        sc.warned = false;
        sc.elapsed = 0;
        sc.day += 1;
        sc.untilStorm = STORM_WARN_AT_S;
        game.stormIntensity = 0;
        game.log('Storm passed — SOL ' + sc.day + ' begins');
      }
      return;
    }
    sc.elapsed += dt;
    sc.untilStorm = STORM_HIT_AT_S - sc.elapsed;
    if (!sc.warned && sc.elapsed >= STORM_WARN_AT_S) {
      sc.warned = true;
      game.log('SOLAR STORM WARNING — ' + fmtTime(sc.untilStorm) + ' to impact');
      game.popup('SOLAR STORM IN ' + fmtTime(sc.untilStorm), '#ffb347');
      audio.alarm();
    }
    if (sc.elapsed >= STORM_HIT_AT_S) {
      sc.stormActive = true;
      game.log('SOLAR STORM HITS — hull draining!');
      game.popup('!! SOLAR STORM !!', '#ff5d5d');
      audio.alarm();
    }
  }

  function updateObjective() {
    const ship = game.ship;
    if (ship.charted.length < WORLDS.length) {
      const next = WORLDS.find((w) => !ship.charted.includes(w.id));
      game.objectiveText = 'CHART ' + next.name + ' (' + ship.charted.length + '/6)';
    } else if (ship.crystal < WIN.crystal) {
      game.objectiveText = 'MINE CRYSTAL ' + Math.floor(ship.crystal) + '/' + WIN.crystal;
    } else {
      game.objectiveText = 'DOCK AT HARBORLIGHT TO WIN';
    }
  }

  function update(dt) {
    game.time += dt;
    game.elapsed += dt;
    updateShip(game.ship, input.keys, dt, world, game);
    updateWorld(world, game.ship, dt, game.time);
    checkCollisions(game.ship, world, dt, game);
    updateSolClock(dt);
    game.threat = nearestThreat(world, game.ship);
    updateObjective();
    // Camera follows the ship, clamped to the chart.
    game.cam.x = clamp(game.ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
    game.cam.y = clamp(game.ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
    // Prune old popups.
    game.popups = game.popups.filter((p) => game.time - p.t0 < 2.2);
    if (game.ship.dead && game.state === 'play') {
      finishGame(false);
    }
  }

  function render() {
    const cam = game.cam;
    renderer.drawStarfield(world, cam, game.time);
    renderer.drawBelts(world, cam);
    renderer.drawWells(world, cam, game.time);
    for (const w of WORLDS) renderer.drawPlanet(w, cam, game.ship, game.time);
    renderer.drawSites(world, cam, game.ship, game.time);
    renderer.drawStation(cam, game.ship, game.time);
    renderer.drawAsteroids(world, cam);
    renderer.drawMites(world, cam, game.time);
    renderer.drawShip(game.ship, cam, game.time);
    if (game.stormIntensity > 0) renderer.drawStorm(cam, game.time, game.stormIntensity);
    if (game.state === 'play') {
      hud.drawObjectiveArrow(game);
      hud.drawHud(game, game.time);
      renderer.drawPopups(game, game.time);
    } else if (game.state === 'title') {
      hud.drawTitle(game);
    } else if (game.state === 'end') {
      hud.drawEnd(game);
    }
  }

  // --- boot ---
  game.log('VOIDHARVEST survey loaded — 6 worlds on the chart');
  game.cam.x = clamp(game.ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  game.cam.y = clamp(game.ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  updateObjective();

  if (shotName) {
    // Screenshot staging: fixed state, one frozen render, no simulation.
    const ok = applyShot(game, shotName);
    if (!ok) {
      document.title = 'VOIDHARVEST — unknown shot ' + shotName;
    }
    game.threat = nearestThreat(world, game.ship);
    updateObjective();
    game.cam.x = clamp(game.ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
    game.cam.y = clamp(game.ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
    render();
    window.__shotDone = true;
    window.__game = game;
    return;
  }

  // Live game loop.
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.state === 'play') update(dt);
    else game.time += dt;
    render();
    requestAnimationFrame(frame);
  }
  window.__game = game;
  requestAnimationFrame(frame);
})();
