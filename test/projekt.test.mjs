// Motor og projekt adskilt, versionering og plugin-manifest.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { roots } from '../tools/lib/roots.js';
import { loadRegistry, pickData } from '../tools/lib/registry.js';
import { buildStory } from '../tools/lib/build.js';
import { buildCatalog } from '../tools/lib/catalog.js';
import { sourceVersion } from '../tools/lib/dev.js';
import { newStory, newFigure } from '../tools/lib/scaffold.js';
import { installSkills, installedVersion } from '../tools/lib/install.js';
import { readVersion, nextVersion, setVersion, changelogHas, versionProblems, changelogLatest } from '../tools/lib/version.js';
import { run } from '../tools/lib/cli.js';
import { ROOT, tmpdir, tmpRepo, io } from './helpers.mjs';

const figure = (navn) => ({
  navn,
  kategori: 'ting',
  rig: 'ingen',
  beskrivelse: 'En test.',
  hoejde: 50,
  ankre: { top: [0, -50] },
  dele: [{ rect: [-20, -50, 40, 50, 8], c: 'panel2' }],
});

const writeFig = (dir, fig) => {
  fs.mkdirSync(path.join(dir, 'figures', 'ting'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'figures', 'ting', `${fig.navn}.fig.json`), JSON.stringify(fig));
};

test('roots: én sti eller to', () => {
  assert.deepEqual(roots('/a'), { engine: '/a', project: '/a', same: true });
  assert.equal(roots({ engine: '/a', project: '/b' }).same, false);
});

test('registret fletter motor og projekt', () => {
  const proj = tmpdir();
  // Projekt uden figures/, poses/ og skins/ virker.
  const plain = loadRegistry({ engine: ROOT, project: proj });
  assert.equal(plain.project, proj);
  assert.ok(plain.figures.person);
  writeFig(proj, figure('minfigur'));
  const reg = loadRegistry({ engine: ROOT, project: proj });
  assert.equal(reg.figures.minfigur._src, 'projekt');
  assert.equal(reg.figures.person._src, 'motor');
  assert.ok(!('_src' in pickData(reg, ['minfigur', 'person']).figures.minfigur));
  assert.ok(!('_src' in pickData(reg, ['person']).rigs.menneske));
  // Samme navn som en indbygget figur giver en klar fejl.
  writeFig(proj, figure('chip'));
  assert.throws(() => loadRegistry({ engine: ROOT, project: proj }), /"chip" findes to gange: figures\/ting\/chip.fig.json og projektets figures\/ting\/chip.fig.json\. Giv din egen/);
  // Et projektskind eller en projektrig med samme navn som motorens.
  const p2 = tmpdir();
  fs.mkdirSync(path.join(p2, 'skins'));
  fs.copyFileSync(path.join(ROOT, 'skins', 'papirklip.json'), path.join(p2, 'skins', 'papirklip.json'));
  assert.throws(() => loadRegistry({ engine: ROOT, project: p2 }), /projektets skins\/papirklip.json/);
  const p3 = tmpdir();
  fs.mkdirSync(path.join(p3, 'poses'));
  fs.copyFileSync(path.join(ROOT, 'poses', 'menneske.json'), path.join(p3, 'poses', 'menneske.json'));
  assert.throws(() => loadRegistry({ engine: ROOT, project: p3 }), /projektets poses\/menneske.json/);
});

