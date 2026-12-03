// Fase 6: dansk og engelsk. Tekster, talformat, beskeder, engelske navne i YAML og kataloget.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { UI, ui, skinTitle, SPROG } from '../engine/i18n.js';
import { MSG, m } from '../engine/messages.js';
import { KEYS, VALUES, ANCHORS, EN, N, toDanish, value, guessLang } from '../engine/aliases.js';
import { fmt, setLang, getLang, hint } from '../engine/util.js';
import { normalizeStory } from '../engine/story.js';
import { mount } from '../engine/runtime.js';
import { mountCatalog, mountFigurark } from '../engine/catalog.js';
import { buildWidget } from '../engine/widgets.js';
import { lintStory } from '../tools/lib/lint.js';
import { catalogMarkdownEn, ELEMENT_EN, BACKGROUND_EN } from '../tools/lib/catalog-en.js';
import { ELEMENTS } from '../engine/elements.js';
import { BACKGROUNDS } from '../engine/scenery.js';
import { missingEnglish } from '../tools/lib/validate.js';
import { pickData } from '../tools/lib/registry.js';
import { buildStory, pageHtml } from '../tools/lib/build.js';
import { run } from '../tools/lib/cli.js';
import { parseYaml } from '../tools/lib/yaml.js';
import { makeEnv } from './fakedom.mjs';
import { reg, ROOT, tmpdir, tmpRepo, io } from './helpers.mjs';

const shape = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'function' ? `fn${v.length}` : typeof v === 'object' ? shape(v) : typeof v]));

test('sidens tekster og beskeder findes på begge sprog', () => {
  assert.deepEqual(SPROG, Object.keys(UI));
  assert.deepEqual(shape(UI.en), shape(UI.da));
  assert.deepEqual(Object.keys(MSG.en).sort(), Object.keys(MSG.da).sort());
  assert.deepEqual(shape(MSG.en), shape(MSG.da));
  assert.equal(ui('fr'), UI.da);
  assert.equal(skinTitle(UI.en, { navn: 'papirklip', titel: 'Papirklip' }), 'Paper cut');
  assert.equal(skinTitle(UI.en, { navn: 'eget', titel: 'Eget' }), 'Eget');
  assert.match(UI.en.catalogUnder(2, 3), /2 figures and 3 elements/);
  assert.match(UI.da.catalogUnder(2, 3), /2 figurer og 3 elementer/);
});

// Hvilke argumenter er lister (resten er tekster).
const LISTS = { audience: [0], language: [0], sceneIn: [1], textPlace: [1], reserved: [2], figColor: [3], noAnchor: [3], unknownExpr: [2], effUnknown: [2], easing: [2], enterExit: [2], widgetType: [1], elNoAnchor: [4], lintAudience: [0], missingEnglish: [0] };

test('alle beskeder kan skrives på begge sprog', () => {
  for (const lang of SPROG) {
    setLang(lang);
    for (const [k, v] of Object.entries(MSG[lang])) {
      if (typeof v !== 'function') {
        assert.equal(m(k), v);
        continue;
      }
      const args = Array.from({ length: v.length }, (_, i) => ((LISTS[k] || []).includes(i) ? ['positur', 'b'] : 'x'));
      assert.equal(typeof m(k, ...args), 'string', k);
    }
    // Grene: uden id, tom liste, uden rig, uden ankre, mobil og JavaScript-fejl, ental.
    assert.ok(!m('scene', 1, '').includes('"'));
    assert.ok(!m('figure', 1, '').includes('"'));
    assert.match(m('noAnchor', 'w', 'f', 'a', [], ''), lang === 'en' ? /none/ : /ingen/);
    assert.ok(m('unknownPose', 'w', 'f', 'v', '', true).length > m('unknownPose', 'w', 'f', 'v', '', false).length);
    assert.match(m('elNoAnchor', 'w', 'id', 'kontakt', 'z', [], ''), /"id"$/);
    assert.match(m('tjekSummary', 'n', 3, true, 1, 2), /JavaScript/);
    assert.ok(!m('tjekSummary', 'n', 3, false, 0, 0).includes('JavaScript'));
    assert.equal(m('errorCount', 1), lang === 'en' ? '1 error:' : '1 fejl:');
    assert.equal(m('errorCount', 2), lang === 'en' ? '2 errors:' : '2 fejl:');
  }
  setLang('fr');
  assert.equal(getLang(), 'da');
  setLang('en');
  assert.equal(m('step', 2), 'step 2');
  assert.equal(N('positur'), 'pose');
  assert.equal(N('ukendt-navn'), 'ukendt-navn');
  assert.equal(N(3), 3);
  setLang('da');
  assert.equal(N('positur'), 'positur');
});

