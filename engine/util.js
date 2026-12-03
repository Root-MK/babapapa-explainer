// Små rene hjælpefunktioner, delt af hele motoren.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// blid: hvordan en bevægelse accelererer. inud er standard; spring skyder lidt over og falder på plads.
export const EASE = {
  inud: ease,
  ind: (t) => t * t * t,
  ud: (t) => 1 - Math.pow(1 - t, 3),
  lineaer: (t) => t,
  spring: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};
export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const r2 = (n) => Math.round(n * 100) / 100;

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);

// Deterministisk tilfældighed (mulberry32), så samme frø altid giver samme mark.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Talformat efter sproget: dansk 12.345,6 og engelsk 12,345.6. Runtime og build sætter sproget.
const SEP = { da: ['.', ','], en: [',', '.'] };
let LANG = 'da';
export function setLang(l) {
  LANG = SEP[l] ? l : 'da';
}
export const getLang = () => LANG;

export function fmt(n, dec = 0) {
  const [t, c] = SEP[LANG];
  const neg = n < 0;
  const [i, d] = Math.abs(n).toFixed(dec).split('.');
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, t);
  return (neg ? '-' : '') + int + (d ? c + d : '');
}

export function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Foreslå det nærmeste kendte navn, eller '' hvis intet ligner.
export function suggest(name, list) {
  let best = '';
  let bestD = Infinity;
  for (const c of list) {
    const d = levenshtein(String(name).toLowerCase(), c.toLowerCase());
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return bestD <= Math.max(2, Math.floor(String(name).length / 3)) ? best : '';
}

// På engelsk foreslås de engelske navne (aliases.js registrerer tabellen med setNames).
let NAMES = {};
export function setNames(m) {
  NAMES = m;
}
export const hint = (name, list) => {
  const en = LANG === 'en';
  const s = suggest(name, en ? list.map((x) => NAMES[x] || x) : list);
  return s ? (en ? ` Did you mean "${s}"?` : ` Mente du "${s}"?`) : '';
};

// Generisk interpolation: tal glider, lister og objekter interpoleres led for led,
// alt andet skifter ved midten af overgangen.
export function interp(a, b, t) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((v, i) => interp(v, b[i], t));
  if (isObj(a) && isObj(b)) {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = interp(a[k], b[k], t);
    return o;
  }
  return t < 0.5 ? a : b;
}

// Glat "value noise" til marker: samme frø giver samme pletter.
export function noise2(seed, cell = 4) {
  const r = rng(seed);
  const g = [];
  for (let i = 0; i < 64 * 64; i++) g.push(r());
  const at = (x, y) => g[(((y % 64) + 64) % 64) * 64 + (((x % 64) + 64) % 64)];
  return (x, y) => {
    const fx = x / cell;
    const fy = y / cell;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const sx = fx - x0;
    const sy = fy - y0;
    const u = sx * sx * (3 - 2 * sx);
    const v = sy * sy * (3 - 2 * sy);
    return lerp(lerp(at(x0, y0), at(x0 + 1, y0), u), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), u), v);
  };
}
