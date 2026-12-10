// Fase 7: PNG-dekoder, GIF-koder og videoens flag og billedplan (det, der kan testes uden browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { decodePng } from '../tools/lib/png.js';
import { videoOptions, framePlan, FORMATS, VIEW } from '../tools/lib/video.js';
import { quantize, mapper, lzwEncode, lzwDecode, encodeGif, readGif } from '../tools/lib/gif.js';

let seed = 7;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed;
};

// ---------- PNG ----------

const chunk = (name, body) => {
  const b = Buffer.alloc(12 + body.length);
  b.writeUInt32BE(body.length, 0);
  b.write(name, 4, 'latin1');
  body.copy(b, 8);
  return b; // CRC'en er 0: dekoderen tjekker den ikke
};

// Laver en PNG med det givne filter pr. linje (filtrene kodes her, så dekoderen kan prøves).
function makePng(w, h, bpp, px, filters, { iend = true, extra = false, ihdr = {} } = {}) {
  const stride = w * bpp;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    const f = filters[y % filters.length];
    raw[y * (stride + 1)] = f;
    for (let i = 0; i < stride; i++) {
      const o = y * stride + i;
      const a = i >= bpp ? px[o - bpp] : 0;
      const b = y > 0 ? px[o - stride] : 0;
      const c = i >= bpp && y > 0 ? px[o - stride - bpp] : 0;
      let pred = 0;
      if (f === 1) pred = a;
      if (f === 2) pred = b;
      if (f === 3) pred = (a + b) >> 1;
      if (f === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      raw[y * (stride + 1) + 1 + i] = (px[o] - pred) & 255;
    }
  }
  const hdr = Buffer.alloc(13);
  hdr.writeUInt32BE(w, 0);
  hdr.writeUInt32BE(h, 4);
  hdr[8] = ihdr.depth ?? 8;
  hdr[9] = bpp === 4 ? 6 : 2;
  hdr[12] = ihdr.interlace ?? 0;
  const z = zlib.deflateSync(raw);
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hdr)];
  if (extra) parts.push(chunk('tEXt', Buffer.from('a\0b')));
  parts.push(chunk('IDAT', z.subarray(0, 5)), chunk('IDAT', z.subarray(5)));
  if (iend) parts.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

test('png: alle filtre, RGB og RGBA', () => {
  for (const bpp of [3, 4]) {
    const [w, h] = [7, 10];
    const px = Buffer.from(Array.from({ length: w * h * bpp }, () => rnd() & 255));
    const png = makePng(w, h, bpp, px, [0, 1, 2, 3, 4], { extra: bpp === 3, iend: bpp === 4 });
    const img = decodePng(png);
    assert.equal(img.w, w);
    assert.equal(img.h, h);
    for (let p = 0; p < w * h; p++) {
      for (let c = 0; c < 3; c++) assert.equal(img.data[p * 4 + c], px[p * bpp + c]);
      assert.equal(img.data[p * 4 + 3], bpp === 4 ? px[p * 4 + 3] : 255);
    }
  }
  // Paeth: glatte data rammer alle tre valg (a, b og c).
  const [w, h] = [6, 6];
  const px = Buffer.from(Array.from({ length: w * h * 3 }, (_, i) => (i * 37 + ((i / 18) | 0) * 91) & 255));
  const img = decodePng(makePng(w, h, 3, px, [4]));
  assert.equal(img.data[(w * h - 1) * 4 + 2], px[w * h * 3 - 1]);
});

test('png: fejl', () => {
  assert.throws(() => decodePng(Buffer.from('nej, ikke en png')), /Ikke en PNG-fil/);
  const px = Buffer.alloc(12);
  assert.throws(() => decodePng(makePng(2, 2, 3, px, [0], { ihdr: { depth: 16 } })), /kun 8 bit/);
  assert.throws(() => decodePng(makePng(2, 2, 3, px, [0], { ihdr: { interlace: 1 } })), /kun 8 bit/);
  const grey = makePng(2, 2, 3, px, [0]);
  grey[8 + 8 + 9] = 0; // farvetype 0 (gråtone)
  assert.throws(() => decodePng(grey), /kun 8 bit/);
});

// ---------- farver ----------

test('gif: farvereduktion og nærmeste farve', () => {
  const px = (cols) => Uint8Array.from(cols.flatMap((c) => [...c, 255]));
  // Få farver: præcis palette, uden de oversprungne pixels.
  const few = px([[1, 2, 3], [1, 2, 3], [9, 9, 9], [200, 0, 0]]);
  assert.deepEqual(quantize(few), [[1, 2, 3], [9, 9, 9], [200, 0, 0]]);
  assert.deepEqual(quantize(few, 255, Uint8Array.from([0, 0, 1, 0])), [[1, 2, 3], [200, 0, 0]]);
  // Mange farver: median cut giver højst n farver, og de dækker spændet.
  const many = px(Array.from({ length: 3000 }, (_, i) => [i % 256, (i * 7) % 256, (i >> 4) % 256]));
  const pal = quantize(many, 16);
  assert.equal(pal.length, 16);
  assert.ok(pal.every((c) => c.length === 3 && c.every((v) => v >= 0 && v <= 255)));
  // Når stikprøven kun har én farve, stopper delingen tidligt.
  const sampled = px(Array.from({ length: 40000 }, (_, i) => (i % 2 ? [i % 256, (i >> 8) % 256, 7] : [5, 5, 5])));
  assert.deepEqual(quantize(sampled, 255), [[5, 5, 5]]);
  const near = mapper([[0, 0, 0], [255, 255, 255], [250, 0, 0]]);
  assert.equal(near(240, 10, 10), 2);
  assert.equal(near(240, 10, 10), 2); // fra cachen
  assert.equal(near(200, 220, 210), 1);
  assert.equal(near(3, 3, 3), 0);
});

