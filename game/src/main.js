// Comet Courier: bootstrap, state machine and the fixed-step game loop.
// Screenshot and self-test modes (?shot=start|play|end, ?selftest=1) run the
// same simulation headlessly with a seeded autopilot, so the screenshots are
// real renders of the game's own code.

import { VIEW } from './config.js';
import { createRng, freshSeed } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '') || freshSeed();
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

window.__courierErrors = [];
window.addEventListener('error', (event) => {
  window.__courierErrors.push(String(event.message || event.error || 'unknown error'));
});

const canvas = document.getElementById('game');
const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);
window.__courier = { world, seed };

/** A scripted pilot for screenshots and self-tests: chases the nearest crystal. */
function autopilotInput() {
  const mouse = { x: world.ship.x, y: world.ship.y, active: true, clicked: false };
  const autopilot = {
    mouse,
    down: () => false,
    pressed: () => false,
    anyDown: () => false,
    anyPressed: () => false,
    clicked: () => false,
    endFrame() {},
    aim() {
      let target = null;
      let best = Infinity;
      for (const crystal of world.crystals) {
        const d = Math.hypot(crystal.x - world.ship.x, crystal.y - world.ship.y);
        if (d < best) {
          best = d;
          target = crystal;
        }
      }
      let tx = target ? target.x : world.ship.x;
      let ty = target ? target.y : world.ship.y - 40;
      for (const meteor of world.meteors) {
        const d = Math.hypot(meteor.x - world.ship.x, meteor.y - world.ship.y);
        if (d < 130 && meteor.y < world.ship.y + 60) {
          const away = world.ship.x < meteor.x ? -1 : 1;
          tx = world.ship.x + away * 150;
        }
      }
      mouse.x = Math.max(30, Math.min(VIEW.width - 30, tx));
      mouse.y = Math.max(30, Math.min(VIEW.height - 30, ty));
    },
  };
  return autopilot;
}

function seedField() {
  const rng = createRng(seed + 101);
  for (let i = 0; i < 8; i++) {
    world.spawnCrystal();
    const crystal = world.crystals[world.crystals.length - 1];
    crystal.y = 80 + rng() * 320;
    crystal.x = 60 + rng() * (VIEW.width - 120);
  }
  for (let i = 0; i < 6; i++) {
    world.spawnMeteor(i % 3 === 0 ? 'drifter' : 'rock');
    const meteor = world.meteors[world.meteors.length - 1];
    meteor.y = 40 + rng() * 260;
    meteor.x = 60 + rng() * (VIEW.width - 120);
  }
}

function runSteps(count, pilot) {
  for (let i = 0; i < count; i++) {
    pilot.aim();
    world.update(STEP, pilot);
    if (world.state === 'gameover') break;
  }
}

function handleKeys() {
  if (input.pressed('KeyM')) audio.toggleMute();
  if (world.state === 'title') {
    if (input.anyPressed(['Enter', 'Space']) || input.clicked()) {
      audio.unlock();
      audio.click();
      world.startGame();
    }
    return;
  }
  if (world.state === 'playing') {
    if (input.pressed('KeyP') || input.pressed('Escape')) world.state = 'paused';
    return;
  }
  if (world.state === 'paused') {
    if (input.pressed('KeyP') || input.pressed('Escape') || input.pressed('Enter')) {
      world.state = 'playing';
    }
    return;
  }
  if (world.state === 'gameover') {
    if (input.anyPressed(['KeyR', 'Enter', 'Space']) || input.clicked()) {
      audio.unlock();
      audio.click();
      world.startGame();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - frame.last) / 1000 || 0);
  frame.last = now;
  frame.accumulator += dt;
  let steps = 0;
  while (frame.accumulator >= STEP && steps < 5) {
    handleKeys();
    world.update(STEP, input);
    input.endFrame();
    frame.accumulator -= STEP;
    steps += 1;
  }
  if (steps === 5) frame.accumulator = 0;
  renderer.render(world);
  requestAnimationFrame(frame);
}
frame.last = performance.now();
frame.accumulator = 0;

if (shot === 'start') {
  runSteps(40, autopilotInput());
  renderer.render(world);
  document.title = 'shot:start done';
} else if (shot === 'play') {
  world.startGame();
  seedField();
  runSteps(360, autopilotInput());
  // Compose the frame: ship back to open space, a fresh field around it.
  // Score, wave, combo and lives are the real results of the simulated run.
  world.ship.x = VIEW.width / 2;
  world.ship.y = 380;
  world.ship.vx = 0;
  world.ship.vy = 0;
  seedField();
  renderer.render(world);
  document.title = `shot:play done score=${world.score.score} wave=${world.wave} lives=${world.lives}`;
} else if (shot === 'end') {
  world.startGame();
  seedField();
  runSteps(300, autopilotInput());
  // The run may have ended mid wave-clear banner; damage only lands while playing.
  world.state = 'playing';
  world.bannerTimer = 0;
  world.ship.x = VIEW.width / 2;
  world.ship.y = 300;
  for (let hit = 0; hit < 3; hit++) {
    world.invulnerableTimer = 0;
    world.damageShip('Hull breached by a meteor.');
  }
  seedField();
  renderer.render(world);
  document.title = `shot:end done score=${world.score.score} wave=${world.wave}`;
} else if (selftest) {
  world.startGame();
  const pilot = autopilotInput();
  let ticks = 0;
  for (let i = 0; i < 1500; i++) {
    pilot.aim();
    world.update(STEP, pilot);
    ticks += 1;
    if (world.state === 'gameover') break;
  }
  renderer.render(world);
  const shipOk = Number.isFinite(world.ship.x) && Number.isFinite(world.ship.y);
  const result = {
    ok: shipOk && window.__courierErrors.length === 0,
    ticks,
    state: world.state,
    score: world.score.score,
    pickups: world.score.pickups,
    dares: world.score.dares,
    lives: world.lives,
    wave: world.wave,
    crystals: world.crystals.length,
    meteors: world.meteors.length,
    errors: window.__courierErrors,
  };
  const box = document.getElementById('selftest');
  if (box) box.textContent = `SELFTEST ${JSON.stringify(result)}`;
  document.title = `selftest ${result.ok ? 'PASS' : 'FAIL'}`;
} else {
  requestAnimationFrame(frame);
}
