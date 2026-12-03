// main.ts — the hand-in program for LAST LETTER — Word Chain Showdown
// (Node 22, standard library only).
//
// The game itself is the game/ folder beside this file: plain static files a
// desktop browser plays offline (game/index.html and its ES modules, no build
// step, no network). This program delivers it: it copies game/ and
// screenshots/ into the output directory and writes dossier.json there with
// buildDossier from the vendored make.fun library — the summary the judge
// reads. In the grader the output is /output; locally, MAKEFUN_OUTPUT_DIR
// stands in for it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate scores by: at most 4 screenshots of 256 KiB each, a game/
// tree of at most 993 entries and 48 MiB with no path over 1000 bytes, and a
// dossier text of at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal; list the obvious ones ourselves
  // so a local run shows everything to fix in one pass, then exit nonzero.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of localRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

/**
 * A quick local pre-flight over the copied output: screenshot count, size and
 * signature, and the game/ tree's entry count and total bytes. Advisory only —
 * buildDossier's verdict is the one that counts.
 */
function localRefusals(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const bytes = lstatSync(path).size;
      if (bytes > 262144) found.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`screenshots/${name} has an illegal name`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  let entries = 0;
  let total = 0;
  const walk = (path: string): void => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      entries += 1;
      const full = join(path, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) total += lstatSync(full).size;
    }
  };
  if (existsSync(gameDir)) walk(gameDir);
  if (entries > 993) found.push(`game/ has ${entries} entries (max 993)`);
  if (total > 50331648) found.push(`game/ totals ${total} bytes (max 50331648)`);
  return found;
}
