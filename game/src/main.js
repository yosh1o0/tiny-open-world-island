// Bramblewick game loop: input, walking and scooter physics, quests, camera.
import { WORLD, LANDMARKS, BEACONS, STARS, QUESTS, makeScenery, onIsland, inLake, landmark } from './world.js';
import { VIEW, daylight, drawWorld, drawHud, drawFullMap } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  time: 0,
  dayT: 0.22, // morning; a full day rolls by in about four minutes
  day: daylight(0.22),
  scenery: makeScenery(),
  player: { x: 720, y: 1360, vx: 0, vy: 0, facing: 1, walk: 0 },
  scooter: { x: 812, y: 1330, angle: -0.5, speed: 0 },
  riding: false,
  quest: 0,
  hasParcel: false,
  lit: new Set(),
  stars: STARS.map((s) => ({ ...s, taken: false })),
  starsTaken: 0,
  particles: [],
  toast: null,
  mapOpen: false,
  clickTarget: null,
  cam: { x: 0, y: 0 },
};
state.questInfo = QUESTS[0];

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'm') state.mapOpen = !state.mapOpen;
  if (k === 'e') toggleScooter();
  if (k.startsWith('arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const sx = (e.clientX - r.left) * (VIEW.w / r.width);
  const sy = (e.clientY - r.top) * (VIEW.h / r.height);
  if (!state.riding) state.clickTarget = { x: sx + state.cam.x, y: sy + state.cam.y };
});

function toast(text) { state.toast = { text, until: state.time + 4.2 }; }

function toggleScooter() {
  if (state.riding) {
    state.riding = false;
    state.scooter.x = state.player.x; state.scooter.y = state.player.y;
    state.scooter.speed = 0;
    toast('🛵 Scooter parked. E to ride again.');
  } else if (Math.hypot(state.scooter.x - state.player.x, state.scooter.y - state.player.y) < 110) {
    state.riding = true;
    state.player.x = state.scooter.x; state.player.y = state.scooter.y;
    state.clickTarget = null;
    toast('🛵 W/S throttle and brake · A/D steer');
  } else {
    // No silent dead key: say how far the scooter is so E never feels broken.
    const d = Math.round(Math.hypot(state.scooter.x - state.player.x, state.scooter.y - state.player.y) / 10);
    toast(`The scooter is ${d} m away — walk over to it, then press E.`);
  }
}

