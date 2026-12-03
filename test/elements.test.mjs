import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, pathD, quadPts, truncate, subscript, MOLECULES, bondsOf, reactionSide, pairAtoms, MAP_LAYERS, cellFill, sprayerPos, covered } from '../engine/elements.js';
import { DEMO } from '../engine/catalog.js';
import { toDom } from '../engine/vnode.js';
import { makeEnv } from './fakedom.mjs';
import { skin, night } from './helpers.mjs';

function mk(name, extra = {}, s = skin) {
  const def = ELEMENTS[name];
  const p = { ...def.params, ...extra };
  const refs = {};
  const node = toDom(def.render(p, s, 'e:'), makeEnv().doc, refs);
  const ctx = { vars: { n: 3 }, skin: s, pre: 'e:', cache: {} };
  const up = (q = {}, t = 1) => def.update(refs, { ...p, ...q }, t, ctx);
  return { refs, node, up, p, ctx };
}

test('geometri-hjælpere', () => {
  assert.equal(pathD([]), 'M0,0');
  assert.equal(pathD([[0, 0], [1, 2]]), 'M0,0 L1,2');
  const q = quadPts([0, 0], [100, 0], 20, 4);
  assert.equal(q.length, 5);
  assert.ok(q[2][1] > 0);
  assert.equal(quadPts([0, 0], [0, 0], 0, 2).length, 3);
  const line = [[0, 0], [10, 0], [20, 0]];
  assert.equal(truncate(line, 1), line);
  assert.deepEqual(truncate(line, 0.25), [[0, 0], [5, 0]]);
  assert.deepEqual(truncate(line, 0.5), [[0, 0], [10, 0], [10, 0]]);
  assert.deepEqual(truncate([[0, 0], [0, 0], [10, 0]], 0.5), [[0, 0], [0, 0], [5, 0]]);
  assert.deepEqual(truncate(line, -1), [[0, 0], [0, 0]]);
  assert.equal(subscript('CO2'), 'CO₂');
});

test('alle elementer kan tegnes og opdateres i begge skind med eksempelparametre', () => {
  for (const name of Object.keys(ELEMENTS)) {
    assert.ok(DEMO[name], `mangler katalog-eksempel for ${name}`);
    for (const s of [skin, night]) {
      const e = mk(name, DEMO[name].p, s);
      e.up();
      e.up({}, 2.3);
    }
  }
});

test('tekst og boks udfylder skabeloner', () => {
  const t = mk('tekst', { tekst: 'Linje {n}\nTo' });
  t.up();
  assert.equal(t.refs['e:l0'].textContent, 'Linje 3');
  const b = mk('boks', { linjer: ['A {n}'], titel: '' });
  b.up({ vis: 0.5 });
  assert.equal(b.refs['e:l0'].textContent, 'A 3');
  assert.equal(mk('boks', { titel: 'T', linjer: [] }).node.children.length, 3);
  const t2 = mk('tekst', { tekst: 'a' });
  t2.up({ tekst: 'a\nb' });
});

test('pil og sti: stiplet, uden hoved og skjult', () => {
  const a = mk('pil', { stiplet: true, hoved: false });
  a.up({ vis: 0.5 });
  assert.ok(a.refs['e:p'].getAttribute('stroke-dashoffset'));
  assert.equal(a.refs['e:h'], undefined);
  const b = mk('pil');
  b.up({ vis: 0 });
  assert.equal(b.refs['e:h'].getAttribute('opacity'), '0');
  b.up({ vis: 1 });
  assert.equal(b.refs['e:h'].getAttribute('opacity'), '1');
  mk('sti', { stiplet: false }).up({ vis: 0.3 });
  mk('pil', { stiplet: false }).up({});
});

