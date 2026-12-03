import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadRegistry, pickData } from '../tools/lib/registry.js';
import { validateRegistry, validateFigure, validateRig, validateSkins } from '../tools/lib/validate.js';
import { bundle, buildStory, loadStory, pageHtml } from '../tools/lib/build.js';
import { buildCatalog, catalogMarkdown } from '../tools/lib/catalog.js';
import { startDev, sourceVersion, errorPage } from '../tools/lib/dev.js';
import { newStory, newFigure, STORY_TEMPLATE } from '../tools/lib/scaffold.js';
import { installSkills } from '../tools/lib/install.js';
import { run, parseArgs } from '../tools/lib/cli.js';
import { ROOT, reg, tmpdir, tmpRepo, io } from './helpers.mjs';

const collect = (fn) => {
  const e = [];
  fn((m) => e.push(m));
  return e.join('\n');
};

test('registret indlæses og er gyldigt', () => {
  assert.deepEqual(validateRegistry(reg), []);
  assert.ok(reg.figures.landmand && reg.rigs.menneske && reg.skins.papirklip);
  const d = pickData(reg, ['landmand', 'traktor']);
  assert.ok(!('_file' in d.figures.landmand));
  assert.ok(d.rigs.menneske && d.rigs.maskine);
  assert.ok(!('_file' in d.skins.papirklip));
});

test('registry: tom mappe, dubletter og ugyldig JSON', () => {
  const dir = tmpdir();
  assert.deepEqual(Object.keys(loadRegistry(dir).figures), []);
  assert.match(validateRegistry(loadRegistry(dir)).join(), /mindst ét skind/);
  fs.mkdirSync(path.join(dir, 'figures', 'a'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'figures', 'b'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'figures', 'README.txt'), 'x');
  fs.writeFileSync(path.join(dir, 'figures', 'a', 'x.fig.json'), '{"navn":"x"}');
  fs.writeFileSync(path.join(dir, 'figures', 'b', 'x.fig.json'), '{"navn":"x"}');
  assert.throws(() => loadRegistry(dir), /findes to gange/);
  fs.writeFileSync(path.join(dir, 'figures', 'b', 'x.fig.json'), '{nej');
  assert.throws(() => loadRegistry(dir), /Kan ikke læse/);
  const lib = { figures: { s: { navn: 's', rig: 'ingen' } }, rigs: {}, skins: {} };
  assert.deepEqual(Object.keys(pickData(lib, ['s']).rigs), []);
});

test('validering af figurer fanger fejl', () => {
  const bad = {
    _file: 'dyr/ko2.fig.json',
    navn: 'ko',
    kategori: 'mennesker',
    rig: 'firbenett',
    hoejde: 'høj',
    ankre: { mund: [1] },
    dele: [
      'nej',
      { id: 'head', indhold: [{ circle: [0, 0, 'x'] }] },
      { id: 'head', o: [0, 0], indhold: [] },
      { id: 'hovede', o: [0, 0] },
      { ansigt: ['x'] },
      { rect: [0, 0, 1, 1], circle: [0, 0, 1] },
      {},
      { rect: [0, 0] },
      { ellipse: [0, 0, 1] },
      { path: 'L0,0' },
      { poly: [0, 0, 1, 1, 2] },
      { line: [0, 0, 1] },
      { text: [0, 0, 1] },
      { rect: [0, 0, 1, 1], rot: 'x', c: 'kø' },
    ],
  };
  const e = collect((err) => validateFigure(bad, reg, err));
  for (const re of [/hedder ko2/, /ligger i dyr/, /mangler "beskrivelse"/, /"hoejde" skal være et tal/, /ukendt rig "firbenett".*firbenet/, /anker "mund"/, /skal være et objekt/, /mangler omdrejningspunkt/, /findes to gange/, /mangler "indhold"/, /"ansigt" skal være/, /præcis én af/, /fandt ingen/, /ugyldige værdier for "rect"/, /"ellipse"/, /"path"/, /"poly"/, /"line"/, /"text"/, /"rot"/, /farven "kø"/, /ugyldige værdier for "circle"/]) assert.match(e, re);
  const e2 = collect((err) => validateFigure({ _file: 'a/b.fig.json', navn: 'b', kategori: 'a', beskrivelse: 'x', hoejde: 1, rig: 'ingen', ankre: 'x', dele: [{ id: 'x', o: [0, 0], indhold: [] }] }, reg, err));
  assert.match(e2, /"ankre" skal være et objekt/);
  assert.match(e2, /rig "ingen" må ikke have led/);
  const e3 = collect((err) => validateFigure({ _file: 'a/b.fig.json', navn: 'b', kategori: 'a', beskrivelse: 'x', hoejde: 1, rig: 'menneske', ankre: {}, dele: [{ id: 'arm', o: [0, 0], indhold: [] }] }, reg, err));
  assert.match(e3, /findes ikke i rig "menneske"/);
  assert.match(collect((err) => validateFigure({ _file: 'a/b.fig.json', navn: 'b', kategori: 'a', beskrivelse: 'x', hoejde: 1, rig: 'ingen', ankre: {}, dele: [] }, reg, err)), /ikke-tom liste/);
});

