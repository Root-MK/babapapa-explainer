// Ansigter tegnes af motoren, ikke af figuren. En figur angiver kun hvor ansigtet sidder,
// så alle figurer får de samme udtryk gratis.

import { h } from './vnode.js';
import { color } from './skin.js';

export const EXPRESSIONS = ['glad', 'neutral', 'begejstret', 'sur', 'ligeglad', 'overrasket', 'bekymret', 'taenksom'];

const line = (d, ink, w = 1.7) => h('path', { d, fill: 'none', stroke: ink, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const dot = (x, y, r, ink) => h('circle', { cx: x, cy: y, r, fill: ink });

// Hvert udtryk: øjne (blinker), bryn og mund. e = halv øjenafstand.
const PARTS = {
  glad: (e, ink) => ({ eyes: [dot(-e, 0, 2, ink), dot(e, 0, 2, ink)], brows: [], mouth: [line('M-4,7 Q0,11 4,7', ink)] }),
  neutral: (e, ink) => ({ eyes: [dot(-e, 0, 2, ink), dot(e, 0, 2, ink)], brows: [], mouth: [line('M-3,8 L3,8', ink)] }),
  begejstret: (e, ink) => ({
    eyes: [line(`M${-e - 2.2},1 Q${-e},-3 ${-e + 2.2},1`, ink, 1.9), line(`M${e - 2.2},1 Q${e},-3 ${e + 2.2},1`, ink, 1.9)],
    brows: [line(`M${-e - 2.5},-6 Q${-e},-8.5 ${-e + 2.5},-6`, ink, 1.4), line(`M${e - 2.5},-6 Q${e},-8.5 ${e + 2.5},-6`, ink, 1.4)],
    mouth: [h('path', { d: 'M-5,6 Q0,15 5,6 Z', fill: ink })],
  }),
  sur: (e, ink) => ({
    eyes: [dot(-e, 0.5, 2, ink), dot(e, 0.5, 2, ink)],
    brows: [line(`M${-e - 3},-5.5 L${-e + 2.5},-2.8`, ink, 1.9), line(`M${e + 3},-5.5 L${e - 2.5},-2.8`, ink, 1.9)],
    mouth: [line('M-4,10 Q0,6 4,10', ink)],
  }),
  ligeglad: (e, ink) => ({
    eyes: [line(`M${-e - 2.2},-0.4 L${-e + 2.2},-0.4`, ink, 1.6), dot(-e, 1, 1.4, ink), line(`M${e - 2.2},-0.4 L${e + 2.2},-0.4`, ink, 1.6), dot(e, 1, 1.4, ink)],
    brows: [line(`M${-e - 2.5},-4.5 L${-e + 2.5},-4.5`, ink, 1.3), line(`M${e - 2.5},-4.5 L${e + 2.5},-4.5`, ink, 1.3)],
    mouth: [line('M-3,8.6 L3,7.6', ink)],
  }),
  overrasket: (e, ink) => ({
    eyes: [dot(-e, 0, 2.7, ink), dot(e, 0, 2.7, ink)],
    brows: [line(`M${-e - 2.5},-7 Q${-e},-9.5 ${-e + 2.5},-7`, ink, 1.4), line(`M${e - 2.5},-7 Q${e},-9.5 ${e + 2.5},-7`, ink, 1.4)],
    mouth: [h('ellipse', { cx: 0, cy: 9, rx: 2.2, ry: 3, fill: ink })],
  }),
  bekymret: (e, ink) => ({
    eyes: [dot(-e, 0.5, 2, ink), dot(e, 0.5, 2, ink)],
    brows: [line(`M${-e - 3},-3.5 L${-e + 2.5},-6.5`, ink, 1.6), line(`M${e + 3},-3.5 L${e - 2.5},-6.5`, ink, 1.6)],
    mouth: [line('M-4,9.5 Q-2,7.5 0,9.5 Q2,11.5 4,9.5', ink, 1.5)],
  }),
  taenksom: (e, ink) => ({
    eyes: [dot(-e + 1, -1, 2, ink), dot(e + 1, -1, 2, ink)],
    brows: [line(`M${-e - 2.5},-5 L${-e + 2.5},-5`, ink, 1.3), line(`M${e - 2.5},-7 Q${e},-8.5 ${e + 2.5},-6.5`, ink, 1.3)],
    mouth: [line('M0,8.5 L4,7.4', ink)],
  }),
};

// spec: { ansigt: [x, y, skala], oejne: halv afstand, mund: false for dyr uden mund }
export function renderFace(spec, skin, pre) {
  const ink = color(skin, spec.farve || 'blaek');
  const [x, y, s = 1] = spec.ansigt;
  const e = spec.oejne || 5;
  return h(
    'g',
    { transform: `translate(${x},${y}) scale(${s})` },
    EXPRESSIONS.map((ex) => {
      const p = PARTS[ex](e, ink);
      return h(
        'g',
        { ref: `${pre}face:${ex}`, display: ex === 'glad' ? undefined : 'none' },
        h('g', { ref: `${pre}eyes:${ex}` }, p.eyes),
        spec.bryn === false ? null : p.brows,
        spec.mund === false ? null : p.mouth
      );
    })
  );
}