test('talformat og forslag følger sproget', () => {
  setLang('en');
  assert.equal(fmt(12345.67, 1), '12,345.7');
  assert.equal(fmt(-1000), '-1,000');
  assert.equal(hint('txt', ['tekst', 'widget']), ' Did you mean "text"?');
  assert.equal(hint('qqqqqq', ['tekst']), '');
  setLang('da');
  assert.equal(fmt(12345.67, 1), '12.345,7');
  assert.equal(hint('tkst', ['tekst']), ' Mente du "tekst"?');
});

test('aliaser: hver engelsk nøgle og værdi oversættes', () => {
  for (const [en, da] of Object.entries(KEYS)) assert.equal(Object.keys(toDanish({ [en]: 1 }))[0], da, en);
  for (const [kind, map] of Object.entries(VALUES)) for (const [en, da] of Object.entries(map)) assert.equal(value(kind, en), da, `${kind}: ${en}`);
  for (const [en, da] of Object.entries(ANCHORS)) assert.equal(value('fra', `bat.${en}`), `bat.${da}`);
  // Danske navne går uændret igennem, også "barn" (et barn, ikke en lade).
  assert.equal(value('figur', 'barn'), 'barn');
  assert.equal(value('figur', 'landmand'), 'landmand');
  assert.equal(EN.positur, 'pose');
  assert.equal(EN.landmand, 'farmer');
  // Frie navne (variabler, beregninger, farvepladser) oversættes aldrig.
  assert.deepEqual(toDanish({ variables: { count: 1 }, compute: { value: 'count' } }), { variabler: { count: 1 }, beregn: { value: 'count' } });
  assert.deepEqual(value('farver', { shirt: 'data1' }), { shirt: 'data1' });
  // Ikke-objekter røres ikke.
  assert.equal(toDanish(7), 7);
  assert.deepEqual(toDanish({ scenes: [3, { figures: 'x', steps: 'y' }] }), { scener: [3, { figurer: 'x', trin: 'y' }] });
  assert.deepEqual(toDanish({ scenes: [{ steps: [5, { widget: 'x', text: 'hi' }] }] }), { scener: [{ trin: [5, { widget: 'x', tekst: 'hi' }] }] });
  assert.deepEqual(value('serier', 'x'), 'x');
  assert.deepEqual(value('begivenheder', 'x'), 'x');
  assert.deepEqual(value('punkter', [[1, 2], 'a.left', { at: 'b.right', dx: 2 }]), [[1, 2], 'a.venstre', { ved: 'b.hoejre', dx: 2 }]);
  assert.equal(value('fra', 'ikke en henvisning'), 'ikke en henvisning');
  assert.equal(value('fra', 5), 5);
  assert.deepEqual(value('effekt', { type: 'bounce', strength: 2 }), { type: 'hop', styrke: 2 });
  assert.deepEqual(value('kamera', { at: 'chip', zoom: 2 }), { ved: 'chip', zoom: 2 });
  assert.deepEqual(value('data', [{ label: 'a', value: 1 }, 3]), [{ etiket: 'a', vaerdi: 1 }, 3]);
});

test('aliaser: sproget gættes', () => {
  assert.equal(guessLang(null), 'da');
  assert.equal(guessLang({ language: 'en' }), 'en');
  assert.equal(guessLang({ sprog: 'da', title: 'x' }), 'da');
  assert.equal(guessLang({ sprog: 'fr' }), 'da');
  assert.equal(guessLang({ title: 'x' }), 'en');
  assert.equal(guessLang({ scenes: [] }), 'en');
  assert.equal(guessLang({ titel: 'x' }), 'da');
});

