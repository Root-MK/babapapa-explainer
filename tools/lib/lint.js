// Råd om en historie, der allerede bygger: tekstlængde efter målgruppe, trin uden bevægelse
// og scener uden figurer. Det er ikke fejl, men det, der gør en explainer god.

import { m } from '../../engine/messages.js';

export const MAALGRUPPER = { boern: 25, unge: 35, voksne: 45, fagfolk: 60 };

// Ord i en trin-tekst uden markdown-tegn og {udtryk}.
export const words = (s) => String(s).replace(/\{[^{}]*\}/g, 'x').replace(/[*_#>`]/g, ' ').split(/\s+/).filter(Boolean).length;

export function lintStory(story) {
  const out = [];
  const max = MAALGRUPPER[story.maalgruppe];
  if (!max) out.push(m('lintAudience', Object.keys(MAALGRUPPER)));
  for (const sc of story.scener) {
    const sw = m('sceneId', sc.id);
    if (!sc.figurer.some((a) => a.figur)) out.push(m('lintNoFigures', sw));
    sc.trin.forEach((st, k) => {
      const n = words(st.tekst);
      if (max && n > max) out.push(m('lintWords', `${sw}, ${m('step', k + 1)}`, n, story.maalgruppe, max));
      if (k > 0 && !Object.keys(st.a).length && !st.kamera && !st.widget) out.push(m('lintStatic', `${sw}, ${m('step', k + 1)}`));
    });
  }
  return out;
}
