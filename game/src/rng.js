// Deterministic Mulberry32 PRNG for reproducible tracks, scenery, and demo shots.

export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, min, max) {
  return min + (max - min) * rng();
}

export function randInt(rng, min, maxInclusive) {
  return Math.floor(randRange(rng, min, maxInclusive + 0.9999));
}

export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}
