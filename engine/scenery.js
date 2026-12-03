// Baggrunde. Hver baggrund er en række lag med en parallakse-faktor f:
// f = 1 følger verden (kameraet), f < 1 ligger længere væk og flytter sig mindre.
// Verden: synsfelt 1600 x 900, jorden ligger ved y = 700, himlen fortsætter op til rummet (y = -4200).

import { h } from './vnode.js';
import { color, paint } from './skin.js';
import { rng } from './util.js';

export const VIEW_W = 1600;
export const VIEW_H = 900;
export const GROUND = 700;
const X0 = -3000;
const X1 = 4600;

const cloud = (skin, x, y, s) =>
  h('g', { transform: `translate(${x},${y}) scale(${s})` }, h('rect', { x: 0, y: 12, width: 120, height: 28, rx: 14, ...paint(skin, 'sky') }), h('rect', { x: 26, y: 0, width: 62, height: 30, rx: 15, ...paint(skin, 'sky') }));

const stars = (skin, n, x0, x1, y0, y1, seed) => {
  const r = rng(seed);
  const out = [];
  for (let i = 0; i < n; i++) out.push(h('circle', { cx: Math.round(x0 + r() * (x1 - x0)), cy: Math.round(y0 + r() * (y1 - y0)), r: i % 4 ? 1.6 : 2.8, fill: color(skin, 'stjerne'), opacity: 0.55 + r() * 0.45 }));
  return out;
};

const hills = (y, amp, seed) => {
  const r = rng(seed);
  let d = `M${X0},${y}`;
  for (let x = X0; x < X1; x += 400) d += ` Q${x + 200},${Math.round(y - amp * (0.4 + r()))} ${x + 400},${y}`;
  return `${d} V${GROUND + 1500} H${X0} Z`;
};

