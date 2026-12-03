// Indlæser biblioteket fra disken: skind, rigs (positurer) og figurer.

import fs from 'node:fs';
import path from 'node:path';

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`Kan ikke læse ${file}: ${e.message}`);
  }
}

const list = (dir, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).sort() : []);

export function loadRegistry(root) {
  const reg = { root, skins: {}, rigs: {}, figures: {} };
  for (const f of list(path.join(root, 'skins'), '.json')) {
    const s = readJson(path.join(root, 'skins', f));
    s._file = f;
    reg.skins[s.navn] = s;
  }
  for (const f of list(path.join(root, 'poses'), '.json')) {
    const r = readJson(path.join(root, 'poses', f));
    r._file = f;
    reg.rigs[r.rig] = r;
  }
  const figDir = path.join(root, 'figures');
  const cats = fs.existsSync(figDir) ? fs.readdirSync(figDir).filter((d) => fs.statSync(path.join(figDir, d)).isDirectory()).sort() : [];
  for (const cat of cats) {
    for (const f of list(path.join(figDir, cat), '.fig.json')) {
      const fig = readJson(path.join(figDir, cat, f));
      fig._file = `${cat}/${f}`;
      if (reg.figures[fig.navn]) throw new Error(`Figurnavnet "${fig.navn}" findes to gange: ${reg.figures[fig.navn]._file} og ${fig._file}`);
      reg.figures[fig.navn] = fig;
    }
  }
  return reg;
}

// Data som en side har brug for: kun de figurer og rigs, der faktisk bruges.
export function pickData(reg, figNames) {
  const figures = {};
  const rigs = {};
  for (const n of figNames) {
    const { _file, ...fig } = reg.figures[n];
    figures[n] = fig;
    if (reg.rigs[fig.rig]) {
      const { _file: _r, ...rig } = reg.rigs[fig.rig];
      rigs[fig.rig] = rig;
    }
  }
  const skins = {};
  for (const n in reg.skins) {
    const { _file, ...s } = reg.skins[n];
    skins[n] = s;
  }
  return { figures, rigs, skins };
}
