import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ELEMENTS } from '../engine/elements.js';
import { BACKGROUNDS, renderBackground } from '../engine/scenery.js';
import { normalizeStory } from '../engine/story.js';
import { toDom, toStr } from '../engine/vnode.js';
import { lintStory, words, MAALGRUPPER } from '../tools/lib/lint.js';
import { run } from '../tools/lib/cli.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin, night, tmpRepo, io } from './helpers.mjs';

const ctxOf = (pre) => ({ pre, vars: {}, skin, cache: {} });
const mountEl = (name, p, pre = 'e:') => {
  const refs = {};
  toDom(ELEMENTS[name].render(p, skin, pre), makeEnv().doc, refs);
  return refs;
};

test('generelle baggrunde tegnes i begge skind og har en beskrivelse', () => {
  for (const [n, b] of Object.entries(BACKGROUNDS)) {
    assert.ok(b.beskrivelse, n);
    for (const s of [skin, night]) assert.ok(renderBackground({ type: n }, s, 'x').layers.length > 0);
  }
  const alt = toStr(renderBackground({ type: 'inde', vindue: false, bord: true, tavle: true, hylder: true }, skin, 'x').layers[0].node);
  const lidt = toStr(renderBackground({ type: 'inde' }, skin, 'x').layers[0].node);
  assert.ok(alt.length > lidt.length);
  // En scene uden baggrund får den neutrale flade, ikke en mark.
  const r = normalizeStory({ titel: 'T', scener: [{ trin: [{ tekst: 'x' }] }] }, reg);
  assert.equal(r.story.scener[0].baggrund.type, 'flad');
});

test('flow: partiklerne løber langs ruten og kan tændes og slukkes', () => {
  const F = ELEMENTS.flow;
  for (const form of ['elektron', 'prik', 'draabe', 'pakke', 'pil']) {
    const p = { ...F.params, form, antal: 4, punkter: [[0, 0], [100, 0], [100, 100]] };
    const refs = mountEl('flow', p);
    const ctx = ctxOf('e:');
    F.update(refs, p, 0, ctx);
    const a = refs['e:f0'].getAttribute('transform');
    F.update(refs, p, 0.5, ctx);
    assert.notEqual(refs['e:f0'].getAttribute('transform'), a, form);
    assert.equal(refs['e:f1'].getAttribute('transform').includes('rotate'), form === 'draabe' || form === 'pil');
  }
  // Uden leder, slukket og baglæns; en rute der ikke har længde går ikke i stykker.
  const q = { ...F.params, leder: false, flyd: 0, fart: -50, antal: 2, punkter: [[5, 5], [5, 5]] };
  const refs = mountEl('flow', q);
  F.update(refs, q, 1, ctxOf('e:'));
  assert.match(refs['e:f0'].getAttribute('transform'), /scale\(0\)/);
  assert.equal(refs['e:l'], undefined);
  // Ledningen er kun halvt tegnet: partikler længere fremme er skjult.
  const h = { ...F.params, antal: 2, vis: 0.3 };
  const rh = mountEl('flow', h);
  F.update(rh, h, 0, ctxOf('e:'));
  assert.match(rh['e:f1'].getAttribute('transform'), /scale\(0\)/);
  assert.equal(F.tjek({ form: 'elektron' }).length, 0);
  assert.match(F.tjek({ form: 'elektroner' })[0], /Mente du "elektron"/);
});

test('bølge og måler', () => {
  const B = ELEMENTS.boelge;
  const p = { ...B.params };
  const refs = mountEl('boelge', p);
  B.update(refs, p, 0, ctxOf('e:'));
  const d0 = refs['e:p'].getAttribute('d');
  B.update(refs, p, 0.25, ctxOf('e:'));
  assert.notEqual(refs['e:p'].getAttribute('d'), d0);
  B.update(refs, { ...p, vis: 0, til: [0, 0], boelgelaengde: 0 }, 0, ctxOf('e:'));
  assert.equal(refs['e:p'].getAttribute('opacity'), '0');
  const M = ELEMENTS.maaler;
  const m = { ...M.params, vaerdi: 100, enhed: 'V', etiket: 'spænding' };
  const r2 = mountEl('maaler', m);
  M.update(r2, m, 0, ctxOf('e:'));
  assert.equal(r2['e:n'].getAttribute('transform'), 'rotate(360)');
  assert.equal(r2['e:v'].textContent, '100 V');
  const m2 = { ...M.params, min: 5, max: 5, vaerdi: 5 };
  const r3 = mountEl('maaler', m2);
  M.update(r3, m2, 0, ctxOf('e:'));
  assert.equal(r3['e:n'].getAttribute('transform'), 'rotate(180)');
});

