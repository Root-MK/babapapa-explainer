// Fase 3: effekter, ind/ud, forsinkelse, blødhed, sceneskift og autoscroll.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EFFECTS, NO_EFFECT, normEffect, effect } from '../engine/effects.js';
import { EASE, ease } from '../engine/util.js';
import { normalizeStory } from '../engine/story.js';
import { prepareScene, sceneState, stepTarget, entrance } from '../engine/timeline.js';
import { buildActor, applyActor, actorTransform } from '../engine/actor.js';
import { WPM, countWords, dwell, nextTempo, loadTempo, saveTempo, TEMPI, STATES } from '../engine/autoscroll.js';
import { UI } from '../engine/i18n.js';
import { mount } from '../engine/runtime.js';
import { pickData } from '../tools/lib/registry.js';
import { toDom } from '../engine/vnode.js';
import { makeEnv } from './fakedom.mjs';
import { reg, skin } from './helpers.mjs';

test('effekter: normalisering og transform', () => {
  assert.deepEqual(normEffect(null), [NO_EFFECT, null]);
  assert.deepEqual(normEffect('ingen'), [NO_EFFECT, null]);
  assert.deepEqual(normEffect('hop'), [{ type: 'hop', styrke: 1, fart: 1 }, null]);
  assert.deepEqual(normEffect({ styrke: 2 }), [{ type: 'pulser', styrke: 2, fart: 1 }, null]);
  assert.equal(normEffect(3)[1], 'form');
  assert.equal(normEffect([1])[1], 'form');
  assert.equal(normEffect('dans')[1], 'ukendt');
  assert.equal(normEffect({ type: 'hop', fart: 'x' })[1], 'tal');
  assert.equal(normEffect({ type: 'hop', styrke: 'x' })[1], 'tal');
  assert.deepEqual(effect(null, 1), ['', 1]);
  assert.deepEqual(effect(NO_EFFECT, 1), ['', 1]);
  assert.deepEqual(effect({ type: 'hop', styrke: 0, fart: 1 }, 1), ['', 1]);
  for (const type of EFFECTS.slice(1)) {
    const [tf, a] = effect({ type, styrke: 1, fart: 1 }, 0.3, -50);
    assert.ok(tf || a < 1, type);
  }
  assert.match(effect({ type: 'pulser', styrke: 1, fart: 1 }, 0.25, -50)[0], /^translate\(0,-50\) scale\(1.08\) translate\(0,50\)/);
  assert.match(effect({ type: 'drej', styrke: 1, fart: 1 }, 1)[0], /rotate\(120\)/);
  assert.match(actorTransform({ x: 1, y: 2, skala: 1, sy: 1, flip: false }, 0, 0, 'rotate(3) '), /^translate\(1,2\) rotate\(3\) scale/);
});

test('blødhed (blid)', () => {
  for (const k in EASE) {
    assert.ok(Math.abs(EASE[k](0)) < 1e-9, k);
    assert.ok(Math.abs(EASE[k](1) - 1) < 1e-9, k);
  }
  assert.equal(EASE.inud, ease);
  assert.ok(EASE.spring(0.8) > 1);
  assert.ok(EASE.ind(0.5) < EASE.ud(0.5));
});

const story = (figurer, trin, extra = {}) => normalizeStory({ titel: 'T', scener: [{ id: 's', figurer, trin, ...extra }] }, reg);

