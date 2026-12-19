// Sunset archipelago renderer: gradient sky and sun, glittering sea,
// projected islands with palms, houses and lighthouses, the home runway,
// gold rings, mail-drop targets, storm gates, balloons and fuel buoys.
// Everything is drawn from the live game state, screenshots included.

import { PALETTE, VIEW, clamp } from './config.js';
import { ISLANDS, RINGS, DROP_ZONES, STORM_GATES, BALLOONS, FUEL_BUOYS, RUNWAY } from './world.js';
import { drawSeaplane } from './aircraft.js';
import { wrapText } from './hud.js';
import { SORTIES } from './missions.js';

export function makeProjector(plane, W, H) {
  const horizonY = H * VIEW.horizon - plane.pitch * 130;
  const sinH = Math.sin(plane.heading);
  const cosH = Math.cos(plane.heading);
  return function project(x, alt, z) {
    const dx = x - plane.x;
    const dzWorld = z - plane.z;
    const forward = dx * sinH + dzWorld * cosH;
    const right = dx * cosH - dzWorld * sinH;
    if (forward < 12) return null;
    const scale = VIEW.focal / forward;
    return {
      x: W / 2 + right * scale,
      y: horizonY + (plane.alt - alt) * scale * 0.92,
      s: scale,
      dz: forward,
    };
  };
}

export function drawScene(ctx, state, W, H, time) {
  const plane = state.plane;
  const project = makeProjector(plane, W, H);
  const horizonY = H * VIEW.horizon - plane.pitch * 130;
  drawSky(ctx, plane, W, horizonY, time, state.sortie === 2);
  drawSea(ctx, plane, W, H, horizonY, time);
  drawIslands(ctx, project, time);
  drawRunway(ctx, project, time);
  drawDropZones(ctx, state, project, time);
  drawRings(ctx, state, project, time);
  drawStormGates(ctx, state, project, time);
  drawFuelBuoys(ctx, state, project, time);
  drawBalloons(ctx, state, project, time);
  drawFallingCargo(ctx, state, project);
  drawParticles(ctx, state, project);
  drawCloudWisps(ctx, plane, W, H, time);
  if (state.sortie === 2 && state.screen === 'playing') drawRain(ctx, W, H, time);
  const shakeX = plane.shake > 0 ? Math.sin(time * 47) * plane.shake * 7 : 0;
  const shakeY = plane.shake > 0 ? Math.cos(time * 39) * plane.shake * 5 : 0;
  drawSeaplane(ctx, plane, W / 2 + shakeX, H * 0.635 + shakeY, time, 0.92);
}

