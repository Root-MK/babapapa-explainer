// Figurkataloget: alle figurer og elementer i biblioteket, i alle skind,
// med vælgere for positur og udtryk. Bruges til at se og afprøve biblioteket.

import { h, toDom, hel } from './vnode.js';
import { skinDefs, skinVars } from './skin.js';
import { buildActor, applyActor } from './actor.js';
import { bounds } from './figure.js';
import { ELEMENTS } from './elements.js';
import { EXPRESSIONS } from './face.js';
import { COMMON } from './story.js';
import { ui, skinTitle } from './i18n.js';

// Eksempelparametre, så elementerne ser fornuftige ud i et lille kort.
export const DEMO = {
  afgroede: { p: { bredde: 360, antal: 10, hoejde: 70, ukrudtliste: [2, 6], ring: 1, sproejtet: 0.5, praecis: true }, box: [-200, -100, 400, 120] },
  tekst: { p: { tekst: 'Hej marken', str: 48 }, box: [-200, -60, 400, 100] },
  boks: { p: { titel: 'Jordprøve 7', linjer: ['pH 6,4', 'Ler 14 %'], w: 300, h: 190 }, box: [-170, -110, 340, 220] },
  pil: { p: { fra: [-150, 40], til: [150, 0], bue: 60 }, box: [-180, -100, 360, 200] },
  sti: { p: { punkter: [[-150, 40], [-50, -40], [50, 40], [150, -40]] }, box: [-180, -80, 360, 160] },
  taeller: { p: { vaerdi: 1234, enhed: 'liter', etiket: 'Sprøjtemiddel' }, box: [-220, -80, 440, 140] },
  cirkel: { p: { data: [{ etiket: 'Sol', vaerdi: 45 }, { etiket: 'Vind', vaerdi: 35 }, { etiket: 'Andet', vaerdi: 20 }], r: 130, hul: 0.45, str: 18 }, box: [-150, -150, 300, 300] },
  tidslinje: { p: { begivenheder: [{ aar: 1947, tekst: 'Transistor' }, { aar: 1971, tekst: 'Chip' }, { aar: 2007, tekst: 'Smartphone' }], w: 360, markoer: 1990, str: 18 }, box: [-210, -150, 420, 280] },
  sammenlign: { p: { titler: ['Før', 'Efter'], venstre: ['100 kg', 'Hele marken'], hoejre: ['35 kg', 'Kun ukrudt'], fremhaev: [0], w: 380, h: 200, str: 20 }, box: [-200, -110, 400, 220] },
  zone: { p: { w: 340, h: 200, titel: 'VNet', str: 20 }, box: [-180, -125, 360, 240] },
  kode: { p: { titel: 'Dockerfile', linjer: ['FROM node:22', '# kopier koden', 'COPY . /app', 'CMD ["npm", "start"]'], fremhaev: [2], w: 340, str: 18 }, box: [-180, -105, 360, 210] },
  tabel: { p: { kolonner: ['Stof', 'Mængde'], raekker: [['N', 120], ['P', 20], ['K', 80]], fremhaev: [0], w: 320, str: 20 }, box: [-170, -90, 340, 180] },
  soejler: { p: { data: [{ etiket: 'Før', vaerdi: 100, farve: 'data2' }, { etiket: 'Efter', vaerdi: 35, farve: 'data5' }], w: 320, h: 200, enhed: '%' }, box: [-200, -260, 400, 320] },
  kurve: { p: { serier: [{ navn: 'Mark A', vaerdier: [80, 70, 40, 30] }, { navn: 'Mark B', vaerdier: [60, 65, 55, 50], farve: 'data2' }], etiketter: ['2022', '2023', '2024', '2025'], w: 320, h: 180, xakse: 'år', markoer: 1.5 }, box: [-60, -250, 420, 360] },
  molekyle: { p: { formel: 'NH3' }, box: [-110, -90, 220, 200] },
  reaktion: { p: { fra: [['CH4', 1], ['O2', 2]], til: [['CO2', 1], ['H2O', 2]], t: 1, r: 11, afstand: 320, piltekst: 'ild' }, box: [-260, -110, 520, 220] },
  kredsloeb: { p: { r: 120, str: 22 }, box: [-200, -190, 400, 380] },
  regn: { p: { w: 300, h: 160, taethed: 24 }, box: [-170, -10, 340, 200] },
  straale: { p: { laengde: 200, bredde: 160 }, box: [-120, -20, 240, 250] },
  signal: { p: { str: 120 }, box: [-150, -20, 300, 160] },
  spray: { p: { dyser: 6, maske: '110011' }, box: [-150, -30, 300, 150] },
  ring: { p: { etiket: 'Ukrudt' }, box: [-120, -80, 240, 200] },
  prikker: { p: { gitter: [4, 2, 320, 140] }, box: [-20, -60, 360, 220] },
  zonekort: { p: { w: 360, h: 180, legende: false }, box: [-20, -20, 400, 220] },
  sproejtekort: { p: { w: 360, h: 180, koer: 0.45, info: false }, box: [-90, -20, 470, 220] },
  flow: { p: { punkter: [[-150, 30], [-50, 30], [-50, -40], [150, -40]], antal: 8, r: 7, tyk: 12 }, box: [-180, -80, 360, 140] },
  boelge: { p: { fra: [-150, 0], til: [150, 0], amplitude: 30, boelgelaengde: 80 }, box: [-170, -60, 340, 120] },
  maaler: { p: { r: 90, vaerdi: 70, enhed: 'km/t', str: 24 }, box: [-120, -110, 240, 180] },
  port: { p: { type: 'XOR', a: 1, b: 0 }, box: [-110, -60, 220, 120] },
  gloed: { p: { r: 70 }, box: [-80, -80, 160, 160] },
  kontakt: { p: { taendt: 0 }, box: [-70, -50, 140, 80] },
  krystal: { p: { kol: 4, raek: 3, r: 16 }, box: [-110, -80, 220, 160] },
  roedder: { p: { dybde: 170, bredde: 220, knolde: 5 }, box: [-140, -20, 280, 240] },
  skala: { p: { w: 340, h: 30, vaerdi: 6.2, trin: 2, titel: 'pH', str: 20, etiketter: [[2, 'surt'], [12, 'basisk']] }, box: [-190, -110, 380, 200] },
};

