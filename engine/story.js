// Gør en rå historie (fra YAML) klar til motoren og finder fejl med danske forslag.
// Resultatet er det eneste, runtime får: alt er udfyldt med standardværdier.

import { ELEMENTS } from './elements.js';
import { BACKGROUNDS, GROUND } from './scenery.js';
import { EXPRESSIONS } from './face.js';
import { compile, templateExprs } from './expr.js';
import { joints } from './figure.js';
import { isObj, hint } from './util.js';

export const COMMON = { x: 800, y: GROUND, skala: 1, rot: 0, flip: false, sy: 1, skx: 0, alpha: 1, svaev: 0, langs: null };

const validPath = (v) => v === null || (isObj(v) && Array.isArray(v.punkter) && v.punkter.length >= 2 && v.punkter.every((p) => Array.isArray(p) && p.length === 2) && (v.t === undefined || typeof v.t === 'number' || typeof v.t === 'string'));
export const FIG_PROPS = ['positur', 'udtryk', 'siger'];
export const STEP_KEYS = ['tekst', 'widget', 'kamera', 'overgang', 'vaegt'];
export const CAMERA = { x: 800, y: 450, zoom: 1 };
export const WIDGETS = {
  skyder: { kraev: ['var', 'min', 'max'], valgfri: ['trin', 'etiket', 'enhed', 'decimaler'] },
  quiz: { kraev: ['id', 'spoergsmaal', 'svar', 'rigtigt'], valgfri: ['forklaring', 'reaktion'] },
  spor: { kraev: ['var', 'spoergsmaal', 'valg'], valgfri: [] },
};
export const TEXT_PLACES = ['bund', 'top', 'venstre', 'hoejre'];

