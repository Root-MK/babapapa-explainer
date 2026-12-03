// Video af en explainer: kører den trin for trin i headless Chrome med låst tid og gemmer en
// animeret GIF (indbygget koder, ingen afhængigheder) eller en WebM (Chromes MediaRecorder).
//   npm run video -- chip                          dist/video/chip.gif, trin 1-6, 800 px bred
//   npm run video -- chip format=webm trin=2-9 bredde=640 hold=2
// Knapper, prikker og tempo skjules; tekstkortet og talebobler er med.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser/chrome.mjs';
import { buildStory } from './lib/build.js';
import { decodePng } from './lib/png.js';
import { encodeGif } from './lib/gif.js';
import { videoOptions, framePlan, VIEW } from './lib/video.js';

const R = { engine: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), project: process.cwd() };
const o = videoOptions(process.argv.slice(2).filter((a) => !a.startsWith('--')));
if (o.errors.length) {
  for (const e of o.errors) console.error(e);
  process.exit(1);
}
const b = buildStory(R, o.navn);
if (b.errors.length) {
  console.error(`${o.navn}: kunne ikke bygges`);
  for (const e of b.errors) console.error(`  - ${e}`);
  process.exit(1);
}

const HIDE = '.knapper,.nav,.tempo,.skind{visibility:hidden!important}';
const [W, H] = VIEW;
const scale = o.bredde / W;
const out = path.join(R.project, 'dist', 'video', `${o.navn}.${o.format}`);
fs.mkdirSync(path.dirname(out), { recursive: true });

const page = await launch({ width: W, height: H });
try {
  await page.size(W, H);
  await page.open(path.join(R.project, 'dist', `${o.navn}.html`));
  await page.eval(`__explainer.stop(); document.head.insertAdjacentHTML('beforeend', '<style>${HIDE}</style>'); true`);
  const ys = await page.eval('__explainer.stops().map((s) => s.y)');
  if (o.fra > ys.length) throw new Error(`${o.navn} har kun ${ys.length} trin`);
  const plan = framePlan(ys, { ...o, til: Math.min(o.til, ys.length) });
  console.log(`${o.navn}: trin ${o.fra}-${o.fra + plan.steps - 1}, ${plan.frames.length} billeder ...`);
  const shots = [];
  for (const f of plan.frames) {
    const sy = await page.eval(`scrollTo({ top: ${f.y}, behavior: 'instant' }); __explainer.frame(${f.t}); __explainer.frame(${f.t}); scrollY`);
    const r = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: sy, width: W, height: H, scale } });
    shots.push(r.data);
  }
  if (o.format === 'gif') {
    const imgs = shots.map((s) => decodePng(Buffer.from(s, 'base64')));
    const g = encodeGif(
      imgs.map((i) => i.data),
      { w: imgs[0].w, h: imgs[0].h, delay: plan.delay },
    );
    fs.writeFileSync(out, g.buf);
    console.log(`  ${path.relative(R.project, out)}: ${imgs[0].w}×${imgs[0].h}, ${g.frames} frames, ${(g.buf.length / 1e6).toFixed(2)} MB`);
  } else {
    // WebM: billederne tegnes på et lærred i takt, mens MediaRecorder optager det.
    await page.eval(`(() => {
      document.body.innerHTML = '';
      const c = document.createElement('canvas');
      c.width = ${Math.round(W * scale)}; c.height = ${Math.round(H * scale)};
      document.body.append(c);
      const rec = new MediaRecorder(c.captureStream(${o.fps}), { mimeType: 'video/webm', videoBitsPerSecond: 2.5e6 });
      const parts = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      window.__rec = { c, rec, parts };
      rec.start();
      return true;
    })()`);
    for (const s of shots) {
      await page.eval(`(async () => {
        const im = new Image();
        im.src = 'data:image/png;base64,${s}';
        await im.decode();
        __rec.c.getContext('2d').drawImage(im, 0, 0, __rec.c.width, __rec.c.height);
        await new Promise((r) => setTimeout(r, ${Math.round(1000 / o.fps)}));
        return true;
      })()`);
    }
    const data = await page.eval(`new Promise((res) => {
      __rec.rec.onstop = async () => {
        const buf = await new Blob(__rec.parts, { type: 'video/webm' }).arrayBuffer();
        let s = '';
        const u = new Uint8Array(buf);
        for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
        res(btoa(s));
      };
      __rec.rec.stop();
    })`);
    fs.writeFileSync(out, Buffer.from(data, 'base64'));
    console.log(`  ${path.relative(R.project, out)}: ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
  }
  for (const e of page.errors) console.log(`  - JavaScript-fejl: ${e}`);
  process.exitCode = page.errors.length ? 1 : 0;
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await page.close();
}
