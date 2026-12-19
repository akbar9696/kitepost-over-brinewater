// Glass cockpit and lit instrument panel: altitude and speed tapes,
// compass ribbon, mission card, minimap, round gauges, throttle quadrant,
// fuel and hull bars, warning lamps. Altitude, speed and heading are
// readable at a glance, three ways each.

import { PALETTE, clamp, formatClock, headingDegrees } from './config.js';
import { ISLANDS, RINGS, DROP_ZONES, STORM_GATES, RUNWAY } from './world.js';
import { SORTIES, objectiveLine } from './missions.js';

export function drawHud(ctx, state, W, H, time) {
  const plane = state.plane;
  drawCompassTape(ctx, plane, W);
  drawMissionCard(ctx, state);
  drawScoreCard(ctx, state, W);
  drawAltitudeTape(ctx, plane, H);
  drawSpeedTape(ctx, plane, W, H);
  drawMinimap(ctx, state, W);
  drawGuideArrow(ctx, state, W, H, time);
  drawMessage(ctx, state, W, H, time);
  drawInstrumentPanel(ctx, state, W, H, time);
}

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,32,44,0.72)';
  ctx.strokeStyle = 'rgba(255,207,86,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawCompassTape(ctx, plane, W) {
  const cx = W / 2;
  const hdg = headingDegrees(plane.heading);
  panel(ctx, cx - 210, 14, 420, 58, 12);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - 200, 18, 400, 34); ctx.clip();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const value = ((hdg + d) % 360 + 360) % 360;
    const x = cx + d * 3.1;
    const label = value === 0 ? 'N' : value === 90 ? 'E' : value === 180 ? 'S' : value === 270 ? 'W' : String(Math.round(value / 10)).padStart(2, '0');
    ctx.fillText(label, x, 42);
    ctx.fillRect(x - 1, 46, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(cx - 9, 56); ctx.lineTo(cx + 9, 56); ctx.lineTo(cx, 68); ctx.closePath(); ctx.fill();
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}°`, cx, 92);
}

function drawMissionCard(ctx, state) {
  const sortie = SORTIES[state.sortie];
  panel(ctx, 18, 16, 330, 118);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(sortie ? sortie.title : 'Route Complete', 36, 46);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '15px Verdana, sans-serif';
  wrapText(ctx, objectiveLine(state), 36, 72, 298, 20);
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '13px Verdana, sans-serif';
  if (sortie) ctx.fillText(sortie.hint, 36, 122);
}

function drawScoreCard(ctx, state, W) {
  panel(ctx, W - 238, 16, 220, 78);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 27px Verdana, sans-serif';
  ctx.fillText(state.score.toLocaleString('en-US'), W - 38, 52);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText(`SCORE   ${formatClock(state.elapsed)}   MAIL ${state.mailDelivered}`, W - 38, 78);
}

function tape(ctx, x, y, w, h, value, unit, label, step, dangerBelow = null) {
  panel(ctx, x, y, w, h, 12);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 3, y + 3, w - 6, h - 6); ctx.clip();
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let d = -3; d <= 3; d += 1) {
    const v = base + d * step;
    const yy = y + h / 2 - (v - value) * (h / (step * 7));
    ctx.fillStyle = dangerBelow !== null && v < dangerBelow ? PALETTE.danger : 'rgba(255,248,231,0.82)';
    ctx.fillText(String(Math.round(v)), x + w / 2, yy + 5);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 17, w - 12, 34, 8); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(value)}`, x + w / 2, y + h / 2 + 7);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText(`${label} ${unit}`, x + w / 2, y + h + 18);
}

function drawAltitudeTape(ctx, plane, H) {
  tape(ctx, 22, H * 0.3, 86, 218, plane.alt * 3.28, 'FT', 'ALT', 200);
  ctx.fillStyle = plane.verticalSpeed >= 0 ? '#2ed573' : PALETTE.coral;
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  const arrow = plane.verticalSpeed >= 0 ? '▲' : '▼';
  ctx.fillText(`${arrow} ${Math.abs(Math.round(plane.verticalSpeed * 197))} fpm`, 65, H * 0.3 + 252);
}

function drawSpeedTape(ctx, plane, W, H) {
  tape(ctx, W - 108, H * 0.3, 86, 218, plane.speed * 1.94, 'KT', 'SPD', 20, 62);
  ctx.fillStyle = plane.stalled ? PALETTE.danger : '#9fd8e8';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(plane.stalled ? 'STALL!' : `THR ${Math.round(plane.throttle * 100)}%`, W - 65, H * 0.3 + 252);
}

function drawMinimap(ctx, state, W) {
  const x = W - 338;
  const y = 108;
  const w = 176;
  const h = 196;
  panel(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(20,80,107,0.9)';
  ctx.beginPath(); ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 9); ctx.fill();
  const mapX = (wx) => x + w / 2 + wx * 0.03;
  const mapY = (wz) => y + h - 14 - (wz + 500) * 0.0215;
  ctx.fillStyle = PALETTE.sand;
  for (const island of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(mapX(island.x), mapY(island.z), Math.max(3, island.r * 0.03), Math.max(2, island.r * 0.019), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.fillRect(mapX(RUNWAY.x) - 3, mapY(RUNWAY.z) - 10, 6, 20);
  const target = currentTarget(state);
  if (target) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mapX(target.x), mapY(target.z), 8, 0, Math.PI * 2); ctx.stroke();
  }
  const plane = state.plane;
  ctx.save();
  ctx.translate(mapX(plane.x), mapY(plane.z));
  ctx.rotate(plane.heading);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BRINEWATER CHART', x + 16, y + 24);
}

