// Én fælles, deterministisk mark. Samme frø giver samme mark i alle scener,
// så satellitkort, dronekort, jordkort og sprøjtekort passer sammen.

import { clamp, noise2 } from './util.js';

export function fieldData(seed, kol, raek) {
  const n1 = noise2(seed, 5);
  const n2 = noise2(seed + 101, 3.2);
  const n3 = noise2(seed + 202, 7);
  const cells = [];
  for (let y = 0; y < raek; y++) {
    for (let x = 0; x < kol; x++) {
      const ndvi = clamp(0.25 + 0.7 * n1(x, y));
      const ukrudt = clamp((n2(x, y) - 0.48) * 2.4);
      const jord = Math.min(3, Math.floor(n3(x, y) * 4));
      cells.push({ x, y, ndvi, ukrudt, jord });
    }
  }
  return cells;
}

// Sprøjtebehov 0-3: intet ukrudt = 0; ellers dosis efter ukrudtstryk og jordens lerindhold.
export function need(cell, taerskel) {
  if (cell.ukrudt <= taerskel) return 0;
  return 1 + (cell.jord >= 2 ? 1 : 0) + (cell.ukrudt > 0.8 ? 1 : 0);
}

export const ndviClass = (v) => Math.min(4, Math.floor(v * 5));

// Hvilke celler bliver sprøjtet, når hele marken er kørt over?
// styring: "fuld" = alt, "sektion" = hele sektionen hvis én celle har ukrudt, "dyse" = kun celler med ukrudt.
export function sprayMask(cells, kol, raek, styring, taerskel, sektion) {
  const hit = cells.map((c) => c.ukrudt > taerskel);
  if (styring === 'fuld') return cells.map(() => true);
  if (styring === 'dyse') return hit;
  const out = cells.map(() => false);
  for (let x = 0; x < kol; x++) {
    for (let y0 = 0; y0 < raek; y0 += sektion) {
      const ys = [];
      for (let y = y0; y < Math.min(raek, y0 + sektion); y++) ys.push(y);
      if (ys.some((y) => hit[y * kol + x])) for (const y of ys) out[y * kol + x] = true;
    }
  }
  return out;
}

export function sprayShare(seed, kol, raek, styring, taerskel, sektion = 3) {
  const cells = fieldData(seed, kol, raek);
  const m = sprayMask(cells, kol, raek, styring, taerskel, sektion);
  return m.filter(Boolean).length / m.length;
}
