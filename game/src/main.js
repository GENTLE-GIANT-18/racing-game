// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and results.
//
// ?shot=start|play|finish (with &seed=N, ignored — the track is fixed)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CAR, STEP } from './config.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { RESTART_BUTTON, START_BUTTON, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  window.__game = { get state() { return world.state; }, get screen() { return scene.screen; } };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.bestMs);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let bestMs = readBest();
  let accumulator = 0;
  let last = performance.now();
  let muted = false;
  let goPlayed = false;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    world.reset();
    accumulator = 0;
    goPlayed = false;
    screen = SCREEN_PLAY;
    sound.unlock();
    announce('Race started. Three laps of the harbour circuit.');
  }

  function finishRace() {
    screen = SCREEN_OVER;
    const player = world.state.cars[0];
    const totalMs = Math.round((player.finishTime ?? world.state.time) * 1000);
    if (player.place === 1 && (bestMs === 0 || totalMs < bestMs)) {
      bestMs = totalMs;
      saveBest(bestMs);
    }
    announce(`Race over. You finished ${player.place} of ${world.state.cars.length} in ${renderer.fmtTime(totalMs / 1000)}.`);
  }

  function inRect(click, rect) {
    return click && click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h;
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) {
      muted = sound.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_OVER || screen === SCREEN_PAUSED)) {
      startRace();
      return;
    }
    if (screen === SCREEN_TITLE) {
      if ((actions & ACTION_CONFIRM) || inRect(click, START_BUTTON)) startRace();
    } else if (screen === SCREEN_OVER) {
      if ((actions & ACTION_CONFIRM) || inRect(click, RESTART_BUTTON)) startRace();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Racing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      let guard = 0;
      while (accumulator >= STEP && guard < 20) {
        const wasCounting = world.state.countdown > 0;
        const events = world.step(STEP, input.readDrive(), false);
        sound.handleEvents(events);
        if (wasCounting && world.state.countdown <= 0 && !goPlayed) {
          goPlayed = true;
          sound.go();
        }
        accumulator -= STEP;
        guard += 1;
      }
      const player = world.state.cars[0];
      sound.engine(player.speed, CAR.maxSpeed, true);
      if (world.state.over) finishRace();
    } else {
      sound.engine(0, CAR.maxSpeed, false);
    }
    renderer.draw(world.state, screen, bestMs);
  }

  // Exposed for automated play-testing only: live state, no gameplay effect.
  window.__game = { get state() { return world.state; }, get screen() { return screen; } };

  announce('Neon Harbor Grand Prix. Press Enter or click Start Race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