// Samme historie på dansk og engelsk skal give samme resultat.
const DA = `
sprog: da
maalgruppe: unge
titel: T
variabler: {n: 2}
scener:
  - id: a
    baggrund: {type: kort, mark: [100, 150, 600, 300]}
    tekstplads: top
    ind: zoom
    kamera: {ved: bo, zoom: 1.5}
    figurer:
      - {id: bo, figur: landmand, x: 400, positur: vink, udtryk: begejstret, effekt: {type: hop, styrke: 2}}
      - {id: tlf, figur: telefon, i: {figur: bo, led: armR2}, skala: 0.3}
      - {id: sw, element: kontakt, x: 900, y: 300, taendt: 1}
      - {id: p, element: pil, fra: sw.venstre, til: {ved: sw.hoejre, dy: -40}, rute: vinkel, vis: 0}
      - {id: ion, element: krystal, x: 300, y: 300, kol: 2, raek: 3}
      - {id: g, element: port, type: OG, a: 1, b: 1, x: 1200, y: 600}
      - {id: s, element: soejler, x: 800, y: 800, serier: [{navn: A, farve: data1}], data: [{etiket: x, vaerdier: [1]}]}
      - {id: t, element: tidslinje, x: 800, y: 200, begivenheder: [{aar: 1990, tekst: x}, {aar: 2000, tekst: y}]}
      - {id: d, element: molekyle, formel: CO2, x: 100, y: 100, gentag: {kol: 2, raek: 2, dx: 20, dy: 20, forskyd: 0.1}}
    trin:
      - tekst: Hej
        bo: {positur: peg, siger: Hej}
      - tekst: Mere
        overgang: 0.8
        blid: spring
        p: {vis: 1}
        d*: {ind: venstre, blid: ud}
        kamera: {x: 500, y: 400}
        widget: {type: quiz, id: q, spoergsmaal: "?", svar: [a, b], rigtigt: 1, reaktion: {figur: bo, rigtig: glad, forkert: sur}}
      - tekst: Spor
        bo: {ud: hoejre, forsinkelse: 0.2}
        widget: {type: spor, var: v, spoergsmaal: "?", valg: [{vaerdi: 1, tekst: a}, {vaerdi: 2, tekst: b}]}
      - tekst: Skyder
        widget: {type: skyder, var: n, min: 0, max: 9, trin: 1, etiket: N, enhed: stk, decimaler: 0}
`;
const ENG = `
language: en
audience: teens
title: T
variables: {n: 2}
scenes:
  - id: a
    background: {type: map, field: [100, 150, 600, 300]}
    caption: top
    enter: zoom
    camera: {at: bo, zoom: 1.5}
    figures:
      - {id: bo, figure: farmer, x: 400, pose: wave, expression: excited, effect: {type: bounce, strength: 2}}
      - {id: tlf, figure: phone, attach: {figure: bo, joint: armR2}, scale: 0.3}
      - {id: sw, element: switch, x: 900, y: 300, on: 1}
      - {id: p, element: arrow, from: sw.left, to: {at: sw.right, dy: -40}, route: elbow, show: 0}
      - {id: ion, element: crystal, x: 300, y: 300, cols: 2, rows: 3}
      - {id: g, element: gate, type: AND, a: 1, b: 1, x: 1200, y: 600}
      - {id: s, element: bars, x: 800, y: 800, series: [{name: A, color: data1}], data: [{label: x, values: [1]}]}
      - {id: t, element: timeline, x: 800, y: 200, events: [{year: 1990, text: x}, {year: 2000, text: y}]}
      - {id: d, element: molecule, formula: CO2, x: 100, y: 100, repeat: {cols: 2, rows: 2, dx: 20, dy: 20, stagger: 0.1}}
    steps:
      - text: Hej
        bo: {pose: point, says: Hej}
      - text: Mere
        transition: 0.8
        easing: spring
        p: {show: 1}
        d*: {enter: left, easing: out}
        camera: {x: 500, y: 400}
        widget: {type: quiz, id: q, question: "?", answers: [a, b], correct: 1, reaction: {figure: bo, correct: happy, wrong: angry}}
      - text: Spor
        bo: {exit: right, delay: 0.2}
        widget: {type: branch, var: v, question: "?", choices: [{value: 1, text: a}, {value: 2, text: b}]}
      - text: Skyder
        widget: {type: slider, var: n, min: 0, max: 9, step: 1, label: N, unit: stk, decimals: 0}
`;

