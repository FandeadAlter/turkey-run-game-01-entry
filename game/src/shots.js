// Bramble's Great Escape — screenshot staging for ?shot=title|play|caught|escaped.
// Each scene plays the real rules forward from a fresh seeded world, steered
// by a simple autopilot, so the frame is what a real game looks like and the
// same seed always gives the same frame. No input is needed.

import {
  PLAYER_X,
  LANES,
  KIND_OVEN,
  KIND_BALE,
  KIND_KNIFE,
  KIND_CORN,
  KIND_FEATHER,
  KIND_GOLD_CORN,
  EVENT_OVER,
  EVENT_WIN,
  createWorld,
  stepWorld,
  playerBox,
} from './logic.js';
import {
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_CAUGHT,
  SCREEN_ESCAPED,
} from './render.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 4;
const PLAY_SECONDS = 16;
const LIMIT_SECONDS = 300;

const HAZARDS = new Set([KIND_OVEN, KIND_BALE, KIND_KNIFE]);
const KNIVES = new Set([KIND_KNIFE]);
const PICKUPS = new Set([KIND_CORN, KIND_FEATHER, KIND_GOLD_CORN]);

function nearestOfKind(world, lane, maxDist, kinds) {
  let best = null;
  for (const e of world.entities) {
    if (!e.active || e.lane !== lane || !kinds.has(e.kind)) continue;
    const d = e.x - PLAYER_X;
    // Still a threat while any part of it is ahead of the turkey's left edge.
    if (d + e.w < 0 || d > maxDist) continue;
    if (!best || d < best.d) best = { e, d };
  }
  return best;
}

function laneDanger(world, lane) {
  let danger = 0;
  for (const e of world.entities) {
    if (!e.active || !HAZARDS.has(e.kind) || e.lane !== lane) continue;
    const d = e.x - PLAYER_X;
    if (d + e.w > 0 && d < 420) danger += 1;
  }
  return danger;
}

/**
 * The autopilot: pick the safest lane, jump ground hazards and slide under
 * knives — timed to the hazard's arrival, not a moment sooner, so the
 * turkey is still airborne (or still sliding) when the hazard passes —
 * and drift toward corn only when the lane it wants is safe.
 */
export function autopilot(world) {
  const p = world.player;
  const input = { up: false, down: false, jump: false, slide: false };
  // Hazards and pickups are looked up separately: a corn cob in front must
  // never hide the knife behind it.
  const hazard = nearestOfKind(world, p.lane, 340, HAZARDS);
  const dangerHere = laneDanger(world, p.lane);

  // Safest lane nearby; prefer staying put on a tie.
  let bestLane = p.lane;
  let bestDanger = dangerHere;
  for (let lane = 0; lane < LANES.length; lane += 1) {
    const d = laneDanger(world, lane);
    if (d < bestDanger) {
      bestDanger = d;
      bestLane = lane;
    }
  }
  const moveToBest = () => {
    if (bestLane < p.lane) input.up = true;
    else if (bestLane > p.lane) input.down = true;
  };

  if (hazard) {
    const { e, d } = hazard;
    if (e.kind === KIND_KNIFE) {
      // Close knife: slide under it. Far knife: leave its lane.
      if (d < 150) input.slide = true;
      else if (d > 320) moveToBest();
      return input;
    }
    // Ground hazard (oven / bale).
    if (bestLane !== p.lane && bestDanger < dangerHere && d > 90) {
      // A clear lane beats jumping — and the jump arc rises 180px, so it
      // crosses the lane above: never jump into a passing knife.
      moveToBest();
      return input;
    }
    if (d < 180) {
      const knifeAbove = p.lane > 0
        ? nearestOfKind(world, p.lane - 1, 340, KNIVES)
        : null;
      if (knifeAbove && d > 60) {
        // Hold: wait for the knife above to pass before jumping into its lane.
      } else if (!p.airborne) {
        input.jump = true;
      }
      return input;
    }
    if (d > 320) moveToBest();
    return input;
  }
  // No hazard ahead in this lane: drift toward the nearest pickup when both
  // lanes are safe, else move to the safest lane.
  const pickup = nearestOfKind(world, p.lane, 340, PICKUPS);
  if (pickup && dangerHere === 0 && laneDanger(world, pickup.e.lane) === 0) {
    if (pickup.e.lane < p.lane) input.up = true;
    else if (pickup.e.lane > p.lane) input.down = true;
    return input;
  }
  moveToBest();
  return input;
}

/** The careless pilot: never dodges, so the farmer always catches Bramble. */
function idlePilot() {
  return { up: false, down: false, jump: false, slide: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.best = 0;
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, autopilot(world));
    }
    return { screen: SCREEN_TITLE, world };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const events = stepWorld(world, STEP, autopilot(world));
      if (events & EVENT_OVER || events & EVENT_WIN) break;
    }
    return { screen: SCREEN_PLAY, world };
  }
  if (name === 'caught') {
    for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
      const events = stepWorld(world, STEP, idlePilot());
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_CAUGHT, world };
  }
  // escaped
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    const events = stepWorld(world, STEP, autopilot(world));
    if (events & EVENT_WIN) break;
    if (events & EVENT_OVER) break; // autopilot failed: show the caught screen instead
  }
  return { screen: world.won ? SCREEN_ESCAPED : SCREEN_CAUGHT, world };
}

export { createWorld };
