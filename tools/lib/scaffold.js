// Opretter en ny historie eller en ny figur ud fra en skabelon, så man aldrig starter fra blankt.

import fs from 'node:fs';
import path from 'node:path';

export const STORY_TEMPLATE = (name) => `titel: ${name}
undertitel: Én sætning om hvad seeren lærer.
intro: Kort indledning, der vises over første scene.

scener:
  - id: start
    titel: Første scene
    baggrund: mark
    figurer:
      - id: bo
        figur: landmand
        x: 600
        skala: 1.6
    trin:
      - tekst: Skriv det første trin her.
        bo: {positur: vink, siger: "Hej!"}
      - tekst: Og det næste trin her.
        bo: {x: 900, positur: gaa}
`;

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

export function newStory(root, name) {
  if (!SLUG.test(name)) return { error: `Navnet "${name}" må kun indeholde små bogstaver, tal og bindestreg (fx "kvaelstof-i-marken")` };
  const dir = path.join(root, 'explainers', name);
  const file = path.join(dir, 'story.yaml');
  if (fs.existsSync(file)) return { error: `explainers/${name}/story.yaml findes allerede` };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, STORY_TEMPLATE(name));
  return { file };
}

export function newFigure(root, kategori, name, rig) {
  if (!SLUG.test(name) || !SLUG.test(kategori)) return { error: 'Kategori og navn må kun indeholde små bogstaver, tal og bindestreg' };
  const file = path.join(root, 'figures', kategori, `${name}.fig.json`);
  if (fs.existsSync(file)) return { error: `figures/${kategori}/${name}.fig.json findes allerede` };
  const fig = {
    navn: name,
    kategori,
    rig: rig || 'ingen',
    beskrivelse: 'Beskriv figuren i én sætning.',
    hoejde: 100,
    ankre: { top: [0, -100] },
    dele: [{ rect: [-40, -100, 80, 100, 16], c: 'panel2' }],
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(fig, null, 2) + '\n');
  return { file };
}
