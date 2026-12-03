// Fase 4: cirkel, tidslinje, sammenlign, tabel og flere serier i soejler og kurve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, arcPath } from '../engine/elements.js';
import { normalizeStory } from '../engine/story.js';
import { toDom } from '../engine/vnode.js';
import { makeEnv } from './fakedom.mjs';
import { skin, reg } from './helpers.mjs';

function mk(name, extra = {}) {
  const def = ELEMENTS[name];
  const p = { ...def.params, ...extra };
  const refs = {};
  const node = toDom(def.render(p, skin, 'e:'), makeEnv().doc, refs);
  const ctx = { vars: { n: 3 }, skin, pre: 'e:', cache: {} };
  const up = (q = {}, t = 1) => def.update(refs, { ...p, ...q }, t, ctx);
  return { refs, node, up };
}
const A = (el, k) => {
  const v = el.getAttribute(k);
  return typeof v === 'string' && v !== '' && !isNaN(v) ? Number(v) : v;
};

test('arcPath: sektor, ring og hel cirkel', () => {
  assert.match(arcPath(100, 0, 0, 90), /^M0,0 L0,-100 A100,100 0 0 1 100,0 Z$/);
  assert.match(arcPath(100, 0, 0, 270), / 0 1 1 /);
  assert.match(arcPath(100, 50, 0, 90), /^M0,-100 A100,100 0 0 1 100,0 L50,0 A50,50 0 0 0 0,-50 Z$/);
  assert.equal(arcPath(100, 0, 0, 360).split('Z').length, 3);
});

test('cirkel: andele, donut, værdier og fremtegning', () => {
  const c = mk('cirkel', { data: [{ etiket: 'Sol {n}', vaerdi: 50 }, { vaerdi: 50, farve: 'data2' }, { etiket: 'nul', vaerdi: 0 }] });
  c.up();
  assert.equal(c.refs['e:t0'].textContent, 'Sol 3 50 %');
  assert.equal(c.refs['e:t1'].textContent, '50 %');
  assert.equal(A(c.refs['e:t1'], 'opacity'), 1);
  assert.equal(A(c.refs['e:s2'], 'd'), 'M0,0');
  c.up({ vis: 0.25 });
  assert.equal(A(c.refs['e:t0'], 'opacity'), 0);
  assert.equal(A(c.refs['e:s1'], 'd'), 'M0,0');
  const d = mk('cirkel', { data: [{ etiket: 'A', vaerdi: 3 }], hul: 0.5, enhed: 'kg', etiketter: true });
  d.up();
  assert.equal(d.refs['e:t0'].textContent, 'A 3 kg');
  assert.equal(A(d.refs['e:t0'], 'x'), 0);
  const e = mk('cirkel', { data: [{ vaerdi: 0 }], enhed: '', etiketter: false });
  e.up();
  assert.equal(e.refs['e:t0'], undefined);
  const f = mk('cirkel', { data: [{ vaerdi: 2 }], enhed: '' });
  f.up();
  assert.equal(f.refs['e:t0'].textContent, '2');
  assert.deepEqual(ELEMENTS.cirkel.tjek({ data: [{ vaerdi: 1 }] }), []);
  assert.match(ELEMENTS.cirkel.tjek({ data: [{ v: 1 }] })[0], /cirkel.data skal være/);
  assert.match(ELEMENTS.cirkel.tjek({ data: 'x' })[0], /cirkel.data/);
  assert.match(ELEMENTS.cirkel.tjek({ data: [null] })[0], /cirkel.data/);
});

