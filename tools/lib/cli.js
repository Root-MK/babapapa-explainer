// Fælles kommandolinje. tools/*.mjs kalder bare run(kommando, argumenter).

import os from 'node:os';
import path from 'node:path';
import { buildStory, loadStory } from './build.js';
import { buildCatalog } from './catalog.js';
import { loadRegistry } from './registry.js';
import { validateRegistry, missingEnglish } from './validate.js';
import { startDev } from './dev.js';
import { newStory, newFigure } from './scaffold.js';
import { installSkills, installedVersion } from './install.js';
import { readVersion, setVersion, versionProblems, changelogLatest } from './version.js';
import fs from 'node:fs';
import { lintStory } from './lint.js';
import { koordText } from './koord.js';
import { regressionTargets } from './regression.js';
import { m } from '../../engine/messages.js';
import { setLang } from '../../engine/util.js';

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
  io.error(m('errorCount', errors.length));
  for (const e of errors) io.error(`  - ${e}`);
  return 1;
};

// root er motoren (repo eller plugin), project er brugerens mappe (standard: samme).
export async function run(cmd, argv, io = console, root = process.cwd(), project = root) {
  const { pos, flags } = parseArgs(argv);
  // Beskedernes sprog: sprog=en eller BABAPAPA_LANG. En historie på engelsk skifter selv ved build.
  setLang(flags.sprog || process.env.BABAPAPA_LANG || 'da');
  const R = { engine: root, project };
  const rel = (f) => path.relative(project, f);
  if (cmd === 'build') {
    if (!pos[0]) return fail(io, [m('buildUsage')]);
    if (pos[0] === 'alle') {
      // Alle explainere i projektet. Fejl i én stopper ikke de andre.
      let bad = 0;
      for (const n of regressionTargets(R).names) bad += (await run('build', [n, ...argv.filter((a) => a !== 'alle')], io, root, project)) ? 1 : 0;
      return bad ? 1 : 0;
    }
    const r = buildStory(R, pos[0], { skin: flags.skin, out: flags.ud, lang: flags.sprog || process.env.BABAPAPA_LANG });
    if (r.errors.length) return fail(io, r.errors);
    io.log(m('built', rel(r.out), Math.round(r.bytes / 1024)));
    const raad = lintStory(r.story);
    if (raad.length) io.log([m('adviceCount', raad.length), ...raad.map((x) => `  - ${x}`)].join(String.fromCharCode(10)));
    return 0;
  }
  if (cmd === 'koord') {
    if (!pos[0]) return fail(io, ['Angiv hvilken historie: babapapa koord <navn> [scene]']);
    const reg = loadRegistry(R);
    const r = loadStory(R, pos[0], reg);
    if (r.errors.length) return fail(io, r.errors);
    const k = koordText(r.story, reg, pos[1]);
    if (k.error) return fail(io, [k.error]);
    io.log(k.text);
    return 0;
  }
  if (cmd === 'validate') {
    const reg = loadRegistry(R);
    const errors = validateRegistry(reg);
    if (root === project) errors.push(...versionProblems(root));
    const ex = path.join(project, 'explainers');
    const stories = fs.existsSync(ex) ? fs.readdirSync(ex).filter((d) => fs.existsSync(path.join(ex, d, 'story.yaml'))) : [];
    for (const s of stories) for (const e of loadStory(R, s, reg).errors) errors.push(`explainers/${s}: ${e}`);
    if (errors.length) return fail(io, errors);
    io.log(`${Object.keys(reg.figures).length} figurer, ${Object.keys(reg.skins).length} skind, ${Object.keys(reg.rigs).length} rigtyper, ${stories.length} historier OK`);
    const noEn = missingEnglish(reg);
    if (noEn.length) io.log(m('missingEnglish', noEn));
    return 0;
  }
  if (cmd === 'catalog' || cmd === 'katalog') {
    const r = buildCatalog(R);
    if (r.errors.length) return fail(io, r.errors);
    io.log(`Skrev ${rel(r.mdFile)}, ${rel(r.mdFileEn)}, ${rel(r.out)} og ${rel(r.outEn)} (${r.figures} figurer)`);
    return 0;
  }
  if (cmd === 'dev') {
    if (!pos[0]) return fail(io, ['Angiv hvilken historie: npm run dev -- <navn>']);
    const d = await startDev(R, pos[0], { port: flags.port ? Number(flags.port) : undefined, skin: flags.skin });
    io.log(`Forhåndsvisning kører på ${d.url} (Ctrl+C stopper)`);
    return d;
  }
  if (cmd === 'new') {
    // "figur" som første ord svarer til --figur (virker også i PowerShell).
    const fig = flags.figur || pos[0] === 'figur';
    const name = (pos[0] === 'figur' ? pos[1] : pos[0]) || '';
    const r = fig ? newFigure(R, flags.kategori || 'diverse', name, flags.rig) : newStory(R, name);
    if (r.error) return fail(io, [r.error]);
    io.log(`Oprettet: ${rel(r.file)}`);
    return 0;
  }
  if (cmd === 'install-skills') {
    const target = flags.maal || path.join(os.homedir(), '.claude', 'skills');
    const names = installSkills(root, target);
    io.log(`Installerede ${names.join(', ')} i ${target}`);
    return 0;
  }
  if (cmd === 'version') {
    if (pos[0]) {
      let r;
      try {
        r = setVersion(root, pos[0]);
      } catch (e) {
        return fail(io, [e.message]);
      }
      io.log(`Version ${r.version} skrevet i package.json og .claude-plugin/plugin.json`);
      if (!r.changelog) io.log(`Husk et afsnit "## [${r.version}]" i CHANGELOG.md`);
      return 0;
    }
    const v = readVersion(root);
    io.log(`babapapa-explainer ${v}`);
    const skills = installedVersion(flags.maal || path.join(os.homedir(), '.claude', 'skills'));
    if (skills && skills !== v) io.log(`Dine manuelt installerede skills er fra ${skills}. Kør "npm run install-skills" i motorens mappe for at opdatere dem.`);
    const latest = changelogLatest(root);
    if (latest) io.log(latest);
    return versionProblems(root).length ? fail(io, versionProblems(root)) : 0;
  }
  return fail(io, [m('unknownCommand', cmd)]);
}
