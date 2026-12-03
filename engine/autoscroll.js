// Autoscroll: "▶ Auto" scroller selv gennem explaineren, trin for trin, i et tempo man kan
// nå at læse og forstå i. Hvert trin står stille i læsetiden:
//   GRUNDTID + OVERGANG + ord i tekst og talebobler ÷ læsehastighed (+ SKYDER for skydere)
// Læsehastigheden følger målgruppen. Tallene ligger her, så de kan justeres ét sted.

export const WPM = { boern: 110, unge: 160, voksne: 200, fagfolk: 230 };
export const GRUNDTID = 1.5; // sekunder til at se, hvad der skete
export const OVERGANG = 1; // sekunder, mens scrollen glider og animationen spiller
export const SKYDER = 4; // ekstra sekunder til at prøve en skyder
export const TEMPI = [0.75, 1, 1.5];
export const TEMPO_KEY = 'babapapa-tempo';

// Antal ord i en tekst med markdown (** _ ` og overskrifter tæller ikke).
export function countWords(s) {
  const t = String(s || '').replace(/[*_`#>]/g, ' ').trim();
  return t ? t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0;
}

// Sekunder et trin står stille. texts = trinnets tekst og replikker (allerede udfyldt).
export function dwell(texts, maalgruppe, opts = {}) {
  const wpm = WPM[maalgruppe] || WPM.voksne;
  const words = texts.reduce((n, s) => n + countWords(s), 0);
  const sec = GRUNDTID + OVERGANG + (words / wpm) * 60 + (opts.skyder ? SKYDER : 0);
  return sec / (opts.tempo || 1);
}

export const nextTempo = (t) => TEMPI[(TEMPI.indexOf(t) + 1) % TEMPI.length];

export function loadTempo(win) {
  try {
    const v = Number(win.localStorage.getItem(TEMPO_KEY));
    return TEMPI.includes(v) ? v : 1;
  } catch (e) {
    return 1;
  }
}

export function saveTempo(win, v) {
  try {
    win.localStorage.setItem(TEMPO_KEY, String(v));
  } catch (e) {
    // Ikke vigtigt: så huskes tempoet bare ikke.
  }
}

// Tilstande: fra (aldrig startet eller færdig), spiller, pause (brugeren tog over)
// og venter (ved en quiz eller et spor, til seeren har svaret). Knappernes tekst står i i18n.js.
export const STATES = ['fra', 'spiller', 'pause', 'venter'];