export function mountCatalog(env, data) {
  const { doc, win } = env;
  const app = doc.getElementById('app');
  const T = ui(data.lang);
  const S = { skin: data.skins.papirklip ? 'papirklip' : Object.keys(data.skins)[0], cards: [], running: true };

  function figureCard(fig, skin, idx) {
    const pre = `c${idx}-`;
    const rig = data.rigs[fig.rig];
    const poses = rig ? Object.keys(rig.positurer) : [];
    const actor = { id: 'a', figur: fig.navn, base: { ...COMMON, x: 0, y: 0, positur: poses.includes('hvile') ? 'hvile' : poses[0], udtryk: 'glad' } };
    const inst = buildActor(actor, data, skin, pre);
    const [x0, y0, x1, y1] = bounds(fig);
    const pad = 16;
    const refs = {};
    const svg = toDom(h('svg', { viewBox: `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`, role: 'img', 'aria-label': fig.navn }, skinDefs(skin), inst.node), doc, refs);
    const card = { inst, refs, state: { ...actor.base } };
    const controls = [];
    if (poses.length) {
      controls.push(hel(doc, 'label', { text: T.pose }));
      controls.push(hel(doc, 'select', { id: `${pre}pose`, onchange: (e) => (card.state.positur = e.target.value) }, poses.map((p) => hel(doc, 'option', { value: p, text: p, selected: p === card.state.positur }))));
    }
    if (refs[`${inst.pre}face:glad`]) {
      controls.push(hel(doc, 'label', { text: T.expression }));
      controls.push(hel(doc, 'select', { id: `${pre}ex`, onchange: (e) => (card.state.udtryk = e.target.value) }, EXPRESSIONS.map((x) => hel(doc, 'option', { value: x, text: x }))));
    }
    card.el = hel(doc, 'article', { class: 'kort-fig', id: `fig-${fig.navn}` }, [
      hel(doc, 'div', { class: 'scene-lille' }, [svg]),
      hel(doc, 'h3', { text: fig.navn }),
      hel(doc, 'p', { class: 'meta', text: `${fig.kategori} · rig: ${fig.rig}` }),
      hel(doc, 'p', { text: (data.lang === 'en' && fig.description_en) || fig.beskrivelse }),
      hel(doc, 'div', { class: 'vaelg' }, controls),
    ]);
    return card;
  }

  function elementCard(name, skin, idx) {
    const pre = `e${idx}-`;
    const def = ELEMENTS[name];
    const demo = DEMO[name];
    const actor = { id: 'a', element: name, base: { ...COMMON, ...def.params, ...demo.p, x: 0, y: 0 } };
    const inst = buildActor(actor, data, skin, pre);
    const refs = {};
    const svg = toDom(h('svg', { viewBox: demo.box.join(' '), role: 'img', 'aria-label': name }, skinDefs(skin), inst.node), doc, refs);
    const card = { inst, refs, state: { ...actor.base } };
    card.el = hel(doc, 'article', { class: 'kort-fig', id: `el-${name}` }, [
      hel(doc, 'div', { class: 'scene-lille' }, [svg]),
      hel(doc, 'h3', { text: name }),
      hel(doc, 'p', { class: 'meta', text: `element · ${T.params}: ${Object.keys(def.params).join(', ')}` }),
      hel(doc, 'p', { text: def.beskrivelse }),
    ]);
    return card;
  }

  function build() {
    const skin = data.skins[S.skin];
    const vars = skinVars(skin);
    for (const k in vars) app.style.setProperty(k, vars[k]);
    app.className = `app katalog skin-${skin.navn}`;
    app.textContent = '';
    S.skinObj = skin;
    const figs = Object.values(data.figures).sort((a, b) => (a.kategori + a.navn).localeCompare(b.kategori + b.navn));
    S.cards = figs.map((f, i) => figureCard(f, skin, i));
    const els = Object.keys(DEMO).map((n, i) => elementCard(n, skin, i));
    S.cards.push(...els);
    const skinButtons = Object.values(data.skins).map((s) => hel(doc, 'button', { type: 'button', 'aria-pressed': s.navn === S.skin ? 'true' : 'false', text: skinTitle(T, s), onclick: () => setSkin(s.navn) }));
    const cats = [...new Set(figs.map((f) => f.kategori))];
    app.appendChild(
      hel(doc, 'header', { class: 'wrap' }, [
        hel(doc, 'span', { class: 'eyebrow', text: T.library }),
        hel(doc, 'h1', { text: T.catalog }),
        hel(doc, 'p', { class: 'under', text: T.catalogUnder(figs.length, els.length) }),
        hel(doc, 'div', { class: 'skind', role: 'group', 'aria-label': T.style }, skinButtons),
      ])
    );
    for (const c of cats) {
      app.appendChild(hel(doc, 'section', { class: 'wrap' }, [hel(doc, 'h2', { text: c }), hel(doc, 'div', { class: 'gitter' }, S.cards.filter((k) => k.inst.fig && k.inst.fig.kategori === c).map((k) => k.el))]));
    }
    app.appendChild(hel(doc, 'section', { class: 'wrap' }, [hel(doc, 'h2', { text: T.elements }), hel(doc, 'div', { class: 'gitter' }, els.map((k) => k.el))]));
    app.appendChild(
      hel(doc, 'section', { class: 'wrap' }, [
        hel(doc, 'h2', { text: T.bubbles }),
        hel(doc, 'div', { class: 'boble-demo' }, [
          hel(doc, 'div', { class: 'bubble', id: 'boble-kort', text: T.hello }),
          hel(doc, 'div', { class: 'bubble', id: 'boble-lang', text: T.longBubble }),
        ]),
      ])
    );
  }

  function setSkin(name) {
    S.skin = name;
    build();
  }

  function frame(now) {
    const t = now / 1000;
    const ctx = { vars: {}, skin: S.skinObj, overrides: {} };
    S.cards.forEach((c, i) => applyActor(c.inst, c.refs, c.state, t, ctx, i));
  }

  function loop(now) {
    if (!S.running) return;
    frame(now);
    win.requestAnimationFrame(loop);
  }

  build();
  win.requestAnimationFrame(loop);
  return {
    S,
    frame,
    setSkin,
    stop() {
      S.running = false;
    },
  };
}

