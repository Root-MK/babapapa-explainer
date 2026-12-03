// Bygger en explainer: historie + motor + de brugte figurer + skind → én selvstændig HTML-fil.
// Filen har ingen <html>/<head>/<body> og ingen eksterne kald ud over Google Fonts,
// så den både kan åbnes lokalt og publiceres som Claude-artifact.

import fs from 'node:fs';
import path from 'node:path';
import { parseYaml } from './yaml.js';
import { loadRegistry, pickData } from './registry.js';
import { roots } from './roots.js';
import { readVersion } from './version.js';
import { koordText } from './koord.js';
import { validateRegistry } from './validate.js';
import { normalizeStory } from '../../engine/story.js';
import { CSS } from '../../engine/css.js';
import { esc, setLang } from '../../engine/util.js';
import { m } from '../../engine/messages.js';
import { ui } from '../../engine/i18n.js';

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*'\.\/([\w-]+)\.js';?\s*$/;

// Gør koden mindre uden at ændre den: fjerner indrykning, tomme linjer og hele kommentarlinjer.
// Linjer inde i en template-streng over flere linjer (fx CSS) røres ikke.
export function slim(src) {
  const out = [];
  let inTpl = false;
  for (const line of src.split('\n')) {
    if (inTpl) out.push(line);
    else {
      const t = line.trim();
      if (t === '' || t.startsWith('//')) continue;
      out.push(t);
    }
    const ticks = (line.match(/(?<!\\)`/g) || []).length;
    if (ticks % 2) inTpl = !inTpl;
  }
  return out.join('\n');
}

// Pakker ES-moduler fra engine/ til ét script. Hvert modul får sit eget scope.
export function bundle(engineDir, entries) {
  const order = [];
  const seen = new Set();
  const visit = (name, chain) => {
    if (chain.includes(name)) throw new Error(`Cirkulær import: ${[...chain, name].join(' → ')}`);
    if (seen.has(name)) return;
    const src = fs.readFileSync(path.join(engineDir, `${name}.js`), 'utf8');
    for (const line of src.split('\n')) {
      const m = IMPORT.exec(line.trim());
      if (m) visit(m[2], [...chain, name]);
    }
    seen.add(name);
    order.push({ name, src });
  };
  for (const e of entries) visit(e, []);
  const parts = order.map(({ name, src }) => {
    const exports = [];
    const body = src
      .split('\n')
      .map((line) => {
        const m = IMPORT.exec(line.trim());
        if (m) {
          const names = m[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/\s+as\s+/, ': '));
          return `const { ${names.join(', ')} } = __${m[2]};`;
        }
        const ex = /^export\s+(?:async\s+)?(function|const|let|class)\s+([A-Za-z_$][\w$]*)/.exec(line);
        if (ex) {
          exports.push(ex[2]);
          return line.replace(/^export\s+/, '');
        }
        if (/^export\s/.test(line)) throw new Error(`engine/${name}.js: brug "export function/const navn", ikke: ${line.trim()}`);
        return line;
      })
      .join('\n');
    return `const __${name} = (() => {\n${slim(body)}\nreturn { ${exports.join(', ')} };\n})();`;
  });
  return parts.join('\n');
}

export function storyFile(root, name) {
  return path.join(roots(root).project, 'explainers', name, 'story.yaml');
}

// lang: beskedernes sprog (sprog=en eller BABAPAPA_LANG). Uden det følger de historien.
export function loadStory(r, name, reg, lang) {
  setLang(lang || 'da');
  const root = roots(r).project;
  const file = storyFile(root, name);
  if (!fs.existsSync(file)) return { errors: [m('notFound', path.relative(root, file), name)] };
  let raw;
  try {
    raw = parseYaml(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return { errors: [`${path.relative(root, file)}: ${e.message}`] };
  }
  return normalizeStory(raw, reg, { lang });
}

export function pageHtml({ title, description, fontsQuery, script, data, entry, mount = entry === 'catalog' ? 'mountCatalog' : 'mount', version = '0.0.0', lang = 'da' }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  // charset står først, så æ, ø og å også vises rigtigt, når filen åbnes direkte fra disken.
  // Siden har ikke sit eget <html> (artifacts lægger et skelet om), så sproget står på #app,
  // og runtime sætter det også på roden.
  return `<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="${esc(description)}">
<meta name="generator" content="babapapa-explainer ${esc(version)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fontsQuery}&display=swap">
<style>${CSS}</style>
<div id="app" class="app" lang="${esc(lang)}"></div>
<noscript><p style="padding:16px">${esc(ui(lang).noscript)}</p></noscript>
<script>
(function () {
${script}
__${entry}.${mount}({ doc: document, win: window }, ${json});
})();
</script>
`;
}

export function buildStory(root, name, opts = {}) {
  const R = roots(root);
  const reg = loadRegistry(R);
  const regErrors = validateRegistry(reg);
  if (regErrors.length) return { errors: regErrors };
  const res = loadStory(R, name, reg, opts.lang);
  if (res.errors.length) return { errors: res.errors };
  const story = res.story;
  if (opts.skin) {
    if (!reg.skins[opts.skin]) return { errors: [`Ukendt skin "${opts.skin}". Findes: ${Object.keys(reg.skins).join(', ')}`] };
    story.skin = opts.skin;
  }
  const data = { story, ...pickData(reg, res.used) };
  const html = pageHtml({
    title: story.titel,
    description: story.undertitel || story.titel,
    fontsQuery: reg.skins[story.skin].font.google,
    script: bundle(path.join(R.engine, 'engine'), ['runtime']),
    data,
    entry: 'runtime',
    version: readVersion(R.engine),
    lang: story.sprog,
  });
  const out = opts.out || path.join(R.project, 'dist', `${name}${opts.skin ? `-${opts.skin}` : ''}.html`);
  if (opts.write !== false) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    // Koordinatoversigten ved siden af (se også `babapapa koord`).
    fs.writeFileSync(out.replace(/\.html$/, '') + '.koord.txt', koordText(story, reg).text);
  }
  return { errors: [], html, out, bytes: Buffer.byteLength(html), story };
}
