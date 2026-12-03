import test from 'node:test';
import assert from 'node:assert/strict';
import { mount } from '../engine/runtime.js';
import { mountCatalog } from '../engine/catalog.js';
import { buildWidget } from '../engine/widgets.js';
import { normalizeStory } from '../engine/story.js';
import { pickData } from '../tools/lib/registry.js';
import { makeEnv } from './fakedom.mjs';
import { reg } from './helpers.mjs';

function data(rawPatch = {}) {
  const raw = {
    titel: 'Test',
    undertitel: 'Under',
    intro: 'Intro **fed**',
    afslutning: 'Slut',
    kilder: ['Kilde A'],
    variabler: { andel: 30 },
    beregn: { liter: 'andel * 2' },
    scener: [
      {
        id: 'a',
        titel: 'Kapitel',
        figurer: [
          { id: 'bo', figur: 'landmand', x: 600, detalje: 'Bo er landmand' },
          { id: 'tab', figur: 'traktor', i: { figur: 'bo', led: 'armR2' }, skala: 0.1 },
          { id: 'k', element: 'taeller', vaerdi: '=liter' },
        ],
        trin: [
          { tekst: 'Første {liter}', bo: { siger: 'Hej {andel}' } },
          { tekst: 'Anden', widget: { type: 'skyder', var: 'andel', min: 0, max: 100 } },
          { tekst: '', widget: { type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 2, reaktion: { figur: 'bo' } } },
          { widget: { type: 'spor', var: 'vej', spoergsmaal: '?', valg: [{ vaerdi: 'x', tekst: 'X' }, { vaerdi: 'y', tekst: 'Y' }] } },
        ],
      },
      { id: 'b', kun: "vej == 'y'", trin: [{ tekst: 'Kun Y' }] },
    ],
    ...rawPatch,
  };
  const r = normalizeStory(raw, reg);
  assert.deepEqual(r.errors, []);
  return { story: r.story, ...pickData(reg, r.used) };
}

const findAll = (root, pred) => root.all(pred);
const byClass = (root, c) => findAll(root, (n) => n.classList && n.classList.contains(c));

function layout(api, env, positions) {
  api.S.recs.forEach((rec, i) => {
    rec.el.rect = positions[i] || { top: 5000, height: 2700, bottom: 7700 };
  });
}

test('mount bygger side, scener, widgets og navigation', () => {
  const env = makeEnv();
  const api = mount(env, data());
  const { app, win } = env;
  assert.equal(app.className, 'app skin-papirklip');
  assert.equal(app.style.props['--bg'], reg.skins.papirklip.side.bg);
  assert.equal(api.S.recs.length, 2);
  assert.equal(api.S.recs[1].el.hidden, true);
  assert.ok(app.find((n) => n.tagName === 'H1'));
  assert.ok(app.find((n) => n.tagName === 'FOOTER'));
  assert.equal(byClass(app, 'dot').length, 2);
  assert.equal(win.frames.length, 1);
  // Første billede: scene a fylder skærmen
  layout(api, env, [{ top: 0, height: 4500, bottom: 4500 }]);
  win.frames.shift()(1000);
  assert.equal(win.frames.length, 1);
  const rec = api.S.recs[0];
  assert.match(rec.card.innerHTML, /Kapitel/);
  assert.match(rec.card.innerHTML, /Første 60/);
  assert.equal(rec.dot.getAttribute('aria-current'), 'true');
  assert.equal(rec.bubbles.bo.hidden, true);
  // Midt i første trin: boblen vises
  layout(api, env, [{ top: -400, height: 4500, bottom: 4100 }]);
  api.frame(1000);
  assert.equal(rec.bubbles.bo.hidden, false);
  assert.equal(rec.bubbles.bo.textContent, 'Hej 30');
  api.frame(1100);
  // Andet trin: skyderen vises og ændrer variabel
  layout(api, env, [{ top: -1500, height: 4500, bottom: 3000 }]);
  api.frame(1000);
  assert.equal(rec.widgets[1].hidden, false);
  const input = rec.widgets[1].find((n) => n.tagName === 'INPUT');
  input.dispatch('input', { target: { value: '50' } });
  assert.equal(api.S.vars.liter, 100);
  // Tredje trin: quiz uden tekst og reaktion
  layout(api, env, [{ top: -2500, height: 4500, bottom: 2000 }]);
  api.frame(1000);
  assert.equal(rec.card.hidden, true);
  const qb = rec.widgets[2].all((n) => n.tagName === 'BUTTON');
  qb[0].dispatch('click');
  assert.equal(rec.overrides.bo, 'sur');
  qb[1].dispatch('click');
  assert.equal(rec.overrides.bo, 'begejstret');
  // Fjerde trin: spor viser scene b
  layout(api, env, [{ top: -3500, height: 4500, bottom: 1000 }]);
  api.frame(1000);
  assert.equal(rec.overrides.bo, undefined);
  const sb = rec.widgets[3].all((n) => n.tagName === 'BUTTON');
  sb[1].dispatch('click');
  assert.equal(api.S.recs[1].el.hidden, false);
  // Scener uden for skærmen springes over
  layout(api, env, [{ top: -9000, height: 4500, bottom: -4500 }, { top: 100, height: 1800, bottom: 1900 }]);
  api.frame(1000);
  assert.equal(api.S.recs[1].dot.getAttribute('aria-current'), 'true');
  api.stop();
  win.frames.shift()(2000);
  assert.equal(win.frames.length, 0);
});

