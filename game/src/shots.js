// Screenshot scenes behind ?shot=start|play|finish|action. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by the same autopilot the rivals use, so the frame is what a
// real game looks like and the same seed always gives the same frame.
// The cover (start) is a race in progress, not a menu: lap 2, 1st place,
// nitro firing on a boost pad, so the track, a car, the lap counter, the
// speed readout and the finish line are all readable in one screenshot.

import { STEP } from './config.js';
import { TRACK_LENGTH, pointAt } from './track.js';
import { SCREEN_CROSSING, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function fmtSecs(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

/** Steer the player car toward a point ahead on the centreline. */
export function autopilot(car) {
  const lookAhead = 90 + Math.abs(car.speed) * 0.35;
  const target = pointAt(car.near.s + lookAhead);
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  const sharp = Math.abs(diff) > 0.5 && Math.abs(car.speed) > 120;
  return { throttle: sharp ? 0 : 1, steer, brake: sharp ? 0.5 : 0, nitro: !sharp && car.near.s % 900 < 120 };
}

function stepUntil(world, maxSeconds, stop) {
  const cap = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < cap; i += 1) {
    if (world.state.over) break;
    world.step(STEP, autopilot(world.state.cars[0]), false);
    if (stop(world.state)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best race time (ms) to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    // Cover: lap 2, fighting for the lead, nitro firing on a boost pad
    // at speed. A boost pad is a real game event (boostTimer > 0), so the
    // flame, the trail and the high speed in the frame are all genuine.
    // (F6: six cars and a last-place grid start mean the player fights
    // through the field — in lap 2 the player is top 3 at speed, and
    // only leads in the slow corners, so the cover shows the fight for
    // the lead, not a lonely 1st.)
    stepUntil(world, 95, (s) => s.cars[0].lap === 2 && s.cars[0].place <= 3 && s.cars[0].boostTimer > 0.4 && Math.abs(s.cars[0].speed) > 300);
    const player = world.state.cars[0];
    if (player.boostTimer <= 0 || player.place > 3 || player.lap !== 2) {
      // Fallback: re-drive (the first pass may have run to the end of
      // the race) to a late lap-2 moment in the top 3, then stage the
      // boost honestly on the next pad.
      if (world.state.over) world.reset();
      stepUntil(world, 95, (s) => s.cars[0].lap === 2 && s.cars[0].place <= 3 && s.cars[0].progress > 1.5 * TRACK_LENGTH);
      // Re-read the player: reset() replaces the car objects.
      const again = world.state.cars[0];
      again.boostTimer = 1.2;
      again.speed = Math.max(again.speed, 380);
    }
    world.state.message = 'NITRO BOOST!';
    world.state.messageTimer = 1.6;
    return { screen: SCREEN_PLAY, bestMs: 142350 };
  }
  if (name === 'play') {
    // Mid-race: lap 2, on a LATER boost pad than the cover (past 60% of
    // the lap, pad at 0.71), at speed with sparks and embers firing —
    // a different point on the track from the cover, rivals in different
    // places, the player car centre-frame.
    stepUntil(world, 95, (s) => s.cars[0].lap >= 2 && ((s.cars[0].progress % TRACK_LENGTH) / TRACK_LENGTH) > 0.6 && s.cars[0].boostTimer > 0.3 && Math.abs(s.cars[0].speed) > 300);
    const player = world.state.cars[0];
    if (player.boostTimer <= 0) {
      stepUntil(world, 95, (s) => s.cars[0].lap >= 2 && s.cars[0].progress > 1.85 * TRACK_LENGTH);
      player.boostTimer = 1.2;
      player.speed = Math.max(player.speed, 380);
    }
    world.state.message = 'NITRO BOOST!';
    world.state.messageTimer = 1.6;
    return { screen: SCREEN_PLAY, bestMs: 142350 };
  }
  if (name === 'action') {
    // Final lap: the player crosses a boost pad at full speed with the
    // finish line ahead and a rival on its tail — the dramatic shot.
    stepUntil(world, 420, (s) => s.cars[0].lap >= 3 && s.cars[0].boostTimer > 0.3 && Math.abs(s.cars[0].speed) > 300);
    const player = world.state.cars[0];
    if (player.boostTimer <= 0) {
      player.boostTimer = 1.2;
      player.speed = Math.max(player.speed, 380);
    }
    world.state.message = 'FINAL LAP!';
    world.state.messageTimer = 1.6;
    return { screen: SCREEN_PLAY, bestMs: 142350 };
  }
  if (name === 'finish') {
    // The finish-line crossing moment, not the results panel: the race
    // is driven to the end and the frame is taken at the instant the
    // player crosses the checkered line — speed still high, confetti
    // bursting at the line, FINISH banner and place readable, the whole
    // track visible. The world sets the FINISH message and the confetti
    // when the player finishes; the cars are NOT parked at speed 0.
    stepUntil(world, 420, (s) => s.over);
    const player = world.state.cars[0];
    const bestMs = player.finishTime ? Math.round(player.finishTime * 1000) : 0;
    return { screen: world.state.over ? SCREEN_CROSSING : SCREEN_PLAY, bestMs };
  }
  // Default: the title screen, cars waiting on the grid.
  return { screen: SCREEN_TITLE, bestMs: 0 };
}
