/* Pattern model.
   Stitches reference palette entries by index+1 (0 = empty).
   full[i]           full cross stitch
   parts.get(i)      Int16Array(14): 0 half '/', 1 half '\', 2-5 quarter (tl,tr,bl,br),
                     6-9 three-quarter (tl,tr,bl,br), 10-13 petite (tl,tr,bl,br)
   lines[]           {x1,y1,x2,y2,c,type:'back'|'straight'|'daisy'} coordinates in stitch units (corners; .5 = centers)
   knots[]           {x,y,c,type:'french'|'colonial'|'bead'}                                                       */
window.CS = window.CS || {};
(function () {
  const PART_SLOTS = 14;
  CS.PART = { H1: 0, H2: 1, Q: 2, T: 6, P: 10 };
  CS.STITCH_TYPES = [
    { id: 'full', name: 'Full cross', frac: 1 },
    { id: 'half1', name: 'Half stitch /', frac: 0.5 },
    { id: 'half2', name: 'Half stitch \\', frac: 0.5 },
    { id: 'quarter', name: 'Quarter stitch', frac: 0.25 },
    { id: 'three', name: 'Three-quarter stitch', frac: 0.75 },
    { id: 'petite', name: 'Petite cross', frac: 0.3 }
  ];

  class Pattern {
    constructor(w, h, opts) {
      opts = opts || {};
      this.width = w; this.height = h;
      this.title = opts.title || 'Untitled';
      this.fabricId = opts.fabricId || 'aida14';
      this.fabricColor = opts.fabricColor || 'white';
      this.hoop = opts.hoop || 6;
      this.palette = [];
      this.full = new Uint16Array(w * h);
      this.parts = new Map();
      this.lines = [];
      this.knots = [];
      this.source = opts.source || null;
    }
    idx(x, y) { return y * this.width + x; }
    inside(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }

    /* ---- palette ---- */
    addColor(dmc, opts) {
      opts = opts || {};
      const blend = opts.blend || null;
      let i = this.palette.findIndex(p => p.dmc === String(dmc) && (p.blend || null) === blend);
      if (i >= 0) return i + 1;
      const f = CS.getFabric(this.fabricId);
      this.palette.push({ dmc: String(dmc), blend, strands: opts.strands || f.strands, bsStrands: opts.bsStrands || 1 });
      return this.palette.length;
    }
    colorHex(ci) {
      const p = this.palette[ci - 1]; if (!p) return '#000000';
      const a = CS.DMC.get(p.dmc); const ha = a ? a.hex : '#888888';
      if (p.blend) { const b = CS.DMC.get(p.blend); return CS.Color.mix(ha, b ? b.hex : ha, 0.5); }
      return ha;
    }
    colorLabel(ci) {
      const p = this.palette[ci - 1]; if (!p) return '';
      const a = CS.DMC.get(p.dmc);
      let s = 'DMC ' + p.dmc + (a ? ' ' + a.name : '');
      if (p.blend) { const b = CS.DMC.get(p.blend); s += ' + ' + p.blend + (b ? ' ' + b.name : ''); }
      return s;
    }

    /* ---- stitches ---- */
    getFull(x, y) { return this.inside(x, y) ? this.full[this.idx(x, y)] : 0; }
    setFull(x, y, c) {
      if (!this.inside(x, y)) return;
      const i = this.idx(x, y);
      this.full[i] = c;
      if (c) this.parts.delete(i);
    }
    getPart(x, y) { return this.parts.get(this.idx(x, y)); }
    setPart(x, y, slot, c) {
      if (!this.inside(x, y)) return;
      const i = this.idx(x, y);
      let p = this.parts.get(i);
      if (!p) { if (!c) return; p = new Int16Array(PART_SLOTS); this.parts.set(i, p); }
      p[slot] = c;
      if (c) this.full[i] = 0;
      if (!p.some(v => v)) this.parts.delete(i);
    }
    clearCell(x, y) {
      if (!this.inside(x, y)) return;
      const i = this.idx(x, y); this.full[i] = 0; this.parts.delete(i);
    }
    /* the dominant color shown in a cell (for fill/eyedropper) */
    cellColor(x, y) {
      if (!this.inside(x, y)) return -1;
      const i = this.idx(x, y);
      if (this.full[i]) return this.full[i];
      const p = this.parts.get(i);
      if (p) for (let k = 0; k < PART_SLOTS; k++) if (p[k]) return p[k];
      return 0;
    }
    isEmpty() { return !this.full.some(v => v) && !this.parts.size && !this.lines.length && !this.knots.length; }

    /* ---- whole-pattern ops ---- */
    clone() {
      const p = new Pattern(this.width, this.height, this);
      p.title = this.title; p.source = this.source;
      p.palette = this.palette.map(e => Object.assign({}, e));
      p.full = this.full.slice();
      this.parts.forEach((v, k) => p.parts.set(k, v.slice()));
      p.lines = this.lines.map(l => Object.assign({}, l));
      p.knots = this.knots.map(k => Object.assign({}, k));
      return p;
    }
    /* change size; ox/oy = offset of old content inside the new canvas */
    resize(w, h, ox, oy) {
      ox = ox || 0; oy = oy || 0;
      const full = new Uint16Array(w * h), parts = new Map();
      for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
        const nx = x + ox, ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const i = this.idx(x, y), j = ny * w + nx;
        full[j] = this.full[i];
        const pp = this.parts.get(i); if (pp) parts.set(j, pp);
      }
      this.width = w; this.height = h; this.full = full; this.parts = parts;
      const inb = (x, y) => x >= 0 && y >= 0 && x <= w && y <= h;
      this.lines = this.lines.map(l => ({ ...l, x1: l.x1 + ox, x2: l.x2 + ox, y1: l.y1 + oy, y2: l.y2 + oy })).filter(l => inb(l.x1, l.y1) && inb(l.x2, l.y2));
      this.knots = this.knots.map(k => ({ ...k, x: k.x + ox, y: k.y + oy })).filter(k => inb(k.x, k.y));
    }
    /* bounding box of all content, or null */
    bounds() {
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
        const i = this.idx(x, y);
        if (this.full[i] || this.parts.has(i)) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
      }
      this.lines.forEach(l => { x0 = Math.min(x0, Math.floor(Math.min(l.x1, l.x2))); y0 = Math.min(y0, Math.floor(Math.min(l.y1, l.y2))); x1 = Math.max(x1, Math.ceil(Math.max(l.x1, l.x2)) - 1); y1 = Math.max(y1, Math.ceil(Math.max(l.y1, l.y2)) - 1); });
      this.knots.forEach(k => { x0 = Math.min(x0, Math.floor(k.x)); y0 = Math.min(y0, Math.floor(k.y)); x1 = Math.max(x1, Math.ceil(k.x) - 1); y1 = Math.max(y1, Math.ceil(k.y) - 1); });
      if (x1 < 0) return null;
      return { x: Math.max(0, x0), y: Math.max(0, y0), w: Math.min(this.width, x1 + 1) - Math.max(0, x0), h: Math.min(this.height, y1 + 1) - Math.max(0, y0) };
    }
    cropToContent(margin) {
      const b = this.bounds(); if (!b) return;
      margin = margin || 0;
      this.resize(b.w + margin * 2, b.h + margin * 2, -b.x + margin, -b.y + margin);
    }
    /* transform: 'fliph' | 'flipv' | 'rotcw' | 'rotccw' */
    transform(kind) {
      const W = this.width, H = this.height;
      const rot = kind === 'rotcw' || kind === 'rotccw';
      const nw = rot ? H : W, nh = rot ? W : H;
      const map = (x, y) => { // cell coords
        if (kind === 'fliph') return [W - 1 - x, y];
        if (kind === 'flipv') return [x, H - 1 - y];
        if (kind === 'rotcw') return [H - 1 - y, x];
        return [y, W - 1 - x];
      };
      const mapPt = (x, y) => { // corner coords
        if (kind === 'fliph') return [W - x, y];
        if (kind === 'flipv') return [x, H - y];
        if (kind === 'rotcw') return [H - y, x];
        return [y, W - x];
      };
      // corner index permutation tl,tr,bl,br
      const cperm = { fliph: [1, 0, 3, 2], flipv: [2, 3, 0, 1], rotcw: [1, 3, 0, 2], rotccw: [2, 0, 3, 1] }[kind];
      const swapHalves = kind !== undefined; // every one of these transforms swaps '/' and '\'
      const full = new Uint16Array(nw * nh), parts = new Map();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const [nx, ny] = map(x, y), i = this.idx(x, y), j = ny * nw + nx;
        full[j] = this.full[i];
        const p = this.parts.get(i);
        if (p) {
          const q = new Int16Array(14);
          q[0] = swapHalves ? p[1] : p[0]; q[1] = swapHalves ? p[0] : p[1];
          for (const base of [2, 6, 10]) for (let c = 0; c < 4; c++) q[base + cperm[c]] = p[base + c];
          parts.set(j, q);
        }
      }
      this.width = nw; this.height = nh; this.full = full; this.parts = parts;
      this.lines.forEach(l => { [l.x1, l.y1] = mapPt(l.x1, l.y1); [l.x2, l.y2] = mapPt(l.x2, l.y2); });
      this.knots.forEach(k => { [k.x, k.y] = mapPt(k.x, k.y); });
    }
    replaceColor(from, to) {
      for (let i = 0; i < this.full.length; i++) if (this.full[i] === from) this.full[i] = to;
      this.parts.forEach(p => { for (let k = 0; k < 14; k++) if (p[k] === from) p[k] = to; });
      this.lines.forEach(l => { if (l.c === from) l.c = to; });
      this.knots.forEach(k => { if (k.c === from) k.c = to; });
    }
    /* drop unused palette entries and renumber */
    compactPalette() {
      const used = new Set();
      this.full.forEach(v => v && used.add(v));
      this.parts.forEach(p => p.forEach(v => v && used.add(v)));
      this.lines.forEach(l => used.add(l.c)); this.knots.forEach(k => used.add(k.c));
      const map = new Uint16Array(this.palette.length + 1), np = [];
      this.palette.forEach((e, i) => { if (used.has(i + 1)) { np.push(e); map[i + 1] = np.length; } });
      for (let i = 0; i < this.full.length; i++) this.full[i] = map[this.full[i]];
      this.parts.forEach(p => { for (let k = 0; k < 14; k++) p[k] = map[p[k]]; });
      this.lines.forEach(l => { l.c = map[l.c]; }); this.knots.forEach(k => { k.c = map[k.c]; });
      this.palette = np;
    }

    /* ---- statistics ---- */
    stats() {
      const n = this.palette.length;
      const s = [];
      for (let i = 0; i < n; i++) s.push({ ci: i + 1, full: 0, half: 0, quarter: 0, three: 0, petite: 0, backLen: 0, lines: 0, knots: 0, beads: 0 });
      for (let i = 0; i < this.full.length; i++) if (this.full[i]) s[this.full[i] - 1].full++;
      this.parts.forEach(p => {
        for (let k = 0; k < 14; k++) {
          if (!p[k]) continue;
          const e = s[p[k] - 1];
          if (k < 2) e.half++; else if (k < 6) e.quarter++; else if (k < 10) e.three++; else e.petite++;
        }
      });
      this.lines.forEach(l => { const e = s[l.c - 1]; if (!e) return; e.lines++; e.backLen += Math.hypot(l.x2 - l.x1, l.y2 - l.y1); });
      this.knots.forEach(k => { const e = s[k.c - 1]; if (!e) return; if (k.type === 'bead') e.beads++; else e.knots++; });
      const f = CS.getFabric(this.fabricId);
      const cmPerStitch = 2.54 / f.spi;
      s.forEach(e => {
        const p = this.palette[e.ci - 1];
        const crossUnits = e.full + e.half * 0.5 + e.quarter * 0.3 + e.three * 0.8 + e.petite * 0.35;
        // a cross uses ~ (2 diagonals + 2 back travels) of thread per strand
        const crossCm = crossUnits * cmPerStitch * (2 * 1.414 + 2) * p.strands;
        const backCm = e.backLen * cmPerStitch * 2.2 * p.bsStrands;
        const knotCm = e.knots * 3 * p.strands;
        let totalCm = (crossCm + backCm + knotCm) * 1.2; // waste & starting tails
        if (p.blend) totalCm /= 2; // each blended thread supplies half the strands
        e.cm = totalCm;
        e.skeins = totalCm > 0 ? Math.max(1, Math.ceil(totalCm / (CS.STRAND_LENGTH_SKEIN_CM * 6))) : 0;
        e.total = e.full + e.half + e.quarter + e.three + e.petite;
      });
      return s;
    }
    stitchCount() { let n = 0; for (let i = 0; i < this.full.length; i++) if (this.full[i]) n++; this.parts.forEach(p => { n += p.filter(v => v).length; }); return n; }
    finishedSize() {
      const f = CS.getFabric(this.fabricId);
      return { w: this.width / f.spi, h: this.height / f.spi };
    }

    /* ---- serialization ---- */
    toJSON() {
      // run-length encode full stitches
      const rle = []; let prev = -1, run = 0;
      for (let i = 0; i < this.full.length; i++) {
        const v = this.full[i];
        if (v === prev) run++; else { if (run) rle.push(prev, run); prev = v; run = 1; }
      }
      if (run) rle.push(prev, run);
      const parts = []; this.parts.forEach((v, k) => parts.push([k].concat(Array.from(v))));
      return {
        app: 'CrossStitchStudio', v: 1, title: this.title, width: this.width, height: this.height,
        fabricId: this.fabricId, fabricColor: this.fabricColor, hoop: this.hoop, source: this.source,
        palette: this.palette, full: rle, parts, lines: this.lines, knots: this.knots
      };
    }
    static fromJSON(o) {
      if (typeof o === 'string') o = JSON.parse(o);
      const p = new Pattern(o.width, o.height, o);
      p.title = o.title || 'Untitled'; p.source = o.source || null;
      p.palette = (o.palette || []).map(e => ({ dmc: String(e.dmc), blend: e.blend || null, strands: e.strands || 2, bsStrands: e.bsStrands || 1 }));
      let i = 0;
      for (let k = 0; k < o.full.length; k += 2) { const v = o.full[k], n = o.full[k + 1]; p.full.fill(v, i, i + n); i += n; }
      (o.parts || []).forEach(a => p.parts.set(a[0], Int16Array.from(a.slice(1))));
      p.lines = (o.lines || []).map(l => Object.assign({ type: 'back' }, l));
      p.knots = (o.knots || []).map(k => Object.assign({ type: 'french' }, k));
      return p;
    }
  }
  CS.Pattern = Pattern;

  /* Build a pattern from a registered pixel design, scaled by an integer factor and centered in a canvas */
  CS.patternFromDesign = function (d, opts) {
    opts = opts || {};
    const scale = opts.scale || 1;
    const pad = opts.pad || 0;
    const w = d.width * scale + pad * 2, h = d.height * scale + pad * 2;
    const p = new Pattern(w, h, { title: d.title, fabricId: opts.fabricId, fabricColor: opts.fabricColor, hoop: opts.hoop, source: d.id });
    const map = {};
    Object.keys(d.legend).forEach(ch => { map[ch] = p.addColor(d.legend[ch]); });
    d.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const c = map[row[x]]; if (!c) continue;
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) p.setFull(pad + x * scale + sx, pad + y * scale + sy, c);
      }
    });
    (d.backstitch || []).forEach(b => {
      const c = p.addColor(b[4]);
      p.lines.push({ x1: pad + b[0] * scale, y1: pad + b[1] * scale, x2: pad + b[2] * scale, y2: pad + b[3] * scale, c, type: 'back' });
    });
    (d.knots || []).forEach(k => {
      const c = p.addColor(k[2]);
      p.knots.push({ x: pad + k[0] * scale, y: pad + k[1] * scale, c, type: k[3] || 'french' });
    });
    if (scale > 1) p.palette.forEach(e => { e.bsStrands = Math.min(3, scale); });
    return p;
  };
})();
