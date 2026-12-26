// Embervale — The Lantern Road. A complete open-world quest in one vale:
// walk or drive the lantern road, gather star-embers, relight 8 waystones.
import { WORLD, LANDMARKS, clamp, dist, inWater, biomeAt, paintTerrain, scatterScenery, mulberry } from './world.js';
import { drawTree, drawRock, drawHouse, drawLandmark, drawWaystone, drawTraveller, drawVillager, drawDeer, drawWindcart } from './sprites.js';
import { drawMinimap, drawBigMap, updateCompass } from './hud.js';
import { startAudio, chime, lanternLit, fanfare, thock } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const terrain = paintTerrain();
const scenery = scatterScenery();
const rnd = mulberry(4242);

const state = {
  mode: 'title', // title | play | map | win
  time: 0,
  dayT: 0.32, // 0 dawn, 0.5 noon, 1 midnight-ish; one full cycle ~5 minutes
  player: {
    x: 700, y: 1860, vx: 0, vy: 0, faceX: 1, aimX: 1, aimY: 0,
    moving: false, walkPhase: 0, hop: 0, hopV: 0, stamina: 1, heading: 0,
  },
  cart: { x: 760, y: 2040, angle: -0.5, wheel: 0, speed: 0 },
  riding: false,
  lit: LANDMARKS.map(() => false),
  target: 0,
  embers: 0,
  discovered: new Set(),
  toastUntil: 0,
  bannerUntil: 0,
  rain: 0, rainTarget: 0, weatherTimer: 40,
  startedAt: 0,
  won: false,
};

const keys = new Set();
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
let view = { w: 1280, h: 800, scale: 1 };
function resize() {
  canvas.width = innerWidth; canvas.height = innerHeight;
  view.scale = clamp(Math.min(innerWidth / 1280, innerHeight / 800), 0.55, 1.2);
  view.w = innerWidth / view.scale; view.h = innerHeight / view.scale;
}
addEventListener('resize', resize); resize();

// Star-embers: the fuel each waystone needs, scattered along the road.
const embers = [];
{
  const spots = [
    [560, 1980], [900, 1620], [1150, 2050], [1450, 1820], [1280, 1450],
    [760, 1050], [480, 620], [1050, 480], [1750, 700], [1850, 1150],
    [2050, 1420], [2380, 1050], [2680, 620], [2950, 1080], [3180, 1420],
    [3050, 2050], [2620, 2280], [2050, 2320], [1500, 2320], [980, 2280],
    [420, 1560], [1700, 380], [2780, 1720], [3380, 760],
  ];
  for (const [x, y] of spots) if (!inWater(x, y)) embers.push({ x, y, taken: false, phase: rnd() * 6.28 });
}

const villagers = [
  { x: 700, y: 1700, home: [700, 1700], color: '#c94f6d', hat: '#e8c96a', phase: 0, tx: 700, ty: 1700, wait: 0, line: 'The lanterns went out one by one…', talking: 0 },
  { x: 830, y: 1830, home: [830, 1830], color: '#4a7d8c', hat: '#8a5a34', phase: 2, tx: 830, ty: 1830, wait: 0, line: 'Take the windcart, the road is long!', talking: 0 },
  { x: 760, y: 1620, home: [760, 1620], color: '#7a5aa0', hat: '#3f7d6b', phase: 4, tx: 760, ty: 1620, wait: 0, line: 'Star-embers fall along the old road.', talking: 0 },
  { x: 1360, y: 1900, home: [1360, 1900], color: '#c96f3f', hat: '#e8c96a', phase: 1, tx: 1360, ty: 1900, wait: 0, line: 'Mind the river bridge at Silverfall.', talking: 0 },
  { x: 2980, y: 1880, home: [2980, 1880], color: '#b5523c', hat: '#f2e2ba', phase: 3, tx: 2980, ty: 1880, wait: 0, line: 'Dune nights are cold without a light.', talking: 0 },
];
const deer = Array.from({ length: 9 }, (_, i) => ({
  x: 400 + rnd() * 2600, y: 500 + rnd() * 1600, faceX: 1, phase: rnd() * 6,
  tx: 0, ty: 0, wait: rnd() * 4, moving: false, graze: false, id: i,
}));
for (const d of deer) { d.tx = d.x; d.ty = d.y; }
const birds = Array.from({ length: 14 }, () => ({
  x: rnd() * WORLD.w, y: rnd() * WORLD.h, vx: 26 + rnd() * 30, phase: rnd() * 6.28,
}));
const particles = [];
const fireflies = Array.from({ length: 90 }, () => ({
  x: rnd() * WORLD.w, y: rnd() * WORLD.h, phase: rnd() * 6.28,
}));

