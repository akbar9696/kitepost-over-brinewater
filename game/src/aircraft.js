// The Kitepost seaplane, drawn from a chase camera: high wing with struts,
// glass canopy, twin floats, mail sacks, a fluttering scarf, nav lights,
// propeller blur and wingtip vortices when she banks hard.

export function drawSeaplane(ctx, plane, cx, cy, time, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(time * 2.1) * 3);
  ctx.rotate(plane.roll * 0.82);
  ctx.scale(scale, scale * (1 - Math.abs(plane.pitch) * 0.12));

  if (Math.abs(plane.roll) > 0.28) drawVortices(ctx, plane, time);
  drawFloats(ctx);
  drawWing(ctx, plane, time);
  drawFuselage(ctx, plane, time);
  drawTail(ctx);
  drawCanopyAndPilot(ctx, time);
  drawPropeller(ctx, plane);
  drawNavLights(ctx, time);
  ctx.restore();
}

function drawVortices(ctx, plane, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,248,231,0.5)';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 14; i += 1) {
      const t = i / 14;
      const x = side * (238 + t * 46) + Math.sin(time * 9 + t * 7) * 5;
      const y = -38 + t * 92;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloats(ctx) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 74, 74);
    ctx.fillStyle = '#b8433a';
    ctx.beginPath();
    ctx.moveTo(-58, 0); ctx.lineTo(52, -6); ctx.quadraticCurveTo(78, 2, 58, 13);
    ctx.lineTo(-40, 15); ctx.quadraticCurveTo(-66, 9, -58, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,231,0.85)';
    ctx.fillRect(-52, -3, 104, 4);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, -2); ctx.lineTo(-14, -46);
    ctx.moveTo(30, -4); ctx.lineTo(12, -48);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWing(ctx, plane, time) {
  const flex = Math.sin(time * 3.2) * 2 + Math.abs(plane.roll) * 7;
  const grad = ctx.createLinearGradient(-250, 0, 250, 0);
  grad.addColorStop(0, '#d94f3d');
  grad.addColorStop(0.5, '#ff7a59');
  grad.addColorStop(1, '#d94f3d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-252, -34 - flex);
  ctx.quadraticCurveTo(-130, -52, 0, -50);
  ctx.quadraticCurveTo(130, -52, 252, -34 - flex);
  ctx.lineTo(238, -14 - flex);
  ctx.quadraticCurveTo(110, -28, 0, -27);
  ctx.quadraticCurveTo(-110, -28, -238, -14 - flex);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-252, -36 - flex, 44, 17);
  ctx.fillRect(208, -36 - flex, 44, 17);
  ctx.strokeStyle = 'rgba(90,40,30,0.55)';
  ctx.lineWidth = 2;
  for (const x of [-180, -110, -45, 45, 110, 180]) {
    ctx.beginPath(); ctx.moveTo(x, -48); ctx.lineTo(x + (x < 0 ? -8 : 8), -22); ctx.stroke();
  }
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 118, -34); ctx.lineTo(side * 34, 22);
    ctx.moveTo(side * 168, -32); ctx.lineTo(side * 40, 24);
    ctx.stroke();
  }
}

function drawFuselage(ctx, plane, time) {
  const body = ctx.createLinearGradient(0, -70, 0, 70);
  body.addColorStop(0, '#fff3d6');
  body.addColorStop(0.55, '#f6c177');
  body.addColorStop(1, '#d97b4f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(38, -78, 42, -30);
  ctx.quadraticCurveTo(46, 26, 30, 62);
  ctx.quadraticCurveTo(14, 84, 0, 86);
  ctx.quadraticCurveTo(-14, 84, -30, 62);
  ctx.quadraticCurveTo(-46, 26, -42, -30);
  ctx.quadraticCurveTo(-38, -78, 0, -96);
  ctx.fill();
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath();
  ctx.moveTo(-43, 6); ctx.quadraticCurveTo(0, 20, 43, 6);
  ctx.lineTo(40, 28); ctx.quadraticCurveTo(0, 42, -40, 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#264653';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('KP-07', 0, 58);
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillStyle = '#7a3b2e';
  ctx.fillText('KITEPOST', 0, 72);
  // mail sacks strapped behind the canopy
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 34, 34 + Math.sin(time * 5 + side) * 1.5);
    ctx.rotate(side * 0.18);
    ctx.fillStyle = '#a98467';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-13, -13); ctx.lineTo(13, -13); ctx.stroke();
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(-8, -4, 16, 11);
    ctx.restore();
  }
  if (plane.hull < 55) {
    ctx.fillStyle = 'rgba(60,60,60,0.35)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(16 + i * 7, -70 - i * 15 - ((time * 30 + i * 13) % 18), 7 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTail(ctx) {
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(-96, 66); ctx.quadraticCurveTo(0, 48, 96, 66);
  ctx.lineTo(88, 82); ctx.quadraticCurveTo(0, 68, -88, 82);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-96, 64, 26, 15);
  ctx.fillRect(70, 64, 26, 15);
  ctx.fillStyle = '#e76f51';
  ctx.beginPath();
  ctx.moveTo(-7, 84); ctx.lineTo(0, 26); ctx.lineTo(9, 84);
  ctx.quadraticCurveTo(0, 92, -7, 84);
  ctx.fill();
  ctx.fillStyle = '#264653';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✉', 0, 70);
}

function drawCanopyAndPilot(ctx, time) {
  const glass = ctx.createLinearGradient(-30, -80, 30, -20);
  glass.addColorStop(0, '#bfefff');
  glass.addColorStop(0.55, '#4a90a4');
  glass.addColorStop(1, '#1d4e6b');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -46, 29, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(0, -52, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath(); ctx.arc(0, -58, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-14, -60, 28, 6);
  ctx.strokeStyle = '#264653'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-6, -52, 5, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(6, -52, 5, 0, Math.PI * 2); ctx.stroke();
  // scarf streaming in the slipstream
  ctx.strokeStyle = '#ffcf56';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -40);
  for (let i = 1; i <= 5; i += 1) {
    ctx.lineTo(8 + i * 13, -40 + i * 9 + Math.sin(time * 11 + i * 1.7) * 6);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-18, -72); ctx.quadraticCurveTo(-24, -48, -15, -28); ctx.stroke();
}

function drawPropeller(ctx, plane) {
  ctx.save();
  ctx.translate(0, -94);
  ctx.fillStyle = 'rgba(38,70,83,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(38,70,83,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 17, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(Math.sin(plane.propAngle) * 0.12);
  ctx.fillStyle = 'rgba(70,45,35,0.75)';
  ctx.beginPath(); ctx.ellipse(-52, 0, 38, 6, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(52, 0, 38, 6, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#264653';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffcf56';
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawNavLights(ctx, time) {
  const blink = Math.sin(time * 6) > 0.25;
  ctx.fillStyle = blink ? '#ff4757' : '#7a2430';
  ctx.beginPath(); ctx.arc(-250, -26, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = blink ? '#2ed573' : '#1d6b40';
  ctx.beginPath(); ctx.arc(250, -26, 6, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0, 88, 4, 0, Math.PI * 2); ctx.fill();
  }
}
