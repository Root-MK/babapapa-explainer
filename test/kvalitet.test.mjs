// Fase 5: figurark og visuel regression (den del, der kan testes uden browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mountFigurark, ARK_T } from '../engine/catalog.js';
import { selectFigures, figurarkPages } from '../tools/lib/catalog.js';
import { pickData } from '../tools/lib/registry.js';
import { hasFace } from '../engine/figure.js';
import { pageHtml } from '../tools/lib/build.js';
import { SIZE, TOLERANCE, compareRGBA, regressionTargets, goldenFile, diffFile, staleGoldens, verdict } from '../tools/lib/regression.js';
import { makeEnv } from './fakedom.mjs';
import { run } from '../tools/lib/cli.js';
import { reg, tmpRepo, tmpdir, io, ROOT } from './helpers.mjs';

test('figurark: positurer og udtryk i alle skind', () => {
  const env = makeEnv();
  const d = { ...pickData(reg, ['landmand', 'sol', 'ko']), ark: { figurer: ['landmand', 'sol', 'ko'] } };
  const api = mountFigurark(env, d);
  const skins = Object.keys(reg.skins).length;
  const poses = Object.keys(reg.rigs.menneske.positurer).length;
  const firben = Object.keys(reg.rigs.firbenet.positurer).length;
  // Pr. skind: én celle pr. positur (eller én for en figur uden rig) + 8 udtryk, hvis figuren har ansigt.
  const face = (n) => (hasFace(reg.figures[n]) ? 8 : 0);
  const expected = skins * (poses + face('landmand') + 1 + face('sol') + firben + face('ko'));
  assert.equal(api.cells.length, expected);
  assert.deepEqual(env.win.__figurark, { klar: true, celler: expected });
  assert.ok(env.app.find((n) => n.attrs && n.attrs.id === 'ark-landmand'));
  assert.ok(env.app.find((n) => n.tagName === 'FIGCAPTION' && n.textContent === 'stillestående'));
  assert.ok(env.app.find((n) => n.tagName === 'FIGCAPTION' && n.textContent === 'taenksom'));
  assert.equal(ARK_T, 0.4);
  // En rig uden "stille": udtrykkene vises i den første positur.
  const rig = { rig: 'x', led: reg.rigs.menneske.led, positurer: { vink: reg.rigs.menneske.positurer.vink } };
  const d2 = { ...pickData(reg, ['landmand']), ark: { figurer: ['landmand'] } };
  d2.figures = { landmand: { ...d2.figures.landmand, rig: 'x' } };
  d2.rigs = { x: rig };
  const api2 = mountFigurark(makeEnv(), d2);
  assert.ok(api2.cells.filter((c) => c.state.udtryk === 'sur').every((c) => c.state.positur === 'vink'));
});

