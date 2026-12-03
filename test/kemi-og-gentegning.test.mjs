import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mount } from '../engine/runtime.js';
import { normalizeStory } from '../engine/story.js';
import { ELEMENTS, chemText, bondsOf, MOLECULES } from '../engine/elements.js';
import { evaluate } from '../engine/expr.js';
import { renderBackground } from '../engine/scenery.js';
import { toDom, toStr } from '../engine/vnode.js';
import { buildActor, applyActor, shapeKey } from '../engine/actor.js';
import { COMMON } from '../engine/story.js';
import { pickData } from '../tools/lib/registry.js';
import { parseArgs, run } from '../tools/lib/cli.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin, tmpRepo, io } from './helpers.mjs';

const ctxOf = (pre, vars = {}) => ({ pre, vars, skin, cache: {} });

function mountStory(raw) {
  const r = normalizeStory(raw, reg);
  assert.deepEqual(r.errors, []);
  const env = makeEnv();
  const api = mount(env, { story: r.story, ...pickData(reg, r.used) });
  const rec = api.S.recs[0];
  rec.el.rect = { top: 0, height: 3000, bottom: 3000 };
  return { env, api, rec };
}

test('kemiske formler: sænkede tal og hævede ladninger', () => {
  assert.equal(chemText('NO3-'), 'NO₃⁻');
  assert.equal(chemText('NH4+'), 'NH₄⁺');
  assert.equal(chemText('Ca2+'), 'Ca²⁺');
  assert.equal(chemText('PO43-'), 'PO₄³⁻');
  assert.equal(chemText('CaCO3'), 'CaCO₃');
  for (const f of ['H2', 'NaCl', 'Na+', 'Cl-', 'Mg2+', 'SO42-', 'HCl', 'NaOH', 'CO32-']) assert.ok(MOLECULES.includes(f), f);
  assert.deepEqual(bondsOf('NaOH'), [[0, 1], [1, 2]]);
  // Store atomer tegnes større end ilt.
  const r = (f) => Number(toStr(ELEMENTS.molekyle.render({ ...ELEMENTS.molekyle.params, formel: f }, skin, 'm:')).match(/<circle r="([\d.]+)"/)[1]);
  assert.ok(r('Na+') > r('Cl-') && r('Cl-') > r('O2'));
});

test('regnefunktioner til kemi: pow, sqrt, log10', () => {
  assert.equal(evaluate('pow(2, 3) + sqrt(16)', {}), 12);
  assert.equal(evaluate('-log10(h)', { h: 0.001 }), 3);
  assert.equal(evaluate('log10(0)', {}), 0);
});

test('boksens titel udfyldes med {udtryk}', () => {
  const p = { ...ELEMENTS.boks.params, titel: 'pH {ph}', linjer: ['a'] };
  const refs = {};
  toDom(ELEMENTS.boks.render(p, skin, 'b:'), makeEnv().doc, refs);
  ELEMENTS.boks.update(refs, p, 0, ctxOf('b:', { ph: 6 }));
  assert.equal(refs['b:ti'].textContent, 'pH 6');
});

test('rødder vokser frem, og knoldene popper til sidst', () => {
  const R = ELEMENTS.roedder;
  for (const extra of [{ knolde: 4 }, { knolde: 0, grene: 0 }, { knolde: 2, grene: 0 }]) {
    const p = { ...R.params, ...extra, vis: 0 };
    const refs = {};
    toDom(R.render(p, skin, 'r:'), makeEnv().doc, refs);
    R.update(refs, p, 0, ctxOf('r:'));
    assert.equal(refs['r:r0'].getAttribute('stroke-dashoffset'), '1');
    R.update(refs, { ...p, vis: 1 }, 0, ctxOf('r:'));
    assert.equal(refs['r:r0'].getAttribute('stroke-dashoffset'), '0');
    if (p.knolde) assert.equal(refs['r:k0'].getAttribute('transform'), 'scale(1)');
  }
});

