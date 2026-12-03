import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, evaluate, resolve, template, computeVars, EXPR_FUNCS } from '../engine/expr.js';

test('regneregler og præcedens', () => {
  assert.equal(evaluate('1 + 2 * 3', {}), 7);
  assert.equal(evaluate('(1 + 2) * 3', {}), 9);
  assert.equal(evaluate('10 / 4 - 1', {}), 1.5);
  assert.equal(evaluate('7 % 3', {}), 1);
  assert.equal(evaluate('5 / 0', {}), 0);
  assert.equal(evaluate('-a + .5', { a: 2 }), -1.5);
  assert.equal(evaluate('!0', {}), true);
});

test('sammenligning, logik og ternær', () => {
  const v = { a: 3, s: 'dyse' };
  assert.equal(evaluate('a > 2 && a < 4', v), true);
  assert.equal(evaluate('a >= 3 || 0', v), true);
  assert.equal(evaluate('a <= 2', v), false);
  assert.equal(evaluate("s == 'dyse'", v), true);
  assert.equal(evaluate('s != "dyse"', v), false);
  assert.equal(evaluate("a > 5 ? 'stor' : a > 2 ? 'mellem' : 'lille'", v), 'mellem');
  assert.equal(evaluate('true', {}), true);
  assert.equal(evaluate('false', {}), false);
  assert.equal(evaluate('ukendt + 1', {}), 1);
});

test('funktioner', () => {
  assert.equal(evaluate('min(3, 1, 2)', {}), 1);
  assert.equal(evaluate('max(3, 1)', {}), 3);
  assert.equal(evaluate('round(1.256, 2)', {}), 1.26);
  assert.equal(evaluate('round(1.6)', {}), 2);
  assert.equal(evaluate('clamp(5, 0, 1)', {}), 1);
  assert.equal(evaluate('abs(-2) + floor(1.7) + ceil(1.2)', {}), 5);
  assert.equal(evaluate('fmt(1234.5, 1)', {}), '1.234,5');
  assert.equal(evaluate('fmt(2)', {}), '2');
  assert.ok(EXPR_FUNCS.includes('fmt'));
});

test('compile finder variabelnavne', () => {
  assert.deepEqual(compile('ha * dosis + max(ha, 2)').ids.sort(), ['dosis', 'ha']);
  assert.deepEqual(compile('æble + ø_2').ids.sort(), ['æble', 'ø_2']);
});

test('fejl giver danske beskeder', () => {
  assert.throws(() => compile('1 +'), /slutter for tidligt/);
  assert.throws(() => compile('1 $ 2'), /Ukendt tegn/);
  assert.throws(() => compile('"abc'), /uden afslutning/);
  assert.throws(() => compile('foo(1)'), /Ukendt funktion/);
  assert.throws(() => compile('(1'), /Forventede "\)"/);
  assert.throws(() => compile('1 2'), /Uventet "2"/);
  assert.throws(() => compile(')'), /Uventet "\)"/);
  assert.throws(() => compile('1.2.3'), /Uventet/);
  assert.throws(() => compile('.'), /Ugyldigt tal/);
  assert.throws(() => compile('a ? 1'), /Forventede ":"/);
});

test('resolve gennemløber værdier', () => {
  const v = { a: 2 };
  assert.equal(resolve('=a*2', v), 4);
  assert.equal(resolve('tekst', v), 'tekst');
  assert.deepEqual(resolve(['=a', 1], v), [2, 1]);
  assert.deepEqual(resolve({ x: '=a+1', y: { z: '=a' } }, v), { x: 3, y: { z: 2 } });
  assert.equal(resolve(5, v), 5);
  assert.equal(resolve(null, v), null);
});

test('template og computeVars', () => {
  assert.equal(template('Du sparer {sparet} liter ({andel} %)', { sparet: 1234, andel: 12.34 }), 'Du sparer 1.234 liter (12,3 %)');
  assert.equal(template("Spor: {s}", { s: 'dyse' }), 'Spor: dyse');
  const v = computeVars({ ha: 10 }, { liter: 'ha * 2', dobbelt: 'liter * 2' });
  assert.deepEqual(v, { ha: 10, liter: 20, dobbelt: 40 });
});
