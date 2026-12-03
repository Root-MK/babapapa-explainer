// Tegner en figur (.fig.json) med et skind. En figur er et træ af led:
// hvert led har et omdrejningspunkt "o" og et ordnet "indhold" af former, under-led og ansigt.

import { h } from './vnode.js';
import { paint, color } from './skin.js';
import { renderFace } from './face.js';

export const SHAPES = ['rect', 'circle', 'ellipse', 'path', 'poly', 'line', 'text'];

export const shapeKind = (s) => SHAPES.find((k) => k in s);

export function renderShape(s, skin) {
  const k = shapeKind(s);
  const v = s[k];
  const c = s.c || 'blaek';
  let n;
  if (k === 'rect') n = h('rect', { x: v[0], y: v[1], width: v[2], height: v[3], rx: v[4] || 0, ...paint(skin, c, s.ns) });
  else if (k === 'circle') n = h('circle', { cx: v[0], cy: v[1], r: v[2], ...paint(skin, c, s.ns) });
  else if (k === 'ellipse') n = h('ellipse', { cx: v[0], cy: v[1], rx: v[2], ry: v[3], ...paint(skin, c, s.ns) });
  else if (k === 'path') n = h('path', { d: v, ...paint(skin, c, s.ns) });
  else if (k === 'poly') n = h('polygon', { points: v.join(','), ...paint(skin, c, s.ns) });
  else if (k === 'line') {
    n = h('path', { d: `M${v[0]},${v[1]} L${v[2]},${v[3]}`, fill: 'none', stroke: color(skin, c), 'stroke-width': s.w || 2, 'stroke-linecap': 'round' });
  } else {
    n = h('text', { x: v[0], y: v[1], 'font-size': v[2], 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'var(--display)', fill: color(skin, c) }, s.t);
  }
  if (s.kontur) {
    // Kun omrids, fx briller eller et rat.
    n.attrs.fill = 'none';
    n.attrs.stroke = color(skin, c);
    n.attrs['stroke-width'] = s.kontur;
  }
  if (s.rot) n.attrs.transform = `rotate(${s.rot.join(' ')})`;
  if (s.o !== undefined) n.attrs.opacity = s.o;
  return n;
}

function renderEntry(e, skin, pre) {
  if (e.id) return renderPart(e, skin, pre);
  if (e.ansigt) return renderFace(e, skin, pre);
  return renderShape(e, skin);
}

export function renderPart(part, skin, pre) {
  const [ox, oy] = part.o;
  return h('g', { ref: `${pre}j:${part.id}`, transform: `translate(${ox},${oy})` }, (part.indhold || []).map((e) => renderEntry(e, skin, pre)));
}

export function renderFigure(fig, skin, pre = '') {
  return h('g', { 'data-figur': fig.navn }, fig.dele.map((e) => renderEntry(e, skin, pre)));
}

// Alle led i en figur, med omdrejningspunkt og kæden af led fra roden ned til leddet.
export function joints(fig) {
  const out = [];
  const walk = (list, path) => {
    for (const e of list) {
      if (e.id) {
        out.push({ id: e.id, o: e.o, path: [...path, e.id] });
        walk(e.indhold || [], [...path, e.id]);
      }
    }
  };
  walk(fig.dele, []);
  return out;
}

export function hasFace(fig) {
  let found = false;
  const walk = (list) => {
    for (const e of list) {
      if (e.ansigt) found = true;
      if (e.id) walk(e.indhold || []);
    }
  };
  walk(fig.dele);
  return found;
}

// Omtrentlig ramme om figuren i hvile (rotationer ignoreres). Bruges af kataloget.
export function bounds(fig) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x, y) => {
    b[0] = Math.min(b[0], x);
    b[1] = Math.min(b[1], y);
    b[2] = Math.max(b[2], x);
    b[3] = Math.max(b[3], y);
  };
  const walk = (list, ox, oy) => {
    for (const e of list) {
      if (e.id) walk(e.indhold || [], ox + e.o[0], oy + e.o[1]);
      else if (e.ansigt) add(ox + e.ansigt[0], oy + e.ansigt[1]);
      else {
        const k = shapeKind(e);
        const v = e[k];
        if (k === 'rect') {
          add(ox + v[0], oy + v[1]);
          add(ox + v[0] + v[2], oy + v[1] + v[3]);
        } else if (k === 'circle' || k === 'ellipse') {
          const ry = k === 'circle' ? v[2] : v[3];
          add(ox + v[0] - v[2], oy + v[1] - ry);
          add(ox + v[0] + v[2], oy + v[1] + ry);
        } else if (k === 'path') {
          const n = (v.match(/-?\d*\.?\d+/g) || []).map(Number);
          for (let i = 0; i + 1 < n.length; i += 2) add(ox + n[i], oy + n[i + 1]);
        } else {
          for (let i = 0; i + 1 < v.length; i += 2) add(ox + v[i], oy + v[i + 1]);
        }
      }
    }
  };
  walk(fig.dele, 0, 0);
  return b;
}

// Alle farvenøgler figuren bruger (til validering).
export function colorKeys(fig) {
  const keys = new Set();
  const walk = (list) => {
    for (const e of list) {
      if (e.id) walk(e.indhold || []);
      else if (e.ansigt) keys.add(e.farve || 'blaek');
      else keys.add(e.c || 'blaek');
    }
  };
  walk(fig.dele);
  keys.delete('none');
  return [...keys];
}
