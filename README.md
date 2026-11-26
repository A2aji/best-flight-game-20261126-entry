[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/A2aji/best-flight-game-20261126-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/A2aji/best-flight-game-20261126-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

# Sunreef Run — Island Flight

A complete 3D flight game for the make.fun bounty
[best-flight-game-20261126-0057](https://make.fun/bounty/best-flight-game-20261126-0057).
Fly a little island hopper through six glowing rings over a sunny
archipelago, then bring her home on Runway 09 — with fuel and hull to
manage and a timer running.

## Play

Serve `game/` with any static server and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

No network is needed: the game is static files only, with Three.js vendored
under `game/vendor/`.

## Controls

- **↑ / ↓** — climb & descend
- **← / →** — bank & turn
- **W / S** — throttle up & down
- **P** — pause · **R** — restart · **M** — sound on/off
- Mouse — menus and buttons

## The sortie

1. **Rings** — fly through all six glowing rings in order. Each ring is
   worth 500 points and tops the fuel up a little. The next ring is marked
   with a light pillar and a compass marker.
2. **Landing** — after the last ring, land on Runway 09: gentle (slow
   descent), slow (under 62 kt) and level. A hard landing damages the hull
   and bounces you back into the sky; the sea and the mountains end the run.

Fuel drains with throttle, so a full-throttle lap will not make it home.
Score is rings + landing + fuel remaining + time under the 3:00 par.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run it with `MAKEFUN_OUTPUT_DIR`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — page, HUD and screens; `game/style.css` — the UI.
- `game/src/` — the game, one job per file: `config.js` (world data),
  `world.js` (islands, sea, sky, runway), `aircraft.js` (the plane),
  `physics.js` (arcade flight model), `rings.js` (the course),
  `hud.js` (instruments), `audio.js` (synthesised WebAudio sounds),
  `input.js` (keyboard), `main.js` (states, camera, loop).
- `game/vendor/three.module.min.js` — Three.js r160, vendored.
- `screenshots/` — real renders of the game in a browser
  (`?shot=cover|rings|landing|score` stages each shot).

## License

MIT — see `LICENSE`.
