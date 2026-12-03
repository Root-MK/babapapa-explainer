// En lille YAML-læser til historiefiler. Den dækker det, historier bruger:
// mapper, lister, indlejring, citerede og uciterede tekster, tal, true/false/null,
// kommentarer, flow-lister [a, b], flow-mapper {x: 1} og blok-tekst med | og >.

export class YamlError extends Error {
  constructor(msg, line) {
    super(`Linje ${line}: ${msg}`);
    this.line = line;
  }
}

function stripComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      q = c;
    } else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) {
      return s.slice(0, i);
    }
  }
  return s;
}

export function scalar(raw, line) {
  const s = raw.trim();
  if (s === '' || s === '~' || s === 'null') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return parseFloat(s);
  if (s[0] === '[' || s[0] === '{') return flow(s, line);
  if (s[0] === '"') {
    if (!s.endsWith('"') || s.length < 2) throw new YamlError(`Tekst i anførselstegn mangler afslutning: ${s}`, line);
    return JSON.parse(s);
  }
  if (s[0] === "'") {
    if (!s.endsWith("'") || s.length < 2) throw new YamlError(`Tekst i apostroffer mangler afslutning: ${s}`, line);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  return s;
}

function flow(src, line) {
  let i = 0;
  const ws = () => {
    while (/\s/.test(src[i] || '')) i++;
  };
  function value(stop) {
    ws();
    const c = src[i];
    if (c === '[') {
      i++;
      const arr = [];
      ws();
      if (src[i] === ']') {
        i++;
        return arr;
      }
      for (;;) {
        arr.push(value(',]'));
        ws();
        if (src[i] === ',') i++;
        else if (src[i] === ']') {
          i++;
          return arr;
        } else throw new YamlError(`Mangler "]" i ${src}`, line);
      }
    }
    if (c === '{') {
      i++;
      const obj = {};
      ws();
      if (src[i] === '}') {
        i++;
        return obj;
      }
      for (;;) {
        ws();
        const k = /^[^:,{}[\]]+/.exec(src.slice(i));
        if (!k) throw new YamlError(`Ugyldig nøgle i ${src}`, line);
        i += k[0].length;
        if (src[i] !== ':') throw new YamlError(`Mangler ":" efter "${k[0].trim()}" i ${src}`, line);
        i++;
        obj[k[0].trim().replace(/^["']|["']$/g, '')] = value(',}');
        ws();
        if (src[i] === ',') i++;
        else if (src[i] === '}') {
          i++;
          return obj;
        } else throw new YamlError(`Mangler "}" i ${src}`, line);
      }
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && (src[j] !== c || (c === "'" && src[j + 1] === "'"))) j += (src[j] === '\\' && c === '"') || (src[j] === "'" && c === "'") ? 2 : 1;
      const raw = src.slice(i, j + 1);
      i = j + 1;
      return scalar(raw, line);
    }
    let j = i;
    while (j < src.length && !stop.includes(src[j])) j++;
    const raw = src.slice(i, j);
    i = j;
    return scalar(raw, line);
  }
  const v = value('');
  ws();
  if (i < src.length) throw new YamlError(`Uventet tekst efter flow-værdi: ${src.slice(i)}`, line);
  return v;
}

// Del "nøgle: værdi" ved første kolon efterfulgt af mellemrum eller linjeslut.
function splitKey(s) {
  if (s[0] === '"' || s[0] === "'") {
    const end = s.indexOf(s[0], 1);
    if (end > 0 && s[end + 1] === ':' && (end + 2 === s.length || s[end + 2] === ' ')) {
      return [s.slice(1, end), s.slice(end + 2)];
    }
    return null;
  }
  const m = /^([^\s:[\]{},#][^:]*?):(?:\s+|$)(.*)$/.exec(s);
  return m ? [m[1].trim(), m[2]] : null;
}

// Hvor mange [ og { der står åbne (uden for anførselstegn).
function openBrackets(s) {
  let d = 0;
  let q = null;
  for (const c of s) {
    if (q) {
      if (c === q) q = null;
    } else if (c === '"' || c === "'") q = c;
    else if (c === '[' || c === '{') d++;
    else if (c === ']' || c === '}') d--;
  }
  return d;
}

export function parseYaml(text) {
  const lines = [];
  text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, idx) => {
    if (/^\s*\t/.test(raw)) throw new YamlError('Brug mellemrum, ikke tabulator, til indrykning', idx + 1);
    lines.push({ raw, n: idx + 1, ind: raw.length - raw.trimStart().length, s: stripComment(raw).trimEnd() });
  });
  let pos = 0;
  const skip = () => {
    while (pos < lines.length && lines[pos].s.trim() === '') pos++;
  };

  function block(style, parentInd) {
    const body = [];
    let ind = -1;
    while (pos < lines.length) {
      const l = lines[pos];
      if (l.raw.trim() === '') {
        body.push('');
        pos++;
        continue;
      }
      if (l.ind <= parentInd) break;
      if (ind < 0) ind = l.ind;
      body.push(l.raw.slice(ind));
      pos++;
    }
    while (body.length && body[body.length - 1] === '') body.pop();
    if (style === '|') return body.join('\n');
    return body.reduce((acc, b) => (b === '' ? acc + '\n' : acc === '' || acc.endsWith('\n') ? acc + b : acc + ' ' + b), '');
  }

  function valueAfter(rest, ind, line) {
    const r = rest.trim();
    if (r === '|' || r === '>') return block(r, ind);
    // En flow-værdi ({...} eller [...]) må fortsætte over flere linjer, til den er lukket.
    if (r[0] === '{' || r[0] === '[') {
      let acc = r;
      while (openBrackets(acc) > 0 && pos < lines.length) acc += ' ' + lines[pos++].s.trim();
      return scalar(acc, line);
    }
    if (r === '') {
      skip();
      if (pos < lines.length && (lines[pos].ind > ind || (lines[pos].ind === ind && lines[pos].s.trim().startsWith('- ')))) {
        return node(lines[pos].ind);
      }
      return null;
    }
    return scalar(r, line);
  }

  function node(ind) {
    skip();
    const first = lines[pos].s.trim();
    if (first === '-' || first.startsWith('- ')) return list(ind);
    return map(ind);
  }

  function list(ind) {
    const arr = [];
    for (;;) {
      skip();
      if (pos >= lines.length) break;
      const l = lines[pos];
      const t = l.s.trim();
      if (l.ind !== ind || !(t === '-' || t.startsWith('- '))) {
        if (l.ind > ind) throw new YamlError('Uventet indrykning', l.n);
        break;
      }
      const rest = t === '-' ? '' : t.slice(2);
      const kv = rest.trim() && rest.trim()[0] !== '[' && rest.trim()[0] !== '{' ? splitKey(rest.trim()) : null;
      if (kv) {
        // "- nøgle: værdi" starter en map, hvis øvrige nøgler står under nøglen.
        const childInd = l.ind + 2 + (rest.length - rest.trimStart().length);
        lines[pos] = { ...l, ind: childInd, s: ' '.repeat(childInd) + rest.trim() };
        arr.push(map(childInd));
      } else {
        pos++;
        arr.push(valueAfter(rest, ind, l.n));
      }
    }
    return arr;
  }

  function map(ind) {
    const obj = {};
    for (;;) {
      skip();
      if (pos >= lines.length) break;
      const l = lines[pos];
      if (l.ind < ind) break;
      if (l.ind > ind) throw new YamlError('Uventet indrykning', l.n);
      const t = l.s.trim();
      if (t.startsWith('- ') || t === '-') break;
      const kv = splitKey(t);
      if (!kv) throw new YamlError(`Forventede "nøgle: værdi", fik: ${t}`, l.n);
      if (Object.prototype.hasOwnProperty.call(obj, kv[0])) throw new YamlError(`Nøglen "${kv[0]}" står to gange`, l.n);
      pos++;
      obj[kv[0]] = valueAfter(kv[1], ind, l.n);
    }
    return obj;
  }

  skip();
  if (pos >= lines.length) return null;
  const root = node(lines[pos].ind);
  skip();
  if (pos < lines.length) throw new YamlError('Uventet indhold', lines[pos].n);
  return root;
}