test('tæller, søjler og kurve', () => {
  const t = mk('taeller', { vaerdi: 1234.5, decimaler: 1, enhed: 'l', etiket: 'Brugt {n}' });
  t.up();
  assert.equal(t.refs['e:v'].textContent, '1.234,5 l');
  assert.equal(t.refs['e:e'].textContent, 'Brugt 3');
  const t2 = mk('taeller', { vaerdi: 5 });
  t2.up();
  assert.equal(t2.refs['e:v'].textContent, '5');
  const s = mk('soejler', { data: [{ etiket: 'a', vaerdi: 50 }, { etiket: 'b', vaerdi: -1, farve: 'data1' }], max: 0 });
  s.up();
  assert.equal(s.refs['e:b1'].getAttribute('height'), '0');
  const s2 = mk('soejler', { data: [{ etiket: 'a', vaerdi: 50 }], max: 100, h: 200, enhed: '%' });
  s2.up();
  assert.equal(s2.refs['e:b0'].getAttribute('height'), '100');
  assert.equal(s2.refs['e:v0'].textContent, '50 %');
  mk('soejler', { data: [] }).up();
  const k = mk('kurve', { vaerdier: [1], etiketter: ['x'], max: 0 });
  k.up();
});

test('molekyler', () => {
  for (const f of MOLECULES) mk('molekyle', { formel: f }).up();
  mk('molekyle', { etiket: false, bogstaver: true, formel: 'C6H12O6' }).up();
});

test('glukose har 6 C, 12 H og 6 O i en ring', () => {
  const at = reactionSide([['C6H12O6', 1]], 10, 3, false).atoms;
  const count = (el) => at.filter((a) => a.el === el).length;
  assert.deepEqual([count('C'), count('H'), count('O')], [6, 12, 6]);
  assert.equal(bondsOf('C6H12O6').length, 24);
  assert.deepEqual(bondsOf('CO2'), [[0, 1], [0, 2]]);
  const tj = ELEMENTS.molekyle.tjek;
  assert.deepEqual(tj({ formel: 'H2O' }), []);
  assert.match(tj({ formel: 'C02' })[0], /ukendt formel "C02".*Mente du "CO2"/);
});

test('reaktion: atomerne flytter sig og bindinger slippes og dannes', () => {
  const S = reactionSide([['CO2', 6], ['H2O', 6]], 10, 3, true);
  assert.equal(S.atoms.length, 36);
  assert.equal(S.labels.length, 2);
  assert.equal(S.plus.length, 1);
  assert.equal(reactionSide([['O2', 1]], 10, 3, false).labels.length, 0);
  const P = reactionSide([['C6H12O6', 1], ['O2', 6]], 10, 3, true);
  const m = pairAtoms(S.atoms, P.atoms);
  assert.equal(m.pairs.length, 36);
  assert.deepEqual([m.lone, m.extra], [[], []]);
  const e = mk('reaktion', { piltekst: 'lys' });
  e.up({ t: 0 });
  assert.equal(e.refs['e:vb'].getAttribute('opacity'), '1');
  assert.equal(e.refs['e:hb'].getAttribute('opacity'), '0');
  const before = e.refs['e:a0'].getAttribute('transform');
  e.up({ t: 0.5 });
  e.up({ t: 1 });
  assert.notEqual(e.refs['e:a0'].getAttribute('transform'), before);
  assert.equal(e.refs['e:hb'].getAttribute('opacity'), '1');
  // Ikke afstemt: overskydende atomer bliver eller dukker op.
  const u = mk('reaktion', { fra: [['CO2', 1], ['N2', 1]], til: [['O2', 1], ['CH4', 1]], etiket: false, bogstaver: false, afstand: 10 });
  u.up({ t: 1 });
  assert.equal(u.refs['e:a3'].getAttribute('opacity'), '0.3');
  assert.equal(u.refs['e:x3'].getAttribute('opacity'), '1');
});

test('reaktion: tjek af fra og til', () => {
  const tj = ELEMENTS.reaktion.tjek;
  assert.deepEqual(tj(ELEMENTS.reaktion.params), []);
  const errs = tj({ fra: 'CO2', til: [['XY', 1]] });
  assert.match(errs[0], /"fra" skal være en liste/);
  assert.match(errs[1], /"til": ukendt formel "XY"/);
  assert.equal(tj({ fra: [['CO2', 0]], til: [['CO2']] }).length, 2);
});

