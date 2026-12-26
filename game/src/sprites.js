// Every visible thing in Embervale is drawn with canvas paths here:
// trees, cottages, landmark buildings, the traveller and the windcart.
const TAU = Math.PI * 2;

export function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(20,34,20,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x + rx * 0.35, y, rx, ry, 0, 0, TAU); ctx.fill();
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.sway) * 2.2 * t.s;
  shadow(ctx, t.x, t.y, 30 * t.s, 10 * t.s);
  ctx.fillStyle = '#6e4a28';
  ctx.fillRect(t.x - 4 * t.s, t.y - 26 * t.s, 8 * t.s, 28 * t.s);
  if (t.kind === 'pine') {
    const greens = ['#2c5f43', '#35754f', '#40895c'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, top = t.y - (52 + i * 30) * t.s;
      ctx.fillStyle = greens[i]; ctx.beginPath();
      ctx.moveTo(t.x - w + sway * (i + 1) * 0.4, top + 34 * t.s);
      ctx.lineTo(t.x + sway * (i + 1) * 0.4, top);
      ctx.lineTo(t.x + w + sway * (i + 1) * 0.4, top + 34 * t.s);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const cols = t.kind === 'blossom'
      ? ['#e58bb5', '#f2a9c8', '#fbd0e2'] : ['#4d8f3e', '#5fa84a', '#7cc25e'];
    const puffs = [[0, -66, 38], [-30, -48, 27], [30, -48, 27], [-14, -82, 26], [16, -84, 24]];
    puffs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = cols[i % 3]; ctx.beginPath();
      ctx.arc(t.x + (dx + sway) * t.s, t.y + dy * t.s, r * t.s, 0, TAU); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,220,0.35)'; ctx.beginPath();
    ctx.arc(t.x + (-14 + sway) * t.s, t.y - 84 * t.s, 13 * t.s, 0, TAU); ctx.fill();
  }
}

