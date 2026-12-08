// Validates hand-drawn library designs and (optionally) writes PNG previews.
// Usage: node tools/validate-designs.mjs [designFile.js ...] [--png outDir]
// With no files, validates every file in src/library/designs/.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
let pngDir = null;
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--png') pngDir = args[++i];
  else files.push(path.resolve(args[i]));
}
const designDir = path.join(root, 'src/library/designs');
if (!files.length && fs.existsSync(designDir)) {
  fs.readdirSync(designDir).filter(f => f.endsWith('.js')).sort().forEach(f => files.push(path.join(designDir, f)));
}

const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
load(path.join(root, 'src/data/dmc.js'));
load(path.join(root, 'src/library/registry.js'));

const errors = [];
const perFile = {};
for (const f of files) {
  const before = ctx.CS.LIBRARY.length;
  try { load(f); } catch (e) { errors.push(`${path.basename(f)}: failed to load: ${e.message}`); continue; }
  ctx.CS.LIBRARY.slice(before).forEach(d => { d._file = path.basename(f); });
  perFile[path.basename(f)] = ctx.CS.LIBRARY.length - before;
}

export function validate(lib, DMC) {
  const errs = [];
  const ids = new Set();
  const SEASONS = ['spring', 'summer', 'autumn', 'winter', 'holiday', 'everyday'];
  for (const d of lib) {
    if (d.kind !== 'pixel') continue;
    const tag = `${d._file || ''}:${d.id}`;
    if (!d.id || !/^[a-z0-9-]+$/.test(d.id)) errs.push(`${tag}: bad id`);
    if (ids.has(d.id)) errs.push(`${tag}: duplicate id`);
    ids.add(d.id);
    if (!d.title) errs.push(`${tag}: missing title`);
    if (!SEASONS.includes(d.season)) errs.push(`${tag}: season must be one of ${SEASONS.join(',')}`);
    const w = d.rows[0].length;
    d.rows.forEach((r, i) => { if (r.length !== w) errs.push(`${tag}: row ${i} has length ${r.length}, expected ${w}`); });
    if (w < 10 || d.height < 10 || w > 120 || d.height > 120) errs.push(`${tag}: size ${w}x${d.height} out of range 10..120`);
    const legend = d.legend || {};
    for (const [ch, id] of Object.entries(legend)) {
      if (ch.length !== 1 || ch === '.' || ch === ' ') errs.push(`${tag}: bad legend key '${ch}'`);
      if (!DMC.byId[id]) errs.push(`${tag}: legend '${ch}' -> unknown DMC '${id}'`);
    }
    const used = new Set();
    d.rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === '.') return;
      if (!(c in legend)) errs.push(`${tag}: char '${c}' at ${x},${y} not in legend`);
      used.add(c);
    }));
    Object.keys(legend).forEach(k => { if (!used.has(k)) errs.push(`${tag}: legend key '${k}' unused`); });
    (d.backstitch || []).forEach((b, i) => {
      if (b.length !== 5 || !DMC.byId[b[4]] || [b[0], b[2]].some(v => v < 0 || v > w) || [b[1], b[3]].some(v => v < 0 || v > d.height))
        errs.push(`${tag}: backstitch #${i} invalid ${JSON.stringify(b)}`);
    });
    (d.knots || []).forEach((k, i) => {
      if (k.length < 3 || k.length > 4 || (k.length === 4 && !['french', 'bead'].includes(k[3])) || !DMC.byId[k[2]] || k[0] < 0 || k[0] > w || k[1] < 0 || k[1] > d.height)
        errs.push(`${tag}: knot #${i} invalid ${JSON.stringify(k)}`);
    });
  }
  return errs;
}

errors.push(...validate(ctx.CS.LIBRARY, ctx.CS.DMC));

// ---- PNG preview ----
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function hexRgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

if (pngDir) {
  fs.mkdirSync(pngDir, { recursive: true });
  for (const d of ctx.CS.LIBRARY) {
    if (d.kind !== 'pixel') continue;
    const S = 10, w = d.width, h = d.height, W = w * S, H = h * S;
    const buf = Buffer.alloc(W * H * 3);
    const set = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const gx = Math.floor(x / S), gy = Math.floor(y / S);
      const ch = d.rows[gy][gx];
      let c = [245, 240, 228];
      if (ch && ch !== '.' && d.legend[ch] && ctx.CS.DMC.byId[d.legend[ch]]) c = hexRgb(ctx.CS.DMC.byId[d.legend[ch]].hex);
      if (x % S === 0 || y % S === 0) c = c.map(v => Math.max(0, v - 25));
      set(x, y, c);
    }
    for (const b of d.backstitch || []) {
      const c = hexRgb(ctx.CS.DMC.byId[b[4]]?.hex || '#000000');
      const steps = Math.max(Math.abs(b[2] - b[0]), Math.abs(b[3] - b[1])) * S * 2;
      for (let i = 0; i <= steps; i++) {
        const px = Math.round((b[0] + (b[2] - b[0]) * i / steps) * S), py = Math.round((b[1] + (b[3] - b[1]) * i / steps) * S);
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) set(px + ox, py + oy, c);
      }
    }
    for (const k of d.knots || []) {
      const c = hexRgb(ctx.CS.DMC.byId[k[2]]?.hex || '#000000');
      for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) if (ox * ox + oy * oy <= 9) set(Math.round(k[0] * S) + ox, Math.round(k[1] * S) + oy, c);
    }
    fs.writeFileSync(path.join(pngDir, d.id + '.png'), png(W, H, buf));
  }
}

const pixel = ctx.CS.LIBRARY.filter(d => d.kind === 'pixel');
console.log(`Designs: ${pixel.length}  (${Object.entries(perFile).map(([f, n]) => f + ': ' + n).join(', ')})`);
const bySeason = {};
pixel.forEach(d => { bySeason[d.season] = (bySeason[d.season] || 0) + 1; });
console.log('By season:', JSON.stringify(bySeason));
if (errors.length) { console.log(`\n${errors.length} problem(s):`); errors.forEach(e => console.log('  - ' + e)); process.exit(1); }
console.log('All designs valid.' + (pngDir ? ` Previews in ${pngDir}` : ''));
