# Kitepost Over Brinewater

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/akbar9696/kitepost-over-brinewater/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/akbar9696/kitepost-over-brinewater/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

An original archipelago mail-flight game, built for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

One sunset, one little seaplane, every letter home by dusk. Fly three
sorties over the Brinewater islands from a chase camera with a lit
instrument panel and a glass-cockpit HUD (altitude, speed and heading
tapes, compass ribbon, chart minimap):

1. **Ring Relay** — thread five gold rings in order; centre hits pay double.
2. **Mail Drop** — drop parachute mail sacks onto three lit island zones;
   accuracy, speed and altitude decide the score.
3. **Storm Run Home** — slip two violet storm gates in gusting wind and
   rain, dodge the pleasure balloons, then land slow and level on the
   lit runway 07.

Fuel burns with throttle and boost, green fuel buoys top you up, balloon
strikes and hard arrivals cost hull, and a stall will drop the nose if
you get greedy in a climb. Score, grade (S–D), pause, restart, game over
and victory screens included. All art and sound are generated in code:
synthesised engine, chimes and fanfare via WebAudio, no assets, no
network requests.

## Play

Open `game/index.html` in a desktop browser. That is all — static files,
fully offline.

- **← →** or **A / D** turn · **↑ ↓** climb / sink · **W / S** throttle
- **SHIFT** boost · **SPACE** drop mail · drag mouse to steer, wheel = throttle
- **P** pause · **R** restart · **M** mute · **ENTER** start

## Source layout

One clear job per file under `game/src/`:

- `config.js` — tuning, palette, small math helpers
- `world.js` — islands, rings, drop zones, storm gates, balloons, runway
- `missions.js` — the three sorties, objective text, grading
- `physics.js` — flight model: throttle, turn, stall, wind, fuel, landing
- `input.js` — keyboard and mouse controls
- `sound.js` — synthesised engine and effects (WebAudio)
- `aircraft.js` — the Kitepost seaplane, drawn from the chase camera
- `hud.js` — altitude/speed tapes, compass, minimap, lit instrument panel
- `render.js` — sunset archipelago, islands, runway, rings, weather, screens
- `main.js` — game loop and sortie logic

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
