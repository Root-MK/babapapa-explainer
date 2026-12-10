// Animeret GIF uden afhængigheder: farvereduktion med median cut (palette pr. frame), frame-
// differencer (kun det, der har ændret sig, kodes; resten er gennemsigtigt) og LZW-kodning.
// readGif pakker en GIF ud igen; den bruges i tests og til at tælle frames.

// ---------- farver ----------

// Op til n farver for RGBA-pixels. skip springer pixels over, der ikke skal med (fx uændrede).
export function quantize(data, n = 255, skip = null) {
  const seen = new Map();
  const all = [];
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    if (skip && skip[p]) continue;
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    if (seen.size <= n && !seen.has(key)) seen.set(key, [data[i], data[i + 1], data[i + 2]]);
    all.push([data[i], data[i + 1], data[i + 2]]);
  }
  // Få farver (flade tegninger): brug dem præcist.
  if (seen.size <= n) return [...seen.values()];
  // Median cut på højst ca. 20.000 pixels: del den kasse, der spænder mest (vægtet med antal),
  // ved medianen langs den bredeste kanal.
  const step = Math.ceil(all.length / 20000);
  const box = (cols) => {
    let s = 0;
    let ch = 0;
    for (let c = 0; c < 3; c++) {
      let lo = 255;
      let hi = 0;
      for (const p of cols) {
        if (p[c] < lo) lo = p[c];
        if (p[c] > hi) hi = p[c];
      }
      if (hi - lo > s) {
        s = hi - lo;
        ch = c;
      }
    }
    return { cols, ch, score: cols.length > 1 ? s * Math.sqrt(cols.length) : 0 };
  };
  const boxes = [box(all.filter((_, i) => i % step === 0))];
  while (boxes.length < n) {
    let bi = 0;
    boxes.forEach((b, i) => {
      if (b.score > boxes[bi].score) bi = i;
    });
    const b = boxes[bi];
    if (!b.score) break;
    b.cols.sort((x, y) => x[b.ch] - y[b.ch]);
    const mid = b.cols.length >> 1;
    boxes.splice(bi, 1, box(b.cols.slice(0, mid)), box(b.cols.slice(mid)));
  }
  return boxes.map(({ cols }) => {
    const s = [0, 0, 0];
    for (const p of cols) for (let c = 0; c < 3; c++) s[c] += p[c];
    return s.map((v) => Math.round(v / cols.length));
  });
}

// Nærmeste farve i paletten (med en cache pr. farve).
export function mapper(palette) {
  const cache = new Map();
  return (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    let idx = cache.get(key);
    if (idx === undefined) {
      let best = Infinity;
      idx = 0;
      palette.forEach((p, i) => {
        const d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
        if (d < best) {
          best = d;
          idx = i;
        }
      });
      cache.set(key, idx);
    }
    return idx;
  };
}

// ---------- LZW ----------

export function lzwEncode(indices, minCode) {
  const clear = 1 << minCode;
  const eoi = clear + 1;
  const bytes = [];
  let acc = 0;
  let nbits = 0;
  let size = minCode + 1;
  let next = eoi + 1;
  let dict = new Map();
  const write = (code) => {
    acc |= code << nbits;
    nbits += size;
    while (nbits >= 8) {
      bytes.push(acc & 255);
      acc >>>= 8;
      nbits -= 8;
    }
  };
  write(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = prefix * 256 + k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
      continue;
    }
    write(prefix);
    if (next < 4095) {
      dict.set(key, next++);
      if (next > 1 << size) size++; // next når højst 4095, så size bliver højst 12
    } else {
      write(clear);
      dict = new Map();
      size = minCode + 1;
      next = eoi + 1;
    }
    prefix = k;
  }
  write(prefix);
  write(eoi);
  if (nbits > 0) bytes.push(acc & 255);
  return bytes;
}

export function lzwDecode(bytes, minCode, count) {
  const clear = 1 << minCode;
  const eoi = clear + 1;
  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const out = [];
  let size = minCode + 1;
  let next = eoi + 1;
  let prev = -1;
  let acc = 0;
  let nbits = 0;
  let pos = 0;
  const str = (c) => {
    const s = [];
    while (c >= clear) {
      s.push(suffix[c]);
      c = prefix[c];
    }
    s.push(c);
    return s.reverse();
  };
  while (out.length < count) {
    while (nbits < size && pos < bytes.length) {
      acc |= bytes[pos++] << nbits;
      nbits += 8;
    }
    if (nbits < size) break;
    const c = acc & ((1 << size) - 1);
    acc >>>= size;
    nbits -= size;
    if (c === clear) {
      size = minCode + 1;
      next = eoi + 1;
      prev = -1;
      continue;
    }
    if (c === eoi) break;
    if (prev < 0) {
      out.push(c);
      prev = c;
      continue;
    }
    const s = c < next ? str(c) : [...str(prev), str(prev)[0]];
    out.push(...s);
    if (next < 4096) {
      prefix[next] = prev;
      suffix[next] = s[0];
      next++;
      if (next === 1 << size && size < 12) size++;
    }
    prev = c;
  }
  return out.slice(0, count);
}

// ---------- fil ----------

const u16 = (v) => [v & 255, (v >> 8) & 255];