// ---------- LZW ----------

test('gif: LZW frem og tilbage', () => {
  for (const [n, k] of [[1, 2], [2, 2], [10, 4], [5000, 256], [120000, 256], [60000, 3], [30000, 1]]) {
    const a = Array.from({ length: n }, () => rnd() % k);
    const mc = Math.max(2, Math.ceil(Math.log2(k)));
    const enc = lzwEncode(a, mc);
    assert.deepEqual(lzwDecode(enc, mc, n), a);
    // Med for stort antal stopper dekoderen ved slutkoden.
    assert.deepEqual(lzwDecode(enc, mc, n + 5), a);
  }
  // Korte længder: nogle ender midt i en byte, andre går lige op.
  for (let n = 1; n < 24; n++) {
    const a = Array.from({ length: n }, (_, i) => i % 3);
    assert.deepEqual(lzwDecode(lzwEncode(a, 2), 2, n), a);
  }
});

test('gif: dekoder uden clear-kode fylder ordbogen helt op', () => {
  // Pakker koder, som en koder uden "clear" ville: størrelsen vokser med ordbogen og stopper ved 12 bit.
  const bytes = [];
  let acc = 0;
  let nbits = 0;
  let size = 3;
  let next = 6;
  const put = (c) => {
    acc += c * 2 ** nbits;
    nbits += size;
    while (nbits >= 8) {
      bytes.push(acc % 256);
      acc = Math.floor(acc / 256);
      nbits -= 8;
    }
  };
  put(4);
  const n = 5000;
  for (let i = 0; i < n; i++) {
    put(i % 2);
    if (i > 0 && next < 4096) {
      next++;
      if (next === 1 << size && size < 12) size++;
    }
  }
  put(5);
  if (nbits) bytes.push(acc % 256);
  const out = lzwDecode(bytes, 2, n);
  assert.equal(out.length, n);
  assert.deepEqual(out.slice(0, 4), [0, 1, 0, 1]);
  assert.deepEqual(out.slice(-2), [0, 1]);
  // Afkortede data uden slutkode: dekoderen stopper, når bittene slipper op.
  assert.deepEqual(lzwDecode([0x44], 2, 5), [0]);
});

// ---------- fil ----------

const frame = (w, h, f) => {
  const d = new Uint8Array(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const [r, g, b] = f(p % w, (p / w) | 0);
    d.set([r, g, b, 255], p * 4);
  }
  return d;
};

test('gif: koder og læser animerede frames', () => {
  const [w, h] = [40, 30];
  const f1 = frame(w, h, (x, y) => [(x * 6) % 256, (y * 8) % 256, (x * y) % 256]);
  const f2 = frame(w, h, (x, y) => (x >= 10 && x < 20 && y >= 5 && y < 9 ? [255, 0, 0] : [(x * 6) % 256, (y * 8) % 256, (x * y) % 256]));
  const f3 = f2.slice();
  f3[0] += 3; // under tolerancen: ingen ny frame
  const g = encodeGif([f1, f2, f3, f2], { w, h, delay: [10, 8, 5, 7] });
  assert.equal(g.buf.toString('latin1', 0, 6), 'GIF89a');
  assert.equal(g.frames, 2);
  const r = readGif(g.buf);
  assert.equal(r.w, w);
  assert.equal(r.h, h);
  assert.equal(r.loop, true);
  assert.equal(r.frames.length, 2);
  // Første frame dækker alt; den anden kun det røde felt, med forsinkelserne lagt sammen.
  assert.deepEqual([r.frames[0].x, r.frames[0].y, r.frames[0].w, r.frames[0].h, r.frames[0].delay], [0, 0, w, h, 10]);
  assert.deepEqual([r.frames[1].x, r.frames[1].y, r.frames[1].w, r.frames[1].h, r.frames[1].delay], [10, 5, 10, 4, 20]);
  // Det røde felt er rødt; resten af frame 2 er gennemsigtigt (ingen ændring).
  const f = r.frames[1];
  assert.deepEqual(f.palette[f.indices[0]], [255, 0, 0]);
  // Rekonstruer første frame: farverne ligger tæt på originalen.
  const a = r.frames[0];
  let err = 0;
  for (let p = 0; p < w * h; p++) for (let c = 0; c < 3; c++) err += Math.abs(a.palette[a.indices[p]][c] - f1[p * 4 + c]);
  assert.ok(err / (w * h * 3) < 6, `gennemsnitlig fejl ${err / (w * h * 3)}`);
  // En frame, der ændrer en del af billedet, får gennemsigtige pixels for resten.
  const f4 = f2.slice();
  f4.set([0, 0, 255, 255], 0);
  f4.set([0, 0, 255, 255], (w * h - 1) * 4);
  const g2 = readGif(encodeGif([f2, f4], { w, h }).buf);
  const last = g2.frames[1];
  assert.equal(last.delay, 10);
  assert.equal(last.w * last.h, w * h);
  assert.equal(last.indices.filter((i) => i === last.trans).length, w * h - 2);
});

