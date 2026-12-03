// Visuel regression: bygger explainerne, tager ét lille billede pr. trin og sammenligner med
// test/golden/<navn>/<scene>-<trin>.png. Tekst, kort, bobler og knapper skjules, og tiden låses,
// så billedet kun afhænger af tegningen.
//   npm run regression                    alle explainere
//   npm run regression -- chip salt       udvalgte
//   npm run regression -- opdater [navn]  godkend de nuværende billeder som nye goldens
// Afvigelser gemmes som diff-billeder i dist/regression/<navn>/. Afslutter med kode 1 ved afvigelser.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser/chrome.mjs';
import { buildStory } from './lib/build.js';
import { SIZE, TOLERANCE, compareRGBA, regressionTargets, goldenFile, diffFile, staleGoldens, verdict } from './lib/regression.js';

const R = { engine: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), project: process.cwd() };
const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const update = args[0] === 'opdater' || process.argv.includes('--opdater');
const picks = args.filter((a) => a !== 'opdater');
const { names, errors } = regressionTargets(R, picks);
if (errors.length || !names.length) {
  for (const e of errors.length ? errors : ['Ingen explainere i explainers/']) console.error(e);
  process.exit(1);
}

const HIDE = `.card,.caption,.widgets,.bubble,.nav,.knapper,.overlay,.tempo,.sr,header,footer,.wrap{visibility:hidden!important}svg text{visibility:hidden!important}`;

// Kører i siden: hop til trin k i scene i (samme sted som tjek), lås tiden og tegn. Rammen
// returneres i dokumentets koordinater, som Page.captureScreenshot bruger.
const STEP = `(i, k) => {
  const api = __explainer;
  const rec = api.S.recs[i];
  const r0 = rec.el.getBoundingClientRect();
  const span = r0.height - innerHeight;
  const b = rec.prep.bounds;
  const st = rec.sc.trin[k];
  const p = b[k] + (b[k + 1] - b[k]) * Math.min(0.92, st.overgang + 0.12);
  scrollTo({ top: r0.top + scrollY + p * span, behavior: 'instant' });
  api.frame(0);
  api.frame(0);
  const f = rec.frame.getBoundingClientRect();
  return { scene: rec.sc.id, x: f.left + scrollX, y: f.top + scrollY, w: f.width, h: f.height };
}`;

// Kører i siden: læs to PNG'er (data-URL) til pixels, sammenlign og lav et diff-billede.
const COMPARE = `async (nyt, gammelt, opt) => {
  const compareRGBA = ${compareRGBA.toString()};
  const load = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const pixels = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
  const [a, b] = await Promise.all([load(nyt), load(gammelt)]);
  if (a.width !== b.width || a.height !== b.height) return { str: true, blokke: 0 };
  const pa = pixels(a);
  const { blokke, mask } = compareRGBA(pa.data, pixels(b).data, a.width, a.height, opt);
  if (blokke <= opt.maks) return { blokke };
  // Diff: gammelt | nyt med røde blokke.
  const c = document.createElement('canvas'); c.width = a.width * 2 + 6; c.height = a.height;
  const g = c.getContext('2d');
  g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(b, 0, 0); g.drawImage(a, a.width + 6, 0);
  const m = document.createElement('canvas'); m.width = a.width; m.height = a.height;
  m.getContext('2d').putImageData(new ImageData(mask, a.width, a.height), 0, 0);
  g.drawImage(m, a.width + 6, 0);
  return { blokke, diff: c.toDataURL('image/png') };
}`;

const page = await launch();
let bad = 0;
try {
  for (const navn of names) {
    const b = buildStory(R, navn);
    if (b.errors.length) {
      console.log(`${navn}: kunne ikke bygges`);
      for (const e of b.errors) console.log(`  - ${e}`);
      bad++;
      continue;
    }
    await page.size(1280, 720);
    await page.open(path.join(R.project, 'dist', `${navn}.html`));
    await page.eval(`__explainer.stop(); document.head.insertAdjacentHTML('beforeend', '<style>${HIDE}</style>'); true`);
    const plan = await page.eval(`__explainer.S.recs.map((r, i) => r.el.hidden ? null : [i, r.sc.trin.length]).filter(Boolean)`);
    const counts = { ok: 0, afviger: 0, mangler: 0, stoerrelse: 0, ny: 0 };
    const keep = [];
    const lines = [];
    for (const [i, n] of plan) {
      for (let k = 0; k < n; k++) {
        const f = await page.eval(`(${STEP})(${i}, ${k})`);
        const shot = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: f.x, y: f.y, width: f.w, height: f.h, scale: SIZE[0] / f.w } });
        const gold = goldenFile(R, navn, f.scene, k);
        keep.push(path.basename(gold));
        if (update) {
          fs.mkdirSync(path.dirname(gold), { recursive: true });
          fs.writeFileSync(gold, Buffer.from(shot.data, 'base64'));
          counts.ny++;
          continue;
        }
        const res = fs.existsSync(gold) ? await page.eval(`(${COMPARE})(${JSON.stringify('data:image/png;base64,' + shot.data)}, ${JSON.stringify('data:image/png;base64,' + fs.readFileSync(gold).toString('base64'))}, ${JSON.stringify(TOLERANCE)})`) : { mangler: true };
        const v = verdict(res);
        counts[v]++;
        if (v === 'ok') continue;
        const out = diffFile(R, navn, f.scene, k);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, Buffer.from((res.diff || 'data:image/png;base64,' + shot.data).split(',')[1], 'base64'));
        const why = { afviger: `${res.blokke} blokke afviger`, mangler: 'intet godkendt billede', stoerrelse: 'billedets størrelse er ændret' }[v];
        lines.push(`  - ${f.scene}, trin ${k + 1}: ${why} (${path.relative(R.project, out)})`);
      }
    }
    const stale = staleGoldens(R, navn, keep);
    if (update) {
      for (const s of stale) fs.rmSync(s);
      console.log(`${navn}: ${counts.ny} billeder godkendt${stale.length ? `, ${stale.length} gamle fjernet` : ''}`);
      continue;
    }
    const fejl = counts.afviger + counts.mangler + counts.stoerrelse;
    console.log(`${navn}: ${counts.ok} ens, ${fejl} afviger${stale.length ? `, ${stale.length} gamle goldens uden trin` : ''}`);
    for (const l of lines) console.log(l);
    for (const e of page.errors) console.log(`  - JavaScript-fejl: ${e}`);
    bad += fejl + stale.length + page.errors.length;
    page.errors.length = 0;
  }
} finally {
  await page.close();
}
if (bad && !update) console.log('Er ændringen tilsigtet, så godkend med: npm run regression -- opdater <navn>');
process.exit(bad ? 1 : 0);