// frames: RGBA-pixels (w × h). delay i hundrededele sekund, enten ét tal eller ét pr. frame.
// tol: hvor meget en pixel må afvige fra det sidst kodede, før den kodes igen (summen af tre kanaler).
export function encodeGif(frames, { w, h, delay = 10, tol = 12 }) {
  const out = [...Buffer.from('GIF89a'), ...u16(w), ...u16(h), 0, 0, 0];
  // Uendelig gentagelse.
  out.push(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
  const shown = new Uint8Array(w * h * 3);
  let frameCount = 0;
  let delayAt = -1; // hvor den forrige frames forsinkelse står i filen
  frames.forEach((data, fi) => {
    const d = Array.isArray(delay) ? delay[fi] : delay;
    // Hvilke pixels er (næsten) som det, der allerede vises?
    const same = new Uint8Array(w * h);
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    for (let p = 0; p < w * h; p++) {
      const i = p * 4;
      const j = p * 3;
      const diff = Math.abs(data[i] - shown[j]) + Math.abs(data[i + 1] - shown[j + 1]) + Math.abs(data[i + 2] - shown[j + 2]);
      if (fi > 0 && diff <= tol) same[p] = 1;
      else {
        const x = p % w;
        const y = (p / w) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    // Intet ændret: forlæng den forrige frame i stedet.
    if (x1 < 0) {
      [out[delayAt], out[delayAt + 1]] = u16((out[delayAt] | (out[delayAt + 1] << 8)) + d);
      return;
    }
    const fw = x1 - x0 + 1;
    const fh = y1 - y0 + 1;
    const crop = new Uint8Array(fw * fh * 4);
    const skip = new Uint8Array(fw * fh);
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const p = (y0 + y) * w + x0 + x;
        crop.set(data.subarray(p * 4, p * 4 + 4), (y * fw + x) * 4);
        skip[y * fw + x] = same[p];
      }
    }
    const palette = quantize(crop, 255, skip);
    const near = mapper(palette);
    const trans = palette.length;
    let bits = 1;
    while (1 << bits < palette.length + 1) bits++;
    const idx = new Uint8Array(fw * fh);
    for (let q = 0; q < fw * fh; q++) {
      if (skip[q]) {
        idx[q] = trans;
        continue;
      }
      const k = near(crop[q * 4], crop[q * 4 + 1], crop[q * 4 + 2]);
      idx[q] = k;
      // Husk kildefarven (ikke palettefarven), så farvereduktionen ikke tæller som en ændring.
      const p = ((y0 + ((q / fw) | 0)) * w + x0 + (q % fw)) * 3;
      shown.set(crop.subarray(q * 4, q * 4 + 3), p);
    }
    delayAt = out.length + 4;
    out.push(0x21, 0xf9, 4, (1 << 2) | 1, ...u16(d), trans, 0);
    out.push(0x2c, ...u16(x0), ...u16(y0), ...u16(fw), ...u16(fh), 0x80 | (bits - 1));
    for (let c = 0; c < 1 << bits; c++) out.push(...(palette[c] || [0, 0, 0]));
    const minCode = Math.max(2, bits);
    out.push(minCode);
    const lzw = lzwEncode(idx, minCode);
    for (let i = 0; i < lzw.length; i += 255) {
      const part = lzw.slice(i, i + 255);
      out.push(part.length, ...part);
    }
    out.push(0);
    frameCount++;
  });
  out.push(0x3b);
  return { buf: Buffer.from(out), frames: frameCount };
}

// Pakker en GIF ud: størrelse, gentagelse og frames med placering, forsinkelse, palette og indeks.
export function readGif(buf) {
  if (buf.toString('latin1', 0, 6) !== 'GIF89a' && buf.toString('latin1', 0, 6) !== 'GIF87a') throw new Error('Ikke en GIF-fil');
  const w = buf.readUInt16LE(6);
  const h = buf.readUInt16LE(8);
  const packed = buf[10];
  let pos = 13;
  let global = null;
  const table = (flags, at) => {
    const n = 1 << ((flags & 7) + 1);
    const t = [];
    for (let i = 0; i < n; i++) t.push([buf[at + i * 3], buf[at + i * 3 + 1], buf[at + i * 3 + 2]]);
    return [t, at + n * 3];
  };
  if (packed & 0x80) [global, pos] = table(packed, pos);
  const frames = [];
  let gce = { delay: 0, trans: -1 };
  let loop = false;
  const blocks = (at) => {
    const data = [];
    while (buf[at]) {
      data.push(...buf.subarray(at + 1, at + 1 + buf[at]));
      at += buf[at] + 1;
    }
    return [data, at + 1];
  };
  while (pos < buf.length && buf[pos] !== 0x3b) {
    if (buf[pos] === 0x21) {
      const label = buf[pos + 1];
      const [data, end] = blocks(pos + 2);
      if (label === 0xf9) gce = { delay: data[1] | (data[2] << 8), trans: data[0] & 1 ? data[3] : -1 };
      if (label === 0xff && Buffer.from(data.slice(0, 11)).toString('latin1') === 'NETSCAPE2.0') loop = true;
      pos = end;
    } else {
      const x = buf.readUInt16LE(pos + 1);
      const y = buf.readUInt16LE(pos + 3);
      const fw = buf.readUInt16LE(pos + 5);
      const fh = buf.readUInt16LE(pos + 7);
      const flags = buf[pos + 9];
      pos += 10;
      let palette = global;
      if (flags & 0x80) [palette, pos] = table(flags, pos);
      const minCode = buf[pos];
      const [data, end] = blocks(pos + 1);
      pos = end;
      frames.push({ x, y, w: fw, h: fh, delay: gce.delay, trans: gce.trans, palette, indices: lzwDecode(data, minCode, fw * fh) });
      gce = { delay: 0, trans: -1 };
    }
  }
  return { w, h, loop, frames };
}