test('historie: effekt, ind/ud, forsinkelse, blid og scene-ind', () => {
  const r = story(
    [
      { id: 'c', figur: 'chip', x: 800, alpha: 0, effekt: 'pulser' },
      { id: 'p', figur: 'person', x: 300 },
      { id: 'b', element: 'molekyle', formel: 'Na+', gentag: { antal: 3, dx: 40, forskyd: 0.2 }, vis: 0 },
    ],
    [
      { tekst: 'a' },
      { tekst: 'b', blid: 'ud', c: { ind: 'skala', blid: 'spring', effekt: { type: 'hop', styrke: 2 } }, p: { ud: 'venstre', forsinkelse: 0.3 }, 'b*': { vis: 1 } },
      { tekst: 'c', p: { ind: 'hoejre', alpha: 0.5 }, c: { effekt: null }, b1: { vis: 0, forsinkelse: 0 } },
    ],
    { ind: 'zoom' }
  );
  assert.deepEqual(r.errors, []);
  const sc = r.story.scener[0];
  assert.equal(sc.ind, 'zoom');
  assert.deepEqual(sc.figurer[0].base.effekt, { type: 'pulser', styrke: 1, fart: 1 });
  const t1 = sc.trin[1];
  assert.equal(t1.blid, 'ud');
  assert.deepEqual(t1.fx.c, { ind: 'skala', blid: 'spring' });
  assert.deepEqual(t1.fx.p, { ud: 'venstre', forsinkelse: 0.3 });
  assert.deepEqual([t1.a.c.alpha, t1.a.p.alpha], [1, 0]);
  assert.deepEqual([t1.fx.b0, t1.fx.b1, t1.fx.b2], [undefined, { forsinkelse: 0.2 }, { forsinkelse: 0.4 }]);
  assert.deepEqual(t1.a.c.effekt, { type: 'hop', styrke: 2, fart: 1 });
  assert.equal(sc.trin[2].a.p.alpha, 0.5);
  assert.deepEqual(sc.trin[2].a.c.effekt, NO_EFFECT);
  assert.equal(sc.trin[2].fx.b1, undefined);
  assert.equal(story([], [{ tekst: 'a' }]).story.scener[0].ind, 'fade');
  // Ved kørsel: chippen popper op fra næsten ingenting, personen glider ud til venstre senere end resten.
  const prep = prepareScene(sc);
  const lo = prep.bounds[1];
  const hi = prep.bounds[2];
  const at = (u) => sceneState(prep, sc, lo + (hi - lo) * u * t1.overgang, {});
  const s0 = at(0);
  assert.ok(s0.actors.c.skala < 0.05 && s0.actors.c.alpha < 0.01);
  assert.equal(s0.actors.p.x, 300);
  const s2 = at(0.2);
  assert.equal(s2.actors.p.x, 300);
  assert.ok(s2.actors.b1.vis === 0 && s2.actors.b0.vis > 0);
  const s9 = at(0.999);
  assert.ok(s9.actors.p.x < -500 && s9.actors.p.alpha < 0.01);
  assert.ok(Math.abs(s9.actors.c.skala - 1) < 0.02);
  assert.deepEqual(entrance({ x: 1, y: 2, skala: 2 }, 'skala'), { skala: 0.02 });
  assert.deepEqual(entrance({ x: 1, y: 2 }, 'op'), { x: 1, y: -698 });
  assert.deepEqual(entrance({ x: 1, y: 2 }, 'ned'), { x: 1, y: 702 });
  // Fejl.
  const bad = story(
    [{ id: 'c', figur: 'chip', effekt: 'dans' }, { id: 'd', figur: 'chip', effekt: 5 }],
    [{ tekst: 'a', blid: 'hurtig', c: { ind: 'top', ud: 'x', forsinkelse: 2, blid: 'nej', effekt: { type: 'puls' } } }],
    { ind: 'wipe' }
  );
  const e = bad.errors.join('\n');
  for (const re of [/ukendt effekt "dans"/, /effekt skal være fx pulser/, /ukendt "blid" "hurtig"/, /"ind" skal være venstre/, /"ud" skal være/, /"forsinkelse" skal være et tal/, /ukendt "blid" "nej"/, /ukendt effekt "puls".*Mente du "pulser"/, /Scene 1 "s": "ind" skal være fade, zoom, panorer, ingen/]) assert.match(e, re);
});

