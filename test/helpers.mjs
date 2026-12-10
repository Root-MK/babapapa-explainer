import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from '../tools/lib/registry.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const reg = loadRegistry(ROOT);
export const skin = reg.skins.papirklip;
export const night = reg.skins.nattemark;

// Et skind med streg, så stregkoden også testes.
export const stroked = { ...skin, navn: 'test', streg: { farve: '#000', bredde: 2 }, skygge: 'ingen' };

export function tmpdir(prefix = 'bp-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Kopi af repoet (uden dist/test/node_modules) til tests, der skriver filer.
export function tmpRepo() {
  const dir = tmpdir();
  for (const d of ['engine', 'figures', 'poses', 'skins', 'explainers', 'skills']) {
    if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true });
  }
  return dir;
}

export const io = () => {
  const out = { logs: [], errors: [] };
  out.log = (m) => out.logs.push(m);
  out.error = (m) => out.errors.push(m);
  return out;
};
