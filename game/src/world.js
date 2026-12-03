// The race itself: four cars on the harbour circuit, lap counting by
// distance travelled along the track, boost pads, oil slicks, crates,
// nitro and simple rival AI. Pure simulation — no DOM, no canvas — so the
// same step runs in the browser and in Node logic tests.

import { CAR, LAPS, PLAYER, RIVALS, STEP, TRACK_HALF_WIDTH } from './config.js';
import {
  BOOST_PADS, CRATES, OIL_SLICKS, TRACK_LENGTH, isOnTrack, nearestOnTrack, pointAt,
} from './track.js';

export const EVENT_BOOST = 1;
export const EVENT_HIT = 2;
export const EVENT_LAP = 4;
export const EVENT_FINISH = 8;
export const EVENT_SPIN = 16;
export const EVENT_COUNTDOWN = 32;

const TAU = Math.PI * 2;

function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

function makeCar(name, colour, isPlayer, gridSlot) {
  // Grid slots sit just behind the start line, staggered across the road.
  const back = 46 + gridSlot * 52;
  const lateral = gridSlot % 2 === 0 ? -24 : 24;
  const start = pointAt(TRACK_LENGTH - back);
  const x = start.x - Math.sin(start.angle) * lateral;
  const y = start.y + Math.cos(start.angle) * lateral;
  return {
    name, colour, isPlayer,
    x, y, angle: start.angle, speed: 0,
    progress: -back, // distance travelled past the start line; negative on the grid
    lap: 1, finished: false, finishTime: null,
    nitro: CAR.nitroMax, boostTimer: 0, spinTimer: 0,
    boostCooldown: 0, hitCooldown: 0, oilCooldown: 0,
    near: { index: 0, s: TRACK_LENGTH - back, dist: 0, lateral },
    targetSpeed: 0, place: gridSlot + 1,
  };
}

