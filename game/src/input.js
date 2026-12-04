// VOIDHARVEST — input.js
// Keyboard thrust + mouse autopilot. Click a point on the chart and the
// KESTREL flies there; WASD / arrows fly it by hand. Enter launches.

'use strict';

function makeInput(canvas, game) {
  const keys = { up: false, down: false, left: false, right: false };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    const mapped = KEYMAP[e.code];
    if (mapped) {
      keys[mapped] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Enter') { game.onEnter(); return; }
    if (e.code === 'Space') { game.onSpace(); e.preventDefault(); return; }
    if (e.code === 'Escape') { game.onEscape(); return; }
    if (e.code === 'Digit1') { game.useSystem('scanner'); return; }
    if (e.code === 'Digit2') { game.useSystem('shield'); return; }
    if (e.code === 'Digit3') { game.useSystem('booster'); return; }
    if (e.code === 'Digit4') { game.useSystem('repair'); return; }
    if (e.code === 'KeyM') { game.toggleMute(); return; }
  }

  function onKeyUp(e) {
    const mapped = KEYMAP[e.code];
    if (mapped) keys[mapped] = false;
  }

  // Mouse: click anywhere on the chart to set an autopilot target.
  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    game.onClick(sx, sy);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return { keys };
}
