// Virtuelle SVG-noder: ren data, som kan blive til tekst (build/test) eller DOM (browser).

import { esc } from './util.js';

export const SVGNS = 'http://www.w3.org/2000/svg';

export function h(tag, attrs, ...kids) {
  return { tag, attrs: attrs || {}, kids: kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false && k !== '') };
}

export function toStr(n) {
  if (typeof n === 'string' || typeof n === 'number') return esc(n);
  let a = '';
  for (const k in n.attrs) if (k !== 'ref' && n.attrs[k] !== undefined) a += ` ${k}="${esc(n.attrs[k])}"`;
  return `<${n.tag}${a}>${n.kids.map(toStr).join('')}</${n.tag}>`;
}

// Bygger rigtige DOM-noder. Noder med attributten ref gemmes i refs[ref].
export function toDom(n, doc, refs = {}) {
  if (typeof n === 'string' || typeof n === 'number') return doc.createTextNode(String(n));
  const el = doc.createElementNS(SVGNS, n.tag);
  for (const k in n.attrs) {
    if (k === 'ref') refs[n.attrs.ref] = el;
    else if (n.attrs[k] !== undefined) el.setAttribute(k, n.attrs[k]);
  }
  for (const c of n.kids) el.appendChild(toDom(c, doc, refs));
  return el;
}

// Skriv kun til DOM, når værdien faktisk ændrer sig.
export function setA(el, k, v) {
  const c = el._c || (el._c = {});
  if (c[k] === v) return;
  c[k] = v;
  el.setAttribute(k, v);
}

export function setT(el, s) {
  if (el._t === s) return;
  el._t = s;
  el.textContent = s;
}

// HTML-element med attributter og børn. Attributter der starter med "on" bliver lyttere.
export function hel(doc, tag, attrs = {}, kids = []) {
  const el = doc.createElement(tag);
  for (const k in attrs) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(kids)) if (c) el.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
  return el;
}
