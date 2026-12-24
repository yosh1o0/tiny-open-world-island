// Canvas rendering for Bramblewick: sea, island, landmarks, people, HUD, maps.
import { WORLD, LAKE, LANDMARKS, ROADS, NEIGHBOURS, BEACONS, landmark } from './world.js';

const TAU = Math.PI * 2;
export const VIEW = { w: 1280, h: 800 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}
function label(ctx, text, x, y, size = 21, color = '#fff8e7') {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(23,48,38,.55)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

// Day curve: 0 dawn, .5 noon, 1 dusk. Returns tint + sun height.
export function daylight(t) {
  const sun = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  return { sun, dusk: Math.max(0, 1 - sun * 2.2) };
}

function drawSea(ctx, cam, time, day) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, day.dusk > 0.4 ? '#2c5f7c' : '#3f9db8');
  g.addColorStop(1, day.dusk > 0.4 ? '#1d4258' : '#2b7d9c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const wx = ((i * 397) % 3400) - 100, wy = ((i * 613) % 2400) - 100;
    const x = wx - cam.x + Math.sin(time * 0.7 + i) * 14, y = wy - cam.y;
    if (x < -80 || y < -20 || x > VIEW.w + 80 || y > VIEW.h + 20) continue;
    ctx.beginPath(); ctx.arc(x, y, 22 + (i % 3) * 9, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke();
  }
}

function drawIsland(ctx, cam) {
  const x = WORLD.cx - cam.x, y = WORLD.cy - cam.y;
  ellipse(ctx, x, y + 26, WORLD.rx + 46, WORLD.ry + 40);
  ctx.fillStyle = 'rgba(20,70,80,.35)'; ctx.fill();
  ellipse(ctx, x, y, WORLD.rx + 34, WORLD.ry + 30); ctx.fillStyle = '#eed9a4'; ctx.fill(); // beach
  ellipse(ctx, x, y, WORLD.rx, WORLD.ry);
  const g = ctx.createRadialGradient(x - 400, y - 300, 200, x, y, 1600);
  g.addColorStop(0, '#8fce6e'); g.addColorStop(0.6, '#6fb457'); g.addColorStop(1, '#57954c');
  ctx.fillStyle = g; ctx.fill();
  // meadow patches
  ctx.fillStyle = 'rgba(255,244,170,.16)';
  for (const [px, py, r] of [[1000, 900, 300], [2100, 1500, 360], [900, 1700, 280], [2400, 900, 300]]) {
    ellipse(ctx, px - cam.x, py - cam.y, r, r * 0.55); ctx.fill();
  }
  // Mirror Lake with a moving sparkle
  ellipse(ctx, LAKE.x - cam.x, LAKE.y - cam.y, LAKE.rx + 16, LAKE.ry + 12);
  ctx.fillStyle = '#e8d9a8'; ctx.fill();
  ellipse(ctx, LAKE.x - cam.x, LAKE.y - cam.y, LAKE.rx, LAKE.ry);
  const lg = ctx.createLinearGradient(0, LAKE.y - LAKE.ry - cam.y, 0, LAKE.y + LAKE.ry - cam.y);
  lg.addColorStop(0, '#8fd8e8'); lg.addColorStop(1, '#4aa8c4');
  ctx.fillStyle = lg; ctx.fill();
}

function drawRoads(ctx, cam) {
  ctx.lineCap = 'round';
  for (const pass of [[34, '#d9bd85'], [24, '#e9d3a0']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    for (const [a, b] of ROADS) {
      const A = landmark(a), B = landmark(b);
      const mx = (A.x + B.x) / 2 + (B.y - A.y) * 0.12, my = (A.y + B.y) / 2 - (B.x - A.x) * 0.12;
      ctx.beginPath();
      ctx.moveTo(A.x - cam.x, A.y - cam.y);
      ctx.quadraticCurveTo(mx - cam.x, my - cam.y, B.x - cam.x, B.y - cam.y);
      ctx.stroke();
    }
  }
}

function drawHouse(ctx, h, cam) {
  const x = h.x - cam.x, y = h.y - cam.y, w = h.w, d = w * 0.72;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ellipse(ctx, x + 6, y + d * 0.62, w * 0.62, 16); ctx.fill();
  ctx.fillStyle = '#f3e5c8'; ctx.fillRect(x - w / 2, y - d * 0.2, w, d * 0.75);
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - w * 0.32, y + 2, 16, 18); ctx.fillRect(x + w * 0.16, y + 2, 16, 18);
  ctx.fillStyle = '#7a4a2b'; ctx.fillRect(x - 9, y + d * 0.18, 18, d * 0.37);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - d * 0.18); ctx.lineTo(x, y - d * 0.95); ctx.lineTo(x + w * 0.62, y - d * 0.18);
  ctx.closePath(); ctx.fillStyle = h.roof; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 3; ctx.stroke();
}

