# 星軌彈珠台：重力共振

Orbit Pinball: Gravity Resonance — a single-button neon arcade game. A launcher circles the rim of a gravity core; time a shot into a matching node, then catch the returning energy before it escapes.

Built with vanilla HTML, CSS, JavaScript, Canvas 2D, and the Web Audio API. No images, fonts, audio files, or runtime dependencies.

## Live demo

https://isofuckungtired.github.io/orbit-pinball-gravity-resonance/

## Play

Open the built single-file game:

```
dist/index.html
```

For development, edit the source and rebuild:

```bash
npm install
npm run build
```

`dist/index-dev.html` is the unminified bundle.

## Controls

| Input | Action |
| --- | --- |
| Click / tap / Space / Enter | Start, fire, catch, restart |
| Escape | Pause or resume |
| M | Mute or unmute |

## Rules

- The launcher's resonance color cycles through cyan, magenta, and amber. A dotted lock line appears when a matching node is in the firing cone.
- Shatter matching nodes to build combo, score, and shorten the dock cooldown.
- A returning ball opens a catch window near the rim. Press again to catch. Press in the last part of the window for a Perfect Catch, which arms Overdrive.
- Overdrive launches a larger ball that pierces nodes and burns hazards for one shot at double score.
- Hitting a red disruptor, or letting a ball leave the rim uncaught, costs one of three shields. At zero shields the core destabilizes.

## Tuning

Every physics and feel value lives in `data/config.json`:

- `rings` — orbit radii, angular speed, node count, score multiplier
- `launcher` — orbit speed, color cycle, dock cooldown
- `ball` / `catch` — flight speed, homing, return duration, catch and perfect windows
- `feedback` — hitstop, shake, flash, particle and trail limits
- `scoring` / `difficulty` — combo curve, Overdrive multiplier, level pacing

## Structure

```
index.html          page shell and overlays
style.css           UI, typography, overlays
src/main.js         loop, wiring, test API
src/state.js        state factory and reset
src/update.js       pure frame update
src/world.js        orbits, color cycle, spawns, difficulty
src/ball.js         aiming, flight, collisions
src/resolve.js      scoring, catch, damage, game over
src/effects.js      particles, waves, shake, hitstop
src/render.js       canvas orchestration and camera
src/draw-*.js       background, entities, effects
src/audio.js        Web Audio synthesis
src/ui.js           DOM HUD and screens
data/config.json    all gameplay tuning
scripts/build.mjs   esbuild + inline single-file build
tests/test_game.py  Playwright end-to-end check
```

## Test

```bash
python -m pip install playwright
python -m playwright install chromium
npm run build
python tests/test_game.py
```

The test opens `dist/index.html` in headless Chromium, starts a run, fires a deterministic shot, triggers a Perfect Catch and Overdrive, forces a game over, restarts, and asserts the score and state reset. It captures console errors, page errors, and screenshots in `.tmp/`.

Point it at a deployed page instead:

```bash
$env:ORBIT_GAME_URL="https://isofuckungtired.github.io/orbit-pinball-gravity-resonance/"
python tests/test_game.py
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy-pages.yml`, which installs dependencies, builds the single-file game, and publishes `dist/` to GitHub Pages.

For Vercel, import the repository with the included `vercel.json`. It runs `npm ci`, builds with `npm run build`, and serves `dist/` as the output directory.
