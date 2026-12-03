import test from 'node:test';
import assert from 'node:assert/strict';
import { placeBubble } from '../engine/bubble.js';
import { mount } from '../engine/runtime.js';
import { normalizeStory } from '../engine/story.js';
import { pickData } from '../tools/lib/registry.js';
import { makeEnv } from './fakedom.mjs';
import { reg } from './helpers.mjs';

const hits = (p, w, h, o) => p.left < o.x + o.w && p.left + w > o.x && p.top < o.y + o.h && p.top + h > o.y;

test('boblen undviger fortællerteksten og widgets', () => {
  const card = { x: 20, y: 20, w: 500, h: 120 };
  // Uden forhindring: lige over ankeret.
  assert.deepEqual(placeBubble(300, 300, 100, 40, 1000, 600, []), { left: 250, top: 242, tail: 50, below: false });
  // Teksten ligger lige over figuren: boblen flyttes til siden i stedet for at blive dækket.
  const p = placeBubble(300, 170, 100, 40, 1000, 600, [card]);
  assert.equal(hits(p, 100, 40, card), false);
  assert.equal(p.below, false);
  assert.equal(p.left, 528);
  assert.equal(p.tail, 16);
  // Ingen plads ved siden af (teksten fylder bredden): så hellere under figuren.
  const wide = { x: 0, y: 0, w: 1000, h: 150 };
  const q = placeBubble(500, 170, 100, 40, 1000, 600, [wide]);
  assert.equal(q.below, true);
  assert.equal(hits(q, 100, 40, wide), false);
});

test('runtime giver tekstkort og widget som forhindringer og måler bobler ved ny bredde', () => {
  const raw = {
    titel: 'T',
    scener: [
      {
        id: 'a',
        figurer: [{ id: 'bo', figur: 'landmand', x: 800, y: 700, skala: 1.5 }],
        trin: [
          { tekst: 'Et', bo: { siger: 'Hej' }, widget: { type: 'skyder', var: 'v', min: 0, max: 1 } },
          { tekst: 'To', kamera: { y: 760, zoom: 3 }, bo: { siger: 'Zoom' } },
        ],
      },
    ],
    variabler: { v: 0 },
  };
  const r = normalizeStory(raw, reg);
  assert.deepEqual(r.errors, []);
  const env = makeEnv();
  const api = mount(env, { story: r.story, ...pickData(reg, r.used) });
  const rec = api.S.recs[0];
  rec.el.rect = { top: -200, height: 3000, bottom: 2800 };
  rec.frame.rect = { left: 100, top: 0, width: 1600, height: 900 };
  api.frame(0);
  assert.deepEqual(rec.avoid, []);
  rec.card.rect = { left: 140, top: 30, width: 600, height: 120 };
  rec.widgets[0].rect = { left: 1200, top: 30, width: 400, height: 200 };
  api.frame(16);
  assert.deepEqual(rec.avoid, [
    { x: 40, y: 30, w: 600, h: 120 },
    { x: 1100, y: 30, w: 400, h: 200 },
  ]);
  // Ny bredde: synlige bobler måles igen.
  const bub = rec.bubbles.bo;
  bub.offsetWidth = 200;
  rec.frame.clientWidth = 1200;
  api.frame(32);
  assert.equal(bub._w, 200);
  // Zoom, så toppen af figuren er uden for billedet: boblen peger på munden.
  rec.el.rect = { top: -1700, height: 3000, bottom: 1300 };
  api.frame(48);
  assert.equal(bub.textContent, 'Zoom');
  assert.ok(Number.parseInt(bub.style.top, 10) >= 0);
  api.stop();
});

test('tekster i elementer tjekkes ved build, og {{ }} giver ordrette parenteser', async () => {
  const { template, templateExprs } = await import('../engine/expr.js');
  assert.equal(template('ko: {{x: {a}}}', { a: 2 }), 'ko: {x: 2}');
  assert.deepEqual(templateExprs('{{ {a} }} {b}'), ['a', 'b']);
  const raw = (tekst) => ({ titel: 'T', scener: [{ id: 's', figurer: [{ id: 't', element: 'tekst', tekst }], trin: [{ tekst: 'x' }] }] });
  assert.match(normalizeStory(raw('ko: {x: 1}'), reg).errors.join(), /skriv \{\{ og \}\}/);
  assert.deepEqual(normalizeStory(raw('ko: {{x: 1}}'), reg).errors, []);
});
