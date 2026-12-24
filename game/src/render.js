// Isometric renderer: diamond terrain tiles by biome, curved roads with
// plank bridges, y-sorted sprites, a gold quest route, drifting clouds,
// day/night light, weather, and the objective beacon.

import { VIEW_W, VIEW_H, TILE, COLS, ROWS, ISO_X, ISO_Y, LANDMARKS, ROADS, landmarkById } from './config.js';
import { heightAt, biomeAt, isWater, ROAD_PATHS, SEA_LANE, SEA_LEVEL } from './world.js';
import { hash2, clamp, mixColor, dist } from './random.js';
import * as S from './sprites.js';

export function isoToScreen(G, x, y) {
  return {
    x: VIEW_W / 2 + ((x - G.cam.x) - (y - G.cam.y)) * ISO_X,
    y: VIEW_H / 2 + ((x - G.cam.x) + (y - G.cam.y)) * ISO_Y,
  };
}
export function screenToWorld(G, sx, sy) {
  const dx = (sx - VIEW_W / 2) / ISO_X;
  const dy = (sy - VIEW_H / 2) / ISO_Y;
  return { x: G.cam.x + (dx + dy) / 2, y: G.cam.y + (dy - dx) / 2 };
}
const onScreen = (p, m = 180) => p.x > -m && p.x < VIEW_W + m && p.y > -m && p.y < VIEW_H + m;

// Tiles pre-sorted back-to-front for the isometric painter's algorithm.
const TILE_ORDER = [];
for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) TILE_ORDER.push([tx, ty]);
TILE_ORDER.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));

const BIOME_COLORS = {
  deep: ['#1d5f7a', '#226a86'], water: ['#2e86a8', '#3593b5'],
  sand: ['#ecd9a8', '#e3cd94'], grass: ['#79b657', '#6cab4e'],
  forest: ['#5d9a52', '#548c4a'], highland: ['#8fb573', '#82a866'],
  rock: ['#9aa0a8', '#8d939d'], snow: ['#eef4f8', '#e2ecf2'],
};

function drawTerrain(ctx, G) {
  const hw = TILE * ISO_X, hh = TILE * ISO_Y;
  for (const [tx, ty] of TILE_ORDER) {
    const wx = tx * TILE + TILE / 2, wy = ty * TILE + TILE / 2;
    const p = isoToScreen(G, wx, wy);
    if (!onScreen(p, 90)) continue;
    const biome = biomeAt(wx, wy);
    const pair = BIOME_COLORS[biome];
    const vary = hash2(tx, ty, 41);
    let color = mixColor(pair[0], pair[1], vary);
    if (biome === 'water' || biome === 'deep') {
      const wave = Math.sin(G.time * 1.6 + (wx + wy) * 0.012) * 0.5 + 0.5;
      color = mixColor(pair[0], pair[1], wave * 0.8 + vary * 0.2);
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - hh);
    ctx.lineTo(p.x + hw, p.y);
    ctx.lineTo(p.x, p.y + hh);
    ctx.lineTo(p.x - hw, p.y);
    ctx.closePath();
    ctx.fill();
    // Foam edge where water meets land, sparkle where grass meets sun.
    if (biome === 'water' && hash2(tx, ty, 42) > 0.55) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      const fx = p.x + (hash2(tx, ty, 43) - 0.5) * 30;
      const fy = p.y + Math.sin(G.time * 2 + tx) * 2;
      ctx.beginPath(); ctx.moveTo(fx - 9, fy); ctx.quadraticCurveTo(fx, fy - 3, fx + 9, fy); ctx.stroke();
    } else if ((biome === 'grass' || biome === 'forest') && hash2(tx, ty, 44) > 0.72) {
      ctx.strokeStyle = 'rgba(46,90,40,0.55)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const gx = p.x + (hash2(tx, ty, 45 + i) - 0.5) * 34;
        const gy = p.y + (hash2(tx, ty, 48 + i) - 0.5) * 16;
        const sway = Math.sin(G.time * 2.2 + gx * 0.05) * 2;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + sway, gy - 7); ctx.stroke();
      }
    }
  }
}

