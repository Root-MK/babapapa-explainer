// Kopierer skills fra skill/ til brugerens skills-mappe og skriver repoets sti ind,
// så skills kan bruges fra ethvert projekt.

import fs from 'node:fs';
import path from 'node:path';

export function installSkills(root, target) {
  const src = path.join(root, 'skill');
  const installed = [];
  for (const name of fs.readdirSync(src).sort()) {
    const from = path.join(src, name);
    if (!fs.statSync(from).isDirectory()) continue;
    const to = path.join(target, name);
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from)) {
      const text = fs.readFileSync(path.join(from, f), 'utf8').replaceAll('{{REPO}}', root.replace(/\\/g, '/'));
      fs.writeFileSync(path.join(to, f), text);
    }
    installed.push(name);
  }
  return installed;
}
