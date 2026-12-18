// Gilded Tide — Duels of the Sunken Court (Node 22, standard library only).
//
// A complete card-duelling game: 56 cards across four suits (Ember, Tide,
// Thorn, Star) plus Court intrigue, each with its own procedural artwork,
// an 8-duelist campaign ladder with rewards, a relic shop and
// a boss with an enrage phase, Quick Duel at three difficulties, a 15-pick
// Draft mode, a Daily Duel seed, a full Codex, mulligans, targeting, Guard /
// Swift / Venom / Lifedrain / Shield / Splash / Freeze keywords, the
// Resonance same-suit combo system (chains, suit bonuses, board aura),
// fatigue, combat animations with floating damage, synthesized WebAudio,
// and a Hall of Duels recording wins AND losses. The game itself is the game/ folder:
// plain static files a desktop browser loads offline (game/index.html plus
// classic scripts, no library, no network, no external fonts).
//
// This program copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, via
// the vendored make.fun library. Screenshots live in screenshots/ (the first
// by name is the cover: a mid-duel money shot with both hands, both boards,
// huge life totals, energy pips, a selected attacker and glowing targets).
//
// Serve it locally with `node serve.ts`, then open the printed address.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB each, a bounded game/
// tree, and a text budget for the dossier the judge reads.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Gilded Tide: game/, screenshots/ and dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
