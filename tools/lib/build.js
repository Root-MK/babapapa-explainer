// Bygger en explainer: historie + motor + de brugte figurer + skind → én selvstændig HTML-fil.
// Filen har ingen <html>/<head>/<body> og ingen eksterne kald ud over Google Fonts,
// så den både kan åbnes lokalt og publiceres som Claude-artifact.

import fs from 'node:fs';
import path from 'node:path';
import { parseYaml } from './yaml.js';
import { loadRegistry, pickData } from './registry.js';
import { validateRegistry } from './validate.js';
import { normalizeStory } from '../../engine/story.js';
import { CSS } from '../../engine/css.js';
import { esc } from '../../engine/util.js';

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
  return path.join(root, 'explainers', name, 'story.yaml');
}

export function loadStory(root, name, reg) {
  const file = storyFile(root, name);
  if (!fs.existsSync(file)) return { errors: [`Fandt ikke ${path.relative(root, file)}. Opret den med: npm run new -- ${name}`] };
  let raw;
  try {
    raw = parseYaml(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return { errors: [`${path.relative(root, file)}: ${e.message}`] };
  }
  return normalizeStory(raw, reg);
}

export function pageHtml({ title, description, fontsQuery, script, data, entry }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  // charset står først, så æ, ø og å også vises rigtigt, når filen åbnes direkte fra disken.
  return `<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fontsQuery}&display=swap">
<style>${CSS}</style>
<div id="app" class="app"></div>
<noscript><p style="padding:16px">Denne explainer kræver JavaScript.</p></noscript>
<script>
(function () {
${script}
__${entry}.${entry === 'catalog' ? 'mountCatalog' : 'mount'}({ doc: document, win: window }, ${json});
})();
</script>
`;
}

export function buildStory(root, name, opts = {}) {
  const reg = loadRegistry(root);
  const regErrors = validateRegistry(reg);
  if (regErrors.length) return { errors: regErrors };
  const res = loadStory(root, name, reg);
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
    script: bundle(path.join(root, 'engine'), ['runtime']),
    data,
    entry: 'runtime',
  });
  const out = opts.out || path.join(root, 'dist', `${name}${opts.skin ? `-${opts.skin}` : ''}.html`);
  if (opts.write !== false) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
  }
  return { errors: [], html, out, bytes: Buffer.byteLength(html), story };
}