test('figurark: valg af figurer og sider', () => {
  assert.deepEqual(selectFigures(reg, ['ko']).names, ['ko']);
  assert.deepEqual(selectFigures(reg, ['farmer', 'cow']).names, ['landmand', 'ko']);
  const m = selectFigures(reg, ['mennesker', 'landmand']);
  assert.ok(m.names.includes('landmand') && m.names.includes('barn'));
  assert.equal(m.names.filter((n) => n === 'landmand').length, 1);
  assert.match(selectFigures(reg, []).errors[0], /Angiv en figur eller kategori.*mennesker/);
  assert.match(selectFigures(reg, ['xyz']).errors[0], /Ukendt figur eller kategori "xyz"/);
  const dir = tmpRepo();
  const p = figurarkPages(dir, ['ko', 'sol']);
  assert.deepEqual(p.errors, []);
  assert.deepEqual(p.pages.map((x) => x.navn), ['ko', 'sol']);
  assert.match(p.pages[0].html, /__catalog\.mountFigurark\(/);
  assert.match(p.pages[0].html, /\.figurark \.celle/);
  assert.equal(figurarkPages(dir, ['nej']).pages.length, 0);
  assert.match(pageHtml({ title: 't', description: 'd', fontsQuery: 'f', script: '', data: {}, entry: 'runtime' }), /__runtime\.mount\(/);
});

test('regression: blokvis sammenligning', () => {
  const [w, h] = [10, 6];
  const a = new Uint8ClampedArray(w * h * 4).fill(200);
  const b = new Uint8ClampedArray(a);
  assert.equal(compareRGBA(a, b, w, h, TOLERANCE).blokke, 0);
  // Én pixel med lille forskel (kantudglatning) tæller ikke.
  b[0] = 160;
  assert.equal(compareRGBA(a, b, w, h, TOLERANCE).blokke, 0);
  // En hel blok i anden farve tæller, også en halv blok i kanten.
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) b[(y * w + x) * 4 + 1] = 0;
  for (let y = 4; y < 6; y++) for (let x = 8; x < 10; x++) b[(y * w + x) * 4 + 2] = 0;
  const r = compareRGBA(a, b, w, h, TOLERANCE);
  assert.equal(r.blokke, 2);
  assert.equal(r.mask[0], 230);
  assert.equal(r.mask[3], 170);
  assert.equal(r.mask[(5 * w + 5) * 4 + 3], 0);
  assert.deepEqual(SIZE, [384, 216]);
  assert.equal(verdict({ blokke: 2 }), 'ok');
  assert.equal(verdict({ blokke: 3 }), 'afviger');
  assert.equal(verdict({ mangler: true }), 'mangler');
  assert.equal(verdict({ str: true, blokke: 0 }), 'stoerrelse');
  assert.equal(verdict({ blokke: 3 }, { maks: 5 }), 'ok');
});

test('regression: mål, filer og gamle goldens', () => {
  const dir = tmpdir();
  fs.mkdirSync(path.join(dir, 'explainers', 'b'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'explainers', 'a'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'explainers', 'tom'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'explainers', 'b', 'story.yaml'), 'x: 1');
  fs.writeFileSync(path.join(dir, 'explainers', 'a', 'story.yaml'), 'x: 1');
  assert.deepEqual(regressionTargets(dir).names, ['a', 'b']);
  assert.deepEqual(regressionTargets(dir, ['b']).names, ['b']);
  assert.match(regressionTargets(dir, ['tom']).errors[0], /explainers\/tom\/story\.yaml/);
  assert.deepEqual(regressionTargets(tmpdir()).names, []);
  assert.ok(regressionTargets(tmpRepo()).names.includes('chip'));
  const g = goldenFile(dir, 'a', 'start', 0);
  assert.equal(path.relative(dir, g), path.join('test', 'golden', 'a', 'start-1.png'));
  assert.equal(path.relative(dir, diffFile(dir, 'a', 'start', 2)), path.join('dist', 'regression', 'a', 'start-3.png'));
  assert.deepEqual(staleGoldens(dir, 'a', []), []);
  fs.mkdirSync(path.dirname(g), { recursive: true });
  fs.writeFileSync(g, '');
  fs.writeFileSync(path.join(path.dirname(g), 'gammel-1.png'), '');
  fs.writeFileSync(path.join(path.dirname(g), 'note.txt'), '');
  assert.deepEqual(staleGoldens(dir, 'a', ['start-1.png']).map((f) => path.basename(f)), ['gammel-1.png']);
});

test('build alle: bygger hver explainer, og en fejl stopper ikke de andre', async () => {
  const proj = tmpdir();
  for (const n of ['a', 'b']) fs.mkdirSync(path.join(proj, 'explainers', n), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'explainers', 'demo-mini', 'story.yaml'), path.join(proj, 'explainers', 'a', 'story.yaml'));
  fs.writeFileSync(path.join(proj, 'explainers', 'b', 'story.yaml'), 'titel: x\nscener: 7\n');
  let o = io();
  assert.equal(await run('build', ['alle', 'skin=nattemark'], o, ROOT, proj), 1);
  assert.match(o.logs.join(), /Bygget: dist.a-nattemark\.html/);
  assert.ok(o.errors.length > 0);
  fs.rmSync(path.join(proj, 'explainers', 'b'), { recursive: true });
  o = io();
  assert.equal(await run('build', ['alle'], o, ROOT, proj), 0);
});