export function normalizeStory(raw, lib) {
  const errors = [];
  const err = (m) => errors.push(m);
  const used = new Set();
  if (!isObj(raw)) return { story: null, errors: ['Historien skal være en samling af nøgler (titel, scener, ...)'], used: [] };
  const known = ['titel', 'undertitel', 'intro', 'afslutning', 'kilder', 'skin', 'variabler', 'beregn', 'scener', 'tema', 'maalgruppe'];
  const groups = ['boern', 'unge', 'voksne', 'fagfolk'];
  if (raw.maalgruppe !== undefined && !groups.includes(raw.maalgruppe)) err(`"maalgruppe" skal være ${groups.join(', ')}.${hint(raw.maalgruppe, groups)}`);
  for (const k in raw) if (!known.includes(k)) err(`Ukendt nøgle "${k}" øverst i historien.${hint(k, known)}`);
  if (!raw.titel) err('Historien mangler en "titel"');
  const vars = isObj(raw.variabler) ? { ...raw.variabler } : {};
  const beregn = isObj(raw.beregn) ? { ...raw.beregn } : {};
  const skins = Object.keys(lib.skins);
  const skin = raw.skin || skins.find((s) => s === 'papirklip') || skins[0];
  if (!lib.skins[skin]) err(`Ukendt skin "${raw.skin}".${hint(raw.skin, skins)}`);
  if (!Array.isArray(raw.scener) || !raw.scener.length) err('Historien skal have en liste "scener" med mindst én scene');
  const scenes = Array.isArray(raw.scener) ? raw.scener : [];

  // Variabler fra widgets (quiz-id og spor) kendes, før udtryk tjekkes.
  for (const sc of scenes) {
    for (const st of (isObj(sc) && Array.isArray(sc.trin) ? sc.trin : [])) {
      const w = isObj(st) && st.widget;
      if (isObj(w) && w.type === 'quiz' && w.id && !(w.id in vars)) vars[w.id] = 0;
      if (isObj(w) && w.type === 'spor' && w.var && !(w.var in vars) && Array.isArray(w.valg) && isObj(w.valg[0])) vars[w.var] = w.valg[0].vaerdi;
    }
  }
  const names = () => [...Object.keys(vars), ...Object.keys(beregn)];
  const checkExpr = (src, where) => {
    try {
      for (const id of compile(src).ids) if (!names().includes(id)) err(`${where}: ukendt variabel "${id}" i "${src}".${hint(id, names())}`);
    } catch (e) {
      err(`${where}: ${e.message}`);
    }
  };
  const checkValue = (v, where) => {
    if (typeof v === 'string' && v[0] === '=') checkExpr(v.slice(1), where);
    // Tekster i elementer udfyldes med {udtryk} ved kørsel, så de skal også tjekkes her.
    else if (typeof v === 'string' && v.includes('{')) checkTemplate(v, `${where} (tekst med { } bliver regnet ud; skriv {{ og }} for at vise dem)`);
    else if (Array.isArray(v)) v.forEach((x) => checkValue(x, where));
    else if (isObj(v)) for (const k in v) checkValue(v[k], where);
  };
  // Farvenøgler (farve, tekstfarve, kant, også inde i lister som soejler.data) skal findes i skindet.
  const colorKeys = lib.skins[skin] ? Object.keys(lib.skins[skin].farver) : [];
  const COLOR_PARAM = /^(farve|farver|tekstfarve|knoldfarve|kant)$/;
  const checkColors = (k, v, where) => {
    if (COLOR_PARAM.test(k) && typeof v === 'string' && v[0] !== '=' && v !== 'none' && colorKeys.length && !colorKeys.includes(v)) err(`${where}: skindet har ikke farven "${v}".${hint(v, colorKeys)} Se farverne i KATALOG.md`);
    else if (Array.isArray(v)) v.forEach((x) => checkColors(COLOR_PARAM.test(k) ? k : '', x, where));
    else if (isObj(v)) for (const kk in v) checkColors(kk, v[kk], where);
  };
  const checkTemplate = (s, where) => {
    for (const e of templateExprs(s)) checkExpr(e, where);
  };
  for (const k in beregn) checkExpr(String(beregn[k]), `beregn.${k}`);

  const ids = new Set();
  const out = scenes.map((sc, si) => {
    const sw = `Scene ${si + 1}${isObj(sc) && sc.id ? ` "${sc.id}"` : ''}`;
    if (!isObj(sc)) {
      err(`${sw}: skal være en samling af nøgler`);
      return null;
    }
    const sceneKeys = ['id', 'titel', 'baggrund', 'laengde', 'kamera', 'figurer', 'trin', 'kun', 'tekstplads'];
    for (const k in sc) if (!sceneKeys.includes(k)) err(`${sw}: ukendt nøgle "${k}".${hint(k, sceneKeys)}`);
    const id = sc.id || `scene${si + 1}`;
    if (ids.has(id)) err(`${sw}: id "${id}" bruges af flere scener`);
    ids.add(id);
    const bgRaw = typeof sc.baggrund === 'string' ? { type: sc.baggrund } : isObj(sc.baggrund) ? sc.baggrund : { type: 'flad' };
    if (!BACKGROUNDS[bgRaw.type]) err(`${sw}: ukendt baggrund "${bgRaw.type}".${hint(bgRaw.type, Object.keys(BACKGROUNDS))}`);
    if (sc.kun !== undefined) checkExpr(String(sc.kun), `${sw}, kun`);
    if (sc.tekstplads !== undefined && !TEXT_PLACES.includes(sc.tekstplads)) err(`${sw}: tekstplads skal være ${TEXT_PLACES.join(', ')}.${hint(sc.tekstplads, TEXT_PLACES)}`);

    const actors = [];
    const byId = {};
    for (const [ai, a] of (Array.isArray(sc.figurer) ? sc.figurer : []).entries()) {
      const aw = `${sw}, figur ${ai + 1}${isObj(a) && a.id ? ` "${a.id}"` : ''}`;
      if (!isObj(a) || !a.id) {
        err(`${aw}: hver figur skal have et "id"`);
        continue;
      }
      if (byId[a.id]) err(`${aw}: id "${a.id}" bruges to gange i scenen`);
      if (STEP_KEYS.includes(a.id)) err(`${aw}: id "${a.id}" er et reserveret ord i trin (${STEP_KEYS.join(', ')}). Vælg et andet id`);
      const isFig = a.figur !== undefined;
      const def = isFig ? lib.figures[a.figur] : ELEMENTS[a.element];
      if (!isFig && a.element === undefined) {
        err(`${aw}: angiv enten "figur" eller "element"`);
        continue;
      }
      if (!def) {
        err(isFig ? `${aw}: ukendt figur "${a.figur}".${hint(a.figur, Object.keys(lib.figures))}` : `${aw}: ukendt element "${a.element}".${hint(a.element, Object.keys(ELEMENTS))}`);
        continue;
      }
      if (isFig) used.add(a.figur);
      const rig = isFig ? lib.rigs[def.rig] : null;
      const base = { ...COMMON, ...(isFig ? { positur: rig && rig.positurer.hvile ? 'hvile' : 'stille', udtryk: 'glad' } : def.params) };
      const actor = { id: a.id, figur: a.figur, element: a.element, detalje: a.detalje, base: { ...base } };
      if (a.i !== undefined) {
        const par = isObj(a.i) && byId[a.i.figur];
        if (!par || !par.figur) err(`${aw}: "i" skal pege på en tidligere figur i scenen, fx i: {figur: bo, led: armR2} eller i: {figur: traktor, anker: udstoedning}`);
        else if (a.i.anker !== undefined) {
          // Fast punkt på figuren (ankre i kataloget), fx en udstødning eller en dyse.
          const ankre = Object.keys(lib.figures[par.figur].ankre);
          if (!ankre.includes(a.i.anker)) err(`${aw}: figuren "${a.i.figur}" har ikke ankeret "${a.i.anker}". Den har: ${ankre.join(', ')}.${hint(a.i.anker, ankre)}`);
          actor.i = { figur: a.i.figur, anker: a.i.anker };
          actor.base.x = 0;
          actor.base.y = 0;
        } else {
          const led = joints(lib.figures[par.figur]).map((j) => j.id);
          if (!led.includes(a.i.led)) err(`${aw}: figuren "${a.i.figur}" har ikke leddet "${a.i.led}".${hint(a.i.led, led)}`);
          actor.i = { figur: a.i.figur, led: a.i.led };
          actor.base.x = 0;
          actor.base.y = 0;
        }
      }
      const allowed = [...Object.keys(base), ...(isFig ? FIG_PROPS : [])];
      const meta = ['id', 'figur', 'element', 'detalje', 'i'];
      const checkProps = (props, where, inStep) => {
        for (const k in props) {
          if (meta.includes(k) && !inStep) continue;
          if (!allowed.includes(k)) {
            err(`${where}: "${k}" kan ikke bruges på ${isFig ? `figuren "${a.figur}"` : `elementet "${a.element}"`}.${hint(k, allowed)}`);
            continue;
          }
          const v = props[k];
          if ((k === 'positur' || k === 'udtryk') && typeof v === 'string' && v[0] === '=') checkExpr(v.slice(1), where);
          else if (k === 'positur') {
            const ps = rig ? Object.keys(rig.positurer) : [];
            if (!ps.includes(v)) err(`${where}: "${a.figur}" kender ikke positur "${v}".${hint(v, ps)}${ps.length ? '' : ' Figuren har ingen rig.'}`);
          } else if (k === 'udtryk') {
            if (!EXPRESSIONS.includes(v)) err(`${where}: ukendt udtryk "${v}". Brug et af: ${EXPRESSIONS.join(', ')}.${hint(v, EXPRESSIONS)}`);
          } else if (k === 'siger') {
            if (actor.i) err(`${where}: en figur der sidder fast i en anden ("i") kan ikke tale`);
            checkTemplate(v, where);
          } else {
            if (k === 'langs' && !inStep && !validPath(v)) err(`${where}: "langs" skal være {punkter: [[x, y], [x, y], ...], t: 0}`);
            checkValue(v, where);
            checkColors(k, v, where);
          }
        }
        // Elementer kan selv tjekke deres parametre (fx en ukendt formel).
        if (inStep && def.tjek) for (const m of def.tjek({ ...actor.base, ...props })) err(`${where}: ${m}`);
      };
      checkProps(a, aw, false);
      for (const k in a) if (allowed.includes(k) && k !== 'siger') actor.base[k] = a[k];
      if (def.tjek) for (const m of def.tjek(actor.base)) err(`${aw}: ${m}`);
      actor.siger0 = a.siger;
      actor.check = checkProps;
      byId[a.id] = actor;
      actors.push(actor);
    }

    const camBase = { ...CAMERA, ...(isObj(sc.kamera) ? sc.kamera : {}) };
    const steps = (Array.isArray(sc.trin) ? sc.trin : []).map((st, ki) => {
      const tw = `${sw}, trin ${ki + 1}`;
      const step = { tekst: '', widget: null, kamera: null, overgang: 0.5, vaegt: 1, a: {}, siger: {} };
      if (!isObj(st)) {
        err(`${tw}: skal være en samling af nøgler`);
        return step;
      }
      for (const k in st) {
        if (k === 'tekst') {
          step.tekst = String(st.tekst);
          checkTemplate(step.tekst, tw);
        } else if (k === 'kamera') {
          if (!isObj(st.kamera)) err(`${tw}: kamera skal være fx {x: 800, y: 450, zoom: 1}`);
          else step.kamera = st.kamera;
          checkValue(st.kamera, tw);
        } else if (k === 'overgang' || k === 'vaegt') {
          if (typeof st[k] !== 'number' || st[k] <= 0) err(`${tw}: "${k}" skal være et positivt tal`);
          else step[k] = st[k];
        } else if (k === 'widget') {
          step.widget = checkWidget(st.widget, tw, err, byId, checkExpr);
        } else if (byId[k]) {
          if (!isObj(st[k])) {
            err(`${tw}: "${k}" skal efterfølges af egenskaber, fx ${k}: {x: 500}`);
            continue;
          }
          byId[k].check(st[k], `${tw}, ${k}`, true);
          const { siger, ...rest } = st[k];
          step.a[k] = rest;
          if (siger !== undefined) step.siger[k] = siger;
        } else {
          err(`${tw}: "${k}" er hverken en figur i scenen eller en trin-nøgle.${hint(k, [...Object.keys(byId), ...STEP_KEYS])}`);
        }
      }
      return step;
    });
    if (!steps.length) err(`${sw}: har ingen trin. Tilføj mindst ét trin med en tekst`);
    // Første trins replikker kan også stå direkte på figuren.
    for (const a of actors) if (a.siger0 !== undefined && steps[0] && steps[0].siger[a.id] === undefined) steps[0].siger[a.id] = a.siger0;
    for (const a of actors) {
      delete a.check;
      delete a.siger0;
    }
    return {
      id,
      titel: sc.titel || '',
      baggrund: bgRaw,
      laengde: typeof sc.laengde === 'number' ? sc.laengde : 1 + 0.9 * Math.max(1, steps.length),
      kamera: camBase,
      tekstplads: sc.tekstplads || 'bund',
      kun: sc.kun === undefined ? null : String(sc.kun),
      figurer: actors,
      trin: steps,
    };
  });

  const story = {
    titel: raw.titel || '',
    tema: raw.tema || '',
    maalgruppe: raw.maalgruppe || '',
    undertitel: raw.undertitel || '',
    intro: raw.intro || '',
    afslutning: raw.afslutning || '',
    kilder: Array.isArray(raw.kilder) ? raw.kilder.map(String) : [],
    skin,
    variabler: vars,
    beregn,
    scener: out.filter(Boolean),
  };
  return { story, errors, used: [...used] };
}

