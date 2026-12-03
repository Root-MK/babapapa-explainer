// Procedurale elementer: ting der tegnes ud fra parametre i stedet for en figurfil.
// Hvert element har standard-parametre, en render (bygger noder) og en update (pr. billede).
// Talparametre kan glide mellem trin; "vis" (0-1) bruges af næsten alle til at tegne dem frem.

import { h, setA, setT } from './vnode.js';
import { color, paint } from './skin.js';
import { clamp, ease, fmt, hint, rng, r2 } from './util.js';
import { template } from './expr.js';
import { fieldData, need, ndviClass, sprayMask } from './field.js';

// ---------- små geometri-hjælpere ----------
export function pathD(pts) {
  return pts.length ? 'M' + pts.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' L') : 'M0,0';
}

export function quadPts(a, b, bend, n = 24) {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]);
  }
  return out;
}

// Afkort en polyline til en brøkdel af dens længde.
export function truncate(pts, frac) {
  if (frac >= 1) return pts;
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let left = total * Math.max(0, frac);
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (left >= seg[i - 1]) {
      out.push(pts[i]);
      left -= seg[i - 1];
    } else {
      const t = left / seg[i - 1];
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
      break;
    }
  }
  return out;
}

function arrowHead(pts, size) {
  const a = pts[pts.length - 1];
  const b = pts[pts.length - 2];
  const ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const p = (d, s) => [a[0] + Math.cos(ang + d) * s, a[1] + Math.sin(ang + d) * s];
  return [p(0, size * 0.4), p(2.5, size), p(-2.5, size)].map((q) => q.map(r2).join(',')).join(' ');
}

const txt = (x, y, size, fill, s, extra = {}) =>
  h('text', { x, y, 'font-size': size, fill, 'font-family': 'var(--display)', 'font-weight': 600, 'text-anchor': 'middle', ...extra }, s);

const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const subscript = (f) => f.replace(/\d/g, (d) => SUB[d]);
// Kemisk formel til visning: tal bliver sænkede, og et fortegn til sidst hæves (H+ → H⁺, NO3- → NO₃⁻).
// Ladninger over 1 skrives med tallet før fortegnet, fx Ca2+ → Ca²⁺ (kun for kendte ioner, se ION).
const ION = { 'Ca2+': 'Ca²⁺', 'Mg2+': 'Mg²⁺', 'SO42-': 'SO₄²⁻', 'CO32-': 'CO₃²⁻', 'PO43-': 'PO₄³⁻' };
export const chemText = (f) => ION[f] || (/[+-]$/.test(f) ? subscript(f.slice(0, -1)) + (f.endsWith('+') ? '⁺' : '⁻') : subscript(f));

// ---------- elementerne ----------
const tekst = {
  beskrivelse: 'Tekst i verden. Flere linjer med \\n. {udtryk} udfyldes med variabler.',
  params: { tekst: '', str: 40, farve: 'tekst', anker: 'middle', vis: 1 },
  render: (p, skin, pre) =>
    h(
      'text',
      { ref: `${pre}t`, 'font-size': p.str, fill: color(skin, p.farve), 'text-anchor': p.anker, 'font-family': 'var(--display)', 'font-weight': 600, 'xml:space': 'preserve', style: 'white-space:pre' },
      String(p.tekst).split('\n').map((l, i) => h('tspan', { ref: `${pre}l${i}`, x: 0, dy: i ? p.str * 1.2 : 0 }, l))
    ),
  update(refs, p, t, ctx) {
    const lines = String(p.tekst).split('\n');
    lines.forEach((l, i) => refs[`${ctx.pre}l${i}`] && setT(refs[`${ctx.pre}l${i}`], template(l, ctx.vars)));
    setA(refs[`${ctx.pre}t`], 'opacity', r2(clamp(p.vis)));
  },
};

const boks = {
  beskrivelse: 'Kort/panel med titel og linjer. Midten ligger i (x, y).',
  params: { w: 360, h: 180, titel: '', linjer: [], farve: 'panel', kant: 'panel2', tekstfarve: 'tekst', str: 26, vis: 1 },
  render(p, skin, pre) {
    const top = -p.h / 2;
    return h(
      'g',
      { ref: `${pre}g` },
      h('rect', { ref: `${pre}r`, x: -p.w / 2, y: top, width: p.w, height: p.h, rx: 22, ...paint(skin, p.farve) }),
      h('rect', { ref: `${pre}k`, x: -p.w / 2 + 6, y: top + 6, width: p.w - 12, height: p.h - 12, rx: 17, fill: 'none', stroke: color(skin, p.kant), 'stroke-width': 3 }),
      p.titel ? txt(0, top + 30 + p.str, p.str * 1.15, color(skin, p.tekstfarve), p.titel, { ref: `${pre}ti`, 'font-weight': 700 }) : null,
      p.linjer.map((l, i) => h('text', { ref: `${pre}l${i}`, x: 0, y: top + (p.titel ? 50 + p.str * 2.4 : 30 + p.str) + i * p.str * 1.45, 'font-size': p.str, fill: color(skin, p.tekstfarve), 'text-anchor': 'middle', 'font-family': 'var(--tekst)', 'font-weight': 600 }, l))
    );
  },
  update(refs, p, t, ctx) {
    p.linjer.forEach((l, i) => refs[`${ctx.pre}l${i}`] && setT(refs[`${ctx.pre}l${i}`], template(l, ctx.vars)));
    if (p.titel) setT(refs[`${ctx.pre}ti`], template(p.titel, ctx.vars));
    // w og h kan glide mellem trin (fx en celle der skrumper); teksten følger toppen.
    const top = -p.h / 2;
    for (const [k, o] of [['r', 0], ['k', 6]]) {
      const el = refs[`${ctx.pre}${k}`];
      setA(el, 'x', r2(-p.w / 2 + o));
      setA(el, 'y', r2(top + o));
      setA(el, 'width', r2(Math.max(0, p.w - 2 * o)));
      setA(el, 'height', r2(Math.max(0, p.h - 2 * o)));
    }
    if (p.titel) setA(refs[`${ctx.pre}ti`], 'y', r2(top + 30 + p.str));
    p.linjer.forEach((l, i) => refs[`${ctx.pre}l${i}`] && setA(refs[`${ctx.pre}l${i}`], 'y', r2(top + (p.titel ? 50 + p.str * 2.4 : 30 + p.str) + i * p.str * 1.45)));
    const v = clamp(p.vis);
    setA(refs[`${ctx.pre}g`], 'opacity', r2(v));
    setA(refs[`${ctx.pre}g`], 'transform', `scale(${r2(0.85 + 0.15 * v)})`);
  },
};

const pil = {
  beskrivelse: 'Buet pil fra et punkt til et andet. fra og til er verdenskoordinater (x og y er 0, så pilen kan flyttes samlet). bue = hvor meget den bøjer. vis tegner den frem.',
  params: { x: 0, y: 0, fra: [0, 0], til: [200, 0], bue: 0, vis: 1, farve: 'pil', bredde: 7, stiplet: false, hoved: true },
  render: (p, skin, pre) =>
    h(
      'g',
      null,
      h('path', { ref: `${pre}p`, fill: 'none', stroke: color(skin, p.farve), 'stroke-width': p.bredde, 'stroke-linecap': 'round', 'stroke-dasharray': p.stiplet ? `${p.bredde * 1.6} ${p.bredde * 1.8}` : undefined }),
      p.hoved ? h('polygon', { ref: `${pre}h`, fill: color(skin, p.farve) }) : null
    ),
  update(refs, p, t, ctx) {
    const pts = truncate(quadPts(p.fra, p.til, p.bue), clamp(p.vis));
    setA(refs[`${ctx.pre}p`], 'd', pathD(pts));
    // Ved vis 0 er stien ét punkt, som den runde stregende ellers tegner som en prik.
    setA(refs[`${ctx.pre}p`], 'opacity', p.vis > 0.02 ? 1 : 0);
    if (p.stiplet) setA(refs[`${ctx.pre}p`], 'stroke-dashoffset', r2(-t * 30));
    const head = refs[`${ctx.pre}h`];
    if (head) {
      setA(head, 'points', arrowHead(pts, p.bredde * 3.2));
      setA(head, 'opacity', p.vis > 0.02 ? 1 : 0);
    }
  },
};

const sti = {
  beskrivelse: 'Stiplet rute gennem punkter (verdenskoordinater, x og y er 0), fx en drones flyverute. vis tegner den frem.',
  params: { x: 0, y: 0, punkter: [[0, 0], [200, 0]], vis: 1, farve: 'pil', bredde: 5, stiplet: true },
  render: (p, skin, pre) => h('path', { ref: `${pre}p`, fill: 'none', stroke: color(skin, p.farve), 'stroke-width': p.bredde, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': p.stiplet ? `${p.bredde * 2} ${p.bredde * 2}` : undefined }),
  update(refs, p, t, ctx) {
    setA(refs[`${ctx.pre}p`], 'd', pathD(truncate(p.punkter, clamp(p.vis))));
    setA(refs[`${ctx.pre}p`], 'opacity', p.vis > 0.02 ? 1 : 0);
  },
};

const taeller = {
  beskrivelse: 'Stort tal med enhed og etiket. vaerdi kan være et udtryk ("=liter").',
  params: { vaerdi: 0, decimaler: 0, enhed: '', etiket: '', str: 72, farve: 'tekst', vis: 1 },
  render: (p, skin, pre) =>
    h('g', { ref: `${pre}g` }, txt(0, 0, p.str, color(skin, p.farve), '', { ref: `${pre}v`, 'font-weight': 700 }), p.etiket ? txt(0, p.str * 0.62, p.str * 0.34, color(skin, p.farve), p.etiket, { ref: `${pre}e`, 'font-family': 'var(--tekst)', opacity: 0.85 }) : null),
  update(refs, p, t, ctx) {
    setT(refs[`${ctx.pre}v`], fmt(p.vaerdi, p.decimaler) + (p.enhed ? ' ' + p.enhed : ''));
    if (refs[`${ctx.pre}e`]) setT(refs[`${ctx.pre}e`], template(p.etiket, ctx.vars));
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
  },
};

const soejler = {
  beskrivelse: 'Søjlediagram. data: [{etiket, vaerdi, farve}]. Bunden ligger ved y = 0.',
  params: { data: [], max: 100, w: 520, h: 300, enhed: '', decimaler: 0, vis: 1 },
  render(p, skin, pre) {
    const n = p.data.length;
    const bw = p.w / Math.max(1, n) * 0.62;
    const ink = color(skin, 'tekst');
    return h(
      'g',
      { ref: `${pre}g` },
      h('path', { d: `M${-p.w / 2 - 20},0 H${p.w / 2 + 20}`, stroke: ink, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }),
      p.data.map((d, i) => {
        const cx = -p.w / 2 + (i + 0.5) * (p.w / n);
        return h(
          'g',
          null,
          h('rect', { ref: `${pre}b${i}`, x: cx - bw / 2, width: bw, rx: 8, y: 0, height: 0, ...paint(skin, d.farve || 'data4') }),
          txt(cx, 0, 26, ink, '', { ref: `${pre}v${i}`, 'font-weight': 700 }),
          txt(cx, 40, 24, ink, d.etiket, { 'font-family': 'var(--tekst)' })
        );
      })
    );
  },
  update(refs, p, t, ctx) {
    // Akse og etiketter toner ind i starten af vis, søjlerne vokser hele vejen.
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis * 4)));
    p.data.forEach((d, i) => {
      const hgt = Math.max(0, (d.vaerdi / (p.max || 1)) * p.h * clamp(p.vis));
      setA(refs[`${ctx.pre}b${i}`], 'y', r2(-hgt));
      setA(refs[`${ctx.pre}b${i}`], 'height', r2(hgt));
      setA(refs[`${ctx.pre}v${i}`], 'y', r2(-hgt - 14));
      setT(refs[`${ctx.pre}v${i}`], fmt(d.vaerdi, p.decimaler) + (p.enhed ? ' ' + p.enhed : ''));
    });
  },
};

