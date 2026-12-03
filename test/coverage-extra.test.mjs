import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { evaluate } from '../engine/expr.js';
import { renderFigure, bounds } from '../engine/figure.js';
import { toDom } from '../engine/vnode.js';
import { normalizeStory } from '../engine/story.js';
import { ELEMENTS } from '../engine/elements.js';
import { mount } from '../engine/runtime.js';
import { validateFigure } from '../tools/lib/validate.js';
import { buildStory } from '../tools/lib/build.js';
import { run } from '../tools/lib/cli.js';
import { pickData } from '../tools/lib/registry.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin, tmpRepo, tmpdir, io } from './helpers.mjs';

test('små grene: udtryk, figurer og elementer', () => {
  assert.equal(evaluate('0 || 5', {}), 5);
  const fig = { navn: 'x', dele: [{ id: 'a', o: [0, 0] }, { path: 'Mz' }] };
  assert.equal(renderFigure(fig, skin).kids[0].kids.length, 0);
  assert.deepEqual(bounds(fig), [Infinity, Infinity, -Infinity, -Infinity]);
  const p = { ...ELEMENTS.spray.params, dyser: 2 };
  const refs = {};
  toDom(ELEMENTS.spray.render(p, skin, 'e:'), makeEnv().doc, refs);
  ELEMENTS.spray.update(refs, p, 1, { pre: 'e:', vars: {}, skin, cache: {} });
  assert.equal(refs['e:n1'].getAttribute('opacity'), '1');
  const e = [];
  validateFigure({ _file: 'a/b.fig.json', navn: 'b', kategori: 'a', beskrivelse: 'x', hoejde: 1, rig: 'ingen', ankre: {}, dele: [{ poly: [0, 0, 1, 1, 2, 2, 3] }] }, reg, (m) => e.push(m));
  assert.match(e.join(), /"poly"/);
});

test('små grene: historier', () => {
  const lib = { ...reg, skins: { nattemark: reg.skins.nattemark } };
  const r = normalizeStory({ titel: 't', variabler: { a: 1 }, scener: [{ figurer: [{ id: 'p', element: 'pil', fra: ['=a', 0] }], trin: [{ tekst: 'x' }] }, { id: 'z' }] }, lib);
  assert.equal(r.story.skin, 'nattemark');
  assert.match(r.errors.join(), /"z": har ingen trin/);
  const r2 = normalizeStory({ titel: 't', scener: [{ figurer: [{ id: 'p', element: 'pil', fra: ['=b', 0] }], trin: [{ tekst: 'x' }] }] }, reg);
  assert.match(r2.errors.join(), /ukendt variabel "b"/);
});

test('små grene: runtime med reduceret bevægelse og knap-taster', () => {
  const r = normalizeStory({ titel: 't', scener: [{ trin: [{ tekst: 'a' }] }] }, reg);
  const env = makeEnv({ reduced: true });
  const api = mount(env, { story: r.story, ...pickData(reg, r.used) });
  api.S.recs[0].el.rect = { top: 0, height: 1800, bottom: 1800 };
  api.frame(5000);
  const n = env.win.scrolls.length;
  env.win.key('Enter', { tagName: 'BUTTON' });
  assert.equal(env.win.scrolls.length, n);
});

test('små grene: build uden undertitel og cli-standarder', async () => {
  const dir = tmpRepo();
  fs.mkdirSync(path.join(dir, 'explainers', 'u'));
  fs.writeFileSync(path.join(dir, 'explainers', 'u', 'story.yaml'), 'titel: Kun titel\nscener:\n  - trin:\n      - tekst: hej\n');
  const b = buildStory(dir, 'u', { write: false });
  assert.match(b.html, /name="description" content="Kun titel"/);
  assert.equal(await run('new', ['--figur'], io(), dir), 1);
  const home = tmpdir();
  const old = { h: process.env.HOME, u: process.env.USERPROFILE };
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    const o = io();
    assert.equal(await run('install-skills', [], o, dir), 0);
    assert.ok(o.logs[0].includes(path.join(home, '.claude', 'skills')));
  } finally {
    if (old.h === undefined) delete process.env.HOME;
    else process.env.HOME = old.h;
    if (old.u === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = old.u;
  }
});
