// To rødder: motoren (plugin eller repo med engine/, figures/, poses/, skins/) og
// projektet (brugerens mappe med explainers/, dist/ og valgfri egne figurer, positurer og skind).
// Funktionerne i tools/lib tager enten én sti (motor og projekt er samme mappe) eller {engine, project}.

import path from 'node:path';

export function roots(r) {
  const o = typeof r === 'string' ? { engine: r, project: r } : r;
  return { engine: o.engine, project: o.project, same: path.resolve(o.engine) === path.resolve(o.project) };
}
