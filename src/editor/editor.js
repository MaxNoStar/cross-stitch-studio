/* 2D chart editor */
window.CS = window.CS || {};
(function () {
  const RULER = 26;
  const SLOT = { half1: () => 0, half2: () => 1, quarter: c => 2 + c, three: c => 6 + c, petite: c => 10 + c };

  class Editor {
    constructor(host) {
      this.host = host;
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'editor-canvas';
      this.canvas.tabIndex = 0;
      host.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      this.pattern = null;
      this.cell = 16; this.panX = 20; this.panY = 20;
      this.tool = 'pencil'; this.stitchType = 'full';
      this.ci = 0; this.mode = 'color'; this.symmetry = 'none';
      this.showGrid = true; this.highlight = 0;
      this.textOpts = { text: 'Hello', font: 'large', scale: 1 };
      this.undoStack = []; this.redoStack = [];
      this.listeners = {};
      this.drag = null; this.chain = null; this.hover = null;
      this.selection = null; this.clip = null; this.pasting = false;
      this._raf = 0;
      this._bind();
      new ResizeObserver(() => this.resize()).observe(host);
    }
    on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); }
    emit(ev, a) { (this.listeners[ev] || []).forEach(fn => fn(a)); }

    setPattern(p, keepView) {
      this.pattern = p; this.selection = null; this.chain = null; this.pasting = false;
      if (!keepView) { this.undoStack = []; this.redoStack = []; this.fit(); }
      if (!this.ci || this.ci > p.palette.length) this.ci = p.palette.length ? 1 : 0;
      this.redraw(); this.emit('change', { structural: true });
    }
    resize() {
      const r = this.host.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      this.W = Math.max(50, r.width); this.H = Math.max(50, r.height);
      this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
      this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
      this.dpr = dpr; this.redraw();
    }
    fit() {
      if (!this.pattern || !this.W) return;
      const p = this.pattern;
      const c = Math.floor(Math.min((this.W - RULER - 30) / p.width, (this.H - RULER - 30) / p.height));
      this.cell = Math.max(3, Math.min(40, c));
      this.panX = Math.round((this.W - RULER - p.width * this.cell) / 2);
      this.panY = Math.round((this.H - RULER - p.height * this.cell) / 2);
      this.redraw();
    }
    zoomAt(factor, sx, sy) {
      const old = this.cell;
      const nc = Math.max(2, Math.min(60, Math.round(old * factor * 2) / 2));
      if (nc === old) return;
      if (sx == null) { sx = this.W / 2; sy = this.H / 2; }
      const gx = (sx - RULER - this.panX) / old, gy = (sy - RULER - this.panY) / old;
      this.cell = nc;
      this.panX = sx - RULER - gx * nc; this.panY = sy - RULER - gy * nc;
      this.redraw();
    }

    /* ---------- undo ---------- */
    snapshot() {
      this.undoStack.push(this.pattern.clone());
      if (this.undoStack.length > 100) this.undoStack.shift();
      this.redoStack = [];
    }
    undo() {
      if (!this.undoStack.length) return;
      this.redoStack.push(this.pattern.clone());
      this._restore(this.undoStack.pop());
    }
    redo() {
      if (!this.redoStack.length) return;
      this.undoStack.push(this.pattern.clone());
      this._restore(this.redoStack.pop());
    }
    _restore(p) {
      const cur = this.pattern;
      Object.assign(cur, { width: p.width, height: p.height, palette: p.palette, full: p.full, parts: p.parts, lines: p.lines, knots: p.knots, fabricId: p.fabricId, fabricColor: p.fabricColor, hoop: p.hoop, title: p.title });
      if (this.ci > cur.palette.length) this.ci = cur.palette.length;
      this.redraw(); this.emit('change', { structural: true });
    }
    changed(structural) { this.redraw(); this.emit('change', { structural: !!structural }); }

    /* ---------- coordinates ---------- */
    toGrid(e) {
      const r = this.canvas.getBoundingClientRect();
      const sx = e.clientX - r.left, sy = e.clientY - r.top;
      const fx = (sx - RULER - this.panX) / this.cell, fy = (sy - RULER - this.panY) / this.cell;
      return { sx, sy, fx, fy, x: Math.floor(fx), y: Math.floor(fy), corner: ((fy - Math.floor(fy)) >= 0.5 ? 2 : 0) + ((fx - Math.floor(fx)) >= 0.5 ? 1 : 0), hx: Math.round(fx * 2) / 2, hy: Math.round(fy * 2) / 2 };
    }

    /* ---------- symmetry ---------- */
    symOps() {
      const p = this.pattern, W = p.width, H = p.height;
      const id = { cell: (x, y) => [x, y], pt: (x, y) => [x, y], perm: [0, 1, 2, 3], swap: false };
      const h = { cell: (x, y) => [W - 1 - x, y], pt: (x, y) => [W - x, y], perm: [1, 0, 3, 2], swap: true };
      const v = { cell: (x, y) => [x, H - 1 - y], pt: (x, y) => [x, H - y], perm: [2, 3, 0, 1], swap: true };
      const hv = { cell: (x, y) => [W - 1 - x, H - 1 - y], pt: (x, y) => [W - x, H - y], perm: [3, 2, 1, 0], swap: false };
      const ops = [id];
      const s = this.symmetry;
      if (s === 'h' || s === 'quad' || s === 'eight') ops.push(h);
      if (s === 'v' || s === 'quad' || s === 'eight') ops.push(v);
      if (s === 'quad' || s === 'eight') ops.push(hv);
      if (s === 'eight') {
        const cx = (W - 1) / 2, cy = (H - 1) / 2, pcx = W / 2, pcy = H / 2;
        const t = { cell: (x, y) => [Math.round(cx + (y - cy)), Math.round(cy + (x - cx))], pt: (x, y) => [pcx + (y - pcy), pcy + (x - pcx)], perm: [0, 2, 1, 3], swap: false };
        [id, h, v, hv].forEach(o => ops.push({
          cell: (x, y) => { const a = t.cell(x, y); return o.cell(a[0], a[1]); },
          pt: (x, y) => { const a = t.pt(x, y); return o.pt(a[0], a[1]); },
          perm: t.perm.map(c => o.perm[c]), swap: o.swap
        }));
      }
      return ops;
    }
    paintCell(x, y, corner, erase) {
      const p = this.pattern;
      const seen = new Set();
      for (const op of this.symOps()) {
        const [tx, ty] = op.cell(x, y);
        const key = tx + ',' + ty + ',' + op.perm[corner];
        if (seen.has(key) || !p.inside(tx, ty)) continue;
        seen.add(key);
        if (erase) { this._eraseAt(tx, ty); continue; }
        if (this.stitchType === 'full' || !this.ci) { p.setFull(tx, ty, this.ci); continue; }
        let slot;
        if (this.stitchType === 'half1' || this.stitchType === 'half2') {
          let k = this.stitchType === 'half1' ? 0 : 1; if (op.swap) k = 1 - k; slot = k;
        } else slot = SLOT[this.stitchType](op.perm[corner]);
        p.setPart(tx, ty, slot, this.ci);
      }
    }
    _eraseAt(x, y) {
      const p = this.pattern;
      p.clearCell(x, y);
      p.lines = p.lines.filter(l => { const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2; return !(mx >= x && mx <= x + 1 && my >= y && my <= y + 1); });
      p.knots = p.knots.filter(k => !(k.x >= x && k.x <= x + 1 && k.y >= y && k.y <= y + 1));
    }
    _ensureColor() {
      if (!this.ci) { this.emit('needcolor'); return false; }
      return true;
    }

    /* ---------- shapes ---------- */
    lineCells(x0, y0, x1, y1) {
      const out = []; let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
      for (;;) { out.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
      return out;
    }
    shapeCells(tool, a, b) {
      const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
      const out = [];
      if (tool === 'line') return this.lineCells(a.x, a.y, b.x, b.y);
      if (tool === 'rect' || tool === 'rectf') {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
          if (tool === 'rectf' || x === x0 || x === x1 || y === y0 || y === y1) out.push([x, y]);
        return out;
      }
      // ellipse
      const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2, rx = (x1 - x0 + 1) / 2, ry = (y1 - y0 + 1) / 2;
      const inside = (x, y) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1.0001; };
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!inside(x, y)) continue;
        if (tool === 'ellipsef' || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) out.push([x, y]);
      }
      return out;
    }
    fill(x, y, global) {
      const p = this.pattern;
      if (!p.inside(x, y)) return;
      const target = p.cellColor(x, y);
      if (target === this.ci && p.full[p.idx(x, y)] === this.ci) return;
      this.snapshot();
      const paint = (cx, cy) => { const saveSym = this.symmetry; this.symmetry = 'none'; this.paintCell(cx, cy, 0, false); this.symmetry = saveSym; };
      if (global) {
        for (let yy = 0; yy < p.height; yy++) for (let xx = 0; xx < p.width; xx++) if (p.cellColor(xx, yy) === target) paint(xx, yy);
      } else {
        const seen = new Uint8Array(p.width * p.height), stack = [[x, y]];
        while (stack.length) {
          const [cx, cy] = stack.pop();
          if (!p.inside(cx, cy)) continue;
          const i = p.idx(cx, cy);
          if (seen[i] || p.cellColor(cx, cy) !== target) continue;
          seen[i] = 1;
          for (const op of this.symOps()) { const [tx, ty] = op.cell(cx, cy); if (p.inside(tx, ty)) paint(tx, ty); }
          stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
        }
      }
      this.changed();
    }

    /* ---------- selection & clipboard ---------- */
    copySelection(cut) {
      const s = this.selection; if (!s) return;
      const p = this.pattern;
      const clip = { w: s.w, h: s.h, cells: [], lines: [], knots: [], palette: p.palette.map(e => Object.assign({}, e)) };
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const gx = s.x + x, gy = s.y + y; if (!p.inside(gx, gy)) continue;
        const i = p.idx(gx, gy), part = p.parts.get(i);
        if (p.full[i] || part) clip.cells.push([x, y, p.full[i], part ? part.slice() : null]);
      }
      const inSel = (x, y) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
      p.lines.forEach(l => { if (inSel(l.x1, l.y1) && inSel(l.x2, l.y2)) clip.lines.push({ ...l, x1: l.x1 - s.x, x2: l.x2 - s.x, y1: l.y1 - s.y, y2: l.y2 - s.y }); });
      p.knots.forEach(k => { if (inSel(k.x, k.y)) clip.knots.push({ ...k, x: k.x - s.x, y: k.y - s.y }); });
      this.clip = clip;
      if (cut) this.deleteSelection();
    }
    deleteSelection() {
      if (!this.selection) return;
      this.snapshot();
      this._clearSelection();
      this.changed();
    }
    _clearSelection() {
      const s = this.selection, p = this.pattern;
      for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) p.clearCell(x, y);
      const inSel = (x, y) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
      p.lines = p.lines.filter(l => !(inSel(l.x1, l.y1) && inSel(l.x2, l.y2)));
      p.knots = p.knots.filter(k => !inSel(k.x, k.y));
    }
    startPaste() { if (!this.clip) return; this.pasting = true; this.setTool('select', true); this.redraw(); }
    stampClip(ax, ay, noSnapshot) {
      const c = this.clip, p = this.pattern; if (!c) return;
      if (!noSnapshot) this.snapshot();
      const map = [0]; c.palette.forEach(e => map.push(p.addColor(e.dmc, e)));
      c.cells.forEach(([x, y, f, part]) => {
        const gx = ax + x, gy = ay + y; if (!p.inside(gx, gy)) return;
        if (f) p.setFull(gx, gy, map[f]);
        else if (part) { p.clearCell(gx, gy); part.forEach((v, k) => { if (v) p.setPart(gx, gy, k, map[v]); }); }
      });
      c.lines.forEach(l => p.lines.push({ ...l, c: map[l.c], x1: l.x1 + ax, x2: l.x2 + ax, y1: l.y1 + ay, y2: l.y2 + ay }));
      c.knots.forEach(k => p.knots.push({ ...k, c: map[k.c], x: k.x + ax, y: k.y + ay }));
      this.selection = { x: ax, y: ay, w: c.w, h: c.h };
      this.changed(true);
    }
    flipClip(kind) {
      const c = this.clip; if (!c) return;
      const perm = kind === 'h' ? [1, 0, 3, 2] : [2, 3, 0, 1];
      c.cells = c.cells.map(([x, y, f, part]) => {
        let np = null;
        if (part) { np = new Int16Array(14); np[0] = part[1]; np[1] = part[0]; for (const b of [2, 6, 10]) for (let k = 0; k < 4; k++) np[b + perm[k]] = part[b + k]; }
        return kind === 'h' ? [c.w - 1 - x, y, f, np] : [x, c.h - 1 - y, f, np];
      });
      c.lines.forEach(l => { if (kind === 'h') { l.x1 = c.w - l.x1; l.x2 = c.w - l.x2; } else { l.y1 = c.h - l.y1; l.y2 = c.h - l.y2; } });
      c.knots.forEach(k => { if (kind === 'h') k.x = c.w - k.x; else k.y = c.h - k.y; });
      this.redraw();
    }
    // Flip the floating paste, or the selected area in place (one undo step). kind: 'h' left/right, 'v' top/bottom.
    flipSelection(kind) {
      if (this.pasting) { this.flipClip(kind); return true; }
      const s = this.selection; if (!s) return false;
      const saved = this.clip;
      this.copySelection(false);
      this.flipClip(kind);
      this.snapshot();
      this._clearSelection();
      this.stampClip(s.x, s.y, true);
      this.clip = saved;
      return true;
    }

    /* ---------- text ---------- */
    textCellsAt(x, y) {
      const t = CS.textCells(this.textOpts.text, this.textOpts.font, 1), s = this.textOpts.scale || 1;
      const out = [];
      t.cells.forEach(([cx, cy]) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) out.push([x + cx * s + i, y + cy * s + j]); });
      return out;
    }

    setTool(t, keepPaste) {
      this.tool = t; this.chain = null; this.drag = null;
      if (!keepPaste) this.pasting = false;
      if (t !== 'select' && !keepPaste) this.selection = null;
      this.canvas.style.cursor = t === 'hand' ? 'grab' : 'crosshair';
      this.redraw(); this.emit('tool', t);
    }

    /* ---------- events ---------- */
    _bind() {
      const cv = this.canvas;
      cv.addEventListener('contextmenu', e => e.preventDefault());
      cv.addEventListener('pointerdown', e => this._down(e));
      cv.addEventListener('pointermove', e => this._move(e));
      window.addEventListener('pointerup', e => this._up(e));
      cv.addEventListener('pointerleave', () => { this.hover = null; this.redraw(); this.emit('hover', null); });
      cv.addEventListener('dblclick', () => { if (this.chain) { this.chain = null; this.redraw(); } });
      cv.addEventListener('wheel', e => {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) { const r = cv.getBoundingClientRect(); this.zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top); }
        else { this.panX -= e.deltaX; this.panY -= e.deltaY; this.redraw(); }
      }, { passive: false });
      cv.addEventListener('keydown', e => this._key(e));
    }
    _key(e) {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); this.redo(); }
      else if (mod && e.key.toLowerCase() === 'c') { e.preventDefault(); this.copySelection(false); }
      else if (mod && e.key.toLowerCase() === 'x') { e.preventDefault(); this.copySelection(true); }
      else if (mod && e.key.toLowerCase() === 'v') { e.preventDefault(); this.startPaste(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (this.selection) { e.preventDefault(); this.deleteSelection(); } }
      else if (e.key === 'Escape') { this.chain = null; this.pasting = false; this.selection = null; this.redraw(); }
      else if (!mod && !e.altKey && e.key.toLowerCase() === 'f' && (this.selection || this.pasting)) { e.preventDefault(); this.flipSelection(e.shiftKey ? 'v' : 'h'); }
      else if (e.key === '+' || e.key === '=') this.zoomAt(1.25);
      else if (e.key === '-') this.zoomAt(0.8);
      else this.emit('key', e);
    }
    _down(e) {
      if (!this.pattern) return;
      this.canvas.focus();
      const g = this.toGrid(e);
      if (e.button === 1 || this.tool === 'hand' || (e.button === 0 && this.spaceDown)) {
        this.drag = { pan: true, sx: e.clientX, sy: e.clientY, px: this.panX, py: this.panY };
        this.canvas.style.cursor = 'grabbing'; return;
      }
      if (e.button === 2) { // right click: end chain / eyedropper
        if (this.chain) { this.chain = null; this.redraw(); return; }
        const c = this.pattern.cellColor(g.x, g.y); if (c > 0) { this.ci = c; this.emit('color', c); }
        return;
      }
      this.canvas.setPointerCapture(e.pointerId);
      const p = this.pattern, t = this.tool;
      if (this.pasting) { this.stampClip(g.x - Math.floor(this.clip.w / 2), g.y - Math.floor(this.clip.h / 2)); this.pasting = false; this.redraw(); return; }
      if (t === 'picker') { const c = p.cellColor(g.x, g.y); if (c > 0) { this.ci = c; this.emit('color', c); } return; }
      if (t === 'pencil' || t === 'eraser') {
        if (t === 'pencil' && !this._ensureColor()) return;
        this.snapshot();
        this.drag = { paint: true, last: g };
        this.paintCell(g.x, g.y, g.corner, t === 'eraser' || e.altKey);
        this.changed(); return;
      }
      if (t === 'fill') { if (this._ensureColor()) this.fill(g.x, g.y, e.shiftKey); return; }
      if (['line', 'rect', 'rectf', 'ellipse', 'ellipsef'].includes(t)) { if (this._ensureColor()) this.drag = { shape: t, a: g, b: g }; return; }
      if (t === 'select') {
        const s = this.selection;
        if (s && g.x >= s.x && g.x < s.x + s.w && g.y >= s.y && g.y < s.y + s.h) {
          // move selection contents
          this.copySelection(true); this.drag = { moveSel: true, a: g, ox: s.x, oy: s.y }; this.pasting = false;
          return;
        }
        this.drag = { select: true, a: g, b: g }; this.selection = null; return;
      }
      if (t === 'text') { if (!this._ensureColor()) return; this.snapshot(); this.textCellsAt(g.x, g.y - 3).forEach(([x, y]) => { if (p.inside(x, y)) p.setFull(x, y, this.ci); }); this.changed(); return; }
      if (t === 'knot' || t === 'bead') {
        if (!this._ensureColor()) return;
        this.snapshot();
        const pts = this.symOps().map(op => op.pt(g.hx, g.hy));
        const seen = new Set();
        pts.forEach(([x, y]) => {
          const k = x + ',' + y; if (seen.has(k)) return; seen.add(k);
          const ex = p.knots.findIndex(q => q.x === x && q.y === y);
          if (ex >= 0) p.knots.splice(ex, 1);
          else p.knots.push({ x, y, c: this.ci, type: t === 'bead' ? 'bead' : 'french' });
        });
        this.changed(); return;
      }
      if (t === 'backstitch' || t === 'straight' || t === 'daisy') {
        if (!this._ensureColor()) return;
        this.drag = { line: true, a: { x: g.hx, y: g.hy }, moved: false };
        if (!this.chain) this.chain = { x: g.hx, y: g.hy };
        return;
      }
    }
    _move(e) {
      if (!this.pattern) return;
      const g = this.toGrid(e);
      if (this.drag && this.drag.pan) { this.panX = this.drag.px + e.clientX - this.drag.sx; this.panY = this.drag.py + e.clientY - this.drag.sy; this.redraw(); return; }
      const changedCell = !this.hover || this.hover.x !== g.x || this.hover.y !== g.y || this.hover.hx !== g.hx || this.hover.hy !== g.hy || this.hover.corner !== g.corner;
      this.hover = g;
      if (changedCell) this.emit('hover', g);
      if (this.drag && this.drag.paint) {
        const l = this.drag.last;
        const cells = this.lineCells(l.x, l.y, g.x, g.y);
        cells.forEach(([x, y]) => this.paintCell(x, y, g.corner, this.tool === 'eraser' || e.altKey));
        this.drag.last = g; this.changed(); return;
      }
      if (this.drag && (this.drag.shape || this.drag.select)) { this.drag.b = g; this.redraw(); return; }
      if (this.drag && this.drag.moveSel) { this.drag.b = g; this.redraw(); return; }
      if (this.drag && this.drag.line) { if (g.hx !== this.drag.a.x || g.hy !== this.drag.a.y) this.drag.moved = true; }
      if (changedCell) this.redraw();
    }
    _up(e) {
      if (!this.drag || !this.pattern) return;
      const d = this.drag; this.drag = null;
      const p = this.pattern;
      if (d.pan) { this.canvas.style.cursor = this.tool === 'hand' ? 'grab' : 'crosshair'; return; }
      if (d.paint) { this.emit('change', { structural: true }); return; }
      const g = e && e.clientX != null ? this.toGrid(e) : (this.hover || d.a);
      if (d.shape) {
        this.snapshot();
        this.shapeCells(d.shape, d.a, d.b).forEach(([x, y]) => this.paintCell(x, y, 0, false));
        this.changed(true); return;
      }
      if (d.select) {
        const a = d.a, b = d.b;
        const x0 = Math.max(0, Math.min(a.x, b.x)), y0 = Math.max(0, Math.min(a.y, b.y));
        const x1 = Math.min(p.width - 1, Math.max(a.x, b.x)), y1 = Math.min(p.height - 1, Math.max(a.y, b.y));
        this.selection = x1 >= x0 && y1 >= y0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : null;
        this.emit('selection', this.selection); this.redraw(); return;
      }
      if (d.moveSel) {
        const b = d.b || d.a;
        // the cut already pushed one undo snapshot; merge by popping the stamp's snapshot afterwards
        const before = this.undoStack.length;
        this.stampClip(d.ox + b.x - d.a.x, d.oy + b.y - d.a.y);
        if (this.undoStack.length > before) this.undoStack.pop();
        return;
      }
      if (d.line) {
        const end = { x: g.hx, y: g.hy };
        const start = d.moved ? d.a : this.chain;
        if (start && (start.x !== end.x || start.y !== end.y)) {
          this.snapshot();
          const seen = new Set();
          for (const op of this.symOps()) {
            const [x1, y1] = op.pt(start.x, start.y), [x2, y2] = op.pt(end.x, end.y);
            const key = [x1, y1, x2, y2].join(','); if (seen.has(key)) continue; seen.add(key);
            p.lines.push({ x1, y1, x2, y2, c: this.ci, type: this.tool === 'backstitch' ? 'back' : this.tool });
          }
          this.chain = this.tool === 'backstitch' ? end : null;
          this.changed(true);
        }
      }
    }

    /* ---------- drawing ---------- */
    redraw() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = 0; this._draw(); });
    }
    _draw() {
      const ctx = this.ctx, p = this.pattern, s = this.cell;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = '#E9E4DA'; ctx.fillRect(0, 0, this.W, this.H);
      if (!p) return;
      const ox = RULER + this.panX, oy = RULER + this.panY;
      const x0 = Math.max(0, Math.floor(-(ox - RULER) / s)), y0 = Math.max(0, Math.floor(-(oy - RULER) / s));
      const x1 = Math.min(p.width, Math.ceil((this.W - ox) / s)), y1 = Math.min(p.height, Math.ceil((this.H - oy) / s));
      ctx.save();
      ctx.beginPath(); ctx.rect(RULER, RULER, this.W - RULER, this.H - RULER); ctx.clip();
      ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#fff'; ctx.fillRect(ox, oy, p.width * s, p.height * s);
      ctx.shadowBlur = 0;
      if (x1 > x0 && y1 > y0) {
        CS.renderPattern(ctx, p, { cell: s, mode: this.mode, ox, oy, x0, y0, x1, y1, grid: this.showGrid, center: this.showGrid, highlight: this.highlight });
      }
      this._drawHoopGuide(ctx, ox, oy);
      this._drawOverlay(ctx, ox, oy);
      ctx.restore();
      this._drawRulers(ctx, ox, oy, x0, y0, x1, y1);
    }
    _drawHoopGuide(ctx, ox, oy) {
      if (!this.showHoop) return;
      const p = this.pattern, s = this.cell;
      const cap = CS.hoopCapacity(p.hoop, p.fabricId), full = p.hoop * CS.getFabric(p.fabricId).spi;
      const cx = ox + p.width * s / 2, cy = oy + p.height * s / 2;
      ctx.setLineDash([6, 4]); ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(160,110,60,0.9)'; ctx.beginPath(); ctx.arc(cx, cy, full * s / 2, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(160,110,60,0.45)'; ctx.beginPath(); ctx.arc(cx, cy, cap * s / 2, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    _drawOverlay(ctx, ox, oy) {
      const s = this.cell, p = this.pattern, g = this.hover;
      const hex = this.ci ? p.colorHex(this.ci) : '#000';
      const cellsPreview = (cells, alpha) => {
        ctx.globalAlpha = alpha; ctx.fillStyle = hex;
        cells.forEach(([x, y]) => { if (p.inside(x, y)) ctx.fillRect(ox + x * s, oy + y * s, s, s); });
        ctx.globalAlpha = 1;
      };
      // symmetry axes
      if (this.symmetry !== 'none') {
        ctx.strokeStyle = 'rgba(40,120,220,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath();
        if (this.symmetry !== 'v') { ctx.moveTo(ox + p.width * s / 2, oy); ctx.lineTo(ox + p.width * s / 2, oy + p.height * s); }
        if (this.symmetry !== 'h') { ctx.moveTo(ox, oy + p.height * s / 2); ctx.lineTo(ox + p.width * s, oy + p.height * s / 2); }
        if (this.symmetry === 'eight') { ctx.moveTo(ox, oy); ctx.lineTo(ox + p.width * s, oy + p.height * s); ctx.moveTo(ox + p.width * s, oy); ctx.lineTo(ox, oy + p.height * s); }
        ctx.stroke(); ctx.setLineDash([]);
      }
      if (this.drag && this.drag.shape) {
        const cells = [];
        this.shapeCells(this.drag.shape, this.drag.a, this.drag.b).forEach(([x, y]) => this.symOps().forEach(op => cells.push(op.cell(x, y))));
        cellsPreview(cells, 0.6);
      }
      const sel = this.drag && this.drag.select ? (() => { const a = this.drag.a, b = this.drag.b; return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 }; })() : this.selection;
      if (sel && !(this.drag && this.drag.moveSel)) {
        ctx.strokeStyle = '#1d6fe0'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
        ctx.strokeRect(ox + sel.x * s, oy + sel.y * s, sel.w * s, sel.h * s); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(29,111,224,0.08)'; ctx.fillRect(ox + sel.x * s, oy + sel.y * s, sel.w * s, sel.h * s);
      }
      // paste / move preview
      let clipAt = null;
      if (this.pasting && g && this.clip) clipAt = [g.x - Math.floor(this.clip.w / 2), g.y - Math.floor(this.clip.h / 2)];
      if (this.drag && this.drag.moveSel && this.clip) { const b = this.drag.b || this.drag.a; clipAt = [this.drag.ox + b.x - this.drag.a.x, this.drag.oy + b.y - this.drag.a.y]; }
      if (clipAt) {
        const c = this.clip;
        ctx.globalAlpha = 0.75;
        c.cells.forEach(([x, y, f, part]) => {
          const ci = f || (part ? part.find(v => v) : 0); const e = c.palette[ci - 1]; if (!e) return;
          ctx.fillStyle = (CS.DMC.get(e.dmc) || { hex: '#888' }).hex;
          ctx.fillRect(ox + (clipAt[0] + x) * s, oy + (clipAt[1] + y) * s, s, s);
        });
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#1d6fe0'; ctx.lineWidth = 2; ctx.strokeRect(ox + clipAt[0] * s, oy + clipAt[1] * s, c.w * s, c.h * s);
      }
      if (!g) return;
      const t = this.tool;
      if (t === 'text') cellsPreview(this.textCellsAt(g.x, g.y - 3), 0.55);
      if (t === 'pencil' || t === 'eraser') {
        ctx.strokeStyle = t === 'eraser' ? '#d33' : '#1d6fe0'; ctx.lineWidth = 2;
        this.symOps().forEach(op => { const [x, y] = op.cell(g.x, g.y); ctx.strokeRect(ox + x * s + 1, oy + y * s + 1, s - 2, s - 2); });
        if (t === 'pencil' && this.stitchType !== 'full' && this.stitchType !== 'half1' && this.stitchType !== 'half2') {
          const cx = g.corner & 1, cy = g.corner >> 1;
          ctx.fillStyle = 'rgba(29,111,224,0.35)'; ctx.fillRect(ox + (g.x + cx / 2) * s, oy + (g.y + cy / 2) * s, s / 2, s / 2);
        }
      }
      if (['backstitch', 'straight', 'daisy', 'knot', 'bead'].includes(t)) {
        ctx.fillStyle = '#1d6fe0'; ctx.beginPath(); ctx.arc(ox + g.hx * s, oy + g.hy * s, Math.max(3, s * 0.15), 0, Math.PI * 2); ctx.fill();
        const start = this.drag && this.drag.line && this.drag.moved ? this.drag.a : this.chain;
        if (start && t !== 'knot' && t !== 'bead') {
          ctx.strokeStyle = hex; ctx.globalAlpha = 0.8; ctx.lineWidth = Math.max(2, s * 0.15); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ox + start.x * s, oy + start.y * s); ctx.lineTo(ox + g.hx * s, oy + g.hy * s); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
    }
    _drawRulers(ctx, ox, oy, x0, y0, x1, y1) {
      const s = this.cell, p = this.pattern;
      ctx.fillStyle = '#F7F4EE'; ctx.fillRect(0, 0, this.W, RULER); ctx.fillRect(0, 0, RULER, this.H);
      ctx.strokeStyle = '#C9C1B2'; ctx.beginPath(); ctx.moveTo(0, RULER + 0.5); ctx.lineTo(this.W, RULER + 0.5); ctx.moveTo(RULER + 0.5, 0); ctx.lineTo(RULER + 0.5, this.H); ctx.stroke();
      ctx.fillStyle = '#6B6255'; ctx.font = '10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const step = s >= 8 ? 10 : (s >= 4 ? 20 : 50);
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const X = ox + x * s; if (X > RULER) { ctx.fillText(String(x), X, RULER / 2); ctx.fillRect(X, RULER - 6, 1, 6); } }
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const Y = oy + y * s; if (Y > RULER) { ctx.save(); ctx.translate(RULER / 2, Y); ctx.rotate(-Math.PI / 2); ctx.fillText(String(y), 0, 0); ctx.restore(); ctx.fillRect(RULER - 6, Y, 6, 1); } }
      // center arrows
      ctx.fillStyle = '#D21035';
      const cx = ox + Math.floor(p.width / 2) * s, cy = oy + Math.floor(p.height / 2) * s;
      if (cx > RULER) { ctx.beginPath(); ctx.moveTo(cx - 5, 2); ctx.lineTo(cx + 5, 2); ctx.lineTo(cx, 9); ctx.fill(); }
      if (cy > RULER) { ctx.beginPath(); ctx.moveTo(2, cy - 5); ctx.lineTo(2, cy + 5); ctx.lineTo(9, cy); ctx.fill(); }
      ctx.fillStyle = '#F7F4EE'; ctx.fillRect(0, 0, RULER, RULER);
    }
  }
  CS.Editor = Editor;
})();
