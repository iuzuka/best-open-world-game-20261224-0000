// The island of Aurelia Reach: seeded terrain, biomes, roads, and scatter.
// One hand-shaped landmass — a pinewood west, a crystal ridge north, an
// eastern lighthouse coast, a southern harbor bay, and a drowned temple isle.

import { WORLD_W, WORLD_H, TILE, COLS, ROWS, LANDMARKS, ROADS, landmarkById } from './config.js';
import { fbm, hash2, clamp, dist } from './random.js';

export const SEA_LEVEL = 0.30;
const gauss = (d, sigma) => Math.exp(-(d * d) / (2 * sigma * sigma));

// Elevation in [0,1]. Noise gives the hills; shaping gives the story:
// an island rim, a northern ridge, a harbor bay, and the ruins isle.
export function heightAt(x, y) {
  let h = 0.16 + fbm(x / 900, y / 900) * 0.62;
  // Island falloff: the Reach is ringed by sea.
  const ex = (x - WORLD_W / 2) / (WORLD_W * 0.52);
  const ey = (y - WORLD_H / 2) / (WORLD_H * 0.54);
  const rim = Math.sqrt(ex * ex + ey * ey);
  h -= Math.max(0, rim - 0.62) * 0.85;
  // Northern crystal ridge, running shrine -> observatory.
  const ridge = gauss(y - 480, 300);
  h += ridge * 0.30 * clamp((x - 1300) / 900, 0, 1);
  // Windmill hill and Thornkeep rise.
  h += gauss(dist(x, y, 1240, 860), 340) * 0.20;
  h += gauss(dist(x, y, 1820, 1460), 380) * 0.16;
  // Ember Harbor bay bites into the south-west coast.
  h -= gauss(dist(x, y, 520, 2560), 420) * 0.34;
  // The Sunken Ruins isle rises from the south-eastern bay.
  h += gauss(dist(x, y, 2620, 2220), 235) * 0.50;
  h -= gauss(dist(x, y, 2620, 2220), 620) * 0.10;
  // A navigable channel separates the ruins isle from the southern shore.
  h -= gauss(dist(x, y, 2420, 2470), 270) * 0.38;
  h -= gauss(dist(x, y, 2820, 2470), 270) * 0.34;
  // Flatten a buildable terrace under every landmark.
  for (const lm of LANDMARKS) {
    const d = dist(x, y, lm.x, lm.y);
    const r = lm.id === 'village' ? 300 : 210;
    if (d < r) {
      const target = lm.id === 'harbor' ? 0.36 : lm.id === 'ruins' ? 0.40 : 0.47;
      const t = clamp(1 - d / r, 0, 1);
      h = h * (1 - t * t * 0.92) + target * (t * t * 0.92);
    }
  }
  return clamp(h, 0, 1);
}

export function biomeAt(x, y) {
  const h = heightAt(x, y);
  if (h < SEA_LEVEL - 0.055) return 'deep';
  if (h < SEA_LEVEL) return 'water';
  if (h < SEA_LEVEL + 0.028) return 'sand';
  if (h > 0.70) return 'snow';
  if (h > 0.63) return 'rock';
  const forest = fbm(x / 620 + 31, y / 620 + 17);
  if (forest > 0.58 && h < 0.60) return 'forest';
  if (h > 0.52) return 'highland';
  return 'grass';
}

export const isWater = (x, y) => heightAt(x, y) < SEA_LEVEL;
export const isLand = (x, y) => heightAt(x, y) >= SEA_LEVEL;

// --- Roads: gentle quadratic curves between landmarks, sampled to points. ---
function roadCurve(a, b) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  const bend = (hash2(a.x, b.y, 5) - 0.5) * 0.34;
  const cx = mx - dy * bend, cy = my + dx * bend;
  const pts = [];
  const steps = Math.max(24, Math.floor(dist(a.x, a.y, b.x, b.y) / 26));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    pts.push({
      x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
      y: u * u * a.y + 2 * u * t * cy + t * t * b.y,
    });
  }
  return pts;
}

export const ROAD_PATHS = ROADS.map(([a, b]) => roadCurve(landmarkById(a), landmarkById(b)));

// Sailing lane from Ember Harbor to the Sunken Ruins (drawn on the map).
export const SEA_LANE = (() => {
  const waypoints = [[590, 2470], [900, 2540], [1500, 2560], [2050, 2500], [2380, 2420], [2560, 2380]];
  const pts = [];
  for (let s = 0; s < waypoints.length - 1; s++) {
    const [ax, ay] = waypoints[s], [bx, by] = waypoints[s + 1];
    for (let i = 0; i < 10; i++) pts.push({ x: ax + (bx - ax) * (i / 10), y: ay + (by - ay) * (i / 10) });
  }
  pts.push({ x: 2560, y: 2380 });
  return pts;
})();

