import test from 'node:test';
import assert from 'node:assert/strict';
import { poseValue, poseAngles, blendPoses, validPoseValue } from '../engine/pose.js';
import { fieldData, need, ndviClass, sprayMask, sprayShare } from '../engine/field.js';
import { BACKGROUNDS, renderBackground, layerTransform, project, VIEW_W, VIEW_H, GROUND } from '../engine/scenery.js';
import { toStr } from '../engine/vnode.js';
import { skin, night } from './helpers.mjs';

test('poseValue: tal, svingning og spin', () => {
  assert.equal(poseValue(12, 5), 12);
  assert.equal(poseValue([10], 1), 10);
  assert.equal(poseValue([0, 10, 1, Math.PI / 2], 0), 10);
  assert.equal(poseValue({ spin: 90 }, 2), 180);
  assert.deepEqual(poseAngles({ a: 5, b: [1, 0] }, 0), { a: 5, b: 1 });
});

test('blendPoses blander vinkler, men ikke spin', () => {
  const a = { x: 0, w: { spin: 100 } };
  const b = { x: 10, y: 20 };
  assert.deepEqual(blendPoses(a, b, 0.4, 1), { x: 4, w: 100, y: 8 });
  assert.equal(blendPoses(a, b, 0.7, 1).w, 0);
  assert.equal(blendPoses(b, { w: { spin: 10 } }, 0.7, 1).w, 10);
  assert.equal(blendPoses(b, { w: { spin: 10 } }, 0.2, 1).w, 0);
});

test('validPoseValue', () => {
  assert.ok(validPoseValue(3));
  assert.ok(validPoseValue([1, 2, 3, 4]));
  assert.ok(!validPoseValue([]));
  assert.ok(!validPoseValue([1, 'a']));
  assert.ok(validPoseValue({ spin: 3 }));
  assert.ok(!validPoseValue({ spin: 3, x: 1 }));
  assert.ok(!validPoseValue(null));
  assert.ok(!validPoseValue('x'));
});

test('marken er deterministisk og har pletvis ukrudt', () => {
  const a = fieldData(7, 24, 12);
  const b = fieldData(7, 24, 12);
  assert.deepEqual(a, b);
  assert.equal(a.length, 288);
  const weedy = a.filter((c) => c.ukrudt > 0.5).length / a.length;
  assert.ok(weedy > 0.05 && weedy < 0.6, `andel ukrudt ${weedy}`);
  assert.ok(a.every((c) => c.jord >= 0 && c.jord <= 3 && c.ndvi >= 0 && c.ndvi <= 1));
});

test('need og ndviClass', () => {
  assert.equal(need({ ukrudt: 0.2, jord: 3 }, 0.5), 0);
  assert.equal(need({ ukrudt: 0.6, jord: 0 }, 0.5), 1);
  assert.equal(need({ ukrudt: 0.6, jord: 2 }, 0.5), 2);
  assert.equal(need({ ukrudt: 0.9, jord: 3 }, 0.5), 3);
  assert.equal(ndviClass(1), 4);
  assert.equal(ndviClass(0), 0);
});

test('sprøjtemaske: fuld ≥ sektion ≥ dyse', () => {
  const cells = fieldData(7, 24, 12);
  const full = sprayMask(cells, 24, 12, 'fuld', 0.5, 3).filter(Boolean).length;
  const sek = sprayMask(cells, 24, 12, 'sektion', 0.5, 3).filter(Boolean).length;
  const dyse = sprayMask(cells, 24, 12, 'dyse', 0.5, 3).filter(Boolean).length;
  assert.equal(full, 288);
  assert.ok(full >= sek && sek >= dyse && dyse > 0);
  assert.equal(sprayShare(7, 24, 12, 'fuld', 0.5), 1);
  assert.ok(sprayShare(7, 24, 12, 'dyse', 0.5) < sprayShare(7, 24, 12, 'sektion', 0.5, 2) + 1e-9);
  assert.ok(sprayShare(7, 5, 5, 'sektion', 0.5, 4) <= 1);
});

test('alle baggrunde tegnes i begge skind', () => {
  for (const name in BACKGROUNDS) {
    for (const s of [skin, night]) {
      const bg = renderBackground({ type: name }, s, 'id');
      assert.ok(bg.fill);
      assert.ok(bg.layers.length >= 1);
      for (const L of bg.layers) assert.ok(toStr(L.node).length > 20);
    }
  }
  const noBarn = renderBackground({ type: 'mark', lade: false }, skin, 'x');
  assert.ok(!toStr(noBarn.layers[3].node).includes('M-54,-56'));
  // Uden sol: lag 1 er tomt.
  assert.match(toStr(renderBackground({ type: 'mark' }, skin, 'x').layers[1].node), /circle/);
  assert.doesNotMatch(toStr(renderBackground({ type: 'mark', sol: false }, skin, 'x').layers[1].node), /circle/);
  const noBarn2 = renderBackground({ type: 'kort', lade: false }, skin, 'x');
  assert.ok(toStr(noBarn2.layers[0].node).length > 100);
});

test('kamera: lag-transform og projektion', () => {
  const cam = { x: 800, y: 450, zoom: 1 };
  assert.equal(layerTransform(cam, 1), 'translate(800,450) scale(1) translate(-800,-450)');
  assert.equal(layerTransform({ x: 800, y: -550, zoom: 1 }, 0), 'translate(800,450) scale(1) translate(-800,-450)');
  assert.deepEqual(project(cam, 800, 450), [0.5, 0.5]);
  assert.deepEqual(project({ x: 0, y: 0, zoom: 2 }, 100, 0), [(200 + 800) / 1600, 0.5]);
  assert.equal(VIEW_W, 1600);
  assert.equal(VIEW_H, 900);
  assert.equal(GROUND, 700);
});
