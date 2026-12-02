// Seeded random numbers, so a screenshot run (?shot=play&seed=7) plays the exact
// same game every time, while a real player still gets a fresh shuffle.

/** Mulberry32: a small, fast, deterministic generator. */
export function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh seed from the clock and Math.random, for real play. */
export function freshSeed() {
  return (Date.now() % 2147483647) ^ (Math.floor(Math.random() * 2147483647) >>> 0);
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