function drawSky(ctx, plane, W, horizonY, time, stormy) {
  const grad = ctx.createLinearGradient(0, 0, 0, horizonY + 90);
  grad.addColorStop(0, stormy ? '#274b63' : PALETTE.skyTop);
  grad.addColorStop(0.52, stormy ? '#7d6a7d' : '#d97b6c');
  grad.addColorStop(0.82, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, horizonY + 90);

  // sun sits north-west; it slides across the sky as you turn
  let sunRel = -0.5 - plane.heading;
  while (sunRel > Math.PI) sunRel -= Math.PI * 2;
  while (sunRel < -Math.PI) sunRel += Math.PI * 2;
  const sunX = W / 2 + Math.tan(clamp(sunRel, -1.1, 1.1)) * VIEW.focal;
  const sunY = horizonY - 86;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,236,190,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,110,0.55)');
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();

  // distant volcano silhouettes, parallax with heading
  ctx.fillStyle = 'rgba(58,72,96,0.55)';
  for (let i = 0; i < 5; i += 1) {
    const baseX = ((i * 360 - plane.heading * 420) % (W + 420) + W + 420) % (W + 420) - 210;
    const peak = 74 + (i % 3) * 34;
    ctx.beginPath();
    ctx.moveTo(baseX - 190, horizonY + 4);
    ctx.lineTo(baseX - 30, horizonY - peak);
    ctx.lineTo(baseX + 16, horizonY - peak + 18);
    ctx.lineTo(baseX + 180, horizonY + 4);
    ctx.closePath(); ctx.fill();
  }

  for (let layer = 0; layer < 3; layer += 1) {
    const yBase = 52 + layer * 62;
    for (let i = 0; i < 6; i += 1) {
      const speed = 4 + layer * 3;
      const x = ((i * 293 + layer * 131 + time * speed - plane.heading * (160 + layer * 90)) % (W + 360) + W + 360) % (W + 360) - 180;
      drawCloud(ctx, x, yBase + Math.sin(i * 2.4 + layer) * 13, 0.42 + layer * 0.2,
        layer === 0 ? 'rgba(255,214,190,0.55)' : 'rgba(255,240,220,0.68)');
    }
  }

  ctx.strokeStyle = 'rgba(38,54,70,0.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i += 1) {
    const bx = ((i * 197 + time * 26) % (W + 160)) - 80;
    const by = 84 + (i % 3) * 34 + Math.sin(time * 2 + i) * 6;
    const flap = Math.sin(time * 9 + i * 1.8) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, scale, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale * 0.62);
  ctx.fillStyle = colour;
  for (const [cx, cy, r] of [[-58, 8, 34], [-22, -8, 44], [22, -12, 50], [62, 6, 36], [0, 12, 46]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,170,140,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 24, 92, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSea(ctx, plane, W, H, horizonY, time) {
  const grad = ctx.createLinearGradient(0, horizonY, 0, H);
  grad.addColorStop(0, '#e8a37c');
  grad.addColorStop(0.14, '#4d93a8');
  grad.addColorStop(0.45, PALETTE.seaLight);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  ctx.strokeStyle = 'rgba(255,240,205,0.5)';
  for (let row = 0; row < 26; row += 1) {
    const t = row / 26;
    const y = horizonY + 8 + t * t * (H - horizonY);
    const width = 26 + t * 210;
    const wobble = Math.sin(time * 2.2 + row * 1.7 + plane.z * 0.01) * (6 + t * 26);
    ctx.lineWidth = 1 + t * 2.6;
    ctx.beginPath();
    ctx.moveTo(W / 2 - width / 2 + wobble - plane.heading * 300 * t, y);
    ctx.lineTo(W / 2 + width / 2 + wobble - plane.heading * 300 * t, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(234,246,242,0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i += 1) {
    const seed = i * 137.5;
    const lane = ((seed + plane.z * (0.4 + (i % 5) * 0.13)) % 900) / 900;
    const y = horizonY + 16 + lane * lane * (H - horizonY - 30);
    const x = ((seed * 7.3 - plane.x * 1.6 - plane.heading * 500) % (W + 240) + W + 240) % (W + 240) - 120;
    const len = 14 + lane * 58;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
}

function seeded(index, salt) {
  const v = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawIslands(ctx, project, time) {
  const sorted = ISLANDS
    .map((island, index) => ({ island, index, p: project(island.x, 0, island.z) }))
    .filter((entry) => entry.p && entry.p.dz < 5200)
    .sort((a, b) => b.p.dz - a.p.dz);
  for (const { island, index, p } of sorted) {
    const rx = island.r * p.s;
    if (rx < 4 || p.x < -rx - 80 || p.x > 1360 + rx) continue;
    const ry = rx * 0.21;
    const hillH = island.h * p.s * 0.92;
    ctx.fillStyle = 'rgba(234,246,242,0.75)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 1.07, ry * 1.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    const hill = ctx.createLinearGradient(p.x, p.y - hillH, p.x, p.y);
    hill.addColorStop(0, island.h > 150 ? '#8a7a72' : '#74b06a');
    hill.addColorStop(0.55, PALETTE.grass);
    hill.addColorStop(1, PALETTE.grassDark);
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.moveTo(p.x - rx * 0.86, p.y);
    ctx.quadraticCurveTo(p.x - rx * 0.4, p.y - hillH * 0.96, p.x, p.y - hillH);
    ctx.quadraticCurveTo(p.x + rx * 0.42, p.y - hillH * 0.94, p.x + rx * 0.86, p.y);
    ctx.quadraticCurveTo(p.x, p.y + ry * 0.55, p.x - rx * 0.86, p.y);
    ctx.fill();
    if (island.h > 150) {
      ctx.fillStyle = 'rgba(255,248,231,0.85)';
      ctx.beginPath();
      ctx.moveTo(p.x - rx * 0.13, p.y - hillH * 0.9);
      ctx.lineTo(p.x, p.y - hillH);
      ctx.lineTo(p.x + rx * 0.14, p.y - hillH * 0.88);
      ctx.lineTo(p.x + rx * 0.05, p.y - hillH * 0.8);
      ctx.lineTo(p.x - rx * 0.05, p.y - hillH * 0.82);
      ctx.closePath(); ctx.fill();
    }
    if (p.dz < 2600) drawIslandDetails(ctx, island, index, p, rx, hillH, time);
    if (p.dz < 1900 && rx > 46) {
      ctx.fillStyle = 'rgba(255,248,231,0.92)';
      ctx.font = `bold ${clamp(rx * 0.11, 12, 21)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(island.name, p.x, p.y + ry + 24);
    }
  }
}

function drawIslandDetails(ctx, island, index, p, rx, hillH, time) {
  for (let i = 0; i < island.palms; i += 1) {
    const fx = seeded(index, i + 1) * 1.5 - 0.75;
    const lift = Math.cos(fx * 1.25) * hillH * (0.35 + seeded(index, i + 20) * 0.4);
    drawPalm(ctx, p.x + fx * rx, p.y - lift, clamp(rx * 0.16, 7, 42), time + i);
  }
  for (let i = 0; i < island.houses; i += 1) {
    const fx = seeded(index, i + 40) * 1.3 - 0.65;
    const lift = Math.cos(fx * 1.2) * hillH * (0.18 + seeded(index, i + 60) * 0.3);
    drawHouse(ctx, p.x + fx * rx, p.y - lift, clamp(rx * 0.13, 6, 34), i);
  }
  if (island.lighthouse) drawLighthouse(ctx, p.x + rx * 0.42, p.y - hillH * 0.62, clamp(rx * 0.34, 16, 86), time);
}

function drawPalm(ctx, x, y, size, time) {
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + size * 0.16, y - size * 0.6, x + size * 0.34, y - size);
  ctx.stroke();
  ctx.strokeStyle = '#2f7d4f';
  ctx.lineWidth = Math.max(2, size * 0.08);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 1.5 - 0.4 + Math.sin(time * 1.6 + i) * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + size * 0.34, y - size);
    ctx.quadraticCurveTo(
      x + size * 0.34 + Math.cos(a) * size * 0.55,
      y - size + Math.sin(a) * size * 0.3 - size * 0.18,
      x + size * 0.34 + Math.cos(a) * size * 0.85,
      y - size + Math.sin(a) * size * 0.42 + size * 0.16,
    );
    ctx.stroke();
  }
}

function drawHouse(ctx, x, y, size, variant) {
  const walls = ['#fff3d6', '#ffd9c0', '#d6ecff', '#ffe9a8'][variant % 4];
  ctx.fillStyle = walls;
  ctx.fillRect(x - size * 0.5, y - size * 0.62, size, size * 0.62);
  ctx.fillStyle = variant % 2 ? '#b8433a' : '#2a9d8f';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.62, y - size * 0.6);
  ctx.lineTo(x, y - size * 1.05);
  ctx.lineTo(x + size * 0.62, y - size * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffcf56';
  ctx.fillRect(x - size * 0.14, y - size * 0.42, size * 0.28, size * 0.3);
}

function drawLighthouse(ctx, x, y, size, time) {
  ctx.fillStyle = 'rgba(255,240,190,0.28)';
  const beamA = time * 0.55;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + Math.cos(beamA) * size * 3.4, y - size + Math.sin(beamA) * size * 0.7 - size * 0.24);
  ctx.lineTo(x + Math.cos(beamA) * size * 3.4, y - size + Math.sin(beamA) * size * 0.7 + size * 0.24);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? '#fff8e7' : '#d94f3d';
    const w = size * (0.34 - i * 0.035);
    ctx.fillRect(x - w / 2, y - size * (0.25 + i * 0.2), w, size * 0.2);
  }
  ctx.fillStyle = '#264653';
  ctx.fillRect(x - size * 0.15, y - size * 1.12, size * 0.3, size * 0.16);
  ctx.fillStyle = '#ffef9f';
  ctx.beginPath(); ctx.arc(x, y - size * 1.04, size * 0.085, 0, Math.PI * 2); ctx.fill();
}

function drawRunway(ctx, project, time) {
  const hw = RUNWAY.width / 2;
  const hl = RUNWAY.length / 2;
  const corners = [
    project(RUNWAY.x - hw, RUNWAY.alt, RUNWAY.z - hl),
    project(RUNWAY.x + hw, RUNWAY.alt, RUNWAY.z - hl),
    project(RUNWAY.x + hw, RUNWAY.alt, RUNWAY.z + hl),
    project(RUNWAY.x - hw, RUNWAY.alt, RUNWAY.z + hl),
  ];
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#3d4750';
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff8e7';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    const z = RUNWAY.z - hl + 60 + i * 80;
    const a = project(RUNWAY.x, RUNWAY.alt, z);
    const b = project(RUNWAY.x, RUNWAY.alt, z + 38);
    if (!a || !b) continue;
    ctx.strokeStyle = 'rgba(255,248,231,0.92)';
    ctx.lineWidth = clamp(a.s * 5, 1.5, 7);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let i = 0; i <= 10; i += 1) {
    const z = RUNWAY.z - hl + i * (RUNWAY.length / 10);
    for (const side of [-1, 1]) {
      const p = project(RUNWAY.x + side * (hw + 9), RUNWAY.alt + 3, z);
      if (!p) continue;
      const lit = Math.sin(time * 5 - i * 0.9) > -0.2;
      ctx.fillStyle = lit ? '#ffe66d' : '#a98a3a';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.s * 4.5, 1.6, 6), 0, Math.PI * 2); ctx.fill();
    }
  }
  const threshold = project(RUNWAY.x, RUNWAY.alt, RUNWAY.z - hl + 44);
  if (threshold && threshold.dz < 1500) {
    ctx.fillStyle = '#fff8e7';
    ctx.font = `bold ${clamp(threshold.s * 44, 13, 44)}px Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('07', threshold.x, threshold.y);
  }
  const tower = project(RUNWAY.x + 190, RUNWAY.alt, RUNWAY.z - 120);
  if (tower && tower.dz < 2600) {
    const s = clamp(tower.s * 90, 8, 92);
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(tower.x - s * 0.16, tower.y - s, s * 0.32, s);
    ctx.fillStyle = '#264653';
    ctx.fillRect(tower.x - s * 0.3, tower.y - s * 1.24, s * 0.6, s * 0.28);
    ctx.fillStyle = '#9fd8e8';
    ctx.fillRect(tower.x - s * 0.24, tower.y - s * 1.18, s * 0.48, s * 0.16);
    ctx.fillStyle = '#b8433a';
    ctx.beginPath();
    ctx.moveTo(tower.x - s * 0.36, tower.y - s * 1.24);
    ctx.lineTo(tower.x, tower.y - s * 1.48);
    ctx.lineTo(tower.x + s * 0.36, tower.y - s * 1.24);
    ctx.closePath(); ctx.fill();
  }
}

function drawRingShape(ctx, p, radius, colour, glowColour, time, active, done) {
  const r = radius * p.s;
  if (r < 5) return;
  if (active) {
    const pulse = 1 + Math.sin(time * 4) * 0.035;
    ctx.fillStyle = glowColour;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.22 * pulse, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = clamp(r * 0.13, 3, 17);
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,231,0.9)';
  ctx.lineWidth = clamp(r * 0.045, 1.5, 6);
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time * (active ? 0.9 : 0.15);
    ctx.fillStyle = done ? '#2ed573' : '#fff3d6';
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, clamp(r * 0.07, 2, 9), 0, Math.PI * 2);
    ctx.fill();
  }
  if (done) {
    ctx.strokeStyle = '#2ed573';
    ctx.lineWidth = clamp(r * 0.11, 3, 13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.42, p.y);
    ctx.lineTo(p.x - r * 0.12, p.y + r * 0.34);
    ctx.lineTo(p.x + r * 0.48, p.y - r * 0.36);
    ctx.stroke();
  }
}

function drawRings(ctx, state, project, time) {
  const entries = RINGS.map((ring, i) => ({ ring, i, p: project(ring.x, ring.alt, ring.z) }))
    .filter((e) => e.p && e.p.dz < 3400)
    .sort((a, b) => b.p.dz - a.p.dz);
  for (const { ring, i, p } of entries) {
    const done = i < state.ringsDone;
    const active = state.sortie === 0 && i === state.ringsDone;
    drawRingShape(ctx, p, ring.r, done ? '#2ed573' : active ? '#ffb84d' : 'rgba(255,207,86,0.55)',
      'rgba(255,184,77,0.2)', time, active, done);
    if (active && p.dz < 1800) label(ctx, `RING ${i + 1}`, p.x, p.y - ring.r * p.s - 16, '#ffcf56');
  }
}

function drawStormGates(ctx, state, project, time) {
  STORM_GATES.forEach((gate, i) => {
    const p = project(gate.x, gate.alt, gate.z);
    if (!p || p.dz > 3400) return;
    const done = i < state.gatesDone;
    const active = state.sortie === 2 && i === state.gatesDone;
    drawCloud(ctx, p.x, p.y - gate.r * p.s - 26, clamp(p.s * 1.5, 0.35, 1.5), 'rgba(72,74,104,0.92)');
    drawRingShape(ctx, p, gate.r, done ? '#2ed573' : active ? '#c77dff' : 'rgba(199,125,255,0.55)',
      'rgba(199,125,255,0.2)', time, active, done);
    if (active && Math.sin(time * 13 + i * 4) > 0.55) {
      ctx.strokeStyle = '#fff59d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      let lx = p.x + gate.r * p.s * 0.5;
      let ly = p.y - gate.r * p.s - 8;
      ctx.moveTo(lx, ly);
      for (let s = 0; s < 4; s += 1) {
        lx += (s % 2 ? 13 : -15);
        ly += gate.r * p.s * 0.34;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
    if (active && p.dz < 1800) label(ctx, `STORM GATE ${i + 1}`, p.x, p.y - gate.r * p.s - 52, '#e0aaff');
  });
}

function drawDropZones(ctx, state, project, time) {
  DROP_ZONES.forEach((zone, i) => {
    const p = project(zone.x, 8, zone.z);
    if (!p || p.dz > 3600) return;
    const done = i < state.dropsDone;
    const active = state.sortie === 1 && i === state.dropsDone;
    const rx = zone.r * p.s;
    if (rx < 5) return;
    if (active) {
      ctx.fillStyle = 'rgba(255,207,86,0.16)';
      ctx.beginPath();
      ctx.moveTo(p.x - rx * 0.32, p.y);
      ctx.lineTo(p.x - rx * 0.1, p.y - 330 * p.s - 70);
      ctx.lineTo(p.x + rx * 0.1, p.y - 330 * p.s - 70);
      ctx.lineTo(p.x + rx * 0.32, p.y);
      ctx.closePath(); ctx.fill();
    }
    for (const [scale, colour] of [[1, done ? '#2ed573' : '#ff6f61'], [0.66, '#fff8e7'], [0.34, done ? '#2ed573' : '#ff6f61']]) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * scale, rx * scale * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#7a3b2e';
    ctx.lineWidth = clamp(p.s * 4, 1.5, 5);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - clamp(90 * p.s, 16, 92)); ctx.stroke();
    ctx.fillStyle = done ? '#2ed573' : '#ffcf56';
    const flagY = p.y - clamp(90 * p.s, 16, 92);
    ctx.beginPath();
    ctx.moveTo(p.x, flagY);
    ctx.lineTo(p.x + clamp(44 * p.s, 12, 46) + Math.sin(time * 6 + i) * 3, flagY + 8);
    ctx.lineTo(p.x, flagY + 17);
    ctx.closePath(); ctx.fill();
    if ((active || done) && p.dz < 2000) {
      label(ctx, done ? 'MAIL DELIVERED ✓' : `DROP ZONE — ${zone.name}`, p.x, flagY - 14, done ? '#7bed9f' : '#ffcf56');
    }
  });
}

function drawBalloons(ctx, state, project, time) {
  BALLOONS.forEach((balloon, i) => {
    if (state.balloonsHit[i]) return;
    const bob = Math.sin(time * 0.9 + i * 1.7) * 9;
    const p = project(balloon.x, balloon.alt + bob, balloon.z);
    if (!p || p.dz > 3000) return;
    const r = clamp(34 * p.s, 4, 76);
    if (r < 5) return;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 1.14, 0, 0, Math.PI * 2); ctx.clip();
    for (let stripe = -3; stripe <= 3; stripe += 1) {
      ctx.fillStyle = stripe % 2 === 0 ? balloon.hue : '#fff3d6';
      ctx.fillRect(p.x + stripe * r * 0.34 - r * 0.17, p.y - r * 1.2, r * 0.34, r * 2.4);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x - r * 0.36, p.y - r * 0.42, r * 0.24, r * 0.5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,50,40,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 1.14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,40,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.4, p.y + r * 0.9); ctx.lineTo(p.x - r * 0.24, p.y + r * 1.42);
    ctx.moveTo(p.x + r * 0.4, p.y + r * 0.9); ctx.lineTo(p.x + r * 0.24, p.y + r * 1.42);
    ctx.stroke();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(p.x - r * 0.3, p.y + r * 1.4, r * 0.6, r * 0.42);
  });
}

function drawFuelBuoys(ctx, state, project, time) {
  FUEL_BUOYS.forEach((buoy, i) => {
    if (state.fuelTaken[i]) return;
    const p = project(buoy.x, buoy.alt + Math.sin(time * 2 + i * 2) * 7, buoy.z);
    if (!p || p.dz > 2800) return;
    const s = clamp(p.s, 0.08, 1.15);
    ctx.strokeStyle = 'rgba(46,213,115,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 40 * s + Math.sin(time * 4 + i) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.roundRect(p.x - 17 * s, p.y - 22 * s, 34 * s, 44 * s, 5 * s); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = `bold ${Math.max(11, 26 * s)}px Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('F', p.x, p.y + 9 * s);
    ctx.strokeStyle = '#7a2430';
    ctx.lineWidth = 3 * s + 1;
    ctx.beginPath();
    ctx.moveTo(p.x - 10 * s, p.y - 22 * s); ctx.lineTo(p.x + 10 * s, p.y - 22 * s);
    ctx.stroke();
    if (p.dz < 1500) label(ctx, 'FUEL', p.x, p.y - 52 * s - 8, '#7bed9f');
  });
}

export function drawFallingCargo(ctx, state, project) {
  for (const sack of state.cargo) {
    const p = project(sack.x, sack.alt, sack.z);
    if (!p) continue;
    const s = clamp(p.s, 0.1, 1.2);
    ctx.fillStyle = '#ff6f61';
    ctx.beginPath(); ctx.arc(p.x, p.y - 34 * s, 34 * s, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(p.x, p.y - 34 * s, 20 * s, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a3b2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 32 * s, p.y - 34 * s); ctx.lineTo(p.x - 8 * s, p.y);
    ctx.moveTo(p.x + 32 * s, p.y - 34 * s); ctx.lineTo(p.x + 8 * s, p.y);
    ctx.stroke();
    ctx.fillStyle = '#a98467';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 12 * s, 15 * s, 18 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = `bold ${Math.max(10, 15 * s)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✉', p.x, p.y + 17 * s);
  }
}

function drawParticles(ctx, state, project) {
  for (const particle of state.particles) {
    const p = project(particle.x, particle.alt, particle.z);
    if (!p) continue;
    ctx.globalAlpha = clamp(particle.life, 0, 1);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp(particle.size * p.s, 1.5, 13), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCloudWisps(ctx, plane, W, H, time) {
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 379 + time * (18 + i * 5) - plane.x * 0.4) % (W + 420) + W + 420) % (W + 420) - 210;
    const y = H * 0.52 + (i % 3) * 74 + Math.sin(time + i * 2) * 8;
    drawCloud(ctx, x, y, 0.9 + (i % 2) * 0.45, 'rgba(255,244,226,0.34)');
  }
}

function drawRain(ctx, W, H, time) {
  ctx.fillStyle = 'rgba(30,44,72,0.16)';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(210,235,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 173 + time * 620) % (W + 80)) - 40;
    const y = ((i * 271 + time * 980) % (H + 60)) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 24);
  }
  ctx.stroke();
}

function label(ctx, text, x, y, colour) {
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(18,36,46,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function overlayPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(9,30,43,0.86)';
  ctx.strokeStyle = '#ffcf56';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,231,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x + 9, y + 9, w - 18, h - 18, 16); ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, state, W, H, time) {
  overlayPanel(ctx, 54, 48, 600, 556);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf56';
  ctx.font = 'bold 21px Verdana, sans-serif';
  ctx.fillText('✉  BRINEWATER KITEPOST  ✉', 92, 98);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 63px Georgia, serif';
  ctx.fillText('Kitepost Over', 90, 162);
  ctx.fillText('Brinewater', 90, 226);
  ctx.fillStyle = '#9fd8e8';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('One seaplane. Three sorties. Every letter home by dusk.', 92, 262);

  let y = 306;
  for (const sortie of SORTIES) {
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(sortie.title, 92, y);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '15.5px Verdana, sans-serif';
    ctx.fillText(sortie.brief, 92, y + 24);
    y += 58;
  }

  ctx.fillStyle = '#9fd8e8';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('← → turn    ↑ ↓ climb / sink    W / S throttle', 92, y + 8);
  ctx.fillText('SHIFT boost    SPACE drop mail    drag mouse to steer', 92, y + 34);
  ctx.fillText('P pause    R restart    M mute    wheel = throttle', 92, y + 60);

  const pulse = 1 + Math.sin(time * 4) * 0.02;
  ctx.save();
  ctx.translate(354, 570);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.roundRect(-168, -30, 336, 60, 16); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 25px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  START THE MAIL RUN', 0, 9);
  ctx.restore();
  void state;
}

export function drawPause(ctx, W, H) {
  ctx.fillStyle = 'rgba(9,30,43,0.55)';
  ctx.fillRect(0, 0, W, H);
  overlayPanel(ctx, W / 2 - 260, H / 2 - 130, 520, 260);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Holding Pattern', W / 2, H / 2 - 34);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText('P or ENTER to keep flying · R to restart the route', W / 2, H / 2 + 22);
  ctx.fillText('← → turn · ↑ ↓ climb · W/S throttle · SPACE drop', W / 2, H / 2 + 58);
}

export function drawEnd(ctx, state, W, H, time) {
  const won = state.screen === 'victory';
  overlayPanel(ctx, W / 2 - 330, 66, 660, 520);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffcf56' : PALETTE.coral;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? 'All Mail Delivered!' : 'Route Lost', W / 2, 142);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'italic 19px Georgia, serif';
  ctx.textAlign = 'left';
  wrapText(ctx, state.endReason, W / 2 - 270, 182, 540, 25);
  ctx.textAlign = 'left';
  let y = 242;
  ctx.font = '18px Verdana, sans-serif';
  for (const [name, value] of state.breakdown) {
    ctx.fillStyle = '#9fd8e8';
    ctx.fillText(name, W / 2 - 250, y);
    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'right';
    ctx.fillText(String(value), W / 2 + 250, y);
    ctx.textAlign = 'left';
    y += 29;
  }
  ctx.strokeStyle = 'rgba(255,207,86,0.7)';
  ctx.beginPath(); ctx.moveTo(W / 2 - 250, y - 18); ctx.lineTo(W / 2 + 250, y - 18); ctx.stroke();
  ctx.fillStyle = '#ffcf56';
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, W / 2, y + 28);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(state.grade, W / 2, y + 64);
  const pulse = 1 + Math.sin(time * 4) * 0.02;
  ctx.save();
  ctx.translate(W / 2, 548);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.roundRect(-190, -27, 380, 54, 15); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('↻  FLY IT AGAIN  (R)', 0, 8);
  ctx.restore();
}
