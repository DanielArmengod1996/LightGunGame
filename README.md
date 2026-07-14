# Facility 13: Breach Protocol

Facility 13 is a complete mouse-only browser rail shooter set in an abandoned underground research complex. It uses an original retro technological-occult setting, original biomechanical enemies, local CC0 textures, procedural sound, and low-resolution Three.js rendering.

The full route contains nine sectors and is tuned for a first clear of approximately 5–10 minutes. Combat performance can extend the mission because the rail waits for active waves.

## Run locally

Requirements: Node.js 20 or newer and a current desktop browser with WebGL and Web Audio support.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://127.0.0.1:5173`).

For a production build:

```bash
npm run build
npm run preview
```

Do not open `index.html` directly from the filesystem; browsers block ES modules and local asset loading in that mode.

## Controls

- Move the mouse: aim the crosshair.
- Left mouse button: fire.
- Right mouse button: take cover during active combat and reload simultaneously. A quick click stays covered until the reload finishes; holding the button keeps you behind the shortened barricade afterward.
- Left-click after reloading in cover: automatically peek out and fire. Releasing the right button also returns to the firing position.
- Middle mouse button: reload without taking cover.
- The pause, mute, difficulty, restart, and title controls are all clickable. No keyboard input is required.

## Gameplay

- The camera automatically follows a fixed rail through the surface entrance, checkpoint, laboratories, toxic refinery, maintenance tunnels, reactor, elevator, buried temple, and final arena.
- Combat holds contain enemies entering from doors, vents, windows, corners, cover, and balconies at different heights and ranges.
- Headshots, quick successive hits, accuracy, rescued civilians, hidden sigils, destructible crates, explosive barrels, and time pickups increase the final score.
- Shooting civilians costs 1,000 points and 12 health.
- The Reactor Brute is the miniboss. The Iron Hierophant has three escalating phases and calls reinforcements.
- Recruit, Operative, and Nightmare adjust enemy health, damage, attack timing, reload speed, aim assistance, and score value.

## Architecture

- `src/game-state.js`: health, ammunition, score, combo, statistics, and run lifecycle.
- `src/rail.js`: camera spline, travel pacing, combat holds, and mission progress.
- `src/shooting.js`: mouse input, reload timing, raycasting, impact marks, and recoil.
- `src/entities.js`: enemies, civilians, hit zones, props, hidden targets, and pickups.
- `src/encounters.js`: wave scheduling, spawn origins, boss phases, particles, and explosions.
- `src/environment.js`: themed sector geometry, lighting, fog, and animated materials.
- `src/audio.js`: original procedural weapon, impact, monster, door, alarm, ambience, explosion, and music sounds.
- `src/ui.js`: title, difficulty, HUD, boss bar, pause, game-over, victory, and mission results.
- `src/assets.js`: local asset loading, pixel filtering, and generated fallback textures.

Important systems are commented at their decision points. All runtime assets live under `public/assets` and are copied into production builds by Vite.

## Asset and license information

See [CREDITS.md](./CREDITS.md) for the asset-by-asset provenance and [LICENSE](./LICENSE) for source-code terms.
