// Fase 2: henvisninger til ankre, rute, gentag, farver pr. instans, koord og tekstplads: auto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ELEMENTS, routePts, RUTER } from '../engine/elements.js';
import { parseRef, convertRefs, worldPoint, resolveRefs, resolveCam, stripRefs, isRef } from '../engine/refs.js';
import { normalizeStory, fillIndex, expandGentag } from '../engine/story.js';
import { prepareScene, sceneState, stepTarget } from '../engine/timeline.js';
import { buildActor, instanceSkin } from '../engine/actor.js';
import { actorBox, autoTextPlace, stepStates, CARD } from '../engine/layout.js';
import { toDom, toStr } from '../engine/vnode.js';
import { koordText } from '../tools/lib/koord.js';
import { buildStory } from '../tools/lib/build.js';
import { run } from '../tools/lib/cli.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin, tmpRepo, io } from './helpers.mjs';

const ctxOf = (pre) => ({ pre, vars: {}, skin, cache: {} });
const mountEl = (name, p, pre = 'e:') => {
  const refs = {};
  toDom(ELEMENTS[name].render(p, skin, pre), makeEnv().doc, refs);
  return refs;
};
const errs = () => {
  const e = [];
  return Object.assign((m) => e.push(m), { list: e });
};
const scope = {
  lib: reg,
  byId: {
    bat: { id: 'bat', figur: 'batteri', base: {} },
    mia: { id: 'mia', figur: 'ung', base: {} },
    sw: { id: 'sw', element: 'kontakt', base: { laengde: 60 } },
    tx: { id: 'tx', element: 'tekst', base: {} },
    hat: { id: 'hat', element: 'tekst', i: { figur: 'mia', led: 'hoved' }, base: {} },
  },
};

test('parseRef: alle former og fejl', () => {
  const err = errs();
  assert.deepEqual(parseRef([1, 2], scope, 'w', err), [1, 2]);
  assert.equal(parseRef('=x', scope, 'w', err), '=x');
  assert.deepEqual(parseRef('bat.plus', scope, 'w', err), { '@': 'bat', a: [0, -120], dx: 0, dy: 0 });
  assert.deepEqual(parseRef('bat', scope, 'w', err), { '@': 'bat', a: [0, -60], dx: 0, dy: 0 });
  assert.deepEqual(parseRef({ ved: 'bat.minus', dx: 5, dy: -3 }, scope, 'w', err), { '@': 'bat', a: [0, 0], dx: 5, dy: -3 });
  assert.deepEqual(parseRef({ ved: 'bat' }, scope, 'w', err), { '@': 'bat', a: [0, -60], dx: 0, dy: 0 });
  assert.deepEqual(parseRef('sw.hoejre', scope, 'w', err), { '@': 'sw', a: [30, 0], dx: 0, dy: 0 });
  assert.deepEqual(parseRef('tx', scope, 'w', err), { '@': 'tx', a: [0, 0], dx: 0, dy: 0 });
  assert.deepEqual(err.list, []);
  parseRef({ ved: 'bat', dx: 'x' }, scope, 'w', err);
  parseRef('bat plus', scope, 'w', err);
  parseRef({ ved: 3 }, scope, 'w', err);
  parseRef('bta.plus', scope, 'w', err);
  parseRef('hat', scope, 'w', err);
  parseRef('bat.plsu', scope, 'w', err);
  parseRef('sw.midte', scope, 'w', err);
  parseRef('tx.top', scope, 'w', err);
  const e = err.list.join('\n');
  for (const re of [/dx og dy skal være tal/, /"bat plus" er ikke en henvisning/, /"3" er ikke/, /"bta" er ikke en figur i scenen. Mente du "bat"/, /sidder fast i en anden figur/, /ikke ankeret "plsu". Den har: top, plus, minus. Mente du "plus"/, /\(kontakt\) har ikke ankeret "midte". Det har: venstre, hoejre/, /\(tekst\) har ikke ankeret "top". Skriv bare "tx"/]) assert.match(e, re);
  // En figur uden ankre.
  const lib = { figures: { x: { hoejde: 10, ankre: {} } } };
  const e2 = errs();
  parseRef('f.a', { lib, byId: { f: { id: 'f', figur: 'x' } } }, 'w', e2);
  assert.match(e2.list[0], /Den har: ingen\./);
});