function strokePath(ctx, G, pts, width, style, dash = null) {
  ctx.save();
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (const pt of pts) {
    const p = isoToScreen(G, pt.x, pt.y);
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawRoads(ctx, G) {
  for (const path of ROAD_PATHS) {
    strokePath(ctx, G, path, 30, 'rgba(146,116,78,0.85)');
    strokePath(ctx, G, path, 23, '#d9bd8a');
    strokePath(ctx, G, path, 23, 'rgba(255,244,214,0.35)', [2, 26]);
    // Plank bridges wherever the road crosses water.
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      if (!isWater((a.x + b.x) / 2, (a.y + b.y) / 2)) continue;
      const pa = isoToScreen(G, a.x, a.y), pb = isoToScreen(G, b.x, b.y);
      if (!onScreen(pa, 80)) continue;
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(70,48,28,0.8)'; ctx.lineWidth = 3;
      const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
      const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x) + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ang) * 14, my + Math.sin(ang) * 14);
      ctx.lineTo(mx - Math.cos(ang) * 14, my - Math.sin(ang) * 14);
      ctx.stroke();
    }
  }
  // The sailing lane, dotted across the bay.
  strokePath(ctx, G, SEA_LANE, 4, 'rgba(255,255,255,0.5)', [3, 14]);
}

// Gold quest route: along real roads (or the sea lane), from courier to target.
export function questRoute(G) {
  if (!G.questTarget) return [];
  const target = landmarkById(G.questTarget);
  const from = G.player;
  if (G.questTarget === 'ruins' || (G.mode === 'boat')) {
    return [{ x: from.x, y: from.y }, ...SEA_LANE, { x: target.x, y: target.y }];
  }
  // Breadth-first over the landmark road graph from the nearest landmark.
  const nearest = LANDMARKS.reduce((best, lm) =>
    dist(from.x, from.y, lm.x, lm.y) < dist(from.x, from.y, best.x, best.y) ? lm : best, LANDMARKS[0]);
  const prev = new Map([[nearest.id, null]]);
  const queue = [nearest.id];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === target.id) break;
    ROADS.forEach(([a, b], i) => {
      const next = a === cur ? b : b === cur ? a : null;
      if (next && !prev.has(next)) { prev.set(next, { from: cur, road: i }); queue.push(next); }
    });
  }
  if (!prev.has(target.id)) return [{ x: from.x, y: from.y }, { x: target.x, y: target.y }];
  const legs = [];
  let cur = target.id;
  while (prev.get(cur)) {
    const { from: f, road } = prev.get(cur);
    const path = ROAD_PATHS[road];
    legs.unshift(ROADS[road][0] === f ? path : [...path].reverse());
    cur = f;
  }
  return [{ x: from.x, y: from.y }, ...legs.flat(), { x: target.x, y: target.y }];
}

