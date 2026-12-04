// VOIDHARVEST — audio.js
// WebAudio synth bleeps: oscillators only, no audio files, no network.
// The context is created lazily on the first user gesture.

'use strict';

function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.6), c.currentTime + dur);
      gain.gain.setValueAtTime(0.08, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch (e) { /* audio is cosmetic; never break the game */ }
  }

  // Two-note storm warning siren.
  function alarm() {
    blip(440, 0.18, 'sawtooth');
    setTimeout(() => blip(330, 0.18, 'sawtooth'), 200);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { blip, alarm, toggleMute, isMuted: () => muted, unlock: ensure };
}
