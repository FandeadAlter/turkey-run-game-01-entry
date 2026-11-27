[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/FandeadAlter/turkey-run-game-01-entry/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/FandeadAlter/turkey-run-game-01-entry/reward.svg)](https://make.fun/c/turkey-run-game-01)

Built for the [make.fun bounty "Make the best turkey escape game"](https://make.fun/c/turkey-run-game-01) (turkey-run-game-01, $250).

# Bramble's Great Escape — Run for the Forest Gate

Thanksgiving is tomorrow. Farmer Hobb has the oven on and the carving knife
out — and you are the dinner. Play Bramble the turkey in a side-scrolling
escape across the farmyard, past the barn, through the kitchen, and out to
the forest gate 1500 metres away. The farmer chases from behind the whole
way: every tumble lets him close in, every corn cob buys a little room.

## How it plays

- **Run:** Bramble auto-runs. You steer, jump and slide.
- **Dodge:** hot ovens and hay bales on the ground (jump them), carving
  knives flying at head height (slide under them). Switching lanes avoids
  all three — but mind the jump: Bramble's leap rises into the lane above,
  so don't jump under a knife flying overhead.
- **Collect:** corn (+10), feathers (+25), golden corn (+50). Pickups also
  push Farmer Hobb back a step.
- **Survive:** 3 lives. A hit costs a life and lets the farmer surge closer.
  Lose all 3 lives — or let him catch up — and it's **CAUGHT**.
- **Escape:** reach the forest gate at 1500 m for the **ESCAPED** ending
  (+500 escape bonus). Speed ramps up as the farm falls behind, and the
  scenery changes with the zones: farmyard → barn → kitchen → forest.

## Controls

| Input | Action |
|---|---|
| ↑ / W | Lane up |
| ↓ / S | Lane down |
| Space or mouse click | Jump |
| Shift or C (hold) | Slide under knives |
| Enter | Start |
| P | Pause |
| M | Mute |
| R | Restart |

All sound is synthesised with WebAudio (gobbles, boings, chirps, a plucky
loop) — no audio files. All art is drawn in code on a 2D canvas.

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): validates the
  entry, copies `game/` and `screenshots/` to `/output`, writes
  `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` — opens in desktop Chrome and plays, offline.
- `game/src/logic.js` — pure game logic (world, stepping, spawning,
  collisions, scoring, the farmer chase). No DOM — unit-tested in Node.
- `game/src/render.js` — all canvas drawing: Bramble, Farmer Hobb, oven,
  knife, corn, zones, HUD, title and end screens.
- `game/src/audio.js` — WebAudio sound effects and music loop.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=`) plus
  the autopilot that plays the real rules forward.
- `game/src/main.js` — game shell: loop, screens, shot parameters.
- `game/src/rng.js` — seeded RNG (mulberry32) for deterministic runs.
- `screenshots/` — 4 real renders of the game's own code (see `shots.json`).
- `tests/logic.test.mjs` — 16 Node tests for the pure logic
  (`node --test tests/logic.test.mjs`).

## Screenshot staging

The game supports `?shot=title|play|caught|escaped&seed=1` — each stages
its scene deterministically from the seeded world with no interaction
needed (see `shots.json`). The same seed always gives the same frame.

## Play it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` from any static server. No network request is
made; every file the game loads lives under `game/`.

## License

MIT — see `LICENSE`.