test('convertRefs, worldPoint, resolveRefs, resolveCam og stripRefs', () => {
  const err = errs();
  const props = { ved: 'bat.plus', fra: 'bat.minus', til: [1, 2] };
  assert.equal(convertRefs('pil', props, scope, 'w', err), true);
  assert.ok(isRef(props.ved) && isRef(props.fra));
  const lst = { punkter: [[0, 0], 'bat.plus', { ved: 'sw.venstre', dy: 4 }] };
  assert.equal(convertRefs('flow', lst, scope, 'w', err), true);
  assert.deepEqual(lst.punkter[0], [0, 0]);
  assert.equal(convertRefs('flow', { punkter: 'nej' }, scope, 'w', err), false);
  assert.equal(convertRefs(undefined, { ved: null, x: 3 }, scope, 'w', err), false);
  const actors = { bat: { x: 100, y: 500, skala: 2, flip: true, sy: 1 }, sw: { x: 300, y: 200, skala: 1, flip: false, sy: 1 } };
  assert.deepEqual(worldPoint({ '@': 'bat', a: [10, -120], dx: 1, dy: 2 }, actors), [81, 262]);
  const r = resolveRefs({ x: 50, y: 50, skala: 0, ved: null, punkter: lst.punkter }, 'flow', actors);
  assert.deepEqual(r.punkter, [[0, 0], [50, 210], [220, 154]]);
  const v = resolveRefs({ x: 0, y: 0, skala: 1, ved: props.ved, fra: props.fra, til: [1, 2] }, 'pil', actors);
  assert.deepEqual([v.x, v.y, v.fra, v.til, v.ved], [100, 260, [0, 240], [1, 2], null]);
  const fig = resolveRefs({ x: 1, y: 2, skala: 1, ved: null }, undefined, actors);
  assert.deepEqual([fig.x, fig.y], [1, 2]);
  assert.deepEqual(resolveCam({ x: 1, y: 2, zoom: 3, ved: { '@': 'sw', a: [0, 0], dx: 0, dy: 0 } }, actors), { x: 300, y: 200, zoom: 3, ved: null });
  const cam = { x: 1, y: 2, zoom: 1 };
  assert.equal(resolveCam(cam, actors), cam);
  assert.deepEqual(stripRefs([[1, 1], { '@': 'a', a: [0, 0], dx: 0, dy: 0 }]), [[1, 1], [0, 0]]);
  assert.equal(stripRefs(5), 5);
});

test('rute: lige, vinkel, vandret og bue', () => {
  const pts = [[0, 0], [100, 50], [100, 80]];
  assert.equal(routePts(pts, 'lige'), pts);
  assert.equal(routePts(pts, 'nej'), pts);
  assert.deepEqual(routePts(pts, 'vinkel'), [[0, 0], [0, 50], [100, 50], [100, 80]]);
  assert.deepEqual(routePts(pts, 'vandret'), [[0, 0], [100, 0], [100, 50], [100, 80]]);
  const b = routePts(pts, 'bue');
  assert.equal(b.length, 25);
  assert.deepEqual(b.at(-1), [100, 80]);
  assert.deepEqual(RUTER, ['lige', 'vinkel', 'vandret', 'bue']);
  for (const el of ['pil', 'sti', 'flow']) {
    assert.deepEqual(ELEMENTS[el].tjek({ ...ELEMENTS[el].params }), [], el);
    assert.match(ELEMENTS[el].tjek({ ...ELEMENTS[el].params, rute: 'vinkl' }).join(), /Mente du "vinkel"/);
  }
  // Pilen: vinkel giver ét knæk, bue uden bue-tal giver automatisk bøjning.
  const P = ELEMENTS.pil;
  const d = (rute, bue = 0) => {
    const p = { ...P.params, fra: [0, 0], til: [100, 100], rute, bue };
    const refs = mountEl('pil', p);
    P.update(refs, p, 0, ctxOf('e:'));
    return refs['e:p'].getAttribute('d');
  };
  assert.equal(d('vinkel'), 'M0,0 L0,100 L100,100');
  assert.equal(d('vandret'), 'M0,0 L100,0 L100,100');
  assert.notEqual(d('bue'), d('lige'));
  assert.equal(d('bue', 30), d('lige', 30));
  // Stien og strømmen følger ruten; strømmens ledning tegnes om, når punkterne flytter sig.
  const S = ELEMENTS.sti;
  const sp = { ...S.params, punkter: [[0, 0], [50, 50]], rute: 'vinkel' };
  const sr = mountEl('sti', sp);
  S.update(sr, sp, 0, ctxOf('e:'));
  assert.equal(sr['e:p'].getAttribute('d'), 'M0,0 L0,50 L50,50');
  const F = ELEMENTS.flow;
  const fp = { ...F.params, punkter: [[0, 0], [50, 50]], rute: 'vandret' };
  const fr = mountEl('flow', fp);
  assert.equal(fr['e:l'].getAttribute('d'), 'M0,0 L50,0 L50,50');
  const ctx = ctxOf('e:');
  F.update(fr, { ...fp, punkter: [[0, 0], [80, 20]] }, 0, ctx);
  assert.equal(fr['e:l'].getAttribute('d'), 'M0,0 L80,0 L80,20');
  const nl = { ...fp, leder: false };
  F.update(mountEl('flow', nl), nl, 0, ctxOf('e:'));
});

