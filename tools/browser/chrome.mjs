// Minimal Chrome DevTools Protocol-klient uden afhængigheder (Node 22+ har WebSocket).
// Bruges af måling (maal), kontaktark (ark) og layout-tjek (tjek). Starter headless Chrome/Edge.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export function findChrome() {
  const p = CANDIDATES.find((c) => fs.existsSync(c));
  if (!p) throw new Error('Fandt ingen Chrome eller Edge. Sæt CHROME_PATH til browserens sti.');
  return p;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ width = 1280, height = 720, headless = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'explainer-chrome-'));
  const port = 9300 + Math.floor(Math.random() * 600);
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--allow-file-access-from-files',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    'about:blank',
  ];
  if (headless) args.unshift('--headless=new');
  // På CI-runnere (Linux-containere) kan Chromes sandkasse ikke starte.
  if (process.env.CI) args.unshift('--no-sandbox', '--disable-dev-shm-usage');
  // Synlig browser (rigtig GPU og vsync) placeres uden for skærmen, så den ikke forstyrrer.
  else args.unshift('--window-position=-3000,0', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows');
  const proc = spawn(findChrome(), args, { stdio: 'ignore' });
  let info;
  for (let i = 0; i < 100 && !info; i++) {
    await sleep(100);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      info = list.find((t) => t.type === 'page');
    } catch {
      // Browseren er ikke klar endnu.
    }
  }
  if (!info) {
    proc.kill();
    throw new Error('Chrome startede ikke');
  }
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      const { res, rej } = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) rej(new Error(`${msg.error.message} ${msg.error.data || ''}`));
      else res(msg.result);
    } else if (msg.method) for (const l of listeners) l(msg);
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = ++id;
      waiting.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const once = (method) => new Promise((res) => listeners.push((m) => m.method === method && res(m.params)));
  const errors = [];
  listeners.push((m) => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Performance.enable');

  const page = {
    send,
    errors,
    async size(w, h, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    },
    async open(file, explainer = true) {
      const loaded = once('Page.loadEventFired');
      await send('Page.navigate', { url: pathToFileURL(path.resolve(file)).href });
      await loaded;
      await sleep(300);
      // Startede explaineren ikke, er det den egentlige fejl, man vil se, ikke "__explainer is not defined".
      if (!explainer) return;
      const ok = await send('Runtime.evaluate', { expression: 'typeof __explainer', returnByValue: true });
      if (ok.result.value === 'undefined') throw new Error(`Siden kunne ikke starte: ${errors.join(' | ') || 'ingen fejl i konsollen (er filen bygget?)'}`);
    },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async metrics() {
      const { metrics } = await send('Performance.getMetrics');
      return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
    },
    // Kører fn under Chrome-tracing og returnerer sporingsbegivenhederne (raster, tabte billeder ...).
    async trace(fn, categories = ['cc', 'viz', 'benchmark', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame']) {
      const events = [];
      listeners.push((m) => m.method === 'Tracing.dataCollected' && events.push(...m.params.value));
      const done = once('Tracing.tracingComplete');
      await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: categories } });
      await fn();
      await send('Tracing.end');
      await done;
      return events;
    },
    async screenshot(file, clip) {
      const r = await send('Page.captureScreenshot', { format: file.endsWith('.jpg') ? 'jpeg' : 'png', quality: file.endsWith('.jpg') ? 80 : undefined, clip, captureBeyondViewport: !!clip });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    },
    async close() {
      try {
        await send('Browser.close');
      } catch {
        proc.kill();
      }
      await sleep(200);
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        // Windows holder nogle gange filer lidt endnu.
      }
    },
  };
  return page;
}
