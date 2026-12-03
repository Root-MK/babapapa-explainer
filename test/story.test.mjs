import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeStory, COMMON, CAMERA } from '../engine/story.js';
import { reg } from './helpers.mjs';

const ok = (raw) => {
  const r = normalizeStory(raw, reg);
  assert.deepEqual(r.errors, []);
  return r;
};
const errs = (raw) => normalizeStory(raw, reg).errors.join('\n');

const base = () => ({
  titel: 'T',
  variabler: { ha: 10 },
  beregn: { liter: 'ha * 2' },
  scener: [
    {
      id: 's',
      figurer: [
        { id: 'bo', figur: 'landmand', x: 100, siger: 'Hej {ha}' },
        { id: 'k', element: 'taeller', vaerdi: '=liter' },
        { id: 'tr', figur: 'traktor' },
      ],
      trin: [{ tekst: 'A {liter}', bo: { positur: 'vink' } }, { tekst: 'B', k: { vis: 0 }, bo: { siger: 'Hov', udtryk: 'sur' }, kamera: { y: -100 }, overgang: 0.3, vaegt: 2 }],
    },
  ],
});

test('gyldig historie normaliseres med standardværdier', () => {
  const r = ok(base());
  const sc = r.story.scener[0];
  assert.equal(r.story.skin, 'papirklip');
  assert.deepEqual(r.used.sort(), ['landmand', 'traktor']);
  assert.equal(sc.baggrund.type, 'flad');
  assert.equal(sc.laengde, 1 + 0.9 * 2);
  assert.deepEqual(sc.kamera, CAMERA);
  assert.equal(sc.tekstplads, 'bund');
  assert.equal(sc.kun, null);
  const bo = sc.figurer[0];
  assert.equal(bo.base.x, 100);
  assert.equal(bo.base.positur, 'hvile');
  assert.equal(bo.base.udtryk, 'glad');
  assert.equal(bo.base.skala, COMMON.skala);
  assert.equal(sc.figurer[1].base.vaerdi, '=liter');
  assert.equal(sc.figurer[2].base.positur, 'stille');
  assert.equal(sc.trin[0].siger.bo, 'Hej {ha}');
  assert.equal(sc.trin[1].siger.bo, 'Hov');
  assert.deepEqual(sc.trin[1].a.bo, { udtryk: 'sur' });
  assert.equal(sc.trin[1].overgang, 0.3);
  assert.equal(sc.trin[1].vaegt, 2);
});

test('valgfri felter og andre baggrunde', () => {
  const raw = base();
  raw.skin = 'nattemark';
  raw.undertitel = 'U';
  raw.intro = 'I';
  raw.afslutning = 'A';
  raw.kilder = ['k1', 2];
  raw.scener[0].baggrund = { type: 'kort', lade: false };
  raw.scener[0].laengde = 3;
  raw.scener[0].kun = 'ha > 1';
  raw.scener[0].tekstplads = 'top';
  raw.scener[0].kamera = { zoom: 2 };
  raw.scener.push({ baggrund: 'rum', trin: [{ tekst: 'x' }] });
  const r = ok(raw);
  assert.deepEqual(r.story.kilder, ['k1', '2']);
  assert.equal(r.story.scener[1].id, 'scene2');
  assert.equal(r.story.scener[0].kamera.zoom, 2);
  assert.equal(r.story.scener[0].kun, 'ha > 1');
});

test('figur i en anden figurs led', () => {
  const raw = base();
  raw.scener[0].figurer.push({ id: 'tab', figur: 'traktor', i: { figur: 'bo', led: 'armR2' }, skala: 0.2 });
  const r = ok(raw);
  const tab = r.story.scener[0].figurer[3];
  assert.deepEqual(tab.i, { figur: 'bo', led: 'armR2' });
  assert.equal(tab.base.x, 0);
  assert.equal(tab.base.skala, 0.2);
});

