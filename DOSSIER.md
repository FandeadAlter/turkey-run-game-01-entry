# Dossier — Bramble's Great Escape: Run for the Forest Gate

**Competition:** turkey-run-game-01 — "Make the best turkey escape game" ($250, closes 29 Nov 2026 09:00 WIB)
**Game title:** Bramble's Great Escape — Run for the Forest Gate
**Genre:** side-scrolling 3-lane runner, desktop browser, keyboard + mouse, offline static files.

## What the game is

Bramble the turkey wakes up on Thanksgiving morning to the smell of the oven
and the glint of Farmer Hobb's carving knife. The game is the run from the
farmyard to the forest gate, 1500 metres away, with the farmer chasing the
whole way. It is an original game: its own turkey, farmer, farm and kitchen,
its own art drawn in code, its own synthesised sounds, and no copied
character, level or tune from any commercial game.

## How it plays

- Bramble auto-runs; the player steers between three lanes (↑/W, ↓/S),
  jumps (Space or mouse click) and slides (hold Shift or C).
- **Hazards:** hot ovens and hay bales sit on the ground — jump them or
  change lanes. Carving knives fly at head height — slide under them or
  change lanes. A jump rises 180 px, so it crosses the lane above: jumping
  under a knife flying overhead is a real, visible risk the player must
  read. That trade-off is the game's central skill.
- **Pickups:** corn (+10), feathers (+25), golden corn (+50). Pickups also
  push Farmer Hobb back, so grabbing corn is both score and safety.
- **The chase:** 3 lives. Every hit costs a life and lets the farmer surge
  closer (his position on screen shows it, with a warning when he is close).
  Lose all 3 lives, or let the gap reach zero, and the run ends **CAUGHT**.
- **The goal:** reach the forest gate at 1500 m for the **ESCAPED** ending
  (+500 escape bonus). Speed ramps from 300 to 560 px/s as the run goes on,
  spawns get denser, and the scenery changes through four zones — farmyard,
  barn, kitchen, forest — each with its own palette and background props.
- **Screens:** title (with a live demo run behind the panel), play with HUD
  (score, distance and metres-to-gate, progress bar, lives as hearts, farmer
  proximity warning), pause, and two end screens (caught / escaped) with
  score, distance, session best and restart.
- **Sound:** every effect is synthesised with WebAudio — Bramble's gobble,
  jump boing, pickup chirps, hit thud, caught sting, escape fanfare — plus a
  light plucky music loop. M mutes.

## How it meets each judged element

1. **Complete turkey escape game, shown in its screenshots:** title screen,
   mid-run play with HUD (score / distance / lives), caught end screen and
   escaped end screen — four real renders of the game's own code, staged
   deterministically with `?shot=title|play|caught|escaped&seed=1`. The
   player is a turkey escaping becoming Thanksgiving dinner, chased by the
   farmer, dodging the oven and the carving knife, with a restart on both
   end screens.
2. **Fun and depth:** dodging, jumping, sliding and lane choice; the farmer
   chases, closes in on every hit and is pushed back by pickups; hazards and
   speed grow from farmyard to kitchen; the 1500 m goal and the escape bonus
   give a reason to run again, and the session best is shown on every end
   screen.
3. **Feel and polish:** controls answer at once (edge-triggered jumps,
   held-slide), clear feedback on hit (thud + gobble + farmer surge +
   on-screen warning), caught/escaped stings and fanfare, pause, mute,
   restart, and tuning that keeps a narrow escape fair — the jump arc was
   measured against oven width and speed so a well-timed jump always clears.
4. **Look and originality:** hand-drawn canvas art in a coherent autumn
   palette — fanned-tail turkey, straw-hat farmer with rolling pin, glowing
   ovens, spinning knives, pumpkins, barn, kitchen pots, pine forest and the
   wooden forest gate. No asset is borrowed.
5. **Structure:** the source is split by job — `logic.js` (pure rules,
   unit-tested), `render.js` (all drawing), `audio.js` (synth sound),
   `input.js` (keyboard/mouse), `shots.js` (staging + autopilot),
   `main.js` (shell/loop), `rng.js` (seeded RNG) — named for what they do.

## Determinism and testing

- A seeded RNG (mulberry32) drives every spawn; `?seed=1` stages the same
  frame on every load. Verified: the same seed stages the same play frame
  (identical score, distance and lives).
- `tests/logic.test.mjs`: 16 Node tests, all passing — world setup, scoring,
  zones, speed ramp, collisions, jumping an oven, sliding under a knife,
  corn/gap economy, three-hit game over, farmer position, spawn fairness
  (every group leaves a passable lane), shot determinism, autopilot
  surviving the play scene, idle pilot getting caught, autopilot escaping.
- The autopilot that stages the screenshots was tuned against real failure
  modes found by testing (jump timing, lane-bleed collisions, slide expiry,
  jumping into the lane above) and now escapes the full 1500 m on seeds 1–3.

## Files

- `main.ts` — hand-in program (Node 22, stdlib only), with pre-flight checks.
- `vendor/makefun-game.ts` — kit copy, unchanged.
- `game/index.html` + `game/src/*.js` — the playable game, offline.
- `screenshots/` — 4 renders (see `shots.json`).
- `tests/logic.test.mjs` — logic tests.
- `serve.ts` — local static server for play-testing.
- `README.md`, `LICENSE` (MIT), `DOSSIER.md` (this file).