export function questTarget() {
  const p = state.player;
  if (state.quest === 0) return { x: 794, y: 1314, name: 'the parcel' };
  if (state.quest === 1) return { x: 545, y: 580, name: 'Keeper Bram' };
  if (state.quest === 2) {
    const left = BEACONS.filter((b) => !state.lit.has(b.id));
    if (!left.length) return null;
    const b = left.sort((a, c) =>
      Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
    return { x: b.x, y: b.y, name: b.name };
  }
  if (state.quest === 3) {
    const left = state.stars.filter((s) => !s.taken);
    if (!left.length) return null;
    const s = left.sort((a, c) =>
      Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
    return { x: s.x, y: s.y, name: 'a fallen star' };
  }
  if (state.quest === 4) return { x: 720, y: 1280, name: 'Fountain Village' };
  return null;
}

function advanceQuest() {
  state.quest += 1;
  state.questInfo = QUESTS[Math.min(state.quest, QUESTS.length - 1)];
}

function sparkle(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    state.particles.push({
      x, y, vx: Math.cos(a) * (40 + (i % 5) * 22), vy: Math.sin(a) * 60 - 50,
      r: 3 + (i % 3) * 2, life: 1, color,
    });
  }
}

function checkQuests() {
  const p = state.player;
  const near = (x, y, d) => Math.hypot(x - p.x, y - p.y) < d;
  if (state.quest === 0 && near(794, 1314, 78)) {
    state.hasParcel = true; advanceQuest();
    sparkle(p.x, p.y - 50, '#ffd84d');
    toast('📦 Parcel collected — north to Gullspire Lighthouse!');
  } else if (state.quest === 1 && near(545, 580, 105)) {
    state.hasParcel = false; advanceQuest();
    sparkle(p.x, p.y - 60, '#ffeeb0', 22);
    toast('🗼 Delivered! Now light the three hill beacons.');
  } else if (state.quest === 2) {
    for (const b of BEACONS) {
      if (!state.lit.has(b.id) && near(b.x, b.y, 92)) {
        state.lit.add(b.id);
        sparkle(b.x, b.y - 80, '#ff9d3c', 26);
        toast(`🔥 ${b.name} lit — ${state.lit.size} of 3`);
        if (state.lit.size === 3) { advanceQuest(); toast('⭐ All beacons lit! Gather five fallen stars.'); }
      }
    }
  } else if (state.quest === 3) {
    for (const s of state.stars) {
      if (!s.taken && near(s.x, s.y, 66)) {
        s.taken = true; state.starsTaken += 1;
        sparkle(s.x, s.y - 30, '#ffd84d', 20);
        toast(`⭐ Fallen star ${state.starsTaken} of 5`);
        if (state.starsTaken >= 5) { advanceQuest(); toast('🏠 Five stars! Home to Fountain Village before dusk.'); }
      }
    }
  } else if (state.quest === 4 && near(720, 1280, 120)) {
    advanceQuest();
    sparkle(p.x, p.y - 70, '#ffd84d', 40);
    toast('🎉 The fountain sparkles with starlight. Quest complete!');
  }
}

function collide(nx, ny) {
  if (!onIsland(nx, ny, 0.965)) return true;
  if (inLake(nx, ny, 0.98)) return true;
  const peak = landmark('peak');
  if (Math.hypot(nx - peak.x, ny - peak.y) < 120 && ny > peak.y - 40) return true;
  return false;
}

function movePlayer(dt) {
  const p = state.player;
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  if (state.riding) {
    const s = state.scooter;
    if (up) s.speed += 520 * dt;
    if (down) s.speed -= 640 * dt;
    s.speed -= s.speed * 0.55 * dt;
    s.speed = Math.max(-170, Math.min(640, s.speed));
    const steer = (left ? -1 : 0) + (right ? 1 : 0);
    s.angle += steer * 2.35 * dt * Math.sign(s.speed || 1) * Math.min(1, Math.abs(s.speed) / 220 + 0.15);
    const nx = p.x + Math.cos(s.angle) * s.speed * dt;
    const ny = p.y + Math.sin(s.angle) * s.speed * dt;
    if (!collide(nx, ny)) { p.x = nx; p.y = ny; } else { s.speed *= 0.35; }
    p.vx = Math.cos(s.angle) * s.speed; p.vy = Math.sin(s.angle) * s.speed;
    p.facing = Math.cos(s.angle) >= 0 ? 1 : -1;
    if (Math.abs(s.speed) > 240 && Math.random() < 0.55) {
      state.particles.push({
        x: p.x - Math.cos(s.angle) * 40, y: p.y - Math.sin(s.angle) * 40 + 12,
        vx: -Math.cos(s.angle) * 40, vy: -18, r: 5 + Math.random() * 6, life: 0.55, color: '#e9d3a0',
      });
    }
    return;
  }
  let dx = (right ? 1 : 0) - (left ? 1 : 0);
  let dy = (down ? 1 : 0) - (up ? 1 : 0);
  if (dx || dy) state.clickTarget = null;
  else if (state.clickTarget) {
    const tx = state.clickTarget.x - p.x, ty = state.clickTarget.y - p.y;
    const d = Math.hypot(tx, ty);
    if (d < 14) state.clickTarget = null;
    else { dx = tx / d; dy = ty / d; }
  }
  const len = Math.hypot(dx, dy) || 1;
  const speed = keys.has('shift') ? 395 : 262;
  p.vx = (dx / len) * (dx || dy ? speed : 0);
  p.vy = (dy / len) * (dx || dy ? speed : 0);
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (!collide(nx, p.y)) p.x = nx;
  if (!collide(p.x, ny)) p.y = ny;
  if (dx) p.facing = dx > 0 ? 1 : -1;
  if (dx || dy) p.walk += dt * (keys.has('shift') ? 15 : 11);
}

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1;
  state.day = daylight(state.dayT);
  if (!state.mapOpen) movePlayer(dt);
  checkQuests();
  state.target = questTarget();
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; pt.life -= dt * 1.15;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  const tx = Math.max(-40, Math.min(WORLD.w - VIEW.w + 40, state.player.x - VIEW.w / 2));
  const ty = Math.max(-40, Math.min(WORLD.h - VIEW.h + 40, state.player.y - VIEW.h / 2));
  state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 5);
  state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 5);
}

// Deterministic scenes for the entry screenshots (?shot=village|landmark|drive|map).
function applyShot(name) {
  const p = state.player;
  if (name === 'village') {
    p.x = 716; p.y = 1352; p.facing = 1; state.dayT = 0.3;
  } else if (name === 'landmark') {
    p.x = 660; p.y = 620; state.quest = 1; state.hasParcel = true;
    state.scooter.x = 736; state.scooter.y = 652; state.scooter.angle = 0.4; state.dayT = 0.42;
  } else if (name === 'drive') {
    state.quest = 2; state.lit.add('windmill'); state.starsTaken = 2;
    state.stars[0].taken = true; state.stars[1].taken = true;
    p.x = 1760; p.y = 1180; state.riding = true;
    state.scooter.angle = -0.32; state.scooter.speed = 430; state.dayT = 0.93;
  } else if (name === 'map') {
    state.quest = 3; state.lit.add('windmill'); state.lit.add('peak');
    state.starsTaken = 3;
    state.stars[0].taken = true; state.stars[1].taken = true; state.stars[2].taken = true;
    p.x = 1920; p.y = 1380; state.mapOpen = true; state.dayT = 0.55;
  }
  state.questInfo = QUESTS[Math.min(state.quest, QUESTS.length - 1)];
  state.day = daylight(state.dayT);
  state.target = questTarget();
  state.cam.x = Math.max(-40, Math.min(WORLD.w - VIEW.w + 40, p.x - VIEW.w / 2));
  state.cam.y = Math.max(-40, Math.min(WORLD.h - VIEW.h + 40, p.y - VIEW.h / 2));
  // a few settled sparkles so stills read as a living world
  sparkle(p.x + 60, p.y - 70, '#ffd84d', 10);
  for (const pt of state.particles) { pt.life = 0.85; pt.vy = -12; }
}
if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawWorld(ctx, state);
  drawHud(ctx, state);
  if (state.mapOpen) drawFullMap(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the console; harmless in the browser.
window.__bramblewick = { state, LANDMARKS, questTarget };