const ATOMS = {
  CO2: [['C', 0, 0], ['O', -2.1, 0], ['O', 2.1, 0]],
  CH4: [['C', 0, 0], ['H', -1.5, -1.3], ['H', 1.5, -1.3], ['H', -1.5, 1.3], ['H', 1.5, 1.3]],
  NH3: [['N', 0, 0], ['H', -1.6, 1], ['H', 1.6, 1], ['H', 0, -1.8]],
  N2O: [['N', -2, 0], ['N', 0, 0], ['O', 2, 0]],
  H2O: [['O', 0, 0], ['H', -1.5, 1.1], ['H', 1.5, 1.1]],
  O2: [['O', -1, 0], ['O', 1, 0]],
  N2: [['N', -1, 0], ['N', 1, 0]],
  NO3: [['N', 0, 0], ['O', 0, -2], ['O', -1.75, 1], ['O', 1.75, 1]],
  'NO3-': [['N', 0, 0], ['O', 0, -2], ['O', -1.75, 1], ['O', 1.75, 1]],
  'NH4+': [['N', 0, 0], ['H', -1.5, -1.3], ['H', 1.5, -1.3], ['H', -1.5, 1.3], ['H', 1.5, 1.3]],
  CaCO3: [['C', 0, 0], ['O', 0, -2], ['O', -1.75, 1], ['O', 1.75, 1], ['Ca', -4, 2.2]],
  'H+': [['H', 0, 0]],
  'OH-': [['O', 0, 0], ['H', 1.5, 0]],
  'Ca2+': [['Ca', 0, 0]],
  'CO3': [['C', 0, 0], ['O', 0, -2], ['O', -1.75, 1], ['O', 1.75, 1]],
  'CO32-': [['C', 0, 0], ['O', 0, -2], ['O', -1.75, 1], ['O', 1.75, 1]],
  H2: [['H', -0.75, 0], ['H', 0.75, 0]],
  HCl: [['Cl', 0, 0], ['H', 1.9, 0]],
  NaCl: [['Na', -1.25, 0], ['Cl', 1.25, 0]],
  NaOH: [['Na', -1.5, 0], ['O', 1, 0], ['H', 2.5, 0]],
  'Na+': [['Na', 0, 0]],
  'Cl-': [['Cl', 0, 0]],
  'Mg2+': [['Mg', 0, 0]],
  'SO42-': [['S', 0, 0], ['O', 0, -2.1], ['O', 0, 2.1], ['O', -2.1, 0], ['O', 2.1, 0]],
  'PO43-': [['P', 0, 0], ['O', 0, -2.1], ['O', 0, 2.1], ['O', -2.1, 0], ['O', 2.1, 0]],
};
// Bindinger [a, b] mellem atomernes numre. Mangler et molekyle her, bindes alle atomer til det første.
const BONDS = { CaCO3: [[0, 1], [0, 2], [0, 3], [2, 4]], NaOH: [[0, 1], [1, 2]] };

// Glukose (C6H12O6) som ring: fem C og ét O i en sekskant. C1-C4 har en OH-gruppe og et H,
// C5 har et H og C6 stikker ud med en OH-gruppe og to H. I alt 6 C, 12 H og 6 O.
function glucose() {
  const A = [];
  const B = [];
  const rad = (d) => (d * Math.PI) / 180;
  const add = (el, x, y, to) => {
    A.push([el, r2(x), r2(y)]);
    if (to !== undefined) B.push([to, A.length - 1]);
    return A.length - 1;
  };
  const out = (i, deg, d, el) => add(el, A[i][1] + Math.cos(rad(deg)) * d, A[i][2] + Math.sin(rad(deg)) * d, i);
  const ring = [0, 60, 120, 180, 240, 300].map((deg) => add(deg === 300 ? 'O' : 'C', Math.cos(rad(deg)) * 2.8, Math.sin(rad(deg)) * 2.8));
  ring.forEach((a, k) => B.push([a, ring[(k + 1) % 6]]));
  [0, 60, 120, 180].forEach((deg, k) => {
    out(out(ring[k], deg + 30, 2.4, 'O'), deg + 30, 1.8, 'H');
    out(ring[k], deg - 45, 1.8, 'H');
  });
  out(ring[4], 240 - 60, 1.8, 'H');
  const c6 = out(ring[4], 240 + 10, 2.4, 'C');
  out(out(c6, 240 - 40, 2.4, 'O'), 240 - 70, 1.8, 'H');
  out(c6, 240 + 45, 1.8, 'H');
  out(c6, 240 + 120, 1.8, 'H');
  ATOMS.C6H12O6 = A;
  BONDS.C6H12O6 = B;
}
glucose();

// Alkaner (kulbrinte-kæder) CnH2n+2 fra ethan til C12, fx C8H18 (oktan, benzin) og C12H26 (diesel).
// Kulstofferne ligger i zigzag; hvert C har H over og under, og enderne har et ekstra H.
function alkane(n) {
  const A = [];
  const B = [];
  const add = (el, x, y, to) => {
    A.push([el, r2(x), r2(y)]);
    if (to !== undefined) B.push([to, A.length - 1]);
    return A.length - 1;
  };
  const x0 = -((n - 1) * 1.7) / 2;
  const cs = [];
  for (let i = 0; i < n; i++) cs.push(add('C', x0 + i * 1.7, i % 2 ? 0.55 : -0.55, i ? cs[i - 1] : undefined));
  cs.forEach((c, i) => {
    const [, x, y] = A[c];
    add('H', x, y - 1.7, c);
    add('H', x, y + 1.7, c);
    if (i === 0) add('H', x - 1.6, y, c);
    if (i === n - 1) add('H', x + 1.6, y, c);
  });
  const f = `C${n}H${2 * n + 2}`;
  ATOMS[f] = A;
  BONDS[f] = B;
}
for (let n = 2; n <= 12; n++) alkane(n);
export const MOLECULES = Object.keys(ATOMS);
export const bondsOf = (f) => BONDS[f] || ATOMS[f].slice(1).map((_, i) => [0, i + 1]);
// Større atomer tegnes større (cirka efter atomradius), så Na og Ca ikke ligner O.
const ATOM_R = { H: 0.62, Ca: 1.3, Na: 1.25, Mg: 1.2, Cl: 1.15, S: 1.15, P: 1.1 };
const atomR = (el, r) => r * (ATOM_R[el] || 1);

// Ét atom som kugle (med bogstav) omkring (0, 0).
function atomNode(skin, el, r, letter, attrs = {}) {
  const rr = atomR(el, r);
  return h('g', attrs, h('circle', { r: rr, ...paint(skin, `atom${el}`) }), letter ? txt(0, r2(rr * 0.36), r2(rr * 1.05), color(skin, el === 'H' ? 'atomC' : 'hvid'), el, { 'font-family': 'var(--tekst)', 'font-weight': 700 }) : null);
}

// Ioner får et lille skilt med ladningen øverst til højre (fx + på Na⁺, 2− på SO₄²⁻).
export const chargeOf = (f) => {
  const m = /[+-]$/.test(f) && (ION[f] || chemText(f)).match(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]$/)[0];
  return m ? m.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)]).replace('⁺', '+').replace('⁻', '−') : '';
};
function chargeBadge(skin, f, r, x1, y0) {
  const q = chargeOf(f);
  if (!q) return null;
  const s = r * 0.55;
  return h('g', { transform: `translate(${r2(x1 * r - s * 0.3)},${r2(y0 * r + s * 0.3)})` }, h('circle', { r: s, fill: color(skin, 'hvid'), stroke: color(skin, 'blaek'), 'stroke-width': r2(r * 0.08) }), txt(0, r2(s * 0.42), r2(s * (q.length > 1 ? 1 : 1.3)), color(skin, 'blaek'), q, { 'font-family': 'var(--tekst)', 'font-weight': 800 }));
}

// Stregerne mellem atomerne i ét molekyle, forskudt til (dx, dy).
function bondNodes(skin, f, r, dx = 0, dy = 0) {
  const at = ATOMS[f];
  return bondsOf(f).map(([a, b]) => h('path', { d: `M${r2(dx + at[a][1] * r)},${r2(dy + at[a][2] * r)} L${r2(dx + at[b][1] * r)},${r2(dy + at[b][2] * r)}`, stroke: color(skin, 'blaek'), 'stroke-width': r2(r * 0.35), 'stroke-linecap': 'round' }));
}

