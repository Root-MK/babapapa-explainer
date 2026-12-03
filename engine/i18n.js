// Sidens faste tekster på dansk og engelsk. Historien vælger med "sprog: da|en" (language: en).
// Nye tekster skal findes på begge sprog: en test fejler, hvis en nøgle mangler på ét af dem.

export const SPROG = ['da', 'en'];

export const UI = {
  da: {
    eyebrow: 'Interaktiv explainer',
    guide: 'Scroll, eller brug <span class="kbd">↓</span> <span class="kbd">↑</span> for at gå et trin ad gangen.',
    style: 'Grafisk stil',
    scenes: 'Scener',
    scene: 'Scene',
    tempo: 'Tempo for automatisk afspilning',
    prev: 'Forrige trin',
    next: 'Næste trin',
    right: 'Rigtigt.',
    wrong: 'Ikke helt.',
    noscript: 'Denne explainer kræver JavaScript.',
    skins: { papirklip: 'Papirklip', nattemark: 'Nattemark' },
    auto: { fra: '▶ Auto', spiller: '❚❚ Pause', pause: '▶ Fortsæt', venter: '▶ Fortsæt' },
    say: { fra: 'Automatisk afspilning stoppet', spiller: 'Spiller automatisk', pause: 'Pause', venter: 'Venter på dit svar' },
    library: 'Bibliotek',
    catalog: 'Figurkatalog',
    catalogUnder: (f, e) => `${f} figurer og ${e} elementer. Vælg positur og udtryk på hver figur, og skift skind for hele kataloget.`,
    pose: 'Positur',
    expression: 'Udtryk',
    elements: 'elementer',
    params: 'parametre',
    bubbles: 'talebobler',
    hello: 'Hej!',
    longBubble: 'Det her er en meget længere replik, som viser at boblen vokser med teksten og bryder over flere linjer, når der er brug for det.',
    still: 'stillestående',
  },
  en: {
    eyebrow: 'Interactive explainer',
    guide: 'Scroll, or use <span class="kbd">↓</span> <span class="kbd">↑</span> to move one step at a time.',
    style: 'Visual style',
    scenes: 'Scenes',
    scene: 'Scene',
    tempo: 'Autoplay speed',
    prev: 'Previous step',
    next: 'Next step',
    right: 'Correct.',
    wrong: 'Not quite.',
    noscript: 'This explainer needs JavaScript.',
    skins: { papirklip: 'Paper cut', nattemark: 'Night field' },
    auto: { fra: '▶ Auto', spiller: '❚❚ Pause', pause: '▶ Resume', venter: '▶ Resume' },
    say: { fra: 'Autoplay stopped', spiller: 'Playing automatically', pause: 'Paused', venter: 'Waiting for your answer' },
    library: 'Library',
    catalog: 'Figure catalog',
    catalogUnder: (f, e) => `${f} figures and ${e} elements. Pick a pose and an expression on each figure, and switch the skin for the whole catalog.`,
    pose: 'Pose',
    expression: 'Expression',
    elements: 'elements',
    params: 'parameters',
    bubbles: 'speech bubbles',
    hello: 'Hi!',
    longBubble: 'This is a much longer line, which shows that the bubble grows with the text and wraps over several lines when it needs to.',
    still: 'standing still',
  },
};

// Teksterne for et sprog (ukendt sprog giver dansk).
export const ui = (lang) => UI[lang] || UI.da;

// Skindets navn på knappen: oversat, hvis det findes, ellers skindets egen titel.
export const skinTitle = (T, skin) => T.skins[skin.navn] || skin.titel;
