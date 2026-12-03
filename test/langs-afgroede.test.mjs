import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, weedSet } from '../engine/elements.js';
import { mergeProps, followPath } from '../engine/timeline.js';
import { normalizeStory } from '../engine/story.js';
import { toDom } from '../engine/vnode.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin } from './helpers.mjs';

function mk(name, extra = {}) {
  const def = ELEMENTS[name];
  const p = { ...def.params, ...extra };
  const refs = {};
  toDom(def.render(p, skin, 'e:'), makeEnv().doc, refs);
  def.update(refs, p, 1, { vars: {}, skin, pre: 'e:', cache: {} });
  return refs;
}

test('prikker: runde prikker (form: prik) og kortnåle', () => {
  const prik = mk('prikker', { punkter: [[0, 0], [10, 10]], form: 'prik' });
  const naal = mk('prikker', { punkter: [[0, 0]], form: 'naal' });
  assert.equal(prik['e:p0'].children[0].tagName.toLowerCase(), 'circle');
  assert.equal(naal['e:p0'].children[0].tagName.toLowerCase(), 'path');
});

test('afgrøde: ukrudt fra liste eller tilfældigt med frø', () => {
  assert.deepEqual([...weedSet({ ukrudtliste: [1, 3] })], [1, 3]);
  assert.equal(weedSet({ ukrudtliste: null, froe: 3, antal: 40, ukrudt: 0 }).size, 0);
  assert.equal(weedSet({ ukrudtliste: null, froe: 3, antal: 40, ukrudt: 1 }).size, 40);
  const a = [...weedSet({ ukrudtliste: null, froe: 5, antal: 40, ukrudt: 0.3 })];
  assert.deepEqual(a, [...weedSet({ ukrudtliste: null, froe: 5, antal: 40, ukrudt: 0.3 })]);
  assert.ok(a.length > 0 && a.length < 40);
  mk('afgroede', { antal: 12, ukrudt: 0.5, sproejtet: 0.6, ring: 1 });
  mk('afgroede', { antal: 12, ukrudt: 0.5, sproejtet: 1, praecis: true });
});

test('mergeProps fletter objekter og erstatter alt andet', () => {
  const a = { x: 1, langs: { punkter: [[0, 0], [1, 0]], t: 0 }, farve: 'a' };
  assert.deepEqual(mergeProps(a, { langs: { t: 1 }, x: 5 }), { x: 5, langs: { punkter: [[0, 0], [1, 0]], t: 1 }, farve: 'a' });
  assert.deepEqual(mergeProps(a, { farve: { z: 1 } }).farve, { z: 1 });
  assert.equal(mergeProps(a, { langs: null }).langs, null);
});

test('followPath flytter og drejer langs ruten', () => {
  const s0 = { x: 10, y: 20, rot: 0, langs: null };
  followPath(s0);
  assert.deepEqual([s0.x, s0.y], [10, 20]);
  const s1 = { x: 10, y: 20, rot: 0, langs: { punkter: [[0, 0], [100, 0], [100, 100]] } };
  followPath(s1);
  assert.deepEqual([s1.x, s1.y, s1.rot], [110, 120, 0]);
  const s2 = { x: 0, y: 0, rot: 7, langs: { punkter: [[0, 0], [100, 0], [100, 100]], t: 0.75, drej: true } };
  followPath(s2);
  assert.deepEqual([s2.x, s2.y, s2.rot], [100, 50, 90]);
  const s3 = { x: 0, y: 0, rot: 7, langs: { punkter: [[5, 5], [5, 5]], t: 1, drej: true } };
  followPath(s3);
  assert.deepEqual([s3.x, s3.y, s3.rot], [5, 5, 7]);
});

test('historie: langs valideres og reserverede id afvises', () => {
  const scene = (figurer) => ({ titel: 't', scener: [{ id: 's', figurer, trin: [{ tekst: 'x' }] }] });
  const ok = normalizeStory(scene([{ id: 'b', element: 'tekst', tekst: 'hej', langs: { punkter: [[0, 0], [1, 1]], t: '=0' } }]), reg);
  assert.deepEqual(ok.errors, []);
  for (const bad of [5, { punkter: [[0, 0]] }, { punkter: [[0, 0], [1]] }, { punkter: [[0, 0], [1, 1]], t: true }, { punkter: 'x' }]) {
    const r = normalizeStory(scene([{ id: 'b', element: 'tekst', tekst: 'hej', langs: bad }]), reg);
    assert.match(r.errors.join(), /"langs" skal være/);
  }
  const r = normalizeStory(scene([{ id: 'kamera', element: 'tekst', tekst: 'hej' }]), reg);
  assert.match(r.errors.join(), /reserveret ord/);
});
