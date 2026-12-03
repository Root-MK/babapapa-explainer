// Tidslinjen: en scenes fremdrift p (0-1) bestemmer, hvor alle figurer, kamera og tekster er.
// Hvert trin har sit eget stykke af p. I starten af stykket glider alt fra forrige trin til
// dette trins tilstand (overgang), resten af stykket står det stille, så man kan læse.

import { clamp, interp, isObj, EASE } from './util.js';
import { resolve } from './expr.js';
import { truncate } from './elements.js';
import { resolveRefs, resolveCam } from './refs.js';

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

// Hvor en figur starter (ind) eller ender (ud): langt til siden, op, ned eller næsten usynligt lille.
const OFF = { venstre: [-900, 0], hoejre: [900, 0], op: [0, -700], ned: [0, 700] };
export function entrance(s, dir) {
  if (dir === 'skala') return { skala: s.skala * 0.01 };
  return { x: s.x + OFF[dir][0], y: s.y + OFF[dir][1] };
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
  const raw0 = clamp(local / step.overgang);
  const stepEase = EASE[step.blid];
  const trans = stepEase(raw0);
  const fxs = step.fx;
  // Hver aktør kan have sin egen forsinkelse og blødhed i trinnet.
  const trOf = (f) => {
    if (!f) return trans;
    const d = f.forsinkelse || 0;
    return (EASE[f.blid] || stepEase)(clamp((raw0 - d) / (1 - d)));
  };
  const prev = k === 0 ? prep.base : prep.states[k - 1];
  const cur = prep.states[k];
  const actors = {};
  const raw = {};
  const one = (a, b, tr) => {
    const s = interp(a, b, tr);
    s.positur = b.positur;
    s.posePrev = a.positur;
    s.poseW = tr;
    followPath(s);
    return s;
  };
  for (const id in cur.a) {
    let a = resolve(prev.a[id], vars);
    let b = resolve(cur.a[id], vars);
    const f = fxs[id];
    // ind: start uden for billedet (eller lille) og glid ind; ud: glid væk og forsvind.
    if (f && f.ind) a = { ...b, ...entrance(b, f.ind), alpha: 0 };
    if (f && f.ud) b = { ...b, ...entrance(a, f.ud), alpha: 0 };
    raw[id] = [a, b, trOf(f)];
    actors[id] = one(...raw[id]);
  }
  // Aktører med henvisninger ("bat.plus") regnes igen, nu hvor alle andres plads kendes.
  for (const a of scene.figurer) {
    if (!a.refs) continue;
    const [pa, pb, tr] = raw[a.id];
    actors[a.id] = one(resolveRefs(pa, a.element, actors), resolveRefs(pb, a.element, actors), tr);
  }
  const cam = interp(resolveCam(resolve(prev.cam, vars), actors), resolveCam(resolve(cur.cam, vars), actors), trans);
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
