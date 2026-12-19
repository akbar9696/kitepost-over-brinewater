// Flight model: throttle, turn, climb, stall, wind, fuel and damage.
// Deliberately forgiving at cruise, honest when you get greedy.

import { PLANE, clamp, wrapAngle } from './config.js';
import { groundHeightAt, onRunway, RUNWAY } from './world.js';

export function freshPlane() {
  return {
    x: PLANE.startX, z: PLANE.startZ, alt: PLANE.startAlt,
    heading: PLANE.startHeading, speed: PLANE.cruiseSpeed,
    throttle: 0.62, pitch: 0, roll: 0, verticalSpeed: 0,
    fuel: 100, hull: PLANE.hullMax, boost: false, stalled: false,
    windX: 0, shake: 0, propAngle: 0,
  };
}

export function stepPlane(plane, input, dt, stormy, time) {
  const turnInput = clamp(input.turn + input.mouseTurn, -1, 1);
  const pitchInput = clamp(input.pitch + input.mousePitch, -1, 1);

  if (input.throttleUp) plane.throttle = clamp(plane.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - dt * 0.65, 0, 1);
  plane.boost = input.boost && plane.fuel > 0;

  const targetSpeed = plane.fuel > 0
    ? 24 + plane.throttle * 58 + (plane.boost ? 18 : 0) - Math.max(0, pitchInput) * 9
    : Math.max(18, plane.speed - dt * 7);
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.85);
  plane.speed = clamp(plane.speed, 14, PLANE.maxSpeed);

  plane.stalled = plane.speed < PLANE.stallSpeed;
  const authority = clamp(plane.speed / PLANE.cruiseSpeed, 0.45, 1.25);
  plane.heading = wrapAngle(plane.heading + turnInput * PLANE.turnRate * authority * dt);
  plane.roll += ((turnInput * 0.72) - plane.roll) * Math.min(1, dt * 5.5);
  plane.pitch += ((pitchInput * 0.42) - plane.pitch) * Math.min(1, dt * 4.5);

  let climb = pitchInput * PLANE.climbRate * authority;
  if (plane.stalled) climb -= 17;
  if (plane.fuel <= 0) climb -= 7;
  plane.verticalSpeed += (climb - plane.verticalSpeed) * Math.min(1, dt * 3.2);
  plane.alt += plane.verticalSpeed * dt;
  plane.alt = clamp(plane.alt, 0, 720);

  plane.windX = stormy ? Math.sin(time * 0.7) * 13 + Math.sin(time * 1.9) * 6 : Math.sin(time * 0.4) * 2.5;
  plane.x += (Math.sin(plane.heading) * plane.speed + plane.windX) * dt;
  plane.z += Math.cos(plane.heading) * plane.speed * dt;
  plane.x = clamp(plane.x, -2200, 2200);
  plane.z = clamp(plane.z, -900, 8200);

  const burn = PLANE.fuelBurn * (0.35 + plane.throttle) * (plane.boost ? PLANE.boostBurn : 1);
  plane.fuel = clamp(plane.fuel - burn * dt, 0, 100);
  plane.propAngle += dt * (14 + plane.throttle * 46);
  plane.shake = Math.max(0, plane.shake - dt * 2.4);
  return plane;
}

export function landingVerdict(plane) {
  const ground = groundHeightAt(plane.x, plane.z);
  if (plane.alt > ground + 4) return null;
  const headingError = Math.abs(wrapAngle(plane.heading - RUNWAY.heading));
  if (onRunway(plane.x, plane.z) && plane.alt <= RUNWAY.alt + 6) {
    if (plane.speed <= 52 && headingError < 0.38 && Math.abs(plane.roll) < 0.34
      && plane.verticalSpeed > -13) {
      return { kind: 'landed', smooth: plane.speed <= 42 && plane.verticalSpeed > -7 };
    }
    return { kind: 'crash', reason: 'You hit the runway too fast, crooked, or dropping like a stone.' };
  }
  if (ground > 12) return { kind: 'crash', reason: 'You clipped the island hillside. The mail is in the mango trees.' };
  return { kind: 'crash', reason: 'You ditched in the Brinewater sea. The floats held; the schedule did not.' };
}

export function applyDamage(plane, amount, shake = 0.7) {
  plane.hull = clamp(plane.hull - amount, 0, PLANE.hullMax);
  plane.shake = Math.min(1.4, plane.shake + shake);
  return plane.hull <= 0;
}
