// Versionen står i package.json og .claude-plugin/plugin.json. Begge holdes ens herfra,
// så plugin-opdateringer (som kun ser plugin.json) og npm altid er enige.

import fs from 'node:fs';
import path from 'node:path';

const PLUGIN = path.join('.claude-plugin', 'plugin.json');
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

export function readVersion(root) {
  const f = path.join(root, 'package.json');
  return fs.existsSync(f) ? readJson(f).version : '0.0.0';
}

export function nextVersion(v, kind) {
  if (SEMVER.test(kind)) return kind;
  const m = SEMVER.exec(v);
  if (!m) throw new Error(`Versionen "${v}" er ikke X.Y.Z`);
  const [a, b, c] = m.slice(1).map(Number);
  if (kind === 'major') return `${a + 1}.0.0`;
  if (kind === 'minor') return `${a}.${b + 1}.0`;
  if (kind === 'patch') return `${a}.${b}.${c + 1}`;
  throw new Error(`Skriv patch, minor, major eller en version som 0.2.0 (fik "${kind}")`);
}

// Skriver versionen i begge filer og fortæller, om CHANGELOG.md har et afsnit for den.
export function setVersion(root, kind) {
  const v = nextVersion(readVersion(root), kind);
  for (const rel of ['package.json', PLUGIN]) {
    const f = path.join(root, rel);
    if (!fs.existsSync(f)) continue;
    const j = readJson(f);
    j.version = v;
    fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n');
  }
  return { version: v, changelog: changelogHas(root, v) };
}

export function changelogHas(root, v) {
  const f = path.join(root, 'CHANGELOG.md');
  return fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(`## [${v}]`);
}

// Afvigelser mellem package.json og plugin.json (tom liste = i orden).
export function versionProblems(root) {
  const v = readVersion(root);
  const f = path.join(root, PLUGIN);
  if (!fs.existsSync(f)) return [];
  const p = readJson(f).version;
  return p === v ? [] : [`package.json har version ${v}, men .claude-plugin/plugin.json har ${p}. Kør: npm run version -- ${v}`];
}

// Det nyeste afsnit i CHANGELOG.md (til `babapapa version`, så skillen kan nævne nyheder).
export function changelogLatest(root) {
  const f = path.join(root, 'CHANGELOG.md');
  if (!fs.existsSync(f)) return '';
  const parts = fs.readFileSync(f, 'utf8').split(/^(?=## \[)/m).filter((p) => p.startsWith('## [') && !p.startsWith('## [Unreleased]'));
  return parts.length ? parts[0].trim() : '';
}