test('målgruppe og tema i historien', () => {
  const ok = normalizeStory({ titel: 'T', maalgruppe: 'boern', tema: 'rummet', scener: [{ trin: [{ tekst: 'x' }] }] }, reg);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.story.maalgruppe, 'boern');
  assert.equal(ok.story.tema, 'rummet');
  const bad = normalizeStory({ titel: 'T', maalgruppe: 'born', scener: [{ trin: [{ tekst: 'x' }] }] }, reg);
  assert.match(bad.errors.join(), /maalgruppe.*Mente du "boern"/);
});

test('lint: målgruppe, ordgrænse, trin uden bevægelse og scener uden figurer', () => {
  assert.equal(words('**Hej** {fmt(x)} med dig'), 4);
  assert.deepEqual(Object.keys(MAALGRUPPER), ['boern', 'unge', 'voksne', 'fagfolk']);
  const lang = Array(30).fill('ord').join(' ');
  const s = normalizeStory(
    {
      titel: 'T',
      maalgruppe: 'boern',
      scener: [
        { id: 'a', figurer: [{ id: 'p', element: 'pil' }], trin: [{ tekst: lang }, { tekst: 'stille' }, { tekst: 'q', widget: { type: 'skyder', var: 'v', min: 0, max: 1 } }] },
        { id: 'b', figurer: [{ id: 'bo', figur: 'person' }], trin: [{ tekst: 'a' }, { tekst: 'b', bo: { positur: 'vink' } }, { tekst: 'c', kamera: { zoom: 2 } }] },
      ],
      variabler: { v: 0 },
    },
    reg
  );
  assert.deepEqual(s.errors, []);
  const r = lintStory(s.story);
  assert.equal(r.length, 3);
  assert.match(r[0], /"a" har ingen figurer/);
  assert.match(r[1], /30 ord; til boern højst 25/);
  assert.match(r[2], /trin 2 ændrer intet/);
  assert.match(lintStory({ ...s.story, maalgruppe: '' })[0], /Angiv "maalgruppe"/);
});

test('build skriver råd efter et vellykket build', async () => {
  const dir = tmpRepo();
  fs.mkdirSync(path.join(dir, 'explainers', 'r'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'explainers', 'r', 'story.yaml'), 'titel: R\nscener:\n  - trin:\n      - tekst: hej\n');
  const o = io();
  assert.equal(await run('build', ['r'], o, dir), 0);
  assert.match(o.logs.join('\n'), /2 råd.*\n.*maalgruppe/);
  fs.writeFileSync(path.join(dir, 'explainers', 'r', 'story.yaml'), 'titel: R\nmaalgruppe: voksne\nscener:\n  - figurer: [{id: p, figur: person}]\n    trin:\n      - tekst: hej\n');
  const o2 = io();
  assert.equal(await run('build', ['r'], o2, dir), 0);
  assert.equal(o2.logs.length, 1);
});

test('logiske porte regner udgangen og farver ledningerne', () => {
  const P = ELEMENTS.port;
  const cases = { OG: [1, 1, '1'], ELLER: [0, 1, '1'], IKKE: [1, 0, '0'], XOR: [1, 1, '0'], NAND: [1, 1, '0'], NOR: [0, 0, '1'] };
  for (const [type, [a, b, out]] of Object.entries(cases)) {
    const p = { ...P.params, type, a, b };
    const refs = mountEl('port', p);
    P.update(refs, p, 0, ctxOf('e:'));
    assert.equal(refs['e:vo'].textContent, out, type);
    assert.equal(refs['e:o'].getAttribute('stroke'), out === '1' ? skin.farver.stroem : skin.farver.metal2);
  }
  const q = { ...P.params, etiket: false };
  assert.doesNotMatch(toStr(P.render(q, skin, 'e:')), />OG</);
  assert.equal(P.tjek({ type: 'OG' }).length, 0);
  assert.match(P.tjek({ type: 'OGG' })[0], /Mente du "OG"/);
});

test('glød og kontakt', () => {
  const G = ELEMENTS.gloed;
  const g = { ...G.params, styrke: 0 };
  const rg = mountEl('gloed', g, 's0-g:');
  assert.match(toStr(G.render(g, skin, 's0-g:')), /radialGradient id="s0-g_glow"/);
  G.update(rg, g, 0, ctxOf('s0-g:'));
  assert.equal(rg['s0-g:c'].getAttribute('opacity'), '0');
  G.update(rg, { ...g, styrke: 1, puls: 1 }, 0, ctxOf('s0-g:'));
  assert.equal(rg['s0-g:c'].getAttribute('opacity'), '0.75');
  const K = ELEMENTS.kontakt;
  const k = { ...K.params };
  const rk = mountEl('kontakt', k);
  K.update(rk, k, 0, ctxOf('e:'));
  assert.match(rk['e:arm'].getAttribute('transform'), /rotate\(-35\)/);
  K.update(rk, { ...k, taendt: 1 }, 0, ctxOf('e:'));
  assert.match(rk['e:arm'].getAttribute('transform'), /rotate\(0\)/);
});
