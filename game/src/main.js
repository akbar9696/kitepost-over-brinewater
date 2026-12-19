// Kitepost Over Brinewater — game loop and sortie logic.
// Fly the mail seaplane: rings, mail drops, storm gates, then land home.

import { VIEW, SCORE, clamp } from './config.js';
import { RINGS, DROP_ZONES, STORM_GATES, BALLOONS, FUEL_BUOYS, RUNWAY, distance2D } from './world.js';
import { SORTIES, gradeFor } from './missions.js';
import { freshPlane, stepPlane, landingVerdict, applyDamage } from './physics.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { drawScene, drawTitle, drawPause, drawEnd } from './render.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const sound = createSound();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = freshState('title');

function freshState(screen) {
  return {
    screen,
    plane: freshPlane(),
    sortie: 0,
    ringsDone: 0,
    dropsDone: 0,
    gatesDone: 0,
    mailDelivered: 0,
    score: 0,
    elapsed: 0,
    message: '',
    messageUntil: 0,
    cargo: [],
    particles: [],
    balloonsHit: BALLOONS.map(() => false),
    fuelTaken: FUEL_BUOYS.map(() => false),
    breakdown: [],
    endReason: '',
    grade: '',
    warnedFuel: false,
    warnedStall: false,
    prevZ: freshPlane().z,
  };
}

function announce(text, seconds = 2.4) {
  state.message = text;
  state.messageUntil = performance.now() / 1000 + seconds;
  statusLine.textContent = text;
}

function burst(x, alt, z, colour, count = 22, size = 7) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    state.particles.push({
      x, alt, z, colour, size: size * (0.6 + (i % 5) * 0.16),
      vx: Math.cos(a) * 26, vy: Math.sin(a) * 20 + 8, vz: (i % 7 - 3) * 6,
      life: 1,
    });
  }
}

function startRoute() {
  state = freshState('playing');
  sound.unlock();
  announce(`${SORTIES[0].title} — thread the gold rings!`, 3);
}

function finishRoute(won, reason, landingBonus = 0) {
  const plane = state.plane;
  const timeBonus = won ? Math.max(0, Math.round((420 - state.elapsed) * SCORE.timeBonusPerSecond)) : 0;
  const hullBonus = won ? Math.round(plane.hull * SCORE.hullBonusPerPoint) : 0;
  if (landingBonus) state.score += landingBonus;
  state.score += timeBonus + hullBonus;
  state.breakdown = [
    ['Rings threaded', `${state.ringsDone}/5`],
    ['Mail sacks delivered', `${state.dropsDone}/3`],
    ['Storm gates slipped', `${state.gatesDone}/2`],
    ['Landing bonus', landingBonus],
    ['Time bonus', timeBonus],
    ['Hull bonus', hullBonus],
    ['Hull remaining', `${Math.round(plane.hull)}%`],
  ];
  state.endReason = reason;
  state.grade = gradeFor(state.score, plane.hull, state.elapsed);
  state.screen = won ? 'victory' : 'gameover';
  if (won) sound.fanfare(); else sound.crash();
  sound.setEngine(0, 0, false);
  statusLine.textContent = reason;
}

function crossedPlane(targetZ) {
  return state.prevZ < targetZ && state.plane.z >= targetZ;
}

function checkRings() {
  if (state.sortie !== 0) return;
  const ring = RINGS[state.ringsDone];
  if (!ring || !crossedPlane(ring.z)) return;
  const plane = state.plane;
  const miss = Math.hypot(plane.x - ring.x, plane.alt - ring.alt);
  if (miss <= ring.r) {
    const centre = miss <= ring.r * 0.42;
    const points = SCORE.ring + (centre ? SCORE.ringCentreBonus : 0);
    state.score += points;
    state.ringsDone += 1;
    burst(ring.x, ring.alt, ring.z, centre ? '#ffcf56' : '#2ec4b6', centre ? 34 : 22);
    sound.ring(centre);
    announce(centre ? `CENTRE HIT! +${points}` : `Ring ${state.ringsDone}/5  +${points}`);
    if (state.ringsDone >= RINGS.length) {
      state.sortie = 1;
      announce('Sortie 2 — Mail Drop: SPACE over each lit zone!', 3.4);
    }
  } else if (miss <= ring.r * 2.1) {
    announce('So close — you clipped past the ring. Loop back!', 2.6);
    sound.warning();
  }
}