test('effekten lægges på figuren ved kørsel', () => {
  const inst = buildActor({ id: 'c', figur: 'chip', base: {} }, reg, skin, 'x:');
  const refs = {};
  toDom(inst.node, makeEnv().doc, refs);
  const s = { x: 10, y: 20, skala: 1, sy: 1, flip: false, alpha: 1, positur: 'stille', effekt: { type: 'blink', styrke: 1, fart: 1 } };
  applyActor(inst, refs, s, 0.125, { overrides: {} });
  assert.ok(Number(refs['x:c:root'].getAttribute('opacity')) < 1);
  applyActor(inst, refs, { ...s, effekt: { type: 'pulser', styrke: 1, fart: 1 } }, 0.25, { overrides: {} });
  assert.match(refs['x:c:root'].getAttribute('transform'), /translate\(10,20\) translate\(0,-55\) scale/);
  const el = buildActor({ id: 'e', element: 'tekst', base: { tekst: 'x' } }, reg, skin, 'x:');
  const er = {};
  toDom(el.node, makeEnv().doc, er);
  applyActor(el, er, { x: 0, y: 0, skala: 1, sy: 1, alpha: 1, tekst: 'x', str: 40, farve: 'tekst', anker: 'middle', vis: 1, effekt: { type: 'drej', styrke: 1, fart: 1 } }, 1, { overrides: {}, skin, vars: {} });
  assert.match(er['x:e:root'].getAttribute('transform'), /translate\(0,0\) rotate\(120\)/);
});

test('autoscroll: læsetid, ord og tempo', () => {
  assert.deepEqual(WPM, { boern: 110, unge: 160, voksne: 200, fagfolk: 230 });
  assert.equal(countWords('Det her er **Mia**. Hun taster 7 + 5'), 8);
  assert.equal(countWords(''), 0);
  assert.equal(countWords(undefined), 0);
  // 25 ord til unge: 1,5 + 1 + 25/160 · 60 = 11,875 s.
  const t25 = Array(25).fill('ord').join(' ');
  assert.equal(dwell([t25], 'unge'), 11.875);
  assert.equal(dwell([t25], 'boern'), 2.5 + (25 / 110) * 60);
  assert.equal(dwell([t25], 'ukendt'), 2.5 + 7.5);
  assert.equal(dwell(['a b', 'c d'], 'fagfolk', { tempo: 2, skyder: true }), (2.5 + (4 / 230) * 60 + 4) / 2);
  assert.equal(nextTempo(1), 1.5);
  assert.equal(nextTempo(1.5), 0.75);
  const { win } = makeEnv();
  assert.equal(loadTempo(win), 1);
  saveTempo(win, 1.5);
  assert.equal(loadTempo(win), 1.5);
  saveTempo(win, 7);
  assert.equal(loadTempo(win), 1);
  const blocked = makeEnv({ storage: false }).win;
  saveTempo(blocked, 1.5);
  assert.equal(loadTempo(blocked), 1);
  assert.deepEqual(TEMPI, [0.75, 1, 1.5]);
  for (const l of Object.keys(UI)) assert.ok(STATES.every((s) => UI[l].auto[s] && UI[l].say[s]));
});

function data() {
  const r = normalizeStory(
    {
      titel: 'Auto',
      maalgruppe: 'unge',
      scener: [
        {
          id: 'a',
          ind: 'zoom',
          figurer: [{ id: 'bo', figur: 'person' }],
          trin: [
            { tekst: Array(16).fill('ord').join(' '), bo: { siger: 'hej med dig' } },
            { tekst: 'Skyd', widget: { type: 'skyder', var: 'n', min: 0, max: 9 } },
            { tekst: 'Quiz', widget: { type: 'quiz', id: 'q', spoergsmaal: '?', svar: ['a', 'b'], rigtigt: 1, forklaring: 'fordi sådan' } },
          ],
        },
        { id: 'b', ind: 'panorer', trin: [{ tekst: 'b1' }, { tekst: 'b2', widget: { type: 'spor', var: 'v', spoergsmaal: '?', valg: [{ vaerdi: 1, tekst: 'x' }, { vaerdi: 2, tekst: 'y' }] } }] },
        { id: 'c', ind: 'ingen', trin: [{ tekst: 'c1' }] },
      ],
      variabler: { n: 1 },
    },
    reg
  );
  assert.deepEqual(r.errors, []);
  return { story: r.story, ...pickData(reg, r.used) };
}

// Scenerne ligger under hinanden; scrollY bestemmer, hvor de står.
function place(api, win) {
  let top = 500 - win.scrollY;
  for (const rec of api.S.recs) {
    const h = 3000;
    rec.el.rect = { top, height: h, bottom: top + h };
    top += h;
  }
}

