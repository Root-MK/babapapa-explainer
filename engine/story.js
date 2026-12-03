// Gør en rå historie (fra YAML) klar til motoren og finder fejl med danske forslag.
// Resultatet er det eneste, runtime får: alt er udfyldt med standardværdier.

import { ELEMENTS } from './elements.js';
import { BACKGROUNDS, GROUND } from './scenery.js';
import { EXPRESSIONS } from './face.js';
import { compile, evaluate, templateExprs } from './expr.js';
import { convertRefs, parseRef } from './refs.js';
import { autoTextPlace } from './layout.js';
import { NO_EFFECT, normEffect, EFFECTS } from './effects.js';
import { joints, colorKeys as figColorKeys } from './figure.js';
import { isObj, hint, EASE, setLang } from './util.js';
import { toDanish, guessLang } from './aliases.js';
import { m } from './messages.js';
import { SPROG } from './i18n.js';

export const COMMON = { x: 800, y: GROUND, skala: 1, rot: 0, flip: false, sy: 1, skx: 0, alpha: 1, svaev: 0, langs: null, ved: null, effekt: NO_EFFECT };

const validPath = (v) => v === null || (isObj(v) && Array.isArray(v.punkter) && v.punkter.length >= 2 && v.punkter.every((p) => Array.isArray(p) && p.length === 2) && (v.t === undefined || typeof v.t === 'number' || typeof v.t === 'string'));
export const FIG_PROPS = ['positur', 'udtryk', 'siger'];
export const STEP_KEYS = ['tekst', 'widget', 'kamera', 'overgang', 'vaegt', 'blid'];
// Kun i trin, pr. figur: hvordan den kommer ind eller går ud, forsinkelse og blødhed.
export const ENTRANCES = ['venstre', 'hoejre', 'op', 'ned', 'skala'];
export const SCENE_IN = ['fade', 'zoom', 'panorer', 'ingen'];
export const CAMERA = { x: 800, y: 450, zoom: 1 };
export const WIDGETS = {
  skyder: { kraev: ['var', 'min', 'max'], valgfri: ['trin', 'etiket', 'enhed', 'decimaler'] },
  quiz: { kraev: ['id', 'spoergsmaal', 'svar', 'rigtigt'], valgfri: ['forklaring', 'reaktion'] },
  spor: { kraev: ['var', 'spoergsmaal', 'valg'], valgfri: [] },
};
export const TEXT_PLACES = ['bund', 'top', 'venstre', 'hoejre', 'auto'];

// gentag: {antal: 4, dx: 160} eller {kol: 5, raek: 5, dx: 50, dy: 50} laver id0, id1, ... med
// {i}, {kol} og {raek} udfyldt i alle tekster. Et udtryk uden variabler ("={i} % 2 ? 'Na+' : 'Cl-'")
// regnes ud med det samme, så elementernes tjek ser den endelige værdi.
const GENTAG_TOKEN = /\{(i|kol|raek)\}/g;
export function fillIndex(v, n) {
  if (typeof v === 'string') {
    const t = v.replace(GENTAG_TOKEN, (_, k) => String(n[k]));
    if (t !== v && t[0] === '=') {
      try {
        const c = compile(t.slice(1));
        if (!c.ids.length) return evaluate(t.slice(1), {});
      } catch {
        // Fejlen meldes senere af den almindelige udtrykstjek.
      }
    }
    return t;
  }
  if (Array.isArray(v)) return v.map((x) => fillIndex(x, n));
  if (isObj(v)) {
    const o = {};
    for (const k in v) o[k] = fillIndex(v[k], n);
    return o;
  }
  return v;
}

const offset = (v, d) => (d === 0 ? v : typeof v === 'number' ? v + d : typeof v === 'string' && v[0] === '=' ? `=(${v.slice(1)}) + ${d}` : v);