function checkStormGates() {
  if (state.sortie !== 2 || state.gatesDone >= STORM_GATES.length) return;
  const gate = STORM_GATES[state.gatesDone];
  if (!crossedPlane(gate.z)) return;
  const plane = state.plane;
  const miss = Math.hypot(plane.x - gate.x, plane.alt - gate.alt);
  if (miss <= gate.r) {
    state.score += SCORE.stormGate;
    state.gatesDone += 1;
    burst(gate.x, gate.alt, gate.z, '#c77dff', 30);
    sound.ring(true);
    announce(state.gatesDone >= 2
      ? 'Through the storm! Line up on runway 07, slow and level.'
      : `Storm gate ${state.gatesDone}/2  +${SCORE.stormGate}`, 3.2);
  } else if (miss <= gate.r * 2) {
    announce('The gate spat you out sideways — loop back through it!', 2.6);
    sound.warning();
  }
}

function dropMail() {
  if (state.screen !== 'playing' || state.sortie !== 1) return;
  if (state.cargo.length > 0) return;
  const plane = state.plane;
  state.cargo.push({
    x: plane.x, z: plane.z, alt: plane.alt - 8,
    vx: Math.sin(plane.heading) * plane.speed * 0.42,
    vz: Math.cos(plane.heading) * plane.speed * 0.42,
    vy: -4,
  });
  sound.drop();
  announce('Mail away!', 1.2);
}

function stepCargo(dt) {
  const zone = DROP_ZONES[state.dropsDone];
  state.cargo = state.cargo.filter((sack) => {
    sack.vy = Math.max(sack.vy - 26 * dt, -34);
    sack.x += sack.vx * dt;
    sack.z += sack.vz * dt;
    sack.alt += sack.vy * dt;
    sack.vx *= 1 - dt * 0.55;
    sack.vz *= 1 - dt * 0.55;
    if (sack.alt > 10) return true;
    if (zone && state.sortie === 1) {
      const dist = distance2D(sack.x, sack.z, zone.x, zone.z);
      if (dist <= zone.r) {
        const points = dist <= zone.r * 0.38 ? SCORE.dropBullseye
          : dist <= zone.r * 0.72 ? SCORE.dropNear : SCORE.dropFar;
        state.score += points;
        state.dropsDone += 1;
        state.mailDelivered += 1;
        burst(sack.x, 26, sack.z, '#ffcf56', 28);
        sound.thud();
        sound.ring(points >= SCORE.dropNear);
        announce(points >= SCORE.dropBullseye
          ? `BULLSEYE at ${zone.name}! +${points}`
          : `Mail delivered to ${zone.name}  +${points}`, 2.8);
        if (state.dropsDone >= DROP_ZONES.length) {
          state.sortie = 2;
          announce('Sortie 3 — Storm Run Home: gates, then land!', 3.4);
        }
      } else {
        burst(sack.x, 14, sack.z, '#eaf6f2', 16, 6);
        sound.thud();
        announce(`Splash! ${Math.round(dist)} m from ${zone.name}. Try again.`, 2.8);
      }
    }
    return false;
  });
}

