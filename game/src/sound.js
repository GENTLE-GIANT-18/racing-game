// All sound is synthesised in the browser with WebAudio: an engine hum
// whose pitch follows the player's speed, plus short blips for the
// countdown, lap chimes, boost whooshes and collision thuds. No audio files.

import { EVENT_BOOST, EVENT_COUNTDOWN, EVENT_FINISH, EVENT_HIT, EVENT_LAP, EVENT_SPIN } from './world.js';

export function createSound() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, dur, type = 'sine', vol = 0.16) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function noise(dur, vol = 0.2) {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    /** Call every frame with the player's speed (px/s) and max speed. */
    engine(speed, maxSpeed, racing) {
      if (!ctx || muted || !engineGain) return;
      const target = racing ? 0.035 + 0.05 * Math.min(1, Math.abs(speed) / maxSpeed) : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(52 + 165 * Math.min(1, Math.abs(speed) / maxSpeed), ctx.currentTime, 0.08);
    },
    handleEvents(events) {
      if (!ctx || muted) return;
      if (events & EVENT_COUNTDOWN) blip(440, 0.12, 'square', 0.12);
      if (events & EVENT_LAP) { blip(660, 0.12); setTimeout(() => blip(880, 0.18), 110); }
      if (events & EVENT_BOOST) noise(0.35, 0.22);
      if (events & EVENT_SPIN) noise(0.25, 0.14);
      if (events & EVENT_HIT) blip(90, 0.18, 'triangle', 0.3);
      if (events & EVENT_FINISH) { blip(523, 0.15); setTimeout(() => blip(659, 0.15), 140); setTimeout(() => blip(784, 0.3), 280); }
    },
    go() {
      blip(880, 0.3, 'square', 0.14);
    },
  };
}