test('tidslinje: akse, begivenheder, fra/til og markør', () => {
  const ev = [{ aar: 1900, tekst: 'A' }, { aar: 2000 }, { aar: 1950, tekst: 'C' }];
  const t = mk('tidslinje', { begivenheder: ev, w: 1000, markoer: 1975.4 });
  t.up({ vis: 0.5 });
  assert.equal(A(t.refs['e:a'], 'stroke-dashoffset'), 0.5);
  assert.match(A(t.refs['e:e0'], 'transform'), /translate\(-500,0\) scale\(1\)/);
  assert.match(A(t.refs['e:e1'], 'transform'), /scale\(0\)/);
  assert.match(A(t.refs['e:m'], 'transform'), /translate\(254,0\)/);
  assert.equal(t.refs['e:mt'].textContent, '1975');
  const u = mk('tidslinje', { begivenheder: [{ aar: 5 }], fra: 0, til: 10, w: 100 });
  u.up();
  assert.match(A(u.refs['e:e0'], 'transform'), /translate\(0,0\)/);
  assert.equal(u.refs['e:m'], undefined);
  const same = mk('tidslinje', { begivenheder: [{ aar: 5 }, { aar: 5 }] });
  same.up();
  assert.deepEqual(ELEMENTS.tidslinje.tjek({ begivenheder: ev }), []);
  assert.match(ELEMENTS.tidslinje.tjek({ begivenheder: [{ aar: 'x' }] })[0], /begivenheder/);
  assert.match(ELEMENTS.tidslinje.tjek({ begivenheder: 3 })[0], /begivenheder/);
});

test('sammenlign: to sider, fremhævning og skabeloner', () => {
  const s = mk('sammenlign', { venstre: ['A {n}', 'B'], hoejre: ['C', 4], fremhaev: [1] });
  s.up({ vis: 0.5 });
  assert.equal(s.refs['e:L0'].textContent, 'A 3');
  assert.equal(s.refs['e:R1'].textContent, '4');
  assert.equal(A(s.refs['e:L'], 'opacity'), 1);
  assert.equal(A(s.refs['e:R'], 'opacity'), 0);
  assert.equal(s.node.all((n) => n.tagName === 'RECT' && A(n, 'opacity') === 0.45).length, 2);
  assert.deepEqual(ELEMENTS.sammenlign.tjek(ELEMENTS.sammenlign.params), []);
  assert.match(ELEMENTS.sammenlign.tjek({ titler: ['a'], venstre: [], hoejre: [] })[0], /titler/);
  assert.match(ELEMENTS.sammenlign.tjek({ titler: 'a' })[0], /titler/);
  assert.match(ELEMENTS.sammenlign.tjek({ titler: ['a', 'b'], venstre: 1, hoejre: [] })[0], /titler/);
  assert.match(ELEMENTS.sammenlign.tjek({ titler: ['a', 'b'], venstre: [], hoejre: 1 })[0], /titler/);
});

test('tabel: rækker én efter én, tal og skabeloner', () => {
  const t = mk('tabel', { kolonner: ['a {n}', 'b'], raekker: [['x', 1.234], ['{n * 2}', 'y']], fremhaev: [1], decimaler: 1 });
  t.up({ vis: 0.5 });
  assert.equal(t.refs['e:h0'].textContent, 'a 3');
  assert.equal(t.refs['e:c0_1'].textContent, '1,2');
  assert.equal(t.refs['e:c1_0'].textContent, '6');
  assert.equal(A(t.refs['e:r0'], 'opacity'), 1);
  assert.equal(A(t.refs['e:r1'], 'opacity'), 0);
  mk('tabel', { kolonner: [], raekker: [] }).up();
  assert.deepEqual(ELEMENTS.tabel.tjek({ kolonner: [], raekker: [[1]] }), []);
  assert.match(ELEMENTS.tabel.tjek({ kolonner: [], raekker: [1] })[0], /raekker/);
  assert.match(ELEMENTS.tabel.tjek({ kolonner: 'x', raekker: [] })[0], /raekker/);
  assert.match(ELEMENTS.tabel.tjek({ kolonner: ['a', 'b'], raekker: [['x', 'y'], ['Hvad sker der', ' når', 'z']] })[0], /række 2 har 3 celler, men der er 2 kolonner.*anførselstegn/);
  assert.deepEqual(ELEMENTS.tabel.tjek({ kolonner: ['a', 'b'], raekker: [['x']] }), []);
  assert.match(ELEMENTS.tabel.tjek({ kolonner: [], raekker: 1 })[0], /raekker/);
});