export function createWorld() {
  const cars = [
    makeCar(PLAYER.name, PLAYER.colour, true, 3),
    makeCar(RIVALS[0].name, RIVALS[0].colour, false, 0),
    makeCar(RIVALS[1].name, RIVALS[1].colour, false, 1),
    makeCar(RIVALS[2].name, RIVALS[2].colour, false, 2),
  ];
  const state = {
    cars,
    time: 0,
    countdown: 3.999, // 3-2-1-GO before the cars may move
    over: false,
    winner: null,
    lapTimes: [], // player's completed lap times, seconds
    lastLapMark: 0,
    bestLap: null,
    message: '',
    messageTimer: 0,
  };
  return { state, step, reset };

  function reset() {
    const fresh = createWorld();
    state.cars = fresh.state.cars;
    state.time = 0;
    state.countdown = 3.999;
    state.over = false;
    state.winner = null;
    state.lapTimes = [];
    state.lastLapMark = 0;
    state.bestLap = null;
    state.message = '';
    state.messageTimer = 0;
  }

  function step(dt, input, isTitleDemo) {
    if (state.over) return 0;
    let events = 0;
    const racing = state.countdown <= 0;
    if (state.countdown > 0) {
      const before = Math.ceil(state.countdown);
      state.countdown -= dt;
      if (Math.ceil(state.countdown) !== before && state.countdown > 0) events |= EVENT_COUNTDOWN;
      if (state.countdown <= 0) state.countdown = 0;
    } else {
      state.time += dt;
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;

    for (const car of state.cars) {
      if (car.finished) continue;
      const drive = car.isPlayer ? input : aiInput(car, dt);
      const ev = stepCar(car, dt, drive, racing || isTitleDemo);
      events |= ev;
      // Lap number for every car; lap times, nitro bonus and the banner only for the player.
      const lap = Math.min(LAPS, Math.floor(car.progress / TRACK_LENGTH) + 1);
      if (lap > car.lap) {
        car.lap = lap;
        if (!car.isPlayer) continue;
        const lapTime = state.time - state.lastLapMark;
        state.lastLapMark = state.time;
        state.lapTimes.push(lapTime);
        if (state.bestLap === null || lapTime < state.bestLap) state.bestLap = lapTime;
        car.nitro = Math.min(CAR.nitroMax, car.nitro + CAR.nitroLapBonus);
        events |= EVENT_LAP;
        state.message = lap <= LAPS ? `Lap ${lap} of ${LAPS}` : 'Final lap!';
        state.messageTimer = 1.6;
      }
      if (car.progress >= LAPS * TRACK_LENGTH && !car.finished) {
        car.finished = true;
        car.finishTime = state.time;
        events |= EVENT_FINISH;
        if (car.isPlayer) {
          // The final lap's time, so the results screen lists all three laps.
          const finalLap = state.time - state.lastLapMark;
          state.lapTimes.push(finalLap);
          if (state.bestLap === null || finalLap < state.bestLap) state.bestLap = finalLap;
        }
      }
    }

    // Places, by progress (a finished car keeps its finish time order).
    const order = [...state.cars].sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    order.forEach((car, i) => { car.place = i + 1; });

    // A rival that finishes also records its time; the race ends when the
    // player finishes, or when every car has finished.
    for (const car of state.cars) {
      if (!car.isPlayer && car.progress >= LAPS * TRACK_LENGTH && !car.finished) {
        car.finished = true;
        car.finishTime = state.time;
        events |= EVENT_FINISH;
      }
    }
    const player = state.cars[0];
    if (player.finished || state.cars.every((c) => c.finished)) {
      state.over = true;
      state.winner = order[0];
    }
    return events;
  }

  /** Rival AI: steer toward a point ahead on the centreline, at its own pace. */
  function aiInput(car, dt) {
    const rival = RIVALS.find((r) => r.name === car.name) ?? RIVALS[0];
    let targetSpeed = rival.speed;
    const player = state.cars[0];
    const gap = player.progress - car.progress;
    if (gap > 350) targetSpeed *= 1.08; // rubber band: never left too far behind
    else if (gap < -350) targetSpeed *= 0.95;
    const lookAhead = 90 + Math.abs(car.speed) * 0.35;
    const target = pointAt(car.near.s + lookAhead);
    const tx = target.x - Math.sin(target.angle) * rival.offset;
    const ty = target.y + Math.cos(target.angle) * rival.offset;
    const desired = Math.atan2(ty - car.y, tx - car.x);
    const diff = wrapAngle(desired - car.angle);
    const steer = Math.max(-1, Math.min(1, diff * 2.2));
    // Brake for a sharp corner, but only at speed: braking from a standstill
    // would reverse the car into the grid behind it.
    const sharp = Math.abs(diff) > 0.5 && Math.abs(car.speed) > 120;
    const throttle = sharp ? 0 : (car.speed < targetSpeed ? 1 : 0);
    return { throttle, steer, brake: sharp ? 0.5 : 0, nitro: false };
  }

  function stepCar(car, dt, drive, canMove) {
    let events = 0;
    car.boostCooldown = Math.max(0, car.boostCooldown - dt);
    car.hitCooldown = Math.max(0, car.hitCooldown - dt);
    car.oilCooldown = Math.max(0, car.oilCooldown - dt);
    car.boostTimer = Math.max(0, car.boostTimer - dt);
    car.spinTimer = Math.max(0, car.spinTimer - dt);

    const spinning = car.spinTimer > 0;
    const steer = spinning ? 0 : (drive.steer ?? 0);
    const speedFactor = Math.min(1, Math.abs(car.speed) / 120);
    car.angle += steer * CAR.turnRate * speedFactor * dt * Math.sign(car.speed || 1);
    if (spinning) car.angle += 5.5 * dt; // an oil spin visibly rotates the car

    let maxSpeed = car.boostTimer > 0 ? CAR.boostMaxSpeed : CAR.maxSpeed;
    if (drive.nitro && car.nitro > 0 && canMove && !spinning) {
      car.nitro = Math.max(0, car.nitro - CAR.nitroDrain * dt);
      maxSpeed = CAR.boostMaxSpeed;
    } else {
      car.nitro = Math.min(CAR.nitroMax, car.nitro + CAR.nitroRefill * dt);
    }

    if (canMove) {
      if (drive.throttle > 0) car.speed += CAR.accel * drive.throttle * dt;
      if (drive.brake > 0) {
        car.speed -= (car.speed > 20 ? CAR.brake : CAR.accel * 0.6) * drive.brake * dt;
      }
      if (drive.throttle <= 0 && drive.brake <= 0) {
        car.speed -= car.speed * CAR.drag * dt;
      }
      if (car.speed > maxSpeed) car.speed = Math.max(maxSpeed, car.speed - 900 * dt);
      if (car.speed < -CAR.reverseMax) car.speed = -CAR.reverseMax;
    } else {
      car.speed = 0;
    }

    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;

    // Track limits: the harbour wall pushes a car back and scrubs its speed.
    const near = nearestOnTrack(car.x, car.y, car.near.index);
    car.near = near;
    const onTrack = isOnTrack(near.dist);
    if (!onTrack) {
      car.speed -= car.speed * CAR.offTrackDrag * dt;
      if (near.dist > TRACK_HALF_WIDTH + 14) {
        const over = near.dist - (TRACK_HALF_WIDTH + 10);
        const nx = (car.x - near.point.x) / (near.dist || 1);
        const ny = (car.y - near.point.y) / (near.dist || 1);
        car.x -= nx * over;
        car.y -= ny * over;
        car.speed *= 0.97;
      }
    }

    // Progress only counts while on (or just beside) the road, so cutting
    // across the infield cannot skip a lap.
    if (near.dist <= TRACK_HALF_WIDTH + 25) {
      let ds = near.s - car.nearSPrev;
      if (car.nearSPrev === undefined) ds = 0;
      if (ds < -TRACK_LENGTH / 2) ds += TRACK_LENGTH;
      if (ds > TRACK_LENGTH / 2) ds -= TRACK_LENGTH;
      if (Math.abs(ds) < 80) car.progress += ds;
    }
    car.nearSPrev = near.s;

    // Boost pads.
    if (car.boostCooldown <= 0) {
      for (const pad of BOOST_PADS) {
        const d = (((near.s - pad.s) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
        const alongDist = Math.min(d, TRACK_LENGTH - d);
        if (alongDist < 34 && Math.abs(near.lateral - pad.lateral) < 42) {
          car.boostTimer = 1.2;
          car.boostCooldown = 2;
          events |= EVENT_BOOST;
          break;
        }
      }
    }
    // Oil slicks.
    if (car.oilCooldown <= 0 && car.spinTimer <= 0) {
      for (const slick of OIL_SLICKS) {
        const p = pointAt(slick.s);
        const px = p.x - Math.sin(p.angle) * slick.lateral;
        const py = p.y + Math.cos(p.angle) * slick.lateral;
        if (Math.hypot(car.x - px, car.y - py) < slick.r + 10) {
          car.spinTimer = 0.7;
          car.speed *= 0.6;
          car.oilCooldown = 2;
          events |= EVENT_SPIN;
          break;
        }
      }
    }
    // Crates.
    if (car.hitCooldown <= 0) {
      for (const crate of CRATES) {
        const p = pointAt(crate.s);
        const px = p.x - Math.sin(p.angle) * crate.lateral;
        const py = p.y + Math.cos(p.angle) * crate.lateral;
        const d = Math.hypot(car.x - px, car.y - py);
        if (d < 26) {
          const nx = (car.x - px) / (d || 1);
          const ny = (car.y - py) / (d || 1);
          car.x = px + nx * 26;
          car.y = py + ny * 26;
          car.speed *= 0.45;
          car.hitCooldown = 1;
          events |= EVENT_HIT;
          break;
        }
      }
    }
    // Car-to-car bumps: push apart, both lose a little speed.
    for (const other of state.cars) {
      if (other === car || other.hitCooldown > 0) continue;
      const d = Math.hypot(car.x - other.x, car.y - other.y);
      if (d < 34 && d > 0.01) {
        const nx = (car.x - other.x) / d;
        const ny = (car.y - other.y) / d;
        car.x += nx * (34 - d);
        car.y += ny * (34 - d);
        car.speed *= 0.97;
        other.speed *= 0.97;
        car.hitCooldown = 0.3;
        events |= EVENT_HIT;
      }
    }
    return events;
  }
}

/** A car placed on the grid, for tests and the title demo. */
export function gridCar() {
  return createWorld().state.cars[0];
}

export { STEP };
