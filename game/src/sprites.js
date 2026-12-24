// Hand-drawn canvas sprites: the courier, her horse and sailboat, nine
// landmarks, and the flora of the Reach. No images — every shape is code,
// shaded with a warm late-afternoon palette and soft contact shadows.

function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(24,32,24,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function lanternGlow(ctx, x, y, r, time, color = '255,190,90') {
  const flicker = 0.9 + Math.sin(time * 7 + x * 0.05) * 0.1;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * flicker);
  g.addColorStop(0, `rgba(${color},0.85)`);
  g.addColorStop(0.35, `rgba(${color},0.28)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
}

// --- Flora and terrain dressing ---
export function drawPine(ctx, x, y, s, seed, time) {
  shadow(ctx, x + 6 * s, y, 20 * s, 7 * s);
  const sway = Math.sin(time * 0.9 + seed * 20) * 1.6 * s;
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(x - 3 * s, y - 18 * s, 6 * s, 18 * s);
  const greens = ['#2c5f46', '#35704f', '#41835c'];
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, top = y - (34 + i * 22) * s, base = y - (12 + i * 20) * s;
    poly(ctx, [[x - w / 2 + sway * i * 0.4, base], [x + w / 2 + sway * i * 0.4, base], [x + sway * (i + 1) * 0.5, top]], greens[i]);
  }
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  ctx.beginPath(); ctx.arc(x + sway * 1.5, y - 82 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
}

export function drawOak(ctx, x, y, s, seed, time) {
  shadow(ctx, x + 7 * s, y, 24 * s, 8 * s);
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 3 * s, y - 22 * s, x - 2 * s, y - 38 * s); ctx.stroke();
  const sway = Math.sin(time * 0.8 + seed * 24) * 2 * s;
  const blobs = [[0, -56, 30], [-22, -44, 21], [22, -46, 22], [0, -74, 22]];
  const greens = ['#4d8a4a', '#5c9a52', '#6cab5c', '#7cba68'];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i];
    ctx.beginPath(); ctx.arc(x + dx * s + sway, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,214,120,0.85)';
  for (let i = 0; i < 5; i++) {
    const a = seed * 40 + i * 1.7;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 24 * s + sway, y - 56 * s + Math.sin(a) * 18 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawPalm(ctx, x, y, s, seed, time) {
  shadow(ctx, x + 8 * s, y, 20 * s, 6 * s);
  const lean = (seed - 0.5) * 22 * s;
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.4, y - 34 * s, x + lean, y - 58 * s); ctx.stroke();
  ctx.strokeStyle = '#3f9a63'; ctx.lineWidth = 4.5 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.sin(time + seed * 9) * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + lean, y - 58 * s);
    ctx.quadraticCurveTo(x + lean + Math.cos(a) * 26 * s, y - 58 * s + Math.sin(a) * 12 * s - 10 * s,
      x + lean + Math.cos(a) * 40 * s, y - 58 * s + Math.sin(a) * 20 * s + 8 * s);
    ctx.stroke();
  }
}

export function drawRock(ctx, x, y, s, seed) {
  shadow(ctx, x + 4 * s, y, 17 * s, 6 * s);
  poly(ctx, [[x - 17 * s, y], [x - 9 * s, y - 15 * s], [x + 3 * s, y - 21 * s], [x + 16 * s, y - 9 * s], [x + 18 * s, y]], '#8d929c');
  poly(ctx, [[x - 9 * s, y - 15 * s], [x + 3 * s, y - 21 * s], [x + 4 * s, y]], '#a7adb8');
  if (seed > 0.6) { ctx.fillStyle = '#e8edf2'; ctx.beginPath(); ctx.arc(x + 2 * s, y - 19 * s, 4 * s, 0, Math.PI * 2); ctx.fill(); }
}

export function drawPeak(ctx, x, y, s, seed) {
  shadow(ctx, x + 16 * s, y, 52 * s, 15 * s, 0.18);
  poly(ctx, [[x - 58 * s, y], [x, y - 118 * s], [x + 58 * s, y]], '#7d8aa0');
  poly(ctx, [[x, y - 118 * s], [x + 58 * s, y], [x + 8 * s, y]], '#67748c');
  poly(ctx, [[x - 17 * s, y - 84 * s], [x, y - 118 * s], [x + 17 * s, y - 84 * s], [x + 6 * s, y - 74 * s], [x - 4 * s, y - 80 * s]], '#f4f8fc');
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 42 * s); ctx.lineTo(x - 8 * s, y - 66 * s); ctx.stroke();
}

export function drawCrystal(ctx, x, y, s, seed, time) {
  shadow(ctx, x + 4 * s, y, 16 * s, 6 * s, 0.18);
  const pulse = 0.75 + Math.sin(time * 2 + seed * 30) * 0.25;
  lanternGlow(ctx, x, y - 26 * s, 42 * s, time, '140,220,255');
  const shards = [[0, 52, 11], [-15, 34, 8], [15, 38, 9]];
  for (const [dx, h, w] of shards) {
    poly(ctx, [[x + (dx - w) * s, y], [x + dx * s, y - h * s], [x + (dx + w) * s, y]], `rgba(120,205,245,${0.75 + pulse * 0.2})`);
    poly(ctx, [[x + dx * s, y - h * s], [x + (dx + w) * s, y], [x + dx * s, y]], 'rgba(200,240,255,0.8)');
  }
}

export function drawFlowers(ctx, x, y, s, seed, time) {
  const colors = ['#ff9db0', '#ffd166', '#c9a7ff', '#ffffff'];
  for (let i = 0; i < 7; i++) {
    const fx = x + Math.sin(seed * 90 + i * 2.4) * 20;
    const fy = y + Math.cos(seed * 70 + i * 1.9) * 8;
    ctx.strokeStyle = '#4d8a4a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.sin(time * 2 + i) * 1.5, fy - 7); ctx.stroke();
    ctx.fillStyle = colors[(i + Math.floor(seed * 10)) % 4];
    ctx.beginPath(); ctx.arc(fx, fy - 8, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// --- Buildings ---
function houseBody(ctx, x, y, s, wall, roof, seed) {
  shadow(ctx, x + 10 * s, y, 44 * s, 13 * s);
  poly(ctx, [[x - 34 * s, y], [x - 34 * s, y - 34 * s], [x + 10 * s, y - 46 * s], [x + 10 * s, y]], wall);
  poly(ctx, [[x + 10 * s, y], [x + 10 * s, y - 46 * s], [x + 38 * s, y - 34 * s], [x + 38 * s, y]], shade(wall, -18));
  poly(ctx, [[x - 40 * s, y - 32 * s], [x - 12 * s, y - 62 * s], [x + 16 * s, y - 50 * s], [x + 10 * s, y - 44 * s], [x - 34 * s, y - 32 * s]], roof);
  poly(ctx, [[x - 12 * s, y - 62 * s], [x + 16 * s, y - 50 * s], [x + 44 * s, y - 32 * s], [x + 38 * s, y - 32 * s], [x + 10 * s, y - 44 * s]], shade(roof, -22));
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(x - 6 * s, y - 24 * s, 11 * s, 24 * s);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - 26 * s, y - 26 * s, 9 * s, 9 * s);
  ctx.fillRect(x + 20 * s, y - 24 * s, 8 * s, 8 * s);
  if (seed > 0.45) { // chimney with a curl of smoke
    ctx.fillStyle = '#8d7a6a'; ctx.fillRect(x + 18 * s, y - 58 * s, 8 * s, 16 * s);
  }
}
function shade(hex, amt) {
  const p = (i) => Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) + amt));
  return `rgb(${p(1)},${p(3)},${p(5)})`;
}

export function drawHouse(ctx, x, y, s, seed) {
  const walls = ['#f3e2c2', '#eed9b8', '#f6ead2', '#e8d3ae'];
  const roofs = ['#b5543c', '#9c4a38', '#c96a45', '#7a8b5a'];
  houseBody(ctx, x, y, s, walls[Math.floor(seed * 4) % 4], roofs[Math.floor(seed * 7) % 4], seed);
}

export function drawTent(ctx, x, y, s, seed) {
  shadow(ctx, x + 6 * s, y, 30 * s, 9 * s);
  poly(ctx, [[x - 30 * s, y], [x, y - 40 * s], [x + 30 * s, y]], seed > 0.5 ? '#c98a4b' : '#a8b07a');
  poly(ctx, [[x, y - 40 * s], [x + 30 * s, y], [x + 4 * s, y]], 'rgba(0,0,0,0.16)');
  poly(ctx, [[x - 8 * s, y], [x, y - 24 * s], [x + 8 * s, y]], '#4a3826');
}

export function drawStable(ctx, x, y, s) {
  houseBody(ctx, x, y, s * 1.25, '#e3cda4', '#8a5a3c', 0.2);
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x - 34 * s, y - 30 * s, 30 * s, 30 * s);
  ctx.strokeStyle = '#d9b878'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(x + 24 * s, y - 44 * s, 9 * s, 0, Math.PI * 2); ctx.stroke();
}

export function drawDock(ctx, x, y, s) {
  ctx.fillStyle = '#8a6a44';
  poly(ctx, [[x - 46 * s, y - 8 * s], [x + 52 * s, y - 20 * s], [x + 58 * s, y - 4 * s], [x - 40 * s, y + 8 * s]], '#9a764e');
  ctx.strokeStyle = 'rgba(70,48,28,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(x + (-42 + t * 96) * s, y + (-7 - t * 11) * s);
    ctx.lineTo(x + (-36 + t * 96) * s, y + (7 - t * 11) * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4e30';
  for (const dx of [-40, 0, 48]) ctx.fillRect(x + dx * s, y - 16 * s, 6 * s, 22 * s);
  lanternGlow(ctx, x + 52 * s, y - 34 * s, 30 * s, 0);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(x + 50 * s, y - 34 * s, 4 * s, 20 * s);
}

// --- The nine landmarks, each with its festival lantern ---
export function drawLandmark(ctx, lm, x, y, time, lit) {
  const s = 1.35;
  if (lm.id === 'village') {
    houseBody(ctx, x, y, s * 1.5, '#f6ead2', '#b5543c', 0.9);
    ctx.fillStyle = '#7a4a2e'; ctx.fillRect(x - 3, y - 128, 6, 44);
    poly(ctx, [[x + 3, y - 128], [x + 44, y - 118], [x + 3, y - 106]], '#e8873a');
    lanternGlow(ctx, x - 62, y - 58, lit ? 90 : 44, time);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(x - 64, y - 58, 4, 58);
  } else if (lm.id === 'windmill') {
    shadow(ctx, x + 14, y, 46, 14);
    poly(ctx, [[x - 30, y], [x - 20, y - 118], [x + 20, y - 118], [x + 30, y]], '#efe3cc');
    poly(ctx, [[x + 20, y - 118], [x + 30, y], [x + 6, y]], '#ddcdaa');
    poly(ctx, [[x - 28, y - 116], [x, y - 146], [x + 28, y - 116]], '#9c4a38');
    ctx.fillStyle = '#5a3d28'; ctx.fillRect(x - 8, y - 30, 16, 30);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 14, y - 84, 10, 12); ctx.fillRect(x + 6, y - 60, 10, 12);
    const a = time * 0.55;
    ctx.strokeStyle = '#f6ead2'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ang = a + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(x, y - 122);
      ctx.lineTo(x + Math.cos(ang) * 58, y - 122 + Math.sin(ang) * 58); ctx.stroke();
      ctx.fillStyle = 'rgba(246,234,210,0.85)';
      const ex = x + Math.cos(ang) * 58, ey = y - 122 + Math.sin(ang) * 58;
      poly(ctx, [[ex, ey], [ex - Math.sin(ang) * 20, ey + Math.cos(ang) * 20],  [x + Math.cos(ang) * 27, y - 122 + Math.sin(ang) * 27]], 'rgba(246,234,210,0.8)');
    }
    ctx.fillStyle = '#7a4a2e'; ctx.beginPath(); ctx.arc(x, y - 122, 8, 0, Math.PI * 2); ctx.fill();
    if (lit) lanternGlow(ctx, x, y - 152, 80, time);
  } else if (lm.id === 'shrine') {
    shadow(ctx, x + 12, y, 62, 16);
    for (const dx of [-52, 52]) {
      ctx.fillStyle = '#9aa3b0'; ctx.fillRect(x + dx - 10, y - 104, 20, 104);
      ctx.fillStyle = '#7d8794'; ctx.fillRect(x + dx + 2, y - 104, 8, 104);
      ctx.fillStyle = '#b8c1cc'; ctx.fillRect(x + dx - 15, y - 116, 30, 14);
    }
    ctx.fillStyle = '#9aa3b0'; ctx.fillRect(x - 74, y - 132, 148, 18);
    ctx.fillStyle = '#7d8794'; ctx.fillRect(x - 74, y - 120, 148, 6);
    const bob = Math.sin(time * 1.6) * 6;
    lanternGlow(ctx, x, y - 66 + bob, lit ? 110 : 56, time, '140,220,255');
    poly(ctx, [[x - 16, y - 66 + bob], [x, y - 104 + bob], [x + 16, y - 66 + bob], [x, y - 34 + bob]], 'rgba(150,225,255,0.92)');
    poly(ctx, [[x, y - 104 + bob], [x + 16, y - 66 + bob], [x, y - 34 + bob]], 'rgba(220,248,255,0.9)');
    drawCrystal(ctx, x - 92, y + 6, 0.9, 0.3, time);
    drawCrystal(ctx, x + 94, y + 10, 1.1, 0.7, time);
  } else if (lm.id === 'observatory') {
    shadow(ctx, x + 14, y, 50, 15);
    poly(ctx, [[x - 36, y], [x - 30, y - 108], [x + 30, y - 108], [x + 36, y]], '#cfc4ae');
    poly(ctx, [[x + 30, y - 108], [x + 36, y], [x + 10, y]], '#b3a78e');
    ctx.fillStyle = '#8a6a3c';
    ctx.beginPath(); ctx.arc(x, y - 108, 40, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c9973f';
    ctx.beginPath(); ctx.arc(x - 8, y - 112, 32, Math.PI, 0); ctx.fill();
    ctx.save();
    ctx.translate(x + 16, y - 138); ctx.rotate(-0.62);
    ctx.fillStyle = '#5a4a7a'; ctx.fillRect(0, -7, 74, 14);
    ctx.fillStyle = '#c9973f'; ctx.fillRect(62, -9, 14, 18);
    ctx.restore();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x - 20, y - 78, 11, 14); ctx.fillRect(x + 12, y - 56, 11, 14);
    ctx.fillStyle = '#5a3d28'; ctx.fillRect(x - 8, y - 32, 16, 32);
    if (lit) lanternGlow(ctx, x, y - 158, 86, time, '201,184,255');
  } else if (lm.id === 'lighthouse') {
    shadow(ctx, x + 14, y, 44, 13);
    const bands = ['#f2ede2', '#d94f3d', '#f2ede2', '#d94f3d', '#f2ede2'];
    for (let i = 0; i < 5; i++) {
      const y0 = y - i * 34, w0 = 30 - i * 3.4, w1 = 30 - (i + 1) * 3.4;
      poly(ctx, [[x - w0, y0], [x - w1, y0 - 34], [x + w1, y0 - 34], [x + w0, y0]], bands[i]);
      poly(ctx, [[x + w1, y0 - 34], [x + w0, y0], [x + 6, y0]], 'rgba(0,0,0,0.13)');
    }
    ctx.fillStyle = '#3d4450'; ctx.fillRect(x - 20, y - 186, 40, 10);
    ctx.fillStyle = '#2e343e'; poly(ctx, [[x - 16, y - 196], [x, y - 216], [x + 16, y - 196]], '#2e343e');
    lanternGlow(ctx, x, y - 186, lit ? 130 : 54, time);
    ctx.fillStyle = '#5a3d28'; ctx.fillRect(x - 8, y - 30, 16, 30);
    drawRock(ctx, x - 58, y + 8, 1.5, 0.8);
    drawRock(ctx, x + 62, y + 12, 1.2, 0.4);
  } else if (lm.id === 'harbor') {
    houseBody(ctx, x, y, s * 1.45, '#e8dcc0', '#2e7a8b', 0.7);
    ctx.fillStyle = '#8a6a44';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 84 + (i % 2) * 26, y - 22 - Math.floor(i / 2) * 24, 24, 22);
    ctx.strokeStyle = 'rgba(70,48,28,0.7)'; ctx.lineWidth = 2;
    ctx.strokeRect(x - 84, y - 46, 24, 22); ctx.strokeRect(x - 58, y - 46, 24, 22);
    ctx.fillStyle = '#6b4e30'; ctx.fillRect(x + 66, y - 108, 5, 108);
    poly(ctx, [[x + 71, y - 104], [x + 108, y - 84], [x + 71, y - 62]], '#f2ede2');
    if (lit) lanternGlow(ctx, x + 68, y - 118, 84, time, '122,208,195');
  } else if (lm.id === 'ruins') {
    shadow(ctx, x + 12, y, 78, 18);
    const cols = [[-78, 96], [-40, 128], [40, 118], [78, 78]];
    for (const [dx, h] of cols) {
      ctx.fillStyle = '#cfc8b4'; ctx.fillRect(x + dx - 11, y - h, 22, h);
      ctx.fillStyle = '#a89f88'; ctx.fillRect(x + dx + 3, y - h, 8, h);
      ctx.fillStyle = '#e2dcc8'; ctx.fillRect(x + dx - 16, y - h - 10, 32, 12);
      ctx.fillStyle = '#7a9a5a'; ctx.fillRect(x + dx - 11, y - h * 0.55, 22, 7);
    }
    ctx.fillStyle = '#cfc8b4'; ctx.fillRect(x - 96, y - 146, 120, 16);
    poly(ctx, [[x + 24, y - 146], [x + 96, y - 128], [x + 96, y - 112], [x + 24, y - 130]], '#b8b09a');
    ctx.fillStyle = '#8d8470'; ctx.fillRect(x - 26, y - 34, 52, 34);
    lanternGlow(ctx, x, y - 58, lit ? 150 : 62, time, '255,217,122');
    drawCrystal(ctx, x - 116, y + 14, 0.8, 0.5, time);
    drawCrystal(ctx, x + 118, y + 16, 0.9, 0.2, time);
  } else if (lm.id === 'castle') {
    shadow(ctx, x + 18, y, 84, 20);
    poly(ctx, [[x - 52, y], [x - 52, y - 128], [x + 52, y - 128], [x + 52, y]], '#b9bcc4');
    poly(ctx, [[x + 52, y - 128], [x + 52, y], [x + 14, y]], '#9aa0ac');
    for (const dx of [-70, 70]) {
      poly(ctx, [[x + dx - 24, y], [x + dx - 24, y - 158], [x + dx + 24, y - 158], [x + dx + 24, y]], '#c6c9d1');
      poly(ctx, [[x + dx - 30, y - 156], [x + dx, y - 196], [x + dx + 30, y - 156]], '#5a6fc9');
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + dx - 5, y - 122, 10, 16);
      poly(ctx, [[x + dx, y - 196], [x + dx + 30, y - 188], [x + dx, y - 178]], '#e8873a');
    }
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#9aa0ac'; ctx.fillRect(x - 50 + i * 22, y - 142, 13, 16); }
    ctx.fillStyle = '#3d4450';
    ctx.beginPath(); ctx.arc(x, y - 34, 19, Math.PI, 0); ctx.fillRect(x - 19, y - 34, 38, 34); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 34, y - 96, 10, 15); ctx.fillRect(x + 24, y - 96, 10, 15);
    ctx.fillRect(x - 5, y - 112, 10, 15);
    // Amber banner and brick courses on the keep face.
    poly(ctx, [[x - 13, y - 88], [x + 13, y - 88], [x + 13, y - 52], [x, y - 42], [x - 13, y - 52]], '#e8873a');
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(x, y - 72, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,128,140,0.55)'; ctx.lineWidth = 2;
    for (const yy of [-118, -100, -34, -16]) {
      ctx.beginPath(); ctx.moveTo(x - 50, y + yy); ctx.lineTo(x + 50, y + yy); ctx.stroke();
    }
    lanternGlow(ctx, x, y - 160, lit ? 90 : 40, time);
  } else if (lm.id === 'camp') {
    drawTent(ctx, x - 56, y, 1.3, 0.8);
    drawTent(ctx, x + 62, y - 6, 1.15, 0.3);
    drawTent(ctx, x + 6, y - 34, 1.0, 0.6);
    const fl = 1 + Math.sin(time * 11) * 0.16;
    lanternGlow(ctx, x, y - 16, 66, time, '255,150,70');
    poly(ctx, [[x - 11, y], [x, y - 34 * fl], [x + 11, y]], '#f08a3c');
    poly(ctx, [[x - 6, y], [x, y - 22 * fl], [x + 6, y]], '#ffd166');
    ctx.strokeStyle = '#5a3d28'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 16, y + 2); ctx.lineTo(x + 16, y - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 14, y - 5); ctx.lineTo(x + 15, y + 3); ctx.stroke();
  }
}

// --- People and animals ---
export function drawCourier(ctx, x, y, opts) {
  const { facing = 1, walkPhase = 0, moving = false, hop = 0, time = 0, cloak = '#1f7a7d', skin = '#f2c49b', npc = false } = opts;
  shadow(ctx, x, y, 17, 6);
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4 : Math.sin(time * 2.2) * 1.2;
  const base = y - hop - bob;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(facing, 1);
  // legs
  const swing = moving ? Math.sin(walkPhase) * 11 : 0;
  ctx.strokeStyle = '#4a3b5a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(swing, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-swing, -2); ctx.stroke();
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(swing - 4, -5, 11, 5); ctx.fillRect(-swing - 4, -5, 11, 5);
  // cloak, fluttering behind
  const flutter = Math.sin(time * 6 + walkPhase) * (moving ? 5 : 2);
  poly(ctx, [[-4, -58], [-20 - flutter, -16], [-8, -14], [8, -18], [10, -56]], cloak);
  poly(ctx, [[-4, -58], [10, -56], [12, -30], [0, -26]], shade(cloak.startsWith('#') ? cloak : '#1f7a7d', 16));
  // satchel with the festival ledger
  ctx.fillStyle = '#c98a4b'; ctx.fillRect(-14, -40, 15, 13);
  ctx.fillStyle = '#f2e3a1'; ctx.fillRect(-12, -44, 11, 6);
  // arm + lantern
  ctx.strokeStyle = cloak; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(17, -38); ctx.stroke();
  if (!npc) {
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(17, -38); ctx.lineTo(20, -30); ctx.stroke();
    lanternGlow(ctx, 21, -22, 52, time);
    ctx.fillStyle = '#8a6a3c'; ctx.fillRect(15, -31, 12, 17);
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(17.5, -28, 7, 11);
  }
  // head, hood, amber scarf
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(2, -66, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = cloak;
  ctx.beginPath(); ctx.arc(0, -69, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  poly(ctx, [[-12, -72], [-20, -52], [-6, -58]], cloak);
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath(); ctx.arc(7, -66, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8873a';
  ctx.fillRect(-8, -57, 19, 6);
  poly(ctx, [[-6, -52], [-16 - flutter, -34], [-3, -38]], '#e8873a');
  ctx.restore();
}

export function drawHorse(ctx, x, y, opts) {
  const { facing = 1, phase = 0, moving = false, time = 0 } = opts;
  shadow(ctx, x, y, 44, 11);
  const bob = moving ? Math.abs(Math.sin(phase)) * 5 : Math.sin(time * 1.8) * 1.4;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing, 1);
  const legSwing = moving ? Math.sin(phase) * 17 : 0;
  ctx.strokeStyle = '#7a5238'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  const legs = [[-30, legSwing], [-22, -legSwing], [26, -legSwing], [34, legSwing]];
  for (const [lx, sw] of legs) {
    ctx.beginPath(); ctx.moveTo(lx, -34); ctx.lineTo(lx + sw, -2); ctx.stroke();
  }
  ctx.fillStyle = '#3d2c20';
  for (const [lx, sw] of legs) ctx.fillRect(lx + sw - 4, -5, 10, 5);
  // tail and body
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-42, -58);
  ctx.quadraticCurveTo(-58, -42 + Math.sin(time * 3) * 4, -52, -18); ctx.stroke();
  ctx.fillStyle = '#96684a';
  ctx.beginPath(); ctx.ellipse(0, -50, 46, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a87858';
  ctx.beginPath(); ctx.ellipse(-4, -56, 38, 15, 0, 0, Math.PI * 2); ctx.fill();
  // neck and head
  poly(ctx, [[30, -64], [52, -88], [66, -80], [48, -48]], '#96684a');
  poly(ctx, [[52, -90], [78, -76], [80, -64], [60, -64], [48, -78]], '#a87858');
  poly(ctx, [[50, -92], [56, -104], [62, -90]], '#7a5238');
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath(); ctx.arc(64, -78, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(77, -67, 2.2, 0, Math.PI * 2); ctx.fill();
  // mane
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(48, -96); ctx.quadraticCurveTo(34, -78, 30, -58); ctx.stroke();
  // saddle blanket in guild amber
  poly(ctx, [[-16, -70], [16, -70], [12, -44], [-12, -44]], '#e8873a');
  poly(ctx, [[-16, -70], [16, -70], [14, -60], [-14, -60]], '#c96a2e');
  ctx.fillStyle = '#6b4630'; ctx.fillRect(-11, -76, 24, 9);
  ctx.restore();
}

export function drawBoat(ctx, x, y, opts) {
  const { facing = 1, time = 0, moving = false } = opts;
  const bob = Math.sin(time * 1.7) * 3;
  const tilt = Math.sin(time * 1.3) * 0.03 + (moving ? 0.02 : 0);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(tilt * facing);
  ctx.scale(facing, 1);
  // wake foam
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 12, 58, 11, 0, 0, Math.PI * 2); ctx.stroke();
  // hull
  poly(ctx, [[-58, -6], [58, -6], [40, 14], [-38, 14]], '#8a5a3c');
  poly(ctx, [[-58, -6], [58, -6], [52, 2], [-50, 2]], '#a87858');
  ctx.fillStyle = '#2e7a8b'; ctx.fillRect(-52, -12, 104, 7);
  // mast and sail with the lantern emblem
  ctx.fillStyle = '#6b4630'; ctx.fillRect(-3, -104, 6, 98);
  const belly = moving ? 16 : 8;
  ctx.fillStyle = '#f6ead2';
  ctx.beginPath();
  ctx.moveTo(4, -100);
  ctx.quadraticCurveTo(38 + belly, -64, 4, -20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8873a';
  ctx.beginPath(); ctx.arc(18, -58, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(18, -58, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(-6, -96);
  ctx.quadraticCurveTo(-34, -62, -6, -22);
  ctx.closePath(); ctx.fill();
  poly(ctx, [[0, -104], [30, -98], [0, -90]], '#e8873a');
  lanternGlow(ctx, 52, -26, 40, time);
  ctx.restore();
}

export function drawDeer(ctx, x, y, opts) {
  const { facing = 1, phase = 0, moving = false, time = 0 } = opts;
  shadow(ctx, x, y, 26, 8, 0.18);
  const bob = moving ? Math.abs(Math.sin(phase)) * 4 : 0;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing, 1);
  const sw = moving ? Math.sin(phase) * 12 : 0;
  ctx.strokeStyle = '#9a7250'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [lx, s2] of [[-16, sw], [-10, -sw], [14, -sw], [19, sw]]) {
    ctx.beginPath(); ctx.moveTo(lx, -22); ctx.lineTo(lx + s2, -1); ctx.stroke();
  }
  ctx.fillStyle = '#b08860';
  ctx.beginPath(); ctx.ellipse(0, -32, 27, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2e3d0';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-14 + i * 7, -36 + (i % 2) * 6, 2.4, 0, Math.PI * 2); ctx.fill(); }
  poly(ctx, [[18, -42], [32, -58], [40, -52], [28, -32]], '#b08860');
  ctx.beginPath(); ctx.ellipse(38, -54, 10, 7, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3;
  for (const s2 of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(34, -60);
    ctx.quadraticCurveTo(30 + s2 * 6, -74, 24 + s2 * 10, -80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30 + s2 * 4, -70); ctx.lineTo(26 + s2 * 12, -72); ctx.stroke();
  }
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath(); ctx.arc(41, -55, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawShard(ctx, x, y, time) {
  const bob = Math.sin(time * 2.4 + x * 0.02) * 5;
  lanternGlow(ctx, x, y - 26 + bob, 44, time, '255,230,150');
  ctx.save();
  ctx.translate(x, y - 26 + bob);
  ctx.rotate(Math.sin(time * 1.8) * 0.25);
  poly(ctx, [[0, -17], [5, -5], [17, 0], [5, 5], [0, 17], [-5, 5], [-17, 0], [-5, -5]], '#ffd166');
  poly(ctx, [[0, -9], [3, -3], [9, 0], [3, 3], [0, 9], [-3, 3], [-9, 0], [-3, -3]], '#fff3cf');
  ctx.restore();
  shadow(ctx, x, y, 13, 4, 0.16);
}