test('detaljer, taster og navigation', () => {
  const env = makeEnv();
  const api = mount(env, data());
  const { win } = env;
  const rec = api.S.recs[0];
  layout(api, env, [{ top: 0, height: 4500, bottom: 4500 }]);
  const root = rec.refs[`${rec.insts[0].pre}root`];
  api.frame(0);
  root.dispatch('click');
  assert.equal(rec.popup.hidden, false);
  assert.equal(rec.popup.textContent, 'Bo er landmand');
  api.frame(0);
  assert.ok(rec.popup.style.left);
  root.dispatch('click');
  assert.equal(rec.popup.hidden, true);
  root.dispatch('keydown', { key: 'Enter' });
  assert.equal(rec.popup.hidden, false);
  root.dispatch('keydown', { key: 'x' });
  win.key('Escape');
  assert.equal(rec.popup.hidden, true);
  root.dispatch('keydown', { key: ' ' });
  rec.popup.dispatch('click');
  assert.equal(rec.popup.hidden, true);
  // Detalje lukkes, når trinnet skifter
  root.dispatch('click');
  layout(api, env, [{ top: -1500, height: 4500, bottom: 3000 }]);
  api.frame(0);
  assert.equal(api.S.detail, null);
  // Taster
  win.scrollY = 0;
  layout(api, env, [{ top: 900, height: 4500, bottom: 5400 }]);
  assert.ok(win.key('ArrowDown').prevented);
  assert.ok(win.scrolls.at(-1).top > 900);
  assert.equal(win.scrolls.at(-1).behavior, 'smooth');
  win.scrollY = 3000;
  layout(api, env, [{ top: -2100, height: 4500, bottom: 2400 }]);
  win.key('PageUp');
  assert.ok(win.scrolls.at(-1).top < 3000);
  const n = win.scrolls.length;
  win.key('a');
  win.key('ArrowDown', { tagName: 'INPUT' });
  win.key(' ', { tagName: 'BUTTON' });
  assert.equal(win.scrolls.length, n);
  win.scrollY = 999999;
  layout(api, env, [{ top: -999999, height: 4500, bottom: -995499 }]);
  win.key('ArrowDown');
  assert.equal(win.scrolls.length, n);
  win.scrollY = 0;
  layout(api, env, [{ top: 900, height: 4500, bottom: 5400 }]);
  win.key('ArrowUp');
  assert.equal(win.scrolls.length, n);
  // Knapper og prikker
  const knapper = env.app.find((x) => x.classList && x.classList.contains('knapper'));
  knapper.children[1].dispatch('click');
  knapper.children[0].dispatch('click');
  rec.dot.dispatch('click');
  assert.ok(win.scrolls.length > n);
  assert.ok(api.targets().length >= 5);
  api.stop();
});

test('skind-skift gemmes og genindlæses', () => {
  const env = makeEnv();
  const api = mount(env, data());
  const btn = env.app.find((n) => n.tagName === 'BUTTON' && n.textContent === 'Nattemark');
  env.win.scrollY = 123;
  btn.dispatch('click');
  assert.equal(api.S.skin, 'nattemark');
  assert.equal(env.store['babapapa-skin'], 'nattemark');
  assert.deepEqual(env.win.scrolls.at(-1), { top: 123 });
  const env2 = makeEnv();
  env2.store['babapapa-skin'] = 'nattemark';
  const api2 = mount(env2, data());
  assert.equal(api2.S.skin, 'nattemark');
  const env3 = makeEnv();
  env3.store['babapapa-skin'] = 'findes-ikke';
  assert.equal(mount(env3, data()).S.skin, 'papirklip');
});