test('skala: markøren følger værdien og holder sig på skalaen', () => {
  const K = ELEMENTS.skala;
  const p = { ...K.params, w: 700, vaerdi: 3.5, titel: 'pH {fmt(ph, 1)}', etiketter: [[2, 'surt']], enhed: 'pH' };
  const refs = {};
  const node = K.render(p, skin, 's0-ph:');
  assert.match(toStr(node), /linearGradient id="s0-ph_grad"/);
  toDom(node, makeEnv().doc, refs);
  K.update(refs, p, 0, ctxOf('s0-ph:', { ph: 3.5 }));
  assert.equal(refs['s0-ph:m'].getAttribute('transform'), 'translate(-175,0)');
  assert.equal(refs['s0-ph:v'].textContent, '3,5 pH');
  assert.equal(refs['s0-ph:ti'].textContent, 'pH 3,5');
  K.update(refs, { ...p, vaerdi: 99 }, 0, ctxOf('s0-ph:'));
  assert.equal(refs['s0-ph:m'].getAttribute('transform'), 'translate(350,0)');
  // Uden titel og med min = max (ingen division med nul).
  const q = { ...K.params, min: 5, max: 5, vaerdi: 5 };
  const r2 = {};
  toDom(K.render(q, skin, 'k:'), makeEnv().doc, r2);
  K.update(r2, q, 0, ctxOf('k:'));
  assert.equal(r2['k:ti'], undefined);
});

test('jordprofil kan have grundvand', () => {
  const med = toStr(renderBackground({ type: 'jordprofil', grundvand: 1080 }, skin, 'x').layers[1].node);
  const uden = toStr(renderBackground({ type: 'jordprofil' }, skin, 'x').layers[1].node);
  assert.ok(med.includes('M-2000,1080') || med.includes(',1080 Q'));
  assert.ok(med.length > uden.length);
});

test('elementer tegnes om, når et trin eller et udtryk ændrer tekst- og farveparametre', () => {
  const { api, rec } = mountStory({
    titel: 'T',
    variabler: { ph: 5 },
    scener: [
      {
        id: 'a',
        figurer: [
          { id: 'm', element: 'molekyle', formel: 'NO3-' },
          { id: 'k', element: 'boks', farve: "=ph < 6 ? 'data5' : 'data2'", titel: 'x' },
          { id: 'bo', figur: 'landmand', udtryk: "=ph < 6 ? 'bekymret' : 'glad'", positur: "=ph > 9 ? 'vink' : 'hvile'" },
        ],
        trin: [{ tekst: 'Et' }, { tekst: 'To', m: { formel: 'NH4+' } }],
      },
    ],
  });
  const fill = () => rec.refs['s0-k:g'].children[0].getAttribute('fill');
  api.frame(0);
  assert.equal(fill(), skin.farver.data5);
  assert.equal(rec.refs['s0-bo:face:bekymret'].getAttribute('display'), 'inline');
  // Samme trin og samme variabler: ingen gentegning.
  const before = rec.refs['s0-k:g'];
  api.frame(16);
  assert.equal(rec.refs['s0-k:g'], before);
  api.setVar('ph', 7);
  api.frame(32);
  assert.equal(fill(), skin.farver.data2);
  assert.notEqual(rec.refs['s0-k:g'], before);
  // Andet trin skifter formlen: molekylet tegnes om med den nye etiket.
  rec.el.rect = { top: -2000, height: 3000, bottom: 1000 };
  api.frame(48);
  assert.ok(rec.refs['s0-m:body'].textContent.includes('NH₄⁺'));
  api.stop();
});

test('shapeKey ser kun på tekst, ja/nej og listers form, ikke på tal', () => {
  const params = { a: 0, b: '', c: [], d: true };
  assert.equal(shapeKey({ a: 1, b: 'x', c: [[1, 2]], d: true }, params), shapeKey({ a: 9, b: 'x', c: [[5, 6]], d: true }, params));
  assert.notEqual(shapeKey({ a: 1, b: 'x', c: [[1, 2]], d: true }, params), shapeKey({ a: 1, b: 'x', c: [[1, 2], [3, 4]], d: true }, params));
  assert.notEqual(shapeKey({ c: [{ e: 'a' }] }, params), shapeKey({ c: [{ e: 'b' }] }, params));
  // Uden stamp (fx kataloget) tegnes aldrig om.
  const actor = { id: 'a', element: 'tekst', base: { ...COMMON, ...ELEMENTS.tekst.params, tekst: 'hej' } };
  const inst = buildActor(actor, reg, skin, 'c:');
  const refs = {};
  toDom(inst.node, makeEnv().doc, refs);
  applyActor(inst, refs, { ...actor.base, tekst: 'nyt' }, 0, { vars: {}, skin });
  assert.equal(refs['c:a:l0'].textContent, 'nyt');
});

