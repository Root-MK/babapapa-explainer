import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareScene, stepAt, sceneState, stepTarget, progress } from '../engine/timeline.js';
import { buildActor, applyActor, actorTransform, blink, anchorPoint } from '../engine/actor.js';
import { placeBubble, md } from '../engine/bubble.js';
import { normalizeStory, COMMON } from '../engine/story.js';
import { toDom } from '../engine/vnode.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin } from './helpers.mjs';

const story = normalizeStory(
  {
    titel: 't',
    variabler: { a: 10 },
    scener: [
      {
        figurer: [
          { id: 'bo', figur: 'landmand', x: 0 },
          { id: 'k', element: 'taeller', vaerdi: '=a' },
        ],
        trin: [
          { tekst: 'en', bo: { siger: 'hej' } },
          { tekst: 'to', bo: { x: 100, positur: 'gaa', udtryk: 'sur' }, kamera: { x: 0 }, vaegt: 2 },
          { tekst: 'tre', k: { vaerdi: 20 }, overgang: 1 },
        ],
      },
    ],
  },
  reg
).story;
const sc = story.scener[0];

test('prepareScene: grænser og tilstande', () => {
  const prep = prepareScene(sc);
  assert.deepEqual(prep.bounds, [0, 0.25, 0.75, 1]);
  assert.equal(prep.states.length, 3);
  assert.equal(prep.states[1].a.bo.x, 100);
  assert.equal(prep.states[0].cam, sc.kamera);
  assert.equal(prep.states[2].cam.x, 0);
  assert.equal(stepAt(prep, 0), 0);
  assert.equal(stepAt(prep, 0.5), 1);
  assert.equal(stepAt(prep, 1), 2);
});

test('sceneState interpolerer mellem trin', () => {
  const prep = prepareScene(sc);
  const s0 = sceneState(prep, sc, 0, story.variabler);
  assert.equal(s0.k, 0);
  assert.equal(s0.textOp, 1);
  assert.equal(s0.bubbleOp, 0);
  assert.equal(s0.siger.bo, 'hej');
  assert.equal(s0.actors.k.vaerdi, 10);
  const mid = sceneState(prep, sc, 0.25 + 0.5 * 0.25, story.variabler);
  assert.equal(mid.k, 1);
  assert.equal(mid.actors.bo.x, 50);
  assert.equal(mid.actors.bo.positur, 'gaa');
  assert.equal(mid.actors.bo.posePrev, 'hvile');
  assert.equal(mid.cam.x, 400);
  const end = sceneState(prep, sc, 0.74, story.variabler);
  assert.ok(end.textOp < 1);
  const last = sceneState(prep, sc, 1, { a: 5 });
  assert.equal(last.actors.k.vaerdi, 20);
  assert.equal(last.textOp, 1);
  const s3 = sceneState(prep, sc, 0.76, { a: 5 });
  assert.ok(s3.actors.k.vaerdi < 6);
});

test('stepTarget og progress', () => {
  const prep = prepareScene(sc);
  assert.ok(Math.abs(stepTarget(prep, sc, 0) - 0.25 * 0.62) < 1e-9);
  assert.ok(Math.abs(stepTarget(prep, sc, 2) - (0.75 + 0.25 * 0.92)) < 1e-9);
  assert.equal(progress(0, 900, 900), 0);
  assert.equal(progress(-450, 1800, 900), 0.5);
  assert.equal(progress(100, 1800, 900), 0);
  assert.equal(progress(-5000, 1800, 900), 1);
});