export function drawRock(ctx, r) {
  shadow(ctx, r.x, r.y, 24 * r.s, 8 * r.s);
  ctx.fillStyle = '#8d97a3'; ctx.beginPath();
  ctx.moveTo(r.x - 24 * r.s, r.y);
  ctx.lineTo(r.x - 12 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 6 * r.s, r.y - 34 * r.s);
  ctx.lineTo(r.x + 24 * r.s, r.y - 12 * r.s);
  ctx.lineTo(r.x + 20 * r.s, r.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb8c2'; ctx.beginPath();
  ctx.moveTo(r.x - 12 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 6 * r.s, r.y - 34 * r.s);
  ctx.lineTo(r.x + 8 * r.s, r.y - 8 * r.s);
  ctx.lineTo(r.x - 6 * r.s, r.y - 6 * r.s); ctx.closePath(); ctx.fill();
}

export function drawHouse(ctx, h, night) {
  const s = h.s;
  shadow(ctx, h.x, h.y + 26 * s, 62 * s, 15 * s);
  ctx.fillStyle = '#f4e3c0'; ctx.fillRect(h.x - 46 * s, h.y - 34 * s, 92 * s, 62 * s);
  ctx.fillStyle = 'rgba(160,120,70,0.5)';
  for (let i = -3; i <= 3; i++) ctx.fillRect(h.x + i * 13 * s - 1.5, h.y - 34 * s, 3, 62 * s);
  ctx.fillStyle = h.roof; ctx.beginPath();
  ctx.moveTo(h.x - 58 * s, h.y - 32 * s); ctx.lineTo(h.x, h.y - 86 * s);
  ctx.lineTo(h.x + 58 * s, h.y - 32 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath();
  ctx.moveTo(h.x, h.y - 86 * s); ctx.lineTo(h.x + 58 * s, h.y - 32 * s);
  ctx.lineTo(h.x + 30 * s, h.y - 32 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(h.x - 10 * s, h.y - 8 * s, 20 * s, 36 * s);
  ctx.fillStyle = '#ffd98f'; ctx.beginPath(); ctx.arc(h.x + 5 * s, h.y + 10 * s, 2.6 * s, 0, TAU); ctx.fill();
  for (const dx of [-30, 30]) {
    ctx.fillStyle = night > 0.45 ? '#ffca6a' : '#9fd4e8';
    ctx.fillRect(h.x + (dx - 8) * s, h.y - 22 * s, 16 * s, 18 * s);
    ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 2.4 * s;
    ctx.strokeRect(h.x + (dx - 8) * s, h.y - 22 * s, 16 * s, 18 * s);
    ctx.beginPath();
    ctx.moveTo(h.x + dx * s, h.y - 22 * s); ctx.lineTo(h.x + dx * s, h.y - 4 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#9a8a7a'; ctx.fillRect(h.x + 26 * s, h.y - 78 * s, 13 * s, 30 * s);
}

function tower(ctx, x, y, w, h, roof) {
  ctx.fillStyle = '#cfd4da'; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = 'rgba(90,100,115,0.45)'; ctx.fillRect(x + w * 0.18, y - h, w * 0.32, h);
  ctx.fillStyle = roof; ctx.beginPath();
  ctx.moveTo(x - w * 0.72, y - h); ctx.lineTo(x, y - h - w * 1.05);
  ctx.lineTo(x + w * 0.72, y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffca6a'; ctx.fillRect(x - 5, y - h + 26, 10, 16);
}

export function drawLandmark(ctx, l, time, night) {
  const { x, y } = l;
  if (l.kind === 'castle') {
    shadow(ctx, x, y + 60, 190, 34, 0.28);
    ctx.fillStyle = '#bcc3cc'; ctx.fillRect(x - 130, y - 120, 260, 180);
    ctx.fillStyle = 'rgba(90,100,115,0.35)'; ctx.fillRect(x + 40, y - 120, 90, 180);
    for (let i = -6; i <= 6; i++) ctx.fillRect(x + i * 20 - 7, y - 138, 14, 20);
    tower(ctx, x - 150, y + 58, 62, 250, '#5a4a8c');
    tower(ctx, x + 150, y + 58, 62, 250, '#5a4a8c');
    tower(ctx, x, y - 96, 84, 190, '#6d5aa8');
    ctx.fillStyle = '#4a3421'; ctx.beginPath();
    ctx.arc(x, y + 60, 34, Math.PI, 0); ctx.fillRect(x - 34, y + 26, 68, 34); ctx.fill();
    ctx.fillStyle = '#ffd98f';
    for (const dx of [-84, -44, 44, 84]) ctx.fillRect(x + dx - 6, y - 66, 12, 20);
    const wave = Math.sin(time * 3) * 4;
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - 368); ctx.lineTo(x, y - 420); ctx.stroke();
    ctx.fillStyle = '#c94f6d'; ctx.beginPath();
    ctx.moveTo(x, y - 420); ctx.quadraticCurveTo(x + 30, y - 414 + wave, x + 58, y - 406 + wave);
    ctx.quadraticCurveTo(x + 28, y - 400, x, y - 394); ctx.closePath(); ctx.fill();
  } else if (l.kind === 'lighthouse') {
    shadow(ctx, x, y + 44, 90, 20, 0.28);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#e8eef2' : '#d2544a';
      const w0 = 62 - i * 7, w1 = 62 - (i + 1) * 7, y0 = y + 44 - i * 52;
      ctx.beginPath();
      ctx.moveTo(x - w0 / 2, y0); ctx.lineTo(x - w1 / 2, y0 - 52);
      ctx.lineTo(x + w1 / 2, y0 - 52); ctx.lineTo(x + w0 / 2, y0);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#33404f'; ctx.fillRect(x - 30, y - 240, 60, 26);
    ctx.fillStyle = night > 0.3 ? '#ffe9a8' : '#bfe6f2';
    ctx.fillRect(x - 18, y - 234, 36, 15);
    ctx.fillStyle = '#d2544a'; ctx.beginPath();
    ctx.moveTo(x - 38, y - 240); ctx.lineTo(x, y - 282); ctx.lineTo(x + 38, y - 240);
    ctx.closePath(); ctx.fill();
    if (night > 0.3) {
      const a = time * 0.55;
      const g = ctx.createRadialGradient(x, y - 226, 6, x, y - 226, 340);
      g.addColorStop(0, 'rgba(255,233,168,0.5)'); g.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(x, y - 226);
      ctx.lineTo(x + Math.cos(a - 0.16) * 340, y - 226 + Math.sin(a - 0.16) * 340);
      ctx.lineTo(x + Math.cos(a + 0.16) * 340, y - 226 + Math.sin(a + 0.16) * 340);
      ctx.closePath(); ctx.fill();
    }
  } else if (l.kind === 'mill') {
    shadow(ctx, x, y + 40, 86, 18);
    ctx.fillStyle = '#efe0c2'; ctx.beginPath();
    ctx.moveTo(x - 52, y + 40); ctx.lineTo(x - 34, y - 120);
    ctx.lineTo(x + 34, y - 120); ctx.lineTo(x + 52, y + 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a34'; ctx.beginPath();
    ctx.moveTo(x - 46, y - 118); ctx.lineTo(x, y - 168); ctx.lineTo(x + 46, y - 118);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a26'; ctx.fillRect(x - 13, y - 6, 26, 46);
    ctx.save(); ctx.translate(x, y - 128); ctx.rotate(time * 0.7);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#f7efdb'; ctx.fillRect(-4, -104, 30, 96);
      ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 3; ctx.strokeRect(-4, -104, 30, 96);
    }
    ctx.restore();
    ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(x, y - 128, 9, 0, TAU); ctx.fill();
  } else if (l.kind === 'shrine') {
    shadow(ctx, x, y + 30, 96, 18);
    ctx.fillStyle = '#a8b0b8'; ctx.fillRect(x - 86, y + 8, 172, 22);
    ctx.fillRect(x - 64, y - 12, 128, 20);
    for (const dx of [-52, 52]) { ctx.fillStyle = '#c3cad1'; ctx.fillRect(x + dx - 9, y - 108, 18, 98); }
    ctx.fillStyle = '#3f7d6b'; ctx.beginPath();
    ctx.moveTo(x - 96, y - 104);
    ctx.quadraticCurveTo(x, y - 158, x + 96, y - 104);
    ctx.quadraticCurveTo(x, y - 126, x - 96, y - 104); ctx.fill();
    ctx.fillStyle = '#ffd98f'; ctx.beginPath(); ctx.arc(x, y - 140, 8, 0, TAU); ctx.fill();
  } else if (l.kind === 'pier') {
    ctx.fillStyle = '#8a5f36'; ctx.fillRect(x - 130, y - 16, 260, 34);
    ctx.fillStyle = '#a57647';
    for (let i = -6; i <= 6; i++) ctx.fillRect(x + i * 20 - 8, y - 16, 15, 34);
    for (const dx of [-118, -40, 40, 118]) {
      ctx.fillStyle = '#6e4a28'; ctx.fillRect(x + dx - 5, y - 44, 10, 34);
      ctx.fillStyle = '#ffca6a'; ctx.beginPath(); ctx.arc(x + dx, y - 50, 7, 0, TAU); ctx.fill();
    }
    // a moored rowboat bobbing on the lake
    const bob = Math.sin(time * 1.6) * 3;
    ctx.fillStyle = '#b5523c'; ctx.beginPath();
    ctx.moveTo(x + 70, y + 52 + bob); ctx.lineTo(x + 168, y + 52 + bob);
    ctx.lineTo(x + 146, y + 78 + bob); ctx.lineTo(x + 90, y + 78 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e3c0'; ctx.fillRect(x + 92, y + 52 + bob, 56, 7);
  } else if (l.kind === 'camp') {
    for (const [dx, dy, col] of [[-90, 26, '#c96f3f'], [0, -6, '#b5523c'], [92, 30, '#c98f4a']]) {
      shadow(ctx, x + dx, y + dy + 30, 58, 13);
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(x + dx - 62, y + dy + 32); ctx.lineTo(x + dx, y + dy - 74);
      ctx.lineTo(x + dx + 62, y + dy + 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath();
      ctx.moveTo(x + dx, y + dy - 74); ctx.lineTo(x + dx + 62, y + dy + 32);
      ctx.lineTo(x + dx + 18, y + dy + 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a2c14'; ctx.beginPath();
      ctx.moveTo(x + dx - 15, y + dy + 32); ctx.lineTo(x + dx, y + dy - 16);
      ctx.lineTo(x + dx + 15, y + dy + 32); ctx.closePath(); ctx.fill();
    }
  } else if (l.kind === 'bridge') {
    for (const dx of [-128, 128]) {
      ctx.fillStyle = '#8d97a3'; ctx.fillRect(x + dx - 16, y - 64, 32, 96);
      ctx.fillStyle = '#aeb8c2'; ctx.fillRect(x + dx - 20, y - 76, 40, 14);
    }
  } else if (l.kind === 'village') {
    // the market well at the plaza heart
    shadow(ctx, x, y + 22, 52, 12);
    ctx.fillStyle = '#9aa4ae'; ctx.beginPath(); ctx.ellipse(x, y + 8, 44, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2e86b8'; ctx.beginPath(); ctx.ellipse(x, y + 4, 34, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(x - 40, y - 56, 8, 62); ctx.fillRect(x + 32, y - 56, 8, 62);
    ctx.fillStyle = '#b5523c'; ctx.beginPath();
    ctx.moveTo(x - 56, y - 52); ctx.lineTo(x, y - 92); ctx.lineTo(x + 56, y - 52);
    ctx.closePath(); ctx.fill();
  }
}

// A waystone lantern: dark stone when cold, a beacon once lit.
export function drawWaystone(ctx, x, y, lit, time, isTarget) {
  shadow(ctx, x, y + 14, 30, 9);
  ctx.fillStyle = '#7d8791'; ctx.beginPath();
  ctx.moveTo(x - 15, y + 14); ctx.lineTo(x - 10, y - 44);
  ctx.lineTo(x + 10, y - 44); ctx.lineTo(x + 15, y + 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#98a2ac'; ctx.fillRect(x - 17, y - 52, 34, 10);
  if (lit) {
    const flicker = 0.85 + Math.sin(time * 7 + x) * 0.15;
    const g = ctx.createRadialGradient(x, y - 66, 4, x, y - 66, 120 * flicker);
    g.addColorStop(0, 'rgba(255,214,120,0.85)');
    g.addColorStop(0.35, 'rgba(255,170,60,0.35)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 66, 120 * flicker, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
  } else {
    ctx.fillStyle = '#3c4652';
  }
  ctx.beginPath(); ctx.arc(x, y - 66, 13, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 13, y - 79, 26, 26);
  ctx.fillStyle = '#5a4632'; ctx.beginPath();
  ctx.moveTo(x - 19, y - 79); ctx.lineTo(x, y - 96); ctx.lineTo(x + 19, y - 79);
  ctx.closePath(); ctx.fill();
  if (isTarget && !lit) {
    const bob = Math.sin(time * 2.6) * 6;
    ctx.fillStyle = '#ffb84d'; ctx.beginPath();
    ctx.moveTo(x - 13, y - 128 + bob); ctx.lineTo(x + 13, y - 128 + bob);
    ctx.lineTo(x, y - 106 + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,184,77,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 16, 44 + Math.sin(time * 2.6) * 6, 14, 0, 0, TAU); ctx.stroke();
  }
}

export function drawTraveller(ctx, p, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(time * 2) * 1.2;
  const y = p.y - p.hop;
  shadow(ctx, p.x, p.y + 16, 20, 7, 0.3);
  const legSwing = p.moving ? Math.sin(p.walkPhase) * 9 : 0;
  ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - 5, y + 2 - bob); ctx.lineTo(p.x - 5 + legSwing * p.faceX, y + 16);
  ctx.moveTo(p.x + 5, y + 2 - bob); ctx.lineTo(p.x + 5 - legSwing * p.faceX, y + 16);
  ctx.stroke();
  // cloak
  const sway = Math.sin(time * 3 + p.walkPhase * 0.4) * 3;
  ctx.fillStyle = '#2e7d6b'; ctx.beginPath();
  ctx.moveTo(p.x - 15, y + 8 - bob);
  ctx.quadraticCurveTo(p.x - 17 - sway, y - 22 - bob, p.x, y - 30 - bob);
  ctx.quadraticCurveTo(p.x + 17 - sway, y - 22 - bob, p.x + 15, y + 8 - bob);
  ctx.quadraticCurveTo(p.x, y + 14 - bob, p.x - 15, y + 8 - bob); ctx.fill();
  ctx.fillStyle = '#3fa58c'; ctx.beginPath();
  ctx.ellipse(p.x, y - 16 - bob, 13, 16, 0, 0, TAU); ctx.fill();
  // head, hood and scarf
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(p.x, y - 38 - bob, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = '#256857'; ctx.beginPath();
  ctx.arc(p.x, y - 41 - bob, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(p.x - 12.5, y - 42 - bob, 25, 5);
  ctx.fillStyle = '#e8a13c'; ctx.fillRect(p.x - 11, y - 29 - bob, 22, 6);
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.arc(p.x + p.faceX * 4 - 3.5, y - 37 - bob, 1.7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + p.faceX * 4 + 3.5, y - 37 - bob, 1.7, 0, TAU); ctx.fill();
  // satchel and the hand lantern, swung toward the mouse
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(p.x - 18, y - 14 - bob, 11, 13);
  const lx = p.x + p.aimX * 30, ly = y - 8 - bob + p.aimY * 18;
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.x + p.faceX * 10, y - 16 - bob); ctx.lineTo(lx, ly - 8); ctx.stroke();
  const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
  g.addColorStop(0, 'rgba(255,220,140,0.8)'); g.addColorStop(1, 'rgba(255,180,70,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 66, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2.4; ctx.strokeRect(lx - 7, ly - 9, 14, 18);
}

export function drawVillager(ctx, v, time) {
  const bob = Math.abs(Math.sin(v.phase)) * 3;
  shadow(ctx, v.x, v.y + 13, 16, 6, 0.28);
  ctx.fillStyle = v.color; ctx.beginPath();
  ctx.moveTo(v.x - 12, v.y + 12 - bob);
  ctx.quadraticCurveTo(v.x - 13, v.y - 18 - bob, v.x, v.y - 24 - bob);
  ctx.quadraticCurveTo(v.x + 13, v.y - 18 - bob, v.x + 12, v.y + 12 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(v.x, v.y - 32 - bob, 9.5, 0, TAU); ctx.fill();
  ctx.fillStyle = v.hat; ctx.beginPath();
  ctx.ellipse(v.x, v.y - 39 - bob, 14, 4.5, 0, 0, TAU); ctx.fill();
  ctx.fillRect(v.x - 7, v.y - 50 - bob, 14, 11);
  if (v.talking) {
    ctx.fillStyle = 'rgba(253,246,227,0.95)';
    ctx.beginPath(); ctx.roundRect(v.x - 52, v.y - 96 - bob, 104, 30, 9); ctx.fill();
    ctx.fillStyle = '#3a2a12'; ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center'; ctx.fillText(v.line, v.x, v.y - 76 - bob);
  }
}

export function drawDeer(ctx, d, time) {
  const bob = d.moving ? Math.abs(Math.sin(d.phase)) * 3 : 0;
  shadow(ctx, d.x, d.y + 12, 26, 7, 0.26);
  ctx.strokeStyle = '#8a5f3d'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  const swing = d.moving ? Math.sin(d.phase) * 7 : 0;
  ctx.beginPath();
  ctx.moveTo(d.x - 14, d.y - 4); ctx.lineTo(d.x - 14 + swing, d.y + 12);
  ctx.moveTo(d.x + 14, d.y - 4); ctx.lineTo(d.x + 14 - swing, d.y + 12);
  ctx.stroke();
  ctx.fillStyle = '#b07a4a'; ctx.beginPath();
  ctx.ellipse(d.x, d.y - 12 - bob, 27, 15, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8d8bc';
  for (const [dx, dy] of [[-12, -16], [2, -10], [12, -18]]) {
    ctx.beginPath(); ctx.arc(d.x + dx, d.y + dy - bob, 3.4, 0, TAU); ctx.fill();
  }
  const hx = d.x + d.faceX * 30, hy = d.y - 34 - bob + (d.graze ? 14 : 0);
  ctx.strokeStyle = '#b07a4a'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(d.x + d.faceX * 18, d.y - 18 - bob); ctx.lineTo(hx, hy + 6); ctx.stroke();
  ctx.fillStyle = '#c08a54'; ctx.beginPath(); ctx.ellipse(hx, hy, 11, 8, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2.6;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(hx - 3, hy - 7);
    ctx.quadraticCurveTo(hx - 3 + s * 8, hy - 20, hx - 3 + s * 13, hy - 26);
    ctx.stroke();
  }
  ctx.fillStyle = '#33241a'; ctx.beginPath();
  ctx.arc(hx + d.faceX * 6, hy - 2, 1.8, 0, TAU); ctx.fill();
}

// The windcart: a sail-rigged cart the traveller can drive along the road.
export function drawWindcart(ctx, cart, time, occupied) {
  const { x, y, angle } = cart;
  shadow(ctx, x, y + 20, 52, 14, 0.3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  for (const [wx, wy] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) {
    ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(wx, wy, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
    const spin = cart.wheel + wx;
    ctx.beginPath();
    ctx.moveTo(wx + Math.cos(spin) * 10, wy + Math.sin(spin) * 10);
    ctx.lineTo(wx - Math.cos(spin) * 10, wy - Math.sin(spin) * 10);
    ctx.moveTo(wx + Math.cos(spin + 1.57) * 10, wy + Math.sin(spin + 1.57) * 10);
    ctx.lineTo(wx - Math.cos(spin + 1.57) * 10, wy - Math.sin(spin + 1.57) * 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#a57647'; ctx.beginPath(); ctx.roundRect(-46, -26, 92, 52, 10); ctx.fill();
  ctx.fillStyle = '#8a5f36'; ctx.beginPath(); ctx.roundRect(-46, -26, 92, 14, 7); ctx.fill();
  ctx.fillStyle = '#c94f6d'; ctx.fillRect(-40, -8, 26, 30); // cargo blanket
  ctx.fillStyle = '#e8a13c'; ctx.beginPath(); ctx.arc(-27, 7, 8, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -86); ctx.stroke();
  const billow = Math.sin(time * 2.4) * 7 + (occupied ? 10 : 2);
  ctx.fillStyle = '#f7efdb'; ctx.beginPath();
  ctx.moveTo(8, -84);
  ctx.quadraticCurveTo(8 + 44 + billow, -58, 8, -16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a13c'; ctx.beginPath();
  ctx.moveTo(8, -84); ctx.quadraticCurveTo(30 + billow * 0.6, -66, 8, -44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb84d'; ctx.beginPath(); ctx.arc(48, -18, 6, 0, TAU); ctx.fill();
  ctx.restore();
}
