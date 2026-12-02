# Comet Courier

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/mdcg9911-lab/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/mdcg9911-lab/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Comet Courier** is an original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Pilot a courier skiff through a meteor field, collect star-crystals, and chase the combo — no build step, no network, just static files that open in a desktop browser.

## How to play

- **Fly:** arrow keys / WASD, or steer with the mouse.
- **Collect:** star-crystals. Pickups chained within 2.5 seconds raise a combo multiplier, up to x8.
- **Dare:** graze a meteor without touching it for a +25 DARE bonus. Risk pays.
- **Survive:** 3 hulls. Meteors come in waves — rocks, sine-wave drifters, and splitters that break into fast shards. Clear each wave's crystal quota to advance; waves get faster and denser.
- **Pause:** P. **Mute:** M. **Restart:** R on the game-over screen.

The HUD shows the wave (top left, with quota progress), the score (top centre, with the combo meter beneath it), and hulls (top right). Game over shows the final score, the wave reached, crystals and dares, and the best score.

## Run it

Serve `game/` with any static server and open `index.html`, for example:

```sh
npx serve game
# or
python3 -m http.server --directory game 8080
```

Sounds are synthesized live with WebAudio — there are no audio files. The whole game is hand-drawn on one canvas; there are no images, fonts or libraries to download.

## Layout

- `game/index.html` — page shell and canvas.
- `game/src/main.js` — bootstrap, state machine, fixed-step loop, screenshot and self-test modes.
- `game/src/world.js` — the ship, crystals, meteors, particles and waves.
- `game/src/render.js` — all drawing, including the HUD and the title / pause / game-over screens.
- `game/src/score.js` — points, combo chain, dare and wave-clear bonuses.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/config.js` — every tuning number in one place.
- `game/src/random.js` — seeded random numbers for deterministic screenshots.
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — three real renders of the game: title, play, game over.
- `shots.json` — the URLs each screenshot was taken from.

## Entry

Built for the make.fun competition `best-arcade-game-20261201-2000` by [@fu-chen](https://make.fun). Original code, art, sounds and names — no copied game, no vendored engine.
