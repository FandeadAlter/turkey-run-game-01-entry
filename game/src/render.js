// Bramble's Great Escape — every pixel is drawn in code on a 2D canvas.
// No images, no fonts from the network: autumn palette, hand-drawn turkey
// (Bramble), farmer (Farmer Hobb), oven, carving knife, corn and feathers.

import {
  VIEW_W,
  VIEW_H,
  PLAYER_X,
  GOAL_DISTANCE,
  LANES,
  KIND_OVEN,
  KIND_KNIFE,
  KIND_BALE,
  KIND_CORN,
  KIND_FEATHER,
  KIND_GOLD_CORN,
  zoneAt,
  farmerX,
  playerBox,
} from './logic.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

const SKY = {
  farmyard: ['#ffd98a', '#f7b267'],
  barn: ['#f2a65a', '#d9822b'],
  kitchen: ['#e8a04c', '#c97b2d'],
  forest: ['#9dbb6e', '#5d8a4a'],
};
const GROUND = {
  farmyard: '#8a6b3f',
  barn: '#7a5a33',
  kitchen: '#9c6644',
  forest: '#4f7038',
};

function zoneBlend(world) {
  const z = zoneAt(world.distance);
  return { zone: z, sky: SKY[z], ground: GROUND[z] };
}

function drawBackground(ctx, world) {
  const { sky, ground } = zoneBlend(world);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(0.62, sky[1]);
  grad.addColorStop(0.62, ground);
  grad.addColorStop(1, '#5d4426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun / moon and drifting clouds.
  ctx.fillStyle = 'rgba(255, 244, 200, 0.95)';
  ctx.beginPath();
  ctx.arc(820, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  const drift = (world.distance * 6) % 1200;
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 - drift) % 1100 + 1100) % 1100 - 80;
    ctx.beginPath();
    ctx.ellipse(cx, 60 + i * 34, 52, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const zone = zoneAt(world.distance);
  if (zone === 'farmyard' || zone === 'barn') drawFarmyard(ctx, world);
  if (zone === 'kitchen') drawKitchen(ctx, world);
  if (zone === 'forest') drawForest(ctx, world);

  // Ground lane guides.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 18]);
  for (const y of LANES) {
    ctx.beginPath();
    ctx.moveTo(0, y + 8);
    ctx.lineTo(VIEW_W, y + 8);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawFarmyard(ctx, world) {
  const off = (world.distance * 20) % 240;
  // Red barn silhouette.
  ctx.fillStyle = '#a63d2f';
  ctx.fillRect(640 - off * 0.4, 150, 190, 130);
  ctx.fillStyle = '#7e2c21';
  ctx.beginPath();
  ctx.moveTo(630 - off * 0.4, 150);
  ctx.lineTo(735 - off * 0.4, 96);
  ctx.lineTo(840 - off * 0.4, 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(712 - off * 0.4, 210, 46, 70);
  // Fence posts scrolling past.
  ctx.fillStyle = '#6b4a26';
  for (let x = -off; x < VIEW_W + 240; x += 120) {
    ctx.fillRect(x, 268, 10, 34);
    ctx.fillRect(x + 56, 268, 10, 34);
    ctx.fillRect(x, 276, 66, 6);
  }
  // Pumpkins.
  ctx.fillStyle = '#e07830';
  for (let x = 120 - off; x < VIEW_W; x += 260) {
    ctx.beginPath();
    ctx.ellipse(x, 292, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hay bales in the distance.
  ctx.fillStyle = '#d9b45b';
  for (let x = 300 - off; x < VIEW_W; x += 340) {
    ctx.beginPath();
    ctx.arc(x, 288, 22, Math.PI, 0);
    ctx.fill();
  }
}

function drawKitchen(ctx, world) {
  const off = (world.distance * 20) % 200;
  // Chequered floor band and a window with autumn light.
  ctx.fillStyle = 'rgba(60, 30, 10, 0.25)';
  ctx.fillRect(0, 120, VIEW_W, 150);
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(90, 60, 150, 110);
  ctx.fillStyle = '#f2b950';
  ctx.fillRect(100, 70, 130, 90);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 6;
  ctx.strokeRect(90, 60, 150, 110);
  ctx.beginPath();
  ctx.moveTo(165, 60);
  ctx.lineTo(165, 170);
  ctx.moveTo(90, 115);
  ctx.lineTo(240, 115);
  ctx.stroke();
  // Hanging pots.
  ctx.strokeStyle = '#5d4426';
  ctx.lineWidth = 4;
  for (let x = 420 - off; x < VIEW_W; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, 78);
    ctx.stroke();
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath();
    ctx.arc(x, 92, 18, 0, Math.PI);
    ctx.fill();
  }
}

function drawForest(ctx, world) {
  const off = (world.distance * 20) % 180;
  // Pine silhouettes closing in — freedom is near.
  for (let x = -off; x < VIEW_W + 180; x += 90) {
    const h = 130 + ((x * 7) % 60);
    ctx.fillStyle = '#2f5230';
    ctx.beginPath();
    ctx.moveTo(x, 300 - h);
    ctx.lineTo(x - 34, 300);
    ctx.lineTo(x + 34, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 4, 300, 8, 22);
  }
  // The forest gate: two posts and a wooden arch, the finish line.
  const gateX = VIEW_W - 130 - Math.max(0, (GOAL_DISTANCE - world.distance)) * 0.4;
  drawGate(ctx, Math.min(gateX, VIEW_W - 60), 150);
}

function drawGate(ctx, x, top) {
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(x, top, 16, 180);
  ctx.fillRect(x + 104, top, 16, 180);
  ctx.fillStyle = '#8a6b3f';
  ctx.fillRect(x - 8, top - 14, 136, 22);
  ctx.fillStyle = '#f4e3c2';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST GATE', x + 60, top + 4);
  ctx.fillStyle = '#4f7038';
  ctx.beginPath();
  ctx.arc(x + 60, top + 60, 34, 0, Math.PI * 2);
  ctx.fill();
}

/** Bramble the turkey: brown body, fanned tail, red wattle, running legs. */
export function drawTurkey(ctx, x, laneY, yOff, runPhase, sliding) {
  ctx.save();
  ctx.translate(x + 31, laneY + yOff);
  const bob = Math.sin(runPhase) * 3;
  if (sliding) {
    // Low slide: body flattened, tail up.
    ctx.rotate(-0.25);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -14, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.arc(30, -22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(40, -24);
    ctx.lineTo(52, -20);
    ctx.lineTo(40, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(36, -12, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tail feather fan.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.32 - Math.PI / 2);
      ctx.fillStyle = i % 2 === 0 ? '#7a4a1f' : '#9c6a2f';
      ctx.beginPath();
      ctx.ellipse(0, -34, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -26 + bob, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.ellipse(-4, -20 + bob, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle, eye.
    ctx.fillStyle = '#7a6a8a';
    ctx.beginPath();
    ctx.arc(24, -52 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(34, -54 + bob);
    ctx.lineTo(48, -50 + bob);
    ctx.lineTo(34, -46 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(30, -40 + bob, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(27, -55 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Running legs.
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 4;
    const legSwing = Math.sin(runPhase) * 10;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-6 + legSwing, 4);
    ctx.moveTo(8, 0);
    ctx.lineTo(8 - legSwing, 4);
    ctx.stroke();
  }
  ctx.restore();
}

/** Farmer Hobb: straw hat, red shirt, blue overalls, rolling pin in hand. */
export function drawFarmer(ctx, x, runPhase, angry) {
  ctx.save();
  ctx.translate(x, LANES[1] + 4);
  const bob = Math.abs(Math.sin(runPhase * 1.1)) * 4;
  // Legs pumping.
  ctx.strokeStyle = '#3a5a8a';
  ctx.lineWidth = 7;
  const swing = Math.sin(runPhase * 1.1) * 12;
  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - swing, 0);
  ctx.stroke();
  // Overalls body.
  ctx.fillStyle = '#3a5a8a';
  ctx.fillRect(-18, -72 - bob, 36, 42);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-18, -72 - bob, 36, 14);
  // Arms reaching forward.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(12, -64 - bob);
  ctx.lineTo(34, -50 - bob);
  ctx.stroke();
  // Rolling pin.
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(30, -58 - bob, 26, 8);
  // Head with straw hat.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(0, -86 - bob, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(0, -94 - bob, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -108 - bob, 24, 12);
  // Angry eyes when close.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(-5, -88 - bob, 2, 0, Math.PI * 2);
  ctx.arc(6, -88 - bob, 2, 0, Math.PI * 2);
  ctx.fill();
  if (angry) {
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -94 - bob);
    ctx.lineTo(-2, -91 - bob);
    ctx.moveTo(9, -94 - bob);
    ctx.lineTo(3, -91 - bob);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOven(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  // Hot oven: black body, glowing door, chimney smoke.
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(0, 0, e.w, e.h);
  ctx.fillStyle = '#ff7b2f';
  ctx.beginPath();
  ctx.arc(e.w / 2, 16, 7 + Math.sin(e.x * 0.05) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf5a';
  ctx.fillRect(10, 26, e.w - 20, e.h - 38);
  ctx.fillStyle = '#7a2d12';
  ctx.fillRect(10, 26, e.w - 20, 7);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(e.w / 2, 26 + (e.h - 38) / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', e.w / 2, e.h - 4);
  ctx.restore();
}

function drawKnife(ctx, e) {
  ctx.save();
  ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
  ctx.rotate(e.spin);
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(-38, -6);
  ctx.lineTo(14, -6);
  ctx.lineTo(38, 0);
  ctx.lineTo(14, 6);
  ctx.lineTo(-38, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-38, -7, 22, 14);
  ctx.restore();
}

function drawBale(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath();
  ctx.arc(e.w / 2, e.h, e.w / 2, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#a8842f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(e.w / 2, e.h, e.w / 2 - 10, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(e.w / 2, e.h, e.w / 2 - 20, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawCorn(ctx, e, gold) {
  ctx.save();
  ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
  ctx.rotate(Math.sin(e.x * 0.02) * 0.12);
  ctx.fillStyle = gold ? '#ffd94d' : '#f2c230';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gold ? '#fff3a0' : '#ffe27a';
  for (let r = -1; r <= 1; r += 1) {
    ctx.beginPath();
    ctx.ellipse(r * 6, 0, 3, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4f7038';
  ctx.beginPath();
  ctx.moveTo(-8, 16);
  ctx.lineTo(0, 26);
  ctx.lineTo(8, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, e) {
  ctx.save();
  ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
  ctx.rotate(Math.sin(e.x * 0.03) * 0.3);
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a9a9a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 16);
  ctx.stroke();
  ctx.restore();
}

function drawEntity(ctx, e) {
  if (e.kind === KIND_OVEN) drawOven(ctx, e);
  else if (e.kind === KIND_KNIFE) drawKnife(ctx, e);
  else if (e.kind === KIND_BALE) drawBale(ctx, e);
  else if (e.kind === KIND_CORN) drawCorn(ctx, e, false);
  else if (e.kind === KIND_GOLD_CORN) drawCorn(ctx, e, true);
  else if (e.kind === KIND_FEATHER) drawFeather(ctx, e);
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 18, 35);
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  const remaining = Math.max(0, GOAL_DISTANCE - Math.floor(world.distance));
  ctx.fillText(`${Math.floor(world.distance)} m  •  ${remaining} m to the forest gate`, VIEW_W / 2, 33);
  // Lives as hearts.
  ctx.textAlign = 'right';
  let hearts = '';
  for (let i = 0; i < 3; i += 1) hearts += i < world.lives ? '♥' : '♡';
  ctx.fillStyle = world.lives === 1 ? '#ff6b6b' : '#ff8fa3';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(hearts, VIEW_W - 18, 35);
  // Progress bar to the gate.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(18, 60, 300, 10);
  ctx.fillStyle = '#7bc96f';
  ctx.fillRect(18, 60, 300 * Math.min(1, world.distance / GOAL_DISTANCE), 10);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARM', 18, 84);
  ctx.textAlign = 'right';
  ctx.fillText('FOREST GATE 🌲', 318, 84);
  // Farmer proximity warning.
  if (world.gap < 40) {
    ctx.fillStyle = world.gap < 20 ? '#ff3b30' : '#ff9500';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ FARMER HOBB IS RIGHT BEHIND YOU! ⚠', VIEW_W / 2, 112);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24, 16, 8, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, world) {
  panel(ctx, 180, 84, 600, 372);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText("BRAMBLE'S", VIEW_W / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('GREAT ESCAPE', VIEW_W / 2, 196);
  ctx.fillStyle = '#ffb3a0';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Run for the Forest Gate', VIEW_W / 2, 228);
  ctx.fillStyle = '#f4e3c2';
  ctx.font = '17px sans-serif';
  ctx.fillText('Thanksgiving is tomorrow. Farmer Hobb has the oven on', VIEW_W / 2, 268);
  ctx.fillText('and the carving knife out. You are the dinner — run!', VIEW_W / 2, 292);
  ctx.fillStyle = '#7bc96f';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('↑ / W lane up   •   ↓ / S lane down   •   SPACE or CLICK jump', VIEW_W / 2, 330);
  ctx.fillText('SHIFT / C slide under knives   •   Dodge ovens & knives', VIEW_W / 2, 354);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO RUN', VIEW_W / 2, 402);
  ctx.fillStyle = '#c9b896';
  ctx.font = '15px sans-serif';
  ctx.fillText('P pause   •   M mute   •   R restart', VIEW_W / 2, 434);
}

function drawEnd(ctx, world, escaped) {
  panel(ctx, 200, 110, 560, 320);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#7bc96f';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 180);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Bramble bursts through the forest gate —', VIEW_W / 2, 222);
    ctx.fillText('no Thanksgiving dinner tonight!', VIEW_W / 2, 250);
  } else {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 180);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(world.cause === 'lives'
      ? 'Three tumbles too many — Farmer Hobb has you.'
      : 'Farmer Hobb caught up with you at last.', VIEW_W / 2, 222);
    ctx.fillText('The oven was already warm…', VIEW_W / 2, 250);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`Score ${Math.floor(world.score)}   •   ${Math.floor(world.distance)} m run`, VIEW_W / 2, 300);
  ctx.fillStyle = '#f4e3c2';
  ctx.font = '17px sans-serif';
  ctx.fillText(`Best this session: ${Math.floor(world.best || world.score)}`, VIEW_W / 2, 330);
  ctx.fillStyle = '#7bc96f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('↻  PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 388);
}

function drawPaused(ctx) {
  panel(ctx, 300, 190, 360, 140);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 248);
  ctx.fillStyle = '#f4e3c2';
  ctx.font = '17px sans-serif';
  ctx.fillText('Press P to keep running', VIEW_W / 2, 290);
}

/** Draw one frame of the game for the given screen. */
export function drawFrame(ctx, world, screen) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(ctx, world);
  for (const e of world.entities) drawEntity(ctx, e);
  const p = world.player;
  const box = playerBox(world);
  drawTurkey(ctx, PLAYER_X, p.laneY, p.y, p.runPhase, p.sliding);
  const fx = farmerX(world);
  drawFarmer(ctx, fx, p.runPhase, world.gap < 40);
  // Farmer chase dust.
  if (screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(200, 170, 120, 0.5)';
    ctx.beginPath();
    ctx.ellipse(fx - 10, LANES[1] + 6, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (screen === SCREEN_TITLE) {
    drawHud(ctx, { ...world, score: 0, distance: 0, lives: 3, gap: 100 });
    drawTitle(ctx, world);
  } else if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
    drawHud(ctx, world);
    if (screen === SCREEN_PAUSED) drawPaused(ctx);
  } else if (screen === SCREEN_CAUGHT) {
    drawHud(ctx, world);
    drawEnd(ctx, world, false);
  } else if (screen === SCREEN_ESCAPED) {
    drawHud(ctx, world);
    drawEnd(ctx, world, true);
  }
  // Mute indicator.
  if (world.muted) {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
    ctx.fillRect(VIEW_W - 132, VIEW_H - 34, 120, 24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔇 MUTED (M)', VIEW_W - 72, VIEW_H - 17);
  }
}
