// Deterministic seeded randomness: the island is the same every visit,
// and every screenshot renders the identical world.

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Stable 2D hash in [0,1) for scatter placement (trees, flowers, rocks).
export function hash2(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  h = (h ^ (h >> 16)) >>> 0;
  return h / 4294967296;
}

// Smooth value noise over a coarse lattice, bilinear with smoothstep easing.
const LATTICE = 9;
const lattice = [];
{
  const rng = makeRng(20261224);
  for (let i = 0; i < LATTICE * LATTICE; i++) lattice.push(rng());
}
function latticeAt(ix, iy) {
  const x = ((ix % LATTICE) + LATTICE) % LATTICE;
  const y = ((iy % LATTICE) + LATTICE) % LATTICE;
  return lattice[y * LATTICE + x];
}
const smooth = (t) => t * t * (3 - 2 * t);

export function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const a = latticeAt(ix, iy), b = latticeAt(ix + 1, iy);
  const c = latticeAt(ix, iy + 1), d = latticeAt(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function fbm(x, y) {
  return valueNoise(x, y) * 0.62 + valueNoise(x * 2.13 + 7.3, y * 2.13 + 3.1) * 0.26
    + valueNoise(x * 4.31 + 13.7, y * 4.31 + 9.2) * 0.12;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Mix two #rrggbb colours; t in [0,1].
export function mixColor(c1, c2, t) {
  const p = (c, i) => parseInt(c.slice(i, i + 2), 16);
  const r = Math.round(lerp(p(c1, 1), p(c2, 1), t));
  const g = Math.round(lerp(p(c1, 3), p(c2, 3), t));
  const b = Math.round(lerp(p(c1, 5), p(c2, 5), t));
  return `rgb(${r},${g},${b})`;
}
