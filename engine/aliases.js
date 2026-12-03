// Engelske navne i historier. En historie må skrives med engelske nøgler og navne
// (title, scenes, steps, figure: farmer, pose: wave ...). toDanish oversætter dem til motorens
// danske navne, før historien tjekkes. Danske navne virker altid, også blandet med engelske.
// Tabellerne er engelsk → dansk. EN (dansk → engelsk) bruges til engelske fejl og forslag.

import { isObj, setNames, getLang } from './util.js';

// Nøgler: øverst, i scener, trin, figurer, elementer, widgets og kamera. Samme danske nøgle kan
// have flere engelske navne; det første er det, fejlbeskederne viser.
export const KEYS = {
  // øverst
  title: 'titel',
  subtitle: 'undertitel',
  outro: 'afslutning',
  sources: 'kilder',
  variables: 'variabler',
  compute: 'beregn',
  scenes: 'scener',
  theme: 'tema',
  audience: 'maalgruppe',
  language: 'sprog',
  // scene
  background: 'baggrund',
  length: 'laengde',
  camera: 'kamera',
  figures: 'figurer',
  steps: 'trin',
  only: 'kun',
  caption: 'tekstplads',
  // trin
  text: 'tekst',
  transition: 'overgang',
  weight: 'vaegt',
  easing: 'blid',
  // figurer og elementer (fælles)
  figure: 'figur',
  detail: 'detalje',
  attach: 'i',
  repeat: 'gentag',
  scale: 'skala',
  rotate: 'rot',
  float: 'svaev',
  along: 'langs',
  at: 'ved',
  effect: 'effekt',
  pose: 'positur',
  expression: 'udtryk',
  says: 'siger',
  say: 'siger',
  enter: 'ind',
  exit: 'ud',
  delay: 'forsinkelse',
  colors: 'farver',
  // elementernes parametre
  distance: 'afstand',
  anchor: 'anker',
  count: 'antal',
  events: 'begivenheder',
  wavelength: 'boelgelaengde',
  letters: 'bogstaver',
  boom: 'bom',
  width: 'bredde',
  bend: 'bue',
  decimals: 'decimaler',
  depth: 'dybde',
  nozzles: 'dyser',
  unit: 'enhed',
  label: 'etiket',
  labels: 'etiketter',
  speed: 'fart',
  color: 'farve',
  shape: 'form',
  formula: 'formel',
  from: 'fra',
  highlight: 'fremhaev',
  seed: 'froe',
  grid: 'gitter',
  branches: 'grene',
  height: 'hoejde',
  right: 'hoejre',
  head: 'hoved',
  hole: 'hul',
  border: 'kant',
  nodules: 'knolde',
  progress: 'koer',
  cols: 'kol',
  columns: 'kolonner',
  charge: 'ladning',
  layer: 'lag',
  legend: 'legende',
  lines: 'linjer',
  marker: 'markoer',
  mask: 'maske',
  nodes: 'noder',
  number: 'nummer',
  dissolve: 'oploes',
  arrow_label: 'piltekst',
  precise: 'praecis',
  pulse: 'puls',
  points: 'punkter',
  rows: 'raekker',
  direction: 'retning',
  route: 'rute',
  section: 'sektion',
  series: 'serier',
  spread: 'spred',
  sprayed: 'sproejtet',
  stacked: 'stablet',
  dashed: 'stiplet',
  fill: 'fyld',
  size: 'str',
  control: 'styring',
  strength: 'styrke',
  on: 'taendt',
  threshold: 'taerskel',
  density: 'taethed',
  text_color: 'tekstfarve',
  to: 'til',
  titles: 'titler',
  thickness: 'tyk',
  weeds: 'ukrudt',
  weed_list: 'ukrudtliste',
  value: 'vaerdi',
  values: 'vaerdier',
  left: 'venstre',
  show: 'vis',
  xaxis: 'xakse',
  yaxis: 'yakse',
  // widgets
  step: 'trin',
  question: 'spoergsmaal',
  answers: 'svar',
  correct: 'rigtigt',
  explanation: 'forklaring',
  reaction: 'reaktion',
  choices: 'valg',
  // baggrundenes parametre
  barn: 'lade',
  sun: 'sol',
  field: 'mark',
  groundwater: 'grundvand',
  window: 'vindue',
  table: 'bord',
  board: 'tavle',
  shelves: 'hylder',
  sea: 'hav',
};

