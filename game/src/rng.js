// Bramble's Great Escape — deterministic seeded RNG (mulberry32).
// Every random choice in the game flows through this, so ?seed=1 always
// stages the same run, the same hazards and the same pickups.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the seeded stream. */
export function rngInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array from the seeded stream. */
export function rngPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