const unknownFormula = (f) => `ukendt formel "${f}". Kendte molekyler: ${MOLECULES.join(', ')}.${hint(f, MOLECULES)}`;

const molekyle = {
  beskrivelse: `Molekyle som kugler: ${MOLECULES.join(', ')}. C6H12O6 = glukose/sukker; C2H6-C12H26 er kulbrinte-kæder (C8H18 = oktan/benzin, C12H26 ≈ diesel). bogstaver: true skriver grundstoffet i hvert atom.`,
  params: { formel: 'CO2', r: 24, vis: 1, etiket: true, bogstaver: false, ladning: true },
  tjek: (p) => (ATOMS[p.formel] ? [] : [unknownFormula(p.formel)]),
  render(p, skin, pre) {
    const atoms = ATOMS[p.formel];
    const low = Math.max(...atoms.map((a) => a[2]));
    return h(
      'g',
      { ref: `${pre}g` },
      bondNodes(skin, p.formel, p.r),
      atoms.map((a) => atomNode(skin, a[0], p.r, p.bogstaver, { transform: `translate(${r2(a[1] * p.r)},${r2(a[2] * p.r)})` })),
      p.ladning ? chargeBadge(skin, p.formel, p.r, Math.max(...atoms.map((a) => a[1] + atomR(a[0], 1))), Math.min(...atoms.map((a) => a[2] - atomR(a[0], 1)))) : null,
      p.etiket ? txt(0, r2(p.r * Math.max(3.4, low + 2.1)), p.r * 1.1, color(skin, 'tekst'), chemText(p.formel)) : null
    );
  },
  update(refs, p, t, ctx) {
    const v = clamp(p.vis);
    setA(refs[`${ctx.pre}g`], 'transform', `rotate(${r2(Math.sin(t * 1.7) * 8)}) scale(${r2(v)})`);
  },
};

// ---------- kemisk reaktion: atomer der bytter plads ----------
// Lægger en side af reaktionen ud: grupper af ens molekyler under hinanden, med "+" imellem.
export function reactionSide(list, r, kol, etiket) {
  const atoms = [];
  const mols = [];
  const labels = [];
  const plus = [];
  let y = 0;
  list.forEach(([f, n], gi) => {
    const at = ATOMS[f];
    const x0 = Math.min(...at.map((a) => a[1] - atomR(a[0], 1)));
    const x1 = Math.max(...at.map((a) => a[1] + atomR(a[0], 1)));
    const y0 = Math.min(...at.map((a) => a[2] - atomR(a[0], 1)));
    const y1 = Math.max(...at.map((a) => a[2] + atomR(a[0], 1)));
    const cw = (x1 - x0 + 1.2) * r;
    const ch = (y1 - y0 + 1.2) * r;
    const cols = Math.max(1, Math.min(n, kol));
    const rows = Math.ceil(n / cols);
    for (let m = 0; m < n; m++) {
      const cx = (-cols / 2 + (m % cols) + 0.5) * cw - ((x0 + x1) / 2) * r;
      const cy = y + (Math.floor(m / cols) + 0.5) * ch - ((y0 + y1) / 2) * r;
      mols.push({ f, x: cx, y: cy });
      for (const a of at) atoms.push({ el: a[0], x: cx + a[1] * r, y: cy + a[2] * r });
    }
    y += rows * ch;
    if (etiket) {
      labels.push({ y: y + r * 1.3, t: n > 1 ? `${n} ${chemText(f)}` : chemText(f) });
      y += r * 2.2;
    }
    if (gi < list.length - 1) {
      plus.push(y + r * 1.4);
      y += r * 2.8;
    }
  });
  const mid = y / 2;
  for (const o of [...atoms, ...mols, ...labels]) o.y -= mid;
  return { atoms, mols, labels, plus: plus.map((v) => v - mid) };
}

// Parrer atomerne på de to sider grundstof for grundstof, ovenfra og ned.
export function pairAtoms(left, right) {
  const order = (list) => list.map((a, i) => i).sort((a, b) => list[a].y - list[b].y || list[a].x - list[b].x);
  const lo = order(left);
  const ro = order(right);
  const pairs = [];
  const lone = [];
  const used = new Set();
  for (const i of lo) {
    const j = ro.find((k) => !used.has(k) && right[k].el === left[i].el);
    if (j === undefined) lone.push(i);
    else {
      used.add(j);
      pairs.push([i, j]);
    }
  }
  return { pairs, lone, extra: ro.filter((k) => !used.has(k)) };
}

const validSide = (v) => Array.isArray(v) && v.every((g) => Array.isArray(g) && g.length === 2 && Number.isInteger(g[1]) && g[1] > 0);

const reaktion = {
  beskrivelse: 'Kemisk reaktion, hvor atomerne bytter plads. fra og til er lister af [formel, antal], fx fra: [[CO2, 6], [H2O, 6]]. t (0-1) flytter atomerne fra venstre side over i de nye molekyler til højre; bindingerne slippes og dannes igen. Atomer parres grundstof for grundstof, så en afstemt reaktion bruger dem alle. piltekst står over pilen. Midten ligger i (x, y).',
  params: { fra: [['CO2', 6], ['H2O', 6]], til: [['C6H12O6', 1], ['O2', 6]], t: 0, r: 13, afstand: 760, kolonner: 3, piltekst: '', bogstaver: true, etiket: true, vis: 1 },
  tjek(p) {
    const errs = [];
    for (const k of ['fra', 'til']) {
      if (!validSide(p[k])) errs.push(`"${k}" skal være en liste af [formel, antal], fx [[CO2, 6], [H2O, 6]]`);
      else for (const [f] of p[k]) if (!ATOMS[f]) errs.push(`"${k}": ${unknownFormula(f)}`);
    }
    return errs;
  },
  render(p, skin, pre) {
    const L = reactionSide(p.fra, p.r, p.kolonner, p.etiket);
    const R = reactionSide(p.til, p.r, p.kolonner, p.etiket);
    const dx = p.afstand / 2;
    const ink = color(skin, 'tekst');
    const side = (S, x, key) =>
      h(
        'g',
        null,
        h('g', { ref: `${pre}${key}b` }, S.mols.map((m) => bondNodes(skin, m.f, p.r, x + m.x, m.y))),
        h('g', { ref: `${pre}${key}l` }, S.labels.map((l) => txt(x, r2(l.y + p.r * 0.4), r2(p.r * 1.5), ink, l.t)), S.plus.map((y) => txt(x, r2(y + p.r * 0.6), r2(p.r * 2.2), ink, '+')))
      );
    const arrowX = Math.max(30, dx * 0.32);
    const arrowPts = [[-arrowX, 0], [arrowX, 0]];
    return h(
      'g',
      { ref: `${pre}g` },
      side(L, -dx, 'v'),
      side(R, dx, 'h'),
      h('path', { d: pathD(arrowPts), stroke: color(skin, 'pil'), 'stroke-width': 7, 'stroke-linecap': 'round' }),
      h('polygon', { points: arrowHead(arrowPts, 22), fill: color(skin, 'pil') }),
      p.piltekst ? txt(0, -24, 30, ink, p.piltekst) : null,
      L.atoms.map((a, i) => atomNode(skin, a.el, p.r, p.bogstaver, { ref: `${pre}a${i}` })),
      pairAtoms(L.atoms, R.atoms).extra.map((j) => atomNode(skin, R.atoms[j].el, p.r, p.bogstaver, { ref: `${pre}x${j}`, opacity: 0 }))
    );
  },
  update(refs, p, t, ctx) {
    const c = ctx.cache;
    if (!c.L) {
      c.L = reactionSide(p.fra, p.r, p.kolonner, p.etiket);
      c.R = reactionSide(p.til, p.r, p.kolonner, p.etiket);
      c.m = pairAtoms(c.L.atoms, c.R.atoms);
      const rnd = rng(11);
      c.delay = c.L.atoms.map(() => 0.12 + rnd() * 0.5);
    }
    const { L, R, m } = c;
    const dx = p.afstand / 2;
    const k = clamp(p.t);
    const gone = 1 - clamp(k / 0.12);
    const done = clamp((k - 0.85) / 0.15);
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
    setA(refs[`${ctx.pre}vb`], 'opacity', r2(gone));
    setA(refs[`${ctx.pre}vl`], 'opacity', r2(0.35 + 0.65 * gone));
    setA(refs[`${ctx.pre}hb`], 'opacity', r2(done));
    setA(refs[`${ctx.pre}hl`], 'opacity', r2(done));
    m.pairs.forEach(([i, j], n) => {
      const a = L.atoms[i];
      const b = R.atoms[j];
      const u = ease(clamp((k - c.delay[i]) / 0.23));
      const lift = Math.sin(Math.PI * u) * p.r * 4 * (n % 2 ? 1 : -1);
      setA(refs[`${ctx.pre}a${i}`], 'transform', `translate(${r2(-dx + a.x + (b.x + 2 * dx - a.x) * u)},${r2(a.y + (b.y - a.y) * u + lift)})`);
    });
    for (const i of m.lone) {
      setA(refs[`${ctx.pre}a${i}`], 'transform', `translate(${r2(-dx + L.atoms[i].x)},${r2(L.atoms[i].y)})`);
      setA(refs[`${ctx.pre}a${i}`], 'opacity', r2(0.3 + 0.7 * gone));
    }
    for (const j of m.extra) {
      setA(refs[`${ctx.pre}x${j}`], 'transform', `translate(${r2(dx + R.atoms[j].x)},${r2(R.atoms[j].y)})`);
      setA(refs[`${ctx.pre}x${j}`], 'opacity', r2(done));
    }
  },
};

