// Tidslinjen: en scenes fremdrift p (0-1) bestemmer, hvor alle figurer, kamera og tekster er.
// Hvert trin har sit eget stykke af p. I starten af stykket glider alt fra forrige trin til
// dette trins tilstand (overgang), resten af stykket står det stille, så man kan læse.

import { clamp, ease, interp, isObj } from './util.js';
import { resolve } from './expr.js';
import { truncate } from './elements.js';

// Et trin ændrer kun det, det nævner. Objekter (fx langs) flettes, så man kan skrive langs: {t: 1}.
export function mergeProps(a, b) {
  const o = { ...a };
  for (const k in b) o[k] = isObj(a[k]) && isObj(b[k]) ? { ...a[k], ...b[k] } : b[k];
  return o;
}

// langs: {punkter: [[x,y],...], t: 0-1, drej: true} flytter aktøren langs en rute (relativt til x, y).
export function followPath(s) {
  const L = s.langs;
  if (!L) return;
  const pts = truncate(L.punkter, clamp(L.t === undefined ? 1 : L.t));
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  s.x += end[0];
  s.y += end[1];
  if (L.drej && (end[0] !== prev[0] || end[1] !== prev[1])) s.rot = (Math.atan2(end[1] - prev[1], end[0] - prev[0]) * 180) / Math.PI;
}

export function prepareScene(scene) {
  const total = scene.trin.reduce((s, st) => s + st.vaegt, 0);
  const bounds = [0];
  let acc = 0;
  for (const st of scene.trin) {
    acc += st.vaegt;
    bounds.push(acc / total);
  }
  const base = {};
  for (const a of scene.figurer) base[a.id] = a.base;
  const states = [];
  let prev = { cam: scene.kamera, a: base };
  for (const st of scene.trin) {
    const a = { ...prev.a };
    for (const id in st.a) a[id] = mergeProps(a[id], st.a[id]);
    const cur = { cam: st.kamera ? { ...prev.cam, ...st.kamera } : prev.cam, a };
    states.push(cur);
    prev = cur;
  }
  return { bounds, base: { cam: scene.kamera, a: base }, states };
}

export function stepAt(prep, p) {
  const n = prep.states.length;
  for (let k = 0; k < n - 1; k++) if (p < prep.bounds[k + 1]) return k;
  return n - 1;
}

export function sceneState(prep, scene, p, vars) {
  const k = stepAt(prep, p);
  const lo = prep.bounds[k];
  const hi = prep.bounds[k + 1];
  const local = clamp((p - lo) / (hi - lo));
  const step = scene.trin[k];
  const trans = ease(clamp(local / step.overgang));
  const prev = k === 0 ? prep.base : prep.states[k - 1];
  const cur = prep.states[k];
  const cam = interp(resolve(prev.cam, vars), resolve(cur.cam, vars), trans);
  const actors = {};
  for (const id in cur.a) {
    const a = resolve(prev.a[id], vars);
    const b = resolve(cur.a[id], vars);
    const s = interp(a, b, trans);
    s.positur = b.positur;
    s.posePrev = a.positur;
    s.poseW = trans;
    followPath(s);
    actors[id] = s;
  }
  const n = scene.trin.length;
  const fadeIn = k === 0 ? 1 : clamp(local / 0.12);
  const fadeOut = k === n - 1 ? 1 : clamp((1 - local) / 0.08);
  const textOp = Math.min(fadeIn, fadeOut);
  const bubbleOp = Math.min(clamp((local - 0.06) / 0.1), fadeOut);
  return { k, local, trans, cam, actors, textOp, bubbleOp, siger: step.siger };
}

// Hvor i scenen (p) et trin er færdigt med sin overgang: dér stopper piletasterne.
export function stepTarget(prep, scene, k) {
  const lo = prep.bounds[k];
  const hi = prep.bounds[k + 1];
  return lo + (hi - lo) * Math.min(0.92, scene.trin[k].overgang + 0.12);
}

export function progress(rectTop, rectHeight, vh) {
  const span = rectHeight - vh;
  return span <= 0 ? 0 : clamp(-rectTop / span);
}
