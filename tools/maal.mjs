// Måler hvor hurtigt en bygget explainer renderer, mens den scrolles igennem med en ægte
// scroll-gestus i headless Chrome. Brug: npm run maal -- <navn> [--mobil] [--cpu 4] [--gem etiket]
//
// Tallene: billeder pr. sekund, andel hak (billeder over 25 ms), lange billeder (LoAF) og
// hovedtrådens tid pr. billede fordelt på script, stil/layout og resten (maling m.m.).

import fs from 'node:fs';
import path from 'node:path';
import { launch } from './browser/chrome.mjs';
import { parseArgs } from './lib/cli.js';

const { pos, flags } = parseArgs(process.argv.slice(2));
// mobil og gpu kan også skrives uden bindestreger (PowerShell lader npm æde --flag).
const words = ['mobil', 'gpu'];
const names = pos.filter((x) => !words.includes(x)).length ? pos.filter((x) => !words.includes(x)) : ['praecisionssproejtning'];
if (pos.includes('gpu')) flags.gpu = true;
const mobil = !!flags.mobil || pos.includes('mobil');
const cpu = Number(flags.cpu || (mobil ? 4 : 1));

const PROBE = `(() => {
  const S = (window.__maal = { t: [], loaf: [] });
  const tick = (t) => { S.t.push(t); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) S.loaf.push({ d: e.duration, b: e.blockingDuration, r: e.renderStart ? e.duration - (e.renderStart - e.startTime) : 0 }); })
      .observe({ type: 'long-animation-frame', buffered: false });
  } catch (e) {}
  return true;
})()`;

const stats = (S, ms) => {
  const d = S.t.slice(1).map((t, i) => t - S.t[i]).sort((a, b) => a - b);
  const q = (p) => d[Math.min(d.length - 1, Math.floor(d.length * p))] || 0;
  return {
    fps: Math.round((d.length / ms) * 1000),
    p50: +q(0.5).toFixed(1),
    p95: +q(0.95).toFixed(1),
    max: +(d[d.length - 1] || 0).toFixed(1),
    hak: +((d.filter((x) => x > 25).length / Math.max(1, d.length)) * 100).toFixed(1),
    loaf: S.loaf.length,
    loafMs: Math.round(S.loaf.reduce((a, e) => a + e.d, 0)),
  };
};

async function run(page, name) {
  const file = path.join('dist', `${name}.html`);
  if (!fs.existsSync(file)) throw new Error(`${file} findes ikke. Byg først: npm run build -- ${name}`);
  await page.open(file);
  await page.eval(PROBE);
  const H = await page.eval('document.documentElement.scrollHeight - innerHeight');
  const m0 = await page.metrics();
  const t0 = Date.now();
  // Scroll ned i bidder som et menneske med musehjul/trackpad: 1600 px/s.
  for (let y = 0; y < H; y += 3000) {
    await page.send('Input.synthesizeScrollGesture', { x: 300, y: 300, yDistance: -Math.min(3000, H - y), speed: 1600, gestureSourceType: 'mouse', repeatCount: 1 });
  }
  const ms = Date.now() - t0;
  const m1 = await page.metrics();
  const S = await page.eval('window.__maal');
  const frames = Math.max(1, S.t.length - 1);
  const per = (k) => +(((m1[k] - m0[k]) * 1000) / frames).toFixed(2);
  const scroll = { ...stats(S, ms), scriptMs: per('ScriptDuration'), stilLayoutMs: +(per('RecalcStyleDuration') + per('LayoutDuration')).toFixed(2), opgaveMs: per('TaskDuration') };

  // Trin-skift med piletasten: 12 tryk med pause, som når man præsenterer.
  await page.eval('scrollTo({top: 0, behavior: "instant"})');
  await page.eval('window.__maal.t = []; window.__maal.loaf = []; true');
  const k0 = Date.now();
  for (let i = 0; i < 12; i++) {
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
    await new Promise((r) => setTimeout(r, 900));
  }
  const taster = stats(await page.eval('window.__maal'), Date.now() - k0);
  // Musehjul: 25 hak à 100 px med 70 ms mellemrum, som et rigtigt hjul. Vi følger den viste
  // fremdrift i scenen hvert billede. Ryk = billeder hvor intet bevæger sig midt i en bevægelse,
  // og største spring = største ændring på ét billede (i % af scenen).
  await page.eval(`(() => { const rec = __explainer.S.recs[1]; const r = rec.el.getBoundingClientRect(); scrollTo({ top: r.top + scrollY, behavior: 'instant' }); return true; })()`);
  await new Promise((r) => setTimeout(r, 400));
  await page.eval(`(() => { const S = (window.__hjul = []); const api = __explainer; const tick = () => { const rec = api.S.recs[1]; const r = rec.el.getBoundingClientRect(); const raw = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); S.push(rec.pShow ?? raw); if (S.length < 2000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); return true; })()`);
  for (let i = 0; i < 25; i++) {
    await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 300, y: 300, deltaX: 0, deltaY: 100 });
    await new Promise((r) => setTimeout(r, 70));
  }
  await new Promise((r) => setTimeout(r, 500));
  const P = await page.eval('window.__hjul.splice(0)');
  const d = P.slice(1).map((v, i) => Math.abs(v - P[i]));
  const first = d.findIndex((x) => x > 0);
  let last = d.length - 1;
  while (last > 0 && d[last] === 0) last--;
  const span = d.slice(first, last + 1);
  const hjul = {
    billeder: span.length,
    ryk: +((span.filter((x) => x === 0).length / Math.max(1, span.length)) * 100).toFixed(1),
    stoersteSpring: +((Math.max(0, ...span) || 0) * 100).toFixed(2),
  };
  const info = await page.eval(`({ noder: document.querySelectorAll('*').length, filtre: document.querySelectorAll('[filter]').length })`);
  return { navn: name, mobil, cpu, ...info, scroll, taster, hjul, fejl: page.errors.slice() };
}

const page = await launch({ headless: !flags.gpu });
try {
  if (mobil) await page.size(390, 844, true);
  else await page.size(1280, 720);
  if (cpu > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const out = [];
  for (const n of names) out.push(await run(page, n));
  for (const r of out) {
    console.log(`\n${r.navn} ${r.mobil ? '(mobil' : '(desktop'}, cpu x${r.cpu}) noder ${r.noder}, filtre ${r.filtre}${r.fejl.length ? `, FEJL: ${r.fejl.join(' | ')}` : ''}`);
    for (const [k, s] of [['scroll', r.scroll], ['taster', r.taster]]) {
      console.log(`  ${k.padEnd(7)} ${String(s.fps).padStart(3)} fps  p50 ${s.p50} ms  p95 ${s.p95} ms  max ${s.max} ms  hak ${s.hak} %  lange billeder ${s.loaf} (${s.loafMs} ms)${s.scriptMs !== undefined ? `  pr. billede: script ${s.scriptMs} ms, stil+layout ${s.stilLayoutMs} ms, hovedtråd i alt ${s.opgaveMs} ms` : ''}`);
    }
    console.log(`  hjul    ryk ${r.hjul.ryk} % af billederne står stille midt i bevægelsen, største spring ${r.hjul.stoersteSpring} % af scenen på ét billede`);
  }
  if (flags.gem) {
    fs.mkdirSync('dist/maal', { recursive: true });
    const f = path.join('dist/maal', `${flags.gem}${mobil ? '-mobil' : ''}.json`);
    fs.writeFileSync(f, JSON.stringify(out, null, 2));
    console.log(`\nGemt: ${f}`);
  }
} finally {
  await page.close();
}