function checkBalloonsAndFuel() {
  const plane = state.plane;
  BALLOONS.forEach((balloon, i) => {
    if (state.balloonsHit[i]) return;
    const dist = Math.hypot(plane.x - balloon.x, plane.alt - balloon.alt, plane.z - balloon.z);
    if (dist < 46) {
      state.balloonsHit[i] = true;
      burst(balloon.x, balloon.alt, balloon.z, balloon.hue, 30, 9);
      const dead = applyDamage(plane, 16, 1);
      sound.hurt();
      announce('Balloon strike! Hull −16%. Watch the pretty ones.', 2.8);
      if (dead) finishRoute(false, 'The last balloon took the wing with it. Brinewater mourns its post.');
    }
  });
  FUEL_BUOYS.forEach((buoy, i) => {
    if (state.fuelTaken[i]) return;
    const dist = Math.hypot(plane.x - buoy.x, plane.alt - buoy.alt, plane.z - buoy.z);
    if (dist < 58) {
      state.fuelTaken[i] = true;
      plane.fuel = clamp(plane.fuel + 34, 0, 100);
      state.score += SCORE.fuelPickup;
      burst(buoy.x, buoy.alt, buoy.z, '#2ed573', 22);
      sound.fuel();
      announce(`Fuel buoy scooped: +34% fuel, +${SCORE.fuelPickup}`, 2.4);
    }
  });
}

function stepGame(dt, time) {
  const plane = state.plane;
  state.prevZ = plane.z;
  stepPlane(plane, input, dt, state.sortie === 2, time);
  state.elapsed += dt;
  checkRings();
  checkStormGates();
  stepCargo(dt);
  checkBalloonsAndFuel();
  state.particles = state.particles.filter((p) => {
    p.x += p.vx * dt; p.alt += p.vy * dt; p.z += p.vz * dt;
    p.vy -= 18 * dt; p.life -= dt * 0.9;
    return p.life > 0;
  });
  if (plane.fuel < 22 && !state.warnedFuel) {
    state.warnedFuel = true;
    announce('Fuel low — scoop a green FUEL buoy!', 3);
    sound.warning();
  }
  if (plane.stalled && !state.warnedStall) {
    state.warnedStall = true;
    announce('Stall! Nose down, throttle up!', 2.4);
    sound.warning();
  }
  if (!plane.stalled) state.warnedStall = false;
  if (state.screen !== 'playing') return;
  const verdict = landingVerdict(plane);
  if (verdict && verdict.kind === 'landed') {
    if (state.sortie === 2 && state.gatesDone >= 2) {
      burst(plane.x, plane.alt + 30, plane.z, '#ffcf56', 44, 8);
      finishRoute(true,
        verdict.smooth
          ? 'A greaser of a landing on runway 07. Every letter home before dusk.'
          : 'Firm, honest, and down in one piece on runway 07. The mail is home.',
        verdict.smooth ? SCORE.smoothLanding : SCORE.firmLanding);
    } else {
      announce('Touchdown! But the route is not finished — take off again.', 2.6);
      plane.alt = RUNWAY.alt + 26;
      plane.verticalSpeed = 6;
      plane.speed = Math.max(plane.speed, 44);
    }
  } else if (verdict && verdict.kind === 'crash') {
    burst(plane.x, Math.max(plane.alt, 16), plane.z, '#ff6f61', 40, 10);
    finishRoute(false, verdict.reason);
  }
  sound.setEngine(plane.throttle, plane.speed, state.screen === 'playing');
}

const input = createInput(canvas, {
  onDrop: dropMail,
  onConfirm() {
    sound.unlock();
    if (state.screen === 'title') startRoute();
    else if (state.screen === 'paused') state.screen = 'playing';
    else if (state.screen === 'victory' || state.screen === 'gameover') startRoute();
  },
  onPause() {
    if (state.screen === 'playing') { state.screen = 'paused'; sound.setEngine(0, 0, false); }
    else if (state.screen === 'paused') state.screen = 'playing';
  },
  onRestart() { if (state.screen !== 'title') startRoute(); },
  onMute() { announce(sound.toggleMute() ? 'Sound off' : 'Sound on', 1.4); },
  onWheel(delta) { state.plane.throttle = clamp(state.plane.throttle + delta, 0, 1); },
});