test('et projekt uden for motoren: new, build, catalog og dev', async () => {
  const proj = tmpdir();
  const R = { engine: ROOT, project: proj };
  const s = newStory(R, 'demo');
  assert.equal(s.file, path.join(proj, 'explainers', 'demo', 'story.yaml'));
  assert.equal(fs.readFileSync(path.join(proj, '.gitignore'), 'utf8'), 'dist/\n');
  // En eksisterende .gitignore røres ikke.
  fs.writeFileSync(path.join(proj, '.gitignore'), 'min\n');
  newStory(R, 'demo2');
  assert.equal(fs.readFileSync(path.join(proj, '.gitignore'), 'utf8'), 'min\n');
  // Egen figur i projektet bruges i historien.
  writeFig(proj, figure('minfigur'));
  const file = path.join(proj, 'explainers', 'demo', 'story.yaml');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('        skala: 1.6\n', '        skala: 1.6\n      - id: mf\n        figur: minfigur\n        x: 1000\n'));
  const b = buildStory(R, 'demo');
  assert.deepEqual(b.errors, []);
  assert.equal(b.out, path.join(proj, 'dist', 'demo.html'));
  assert.ok(fs.existsSync(b.out));
  assert.match(b.html, /<meta name="generator" content="babapapa-explainer \d+\.\d+\.\d+">/);
  assert.match(b.html, /minfigur/);
  const c = buildCatalog(R);
  assert.equal(c.mdFile, path.join(proj, 'figures', 'KATALOG.md'));
  assert.match(fs.readFileSync(c.mdFile, 'utf8'), /`minfigur`/);
  assert.equal(c.out, path.join(proj, 'dist', 'katalog.html'));
  // Ny figur lægges i projektet.
  assert.equal(newFigure(R, 'ting', 'endnu').file, path.join(proj, 'figures', 'ting', 'endnu.fig.json'));
  // Dev-versionen ser ændringer i både motor og projekt.
  assert.ok(Number(sourceVersion(R, 'demo')) >= Number(fs.statSync(file).mtimeMs.toFixed(0)) - 1);
  // CLI med projekt-rod.
  let o = io();
  assert.equal(await run('build', ['demo'], o, ROOT, proj), 0);
  assert.match(o.logs[0], /^Bygget: dist.demo\.html/);
  o = io();
  assert.equal(await run('katalog', [], o, ROOT, proj), 0);
  assert.match(o.logs[0], /^Skrev figures.KATALOG\.md, figures.CATALOG\.md, dist.katalog\.html og dist.catalog\.html/);
  o = io();
  assert.equal(await run('new', ['tre'], o, ROOT, proj), 0);
  assert.match(o.logs[0], /explainers.tre.story\.yaml/);
  o = io();
  assert.equal(await run('validate', [], o, ROOT, proj), 0);
  assert.match(o.logs[0], /3 historier OK/);
});

test('version: læs, næste, sæt og changelog', () => {
  assert.equal(readVersion(tmpdir()), '0.0.0');
  assert.match(readVersion(ROOT), /^\d+\.\d+\.\d+$/);
  assert.equal(nextVersion('0.1.9', 'patch'), '0.1.10');
  assert.equal(nextVersion('0.1.9', 'minor'), '0.2.0');
  assert.equal(nextVersion('0.1.9', 'major'), '1.0.0');
  assert.equal(nextVersion('0.1.9', '0.2.0'), '0.2.0');
  assert.throws(() => nextVersion('x', 'patch'), /ikke X\.Y\.Z/);
  assert.throws(() => nextVersion('1.0.0', 'stor'), /patch, minor, major/);
  const dir = tmpdir();
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '0.1.0' }));
  // Uden plugin.json: kun package.json, ingen afvigelser.
  assert.deepEqual(versionProblems(dir), []);
  assert.deepEqual(setVersion(dir, 'patch'), { version: '0.1.1', changelog: false });
  fs.mkdirSync(path.join(dir, '.claude-plugin'));
  fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'x', version: '0.0.1' }));
  assert.match(versionProblems(dir)[0], /package.json har version 0.1.1, men .claude-plugin\/plugin.json har 0.0.1/);
  assert.equal(changelogLatest(dir), '');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '# Changelog\n\n## [Unreleased]\n- x\n\n## [0.2.0] - 2026\n- ny\n\n## [0.1.0]\n- gammel\n');
  assert.deepEqual(setVersion(dir, 'minor'), { version: '0.2.0', changelog: true });
  assert.deepEqual(versionProblems(dir), []);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), 'utf8')).version, '0.2.0');
  assert.ok(changelogHas(dir, '0.1.0'));
  assert.equal(changelogLatest(dir), '## [0.2.0] - 2026\n- ny');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '# Changelog\n');
  assert.equal(changelogLatest(dir), '');
});

