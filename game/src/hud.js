// The minimap, the parchment map of the vale, and the compass strip.
// Both maps draw the same world data the game itself uses.
import { WORLD, LANDMARKS, ROAD, LAKES } from './world.js';

function paintMapBase(ctx, w, h) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.fillStyle = '#8fbf62'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4e8a4a'; ctx.fillRect(0, 0, 1180 * sx, 1280 * sy); // pinewood
  ctx.fillStyle = '#e6c47e'; ctx.fillRect(2580 * sx, 1520 * sy, w, h); // dunes
  ctx.fillStyle = '#eef3f6'; ctx.fillRect(2050 * sx, 0, w, 520 * sy); // snowfield
  ctx.fillStyle = '#b7d47e';
  ctx.beginPath(); ctx.ellipse(760 * sx, 1760 * sy, 320 * sx, 320 * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e86b8';
  for (const l of LAKES) {
    ctx.beginPath(); ctx.ellipse(l.x * sx, l.y * sy, l.rx * sx, l.ry * sy, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2e86b8'; ctx.lineWidth = Math.max(3, 90 * sx); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const x = (2520 + Math.sin(t * 5.2) * 150 - t * 260) * sx, y = (240 + t * 1240) * sy;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = Math.max(2.5, 30 * sx);
  ctx.lineJoin = 'round'; ctx.beginPath();
  ROAD.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x * sx, y * sy) : ctx.lineTo(x * sx, y * sy)));
  ctx.stroke();
  return { sx, sy };
}

function markLanterns(ctx, sx, sy, state, r) {
  LANDMARKS.forEach((l, i) => {
    const x = l.x * sx, y = l.y * sy;
    ctx.fillStyle = state.lit[i] ? '#ffb84d' : '#5a4632';
    ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (i === state.target && !state.lit[i]) {
      ctx.strokeStyle = '#c94f6d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
    }
  });
}

export function drawMinimap(canvas, state) {
  const ctx = canvas.getContext('2d');
  const { sx, sy } = paintMapBase(ctx, canvas.width, canvas.height);
  markLanterns(ctx, sx, sy, state, 4.5);
  const px = state.player.x * sx, py = state.player.y * sy;
  ctx.fillStyle = '#c94f6d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fdf6e3'; ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('N', canvas.width - 16, 17);
}

export function drawBigMap(canvas, state) {
  const ctx = canvas.getContext('2d');
  const { sx, sy } = paintMapBase(ctx, canvas.width, canvas.height);
  // parchment ageing over the painted vale
  ctx.fillStyle = 'rgba(214,178,110,0.18)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(138,90,30,0.5)'; ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  markLanterns(ctx, sx, sy, state, 8);
  ctx.textAlign = 'center';
  LANDMARKS.forEach((l, i) => {
    const x = l.x * sx, y = l.y * sy;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = 'rgba(242,226,186,0.85)';
    const w = ctx.measureText(l.name).width;
    ctx.fillRect(x - w / 2 - 5, y + 12, w + 10, 21);
    ctx.fillStyle = '#3a2a12';
    ctx.fillText(`${state.lit[i] ? '✦ ' : ''}${l.name}`, x, y + 28);
  });
  const px = state.player.x * sx, py = state.player.y * sy;
  ctx.fillStyle = '#c94f6d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.font = 'bold 14px Georgia, serif'; ctx.fillStyle = '#8c2440';
  ctx.fillText('YOU ARE HERE', px, py - 16);
  // compass rose
  const cx = canvas.width - 62, cy = 62;
  ctx.strokeStyle = '#8a5a1e'; ctx.fillStyle = '#8a5a1e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
    ctx.lineTo(cx + Math.cos(a + 0.32) * 10, cy + Math.sin(a + 0.32) * 10);
    ctx.lineTo(cx + Math.cos(a - 0.32) * 10, cy + Math.sin(a - 0.32) * 10);
    ctx.closePath(); ctx.fill();
  }
  ctx.font = 'bold 17px Georgia, serif'; ctx.fillText('N', cx, cy - 42);
  ctx.textAlign = 'left';
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function updateCompass(strip, heading, targetBearing) {
  // heading: radians the traveller faces (0 = east). Strip is 340px wide;
  // each compass point spans 90px, the needle sits at its centre.
  const deg = ((heading * 180) / Math.PI + 90 + 360) % 360; // 0 = north
  const pxPerDeg = 2;
  let html = '';
  for (let i = -8; i <= 8; i++) {
    const point = POINTS[((i % 8) + 8) % 8];
    const isTarget = targetBearing !== null &&
      Math.abs(((targetBearing - i * 45 + 540) % 360) - 180) < 23;
    html += `<span style="display:inline-block;width:${45 * pxPerDeg}px;text-align:center">${isTarget ? `<b>◆${point}</b>` : point}</span>`;
  }
  strip.innerHTML = html;
  // span i is centred at (i + 8) * 90 + 45 px; put the heading's point
  // under the needle at the strip's centre (170px).
  const offset = 170 - ((deg / 45 + 8) * 45 * pxPerDeg + 45 * pxPerDeg / 2);
  strip.style.transform = `translateX(${offset}px)`;
}