test('blokeret lagring, reduceret bevægelse og ingen matchMedia', () => {
  const env = makeEnv({ storage: false, reduced: true });
  const api = mount(env, data({ intro: '', undertitel: '', afslutning: '', kilder: [] }));
  assert.ok(!env.app.find((n) => n.tagName === 'FOOTER'));
  api.setSkin('nattemark');
  assert.equal(api.S.skin, 'nattemark');
  layout(api, env, [{ top: 900, height: 4500, bottom: 5400 }]);
  env.win.key('ArrowDown');
  assert.equal(env.win.scrolls.at(-1).behavior, 'auto');
  const env2 = makeEnv();
  env2.win.matchMedia = undefined;
  const api2 = mount(env2, data({ afslutning: 'kun tekst', kilder: [] }));
  assert.ok(env2.app.find((n) => n.tagName === 'FOOTER'));
  api2.setVar('vej', 'y');
  assert.equal(api2.S.recs[1].el.hidden, false);
});

test('widgets direkte: quiz uden reaktion og forklaring, skyder med enhed', () => {
  const { doc } = makeEnv();
  const vars = { a: 2 };
  const api = { get: (n) => vars[n], set: (n, v) => (vars[n] = v), react: () => assert.fail('ingen reaktion') };
  const q = buildWidget(doc, { type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 1 }, api);
  q.all((n) => n.tagName === 'BUTTON')[1].dispatch('click');
  assert.equal(vars.q, 2);
  assert.match(q.find((n) => n.tagName === 'P').innerHTML, /Ikke helt/);
  q.all((n) => n.tagName === 'BUTTON')[0].dispatch('click');
  assert.match(q.find((n) => n.tagName === 'P').innerHTML, /Rigtigt/);
  const reacts = [];
  const q2 = buildWidget(doc, { type: 'quiz', id: 'q2', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 1, reaktion: { figur: 'bo', rigtig: 'glad', forkert: 'bekymret' } }, { ...api, react: (f, e) => reacts.push(e) });
  q2.all((n) => n.tagName === 'BUTTON')[0].dispatch('click');
  q2.all((n) => n.tagName === 'BUTTON')[1].dispatch('click');
  assert.deepEqual(reacts, ['glad', 'bekymret']);
  const s = buildWidget(doc, { type: 'skyder', var: 'a', min: 0, max: 10, enhed: 'ha', etiket: 'Areal', decimaler: 1 }, api);
  assert.equal(s.find((n) => n.tagName === 'OUTPUT').textContent, '2,0 ha');
  const sp = buildWidget(doc, { type: 'spor', var: 'a', spoergsmaal: '?', valg: [{ vaerdi: 2, tekst: 'to' }, { vaerdi: 3, tekst: 'tre' }] }, api);
  assert.equal(sp.all((n) => n.tagName === 'BUTTON')[0].getAttribute('aria-pressed'), 'true');
});

test('katalog: figurer, elementer, vælgere og skind', () => {
  const env = makeEnv();
  const d = pickData(reg, Object.keys(reg.figures));
  const api = mountCatalog(env, d);
  assert.equal(api.S.skin, 'papirklip');
  const figCards = api.S.cards.filter((c) => c.inst.fig);
  assert.equal(figCards.length, Object.keys(reg.figures).length);
  env.win.frames.shift()(500);
  const sel = env.app.find((n) => n.tagName === 'SELECT' && n.attrs.id.endsWith('pose'));
  sel.dispatch('change', { target: { value: 'gaa' } });
  const ex = env.app.find((n) => n.tagName === 'SELECT' && n.attrs.id.endsWith('ex'));
  ex.dispatch('change', { target: { value: 'sur' } });
  api.frame(800);
  env.app.find((n) => n.tagName === 'BUTTON' && n.textContent === 'Nattemark').dispatch('click');
  assert.equal(api.S.skin, 'nattemark');
  assert.ok(env.app.find((n) => n.attrs && n.attrs.id === 'boble-lang'));
  api.stop();
  env.win.frames.shift()(900);
  assert.equal(env.win.frames.length, 0);
  const one = { ...d, skins: { nattemark: d.skins.nattemark } };
  assert.equal(mountCatalog(makeEnv(), one).S.skin, 'nattemark');
  const noRig = { ...d, figures: { sten: { navn: 'sten', kategori: 'x', rig: 'ingen', beskrivelse: 'b', hoejde: 10, ankre: {}, dele: [{ rect: [0, 0, 5, 5] }] } } };
  assert.equal(mountCatalog(makeEnv(), noRig).S.cards.filter((c) => c.inst.fig).length, 1);
});
