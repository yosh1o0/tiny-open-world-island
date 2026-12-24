# Bramblewick — a tiny open world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/yosh1o0/tiny-open-world-island/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/yosh1o0/tiny-open-world-island/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

One small island, eight landmarks, and a parcel that needs delivering before dusk.
You are Wren, Bramblewick's courier. Cross the island on foot or on the red
scooter: Fountain Village to Gullspire Lighthouse, Mirror Lake to Cinderpeak,
through Whisperwood and past the Sunpetal Windmill to the Old Star Ruins.
Chat with the neighbours, light the three hill beacons, gather fallen stars
along the roads, and watch the light roll from morning to golden dusk —
lamps and fireflies come out as the sun goes down.

## Controls

- **WASD / arrow keys** — walk (hold **Shift** to run)
- **E** — hop on / off the red scooter; **W/S** throttle and brake, **A/D** steer
- **M** — full island map with your dotted route
- **Mouse click** — walk to a point

The quest card, compass, dotted route and minimap always point at your current
task, and when the target is off-screen a labelled arrow at the screen edge
shows its name and distance: collect the parcel, deliver it to the lighthouse, light the beacons,
gather five fallen stars, then bring them home and free-roam the whole island.

## Run it

No build step and no network requests — plain static files.

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Screenshot scenes: `?shot=village`, `?shot=landmark`, `?shot=drive`, `?shot=map`.

## Layout

- `game/index.html` — page shell
- `game/src/world.js` — the island: landmarks, roads, neighbours, seeded scenery
- `game/src/render.js` — sea, terrain, landmarks, character, scooter, HUD, maps
- `game/src/main.js` — input, movement, quests, camera, game loop
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to `/output`
  (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `screenshots/` — four real renders of the game

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
