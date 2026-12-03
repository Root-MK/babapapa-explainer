// Afspilleren: bygger siden ud fra den færdige historie og driver den fra scroll og taster.
// Alt der rører browseren går gennem env = { doc, win }, så det kan testes uden browser.

import { h, toDom, hel, setA } from './vnode.js';
import { skinDefs, skinVars } from './skin.js';
import { renderBackground, layerTransform, project, VIEW_W, VIEW_H } from './scenery.js';
import { buildActor, applyActor, anchorPoint } from './actor.js';
import { prepareScene, sceneState, stepTarget, progress } from './timeline.js';
import { computeVars, evaluate, template } from './expr.js';
import { placeBubble, md } from './bubble.js';
import { buildWidget } from './widgets.js';
import { esc, clamp, r2, setLang } from './util.js';
import { ui, skinTitle } from './i18n.js';
import { dwell, loadTempo, saveTempo, nextTempo } from './autoscroll.js';

const PREF = 'babapapa-skin';

export function mount(env, data) {
  const { doc, win } = env;
  const story = data.story;
  const app = doc.getElementById('app');
  // Sproget styrer sidens faste tekster, talformatet og <html lang>.
  const T = ui(story.sprog);
  setLang(story.sprog);
  doc.documentElement.setAttribute('lang', story.sprog);
  const mq = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = !!(mq && mq.matches);
  const S = { skin: story.skin, base: { ...story.variabler }, vars: {}, recs: [], detail: null, running: true };
  S.auto = { state: 'fra', tempo: loadTempo(win), nextAt: 0, cur: null, btns: [] };
  try {
    const saved = win.localStorage.getItem(PREF);
    if (saved && data.skins[saved]) S.skin = saved;
  } catch (e) {
    // Lokal lagring kan være blokeret; så bruger vi bare historiens skind.
  }
  const recompute = () => {
    S.vars = computeVars(S.base, story.beregn);
  };
  recompute();

  function setVar(name, v) {
    S.base[name] = v;
    S.dirty = true;
    S.varsVer = (S.varsVer || 0) + 1;
    recompute();
    visibility();
  }

  function visibility() {
    for (const rec of S.recs) {
      const show = rec.sc.kun ? !!evaluate(rec.sc.kun, S.vars) : true;
      rec.el.hidden = !show;
      rec.dot.hidden = !show;
    }
  }

  function buildScene(sc, i, skin) {
    const pre = `s${i}-`;
    const prep = prepareScene(sc);
    const insts = sc.figurer.map((a) => buildActor(a, data, skin, pre));
    const bg = renderBackground(sc.baggrund, skin, `${pre}bg`);
    const refs = {};
    const svg = toDom(
      h(
        'svg',
        { viewBox: `0 0 ${VIEW_W} ${VIEW_H}`, role: 'img', 'aria-label': sc.titel || story.titel, preserveAspectRatio: 'xMidYMid meet' },
        skinDefs(skin),
        h('rect', { width: VIEW_W, height: VIEW_H, fill: bg.fill }),
        bg.layers.map((L, li) => h('g', { ref: `${pre}L${li}` }, L.node)),
        // Elementer hægtet på et led (fx en stråle fra en satellit) tegnes uden for figurens
        // skyggefilter, så filteret ikke skal dække hele strålen. De følger leddet via prefix.
        h('g', { ref: `${pre}world` }, insts.filter((x) => !x.actor.i || !x.fig || x.actor.i.anker).map((x) => x.node))
      ),
      doc,
      refs
    );
    for (const inst of insts) {
      if (!inst.actor.i) continue;
      const { figur, led, anker } = inst.actor.i;
      if (inst.fig && led) refs[`${pre}${figur}:j:${led}`].appendChild(toDom(inst.node, doc, refs));
      else {
        const par = insts.find((x) => x.id === figur);
        const a = anker && par.fig.ankre[anker];
        inst.follow = { par, path: led ? par.joints.find((j) => j.id === led).path : [], extra: a ? `translate(${a[0]},${a[1]}) ` : '' };
      }
    }
    const rec = { sc, prep, refs, insts, bg, pre, overrides: {}, lastK: -1, capHtml: null, bubbles: {}, widgets: {} };
    const overlay = hel(doc, 'div', { class: 'overlay' });
    const speakers = new Set(sc.trin.flatMap((st) => Object.keys(st.siger)));
    for (const id of speakers) {
      const b = hel(doc, 'div', { class: 'bubble', hidden: true });
      rec.bubbles[id] = b;
      overlay.appendChild(b);
    }
    rec.popup = hel(doc, 'div', { class: 'bubble detalje', hidden: true, role: 'status', onclick: () => closeDetail() });
    overlay.appendChild(rec.popup);
    rec.frame = hel(doc, 'div', { class: 'frame' }, [svg, overlay]);
    rec.card = hel(doc, 'div', { class: 'card', hidden: true, 'aria-live': 'polite' });
    const widgetBox = hel(doc, 'div', { class: 'widgets' });
    sc.trin.forEach((st, k) => {
      if (!st.widget) return;
      const w = buildWidget(doc, st.widget, {
        lang: story.sprog,
        get: (n) => S.vars[n],
        set: (n, v) => {
          setVar(n, v);
          answered(st);
        },
        react: (fig, ex) => {
          rec.overrides[fig] = ex;
          S.dirty = true;
        },
      });
      w.hidden = true;
      rec.widgets[k] = w;
      widgetBox.appendChild(w);
    });
    const box = hel(doc, 'div', { class: 'box' }, [rec.frame, hel(doc, 'div', { class: 'caption' }, [rec.card]), widgetBox]);
    rec.box = box;
    const stage = hel(doc, 'div', { class: 'stage', style: `background:${bg.fill}` }, [box]);
    rec.el = hel(doc, 'section', { class: `scene tp-${sc.tekstplads}`, id: sc.id, style: `height:${sc.laengde * 100}vh;height:${sc.laengde * 100}svh` }, [stage]);
    for (const inst of insts) {
      if (!inst.actor.detalje) continue;
      const root = refs[`${inst.pre}root`];
      const open = () => toggleDetail(rec, inst);
      root.addEventListener('click', open);
      root.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    }
    return rec;
  }

  function toggleDetail(rec, inst) {
    if (S.detail && S.detail.inst === inst) return closeDetail();
    closeDetail();
    S.detail = { rec, inst };
    rec.popup.textContent = inst.actor.detalje;
    rec.popup.hidden = false;
    S.dirty = true;
  }

  function closeDetail() {
    if (S.detail) S.detail.rec.popup.hidden = true;
    S.detail = null;
  }

  function build() {
    const skin = data.skins[S.skin];
    const vars = skinVars(skin);
    for (const k in vars) app.style.setProperty(k, vars[k]);
    app.className = `app skin-${skin.navn}`;
    app.textContent = '';
    S.auto.btns = [];
    closeDetail();
    const ordered = Object.values(data.skins).sort((a, b) => (b.navn === story.skin) - (a.navn === story.skin));
    const skinButtons = ordered.map((s) => hel(doc, 'button', { type: 'button', 'aria-pressed': s.navn === S.skin ? 'true' : 'false', text: skinTitle(T, s), onclick: () => setSkin(s.navn) }));
    app.appendChild(
      hel(doc, 'header', { class: 'wrap' }, [
        hel(doc, 'span', { class: 'eyebrow', text: T.eyebrow }),
        hel(doc, 'h1', { text: story.titel }),
        story.undertitel ? hel(doc, 'p', { class: 'under', text: story.undertitel }) : null,
        story.intro ? hel(doc, 'div', { class: 'intro', html: md(story.intro) }) : null,
        hel(doc, 'div', { class: 'vejledning' }, [
          autoButton('auto stor'),
          hel(doc, 'span', { html: T.guide }),
          hel(doc, 'div', { class: 'skind', role: 'group', 'aria-label': T.style }, skinButtons),
        ]),
      ])
    );
    const nav = hel(doc, 'nav', { class: 'nav', 'aria-label': T.scenes });
    S.recs = story.scener.map((sc, i) => {
      const rec = buildScene(sc, i, skin);
      rec.dot = hel(doc, 'button', { type: 'button', class: 'dot', 'aria-label': sc.titel || `${T.scene} ${i + 1}`, title: sc.titel || `${T.scene} ${i + 1}`, onclick: () => manual(() => jumpTo(rec)) });
      nav.appendChild(rec.dot);
      app.appendChild(rec.el);
      return rec;
    });
    const end = [];
    if (story.afslutning) end.push(hel(doc, 'div', { class: 'intro', html: md(story.afslutning) }));
    if (story.kilder.length) end.push(hel(doc, 'ul', { class: 'kilder' }, story.kilder.map((k) => hel(doc, 'li', { text: k }))));
    if (end.length) app.appendChild(hel(doc, 'footer', { class: 'wrap slut' }, end));
    app.appendChild(nav);
    S.auto.tempoBtn = hel(doc, 'button', { type: 'button', class: 'tempo', 'aria-label': T.tempo, text: `${S.auto.tempo}×`, onclick: cycleTempo });
    app.appendChild(
      hel(doc, 'div', { class: 'knapper' }, [
        autoButton('auto'),
        S.auto.tempoBtn,
        hel(doc, 'button', { type: 'button', 'aria-label': T.prev, text: '↑', onclick: () => manual(() => go(-1)) }),
        hel(doc, 'button', { type: 'button', 'aria-label': T.next, text: '↓', onclick: () => manual(() => go(1)) }),
      ])
    );
    S.auto.live = hel(doc, 'div', { class: 'sr', 'aria-live': 'polite' });
    app.appendChild(S.auto.live);
    showAuto();
    visibility();
    S.skinObj = skin;
  }

  // ---------- autoscroll ----------
  function autoButton(cls) {
    const b = hel(doc, 'button', { type: 'button', class: cls, 'aria-pressed': 'false', onclick: toggleAuto });
    S.auto.btns.push(b);
    return b;
  }

  function showAuto() {
    const A = S.auto;
    for (const b of A.btns) {
      b.textContent = T.auto[A.state];
      setA(b, 'aria-pressed', A.state === 'spiller' ? 'true' : 'false');
    }
    if (A.said !== A.state) {
      A.said = A.state;
      A.live.textContent = A.state === 'fra' && !A.started ? '' : T.say[A.state];
    }
  }

  function setAuto(state) {
    S.auto.state = state;
    showAuto();
  }

  function cycleTempo() {
    const A = S.auto;
    A.tempo = nextTempo(A.tempo);
    saveTempo(win, A.tempo);
    A.tempoBtn.textContent = `${A.tempo}×`;
  }

  // Alle stop (trin) i rækkefølge med deres scroll-position.
  function stops() {
    const vh = win.innerHeight;
    const out = [];
    for (const rec of visible()) {
      const r = rec.el.getBoundingClientRect();
      const top = r.top + win.scrollY;
      const span = Math.max(0, r.height - vh);
      rec.sc.trin.forEach((st, k) => out.push({ y: Math.round(top + stepTarget(rec.prep, rec.sc, k) * span), rec, st }));
    }
    return out.sort((a, b) => a.y - b.y);
  }

  function readTime(st) {
    const texts = [st.tekst, ...Object.values(st.siger).filter(Boolean)].map((x) => template(x, S.vars));
    return dwell(texts, story.maalgruppe, { tempo: S.auto.tempo, skyder: !!(st.widget && st.widget.type === 'skyder') }) * 1000;
  }

  // Næste trin: scroll dertil og vent læsetiden. Ved quiz og spor venter vi på et svar.
  function advance(now) {
    const y = win.scrollY;
    const next = stops().find((s) => s.y > y + 2);
    if (!next) return setAuto('fra');
    scrollToY(next.y);
    S.auto.cur = next;
    const w = next.st.widget;
    if (w && (w.type === 'quiz' || w.type === 'spor')) return setAuto('venter');
    S.auto.nextAt = now + readTime(next.st);
  }

  function toggleAuto() {
    const A = S.auto;
    const now = S.lastNow ?? 0;
    if (A.state === 'spiller') return setAuto('pause');
    A.started = true;
    setAuto('spiller');
    // Står vi allerede på et trin (og venter ikke på et svar), læses det først færdigt.
    const here = stops().find((s) => Math.abs(s.y - win.scrollY) <= 2);
    if (here && !(here.st.widget && (here.st.widget.type === 'quiz' || here.st.widget.type === 'spor'))) A.nextAt = now + readTime(here.st);
    else advance(now);
  }

  function answered(st) {
    const A = S.auto;
    if (A.state !== 'venter' || A.cur.st !== st) return;
    setAuto('spiller');
    // Tid til at læse forklaringen, før vi går videre.
    A.nextAt = (S.lastNow ?? 0) + dwell([st.widget.forklaring || ''], story.maalgruppe, { tempo: A.tempo }) * 1000;
  }

  function autoTick(now) {
    if (S.auto.state === 'spiller' && now >= S.auto.nextAt) advance(now);
  }

  // Seeren tager selv over: hjul, touch, taster, prikker og knapper sætter på pause.
  function pauseAuto() {
    if (S.auto.state === 'spiller' || S.auto.state === 'venter') setAuto('pause');
  }

  function manual(fn) {
    pauseAuto();
    fn();
  }

  function setSkin(name) {
    const y = win.scrollY;
    S.skin = name;
    try {
      win.localStorage.setItem(PREF, name);
    } catch (e) {
      // Ikke vigtigt, hvis det ikke kan gemmes.
    }
    build();
    win.scrollTo(0, y);
  }

  function renderScene(rec, p, t) {
    const st = sceneState(rec.prep, rec.sc, p, S.vars);
    rec.st = st;
    if (st.k !== rec.lastK) {
      rec.overrides = {};
      rec.lastK = st.k;
      if (S.detail && S.detail.rec === rec) closeDetail();
    }
    rec.bg.layers.forEach((L, li) => setA(rec.refs[`${rec.pre}L${li}`], 'transform', layerTransform(st.cam, L.f)));
    setA(rec.refs[`${rec.pre}world`], 'transform', layerTransform(st.cam, 1));
    // stamp skifter kun ved nyt trin, midt i en overgang eller når en variabel ændres: kun dér kan
    // tekst- og farveparametre skifte, så elementer kun tjekker for gentegning dér.
    const ctx = { vars: S.vars, skin: S.skinObj, overrides: rec.overrides, doc, stamp: `${st.k}${st.trans < 0.5 ? 'a' : 'b'}${S.varsVer || 0}` };
    rec.insts.forEach((inst, i) => {
      const f = inst.follow;
      ctx.prefix = f ? [`${f.par.pre}root`, ...f.path.map((j) => `${f.par.pre}j:${j}`)].map((r) => `${rec.refs[r]._c.transform} `).join('') + f.extra : '';
      applyActor(inst, rec.refs, st.actors[inst.id], t, ctx, i);
    });
    const step = rec.sc.trin[st.k];
    const html = step.tekst ? (rec.sc.titel && st.k === 0 ? `<div class="chapter">${esc(rec.sc.titel)}</div>` : '') + md(template(step.tekst, S.vars)) : '';
    if (html !== rec.capHtml) {
      rec.capHtml = html;
      rec.card.innerHTML = html;
      rec.card.hidden = !html;
    }
    rec.card.style.opacity = String(st.textOp);
    // Mål (W, H, avoid, boblestørrelser) er læst i frame() før alle skrivninger, så browseren
    // ikke skal beregne layout midt i et billede. Kun når en boble får ny tekst, måles den straks.
    const { W, H, avoid } = rec;
    const place = (div, inst, s, anchor) => {
      // Verdensbilledet (16:9) står midt i rammen; på en høj mobilramme ses mere himmel og jord.
      const k = Math.min(W / VIEW_W, H / VIEW_H);
      const px = ([fx, fy]) => [(W - VIEW_W * k) / 2 + fx * VIEW_W * k, (H - VIEW_H * k) / 2 + fy * VIEW_H * k];
      let [ax, ay] = px(project(st.cam, ...anchorPoint(inst, s, anchor)));
      // Er toppen af figuren uden for billedet (zoom), peger boblen på munden i stedet.
      if (ay < 0.04 * H) [ax, ay] = px(project(st.cam, ...anchorPoint(inst, s, 'mund')));
      const pos = placeBubble(ax, ay, div._w, div._h, W, H, avoid);
      div.style.left = `${Math.round(pos.left)}px`;
      div.style.top = `${Math.round(pos.top)}px`;
      div.style.setProperty('--tail', `${Math.round(pos.tail)}px`);
      div.classList.toggle('under', pos.below);
    };
    for (const id in rec.bubbles) {
      const div = rec.bubbles[id];
      const text = st.siger[id];
      if (text && st.bubbleOp > 0.01) {
        const s = template(text, S.vars);
        if (div.hidden || div._txt !== s) {
          div.hidden = false;
          div._txt = s;
          div.textContent = s;
          measure(div);
        }
        div.style.opacity = String(st.bubbleOp);
        place(div, rec.insts.find((x) => x.id === id), st.actors[id], 'top');
      } else div.hidden = true;
    }
    for (const k in rec.widgets) {
      const on = Number(k) === st.k;
      rec.widgets[k].hidden = !on;
      if (on) rec.widgets[k].style.opacity = String(st.textOp);
    }
    if (S.detail && S.detail.rec === rec) {
      if (rec.popup._txt !== rec.popup.textContent) {
        rec.popup._txt = rec.popup.textContent;
        measure(rec.popup);
      }
      place(rec.popup, S.detail.inst, st.actors[S.detail.inst.id], 'top');
    }
  }

  function measure(div) {
    div._w = div.offsetWidth;
    div._h = div.offsetHeight;
  }

  // Rektangel i forhold til scenens billede, eller null hvis elementet ikke vises.
  function relRect(el, fr) {
    if (!el || el.hidden) return null;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    return { x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height };
  }

  function visible() {
    return S.recs.filter((r) => !r.el.hidden);
  }

  // Fremdriften glider efter scrollen (fjeder) i stedet for at følge hvert ryk i musehjulet.
  // TAU er tidskonstanten i sekunder. Står alt stille, tegnes kun 30 billeder i sekundet,
  // så figurernes små åndedrætsbevægelser ikke får browseren til at male om hele tiden.
  const TAU = 0.085;
  const IDLE_MS = 32;

  function frame(now, snap = false) {
    const t = reduced ? 0 : now / 1000;
    const dt = Math.min(0.1, Math.max(0, (now - (S.lastNow ?? now)) / 1000));
    S.lastNow = now;
    S.frameNo = (S.frameNo || 0) + 1;
    autoTick(now);
    const vh = win.innerHeight;
    let active = null;
    let moving = snap || S.dirty;
    const jobs = [];
    // 1) Læs al geometri.
    for (const rec of visible()) {
      const r = rec.el.getBoundingClientRect();
      if (r.top <= vh / 2 && r.bottom > vh / 2) active = rec;
      if (r.bottom < -40 || r.top > vh + 40) continue;
      const fr = rec.frame.getBoundingClientRect();
      const W = rec.frame.clientWidth;
      if (W !== rec.W) {
        for (const div of [...Object.values(rec.bubbles), rec.popup]) if (!div.hidden) measure(div);
        moving = true;
      }
      rec.W = W;
      rec.H = rec.frame.clientHeight;
      rec.avoid = [relRect(rec.card, fr), relRect(rec.widgets[rec.lastK], fr)].filter(Boolean);
      const target = progress(r.top, r.height, vh);
      // En scene, der lige er kommet ind i billedet, starter hvor scrollen er.
      if (snap || reduced || rec.seen !== S.frameNo - 1) rec.pShow = target;
      else {
        rec.pShow += (target - rec.pShow) * (1 - Math.exp(-dt / TAU));
        if (Math.abs(target - rec.pShow) < 0.0002) rec.pShow = target;
        else moving = true;
      }
      if (rec.seen !== S.frameNo - 1) moving = true;
      rec.seen = S.frameNo;
      rec.r = r;
      jobs.push(rec);
    }
    for (const rec of S.recs) setA(rec.dot, 'aria-current', rec === active ? 'true' : 'false');
    if (!moving && now - (S.lastRender ?? -1e9) < IDLE_MS) return;
    S.lastRender = now;
    S.dirty = false;
    // 2) Skriv.
    for (const rec of jobs) {
      sceneFx(rec, vh);
      renderScene(rec, rec.pShow, t);
    }
  }

  // Sceneskift: en scene, der kommer ind nedefra, toner frem (og zoomer/panorerer), og en
  // scene, der forlader billedet, toner ud. Kun opacity og transform, så det er billigt.
  function sceneFx(rec, vh) {
    const list = visible();
    const i = list.indexOf(rec);
    const ein = i === 0 ? 1 : clamp(1 - rec.r.top / vh);
    const eout = i === list.length - 1 ? 1 : clamp(rec.r.bottom / vh);
    const e = r2(Math.min(ein, eout));
    const mode = rec.sc.ind;
    const key = mode === 'ingen' || e >= 1 ? '' : `${e}${ein < eout ? 'i' : 'o'}`;
    if (key === rec.fxKey) return;
    rec.fxKey = key;
    const st = rec.box.style;
    if (!key) {
      st.opacity = '';
      st.transform = '';
      return;
    }
    st.opacity = String(e);
    const dir = ein < eout ? 1 : -1;
    st.transform = mode === 'zoom' ? `scale(${r2(0.9 + 0.1 * e)})` : mode === 'panorer' ? `translateX(${r2(dir * (1 - e) * 12)}%)` : '';
  }

  function targets() {
    const vh = win.innerHeight;
    const out = [0];
    for (const rec of visible()) {
      const r = rec.el.getBoundingClientRect();
      const top = r.top + win.scrollY;
      const span = Math.max(0, r.height - vh);
      rec.sc.trin.forEach((_, k) => out.push(Math.round(top + stepTarget(rec.prep, rec.sc, k) * span)));
    }
    return out.sort((a, b) => a - b);
  }

  function scrollToY(y) {
    win.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  function go(dir) {
    const y = win.scrollY;
    const all = targets();
    const next = dir > 0 ? all.find((v) => v > y + 2) : all.reverse().find((v) => v < y - 2);
    if (next !== undefined) scrollToY(next);
  }

  function jumpTo(rec) {
    const r = rec.el.getBoundingClientRect();
    const span = Math.max(0, r.height - win.innerHeight);
    scrollToY(Math.round(r.top + win.scrollY + stepTarget(rec.prep, rec.sc, 0) * span));
  }

  function onKey(e) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape') return closeDetail();
    if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ' && S.auto.state !== 'fra') {
      e.preventDefault();
      return toggleAuto();
    }
    const fwd = ['ArrowDown', 'PageDown', 'ArrowRight', ' '];
    const back = ['ArrowUp', 'PageUp', 'ArrowLeft'];
    if (fwd.includes(e.key)) {
      e.preventDefault();
      manual(() => go(1));
    } else if (back.includes(e.key)) {
      e.preventDefault();
      manual(() => go(-1));
    }
  }

  function loop(now) {
    if (!S.running) return;
    frame(now);
    win.requestAnimationFrame(loop);
  }

  build();
  win.addEventListener('keydown', onKey);
  win.addEventListener('wheel', pauseAuto, { passive: true });
  win.addEventListener('touchstart', pauseAuto, { passive: true });
  win.requestAnimationFrame(loop);
  // Tilgængelig fra konsollen (fx __explainer.go(1)) og for værktøjer, der tager skærmbilleder.
  return (win.__explainer = {
    S,
    // Udefra (værktøjer, tests, konsollen) tegnes straks uden fjeder og uden hvilemodus.
    frame: (now) => frame(now, true),
    go,
    toggleAuto,
    pauseAuto,
    stops,
    setSkin,
    setVar,
    targets,
    stop() {
      S.running = false;
      win.removeEventListener('keydown', onKey);
      win.removeEventListener('wheel', pauseAuto);
      win.removeEventListener('touchstart', pauseAuto);
    },
  });
}