test('gif: læser andre GIF-filer', () => {
  // Den klassiske 1×1-GIF: global palette, gennemsigtighed, ingen gentagelse.
  const one = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  const r = readGif(one);
  assert.deepEqual([r.w, r.h, r.loop], [1, 1, false]);
  assert.deepEqual(r.frames[0].indices, [0]);
  assert.equal(r.frames[0].trans, 0);
  assert.deepEqual(r.frames[0].palette, [[0, 0, 0], [255, 255, 255]]);
  // GIF87a uden global palette, med en kommentar, en anden app-blok og ingen gennemsigtighed,
  // og uden afslutningsbyte.
  const lzw = lzwEncode([1, 0, 1, 1], 2);
  const b = Buffer.from([
    ...Buffer.from('GIF87a'), 2, 0, 2, 0, 0, 0, 0,
    0x21, 0xfe, 3, ...Buffer.from('hej'), 0,
    0x21, 0xff, 11, ...Buffer.from('ABCDEFGH1.0'), 0,
    0x21, 0xf9, 4, 0, 30, 0, 0, 0,
    0x2c, 0, 0, 0, 0, 2, 0, 2, 0, 0x80, 1, 2, 3, 4, 5, 6,
    2, lzw.length, ...lzw, 0,
  ]);
  const q = readGif(b);
  assert.equal(q.loop, false);
  assert.deepEqual(q.frames[0].indices, [1, 0, 1, 1]);
  assert.deepEqual([q.frames[0].delay, q.frames[0].trans], [30, -1]);
  assert.deepEqual(q.frames[0].palette, [[1, 2, 3], [4, 5, 6]]);
  assert.throws(() => readGif(Buffer.from('PNG...........')), /Ikke en GIF-fil/);
});

// ---------- valg og billedplan ----------

test('video: flag', () => {
  const d = videoOptions(['chip']);
  assert.deepEqual([d.navn, d.format, d.bredde, d.fra, d.til, d.hold, d.fps, d.errors], ['chip', 'gif', 800, 1, 6, 1.2, 10, []]);
  const o = videoOptions(['salt', 'format=webm', 'trin=2-9', 'bredde=640.4', 'hold=2', 'flyt=0.5', 'fps=12']);
  assert.deepEqual([o.format, o.fra, o.til, o.bredde, o.hold, o.flyt, o.fps], ['webm', 2, 9, 640, 2, 0.5, 12]);
  assert.deepEqual([videoOptions(['x', 'trin=4']).fra, videoOptions(['x', 'trin=4']).til], [4, 4]);
  const e = (a) => videoOptions(a).errors.join(' | ');
  assert.match(e([]), /Angiv en explainer/);
  assert.match(e(['a', 'b']), /Kun én explainer/);
  assert.match(e(['a', 'format=webp']), /Ukendt format "webp".*kan Chrome ikke/);
  assert.doesNotMatch(e(['a', 'format=avi']), /Chrome/);
  for (const t of ['0', '5-2', 'x']) assert.match(e(['a', `trin=${t}`]), /trin skal være/);
  assert.match(e(['a', 'bredde=99999']), /bredde skal være et tal mellem 160 og 1920/);
  assert.match(e(['a', 'fps=nej']), /fps skal være/);
  assert.match(e(['a', 'farve=rød']), /Ukendt flag "farve"/);
  assert.deepEqual(FORMATS, ['gif', 'webm']);
  assert.deepEqual(VIEW, [1280, 720]);
});

test('video: billedplan holder på hvert trin og glider imellem', () => {
  const p = framePlan([0, 1000, 2000, 3000], { fra: 2, til: 3, hold: 0.3, flyt: 0.4, fps: 10 });
  assert.equal(p.steps, 2);
  assert.equal(p.delay, 10);
  assert.deepEqual(p.frames.map((f) => f.y), [1000, 1000, 1000, 1125, 1500, 1875, 2000, 2000, 2000, 2000]);
  assert.deepEqual(p.frames.map((f) => f.t), [0, 100, 200, 300, 400, 500, 600, 700, 800, 900]);
  // Mindst ét billede pr. trin og pr. overgang.
  assert.equal(framePlan([0, 10], { fra: 1, til: 2, hold: 0, flyt: 0.01, fps: 10 }).frames.length, 3);
});
