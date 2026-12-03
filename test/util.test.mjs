import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, lerp, ease, isObj, r2, esc, rng, fmt, levenshtein, suggest, hint, interp, noise2 } from '../engine/util.js';

test('clamp, lerp, ease, r2', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(2), 1);
  assert.equal(clamp(0.3), 0.3);
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(lerp(0, 10, 0.5), 5);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(0.25), 4 * 0.25 ** 3);
  assert.ok(ease(0.75) > 0.75);
  assert.equal(r2(1.23456), 1.23);
});

test('isObj og esc', () => {
  assert.ok(isObj({}));
  assert.ok(!isObj([]));
  assert.ok(!isObj(null));
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

test('rng er deterministisk', () => {
  const a = rng(1);
  const b = rng(1);
  assert.equal(a(), b());
  const v = a();
  assert.ok(v >= 0 && v < 1);
});

test('fmt bruger dansk talformat', () => {
  assert.equal(fmt(12345.67, 1), '12.345,7');
  assert.equal(fmt(-1000), '-1.000');
  assert.equal(fmt(5), '5');
});

test('levenshtein, suggest og hint', () => {
  assert.equal(levenshtein('kat', 'kat'), 0);
  assert.equal(levenshtein('koo', 'ko'), 1);
  assert.equal(levenshtein('', 'abc'), 3);
  assert.equal(suggest('koo', ['ko', 'gris']), 'ko');
  assert.equal(suggest('xyzxyzxyz', ['ko']), '');
  assert.equal(hint('koo', ['ko']), ' Mente du "ko"?');
  assert.equal(hint('qqqqqqqq', ['ko']), '');
});

test('interp håndterer tal, lister, objekter og skift', () => {
  assert.equal(interp(undefined, 3, 0.5), 3);
  assert.equal(interp(3, undefined, 0.5), 3);
  assert.equal(interp(0, 10, 0.5), 5);
  assert.deepEqual(interp([0, 10], [10, 20], 0.5), [5, 15]);
  assert.deepEqual(interp({ a: 0, b: 'x' }, { a: 10, c: 1 }, 0.5), { a: 5, b: 'x', c: 1 });
  assert.equal(interp('a', 'b', 0.4), 'a');
  assert.equal(interp('a', 'b', 0.6), 'b');
  assert.deepEqual(interp([1], [1, 2], 0.7), [1, 2]);
});

test('noise2 er glat og deterministisk', () => {
  const n = noise2(4, 4);
  const m = noise2(4, 4);
  assert.equal(n(3, 7), m(3, 7));
  assert.ok(n(-5, -9) >= 0 && n(-5, -9) <= 1);
  assert.ok(Math.abs(n(10, 10) - n(10.1, 10)) < 0.1);
});
