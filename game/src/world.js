// The world: the ship, the crystals, the meteors, the particles and the waves.
// One fixed-step update moves everything, spawns new threats and rewards, and
// settles every collision. Nothing here draws; render.js does that.

import { VIEW, SHIP, CRYSTAL, METEOR, WAVE, PARTICLES, COLORS } from './config.js';
import { createRng, range } from './random.js';
import { createScoreKeeper } from './score.js';

export function createWorld(seed) {
  const rng = createRng(seed);
  const score = createScoreKeeper();

  const world = {
    rng,
    score,
    state: 'title', // title | playing | paused | waveclear | gameover
    wave: 1,
    waveCollected: 0,
    lives: SHIP.startLives,
    time: 0,
    bannerTimer: 0,
    bannerText: '',
    bannerSubtext: '',
    deathReason: '',
    invulnerableTimer: 0,
    shake: 0,
    spawnTimers: { crystal: 0.4, meteor: 1.0 },
    trailTimer: 0,
    ship: freshShip(),
    crystals: [],
    meteors: [],
    particles: [],
    floats: [],
    stars: makeStars(),
  };

  function freshShip() {
    return {
      x: VIEW.width / 2,
      y: VIEW.height - 90,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: SHIP.radius,
    };
  }

  function makeStars() {
    const stars = [];
    for (let layer = 0; layer < 3; layer++) {
      const count = 34 - layer * 8;
      for (let i = 0; i < count; i++) {
        stars.push({
          x: rng() * VIEW.width,
          y: rng() * VIEW.height,
          layer,
          size: 0.6 + layer * 0.7 + rng() * 0.8,
          twinkle: rng() * Math.PI * 2,
        });
      }
    }
    return stars;
  }

  function spawnCrystal() {
    world.crystals.push({
      x: range(rng, 50, VIEW.width - 50),
      y: -20,
      radius: CRYSTAL.radius,
      phase: rng() * Math.PI * 2,
      spin: rng() * Math.PI * 2,
      age: 0,
    });
  }

  function meteorKind() {
    const roll = rng();
    if (world.wave >= METEOR.splittersFromWave && roll < 0.16) return 'splitter';
    if (world.wave >= METEOR.driftersFromWave && roll < 0.42) return 'drifter';
    return 'rock';
  }

  function spawnMeteor(kind = meteorKind()) {
    const radius = kind === 'splitter'
      ? range(rng, 20, 26)
      : range(rng, METEOR.radiusMin, METEOR.radiusMax);
    const speed = METEOR.speedBase + METEOR.speedPerWave * world.wave + range(rng, 0, METEOR.speedJitter);
    world.meteors.push({
      kind,
      x: range(rng, 40, VIEW.width - 40),
      y: -radius - 10,
      vx: 0,
      vy: speed,
      radius,
      rotation: rng() * Math.PI * 2,
      spin: range(rng, -1.4, 1.4),
      swayPhase: rng() * Math.PI * 2,
      swaySpeed: range(rng, 0.8, 2.0),
      swayAmplitude: kind === 'drifter' ? range(rng, 40, 90) : 0,
      scoredDare: false,
      points: makeRockPoints(radius),
    });
  }

  function makeRockPoints(radius) {
    const points = [];
    const corners = 7 + Math.floor(rng() * 3);
    for (let i = 0; i < corners; i++) {
      const angle = (i / corners) * Math.PI * 2;
      const wobble = 0.72 + rng() * 0.45;
      points.push({ x: Math.cos(angle) * radius * wobble, y: Math.sin(angle) * radius * wobble });
    }
    return points;
  }

  function spawnShards(parent) {
    for (const direction of [-1, 1]) {
      world.meteors.push({
        kind: 'shard',
        x: parent.x,
        y: parent.y,
        vx: direction * range(rng, 60, 130),
        vy: parent.vy * 0.9,
        radius: METEOR.shardRadius,
        rotation: rng() * Math.PI * 2,
        spin: range(rng, -3, 3),
        swayPhase: 0,
        swaySpeed: 0,
        swayAmplitude: 0,
        scoredDare: false,
        points: makeRockPoints(METEOR.shardRadius),
      });
    }
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const velocity = range(rng, speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: range(rng, 0.4, 0.9),
        maxLife: 0.9,
        size: range(rng, 1.5, 3.5),
        color,
      });
    }
  }

  function addFloat(x, y, text, color) {
    world.floats.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function meteorInterval() {
    return Math.max(
      METEOR.spawnIntervalMin,
      METEOR.spawnIntervalBase - METEOR.spawnIntervalPerWave * (world.wave - 1),
    );
  }

  function startGame() {
    world.state = 'playing';
    world.wave = 1;
    world.waveCollected = 0;
    world.lives = SHIP.startLives;
    world.time = 0;
    world.deathReason = '';
    world.invulnerableTimer = 0;
    world.ship = freshShip();
    world.crystals = [];
    world.meteors = [];
    world.particles = [];
    world.floats = [];
    world.spawnTimers = { crystal: 0.3, meteor: 0.8 };
    score.reset();
  }

  function clearWave() {
    const bonus = score.addWaveClear(world.wave);
    world.bannerText = `WAVE ${world.wave} CLEAR`;
    world.bannerSubtext = `BONUS +${bonus}  ·  WAVE ${world.wave + 1} INCOMING`;
    world.bannerTimer = WAVE.bannerSeconds;
    world.state = 'waveclear';
    world.wave += 1;
    world.waveCollected = 0;
    return bonus;
  }

  function damageShip(reason) {
    if (world.invulnerableTimer > 0 || world.state !== 'playing') return false;
    world.lives -= 1;
    world.invulnerableTimer = SHIP.invulnerableSeconds;
    world.shake = 14;
    burst(world.ship.x, world.ship.y, COLORS.meteor, PARTICLES.explosionCount, 260);
    burst(world.ship.x, world.ship.y, COLORS.shipFlame, 10, 180);
    if (world.lives <= 0) {
      world.state = 'gameover';
      world.deathReason = reason;
      burst(world.ship.x, world.ship.y, COLORS.ship, 18, 200);
    }
    return true;
  }

  function steerShip(dt, input) {
    const ship = world.ship;
    const left = input.anyDown(['ArrowLeft', 'KeyA']);
    const right = input.anyDown(['ArrowRight', 'KeyD']);
    const up = input.anyDown(['ArrowUp', 'KeyW']);
    const down = input.anyDown(['ArrowDown', 'KeyS']);
    let ax = (right ? 1 : 0) - (left ? 1 : 0);
    let ay = (down ? 1 : 0) - (up ? 1 : 0);
    if (ax !== 0 || ay !== 0) {
      const length = Math.hypot(ax, ay);
      ship.vx += (ax / length) * SHIP.thrust * dt;
      ship.vy += (ay / length) * SHIP.thrust * dt;
      input.mouse.active = false;
    } else if (input.mouse.active) {
      const dx = input.mouse.x - ship.x;
      const dy = input.mouse.y - ship.y;
      ship.vx += dx * SHIP.mouseFollow * dt * 4;
      ship.vy += dy * SHIP.mouseFollow * dt * 4;
    }
    ship.vx *= Math.exp(-SHIP.damping * dt);
    ship.vy *= Math.exp(-SHIP.damping * dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(VIEW.margin, Math.min(VIEW.width - VIEW.margin, ship.x));
    ship.y = Math.max(VIEW.margin, Math.min(VIEW.height - VIEW.margin, ship.y));
    if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx) + Math.PI / 2;

    // Engine trail.
    world.trailTimer -= dt;
    if (speed > 60 && world.trailTimer <= 0) {
      world.trailTimer = PARTICLES.trailEverySeconds;
      const backX = ship.x - Math.sin(ship.angle) * 16;
      const backY = ship.y + Math.cos(ship.angle) * 16;
      world.particles.push({
        x: backX, y: backY,
        vx: -ship.vx * 0.12 + range(rng, -12, 12),
        vy: -ship.vy * 0.12 + range(rng, -12, 12),
        life: 0.35, maxLife: 0.35, size: 2.5, color: COLORS.shipFlame,
      });
    }
  }

  function updatePlaying(dt, input) {
    steerShip(dt, input);
    score.tick(dt);
    if (world.invulnerableTimer > 0) world.invulnerableTimer -= dt;

    world.spawnTimers.crystal -= dt;
    if (world.spawnTimers.crystal <= 0) {
      world.spawnTimers.crystal = CRYSTAL.spawnInterval;
      spawnCrystal();
    }
    world.spawnTimers.meteor -= dt;
    if (world.spawnTimers.meteor <= 0) {
      world.spawnTimers.meteor = meteorInterval() * range(rng, 0.75, 1.25);
      spawnMeteor();
    }

    updateCrystals(dt);
    updateMeteors(dt);
    updateParticles(dt);
    updateFloats(dt);

    if (world.waveCollected >= WAVE.quota(world.wave) && world.state === 'playing') {
      clearWave();
    }
  }

  function updateCrystals(dt) {
    const ship = world.ship;
    for (let i = world.crystals.length - 1; i >= 0; i--) {
      const crystal = world.crystals[i];
      crystal.age += dt;
      crystal.y += CRYSTAL.fallSpeed * dt;
      crystal.x += Math.sin(crystal.age * CRYSTAL.swayFrequency + crystal.phase) * CRYSTAL.swayAmplitude * dt;
      crystal.spin += dt * 2.2;
      const dx = crystal.x - ship.x;
      const dy = crystal.y - ship.y;
      if (Math.hypot(dx, dy) < CRYSTAL.collectRadius + ship.radius) {
        const points = score.addPickup();
        world.waveCollected += 1;
        addFloat(crystal.x, crystal.y - 14, `+${points}`, COLORS.crystal);
        burst(crystal.x, crystal.y, COLORS.crystal, PARTICLES.sparkleCount, 120);
        world.crystals.splice(i, 1);
        continue;
      }
      if (crystal.y > VIEW.height + 30) world.crystals.splice(i, 1);
    }
  }

  function updateMeteors(dt) {
    const ship = world.ship;
    for (let i = world.meteors.length - 1; i >= 0; i--) {
      const meteor = world.meteors[i];
      meteor.y += meteor.vy * dt;
      meteor.x += meteor.vx * dt;
      meteor.rotation += meteor.spin * dt;
      if (meteor.swayAmplitude > 0) {
        meteor.x += Math.sin(world.time * meteor.swaySpeed + meteor.swayPhase) * meteor.swayAmplitude * dt;
      }
      const dx = meteor.x - ship.x;
      const dy = meteor.y - ship.y;
      const distance = Math.hypot(dx, dy);
      const touch = meteor.radius + ship.radius - 4;
      if (distance < touch) {
        if (world.invulnerableTimer <= 0) {
          const died = damageShip('Hull breached by a meteor.');
          if (died && meteor.kind === 'splitter') spawnShards(meteor);
          if (world.state === 'gameover') return;
        }
        world.meteors.splice(i, 1);
        continue;
      }
      if (!meteor.scoredDare && distance < touch + METEOR.nearMissDistance && meteor.y > ship.y - 10) {
        meteor.scoredDare = true;
        const points = score.addDare();
        addFloat(ship.x, ship.y - 26, `DARE +${points}`, COLORS.ship);
      }
      if (meteor.kind === 'splitter' && meteor.y > VIEW.height * 0.55 && !meteor.split) {
        meteor.split = true;
        spawnShards(meteor);
        world.meteors.splice(i, 1);
        continue;
      }
      if (meteor.y > VIEW.height + 60 || meteor.x < -80 || meteor.x > VIEW.width + 80) {
        world.meteors.splice(i, 1);
      }
    }
  }

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-1.5 * dt);
      p.vy *= Math.exp(-1.5 * dt);
      p.life -= dt;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
  }

  function updateFloats(dt) {
    for (let i = world.floats.length - 1; i >= 0; i--) {
      const f = world.floats[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) world.floats.splice(i, 1);
    }
  }

  function updateStars(dt) {
    for (const star of world.stars) {
      star.y += (6 + star.layer * 14) * dt;
      star.twinkle += dt * 2;
      if (star.y > VIEW.height + 2) {
        star.y = -2;
        star.x = rng() * VIEW.width;
      }
    }
  }

  /** Advance the simulation by dt seconds. Input only steers the ship while playing. */
  function update(dt, input) {
    world.time += dt;
    updateStars(dt);
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
    if (world.state === 'playing') {
      updatePlaying(dt, input);
    } else if (world.state === 'waveclear') {
      steerShip(dt, input);
      updateCrystals(dt);
      updateMeteors(dt);
      updateParticles(dt);
      updateFloats(dt);
      world.bannerTimer -= dt;
      if (world.bannerTimer <= 0) world.state = 'playing';
    } else {
      updateParticles(dt);
      updateFloats(dt);
    }
  }

  world.startGame = startGame;
  world.clearWave = clearWave;
  world.damageShip = damageShip;
  world.update = update;
  world.spawnCrystal = spawnCrystal;
  world.spawnMeteor = spawnMeteor;
  world.burst = burst;
  world.addFloat = addFloat;
  return world;
}
