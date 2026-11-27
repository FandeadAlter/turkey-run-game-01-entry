// Logic tests for Bramble's Great Escape (game/src/logic.js + shots.js).
// Run with: node --test tests/logic.test.mjs
// Pure logic only — no DOM, no canvas — so it runs in plain Node.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorld,
  stepWorld,
  spawnGroup,
  rectsOverlap,
  zoneAt,
  runSpeed,
  farmerX,
  playerBox,
  GOAL_DISTANCE,
  START_LIVES,
  START_GAP,
  HIT_GAP_COST,
  EVENT_HIT,
  EVENT_PICKUP,
  EVENT_OVER,
  EVENT_WIN,
  KIND_OVEN,
  KIND_BALE,
  KIND_KNIFE,
  KIND_CORN,
  LANES,
} from '../game/src/logic.js';
import { autopilot, stageShot } from '../game/src/shots.js';

const STEP = 1 / 60;
const IDLE = { up: false, down: false, jump: false, slide: false };

function runFor(world, seconds, pilot) {
  let events = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    events |= stepWorld(world, STEP, pilot ? pilot(world) : IDLE);
    if (events & EVENT_OVER || events & EVENT_WIN) break;
  }
  return events;
}

test('world starts in a sane state', () => {
  const w = createWorld(1);
  assert.equal(w.lives, START_LIVES);
  assert.equal(w.gap, START_GAP);
  assert.equal(w.distance, 0);
  assert.equal(w.score, 0);
  assert.equal(w.over, false);
  assert.equal(w.won, false);
  assert.equal(w.player.lane, 1);
  assert.equal(w.entities.length, 0);
});

test('distance and score grow while running', () => {
  const w = createWorld(1);
  runFor(w, 5, null);
  assert.ok(w.distance > 60, `distance ${w.distance} should pass 60m in 5s`);
  assert.ok(w.score >= w.distance, 'score includes distance');
  assert.ok(w.entities.length > 0, 'hazards/pickups spawn');
});

test('speed ramps up with distance', () => {
  assert.ok(runSpeed(0) < runSpeed(750));
  assert.ok(runSpeed(750) < runSpeed(1500));
  assert.equal(runSpeed(99999), runSpeed(GOAL_DISTANCE));
});

test('zones progress farmyard -> barn -> kitchen -> forest', () => {
  assert.equal(zoneAt(0), 'farmyard');
  assert.equal(zoneAt(499), 'farmyard');
  assert.equal(zoneAt(500), 'barn');
  assert.equal(zoneAt(1000), 'kitchen');
  assert.equal(zoneAt(1400), 'forest');
  assert.equal(zoneAt(1500), 'forest');
});

test('rect overlap detects touching boxes and rejects gaps', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 20, w: 10, h: 10 }), false);
});

test('jumping clears a ground oven in the same lane', () => {
  const w = createWorld(7);
  // Place an oven right in front of the turkey, same lane.
  w.entities.push({ kind: KIND_OVEN, lane: 1, x: 260, y: LANES[1] - 72, w: 74, h: 72, active: true, spin: 0 });
  const before = w.lives;
  let jumped = false;
  for (let i = 0; i < 2 / STEP; i += 1) {
    const input = { ...IDLE, jump: !jumped && w.entities[0] && w.entities[0].x - 170 < 130 };
    if (input.jump) jumped = true;
    stepWorld(w, STEP, input);
    if (w.lives < before) break;
  }
  assert.equal(jumped, true, 'the test jumped');
  assert.equal(w.lives, before, 'no life lost jumping the oven');
});

test('standing still into an oven costs a life and closes the farmer gap', () => {
  const w = createWorld(7);
  w.entities.push({ kind: KIND_OVEN, lane: 1, x: 260, y: LANES[1] - 72, w: 74, h: 72, active: true, spin: 0 });
  const events = runFor(w, 2, null);
  assert.ok(events & EVENT_HIT, 'a hit event fired');
  assert.equal(w.lives, START_LIVES - 1);
  assert.equal(w.gap, START_GAP - HIT_GAP_COST);
});

