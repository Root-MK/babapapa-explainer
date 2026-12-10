// En minimal DOM til tests: præcis det, motoren bruger, og intet andet.

class Style {
  constructor() {
    this.props = {};
  }
  setProperty(k, v) {
    this.props[k] = v;
  }
}

class ClassList {
  constructor(el) {
    this.el = el;
  }
  get set() {
    return new Set((this.el.getAttribute('class') || '').split(/\s+/).filter(Boolean));
  }
  contains(c) {
    return this.set.has(c);
  }
  toggle(c, on) {
    const s = this.set;
    const want = on === undefined ? !s.has(c) : on;
    if (want) s.add(c);
    else s.delete(c);
    this.el.setAttribute('class', [...s].join(' '));
  }
}

export class Node {
  constructor(tag, ns, doc) {
    this.tagName = tag.toUpperCase();
    this.ns = ns;
    this.doc = doc;
    this.attrs = {};
    this.children = [];
    this.parent = null;
    this.style = new Style();
    this.classList = new ClassList(this);
    this.listeners = {};
    this.hidden = false;
    this._text = '';
    this._html = '';
    this.rect = { top: 0, height: 0, bottom: 0 };
    this.clientWidth = 1600;
    this.clientHeight = 900;
    this.offsetWidth = 120;
    this.offsetHeight = 40;
    this.value = '';
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k === 'value') this.value = String(v);
  }
  getAttribute(k) {
    return k in this.attrs ? this.attrs[k] : null;
  }
  appendChild(c) {
    c.parent = this;
    this.children.push(c);
    return c;
  }
  set textContent(s) {
    this._text = String(s);
    this.children = [];
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set innerHTML(s) {
    this._html = String(s);
  }
  get innerHTML() {
    return this._html;
  }
  set className(s) {
    this.attrs.class = s;
  }
  get className() {
    return this.attrs.class || '';
  }
  addEventListener(type, fn) {
    (this.listeners[type] = this.listeners[type] || []).push(fn);
  }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
  }
  dispatch(type, ev = {}) {
    const e = { target: this, preventDefault() { this.prevented = true; }, ...ev };
    for (const fn of this.listeners[type] || []) fn(e);
    return e;
  }
  getBoundingClientRect() {
    return this.rect;
  }
  // Hjælpere til tests
  all(pred, out = []) {
    for (const c of this.children) {
      if (pred(c)) out.push(c);
      if (c.all) c.all(pred, out);
    }
    return out;
  }
  find(pred) {
    return this.all(pred)[0];
  }
}

class Text {
  constructor(s) {
    this.textContent = s;
  }
}

export function makeEnv({ reduced = false, storage = true, vh = 900 } = {}) {
  const doc = {
    els: {},
    createElement: (t) => new Node(t, 'html', doc),
    createElementNS: (ns, t) => new Node(t, ns, doc),
    createTextNode: (s) => new Text(s),
    getElementById: (id) => doc.els[id],
  };
  const app = new Node('div', 'html', doc);
  doc.els.app = app;
  doc.documentElement = new Node('html', 'html', doc);
  const store = {};
  const win = {
    innerHeight: vh,
    scrollY: 0,
    scrolls: [],
    frames: [],
    listeners: {},
    matchMedia: () => ({ matches: reduced }),
    localStorage: storage
      ? { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = v) }
      : {
          getItem: () => {
            throw new Error('blokeret');
          },
          setItem: () => {
            throw new Error('blokeret');
          },
        },
    scrollTo(a, b) {
      this.scrolls.push(typeof a === 'object' ? a : { top: b });
    },
    requestAnimationFrame(fn) {
      this.frames.push(fn);
    },
    addEventListener(type, fn) {
      (this.listeners[type] = this.listeners[type] || []).push(fn);
    },
    removeEventListener(type, fn) {
      this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
    },
    key(key, target = { tagName: 'BODY' }) {
      const e = { key, target, prevented: false, preventDefault() { this.prevented = true; } };
      for (const fn of this.listeners.keydown || []) fn(e);
      return e;
    },
  };
  return { doc, win, app, store };
}
