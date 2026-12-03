import test from 'node:test';
import assert from 'node:assert/strict';
import { h, toStr, toDom, hel, setA, setT, SVGNS } from '../engine/vnode.js';
import { color, paint, shadow, skinDefs, skinVars, filterId, SIDE_KEYS } from '../engine/skin.js';
import { renderFace, EXPRESSIONS } from '../engine/face.js';
import { renderFigure, renderShape, joints, hasFace, colorKeys, bounds, shapeKind } from '../engine/figure.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin, night, stroked } from './helpers.mjs';

test('h filtrerer tomme børn og toStr escaper', () => {
  const n = h('g', { a: 1, ref: 'x', b: undefined }, null, false, '', ['<t>', [h('rect', null)]], 5);
  assert.equal(n.kids.length, 3);
  assert.equal(toStr(n), '<g a="1">&lt;t&gt;<rect></rect>5</g>');
});

test('toDom bygger noder og samler refs', () => {
  const { doc } = makeEnv();
  const refs = {};
  const el = toDom(h('g', { ref: 'r', x: 1, y: undefined }, h('text', null, 'hej'), 7), doc, refs);
  assert.equal(refs.r, el);
  assert.equal(el.ns, SVGNS);
  assert.equal(el.getAttribute('x'), '1');
  assert.equal(el.getAttribute('y'), null);
  assert.equal(el.textContent, 'hej7');
  assert.ok(toDom('a', doc));
});

test('hel bygger HTML med lyttere, tekst og html', () => {
  const { doc } = makeEnv();
  let clicked = 0;
  const el = hel(doc, 'button', { onclick: () => clicked++, text: 'Klik', hidden: true, disabled: false, x: null, y: undefined, 'aria-pressed': 'true' }, ['tekst', null, hel(doc, 'span')]);
  el.dispatch('click');
  assert.equal(clicked, 1);
  assert.equal(el.getAttribute('hidden'), '');
  assert.equal(el.getAttribute('disabled'), null);
  assert.equal(el.children.length, 2);
  const d = hel(doc, 'div', { html: '<b>x</b>' });
  assert.equal(d.innerHTML, '<b>x</b>');
  assert.ok(hel(doc, 'div'));
  assert.equal(hel(doc, 'div', {}, hel(doc, 'i')).children.length, 1);
});

test('setA og setT skriver kun ved ændring', () => {
  const { doc } = makeEnv();
  const el = doc.createElement('div');
  let n = 0;
  const orig = el.setAttribute.bind(el);
  el.setAttribute = (k, v) => {
    n++;
    orig(k, v);
  };
  setA(el, 'x', 1);
  setA(el, 'x', 1);
  setA(el, 'x', 2);
  assert.equal(n, 2);
  setT(el, 'a');
  setT(el, 'a');
  assert.equal(el.textContent, 'a');
});

test('skind: farver, maling, defs og variabler', () => {
  assert.equal(color(skin, 'none'), 'none');
  assert.equal(color(skin, 'ko'), skin.farver.ko);
  assert.throws(() => color(skin, 'findes-ikke'), /mangler farven/);
  assert.deepEqual(paint(skin, 'ko'), { fill: skin.farver.ko });
  assert.deepEqual(shadow(skin), { filter: `url(#${filterId(skin)})` });
  assert.deepEqual(shadow(night), {});
  assert.deepEqual(paint(skin, 'ko', true), { fill: skin.farver.ko });
  assert.equal(paint(stroked, 'ko')['stroke-width'], 2);
  assert.ok(toStr(skinDefs(skin)).includes('feDropShadow'));
  const v = skinVars(skin);
  assert.equal(Object.keys(v).length, SIDE_KEYS.length + 2);
  assert.equal(v['--bg'], skin.side.bg);
});

test('ansigter: alle udtryk, med og uden mund/bryn', () => {
  const s = toStr(renderFace({ ansigt: [1, 2] }, skin, 'p:'));
  assert.equal(EXPRESSIONS.length, 8);
  for (const ex of EXPRESSIONS) assert.ok(s.includes(`display`) || ex === 'glad');
  const n = renderFace({ ansigt: [0, 0, 2], oejne: 7, mund: false, bryn: false, farve: 'hvid' }, skin, '');
  assert.ok(toStr(n).includes('scale(2)'));
  assert.equal(n.kids.length, EXPRESSIONS.length);
  for (const k of n.kids) assert.equal(k.kids.length, 1);
});

test('figurer: former, led, ansigt og hjælpere', () => {
  const shapes = [
    { rect: [0, 0, 10, 10] },
    { rect: [0, 0, 10, 10, 3], c: 'ko', rot: [10, 0, 0], o: 0.5 },
    { circle: [0, 0, 5], c: 'ko' },
    { ellipse: [0, 0, 5, 3], c: 'ko' },
    { path: 'M0,0 L10,10', c: 'ko' },
    { poly: [0, 0, 10, 0, 5, 5], c: 'ko' },
    { line: [0, 0, 10, 10], c: 'ko', w: 3 },
    { line: [0, 0, 10, 10] },
    { text: [0, 0, 12], t: 'CO2', c: 'ko' },
  ];
  for (const s of shapes) assert.ok(toStr(renderShape(s, skin)).length > 10);
  assert.equal(shapeKind({ circle: [] }), 'circle');
  const fig = {
    navn: 't',
    dele: [
      { id: 'a', o: [1, 2], indhold: [{ id: 'b', o: [0, 0] }, { ansigt: [0, 0] }, ...shapes] },
      { rect: [-5, -50, 1, 1], c: 'none' },
    ],
  };
  assert.deepEqual(joints(fig).map((j) => j.id), ['a', 'b']);
  assert.ok(hasFace(fig));
  assert.ok(!hasFace({ dele: [{ id: 'x', o: [0, 0] }, { rect: [0, 0, 1, 1] }] }));
  assert.deepEqual(colorKeys(fig).sort(), ['blaek', 'ko']);
  const b = bounds(fig);
  assert.equal(b[1], -50);
  assert.ok(toStr(renderFigure(reg.figures.landmand, skin, 'x:')).includes('x:j:armR2') === false);
  const refs = {};
  toDom(renderFigure(reg.figures.landmand, skin, 'x:'), makeEnv().doc, refs);
  assert.ok(refs['x:j:armR2']);
  assert.ok(refs['x:face:sur']);
  assert.ok(toStr(renderFigure(reg.figures.traktor, skin)).includes('data-figur="traktor"'));
});
