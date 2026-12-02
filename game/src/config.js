// Comet Courier tuning: every number that shapes how the game feels lives here,
// so difficulty, speed and scoring can be balanced without touching the logic.

export const VIEW = {
  width: 960,
  height: 540,
  // Playfield margin: the ship may fly this close to the edge.
  margin: 26,
};

export const SHIP = {
  radius: 14,
  // Pixels per second squared of thrust from keys, and how fast the ship settles.
  thrust: 2600,
  damping: 3.2,
  maxSpeed: 460,
  // How fast the ship eases toward the mouse pointer (per second).
  mouseFollow: 10,
  // Seconds of blinking safety after a hit.
  invulnerableSeconds: 2.0,
  startLives: 3,
};

export const CRYSTAL = {
  radius: 11,
  collectRadius: 30,
  fallSpeed: 46,
  swayAmplitude: 26,
  swayFrequency: 1.6,
  // Seconds between crystal spawns.
  spawnInterval: 0.85,
  basePoints: 10,
  // Seconds a pickup stays "fresh" for the combo chain.
  comboWindow: 2.5,
  // Every 4 chained pickups raise the multiplier by one, up to this cap.
  comboStep: 4,
  maxMultiplier: 8,
};

export const METEOR = {
  // Seconds between meteor spawns at wave 1; shrinks as waves rise.
  spawnIntervalBase: 1.15,
  spawnIntervalPerWave: 0.09,
  spawnIntervalMin: 0.34,
  speedBase: 95,
  speedPerWave: 20,
  speedJitter: 55,
  radiusMin: 15,
  radiusMax: 30,
  // A meteor this close without touching still pays a dare bonus (pixels, edge to edge).
  nearMissDistance: 48,
  darePoints: 25,
  // Wave at which drifting and splitting meteors start appearing.
  driftersFromWave: 2,
  splittersFromWave: 3,
  // Small shards made when a splitter breaks apart.
  shardRadius: 10,
  shardSpeed: 210,
};

export const WAVE = {
  // Crystals to collect to clear wave N.
  quota: (wave) => 5 + 2 * wave,
  // Bonus for clearing wave N.
  clearBonus: (wave) => 100 * wave,
  // Seconds the WAVE CLEAR banner shows before the next wave starts.
  bannerSeconds: 1.8,
};

export const PARTICLES = {
  explosionCount: 26,
  sparkleCount: 10,
  trailEverySeconds: 0.03,
};

export const COLORS = {
  spaceTop: '#0a0c2e',
  spaceBottom: '#05060f',
  starDim: '#5a6a9a',
  starBright: '#cfe4ff',
  ship: '#37f2e2',
  shipFlame: '#ffb347',
  crystal: '#ffd94d',
  crystalCore: '#fff7cc',
  meteor: '#ff5d73',
  meteorDark: '#8e2f47',
  shard: '#ff9a5d',
  hudText: '#eaf6ff',
  hudDim: '#8fa8c8',
  combo: '#ffd94d',
  banner: '#37f2e2',
  danger: '#ff5d73',
  title: '#ffd94d',
};