test('en engelsk historie giver det samme som sin danske tvilling', () => {
  const da = normalizeStory(parseYaml(DA), reg);
  const en = normalizeStory(parseYaml(ENG), reg);
  assert.deepEqual(da.errors, []);
  assert.deepEqual(en.errors, []);
  assert.equal(en.story.sprog, 'en');
  assert.deepEqual({ ...en.story, sprog: 'da' }, da.story);
  // Beskederne følger historien, men sprog=... vinder.
  const bad = normalizeStory({ title: 'x', scenes: [{ steps: [{ txt: 'hi' }] }] }, reg);
  assert.match(bad.errors[0], /^Scene 1, step 1: "txt" is neither .* Did you mean "text"\?$/);
  const badDa = normalizeStory({ title: 'x', scenes: [{ steps: [{ txt: 'hi' }] }] }, reg, { lang: 'da' });
  assert.match(badDa.errors[0], /^Scene 1, trin 1: "txt" er hverken/);
  assert.match(normalizeStory({ titel: 'x', sprog: 'fr', scener: [{ trin: [{ tekst: 'a' }] }] }, reg).errors[0], /"sprog" skal være da, en/);
  const effNum = normalizeStory({ titel: 'x', scener: [{ figurer: [{ id: 'b', figur: 'landmand', effekt: { type: 5 } }], trin: [{ tekst: 'a' }] }] }, reg);
  assert.match(effNum.errors[0], /ukendt effekt "5"/);
  setLang('da');
});

test('råd og runtime på engelsk', () => {
  const r = normalizeStory(parseYaml(ENG), reg);
  const raad = lintStory({ ...r.story, maalgruppe: '' });
  assert.match(raad[0], /^Set "audience" at the top \(kids, teens, adults, experts\)/);
  const env = makeEnv();
  const api = mount(env, { story: r.story, ...pickData(reg, r.used) });
  assert.equal(env.doc.documentElement.getAttribute('lang'), 'en');
  assert.ok(env.app.find((n) => n.textContent === 'Interactive explainer'));
  assert.ok(env.app.find((n) => n.tagName === 'BUTTON' && n.textContent === 'Paper cut'));
  assert.ok(env.app.find((n) => n.attrs && n.attrs['aria-label'] === 'Next step'));
  api.stop();
  const q = buildWidget(env.doc, { type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 1 }, { lang: 'en', get: () => 0, set: () => {}, react: () => {} });
  q.all((n) => n.tagName === 'BUTTON')[0].dispatch('click');
  assert.match(q.find((n) => n.tagName === 'P').innerHTML, /Correct\./);
  setLang('da');
});

test('kataloget og figurarket på engelsk', () => {
  const d = { ...pickData(reg, ['landmand', 'sol']), lang: 'en' };
  const env = makeEnv();
  mountCatalog(env, d).stop();
  assert.ok(env.app.find((n) => n.tagName === 'H1' && n.textContent === 'Figure catalog'));
  assert.ok(env.app.find((n) => n.tagName === 'P' && n.textContent === reg.figures.landmand.description_en));
  const noEn = { ...d, figures: { ...d.figures, sol: { ...d.figures.sol, description_en: undefined } } };
  const env2 = makeEnv();
  mountCatalog(env2, noEn).stop();
  assert.ok(env2.app.find((n) => n.tagName === 'P' && n.textContent === reg.figures.sol.beskrivelse));
  const env3 = makeEnv();
  mountFigurark(env3, { ...pickData(reg, ['sol']), lang: 'en', ark: { figurer: ['sol'] } });
  assert.ok(env3.app.find((n) => n.tagName === 'FIGCAPTION' && n.textContent === 'standing still'));
});