export function expandGentag(list, lib, where, err) {
  const out = [];
  for (const [ai, a] of list.entries()) {
    if (!isObj(a) || a.gentag === undefined) {
      out.push(a);
      continue;
    }
    const { gentag: g, ...rest } = a;
    const aw = `${where}, ${m('figure', ai + 1, a.id)}`;
    const num = (k) => g[k] === undefined || (typeof g[k] === 'number' && g[k] >= 0);
    if (!isObj(g) || !['antal', 'kol', 'raek', 'dx', 'dy', 'forskyd'].every(num) || !(g.antal > 0 || (g.kol > 0 && g.raek > 0))) {
      err(m('gentag', aw));
      continue;
    }
    const grid = g.kol > 0 && g.raek > 0;
    const n = grid ? g.kol * g.raek : g.antal;
    const def = a.element !== undefined ? ELEMENTS[a.element] : null;
    const x0 = a.x !== undefined ? a.x : def && 'x' in def.params ? def.params.x : COMMON.x;
    const y0 = a.y !== undefined ? a.y : def && 'y' in def.params ? def.params.y : COMMON.y;
    for (let i = 0; i < n; i++) {
      const idx = { i, kol: grid ? i % g.kol : i, raek: grid ? Math.floor(i / g.kol) : 0 };
      const c = fillIndex(rest, idx);
      c.id = `${a.id}${i}`;
      c.x = offset(x0, (grid ? idx.kol : i) * (g.dx || 0));
      c.y = offset(y0, (grid ? idx.raek : i) * (g.dy || 0));
      c.gentag = { fra: a.id, ...idx, forskyd: g.forskyd || 0 };
      out.push(c);
    }
  }
  return out;
}

