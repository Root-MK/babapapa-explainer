// Gennemgår alle trin i en bygget explainer i headless Chrome:
//   npm run tjek -- <navn> [--mobil]    finder layoutfejl uden skærmbilleder (billigt for agenter)
//   npm run ark  -- <navn> [--mobil]    + kontaktark: alle trin som små billeder, 12 pr. ark
// Arkene gemmes i dist/ark/<navn>-1.jpg, -2.jpg ... Et ark kan ses med ét skærmbillede-opslag.
// Afslutter med kode 1, hvis tjekket finder fejl.

import fs from 'node:fs';
import path from 'node:path';
import { launch } from './browser/chrome.mjs';
import { parseArgs } from './lib/cli.js';
import { loadStory } from './lib/build.js';
import { loadRegistry } from './lib/registry.js';
import { lintStory } from './lib/lint.js';
import { m } from '../engine/messages.js';
import { fileURLToPath } from 'node:url';

// Motoren ligger over denne fil; historier og dist/ ligger i projektet (mappen, der køres fra).
const R = { engine: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), project: process.cwd() };

const { pos, flags } = parseArgs(process.argv.slice(2));
// Første ord kan være tilstanden (package.json bruger "tjek" og "ark"), så navnet aldrig
// forveksles med en værdi til et flag.
const mode = pos[0] === 'ark' || flags.ark ? 'ark' : 'tjek';
// "mobil" kan også skrives uden bindestreger (PowerShell lader npm æde --mobil).
const names = pos.filter((x, i) => !(i === 0 && (x === 'ark' || x === 'tjek')) && x !== 'mobil' && x !== 'stor');
if (!names.length) {
  console.error(`Angiv en historie: npm run ${mode} -- <navn>`);
  process.exit(1);
}
const mobil = !!flags.mobil || pos.includes('mobil');
// Beskedernes sprog: sprog=en, BABAPAPA_LANG eller historiens eget.
const lang = flags.sprog || process.env.BABAPAPA_LANG;
const W = mobil ? 390 : 1280;
const H = mobil ? 844 : 720;

// Kører i siden: hop til trin k i scene i, tegn med det samme og mål layoutet.
const STEP = `(i, k) => {
  const api = __explainer;
  const rec = api.S.recs[i];
  const r0 = rec.el.getBoundingClientRect();
  const span = r0.height - innerHeight;
  const b = rec.prep.bounds;
  const st = rec.sc.trin[k];
  const p = b[k] + (b[k + 1] - b[k]) * Math.min(0.92, st.overgang + 0.12);
  scrollTo({ top: r0.top + scrollY + p * span, behavior: 'instant' });
  for (let n = 0; n < 3; n++) api.frame(performance.now() + n * 16);
  const fr = rec.frame.getBoundingClientRect();
  const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
  const area = (a, o) => Math.max(0, Math.min(a.r, o.r) - Math.max(a.x, o.x)) * Math.max(0, Math.min(a.b, o.b) - Math.max(a.y, o.y));
  const problems = [];
  const boxes = [rec.card, ...Object.values(rec.widgets)].filter((e) => !e.hidden).map(R).filter((o) => o.w > 0);
  const mobilLayout = getComputedStyle(rec.el.querySelector('.caption')).position === 'static';
  for (const id in rec.bubbles) {
    const el = rec.bubbles[id];
    if (el.hidden) continue;
    const bb = R(el);
    if (bb.y < fr.top - 1 || bb.b > fr.bottom + 1 || bb.x < fr.left - 1 || bb.r > fr.right + 1) problems.push(['bubbleOut', id]);
    for (const o of boxes) if (area(bb, o) > 4) problems.push(['bubbleUnder', id]);
  }
  const frR = R(rec.frame);
  const frameArea = frR.w * frR.h;
  for (const inst of rec.insts) {
    const s = rec.st.actors[inst.id];
    if (s.alpha < 0.05 || (typeof s.vis === 'number' && s.vis < 0.05)) continue;
    const el = rec.refs[inst.pre + 'root'];
    if (Number(el.getAttribute('opacity')) < 0.05) continue;
    const bb = R(el.firstChild);
    if (bb.w * bb.h < 4) continue;
    // Store elementer (kort, baggrundsbokse) må gerne ligge bag teksten. Små elementer (tal, tekst,
    // molekyler, porte, målere) må højst være 20 % dækket, figurer højst 35 %.
    if (!inst.fig && bb.w * bb.h > 0.15 * frameArea) continue;
    const vis = area(bb, frR);
    if (vis < 1) continue;
    const limit = inst.fig ? 0.35 : 0.2;
    if (!mobilLayout) for (const o of boxes) {
      const hid = area(bb, o) / vis;
      if (hid > limit) problems.push([inst.fig ? 'figCovered' : 'elCovered', inst.id, Math.round(hid * 100)]);
    }
  }
  if (!rec.card.hidden && !mobilLayout && R(rec.card).h > fr.height * 0.48) problems.push(['cardTall']);
  return { scene: rec.sc.id, k, problems };
}`;

