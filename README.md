# Rogue Robot: Survival

A single-screen 2D futuristic pixel-art survival game built with HTML5 Canvas, CSS, and modular JavaScript.

## Core Mechanic — Survival G0167 Core
You control a rogue robot escaping an automated containment facility. Evade or destroy security drones and automated turrets, trip environmental switches to unlock security doors and drop shields, manage limited resources, and disable the **G0167 Central Control System** before lockdown expires.

## Controls
- **W / A / S / D** or **Arrow Keys** — Move (`Shift` for energy-assisted sprint)
- **Space** — Shoot plasma bolts
- **E** — Interact (activate switches, disable the G0167 Core)
- **P** (or **Esc**) — Pause / Resume
- **R** — Restart current level (or restart campaign from win screen)

## Levels
1. **Level 1 — Guided Starter Sector**: Introduces smooth movement, patrol bot vision detection, automated turrets, projectiles, health/ammo pickups, environmental switch `SW-1`, and disabling the G0167 Core.
2. **Level 2 — Core Vault Lockdown**: Introduces hunter mechs, locked security doors (`DOOR-A`, `DOOR-B`), three environmental switches, pulsing laser barriers, continuous energy drain, limited ammunition (`18` cap), and strict resource caps.

## Modular Architecture
- `src/constants.js` — Canvas dimensions, states, colors, and tuning constants
- `src/audio.js` — Synthesized Web Audio sci-fi sound effects (`SoundEngine`)
- `src/collision.js` — Sprite-box AABB collision, wall sliding, and raycast line-of-sight
- `src/sprites.js` — Procedural pixel-art sprite atlas (`Sprites`)
- `src/player.js` — Player movement, shooting, damage, and resource caps (`Player`)
- `src/projectiles.js` — Plasma projectiles and swept wall/door collision (`ProjectileManager`)
- `src/enemies.js` — `PatrolBot`, `HunterBot`, and `AutomatedTurret` AI & combat
- `src/interactables.js` — `SwitchNode`, `SecurityDoor`, `LaserBarrier`, `ControlCore`, and `Pickup`
- `src/levels.js` — Level 1 and Level 2 definitions
- `src/hud.js` — Live HUD bar (Hull, Energy, Ammo, Objective, Timer, Score, Sound/Pause/Restart)
- `src/states.js` — Overlay screen & state transitions (`StateManager`)
- `src/game.js` — Main delta-time loop, VFX particles, and orchestration (`RogueRobotGame`)

## Running in a Browser
Open `index.html` directly in any modern browser, or serve the folder over a local HTTP server (e.g., `npx serve .` or `python -m http.server`).