export function normalizeStory(input, lib, opts = {}) {
  // Sproget: historiens eget (sprog/language eller engelske nøgler), beskederne evt. et andet.
  const sprog = guessLang(input);
  setLang(opts.lang || sprog);
  const raw = toDanish(input);
  const errors = [];
  const err = (m) => errors.push(m);
  const used = new Set();
  if (!isObj(raw)) return { story: null, errors: [m('notObject')], used: [] };
  const known = ['titel', 'undertitel', 'intro', 'afslutning', 'kilder', 'skin', 'variabler', 'beregn', 'scener', 'tema', 'maalgruppe', 'sprog'];
  const groups = ['boern', 'unge', 'voksne', 'fagfolk'];
  if (raw.maalgruppe !== undefined && !groups.includes(raw.maalgruppe)) err(m('audience', groups, hint(raw.maalgruppe, groups)));
  if (raw.sprog !== undefined && !SPROG.includes(raw.sprog)) err(m('language', SPROG, hint(raw.sprog, SPROG)));
  for (const k in raw) if (!known.includes(k)) err(m('unknownTop', k, hint(k, known)));
  if (!raw.titel) err(m('noTitle'));
  const vars = isObj(raw.variabler) ? { ...raw.variabler } : {};
  const beregn = isObj(raw.beregn) ? { ...raw.beregn } : {};
  const skins = Object.keys(lib.skins);
  const skin = raw.skin || skins.find((s) => s === 'papirklip') || skins[0];
  if (!lib.skins[skin]) err(m('unknownSkin', raw.skin, hint(raw.skin, skins)));
  if (!Array.isArray(raw.scener) || !raw.scener.length) err(m('noScenes'));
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
      for (const id of compile(src).ids) if (!names().includes(id)) err(m('unknownVar', where, id, src, hint(id, names())));
    } catch (e) {
      err(`${where}: ${e.message}`);
    }
  };
  const checkValue = (v, where) => {
    if (typeof v === 'string' && v[0] === '=') checkExpr(v.slice(1), where);
    // Tekster i elementer udfyldes med {udtryk} ved kørsel, så de skal også tjekkes her.
    else if (typeof v === 'string' && v.includes('{')) checkTemplate(v, `${where} ${m('template')}`);
    else if (Array.isArray(v)) v.forEach((x) => checkValue(x, where));
    else if (isObj(v)) for (const k in v) checkValue(v[k], where);
  };
  // Farvenøgler (farve, tekstfarve, kant, også inde i lister som soejler.data) skal findes i skindet.
  const colorKeys = lib.skins[skin] ? Object.keys(lib.skins[skin].farver) : [];
  const COLOR_PARAM = /^(farve|farver|tekstfarve|knoldfarve|kant)$/;
  const checkColors = (k, v, where) => {
    if (COLOR_PARAM.test(k) && typeof v === 'string' && v[0] !== '=' && v !== 'none' && colorKeys.length && !colorKeys.includes(v)) err(m('noColor', where, v, hint(v, colorKeys)));
    else if (Array.isArray(v)) v.forEach((x) => checkColors(COLOR_PARAM.test(k) ? k : '', x, where));
    else if (isObj(v)) for (const kk in v) checkColors(kk, v[kk], where);
  };
  const checkTemplate = (s, where) => {
    for (const e of templateExprs(s)) checkExpr(e, where);
  };
  for (const k in beregn) checkExpr(String(beregn[k]), `beregn.${k}`);

  const ids = new Set();
  const out = scenes.map((sc, si) => {
    const sw = m('scene', si + 1, isObj(sc) && sc.id);
    if (!isObj(sc)) {
      err(m('notKeys', sw));
      return null;
    }
    const sceneKeys = ['id', 'titel', 'baggrund', 'laengde', 'kamera', 'figurer', 'trin', 'kun', 'tekstplads', 'ind'];
    if (sc.ind !== undefined && !SCENE_IN.includes(sc.ind)) err(m('sceneIn', sw, SCENE_IN, hint(sc.ind, SCENE_IN)));
    for (const k in sc) if (!sceneKeys.includes(k)) err(m('sceneKey', sw, k, hint(k, sceneKeys)));
    const id = sc.id || `scene${si + 1}`;
    if (ids.has(id)) err(m('sceneDup', sw, id));
    ids.add(id);
    const bgRaw = typeof sc.baggrund === 'string' ? { type: sc.baggrund } : isObj(sc.baggrund) ? sc.baggrund : { type: 'flad' };
    if (!BACKGROUNDS[bgRaw.type]) err(m('unknownBg', sw, bgRaw.type, hint(bgRaw.type, Object.keys(BACKGROUNDS))));
    if (sc.kun !== undefined) checkExpr(String(sc.kun), `${sw}, ${m('only')}`);
    if (sc.tekstplads !== undefined && !TEXT_PLACES.includes(sc.tekstplads)) err(m('textPlace', sw, TEXT_PLACES, hint(sc.tekstplads, TEXT_PLACES)));

    const actors = [];
    const byId = {};
    const figList = expandGentag(Array.isArray(sc.figurer) ? sc.figurer : [], lib, sw, err);
    for (const [ai, a] of figList.entries()) {
      const aw = `${sw}, ${m('figure', ai + 1, isObj(a) && a.id)}`;
      if (!isObj(a) || !a.id) {
        err(m('noId', aw));
        continue;
      }
      if (byId[a.id]) err(m('dupActor', aw, a.id));
      if (STEP_KEYS.includes(a.id)) err(m('reserved', aw, a.id, STEP_KEYS));
      const isFig = a.figur !== undefined;
      const def = isFig ? lib.figures[a.figur] : ELEMENTS[a.element];
      if (!isFig && a.element === undefined) {
        err(m('figOrEl', aw));
        continue;
      }
      if (!def) {
        err(isFig ? m('unknownFig', aw, a.figur, hint(a.figur, Object.keys(lib.figures))) : m('unknownEl', aw, a.element, hint(a.element, Object.keys(ELEMENTS))));
        continue;
      }
      if (isFig) used.add(a.figur);
      const rig = isFig ? lib.rigs[def.rig] : null;
      const base = { ...COMMON, ...(isFig ? { positur: rig && rig.positurer.hvile ? 'hvile' : 'stille', udtryk: 'glad' } : def.params) };
      const actor = { id: a.id, figur: a.figur, element: a.element, detalje: a.detalje, base: { ...base } };
      if (a.gentag) actor.gentag = a.gentag;
      if (isFig && a.farver !== undefined) {
        // Farver pr. instans: {skjorte: data4} bytter figurens farvenøgle "skjorte" ud med "data4".
        if (!isObj(a.farver)) err(m('colorsShape', aw));
        else {
          const own = figColorKeys(def);
          for (const [k, v] of Object.entries(a.farver)) {
            if (!own.includes(k)) err(m('figColor', aw, a.figur, k, own, hint(k, own)));
            if (colorKeys.length && !colorKeys.includes(v)) err(m('noColor', aw, v, hint(v, colorKeys)));
          }
          actor.farver = a.farver;
        }
      }
      if (a.i !== undefined) {
        const par = isObj(a.i) && byId[a.i.figur];
        if (!par || !par.figur) err(m('attachShape', aw));
        else if (a.i.anker !== undefined) {
          // Fast punkt på figuren (ankre i kataloget), fx en udstødning eller en dyse.
          const ankre = Object.keys(lib.figures[par.figur].ankre);
          if (!ankre.includes(a.i.anker)) err(m('noAnchor', aw, a.i.figur, a.i.anker, ankre, hint(a.i.anker, ankre)));
          actor.i = { figur: a.i.figur, anker: a.i.anker };
          actor.base.x = 0;
          actor.base.y = 0;
        } else {
          const led = joints(lib.figures[par.figur]).map((j) => j.id);
          if (!led.includes(a.i.led)) err(m('noJoint', aw, a.i.figur, a.i.led, hint(a.i.led, led)));
          actor.i = { figur: a.i.figur, led: a.i.led };
          actor.base.x = 0;
          actor.base.y = 0;
        }
      }
      const allowed = [...Object.keys(base), ...(isFig ? FIG_PROPS : [])];
      const meta = ['id', 'figur', 'element', 'detalje', 'i', 'gentag', ...(isFig ? ['farver'] : [])];
      const checkProps = (props, where, inStep) => {
        for (const k in props) {
          if (meta.includes(k) && !inStep) continue;
          if (!allowed.includes(k)) {
            err(isFig ? m('propFig', where, k, a.figur, hint(k, allowed)) : m('propEl', where, k, a.element, hint(k, allowed)));
            continue;
          }
          const v = props[k];
          if ((k === 'positur' || k === 'udtryk') && typeof v === 'string' && v[0] === '=') checkExpr(v.slice(1), where);
          else if (k === 'positur') {
            const ps = rig ? Object.keys(rig.positurer) : [];
            if (!ps.includes(v)) err(m('unknownPose', where, a.figur, v, hint(v, ps), !ps.length));
          } else if (k === 'udtryk') {
            if (!EXPRESSIONS.includes(v)) err(m('unknownExpr', where, v, EXPRESSIONS, hint(v, EXPRESSIONS)));
          } else if (k === 'effekt') {
            const [, e] = normEffect(v);
            if (e === 'ukendt') err(m('effUnknown', where, String(isObj(v) ? v.type : v), EFFECTS, hint(String(isObj(v) ? v.type : v), EFFECTS)));
            else if (e) err(m(e === 'form' ? 'effForm' : 'effNumbers', where));
          } else if (k === 'siger') {
            if (actor.i) err(m('attachedTalk', where));
            checkTemplate(v, where);
          } else {
            if (k === 'langs' && !inStep && !validPath(v)) err(m('alongShape', where));
            checkValue(v, where);
            checkColors(k, v, where);
          }
        }
        // Elementer kan selv tjekke deres parametre (fx en ukendt formel).
        if (inStep && def.tjek) for (const x of def.tjek({ ...actor.base, ...props })) err(`${where}: ${x}`);
      };
      checkProps(a, aw, false);
      for (const k in a) if (allowed.includes(k) && k !== 'siger') actor.base[k] = a[k];
      actor.base.effekt = normEffect(actor.base.effekt)[0];
      if (def.tjek) for (const x of def.tjek(actor.base)) err(`${aw}: ${x}`);
      actor.siger0 = a.siger;
      actor.check = checkProps;
      byId[a.id] = actor;
      actors.push(actor);
    }

    // Henvisninger ("bat.plus") oversættes, når alle figurer i scenen kendes.
    const scope = { byId, lib };
    for (const a of actors) if (convertRefs(a.element, a.base, scope, `${sw}, figur "${a.id}"`, err)) a.refs = true;
    // Et kamera med "ved" følger en figur. Et senere trin med x/y slipper den igen.
    const camRef = (cam, where, inStep) => {
      if (cam.ved !== undefined && cam.ved !== null) cam.ved = parseRef(cam.ved, scope, where, err);
      else if (inStep && ('x' in cam || 'y' in cam)) cam.ved = null;
      return cam;
    };
    const camBase = camRef({ ...CAMERA, ...(isObj(sc.kamera) ? sc.kamera : {}) }, `${sw}, ${m('camera')}`, false);
    const steps = (Array.isArray(sc.trin) ? sc.trin : []).map((st, ki) => {
      const tw = `${sw}, ${m('step', ki + 1)}`;
      const step = { tekst: '', widget: null, kamera: null, overgang: 0.5, vaegt: 1, blid: 'inud', a: {}, siger: {}, fx: {} };
      if (!isObj(st)) {
        err(m('notKeys', tw));
        return step;
      }
      for (const k in st) {
        if (k === 'tekst') {
          step.tekst = String(st.tekst);
          checkTemplate(step.tekst, tw);
        } else if (k === 'kamera') {
          if (!isObj(st.kamera)) err(m('cameraShape', tw));
          else step.kamera = camRef({ ...st.kamera }, `${tw}, ${m('camera')}`, true);
          checkValue(st.kamera, tw);
        } else if (k === 'blid') {
          if (!EASE[st.blid]) err(m('easing', tw, st.blid, Object.keys(EASE), hint(st.blid, Object.keys(EASE))));
          else step.blid = st.blid;
        } else if (k === 'overgang' || k === 'vaegt') {
          if (typeof st[k] !== 'number' || st[k] <= 0) err(m('positive', tw, k));
          else step[k] = st[k];
        } else if (k === 'widget') {
          step.widget = checkWidget(st.widget, tw, err, byId, checkExpr);
        } else if (byId[k] || k.endsWith('*')) {
          if (!isObj(st[k])) {
            err(m('needsProps', tw, k));
            continue;
          }
          // "ion*" rammer alle figurer, hvis id starter med "ion" (fx dem fra gentag).
          const targets = byId[k] ? [byId[k]] : actors.filter((a) => a.id.startsWith(k.slice(0, -1)));
          if (!targets.length) err(m('globNone', tw, k, hint(k.slice(0, -1), Object.keys(byId))));
          for (const t of targets) {
            const all = t.gentag ? fillIndex(st[k], t.gentag) : { ...st[k] };
            const { ind, ud, forsinkelse, blid, ...props } = all;
            const aw2 = `${tw}, ${t.id}`;
            t.check(props, aw2, true);
            const { siger, ...rest } = props;
            if ('effekt' in rest) rest.effekt = normEffect(rest.effekt)[0];
            // ind/ud: figuren glider ind fra en side (eller popper frem) og ud igen.
            const fx = {};
            for (const [key, val] of [['ind', ind], ['ud', ud]]) {
              if (val === undefined) continue;
              if (!ENTRANCES.includes(val)) err(m('enterExit', aw2, key, ENTRANCES, hint(val, ENTRANCES)));
              fx[key] = val;
              if (!('alpha' in rest)) rest.alpha = key === 'ind' ? 1 : 0;
            }
            const delay = forsinkelse !== undefined ? forsinkelse : t.gentag && t.gentag.forskyd ? Math.min(0.9, t.gentag.i * t.gentag.forskyd) : 0;
            if (typeof delay !== 'number' || delay < 0 || delay >= 1) err(m('delay', aw2));
            else if (delay) fx.forsinkelse = delay;
            if (blid !== undefined) {
              if (!EASE[blid]) err(m('easing', aw2, blid, Object.keys(EASE), hint(blid, Object.keys(EASE))));
              else fx.blid = blid;
            }
            if (Object.keys(fx).length) step.fx[t.id] = fx;
            // Et trin, der flytter figuren med x/y, slipper en tidligere "ved".
            if (('x' in rest || 'y' in rest) && !('ved' in rest)) rest.ved = null;
            if (convertRefs(t.element, rest, scope, `${tw}, ${t.id}`, err)) t.refs = true;
            step.a[t.id] = { ...step.a[t.id], ...rest };
            if (siger !== undefined) step.siger[t.id] = siger;
          }
        } else {
          err(m('notActorOrStep', tw, k, hint(k, [...Object.keys(byId), ...STEP_KEYS])));
        }
      }
      return step;
    });
    if (!steps.length) err(m('noSteps', sw));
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
      ind: SCENE_IN.includes(sc.ind) ? sc.ind : 'fade',
      kun: sc.kun === undefined ? null : String(sc.kun),
      figurer: actors,
      trin: steps,
    };
  });

  const story = {
    titel: raw.titel || '',
    tema: raw.tema || '',
    maalgruppe: raw.maalgruppe || '',
    sprog, // guessLang giver altid da eller en
    undertitel: raw.undertitel || '',
    intro: raw.intro || '',
    afslutning: raw.afslutning || '',
    kilder: Array.isArray(raw.kilder) ? raw.kilder.map(String) : [],
    skin,
    variabler: vars,
    beregn,
    scener: out.filter(Boolean),
  };
  // tekstplads: auto vælger siden, hvor kortet dækker mindst (kun når historien ellers er gyldig).
  if (!errors.length) for (const sc of story.scener) if (sc.tekstplads === 'auto') sc.tekstplads = autoTextPlace(sc, story, lib);
  return { story, errors, used: [...used] };
}

