// Kasser om aktører i verden og automatisk placering af tekstkortet (tekstplads: auto).
// Alt regnes ved build ud fra figurernes rammer og trinenes sluttilstand, ikke i browseren.

import { bounds } from './figure.js';
import { prepareScene, sceneState, stepTarget } from './timeline.js';
import { computeVars } from './expr.js';
import { project } from './scenery.js';
import { clamp } from './util.js';

// Omtrentlige rammer for elementer, der ofte står frit og kan dækkes af tekstkortet.
const EL_BOX = {
  tekst: (p) => [String(p.tekst).length * p.str * 0.3, p.str * 0.6],
  taeller: (p) => [p.str * 2.5, p.str * 0.8],
  molekyle: (p) => [p.r * 3, p.r * 3],
  ring: (p) => [p.r, p.r],
  boks: (p) => [p.w / 2, p.h / 2],
  maaler: (p) => [p.r, p.r],
  port: () => [90, 50],
  kontakt: (p) => [p.laengde / 2, 20],
  cirkel: (p) => [p.r, p.r],
  tidslinje: (p) => [p.w / 2, 120],
  sammenlign: (p) => [p.w / 2, p.h / 2],
  tabel: (p) => [p.w / 2, ((p.raekker.length + 1) * p.str * 1.9) / 2],
};

// [x0, y0, x1, y1] i verden, eller null hvis aktøren er usynlig eller ikke kan måles.
export function actorBox(actor, s, lib) {
  if (s.alpha < 0.05 || s.vis < 0.05) return null;
  if (actor.figur) {
    const b = bounds(lib.figures[actor.figur]);
    const k = s.skala;
    const xs = [s.x + b[0] * k * (s.flip ? -1 : 1), s.x + b[2] * k * (s.flip ? -1 : 1)];
    return [Math.min(...xs), s.y + b[1] * k * s.sy, Math.max(...xs), s.y + b[3] * k * s.sy];
  }
  const f = EL_BOX[actor.element];
  if (!f) return null;
  const [hw, hh] = f(s).map((v) => v * s.skala);
  return [s.x - hw, s.y - hh, s.x + hw, s.y + hh];
}

// Hver scenes trin i sluttilstand: [{k, cam, actors}] (variabler med deres startværdi).
export function stepStates(scene, story) {
  const vars = computeVars(story.variabler, story.beregn);
  const prep = prepareScene(scene);
  return scene.trin.map((_, k) => sceneState(prep, scene, stepTarget(prep, scene, k), vars));
}

// Tekstkortets plads i billedet (andele af bredde og højde), som i css.js.
// Nede til højre løftes kortet over knapperne (▶ Auto, tempo, pile), som ligger fast i hjørnet.
export const CARD = { bund: [0.03, 0.74, 0.49, 0.96], top: [0.03, 0.04, 0.49, 0.26], hoejre: [0.51, 0.67, 0.97, 0.89], venstre: [0.03, 0.39, 0.49, 0.61] };

const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

// Vælger den side, hvor kortet dækker mindst af aktørerne i scenens trin. Ved lige: bund, top, hoejre, venstre.
export function autoTextPlace(scene, story, lib) {
  const cost = { bund: 0, top: 0, hoejre: 0, venstre: 0 };
  for (const st of stepStates(scene, story)) {
    for (const a of scene.figurer) {
      const b = actorBox(a, st.actors[a.id], lib);
      if (!b) continue;
      const [x0, y0] = project(st.cam, b[0], b[1]);
      const [x1, y1] = project(st.cam, b[2], b[3]);
      const box = [clamp(x0), clamp(y0), clamp(x1), clamp(y1)];
      for (const side in cost) cost[side] += overlap(box, CARD[side]);
    }
  }
  return Object.keys(cost).reduce((best, s) => (cost[s] < cost[best] - 1e-9 ? s : best), 'bund');
}