// Nøgler, der betyder noget andet i et bestemt objekt.
const IN = {
  gentag: { count: 'antal', cols: 'kol', rows: 'raek', stagger: 'forskyd' },
  i: { figure: 'figur', joint: 'led', anchor: 'anker' },
  reaktion: { figure: 'figur', correct: 'rigtig', right: 'rigtig', wrong: 'forkert' },
  krystal: { rows: 'raek' },
  serie: { name: 'navn' },
  begivenhed: { year: 'aar' },
};

// Værdier, efter den (danske) nøgle de står under.
const EXPRESSIONS_EN = { happy: 'glad', neutral: 'neutral', excited: 'begejstret', angry: 'sur', grumpy: 'sur', meh: 'ligeglad', indifferent: 'ligeglad', surprised: 'overrasket', worried: 'bekymret', thoughtful: 'taenksom' };
const ENTRANCES_EN = { left: 'venstre', right: 'hoejre', up: 'op', down: 'ned', scale: 'skala', pop: 'skala', fade: 'fade', zoom: 'zoom', pan: 'panorer', none: 'ingen' };
const EFFECTS_EN = { none: 'ingen', bounce: 'hop', shake: 'ryst', pulse: 'pulser', spin: 'drej', tilt: 'vip', blink: 'blink' };
export const VALUES = {
  element: {
    crop: 'afgroede', text: 'tekst', box: 'boks', arrow: 'pil', path: 'sti', counter: 'taeller', bars: 'soejler', curve: 'kurve', molecule: 'molekyle', reaction: 'reaktion', cycle: 'kredsloeb', rain: 'regn', beam: 'straale', signal: 'signal', spray: 'spray', ring: 'ring', dots: 'prikker', zonemap: 'zonekort', spraymap: 'sproejtekort', roots: 'roedder', scale: 'skala', crystal: 'krystal', flow: 'flow', wave: 'boelge', gauge: 'maaler', meter: 'maaler', gate: 'port', glow: 'gloed', switch: 'kontakt', pie: 'cirkel', circle: 'cirkel', timeline: 'tidslinje', compare: 'sammenlign', table: 'tabel', zone: 'zone', area: 'zone', boundary: 'zone', code: 'kode', terminal_text: 'kode',
  },
  figur: {
    sql_database: 'database', document_db: 'nosql', blob_storage: 'lager', storage: 'lager', queue: 'koe', message_queue: 'koe', event_bus: 'eventbus', topic: 'eventbus', data_warehouse: 'datavarehus', file: 'fil', document: 'fil', message: 'besked', envelope: 'besked', search: 'soeg', search_index: 'soeg', cluster: 'klynge', kubernetes: 'klynge', function: 'funktion', serverless: 'funktion', web_app: 'webapp', microservice: 'mikrotjeneste', service: 'mikrotjeneste', gear: 'tandhjul', front_door: 'frontdoor', load_balancer: 'loadbalancer', network_switch: 'netswitch', internet: 'internetsky', key_vault: 'noegleboks', vault: 'noegleboks', key: 'noegle', lock: 'laas', padlock: 'laas', identity: 'identitet', certificate: 'certifikat', git_repo: 'git', repo: 'git', monitoring: 'dashboard', clock: 'ur', feature_flag: 'featureflag', package: 'pakke', artifact: 'pakke', book: 'bog', docs: 'bog', payment_card: 'betalingskort', credit_card: 'betalingskort', shopping_cart: 'indkoebskurv', cart: 'indkoebskurv', elder: 'aeldre', child: 'barn', battery: 'batteri', bee: 'bi', biogas_plant: 'biogasanlaeg', leaf: 'blad', chip: 'chip', jerrycan: 'dieseldunk', drone: 'drone', drone_top: 'drone_oppefra', vet: 'dyrlaege', sheep: 'faar', flame: 'flamme', gas_engine: 'gasmotor', pig: 'gris', slurry_tank: 'gylletank', slurry_tanker: 'gyllevogn', heart: 'hjerte', hen: 'hoene', wheat: 'hvede', engineer: 'ingenioer', soil_bacterium: 'jordbakterie', soil_drill: 'jordbor', lime_spreader: 'kalkspreder', calf: 'kalv', chamomile: 'kamille', clover: 'kloever', chloroplast: 'kloroplast', cow: 'ko', flask: 'kolbe', lab_tech: 'laborant', lab: 'laboratorium', farm_barn: 'lade', teacher: 'laerer', farmer: 'landmand', farmer2: 'landmand2', laptop: 'laptop', maize: 'majs', corn: 'majs', combine: 'mejetaersker', bulb: 'paere', person: 'person', person2: 'person2', sample_bag: 'proevepose', advisor: 'raadgiver', earthworm: 'regnorm', rain_cloud: 'regnsky', beet: 'roe', satellite: 'satellit', server: 'server', silo: 'silo', monitor: 'skaerm', cloud: 'sky', sun: 'sol', sprayer: 'sproejte', spray_cart: 'sproejtevogn', cowshed: 'stald', tablet: 'tablet', phone: 'telefon', tree: 'trae', tractor: 'traktor', transistor: 'transistor', weed: 'ukrudt', teen: 'ung',
  },
  positur: {
    still: 'stille', rest: 'hvile', walk: 'gaa', run: 'loeb', graze: 'graes', look: 'kig', fly: 'flyv', scan: 'scan', orbit: 'kredse', flap: 'flaks', peck: 'pik', drive: 'koer', work: 'arbejd', folded: 'foldet', shake: 'ryst', start: 'start', wave: 'vink', point: 'peg', think: 'taenk', cheer: 'juble', carry: 'baer', hold: 'hold', look_up: 'kig_op', drill: 'bor', pull: 'traek', sit: 'sid', shrug: 'skuldertraek', count: 'tael', explain: 'forklar', celebrate: 'jubel', crawl: 'kryb', wind: 'vind', storm: 'storm', flutter: 'blafre', wilt: 'visne',
  },
  udtryk: EXPRESSIONS_EN,
  rigtig: EXPRESSIONS_EN,
  forkert: EXPRESSIONS_EN,
  maalgruppe: { kids: 'boern', children: 'boern', teens: 'unge', adults: 'voksne', experts: 'fagfolk' },
  tekstplads: { bottom: 'bund', top: 'top', left: 'venstre', right: 'hoejre', auto: 'auto' },
  ind: ENTRANCES_EN,
  ud: ENTRANCES_EN,
  effekt: EFFECTS_EN,
  blid: { inout: 'inud', in: 'ind', out: 'ud', linear: 'lineaer', spring: 'spring' },
  rute: { straight: 'lige', elbow: 'vinkel', horizontal: 'vandret', arc: 'bue' },
  type: {
    slider: 'skyder', quiz: 'quiz', branch: 'spor',
    field: 'mark', map: 'kort', soil: 'jordprofil', flat: 'flad', space: 'rum', cowshed: 'stald', city: 'by', indoor: 'inde', circuitboard: 'printplade', coast: 'kyst',
    ...EFFECTS_EN,
    AND: 'OG', OR: 'ELLER', NOT: 'IKKE', NAND: 'NAND', NOR: 'NOR', XOR: 'XOR',
  },
};