function drawTree(ctx, t, cam, time) {
  const x = t.x - cam.x, y = t.y - cam.y;
  if (x < -90 || y < -120 || x > VIEW.w + 90 || y > VIEW.h + 90) return;
  const sway = Math.sin(time * 1.1 + t.x * 0.01) * 2;
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ellipse(ctx, x + 8, y + 6, 26 * t.s, 9 * t.s); ctx.fill();
  ctx.fillStyle = '#6e4a2f'; ctx.fillRect(x - 4 * t.s, y - 22 * t.s, 8 * t.s, 26 * t.s);
  if (t.pine) {
    ctx.fillStyle = t.hue > 0.5 ? '#2f6b45' : '#357a4e';
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, top = y - (86 - i * 24) * t.s;
      ctx.beginPath();
      ctx.moveTo(x + sway - w / 2, top + 34 * t.s); ctx.lineTo(x + sway, top); ctx.lineTo(x + sway + w / 2, top + 34 * t.s);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const greens = ['#4d9a52', '#5cab5e', '#3f8a4c'];
    for (const [dx, dy, r] of [[0, -52, 34], [-24, -34, 24], [24, -34, 24]]) {
      ctx.fillStyle = greens[Math.floor(t.hue * 3) % 3];
      ctx.beginPath(); ctx.arc(x + dx * t.s + sway, y + dy * t.s, r * t.s, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(x - 12 * t.s + sway, y - 64 * t.s, 13 * t.s, 0, TAU); ctx.fill();
  }
}

function drawLandmark(ctx, l, cam, time, state) {
  const x = l.x - cam.x, y = l.y - cam.y;
  if (x < -260 || y < -320 || x > VIEW.w + 260 || y > VIEW.h + 260) return;
  ctx.save(); ctx.translate(x, y);
  if (l.id === 'village') {
    ctx.fillStyle = '#cfc4ae'; ellipse(ctx, 0, 26, 120, 44); ctx.fill();
    ctx.fillStyle = '#9db8c4'; ellipse(ctx, 0, 18, 62, 26); ctx.fill();
    ctx.fillStyle = '#7fd1de'; ellipse(ctx, 0, 14, 54, 21); ctx.fill();
    ctx.fillStyle = '#b8a888'; ctx.fillRect(-7, -44, 14, 58);
    ctx.strokeStyle = 'rgba(190,240,255,.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -46);
      ctx.quadraticCurveTo(i * 22, -78 - Math.sin(time * 3 + i) * 5, i * 34, 8);
      ctx.stroke();
    }
    if (state.quest === 0 && !state.hasParcel) drawParcel(ctx, 74, 34, time);
  } else if (l.id === 'lighthouse') {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ellipse(ctx, 10, 66, 58, 15); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f4efe4' : '#d94f3d';
      const w = 58 - i * 6;
      ctx.fillRect(-w / 2, 62 - (i + 1) * 44, w, 44);
    }
    ctx.fillStyle = '#31435c'; ctx.fillRect(-24, -182, 48, 34);
    ctx.fillStyle = '#ffe27a'; ctx.fillRect(-15, -176, 30, 22);
    ctx.beginPath(); ctx.moveTo(-32, -182); ctx.lineTo(0, -216); ctx.lineTo(32, -182); ctx.closePath();
    ctx.fillStyle = '#31435c'; ctx.fill();
    const beam = 0.25 + state.day.dusk * 0.55;
    const a = time * 0.5;
    const grad = ctx.createLinearGradient(0, -165, Math.cos(a) * 430, -165 + Math.sin(a) * 130);
    grad.addColorStop(0, `rgba(255,226,122,${beam})`); grad.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(0, -165);
    ctx.lineTo(Math.cos(a - 0.09) * 440, -165 + Math.sin(a - 0.09) * 140);
    ctx.lineTo(Math.cos(a + 0.09) * 440, -165 + Math.sin(a + 0.09) * 140);
    ctx.closePath(); ctx.fill();
  } else if (l.id === 'windmill') {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ellipse(ctx, 8, 76, 62, 15); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-44, 74); ctx.lineTo(-26, -96); ctx.lineTo(26, -96); ctx.lineTo(44, 74); ctx.closePath();
    ctx.fillStyle = '#f0e2c4'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-34, -92); ctx.lineTo(0, -132); ctx.lineTo(34, -92); ctx.closePath();
    ctx.fillStyle = '#b5533c'; ctx.fill();
    ctx.fillStyle = '#7a4a2b'; ctx.fillRect(-11, 30, 22, 44);
    ctx.save(); ctx.translate(0, -104); ctx.rotate(time * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff6dd'; ctx.fillRect(-7, -118, 26, 112);
      ctx.strokeStyle = '#a87f4f'; ctx.lineWidth = 3; ctx.strokeRect(-7, -118, 26, 112);
    }
    ctx.restore();
    ctx.fillStyle = '#6e4a2f'; ctx.beginPath(); ctx.arc(0, -104, 10, 0, TAU); ctx.fill();
    // sunpetal ring
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 105, 70 + Math.sin(a) * 34, 7, 0, TAU); ctx.fill();
    }
  } else if (l.id === 'peak') {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ellipse(ctx, 16, 92, 190, 30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-200, 92); ctx.lineTo(-40, -190); ctx.lineTo(70, -60); ctx.lineTo(200, 92); ctx.closePath();
    ctx.fillStyle = '#7d718c'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, -190); ctx.lineTo(70, -60); ctx.lineTo(200, 92); ctx.lineTo(30, 92); ctx.closePath();
    ctx.fillStyle = '#675a78'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, -190); ctx.lineTo(-82, -118); ctx.lineTo(-48, -128); ctx.lineTo(-22, -104); ctx.lineTo(6, -126); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,120,60,.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-36, -150); ctx.quadraticCurveTo(-10, -70, 26, 20); ctx.stroke();
  } else if (l.id === 'ruins') {
    ctx.fillStyle = '#cbbfa5'; ellipse(ctx, 0, 44, 150, 48); ctx.fill();
    for (const [px, h, tilt] of [[-105, 120, -0.05], [-52, 168, 0.03], [8, 196, 0], [66, 150, 0.06], [112, 96, 0.1]]) {
      ctx.save(); ctx.translate(px, 40); ctx.rotate(tilt);
      ctx.fillStyle = '#ddd2ba'; ctx.fillRect(-17, -h, 34, h);
      ctx.fillStyle = '#c4b493'; ctx.fillRect(-22, -h - 12, 44, 14); ctx.fillRect(-22, -6, 44, 12);
      ctx.strokeStyle = 'rgba(120,100,70,.5)'; ctx.lineWidth = 2;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-17, -h + i * h / 5); ctx.lineTo(17, -h + i * h / 5); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = '#8e7cc3';
    ctx.save(); ctx.translate(8, -196); ctx.rotate(time * 0.8);
    star(ctx, 0, 0, 5, 26, 11); ctx.fill(); ctx.restore();
  } else if (l.id === 'harbor') {
    ctx.fillStyle = '#a97c50'; ctx.fillRect(-150, 30, 300, 26);
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
    for (let i = -7; i <= 7; i++) { ctx.beginPath(); ctx.moveTo(i * 20, 30); ctx.lineTo(i * 20, 56); ctx.stroke(); }
    for (const [bx, c] of [[-96, '#d94f3d'], [66, '#3e6b8e']]) {
      const bob = Math.sin(time * 1.6 + bx) * 4;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(bx - 52, 86 + bob); ctx.lineTo(bx + 52, 86 + bob); ctx.lineTo(bx + 34, 116 + bob); ctx.lineTo(bx - 34, 116 + bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(bx, 86 + bob); ctx.lineTo(bx, 6 + bob); ctx.stroke();
      ctx.fillStyle = '#fff6dd';
      ctx.beginPath(); ctx.moveTo(bx + 4, 12 + bob); ctx.lineTo(bx + 44, 78 + bob); ctx.lineTo(bx + 4, 78 + bob); ctx.closePath(); ctx.fill();
    }
  } else if (l.id === 'forest') {
    label(ctx, '', 0, 0, 1); // trees from scenery carry the forest
  } else if (l.id === 'lake') {
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const sx = -180 + i * 90 + Math.sin(time + i * 2) * 16;
      ctx.beginPath(); ctx.arc(sx, -40 + (i % 3) * 46, 26, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
    }
    ctx.fillStyle = '#5cab5e';
    for (const [lx, ly] of [[-120, 60], [90, 84], [170, -10]]) {
      ellipse(ctx, lx, ly, 26, 12); ctx.fill();
      ctx.fillStyle = '#f28bb4'; ctx.beginPath(); ctx.arc(lx, ly - 6, 7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5cab5e';
    }
  }
  ctx.restore();
}

// Landmark names are drawn last (see drawWorld) so trees and neighbours
// never cover them.
function drawLandmarkLabels(ctx, cam) {
  for (const l of LANDMARKS) {
    const x = l.x - cam.x, y = l.y - cam.y;
    if (x < -260 || y < -320 || x > VIEW.w + 260 || y > VIEW.h + 260) continue;
    const ly = l.id === 'lighthouse' ? y - 176 : l.id === 'peak' ? y - 222 : l.id === 'windmill' ? y - 150 : y - 96;
    const lx = l.id === 'lighthouse' ? x + 196 : x;
    label(ctx, `${l.icon} ${l.name}`, lx, ly, 22);
  }
}

export function star(ctx, x, y, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer, a = (i / (points * 2)) * TAU - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function drawParcel(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 4;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ellipse(ctx, 0, 20 - bob, 24, 7); ctx.fill();
  ctx.fillStyle = '#c98d4e'; ctx.fillRect(-22, -18, 44, 36);
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
  ctx.fillStyle = '#fff6dd'; ctx.fillRect(4, -14, 15, 11);
  ctx.restore();
}

function drawPerson(ctx, x, y, opts) {
  const { coat, hair, facing = 1, walk = 0, scale = 1, parcel = false } = opts;
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ellipse(ctx, 0, 4, 20, 7); ctx.fill();
  const step = Math.sin(walk) * 9;
  ctx.strokeStyle = '#3c3c50'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(step, 0); ctx.moveTo(0, -22); ctx.lineTo(-step, 0); ctx.stroke();
  ctx.fillStyle = coat; rr(ctx, -14, -56, 28, 38, 11); ctx.fill();
  ctx.strokeStyle = coat; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-12, -48); ctx.lineTo(-19, -28 + step * 0.6);
  ctx.moveTo(12, -48); ctx.lineTo(19, -28 - step * 0.6); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -70, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(0, -76, 15.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-15.5, -76, 6, 20);
  ctx.fillStyle = '#2e2e2e'; ctx.beginPath(); ctx.arc(6, -69, 2.2, 0, TAU); ctx.fill();
  if (parcel) drawParcel(ctx, 24, -38, 0);
  ctx.restore();
}

function drawScooter(ctx, x, y, angle, rider) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ellipse(ctx, 0, 14, 46, 12); ctx.fill();
  ctx.fillStyle = '#2e2e2e';
  ctx.beginPath(); ctx.arc(-34, 8, 13, 0, TAU); ctx.arc(36, 8, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#cfd6da';
  ctx.beginPath(); ctx.arc(-34, 8, 5, 0, TAU); ctx.arc(36, 8, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  rr(ctx, -40, -14, 62, 20, 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, 4); ctx.quadraticCurveTo(38, -22, 44, -34); ctx.lineTo(52, -30);
  ctx.quadraticCurveTo(42, -6, 34, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5b3a29'; rr(ctx, -34, -22, 34, 11, 6); ctx.fill();
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(46, -34); ctx.lineTo(38, -48); ctx.moveTo(28, -48); ctx.lineTo(50, -48); ctx.stroke();
  ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(50, -26, 7, 0, TAU); ctx.fill();
  ctx.restore();
  if (rider) drawPerson(ctx, x - Math.cos(angle) * 6, y - 26, rider);
}

function drawRoute(ctx, state, cam) {
  const t = state.target;
  if (!t) return;
  const x1 = state.player.x - cam.x, y1 = state.player.y - cam.y;
  const x2 = t.x - cam.x, y2 = t.y - cam.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,226,122,.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.setLineDash([2, 18]); ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 60, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  const bob = Math.sin(state.time * 4) * 7;
  ctx.fillStyle = '#ffd84d';
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x2, y2 - 74 + bob); ctx.lineTo(x2 + 17, y2 - 104 + bob);
  ctx.lineTo(x2, y2 - 134 + bob); ctx.lineTo(x2 - 17, y2 - 104 + bob);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5a28'; ctx.beginPath(); ctx.arc(x2, y2 - 104 + bob, 5, 0, TAU); ctx.fill();
  // Off-screen target: clamp a labelled arrow to the screen edge so the
  // player can navigate by eye instead of opening the map every few steps.
  const margin = 54;
  if (x2 < margin || x2 > VIEW.w - margin || y2 < margin || y2 > VIEW.h - margin) {
    const ex = Math.max(margin, Math.min(VIEW.w - margin, x2));
    const ey = Math.max(margin, Math.min(VIEW.h - margin, y2));
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const dist = Math.round(Math.hypot(t.x - state.player.x, t.y - state.player.y) / 10);
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(-10, -15); ctx.lineTo(-4, 0); ctx.lineTo(-10, 15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.rotate(-ang);
    ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    const labelText = `${t.name} · ${dist} m`;
    const w = ctx.measureText(labelText).width + 22;
    panel(ctx, -w / 2, 20, w, 30);
    ctx.fillStyle = '#ffeeb0';
    ctx.fillText(labelText, 0, 41);
  }
  ctx.restore();
}

export function drawWorld(ctx, state) {
  const { cam, time, scenery } = state;
  drawSea(ctx, cam, time, state.day);
  drawIsland(ctx, cam);
  drawRoads(ctx, cam);
  // ground detail
  for (const f of scenery.flowers) {
    const x = f.x - cam.x, y = f.y - cam.y;
    if (x < -10 || y < -10 || x > VIEW.w + 10 || y > VIEW.h + 10) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(x, y, f.s, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,110,52,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const t of scenery.tufts) {
    const x = t.x - cam.x, y = t.y - cam.y;
    if (x < -10 || y < -10 || x > VIEW.w + 10 || y > VIEW.h + 10) continue;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y - t.s);
    ctx.moveTo(x + 3, y); ctx.lineTo(x + 6, y - t.s * 0.8);
    ctx.stroke();
  }
  for (const r of scenery.rocks) {
    const x = r.x - cam.x, y = r.y - cam.y;
    if (x < -40 || y < -40 || x > VIEW.w + 40 || y > VIEW.h + 40) continue;
    ctx.fillStyle = '#9a948a'; ellipse(ctx, x, y, r.s, r.s * 0.62); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ellipse(ctx, x - r.s * 0.3, y - r.s * 0.25, r.s * 0.45, r.s * 0.28); ctx.fill();
  }
  for (const h of scenery.houses) drawHouse(ctx, h, cam);
  for (const l of LANDMARKS) drawLandmark(ctx, l, cam, time, state);
  // beacons
  for (const b of BEACONS) {
    const x = b.x - cam.x, y = b.y - cam.y, lit = state.lit.has(b.id);
    ctx.fillStyle = '#6e5a44'; ctx.fillRect(x - 6, y - 52, 12, 52);
    ctx.fillStyle = '#4a3b2c'; rr(ctx, x - 20, y - 72, 40, 22, 6); ctx.fill();
    if (lit) {
      const flick = 1 + Math.sin(time * 11 + x) * 0.16;
      const g = ctx.createRadialGradient(x, y - 84, 4, x, y - 84, 95);
      g.addColorStop(0, 'rgba(255,190,80,.85)'); g.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 84, 95, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff9d3c';
      ctx.beginPath(); ctx.moveTo(x - 15, y - 68);
      ctx.quadraticCurveTo(x, y - 118 * flick, x + 15, y - 68); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath(); ctx.moveTo(x - 8, y - 68);
      ctx.quadraticCurveTo(x, y - 96 * flick, x + 8, y - 68); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#8a7a66'; ctx.beginPath(); ctx.arc(x, y - 66, 11, 0, TAU); ctx.fill();
    }
    label(ctx, lit ? '🔥 ' + b.name : b.name, x, y - 128, 17);
  }
  // fallen stars
  for (const s of state.stars) {
    if (s.taken) continue;
    const x = s.x - cam.x, y = s.y - cam.y + Math.sin(time * 2.6 + s.x) * 6;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 44);
    g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,220,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 44, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2.5;
    star(ctx, x, y, 5, 19, 8); ctx.fill(); ctx.stroke();
  }
  // lamps glow toward dusk
  for (const lamp of scenery.lamps) {
    const x = lamp.x - cam.x, y = lamp.y - cam.y;
    if (x < -60 || y < -80 || x > VIEW.w + 60 || y > VIEW.h + 60) continue;
    ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40); ctx.stroke();
    if (state.day.dusk > 0.15) {
      const g = ctx.createRadialGradient(x, y - 46, 2, x, y - 46, 52);
      g.addColorStop(0, `rgba(255,220,140,${0.75 * state.day.dusk})`); g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 46, 52, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, y - 46, 7, 0, TAU); ctx.fill();
  }
  const sortedTrees = [...scenery.trees].sort((a, b) => a.y - b.y);
  for (const t of sortedTrees) if (t.y < state.player.y + 30) drawTree(ctx, t, cam, time);
  drawRoute(ctx, state, cam);
  // neighbours + dialogue bubbles
  for (const n of NEIGHBOURS) {
    const x = n.x - cam.x, y = n.y - cam.y;
    if (x < -220 || y < -220 || x > VIEW.w + 220 || y > VIEW.h + 120) continue;
    const near = Math.hypot(n.x - state.player.x, n.y - state.player.y) < 190;
    drawPerson(ctx, x, y, { coat: n.coat, hair: n.hair, facing: state.player.x >= n.x ? 1 : -1, walk: 0 });
    label(ctx, n.name, x, y - 98, 16, '#ffffff');
    if (near) {
      const line = n.lines[state.quest >= 2 ? 1 : 0];
      ctx.font = '600 17px system-ui, sans-serif';
      const w = Math.min(430, ctx.measureText(line).width + 34);
      const bx = Math.max(w / 2 + 12, Math.min(VIEW.w - w / 2 - 12, x));
      const by = Math.max(150, y - 168);
      ctx.fillStyle = 'rgba(255,250,235,.96)';
      rr(ctx, bx - w / 2, by, w, 52, 14); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 10, by + 50); ctx.lineTo(x + 12, by + 50); ctx.lineTo(x, y - 100); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#31435c'; ctx.textAlign = 'center';
      wrapText(ctx, line, bx, by + 22, w - 26, 20);
    }
  }
  // scooter + player
  const p = state.player;
  if (!state.riding) drawScooter(ctx, state.scooter.x - cam.x, state.scooter.y - cam.y, state.scooter.angle, null);
  // dust / sparkle particles
  for (const pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.riding) {
    drawScooter(ctx, p.x - cam.x, p.y - cam.y, state.scooter.angle, {
      coat: '#2e8b8b', hair: '#3a2a1e', facing: Math.cos(state.scooter.angle) >= 0 ? 1 : -1,
      walk: 0, parcel: state.hasParcel,
    });
    label(ctx, 'Wren on the scooter', p.x - cam.x, p.y - cam.y - 122, 18);
  } else {
    drawPerson(ctx, p.x - cam.x, p.y - cam.y, {
      coat: '#2e8b8b', hair: '#3a2a1e', facing: p.facing, walk: p.walk, parcel: state.hasParcel,
    });
    label(ctx, 'Wren, courier', p.x - cam.x, p.y - cam.y - 100, 18);
  }
  for (const t of sortedTrees) if (t.y >= state.player.y + 30) drawTree(ctx, t, cam, time);
  drawLandmarkLabels(ctx, cam);
  // drifting cloud shadows + dusk wash + fireflies
  ctx.fillStyle = 'rgba(30,60,70,.10)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 760 + time * 26) % 3800) - 300 - cam.x * 0.92;
    const cy = ((i * 470) % 2300) - 150 - cam.y * 0.92;
    ellipse(ctx, cx, cy, 230, 66); ctx.fill();
    ellipse(ctx, cx + 130, cy + 22, 160, 48); ctx.fill();
  }
  if (state.day.dusk > 0.03) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, `rgba(255,130,70,${0.30 * state.day.dusk})`);
    g.addColorStop(1, `rgba(40,40,110,${0.36 * state.day.dusk})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#ffeeb0';
    for (let i = 0; i < 34; i++) {
      const fx = ((i * 331 + Math.sin(time * 0.9 + i * 3) * 60) % VIEW.w + VIEW.w) % VIEW.w;
      const fy = ((i * 197 + Math.cos(time * 0.7 + i) * 40) % VIEW.h + VIEW.h) % VIEW.h;
      ctx.globalAlpha = state.day.dusk * (0.35 + 0.65 * Math.abs(Math.sin(time * 2 + i)));
      ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), x, yy); line = ''; yy += lh;
    }
    line += w + ' ';
  }
  ctx.fillText(line.trim(), x, yy);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(18,42,52,.82)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,.35)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawHud(ctx, state) {
  const q = state.questInfo;
  panel(ctx, 18, 16, 392, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd84d'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`✦ TASK ${Math.min(state.quest + 1, 6)} / 6`, 38, 46);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(q.title, 38, 78);
  ctx.fillStyle = '#cfe8dd'; ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText(q.hint, 38, 104);
  if (state.target) {
    const d = Math.round(Math.hypot(state.target.x - state.player.x, state.target.y - state.player.y) / 10);
    ctx.fillStyle = '#ffd84d'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`◆ ${d} m`, 330, 46);
  }
  // counters + sun dial
  panel(ctx, 18, VIEW.h - 64, 430, 48);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(`🔥 beacons ${state.lit.size}/3    ★ stars ${state.starsTaken}/5    ${state.hasParcel ? '◆ parcel aboard' : state.riding ? '◆ riding the scooter' : '◆ on foot'}`, 38, VIEW.h - 33);
  const sunA = Math.PI * (1 - state.dayT);
  ctx.strokeStyle = 'rgba(255,240,200,.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(908, 58, 34, Math.PI, TAU); ctx.stroke();
  ctx.fillStyle = '#ffd84d';
  ctx.beginPath(); ctx.arc(908 + Math.cos(sunA) * 34, 58 - Math.sin(sunA) * 34, 10, 0, TAU); ctx.fill();
  label(ctx, state.dayT < 0.35 ? 'morning' : state.dayT < 0.7 ? 'afternoon' : 'golden dusk', 908, 84, 15);
  // compass strip
  panel(ctx, 452, 16, 376, 40);
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  const dirs = [['W', -Math.PI], ['NW', -2.36], ['N', -Math.PI / 2], ['NE', -0.79], ['E', 0], ['SE', 0.79], ['S', Math.PI / 2], ['SW', 2.36]];
  const heading = state.riding ? state.scooter.angle : Math.atan2(state.player.vy, state.player.vx || 1);
  for (const [name, a] of dirs) {
    let rel = a - heading;
    while (rel > Math.PI) rel -= TAU;
    while (rel < -Math.PI) rel += TAU;
    if (Math.abs(rel) > 1.15) continue;
    ctx.fillStyle = name.length === 1 ? '#ffd84d' : '#cfe8dd';
    ctx.fillText(name, 640 + rel * 150, 42);
  }
  if (state.target) {
    let rel = Math.atan2(state.target.y - state.player.y, state.target.x - state.player.x) - heading;
    while (rel > Math.PI) rel -= TAU;
    while (rel < -Math.PI) rel += TAU;
    ctx.fillStyle = '#ffd84d';
    const cx = 640 + Math.max(-170, Math.min(170, rel * 150));
    ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx + 8, 32); ctx.lineTo(cx, 44); ctx.lineTo(cx - 8, 32); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = '600 16px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('WASD walk · Shift run · E scooter · M map · click to walk', VIEW.w - 22, VIEW.h - 22);
  if (state.toast && state.time < state.toast.until) {
    ctx.font = '800 27px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(state.toast.text).width + 56;
    panel(ctx, (VIEW.w - w) / 2, 128, w, 54);
    ctx.fillStyle = '#ffeeb0';
    ctx.fillText(state.toast.text, VIEW.w / 2, 164);
  }
  if (state.quest >= 5) {
    ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    panel(ctx, 340, 196, 600, 64);
    ctx.fillStyle = '#ffeeb0';
    ctx.fillText('🎉 Bramblewick glows — quest complete!', VIEW.w / 2, 238);
  }
  drawMinimap(ctx, state);
}

function mapXY(x, y, box) {
  return [box.x + (x / WORLD.w) * box.w, box.y + (y / WORLD.h) * box.h];
}

function drawMinimap(ctx, state) {
  const box = { x: VIEW.w - 292, y: 16, w: 274, h: 196 };
  panel(ctx, box.x - 8, box.y - 8, box.w + 16, box.h + 40);
  ctx.fillStyle = '#2b7d9c'; rr(ctx, box.x, box.y, box.w, box.h, 10); ctx.fill();
  ctx.save(); rr(ctx, box.x, box.y, box.w, box.h, 10); ctx.clip();
  const [icx, icy] = mapXY(WORLD.cx, WORLD.cy, box);
  ellipse(ctx, icx, icy, WORLD.rx / WORLD.w * box.w, WORLD.ry / WORLD.h * box.h);
  ctx.fillStyle = '#79bd63'; ctx.fill();
  const [lx, ly] = mapXY(LAKE.x, LAKE.y, box);
  ellipse(ctx, lx, ly, LAKE.rx / WORLD.w * box.w, LAKE.ry / WORLD.h * box.h);
  ctx.fillStyle = '#57b8c9'; ctx.fill();
  ctx.strokeStyle = '#e9d3a0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const A = landmark(a), B = landmark(b);
    const [ax, ay] = mapXY(A.x, A.y, box), [bx, by] = mapXY(B.x, B.y, box);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  if (state.target) {
    const [px, py] = mapXY(state.player.x, state.player.y, box);
    const [tx, ty] = mapXY(state.target.x, state.target.y, box);
    ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3.4; ctx.setLineDash([1, 7]);
    ctx.lineDashOffset = -state.time * 22;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 8 + Math.sin(state.time * 5) * 3;
    ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tx, ty, pulse, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffd84d';
    ctx.beginPath(); ctx.moveTo(tx, ty - 9); ctx.lineTo(tx + 7, ty); ctx.lineTo(tx, ty + 9); ctx.lineTo(tx - 7, ty); ctx.closePath(); ctx.fill();
  }
  for (const l of LANDMARKS) {
    const [x, y] = mapXY(l.x, l.y, box);
    ctx.fillStyle = l.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); ctx.stroke();
  }
  const [px, py] = mapXY(state.player.x, state.player.y, box);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#173a4a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d94f3d'; ctx.beginPath(); ctx.arc(px, py, 3.4, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffeeb0'; ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('◆ BRAMBLEWICK — press M', box.x, box.y + box.h + 24);
}

export function drawFullMap(ctx, state) {
  ctx.fillStyle = 'rgba(14,34,44,.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const box = { x: 150, y: 74, w: 980, h: 630 };
  ctx.fillStyle = '#f3e5c0'; rr(ctx, box.x - 26, box.y - 44, box.w + 52, box.h + 92, 22); ctx.fill();
  ctx.strokeStyle = '#a87f4f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#2b7d9c'; rr(ctx, box.x, box.y, box.w, box.h, 14); ctx.fill();
  ctx.save(); rr(ctx, box.x, box.y, box.w, box.h, 14); ctx.clip();
  const [icx, icy] = mapXY(WORLD.cx, WORLD.cy, box);
  ellipse(ctx, icx, icy, WORLD.rx / WORLD.w * box.w + 12, WORLD.ry / WORLD.h * box.h + 9);
  ctx.fillStyle = '#eed9a4'; ctx.fill();
  ellipse(ctx, icx, icy, WORLD.rx / WORLD.w * box.w, WORLD.ry / WORLD.h * box.h);
  ctx.fillStyle = '#79bd63'; ctx.fill();
  const [lx, ly] = mapXY(LAKE.x, LAKE.y, box);
  ellipse(ctx, lx, ly, LAKE.rx / WORLD.w * box.w, LAKE.ry / WORLD.h * box.h);
  ctx.fillStyle = '#57b8c9'; ctx.fill();
  ctx.strokeStyle = '#e9d3a0'; ctx.lineCap = 'round';
  for (const pass of [[11, '#d9bd85'], [7, '#f0dcab']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    for (const [a, b] of ROADS) {
      const A = landmark(a), B = landmark(b);
      const [ax, ay] = mapXY(A.x, A.y, box), [bx, by] = mapXY(B.x, B.y, box);
      ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2 + (by - ay) * 0.12, (ay + by) / 2 - (bx - ax) * 0.12, bx, by);
      ctx.stroke();
    }
  }
  if (state.target) {
    const [px, py] = mapXY(state.player.x, state.player.y, box);
    const [tx, ty] = mapXY(state.target.x, state.target.y, box);
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 5; ctx.setLineDash([2, 13]);
    ctx.lineDashOffset = -state.time * 34;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - 42, tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const b of BEACONS) {
    const [x, y] = mapXY(b.x, b.y, box);
    ctx.font = '24px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.lit.has(b.id) ? '🔥' : '◆', x, y + 8);
  }
  for (const s of state.stars) {
    if (s.taken) continue;
    const [x, y] = mapXY(s.x, s.y, box);
    ctx.fillStyle = '#e8a812'; star(ctx, x, y, 5, 11, 5); ctx.fill();
  }
  ctx.restore();
  for (const l of LANDMARKS) {
    const [x, y] = mapXY(l.x, l.y, box);
    ctx.fillStyle = l.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.font = '19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(l.icon, x, y - 18);
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,248,231,.9)';
    ctx.strokeText(l.name, x, y + 34);
    ctx.fillStyle = '#31435c'; ctx.fillText(l.name, x, y + 34);
  }
  const [px, py] = mapXY(state.player.x, state.player.y, box);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#173a4a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 13, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d94f3d'; ctx.beginPath(); ctx.arc(px, py, 6.5, 0, TAU); ctx.fill();
  label(ctx, 'You are here', px, py - 24, 18, '#ffffff');
  if (state.target) {
    const [tx, ty] = mapXY(state.target.x, state.target.y, box);
    const bob = Math.sin(state.time * 4) * 6;
    ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 16 + bob); ctx.lineTo(tx + 15, ty - 40 + bob);
    ctx.lineTo(tx, ty - 64 + bob); ctx.lineTo(tx - 15, ty - 40 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#5b3a29'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('◆  Bramblewick — island map', VIEW.w / 2, 58);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#7a5a34';
  ctx.fillText('Dotted line: your route · ◆ task · 🔥 lit beacon · ⭐ fallen star · M to close', VIEW.w / 2, box.y + box.h + 40);
}
