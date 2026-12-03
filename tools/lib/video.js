// Video/GIF af en explainer: valg (flag) og billedplan. Selve optagelsen sker i tools/video.mjs.
//   format=gif|webm   bredde=800   trin=1-6   hold=1.2 (sek. pr. trin)   fps=10

export const FORMATS = ['gif', 'webm'];
export const VIEW = [1280, 720];

export function videoOptions(args) {
  const errors = [];
  const o = { navn: null, format: 'gif', bredde: 800, fra: 1, til: 6, hold: 1.2, flyt: 0.8, fps: 10 };
  for (const a of args) {
    const m = /^(\w+)=(.*)$/.exec(a);
    if (!m) {
      if (o.navn) errors.push(`Kun én explainer ad gangen (fik "${o.navn}" og "${a}")`);
      else o.navn = a;
      continue;
    }
    const [, k, v] = m;
    if (k === 'format') {
      if (FORMATS.includes(v)) o.format = v;
      else errors.push(`Ukendt format "${v}". Brug ${FORMATS.join(' eller ')}${v === 'webp' ? ' (animeret webp kan Chrome ikke optage)' : ''}`);
    } else if (k === 'trin') {
      const t = /^(\d+)(?:-(\d+))?$/.exec(v);
      if (!t || +t[1] < 1 || (t[2] && +t[2] < +t[1])) errors.push(`trin skal være fx 3 eller 1-6, ikke "${v}"`);
      else [o.fra, o.til] = [+t[1], +(t[2] || t[1])];
    } else if (['bredde', 'hold', 'flyt', 'fps'].includes(k)) {
      const n = Number(v);
      const lo = { bredde: 160, hold: 0, flyt: 0.1, fps: 1 }[k];
      const hi = { bredde: 1920, hold: 30, flyt: 10, fps: 30 }[k];
      if (!Number.isFinite(n) || n < lo || n > hi) errors.push(`${k} skal være et tal mellem ${lo} og ${hi}`);
      else o[k] = k === 'bredde' ? Math.round(n) : n;
    } else errors.push(`Ukendt flag "${k}". Brug format, bredde, trin, hold, flyt eller fps`);
  }
  if (!o.navn) errors.push('Angiv en explainer: npm run video -- <navn> [format=gif|webm] [bredde=800] [trin=1-6]');
  return { ...o, errors };
}

const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

// Billedplan: stå stille på hvert trin (hold), glid til det næste (flyt). Tiden (t, ms) går
// jævnt, så figurernes små bevægelser også spiller. ys er trinnenes scroll-positioner.
export function framePlan(ys, { fra, til, hold, flyt, fps }) {
  const pick = ys.slice(fra - 1, til);
  const dt = 1000 / fps;
  const out = [];
  const nHold = Math.max(1, Math.round(hold * fps));
  const nMove = Math.max(1, Math.round(flyt * fps));
  pick.forEach((y, i) => {
    if (i > 0) {
      const from = pick[i - 1];
      for (let f = 1; f <= nMove; f++) out.push({ y: Math.round(from + (y - from) * ease(f / nMove)), t: out.length * dt });
    }
    for (let f = 0; f < nHold; f++) out.push({ y, t: out.length * dt });
  });
  return { frames: out, steps: pick.length, delay: Math.round(100 / fps) };
}
