export const FIXED_DT = 1 / 60;
export const TOTAL_LAPS = 3;
export const WORLD_SCALE = 0.1;

export const CAMERA_MODES = ['chase', 'hood', 'heli'];
export const RACE_MODES = ['gp', 'timetrial'];

export const SURFACE = {
  ASPHALT: 'asphalt',
  KERB: 'kerb',
  GRAVEL: 'gravel',
  WET: 'wet',
};

export const SURFACE_GRIP = {
  [SURFACE.ASPHALT]: 1.0,
  [SURFACE.KERB]: 0.94,
  [SURFACE.GRAVEL]: 0.62,
  [SURFACE.WET]: 0.78,
};

export const SURFACE_DRAG = {
  [SURFACE.ASPHALT]: 0.0,
  [SURFACE.KERB]: 0.08,
  [SURFACE.GRAVEL]: 1.65,
  [SURFACE.WET]: 0.14,
};

export const COUNTDOWN_SECONDS = 3.2;
export const BOOST_MAX = 100;
export const BOOST_MIN_USE = 20;
export const BOOST_THRUST = 320;
export const BOOST_DRAIN_PER_SEC = 42;
export const DRIFT_CHARGE_PER_SEC = 28;
export const SLIPSTREAM_CHARGE_PER_SEC = 18;
export const PX_TO_KMH = 0.36;