test('CATALOG.md: engelske navne og beskrivelser', () => {
  for (const n of Object.keys(ELEMENTS)) assert.ok(ELEMENT_EN[n], n);
  for (const n of Object.keys(BACKGROUNDS)) assert.ok(BACKGROUND_EN[n], n);
  const md = catalogMarkdownEn(reg);
  assert.match(md, /- `farmer` \(landmand\) \(rig: menneske, face, height/);
  assert.match(md, /- `silo` \(rig: ingen, height 260/);
  assert.match(md, /- `arrow` \(pil\): Curved arrow/);
  assert.match(md, /- `field` \(mark\) \(barn=/);
  assert.match(md, /- `flat` \(flad\) \(color=/);
  assert.match(md, /- `space` \(rum\): Space/);
  assert.match(md, /menneske\*\*: still, rest, wave/);
  // Egne figurer uden engelsk navn eller beskrivelse.
  const own = { ...reg, rigs: { ...reg.rigs, x: { rig: 'x', led: [], positurer: { dans: {} } } }, figures: { egen: { navn: 'egen', kategori: 'ting', rig: 'x', beskrivelse: 'Min figur.', hoejde: 10, ankre: {}, dele: [] } } };
  const md2 = catalogMarkdownEn(own);
  assert.match(md2, /- `egen` \(rig: x, height 10, anchors: none\): Min figur\./);
  assert.match(md2, /\*\*x\*\*: dans/);
  assert.deepEqual(missingEnglish(reg), []);
  assert.deepEqual(missingEnglish(own), ['egen']);
});

test('build og kommandolinje på engelsk', async () => {
  assert.match(pageHtml({ title: 't', description: 'd', fontsQuery: 'f', script: '', data: {}, entry: 'runtime', lang: 'en' }), /lang="en"[\s\S]*This explainer needs JavaScript/);
  assert.match(pageHtml({ title: 't', description: 'd', fontsQuery: 'f', script: '', data: {}, entry: 'runtime' }), /lang="da"[\s\S]*kræver JavaScript/);
  const dir = tmpRepo();
  const r = buildStory(dir, 'demo-en');
  assert.deepEqual(r.errors, []);
  assert.match(r.html, /lang="en"/);
  let o = io();
  assert.equal(await run('build', ['demo-en'], o, dir), 0);
  assert.match(o.logs[0], /^Built: /);
  o = io();
  assert.equal(await run('build', ['nope', 'sprog=en'], o, dir), 1);
  assert.match(o.errors.join('\n'), /1 error:[\s\S]*Could not find/);
  process.env.BABAPAPA_LANG = 'en';
  o = io();
  assert.equal(await run('hmm', [], o, dir), 1);
  assert.match(o.errors.join('\n'), /Unknown command "hmm"/);
  delete process.env.BABAPAPA_LANG;
  // validate advarer om figurer uden engelsk beskrivelse.
  const proj = tmpdir();
  fs.mkdirSync(path.join(proj, 'figures', 'ting'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'figures', 'ting', 'egen.fig.json'), JSON.stringify({ navn: 'egen', kategori: 'ting', rig: 'ingen', beskrivelse: 'b', hoejde: 10, ankre: {}, dele: [{ rect: [0, 0, 5, 5], c: 'panel2' }] }));
  o = io();
  assert.equal(await run('validate', [], o, ROOT, proj), 0);
  assert.match(o.logs.join('\n'), /Advarsel: 1 figurer mangler "description_en".*egen/);
  setLang('da');
});

test('snydearkene på dansk og engelsk bygger uden fejl og råd', () => {
  for (const [f, lang] of [['snydeark.md', 'da'], ['cheatsheet.md', 'en']]) {
    const src = fs.readFileSync(path.join(ROOT, 'skills', 'explainer', f), 'utf8');
    const yaml = /```yaml\r?\n([\s\S]*?)```/.exec(src)[1];
    const r = normalizeStory(parseYaml(yaml), reg);
    assert.deepEqual(r.errors, [], f);
    assert.equal(r.story.sprog, lang);
    assert.deepEqual(lintStory(r.story), [], f);
  }
  setLang('da');
});
