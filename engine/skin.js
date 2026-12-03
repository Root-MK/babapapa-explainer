// Skind: farver, streg og skygge. Figurer bruger farvenøgler, aldrig hex,
// så et skind kan skifte hele udtrykket uden at figurerne tegnes om.

import { h } from './vnode.js';

export const SIDE_KEYS = ['bg', 'fg', 'kort', 'kortTekst', 'accent', 'accentTekst', 'daempet', 'linje', 'boble', 'bobleTekst', 'skygge'];

export function color(skin, key) {
  if (key === 'none') return 'none';
  const c = skin.farver[key];
  if (c === undefined) throw new Error(`Skindet "${skin.navn}" mangler farven "${key}"`);
  return c;
}

export const filterId = (skin) => `papir-${skin.navn}`;

// Attributter til en fyldt form. ns = ingen streg (små detaljer som øjne).
export function paint(skin, key, ns = false) {
  const a = { fill: color(skin, key) };
  if (!ns && skin.streg) {
    a.stroke = skin.streg.farve;
    a['stroke-width'] = skin.streg.bredde;
    a['stroke-linejoin'] = 'round';
  }
  return a;
}

// Papirskyggen lægges på en hel figur eller et helt baggrundslag, ikke på hver form.
// Et filter pr. form (over tusind i en explainer) gjorde animationen tung.
export const shadow = (skin) => (skin.skygge === 'papir' ? { filter: `url(#${filterId(skin)})` } : {});

// Definitioner som hver scene-SVG skal have med (skyggefilter).
export function skinDefs(skin) {
  return h(
    'defs',
    null,
    h(
      'filter',
      { id: filterId(skin), x: '-10%', y: '-10%', width: '120%', height: '125%', 'color-interpolation-filters': 'sRGB' },
      h('feDropShadow', { dx: 0, dy: 2.2, stdDeviation: 1.8, 'flood-color': '#3b2f25', 'flood-opacity': 0.28 })
    )
  );
}

// CSS-variabler for siden omkring scenerne.
export function skinVars(skin) {
  const v = {};
  for (const k of SIDE_KEYS) v[`--${k}`] = skin.side[k];
  v['--display'] = skin.font.display;
  v['--tekst'] = skin.font.tekst;
  return v;
}
