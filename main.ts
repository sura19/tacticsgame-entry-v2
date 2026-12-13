// Lantern Tide II entry program (Node 22, standard library only).
// The game itself is static files under game/ with no network requests.
// This program hands it in: it copies game/ and screenshots/ from beside
// this file into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json with the vendored
// make.fun library, using the same caps the scorer applies so a local run
// surfaces a refusal before submission instead of after it.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyGame(): void {
  // Fail loudly rather than hand in a dossier with no game inside it:
  // the scorer needs game/index.html, and local runs are where we see it.
  if (!existsSync(join(entryDir, 'game', 'index.html'))) {
    console.error('Lantern Tide II: game/index.html is missing beside main.ts');
    process.exit(1);
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });
}

function copyScreenshots(): number {
  const shots = join(entryDir, 'screenshots');
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (!existsSync(shots)) return 0;
  // The gate wants 3 or 4 screenshots, each at most 256 KiB; check here so
  // a bad set fails locally with a clear message instead of at the scorer.
  const names = readdirSync(shots).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort();
  if (names.length < 3 || names.length > 4) {
    console.error('Lantern Tide II: expected 3 or 4 screenshots, found ' + names.length);
    process.exit(1);
  }
  for (const name of names) {
    const bytes = statSync(join(shots, name)).size;
    if (bytes > 262144) {
      console.error('Lantern Tide II: screenshot ' + name + ' is ' + bytes + ' bytes, over the 256 KiB cap');
      process.exit(1);
    }
  }
  cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
  return names.length;
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log('Lantern Tide II: game, screenshots and dossier.json written to ' + outputDir);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('Lantern Tide II dossier refused: ' + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copyGame();
const screenshotCount = copyScreenshots();
writeDossier();
if (!process.exitCode) {
  console.log('Lantern Tide II: ' + screenshotCount + ' screenshots handed in (cover is first by name).');
}