// Figurark: hver valgt figur i alle positurer og (med ansigt) alle udtryk, i hvert skind,
// som et stillbillede. Siden fotograferes af "npm run figurark", så man kan se en ny figur
// eller positur med ét billede i stedet for at klikke sig gennem kataloget.
export const ARK_T = 0.4; // tidspunkt for stillbilledet (øjnene er åbne, gang midt i et skridt)

export function mountFigurark(env, data) {
  const { doc, win } = env;
  const app = doc.getElementById('app');
  app.className = 'app figurark';
  const cells = [];
  const cell = (fig, skin, state, label) => {
    const pre = `f${cells.length}-`;
    const actor = { id: 'a', figur: fig.navn, base: { ...COMMON, x: 0, y: 0, ...state } };
    const inst = buildActor(actor, data, skin, pre);
    const [x0, y0, x1, y1] = bounds(fig);
    const pad = 20;
    const refs = {};
    const svg = toDom(h('svg', { viewBox: `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`, role: 'img', 'aria-label': `${fig.navn}: ${label}` }, skinDefs(skin), inst.node), doc, refs);
    cells.push({ inst, refs, state: actor.base, skin });
    return hel(doc, 'figure', { class: 'celle', style: `background:${skin.side.bg};color:${skin.side.fg}` }, [svg, hel(doc, 'figcaption', { text: label })]);
  };
  for (const navn of data.ark.figurer) {
    const fig = data.figures[navn];
    const rig = data.rigs[fig.rig];
    const poses = rig ? Object.keys(rig.positurer) : [];
    const rest = poses.includes('stille') ? 'stille' : poses[0];
    const kids = [hel(doc, 'h2', { text: `${fig.navn} · ${fig.kategori} · rig: ${fig.rig}` })];
    for (const skin of Object.values(data.skins)) {
      kids.push(hel(doc, 'h3', { text: skin.titel }));
      const row = poses.length ? poses.map((p) => cell(fig, skin, { positur: p, udtryk: 'glad' }, p)) : [cell(fig, skin, { udtryk: 'glad' }, ui(data.lang).still)];
      kids.push(hel(doc, 'div', { class: 'raekke' }, row));
      const probe = cells[cells.length - 1];
      if (probe.refs[`${probe.inst.pre}face:glad`]) kids.push(hel(doc, 'div', { class: 'raekke' }, EXPRESSIONS.map((x) => cell(fig, skin, { positur: rest, udtryk: x }, x))));
    }
    app.appendChild(hel(doc, 'section', { class: 'ark', id: `ark-${navn}` }, kids));
  }
  cells.forEach((c) => applyActor(c.inst, c.refs, c.state, ARK_T, { vars: {}, skin: c.skin, overrides: {} }));
  win.__figurark = { klar: true, celler: cells.length };
  return { cells };
}