function drawRouteAndBeacon(ctx, G) {
  const route = G.route;
  if (route && route.length > 1 && G.state === 'play') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,196,64,0.95)';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([0.1, 21]);
    ctx.lineDashOffset = -G.time * 46;
    ctx.beginPath();
    route.forEach((pt, i) => {
      const p = isoToScreen(G, pt.x, pt.y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.restore();
  }
  if (!G.questTarget || G.state !== 'play') return;
  const lm = landmarkById(G.questTarget);
  const p = isoToScreen(G, lm.x, lm.y);
  if (!onScreen(p, 260)) return;
  const pulse = 1 + Math.sin(G.time * 3) * 0.12;
  const grad = ctx.createLinearGradient(p.x, p.y - 340, p.x, p.y);
  grad.addColorStop(0, 'rgba(255,205,80,0)');
  grad.addColorStop(1, 'rgba(255,205,80,0.5)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x - 13 * pulse, p.y);
  ctx.lineTo(p.x - 4, p.y - 340);
  ctx.lineTo(p.x + 4, p.y - 340);
  ctx.lineTo(p.x + 13 * pulse, p.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,80,0.9)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 56 * pulse, 21 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  const bob = Math.sin(G.time * 2.6) * 7;
  ctx.fillStyle = '#ffcf4d';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 196 + bob);
  ctx.lineTo(p.x - 15, p.y - 224 + bob);
  ctx.lineTo(p.x + 15, p.y - 224 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,10,0.8)'; ctx.lineWidth = 2; ctx.stroke();
}

const SCATTER_DRAW = {
  pine: S.drawPine, oak: S.drawOak, palm: S.drawPalm, rock: S.drawRock,
  peak: S.drawPeak, crystal: S.drawCrystal, flowers: S.drawFlowers,
};
const BUILDING_DRAW = { house: S.drawHouse, tent: S.drawTent, stable: S.drawStable, dock: S.drawDock };

function drawObjects(ctx, G) {
  const drawables = [];
  const push = (x, y, fn, boost = 0) => drawables.push({ key: x + y + boost, x, y, fn });
  for (const item of G.scatter) {
    const p = isoToScreen(G, item.x, item.y);
    if (onScreen(p, 150)) push(item.x, item.y, () => SCATTER_DRAW[item.kind](ctx, p.x, p.y, item.s, item.seed, G.time));
  }
  for (const b of G.buildings) {
    const p = isoToScreen(G, b.x, b.y);
    if (onScreen(p, 170)) push(b.x, b.y, () => BUILDING_DRAW[b.kind](ctx, p.x, p.y, b.s, b.seed, G.time));
  }
  for (const lm of LANDMARKS) {
    const p = isoToScreen(G, lm.x, lm.y);
    if (onScreen(p, 300)) push(lm.x, lm.y, () => S.drawLandmark(ctx, lm, p.x, p.y, G.time, G.lit.has(lm.id)));
  }
  G.shards.forEach((shard, i) => {
    if (shard.taken) return;
    const p = isoToScreen(G, shard.x, shard.y);
    if (onScreen(p, 90)) push(shard.x, shard.y, () => S.drawShard(ctx, p.x, p.y, G.time + i));
  });
  for (const npc of G.npcs) {
    const p = isoToScreen(G, npc.x, npc.y);
    if (onScreen(p, 90)) push(npc.x, npc.y, () => {
      S.drawCourier(ctx, p.x, p.y, { facing: npc.facing, walkPhase: npc.phase, moving: npc.moving, time: G.time, cloak: npc.color, npc: true });
      nameTag(ctx, p.x, p.y - 96, npc.name);
    });
  }
  for (const deer of G.deer) {
    const p = isoToScreen(G, deer.x, deer.y);
    if (onScreen(p, 110)) push(deer.x, deer.y, () =>
      S.drawDeer(ctx, p.x, p.y, { facing: deer.facing, phase: deer.phase, moving: deer.moving, time: G.time }));
  }
  // Horse and boat wait where they were left; the courier rides atop.
  if (G.mode !== 'horse') {
    const p = isoToScreen(G, G.horse.x, G.horse.y);
    if (onScreen(p, 140)) push(G.horse.x, G.horse.y, () =>
      S.drawHorse(ctx, p.x, p.y, { facing: G.horse.facing, phase: 0, moving: false, time: G.time }));
  }
  if (G.mode !== 'boat') {
    const p = isoToScreen(G, G.boat.x, G.boat.y);
    if (onScreen(p, 160)) push(G.boat.x, G.boat.y, () =>
      S.drawBoat(ctx, p.x, p.y, { facing: G.boat.facing, time: G.time, moving: false }));
  }
  const pp = isoToScreen(G, G.player.x, G.player.y);
  push(G.player.x, G.player.y, () => {
    if (G.mode === 'horse') {
      S.drawHorse(ctx, pp.x, pp.y, { facing: G.player.facing, phase: G.player.phase, moving: G.player.moving, time: G.time });
      S.drawCourier(ctx, pp.x - G.player.facing * 2, pp.y - 52, {
        facing: G.player.facing, walkPhase: 0, moving: false, hop: G.player.hop, time: G.time,
      });
    } else if (G.mode === 'boat') {
      S.drawBoat(ctx, pp.x, pp.y, { facing: G.player.facing, time: G.time, moving: G.player.moving });
      S.drawCourier(ctx, pp.x - G.player.facing * 26, pp.y - 16, {
        facing: G.player.facing, walkPhase: 0, moving: false, time: G.time,
      });
    } else {
      S.drawCourier(ctx, pp.x, pp.y, {
        facing: G.player.facing, walkPhase: G.player.phase, moving: G.player.moving,
        hop: G.player.hop, time: G.time,
      });
    }
  }, 5000); // the courier always reads over nearby canopies
  drawables.sort((a, b) => a.key - b.key);
  for (const d of drawables) d.fn();
}

export function nameTag(ctx, x, y, text) {
  ctx.save();
  ctx.font = '600 15px Georgia, serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(30,34,44,0.72)';
  roundRect(ctx, x - w / 2, y - 13, w, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLandmarkLabels(ctx, G) {
  for (const lm of LANDMARKS) {
    const p = isoToScreen(G, lm.x, lm.y);
    if (!onScreen(p, 120)) continue;
    const d = dist(G.player.x, G.player.y, lm.x, lm.y);
    if (d > 1150 && G.state === 'play') continue;
    const lift = lm.id === 'lighthouse' ? 252 : lm.id === 'castle' ? 228 : 196;
    nameTag(ctx, p.x, p.y - lift, `${lm.icon} ${lm.name}${G.lit.has(lm.id) ? ' ✦' : ''}`);
  }
}

function drawClouds(ctx, G) {
  for (let i = 0; i < 5; i++) {
    const speed = 9 + i * 2.2;
    const cx = ((hash2(i, 3, 61) * 2200 + G.time * speed) % 2400) - 560;
    const cy = 26 + hash2(i, 5, 62) * 170;
    const s = 0.5 + hash2(i, 7, 63) * 0.65;
    ctx.fillStyle = 'rgba(40,60,50,0.10)';
    ctx.beginPath(); ctx.ellipse(cx + 60, cy + 130, 120 * s, 26 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,252,246,${0.32 + G.daylight * 0.26})`;
    for (const [dx, dy, r] of [[0, 0, 52], [-46, 8, 38], [48, 9, 40], [6, -18, 40]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawParticles(ctx, G) {
  for (const pt of G.particles) {
    const p = isoToScreen(G, pt.x, pt.y);
    const a = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color.replace('A', String(a * 0.9));
    ctx.beginPath(); ctx.arc(p.x, p.y - pt.z, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  // Fireflies after dark, drifting petals by day.
  const n = 42;
  for (let i = 0; i < n; i++) {
    const wx = G.cam.x + Math.sin(i * 37.7 + G.time * 0.24) * 620;
    const wy = G.cam.y + Math.cos(i * 53.3 + G.time * 0.19) * 460;
    if (isWater(wx, wy)) continue;
    const p = isoToScreen(G, wx, wy);
    if (!onScreen(p, 30)) continue;
    if (G.daylight < 0.45) {
      const glow = 0.4 + Math.sin(G.time * 3 + i * 2.1) * 0.4;
      ctx.fillStyle = `rgba(255,230,150,${glow})`;
      ctx.beginPath(); ctx.arc(p.x, p.y - 26 - Math.sin(G.time + i) * 12, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(255,205,220,0.75)';
      ctx.beginPath(); ctx.arc(p.x, p.y - 40 - Math.sin(G.time * 1.4 + i) * 22, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawWeatherAndLight(ctx, G) {
  // Night tint and sunset warmth follow the sun.
  const night = clamp(1 - G.daylight, 0, 1);
  if (night > 0.02) {
    ctx.fillStyle = `rgba(16,24,58,${night * 0.50})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = hash2(i, 1, 71) * VIEW_W, sy = hash2(i, 2, 72) * VIEW_H * 0.55;
      const tw = 0.4 + Math.sin(G.time * 2 + i * 1.7) * 0.4;
      ctx.globalAlpha = night * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (G.sunset > 0.02) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, `rgba(255,140,70,${G.sunset * 0.20})`);
    grad.addColorStop(1, `rgba(255,90,90,${G.sunset * 0.08})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (G.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (hash2(i, 4, 81) * VIEW_W + G.time * 260) % VIEW_W;
      const ry = (hash2(i, 6, 82) * VIEW_H + G.time * 620) % VIEW_H;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,120,0.16)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Soft vignette keeps the eye on the courier.
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.52, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.98);
  vg.addColorStop(0, 'rgba(20,16,10,0)');
  vg.addColorStop(1, 'rgba(20,16,10,0.30)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function renderWorld(ctx, G) {
  // Sea backdrop beyond the island rim.
  const sea = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sea.addColorStop(0, '#2a7d9e');
  sea.addColorStop(1, '#1d5f7a');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTerrain(ctx, G);
  drawRoads(ctx, G);
  drawRouteAndBeacon(ctx, G);
  drawObjects(ctx, G);
  drawLandmarkLabels(ctx, G);
  drawParticles(ctx, G);
  drawClouds(ctx, G);
  drawWeatherAndLight(ctx, G);
}

export { SEA_LEVEL, heightAt };
