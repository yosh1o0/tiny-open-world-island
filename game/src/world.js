// Bramblewick island data: landmarks, roads, neighbours, and seeded scenery.
// Everything is generated locally from a fixed seed — no assets, no network.

export const WORLD = { w: 3200, h: 2200, cx: 1600, cy: 1100, rx: 1460, ry: 960 };
export const LAKE = { x: 1520, y: 730, rx: 330, ry: 190 };

export const LANDMARKS = [
  { id: 'village',    name: 'Fountain Village',    x: 720,  y: 1280, icon: '◆', color: '#e8b34b' },
  { id: 'harbor',     name: 'Gull Harbor',         x: 430,  y: 1680, icon: '⚓', color: '#4b9fd8' },
  { id: 'lighthouse', name: 'Gullspire Lighthouse',x: 470,  y: 500,  icon: '▲', color: '#e4572e' },
  { id: 'lake',       name: 'Mirror Lake',         x: 1520, y: 730,  icon: '●', color: '#57b8c9' },
  { id: 'windmill',   name: 'Sunpetal Windmill',   x: 2280, y: 600,  icon: '✿', color: '#f2c14e' },
  { id: 'forest',     name: 'Whisperwood',         x: 1920, y: 1380, icon: '♣', color: '#3e7d4e' },
  { id: 'peak',       name: 'Cinderpeak',          x: 2680, y: 1080, icon: '⛰', color: '#8d7d9c' },
  { id: 'ruins',      name: 'Old Star Ruins',      x: 2430, y: 1740, icon: '★',  color: '#b089d6' },
];

export const ROADS = [
  ['harbor', 'village'], ['village', 'lighthouse'], ['village', 'lake'],
  ['lake', 'windmill'], ['village', 'forest'], ['forest', 'peak'],
  ['forest', 'ruins'], ['windmill', 'peak'], ['harbor', 'ruins'],
  ['lake', 'forest'],
];

export const NEIGHBOURS = [
  { name: 'Mira the baker', x: 640, y: 1200, coat: '#d96c47', hair: '#5b3a29',
    lines: ['Morning, Wren! The parcel by the fountain is for the lighthouse.',
            'Take the coast road north — and mind the gulls, they steal hats.'] },
  { name: 'Keeper Bram', x: 545, y: 560, coat: '#31517d', hair: '#d8d8d8',
    lines: ['Ah, my parcel at last. Tea leaves! You are a lifesaver, courier.',
            'Light the three hill beacons before dusk and the island will glow.'] },
  { name: 'Tobin the ferryman', x: 500, y: 1600, coat: '#3e7d6b', hair: '#2e2e2e',
    lines: ['No ferry today, friend. The scooter by the village is faster anyway.',
            'Fallen stars land along the roads after a windy night. Keep an eye out.'] },
  { name: 'Petal the miller', x: 2200, y: 690, coat: '#c94f7c', hair: '#7a4a21',
    lines: ['The Sunpetal blades turn for whoever climbs the hill. That is you today.',
            'From up here you can see Cinderpeak and the ruins beacon both.'] },
  { name: 'Old Sable', x: 1980, y: 1310, coat: '#5d4a7a', hair: '#eeeeee',
    lines: ['Whisperwood whispers because the trees are gossiping. Ignore half of it.',
            'Five fallen stars, courier. The ruins remember what to do with them.'] },
];

export const BEACONS = [
  { id: 'windmill', name: 'Windmill beacon', x: 2380, y: 520 },
  { id: 'peak',     name: 'Cinderpeak beacon', x: 2580, y: 950 },
  { id: 'ruins',    name: 'Ruins beacon', x: 2430, y: 1620 },
];

export const STARS = [
  { x: 600, y: 920 }, { x: 1080, y: 1010 }, { x: 1750, y: 640 },
  { x: 2050, y: 1120 }, { x: 1500, y: 1580 }, { x: 900, y: 1620 },
  { x: 2620, y: 1400 },
];

