// Kopierer skills fra skills/ til brugerens skills-mappe (alternativ til plugin'et) og skriver
// motorens sti ind, så skills kan bruges fra ethvert projekt. Plugin'et udfylder selv
// ${CLAUDE_PLUGIN_ROOT}; her erstattes den (og det gamle {{REPO}}) med repoets sti.
// Hver skill får en .babapapa-version, så `babapapa version` kan se, om kopien er forældet.

import fs from 'node:fs';
import path from 'node:path';
import { readVersion } from './version.js';

export const VERSION_FILE = '.babapapa-version';

export function installSkills(root, target) {
  const src = path.join(root, 'skills');
  const repo = root.replace(/\\/g, '/');
  const version = readVersion(root);
  const installed = [];
  for (const name of fs.readdirSync(src).sort()) {
    const from = path.join(src, name);
    if (!fs.statSync(from).isDirectory()) continue;
    const to = path.join(target, name);
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from)) {
      const text = fs.readFileSync(path.join(from, f), 'utf8').replaceAll('{{REPO}}', repo).replaceAll('${CLAUDE_PLUGIN_ROOT}', repo);
      fs.writeFileSync(path.join(to, f), text);
    }
    fs.writeFileSync(path.join(to, VERSION_FILE), version + '\n');
    installed.push(name);
  }
  return installed;
}

// Versionen af en manuelt installeret skill, eller null hvis den ikke er installeret sådan.
export function installedVersion(target, name = 'explainer') {
  const f = path.join(target, name, VERSION_FILE);
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : null;
}
