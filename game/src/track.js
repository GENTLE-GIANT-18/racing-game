// The harbour circuit: a closed Catmull-Rom loop through control points,
// sampled into evenly spaced points with a cumulative distance (s) so the
// race can measure progress, laps, boost pads and hazards by distance
// along the track. Nothing here touches the DOM, so Node tests can import it.

import { TRACK_HALF_WIDTH } from './config.js';

/** Control points of the loop, in world pixels. Start/finish is the bottom straight.
 * Shape (F5, round 3): a harbour hook, not a rectangle — the top edge dips
 * into a bay at point 7 (the harbour inlet), the west end is a tight
 * hairpin (points 10–11), the east end a wide sweeper. The silhouette is
 * recognisable from the cover: a hook, not an oval. */
export const CONTROL_POINTS = [
  { x: 560, y: 606 },
  { x: 920, y: 606 },
  { x: 1130, y: 570 },
  { x: 1195, y: 400 },
  { x: 1100, y: 215 },
  { x: 915, y: 150 },
  { x: 795, y: 225 },
  { x: 635, y: 135 },
  { x: 380, y: 105 },
  { x: 185, y: 185 },
  { x: 135, y: 385 },
  { x: 310, y: 595 },
];

const SAMPLES = 720;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function sampleLoop() {
  const n = CONTROL_POINTS.length;
  const raw = [];
  const perSegment = Math.floor(SAMPLES / n);
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let j = 0; j < perSegment; j += 1) {
      raw.push(catmullRom(p0, p1, p2, p3, j / perSegment));
    }
  }
  // Resample to even spacing so s is a true distance along the track.
  const cum = [0];
  for (let i = 1; i <= raw.length; i += 1) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[raw.length];
  const points = [];
  let seg = 0;
  for (let i = 0; i < SAMPLES; i += 1) {
    const target = (i / SAMPLES) * total;
    while (seg < raw.length - 1 && cum[seg + 1] < target) seg += 1;
    const a = raw[seg % raw.length];
    const b = raw[(seg + 1) % raw.length];
    const span = cum[seg + 1] - cum[seg] || 1;
    const f = (target - cum[seg]) / span;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const nx = raw[(seg + 2) % raw.length];
    const px = raw[(seg - 1 + raw.length) % raw.length];
    const angle = Math.atan2(nx.y - px.y, nx.x - px.x);
    points.push({ x, y, angle, s: target });
  }
  return { points, total };
}

const { points, total } = sampleLoop();

/** Distance along the track of the start/finish line (s = 0). */
export const TRACK_LENGTH = total;
/** Sampled centreline: {x, y, angle, s} every ~4-5 px. */
export const TRACK_POINTS = points;

export function pointAt(s) {
  const wrapped = ((s % total) + total) % total;
  const idx = Math.floor((wrapped / total) * points.length) % points.length;
  return points[idx];
}

/**
 * Nearest centreline sample to (x, y). Searches a window around `hint`
 * first (cars move only a few pixels a step), falling back to a full scan
 * when the hint is stale, so this stays cheap at 60 Hz for six cars.
 */
export function nearestOnTrack(x, y, hint = 0) {
  let bestIdx = hint;
  let bestD2 = Infinity;
  const window = 48;
  for (let k = -window; k <= window; k += 1) {
    const i = (hint + k + points.length) % points.length;
    const p = points[i];
    const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
  }
  if (bestD2 > 120 * 120) {
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
  }
  const p = points[bestIdx];
  // Signed lateral offset: positive is to the left of the driving direction.
  const dx = x - p.x;
  const dy = y - p.y;
  const lateral = -dx * Math.sin(p.angle) + dy * Math.cos(p.angle);
  return { index: bestIdx, s: p.s, angle: p.angle, dist: Math.sqrt(bestD2), lateral, point: p };
}

/** True while a car at this distance from the centreline is on the asphalt. */
export function isOnTrack(dist) {
  return dist <= TRACK_HALF_WIDTH + 6;
}

// ---- Track furniture, placed by distance along the track -----------------
// Boost pads: a cyan strip across the road that fires the car forward.
// Oil slicks: a slippery patch that spins a car that hits it.
// Crates: harbour cargo that stops a car cold if it is hit.

export const BOOST_PADS = [
  { s: 0.16, lateral: 0 },
  { s: 0.44, lateral: -14 },
  { s: 0.71, lateral: 12 },
  { s: 0.90, lateral: 0 },
].map((b) => ({ ...b, s: b.s * total }));

export const OIL_SLICKS = [
  { s: 0.28, lateral: 18, r: 22 },
  { s: 0.58, lateral: -20, r: 22 },
  { s: 0.83, lateral: -16, r: 22 },
].map((o) => ({ ...o, s: o.s * total }));

export const CRATES = [
  { s: 0.35, lateral: -22 },
  { s: 0.63, lateral: 20 },
  { s: 0.96, lateral: 18 },
].map((c) => ({ ...c, s: c.s * total }));