test('autoscroll i afspilleren: start, læsetid, skyder, quiz, spor, pause og slut', () => {
  const env = makeEnv({ vh: 900 });
  const { win, app } = env;
  const api = mount(env, data());
  const A = api.S.auto;
  const big = app.find((n) => n.classList && n.classList.contains('stor'));
  const live = app.find((n) => n.classList && n.classList.contains('sr'));
  assert.equal(big.textContent, '▶ Auto');
  assert.equal(live.textContent, '');
  assert.equal(A.btns.length, 2);
  place(api, win);
  const scrolls = () => win.scrolls.length;
  // Start fra toppen: hop til første trin.
  api.frame(1000);
  big.dispatch('click');
  assert.equal(A.state, 'spiller');
  assert.equal(big.getAttribute('aria-pressed'), 'true');
  assert.equal(live.textContent, 'Spiller automatisk');
  const first = win.scrolls.at(-1).top;
  win.scrollY = first;
  place(api, win);
  // Læsetid: 16 + 3 ord til unge = 1,5 + 1 + 19/160 · 60 = 9,625 s.
  assert.equal(A.nextAt, 1000 + 9625);
  const n0 = scrolls();
  api.frame(1000 + 9000);
  assert.equal(scrolls(), n0);
  api.frame(1000 + 9700);
  assert.equal(scrolls(), n0 + 1);
  // Skyderen giver 4 s ekstra (ét ord: 1,5 + 1 + 60/160 + 4 = 6,875 s).
  assert.equal(A.nextAt, 10700 + 6875);
  win.scrollY = win.scrolls.at(-1).top;
  place(api, win);
  api.frame(20000);
  // Quiz: venter, til der svares.
  assert.equal(A.state, 'venter');
  assert.equal(big.textContent, '▶ Fortsæt');
  win.scrollY = win.scrolls.at(-1).top;
  place(api, win);
  const n1 = scrolls();
  api.frame(60000);
  assert.equal(scrolls(), n1);
  const rec = api.S.recs[0];
  // Et svar i en anden widget tæller ikke.
  rec.widgets[1].find((n) => n.tagName === 'INPUT').dispatch('input', { target: { value: '3' } });
  assert.equal(A.state, 'venter');
  rec.widgets[2].all((n) => n.tagName === 'BUTTON')[0].dispatch('click');
  assert.equal(A.state, 'spiller');
  assert.equal(A.nextAt, 60000 + (2.5 + (2 / 160) * 60) * 1000);
  // Hjul og touch pauser; mellemrum skifter.
  win.listeners.wheel[0]();
  assert.equal(A.state, 'pause');
  assert.equal(live.textContent, 'Pause');
  assert.ok(win.key(' ').prevented);
  assert.equal(A.state, 'spiller');
  win.listeners.touchstart[0]();
  assert.equal(A.state, 'pause');
  win.listeners.touchstart[0]();
  assert.equal(A.state, 'pause');
  // Fortsæt fra et trin: læses færdigt først.
  big.dispatch('click');
  assert.equal(A.state, 'spiller');
  big.dispatch('click');
  assert.equal(A.state, 'pause');
  // Piletaster, knapper og prikker pauser også.
  big.dispatch('click');
  win.key('ArrowDown');
  assert.equal(A.state, 'pause');
  big.dispatch('click');
  win.key('ArrowUp');
  assert.equal(A.state, 'pause');
  const knapper = app.find((n) => n.classList && n.classList.contains('knapper'));
  big.dispatch('click');
  knapper.children[3].dispatch('click');
  assert.equal(A.state, 'pause');
  big.dispatch('click');
  knapper.children[2].dispatch('click');
  assert.equal(A.state, 'pause');
  big.dispatch('click');
  rec.dot.dispatch('click');
  assert.equal(A.state, 'pause');
  // Tempo.
  const tempo = knapper.children[1];
  assert.equal(tempo.textContent, '1×');
  tempo.dispatch('click');
  assert.equal(tempo.textContent, '1.5×');
  assert.equal(env.store['babapapa-tempo'], '1.5');
  // Spor (venter) og videre til slutningen, hvor den stopper.
  win.scrollY = api.stops()[3].y + 50;
  place(api, win);
  big.dispatch('click');
  win.scrollY = win.scrolls.at(-1).top;
  place(api, win);
  assert.equal(A.state, 'venter');
  big.dispatch('click');
  assert.equal(A.state, 'spiller');
  win.scrollY = win.scrolls.at(-1).top;
  place(api, win);
  api.frame(1e9);
  assert.equal(A.state, 'fra');
  assert.equal(big.textContent, '▶ Auto');
  assert.equal(live.textContent, 'Automatisk afspilning stoppet');
  // Mellemrum uden autoscroll går bare videre.
  win.scrollY = 0;
  place(api, win);
  const n2 = scrolls();
  win.key(' ');
  assert.equal(scrolls(), n2 + 1);
  // Skind-skift bygger knapperne igen med samme tilstand.
  api.setSkin('nattemark');
  assert.equal(api.S.auto.btns.length, 2);
  api.stop();
  assert.equal(win.listeners.wheel.length, 0);
});