function checkWidget(w, tw, err, byId, checkExpr) {
  if (!isObj(w) || !WIDGETS[w.type]) {
    err(`${tw}: widget skal have en "type": ${Object.keys(WIDGETS).join(', ')}.${isObj(w) ? hint(w.type, Object.keys(WIDGETS)) : ''}`);
    return null;
  }
  const spec = WIDGETS[w.type];
  for (const k of spec.kraev) if (w[k] === undefined) err(`${tw}: widget "${w.type}" mangler "${k}"`);
  for (const k in w) if (k !== 'type' && !spec.kraev.includes(k) && !spec.valgfri.includes(k)) err(`${tw}: widget "${w.type}" kender ikke "${k}".${hint(k, [...spec.kraev, ...spec.valgfri])}`);
  if (w.type === 'skyder' && w.var !== undefined) checkExpr(String(w.var), tw);
  if (w.type === 'quiz') {
    if (!Array.isArray(w.svar) || w.svar.length < 2 || w.svar.length > 4) err(`${tw}: quiz skal have 2-4 svar`);
    else if (!(w.rigtigt >= 1 && w.rigtigt <= w.svar.length)) err(`${tw}: "rigtigt" skal være nummeret på det rigtige svar (1-${w.svar.length})`);
    if (w.reaktion !== undefined && (!isObj(w.reaktion) || !byId[w.reaktion.figur])) err(`${tw}: quizzens "reaktion" skal pege på en figur i scenen, fx {figur: bo, rigtig: begejstret, forkert: sur}`);
  }
  if (w.type === 'spor' && (!Array.isArray(w.valg) || w.valg.length < 2 || !w.valg.every((v) => isObj(v) && v.vaerdi !== undefined && v.tekst))) {
    err(`${tw}: spor skal have mindst to valg med "vaerdi" og "tekst"`);
  }
  return w;
}
