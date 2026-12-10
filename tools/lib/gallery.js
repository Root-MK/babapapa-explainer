// Galleri til GitHub Pages: én side pr. sprog med et kort pr. explainer (titel, undertitel,
// målgruppe, emne, antal trin og et stillbillede), link til figurkataloget og til repoet.
// tools/galleri.mjs bygger selve mappen dist/site/; her er det, der kan testes uden browser.

import fs from 'node:fs';
import path from 'node:path';
import { roots } from './roots.js';
import { loadRegistry } from './registry.js';
import { loadStory } from './build.js';
import { setLang } from '../../engine/util.js';

export const REPO = 'https://github.com/Root-MK/babapapa-explainer';
export const HIDDEN = ['demo-mini']; // findes kun som lille prøve til tests

const AUDIENCE = {
  da: { boern: 'Børn', unge: 'Unge', voksne: 'Voksne', fagfolk: 'Fagfolk' },
  en: { boern: 'Kids', unge: 'Teens', voksne: 'Adults', fagfolk: 'Experts' },
};
const THEME_EN = { energi: 'energy', elektronik: 'electronics', kemi: 'chemistry', biologi: 'biology', landbrug: 'farming', software: 'software', sundhed: 'health', oekonomi: 'economy', historie: 'history', samfund: 'society', natur: 'nature', fysik: 'physics' };
const THEME_DA = Object.fromEntries(Object.entries(THEME_EN).map(([d, e]) => [e, d]));

const TXT = {
  da: {
    lang: 'da',
    title: 'Babapapa explainer: galleri',
    lead: 'Interaktive, scroll-animerede forklaringer i papirklip-stil. Hver explainer er én YAML-fil, som motoren gør til én HTML-fil, der virker offline.',
    examples: 'Eksempler',
    catalog: 'Figurkatalog',
    catalogHref: 'katalog.html',
    repo: 'Kode og vejledning på GitHub',
    other: 'English',
    otherHref: 'index.html',
    steps: (s, t) => `${s} ${s === 1 ? 'scene' : 'scener'} · ${t} trin`,
    inLang: { da: 'Dansk', en: 'Engelsk' },
    still: (t) => `Billede fra "${t}"`,
    demo: 'Scroll-animation fra "Fra en sætning til en animeret explainer"',
    made: (v) => `Bygget med babapapa-explainer ${v}. MIT-licens.`,
  },
  en: {
    lang: 'en',
    title: 'Babapapa explainer: gallery',
    lead: 'Interactive, scroll-animated explainers in a paper-cut style. Each explainer is one YAML file that the engine turns into one HTML file that works offline.',
    examples: 'Examples',
    catalog: 'Figure catalog',
    catalogHref: 'catalog.html',
    repo: 'Code and docs on GitHub',
    other: 'Dansk',
    otherHref: 'da.html',
    steps: (s, t) => `${s} ${s === 1 ? 'scene' : 'scenes'} · ${t} steps`,
    inLang: { da: 'Danish', en: 'English' },
    still: (t) => `Still from "${t}"`,
    demo: 'Scroll animation from "From one sentence to an animated explainer"',
    made: (v) => `Built with babapapa-explainer ${v}. MIT license.`,
  },
};

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const plain = (s) => String(s || '').replace(/\*\*?([^*]+)\*\*?/g, '$1');

export function themeLabel(theme, lang) {
  if (!theme) return '';
  return lang === 'en' ? THEME_EN[theme] || theme : THEME_DA[theme] || theme;
}

// Alle explainere, der kan bygges, sorteret: egne sprog først, derefter efter titel.
export function galleryEntries(root, hidden = HIDDEN) {
  const R = roots(root);
  const reg = loadRegistry(R);
  const dir = path.join(R.project, 'explainers');
  const out = [];
  const errors = [];
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => fs.existsSync(path.join(dir, n, 'story.yaml'))) : [];
  for (const navn of names.sort()) {
    if (hidden.includes(navn)) continue;
    const { story, errors: e } = loadStory(R, navn, reg);
    if (e.length) {
      errors.push(`${navn}: ${e[0]}`);
      continue;
    }
    out.push({
      navn,
      titel: plain(story.titel),
      undertitel: plain(story.undertitel),
      sprog: story.sprog,
      maalgruppe: story.maalgruppe,
      tema: story.tema || '',
      scener: story.scener.length,
      trin: story.scener.reduce((s, sc) => s + sc.trin.length, 0),
    });
  }
  setLang('da');
  return { entries: out, errors };
}