test('widgets: skyder, quiz og spor', () => {
  const raw = base();
  raw.scener[0].kun = "spor == 'b'";
  raw.scener[0].trin.push(
    { widget: { type: 'skyder', var: 'ha', min: 1, max: 100, trin: 1, etiket: 'Areal', enhed: 'ha' } },
    { widget: { type: 'quiz', id: 'q1', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 2, forklaring: 'f', reaktion: { figur: 'bo', rigtig: 'begejstret' } }, tekst: 'Svar: {q1}' },
    { widget: { type: 'spor', var: 'spor', spoergsmaal: '?', valg: [{ vaerdi: 'a', tekst: 'A' }, { vaerdi: 'b', tekst: 'B' }] } }
  );
  const r = ok(raw);
  assert.equal(r.story.variabler.q1, 0);
  assert.equal(r.story.variabler.spor, 'a');
});

test('fejl øverst i historien', () => {
  assert.match(normalizeStory(null, reg).errors[0], /samling af nøgler/);
  const e = errs({ foo: 1, scener: [], skin: 'natmark' });
  assert.match(e, /Ukendt nøgle "foo"/);
  assert.match(e, /mangler en "titel"/);
  assert.match(e, /Ukendt skin "natmark".*nattemark/);
  assert.match(e, /mindst én scene/);
  assert.match(errs({ titel: 'x', beregn: { a: 'b +' } }), /beregn.a/);
  assert.match(errs({ titel: 'x', beregn: { a: 'zz' } }), /ukendt variabel "zz"/);
});

test('fejl i scener og figurer', () => {
  const e = errs({
    titel: 't',
    scener: [
      'nej',
      { id: 'a', bagrund: 'x', baggrund: 'marken', kun: 'q +', tekstplads: 'midt', trin: [] },
      { id: 'a', baggrund: 7, figurer: [null, { id: 'x' }, { id: 'y', figur: 'koo' }, { id: 'z', element: 'pill' }, { id: 'w', figur: 'ko' }, { id: 'w', figur: 'ko' }], trin: [{}] },
    ],
  });
  assert.match(e, /Scene 1: skal være en samling/);
  assert.match(e, /ukendt nøgle "bagrund".*baggrund/);
  assert.match(e, /ukendt baggrund "marken".*mark/);
  assert.match(e, /Scene 2 "a", kun/);
  assert.match(e, /tekstplads skal være/);
  assert.match(e, /har ingen trin/);
  assert.match(e, /id "a" bruges af flere scener/);
  assert.match(e, /hver figur skal have et "id"/);
  assert.match(e, /angiv enten "figur" eller "element"/);
  assert.match(e, /ukendt figur "koo".*"ko"/);
  assert.match(e, /ukendt element "pill".*"pil"/);
  assert.match(e, /id "w" bruges to gange/);
});

test('fejl i egenskaber', () => {
  const e = errs({
    titel: 't',
    scener: [
      {
        figurer: [
          { id: 'bo', figur: 'landmand', positur: 'vinke', udtryk: 'vred', farve: 1, x: '=ukendt' },
          { id: 'tr', figur: 'traktor', positur: 'koer' },
          { id: 'p', element: 'pil', positur: 'x' },
          { id: 'b', figur: 'ko', i: { figur: 'nej' } },
          { id: 'c', figur: 'ko', i: { figur: 'p', led: 'x' } },
          { id: 'd', figur: 'ko', i: { figur: 'bo', led: 'arm' }, siger: 'hej' },
        ],
        trin: [{ tekst: '{ukendt2}', bo: 'x', p: { vis: 'a' }, nogen: {}, overgang: -1, vaegt: 'x', kamera: 5 }],
      },
    ],
  });
  assert.match(e, /kender ikke positur "vinke".*vink/);
  assert.match(e, /ukendt udtryk "vred"/);
  assert.match(e, /"farve" kan ikke bruges på figuren "landmand"/);
  assert.match(e, /ukendt variabel "ukendt"/);
  assert.match(e, /"positur" kan ikke bruges på elementet "pil"/);
  assert.match(e, /"i" skal pege på en tidligere figur/);
  assert.match(e, /har ikke leddet "arm"/);
  assert.match(e, /kan ikke tale/);
  assert.match(e, /ukendt variabel "ukendt2"/);
  assert.match(e, /"bo" skal efterfølges af egenskaber/);
  assert.match(e, /"nogen" er hverken en figur/);
  assert.match(e, /"overgang" skal være et positivt tal/);
  assert.match(e, /"vaegt" skal være et positivt tal/);
  assert.match(e, /kamera skal være/);
  assert.match(errs({ titel: 't', scener: [{ figurer: [{ id: 's', figur: 'traktor', positur: 'ingen' }], trin: ['x'] }] }), /trin 1: skal være en samling/);
});

