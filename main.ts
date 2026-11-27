// Bramble's Great Escape — a turkey escape game for turkey-run-game-01.
// Node 22, standard library only. The game is this directory's game/ folder:
// plain static files a desktop browser loads offline (game/index.html and its
// ES modules, no library, no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Before copying, it checks the hand-in is complete — game/index.html must
// exist, and screenshots/ must hold 3 or 4 images — and fails loudly instead
// of handing in a broken entry. After writing the dossier it prints a short
// summary of what was handed in.
//
// Serve the game locally with `node serve.ts` (or any static server), then
// open game/index.html. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- Pre-flight: refuse to hand in a broken entry. ---
const indexHtml = join(here, 'game', 'index.html');
if (!existsSync(indexHtml)) {
  throw new Error(`game/index.html is missing — nothing to hand in (${indexHtml})`);
}
const shotDir = join(here, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((name) => !name.startsWith('.') && /\.(png|jpe?g)$/i.test(name))
  : [];
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length} (${shots.join(', ') || 'none'})`);
}
const gameFiles = readdirSync(join(here, 'game'), { recursive: true });
const gameBytes = gameFiles.reduce((sum, name) => {
  const path = join(here, 'game', String(name));
  return statSync(path).isFile() ? sum + statSync(path).size : sum;
}, 0);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(
  `Bramble's Great Escape handed in: ${gameFiles.length} game files (${gameBytes} bytes), `
  + `${shots.length} screenshots (${shots.join(', ')}), dossier written to ${join(out, 'dossier.json')}.`,
);
