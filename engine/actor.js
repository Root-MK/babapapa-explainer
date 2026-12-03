// En aktør er en figur eller et element på scenen. Her bygges noderne og
// her lægges en beregnet tilstand ned i DOM'en hvert billede.

import { h, setA, toDom } from './vnode.js';
import { shadow } from './skin.js';
import { renderFigure, joints as figJoints } from './figure.js';
import { ELEMENTS } from './elements.js';
import { blendPoses } from './pose.js';
import { r2 } from './util.js';
import { stripRefs } from './refs.js';
import { effect } from './effects.js';

// farver: {skjorte: data4} på en figur bytter farvenøgler for kun den instans.
export function instanceSkin(skin, farver) {
  if (!farver) return skin;
  const f = { ...skin.farver };
  for (const k in farver) f[k] = skin.farver[farver[k]];
  return { ...skin, farver: f };
}

export function buildActor(actor, lib, skin, pre) {
  const p = `${pre}${actor.id}:`;
  const inst = { id: actor.id, pre: p, actor, cache: {}, last: {} };
  let inner;
  if (actor.figur) {
    inst.fig = lib.figures[actor.figur];
    inst.rig = lib.rigs[inst.fig.rig];
    inst.joints = figJoints(inst.fig);
    inst.last.ex = 'glad';
    inner = renderFigure(inst.fig, instanceSkin(skin, actor.farver), p);
  } else {
    inst.el = ELEMENTS[actor.element];
    // Parametre med udtryk ("=...") kendes først ved kørsel: tegn med standardværdien, og lad
    // første billede tegne elementet om, hvis udtrykket giver noget andet.
    const p0 = { ...inst.el.params, ...actor.base };
    for (const k in p0) {
      if (typeof p0[k] === 'string' && p0[k][0] === '=') p0[k] = inst.el.params[k];
      else p0[k] = stripRefs(p0[k]);
    }
    inst.shape = shapeKey(p0, inst.el.params);
    inner = inst.el.render(p0, skin, p);
  }
  const attrs = { ref: `${p}root` };
  if (actor.detalje) {
    attrs.tabindex = 0;
    attrs.role = 'button';
    attrs.class = 'detalje-mål';
    attrs['aria-label'] = `Vis detaljer: ${actor.detalje}`;
  }
  // Kun figurer får papirskygge. Store elementer (kort, rækker) ville kræve en kæmpe filterflade.
  inst.node = h('g', attrs, h('g', { ref: `${p}body`, ...(actor.figur ? shadow(skin) : {}) }, inner));
  return inst;
}

// Elementernes tekst-, farve- og ja/nej-parametre (og listers længde) bruges kun, når elementet
// tegnes. Ændrer et trin eller et udtryk dem, tegnes elementet om. Tal glider via update.
const shape = (v) => (typeof v === 'number' ? '#' : Array.isArray(v) ? `[${v.map(shape)}]` : v && typeof v === 'object' ? `{${Object.keys(v).map((k) => `${k}:${shape(v[k])}`)}}` : String(v));
export function shapeKey(s, params) {
  let k = '';
  for (const n in params) k += `${n}=${shape(s[n])};`;
  return k;
}

// Blink: kort sammenklemning af øjnene med lidt forskellig rytme pr. aktør.
export function blink(t, seed) {
  const u = (t + seed * 1.37) % 4.2;
  return u < 0.12 ? 0.15 : 1;
}

export function actorTransform(s, t, bob, fx = '') {
  const flip = s.flip ? -1 : 1;
  const y = s.y + (bob || 0) * s.skala + (s.svaev ? Math.sin(t * 1.6 + s.x * 0.01) * s.svaev : 0);
  let tr = `translate(${r2(s.x)},${r2(y)})`;
  if (fx) tr += ` ${fx.trim()}`;
  if (s.rot) tr += ` rotate(${r2(s.rot)})`;
  if (s.skx) tr += ` skewX(${r2(s.skx)})`;
  return `${tr} scale(${r2(s.skala * flip)},${r2(s.skala * s.sy)})`;
}

export function applyActor(inst, refs, s, t, ctx, seed = 0) {
  let bob = 0;
  if (inst.fig) {
    const rig = inst.rig;
    const pz = rig ? rig.positurer : {};
    const angles = blendPoses(pz[s.posePrev] || {}, pz[s.positur] || {}, s.poseW === undefined ? 1 : s.poseW, t);
    bob = angles.bob || 0;
    for (const j of inst.joints) {
      setA(refs[`${inst.pre}j:${j.id}`], 'transform', `translate(${j.o[0]},${j.o[1]}) rotate(${r2(angles[j.id] || 0)})`);
    }
    const ex = (ctx.overrides && ctx.overrides[inst.id]) || s.udtryk;
    const face = refs[`${inst.pre}face:${ex}`];
    if (face) {
      if (inst.last.ex !== ex) {
        setA(refs[`${inst.pre}face:${inst.last.ex}`], 'display', 'none');
        setA(face, 'display', 'inline');
        inst.last.ex = ex;
      }
      setA(refs[`${inst.pre}eyes:${ex}`], 'transform', `scale(1,${blink(t, seed)})`);
    }
  } else {
    if (ctx.stamp !== undefined && inst.stamp !== ctx.stamp) {
      inst.stamp = ctx.stamp;
      const key = shapeKey(s, inst.el.params);
      if (key !== inst.shape) {
        inst.shape = key;
        const body = refs[`${inst.pre}body`];
        body.textContent = '';
        for (const c of h('g', null, inst.el.render(s, ctx.skin, inst.pre)).kids) body.appendChild(toDom(c, ctx.doc, refs));
        inst.cache = {};
      }
    }
    inst.el.update(refs, s, t, { vars: ctx.vars, skin: ctx.skin, pre: inst.pre, cache: inst.cache });
  }
  const [fx, fa] = effect(s.effekt, t, inst.fig ? (-inst.fig.hoejde / 2) * s.skala : 0);
  setA(refs[`${inst.pre}root`], 'transform', (ctx.prefix || '') + actorTransform(s, t, bob, fx));
  setA(refs[`${inst.pre}root`], 'opacity', r2(s.alpha * fa));
}

// Punkt i verden for en aktørs anker (fx "mund" til talebobler).
export function anchorPoint(inst, s, name) {
  const a = (inst.fig && (inst.fig.ankre[name] || inst.fig.ankre.top)) || [0, inst.fig ? -inst.fig.hoejde : 0];
  const flip = s.flip ? -1 : 1;
  return [s.x + a[0] * s.skala * flip, s.y + a[1] * s.skala * s.sy];
}