test('element-ankre', () => {
  assert.deepEqual(ELEMENTS.kontakt.ankre({ laengde: 90 }), { venstre: [-45, 0], hoejre: [45, 0] });
  assert.deepEqual(Object.keys(ELEMENTS.port.ankre({ type: 'IKKE' })), ['a', 'ud']);
  assert.deepEqual(Object.keys(ELEMENTS.port.ankre({ type: 'OG' })), ['a', 'b', 'ud']);
  assert.deepEqual(ELEMENTS.boks.ankre({ w: 100, h: 40 }).bund, [0, 20]);
});

test('gentag: fillIndex og expandGentag', () => {
  const n = { i: 3, kol: 1, raek: 2 };
  assert.equal(fillIndex('a{i}b{kol}{raek}', n), 'a3b12');
  assert.equal(fillIndex('={i} % 2 ? "Cl-" : "Na+"', n), 'Cl-');
  assert.equal(fillIndex('={i} + x', n), '=3 + x');
  assert.equal(fillIndex('={i} +', n), '=3 +');
  assert.equal(fillIndex('=x', n), '=x');
  assert.deepEqual(fillIndex({ a: ['{i}', 4, null], b: { c: '{raek}' } }, n), { a: ['3', 4, null], b: { c: '2' } });
  const err = errs();
  const list = expandGentag(
    [
      { id: 'a', figur: 'person' },
      'nej',
      { id: 'p', figur: 'person', gentag: { antal: 3, dx: 100, dy: 5 } },
      { id: 'g', element: 'molekyle', gentag: { kol: 2, raek: 2, dx: 10, dy: 20 }, x: '=w', formel: '={kol} ? "Na+" : "Cl-"' },
      { id: 'q', element: 'pil', gentag: { antal: 2, dx: 7 } },
      { id: 'z', element: 'findesikke', gentag: { antal: 1 } },
      { id: 'b1', figur: 'person', gentag: 3 },
      { id: 'b2', figur: 'person', gentag: { antal: -1 } },
      { gentag: { kol: 2 } },
      { id: 'b4', figur: 'person', gentag: { antal: 2, dx: 'x' } },
    ],
    reg,
    'Scene 1',
    err
  );
  assert.deepEqual(list.map((a) => (typeof a === 'string' ? a : a.id)), ['a', 'nej', 'p0', 'p1', 'p2', 'g0', 'g1', 'g2', 'g3', 'q0', 'q1', 'z0']);
  assert.deepEqual([list[3].x, list[3].y, list[4].x, list[4].y], [900, 705, 1000, 710]);
  assert.deepEqual(list[3].gentag, { fra: 'p', i: 1, kol: 1, raek: 0, forskyd: 0 });
  assert.deepEqual([list[5].x, list[6].x, list[7].y, list[8].formel], ['=w', '=(w) + 10', 720, 'Na+']);
  assert.deepEqual([list[9].x, list[10].x, list[10].y], [0, 7, 0]);
  assert.deepEqual([list[11].x, list[11].y], [800, 700]);
  assert.equal(err.list.length, 4);
  assert.match(err.list[0], /figur 7 "b1": "gentag" skal være/);
});

const base = (figurer, trin, extra = {}) => normalizeStory({ titel: 'T', scener: [{ id: 's', figurer, trin, ...extra }] }, reg);

