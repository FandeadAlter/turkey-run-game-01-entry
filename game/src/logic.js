// Bramble's Great Escape — pure game logic (no DOM, no canvas).
// Everything here is testable from Node: world creation, stepping,
// spawning, collisions, scoring, lives and the farmer chase.
// The renderer (render.js) only draws a world this module describes.

import { makeRng, rngInt, rngPick } from './rng.js';

export const VIEW_W = 960;
export const VIEW_H = 540;
export const PLAYER_X = 170;
export const GOAL_DISTANCE = 1500; // metres to the forest gate
export const START_LIVES = 3;
export const START_GAP = 100; // farmer gap: 100 = far behind, 0 = caught
export const HIT_GAP_COST = 34;
export const CORN_GAP_BONUS = 2;
export const FEATHER_GAP_BONUS = 5;

// Three running lanes (feet y-coordinates, top to bottom). Spacing is 90px:
// taller than any hazard, so a hazard in one lane can never touch the
// turkey in the lane above or below it.
export const LANES = [315, 405, 495];
export const LANE_COUNT = 3;

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;

export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_BALE = 'bale';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_GOLD_CORN = 'goldcorn';

export const SCORE_CORN = 10;
export const SCORE_FEATHER = 25;
export const SCORE_GOLD_CORN = 50;

const GRAVITY = 2400;
const JUMP_VELOCITY = -950; // high enough to clear a 96px oven through its whole x-overlap
const SLIDE_SECONDS = 0.5;
const LANE_SWITCH_SECONDS = 0.16;
const PLAYER_W = 62;
export const PLAYER_H = 64;
const BASE_SPEED = 300; // px/s at the start of a run
const MAX_SPEED = 560; // px/s near the forest gate
const PX_PER_METRE = 20;

/** Zone names by distance, farmyard -> kitchen -> forest edge. */
export function zoneAt(distance) {
  if (distance < 500) return 'farmyard';
  if (distance < 1000) return 'barn';
  if (distance < 1400) return 'kitchen';
  return 'forest';
}

/** Current run speed in px/s; ramps with distance. */
export function runSpeed(distance) {
  const t = Math.min(1, distance / GOAL_DISTANCE);
  return BASE_SPEED + (MAX_SPEED - BASE_SPEED) * t;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    time: 0,
    distance: 0,
    score: 0,
    lives: START_LIVES,
    gap: START_GAP,
    speed: BASE_SPEED,
    spawnIn: 1.2,
    over: false,
    won: false,
    best: 0, // best score this session, kept by the game shell
    cause: null, // 'caught' | 'lives' | null
    player: {
      lane: 1,
      laneY: LANES[1],
      y: 0, // jump offset above the lane (negative while airborne)
      vy: 0,
      airborne: false,
      sliding: false,
      slideT: 0,
      switchT: 0,
      runPhase: 0,
    },
    entities: [],
  };
}

export function playerBox(world) {
  const p = world.player;
  const h = p.sliding ? 34 : PLAYER_H;
  const top = p.laneY - h + p.y;
  return { x: PLAYER_X, y: top, w: PLAYER_W, h };
}

