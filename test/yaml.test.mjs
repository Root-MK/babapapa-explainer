import test from 'node:test';
import assert from 'node:assert/strict';
import { parseYaml, scalar, YamlError } from '../tools/lib/yaml.js';

test('skalarer', () => {
  assert.equal(scalar(''), null);
  assert.equal(scalar('~'), null);
  assert.equal(scalar('null'), null);
  assert.equal(scalar('true'), true);
  assert.equal(scalar('false'), false);
  assert.equal(scalar('-1.5'), -1.5);
  assert.equal(scalar('.5'), 0.5);
  assert.equal(scalar('"a\\nb"'), 'a\nb');
  assert.equal(scalar("'it''s'"), "it's");
  assert.equal(scalar('Hej: med dig'), 'Hej: med dig');
  assert.throws(() => scalar('"abc', 3), /Linje 3/);
  assert.throws(() => scalar("'abc", 4), /apostroffer/);
  assert.throws(() => scalar('"', 1), /mangler afslutning/);
});

test('mapper, lister og indlejring', () => {
  const doc = parseYaml(`
# kommentar
titel: Hej # efter
tal: 3
tom:
liste:
  - a
  - 2
  -
liste2:
- x
- y
scener:
  - id: s1
    trin:
      - tekst: "Hej: du"
        bo: {positur: vink, x: 3}
      - kamera: {y: -10, zoom: 0.5}
  - id: s2
`);
  assert.deepEqual(doc, {
    titel: 'Hej',
    tal: 3,
    tom: null,
    liste: ['a', 2, null],
    liste2: ['x', 'y'],
    scener: [
      { id: 's1', trin: [{ tekst: 'Hej: du', bo: { positur: 'vink', x: 3 } }, { kamera: { y: -10, zoom: 0.5 } }] },
      { id: 's2' },
    ],
  });
});

test('flow-værdier', () => {
  assert.deepEqual(parseYaml('a: [1, "b, c", [2, 3], {x: 1}]\nb: {}\nc: []\nd: { "k": [ ] , n: null }'), {
    a: [1, 'b, c', [2, 3], { x: 1 }],
    b: {},
    c: [],
    d: { k: [], n: null },
  });
  assert.deepEqual(parseYaml('- [1, 2]\n- {a: 1}'), [[1, 2], { a: 1 }]);
  assert.deepEqual(parseYaml(`a: ['x''y', "q\\"r"]`), { a: ["x'y", 'q"r'] });
});

test('flow-fejl', () => {
  assert.throws(() => parseYaml('a: [1, 2'), /Mangler "\]"/);
  assert.throws(() => parseYaml('a: {x: 1'), /Mangler "\}"/);
  assert.throws(() => parseYaml('a: {x 1}'), /Mangler ":"/);
  assert.throws(() => parseYaml('a: {: 1}'), /Ugyldig nøgle/);
  assert.throws(() => parseYaml('a: [1] x'), /Uventet tekst/);
});

test('blok-tekst med | og >', () => {
  const doc = parseYaml(`a: |
  linje 1
  linje 2

  linje 4
b: >
  ord et
  ord to

  nyt afsnit
c: slut
d: |

e: x`);
  assert.equal(doc.a, 'linje 1\nlinje 2\n\nlinje 4');
  assert.equal(doc.b, 'ord et ord to\nnyt afsnit');
  assert.equal(doc.c, 'slut');
  assert.equal(doc.d, '');
  assert.equal(doc.e, 'x');
});

test('citerede nøgler og tom fil', () => {
  assert.deepEqual(parseYaml('"a b": 1\n\'c\': 2'), { 'a b': 1, c: 2 });
  assert.equal(parseYaml('\n# kun kommentar\n'), null);
  assert.deepEqual(parseYaml('a: "#ikke kommentar"'), { a: '#ikke kommentar' });
});

test('fejl i struktur', () => {
  assert.throws(() => parseYaml('a: 1\n\tb: 2'), /tabulator/);
  assert.throws(() => parseYaml('a: 1\n  b: 2'), /Uventet indrykning/);
  assert.throws(() => parseYaml('a: 1\na: 2'), /står to gange/);
  assert.throws(() => parseYaml('bare tekst'), /Forventede "nøgle: værdi"/);
  assert.throws(() => parseYaml('- a\n   - b'), /Uventet indrykning/);
  assert.throws(() => parseYaml('a:\n  - x\nb: 1\n- y'), /Uventet indhold/);
  assert.throws(() => parseYaml('"a b" 1'), /Forventede/);
  const e = new YamlError('x', 2);
  assert.equal(e.line, 2);
});

test('flow-værdier over flere linjer', () => {
  const doc = parseYaml(`a: {x: 1,
  y: [2,
     3], z: "}{ ]['"}
b:
  - {id: k,
     tekst: 'a, b'}
  - [1, 2]
c: 3`);
  assert.deepEqual(doc, { a: { x: 1, y: [2, 3], z: "}{ ][\'" }, b: [{ id: 'k', tekst: 'a, b' }, [1, 2]], c: 3 });
  // Mangler afslutningen helt, siger fejlen det.
  assert.throws(() => parseYaml('a: {x: 1,\n  y: 2'), /Mangler "}"/);
});
