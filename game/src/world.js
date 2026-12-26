// Embervale's geography: one hand-placed vale, painted once onto an
// offscreen canvas so the frame loop only blits the visible slice.
export const WORLD = { w: 3600, h: 2600 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Landmarks the road links, in quest order. Each holds a waystone lantern.
export const LANDMARKS = [
  { id: 'village', name: 'Emberwick Village', x: 760, y: 1760, kind: 'village' },
  { id: 'mill', name: 'Willow Mill', x: 1330, y: 1980, kind: 'mill' },
  { id: 'pinewood', name: 'Pinewood Shrine', x: 620, y: 760, kind: 'shrine' },
  { id: 'castle', name: 'Castle Thornmere', x: 1560, y: 520, kind: 'castle' },
  { id: 'lake', name: 'Mirror Lake Pier', x: 2180, y: 1230, kind: 'pier' },
  { id: 'falls', name: 'Silverfall Bridge', x: 2520, y: 760, kind: 'bridge' },
  { id: 'dunes', name: 'Dune Caravanserai', x: 2960, y: 1960, kind: 'camp' },
  { id: 'lighthouse', name: 'Gullspire Lighthouse', x: 3300, y: 1080, kind: 'lighthouse' },
];

// The lantern road: a polyline through every landmark, drawn as a dirt track
// and reused for the dotted route guide and the map.
export const ROAD = [
  [420, 2160], [760, 1760], [1040, 1900], [1330, 1980], [1560, 1660],
  [1420, 1180], [1560, 520], [1080, 600], [620, 760], [900, 1080],
  [1420, 1180], [1900, 1300], [2180, 1230], [2380, 980], [2520, 760],
  [2860, 900], [3300, 1080], [3220, 1560], [2960, 1960], [2480, 2160],
  [1900, 2240], [1330, 1980],
];

// Water bodies as ellipses; the river is a chain of them.
export const LAKES = [
  { x: 2330, y: 1300, rx: 330, ry: 215 },
  { x: 3050, y: 620, rx: 250, ry: 150 },
];
const RIVER = [];
for (let i = 0; i <= 22; i++) {
  const t = i / 22;
  RIVER.push({ x: 2520 + Math.sin(t * 5.2) * 150 - t * 260, y: 240 + t * 1240, rx: 74, ry: 96 });
}
export const BRIDGES = [{ x: 2520, y: 760, r: 130 }, { x: 2290, y: 1470, r: 120 }];

export function inWater(x, y) {
  for (const b of BRIDGES) if (dist(x, y, b.x, b.y) < b.r) return false;
  for (const l of LAKES) {
    const dx = (x - l.x) / l.rx, dy = (y - l.y) / l.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  for (const r of RIVER) {
    const dx = (x - r.x) / r.rx, dy = (y - r.y) / r.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

export function biomeAt(x, y) {
  if (inWater(x, y)) return 'water';
  if (y < 470 && x > 2100) return 'snow';
  if (x > 2620 && y > 1560) return 'dune';
  if (x < 1150 && y < 1250) return 'pinewood';
  if (dist(x, y, 760, 1760) < 330) return 'village';
  return 'meadow';
}

function blob(ctx, rnd, x, y, r, color, alpha) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, rr = r * (0.72 + rnd() * 0.5);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.72;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
}

function paintWater(ctx, rnd) {
  const shapes = [...LAKES, ...RIVER];
  for (const s of shapes) { // sandy shore, then deep, then bright heart
    ctx.fillStyle = '#e8d29a'; ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx + 22, s.ry + 18, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of shapes) {
    const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, Math.max(s.rx, s.ry));
    g.addColorStop(0, '#57b8d6'); g.addColorStop(0.65, '#2e86b8'); g.addColorStop(1, '#1d6396');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 240; i++) {
    const s = shapes[Math.floor(rnd() * shapes.length)];
    const x = s.x + (rnd() - 0.5) * s.rx * 1.5, y = s.y + (rnd() - 0.5) * s.ry * 1.5;
    if (!inWater(x, y)) continue;
    ctx.beginPath(); ctx.arc(x, y, 7 + rnd() * 15, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  }
}

function paintRoad(ctx) {
  const trace = (width, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
    ROAD.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  trace(46, 'rgba(120,86,44,0.55)');
  trace(34, '#c9a86a');
  trace(24, '#dcbf87');
  ctx.setLineDash([4, 26]); trace(5, 'rgba(255,244,205,0.75)'); ctx.setLineDash([]);
  for (const b of BRIDGES) { // plank decks over the river
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(-0.32);
    ctx.fillStyle = '#8a5f36'; ctx.fillRect(-105, -34, 210, 68);
    ctx.fillStyle = '#a57647';
    for (let i = -5; i <= 5; i++) ctx.fillRect(i * 19 - 7, -34, 14, 68);
    ctx.fillStyle = '#6e4a28'; ctx.fillRect(-105, -40, 210, 9); ctx.fillRect(-105, 31, 210, 9);
    ctx.restore();
  }
}

export function paintTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  const rnd = mulberry(20261224);
  const base = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  base.addColorStop(0, '#79b657'); base.addColorStop(0.55, '#8fc25e'); base.addColorStop(1, '#a8c46a');
  ctx.fillStyle = base; ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  // biome washes
  for (let i = 0; i < 260; i++) blob(ctx, rnd, rnd() * 1250, rnd() * 1350, 90 + rnd() * 170, '#4e8a4a', 0.5);
  for (let i = 0; i < 200; i++) blob(ctx, rnd, 2450 + rnd() * 1150, 1500 + rnd() * 1100, 90 + rnd() * 190, '#e6c47e', 0.75);
  for (let i = 0; i < 170; i++) blob(ctx, rnd, 2000 + rnd() * 1600, rnd() * 560, 90 + rnd() * 180, '#eef3f6', 0.85);
  for (let i = 0; i < 420; i++) blob(ctx, rnd, rnd() * WORLD.w, rnd() * WORLD.h, 40 + rnd() * 120,
    ['#6fae52', '#97c967', '#b5d178', '#5f9c4e'][i % 4], 0.35);

  // ploughed fields and the village green
  const fields = [[420, 1420, '#d9b45e'], [1080, 1520, '#c98f4a'], [560, 2050, '#a9c46a'], [1620, 2050, '#d9b45e']];
  for (const [x, y, col] of fields) {
    ctx.fillStyle = col; ctx.save(); ctx.translate(x, y); ctx.rotate(0.12);
    ctx.fillRect(-150, -95, 300, 190);
    ctx.strokeStyle = 'rgba(90,60,20,0.35)'; ctx.lineWidth = 3;
    for (let i = -140; i < 150; i += 22) { ctx.beginPath(); ctx.moveTo(i, -95); ctx.lineTo(i, 95); ctx.stroke(); }
    ctx.restore();
  }
  blob(ctx, rnd, 760, 1760, 300, '#b7d47e', 0.8);
  ctx.fillStyle = '#d8c08a'; ctx.beginPath();
  ctx.ellipse(760, 1760, 150, 104, 0, 0, Math.PI * 2); ctx.fill(); // plaza

  paintWater(ctx, rnd);
  paintRoad(ctx);

  // scattered ground detail: flower drifts, pebbles, grass tufts
  const petals = ['#ffffff', '#ffd1e8', '#ffe98a', '#c3a6ff'];
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    if (inWater(x, y)) continue;
    ctx.fillStyle = petals[i % 4]; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(46,96,40,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    if (inWater(x, y)) continue;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 9);
    ctx.moveTo(x + 3, y); ctx.lineTo(x + 6, y - 8); ctx.stroke();
  }
  return c;
}

// Static scenery placement, shared by rendering, collision and the map.
export function scatterScenery() {
  const rnd = mulberry(777);
  const trees = [], rocks = [], houses = [];
  const clearOf = (x, y, r) =>
    !inWater(x, y) && LANDMARKS.every((l) => dist(x, y, l.x, l.y) > r) &&
    ROAD.every(([rx, ry]) => dist(x, y, rx, ry) > 64);
  for (let i = 0; i < 1500 && trees.length < 640; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    const b = biomeAt(x, y);
    const density = b === 'pinewood' ? 0.95 : b === 'meadow' ? 0.4 : b === 'snow' ? 0.3 : 0.08;
    if (rnd() > density || !clearOf(x, y, 150)) continue;
    trees.push({ x, y, s: 0.75 + rnd() * 0.65, kind: b === 'pinewood' || b === 'snow' ? 'pine' : rnd() < 0.22 ? 'blossom' : 'oak', sway: rnd() * 6.28 });
  }
  for (let i = 0; i < 220; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (!clearOf(x, y, 110)) continue;
    rocks.push({ x, y, s: 0.6 + rnd() * 1.1, seed: rnd() * 10 });
  }
  // Emberwick's cottages ring the plaza; a few farmsteads sit along the road.
  const roofs = ['#b5523c', '#c96f3f', '#8a5aa0', '#4a7d8c', '#b5523c', '#c94f6d'];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35;
    houses.push({ x: 760 + Math.cos(a) * 235, y: 1760 + Math.sin(a) * 175, roof: roofs[i % roofs.length], s: 0.95 + rnd() * 0.3 });
  }
  houses.push(
    { x: 1180, y: 1830, roof: '#c96f3f', s: 1.05 }, { x: 1500, y: 2140, roof: '#b5523c', s: 1 },
    { x: 980, y: 1280, roof: '#4a7d8c', s: 0.95 }, { x: 2050, y: 1620, roof: '#8a5aa0', s: 1 },
    { x: 2900, y: 1760, roof: '#c98f4a', s: 1.05 },
  );
  return { trees, rocks, houses };
}