function nightAmount() {
  const t = state.dayT % 1;
  // 0.0 dawn, 0.25 noon, 0.5 dusk, 0.75 deep night
  return clamp(Math.sin((t - 0.42) * Math.PI * 2) * 0.5 + 0.5, 0, 1) ** 1.4;
}
function clockLabel() {
  const t = state.dayT % 1;
  if (t < 0.1) return ['🌅', 'Dawn'];
  if (t < 0.32) return ['☀', 'Morning'];
  if (t < 0.44) return ['☀', 'Afternoon'];
  if (t < 0.56) return ['🌇', 'Dusk'];
  if (t < 0.85) return ['☾', 'Night'];
  return ['☾', 'Late night'];
}

function toast(text, secs = 3.2) {
  const el = $('toast'); el.textContent = text; el.hidden = false;
  state.toastUntil = state.time + secs;
}
function banner(name) {
  $('place-name').textContent = name;
  $('place-banner').hidden = false;
  state.bannerUntil = state.time + 3.4;
}

function litCount() { return state.lit.filter(Boolean).length; }
function retarget() {
  let best = -1, bestD = 1e12;
  LANDMARKS.forEach((l, i) => {
    if (state.lit[i]) return;
    const d = dist(state.player.x, state.player.y, l.x, l.y);
    if (d < bestD) { bestD = d; best = i; }
  });
  state.target = best;
}
function refreshQuest() {
  const n = litCount();
  $('quest-bar').style.width = `${(n / 8) * 100}%`;
  $('quest-count').textContent = `Lanterns lit ${n} / 8`;
  $('embers').textContent = String(state.embers);
  if (n === 8) {
    $('quest-text').textContent = 'The whole road burns bright. Embervale is safe tonight.';
  } else {
    const l = LANDMARKS[state.target];
    const d = Math.round(dist(state.player.x, state.player.y, l.x, l.y) / 10);
    $('quest-text').textContent =
      `Relight the waystone at ${l.name} (${d} paces). ` +
      (state.embers > 0 ? 'You carry a star-ember for it.' : 'Gather a star-ember ✦ along the road first.');
  }
}

function burst(x, y, color, n = 26, spread = 130) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, sp = 30 + rnd() * spread;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
      life: 0.9 + rnd() * 0.8, age: 0, color, r: 2 + rnd() * 3.4,
    });
  }
}

const colliders = [
  ...scenery.houses.map((h) => ({ x: h.x, y: h.y + 10, r: 52 * h.s })),
  ...LANDMARKS.filter((l) => ['castle', 'lighthouse', 'mill'].includes(l.kind))
    .map((l) => ({ x: l.x, y: l.y + 30, r: l.kind === 'castle' ? 150 : 56 })),
];
function blocked(x, y, r) {
  if (x < 40 || y < 40 || x > WORLD.w - 40 || y > WORLD.h - 40) return true;
  if (inWater(x, y)) return true;
  for (const c of colliders) if (dist(x, y, c.x, c.y) < c.r + r * 0.4) return true;
  return false;
}

function nearestInteraction() {
  const p = state.player;
  if (state.riding) return { kind: 'dismount', label: '<kbd>E</kbd> Hop off the windcart' };
  let best = null, bestD = 120;
  LANDMARKS.forEach((l, i) => {
    const d = dist(p.x, p.y, l.x + 90, l.y + 60);
    if (!state.lit[i] && d < bestD) {
      bestD = d;
      best = { kind: 'lantern', index: i, label: state.embers > 0
        ? `<kbd>E</kbd> Light the ${l.name} waystone`
        : `<kbd>E</kbd> The waystone is cold — it needs a star-ember ✦` };
    }
  });
  const cartD = dist(p.x, p.y, state.cart.x, state.cart.y);
  if (cartD < 110 && cartD < bestD) {
    best = { kind: 'cart', label: '<kbd>E</kbd> Ride the windcart' }; bestD = cartD;
  }
  for (const v of villagers) {
    const d = dist(p.x, p.y, v.x, v.y);
    if (d < 84 && d < bestD) { best = { kind: 'talk', villager: v, label: '<kbd>E</kbd> Talk' }; bestD = d; }
  }
  return best;
}

