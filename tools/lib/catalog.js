// Genererer figures/KATALOG.md (det skill'en læser) og dist/katalog.html (til at se biblioteket).

import fs from 'node:fs';
import path from 'node:path';
import { loadRegistry, pickData } from './registry.js';
import { validateRegistry } from './validate.js';
import { bundle, pageHtml } from './build.js';
import { ELEMENTS } from '../../engine/elements.js';
import { BACKGROUNDS } from '../../engine/scenery.js';
import { EXPRESSIONS } from '../../engine/face.js';
import { hasFace } from '../../engine/figure.js';
import { CATALOG_CSS } from '../../engine/catalog.js';

export function catalogMarkdown(reg) {
  const L = [];
  L.push('# Figurkatalog');
  L.push('');
  L.push('Autogenereret af `npm run catalog`. Ret ikke i hånden.');
  L.push('');
  L.push(`Udtryk (alle figurer med ansigt): ${EXPRESSIONS.join(', ')}`);
  L.push(`Skind: ${Object.keys(reg.skins).join(', ')}`);
  L.push('');
  L.push(`Farvenøgler (til farve, kant, tekstfarve og figurernes "c"): ${Object.keys(Object.values(reg.skins)[0].farver).join(', ')}`);
  L.push('');
  L.push('Ankre bruges til at hægte ting på en figur: `i: {figur: traktor, anker: udstoedning}` (følger figuren). Led bruges som `i: {figur: bo, led: armR2}` (følger leddets bevægelse). x og y er så en forskydning.');
  L.push('');
  L.push('## Rigs og positurer');
  for (const r of Object.values(reg.rigs)) L.push(`- **${r.rig}**: ${Object.keys(r.positurer).join(', ')}`);
  L.push('- **ingen**: ingen positurer (statisk figur)');
  L.push('');
  L.push('## Figurer');
  const figs = Object.values(reg.figures).sort((a, b) => (a.kategori + a.navn).localeCompare(b.kategori + b.navn));
  let cat = '';
  for (const f of figs) {
    if (f.kategori !== cat) {
      cat = f.kategori;
      L.push('');
      L.push(`### ${cat}`);
    }
    const anchors = Object.keys(f.ankre).join(', ');
    L.push(`- \`${f.navn}\` (rig: ${f.rig}${hasFace(f) ? ', ansigt' : ''}, højde ${f.hoejde}, ankre: ${anchors || 'ingen'}): ${f.beskrivelse}`);
  }
  L.push('');
  L.push('## Elementer');
  for (const [n, e] of Object.entries(ELEMENTS)) L.push(`- \`${n}\`: ${e.beskrivelse} Parametre: ${Object.entries(e.params).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')}`);
  L.push('');
  L.push('## Baggrunde');
  for (const [n, b] of Object.entries(BACKGROUNDS)) L.push(`- \`${n}\`${Object.keys(b.params).length ? ` (${Object.entries(b.params).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})` : ''}: ${b.beskrivelse}`);
  L.push('');
  return L.join('\n');
}

export function buildCatalog(root) {
  const reg = loadRegistry(root);
  const errors = validateRegistry(reg);
  if (errors.length) return { errors };
  const md = catalogMarkdown(reg);
  fs.writeFileSync(path.join(root, 'figures', 'KATALOG.md'), md);
  const data = pickData(reg, Object.keys(reg.figures));
  const html = pageHtml({
    title: 'Figurkatalog',
    description: 'Alle figurer og elementer i explainer-biblioteket.',
    fontsQuery: Object.values(reg.skins)[0].font.google,
    script: bundle(path.join(root, 'engine'), ['catalog']),
    data,
    entry: 'catalog',
  }).replace('</style>', `${CATALOG_CSS}</style>`);
  const out = path.join(root, 'dist', 'katalog.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return { errors: [], out, figures: Object.keys(reg.figures).length, md };
}