const kredsloeb = {
  beskrivelse: 'Kredsløb: noder i en ring forbundet af pile, der flyder rundt.',
  params: { noder: ['Luft', 'Plante', 'Jord'], r: 220, vis: 1, farve: 'pil', str: 28 },
  render(p, skin, pre) {
    const n = p.noder.length;
    const pos = p.noder.map((_, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return [Math.cos(a) * p.r, Math.sin(a) * p.r];
    });
    const nodeR = p.str * 2.1;
    return h(
      'g',
      { ref: `${pre}g` },
      pos.map((a, i) => {
        const b = pos[(i + 1) % n];
        const pts = quadPts(a, b, -p.r * 0.28);
        const trim = pts.slice(4, -5);
        return h('g', null, h('path', { ref: `${pre}a${i}`, d: pathD(trim), fill: 'none', stroke: color(skin, p.farve), 'stroke-width': 6, 'stroke-dasharray': '14 12', 'stroke-linecap': 'round' }), h('polygon', { points: arrowHead(trim, 20), fill: color(skin, p.farve) }));
      }),
      pos.map((a, i) => h('g', null, h('circle', { cx: r2(a[0]), cy: r2(a[1]), r: nodeR, ...paint(skin, 'panel') }), txt(r2(a[0]), r2(a[1] + p.str * 0.35), p.str, color(skin, 'tekst'), p.noder[i])))
    );
  },
  update(refs, p, t, ctx) {
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
    p.noder.forEach((_, i) => setA(refs[`${ctx.pre}a${i}`], 'stroke-dashoffset', r2(-t * 40)));
  },
};

const regn = {
  beskrivelse: 'Regn i et område (w x h) med toppen i (x, y).',
  params: { w: 600, h: 400, taethed: 40, vis: 1 },
  render(p, skin, pre) {
    const r = rng(17);
    return h(
      'g',
      { ref: `${pre}g` },
      Array.from({ length: p.taethed }, (_, i) => h('path', { ref: `${pre}d${i}`, d: `M${r2(r() * p.w - p.w / 2)},0 l-4,22`, stroke: color(skin, 'vand'), 'stroke-width': 4, 'stroke-linecap': 'round' }))
    );
  },
  update(refs, p, t, ctx) {
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
    for (let i = 0; i < p.taethed; i++) setA(refs[`${ctx.pre}d${i}`], 'transform', `translate(0,${r2(((t * 0.9 + (i * 0.37) % 1) % 1) * p.h)})`);
  },
};

const straale = {
  beskrivelse: 'Scanner-stråle fra (x, y) og nedad, fx fra satellit eller drone.',
  params: { laengde: 800, bredde: 320, vis: 1, farve: 'signal' },
  render: (p, skin, pre) =>
    h(
      'g',
      { ref: `${pre}g` },
      h('polygon', { points: `-8,0 8,0 ${p.bredde / 2},${p.laengde} ${-p.bredde / 2},${p.laengde}`, fill: color(skin, p.farve), opacity: 0.22 }),
      h('rect', { ref: `${pre}s`, x: -p.bredde / 2, width: p.bredde, height: 8, rx: 4, fill: color(skin, p.farve), opacity: 0.8 }),
      h('ellipse', { cx: 0, cy: p.laengde, rx: p.bredde / 2, ry: p.bredde / 10, fill: color(skin, p.farve), opacity: 0.35 })
    ),
  update(refs, p, t, ctx) {
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
    const u = (t * 0.6) % 1;
    setA(refs[`${ctx.pre}s`], 'transform', `translate(0,${r2(u * p.laengde)}) scale(${r2(0.05 + 0.95 * u)},1)`);
  },
};

const signal = {
  beskrivelse: 'Radiobølger der udgår fra (x, y) i retning (grader, 90 = ned).',
  params: { retning: 90, vis: 1, farve: 'signal', antal: 3, str: 90 },
  render: (p, skin, pre) =>
    h(
      'g',
      { ref: `${pre}g`, transform: `rotate(${p.retning - 90})` },
      Array.from({ length: p.antal }, (_, i) => h('path', { ref: `${pre}w${i}`, d: 'M-0.7,0.7 A1,1 0 0 0 0.7,0.7', fill: 'none', stroke: color(skin, p.farve), 'stroke-width': 0.08, 'stroke-linecap': 'round' }))
    ),
  update(refs, p, t, ctx) {
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
    for (let i = 0; i < p.antal; i++) {
      const u = (t * 0.8 + i / p.antal) % 1;
      const s = r2(10 + u * p.str);
      setA(refs[`${ctx.pre}w${i}`], 'transform', `scale(${s})`);
      setA(refs[`${ctx.pre}w${i}`], 'stroke-width', r2(6 / s));
      setA(refs[`${ctx.pre}w${i}`], 'opacity', r2(1 - u));
    }
  },
};

const spray = {
  beskrivelse: 'Sprøjtedyser med tåge. maske "10110" tænder/slukker de enkelte dyser.',
  params: { dyser: 8, afstand: 40, hoejde: 90, maske: '', taend: 1, farve: 'kemi' },
  render(p, skin, pre) {
    const r = rng(29);
    const kids = [];
    for (let i = 0; i < p.dyser; i++) {
      const x = (i - (p.dyser - 1) / 2) * p.afstand;
      kids.push(
        h(
          'g',
          { ref: `${pre}n${i}`, transform: `translate(${r2(x)},0)` },
          h('polygon', { points: `-3,4 3,4 ${p.afstand * 0.58},${p.hoejde} ${-p.afstand * 0.58},${p.hoejde}`, fill: color(skin, p.farve), opacity: 0.3 }),
          Array.from({ length: 4 }, (_, j) => h('circle', { ref: `${pre}d${i}_${j}`, cx: r2((r() - 0.5) * p.afstand * 0.8), r: 2.6, fill: color(skin, p.farve) }))
        ),
        h('rect', { x: r2(x - 4), y: -4, width: 8, height: 9, rx: 2, fill: color(skin, 'metal2') })
      );
    }
    return h('g', null, kids);
  },
  update(refs, p, t, ctx) {
    for (let i = 0; i < p.dyser; i++) {
      const on = p.maske ? p.maske[i] === '1' : true;
      setA(refs[`${ctx.pre}n${i}`], 'opacity', on ? r2(clamp(p.taend)) : 0);
      for (let j = 0; j < 4; j++) {
        const u = (t * 1.6 + j / 4 + i * 0.13) % 1;
        setA(refs[`${ctx.pre}d${i}_${j}`], 'cy', r2(6 + u * p.hoejde));
      }
    }
  },
};

const ring = {
  beskrivelse: 'Pulserende ring der fremhæver noget, med valgfri etiket under.',
  params: { r: 46, etiket: '', farve: 'ukrudt', vis: 1, str: 24 },
  render: (p, skin, pre) =>
    h(
      'g',
      { ref: `${pre}g` },
      h('circle', { ref: `${pre}c`, r: p.r, fill: 'none', stroke: color(skin, p.farve), 'stroke-width': 6 }),
      p.etiket
        ? h('g', null, h('rect', { x: -p.etiket.length * p.str * 0.3 - 14, y: p.r + 12, width: p.etiket.length * p.str * 0.6 + 28, height: p.str * 1.6, rx: p.str * 0.8, fill: color(skin, p.farve) }), txt(0, p.r + 12 + p.str * 1.12, p.str, color(skin, 'hvid'), p.etiket))
        : null
    ),
  update(refs, p, t, ctx) {
    const v = clamp(p.vis);
    setA(refs[`${ctx.pre}g`], 'opacity', r2(v));
    setA(refs[`${ctx.pre}c`], 'r', r2(p.r * (0.6 + 0.4 * v) * (1 + 0.07 * Math.sin(t * 5))));
  },
};

function gridPoints(kol, raek, w, h0, seed) {
  const r = rng(seed);
  const pts = [];
  for (let y = 0; y < raek; y++) for (let x = 0; x < kol; x++) pts.push([r2(((x + 0.5) / kol) * w + (r() - 0.5) * (w / kol) * 0.5), r2(((y + 0.5) / raek) * h0 + (r() - 0.5) * (h0 / raek) * 0.5)]);
  return pts;
}

const prikker = {
  beskrivelse: 'Kortnåle (form: naal) eller runde prikker (form: prik), fx jordprøver eller dråber. punkter: [[x,y],...] eller gitter: [kol, raek, w, h]. vis får dem til at poppe op én for én.',
  params: { punkter: [], gitter: null, vis: 1, farve: 'signal', nummer: true, r: 15, froe: 3, form: 'naal' },
  render(p, skin, pre) {
    const pts = p.gitter ? gridPoints(p.gitter[0], p.gitter[1], p.gitter[2], p.gitter[3], p.froe) : p.punkter;
    return h(
      'g',
      null,
      pts.map((q, i) =>
        h(
          'g',
          { transform: `translate(${q[0]},${q[1]})` },
          p.form === 'prik'
            ? h('g', { ref: `${pre}p${i}` }, h('circle', { r: p.r, ...paint(skin, p.farve) }), h('circle', { cx: -p.r * 0.3, cy: -p.r * 0.3, r: p.r * 0.3, fill: color(skin, 'hvid'), opacity: 0.7 }))
            : h(
            'g',
            { ref: `${pre}p${i}` },
            h('path', { d: `M0,0 C${-p.r * 0.4},${-p.r} ${-p.r},${-p.r * 1.3} ${-p.r},${-p.r * 2} A${p.r},${p.r} 0 1 1 ${p.r},${-p.r * 2} C${p.r},${-p.r * 1.3} ${p.r * 0.4},${-p.r} 0,0 Z`, ...paint(skin, p.farve) }),
            p.nummer ? txt(0, -p.r * 1.65, p.r * 1.05, color(skin, 'hvid'), String(i + 1)) : h('circle', { cy: -p.r * 2, r: p.r * 0.4, fill: color(skin, 'hvid') })
          )
        )
      )
    );
  },
  update(refs, p, t, ctx) {
    const n = p.gitter ? p.gitter[0] * p.gitter[1] : p.punkter.length;
    for (let i = 0; i < n; i++) {
      const s = clamp(clamp(p.vis) * n - i);
      setA(refs[`${ctx.pre}p${i}`], 'transform', `scale(${r2(s < 1 ? s * (1.25 - 0.25 * s) : 1)})`);
    }
  },
};

// ---------- kort over marken ----------
const LAYERS = {
  tom: { titel: 'Marken', labels: [] },
  ndvi: { titel: 'Plantevækst (NDVI)', labels: ['Meget svag', 'Svag', 'Middel', 'God', 'Meget god'] },
  ukrudt: { titel: 'Ukrudt fundet af drone', labels: ['Afgrøde', 'Ukrudt'] },
  jord: { titel: 'Jordtype', labels: ['Sandjord', 'Lerblandet sand', 'Sandblandet ler', 'Lerjord'] },
  behov: { titel: 'Sprøjtebehov', labels: ['Ingen', 'Lav dosis', 'Normal dosis', 'Høj dosis'] },
};
export const MAP_LAYERS = Object.keys(LAYERS);
const JORD = ['sten', 'jord', 'jord2', 'muld'];

