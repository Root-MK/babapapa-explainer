// Lille PNG-dekoder uden afhængigheder (node:zlib pakker data ud). Den kan det, Chromes
// skærmbilleder bruger: 8 bit pr. kanal, RGB eller RGBA, uden interlace. Giver RGBA-pixels.

import zlib from 'node:zlib';

const SIG = [137, 80, 78, 71, 13, 10, 26, 10];

export function decodePng(buf) {
  if (!SIG.every((b, i) => buf[i] === b)) throw new Error('Ikke en PNG-fil');
  let pos = 8;
  let w = 0;
  let h = 0;
  let type = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const name = buf.toString('latin1', pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      type = body[9];
      if (body[8] !== 8 || (type !== 2 && type !== 6) || body[12] !== 0) throw new Error('PNG: kun 8 bit RGB/RGBA uden interlace understøttes');
    } else if (name === 'IDAT') idat.push(body);
    else if (name === 'IEND') break;
    pos += 12 + len; // længde + navn + data + CRC
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = type === 6 ? 4 : 3;
  const stride = w * bpp;
  const px = Buffer.alloc(stride * h);
  // Hver linje har et filter-byte foran (0 ingen, 1 sub, 2 up, 3 average, 4 Paeth).
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const out = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? px[out + i - bpp] : 0;
      const b = y > 0 ? px[out + i - stride] : 0;
      const c = i >= bpp && y > 0 ? px[out + i - stride - bpp] : 0;
      let v = raw[src + i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[out + i] = v & 255;
    }
  }
  if (bpp === 4) return { w, h, data: new Uint8Array(px.buffer, px.byteOffset, px.length) };
  const data = new Uint8Array(w * h * 4);
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) {
    data[j] = px[i];
    data[j + 1] = px[i + 1];
    data[j + 2] = px[i + 2];
    data[j + 3] = 255;
  }
  return { w, h, data };
}