test('soejler: serier stablet og side om side med forklaring', () => {
  const serier = [{ navn: 'A', farve: 'data1' }, { navn: 'B' }];
  const data = [{ etiket: 'x', vaerdier: [10, 20] }, { etiket: 'y', vaerdier: [5, 5] }];
  const st = mk('soejler', { serier, data, stablet: true, max: 30, h: 300, enhed: 't' });
  st.up();
  assert.equal(A(st.refs['e:b0_0'], 'y'), -100);
  assert.equal(A(st.refs['e:b0_1'], 'y'), -300);
  assert.equal(st.refs['e:v0'].textContent, '30 t');
  assert.equal(A(st.refs['e:v0'], 'y'), -314);
  const gr = mk('soejler', { serier, data, max: 30, h: 300 });
  gr.up();
  assert.equal(A(gr.refs['e:b0_1'], 'y'), -200);
  assert.equal(gr.refs['e:v0'].textContent, '');
  assert.equal(A(gr.refs['e:v0'], 'y'), -214);
  assert.notEqual(A(gr.refs['e:b0_0'], 'x'), A(gr.refs['e:b0_1'], 'x'));
  assert.ok(gr.node.all((n) => n.tagName === 'TEXT' && n.children.some((c) => c.textContent === 'B')).length);
  assert.deepEqual(ELEMENTS.soejler.tjek({ serier: [], data: [] }), []);
  assert.deepEqual(ELEMENTS.soejler.tjek({ serier, data }), []);
  assert.match(ELEMENTS.soejler.tjek({ serier, data: [{ vaerdier: [1] }] })[0], /2 tal i hver søjle/);
  assert.match(ELEMENTS.soejler.tjek({ serier, data: [{ vaerdi: 1 }] })[0], /serier/);
  mk('soejler', { serier: [{ farve: 'data3' }], data: [{ vaerdier: [1] }] }).up();
  const legacy = mk('soejler', { data: [{ etiket: 'x', vaerdi: 50 }], enhed: '' });
  legacy.up();
  assert.equal(legacy.refs['e:v0'].textContent, '50');
});

test('kurve: serier, akser og markør', () => {
  const k = mk('kurve', { serier: [{ navn: 'A', vaerdier: [0, 100] }, { navn: 'B', vaerdier: [50, 50], farve: 'data2' }], w: 100, h: 100, xakse: 'tid', yakse: 'kg', markoer: 0.5, enhed: 'kg' });
  k.up();
  assert.equal(A(k.refs['e:p1'], 'd'), 'M0,-50 L100,-50');
  assert.equal(A(k.refs['e:m'], 'transform'), 'translate(50,-50)');
  assert.equal(k.refs['e:mt'].textContent, '50 kg');
  assert.equal(k.node.all((n) => n.tagName === 'TEXT' && /rotate/.test(n.getAttribute('transform') || '')).length, 1);
  k.up({ markoer: 9 });
  assert.equal(A(k.refs['e:m'], 'transform'), 'translate(100,-100)');
  const one = mk('kurve', { vaerdier: [40], markoer: 0 });
  one.up();
  assert.equal(one.refs['e:mt'].textContent, '40');
  const none = mk('kurve', { vaerdier: [], markoer: 0 });
  none.up();
  assert.equal(none.refs['e:mt'].textContent, '0');
  const plain = mk('kurve', { vaerdier: [1, 2] });
  plain.up();
  assert.equal(plain.refs['e:m'], undefined);
  assert.deepEqual(ELEMENTS.kurve.tjek({ serier: [] }), []);
  assert.match(ELEMENTS.kurve.tjek({ serier: [{ navn: 'x' }] })[0], /kurve.serier/);
});

test('de nye diagrammer i en historie: udtryk og validering', () => {
  const r = normalizeStory(
    {
      titel: 'T',
      variabler: { a: 30 },
      scener: [
        {
          figurer: [
            { id: 'p', figur: 'person' },
            { id: 'c', element: 'cirkel', data: [{ etiket: 'A', vaerdi: '=a' }, { etiket: 'B', vaerdi: '=100 - a', farve: 'data2' }] },
            { id: 't', element: 'tidslinje', begivenheder: [{ aar: 1, tekst: 'x' }, { aar: 2 }], markoer: '=a / 20' },
            { id: 's', element: 'sammenlign', venstre: ['{a} kg'], hoejre: ['x'], farver: ['data1', 'data4'] },
            { id: 'tb', element: 'tabel', kolonner: ['a'], raekker: [['{fmt(a)}']] },
          ],
          trin: [{ tekst: 'a', c: { vis: 1 } }],
        },
      ],
    },
    reg
  );
  assert.deepEqual(r.errors, []);
  const bad = normalizeStory(
    {
      titel: 'T',
      scener: [
        {
          figurer: [
            { id: 'c', element: 'cirkel', data: [{ vaerdi: 1, farve: 'lilla' }] },
            { id: 's', element: 'sammenlign', venstre: ['{zz}'], hoejre: [] },
            { id: 'k', element: 'soejler', serier: [{ navn: 'a' }], data: [{ vaerdi: 1 }] },
          ],
          trin: [{ tekst: 'a' }],
        },
      ],
    },
    reg
  );
  const e = bad.errors.join('\n');
  for (const re of [/skindet har ikke farven "lilla"/, /ukendt variabel "zz"/, /soejler med 1 serier/]) assert.match(e, re);
});