test('cli version og forældede skills', async () => {
  const dir = tmpdir();
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ version: '0.3.0' }));
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '## [0.3.0]\n- nyt element\n');
  const skills = tmpdir();
  // Standardmappen (~/.claude/skills) læses kun.
  assert.equal(await run('version', [], io(), dir), 0);
  let o = io();
  assert.equal(await run('version', [`maal=${skills}`], o, dir), 0);
  assert.deepEqual(o.logs, ['babapapa-explainer 0.3.0', '## [0.3.0]\n- nyt element']);
  fs.mkdirSync(path.join(skills, 'explainer'));
  fs.writeFileSync(path.join(skills, 'explainer', '.babapapa-version'), '0.3.0\n');
  assert.equal(installedVersion(skills), '0.3.0');
  o = io();
  await run('version', [`maal=${skills}`], o, dir);
  assert.equal(o.logs.length, 2);
  fs.writeFileSync(path.join(skills, 'explainer', '.babapapa-version'), '0.2.0\n');
  o = io();
  await run('version', [`maal=${skills}`], o, dir);
  assert.match(o.logs[1], /skills er fra 0.2.0/);
  assert.equal(installedVersion(tmpdir()), null);
  // Uden changelog.
  fs.rmSync(path.join(dir, 'CHANGELOG.md'));
  o = io();
  assert.equal(await run('version', [`maal=${tmpdir()}`], o, dir), 0);
  assert.equal(o.logs.length, 1);
  // Afvigelse mellem filerne giver exit 1.
  fs.mkdirSync(path.join(dir, '.claude-plugin'));
  fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ version: '0.1.0' }));
  o = io();
  assert.equal(await run('version', [`maal=${tmpdir()}`], o, dir), 1);
  assert.match(o.errors.join(), /plugin.json har 0.1.0/);
  // Sæt version.
  o = io();
  assert.equal(await run('version', ['minor'], o, dir), 0);
  assert.match(o.logs[0], /Version 0.4.0/);
  assert.match(o.logs[1], /Husk et afsnit "## \[0.4.0\]"/);
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '## [0.4.1]\n');
  o = io();
  assert.equal(await run('version', ['patch'], o, dir), 0);
  assert.equal(o.logs.length, 1);
  o = io();
  assert.equal(await run('version', ['nej'], o, dir), 1);
  // validate i motorens egen mappe melder versionsafvigelser.
  const repo = tmpRepo();
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ version: '0.1.0' }));
  fs.mkdirSync(path.join(repo, '.claude-plugin'));
  fs.writeFileSync(path.join(repo, '.claude-plugin', 'plugin.json'), JSON.stringify({ version: '0.0.9' }));
  o = io();
  assert.equal(await run('validate', [], o, repo), 1);
  assert.match(o.errors.join(), /plugin.json har 0.0.9/);
});

test('repoets plugin-manifest, marketplace og skills hænger sammen', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.equal(pkg.version, plugin.version);
  assert.equal(pkg.license, 'MIT');
  assert.equal(plugin.name, 'babapapa-explainer');
  assert.equal(market.plugins[0].name, plugin.name);
  assert.equal(market.plugins[0].source, './');
  assert.ok(changelogHas(ROOT, '0.1.0'));
  for (const s of ['explainer', 'figur']) {
    const md = fs.readFileSync(path.join(ROOT, 'skills', s, 'SKILL.md'), 'utf8');
    assert.match(md, /^---\r?\nname: /);
    assert.ok(!md.includes('{{REPO}}'), `${s} bruger stadig {{REPO}}`);
    assert.match(md, /\$\{CLAUDE_PLUGIN_ROOT\}/);
  }
  // Installation fra selve repoet giver rigtige stier.
  const target = tmpdir();
  assert.deepEqual(installSkills(ROOT, target), ['explainer', 'figur']);
  const md = fs.readFileSync(path.join(target, 'explainer', 'SKILL.md'), 'utf8');
  assert.ok(md.includes(ROOT.replace(/\\/g, '/') + '/tools/babapapa.mjs'));
  assert.equal(installedVersion(target), pkg.version);
});
