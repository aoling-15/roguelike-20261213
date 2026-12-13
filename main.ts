// EMBERDECK — Ashes of the Fallen Spire
// A roguelike deckbuilder for the make.fun bounty
// "best-roguelike-deckbuilder-game-20261212-1600".
//
// You are the last ash-witch climbing a burning spire: draft ember-and-ash
// cards, read every enemy's intent, stack Burn and detonate it, gather
// relics, and dethrone the Cinder Sovereign at the crown. The game itself
// is plain static files under game/ (zero dependencies, no network); this
// program hands it in: it copies game/ and screenshots/ beside this file
// into the output directory and writes dossier.json with the vendored
// make.fun library, exactly as the kit expects.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text, screenshot count/size, game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`EMBERDECK dossier written to ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
  } else {
    console.error(err);
  }
  process.exitCode = 1;
}