function poseForShot(name) {
  state = freshState('playing');
  const plane = state.plane;
  if (name === 'title') {
    state.screen = 'title';
    plane.x = -120; plane.z = 60; plane.alt = 320; plane.heading = 0.14; plane.roll = 0.16;
  } else if (name === 'flight') {
    plane.x = -60; plane.z = 880; plane.alt = 335; plane.heading = -0.18; plane.roll = -0.3;
    plane.speed = 64; plane.throttle = 0.72; plane.fuel = 86;
    state.ringsDone = 1; state.score = 1250; state.elapsed = 74;
    announce('Ring 1/5  +750 — centre hit!', 999);
  } else if (name === 'drop') {
    state.sortie = 1;
    plane.x = -985; plane.z = 2980; plane.alt = 332; plane.heading = 0.34; plane.roll = 0.24;
    plane.speed = 48; plane.throttle = 0.48; plane.fuel = 64; plane.hull = 84;
    state.ringsDone = 5; state.score = 3900; state.elapsed = 196; state.mailDelivered = 0;
    state.cargo.push({ x: -845, z: 3320, alt: 205, vx: 0, vz: 8, vy: -20 });
    announce('Mail away — Postmistress Cay below!', 999);
  } else if (name === 'landing') {
    state.sortie = 2;
    plane.x = -36; plane.z = 6480; plane.alt = 215; plane.heading = 0.03; plane.roll = 0.05;
    plane.speed = 44; plane.throttle = 0.34; plane.fuel = 38; plane.hull = 76;
    plane.verticalSpeed = -6;
    state.ringsDone = 5; state.dropsDone = 3; state.gatesDone = 2;
    state.mailDelivered = 3; state.score = 7400; state.elapsed = 338;
    announce('Final approach — runway 07, slow and level', 999);
  } else if (name === 'victory') {
    state.sortie = 2;
    plane.x = 0; plane.z = 7060; plane.alt = 150; plane.heading = 0; plane.roll = 0.08;
    plane.fuel = 31; plane.hull = 82;
    state.ringsDone = 5; state.dropsDone = 3; state.gatesDone = 2;
    state.mailDelivered = 3; state.score = 10850; state.elapsed = 362;
    state.breakdown = [
      ['Rings threaded', '5/5'], ['Mail sacks delivered', '3/3'],
      ['Storm gates slipped', '2/2'], ['Landing bonus', 1500],
      ['Time bonus', 348], ['Hull bonus', 738], ['Hull remaining', '82%'],
    ];
    state.endReason = 'A greaser of a landing on runway 07. Every letter home before dusk.';
    state.grade = gradeFor(state.score, plane.hull, state.elapsed);
    state.screen = 'victory';
  }
  state.prevZ = plane.z;
}

if (shot) poseForShot(shot);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let lastTime = performance.now() / 1000;
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = clamp(now - lastTime, 0, 0.05);
  lastTime = now;
  const time = shot ? 12.5 : now;
  if (!shot && state.screen === 'playing') stepGame(dt, now);
  if (!shot && state.screen === 'title') {
    state.plane.propAngle += dt * 30;
    state.plane.heading = Math.sin(now * 0.12) * 0.16;
    state.plane.roll = Math.sin(now * 0.12) * 0.2;
  }

  const scale = Math.max(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.width * scale) / 2,
    (canvas.height - VIEW.height * scale) / 2);
  drawScene(ctx, state, VIEW.width, VIEW.height, time);
  if (state.screen === 'title') drawTitle(ctx, state, VIEW.width, VIEW.height, time);
  else {
    drawHud(ctx, state, VIEW.width, VIEW.height, shot ? time + 900 : now);
    if (state.screen === 'paused') drawPause(ctx, VIEW.width, VIEW.height);
    if (state.screen === 'victory' || state.screen === 'gameover') drawEnd(ctx, state, VIEW.width, VIEW.height, time);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
