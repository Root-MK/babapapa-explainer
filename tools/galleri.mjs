// Galleri til GitHub Pages: bygger dist/site/ med index.html (engelsk), da.html (dansk), alle
// explainere, figurkataloget og et stillbillede pr. explainer (headless Chrome).
//   npm run galleri
// Til sidst tjekkes alle lokale links; et brudt link giver kode 1.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser/chrome.mjs';
import { buildStory } from './lib/build.js';
import { buildCatalog } from './lib/catalog.js';
import { readVersion } from './lib/version.js';
import { galleryEntries, galleryHtml, brokenLinks } from './lib/gallery.js';

const R = { engine: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), project: process.cwd() };
const site = path.join(R.project, 'dist', 'site');
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(path.join(site, 'still'), { recursive: true });

const { entries, errors } = galleryEntries(R);
for (const e of errors) console.error(`  - kan ikke bygges: ${e}`);
for (const e of entries) {
  const b = buildStory(R, e.navn, { out: path.join(site, `${e.navn}.html`) });
  fs.rmSync(b.out.replace(/\.html$/, '.koord.txt'));
}
const cat = buildCatalog(R);
for (const f of [cat.out, cat.outEn]) fs.copyFileSync(f, path.join(site, path.basename(f)));

// Animationen øverst: README'ens GIF, hvis den findes.
let demo = null;
const gif = path.join(R.engine, 'docs', 'media', 'about-babapapa.gif');
if (fs.existsSync(gif)) {
  fs.mkdirSync(path.join(site, 'media'), { recursive: true });
  fs.copyFileSync(gif, path.join(site, 'media', 'about-babapapa.gif'));
  demo = 'media/about-babapapa.gif';
}

// Stillbilleder: et trin midt i første scene (det sidste trin flytter tit kameraet væk), uden
// tekstkort og knapper.
const HIDE = '.card,.caption,.widgets,.nav,.knapper,.tempo,.skind,.overlay{visibility:hidden!important}';
const stills = {};
const page = await launch();
try {
  await page.size(1280, 720);
  for (const e of entries) {
    await page.open(path.join(site, `${e.navn}.html`));
    const y = await page.eval(`__explainer.stop(); document.head.insertAdjacentHTML('beforeend', '<style>${HIDE}</style>'); (() => { const s = __explainer.stops(); const first = s.filter((x) => x.rec === s[0].rec); return first[(first.length - 1) >> 1].y; })()`);
    const sy = await page.eval(`scrollTo({ top: ${y}, behavior: 'instant' }); __explainer.frame(1500); __explainer.frame(1500); scrollY`);
    stills[e.navn] = `still/${e.navn}.jpg`;
    // Ikke page.screenshot: captureBeyondViewport lægger siden om, så de klæbende scener forsvinder.
    const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: 0, y: sy, width: 1280, height: 720, scale: 0.5 } });
    fs.writeFileSync(path.join(site, stills[e.navn]), Buffer.from(shot.data, 'base64'));
    for (const err of page.errors) console.error(`  - ${e.navn}: JavaScript-fejl: ${err}`);
  }
} finally {
  await page.close();
}

const version = readVersion(R.engine);
fs.writeFileSync(path.join(site, 'index.html'), galleryHtml(entries, 'en', { version, stills, demo }));
fs.writeFileSync(path.join(site, 'da.html'), galleryHtml(entries, 'da', { version, stills, demo }));
fs.writeFileSync(path.join(site, '.nojekyll'), '');

const bad = brokenLinks(site);
console.log(`dist/site: ${entries.length} explainere, ${Object.keys(stills).length} stillbilleder, katalog, index.html og da.html`);
for (const b of bad) console.error(`  - brudt link: ${b}`);
process.exitCode = bad.length || errors.length || page.errors.length ? 1 : 0;
