// Koordinatoversigt: hvor står figurernes ankre og elementernes kasser i verden, trin for trin.
// Så kan man (eller en AI) skrive pile, ledninger og kamera uden at regne i hånden.
//   babapapa koord <navn> [scene]

import { stepStates, actorBox } from '../../engine/layout.js';
import { ELEMENTS } from '../../engine/elements.js';

const n = (v) => Math.round(v);
const pt = (p) => `(${n(p[0])}, ${n(p[1])})`;

function actorLine(a, s, lib) {
  if (a.figur) {
    const fig = lib.figures[a.figur];
    const f = s.flip ? -1 : 1;
    const ankre = Object.entries(fig.ankre).map(([k, v]) => `${k} ${pt([s.x + v[0] * s.skala * f, s.y + v[1] * s.skala * s.sy])}`);
    return `${a.id} (${a.figur}) fødder ${pt([s.x, s.y])} skala ${+s.skala.toFixed(2)}${s.flip ? ' spejlet' : ''}: ${ankre.join(', ') || 'ingen ankre'}`;
  }
  const b = actorBox(a, s, lib);
  const el = ELEMENTS[a.element];
  const ankre = el.ankre ? Object.entries(el.ankre(s)).map(([k, v]) => `${k} ${pt([s.x + v[0] * s.skala, s.y + v[1] * s.skala])}`) : [];
  return `${a.id} (${a.element}) ${pt([s.x, s.y])}${b ? ` kasse ${pt([b[0], b[1]])}-${pt([b[2], b[3]])}` : ''}${ankre.length ? `: ${ankre.join(', ')}` : ''}`;
}

// Tekst til terminalen og til dist/<navn>.koord.txt. Kun linjer, der ændrer sig fra trin til trin, gentages.
export function koordText(story, lib, sceneId) {
  const L = [`# Koordinater for "${story.titel}" (verden 1600 × 900, jorden ved y 700)`];
  const scenes = story.scener.filter((sc) => !sceneId || sc.id === sceneId);
  if (!scenes.length) return { error: `Scenen "${sceneId}" findes ikke. Scener: ${story.scener.map((s) => s.id).join(', ')}` };
  for (const sc of scenes) {
    L.push('', `## ${sc.id}${sc.titel ? `: ${sc.titel}` : ''} (baggrund ${sc.baggrund.type})`);
    const last = {};
    stepStates(sc, story).forEach((st, k) => {
      const lines = [];
      for (const a of sc.figurer) {
        const line = actorLine(a, st.actors[a.id], lib);
        if (last[a.id] !== line) lines.push(`  ${line}`);
        last[a.id] = line;
      }
      const cam = `kamera ${pt([st.cam.x, st.cam.y])} zoom ${+st.cam.zoom.toFixed(2)}`;
      if (last.$cam !== cam) lines.unshift(`  ${cam}`);
      last.$cam = cam;
      L.push(`trin ${k + 1}${lines.length ? '' : ': uændret'}`, ...lines);
    });
  }
  return { text: L.join('\n') + '\n' };
}