// Ankre i henvisninger ("bat.left"): engelsk → dansk.
export const ANCHORS = { bottom: 'bund', globe: 'globus', antenna: 'antenne', out1: 'ud1', out2: 'ud2', out3: 'ud3', mouth: 'mund', hand: 'haand', left: 'venstre', right: 'hoejre', back: 'bag', base: 'sokkel', light: 'lys', screen: 'skaerm', disc: 'skive', chimney: 'skorsten', slit: 'spalte', exhaust: 'udstoedning', heat: 'varme', surface: 'overflade', opening: 'aabning', nozzle: 'dyse', camera: 'kamera' };

const REF_KEYS = new Set(['fra', 'til', 'ved', 'punkter']);
const tr = (map, k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : k);

// "bat.left" → "bat.venstre". Andre tekster røres ikke.
function refValue(v) {
  if (typeof v === 'string') {
    const m = /^([A-Za-z_][\w]*)\.([A-Za-z_]\w*)$/.exec(v);
    return m ? `${m[1]}.${tr(ANCHORS, m[2])}` : v;
  }
  if (Array.isArray(v)) return v.map(refValue);
  if (isObj(v)) {
    const o = {};
    for (const k in v) o[tr(KEYS, k)] = k === 'at' || k === 'ved' ? refValue(v[k]) : v[k];
    return o;
  }
  return v;
}