function grad(id, stops, y1, y2) {
  return h('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1, x2: 0, y2 }, stops.map(([o, c]) => h('stop', { offset: o, 'stop-color': c })));
}

function mark(skin, o, id) {
  const sky = `${id}-sky`;
  const layers = [
    {
      f: 1,
      node: h(
        'g',
        null,
        h('defs', null, grad(sky, [[0, color(skin, 'rum')], [0.38, color(skin, 'rum')], [0.7, color(skin, 'himmel1')], [1, color(skin, 'himmel2')]], -4200, GROUND)),
        h('rect', { x: X0, y: -4400, width: X1 - X0, height: GROUND + 4500, fill: `url(#${sky})` }),
        stars(skin, 140, X0, X1, -4300, -1900, 3),
        cloud(skin, -300, -700, 1.6),
        cloud(skin, 900, -1100, 2.2),
        cloud(skin, 300, -1700, 1.8),
        cloud(skin, 1500, -2100, 1.4)
      ),
    },
    // sol: false fjerner baggrundens sol, fx når figuren sol (med ansigt) skal stå på himlen.
    { f: 0.6, node: h('g', null, o.sol ? [h('circle', { cx: 1270, cy: 150, r: 70, fill: color(skin, 'sol'), opacity: 0.18 }), h('circle', { cx: 1270, cy: 150, r: 46, ...paint(skin, 'sol') })] : null) },
    { f: 0.45, node: h('g', null, cloud(skin, 160, 110, 1), cloud(skin, 620, 70, 0.7), cloud(skin, 980, 190, 0.85), cloud(skin, -400, 160, 0.9), cloud(skin, 1900, 120, 1)) },
    { f: 0.65, node: h('g', null, h('path', { d: hills(560, 90, 11), ...paint(skin, 'bakke1') }), o.lade ? barn(skin, 1180, 548, 0.9) : null) },
    { f: 0.82, node: h('path', { d: hills(610, 60, 12), ...paint(skin, 'bakke2') }) },
    {
      f: 1,
      node: h(
        'g',
        null,
        h('rect', { x: X0, y: 650, width: X1 - X0, height: 1500, ...paint(skin, 'mark') }),
        [690, 740, 800, 870].map((y) => h('path', { d: `M${X0},${y} Q800,${y - 10} ${X1},${y}`, fill: 'none', stroke: color(skin, 'raekke'), 'stroke-width': 5, 'stroke-linecap': 'round' }))
      ),
    },
  ];
  return { fill: color(skin, 'himmel2'), layers };
}

function barn(skin, x, y, s) {
  return h(
    'g',
    { transform: `translate(${x},${y}) scale(${s})` },
    h('rect', { x: -44, y: -56, width: 88, height: 60, ...paint(skin, 'lade') }),
    h('path', { d: 'M-54,-56 L0,-94 L54,-56 Z', ...paint(skin, 'tag') }),
    h('rect', { x: -12, y: -32, width: 24, height: 36, ...paint(skin, 'tag') })
  );
}

function kort(skin, o) {
  const [fx, fy, fw, fh] = o.mark;
  const r = rng(5);
  const trees = [];
  for (let x = fx - 40; x < fx + fw + 60; x += 46) trees.push(h('circle', { cx: x, cy: fy - 46 + r() * 10, r: 22 + r() * 8, ...paint(skin, 'blad2') }));
  for (let y = fy; y < fy + fh; y += 52) trees.push(h('circle', { cx: fx - 50 + r() * 8, cy: y, r: 20 + r() * 8, ...paint(skin, 'blad2') }));
  return {
    fill: color(skin, 'graes'),
    layers: [
      {
        f: 1,
        node: h(
          'g',
          null,
          h('rect', { x: X0, y: -3000, width: X1 - X0, height: 7000, fill: color(skin, 'graes') }),
          h('rect', { x: X0, y: fy + fh + 50, width: X1 - X0, height: 44, fill: color(skin, 'beton') }),
          h('rect', { x: fx - 12, y: fy - 12, width: fw + 24, height: fh + 24, rx: 18, fill: color(skin, 'graes2') }),
          h('rect', { x: fx, y: fy, width: fw, height: fh, rx: 10, ...paint(skin, 'mark') }),
          Array.from({ length: Math.floor(fh / 50) }, (_, i) => h('path', { d: `M${fx + 8},${fy + 25 + i * 50} H${fx + fw - 8}`, stroke: color(skin, 'raekke'), 'stroke-width': 3, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round' })),
          trees,
          o.lade ? h('g', { transform: `translate(${fx + fw + 120},${fy + 60})` }, h('rect', { x: -60, y: -40, width: 120, height: 80, ...paint(skin, 'tag') }), h('rect', { x: -60, y: -40, width: 120, height: 14, ...paint(skin, 'lade') })) : null
        ),
      },
    ],
  };
}

function jordprofil(skin, o) {
  const r = rng(9);
  const stones = [];
  for (let i = 0; i < 46; i++) stones.push(h('ellipse', { cx: Math.round(-600 + r() * 2800), cy: Math.round(330 + r() * 900), rx: 6 + r() * 16, ry: 4 + r() * 9, ...paint(skin, 'sten') }));
  return {
    fill: color(skin, 'jord2'),
    layers: [
      { f: 0.3, node: h('rect', { x: X0, y: -3000, width: X1 - X0, height: 3290, fill: color(skin, 'himmel2') }) },
      {
        f: 1,
        node: h(
          'g',
          null,
          h('rect', { x: X0, y: 270, width: X1 - X0, height: 230, ...paint(skin, 'muld') }),
          h('path', { d: `M${X0},500 Q200,470 800,505 T${X1},495 V2000 H${X0} Z`, ...paint(skin, 'jord') }),
          h('path', { d: `M${X0},760 Q300,730 900,770 T${X1},750 V2000 H${X0} Z`, ...paint(skin, 'jord2') }),
          stones,
          // grundvand: y for vandspejlet (fx 1080), tegnes som et vandlag med bølget top.
          o.grundvand ? h('path', { d: `M${X0},${o.grundvand} Q300,${o.grundvand - 18} 800,${o.grundvand} T${X1},${o.grundvand} V2000 H${X0} Z`, fill: color(skin, 'vand'), opacity: 0.55 }) : null,
          h('rect', { x: X0, y: 250, width: X1 - X0, height: 26, rx: 8, ...paint(skin, 'graes') })
        ),
      },
    ],
  };
}

function flad(skin, o) {
  return {
    fill: color(skin, o.farve),
    layers: [
      { f: 1, node: h('rect', { x: X0, y: -3000, width: X1 - X0, height: 7000, fill: color(skin, o.farve) }) },
      { f: 0.3, node: h('g', { opacity: 0.35 }, h('circle', { cx: 120, cy: 820, r: 260, fill: color(skin, 'bakke1') }), h('circle', { cx: 1500, cy: 80, r: 200, fill: color(skin, 'bakke1') })) },
    ],
  };
}

function rum(skin) {
  return {
    fill: color(skin, 'rum'),
    layers: [
      { f: 0.2, node: h('g', null, h('rect', { x: X0, y: -3000, width: X1 - X0, height: 7000, fill: color(skin, 'rum') }), stars(skin, 160, -1200, 2800, -800, 1300, 21)) },
      {
        f: 0.7,
        node: h(
          'g',
          null,
          h('circle', { cx: 800, cy: 2350, r: 1700, fill: color(skin, 'himmel1'), opacity: 0.5 }),
          h('circle', { cx: 800, cy: 2350, r: 1660, ...paint(skin, 'vand2') }),
          h('ellipse', { cx: 620, cy: 760, rx: 260, ry: 70, ...paint(skin, 'graes2') }),
          h('ellipse', { cx: 1180, cy: 820, rx: 180, ry: 60, ...paint(skin, 'graes2') }),
          h('ellipse', { cx: 300, cy: 880, rx: 140, ry: 40, ...paint(skin, 'sky') })
        ),
      },
    ],
  };
}

function stald(skin) {
  const beams = [];
  for (let x = -400; x < 2200; x += 320) beams.push(h('rect', { x, y: -200, width: 26, height: 900, ...paint(skin, 'tag') }));
  return {
    fill: color(skin, 'mur'),
    layers: [
      {
        f: 1,
        node: h(
          'g',
          null,
          h('rect', { x: X0, y: -3000, width: X1 - X0, height: 7000, fill: color(skin, 'mur') }),
          h('rect', { x: 560, y: 160, width: 300, height: 180, rx: 8, ...paint(skin, 'himmel1') }),
          h('rect', { x: 700, y: 160, width: 14, height: 180, fill: color(skin, 'tag') }),
          beams,
          h('rect', { x: X0, y: 80, width: X1 - X0, height: 30, ...paint(skin, 'tag') }),
          h('rect', { x: X0, y: 680, width: X1 - X0, height: 1000, ...paint(skin, 'straa') }),
          h('rect', { x: X0, y: 680, width: X1 - X0, height: 14, fill: color(skin, 'straa2') })
        ),
      },
    ],
  };
}

// ---------- generelle baggrunde (ikke kun landbrug) ----------
function by(skin) {
  const r = rng(17);
  const row = (y, f, n, w0, hmin, hmax, c, win) => {
    const out = [];
    for (let x = X0, i = 0; x < X1; i++) {
      const w = w0 + r() * w0 * 0.8;
      const hh = hmin + r() * (hmax - hmin);
      out.push(h('rect', { x: Math.round(x), y: Math.round(y - hh), width: Math.round(w), height: Math.round(hh + 600), rx: 6, ...paint(skin, c) }));
      if (win) for (let wy = y - hh + 24; wy < y - 30; wy += 42) for (let wx = x + 16; wx < x + w - 24; wx += 34) if (r() > 0.35) out.push(h('rect', { x: Math.round(wx), y: Math.round(wy), width: 16, height: 22, rx: 3, fill: color(skin, 'vindue'), opacity: 0.85 }));
      x += w + 14 + r() * 30;
    }
    return { f, node: h('g', null, out) };
  };
  const sky = h('rect', { x: X0, y: -4400, width: X1 - X0, height: 5200, fill: color(skin, 'himmel1') });
  return {
    fill: color(skin, 'himmel1'),
    layers: [
      { f: 0.3, node: h('g', null, sky, cloud(skin, 200, 120, 1), cloud(skin, 1100, 70, 0.8), h('circle', { cx: 1300, cy: 140, r: 44, ...paint(skin, 'sol') })) },
      row(560, 0.55, 0, 110, 120, 330, 'bygning2', false),
      row(650, 0.8, 0, 140, 140, 300, 'bygning', true),
      { f: 1, node: h('g', null, h('rect', { x: X0, y: 690, width: X1 - X0, height: 1500, ...paint(skin, 'vej') }), h('rect', { x: X0, y: 680, width: X1 - X0, height: 22, fill: color(skin, 'beton') }), h('path', { d: `M${X0},790 H${X1}`, stroke: color(skin, 'hvid'), 'stroke-width': 6, 'stroke-dasharray': '50 40', opacity: 0.7 })) },
    ],
  };
}

function inde(skin, o) {
  // Et rum indendørs: væg, gulv ved y 700, vindue og (valgfrit) et bord. Godt til klasselokale, kontor, lab og køkken.
  return {
    fill: color(skin, 'vaeg'),
    layers: [
      {
        f: 1,
        node: h(
          'g',
          null,
          h('rect', { x: X0, y: -3000, width: X1 - X0, height: 7000, fill: color(skin, 'vaeg') }),
          h('rect', { x: X0, y: 600, width: X1 - X0, height: 100, fill: color(skin, 'vaeg2') }),
          o.vindue ? h('g', null, h('rect', { x: 1120, y: 150, width: 300, height: 220, rx: 12, ...paint(skin, 'himmel1') }), h('rect', { x: 1264, y: 150, width: 12, height: 220, fill: color(skin, 'vaeg2') }), h('rect', { x: 1120, y: 254, width: 300, height: 12, fill: color(skin, 'vaeg2') })) : null,
          o.tavle ? h('g', null, h('rect', { x: 220, y: 140, width: 560, height: 300, rx: 10, ...paint(skin, 'skaerm') }), h('rect', { x: 236, y: 156, width: 528, height: 268, rx: 6, fill: color(skin, 'blad2'), opacity: 0.55 })) : null,
          o.hylder ? [180, 300].map((y) => h('g', null, h('rect', { x: 140, y, width: 380, height: 14, rx: 4, ...paint(skin, 'tag') }), [0, 1, 2, 3, 4].map((i) => h('rect', { x: 160 + i * 70, y: y - 54 + (i % 2) * 12, width: 34, height: 54 - (i % 2) * 12, rx: 6, ...paint(skin, ['data1', 'kemi', 'data3', 'data4', 'data2'][i]) })))) : null,
          h('rect', { x: X0, y: 700, width: X1 - X0, height: 1500, ...paint(skin, 'gulv') }),
          o.bord ? h('g', null, h('rect', { x: 420, y: 520, width: 760, height: 26, rx: 8, ...paint(skin, 'tag') }), h('rect', { x: 460, y: 546, width: 22, height: 154, ...paint(skin, 'tag') }), h('rect', { x: 1118, y: 546, width: 22, height: 154, ...paint(skin, 'tag') })) : null
        ),
      },
    ],
  };
}

function printplade(skin) {
  // Et printkort set oppefra: kobberbaner og loddeøer. Godt til elektronik, chips og data.
  const r = rng(23);
  const traces = [];
  for (let i = 0; i < 40; i++) {
    let x = Math.round(-600 + r() * 2800);
    let y = Math.round(-400 + r() * 1700);
    let d = `M${x},${y}`;
    for (let k = 0; k < 3; k++) {
      if (k % 2) y += Math.round((r() - 0.5) * 500);
      else x += Math.round((r() - 0.5) * 700);
      d += ` L${x},${y}`;
    }
    traces.push(h('path', { d, fill: 'none', stroke: color(skin, 'kobber'), 'stroke-width': 6, 'stroke-linejoin': 'round', opacity: 0.45 }), h('circle', { cx: x, cy: y, r: 9, fill: color(skin, 'kobber'), opacity: 0.6 }));
  }
  return {
    fill: color(skin, 'plade'),
    layers: [
      { f: 1, node: h('g', null, h('rect', { x: X0, y: -3000, width: X1 - X0, height: 7000, fill: color(skin, 'plade') }), traces) },
    ],
  };
}

function kyst(skin, o) {
  // Strand og hav: land til venstre, hav fra x = o.hav og ud. Vandlinjen ligger ved y 700.
  const hx = o.hav;
  return {
    fill: color(skin, 'himmel2'),
    layers: [
      { f: 0.3, node: h('g', null, h('rect', { x: X0, y: -4400, width: X1 - X0, height: 5200, fill: color(skin, 'himmel1') }), cloud(skin, 300, 100, 1), cloud(skin, 1200, 160, 0.8), h('circle', { cx: 1350, cy: 130, r: 44, ...paint(skin, 'sol') })) },
      { f: 0.7, node: h('path', { d: `M${X0},640 Q${hx - 400},600 ${hx - 100},650 L${X1},650 V2000 H${X0} Z`, ...paint(skin, 'bakke2') }) },
      {
        f: 1,
        node: h(
          'g',
          null,
          h('rect', { x: X0, y: 680, width: X1 - X0, height: 1500, ...paint(skin, 'sand') }),
          h('path', { d: `M${hx},660 Q${hx + 200},640 ${hx + 400},660 T${hx + 800},660 T${X1},660 V2000 H${hx - 200} Z`, ...paint(skin, 'hav') }),
          h('path', { d: `M${hx + 120},740 Q${hx + 260},720 ${hx + 400},740 T${hx + 900},740 T${X1},740`, fill: 'none', stroke: color(skin, 'hav2'), 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0.6 })
        ),
      },
    ],
  };
}

export const BACKGROUNDS = {
  mark: { beskrivelse: 'Mark med bakker, himmel, sol og skyer (sol: false fjerner solen, fx til figuren sol); himlen fortsætter op i rummet (y -4200). Jorden ved y 700.', params: { lade: true, sol: true }, render: mark },
  kort: { beskrivelse: 'Mark set oppefra med træer og vej.', params: { mark: [200, 130, 1200, 620], lade: true }, render: kort },
  jordprofil: { beskrivelse: 'Snit gennem jorden: græs ved y 262, muld, jordlag og sten; grundvand: y giver et vandlag.', params: { grundvand: null }, render: jordprofil },
  flad: { beskrivelse: 'Rolig ensfarvet flade (standard). Godt til diagrammer, molekyler og alt det abstrakte.', params: { farve: 'himmel2' }, render: flad },
  rum: { beskrivelse: 'Verdensrummet med stjerner og Jorden.', params: {}, render: rum },
  stald: { beskrivelse: 'Inde i en stald: bjælker, vindue og halm på gulvet (y 680).', params: {}, render: stald },
  by: { beskrivelse: 'By med huse og vinduer i to lag, fortov og vej ved y 700.', params: {}, render: by },
  inde: { beskrivelse: 'Et rum indendørs: væg, gulv ved y 700; vindue, bord (bordplade y 520), tavle og hylder kan slås til. Klasselokale, kontor, lab, køkken.', params: { vindue: true, bord: false, tavle: false, hylder: false }, render: inde },
  printplade: { beskrivelse: 'Printkort set oppefra med kobberbaner. Elektronik, chips, data.', params: {}, render: printplade },
  kyst: { beskrivelse: 'Strand med hav fra x = hav og ud; sand og vand ved y 700.', params: { hav: 1000 }, render: kyst },
};

export function renderBackground(bg, skin, id) {
  const def = BACKGROUNDS[bg.type];
  return def.render(skin, { ...def.params, ...bg }, id);
}

// Kamera: (x, y) er det punkt i verden, der står midt i billedet; zoom 1 = 1600 x 900.
export function layerTransform(cam, f) {
  const cx = cam.x * f + (VIEW_W / 2) * (1 - f);
  const cy = cam.y * f + (VIEW_H / 2) * (1 - f);
  const r = (n) => Math.round(n * 100) / 100;
  return `translate(${VIEW_W / 2},${VIEW_H / 2}) scale(${r(cam.zoom)}) translate(${r(-cx)},${r(-cy)})`;
}

export function project(cam, wx, wy) {
  return [((wx - cam.x) * cam.zoom + VIEW_W / 2) / VIEW_W, ((wy - cam.y) * cam.zoom + VIEW_H / 2) / VIEW_H];
}
