// Visuel regression: ét lille billede pr. trin sammenlignes med et godkendt billede (golden).
// Sammenligningen sker i blokke, så små forskelle i kantudglatning mellem styresystemer ikke
// tæller, mens en figur, der er flyttet eller har skiftet farve, gør.

import fs from 'node:fs';
import path from 'node:path';
import { roots } from './roots.js';

export const SIZE = [384, 216];
// blok: kantlængde i pixels. graense: gennemsnitlig forskel pr. farvekanal (0-255), før en blok
// tæller som ændret. maks: så mange ændrede blokke må et billede have.
export const TOLERANCE = { blok: 4, graense: 24, maks: 2 };

// a og b er RGBA-pixels (w × h). Returnerer antal ændrede blokke og en maske (RGBA), hvor
// ændrede blokke er røde og resten gennemsigtigt. Funktionen må ikke bruge noget udefra,
// fordi den også køres i browseren (som tekst).
export function compareRGBA(a, b, w, h, opt) {
  const { blok, graense } = opt;
  const mask = new Uint8ClampedArray(w * h * 4);
  let blokke = 0;
  for (let by = 0; by < h; by += blok) {
    for (let bx = 0; bx < w; bx += blok) {
      let sum = 0;
      let n = 0;
      for (let y = by; y < Math.min(by + blok, h); y++) {
        for (let x = bx; x < Math.min(bx + blok, w); x++) {
          const i = (y * w + x) * 4;
          sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
          n += 3;
        }
      }
      if (sum / n <= graense) continue;
      blokke++;
      for (let y = by; y < Math.min(by + blok, h); y++) {
        for (let x = bx; x < Math.min(bx + blok, w); x++) {
          const i = (y * w + x) * 4;
          mask[i] = 230;
          mask[i + 3] = 170;
        }
      }
    }
  }
  return { blokke, mask };
}

// Alle explainere i projektet (mapper i explainers/ med story.yaml), eller de valgte.
export function regressionTargets(root, picks = []) {
  const dir = path.join(roots(root).project, 'explainers');
  const all = fs.existsSync(dir) ? fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'story.yaml'))).sort() : [];
  const unknown = picks.filter((p) => !all.includes(p));
  if (unknown.length) return { names: [], errors: unknown.map((u) => `Fandt ikke explainers/${u}/story.yaml`) };
  return { names: picks.length ? picks : all, errors: [] };
}

export const goldenFile = (root, navn, scene, k) => path.join(roots(root).project, 'test', 'golden', navn, `${scene}-${k + 1}.png`);
export const diffFile = (root, navn, scene, k) => path.join(roots(root).project, 'dist', 'regression', navn, `${scene}-${k + 1}.png`);

// Goldens, der ikke længere svarer til et trin (scene omdøbt eller trin fjernet).
export function staleGoldens(root, navn, keep) {
  const dir = path.join(roots(root).project, 'test', 'golden', navn);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.png') && !keep.includes(f)).map((f) => path.join(dir, f));
}

// Samlet vurdering af ét trin.
export function verdict(res, opt = TOLERANCE) {
  if (res.mangler) return 'mangler';
  if (res.str) return 'stoerrelse';
  return res.blokke > opt.maks ? 'afviger' : 'ok';
}
