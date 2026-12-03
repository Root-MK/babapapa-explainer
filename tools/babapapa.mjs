#!/usr/bin/env node
// Ét indgangspunkt til alle værktøjer. Motoren er mappen over denne fil (repo eller plugin),
// projektet er den mappe, kommandoen køres fra (dine explainere, dist/ og egne figurer).
//   node <motor>/tools/babapapa.mjs build <navn>
//   npx babapapa tjek <navn> mobil

import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { run } from './lib/cli.js';

const engine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const project = process.cwd();
const [cmd, ...args] = process.argv.slice(2);

// Kommandoer, der kører Chrome, ligger i egne scripts.
const SCRIPTS = {
  tjek: ['gennemgang.mjs', 'tjek'],
  ark: ['gennemgang.mjs', 'ark'],
  maal: ['maal.mjs'],
  figurark: ['figurark.mjs'],
  regression: ['regression.mjs'],
  video: ['video.mjs'],
  galleri: ['galleri.mjs'],
};

const HELP = `babapapa-explainer: interaktive scroll-explainere fra YAML.

  new <navn>                 opret explainers/<navn>/story.yaml
  new figur <navn> kategori=ting [rig=menneske]
  build <navn> [skin=nattemark]
  koord <navn> [scene]       ankre og kasser i verdenskoordinater, trin for trin
  tjek <navn> [mobil] [x=9]  layout og råd i headless Chrome
  ark <navn> [stor] [mobil]  kontaktark i dist/ark/
  maal <navn> [mobil]        ydelse
  figurark <figur|kategori>  alle positurer og udtryk i dist/ark/figur-<navn>.jpg
  regression [opdater] [navn] sammenlign hvert trin med test/golden/
  video <navn> [format=gif|webm] [trin=1-6] [bredde=800]  dist/video/<navn>.gif
  galleri                    GitHub Pages-galleri i dist/site/ (med linktjek)
  dev <navn>                 forhåndsvisning med genindlæsning
  validate | catalog | version [patch|minor|major|X.Y.Z] | install-skills

Motor: ${engine}
Projekt: ${project}`;

if (!cmd || cmd === 'hjaelp' || cmd === 'help' || cmd === '-h' || cmd === '--help') {
  console.log(HELP);
} else if (SCRIPTS[cmd]) {
  const [file, ...pre] = SCRIPTS[cmd];
  const r = spawnSync(process.execPath, [path.join(engine, 'tools', file), ...pre, ...args], { stdio: 'inherit', cwd: project });
  process.exitCode = r.status ?? 1;
} else {
  const r = await run(cmd, args, console, engine, project);
  if (typeof r === 'number') process.exitCode = r;
}