test('positur på figur uden rig', () => {
  const lib = { ...reg, figures: { ...reg.figures, sten: { navn: 'sten', rig: 'ingen', ankre: {}, dele: [] } } };
  const r = normalizeStory({ titel: 't', scener: [{ figurer: [{ id: 's', figur: 'sten', positur: 'hvile' }], trin: [{ tekst: 'x' }] }] }, lib);
  assert.match(r.errors.join(), /Figuren har ingen rig/);
  assert.equal(normalizeStory({ titel: 't', scener: [{ figurer: [{ id: 's', figur: 'sten' }], trin: [{ tekst: 'x' }] }] }, lib).story.scener[0].figurer[0].base.positur, 'stille');
});

test('fejl i widgets', () => {
  const w = (widget) => errs({ titel: 't', scener: [{ figurer: [{ id: 'bo', figur: 'landmand' }], trin: [{ widget }] }] });
  assert.match(w(null), /widget skal have en "type"/);
  assert.match(w({ type: 'skyde' }), /skyder/);
  assert.match(w({ type: 'skyder' }), /mangler "var"/);
  assert.match(w({ type: 'skyder', var: 'x', min: 0, max: 1, farve: 1 }), /kender ikke "farve"/);
  assert.match(w({ type: 'skyder', var: 'x', min: 0, max: 1 }), /ukendt variabel "x"/);
  assert.match(w({ type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a'], rigtigt: 1 }), /2-4 svar/);
  assert.match(w({ type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 3 }), /nummeret på det rigtige svar/);
  assert.match(w({ type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 1, reaktion: { figur: 'x' } }), /reaktion/);
  assert.match(w({ type: 'quiz', id: 'q', spoergsmaal: '?', svar: 'ab', rigtigt: 1 }), /2-4 svar/);
  assert.match(w({ type: 'spor', var: 's', spoergsmaal: '?', valg: [{ vaerdi: 1, tekst: 'a' }] }), /mindst to valg/);
  assert.match(w({ type: 'spor', var: 's', spoergsmaal: '?', valg: 'x' }), /mindst to valg/);
  assert.match(w({ type: 'spor', var: 's', spoergsmaal: '?', valg: [{ vaerdi: 1, tekst: 'a' }, { tekst: 'b' }] }), /mindst to valg/);
});

test('elementer tjekker selv deres parametre (formel i molekyle og reaktion)', () => {
  const r = normalizeStory({ titel: 't', scener: [{ figurer: [{ id: 'm', element: 'molekyle', formel: 'C02' }, { id: 'r', element: 'reaktion' }], trin: [{ tekst: 'x' }, { tekst: 'y', m: { formel: 'H2O' }, r: { til: [['XY', 1]] } }] }] }, reg);
  const e = r.errors.join('\n');
  assert.match(e, /figur 1 "m": ukendt formel "C02"/);
  assert.match(e, /trin 2, r: "til": ukendt formel "XY"/);
  assert.equal(r.errors.length, 2);
});