export const FIGURARK_CSS = `
.figurark{padding:12px;background:#ece6dc}
.figurark .ark{display:flex;flex-direction:column;gap:8px}
.figurark h2{margin:0;font:700 22px var(--display, system-ui)}
.figurark h3{margin:6px 0 0;font:600 15px system-ui;color:#555}
.figurark .raekke{display:flex;flex-wrap:wrap;gap:8px}
.figurark .celle{margin:0;width:150px;border-radius:10px;padding:6px;display:flex;flex-direction:column;align-items:center;gap:2px}
.figurark .celle svg{width:138px;height:150px}
.figurark figcaption{font:600 12px system-ui}
`;

export const CATALOG_CSS = `
.katalog .gitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:1rem}
.katalog h2{font-size:1.4rem;margin:0;text-transform:capitalize}
.kort-fig{background:var(--kort);color:var(--kortTekst);border-radius:16px;padding:.9rem;display:flex;flex-direction:column;gap:.35rem;min-width:0;box-shadow:var(--skygge)}
.kort-fig h3{margin:0;font-family:var(--display);font-size:1.15rem}
.kort-fig .meta{font-size:.8rem;color:var(--daempet)}
.kort-fig p{font-size:.92rem}
.scene-lille{background:var(--bg);border-radius:12px;padding:8px;height:170px;display:flex;align-items:center;justify-content:center}
.scene-lille svg{max-width:100%;max-height:100%;width:100%;height:100%}
.vaelg{display:grid;grid-template-columns:auto 1fr;gap:.3rem .6rem;align-items:center;font-size:.85rem}
.vaelg select{font:inherit;min-width:0}
.boble-demo{position:relative;display:flex;gap:2rem;align-items:flex-start;flex-wrap:wrap;padding-block:1rem 2rem}
.boble-demo .bubble{position:relative;max-width:22em}
`;