export function cellFill(cell, lag, taerskel, skin) {
  if (lag === 'ndvi') return [color(skin, `data${ndviClass(cell.ndvi) + 1}`), 1];
  if (lag === 'ukrudt') return cell.ukrudt > taerskel ? [color(skin, 'ukrudt'), 0.55 + 0.45 * cell.ukrudt] : [color(skin, 'blad'), 1];
  if (lag === 'jord') return [color(skin, JORD[cell.jord]), 1];
  if (lag === 'behov') {
    const n = need(cell, taerskel);
    return n ? [color(skin, 'kemi'), 0.3 + n * 0.23] : [color(skin, 'blad'), 1];
  }
  return [color(skin, 'mark'), 1];
}

function legendSwatches(lag, skin) {
  if (lag === 'ndvi') return [1, 2, 3, 4, 5].map((i) => [color(skin, `data${i}`), 1]);
  if (lag === 'ukrudt') return [[color(skin, 'blad'), 1], [color(skin, 'ukrudt'), 1]];
  if (lag === 'jord') return JORD.map((k) => [color(skin, k), 1]);
  if (lag === 'behov') return [[color(skin, 'blad'), 1], [color(skin, 'kemi'), 0.53], [color(skin, 'kemi'), 0.76], [color(skin, 'kemi'), 0.99]];
  return [];
}

function legendNode(p, skin, pre) {
  const ink = color(skin, 'tekst');
  return h(
    'g',
    { ref: `${pre}leg`, transform: `translate(${p.w + 34},10)` },
    h('text', { ref: `${pre}lt`, x: 0, y: 20, 'font-size': 26, 'font-weight': 700, fill: ink, 'font-family': 'var(--display)' }, ''),
    [0, 1, 2, 3, 4].map((i) =>
      h('g', { ref: `${pre}li${i}`, transform: `translate(0,${50 + i * 46})` }, h('rect', { ref: `${pre}ls${i}`, width: 30, height: 30, rx: 7, fill: 'none' }), h('text', { ref: `${pre}lx${i}`, x: 44, y: 22, 'font-size': 22, fill: ink, 'font-family': 'var(--tekst)', 'font-weight': 600 }, ''))
    )
  );
}

function updateLegend(refs, pre, lag, skin) {
  const L = LAYERS[lag];
  setT(refs[`${pre}lt`], L.titel);
  const sw = legendSwatches(lag, skin);
  for (let i = 0; i < 5; i++) {
    const on = i < L.labels.length;
    setA(refs[`${pre}li${i}`], 'opacity', on ? 1 : 0);
    setT(refs[`${pre}lx${i}`], on ? L.labels[i] : '');
    setA(refs[`${pre}ls${i}`], 'fill', on ? sw[i][0] : 'none');
    setA(refs[`${pre}ls${i}`], 'fill-opacity', on ? r2(sw[i][1]) : 0);
  }
}

const zonekort = {
  beskrivelse: 'Mark set oppefra som gitter. lag: tom, ndvi, ukrudt, jord, behov. vis fejer laget ind diagonalt. Øverste venstre hjørne i (x, y).',
  params: { kol: 24, raek: 12, w: 1200, h: 600, froe: 7, lag: 'ndvi', vis: 1, taerskel: 0.5, legende: true },
  render(p, skin, pre) {
    const cw = p.w / p.kol;
    const ch = p.h / p.raek;
    return h(
      'g',
      null,
      h('rect', { x: -6, y: -6, width: p.w + 12, height: p.h + 12, rx: 14, ...paint(skin, 'graes2') }),
      fieldData(p.froe, p.kol, p.raek).map((c, i) => h('rect', { ref: `${pre}c${i}`, x: r2(c.x * cw), y: r2(c.y * ch), width: r2(cw + 0.6), height: r2(ch + 0.6), fill: color(skin, 'mark') })),
      p.legende ? legendNode(p, skin, pre) : null
    );
  },
  update(refs, p, t, ctx) {
    const cells = ctx.cache.cells || (ctx.cache.cells = fieldData(p.froe, p.kol, p.raek));
    const v = clamp(p.vis);
    const span = p.kol + p.raek;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const shown = (c.x + c.y) / span < v * 1.0001;
      const [fill, op] = shown ? cellFill(c, p.lag, p.taerskel, ctx.skin) : [color(ctx.skin, 'mark'), 1];
      setA(refs[`${ctx.pre}c${i}`], 'fill', fill);
      setA(refs[`${ctx.pre}c${i}`], 'fill-opacity', r2(op));
    }
    if (p.legende) {
      updateLegend(refs, ctx.pre, p.lag, ctx.skin);
      setA(refs[`${ctx.pre}leg`], 'opacity', r2(v));
    }
  },
};

// Sprøjten kører i baner frem og tilbage. Bommen dækker "bom" rækker ad gangen.
export function sprayerPos(koer, kol, raek, bom) {
  const lanes = Math.ceil(raek / bom);
  const u = clamp(koer) * lanes;
  const lane = Math.min(lanes - 1, Math.floor(u));
  const frac = u - lane;
  const rev = lane % 2 === 1;
  return { lane, col: rev ? kol * (1 - frac) : kol * frac, rev, lanes };
}

export function covered(cell, pos, bom) {
  const lane = Math.floor(cell.y / bom);
  if (lane < pos.lane) return true;
  if (lane > pos.lane) return false;
  return pos.rev ? cell.x + 0.5 > pos.col : cell.x + 0.5 < pos.col;
}

const sproejtekort = {
  beskrivelse: 'Sprøjte der kører marken igennem oppefra. styring: fuld, sektion eller dyse. koer (0-1) er hvor langt den er nået.',
  params: { kol: 24, raek: 12, w: 1200, h: 600, froe: 7, taerskel: 0.5, koer: 0, styring: 'dyse', bom: 4, sektion: 2, info: true },
  render(p, skin, pre) {
    const cw = p.w / p.kol;
    const ch = p.h / p.raek;
    const cells = fieldData(p.froe, p.kol, p.raek);
    const bh = p.bom * ch;
    return h(
      'g',
      null,
      h('rect', { x: -6, y: -6, width: p.w + 12, height: p.h + 12, rx: 14, ...paint(skin, 'graes2') }),
      cells.map((c, i) => h('rect', { ref: `${pre}c${i}`, x: r2(c.x * cw), y: r2(c.y * ch), width: r2(cw + 0.6), height: r2(ch + 0.6), fill: color(skin, 'blad') })),
      cells.map((c, i) => h('rect', { ref: `${pre}s${i}`, x: r2(c.x * cw), y: r2(c.y * ch), width: r2(cw + 0.6), height: r2(ch + 0.6), fill: color(skin, 'kemi'), opacity: 0 })),
      h(
        'g',
        { ref: `${pre}t` },
        h('rect', { x: -6, y: 0, width: 12, height: bh, rx: 6, fill: color(skin, 'metal2') }),
        Array.from({ length: p.bom }, (_, j) => h('circle', { ref: `${pre}n${j}`, cx: 0, cy: r2((j + 0.5) * ch), r: Math.min(ch, cw) * 0.28, fill: color(skin, 'metal') })),
        h('g', { ref: `${pre}tb` }, h('rect', { x: -70, y: bh / 2 - 26, width: 56, height: 52, rx: 10, ...paint(skin, 'traktor') }), h('rect', { x: -58, y: bh / 2 - 16, width: 26, height: 32, rx: 5, fill: color(skin, 'rude') }))
      ),
      p.info ? h('text', { ref: `${pre}i`, x: 0, y: p.h + 52, 'font-size': 30, 'font-weight': 700, fill: color(skin, 'tekst'), 'font-family': 'var(--display)' }, '') : null
    );
  },
  update(refs, p, t, ctx) {
    const cache = ctx.cache;
    const key = `${p.froe}/${p.kol}/${p.raek}/${p.styring}/${p.taerskel}/${p.sektion}`;
    if (cache.key !== key) {
      cache.key = key;
      cache.cells = fieldData(p.froe, p.kol, p.raek);
      cache.mask = sprayMask(cache.cells, p.kol, p.raek, p.styring, p.taerskel, p.sektion);
    }
    const { cells, mask } = cache;
    const pos = sprayerPos(p.koer, p.kol, p.raek, p.bom);
    const cw = p.w / p.kol;
    const ch = p.h / p.raek;
    let sprayed = 0;
    let done = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const cov = covered(c, pos, p.bom);
      const weed = c.ukrudt > p.taerskel;
      const hit = cov && mask[i];
      done += cov ? 1 : 0;
      sprayed += hit ? 1 : 0;
      setA(refs[`${ctx.pre}c${i}`], 'fill', color(ctx.skin, weed && !hit ? 'ukrudt' : 'blad'));
      setA(refs[`${ctx.pre}s${i}`], 'opacity', hit ? 0.5 : 0);
    }
    const x = r2(pos.col * cw);
    setA(refs[`${ctx.pre}t`], 'transform', `translate(${x},${r2(pos.lane * p.bom * ch)})`);
    setA(refs[`${ctx.pre}tb`], 'transform', pos.rev ? 'scale(-1,1)' : 'scale(1,1)');
    const col = Math.min(p.kol - 1, Math.max(0, Math.floor(pos.col)));
    for (let j = 0; j < p.bom; j++) {
      const idx = (pos.lane * p.bom + j) * p.kol + col;
      const on = p.koer > 0 && p.koer < 1 && idx < cells.length && mask[idx];
      setA(refs[`${ctx.pre}n${j}`], 'fill', color(ctx.skin, on ? 'kemi' : 'metal'));
    }
    if (p.info) setT(refs[`${ctx.pre}i`], `Kørt: ${Math.round((done / cells.length) * 100)} %   ·   Sprøjtet: ${Math.round((sprayed / cells.length) * 100)} % af marken`);
  },
};