const CSS = `
:root{--bg:#e7ede6;--fg:#2f2a26;--card:#fbfaf6;--muted:#6b645c;--line:#d3d6c9;--accent:#3f7359;--accent-fg:#fff;--chip:#e4ebdf;--shadow:0 6px 18px rgba(74,64,56,.16);--sun:#f4b860}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#1d2421;--fg:#ece6dc;--card:#28302c;--muted:#b3aa9d;--line:#3b4540;--accent:#8fc4a5;--accent-fg:#14201a;--chip:#323c37;--shadow:0 6px 18px rgba(0,0,0,.35);color-scheme:dark}}
:root[data-theme="dark"]{--bg:#1d2421;--fg:#ece6dc;--card:#28302c;--muted:#b3aa9d;--line:#3b4540;--accent:#8fc4a5;--accent-fg:#14201a;--chip:#323c37;--shadow:0 6px 18px rgba(0,0,0,.35);color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:400 17px/1.55 "Nunito","Segoe UI",system-ui,sans-serif}
.wrap{max-width:1120px;margin:0 auto;padding-block:32px 56px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:32px;align-items:center;padding-block:16px 40px}
@media (max-width:820px){header{grid-template-columns:1fr}}
.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font-weight:600}
.brand{font-family:"Fredoka","Segoe UI Rounded",system-ui,sans-serif;font-size:20px;display:flex;align-items:center;gap:10px}
.brand i{width:22px;height:22px;border-radius:50%;background:var(--sun);display:inline-block;box-shadow:var(--shadow)}
h1,h2,h3{font-family:"Fredoka","Segoe UI Rounded",system-ui,sans-serif;font-weight:600;line-height:1.15;text-wrap:balance;margin:0}
h1{font-size:clamp(32px,5vw,52px)}
h2{font-size:26px;margin-bottom:16px}
h3{font-size:21px}
.lead{max-width:60ch;color:var(--muted);font-size:19px;margin:16px 0 24px}
.links{display:flex;gap:12px;flex-wrap:wrap}
a{color:var(--accent)}
.btn{display:inline-block;padding:10px 18px;border-radius:999px;background:var(--accent);color:var(--accent-fg);text-decoration:none;font-weight:700}
.btn.ghost{background:transparent;color:var(--fg);border:2px solid var(--line)}
.demo{margin:0;border-radius:18px;overflow:hidden;box-shadow:var(--shadow);background:var(--card)}
.demo img{display:block;width:100%;height:auto;aspect-ratio:16/9}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:24px;list-style:none;padding:0;margin:0}
.card{background:var(--card);border-radius:18px;box-shadow:var(--shadow);overflow:hidden;display:flex;flex-direction:column;min-width:0;transition:transform .2s}
.card:hover{transform:translateY(-3px)}
.card a.cover{display:block;aspect-ratio:16/9;background:var(--chip)}
.card img{display:block;width:100%;height:100%;object-fit:cover}
.body{padding:16px 20px 20px;display:flex;flex-direction:column;gap:8px;flex:1}
.body h3 a{color:inherit;text-decoration:none}
.body p{margin:0;color:var(--muted)}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:8px}
.tags span{background:var(--chip);border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;letter-spacing:.02em}
footer{margin-top:48px;color:var(--muted);font-size:15px}
`;

// stills: navn → relativ sti til et stillbillede (mangler det, vises en tom flade).
export function galleryHtml(entries, lang, { version = '0.0.0', stills = {}, demo = null } = {}) {
  const T = TXT[lang];
  const cards = entries
    .map((e) => {
      const img = stills[e.navn] ? `<img src="${esc(stills[e.navn])}" alt="${esc(T.still(e.titel))}" loading="lazy" width="640" height="360">` : '';
      const tags = [AUDIENCE[lang][e.maalgruppe], themeLabel(e.tema, lang), T.inLang[e.sprog], T.steps(e.scener, e.trin)].filter(Boolean);
      return `<li class="card"><a class="cover" href="${esc(e.navn)}.html" tabindex="-1" aria-hidden="true">${img}</a><div class="body"><h3><a href="${esc(e.navn)}.html" hreflang="${e.sprog}">${esc(e.titel)}</a></h3><p>${esc(e.undertitel)}</p><div class="tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div></li>`;
    })
    .join('\n');
  return `<!doctype html>
<html lang="${T.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(T.title)}</title>
<meta name="description" content="${esc(T.lead)}">
<link rel="alternate" hreflang="${lang === 'en' ? 'da' : 'en'}" href="${T.otherHref}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700&display=swap">
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<div class="top"><span class="brand"><i aria-hidden="true"></i>Babapapa explainer</span><a href="${T.otherHref}" hreflang="${lang === 'en' ? 'da' : 'en'}">${T.other}</a></div>
<header>
<div>
<h1>${lang === 'en' ? 'Explain anything with paper‑cut figures' : 'Forklar alt med papirklip‑figurer'}</h1>
<p class="lead">${esc(T.lead)}</p>
<div class="links"><a class="btn" href="${REPO}">${T.repo}</a><a class="btn ghost" href="${T.catalogHref}">${T.catalog}</a></div>
</div>
${demo ? `<figure class="demo"><img src="${esc(demo)}" alt="${esc(T.demo)}" width="800" height="450"></figure>` : ''}
</header>
<main>
<h2>${T.examples}</h2>
<ul class="grid">
${cards}
</ul>
</main>
<footer>${esc(T.made(version))} <a href="${REPO}">${REPO.replace('https://', '')}</a></footer>
</div>
</body>
</html>
`;
}

// Lokale links (href/src) i alle HTML-filer i mappen, der ikke peger på en fil, der findes.
export function brokenLinks(dir) {
  const bad = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const [, link] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(?:[a-z]+:|#|\/\/)/i.test(link)) continue;
      const file = decodeURIComponent(link.split(/[?#]/)[0]);
      if (!fs.existsSync(path.join(dir, file))) bad.push(`${f}: ${link}`);
    }
  }
  return bad;
}