function interact() {
  const it = nearestInteraction();
  if (!it) return;
  const p = state.player;
  if (it.kind === 'cart') {
    state.riding = true; toast('The sail catches the vale wind. W A S D to drive, E to hop off.');
  } else if (it.kind === 'dismount') {
    state.riding = false;
    p.x = state.cart.x + 56; p.y = state.cart.y + 30;
    if (blocked(p.x, p.y, 16)) { p.x = state.cart.x - 56; p.y = state.cart.y + 30; }
  } else if (it.kind === 'talk') {
    it.villager.talking = 3.6;
  } else if (it.kind === 'lantern') {
    const l = LANDMARKS[it.index];
    if (state.embers <= 0) {
      toast('Cold stone. Find a glowing star-ember ✦ along the road.');
      thock(); return;
    }
    state.embers -= 1;
    state.lit[it.index] = true;
    lanternLit();
    burst(l.x + 90, l.y - 6, '#ffca6a', 46, 170);
    burst(l.x + 90, l.y - 6, '#fff3d6', 24, 100);
    banner(l.name);
    retarget(); refreshQuest();
    if (litCount() === 8 && !state.won) {
      state.won = true;
      setTimeout(() => {
        fanfare();
        const mins = Math.max(1, Math.round((performance.now() - state.startedAt) / 60000));
        $('win-text').textContent =
          `Every waystone burns again, from Emberwick to Gullspire. ` +
          `You crossed the vale in about ${mins} minute${mins === 1 ? '' : 's'} and the road home is lit.`;
        $('win-screen').hidden = false; state.mode = 'win';
      }, 1400);
    } else {
      toast(`The ${l.name} waystone is lit. ${8 - litCount()} to go.`);
    }
  }
}

