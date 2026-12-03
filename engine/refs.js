// Henvisninger til figurer: i stedet for at regne koordinater i hånden kan et punkt skrives
// som "bat.plus" (figur-id og anker), "chip" (figurens midte) eller {ved: "bat.plus", dx: 0, dy: -20}.
// Ved build bliver de til {'@': id, a: [ax, ay], dx, dy}, hvor a er ankeret i figurens egne
// koordinater. Ved kørsel regnes de om til verdenspunkter ud fra figurens aktuelle x, y, skala
// og flip, så pile og ledninger følger med, når figurer bevæger sig.

import { isObj, hint } from './util.js';
import { m } from './messages.js';
import { ELEMENTS } from './elements.js';

// Elementparametre, der er ét punkt, og parametre, der er en liste af punkter.
export const POINT_PARAMS = { pil: ['fra', 'til'], boelge: ['fra', 'til'] };
export const LIST_PARAMS = { sti: ['punkter'], flow: ['punkter'] };

export const isRef = (v) => isObj(v) && typeof v['@'] === 'string';

const REF = /^([A-Za-zæøåÆØÅ_][\wæøåÆØÅ-]*)(?:\.([\wæøåÆØÅ-]+))?$/;

// Kan værdien være en henvisning? (en streng, der ikke er et udtryk, eller {ved: ...})
const refLike = (v) => (typeof v === 'string' && v[0] !== '=') || (isObj(v) && 'ved' in v);

// Gør en henvisning klar ved build. scope = {byId, lib}. Fejl meldes med err.
export function parseRef(v, scope, where, err) {
  if (!refLike(v)) return v;
  const src = typeof v === 'string' ? v : v.ved;
  const dx = isObj(v) ? v.dx || 0 : 0;
  const dy = isObj(v) ? v.dy || 0 : 0;
  if (isObj(v) && (typeof dx !== 'number' || typeof dy !== 'number')) err(m('refDxDy', where));
  const r = typeof src === 'string' ? REF.exec(src) : null;
  if (!r) {
    err(m('notRef', where, src));
    return v;
  }
  const ids = Object.keys(scope.byId);
  const target = scope.byId[r[1]];
  if (!target) {
    err(m('refNoFigure', where, r[1], hint(r[1], ids)));
    return v;
  }
  if (target.i) err(m('refAttached', where, r[1]));
  let a = [0, 0];
  if (target.figur) {
    const fig = scope.lib.figures[target.figur];
    if (r[2] === undefined) a = [0, -fig.hoejde / 2];
    else if (fig.ankre[r[2]]) a = fig.ankre[r[2]];
    else {
      const ankre = Object.keys(fig.ankre);
      err(m('noAnchor', where, target.figur, r[2], ankre, hint(r[2], ankre)));
    }
  } else if (r[2] !== undefined) {
    // Nogle elementer har ankre ud fra deres parametre (kontakt.venstre, port.ud, boks.top).
    const el = ELEMENTS[target.element];
    const ankre = el.ankre ? el.ankre(target.base) : {};
    if (ankre[r[2]]) a = ankre[r[2]];
    else err(m('elNoAnchor', where, r[1], target.element, r[2], Object.keys(ankre), hint(r[2], Object.keys(ankre))));
  }
  return { '@': r[1], a, dx, dy };
}

// Oversætter alle henvisninger i en aktørs egenskaber (base eller et trin). Giver true, hvis der var nogen.
export function convertRefs(element, props, scope, where, err) {
  let found = false;
  const one = (v) => {
    const r = parseRef(v, scope, where, err);
    if (isRef(r)) found = true;
    return r;
  };
  if (props.ved !== undefined && props.ved !== null) props.ved = one(props.ved);
  for (const k of POINT_PARAMS[element] || []) if (k in props) props[k] = one(props[k]);
  for (const k of LIST_PARAMS[element] || []) if (Array.isArray(props[k])) props[k] = props[k].map((p) => (Array.isArray(p) ? p : one(p)));
  return found;
}

// Verdenspunktet for en henvisning ud fra aktørernes aktuelle tilstand.
export function worldPoint(r, actors) {
  const s = actors[r['@']];
  const f = s.flip ? -1 : 1;
  return [s.x + r.a[0] * s.skala * f + r.dx, s.y + r.a[1] * s.skala * s.sy + r.dy];
}

// Erstatter henvisninger med tal. ved sætter x og y; punkter bliver relative til aktørens egen x, y.
export function resolveRefs(st, element, actors) {
  const o = { ...st };
  if (isRef(o.ved)) [o.x, o.y] = worldPoint(o.ved, actors);
  o.ved = null;
  const k0 = o.skala || 1;
  const local = (r) => {
    const [wx, wy] = worldPoint(r, actors);
    return [(wx - o.x) / k0, (wy - o.y) / k0];
  };
  for (const k of POINT_PARAMS[element] || []) if (isRef(o[k])) o[k] = local(o[k]);
  for (const k of LIST_PARAMS[element] || []) if (Array.isArray(o[k])) o[k] = o[k].map((p) => (isRef(p) ? local(p) : p));
  return o;
}

// Kameraet kan også følge en figur: kamera: {ved: "chip", zoom: 3}.
export function resolveCam(cam, actors) {
  if (!isRef(cam.ved)) return cam;
  const [x, y] = worldPoint(cam.ved, actors);
  return { ...cam, x, y, ved: null };
}

// Til den første tegning (før kørsel): henvisninger erstattes af [0, 0], så listerne har samme længde.
export function stripRefs(v) {
  if (isRef(v)) return [0, 0];
  return Array.isArray(v) ? v.map(stripRefs) : v;
}