export function entityBox(e) {
  return { x: e.x, y: e.y, w: e.w, h: e.h };
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function entitySize(kind) {
  switch (kind) {
    case KIND_OVEN: return { w: 74, h: 72 }; // 72 < 90 lane spacing: never bleeds into the next lane
    case KIND_KNIFE: return { w: 78, h: 22 };
    case KIND_BALE: return { w: 66, h: 52 };
    case KIND_CORN: return { w: 34, h: 44 };
    case KIND_FEATHER: return { w: 30, h: 38 };
    case KIND_GOLD_CORN: return { w: 36, h: 46 };
    default: return { w: 40, h: 40 };
  }
}

/** Spawn one obstacle/pickup group ahead of the player, always leaving a way through. */
export function spawnGroup(world) {
  const rng = world.rng;
  const x = VIEW_W + 60;
  const roll = rng();
  const lanes = [0, 1, 2];
  // Shuffle lanes with the seeded stream.
  for (let i = lanes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }
  const add = (kind, lane, xOff) => {
    const size = entitySize(kind);
    let y;
    if (kind === KIND_KNIFE) y = LANES[lane] - 62; // flying at head height
    else y = LANES[lane] - size.h;
    world.entities.push({ kind, lane, x: x + xOff, y, w: size.w, h: size.h, active: true, spin: rng() * Math.PI * 2 });
  };
  if (roll < 0.45) {
    // One hazard, one or two pickups in the free lanes.
    add(rngPick(rng, [KIND_OVEN, KIND_BALE, KIND_KNIFE]), lanes[0], 0);
    add(rngPick(rng, [KIND_CORN, KIND_CORN, KIND_FEATHER]), lanes[1], rngInt(rng, 0, 90));
    if (rng() < 0.5) add(KIND_CORN, lanes[2], rngInt(rng, 40, 140));
  } else if (roll < 0.75) {
    // Two hazards in two lanes, pickup in the safe lane.
    add(rngPick(rng, [KIND_OVEN, KIND_BALE]), lanes[0], 0);
    add(KIND_KNIFE, lanes[1], rngInt(rng, 0, 60));
    add(rng() < 0.25 ? KIND_GOLD_CORN : KIND_CORN, lanes[2], rngInt(rng, 0, 80));
  } else if (roll < 0.9) {
    // A corn trail across all three lanes — a breather.
    for (let i = 0; i < 3; i += 1) add(KIND_CORN, i, i * 70);
    if (rng() < 0.3) add(KIND_FEATHER, rngInt(rng, 0, 2), 240);
  } else {
    // Double oven wall: jump it or take the one free lane.
    add(KIND_OVEN, lanes[0], 0);
    add(KIND_OVEN, lanes[1], 0);
    add(KIND_FEATHER, lanes[2], 30);
  }
}

/**
 * Advance the world by dt seconds.
 * input: { up, down, jump, slide } booleans for this step.
 * Returns an EVENT_* bitmask.
 */
export function stepWorld(world, dt, input) {
  if (world.over || world.won) return EVENT_NONE;
  let events = EVENT_NONE;
  const p = world.player;
  world.time += dt;
  world.speed = runSpeed(world.distance);
  world.distance += (world.speed * dt) / PX_PER_METRE;

  // --- player movement ---
  if (input.up && p.lane > 0 && p.switchT <= 0) {
    p.lane -= 1;
    p.switchT = LANE_SWITCH_SECONDS;
  }
  if (input.down && p.lane < LANE_COUNT - 1 && p.switchT <= 0) {
    p.lane += 1;
    p.switchT = LANE_SWITCH_SECONDS;
  }
  if (input.jump && !p.airborne && !p.sliding) {
    p.vy = JUMP_VELOCITY;
    p.airborne = true;
    p.sliding = false;
  }
  if (input.slide && !p.airborne) {
    // Holding slide keeps the turkey low: the timer refreshes while held,
    // so a long knife cannot catch the turkey standing back up mid-pass.
    p.sliding = true;
    p.slideT = SLIDE_SECONDS;
  }
  if (p.switchT > 0) p.switchT -= dt;
  const targetY = LANES[p.lane];
  const dy = targetY - p.laneY;
  const maxStep = (LANES[1] - LANES[0]) * (dt / LANE_SWITCH_SECONDS);
  p.laneY += Math.abs(dy) <= Math.abs(maxStep) ? dy : Math.sign(dy) * Math.abs(maxStep);
  if (p.airborne) {
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    if (p.y >= 0) {
      p.y = 0;
      p.vy = 0;
      p.airborne = false;
    }
  }
  if (p.sliding) {
    p.slideT -= dt;
    if (p.slideT <= 0) p.sliding = false;
  }
  p.runPhase += dt * (6 + world.speed / 90);

  // --- spawning ---
  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    spawnGroup(world);
    const t = Math.min(1, world.distance / GOAL_DISTANCE);
    world.spawnIn = 1.15 - 0.45 * t + world.rng() * 0.35;
  }

  // --- entities move, collide, retire ---
  const box = playerBox(world);
  for (const e of world.entities) {
    e.x -= world.speed * dt;
    if (e.kind === KIND_KNIFE) e.spin += dt * 9;
    if (!e.active) continue;
    if (e.x + e.w < -80) {
      e.active = false;
      continue;
    }
    if (rectsOverlap(box, entityBox(e))) {
      e.active = false;
      if (e.kind === KIND_CORN) {
        world.score += SCORE_CORN;
        world.gap = Math.min(START_GAP, world.gap + CORN_GAP_BONUS);
        events |= EVENT_PICKUP;
      } else if (e.kind === KIND_FEATHER) {
        world.score += SCORE_FEATHER;
        world.gap = Math.min(START_GAP, world.gap + FEATHER_GAP_BONUS);
        events |= EVENT_PICKUP;
      } else if (e.kind === KIND_GOLD_CORN) {
        world.score += SCORE_GOLD_CORN;
        world.gap = Math.min(START_GAP, world.gap + CORN_GAP_BONUS);
        events |= EVENT_PICKUP;
      } else {
        // Hazard hit: lose a life, the farmer surges closer.
        world.lives -= 1;
        world.gap -= HIT_GAP_COST;
        events |= EVENT_HIT;
      }
    }
  }
  world.entities = world.entities.filter((e) => e.active && e.x + e.w > -80);

  // Distance itself is score: every metre counts.
  world.score += (world.speed * dt) / PX_PER_METRE;

  // --- endings ---
  if (world.distance >= GOAL_DISTANCE) {
    world.won = true;
    world.score += 500; // escape bonus
    events |= EVENT_WIN;
    return events;
  }
  if (world.lives <= 0) {
    world.over = true;
    world.cause = 'lives';
    events |= EVENT_OVER;
    return events;
  }
  if (world.gap <= 0) {
    world.over = true;
    world.cause = 'caught';
    events |= EVENT_OVER;
    return events;
  }
  return events;
}

/** Farmer's screen x: closes in on the turkey as the gap shrinks. */
export function farmerX(world) {
  const closed = (START_GAP - world.gap) / START_GAP; // 0 = far behind, 1 = on the turkey
  return PLAYER_X - 150 + closed * 110;
}