test('validering af rigs og skind', () => {
  assert.match(collect((err) => validateRig({ _file: 'x.json', rig: 'y', led: 'a', positurer: {} }, err)), /hedder x.json[\s\S]*liste af navne/);
  assert.match(collect((err) => validateRig({ _file: 'y.json', rig: 'y', led: ['a'], positurer: 1 }, err)), /"positurer" skal være et objekt/);
  const e = collect((err) => validateRig({ _file: 'y.json', rig: 'y', led: ['arm'], positurer: { p: { arn: 1, arm: 'x', bob: 1 } } }, err));
  assert.match(e, /ukendt led "arn".*arm/);
  assert.match(e, /led "arm" har en ugyldig værdi/);
  const s1 = { _file: 'a.json', navn: 'a', farver: { x: '#000', y: '#111' }, side: {}, font: {} };
  const s2 = { _file: 'c.json', navn: 'b', farver: { x: '#000' } };
  const s3 = { _file: 'd.json', navn: 'd' };
  const es = collect((err) => validateSkins({ a: s1, b: s2, d: s3 }, err));
  assert.match(es, /mangler farven "y"/);
  assert.match(es, /"side" mangler "bg"/);
  assert.match(es, /"font" skal have/);
  assert.match(es, /c.json: "navn" er "b"/);
  assert.match(es, /d.json: mangler "farver"/);
});