test('historie: henvisninger, stjerne-trin, kamera med ved og farver pr. instans', () => {
  const r = base(
    [
      { id: 'led', element: 'flow', punkter: ['bat.plus', 'sw.venstre'], rute: 'vinkel' },
      { id: 'sw', element: 'kontakt', x: 700, y: 330 },
      { id: 'bat', figur: 'batteri', x: 380, y: 640, skala: 1.5 },
      { id: 'ion', element: 'molekyle', gentag: { antal: 3, dx: 50 }, formel: 'Na+', vis: 0 },
      { id: 'mia', figur: 'person', farver: { skjorte: 'data4' }, ved: 'bat.plus' },
    ],
    [
      { tekst: 'a', 'ion*': { vis: 1, y: '={i} * 10' }, ion1: { vis: 0.5 }, kamera: { ved: 'bat', zoom: 2 } },
      { tekst: 'b', bat: { x: 900 }, kamera: { x: 100 }, mia: { x: 3 } },
      { tekst: 'c', mia: { ved: { ved: 'bat.minus', dy: 10 } } },
    ],
    { kamera: { ved: 'sw' } }
  );
  assert.deepEqual(r.errors, []);
  const sc = r.story.scener[0];
  const [led, , bat, ion0, , , mia] = sc.figurer;
  assert.equal(led.refs, true);
  assert.equal(bat.refs, undefined);
  assert.equal(mia.refs, true);
  assert.deepEqual(mia.farver, { skjorte: 'data4' });
  assert.equal(ion0.gentag.fra, 'ion');
  assert.deepEqual(sc.trin[0].a.ion2, { vis: 1, y: 20, ved: null });
  assert.deepEqual(sc.trin[0].a.ion1, { vis: 0.5, y: 10, ved: null });
  assert.equal(sc.trin[1].kamera.ved, null);
  assert.equal(sc.trin[1].a.mia.ved, null);
  assert.ok(isRef(sc.kamera.ved) && isRef(sc.trin[0].kamera.ved));
  // Ved kørsel følger ledningen og kameraet batteriet, også når det flytter sig.
  const prep = prepareScene(sc);
  const s0 = sceneState(prep, sc, stepTarget(prep, sc, 0), {});
  assert.deepEqual(s0.actors.led.punkter, [[380, 460], [655, 330]]);
  assert.deepEqual([s0.actors.mia.x, s0.actors.mia.y], [380, 460]);
  assert.deepEqual([s0.cam.x, s0.cam.y], [380, 550]);
  const s1 = sceneState(prep, sc, 0.999 * prep.bounds[2], {});
  assert.deepEqual(s1.actors.led.punkter[0], [900, 460]);
  assert.equal(s1.cam.x, 100);
  const s2 = sceneState(prep, sc, 1, {});
  assert.deepEqual([s2.actors.mia.x, s2.actors.mia.y], [900, 650]);
  // Fejl.
  const bad = base(
    [
      { id: 'p', figur: 'person', farver: { skjrte: 'data4', haar: 'roed' } },
      { id: 'q', figur: 'person', farver: 'data4' },
      { id: 'f', element: 'flow', punkter: ['nej.top', [0, 0]] },
    ],
    [{ tekst: 'a', 'x*': { vis: 1 }, 'p*': 3, kamera: { ved: 'zz' } }]
  );
  const e = bad.errors.join('\n');
  for (const re of [/bruger ikke farven "skjrte".*Mente du "skjorte"/, /skindet har ikke farven "roed"/, /"farver" skal være fx/, /"nej" er ikke en figur i scenen/, /"x\*" rammer ingen figurer/, /"p\*" skal efterfølges af egenskaber/, /kamera: "zz" er ikke en figur/]) assert.match(e, re);
});

test('farver pr. instans og henvisninger ved første tegning', () => {
  assert.equal(instanceSkin(skin), skin);
  const s2 = instanceSkin(skin, { skjorte: 'data4' });
  assert.equal(s2.farver.skjorte, skin.farver.data4);
  assert.notEqual(s2.farver.skjorte, skin.farver.skjorte);
  const plain = toStr(buildActor({ id: 'a', figur: 'person', base: {} }, reg, skin, 'x:').node);
  const red = toStr(buildActor({ id: 'a', figur: 'person', farver: { skjorte: 'data4' }, base: {} }, reg, skin, 'x:').node);
  assert.notEqual(plain, red);
  assert.ok(red.includes(skin.farver.data4));
  // En ledning med henvisninger tegnes først med [0, 0] i stedet for henvisningen.
  const inst = buildActor({ id: 'f', element: 'flow', base: { punkter: [[0, 0], { '@': 'b', a: [0, 0], dx: 0, dy: 0 }] } }, reg, skin, 'x:');
  assert.ok(inst.shape.includes('punkter=[[#,#],[#,#]]'));
});