const roadSamples = ROAD_PATHS.flat();
export function nearRoad(x, y, r = 46) {
  for (const p of roadSamples) {
    if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r && dist(x, y, p.x, p.y) < r) return true;
  }
  return false;
}
const nearLandmark = (x, y, r) => LANDMARKS.some((lm) => dist(x, y, lm.x, lm.y) < r);

// --- Scatter: trees, rocks, flowers, crystals — placed once, deterministically. ---
export function buildScatter() {
  const items = [];
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const x = tx * TILE + TILE / 2, y = ty * TILE + TILE / 2;
      const biome = biomeAt(x, y);
      const roll = hash2(tx, ty, 11);
      const jx = (hash2(tx, ty, 12) - 0.5) * 26;
      const jy = (hash2(tx, ty, 13) - 0.5) * 26;
      const px = x + jx, py = y + jy;
      if (nearRoad(px, py, 52) || nearLandmark(px, py, 120)) continue;
      if (biome === 'forest' && roll < 0.72) {
        items.push({ kind: hash2(tx, ty, 14) < 0.62 ? 'pine' : 'oak', x: px, y: py, s: 0.8 + hash2(tx, ty, 15) * 0.55, seed: hash2(tx, ty, 16) });
      } else if (biome === 'grass' && roll < 0.10) {
        items.push({ kind: 'oak', x: px, y: py, s: 0.75 + hash2(tx, ty, 15) * 0.4, seed: hash2(tx, ty, 16) });
      } else if (biome === 'grass' && roll < 0.22) {
        items.push({ kind: 'flowers', x: px, y: py, s: 1, seed: hash2(tx, ty, 16) });
      } else if ((biome === 'rock' || biome === 'highland') && roll < 0.07) {
        items.push({ kind: 'rock', x: px, y: py, s: 0.7 + hash2(tx, ty, 15) * 0.9, seed: hash2(tx, ty, 16) });
      } else if (biome === 'snow' && roll < 0.34) {
        items.push({ kind: 'peak', x: px, y: py, s: 0.75 + hash2(tx, ty, 15) * 0.75, seed: hash2(tx, ty, 16) });
      } else if (biome === 'sand' && roll < 0.07) {
        items.push({ kind: 'palm', x: px, y: py, s: 0.9 + hash2(tx, ty, 15) * 0.4, seed: hash2(tx, ty, 16) });
      }
    }
  }
  // Crystal clusters crown the northern ridge.
  for (let i = 0; i < 46; i++) {
    const x = 1750 + hash2(i, 3, 21) * 1450;
    const y = 300 + hash2(i, 7, 22) * 520;
    if (isLand(x, y) && !nearRoad(x, y, 60) && !nearLandmark(x, y, 150)) {
      items.push({ kind: 'crystal', x, y, s: 0.7 + hash2(i, 9, 23) * 1.1, seed: hash2(i, 5, 24) });
    }
  }
  return items;
}

// Houses and tents that make settlements read as places, not points.
export function buildBuildings() {
  const out = [];
  const ring = (cx, cy, n, r0, r1, kind, salt) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash2(i, salt, 31) * 0.7;
      const r = r0 + hash2(i, salt, 32) * (r1 - r0);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.82;
      if (isLand(x, y) && !nearRoad(x, y, 44)) {
        out.push({ kind, x, y, s: 0.85 + hash2(i, salt, 33) * 0.4, seed: hash2(i, salt, 34) });
      }
    }
  };
  const v = landmarkById('village'), h = landmarkById('harbor'), c = landmarkById('camp');
  ring(v.x, v.y, 16, 120, 275, 'house', 1);
  ring(h.x, h.y, 12, 100, 230, 'house', 2);
  ring(c.x, c.y, 7, 75, 160, 'tent', 3);
  out.push({ kind: 'stable', x: v.x + 150, y: v.y + 120, s: 1.15, seed: 0.4 });
  out.push({ kind: 'dock', x: h.x + 30, y: h.y + 190, s: 1.2, seed: 0.6 });
  out.push({ kind: 'dock', x: landmarkById('ruins').x - 40, y: landmarkById('ruins').y + 130, s: 1.1, seed: 0.8 });
  return out;
}

// Twelve star shards hidden where the grass sparkles — the collector's route.
export const SHARD_SPOTS = [
  [820, 1420], [1420, 1080], [1760, 760], [2380, 900], [2760, 1180],
  [3060, 1420], [2480, 1760], [1980, 1900], [1380, 1980], [900, 1900],
  [1050, 2050], [2560, 2300],
];

// Solid circles the courier cannot walk through (landmark cores, big trees
// are handled by scatter radius checks in main).
export function landmarkSolids() {
  return LANDMARKS.map((lm) => ({ x: lm.x, y: lm.y, r: lm.id === 'village' ? 46 : 58, id: lm.id }));
}
