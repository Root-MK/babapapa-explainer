// Fælles kommandolinje. tools/*.mjs kalder bare run(kommando, argumenter).

import os from 'node:os';
import path from 'node:path';
import { buildStory, loadStory } from './build.js';
import { buildCatalog } from './catalog.js';
import { loadRegistry } from './registry.js';
import { validateRegistry } from './validate.js';
import { startDev } from './dev.js';
import { newStory, newFigure } from './scaffold.js';
import { installSkills } from './install.js';
import fs from 'node:fs';
import { lintStory } from './lint.js';

export function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--') && a.includes('=')) {
      // --navn=værdi
      const [k, ...v] = a.slice(2).split('=');
      flags[k] = v.join('=');
    } else if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[k] = next;
        i++;
      } else flags[k] = true;
    } else if (/^[a-zæøå]+=/.test(a)) {
      // navn=værdi uden bindestreger: PowerShell lader npm æde --flag, så dette virker overalt.
      const [k, ...v] = a.split('=');
      flags[k] = v.join('=');
    } else pos.push(a);
  }
  return { pos, flags };
}

const fail = (io, errors) => {
  io.error(`${errors.length} fejl:`);
  for (const e of errors) io.error(`  - ${e}`);
  return 1;
};

export async function run(cmd, argv, io = console, root = process.cwd()) {
  const { pos, flags } = parseArgs(argv);
  if (cmd === 'build') {
    if (!pos[0]) return fail(io, ['Angiv hvilken historie: npm run build -- <navn> [--skin nattemark]']);
    const r = buildStory(root, pos[0], { skin: flags.skin, out: flags.ud });
    if (r.errors.length) return fail(io, r.errors);
    io.log(`Bygget: ${path.relative(root, r.out)} (${Math.round(r.bytes / 1024)} KB)`);
    const raad = lintStory(r.story);
    if (raad.length) io.log([`${raad.length} råd (ret dem, før du leverer):`, ...raad.map((x) => `  - ${x}`)].join(String.fromCharCode(10)));
    return 0;
  }
  if (cmd === 'validate') {
    const reg = loadRegistry(root);
    const errors = validateRegistry(reg);
    const stories = fs.existsSync(path.join(root, 'explainers')) ? fs.readdirSync(path.join(root, 'explainers')).filter((d) => fs.existsSync(path.join(root, 'explainers', d, 'story.yaml'))) : [];
    for (const s of stories) for (const e of loadStory(root, s, reg).errors) errors.push(`explainers/${s}: ${e}`);
    if (errors.length) return fail(io, errors);
    io.log(`${Object.keys(reg.figures).length} figurer, ${Object.keys(reg.skins).length} skind, ${Object.keys(reg.rigs).length} rigtyper, ${stories.length} historier OK`);
    return 0;
  }
  if (cmd === 'catalog') {
    const r = buildCatalog(root);
    if (r.errors.length) return fail(io, r.errors);
    io.log(`Skrev figures/KATALOG.md og ${path.relative(root, r.out)} (${r.figures} figurer)`);
    return 0;
  }
  if (cmd === 'dev') {
    if (!pos[0]) return fail(io, ['Angiv hvilken historie: npm run dev -- <navn>']);
    const d = await startDev(root, pos[0], { port: flags.port ? Number(flags.port) : undefined, skin: flags.skin });
    io.log(`Forhåndsvisning kører på ${d.url} (Ctrl+C stopper)`);
    return d;
  }
  if (cmd === 'new') {
    // "figur" som første ord svarer til --figur (virker også i PowerShell).
    const fig = flags.figur || pos[0] === 'figur';
    const name = (pos[0] === 'figur' ? pos[1] : pos[0]) || '';
    const r = fig ? newFigure(root, flags.kategori || 'diverse', name, flags.rig) : newStory(root, name);
    if (r.error) return fail(io, [r.error]);
    io.log(`Oprettet: ${path.relative(root, r.file)}`);
    return 0;
  }
  if (cmd === 'install-skills') {
    const target = flags.maal || path.join(os.homedir(), '.claude', 'skills');
    const names = installSkills(root, target);
    io.log(`Installerede ${names.join(', ')} i ${target}`);
    return 0;
  }
  return fail(io, [`Ukendt kommando "${cmd}"`]);
}