test('spray-maske tænder og slukker dyser', () => {
  const s = mk('spray', { dyser: 3, maske: '101' });
  s.up({ taend: 0.5 });
  assert.equal(s.refs['e:n0'].getAttribute('opacity'), '0.5');
  assert.equal(s.refs['e:n1'].getAttribute('opacity'), '0');
});

test('ring og prikker', () => {
  mk('ring', { etiket: '' }).up();
  const p = mk('prikker', { punkter: [[0, 0], [10, 10]], nummer: false });
  p.up({ vis: 0.5 });
  assert.equal(p.refs['e:p0'].getAttribute('transform'), 'scale(1)');
  assert.equal(p.refs['e:p1'].getAttribute('transform'), 'scale(0)');
  p.up({ vis: 0.75 });
  assert.equal(p.refs['e:p1'].getAttribute('transform'), 'scale(0.56)');
});

test('zonekort: alle lag, fejning og legende', () => {
  assert.deepEqual(MAP_LAYERS, ['tom', 'ndvi', 'ukrudt', 'jord', 'behov']);
  for (const lag of MAP_LAYERS) {
    const z = mk('zonekort', { lag, kol: 6, raek: 4 });
    z.up({ vis: 0.5 });
    z.up({ vis: 1 });
  }
  const z = mk('zonekort', { kol: 4, raek: 2, legende: false });
  z.up({ vis: 0 });
  assert.equal(z.refs['e:c0'].getAttribute('fill'), skin.farver.mark);
  assert.equal(z.refs['e:leg'], undefined);
  assert.deepEqual(cellFill({ ukrudt: 0.2, ndvi: 0.5, jord: 0 }, 'ukrudt', 0.5, skin), [skin.farver.blad, 1]);
  assert.equal(cellFill({ ukrudt: 0.9, ndvi: 0.5, jord: 0 }, 'ukrudt', 0.5, skin)[0], skin.farver.ukrudt);
  assert.equal(cellFill({ ukrudt: 0.9, ndvi: 0.5, jord: 3 }, 'behov', 0.5, skin)[0], skin.farver.kemi);
  assert.equal(cellFill({ ukrudt: 0.1, ndvi: 0.5, jord: 3 }, 'behov', 0.5, skin)[0], skin.farver.blad);
});

test('sprøjtens bane og dækning', () => {
  const p0 = sprayerPos(0, 10, 8, 4);
  assert.deepEqual(p0, { lane: 0, col: 0, rev: false, lanes: 2 });
  const p1 = sprayerPos(0.75, 10, 8, 4);
  assert.equal(p1.lane, 1);
  assert.equal(p1.rev, true);
  assert.equal(p1.col, 5);
  assert.equal(sprayerPos(1, 10, 8, 4).lane, 1);
  assert.ok(covered({ x: 9, y: 0 }, p1, 4));
  assert.ok(!covered({ x: 9, y: 7 }, p0, 4));
  assert.ok(covered({ x: 6, y: 5 }, p1, 4));
  assert.ok(!covered({ x: 2, y: 5 }, p1, 4));
  assert.ok(!covered({ x: 3, y: 1 }, p0, 4));
});

test('sprøjtekort: styringer, info og bomdyser', () => {
  for (const styring of ['fuld', 'sektion', 'dyse']) {
    const s = mk('sproejtekort', { styring, kol: 8, raek: 6, bom: 3 });
    s.up({ koer: 0.3 });
    s.up({ koer: 0.3 });
    s.up({ koer: 0.8 });
    s.up({ koer: 1 });
    assert.match(s.refs['e:i'].textContent, /Kørt: 100 %/);
  }
  const s = mk('sproejtekort', { info: false, kol: 4, raek: 5, bom: 3 });
  s.up({ koer: 0.9 });
  assert.equal(s.refs['e:i'], undefined);
});

test('pil og sti uden vis tegner ingen prik', () => {
  for (const name of ['pil', 'sti']) {
    const e = mk(name, { vis: 0 });
    e.up();
    assert.equal(e.refs['e:p'].getAttribute('opacity'), '0');
    e.up({ vis: 1 });
    assert.equal(e.refs['e:p'].getAttribute('opacity'), '1');
  }
});
