// Bramblewick delivery script.
//
// The grader only looks at what lands in the output folder, so this file has
// one job: stage the playable folder and its pictures there, then ask the
// vendored library to summarise that staged copy into dossier.json. Keeping
// the staging step explicit means a local run and a graded run walk through
// exactly the same bytes.

import { cpSync as copyTree, existsSync as present, mkdirSync as ensureDir, writeFileSync as putBytes } from 'node:fs';
import { resolve as absolute } from 'node:path';
import { fileURLToPath as pathOf } from 'node:url';
import { buildDossier as assembleDossier, DossierError as Refusal } from './vendor/makefun-game.ts';

const KIB = 1024;

// Where the sources sit (next to this script) versus where the hand-in goes.
// Locally we allow an override so a trial run never touches the real output.
function locateFolders() {
  const home = pathOf(new URL('.', import.meta.url));
  const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  return { home, destination: absolute(destination) };
}

// Mirror one named folder from the repo into the staging area. Pictures are
// allowed to be absent at copy time; the dossier builder is the one that
// complains if the final bundle ends up without any.
function stageFolder(home: string, destination: string, name: string, optional: boolean) {
  const from = absolute(home, name);
  const to = absolute(destination, name);
  ensureDir(to, { recursive: true });
  if (optional && !present(from)) return 'skipped';
  copyTree(from, to, { recursive: true });
  return 'copied';
}

// The size budget the gate enforces, spelled as arithmetic so each number
// shows where it comes from: a 160 KiB text window, four pictures of at most
// 256 KiB each, and room for the game tree once the pictures, the dossier
// itself and the two staging folders have taken their share of the thousand
// output entries.
function gateBudget() {
  const entryCeiling = 1000;
  const reservedEntries = 4 + 1 + 2;
  return {
    text_max_bytes: 160 * KIB,
    screenshots: { max: 4, max_bytes: 256 * KIB },
    game_max_files: entryCeiling - reservedEntries,
    game_max_bytes: 48 * KIB * KIB,
    game_path_max_bytes: entryCeiling,
  };
}

// Stage everything, build the summary from the staged copy (never from the
// repo copy, so what we check is what ships), and write it beside the game.
function deliver() {
  const { home, destination } = locateFolders();
  ensureDir(destination, { recursive: true });

  const staged = [
    stageFolder(home, destination, 'game', false),
    stageFolder(home, destination, 'screenshots', true),
  ];

  const payload = assembleDossier(destination, gateBudget());
  putBytes(absolute(destination, 'dossier.json'), payload);
  console.log(`staged game=${staged[0]} screenshots=${staged[1]} into ${destination}; dossier.json is ${payload.length} bytes`);
}

try {
  deliver();
} catch (problem) {
  if (problem instanceof Refusal) {
    console.error(`hand-in refused by the dossier rules: ${problem.message}`);
    process.exitCode = 1;
  } else {
    throw problem;
  }
}