test('autoscroll før første billede og fra en skyder', () => {
  const env = makeEnv({ vh: 900 });
  const api = mount(env, data());
  place(api, env.win);
  env.win.scrollY = api.stops()[1].y;
  place(api, env.win);
  api.toggleAuto();
  // Står på skyderen: læses færdig (med de 4 ekstra sekunder) uden at scrolle.
  assert.equal(api.S.auto.nextAt, 6875);
  api.pauseAuto();
  env.win.scrollY = api.stops()[2].y - 10;
  place(api, env.win);
  api.toggleAuto();
  assert.equal(api.S.auto.state, 'venter');
  env.win.scrollY = api.stops()[2].y;
  place(api, env.win);
  api.S.recs[0].widgets[2].all((n) => n.tagName === 'BUTTON')[1].dispatch('click');
  assert.equal(api.S.auto.nextAt, (2.5 + (2 / 160) * 60) * 1000);
  // Et spor uden forklaring: kun grundtiden.
  api.pauseAuto();
  env.win.scrollY = api.stops()[4].y - 10;
  place(api, env.win);
  api.toggleAuto();
  assert.equal(api.S.auto.state, 'venter');
  api.S.recs[1].widgets[1].all((n) => n.tagName === 'BUTTON')[1].dispatch('click');
  assert.equal(api.S.auto.state, 'spiller');
  assert.equal(api.S.auto.nextAt, 2500);
});

test('sceneskift: fade, zoom, panorer og ingen', () => {
  const env = makeEnv({ vh: 1000 });
  const api = mount(env, data());
  const [a, b, c] = api.S.recs;
  // a forlader billedet, b kommer ind, c er langt nede.
  a.el.rect = { top: -2400, height: 3000, bottom: 600 };
  b.el.rect = { top: 600, height: 3000, bottom: 3600 };
  c.el.rect = { top: 900, height: 3000, bottom: 3900 };
  api.frame(0);
  assert.equal(a.box.style.opacity, '0.6');
  assert.equal(a.box.style.transform, 'scale(0.96)');
  assert.equal(b.box.style.opacity, '0.4');
  assert.equal(b.box.style.transform, 'translateX(7.2%)');
  assert.equal(c.box.style.opacity, '');
  // Samme værdier: ingen nye skrivninger.
  a.box.style.opacity = 'x';
  api.frame(0);
  assert.equal(a.box.style.opacity, 'x');
  // Helt i billedet: tilbage til normal.
  a.el.rect = { top: -100, height: 3000, bottom: 2900 };
  api.frame(0);
  assert.equal(a.box.style.opacity, '');
  assert.equal(a.box.style.transform, '');
  // Fade uden transform på udgang.
  const env2 = makeEnv({ vh: 1000 });
  const d = data();
  d.story.scener[0].ind = 'fade';
  const api2 = mount(env2, d);
  api2.S.recs[0].el.rect = { top: -2500, height: 3000, bottom: 500 };
  api2.S.recs[1].el.rect = { top: 5000, height: 3000, bottom: 8000 };
  api2.frame(0);
  assert.equal(api2.S.recs[0].box.style.transform, '');
  assert.equal(api2.S.recs[0].box.style.opacity, '0.5');
});