test('aktør-transform, blink og ankre', () => {
  const s = { ...COMMON, x: 10, y: 20 };
  assert.equal(actorTransform(s, 0, 0), 'translate(10,20) scale(1,1)');
  assert.equal(actorTransform({ ...s, rot: 5, skx: 3, flip: true, svaev: 2, skala: 2, sy: 0.5 }, 0, 1), `translate(10,${22 + Math.round(Math.sin(0.1) * 2 * 100) / 100}) rotate(5) skewX(3) scale(-2,1)`);
  assert.equal(actorTransform(s, 0), 'translate(10,20) scale(1,1)');
  assert.equal(blink(0, 0), 0.15);
  assert.equal(blink(1, 0), 1);
  const fig = buildActor(sc.figurer[0], reg, skin, 'p-');
  assert.deepEqual(anchorPoint(fig, { ...s, flip: true }, 'mund'), [10 - 2, 20 - 104]);
  assert.deepEqual(anchorPoint(fig, s, 'findes-ikke'), [10, 20 - 146]);
  const el = buildActor(sc.figurer[1], reg, skin, 'p-');
  assert.deepEqual(anchorPoint(el, s, 'top'), [10, 20]);
  const noTop = { fig: { ankre: {}, hoejde: 50 } };
  assert.deepEqual(anchorPoint(noTop, s, 'top'), [10, -30]);
});

test('applyActor: positur, udtryk, overstyring og elementer', () => {
  const { doc } = makeEnv();
  const bo = buildActor({ ...sc.figurer[0], detalje: 'Info' }, reg, skin, 'p-');
  assert.equal(bo.node.attrs.role, 'button');
  const refs = {};
  toDom(bo.node, doc, refs);
  const st = { ...COMMON, positur: 'gaa', posePrev: 'hvile', poseW: 0.5, udtryk: 'sur' };
  applyActor(bo, refs, st, 1, { vars: {}, skin, overrides: {} }, 0);
  assert.equal(refs['p-bo:face:sur'].getAttribute('display'), 'inline');
  assert.equal(refs['p-bo:face:glad'].getAttribute('display'), 'none');
  applyActor(bo, refs, st, 1, { vars: {}, skin, overrides: { bo: 'begejstret' } }, 0);
  assert.equal(refs['p-bo:face:begejstret'].getAttribute('display'), 'inline');
  applyActor(bo, refs, { ...COMMON, positur: 'hvile', udtryk: 'glad' }, 1, { vars: {}, skin }, 0);
  assert.match(refs['p-bo:j:legL'].getAttribute('transform'), /rotate\(0\)/);
  applyActor(bo, refs, { ...COMMON, positur: 'x', posePrev: 'y', poseW: 1, udtryk: 'glad' }, 1, { vars: {}, skin }, 0);
  const tr = buildActor({ id: 'tr', figur: 'traktor', base: COMMON }, reg, skin, 'p-');
  const r2 = {};
  toDom(tr.node, doc, r2);
  applyActor(tr, r2, { ...COMMON, positur: 'koer', udtryk: 'glad' }, 1, { vars: {}, skin }, 0);
  assert.equal(tr.last.ex, 'glad');
  const nr = { ...tr, rig: undefined, joints: [] };
  applyActor(nr, r2, { ...COMMON, positur: 'koer', udtryk: 'glad' }, 1, { vars: {}, skin }, 0);
  const k = buildActor(sc.figurer[1], reg, skin, 'p-');
  const r3 = {};
  toDom(k.node, doc, r3);
  applyActor(k, r3, { ...COMMON, ...k.el.params, vaerdi: 7 }, 1, { vars: {}, skin }, 0);
  assert.equal(r3['p-k:v'].textContent, '7');
});

test('talebobler placeres inden for scenen', () => {
  assert.deepEqual(placeBubble(500, 500, 100, 40, 1000, 600), { left: 450, top: 442, tail: 50, below: false });
  const top = placeBubble(5, 10, 100, 40, 1000, 600);
  assert.equal(top.below, true);
  assert.equal(top.left, 8);
  assert.equal(top.tail, 16);
  const right = placeBubble(995, 300, 100, 40, 1000, 600);
  assert.equal(right.left, 892);
  assert.equal(right.tail, 84);
  const tiny = placeBubble(5, 5, 300, 590, 200, 600);
  assert.equal(tiny.left, 8);
  assert.equal(tiny.top, 8);
});

test('md: fed, kursiv, afsnit og escaping', () => {
  assert.equal(md('**fed** og *kursiv* <b>\nny\n\nafsnit & mere'), '<p><strong>fed</strong> og <em>kursiv</em> &lt;b&gt;<br>ny</p><p>afsnit &amp; mere</p>');
});