function startGame() {
  if (state.mode !== 'title') return;
  state.mode = 'play';
  state.startedAt = performance.now();
  $('title-screen').hidden = true;
  $('hud').hidden = false;
  startAudio();
  banner('Emberwick Village');
  state.discovered.add('village');
  toast('Follow the golden route. Gather a star-ember ✦, then light the waystone.');
  retarget(); refreshQuest();
}
$('start-btn').addEventListener('click', startGame);
$('again-btn').addEventListener('click', () => {
  $('win-screen').hidden = true; state.mode = 'play';
});
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) startGame();
  else if (state.mode === 'play' && k === 'e') interact();
  else if ((state.mode === 'play' || state.mode === 'map') && (k === 'm' || (k === 'escape' && state.mode === 'map'))) {
    if (state.mode === 'play') {
      state.mode = 'map'; $('map-screen').hidden = false;
      drawBigMap($('bigmap'), state);
      $('map-legend').innerHTML =
        `<span>✦ lit waystone (${litCount()}/8)</span><span>● cold waystone</span>` +
        `<span style="color:#c94f6d">◎ next lantern: ${state.target >= 0 ? LANDMARKS[state.target].name : '—'}</span>` +
        `<span>The golden track is the Lantern Road — the windcart flies along it.</span>`;
    } else { state.mode = 'play'; $('map-screen').hidden = true; }
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 300) % 1;
  // weather drifts in and out
  state.weatherTimer -= dt;
  if (state.weatherTimer < 0) {
    state.weatherTimer = 45 + rnd() * 50;
    state.rainTarget = state.rainTarget > 0 ? 0 : (rnd() < 0.45 ? 1 : 0);
  }
  state.rain += (state.rainTarget - state.rain) * Math.min(1, dt * 0.5);

  const p = state.player;
  if (state.mode === 'play') {
    let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let iy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    const len = Math.hypot(ix, iy) || 1; ix /= len; iy /= len;
    const sprinting = keys.has('shift') && p.stamina > 0.02 && (ix || iy);
    if (state.riding) {
      const cart = state.cart;
      const targetSpeed = (ix || iy) ? 430 : 0;
      cart.speed += (targetSpeed - cart.speed) * Math.min(1, dt * 2.2);
      if (ix || iy) {
        const want = Math.atan2(iy, ix);
        let diff = want - cart.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        cart.angle += diff * Math.min(1, dt * 4.5);
      }
      const nx = cart.x + Math.cos(cart.angle) * cart.speed * dt;
      const ny = cart.y + Math.sin(cart.angle) * cart.speed * dt;
      if (!blocked(nx, ny, 30)) { cart.x = nx; cart.y = ny; }
      else if (cart.speed > 60) { cart.speed *= 0.4; thock(); }
      cart.wheel += cart.speed * dt * 0.06;
      p.x = cart.x; p.y = cart.y - 6;
      p.moving = cart.speed > 24;
      p.heading = cart.angle; p.faceX = Math.cos(cart.angle) >= 0 ? 1 : -1;
      if (p.moving && rnd() < 0.5) {
        particles.push({ x: cart.x - Math.cos(cart.angle) * 44, y: cart.y + 18,
          vx: -Math.cos(cart.angle) * 40 + (rnd() - 0.5) * 30, vy: -26 - rnd() * 30,
          life: 0.7, age: 0, color: 'rgba(220,191,135,0.8)', r: 3 + rnd() * 4 });
      }
    } else {
      const speed = sprinting ? 335 : 205;
      p.stamina = clamp(p.stamina + (sprinting ? -dt * 0.24 : dt * 0.16), 0, 1);
      const nx = p.x + ix * speed * dt, ny = p.y + iy * speed * dt;
      if (!blocked(nx, p.y, 16)) p.x = nx;
      if (!blocked(p.x, ny, 16)) p.y = ny;
      p.moving = Boolean(ix || iy);
      if (p.moving) {
        p.walkPhase += dt * (sprinting ? 13 : 9.5);
        p.heading = Math.atan2(iy, ix);
        if (ix) p.faceX = ix > 0 ? 1 : -1;
      }
      if (keys.has(' ') && p.hop === 0) p.hopV = 330;
    }
    if (p.hopV !== 0 || p.hop > 0) {
      p.hop += p.hopV * dt; p.hopV -= 1150 * dt;
      if (p.hop <= 0) { p.hop = 0; p.hopV = 0; }
    }
    // lantern aim follows the mouse
    const cam = camera();
    const wx = cam.x + mouse.x / view.scale, wy = cam.y + mouse.y / view.scale;
    const ad = Math.max(1, dist(p.x, p.y, wx, wy));
    p.aimX = (wx - p.x) / ad; p.aimY = (wy - p.y) / ad;
    // pickups
    for (const e of embers) {
      if (!e.taken && dist(p.x, p.y, e.x, e.y) < 46) {
        e.taken = true; state.embers += 1; chime();
        burst(e.x, e.y - 18, '#ffe98a', 18, 90);
        toast(`Star-ember gathered (${state.embers} carried).`);
        refreshQuest();
      }
    }
    // discovery banners
    for (const l of LANDMARKS) {
      if (!state.discovered.has(l.id) && dist(p.x, p.y, l.x, l.y) < 300) {
        state.discovered.add(l.id); banner(l.name);
      }
    }
    if (state.time > state.toastUntil) $('toast').hidden = true;
    if (state.time > state.bannerUntil) $('place-banner').hidden = true;
    const it = nearestInteraction();
    const prompt = $('prompt');
    if (it) { prompt.innerHTML = it.label; prompt.hidden = false; } else prompt.hidden = true;
    if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) refreshQuest();
  }

  // villagers amble around their homes
  for (const v of villagers) {
    if (v.talking > 0) v.talking -= dt;
    v.wait -= dt;
    const d = dist(v.x, v.y, v.tx, v.ty);
    if (d < 8) {
      if (v.wait < 0) {
        v.wait = 2 + rnd() * 4;
        v.tx = v.home[0] + (rnd() - 0.5) * 260;
        v.ty = v.home[1] + (rnd() - 0.5) * 200;
        if (inWater(v.tx, v.ty)) { v.tx = v.home[0]; v.ty = v.home[1]; }
      }
    } else if (v.talking <= 0) {
      v.phase += dt * 8;
      v.x += ((v.tx - v.x) / d) * 52 * dt;
      v.y += ((v.ty - v.y) / d) * 52 * dt;
    }
  }
  // deer graze, wander, and startle away from the traveller
  for (const d of deer) {
    d.wait -= dt;
    const pd = dist(d.x, d.y, p.x, p.y);
    if (pd < 170 && state.mode === 'play') {
      d.tx = d.x + (d.x - p.x) * 2.4; d.ty = d.y + (d.y - p.y) * 2.4; d.wait = 0;
    }
    const dd = dist(d.x, d.y, d.tx, d.ty);
    d.moving = dd > 10;
    d.graze = !d.moving && Math.sin(state.time * 0.6 + d.id * 2) > 0.2;
    if (d.moving) {
      const sp = pd < 220 ? 235 : 66;
      d.phase += dt * (pd < 220 ? 15 : 8);
      d.faceX = d.tx >= d.x ? 1 : -1;
      const nx = d.x + ((d.tx - d.x) / dd) * sp * dt;
      const ny = d.y + ((d.ty - d.y) / dd) * sp * dt;
      if (!inWater(nx, ny)) { d.x = nx; d.y = ny; } else { d.tx = d.x; d.ty = d.y; }
    } else if (d.wait < 0) {
      d.wait = 3 + rnd() * 5;
      d.tx = clamp(d.x + (rnd() - 0.5) * 700, 120, WORLD.w - 120);
      d.ty = clamp(d.y + (rnd() - 0.5) * 500, 120, WORLD.h - 120);
    }
  }
  for (const b of birds) {
    b.x += b.vx * dt; b.y += Math.sin(state.time + b.phase) * 12 * dt;
    if (b.x > WORLD.w + 60) { b.x = -60; b.y = rnd() * WORLD.h; }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i];
    q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 130 * dt;
    if (q.age > q.life) particles.splice(i, 1);
  }
}