test('bundle pakker moduler i hver sit scope', () => {
  const dir = tmpdir();
  fs.writeFileSync(path.join(dir, 'a.js'), "import { b as bee, c } from './b.js';\nexport const a = bee + c;\nexport function f() {}\n");
  fs.writeFileSync(path.join(dir, 'b.js'), 'export const b = 1;\nexport let c = 2;\nexport class K {}\nexport async function g() {}\n');
  const src = bundle(dir, ['a', 'b']);
  assert.match(src, /const \{ b: bee, c \} = __b;/);
  assert.equal(new Function(`${src}; return __a.a;`)(), 3);
  fs.writeFileSync(path.join(dir, 'c.js'), "import { d } from './d.js';\nexport const c = 1;");
  fs.writeFileSync(path.join(dir, 'd.js'), "import { c } from './c.js';\nexport const d = 1;");
  assert.throws(() => bundle(dir, ['c']), /Cirkulær import/);
  fs.writeFileSync(path.join(dir, 'e.js'), 'export default 1;');
  assert.throws(() => bundle(dir, ['e']), /brug "export function/);
  const real = bundle(path.join(ROOT, 'engine'), ['runtime', 'catalog']);
  assert.equal(typeof new Function(`${real}; return __runtime.mount;`)(), 'function');
});

test('buildStory bygger en selvstændig side', () => {
  const dir = tmpRepo();
  const r = buildStory(dir, 'demo-mini');
  assert.deepEqual(r.errors, []);
  assert.ok(fs.existsSync(r.out));
  assert.ok(!/<html|<head|<body/i.test(r.html));
  assert.match(r.html, /<title>Mød Bo<\/title>/);
  assert.ok(!/<\/script>[\s\S]*<\/script>[\s\S]*<\/script>/.test(r.html));
  const n = buildStory(dir, 'demo-mini', { skin: 'nattemark', write: false });
  assert.equal(n.out, path.join(dir, 'dist', 'demo-mini-nattemark.html'));
  assert.match(buildStory(dir, 'demo-mini', { skin: 'x' }).errors[0], /Ukendt skin/);
  assert.match(buildStory(dir, 'findes-ikke').errors[0], /npm run new/);
  fs.mkdirSync(path.join(dir, 'explainers', 'brudt'));
  fs.writeFileSync(path.join(dir, 'explainers', 'brudt', 'story.yaml'), 'titel: [1');
  assert.match(buildStory(dir, 'brudt').errors[0], /Linje 1/);
  fs.writeFileSync(path.join(dir, 'explainers', 'brudt', 'story.yaml'), 'titel: x\nscener: []');
  assert.match(buildStory(dir, 'brudt').errors[0], /mindst én scene/);
  assert.equal(loadStory(dir, 'demo-mini', loadRegistry(dir)).errors.length, 0);
  fs.writeFileSync(path.join(dir, 'skins', 'nattemark.json'), JSON.stringify({ ...reg.skins.nattemark, _file: undefined, navn: 'forkert' }));
  assert.match(buildStory(dir, 'demo-mini').errors[0], /hedder nattemark.json/);
  assert.match(pageHtml({ title: '<x>', description: '"', fontsQuery: 'f', script: '', data: { a: '</script>' }, entry: 'catalog' }), /mountCatalog[\s\S]*\\u003c\/script>/);
});

test('katalog: markdown og html', () => {
  const md = catalogMarkdown(reg);
  assert.match(md, /`landmand` \(rig: menneske, ansigt/);
  assert.match(md, /## Elementer/);
  assert.match(md, /- `rum`: /);
  const dir = tmpRepo();
  const r = buildCatalog(dir);
  assert.deepEqual(r.errors, []);
  assert.ok(fs.readFileSync(path.join(dir, 'figures', 'KATALOG.md'), 'utf8').includes('Figurkatalog'));
  assert.match(fs.readFileSync(r.out, 'utf8'), /mountCatalog/);
  fs.writeFileSync(path.join(dir, 'poses', 'menneske.json'), '{"rig":"menneske","led":"x","positurer":{}}');
  assert.ok(buildCatalog(dir).errors.length > 0);
  const noAnchors = { ...reg, figures: { s: { navn: 's', kategori: 'x', rig: 'ingen', hoejde: 1, ankre: {}, beskrivelse: 'b', dele: [{ rect: [0, 0, 1, 1] }] } } };
  assert.match(catalogMarkdown(noAnchors), /`s` \(rig: ingen, højde 1, ankre: ingen\): b/);
});

test('dev-server bygger, viser fejl og melder version', async () => {
  const dir = tmpRepo();
  const d = await startDev(dir, 'demo-mini', { port: 0 });
  const page = await (await fetch(d.url)).text();
  assert.match(page, /Mød Bo/);
  assert.match(page, /__v/);
  const v = await (await fetch(d.url + '__v')).text();
  assert.equal(v, sourceVersion(dir, 'demo-mini'));
  await d.close();
  const bad = await startDev(dir, 'findes-ikke', { port: 0 });
  const res = await fetch(bad.url);
  assert.equal(res.status, 500);
  assert.match(await res.text(), /kan ikke bygges/);
  await bad.close();
  assert.match(errorPage('<x>', ['a<b']), /&lt;x&gt;[\s\S]*a&lt;b/);
  assert.equal(sourceVersion(tmpdir(), 'x'), '0');
});

test('skabeloner til ny historie og ny figur', () => {
  const dir = tmpRepo();
  assert.match(newStory(dir, 'Forkert Navn').error, /små bogstaver/);
  const r = newStory(dir, 'min-historie');
  assert.equal(fs.readFileSync(r.file, 'utf8'), STORY_TEMPLATE('min-historie'));
  assert.match(newStory(dir, 'min-historie').error, /findes allerede/);
  assert.deepEqual(buildStory(dir, 'min-historie', { write: false }).errors, []);
  assert.match(newFigure(dir, 'X', 'y').error, /små bogstaver/);
  const f = newFigure(dir, 'diverse', 'kasse');
  assert.deepEqual(validateRegistry(loadRegistry(dir)), []);
  assert.ok(fs.existsSync(f.file));
  assert.match(newFigure(dir, 'diverse', 'kasse').error, /findes allerede/);
  const g = newFigure(dir, 'diverse', 'kasse2', 'maskine');
  assert.equal(JSON.parse(fs.readFileSync(g.file, 'utf8')).rig, 'maskine');
});

test('install kopierer skills og indsætter repo-stien', () => {
  const dir = tmpdir();
  const src = tmpdir();
  fs.mkdirSync(path.join(src, 'skills', 'a'), { recursive: true });
  fs.writeFileSync(path.join(src, 'skills', 'a', 'SKILL.md'), 'Repo: {{REPO}} ${CLAUDE_PLUGIN_ROOT}');
  fs.writeFileSync(path.join(src, 'skills', 'LÆS.txt'), 'ikke en skill');
  assert.deepEqual(installSkills(src, dir), ['a']);
  const p = src.replace(/\\/g, '/');
  assert.equal(fs.readFileSync(path.join(dir, 'a', 'SKILL.md'), 'utf8'), `Repo: ${p} ${p}`);
  assert.equal(fs.readFileSync(path.join(dir, 'a', '.babapapa-version'), 'utf8'), '0.0.0\n');
});

test('cli: alle kommandoer og fejl', async () => {
  assert.deepEqual(parseArgs(['a', '--skin', 'x', '--flag', '--y']), { pos: ['a'], flags: { skin: 'x', flag: true, y: true } });
  const dir = tmpRepo();
  let o = io();
  assert.equal(await run('build', ['demo-mini'], o, dir), 0);
  assert.match(o.logs[0], /Bygget: dist.demo-mini.html/);
  o = io();
  assert.equal(await run('build', [], o, dir), 1);
  assert.match(o.errors.join(), /Angiv hvilken historie/);
  assert.equal(await run('build', ['nej'], io(), dir), 1);
  o = io();
  assert.equal(await run('validate', [], o, dir), 0);
  assert.match(o.logs[0], /figurer, 2 skind, .* historier OK/);
  o = io();
  assert.equal(await run('catalog', [], o, dir), 0);
  assert.match(o.logs[0], /KATALOG.md/);
  o = io();
  const d = await run('dev', ['demo-mini', '--port', '0'], o, dir);
  assert.match(o.logs[0], /Forhåndsvisning kører/);
  await d.close();
  const d2 = await run('dev', ['demo-mini'], io(), dir).catch(() => null);
  if (d2) await d2.close();
  assert.equal(await run('dev', [], io(), dir), 1);
  assert.equal(await run('new', ['ny-en'], io(), dir), 0);
  assert.equal(await run('new', [], io(), dir), 1);
  assert.equal(await run('new', ['ting', '--figur', '--kategori', 'diverse'], io(), dir), 0);
  assert.equal(await run('new', ['ting2', '--figur'], io(), dir), 0);
  const target = tmpdir();
  o = io();
  assert.equal(await run('install-skills', ['--maal', target], o, dir), 0);
  assert.match(o.logs[0], /Installerede/);
  assert.equal(await run('hvad', [], io(), dir), 1);
  fs.writeFileSync(path.join(dir, 'explainers', 'ny-en', 'story.yaml'), 'titel: x\nscener: []');
  assert.equal(await run('validate', [], io(), dir), 1);
  assert.equal(await run('catalog', [], io(), tmpdir()), 1);
  const empty = tmpdir();
  fs.cpSync(path.join(dir, 'skins'), path.join(empty, 'skins'), { recursive: true });
  o = io();
  assert.equal(await run('validate', [], o, empty), 0);
  assert.match(o.logs[0], /0 historier/);
});
