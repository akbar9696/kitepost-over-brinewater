// The Brinewater archipelago: islands, rings, mail drops, storm gates,
// balloons, fuel buoys and the home runway. Pure data plus small queries.

export const ISLANDS = [
  { x: -780, z: 250, r: 330, h: 120, name: 'Gullcap', palms: 9, houses: 4, lighthouse: true },
  { x: 820, z: 700, r: 290, h: 95, name: 'Tern Holm', palms: 7, houses: 3 },
  { x: -980, z: 1450, r: 380, h: 150, name: 'Mango Cay', palms: 12, houses: 6 },
  { x: 1050, z: 1950, r: 340, h: 110, name: 'Saltwick', palms: 8, houses: 5 },
  { x: -850, z: 2550, r: 300, h: 90, name: 'Plover Rock', palms: 6, houses: 2, lighthouse: true },
  { x: 980, z: 3150, r: 420, h: 165, name: 'Fig Island', palms: 13, houses: 7 },
  { x: -650, z: 3650, r: 310, h: 85, name: 'Postmistress Cay', palms: 8, houses: 5 },
  { x: 760, z: 4250, r: 330, h: 105, name: 'Copper Shoal', palms: 7, houses: 4 },
  { x: -920, z: 4850, r: 360, h: 130, name: 'Bramble Atoll', palms: 10, houses: 3 },
  { x: 680, z: 5450, r: 300, h: 95, name: 'Lantern Reef', palms: 6, houses: 4, lighthouse: true },
  { x: -780, z: 6050, r: 340, h: 115, name: 'Stormwatch', palms: 5, houses: 2 },
  { x: 0, z: 7150, r: 620, h: 60, name: 'Brinewater Home', palms: 11, houses: 8, runway: true },
  { x: -1500, z: 900, r: 520, h: 210, name: 'Far Volcano', palms: 4, houses: 0 },
  { x: 1550, z: 3800, r: 560, h: 230, name: 'Old Smoker', palms: 4, houses: 0 },
  { x: 1450, z: 6500, r: 480, h: 190, name: 'Widow Peak', palms: 3, houses: 1 },
];

export const RINGS = [
  { x: 0, alt: 310, z: 650, r: 62 },
  { x: -360, alt: 350, z: 1300, r: 58 },
  { x: 280, alt: 290, z: 1950, r: 58 },
  { x: 720, alt: 390, z: 2600, r: 55 },
  { x: 330, alt: 320, z: 3250, r: 55 },
];

export const DROP_ZONES = [
  { x: -650, z: 3650, r: 150, name: 'Postmistress Cay' },
  { x: -80, z: 4380, r: 140, name: 'the mail buoy' },
  { x: 680, z: 5450, r: 150, name: 'Lantern Reef' },
];

export const STORM_GATES = [
  { x: 180, alt: 350, z: 5950, r: 60 },
  { x: -260, alt: 310, z: 6550, r: 60 },
];

export const BALLOONS = [
  { x: 330, alt: 345, z: 1120, hue: '#ff6f61' },
  { x: 520, alt: 360, z: 2250, hue: '#2ec4b6' },
  { x: -420, alt: 300, z: 2950, hue: '#ffb84d' },
  { x: 240, alt: 380, z: 4050, hue: '#c77dff' },
  { x: -300, alt: 340, z: 5150, hue: '#ff6f61' },
  { x: 420, alt: 320, z: 5750, hue: '#2ec4b6' },
  { x: -80, alt: 370, z: 6250, hue: '#ffb84d' },
  { x: 300, alt: 300, z: 6750, hue: '#c77dff' },
];

export const FUEL_BUOYS = [
  { x: 210, alt: 305, z: 1700 },
  { x: 480, alt: 340, z: 3550 },
  { x: -180, alt: 330, z: 4750 },
  { x: 120, alt: 320, z: 6350 },
];

export const RUNWAY = { x: 0, z: 7150, length: 760, width: 96, heading: 0, alt: 62 };

export function islandHeightAt(x, z) {
  let best = 0;
  for (const island of ISLANDS) {
    const dx = x - island.x;
    const dz = z - island.z;
    const dist = Math.hypot(dx, dz);
    if (dist < island.r) {
      const dome = island.h * Math.cos((dist / island.r) * Math.PI * 0.5);
      if (dome > best) best = dome;
    }
  }
  return best;
}

export function groundHeightAt(x, z) {
  if (onRunway(x, z, 130)) return RUNWAY.alt;
  return islandHeightAt(x, z);
}

export function onRunway(x, z, pad = 0) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.width / 2 + pad
    && Math.abs(z - RUNWAY.z) <= RUNWAY.length / 2 + pad;
}

export function distance2D(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}
