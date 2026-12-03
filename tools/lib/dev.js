// Lokal forhåndsvisning: bygger historien ved hver forespørgsel og genindlæser
// siden automatisk, når historie, figurer, positurer, skind eller motor ændres.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { buildStory } from './build.js';
import { roots } from './roots.js';
import { esc } from '../../engine/util.js';

export function sourceVersion(root, name) {
  const R = roots(root);
  const lib = ['figures', 'poses', 'skins'];
  const dirs = [...['engine', ...lib].map((d) => path.join(R.engine, d)), ...(R.same ? [] : lib.map((d) => path.join(R.project, d))), path.join(R.project, 'explainers', name)];
  let max = 0;
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else max = Math.max(max, st.mtimeMs);
    }
  };
  for (const d of dirs) walk(d);
  return String(Math.round(max));
}

const RELOAD = `<script>(function(){var v=null;setInterval(function(){fetch('/__v').then(function(r){return r.text()}).then(function(t){if(v&&t!==v)location.reload();v=t}).catch(function(){})},800)})();</script>`;

export function errorPage(name, errors) {
  return `<title>Fejl i ${esc(name)}</title><style>body{font:16px/1.5 system-ui;padding:24px;max-width:60em;margin:auto;background:#fff6f4;color:#3a1d17}li{margin:.4em 0}</style><h1>Historien "${esc(name)}" kan ikke bygges</h1><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul><p>Siden opdaterer sig selv, når du gemmer.</p>`;
}

export function startDev(root, name, { port = 5177, skin } = {}) {
  const server = http.createServer((req, res) => {
    if (req.url === '/__v') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end(sourceVersion(root, name));
      return;
    }
    const r = buildStory(root, name, { skin, write: false });
    const body = r.errors.length ? errorPage(name, r.errors) : r.html;
    res.writeHead(r.errors.length ? 500 : 200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(body + RELOAD);
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const url = `http://127.0.0.1:${server.address().port}/`;
      resolve({ server, url, close: () => new Promise((ok) => server.close(ok)) });
    });
  });
}
