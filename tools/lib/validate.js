// Validering af biblioteket. Alle fejl er på dansk og nævner fil og felt.

import { SHAPES, shapeKind, colorKeys } from '../../engine/figure.js';
import { validPoseValue } from '../../engine/pose.js';
import { SIDE_KEYS } from '../../engine/skin.js';
import { isObj, hint } from '../../engine/util.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const nums = (v, n) => Array.isArray(v) && v.length >= n && v.every(isNum);

function checkShape(s, where, err) {
  const kinds = SHAPES.filter((k) => k in s);
  if (kinds.length !== 1) {
    err(`${where}: en form skal have præcis én af ${SHAPES.join(', ')} (fandt ${kinds.length ? kinds.join(', ') : 'ingen'})`);
    return;
  }
  const k = shapeKind(s);
  const v = s[k];
  const ok = {
    rect: () => nums(v, 4),
    circle: () => nums(v, 3),
    ellipse: () => nums(v, 4),
    path: () => typeof v === 'string' && /^[Mm]/.test(v),
    poly: () => nums(v, 6) && v.length % 2 === 0,
    line: () => nums(v, 4),
    text: () => nums(v, 3) && typeof s.t === 'string',
  }[k]();
  if (!ok) err(`${where}: ugyldige værdier for "${k}"`);
  if (s.rot !== undefined && !nums(s.rot, 1)) err(`${where}: "rot" skal være [grader, cx, cy]`);
}

export function validateFigure(fig, reg, err) {
  const f = fig._file;
  const base = f.split('/').pop().replace('.fig.json', '');
  if (fig.navn !== base) err(`${f}: "navn" er "${fig.navn}", men filen hedder ${base}`);
  if (fig.kategori !== f.split('/')[0]) err(`${f}: "kategori" er "${fig.kategori}", men filen ligger i ${f.split('/')[0]}/`);
  if (!fig.beskrivelse) err(`${f}: mangler "beskrivelse"`);
  if (!isNum(fig.hoejde)) err(`${f}: "hoejde" skal være et tal`);
  const rig = reg.rigs[fig.rig];
  if (fig.rig !== 'ingen' && !rig) err(`${f}: ukendt rig "${fig.rig}".${hint(fig.rig, Object.keys(reg.rigs))}`);
  if (!isObj(fig.ankre)) err(`${f}: "ankre" skal være et objekt`);
  else for (const a in fig.ankre) if (!nums(fig.ankre[a], 2)) err(`${f}: anker "${a}" skal være [x, y]`);
  if (!Array.isArray(fig.dele) || !fig.dele.length) {
    err(`${f}: "dele" skal være en ikke-tom liste`);
    return;
  }
  const seen = new Set();
  const walk = (entries, where) => {
    entries.forEach((e, i) => {
      const w = `${where}[${i}]`;
      if (!isObj(e)) return err(`${f} ${w}: skal være et objekt`);
      if (e.id !== undefined) {
        if (seen.has(e.id)) err(`${f}: leddet "${e.id}" findes to gange`);
        seen.add(e.id);
        if (fig.rig === 'ingen') err(`${f}: rig "ingen" må ikke have led, men har "${e.id}"`);
        else if (rig && !rig.led.includes(e.id)) err(`${f}: leddet "${e.id}" findes ikke i rig "${fig.rig}".${hint(e.id, rig.led)}`);
        if (!nums(e.o, 2)) err(`${f}: leddet "${e.id}" mangler omdrejningspunkt "o": [x, y]`);
        if (!Array.isArray(e.indhold)) err(`${f}: leddet "${e.id}" mangler "indhold"`);
        else walk(e.indhold, `${w}.${e.id}`);
      } else if (e.ansigt !== undefined) {
        if (!nums(e.ansigt, 2)) err(`${f} ${w}: "ansigt" skal være [x, y, skala]`);
      } else checkShape(e, `${f} ${w}`, err);
    });
  };
  walk(fig.dele, 'dele');
  const skins = Object.values(reg.skins);
  for (const k of colorKeys(fig)) {
    for (const s of skins) if (!(k in s.farver)) err(`${f}: farven "${k}" findes ikke i skindet "${s.navn}".${hint(k, Object.keys(s.farver))}`);
  }
}

export function validateRig(rig, err) {
  const f = rig._file;
  if (`${rig.rig}.json` !== f) err(`poses/${f}: "rig" er "${rig.rig}", men filen hedder ${f}`);
  if (!Array.isArray(rig.led) || !rig.led.every((x) => typeof x === 'string')) {
    err(`poses/${f}: "led" skal være en liste af navne`);
    return;
  }
  if (!isObj(rig.positurer)) {
    err(`poses/${f}: "positurer" skal være et objekt`);
    return;
  }
  for (const p in rig.positurer) {
    for (const j in rig.positurer[p]) {
      if (j !== 'bob' && !rig.led.includes(j)) err(`poses/${f}: positur "${p}" bruger ukendt led "${j}".${hint(j, rig.led)}`);
      if (!validPoseValue(rig.positurer[p][j])) err(`poses/${f}: positur "${p}", led "${j}" har en ugyldig værdi`);
    }
  }
}

export function validateSkins(skins, err) {
  const all = Object.values(skins);
  if (!all.length) err('skins/: der skal være mindst ét skind');
  const keys = new Set(all.flatMap((s) => Object.keys(s.farver || {})));
  for (const s of all) {
    if (`${s.navn}.json` !== s._file) err(`skins/${s._file}: "navn" er "${s.navn}", men filen hedder ${s._file}`);
    if (!isObj(s.farver)) {
      err(`skins/${s._file}: mangler "farver"`);
      continue;
    }
    for (const k of keys) if (!(k in s.farver)) err(`skins/${s._file}: mangler farven "${k}", som et andet skind har`);
    for (const k of SIDE_KEYS) if (!s.side || !(k in s.side)) err(`skins/${s._file}: "side" mangler "${k}"`);
    if (!s.font || !s.font.display || !s.font.tekst) err(`skins/${s._file}: "font" skal have "display" og "tekst"`);
  }
}

export function validateRegistry(reg) {
  const errors = [];
  const err = (m) => errors.push(m);
  validateSkins(reg.skins, err);
  for (const r of Object.values(reg.rigs)) validateRig(r, err);
  for (const fig of Object.values(reg.figures)) validateFigure(fig, reg, err);
  return errors;
}

// Advarsel (ikke en fejl): figurer uden engelsk beskrivelse til CATALOG.md.
export const missingEnglish = (reg) => Object.values(reg.figures).filter((f) => !f.description_en).map((f) => f.navn).sort();