// Oversætter nøgler (og kendte værdier) i et objekt. extra er nøgler med særlig betydning her.
function props(o, extra = {}) {
  if (!isObj(o)) return o;
  const out = {};
  for (const k in o) {
    const dk = Object.prototype.hasOwnProperty.call(extra, k) ? extra[k] : tr(KEYS, k);
    out[dk] = value(dk, o[k]);
  }
  return out;
}

// En værdi under den danske nøgle dk.
export function value(dk, v) {
  if (dk === 'farver' || dk === 'variabler' || dk === 'beregn') return v; // frie navne
  if (VALUES[dk] && typeof v === 'string') return tr(VALUES[dk], v);
  if (dk === 'effekt' && isObj(v)) return props(v);
  if (REF_KEYS.has(dk)) return refValue(v);
  if (dk === 'gentag') return props(v, IN.gentag);
  if (dk === 'i') return props(v, IN.i);
  if (dk === 'reaktion') return props(v, IN.reaktion);
  if (dk === 'serier') return Array.isArray(v) ? v.map((s) => props(s, IN.serie)) : v;
  if (dk === 'begivenheder') return Array.isArray(v) ? v.map((s) => props(s, IN.begivenhed)) : v;
  if (Array.isArray(v)) return v.map((x) => (isObj(x) ? props(x) : x));
  if (isObj(v)) return props(v);
  return v;
}

function scene(sc) {
  if (!isObj(sc)) return sc;
  const out = {};
  for (const k in sc) {
    const dk = tr(KEYS, k);
    const v = sc[k];
    if (dk === 'baggrund') out.baggrund = typeof v === 'string' ? tr(VALUES.type, v) : props(v);
    else if (dk === 'figurer') out.figurer = Array.isArray(v) ? v.map(actor) : v;
    else if (dk === 'trin') out.trin = v;
    else out[dk] = value(dk, v);
  }
  // Trin oversættes til sidst, så figurernes id'er (som aldrig oversættes) kendes.
  if (Array.isArray(out.trin)) {
    const ids = new Set((Array.isArray(out.figurer) ? out.figurer : []).filter(isObj).map((a) => a.id));
    const els = {};
    for (const a of Array.isArray(out.figurer) ? out.figurer : []) if (isObj(a)) els[a.id] = a.element;
    out.trin = out.trin.map((st) => step(st, ids, els));
  }
  return out;
}

function actor(a) {
  if (!isObj(a)) return a;
  const el = tr(VALUES.element, String(tr(a, 'element')));
  return props(a, IN[el] || {});
}

function step(st, ids, els) {
  if (!isObj(st)) return st;
  const out = {};
  for (const k in st) {
    const v = st[k];
    if (ids.has(k) || k.endsWith('*')) {
      out[k] = props(v, IN[els[k]] || {});
      continue;
    }
    const dk = tr(KEYS, k);
    if (dk === 'widget') out.widget = props(v);
    else out[dk] = value(dk, v);
  }
  return out;
}

// Hele historien. Danske navne går uændret igennem.
export function toDanish(raw) {
  if (!isObj(raw)) return raw;
  const out = {};
  for (const k in raw) {
    const dk = tr(KEYS, k);
    out[dk] = dk === 'scener' && Array.isArray(raw[k]) ? raw[k].map(scene) : value(dk, raw[k]);
  }
  return out;
}

// Dansk → engelsk til beskeder og forslag (det første engelske navn i tabellerne).
export const EN = (() => {
  const m = {};
  const add = (en, da) => {
    if (!(da in m)) m[da] = en;
  };
  for (const [en, da] of Object.entries(KEYS)) add(en, da);
  for (const map of Object.values(VALUES)) for (const [en, da] of Object.entries(map)) add(en, da);
  for (const map of Object.values(IN)) for (const [en, da] of Object.entries(map)) add(en, da);
  return m;
})();

setNames(EN);

// Navnet, som brugeren skal se: engelsk, når beskederne er på engelsk, ellers uændret.
export const N = (da) => (getLang() === 'en' && typeof da === 'string' && EN[da] ? EN[da] : da);

// Gætter sproget ud fra nøglerne øverst, når det ikke er sat.
export function guessLang(raw) {
  if (!isObj(raw)) return 'da';
  const l = raw.sprog || raw.language;
  if (l === 'en' || l === 'da') return l;
  return 'scenes' in raw || 'title' in raw ? 'en' : 'da';
}