function checkWidget(w, tw, err, byId, checkExpr) {
  if (!isObj(w) || !WIDGETS[w.type]) {
    err(m('widgetType', tw, Object.keys(WIDGETS), isObj(w) ? hint(w.type, Object.keys(WIDGETS)) : ''));
    return null;
  }
  const spec = WIDGETS[w.type];
  for (const k of spec.kraev) if (w[k] === undefined) err(m('widgetMissing', tw, w.type, k));
  for (const k in w) if (k !== 'type' && !spec.kraev.includes(k) && !spec.valgfri.includes(k)) err(m('widgetUnknown', tw, w.type, k, hint(k, [...spec.kraev, ...spec.valgfri])));
  if (w.type === 'skyder' && w.var !== undefined) checkExpr(String(w.var), tw);
  if (w.type === 'quiz') {
    if (!Array.isArray(w.svar) || w.svar.length < 2 || w.svar.length > 4) err(m('quizAnswers', tw));
    else if (!(w.rigtigt >= 1 && w.rigtigt <= w.svar.length)) err(m('quizCorrect', tw, w.svar.length));
    if (w.reaktion !== undefined && (!isObj(w.reaktion) || !byId[w.reaktion.figur])) err(m('quizReaction', tw));
  }
  if (w.type === 'spor' && (!Array.isArray(w.valg) || w.valg.length < 2 || !w.valg.every((v) => isObj(v) && v.vaerdi !== undefined && v.tekst))) {
    err(m('branchChoices', tw));
  }
  return w;
}