async function walk(page, name, shots) {
  const file = path.join('dist', `${name}.html`);
  if (!fs.existsSync(file)) throw new Error(`${file} findes ikke. Byg først: npm run build -- ${name}`);
  await page.open(file);
  // navn=værdi på kommandolinjen sætter variabler, fx salt=9 for at se skyderens yderpunkt.
  for (const [k, v] of Object.entries(flags)) if (!['ark', 'mobil', 'stor', 'sprog'].includes(k)) await page.eval(`__explainer.setVar(${JSON.stringify(k)}, ${JSON.stringify(v !== '' && !isNaN(v) ? Number(v) : v)}), true`);
  // Først sporet med standardvalgene, derefter hvert andet valg i hvert spor, så scener med
  // "kun:" også bliver gennemgået. Hvert spor sættes tilbage, før det næste prøves.
  const plan = await page.eval(`__explainer.S.recs.map((r, i) => r.el.hidden ? null : [i, r.sc.trin.length, null]).filter(Boolean)`);
  const spor = await page.eval(`__explainer.S.recs.flatMap((r) => r.sc.trin.map((t) => t.widget)).filter((w) => w && w.type === 'spor').map((w) => [w.var, w.valg.map((v) => v.vaerdi)])`);
  const seen = new Set(plan.map((x) => x[0]));
  for (const [v, vals] of spor) {
    const base = await page.eval(`__explainer.S.base[${JSON.stringify(v)}]`);
    for (const val of vals) {
      if (val === base) continue;
      const extra = await page.eval(`(() => { const api = __explainer; api.setVar(${JSON.stringify(v)}, ${JSON.stringify(val)}); const r = api.S.recs.map((r, i) => r.el.hidden ? null : [i, r.sc.trin.length]).filter(Boolean); api.setVar(${JSON.stringify(v)}, ${JSON.stringify(base)}); return r; })()`);
      for (const [i, n] of extra) if (!seen.has(i)) {
        seen.add(i);
        plan.push([i, n, [v, val, base]]);
      }
    }
  }
  const out = [];
  for (const [i, n, valg] of plan) {
    if (valg) await page.eval(`__explainer.setVar(${JSON.stringify(valg[0])}, ${JSON.stringify(valg[1])}), true`);
    for (let k = 0; k < n; k++) {
      const res = await page.eval(`(${STEP})(${i}, ${k})`);
      if (shots) {
        await new Promise((r) => setTimeout(r, 60));
        const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
        res.img = shot.data;
      }
      if (valg) res.scene += ` (${valg[0]}=${valg[1]})`;
      out.push(res);
    }
    if (valg) await page.eval(`__explainer.setVar(${JSON.stringify(valg[0])}, ${JSON.stringify(valg[2])}), true`);
  }
  return out;
}

async function sheets(page, name, steps) {
  fs.mkdirSync('dist/ark', { recursive: true });
  // stor: 6 trin pr. ark i dobbelt størrelse, til små detaljer som ansigter og tal.
  const stor = !!flags.stor || pos.includes('stor');
  const per = stor ? 6 : 12;
  const cols = stor ? (mobil ? 3 : 2) : mobil ? 6 : 4;
  const tw = (mobil ? 195 : 320) * (stor ? 2 : 1);
  const th = (mobil ? 422 : 180) * (stor ? 2 : 1);
  const files = [];
  for (let s = 0; s < steps.length; s += per) {
    const part = steps.slice(s, s + per);
    const html = `<style>body{margin:0;background:#222;font:600 12px system-ui;color:#fff}.g{display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:6px;padding:6px}.c{position:relative}.c img{width:${tw}px;height:${th}px;display:block}.c b{position:absolute;left:4px;bottom:4px;background:#000c;padding:1px 5px;border-radius:4px}.c.fejl{outline:3px solid #f44}</style><div class="g">${part
      .map((x) => `<div class="c${x.problems.length ? ' fejl' : ''}"><img src="data:image/jpeg;base64,${x.img}"><b>${x.scene} · ${m('step', x.k + 1)}</b></div>`)
      .join('')}</div>`;
    const tmp = path.resolve('dist/ark/_ark.html');
    fs.writeFileSync(tmp, html);
    const rows = Math.ceil(part.length / cols);
    await page.size(cols * (tw + 6) + 6, rows * (th + 6) + 6);
    await page.open(tmp, false);
    const f = path.join('dist/ark', `${name}${mobil ? '-mobil' : ''}-${s / per + 1}.jpg`);
    await page.screenshot(f);
    files.push(f);
    fs.rmSync(tmp);
  }
  return files;
}

const page = await launch();
let bad = 0;
try {
  for (const name of names) {
    await page.size(W, H, mobil);
    const steps = await walk(page, name, mode === 'ark');
    const probs = steps.filter((x) => x.problems.length);
    // Råd uden browser (målgruppe, tekstlængde, trin uden bevægelse, scener uden figurer). Indlæsningen
    // sætter også sproget, så resten skrives på historiens sprog (eller sprog=...).
    const raad = lintStory(loadStory(R, name, loadRegistry(R), lang).story);
    console.log(m('tjekSummary', name, steps.length, mobil, probs.length, page.errors.length));
    for (const x of probs) for (const p of [...new Set(x.problems.map((c) => m(...c)))]) console.log(`  - ${x.scene}, ${m('step', x.k + 1)}: ${p}`);
    for (const e of page.errors) console.log(`  - ${m('jsError', e)}`);
    for (const r of raad) console.log(`  - ${m('advice', r)}`);
    bad += probs.length + page.errors.length + raad.length;
    page.errors.length = 0;
    if (mode === 'ark') for (const f of await sheets(page, name, steps)) console.log(`  ark: ${f}`);
  }
} finally {
  await page.close();
}
process.exit(bad ? 1 : 0);