const kurve = {
  beskrivelse: 'Linjediagram. vaerdier: [tal...], etiketter: [tekst...]. vis tegner kurven frem. Bunden ligger ved y = 0.',
  params: { vaerdier: [], etiketter: [], max: 100, w: 600, h: 300, farve: 'data5', vis: 1 },
  render(p, skin, pre) {
    const ink = color(skin, 'tekst');
    const n = p.vaerdier.length;
    return h(
      'g',
      null,
      h('path', { d: `M0,${-p.h} V0 H${p.w}`, fill: 'none', stroke: ink, 'stroke-width': 3, opacity: 0.6 }),
      h('path', { ref: `${pre}p`, fill: 'none', stroke: color(skin, p.farve), 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      p.etiketter.map((e, i) => txt(r2((i / Math.max(1, n - 1)) * p.w), 38, 22, ink, e, { 'font-family': 'var(--tekst)' }))
    );
  },
  update(refs, p, t, ctx) {
    const n = p.vaerdier.length;
    const pts = p.vaerdier.map((v, i) => [(i / Math.max(1, n - 1)) * p.w, -(v / (p.max || 1)) * p.h]);
    setA(refs[`${ctx.pre}p`], 'd', pathD(truncate(pts, clamp(p.vis))));
  },
};

// ---------- afgrøde med ukrudt ----------
export function weedSet(p) {
  if (Array.isArray(p.ukrudtliste)) return new Set(p.ukrudtliste);
  const r = rng(p.froe);
  const s = new Set();
  for (let i = 0; i < p.antal; i++) if (r() < p.ukrudt) s.add(i);
  return s;
}

const plantX = (p, i) => -p.bredde / 2 + ((i + 0.5) / p.antal) * p.bredde;

const afgroede = {
  beskrivelse: 'Række af hvede med ukrudt imellem, set fra siden. sproejtet (0-1) fejer sprøjtemiddel over rækken fra venstre; ramt ukrudt visner. praecis: true = kun ukrudtet rammes. ring (0-1) fremhæver ukrudtet. ukrudtliste: [indeks...] bestemmer selv, hvilke planter der er ukrudt.',
  params: { bredde: 1200, antal: 30, hoejde: 90, ukrudt: 0.2, ukrudtliste: null, froe: 3, sproejtet: 0, praecis: false, ring: 0, vis: 1 },
  render(p, skin, pre) {
    const weeds = weedSet(p);
    const hh = p.hoejde;
    const kids = [];
    for (let i = 0; i < p.antal; i++) {
      const x = r2(plantX(p, i));
      const weed = weeds.has(i);
      const body = weed
        ? [
            h('path', { d: `M0,0 Q${-hh * 0.35},${-hh * 0.1} ${-hh * 0.42},${-hh * 0.3} Q${-hh * 0.15},${-hh * 0.22} 0,${-hh * 0.08} Z`, ...paint(skin, 'graes2') }),
            h('path', { d: `M0,0 Q${hh * 0.35},${-hh * 0.12} ${hh * 0.4},${-hh * 0.34} Q${hh * 0.12},${-hh * 0.24} 0,${-hh * 0.08} Z`, ...paint(skin, 'graes2') }),
            h('rect', { x: -2, y: -hh * 0.62, width: 4, height: hh * 0.62, rx: 2, fill: color(skin, 'graes2') }),
            h('circle', { cy: -hh * 0.66, r: hh * 0.11, ...paint(skin, 'ukrudt') }),
          ]
        : [
            h('path', { d: `M0,0 Q${-hh * 0.3},${-hh * 0.2} ${-hh * 0.36},${-hh * 0.48} Q${-hh * 0.12},${-hh * 0.3} 2,${-hh * 0.1} Z`, ...paint(skin, 'blad') }),
            h('path', { d: `M0,0 Q${hh * 0.3},${-hh * 0.24} ${hh * 0.32},${-hh * 0.55} Q${hh * 0.1},${-hh * 0.32} -2,${-hh * 0.1} Z`, ...paint(skin, 'blad2') }),
            h('rect', { x: -2, y: -hh * 0.8, width: 4, height: hh * 0.8, rx: 2, fill: color(skin, 'blad2') }),
            h('ellipse', { cy: -hh * 0.9, rx: hh * 0.06, ry: hh * 0.14, ...paint(skin, 'blad') }),
          ];
      kids.push(
        h(
          'g',
          { transform: `translate(${x},0)` },
          h('g', { ref: `${pre}p${i}` }, body, h('g', { ref: `${pre}d${i}`, opacity: 0 }, [-0.3, 0, 0.3].map((dx, j) => h('circle', { cx: r2(dx * hh * 0.4), cy: r2(-hh * (0.3 + j * 0.15)), r: 3.2, fill: color(skin, 'kemi') })))),
          weed ? h('circle', { ref: `${pre}r${i}`, cy: r2(-hh * 0.4), r: r2(hh * 0.55), fill: 'none', stroke: color(skin, 'ukrudt'), 'stroke-width': 4, opacity: 0 }) : null
        )
      );
    }
    return h('g', { ref: `${pre}g` }, kids);
  },
  update(refs, p, t, ctx) {
    const weeds = ctx.cache.weeds || (ctx.cache.weeds = weedSet(p));
    const edge = -p.bredde / 2 + clamp(p.sproejtet) * p.bredde;
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
    for (let i = 0; i < p.antal; i++) {
      const weed = weeds.has(i);
      const hit = p.sproejtet > 0 && plantX(p, i) < edge;
      const sway = Math.sin(t * 1.6 + i * 0.7) * 3;
      const wilt = weed && hit ? 1 : 0;
      setA(refs[`${ctx.pre}p${i}`], 'transform', `rotate(${r2(sway + wilt * 38)})`);
      setA(refs[`${ctx.pre}p${i}`], 'opacity', wilt ? 0.45 : 1);
      setA(refs[`${ctx.pre}d${i}`], 'opacity', hit && (weed || !p.praecis) ? 0.85 : 0);
      if (weed) setA(refs[`${ctx.pre}r${i}`], 'opacity', r2(clamp(p.ring) * (1 - wilt)));
    }
  },
};


const roedder = {
  beskrivelse: 'Rodnet der vokser ned fra (x, y), fx under en plante. dybde og bredde i verdensenheder, grene = sidegrene, knolde = små knolde på rødderne (kløverens rodknolde). vis får rødderne til at vokse.',
  params: { dybde: 260, bredde: 240, grene: 6, knolde: 0, froe: 4, tyk: 8, farve: 'straa2', knoldfarve: 'data3', vis: 1 },
  render(p, skin, pre) {
    const r = rng(p.froe);
    const main = [[0, 0]];
    for (let i = 1; i <= 6; i++) main.push([r2((r() - 0.5) * p.bredde * 0.12), r2((p.dybde * i) / 6)]);
    const paths = [main];
    for (let i = 0; i < p.grene; i++) {
      const a = main[1 + Math.floor((i / Math.max(1, p.grene)) * 4)];
      const side = i % 2 ? 1 : -1;
      const b = [a[0] + side * (p.bredde / 2) * (0.55 + 0.45 * r()), a[1] + p.dybde * (0.18 + 0.25 * r())];
      paths.push(quadPts(a, b, side * 30, 10));
    }
    const knolde = Array.from({ length: p.knolde }, (_, i) => {
      const path = paths[1 + (i % Math.max(1, paths.length - 1))] || main;
      return path[Math.min(path.length - 1, 3 + Math.floor(r() * (path.length - 4)))];
    });
    const stroke = { fill: 'none', stroke: color(skin, p.farve), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1' };
    return h(
      'g',
      null,
      paths.map((pts, i) => h('path', { ref: `${pre}r${i}`, d: pathD(pts), 'stroke-width': i ? p.tyk * 0.6 : p.tyk, 'stroke-dashoffset': 1, ...stroke })),
      knolde.map((q, i) => h('g', { transform: `translate(${r2(q[0])},${r2(q[1])})` }, h('circle', { ref: `${pre}k${i}`, r: p.tyk * 1.3, ...paint(skin, p.knoldfarve) })))
    );
  },
  update(refs, p, t, ctx) {
    const v = clamp(p.vis);
    // Hovedroden vokser først, så grenene en efter en, til sidst popper knoldene frem.
    setA(refs[`${ctx.pre}r0`], 'stroke-dashoffset', r2(1 - clamp(v / 0.5)));
    for (let i = 1; i <= p.grene; i++) setA(refs[`${ctx.pre}r${i}`], 'stroke-dashoffset', r2(1 - clamp((v - 0.15 - (i / p.grene) * 0.45) / 0.3)));
    for (let i = 0; i < p.knolde; i++) setA(refs[`${ctx.pre}k${i}`], 'transform', `scale(${r2(ease(clamp((v - 0.75 - (i / p.knolde) * 0.15) / 0.1)))})`);
  },
};

const skala = {
  beskrivelse: 'Vandret skala med farveforløb og en markør, fx pH 0-14. vaerdi kan være et udtryk, så markøren glider. farver: liste af farvenøgler fra venstre mod højre. etiketter: [[værdi, "tekst"], ...] under skalaen. Midten af skalaen ligger i (x, y).',
  params: { min: 0, max: 14, vaerdi: 7, w: 800, h: 44, trin: 1, decimaler: 1, enhed: '', titel: '', farver: ['data1', 'data3', 'data5'], etiketter: [], str: 24, vis: 1 },
  render(p, skin, pre) {
    const id = `${pre}grad`.replace(/[^\w-]/g, '_');
    const X = (v) => r2(-p.w / 2 + ((v - p.min) / (p.max - p.min || 1)) * p.w);
    const ticks = [];
    const n = Math.min(40, Math.floor((p.max - p.min) / p.trin + 1e-9));
    for (let i = 0; i <= n; i++) {
      const v = p.min + i * p.trin;
      ticks.push(h('line', { x1: X(v), x2: X(v), y1: p.h / 2, y2: p.h / 2 + 10, stroke: color(skin, 'tekst'), 'stroke-width': 2 }), txt(X(v), p.h / 2 + 12 + p.str, p.str * 0.8, color(skin, 'tekst'), fmt(v, 0), { 'font-family': 'var(--tekst)' }));
    }
    return h(
      'g',
      { ref: `${pre}g` },
      h('defs', null, h('linearGradient', { id }, p.farver.map((f, i) => h('stop', { offset: r2(i / Math.max(1, p.farver.length - 1)), 'stop-color': color(skin, f) })))),
      p.titel ? txt(0, -p.h / 2 - p.str * 2.6, p.str, color(skin, 'tekst'), p.titel, { ref: `${pre}ti`, 'font-weight': 700 }) : null,
      h('rect', { x: -p.w / 2, y: -p.h / 2, width: p.w, height: p.h, rx: p.h / 2, fill: `url(#${id})`, stroke: color(skin, 'panel2'), 'stroke-width': 3 }),
      ticks,
      p.etiketter.map(([v, s]) => txt(X(v), p.h / 2 + 22 + p.str * 2.1, p.str * 0.85, color(skin, 'tekst'), s, { 'font-family': 'var(--tekst)' })),
      h('g', { ref: `${pre}m` }, h('polygon', { points: `0,${-p.h / 2 + 4} -14,${-p.h / 2 - 20} 14,${-p.h / 2 - 20}`, fill: color(skin, 'tekst') }), txt(0, -p.h / 2 - 30, p.str, color(skin, 'tekst'), '', { ref: `${pre}v`, 'font-weight': 700 }))
    );
  },
  update(refs, p, t, ctx) {
    const v = Math.min(p.max, Math.max(p.min, p.vaerdi));
    setA(refs[`${ctx.pre}m`], 'transform', `translate(${r2(-p.w / 2 + ((v - p.min) / (p.max - p.min || 1)) * p.w)},0)`);
    setT(refs[`${ctx.pre}v`], fmt(p.vaerdi, p.decimaler) + (p.enhed ? ' ' + p.enhed : ''));
    if (p.titel) setT(refs[`${ctx.pre}ti`], template(p.titel, ctx.vars));
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
  },
};

// ---------- flow: noget der strømmer langs en rute ----------
// Strøm i ledninger, vand i rør, blod i årer, data i kabler, varme, ioner, trafik ...
// Ruten (punkter) er verdenskoordinater som i sti. Partiklerne løber selv; fart er i enheder pr. sekund.
const FLOW_FORMS = ['elektron', 'prik', 'draabe', 'pakke', 'pil'];
function flowParticle(skin, p, i, pre) {
  const r = p.r;
  const fill = color(skin, p.farve);
  const shape =
    p.form === 'elektron'
      ? [h('circle', { r, fill }), txt(0, r2(r * 0.42), r2(r * 1.4), color(skin, 'blaek'), '−', { 'font-family': 'var(--tekst)', 'font-weight': 800 })]
      : p.form === 'draabe'
        ? h('path', { d: `M${r2(r * 1.3)},0 C${r2(r * 0.4)},${r2(-r)} ${r2(-r)},${r2(-r)} ${r2(-r)},0 C${r2(-r)},${r2(r)} ${r2(r * 0.4)},${r2(r)} ${r2(r * 1.3)},0 Z`, fill })
        : p.form === 'pakke'
          ? [h('rect', { x: -r * 1.3, y: -r * 0.9, width: r * 2.6, height: r * 1.8, rx: r * 0.4, fill }), h('path', { d: `M${-r * 1.3},${-r * 0.9} L0,${r2(r * 0.2)} L${r * 1.3},${-r * 0.9}`, fill: 'none', stroke: color(skin, 'blaek'), 'stroke-width': r2(r * 0.18), opacity: 0.6 })]
          : p.form === 'pil'
            ? h('path', { d: `M${-r},${-r} L${r},0 L${-r},${r}`, fill: 'none', stroke: fill, 'stroke-width': r2(r * 0.55), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
            : h('circle', { r, fill });
  return h('g', { ref: `${pre}f${i}` }, shape);
}
function polyMeasure(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}
function pointAt(pts, cum, d) {
  let i = 1;
  while (i < pts.length - 1 && cum[i] < d) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const u = (d - cum[i - 1]) / seg;
  const a = pts[i - 1];
  const b = pts[i];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
const flow = {
  beskrivelse: `Noget der strømmer langs en rute: strøm i ledninger (form: elektron), vand i rør (draabe), data i kabler (pakke), varme eller blod (prik), retning (pil). Former: ${FLOW_FORMS.join(', ')}. punkter er verdenskoordinater (x og y er 0) som i sti. leder: true tegner ledningen/røret (tyk, lederfarve). fart er enheder pr. sekund (negativ = baglæns, 0 = står stille). flyd (0-1) styrer hvor stor en del af partiklerne der løber, så strømmen kan tændes og slukkes. vis tegner ledningen frem.`,
  params: { x: 0, y: 0, punkter: [[0, 0], [400, 0]], leder: true, tyk: 16, lederfarve: 'metal2', farve: 'stroem', form: 'elektron', antal: 12, fart: 120, r: 9, flyd: 1, vis: 1 },
  tjek: (p) => (FLOW_FORMS.includes(p.form) ? [] : [`flow kender ikke formen "${p.form}". Brug ${FLOW_FORMS.join(', ')}.${hint(p.form, FLOW_FORMS)}`]),
  render(p, skin, pre) {
    return h(
      'g',
      null,
      p.leder ? h('path', { ref: `${pre}l`, d: pathD(p.punkter), fill: 'none', stroke: color(skin, p.lederfarve), 'stroke-width': p.tyk, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }) : null,
      Array.from({ length: p.antal }, (_, i) => flowParticle(skin, p, i, pre))
    );
  },
  update(refs, p, t, ctx) {
    const key = p.punkter.flat().join();
    if (ctx.cache.key !== key) Object.assign(ctx.cache, { key, cum: polyMeasure(p.punkter) });
    const cum = ctx.cache.cum;
    const L = cum[cum.length - 1] || 1;
    const v = clamp(p.vis);
    if (p.leder) setA(refs[`${ctx.pre}l`], 'stroke-dashoffset', r2(1 - v));
    const on = clamp(p.flyd) * p.antal;
    for (let i = 0; i < p.antal; i++) {
      const u = (((i / p.antal + (t * p.fart) / L) % 1) + 1) % 1;
      const [x, y, a] = pointAt(p.punkter, cum, u * L);
      const el = refs[`${ctx.pre}f${i}`];
      // Partikler vises kun på den del af ruten, der er tegnet, og kun så mange som flyd siger.
      const show = u <= v ? clamp(on - i) : 0;
      // Kun dråber og pile peger i strømmens retning; elektroner og pakker står altid ret.
      const rot = p.form === 'draabe' || p.form === 'pil' ? ` rotate(${r2((a * 180) / Math.PI)})` : '';
      setA(el, 'transform', `translate(${r2(x)},${r2(y)})${rot} scale(${r2(show)})`);
    }
  },
};

// ---------- bølge: lyd, lys, radio, vand ----------
const boelge = {
  beskrivelse: 'Bølge fra fra til til (verdenskoordinater, x og y er 0): lyd, lys, radio, vandbølger, svingninger. amplitude og boelgelaengde i enheder, fart = bølgelængder pr. sekund (0 = står stille). vis tegner bølgen frem fra start.',
  params: { x: 0, y: 0, fra: [0, 0], til: [600, 0], amplitude: 40, boelgelaengde: 120, fart: 1, farve: 'signal', bredde: 6, vis: 1 },
  render: (p, skin, pre) => h('path', { ref: `${pre}p`, fill: 'none', stroke: color(skin, p.farve), 'stroke-width': p.bredde, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  update(refs, p, t, ctx) {
    const [x0, y0] = p.fra;
    const dx = p.til[0] - x0;
    const dy = p.til[1] - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const n = Math.max(2, Math.ceil((len * clamp(p.vis)) / 8));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const d = (i / n) * len * clamp(p.vis);
      const w = Math.sin(((d / (p.boelgelaengde || 1)) - t * p.fart) * Math.PI * 2) * p.amplitude;
      pts.push([x0 + (dx / len) * d + nx * w, y0 + (dy / len) * d + ny * w]);
    }
    setA(refs[`${ctx.pre}p`], 'd', pathD(pts));
    setA(refs[`${ctx.pre}p`], 'opacity', p.vis > 0.02 ? 1 : 0);
  },
};

// ---------- måler: viser med nål ----------
const maaler = {
  beskrivelse: 'Rund måler med nål (speedometer, voltmeter, tryk, temperatur). vaerdi kan være et udtryk, så nålen følger en skyder. Midten (nålens akse) ligger i (x, y). farver går fra lav til høj.',
  params: { min: 0, max: 100, vaerdi: 50, r: 120, enhed: '', etiket: '', decimaler: 0, farver: ['data5', 'data3', 'data1'], str: 30, vis: 1 },
  render(p, skin, pre) {
    const arc = (a0, a1, rr) => {
      const P = (a) => [r2(Math.cos(a) * rr), r2(Math.sin(a) * rr)];
      const [x0, y0] = P(a0);
      const [x1, y1] = P(a1);
      return `M${x0},${y0} A${rr},${rr} 0 0 1 ${x1},${y1}`;
    };
    const n = p.farver.length;
    return h(
      'g',
      { ref: `${pre}g` },
      h('path', { d: `${arc(Math.PI, 2 * Math.PI, p.r)} L${p.r},${p.r * 0.18} L${-p.r},${p.r * 0.18} Z`, ...paint(skin, 'panel') }),
      p.farver.map((f, i) => h('path', { d: arc(Math.PI + (i / n) * Math.PI, Math.PI + ((i + 1) / n) * Math.PI, p.r * 0.8), fill: 'none', stroke: color(skin, f), 'stroke-width': p.r * 0.16 })),
      h('g', { ref: `${pre}n` }, h('path', { d: `M0,${-p.r * 0.05} L${p.r * 0.78},0 L0,${p.r * 0.05} Z`, fill: color(skin, 'blaek') })),
      h('circle', { r: p.r * 0.09, fill: color(skin, 'blaek') }),
      txt(0, r2(p.r * 0.18 + p.str * 1.2), p.str, color(skin, 'tekst'), '', { ref: `${pre}v`, 'font-weight': 700 }),
      p.etiket ? txt(0, r2(p.r * 0.18 + p.str * 2.2), p.str * 0.7, color(skin, 'tekst'), p.etiket, { ref: `${pre}e`, 'font-family': 'var(--tekst)' }) : null
    );
  },
  update(refs, p, t, ctx) {
    const u = clamp((p.vaerdi - p.min) / (p.max - p.min || 1));
    setA(refs[`${ctx.pre}n`], 'transform', `rotate(${r2(180 + u * 180)})`);
    setT(refs[`${ctx.pre}v`], fmt(p.vaerdi, p.decimaler) + (p.enhed ? ' ' + p.enhed : ''));
    if (p.etiket) setT(refs[`${ctx.pre}e`], template(p.etiket, ctx.vars));
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
  },
};

// ---------- logisk port: OG, ELLER, IKKE, XOR, NAND, NOR ----------
const GATES = { OG: (a, b) => a && b, ELLER: (a, b) => a || b, IKKE: (a) => !a, XOR: (a, b) => a !== b, NAND: (a, b) => !(a && b), NOR: (a, b) => !(a || b) };
const gateBody = (type) => {
  if (type === 'OG' || type === 'NAND') return 'M-40,-40 H0 A40,40 0 0 1 0,40 H-40 Z';
  if (type === 'IKKE') return 'M-40,-36 L32,0 L-40,36 Z';
  return 'M-46,-40 Q-20,-40 0,-30 Q30,-16 44,0 Q30,16 0,30 Q-20,40 -46,40 Q-30,0 -46,-40 Z';
};
const port = {
  beskrivelse: `Logisk port med standardsymbol: type ${Object.keys(GATES).join(', ')}. a og b er indgange (0 eller 1, gerne udtryk); udgangen regnes ud. Ledninger med 1 lyser (farve), 0 er grå. Midten i (x, y); indgange i (x-80, y-20) og (x-80, y+20) (IKKE: (x-80, y)), udgang i (x+80, y) ved skala 1, så flow-ledninger kan sættes på.`,
  params: { type: 'OG', a: 0, b: 0, farve: 'stroem', etiket: true, vis: 1 },
  tjek: (p) => (GATES[p.type] ? [] : [`port kender ikke typen "${p.type}". Brug ${Object.keys(GATES).join(', ')}.${hint(p.type, Object.keys(GATES))}`]),
  render(p, skin, pre) {
    const one = p.type === 'IKKE';
    const ins = one ? [0] : [-20, 20];
    const neg = ['IKKE', 'NAND', 'NOR'].includes(p.type);
    const wire = (ref, d) => h('path', { ref, d, fill: 'none', stroke: color(skin, 'metal2'), 'stroke-width': 7, 'stroke-linecap': 'round' });
    return h(
      'g',
      { ref: `${pre}g` },
      ins.map((y, i) => wire(`${pre}i${i}`, `M-80,${y} H-36`)),
      wire(`${pre}o`, `M${neg ? 54 : 40},0 H80`),
      h('path', { d: gateBody(p.type), ...paint(skin, 'panel') }),
      p.type === 'XOR' ? h('path', { d: 'M-56,-40 Q-40,0 -56,40', fill: 'none', stroke: color(skin, 'blaek'), 'stroke-width': 4 }) : null,
      neg ? h('circle', { cx: one ? 39 : 47, r: 7, ...paint(skin, 'panel') }) : null,
      p.etiket ? txt(one ? -10 : -6, 7, 18, color(skin, 'tekst'), p.type, { 'font-family': 'var(--tekst)', 'font-weight': 800 }) : null,
      [...ins.map((y, i) => [`${pre}vi${i}`, -92, y]), [`${pre}vo`, 92, 0]].map(([ref, x, y]) => txt(x, y + 7, 20, color(skin, 'tekst'), '', { ref, 'font-weight': 700 }))
    );
  },
  update(refs, p, t, ctx) {
    const a = p.a > 0.5;
    const b = p.b > 0.5;
    const o = GATES[p.type](a, b);
    const on = color(ctx.skin, p.farve);
    const off = color(ctx.skin, 'metal2');
    const vals = p.type === 'IKKE' ? [a] : [a, b];
    vals.forEach((v, i) => {
      setA(refs[`${ctx.pre}i${i}`], 'stroke', v ? on : off);
      setT(refs[`${ctx.pre}vi${i}`], v ? '1' : '0');
    });
    setA(refs[`${ctx.pre}o`], 'stroke', o ? on : off);
    setT(refs[`${ctx.pre}vo`], o ? '1' : '0');
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
  },
};

// ---------- glød: lys fra en pære, en skærm, en stjerne ----------
const gloed = {
  beskrivelse: 'Blødt lysskær (radial glød) med midten i (x, y), fx en pære der tænder (læg den ved pærens anker lys), en skærm eller en stjerne. styrke 0-1 tænder og slukker; puls får lyset til at blafre/pulsere.',
  params: { r: 110, farve: 'lys', styrke: 1, puls: 0 },
  render(p, skin, pre) {
    const id = `${pre}glow`.replace(/[^\w-]/g, '_');
    return h('g', null, h('defs', null, h('radialGradient', { id }, h('stop', { offset: 0, 'stop-color': color(skin, p.farve), 'stop-opacity': 0.95 }), h('stop', { offset: 0.45, 'stop-color': color(skin, p.farve), 'stop-opacity': 0.45 }), h('stop', { offset: 1, 'stop-color': color(skin, p.farve), 'stop-opacity': 0 }))), h('circle', { ref: `${pre}c`, r: p.r, fill: `url(#${id})` }));
  },
  update(refs, p, t, ctx) {
    const k = clamp(p.styrke) * (1 - p.puls * 0.25 * (1 + Math.sin(t * 6)));
    setA(refs[`${ctx.pre}c`], 'opacity', r2(k));
    setA(refs[`${ctx.pre}c`], 'transform', `scale(${r2(0.6 + 0.4 * clamp(p.styrke))})`);
  },
};

// ---------- kontakt: afbryder der åbner og lukker ----------
const kontakt = {
  beskrivelse: 'Afbryder (kontakt) mellem to poler: taendt 0 = åben (armen løftet), 1 = lukket. Glider mellem trin. Polerne ligger i (x - laengde/2, y) og (x + laengde/2, y), så flow-ledninger kan sættes på; lad flyd følge taendt.',
  params: { taendt: 0, laengde: 90, farve: 'metal2', vis: 1 },
  render: (p, skin, pre) =>
    h(
      'g',
      { ref: `${pre}g` },
      h('circle', { cx: -p.laengde / 2, r: 9, ...paint(skin, p.farve) }),
      h('circle', { cx: p.laengde / 2, r: 9, ...paint(skin, p.farve) }),
      h('g', { ref: `${pre}arm`, transform: `translate(${-p.laengde / 2},0)` }, h('rect', { x: 0, y: -5, width: p.laengde, height: 10, rx: 5, ...paint(skin, p.farve) }))
    ),
  update(refs, p, t, ctx) {
    setA(refs[`${ctx.pre}arm`], 'transform', `translate(${-p.laengde / 2},0) rotate(${r2(-35 * (1 - clamp(p.taendt)))})`);
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
  },
};

const krystal = {
  beskrivelse: 'Ionkrystal som gitter af to ioner på skift, fx salt (a: Na+, b: Cl-). kol × raek ioner med midten i (x, y). oploes (0-1) lader ionerne løsne sig udefra og drive væk, som når salt opløses i vand.',
  params: { a: 'Na+', b: 'Cl-', kol: 5, raek: 5, r: 18, afstand: 2.5, oploes: 0, spred: 9, froe: 2, ladning: true, vis: 1 },
  tjek: (p) => [p.a, p.b].filter((f) => !ATOMS[f]).map(unknownFormula),
  render(p, skin, pre) {
    const d = p.afstand * p.r;
    return h(
      'g',
      { ref: `${pre}g` },
      latticeCells(p).map((c, i) => {
        const f = (c.i + c.j) % 2 ? p.b : p.a;
        const at = ATOMS[f][0];
        return h('g', { ref: `${pre}i${i}`, transform: `translate(${r2(c.x * d)},${r2(c.y * d)})` }, atomNode(skin, at[0], p.r, false), p.ladning ? chargeBadge(skin, f, p.r, atomR(at[0], 1), -atomR(at[0], 1)) : null);
      })
    );
  },
  update(refs, p, t, ctx) {
    const d = p.afstand * p.r;
    const key = `${p.kol}x${p.raek}`;
    if (ctx.cache.key !== key) Object.assign(ctx.cache, { key, cells: latticeCells(p) });
    const cells = ctx.cache.cells;
    const n = cells.length;
    cells.forEach((c, i) => {
      // De yderste ioner går først (de har færrest naboer). u er hvor langt ionen er kommet væk.
      const u = ease(clamp(p.oploes * (n + 4) / 4 - c.rank / 4));
      const x = (c.x + c.dx * u * p.spred) * d;
      const y = (c.y + c.dy * u * p.spred) * d + Math.sin(t * 1.3 + i) * u * p.r * 0.4;
      setA(refs[`${ctx.pre}i${i}`], 'transform', `translate(${r2(x)},${r2(y)})`);
    });
    setA(refs[`${ctx.pre}g`], 'opacity', r2(clamp(p.vis)));
  },
};
function latticeCells(p) {
  const r = rng(p.froe);
  const cells = [];
  for (let j = 0; j < p.raek; j++)
    for (let i = 0; i < p.kol; i++) {
      const x = i - (p.kol - 1) / 2;
      const y = j - (p.raek - 1) / 2;
      const a = Math.atan2(y, x || 0.01) + (r() - 0.5) * 0.8;
      cells.push({ i, j, x, y, dx: Math.cos(a), dy: Math.sin(a), dist: Math.max(Math.abs(x) / p.kol, Math.abs(y) / p.raek) + r() * 0.01 });
    }
  [...cells].sort((m, n) => n.dist - m.dist).forEach((c, k) => (c.rank = k));
  return cells;
}

export const ELEMENTS = { afgroede, tekst, boks, pil, sti, taeller, soejler, kurve, molekyle, reaktion, kredsloeb, regn, straale, signal, spray, ring, prikker, zonekort, sproejtekort, roedder, skala, krystal, flow, boelge, maaler, port, gloed, kontakt };