function camera() {
  if (state.mode === 'title') {
    // a slow scenic drift over the village, lake and castle
    const t = (state.time * 0.016) % 1;
    const stops = [[760, 1760], [1500, 1300], [2180, 1230], [1560, 620], [760, 1000]];
    const seg = Math.floor(t * stops.length) % stops.length;
    const f = (t * stops.length) % 1;
    const a = stops[seg], b = stops[(seg + 1) % stops.length];
    const ease = f * f * (3 - 2 * f);
    const cx = a[0] + (b[0] - a[0]) * ease, cy = a[1] + (b[1] - a[1]) * ease;
    return {
      x: clamp(cx - view.w / 2, 0, Math.max(0, WORLD.w - view.w)),
      y: clamp(cy - view.h / 2, 0, Math.max(0, WORLD.h - view.h)),
    };
  }
  const look = state.riding ? 90 : 42;
  const cx = state.player.x + Math.cos(state.player.heading) * look;
  const cy = state.player.y + Math.sin(state.player.heading) * look;
  return {
    x: clamp(cx - view.w / 2, 0, Math.max(0, WORLD.w - view.w)),
    y: clamp(cy - view.h / 2, 0, Math.max(0, WORLD.h - view.h)),
  };
}

function drawRouteGuide(cam) {
  if (state.target < 0 || state.mode === 'title') return;
  const l = LANDMARKS[state.target];
  const p = state.player;
  const d = dist(p.x, p.y, l.x + 90, l.y + 60);
  if (d < 130) return;
  const steps = Math.min(16, Math.floor(d / 64));
  for (let i = 1; i <= steps; i++) {
    const f = (i * 64) / d;
    const x = p.x + (l.x + 90 - p.x) * f, y = p.y + (l.y + 60 - p.y) * f;
    const pulse = 0.55 + Math.sin(state.time * 4 - i * 0.7) * 0.4;
    ctx.fillStyle = `rgba(255,184,77,${pulse})`;
    ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  void cam;
}

function render() {
  const cam = camera();
  const night = nightAmount();
  ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  ctx.fillStyle = '#79b657'; ctx.fillRect(0, 0, view.w, view.h);
  ctx.drawImage(terrain, cam.x, cam.y, view.w, view.h, 0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  drawRouteGuide(cam);

  // star-embers hover and sparkle
  for (const e of embers) {
    if (e.taken) continue;
    if (e.x < cam.x - 80 || e.x > cam.x + view.w + 80 || e.y < cam.y - 80 || e.y > cam.y + view.h + 80) continue;
    const bob = Math.sin(state.time * 2.4 + e.phase) * 6;
    const g = ctx.createRadialGradient(e.x, e.y - 22 + bob, 2, e.x, e.y - 22 + bob, 52);
    g.addColorStop(0, 'rgba(255,233,138,0.9)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y - 22 + bob, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.save(); ctx.translate(e.x, e.y - 22 + bob); ctx.rotate(state.time * 1.4 + e.phase);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 6 : 15, a = (i / 8) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // everything with height, painter-sorted by its feet
  const drawables = [];
  const inView = (x, y, m = 240) => x > cam.x - m && x < cam.x + view.w + m && y > cam.y - m && y < cam.y + view.h + m;
  for (const t of scenery.trees) if (inView(t.x, t.y)) drawables.push({ y: t.y, fn: () => drawTree(ctx, t, state.time) });
  for (const r of scenery.rocks) if (inView(r.x, r.y)) drawables.push({ y: r.y, fn: () => drawRock(ctx, r) });
  for (const h of scenery.houses) if (inView(h.x, h.y, 320)) drawables.push({ y: h.y + 30, fn: () => drawHouse(ctx, h, night) });
  LANDMARKS.forEach((l, i) => {
    if (inView(l.x, l.y, 520)) drawables.push({ y: l.y + 60, fn: () => drawLandmark(ctx, l, state.time, night) });
    const wx = l.x + 90, wy = l.y + 60;
    if (inView(wx, wy, 300)) {
      drawables.push({ y: wy + 14, fn: () => drawWaystone(ctx, wx, wy, state.lit[i], state.time, i === state.target) });
    }
  });
  for (const v of villagers) if (inView(v.x, v.y)) {
    drawables.push({ y: v.y + 12, fn: () => drawVillager(ctx, { ...v, talking: v.talking > 0 }, state.time) });
  }
  for (const d of deer) if (inView(d.x, d.y)) drawables.push({ y: d.y + 12, fn: () => drawDeer(ctx, d, state.time) });
  if (inView(state.cart.x, state.cart.y, 320)) {
    drawables.push({ y: state.cart.y + 22, fn: () => drawWindcart(ctx, state.cart, state.time, state.riding) });
  }
  if (state.mode !== 'title') {
    drawables.push({ y: state.player.y + 16, fn: () => drawTraveller(ctx, state.player, state.time) });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // landmark name plates when close, so the world reads at a glance
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    const d = dist(state.player.x, state.player.y, l.x, l.y);
    if (state.mode !== 'title' && d > 620) continue;
    if (!inView(l.x, l.y, 400)) continue;
    ctx.font = 'bold 21px Georgia, serif';
    const w = ctx.measureText(l.name).width;
    ctx.fillStyle = 'rgba(13,20,38,0.62)';
    ctx.beginPath(); ctx.roundRect(l.x - w / 2 - 12, l.y - 196, w + 24, 32, 9); ctx.fill();
    ctx.fillStyle = '#ffe3a1'; ctx.fillText(l.name, l.x, l.y - 173);
  }

  for (const q of particles) {
    ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1);
    ctx.fillStyle = q.color;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // birds cross the vale, tiny flapping silhouettes
  ctx.strokeStyle = 'rgba(40,50,70,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (const b of birds) {
    if (!inView(b.x, b.y, 60)) continue;
    const flap = Math.sin(state.time * 9 + b.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 11, b.y - flap);
    ctx.quadraticCurveTo(b.x - 3, b.y + 3, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 3, b.y + 3, b.x + 11, b.y - flap);
    ctx.stroke();
  }
  ctx.restore();

  // day / night grade, warm at dusk, deep blue at night, stars and fireflies
  const dusk = clamp(1 - Math.abs(night - 0.45) * 2.6, 0, 1);
  if (dusk > 0.02) {
    ctx.fillStyle = `rgba(255,130,60,${dusk * 0.16})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  if (night > 0.02) {
    ctx.fillStyle = `rgba(16,24,64,${night * 0.44})`;
    ctx.fillRect(0, 0, view.w, view.h);
    const srnd = mulberry(99);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const x = srnd() * view.w, y = srnd() * view.h * 0.55;
      ctx.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(state.time + i)));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    for (const f of fireflies) {
      const x = f.x + Math.sin(state.time * 0.7 + f.phase) * 26 - cam.x;
      const y = f.y + Math.cos(state.time * 0.9 + f.phase) * 18 - cam.y;
      if (x < 0 || y < 0 || x > view.w || y > view.h) continue;
      const glow = Math.max(0, Math.sin(state.time * 2 + f.phase * 3));
      ctx.fillStyle = `rgba(255,240,150,${night * glow * 0.9})`;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (state.rain > 0.02) {
    ctx.strokeStyle = `rgba(190,220,245,${state.rain * 0.55})`; ctx.lineWidth = 1.6;
    ctx.beginPath();
    const rrnd = mulberry(Math.floor(state.time * 24));
    for (let i = 0; i < 170 * state.rain; i++) {
      const x = rrnd() * view.w, y = rrnd() * view.h;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(70,90,120,${state.rain * 0.18})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

let hudTimer = 0;
function refreshHud(dt) {
  if (state.mode === 'title') return;
  hudTimer -= dt;
  $('stamina-bar').style.width = `${state.player.stamina * 100}%`;
  if (hudTimer <= 0) {
    hudTimer = 0.18;
    drawMinimap($('minimap'), state);
    const [icon, label] = clockLabel();
    $('clock-icon').textContent = icon;
    $('clock-text').textContent = `${label} · ${biomeAt(state.player.x, state.player.y)}`;
    let bearing = null;
    if (state.target >= 0) {
      const l = LANDMARKS[state.target];
      bearing = ((Math.atan2(l.x - state.player.x, -(l.y - state.player.y)) * 180) / Math.PI + 360) % 360;
    }
    updateCompass($('compass-strip'), state.player.heading, bearing);
  }
}

// Screenshot presets: deterministic scenes of the real game, e.g. ?shot=night
function applyShotPreset() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot || shot === 'title') { state.dayT = 0.47; state.time = 8; return; }
  startGame();
  state.toastUntil = 0; $('toast').hidden = true;
  if (shot === 'village') {
    state.dayT = 0.2; state.lit[0] = true; state.embers = 2;
    state.player.x = 735; state.player.y = 1848; state.player.heading = -0.7;
    state.cart.x = 1030; state.cart.y = 1895; state.cart.angle = -0.25;
  } else if (shot === 'map') {
    state.dayT = 0.24; state.lit[0] = true; state.lit[1] = true; state.embers = 3;
    state.player.x = 1180; state.player.y = 1900;
    state.mode = 'map'; $('map-screen').hidden = false;
    drawBigMap($('bigmap'), state);
    $('map-legend').innerHTML =
      '<span>✦ lit waystone (2/8)</span><span>● cold waystone</span>' +
      '<span style="color:#c94f6d">◎ next lantern: Pinewood Shrine</span>' +
      '<span>The golden track is the Lantern Road — the windcart flies along it.</span>';
  } else if (shot === 'night') {
    state.dayT = 0.78;
    state.lit = [true, true, true, true, true, false, true, false];
    state.embers = 2;
    state.player.x = 3150; state.player.y = 1160; state.player.heading = -0.9;
    state.cart.x = 2995; state.cart.y = 1270; state.cart.angle = -0.7;
  } else if (shot === 'lake') {
    state.dayT = 0.5; state.lit[0] = true; state.lit[1] = true; state.lit[4] = true;
    state.embers = 1;
    state.player.x = 2050; state.player.y = 1330; state.player.heading = 0.2;
    state.cart.x = 1960; state.cart.y = 1410; state.cart.angle = 0.15;
  }
  for (const l of LANDMARKS) state.discovered.add(l.id);
  $('place-banner').hidden = true;
  retarget(); refreshQuest();
  drawMinimap($('minimap'), state);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (state.mode !== 'map') update(dt);
  render();
  refreshHud(dt);
  requestAnimationFrame(frame);
}
applyShotPreset();
requestAnimationFrame(frame);

// A small handle for automated play-testing; harmless in normal play.
window.__embervale = { state, startGame, interact, LANDMARKS };
