// Everything on screen, drawn on one canvas: the night harbour, the neon
// circuit, the cars, the HUD (lap, time, best lap, speed, place, nitro,
// minimap) and the title, countdown, pause and results screens. The world
// is 1280x720 logical pixels; this module scales it to the window.

import { CAR, FONT, LAPS, PALETTE, WORLD } from './config.js';
import { BOOST_PADS, CRATES, OIL_SLICKS, TRACK_LENGTH, TRACK_POINTS, pointAt } from './track.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
// The finish-line crossing moment: a real race frame (no results panel),
// used only for the finish screenshot.
export const SCREEN_CROSSING = 'crossing';

export const START_BUTTON = { x: 490, y: 372, w: 300, h: 64 };
export const RESTART_BUTTON = { x: 490, y: 372, w: 300, h: 56 };

function fmtTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

function speedKmh(speedPx) {
  return Math.round(Math.abs(speedPx) * 0.55);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(canvas.width / WORLD.width, canvas.height / WORLD.height);
    ox = (canvas.width - WORLD.width * scale) / 2;
    oy = (canvas.height - WORLD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function traceTrack() {
    ctx.beginPath();
    TRACK_POINTS.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  }

  function drawHarbour() {
    // Night water: a vertical gradient, brighter toward the top, with
    // moonlit wave lines, so the harbour reads as water, not a void.
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    grad.addColorStop(0, '#0a2138');
    grad.addColorStop(0.55, '#081a2c');
    grad.addColorStop(1, '#06121f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    // Moon glow, top centre-left, reflected in the water.
    const moon = ctx.createRadialGradient(300, 60, 4, 300, 60, 130);
    moon.addColorStop(0, 'rgba(242, 245, 255, 0.28)');
    moon.addColorStop(1, 'rgba(242, 245, 255, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(160, 0, 280, 190);
    ctx.fillStyle = '#f2f5ff';
    ctx.beginPath();
    ctx.arc(300, 52, 16, 0, Math.PI * 2);
    ctx.fill();
    // Wave lines across the water.
    ctx.strokeStyle = 'rgba(94, 242, 214, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 90 + i * 118);
      ctx.bezierCurveTo(300, 70 + i * 118, 900, 110 + i * 118, 1280, 85 + i * 118);
      ctx.stroke();
    }
    drawSkyline();
    drawMarina();
    // Container stacks and quay cranes around the outside of the circuit.
    const containers = [
      [70, 60, '#ff5d73'], [150, 60, '#ffd23f'], [1080, 620, '#4cc9f0'],
      [1150, 620, '#5ef2d6'], [60, 640, '#c77dff'], [1010, 70, '#ffb347'],
    ];
    for (const [x, y, colour] of containers) {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x, y, 58, 26);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let k = 1; k < 4; k += 1) ctx.fillRect(x + k * 14, y, 2, 26);
    }
    // Crane silhouettes in the top corners.
    ctx.strokeStyle = 'rgba(154, 165, 196, 0.6)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(120, 40); ctx.lineTo(120, 130); ctx.lineTo(210, 130);
    ctx.moveTo(1160, 40); ctx.lineTo(1160, 130); ctx.lineTo(1070, 130);
    ctx.stroke();
    // Lit harbour buoys in the open water at the corners.
    for (const [x, y, colour] of [[52, 300, '#ff5d73'], [1228, 300, '#ffd23f'], [640, 692, '#5ef2d6']]) {
      ctx.fillStyle = colour;
      ctx.shadowColor = colour;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // Neon skyline along the top edge, above the track: dark towers with
  // lit windows, so the harbour city is visible in every screenshot.
  function drawSkyline() {
    const towers = [
      [340, 30, 54, 96, '#101a33'], [406, 10, 46, 96, '#141d3a'], [464, 44, 60, 96, '#0e1730'],
      [620, 22, 52, 96, '#141d3a'], [684, 48, 44, 96, '#101a33'],
      [820, 18, 58, 96, '#0e1730'], [890, 40, 48, 96, '#141d3a'],
    ];
    for (const [x, y, w, h, colour] of towers) {
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, w, h);
      // Lit windows, deterministic pattern.
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          if ((row * 3 + col + x) % 3 === 0) {
            ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(255, 210, 63, 0.85)' : 'rgba(94, 242, 214, 0.8)';
            ctx.fillRect(x + 8 + col * 14, y + 10 + row * 20, 7, 9);
            ctx.fillStyle = colour;
          }
        }
      }
    }
    // One neon sign on the tallest tower, clear of both HUD panels.
    ctx.fillStyle = '#ff5d73';
    ctx.shadowColor = '#ff5d73';
    ctx.shadowBlur = 10;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARBOUR', 849, 14);
    ctx.shadowBlur = 0;
  }

  // The infield marina: a wooden pier, moored boats with neon sails,
  // container stacks and a dock crane — all inside the circuit, never
  // on the road, so the infield reads as a harbour, not an empty void.
  function drawMarina() {
    // Pier across the lower infield, wider now, with lamp posts whose
    // glow dots read at thumbnail size.
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(360, 466, 560, 22);
    ctx.fillStyle = '#7a5230';
    for (let x = 372; x < 920; x += 28) ctx.fillRect(x, 466, 3, 22);
    ctx.fillStyle = '#3a2817';
    for (let x = 380; x < 920; x += 90) ctx.fillRect(x, 488, 8, 12);
    for (let x = 400; x < 920; x += 104) {
      ctx.fillStyle = '#2a3352';
      ctx.fillRect(x, 452, 4, 14);
      ctx.fillStyle = '#ffd23f';
      ctx.shadowColor = '#ffd23f';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x + 2, 450, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    // Boats moored in the infield water — bigger hulls and sails now,
    // five boats, so the marina reads in every screenshot.
    const boats = [
      { x: 430, y: 250, hull: '#ff5d73', sail: '#ffd23f' },
      { x: 620, y: 400, hull: '#4cc9f0', sail: '#5ef2d6' },
      { x: 900, y: 285, hull: '#c77dff', sail: '#ff5d73' },
      { x: 560, y: 330, hull: '#ffb347', sail: '#4cc9f0' },
      { x: 780, y: 380, hull: '#5ef2d6', sail: '#ffd23f' },
    ];
    for (const b of boats) {
      // Hull.
      ctx.fillStyle = b.hull;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 50, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(6, 18, 31, 0.6)';
      ctx.fillRect(b.x - 50, b.y - 2, 100, 4);
      // Mast and neon sail.
      ctx.strokeStyle = '#f2f5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 4);
      ctx.lineTo(b.x, b.y - 62);
      ctx.stroke();
      ctx.fillStyle = b.sail;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(b.x + 2, b.y - 60);
      ctx.lineTo(b.x + 2, b.y - 8);
      ctx.lineTo(b.x + 36, b.y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      // Reflection shimmer under the hull.
      ctx.strokeStyle = b.hull;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x - 36, b.y + 24);
      ctx.lineTo(b.x + 36, b.y + 24);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Container stacks in the infield, clear of the road.
    for (const [x, y, colour] of [[272, 420, '#ff5d73'], [272, 448, '#ffd23f'], [990, 420, '#4cc9f0'], [990, 448, '#5ef2d6']]) {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x, y, 52, 24);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let k = 1; k < 4; k += 1) ctx.fillRect(x + k * 13, y, 2, 24);
      ctx.strokeStyle = 'rgba(6, 18, 31, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 52, 24);
    }
    // Lighthouse in the upper-right infield: red/white stripes, a lit
    // lamp room and a wide beam, so the harbour reads at a glance.
    // (F5: moved 90 px south — the hook-shaped track's bay now runs
    // where the lamp room used to be.)
    ctx.fillStyle = '#f2f5ff';
    ctx.beginPath();
    ctx.moveTo(1002, 382); ctx.lineTo(1012, 306); ctx.lineTo(1032, 306); ctx.lineTo(1042, 382);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.moveTo(1005, 362); ctx.lineTo(1039, 362); ctx.lineTo(1040, 344); ctx.lineTo(1004, 344);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1009, 324); ctx.lineTo(1035, 324); ctx.lineTo(1033, 306); ctx.lineTo(1011, 306);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.shadowColor = '#ffd23f';
    ctx.shadowBlur = 20;
    ctx.fillRect(1008, 290, 28, 16);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 210, 63, 0.30)';
    ctx.beginPath();
    ctx.moveTo(1008, 298); ctx.lineTo(890, 238); ctx.lineTo(890, 358); ctx.lineTo(1008, 298);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 63, 0.14)';
    ctx.beginPath();
    ctx.moveTo(1036, 298); ctx.lineTo(1140, 266); ctx.lineTo(1140, 330); ctx.lineTo(1036, 298);
    ctx.closePath();
    ctx.fill();
    // Lamp glow where the beam starts, so the beam has a visible source.
    ctx.fillStyle = 'rgba(255, 210, 63, 0.5)';
    ctx.beginPath();
    ctx.arc(1022, 298, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTrack() {
    // Neon glow under the asphalt, then the road itself.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    traceTrack();
    ctx.strokeStyle = 'rgba(34, 230, 255, 0.20)';
    ctx.lineWidth = 104;
    ctx.stroke();
    traceTrack();
    ctx.strokeStyle = PALETTE.asphaltEdge;
    ctx.lineWidth = 94;
    ctx.stroke();
    traceTrack();
    ctx.strokeStyle = PALETTE.asphalt;
    ctx.lineWidth = 88;
    ctx.stroke();
    // Red/white kerb dashes on both edges.
    for (const side of [-1, 1]) {
      for (let i = 0; i < TRACK_POINTS.length; i += 8) {
        const p = TRACK_POINTS[i];
        const q = TRACK_POINTS[(i + 4) % TRACK_POINTS.length];
        const nx = -Math.sin(p.angle);
        const ny = Math.cos(p.angle);
        ctx.strokeStyle = (Math.floor(i / 8) % 2 === 0) ? PALETTE.kerbA : PALETTE.kerbB;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(p.x + nx * side * 45, p.y + ny * side * 45);
        ctx.lineTo(q.x + nx * side * 45, q.y + ny * side * 45);
        ctx.stroke();
      }
    }
    // Centre dashes.
    ctx.setLineDash([18, 26]);
    traceTrack();
    ctx.strokeStyle = PALETTE.centreLine;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    drawStartLine();
    drawFurniture();
  }

  function drawStartLine() {
    const p = pointAt(0);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    const tx = Math.cos(p.angle);
    const ty = Math.sin(p.angle);
    for (let row = -2; row < 2; row += 1) {
      for (let col = -4; col < 4; col += 1) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#f2f5ff' : '#11131c';
        const cx = p.x + nx * col * 11 + tx * row * 11;
        const cy = p.y + ny * col * 11 + ty * row * 11;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(p.angle);
        ctx.fillRect(-5.5, -5.5, 11, 11);
        ctx.restore();
      }
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(p.x + nx * 62, p.y + ny * 62);
    ctx.rotate(p.angle);
    ctx.fillText('START / FINISH', 0, 5);
    ctx.restore();
  }

  function drawFurniture() {
    for (const pad of BOOST_PADS) {
      const p = pointAt(pad.s);
      const nx = -Math.sin(p.angle);
      const ny = Math.cos(p.angle);
      ctx.save();
      ctx.translate(p.x + nx * pad.lateral, p.y + ny * pad.lateral);
      ctx.rotate(p.angle);
      ctx.fillStyle = 'rgba(34, 230, 255, 0.25)';
      ctx.fillRect(-26, -40, 52, 80);
      ctx.fillStyle = PALETTE.boost;
      for (const cx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(cx - 9, -30); ctx.lineTo(cx + 9, -30); ctx.lineTo(cx, -6);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    for (const slick of OIL_SLICKS) {
      const p = pointAt(slick.s);
      const x = p.x - Math.sin(p.angle) * slick.lateral;
      const y = p.y + Math.cos(p.angle) * slick.lateral;
      ctx.fillStyle = 'rgba(123, 47, 190, 0.75)';
      ctx.beginPath();
      ctx.ellipse(x, y, slick.r, slick.r * 0.62, p.angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200, 160, 255, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x - 5, y - 4, 8, 4, p.angle, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const crate of CRATES) {
      const p = pointAt(crate.s);
      const x = p.x - Math.sin(p.angle) * crate.lateral;
      const y = p.y + Math.cos(p.angle) * crate.lateral;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.angle + 0.4);
      ctx.fillStyle = PALETTE.crate;
      ctx.fillRect(-11, -11, 22, 22);
      ctx.strokeStyle = '#7a4a00';
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.beginPath();
      ctx.moveTo(-11, -11); ctx.lineTo(11, 11);
      ctx.moveTo(11, -11); ctx.lineTo(-11, 11);
      ctx.stroke();
      ctx.restore();
    }
  }

  // F7: wet-track sheen + puddle glints, drawn on the road under the cars
  // while it rains (final lap). Low alpha so the asphalt, kerbs and
  // furniture stay readable — the track must never look washed out.
  function drawWetSheen(state) {
    if (!state.rain) return;
    traceTrack();
    ctx.strokeStyle = 'rgba(170, 210, 255, 0.10)';
    ctx.lineWidth = 70;
    ctx.stroke();
    for (const f of [0.22, 0.47, 0.68, 0.88]) {
      const p = pointAt(f * TRACK_LENGTH);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = 'rgba(190, 220, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(230, 240, 255, 0.20)';
      ctx.beginPath();
      ctx.ellipse(-4, -2, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // F7: light rain streaks, drawn over the scene (under the HUD and the
  // labels, so both stay readable). Positions are a deterministic
  // function of the race clock, so a staged shot is the same every time.
  function drawRainStreaks(state) {
    if (!state.rain) return;
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.30)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 90; i += 1) {
      const bx = (i * 197.3) % WORLD.width;
      const by = (i * 311.7) % WORLD.height;
      const y = ((by + state.time * 540) % 760) - 20;
      const x = bx + ((state.time * 70) % 40) - 20 + y * 0.08;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 16);
      ctx.stroke();
    }
  }

  function drawCar(car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Nitro flame and trail: a long orange flame plus fading embers
    // behind the car while it is boosting, so nitro reads in a still.
    if (car.boostTimer > 0) {
      ctx.fillStyle = 'rgba(255, 179, 71, 0.95)';
      ctx.beginPath();
      ctx.moveTo(-CAR.length / 2, -7);
      ctx.lineTo(-CAR.length / 2 - 26, 0);
      ctx.lineTo(-CAR.length / 2, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 93, 115, 0.8)';
      ctx.beginPath();
      ctx.moveTo(-CAR.length / 2, -4);
      ctx.lineTo(-CAR.length / 2 - 15, 0);
      ctx.lineTo(-CAR.length / 2, 4);
      ctx.closePath();
      ctx.fill();
      for (let k = 1; k <= 3; k += 1) {
        ctx.fillStyle = `rgba(255, 210, 63, ${0.7 - k * 0.18})`;
        ctx.beginPath();
        ctx.arc(-CAR.length / 2 - 28 - k * 12, (k % 2 === 0 ? 5 : -5), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.shadowColor = car.colour;
    ctx.shadowBlur = 18;
    ctx.fillStyle = car.colour;
    roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Bright white outline so the car pops against the dark asphalt.
    ctx.strokeStyle = 'rgba(242, 245, 255, 0.9)';
    ctx.lineWidth = 2;
    roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(6, 18, 31, 0.85)';
    roundRect(-2, -7, 14, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(CAR.length / 2 - 3, -8, 3, 5);
    ctx.fillRect(CAR.length / 2 - 3, 3, 3, 5);
    ctx.fillStyle = '#ff5d73';
    ctx.fillRect(-CAR.length / 2, -8, 3, 5);
    ctx.fillRect(-CAR.length / 2, 3, 3, 5);
    ctx.restore();
  }

  // Labels are drawn in a second pass, after every car body, so a car
  // can never paint over another car's name tag.
  function drawCarLabel(car, labelBoxes) {
    // If both spots collide with a tag already drawn this frame, the tag
    // is skipped — the car itself stays visible and distinct.
    const label = car.isPlayer ? 'YOU' : `${car.name} · ${ordinal(car.place)}`;
    ctx.font = `700 12px ${FONT}`;
    const w = ctx.measureText(label).width + 12;
    const above = { x: car.x - w / 2, y: car.y - 36, w, h: 17 };
    const below = { x: car.x - w / 2, y: car.y + 20, w, h: 17 };
    const overlaps = (b) => labelBoxes.some((o) => b.x < o.x + o.w + 4 && b.x + b.w + 4 > o.x && b.y < o.y + o.h + 4 && b.y + b.h + 4 > o.y);
    const box = !overlaps(above) ? above : (!overlaps(below) ? below : null);
    if (!box) return;
    labelBoxes.push(box);
    ctx.fillStyle = 'rgba(6, 18, 31, 0.85)';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = car.colour;
    ctx.textAlign = 'center';
    ctx.fillText(label, car.x, box.y + 12);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Particles from real game events (nitro embers, boost sparks, skid
  // smoke, bursts, finish confetti), drawn after the cars so they read
  // in a still frame. Smoke is soft and grey; embers/sparks/confetti
  // are bright and fade with their remaining life.
  function drawParticles(state) {
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = p.kind === 'smoke' ? a * 0.45 : a;
      ctx.fillStyle = p.colour;
      if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'smoke' ? (1.6 - a * 0.6) : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(13, 19, 38, 0.93)';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(state, screen) {
    const player = state.cars[0];
    // Top-left: lap, time, best lap.
    panel(16, 14, 268, 92);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(`LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 30, 48);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = '#c6cfe8';
    ctx.fillText(`TIME  ${fmtTime(state.time)}`, 30, 74);
    ctx.fillText(`BEST LAP  ${fmtTime(state.bestLap)}`, 30, 98);
    // Top-right: speed and place.
    panel(WORLD.width - 284, 14, 268, 92);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(`${speedKmh(player.speed)}`, WORLD.width - 96, 54);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = '#c6cfe8';
    ctx.fillText('km/h', WORLD.width - 30, 52);
    ctx.font = `800 28px ${FONT}`;
    ctx.fillStyle = player.place === 1 ? PALETTE.gold : PALETTE.text;
    ctx.fillText(ordinal(player.place), WORLD.width - 30, 90);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = '#c6cfe8';
    ctx.fillText('PLACE', WORLD.width - 96, 88);
    // Bottom-left: nitro bar.
    panel(16, WORLD.height - 58, 220, 42);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c6cfe8';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('NITRO  [SHIFT]', 28, WORLD.height - 32);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(118, WORLD.height - 44, 104, 13);
    ctx.fillStyle = player.nitro > 25 ? PALETTE.boost : PALETTE.danger;
    ctx.fillRect(118, WORLD.height - 44, 104 * (player.nitro / CAR.nitroMax), 13);
    // Bottom-right: minimap with live dots.
    drawMinimap(state);
    // Centre message (lap banner) — shown in play and in the crossing shot.
    if (state.messageTimer > 0 && (screen === SCREEN_PLAY || screen === SCREEN_CROSSING)) {
      ctx.textAlign = 'center';
      ctx.font = `800 34px ${FONT}`;
      ctx.fillStyle = 'rgba(6, 18, 31, 0.7)';
      const w = ctx.measureText(state.message).width + 40;
      ctx.fillRect(WORLD.width / 2 - w / 2, 118, w, 48);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(state.message, WORLD.width / 2, 152);
    }
    // Callout line under the banner: BEST LAP / TOOK THE LEAD / FINISH.
    if (state.calloutTimer > 0 && (screen === SCREEN_PLAY || screen === SCREEN_CROSSING)) {
      ctx.textAlign = 'center';
      ctx.font = `800 22px ${FONT}`;
      ctx.fillStyle = 'rgba(6, 18, 31, 0.7)';
      const w = ctx.measureText(state.callout).width + 32;
      ctx.fillRect(WORLD.width / 2 - w / 2, 172, w, 34);
      ctx.fillStyle = '#5ef2d6';
      ctx.fillText(state.callout, WORLD.width / 2, 197);
    }
    // Countdown.
    if (screen === SCREEN_PLAY && state.countdown > 0) {
      const n = Math.ceil(state.countdown);
      ctx.textAlign = 'center';
      ctx.font = `800 110px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 30;
      ctx.fillText(String(n), WORLD.width / 2, 330);
      ctx.shadowBlur = 0;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Get ready…', WORLD.width / 2, 380);
    }
  }

  function drawMinimap(state) {
    const mw = 190;
    const mh = 104;
    const mx = WORLD.width - mw - 16;
    const my = WORLD.height - mh - 16;
    panel(mx, my, mw, mh);
    const sx = (mw - 24) / WORLD.width;
    const sy = (mh - 24) / WORLD.height;
    ctx.beginPath();
    TRACK_POINTS.forEach((p, i) => {
      const x = mx + 12 + p.x * sx;
      const y = my + 12 + p.y * sy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = PALETTE.asphaltEdge;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.centreLine;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (const car of state.cars) {
      ctx.fillStyle = car.colour;
      ctx.beginPath();
      ctx.arc(mx + 12 + car.x * sx, my + 12 + car.y * sy, car.isPlayer ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(6, 18, 31, 0.9)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('HARBOUR CIRCUIT', mx + 12, my + 15);
  }

  // Title / results / pause: a compact panel in the infield, not a
  // full-screen veil. The track, cars and HUD stay visible around it,
  // and the button sits in the empty infield, never over the grid.
  function overlay(title, lines, button, buttonLabel) {
    ctx.fillStyle = 'rgba(4, 10, 20, 0.38)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    const panelY = 140;
    const panelH = 84 + lines.length * 30 + 12;
    ctx.fillStyle = 'rgba(10, 16, 34, 0.93)';
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.55)';
    ctx.lineWidth = 2;
    roundRect(190, panelY, 900, panelH, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 50px ${FONT}`;
    ctx.fillText(title, WORLD.width / 2, panelY + 58);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 19px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, WORLD.width / 2, panelY + 100 + i * 30);
    });
    if (button) {
      ctx.fillStyle = PALETTE.gold;
      roundRect(button.x, button.y, button.w, button.h, 12);
      ctx.fill();
      ctx.fillStyle = '#11131c';
      ctx.font = `800 26px ${FONT}`;
      ctx.fillText(buttonLabel, WORLD.width / 2, button.y + 40);
    }
  }

  function drawTitle(state, bestMs) {
    overlay(
      'NEON HARBOR',
      [
        'Grand Prix — a 3-lap night race around the harbour circuit.',
        'Beat Vex, Kiko, Mara, Nia and Otto. Boost pads fire you forward; oil and crates do not.',
        '↑ / W accelerate · ↓ / S brake · ← → steer · SHIFT nitro · P pause · M mute',
        bestMs ? `Your best race so far: ${fmtTime(bestMs / 1000)}` : 'No race finished yet — set the first time.',
      ],
      START_BUTTON,
      'START RACE',
    );
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('Click START or press Enter', WORLD.width / 2, START_BUTTON.y + START_BUTTON.h + 26);
  }

  function drawResults(state, bestMs) {
    const player = state.cars[0];
    const total = player.finishTime ?? state.time;
    const lines = [
      `You finished ${ordinal(player.place)} of ${state.cars.length} — total ${fmtTime(total)}`,
      `Best lap ${fmtTime(state.bestLap)}   ·   Laps: ${state.lapTimes.map((t) => fmtTime(t)).join('  ·  ') || '—'}`,
      `Best race ever: ${fmtTime(bestMs / 1000)}`,
      'Press R or click below to race again.',
    ];
    overlay(player.place === 1 ? 'YOU WIN THE GRAND PRIX!' : 'RACE COMPLETE', lines, RESTART_BUTTON, 'RACE AGAIN');
  }

  return {
    draw(state, screen, bestMs) {
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      ctx.clearRect(-ox / scale, -oy / scale, canvas.width / scale, canvas.height / scale);
      drawHarbour();
      drawTrack();
      drawWetSheen(state);
      const labelBoxes = [];
      for (const car of state.cars) drawCar(car);
      drawParticles(state);
      drawRainStreaks(state);
      for (const car of state.cars) drawCarLabel(car, labelBoxes);
      // Overlays first, HUD last, so lap / speed / place are never dimmed
      // under a title or results panel. The crossing shot has no overlay:
      // it is a race frame, with the FINISH banner drawn by the HUD.
      if (screen === SCREEN_TITLE) {
        drawTitle(state, bestMs);
      } else if (screen === SCREEN_OVER) {
        drawResults(state, bestMs);
      } else if (screen === SCREEN_PAUSED) {
        overlay('PAUSED', ['Press P to keep racing.', 'M mutes the sound.'], null, '');
      }
      drawHud(state, screen);
    },
    fmtTime,
    speedKmh,
  };
}