test('corn pickup adds score and pushes the farmer back', () => {
  const w = createWorld(7);
  w.gap = 50;
  const box = playerBox(w);
  w.entities.push({ kind: KIND_CORN, lane: 1, x: box.x + 5, y: box.y + 5, w: 34, h: 44, active: true, spin: 0 });
  const scoreBefore = w.score;
  const events = stepWorld(w, STEP, IDLE);
  assert.ok(events & EVENT_PICKUP, 'a pickup event fired');
  assert.ok(w.score > scoreBefore + 9, 'corn is worth 10 points');
  assert.ok(w.gap > 50, 'corn restores farmer gap');
});

test('sliding under a knife avoids the hit', () => {
  const w = createWorld(7);
  w.entities.push({ kind: KIND_KNIFE, lane: 1, x: 280, y: LANES[1] - 62, w: 78, h: 22, active: true, spin: 0 });
  const before = w.lives;
  for (let i = 0; i < 2 / STEP; i += 1) {
    stepWorld(w, STEP, { ...IDLE, slide: true });
    if (w.lives < before) break;
  }
  assert.equal(w.lives, before, 'sliding under the knife costs no life');
});

test('three hits end the run as caught', () => {
  const w = createWorld(7);
  // Teleport a fresh oven onto the turkey three times.
  for (let hit = 0; hit < 3; hit += 1) {
    const box = playerBox(w);
    w.entities.push({ kind: KIND_OVEN, lane: w.player.lane, x: box.x, y: box.y, w: 74, h: 72, active: true, spin: 0 });
    stepWorld(w, STEP, IDLE);
  }
  assert.equal(w.over, true);
  assert.ok(w.cause === 'lives' || w.cause === 'caught');
});

test('farmer closes in as the gap shrinks', () => {
  const w = createWorld(1);
  const far = farmerX(w);
  w.gap = 10;
  const near = farmerX(w);
  assert.ok(near > far, 'a small gap puts the farmer closer to the turkey');
  assert.ok(near < 170, 'the farmer stays behind the turkey');
});

test('spawn groups always leave a passable lane', () => {
  const w = createWorld(42);
  for (let i = 0; i < 40; i += 1) {
    const before = w.entities.length;
    spawnGroup(w);
    const group = w.entities.slice(before);
    const hazards = group.filter((e) => e.kind === KIND_OVEN || e.kind === KIND_BALE || e.kind === KIND_KNIFE);
    const blocked = new Set(hazards.map((e) => e.lane));
    assert.ok(blocked.size <= 2, `group ${i} blocks lanes ${[...blocked]} — a lane must stay open`);
  }
});

test('same seed stages the same play frame (deterministic shots)', () => {
  const a = stageShot('play', createWorld(1));
  const b = stageShot('play', createWorld(1));
  assert.equal(a.screen, b.screen);
  assert.equal(Math.floor(a.world.score), Math.floor(b.world.score));
  assert.equal(Math.floor(a.world.distance), Math.floor(b.world.distance));
  assert.equal(a.world.lives, b.world.lives);
});

test('autopilot survives a full play scene without dying', () => {
  const staged = stageShot('play', createWorld(1));
  assert.equal(staged.screen, 'play');
  assert.ok(staged.world.lives >= 2, `autopilot kept ${staged.world.lives} lives`);
  assert.ok(staged.world.score > 50, 'autopilot scored points');
});

test('idle pilot gets caught (caught shot ends the run)', () => {
  const staged = stageShot('caught', createWorld(1));
  assert.equal(staged.screen, 'caught');
  assert.equal(staged.world.over, true);
});

test('autopilot can reach the forest gate (escaped shot wins)', () => {
  const staged = stageShot('escaped', createWorld(1));
  assert.equal(staged.screen, 'escaped');
  assert.equal(staged.world.won, true);
  assert.ok(staged.world.distance >= GOAL_DISTANCE);
});
