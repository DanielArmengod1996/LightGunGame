# Assets and credits

No copyrighted characters, maps, logos, textures, sounds, or other assets from Doom or any other commercial shooter are included.

## Gritty Lowres Sci-fi Wall and Floor Textures

- **Creator:** CptDrunkBear
- **Files:** `public/assets/textures/cc0-scifi/*.png`
- **Source:** https://opengameart.org/content/gritty-lowres-scifi-wall-and-floor-textures
- **License:** Creative Commons Zero (CC0 1.0 Universal), public domain dedication
- **Notes:** Original archive is retained at `public/assets/textures/scifitextures.zip`. Attribution is not required by CC0 but is provided here.

## Facility 13 Biomechanical Enemy Atlas

- **Creator:** OpenAI image generation, directed and post-processed for this project
- **Files:** `public/assets/sprites/stalker.png`, `spitter.png`, `brute.png`, `archon.png`, plus the source atlas
- **Source:** Generated specifically for Facility 13 on 2026-07-14; no third-party source image was used
- **License:** Project-original generated content; included for use with this project
- **Post-processing:** Flat chroma background removed and the four quadrants downscaled with nearest-neighbour filtering
- **Generation mode:** Built-in OpenAI image-generation tool, followed by local chroma-key removal and nearest-neighbour resizing

Final generation prompt:

```text
Use case: stylized-concept
Asset type: original game enemy sprite atlas source for a retro browser rail shooter
Primary request: a clean 2 by 2 character lineup containing exactly four distinct full-body biomechanical monsters: top-left a wiry insectoid stalker, top-right a hunched acid spitter with a glowing amber throat, bottom-left a massive armored reactor brute, bottom-right a tall crowned biomechanical archon final boss with four mechanical arms
Subject: original designs combining corroded industrial machinery, bone-like ceramic armor, cables, vents, and supernatural anatomy; menacing but not copied from any existing game or franchise
Style/medium: crisp hand-painted 1990s PC shooter pixel art, low resolution sprite aesthetic, chunky readable silhouettes, limited rust red / sickly amber / gunmetal / bone palette, strong front-facing three-quarter lighting
Composition/framing: exact 2 by 2 grid, one centered isolated full-body creature per equal quadrant, all feet visible, generous padding, no overlap
Scene/backdrop: perfectly flat solid #ff00ff chroma-key background for background removal; one uniform color with no shadows, gradients, texture, floor plane, reflections, or lighting variation
Constraints: no text, no UI, no weapons held by characters, no logos, no watermark, no scenery; do not use #ff00ff anywhere in the creatures; crisp hard pixel edges; each monster entirely contained in its quadrant; original world, no copyrighted characters or recognizable protected designs
```

## Procedural fallback art and audio

- **Creator:** Facility 13 project code
- **Files:** Runtime-generated civilian/friendly sprites, target and pickup icons; all sound effects, ambience, alarms, and music
- **Source:** `src/assets.js` and `src/audio.js`
- **License:** MIT, with the source code
- **Notes:** Web Audio synthesis means there are no external audio files or hotlinked dependencies.

## Software libraries

- **Three.js** — Three.js authors — https://threejs.org/ — MIT License
- **Vite** — Evan You and Vite contributors — https://vite.dev/ — MIT License

All dependencies are installed locally through npm; the game does not hotlink third-party files.