test('farvenøgler tjekkes mod skindet, også i lister', () => {
  const bad = normalizeStory(
    {
      titel: 'T',
      scener: [
        {
          id: 'a',
          figurer: [
            { id: 'b', element: 'boks', farve: 'roed' },
            { id: 's', element: 'soejler', data: [{ etiket: 'x', vaerdi: 1, farve: 'dta1' }] },
            { id: 'k', element: 'skala', farver: ['data1', 'blaa'] },
            { id: 'ok', element: 'boks', farve: '=1 ? "data1" : "data2"', kant: 'none' },
          ],
          trin: [{ tekst: 'x', b: { tekstfarve: 'sort' } }],
        },
      ],
    },
    reg
  );
  const e = bad.errors.join('\n');
  for (const f of ['roed', 'dta1', 'blaa', 'sort']) assert.match(e, new RegExp(`skindet har ikke farven "${f}"`));
  assert.match(e, /Mente du "data1"/);
  assert.equal(bad.errors.length, 4);
  // Positur og udtryk som udtryk: ukendte variabler fanges stadig.
  const ex = normalizeStory({ titel: 'T', scener: [{ id: 'a', figurer: [{ id: 'bo', figur: 'landmand', udtryk: '=hmm' }], trin: [{ tekst: 'x', bo: { positur: '=nej' } }] }] }, reg);
  assert.match(ex.errors.join(), /ukendt variabel "hmm".*ukendt variabel "nej"/s);
});

test('kommandolinjen: navn=værdi og "figur" uden bindestreger (PowerShell)', async () => {
  assert.deepEqual(parseArgs(['kvaelstof', 'skin=nattemark', 'mobil']), { pos: ['kvaelstof', 'mobil'], flags: { skin: 'nattemark' } });
  const dir = tmpRepo();
  assert.equal(await run('new', ['figur', 'kasse', 'kategori=diverse'], io(), dir), 0);
  assert.ok(fs.existsSync(path.join(dir, 'figures', 'diverse', 'kasse.fig.json')));
});

test('ioner viser ladningen på kuglen, og krystallen opløses udefra', async () => {
  const { chargeOf } = await import('../engine/elements.js');
  assert.equal(chargeOf('SO42-'), '2−');
  assert.equal(chargeOf('Na+'), '+');
  assert.equal(chargeOf('H2O'), '');
  const M = ELEMENTS.molekyle;
  assert.match(toStr(M.render({ ...M.params, formel: 'Ca2+' }, skin, 'm:')), />2\+</);
  assert.doesNotMatch(toStr(M.render({ ...M.params, formel: 'Na+', ladning: false }, skin, 'm:')), />\+</);
  const K = ELEMENTS.krystal;
  assert.deepEqual(K.tjek({ a: 'Na+', b: 'Xx' }).length, 1);
  const p = { ...K.params, kol: 3, raek: 3 };
  const refs = {};
  toDom(K.render(p, skin, 'k:'), makeEnv().doc, refs);
  const ctx = ctxOf('k:');
  K.update(refs, p, 0, ctx);
  const start = refs['k:i0'].getAttribute('transform');
  K.update(refs, { ...p, oploes: 1 }, 0, ctx);
  assert.notEqual(refs['k:i0'].getAttribute('transform'), start);
  // Midterionen (nr. 4 i et 3×3-gitter) går sidst: ved halv opløsning sidder den stadig.
  K.update(refs, { ...p, oploes: 0.5 }, 0, ctx);
  assert.equal(refs['k:i4'].getAttribute('transform'), 'translate(0,0)');
  // Uden ladning og med nyt gitter (cachen fornyes).
  const q = { ...p, kol: 2, raek: 1, ladning: false };
  const r2 = {};
  toDom(K.render(q, skin, 'k:'), makeEnv().doc, r2);
  K.update(r2, q, 0, ctx);
  assert.equal(ctx.cache.cells.length, 2);
});

test('boksens størrelse kan glide, og teksten følger toppen', () => {
  const B = ELEMENTS.boks;
  const p = { ...B.params, w: 200, h: 100, titel: 'a', linjer: ['b'] };
  const refs = {};
  toDom(B.render(p, skin, 'b:'), makeEnv().doc, refs);
  B.update(refs, { ...p, w: 400, h: 300 }, 0, ctxOf('b:'));
  assert.equal(refs['b:r'].getAttribute('width'), '400');
  assert.equal(refs['b:k'].getAttribute('y'), '-144');
  assert.equal(refs['b:ti'].getAttribute('y'), String(-150 + 30 + p.str));
  B.update(refs, { ...p, w: 4, h: 4, titel: '', linjer: [] }, 0, ctxOf('b:'));
  assert.equal(refs['b:k'].getAttribute('width'), '0');
});
