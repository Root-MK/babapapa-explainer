// Små, sikre regneudtryk til historier: "ha * dosis * andel / 100".
// Ingen eval: udtrykket tokeniseres og oversættes til lukninger.

import { clamp, fmt } from './util.js';

const FUNCS = {
  min: Math.min,
  max: Math.max,
  abs: Math.abs,
  floor: Math.floor,
  ceil: Math.ceil,
  round: (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d,
  clamp: (x, a, b) => clamp(x, a, b),
  fmt: (x, d = 0) => fmt(x, d),
  pow: (x, y) => x ** y,
  sqrt: (x) => Math.sqrt(Math.max(0, x)),
  log10: (x) => (x > 0 ? Math.log10(x) : 0),
};
export const EXPR_FUNCS = Object.keys(FUNCS);

const OPS = ['==', '!=', '<=', '>=', '&&', '||', '+', '-', '*', '/', '%', '(', ')', ',', '?', ':', '<', '>', '!'];

function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^[0-9]*\.?[0-9]+/.exec(src.slice(i));
      if (!m) throw new Error(`Ugyldigt tal ved position ${i + 1} i "${src}"`);
      out.push({ t: 'num', v: parseFloat(m[0]) });
      i += m[0].length;
    } else if (c === "'" || c === '"') {
      const end = src.indexOf(c, i + 1);
      if (end < 0) throw new Error(`Tekst uden afslutning i "${src}"`);
      out.push({ t: 'str', v: src.slice(i + 1, end) });
      i = end + 1;
    } else if (/[A-Za-zÆØÅæøå_]/.test(c)) {
      const m = /^[A-Za-zÆØÅæøå_][A-Za-zÆØÅæøå_0-9]*/.exec(src.slice(i));
      out.push({ t: 'id', v: m[0] });
      i += m[0].length;
    } else {
      const op = OPS.find((o) => src.startsWith(o, i));
      if (!op) throw new Error(`Ukendt tegn "${c}" i "${src}"`);
      out.push({ t: 'op', v: op });
      i += op.length;
    }
  }
  return out;
}

export function compile(src) {
  const toks = tokenize(String(src));
  const ids = new Set();
  let p = 0;
  const peek = (v) => toks[p] && toks[p].t === 'op' && toks[p].v === v;
  const take = (v) => {
    if (!peek(v)) throw new Error(`Forventede "${v}" i "${src}"`);
    p++;
  };
  const bin = (next, ops, fns) => () => {
    let l = next();
    while (toks[p] && toks[p].t === 'op' && ops.includes(toks[p].v)) {
      const f = fns[toks[p++].v];
      const a = l;
      const b = next();
      l = (s) => f(a(s), b(s));
    }
    return l;
  };
  function primary() {
    const tk = toks[p++];
    if (!tk) throw new Error(`Udtrykket "${src}" slutter for tidligt`);
    if (tk.t === 'num' || tk.t === 'str') return () => tk.v;
    if (tk.t === 'id') {
      if (peek('(')) {
        const fn = FUNCS[tk.v];
        if (!fn) throw new Error(`Ukendt funktion "${tk.v}" i "${src}"`);
        p++;
        const args = [];
        if (!peek(')')) {
          args.push(ternary());
          while (peek(',')) {
            p++;
            args.push(ternary());
          }
        }
        take(')');
        return (s) => fn(...args.map((a) => a(s)));
      }
      if (tk.v === 'true' || tk.v === 'false') return () => tk.v === 'true';
      ids.add(tk.v);
      return (s) => (s[tk.v] === undefined ? 0 : s[tk.v]);
    }
    if (tk.v === '(') {
      const e = ternary();
      take(')');
      return e;
    }
    throw new Error(`Uventet "${tk.v}" i "${src}"`);
  }
  function unary() {
    if (peek('-')) {
      p++;
      const e = unary();
      return (s) => -e(s);
    }
    if (peek('!')) {
      p++;
      const e = unary();
      return (s) => !e(s);
    }
    return primary();
  }
  const mul = bin(unary, ['*', '/', '%'], { '*': (a, b) => a * b, '/': (a, b) => (b === 0 ? 0 : a / b), '%': (a, b) => a % b });
  const add = bin(mul, ['+', '-'], { '+': (a, b) => a + b, '-': (a, b) => a - b });
  const cmp = bin(add, ['<', '>', '<=', '>='], { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b });
  const eq = bin(cmp, ['==', '!='], { '==': (a, b) => a === b, '!=': (a, b) => a !== b });
  const and = bin(eq, ['&&'], { '&&': (a, b) => a && b });
  const or = bin(and, ['||'], { '||': (a, b) => a || b });
  function ternary() {
    const c = or();
    if (!peek('?')) return c;
    p++;
    const a = ternary();
    take(':');
    const b = ternary();
    return (s) => (c(s) ? a(s) : b(s));
  }
  const fn = ternary();
  if (p < toks.length) throw new Error(`Uventet "${toks[p].v}" i "${src}"`);
  return { fn, ids: [...ids] };
}

const cache = new Map();
export function evaluate(src, vars) {
  let c = cache.get(src);
  if (!c) {
    c = compile(src);
    cache.set(src, c);
  }
  return c.fn(vars);
}

// Værdier i en historie: en streng der starter med "=" er et udtryk.
// Lister og objekter gennemløbes rekursivt.
export function resolve(v, vars) {
  if (typeof v === 'string') return v[0] === '=' ? evaluate(v.slice(1), vars) : v;
  if (Array.isArray(v)) return v.map((x) => resolve(x, vars));
  if (v && typeof v === 'object') {
    const o = {};
    for (const k in v) o[k] = resolve(v[k], vars);
    return o;
  }
  return v;
}

// Tekstskabeloner: "Du sparer {fmt(sparet)} liter" udfyldes med variabler.
// {udtryk} udfyldes. {{ og }} giver en ordret { og }, fx til kode i en tekst.
const TEMPLATE = /\{\{|\}\}|\{([^{}]+)\}/g;

export const templateExprs = (str) => [...String(str).matchAll(TEMPLATE)].filter((m) => m[1] !== undefined).map((m) => m[1]);

export function template(str, vars) {
  return String(str).replace(TEMPLATE, (m, e) => {
    if (e === undefined) return m[0];
    const v = evaluate(e, vars);
    return typeof v === 'number' ? fmt(v, Number.isInteger(v) ? 0 : 1) : String(v);
  });
}

// Beregnede variabler regnes i rækkefølge, så senere kan bruge tidligere.
export function computeVars(base, computed) {
  const v = { ...base };
  for (const k in computed) v[k] = evaluate(computed[k], v);
  return v;
}
