// Keyboard and mouse, read fresh every frame. Up/W accelerates, Down/S
// brakes and reverses, Left/Right (or A/D) steers, Shift or Space is
// nitro, P pauses, M mutes, Enter or a click confirms a screen, R restarts.

import { WORLD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;

  function keyName(event) {
    // Lower-case everything: 'ArrowUp' must match the 'arrowup' check in readDrive.
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === 'm') actions |= ACTION_MUTE;
    if (key === 'r') actions |= ACTION_RESTART;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / WORLD.width, rect.height / WORLD.height);
    const ox = (rect.width - WORLD.width * scale) / 2;
    const oy = (rect.height - WORLD.height * scale) / 2;
    click = {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  });

  return {
    /** Driving input for this frame: throttle 0..1, steer -1..1, brake, nitro. */
    readDrive() {
      const up = keys.has('w') || keys.has('arrowup');
      const down = keys.has('s') || keys.has('arrowdown');
      const left = keys.has('a') || keys.has('arrowleft');
      const right = keys.has('d') || keys.has('arrowright');
      return {
        throttle: up ? 1 : 0,
        brake: down ? 1 : 0,
        steer: (left ? -1 : 0) + (right ? 1 : 0),
        nitro: keys.has('shift') || keys.has(' '),
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
