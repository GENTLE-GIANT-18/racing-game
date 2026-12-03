// Every tuning number and colour in one place. The world is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const WORLD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A race is this many laps of the harbour circuit. */
export const LAPS = 3;

/** Half the drivable width of the track, in pixels. */
export const TRACK_HALF_WIDTH = 46;

export const CAR = {
  length: 40,
  width: 21,
  accel: 460,
  brake: 700,
  reverseMax: 140,
  maxSpeed: 385,
  boostMaxSpeed: 560,
  drag: 0.55, // per-second proportional drag while coasting
  offTrackDrag: 1.6,
  turnRate: 3.1, // radians per second at full speed
  nitroMax: 100,
  nitroDrain: 55,
  nitroRefill: 6,
  nitroLapBonus: 40,
};

export const RIVALS = [
  { name: 'Vex', colour: '#ff5d73', speed: 318, offset: -20 },
  { name: 'Kiko', colour: '#ffd23f', speed: 332, offset: 18 },
  { name: 'Mara', colour: '#4cc9f0', speed: 306, offset: 0 },
  // F6 (round 3): two more rivals — a six-car grid, so every shot shows
  // a real fight. Nia is quick on the straights, Otto is steady mid-pack.
  { name: 'Nia', colour: '#ff9f1c', speed: 324, offset: -8 },
  { name: 'Otto', colour: '#b388ff', speed: 310, offset: 10 },
];

export const PLAYER = { name: 'You', colour: '#5ef2d6' };

export const PALETTE = {
  water: '#06121f',
  waterDeep: '#081a2c',
  asphalt: '#232838',
  asphaltEdge: '#3a4157',
  kerbA: '#ff5d73',
  kerbB: '#f2f5ff',
  centreLine: '#ffd23f',
  startLine: '#f2f5ff',
  boost: '#22e6ff',
  oil: '#7b2fbe',
  crate: '#ffb347',
  grass: '#0d2b1a',
  panel: '#0d1326',
  panelEdge: '#2a3352',
  text: '#f2f5ff',
  muted: '#9aa5c4',
  gold: '#ffd23f',
  danger: '#ff5d73',
  green: '#5ef2d6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best total race time (milliseconds) is kept between visits. */
export const BEST_KEY = 'neon-harbor-grand-prix.best-ms';