test('layout: kasser, trintilstande og tekstplads: auto', () => {
  const r = base(
    [
      { id: 'p', figur: 'person', x: 300, y: 860, skala: 2, flip: true },
      { id: 't', element: 'tekst', tekst: 'hej', x: 1300, y: 200 },
      { id: 'u', element: 'tekst', tekst: 'skjult', vis: 0 },
      { id: 'v', element: 'regn' },
    ],
    [{ tekst: 'a' }, { tekst: 'b', p: { alpha: 0 } }],
    { tekstplads: 'auto' }
  );
  assert.deepEqual(r.errors, []);
  const sc = r.story.scener[0];
  // Personen står nede til venstre, så kortet kommer op i toppen.
  assert.equal(sc.tekstplads, 'top');
  const st = stepStates(sc, r.story);
  assert.equal(st.length, 2);
  const b = actorBox(sc.figurer[0], st[0].actors.p, reg);
  assert.ok(b[0] < 300 && b[2] > 300 && b[3] > b[1]);
  assert.equal(actorBox(sc.figurer[0], st[1].actors.p, reg), null);
  const ub = actorBox(sc.figurer[0], { ...st[0].actors.p, flip: false }, reg);
  assert.ok(ub[0] < 300 && ub[2] > 300);
  assert.equal(actorBox(sc.figurer[2], st[0].actors.u, reg), null);
  assert.equal(actorBox(sc.figurer[3], st[0].actors.v, reg), null);
  for (const [el, p] of [['taeller', { str: 72 }], ['molekyle', { r: 10 }], ['ring', { r: 5 }], ['boks', { w: 10, h: 10 }], ['maaler', { r: 3 }], ['port', {}], ['kontakt', { laengde: 10 }], ['cirkel', { r: 5 }], ['tidslinje', { w: 100 }], ['sammenlign', { w: 10, h: 10 }], ['tabel', { w: 10, str: 10, raekker: [[1]] }]]) {
    assert.ok(actorBox({ element: el }, { x: 0, y: 0, alpha: 1, skala: 1, ...p }, reg), el);
  }
  // Tom scene: bund er standard.
  const e = base([], [{ tekst: 'a' }], { tekstplads: 'auto' });
  assert.equal(e.story.scener[0].tekstplads, 'bund');
  // Med fejl i historien røres pladsen ikke.
  assert.equal(base([{ id: 'x', figur: 'nej' }], [{ tekst: 'a' }], { tekstplads: 'auto' }).story.scener[0].tekstplads, 'auto');
  assert.deepEqual(Object.keys(CARD), ['bund', 'top', 'hoejre', 'venstre']);
});

test('koord: tekst, scene-filter, CLI og fil ved build', async () => {
  const r = base(
    [
      { id: 'bat', figur: 'batteri', x: 380, y: 640, skala: 1.5, flip: true },
      { id: 'sw', element: 'kontakt', x: 700, y: 330 },
      { id: 'v', element: 'regn' },
      { id: 'n', figur: 'person' },
    ],
    [{ tekst: 'a' }, { tekst: 'b' }, { tekst: 'c', bat: { x: 400 }, kamera: { zoom: 2 } }]
  );
  const lib = { ...reg, figures: { ...reg.figures, person: { ...reg.figures.person, ankre: {} } } };
  const k = koordText(r.story, lib).text;
  assert.match(k, /bat \(batteri\) fødder \(380, 640\) skala 1.5 spejlet: top \(380, 460\), plus \(380, 460\), minus \(380, 640\)/);
  assert.match(k, /sw \(kontakt\) \(700, 330\) kasse \(655, 310\)-\(745, 350\): venstre \(655, 330\), hoejre \(745, 330\)/);
  assert.match(k, /v \(regn\) \(800, 700\)\n/);
  assert.match(k, /ingen ankre/);
  assert.match(k, /trin 2: uændret/);
  assert.match(k, /trin 3\n  kamera \(800, 450\) zoom 2\n  bat \(batteri\) fødder \(400, 640\)/);
  assert.match(koordText(r.story, lib, 'nej').error, /Scener: s/);
  assert.ok(koordText(r.story, lib, 's').text.includes('## s'));
  const dir = tmpRepo();
  let o = io();
  assert.equal(await run('koord', ['demo-mini'], o, dir), 0);
  assert.match(o.logs[0], /# Koordinater for "Mød Bo"/);
  assert.equal(await run('koord', [], io(), dir), 1);
  assert.equal(await run('koord', ['findes-ikke'], io(), dir), 1);
  o = io();
  assert.equal(await run('koord', ['demo-mini', 'nej'], o, dir), 1);
  assert.match(o.errors.join(), /findes ikke/);
  const b = buildStory(dir, 'demo-mini');
  assert.ok(fs.existsSync(path.join(dir, 'dist', 'demo-mini.koord.txt')));
  assert.equal(b.errors.length, 0);
});