export const QUESTS = [
  { title: 'A parcel for the lighthouse', hint: 'Collect the parcel by the village fountain' },
  { title: 'North along the coast road', hint: 'Deliver the parcel to Keeper Bram' },
  { title: 'Light the three beacons', hint: 'Windmill, Cinderpeak and the Old Star Ruins' },
  { title: 'Gather fallen stars', hint: 'Five stars sparkle along the island roads' },
  { title: 'Home before dusk', hint: 'Bring the stars back to Fountain Village' },
  { title: 'Bramblewick is yours', hint: 'Free-roam: every road, hill and shore is open' },
];

export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function onIsland(x, y, shrink = 1) {
  const dx = (x - WORLD.cx) / (WORLD.rx * shrink);
  const dy = (y - WORLD.cy) / (WORLD.ry * shrink);
  return dx * dx + dy * dy < 1;
}

export function inLake(x, y, grow = 1) {
  const dx = (x - LAKE.x) / (LAKE.rx * grow);
  const dy = (y - LAKE.y) / (LAKE.ry * grow);
  return dx * dx + dy * dy < 1;
}

// Seeded decoration: trees, pines, flowers, grass tufts, rocks, lamps, houses.
export function makeScenery() {
  const rnd = mulberry(20261224);
  const trees = [], flowers = [], tufts = [], rocks = [], lamps = [];
  const segDist = (x, y, A, B) => {
    const vx = B.x - A.x, vy = B.y - A.y;
    const t = Math.max(0, Math.min(1, ((x - A.x) * vx + (y - A.y) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x - (A.x + vx * t), y - (A.y + vy * t));
  };
  const nearRoadOrPlace = (x, y, d) =>
    LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < d) || inLake(x, y, 1.15) ||
    ROADS.some(([a, b]) => segDist(x, y, landmark(a), landmark(b)) < 58);
  for (let i = 0; i < 900 && trees.length < 235; i++) {
    const x = 160 + rnd() * (WORLD.w - 320), y = 140 + rnd() * (WORLD.h - 280);
    if (!onIsland(x, y, 0.94) || nearRoadOrPlace(x, y, 130)) continue;
    const forestBoost = Math.hypot(x - 1920, y - 1380) < 430;
    if (!forestBoost && rnd() < 0.45) continue;
    trees.push({ x, y, s: 0.75 + rnd() * 0.8, pine: forestBoost || rnd() < 0.3, hue: rnd() });
  }
  for (let i = 0; i < 700; i++) {
    const x = 160 + rnd() * (WORLD.w - 320), y = 140 + rnd() * (WORLD.h - 280);
    if (!onIsland(x, y, 0.96) || inLake(x, y, 1.05)) continue;
    flowers.push({ x, y, c: ['#f6d365', '#f28bb4', '#ffffff', '#b089d6'][i % 4], s: 2 + rnd() * 3 });
    tufts.push({ x: x + 30 - rnd() * 60, y: y + 24 - rnd() * 48, s: 5 + rnd() * 8 });
  }
  for (let i = 0; i < 90; i++) {
    const x = 160 + rnd() * (WORLD.w - 320), y = 140 + rnd() * (WORLD.h - 280);
    if (!onIsland(x, y, 0.97) || inLake(x, y, 1.05)) continue;
    rocks.push({ x, y, s: 6 + rnd() * 16, a: rnd() * Math.PI });
  }
  for (const [a, b] of ROADS) {
    const A = landmark(a), B = landmark(b);
    const steps = Math.floor(Math.hypot(B.x - A.x, B.y - A.y) / 260);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      lamps.push({ x: A.x + (B.x - A.x) * t + 26, y: A.y + (B.y - A.y) * t - 10 });
    }
  }
  const houses = [
    { x: 580, y: 1150, roof: '#c7503c', w: 92 }, { x: 860, y: 1170, roof: '#3e6b8e', w: 84 },
    { x: 600, y: 1400, roof: '#7a9e43', w: 88 }, { x: 880, y: 1420, roof: '#b0893c', w: 96 },
    { x: 720, y: 1080, roof: '#8e4a6b', w: 80 }, { x: 380, y: 1560, roof: '#3e6b8e', w: 84 },
    { x: 540, y: 1760, roof: '#c7503c', w: 90 }, { x: 2140, y: 760, roof: '#7a9e43', w: 82 },
  ];
  return { trees, flowers, tufts, rocks, lamps, houses };
}
