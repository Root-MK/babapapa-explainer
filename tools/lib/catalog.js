// Genererer figures/KATALOG.md (det skill'en læser) og dist/katalog.html (til at se biblioteket).

import fs from 'node:fs';
import path from 'node:path';
import { roots } from './roots.js';
import { loadRegistry, pickData } from './registry.js';
import { validateRegistry } from './validate.js';
import { bundle, pageHtml } from './build.js';
import { ELEMENTS } from '../../engine/elements.js';
import { BACKGROUNDS } from '../../engine/scenery.js';
import { EXPRESSIONS } from '../../engine/face.js';
import { hasFace } from '../../engine/figure.js';
import { EFFECTS } from '../../engine/effects.js';
import { ENTRANCES, SCENE_IN } from '../../engine/story.js';
import { EASE } from '../../engine/util.js';
import { CATALOG_CSS, FIGURARK_CSS } from '../../engine/catalog.js';
import { catalogMarkdownEn } from './catalog-en.js';
import { ui } from '../../engine/i18n.js';
import { VALUES } from '../../engine/aliases.js';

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
  L.push('## Bevægelse');
  L.push(`- Effekter (på alle figurer og elementer): ${EFFECTS.filter((e) => e !== 'ingen').map((e) => `\`${e}\``).join(', ')}. Skriv \`effekt: pulser\` eller \`effekt: {type: hop, styrke: 1, fart: 1}\`, og \`effekt: ingen\` stopper den.`);
  L.push(`- Ind og ud i et trin: \`ind:\`/\`ud:\` ${ENTRANCES.map((e) => `\`${e}\``).join(', ')}. \`forsinkelse: 0-1\` og \`gentag: {forskyd: 0.1}\` forskyder.`);
  L.push(`- Blødhed (\`blid\`) pr. trin eller figur: ${Object.keys(EASE).map((e) => `\`${e}\``).join(', ')}.`);
  L.push(`- Sceneskift (\`ind\` på scenen): ${SCENE_IN.map((e) => `\`${e}\``).join(', ')}.`);
  L.push('');
  L.push('## Baggrunde');
  for (const [n, b] of Object.entries(BACKGROUNDS)) L.push(`- \`${n}\`${Object.keys(b.params).length ? ` (${Object.entries(b.params).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})` : ''}: ${b.beskrivelse}`);
  L.push('');
  return L.join('\n');
}

export function buildCatalog(root) {
  const R = roots(root);
  const reg = loadRegistry(R);
  const errors = validateRegistry(reg);
  if (errors.length) return { errors };
  const md = catalogMarkdown(reg);
  // I et brugerprojekt skrives kataloget i projektets figures/, så det også viser egne figurer.
  // KATALOG.md er dansk, CATALOG.md engelsk.
  const mdFile = path.join(R.project, 'figures', 'KATALOG.md');
  fs.mkdirSync(path.dirname(mdFile), { recursive: true });
  fs.writeFileSync(mdFile, md);
  const mdFileEn = path.join(R.project, 'figures', 'CATALOG.md');
  fs.writeFileSync(mdFileEn, catalogMarkdownEn(reg));
  const script = bundle(path.join(R.engine, 'engine'), ['catalog']);
  const page = (lang) =>
    pageHtml({
      title: ui(lang).catalog,
      description: lang === 'en' ? 'All figures and elements in the explainer library.' : 'Alle figurer og elementer i explainer-biblioteket.',
      fontsQuery: Object.values(reg.skins)[0].font.google,
      script,
      data: { ...pickData(reg, Object.keys(reg.figures)), lang },
      entry: 'catalog',
      lang,
    }).replace('</style>', `${CATALOG_CSS}</style>`);
  const out = path.join(R.project, 'dist', 'katalog.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page('da'));
  const outEn = path.join(R.project, 'dist', 'catalog.html');
  fs.writeFileSync(outEn, page('en'));
  return { errors: [], out, outEn, mdFile, mdFileEn, figures: Object.keys(reg.figures).length, md };
}

// Figurark: vælg figurer efter navn eller kategori (flere med mellemrum) og skriv en side, som
// tools/figurark.mjs fotograferer til dist/ark/figur-<navn>.jpg. Uden valg: fejl med forslag.
export function selectFigures(reg, picks) {
  const names = [];
  const unknown = [];
  for (const raw of picks) {
    // Engelske figurnavne virker også (farmer → landmand).
    const p = reg.figures[raw] ? raw : VALUES.figur[raw] || raw;
    const hit = reg.figures[p] ? [p] : Object.values(reg.figures).filter((f) => f.kategori === p).map((f) => f.navn).sort();
    if (hit.length) names.push(...hit.filter((n) => !names.includes(n)));
    else unknown.push(raw);
  }
  const cats = [...new Set(Object.values(reg.figures).map((f) => f.kategori))].sort();
  const errors = [];
  if (!picks.length) errors.push(`Angiv en figur eller kategori: npm run figurark -- landmand (kategorier: ${cats.join(', ')})`);
  for (const u of unknown) errors.push(`Ukendt figur eller kategori "${u}". Kategorier: ${cats.join(', ')}`);
  return { names, errors };
}

export function figurarkPages(root, picks) {
  const R = roots(root);
  const reg = loadRegistry(R);
  const { names, errors } = selectFigures(reg, picks);
  if (errors.length) return { errors, pages: [] };
  const script = bundle(path.join(R.engine, 'engine'), ['catalog']);
  const pages = names.map((navn) => ({
    navn,
    html: pageHtml({
      title: `Figurark: ${navn}`,
      description: `Alle positurer og udtryk for ${navn}.`,
      fontsQuery: Object.values(reg.skins)[0].font.google,
      script,
      data: { ...pickData(reg, [navn]), ark: { figurer: [navn] } },
      entry: 'catalog',
      mount: 'mountFigurark',
    }).replace('</style>', `${FIGURARK_CSS}</style>`),
  }));
  return { errors: [], pages };
}
