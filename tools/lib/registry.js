// Indlæser biblioteket fra disken: skind, rigs (positurer) og figurer.

import fs from 'node:fs';
import path from 'node:path';
import { roots } from './roots.js';

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`Kan ikke læse ${file}: ${e.message}`);
  }
}

const list = (dir, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).sort() : []);

// Læser ét sæt skind, positurer og figurer ind i registret. Navne skal være unikke på tværs af
// motor og projekt: en projektfigur, der hedder det samme som en indbygget, giver en klar fejl.
function loadInto(reg, root, src) {
  const where = (x, dir) => `${x._src === 'projekt' ? 'projektets ' : ''}${dir}/${x._file}`;
  const add = (kind, dir, key, x) => {
    if (reg[kind][key]) throw new Error(`Navnet "${key}" findes to gange: ${where(reg[kind][key], dir)} og ${where(x, dir)}. Giv ${src === 'projekt' ? 'din egen' : 'den ene'} et andet navn.`);
    reg[kind][key] = x;
  };
  for (const f of list(path.join(root, 'skins'), '.json')) {
    const s = readJson(path.join(root, 'skins', f));
    Object.assign(s, { _file: f, _src: src });
    add('skins', 'skins', s.navn, s);
  }
  for (const f of list(path.join(root, 'poses'), '.json')) {
    const r = readJson(path.join(root, 'poses', f));
    Object.assign(r, { _file: f, _src: src });
    add('rigs', 'poses', r.rig, r);
  }
  const figDir = path.join(root, 'figures');
  const cats = fs.existsSync(figDir) ? fs.readdirSync(figDir).filter((d) => fs.statSync(path.join(figDir, d)).isDirectory()).sort() : [];
  for (const cat of cats) {
    for (const f of list(path.join(figDir, cat), '.fig.json')) {
      const fig = readJson(path.join(figDir, cat, f));
      Object.assign(fig, { _file: `${cat}/${f}`, _src: src });
      add('figures', 'figures', fig.navn, fig);
    }
  }
}

export function loadRegistry(root) {
  const R = roots(root);
  const reg = { root: R.engine, project: R.project, skins: {}, rigs: {}, figures: {} };
  loadInto(reg, R.engine, 'motor');
  if (!R.same) loadInto(reg, R.project, 'projekt');
  return reg;
}

// Data som en side har brug for: kun de figurer og rigs, der faktisk bruges.
export function pickData(reg, figNames) {
  const figures = {};
  const rigs = {};
  for (const n of figNames) {
    const { _file, _src, ...fig } = reg.figures[n];
    figures[n] = fig;
    if (reg.rigs[fig.rig]) {
      const { _file: _r, _src: _s, ...rig } = reg.rigs[fig.rig];
      rigs[fig.rig] = rig;
    }
  }
  const skins = {};
  for (const n in reg.skins) {
    const { _file, _src, ...s } = reg.skins[n];
    skins[n] = s;
  }
  return { figures, rigs, skins };
}
