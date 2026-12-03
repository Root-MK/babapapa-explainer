// Råd om en historie, der allerede bygger: tekstlængde efter målgruppe, trin uden bevægelse
// og scener uden figurer. Det er ikke fejl, men det, der gør en explainer god.

export const MAALGRUPPER = { boern: 25, unge: 35, voksne: 45, fagfolk: 60 };

// Ord i en trin-tekst uden markdown-tegn og {udtryk}.
export const words = (s) => String(s).replace(/\{[^{}]*\}/g, 'x').replace(/[*_#>`]/g, ' ').split(/\s+/).filter(Boolean).length;

export function lintStory(story) {
  const out = [];
  const max = MAALGRUPPER[story.maalgruppe];
  if (!max) out.push(`Angiv "maalgruppe" øverst (${Object.keys(MAALGRUPPER).join(', ')}), så sprog, dybde og tekstlængde passer til modtageren.`);
  for (const sc of story.scener) {
    const sw = `Scene "${sc.id}"`;
    if (!sc.figurer.some((a) => a.figur)) out.push(`${sw} har ingen figurer. Giv den en skuespiller fra kataloget (person, ting, dyr, maskine), eller lav en ny figur.`);
    sc.trin.forEach((st, k) => {
      const n = words(st.tekst);
      if (max && n > max) out.push(`${sw}, trin ${k + 1}: ${n} ord; til ${story.maalgruppe} højst ${max}. Del trinnet eller lad animationen fortælle resten.`);
      if (k > 0 && !Object.keys(st.a).length && !st.kamera && !st.widget) out.push(`${sw}, trin ${k + 1} ændrer intet i billedet. Bevæg en figur, skift positur eller udtryk, vis et element eller flyt kameraet.`);
    });
  }
  return out;
}
