import test from 'node:test';
import assert from 'node:assert/strict';
import { mount } from '../engine/runtime.js';
import { normalizeStory } from '../engine/story.js';
import { joints } from '../engine/figure.js';
import { slim } from '../tools/lib/build.js';
import { toDom } from '../engine/vnode.js';
import { pickData } from '../tools/lib/registry.js';
import { makeEnv } from './fakedom.mjs';
import { reg } from './helpers.mjs';

function setup(extra = {}) {
  const raw = {
    titel: 'T',
    scener: [
      {
        id: 'a',
        figurer: [
          { id: 'bo', figur: 'landmand', x: 600 },
          { id: 'lys', element: 'straale', i: { figur: 'bo', led: 'armR2' }, laengde: 300 },
        ],
        trin: [{ tekst: 'Et', bo: { positur: 'vink' } }, { tekst: 'To', bo: { x: 900 } }],
      },
    ],
    ...extra,
  };
  const r = normalizeStory(raw, reg);
  assert.deepEqual(r.errors, []);
  const env = makeEnv();
  const api = mount(env, { story: r.story, ...pickData(reg, r.used) });
  const rec = api.S.recs[0];
  return { env, api, rec };
}

test('led kender kæden fra roden', () => {
  const j = joints(reg.figures.landmand).find((x) => x.id === 'armR2');
  assert.deepEqual(j.path, ['root', 'torso', 'armR', 'armR2']);
});

test('elementer hægtet på et led tegnes uden for figurens filter, men følger leddet', () => {
  const { api, rec } = setup();
  rec.el.rect = { top: 0, height: 3000, bottom: 3000 };
  api.frame(0);
  const lys = rec.refs['s0-lys:root'];
  // Strålen ligger i verden, ikke inde i Bos led.
  assert.equal(rec.refs['s0-world'].children.includes(lys), true);
  const tr = lys.getAttribute('transform');
  assert.ok(tr.startsWith(rec.refs['s0-bo:root'].getAttribute('transform')));
  assert.ok(tr.includes(rec.refs['s0-bo:j:armR2'].getAttribute('transform')));
  api.stop();
});

test('fremdriften glider efter scrollen, og hvilemodus springer billeder over', () => {
  const { env, api, rec } = setup();
  const loop = (now) => env.win.frames.shift()(now);
  rec.el.rect = { top: 0, height: 3000, bottom: 3000 };
  loop(1000);
  assert.ok(rec.pShow === 0);
  // Scroll et stort stykke: den viste fremdrift følger efter over flere billeder.
  rec.el.rect = { top: -1500, height: 3000, bottom: 1500 };
  loop(1016);
  const p1 = rec.pShow;
  assert.ok(p1 > 0 && p1 < 0.7, `p1 ${p1}`);
  loop(1032);
  assert.ok(rec.pShow > p1);
  for (let i = 3; i < 80; i++) loop(1000 + i * 16);
  assert.equal(rec.pShow, 1500 / 2100);
  // Alt står stille: billeder tættere end 32 ms springes over.
  const last = api.S.lastRender;
  loop(1000 + 80 * 16 + 8);
  assert.equal(api.S.lastRender, last);
  loop(1000 + 80 * 16 + 40);
  assert.ok(api.S.lastRender > last);
  // En ændret variabel tegnes med det samme.
  api.setVar('x', 1);
  loop(1000 + 80 * 16 + 48);
  assert.equal(api.S.lastRender, 1000 + 80 * 16 + 48);
  api.stop();
});

test('slim fjerner indrykning og kommentarer, men ikke indhold i template-strenge', () => {
  const src = ['// kommentar', '  const a = 1;', '', '  const css = `', '  .x { y: 1 }', '  // ikke en kommentar', '`;', '  const b = `kort`;', '  return a;'].join('\n');
  assert.equal(slim(src), ['const a = 1;', 'const css = `', '  .x { y: 1 }', '  // ikke en kommentar', '`;', 'const b = `kort`;', 'return a;'].join('\n'));
});

test('hægt på et anker: følger figuren og forskydes til ankeret', () => {
  const raw = {
    titel: 'T',
    scener: [{ id: 'a', figurer: [{ id: 'tr', figur: 'traktor', x: 500 }, { id: 'roeg', element: 'molekyle', formel: 'CO2', i: { figur: 'tr', anker: 'udstoedning' }, y: -20 }, { id: 'ko', figur: 'ko', i: { figur: 'tr', anker: 'top' } }], trin: [{ tekst: 'x' }] }],
  };
  const r = normalizeStory(raw, reg);
  assert.deepEqual(r.errors, []);
  const env = makeEnv();
  const api = mount(env, { story: r.story, ...pickData(reg, r.used) });
  const rec = api.S.recs[0];
  rec.el.rect = { top: 0, height: 3000, bottom: 3000 };
  api.frame(0);
  const tr = rec.refs['s0-roeg:root'].getAttribute('transform');
  assert.ok(tr.startsWith(rec.refs['s0-tr:root'].getAttribute('transform')));
  assert.ok(tr.includes('translate(33,-82)'));
  assert.ok(rec.refs['s0-world'].children.includes(rec.refs['s0-ko:root']));
  api.stop();
  const bad = normalizeStory({ titel: 'T', scener: [{ id: 'a', figurer: [{ id: 'tr', figur: 'traktor' }, { id: 'r', element: 'molekyle', i: { figur: 'tr', anker: 'udstodning' } }], trin: [{ tekst: 'x' }] }] }, reg);
  assert.match(bad.errors.join(), /har ikke ankeret "udstodning".*Mente du "udstoedning"/);
});

test('alkaner, søjler der toner ind og --navn=værdi', async () => {
  const el = await import('../engine/elements.js');
  for (const n of [2, 8, 12]) {
    const f = `C${n}H${2 * n + 2}`;
    assert.ok(el.MOLECULES.includes(f));
    assert.equal(el.bondsOf(f).length, 3 * n + 1);
  }
  const { ELEMENTS } = el;
  const p = { ...ELEMENTS.soejler.params, data: [{ etiket: 'a', vaerdi: 5 }], vis: 0 };
  const refs = {};
  toDom(ELEMENTS.soejler.render(p, reg.skins.papirklip, 'e:'), makeEnv().doc, refs);
  ELEMENTS.soejler.update(refs, p, 0, { pre: 'e:', vars: {}, skin: reg.skins.papirklip, cache: {} });
  assert.equal(refs['e:g'].getAttribute('opacity'), '0');
  const { parseArgs } = await import('../tools/lib/cli.js');
  assert.deepEqual(parseArgs(['a', '--skin=nattemark', '--x=1=2']).flags, { skin: 'nattemark', x: '1=2' });
});