export function currentTarget(state) {
  if (state.sortie === 0) return RINGS[state.ringsDone] || null;
  if (state.sortie === 1) return DROP_ZONES[state.dropsDone] || null;
  if (state.sortie === 2 && state.gatesDone < 2) return STORM_GATES[state.gatesDone];
  if (state.sortie === 2) return RUNWAY;
  return null;
}

function drawGuideArrow(ctx, state, W, H, time) {
  const target = currentTarget(state);
  if (!target) return;
  const plane = state.plane;
  const bearing = Math.atan2(target.x - plane.x, target.z - plane.z);
  let rel = bearing - plane.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const dist = Math.hypot(target.x - plane.x, target.z - plane.z);
  const cx = W / 2;
  const cy = H * 0.24 + Math.sin(time * 3) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rel);
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = 'rgba(18,36,46,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(13, 8); ctx.lineTo(0, 0); ctx.lineTo(-13, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(dist)} m`, cx, cy + 34);
}

function drawMessage(ctx, state, W, H, time) {
  if (!state.message || time > state.messageUntil) return;
  ctx.save();
  ctx.globalAlpha = clamp((state.messageUntil - time) / 0.5, 0, 1);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(18,36,46,0.85)';
  ctx.strokeText(state.message, W / 2, H * 0.34);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(state.message, W / 2, H * 0.34);
  ctx.restore();
}

function gauge(ctx, cx, cy, r, fraction, label, valueText, colour) {
  ctx.save();
  ctx.fillStyle = '#102b3a';
  ctx.strokeStyle = '#d8b36a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,231,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const angle = Math.PI * 0.75 + clamp(fraction, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * (r - 12), cy + Math.sin(angle) * (r - 12));
  ctx.stroke();
  ctx.fillStyle = '#ffcf56';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r - 12);
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText(valueText, cx, cy + 22);
  ctx.restore();
}

function bar(ctx, x, y, w, fraction, label, colour) {
  ctx.fillStyle = 'rgba(255,248,231,0.22)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * clamp(fraction, 0, 1)), 13, 6); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
}

function drawInstrumentPanel(ctx, state, W, H, time) {
  const plane = state.plane;
  const y = H - 118;
  const grad = ctx.createLinearGradient(0, y, 0, H);
  grad.addColorStop(0, 'rgba(38,54,64,0.94)');
  grad.addColorStop(1, 'rgba(12,26,34,0.97)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(W * 0.16, H);
  ctx.lineTo(W * 0.21, y + 16);
  ctx.quadraticCurveTo(W / 2, y - 14, W * 0.79, y + 16);
  ctx.lineTo(W * 0.84, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,86,0.65)';
  ctx.lineWidth = 2; ctx.stroke();

  gauge(ctx, W * 0.335, y + 58, 44, plane.speed / 110, 'AIRSPEED KT', String(Math.round(plane.speed * 1.94)), '#ffcf56');
  gauge(ctx, W * 0.5, y + 52, 50, (plane.alt * 3.28) / 2400, 'ALTIMETER FT', String(Math.round(plane.alt * 3.28)), '#2ec4b6');
  gauge(ctx, W * 0.665, y + 58, 44, headingDegrees(plane.heading) / 360, 'HEADING', `${String(headingDegrees(plane.heading)).padStart(3, '0')}°`, '#ff9f68');

  bar(ctx, W * 0.215, y + 52, 108, plane.fuel / 100, `FUEL ${Math.round(plane.fuel)}%`,
    plane.fuel < 22 ? PALETTE.danger : '#ffb84d');
  bar(ctx, W * 0.215, y + 92, 108, plane.hull / 100, `HULL ${Math.round(plane.hull)}%`,
    plane.hull < 35 ? PALETTE.danger : '#2ed573');

  // throttle quadrant
  const tx = W * 0.755;
  ctx.strokeStyle = 'rgba(255,248,231,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(tx, y + 96); ctx.lineTo(tx, y + 26); ctx.stroke();
  const knobY = y + 96 - plane.throttle * 66;
  ctx.fillStyle = plane.boost ? PALETTE.danger : PALETTE.coral;
  ctx.beginPath(); ctx.arc(tx, knobY, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', tx, y + 112);

  const lamps = [
    ['STALL', plane.stalled, PALETTE.danger],
    ['FUEL', plane.fuel < 22, '#ffb84d'],
    ['WIND', state.sortie === 2 && Math.abs(plane.windX) > 9, '#c77dff'],
  ];
  lamps.forEach(([label, lit, colour], i) => {
    const lx = W * 0.5 + (i - 1) * 76;
    const on = lit && Math.sin(time * 8) > -0.4;
    ctx.fillStyle = on ? colour : 'rgba(255,248,231,0.16)';
    ctx.beginPath(); ctx.roundRect(lx - 32, y + 96, 64, 17, 6); ctx.fill();
    ctx.fillStyle = on ? PALETTE.ink : 'rgba(255,248,231,0.55)';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, lx, y + 108);
  });
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
