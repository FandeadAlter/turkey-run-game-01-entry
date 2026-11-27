// Bramble's Great Escape — game shell: loop, screens, input wiring, sound.
// Reads ?shot=title|play|caught|escaped&seed=N for deterministic staging;
// without it, plays the game normally from the title screen.

import {
  VIEW_W,
  VIEW_H,
  EVENT_HIT,
  EVENT_PICKUP,
  EVENT_OVER,
  EVENT_WIN,
  createWorld,
  stepWorld,
} from './logic.js';
import {
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_PAUSED,
  SCREEN_CAUGHT,
  SCREEN_ESCAPED,
  drawFrame,
} from './render.js';
import { createInput, attachInput, takeAction, readMove } from './input.js';
import { stageShot } from './shots.js';
import {
  ensureAudio,
  setMuted,
  isMuted,
  sfx,
  startMusic,
  stopMusic,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const input = createInput();
attachInput(canvas, input);

let world = createWorld(seed);
let screen = SCREEN_TITLE;
let paused = false;
let best = 0;
let last = performance.now();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startRun() {
  world = createWorld((seed + Math.floor(Math.random() * 100000)) % 2147483647);
  world.best = best;
  screen = SCREEN_PLAY;
  paused = false;
  ensureAudio();
  sfx.gobble();
  startMusic();
  announce('Bramble is running! Dodge the ovens and knives, grab the corn, reach the forest gate.');
}

function endRun(escaped) {
  best = Math.max(best, Math.floor(world.score));
  world.best = best;
  screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
  stopMusic();
  if (escaped) sfx.escaped();
  else sfx.caught();
  announce(escaped
    ? `Escaped! Bramble reached the forest gate with ${Math.floor(world.score)} points.`
    : `Caught! Farmer Hobb got Bramble after ${Math.floor(world.distance)} metres. Score ${Math.floor(world.score)}.`);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (takeAction(input, 'mute')) {
    setMuted(!isMuted());
    world.muted = isMuted();
  }

  if (screen === SCREEN_TITLE) {
    if (takeAction(input, 'start') || input.click) {
      input.click = null;
      startRun();
    }
    // Title shows a live demo run behind the panel.
    stepWorld(world, dt, { up: false, down: false, jump: Math.random() < 0.002, slide: false });
    if (world.over || world.won) world = createWorld(seed);
  } else if (screen === SCREEN_PLAY) {
    if (takeAction(input, 'pause')) {
      paused = !paused;
      screen = paused ? SCREEN_PAUSED : SCREEN_PLAY;
    }
    if (takeAction(input, 'restart')) {
      startRun();
    }
    if (!paused) {
      const events = stepWorld(world, dt, readMove(input));
      if (events & EVENT_PICKUP) {
        if (world.score > 0) sfx.pickup();
      }
      if (events & EVENT_HIT) {
        sfx.hit();
        sfx.gobble();
        announce(`Ouch! Bramble lost a life — ${world.lives} left, Farmer Hobb is closing in.`);
      }
      if (events & EVENT_WIN) endRun(true);
      else if (events & EVENT_OVER) endRun(false);
      if (input.click) input.click = null;
    }
  } else if (screen === SCREEN_PAUSED) {
    if (takeAction(input, 'pause')) {
      paused = false;
      screen = SCREEN_PLAY;
    }
    if (takeAction(input, 'restart')) startRun();
  } else {
    // Caught / escaped end screens.
    if (takeAction(input, 'restart') || takeAction(input, 'start') || input.click) {
      input.click = null;
      startRun();
    }
  }

  world.muted = isMuted();
  drawFrame(ctx, world, screen);
  requestAnimationFrame(frame);
}

if (shotName) {
  // Deterministic staging: play the real rules forward, draw once, hold.
  const staged = stageShot(shotName, createWorld(seed));
  world = staged.world;
  world.best = Math.floor(world.score);
  screen = staged.screen;
  drawFrame(ctx, world, screen);
  announce(`Bramble's Great Escape — staged scene: ${shotName}.`);
} else {
  announce("Bramble's Great Escape — press Enter or click to run from Thanksgiving dinner.");
  requestAnimationFrame(frame);
}