test('zone: ramme, fane, størrelse og ankre', () => {
  const z = mk('zone', { titel: 'VNet {n}', w: 400, h: 200 });
  z.up();
  assert.equal(z.refs['e:tt'].textContent, 'VNet 3');
  assert.equal(A(z.refs['e:k'], 'x'), -200);
  assert.equal(A(z.refs['e:f'], 'height'), 200);
  assert.equal(z.refs['e:k'].getAttribute('stroke-dasharray'), '16 11');
  assert.match(z.refs['e:t'].getAttribute('transform'), /translate\(-178,-100\)/);
  z.up({ w: 300, vis: 0.5 });
  assert.equal(A(z.refs['e:k'], 'width'), 300);
  assert.equal(A(z.refs['e:g'], 'opacity'), 0.5);
  // Uden titel og uden stiplet streg.
  const u = mk('zone', { stiplet: false });
  u.up();
  assert.equal(u.refs['e:t'], undefined);
  assert.equal(u.refs['e:k'].getAttribute('stroke-dasharray'), null);
  assert.deepEqual(ELEMENTS.zone.ankre({ w: 400, h: 200 }), { top: [0, -100], bund: [0, 100], venstre: [-200, 0], hoejre: [200, 0] });
});

test('kode: linjer skrives frem, kommentarer og fremhævning', () => {
  const k = mk('kode', { titel: 'app.yaml', linjer: ['# config', 'navn: {n}', 'port: 80'], fremhaev: [1] });
  k.up();
  assert.equal(k.refs['e:ti'].textContent, 'app.yaml');
  assert.equal(k.refs['e:l1'].textContent, 'navn: 3');
  assert.equal(A(k.refs['e:hl1'], 'opacity'), 0.22);
  assert.equal(A(k.refs['e:hl0'], 'opacity'), 0);
  assert.notEqual(k.refs['e:l0'].getAttribute('fill'), k.refs['e:l2'].getAttribute('fill'));
  // Halvvejs: første linje færdig, anden halvt skrevet, tredje tom.
  k.up({ vis: 0.5 });
  assert.equal(k.refs['e:l0'].textContent, '# config');
  assert.equal(k.refs['e:l1'].textContent, 'nav');
  assert.equal(k.refs['e:l2'].textContent, '');
  k.up({ fremhaev: [2] });
  assert.equal(A(k.refs['e:hl2'], 'opacity'), 0.22);
  assert.equal(A(k.refs['e:hl1'], 'opacity'), 0);
  // Indrykning bevares med hårde mellemrum.
  const ind = mk('kode', { linjer: ['  name: x'] });
  ind.up();
  assert.equal(ind.refs['e:l0'].textContent, '  name: x');
  // Uden titel og uden linjer.
  mk('kode').up();
  const a = ELEMENTS.kode.ankre({ ...ELEMENTS.kode.params, linjer: ['a', 'b'] });
  assert.deepEqual([a.venstre, a.hoejre], [[-310, 0], [310, 0]]);
  assert.equal(a.bund[1], -a.top[1]);
  assert.deepEqual(ELEMENTS.kode.tjek({ linjer: [], fremhaev: [] }), []);
  assert.match(ELEMENTS.kode.tjek({ linjer: 'x', fremhaev: [] })[0], /linjer: \[\.\.\.\]/);
  assert.match(ELEMENTS.kode.tjek({ linjer: [], fremhaev: 2 })[0], /fremhaev/);
});
