// Shared tuning for Kitepost Over Brinewater: one place for every number
// the flight model, renderer and HUD agree on.

export const VIEW = { width: 1280, height: 720, focal: 640, horizon: 0.415 };

export const PLANE = {
  startX: 0, startZ: -350, startAlt: 300, startHeading: 0,
  cruiseSpeed: 58, minSpeed: 26, maxSpeed: 96, stallSpeed: 30,
  turnRate: 0.62, climbRate: 26, sinkRate: 30,
  fuelBurn: 0.55, boostBurn: 1.9, hullMax: 100,
};

export const SCORE = {
  ring: 500, ringCentreBonus: 250, dropBullseye: 900, dropNear: 550, dropFar: 250,
  stormGate: 700, fuelPickup: 120, smoothLanding: 1500, firmLanding: 800,
  timeBonusPerSecond: 6, hullBonusPerPoint: 9,
};

export const PALETTE = {
  skyTop: '#1d4e6b', skyMid: '#e8906f', skyLow: '#ffd9a0',
  seaDeep: '#14506b', seaLight: '#2e8aa5', foam: '#eaf6f2',
  sand: '#ecd29a', grass: '#5d9c59', grassDark: '#3e7a45', rock: '#7a6a63',
  ink: '#12242e', paper: '#fff4dc', gold: '#ffb84d', coral: '#ff6f61',
  teal: '#2ec4b6', cream: '#fff8e7', danger: '#ff4757',
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function headingDegrees(heading) {
  const deg = Math.round(((heading * 180) / Math.PI) % 360);
  return (deg + 360) % 360;
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(whole / 60)).padStart(2, '0');
  const secs = String(whole % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}
