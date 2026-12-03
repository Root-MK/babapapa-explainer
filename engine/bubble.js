// Placering af talebobler og detaljebobler. Boblen vokser med teksten (CSS),
// her beregnes kun hvor den skal stå: inden for scenen, uden at dække fortællerteksten
// eller widgets (avoid), og med halen pegende mod figuren.

import { clamp } from './util.js';

const overlap = (l, t, w, h, o) => Math.max(0, Math.min(l + w, o.x + o.w) - Math.max(l, o.x)) * Math.max(0, Math.min(t + h, o.y + o.h) - Math.max(t, o.y));

export function placeBubble(ax, ay, w, hgt, W, H, avoid = [], gap = 18, margin = 8) {
  const fitL = (l) => clamp(l, margin, Math.max(margin, W - w - margin));
  const center = fitL(ax - w / 2);
  const lefts = [center];
  for (const o of avoid) lefts.push(fitL(o.x - w - margin), fitL(o.x + o.w + margin));
  let best = null;
  for (const below of [false, true]) {
    const ideal = below ? ay + gap : ay - hgt - gap;
    // Boblen holdes altid inde i billedet, også når figuren er uden for (kameraet er panoreret væk).
    const top = clamp(ideal, margin, Math.max(margin, H - hgt - margin));
    // Under ankeret dækker boblen figuren selv, så det er sidste udvej.
    const base = below ? 200 : Math.abs(top - ideal) * 6;
    for (const left of lefts) {
      let score = base + Math.abs(left - center) * 0.6;
      for (const o of avoid) score += overlap(left, top, w, hgt, o);
      if (!best || score < best.score) best = { score, left, top, below };
    }
  }
  const tail = clamp(ax - best.left, 16, Math.max(16, w - 16));
  return { left: best.left, top: best.top, tail, below: best.below };
}

// Let markdown til tekster: **fed**, *kursiv* og linjeskift. Alt andet escapes.
export function md(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
}
