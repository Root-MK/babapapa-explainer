// Figurark: én figur i alle positurer og udtryk, i hvert skind, som ét billede.
//   npm run figurark -- landmand          dist/ark/figur-landmand.jpg
//   npm run figurark -- mennesker ko      alle figurer i kategorien "mennesker" og koen
// Brug det, når en figur eller positur er ny eller rettet: ét billede viser alt.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser/chrome.mjs';
import { figurarkPages } from './lib/catalog.js';

const R = { engine: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), project: process.cwd() };
const picks = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const { errors, pages } = figurarkPages(R, picks);
if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

const dir = path.join(R.project, 'dist', 'ark');
fs.mkdirSync(dir, { recursive: true });
const page = await launch();
let bad = 0;
try {
  for (const { navn, html } of pages) {
    const tmp = path.join(dir, `_figur-${navn}.html`);
    fs.writeFileSync(tmp, html);
    await page.size(1300, 600);
    await page.open(tmp, false);
    const ok = await page.eval('window.__figurark && window.__figurark.klar');
    if (!ok) {
      console.log(`${navn}: siden startede ikke: ${page.errors.join(' | ')}`);
      bad++;
    } else {
      const h = await page.eval('Math.ceil(document.documentElement.scrollHeight)');
      await page.size(1300, h);
      const f = path.join(dir, `figur-${navn}.jpg`);
      await page.screenshot(f);
      console.log(`  ark: ${path.relative(R.project, f)}`);
    }
    fs.rmSync(tmp);
    page.errors.length = 0;
  }
} finally {
  await page.close();
}
process.exit(bad ? 1 : 0);
