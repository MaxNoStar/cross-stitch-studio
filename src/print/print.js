/* Printable pattern: cover page, thread key, tiled chart pages and an optional actual-size guide.
   Built into #print-root and printed with window.print() (which also offers "Save as PDF"). */
window.CS = window.CS || {};
(function () {
  const PX_PER_IN = 200;       // render resolution for chart images
  const PAGE = { w: 7.7, h: 10.1 }; // printable inches on Letter with 0.4in margins (A4 fits too)

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const toImg = (canvas, widthIn) => { const i = new Image(); i.src = canvas.toDataURL('image/png'); i.style.width = widthIn + 'in'; return i; };

  function tiles(p, tw, th) {
    const cols = Math.ceil(p.width / tw), rows = Math.ceil(p.height / th);
    // spread evenly so the last tile is not a sliver
    const cw = Math.ceil(p.width / cols), rh = Math.ceil(p.height / rows);
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      out.push({ r, c, x0: c * cw, y0: r * rh, x1: Math.min(p.width, (c + 1) * cw), y1: Math.min(p.height, (r + 1) * rh) });
    }
    return { list: out, cols, rows };
  }

  function pageMap(t, cur, sizePx) {
    const c = document.createElement('canvas'), cell = Math.floor(sizePx / Math.max(t.cols, t.rows));
    c.width = t.cols * cell + 2; c.height = t.rows * cell + 2;
    const g = c.getContext('2d');
    g.font = `${Math.max(9, cell * 0.38)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    t.list.forEach((tile, i) => {
      g.fillStyle = cur && tile === cur ? '#333' : '#FFF';
      g.fillRect(1 + tile.c * cell, 1 + tile.r * cell, cell, cell);
      g.strokeStyle = '#333'; g.lineWidth = 1.5; g.strokeRect(1 + tile.c * cell, 1 + tile.r * cell, cell, cell);
      g.fillStyle = cur && tile === cur ? '#FFF' : '#333'; g.fillText(String(i + 1), 1 + tile.c * cell + cell / 2, 1 + tile.r * cell + cell / 2);
    });
    return c;
  }

  function drawTile(p, tile, cellIn, mode, ctxMargin) {
    const s = Math.round(cellIn * PX_PER_IN), R = Math.round(s * 1.6); // ruler space
    const m = ctxMargin;
    const vx0 = Math.max(0, tile.x0 - m), vy0 = Math.max(0, tile.y0 - m), vx1 = Math.min(p.width, tile.x1 + m), vy1 = Math.min(p.height, tile.y1 + m);
    const W = (vx1 - vx0) * s + R * 2, H = (vy1 - vy0) * s + R * 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#FFF'; g.fillRect(0, 0, W, H);
    const ox = R - vx0 * s, oy = R - vy0 * s;
    const rmode = mode === 'bw' ? 'symbol' : mode === 'color' ? 'color' : 'colorsymbol';
    CS.renderPattern(g, p, { cell: s, mode: rmode, ox, oy, x0: vx0, y0: vy0, x1: vx1, y1: vy1, grid: true, fabric: '#FFFFFF' });
    // fade the overlap borrowed from neighbouring pages
    g.fillStyle = 'rgba(255,255,255,0.62)';
    if (tile.x0 > vx0) g.fillRect(ox + vx0 * s, oy + vy0 * s, (tile.x0 - vx0) * s, (vy1 - vy0) * s);
    if (vx1 > tile.x1) g.fillRect(ox + tile.x1 * s, oy + vy0 * s, (vx1 - tile.x1) * s, (vy1 - vy0) * s);
    if (tile.y0 > vy0) g.fillRect(ox + tile.x0 * s, oy + vy0 * s, (tile.x1 - tile.x0) * s, (tile.y0 - vy0) * s);
    if (vy1 > tile.y1) g.fillRect(ox + tile.x0 * s, oy + tile.y1 * s, (tile.x1 - tile.x0) * s, (vy1 - tile.y1) * s);
    // outline of this page's area
    g.strokeStyle = '#000'; g.lineWidth = Math.max(2, s / 8);
    g.strokeRect(ox + tile.x0 * s, oy + tile.y0 * s, (tile.x1 - tile.x0) * s, (tile.y1 - tile.y0) * s);
    // rulers (every 10, absolute stitch numbers)
    g.fillStyle = '#000'; g.font = `${Math.round(s * 0.62)}px sans-serif`; g.textBaseline = 'middle';
    for (let x = Math.ceil(vx0 / 10) * 10; x <= vx1; x += 10) {
      g.textAlign = 'center'; const X = ox + x * s;
      g.fillText(String(x), X, R * 0.45); g.fillText(String(x), X, H - R * 0.45);
      g.fillRect(X - 1, R * 0.8, 2, R * 0.2); g.fillRect(X - 1, H - R, 2, R * 0.2);
    }
    for (let y = Math.ceil(vy0 / 10) * 10; y <= vy1; y += 10) {
      const Y = oy + y * s;
      g.textAlign = 'right'; g.fillText(String(y), R * 0.88, Y);
      g.textAlign = 'left'; g.fillText(String(y), W - R * 0.88, Y);
    }
    // center arrows
    const cx = p.width / 2, cy = p.height / 2;
    g.fillStyle = '#C8102E';
    const tri = (x, y, dir) => {
      const a = s * 0.55; g.beginPath();
      if (dir === 'down') { g.moveTo(x - a, y - a); g.lineTo(x + a, y - a); g.lineTo(x, y + a * 0.2); }
      if (dir === 'up') { g.moveTo(x - a, y + a); g.lineTo(x + a, y + a); g.lineTo(x, y - a * 0.2); }
      if (dir === 'right') { g.moveTo(x - a, y - a); g.lineTo(x - a, y + a); g.lineTo(x + a * 0.2, y); }
      if (dir === 'left') { g.moveTo(x + a, y - a); g.lineTo(x + a, y + a); g.lineTo(x - a * 0.2, y); }
      g.fill();
    };
    if (cx >= vx0 && cx <= vx1) { tri(ox + cx * s, R - s * 0.1, 'down'); tri(ox + cx * s, H - R + s * 0.1, 'up'); }
    if (cy >= vy0 && cy <= vy1) { tri(R - s * 0.1, oy + cy * s, 'right'); tri(W - R + s * 0.1, oy + cy * s, 'left'); }
    return { canvas: c, widthIn: W / PX_PER_IN, heightIn: H / PX_PER_IN };
  }

  function swatchSymbol(p, ci, mode) {
    const c = document.createElement('canvas'); c.width = c.height = 44;
    const g = c.getContext('2d');
    const hex = p.colorHex(ci);
    g.fillStyle = mode === 'bw' ? '#FFF' : hex; g.fillRect(0, 0, 44, 44);
    g.strokeStyle = '#000'; g.lineWidth = 2; g.strokeRect(1, 1, 42, 42);
    g.fillStyle = mode === 'bw' ? '#000' : (CS.Color.luminance(hex) > 0.55 ? '#000' : '#FFF');
    g.font = '30px "Segoe UI Symbol","Apple Symbols","DejaVu Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (mode !== 'color') g.fillText(CS.symbolFor(ci), 22, 23);
    const i = new Image(); i.src = c.toDataURL(); i.className = 'key-sw'; return i;
  }

  function header(p, sub) {
    return el('div', 'pp-head', `<span class="pp-title">${esc(p.title || 'Untitled')}</span><span class="pp-sub">${esc(sub)}</span>`);
  }

  function coverPage(p, opts, t) {
    const pg = el('section', 'pp pp-cover');
    const f = CS.getFabric(p.fabricId), fc = CS.getFabricColor(p.fabricColor);
    const fin = p.finishedSize();
    const fmtIn = v => v < 2 ? v.toFixed(2) : v.toFixed(1);
    const cut = p.hoop < 3 ? { w: Math.max(fin.w + 3, p.hoop + 3), h: Math.max(fin.h + 3, p.hoop + 3) } : { w: Math.max(fin.w + 6, p.hoop + 4), h: Math.max(fin.h + 6, p.hoop + 4) };
    pg.appendChild(el('h1', null, esc(p.title || 'Untitled')));
    pg.appendChild(el('div', 'pp-brand', 'Cross Stitch Studio pattern'));
    // preview
    const maxIn = 5.2, s = Math.max(1, Math.floor(maxIn * PX_PER_IN / Math.max(p.width, p.height)));
    const c = document.createElement('canvas'); c.width = p.width * s; c.height = p.height * s;
    const g = c.getContext('2d');
    CS.renderPattern(g, p, { cell: s, mode: s >= 6 ? 'realistic' : 'color' });
    const prev = el('div', 'pp-preview');
    prev.appendChild(toImg(c, c.width >= c.height ? maxIn : maxIn * c.width / c.height));
    pg.appendChild(prev);
    const st = p.stats(), stitches = st.reduce((a, e) => a + e.total, 0), colors = st.filter(e => e.total || e.lines || e.knots || e.beads).length;
    const rows = [
      ['Design size', `${p.width} × ${p.height} stitches`],
      ['Fabric', `${f.name}, ${fc.name}`],
      ['Finished size', `${fmtIn(fin.w)}" × ${fmtIn(fin.h)}"  (${(fin.w * 2.54).toFixed(1)} × ${(fin.h * 2.54).toFixed(1)} cm)`],
      ['Hoop', `${p.hoop}" hoop`],
      ['Cut fabric to', `at least ${Math.ceil(cut.w)}" × ${Math.ceil(cut.h)}"  (${Math.ceil(cut.w * 2.54)} × ${Math.ceil(cut.h * 2.54)} cm)`],
      ['Stitches', `${stitches.toLocaleString()} stitches, ${colors} colors`],
      ['Strands', `${f.strands} strands for cross stitches, 1 for backstitch, unless the key says otherwise`],
      ['Chart', `${t.list.length} chart page${t.list.length > 1 ? 's' : ''} (${t.cols} across × ${t.rows} down)`]
    ];
    const tb = el('table', 'pp-info');
    rows.forEach(([a, b]) => tb.appendChild(el('tr', null, `<th>${a}</th><td>${esc(b)}</td>`)));
    pg.appendChild(tb);
    const tips = el('div', 'pp-tips', `<b>Getting started:</b> fold the fabric in half both ways to find the center, and start stitching at the center of the chart (marked with red arrows). Each square on the chart is one stitch. Bold lines are every 10 stitches. Faded rows at the edge of a chart page repeat stitches from the next page so you can line them up.`);
    pg.appendChild(tips);
    if (t.list.length > 1) { const pm = el('div', 'pp-map', '<div class="pp-maplabel">Page map</div>'); const mc = pageMap(t, null, 360); pm.appendChild(toImg(mc, mc.width / 200)); pg.appendChild(pm); }
    return pg;
  }

  function keyPages(p, opts) {
    const st = p.stats().filter(e => e.total || e.lines || e.knots || e.beads);
    const pages = [], perPage = 22;
    for (let i = 0; i < Math.max(1, st.length); i += perPage) {
      const pg = el('section', 'pp pp-key');
      pg.appendChild(header(p, 'Thread key' + (st.length > perPage ? ` (${i / perPage + 1})` : '')));
      const tb = el('table', 'key-table');
      tb.appendChild(el('tr', null, '<th>Symbol</th><th>DMC</th><th>Color name</th><th>Strands</th><th>Stitches</th><th>Skeins</th>'));
      st.slice(i, i + perPage).forEach(e => {
        const pe = p.palette[e.ci - 1], t = CS.DMC.get(pe.dmc), b = pe.blend ? CS.DMC.get(pe.blend) : null;
        const tr = el('tr');
        const td = el('td', 'key-sym'); td.appendChild(swatchSymbol(p, e.ci, opts.mode)); tr.appendChild(td);
        const kinds = [];
        if (e.full) kinds.push(`${e.full} full`);
        if (e.half) kinds.push(`${e.half} half`);
        if (e.three) kinds.push(`${e.three} ¾`);
        if (e.quarter) kinds.push(`${e.quarter} ¼`);
        if (e.petite) kinds.push(`${e.petite} petite`);
        if (e.lines) kinds.push(`backstitch ${e.backLen.toFixed(0)} st long`);
        if (e.knots) kinds.push(`${e.knots} French knot${e.knots > 1 ? 's' : ''}`);
        if (e.beads) kinds.push(`${e.beads} bead${e.beads > 1 ? 's' : ''}`);
        const name = (t ? t.name : '') + (b ? ` + ${pe.blend} ${b.name} (blend, 1 strand each)` : '') + (t && t.kind === 'metallic' ? ' (Light Effects)' : t && t.kind === 'variegated' ? ' (variegated)' : '');
        const strands = (e.total ? pe.strands + (b ? ' (1+1)' : '') : '') + (e.lines ? (e.total ? ' / ' : '') + pe.bsStrands + ' bs' : '');
        tr.innerHTML += `<td class="key-dmc">${esc(pe.dmc)}${b ? '<br>' + esc(pe.blend) : ''}</td><td>${esc(name)}</td><td>${esc(strands || pe.strands)}</td><td class="key-n">${esc(kinds.join(', '))}</td><td class="key-n">${e.skeins || 1}</td>`;
        tb.appendChild(tr);
      });
      pg.appendChild(tb);
      if (i === 0) pg.appendChild(el('p', 'pp-note', 'Skein counts are estimates for one 8 m skein of 6-strand floss and include a little extra for starting and finishing. Backstitch lines are drawn on the chart as lines; French knots as dots.'));
      pages.push(pg);
    }
    return pages;
  }

  function chartPages(p, opts, t) {
    const cellIn = opts.big ? 0.17 : 0.135;
    return t.list.map((tile, i) => {
      const pg = el('section', 'pp pp-chart');
      const h = header(p, `Chart page ${i + 1} of ${t.list.length}  ·  stitches ${tile.x0 + 1}–${tile.x1} across, ${tile.y0 + 1}–${tile.y1} down`);
      if (t.list.length > 1) { const mc = pageMap(t, tile, 90); const im = toImg(mc, 0.55); im.className = 'pp-minimap'; h.appendChild(im); }
      pg.appendChild(h);
      const d = drawTile(p, tile, cellIn, opts.mode, t.list.length > 1 ? 2 : 0);
      let wIn = d.widthIn, hIn = d.heightIn;
      const k = Math.min(1, PAGE.w / wIn, (PAGE.h - 0.6) / hIn);
      pg.appendChild(toImg(d.canvas, wIn * k));
      return pg;
    });
  }

  function actualSizePages(p) {
    const f = CS.getFabric(p.fabricId), inPerSt = 1 / f.spi;
    const wIn = p.width * inPerSt, hIn = p.height * inPerSt;
    const s = Math.max(2, Math.round(inPerSt * PX_PER_IN * 2)); // px per stitch
    const pages = [];
    const cols = Math.ceil(wIn / PAGE.w), rows = Math.ceil(hIn / (PAGE.h - 0.5));
    const stPerPageX = Math.ceil(p.width / cols), stPerPageY = Math.ceil(p.height / rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x0 = c * stPerPageX, y0 = r * stPerPageY, x1 = Math.min(p.width, x0 + stPerPageX), y1 = Math.min(p.height, y0 + stPerPageY);
      const cv = document.createElement('canvas'); cv.width = (x1 - x0) * s; cv.height = (y1 - y0) * s;
      const g = cv.getContext('2d');
      CS.renderPattern(g, p, { cell: s, mode: 'color', ox: -x0 * s, oy: -y0 * s, x0, y0, x1, y1 });
      // hoop outline when the whole thing is on one page
      if (rows * cols === 1) {
        g.strokeStyle = 'rgba(120,80,40,0.7)'; g.setLineDash([12, 8]); g.lineWidth = 3;
        g.beginPath(); g.arc(cv.width / 2, cv.height / 2, Math.min(p.hoop * f.spi / 2 * s, Math.hypot(cv.width, cv.height)), 0, Math.PI * 2); g.stroke();
      }
      const pg = el('section', 'pp pp-actual');
      pg.appendChild(header(p, `Actual size guide${rows * cols > 1 ? ` (part ${r * cols + c + 1} of ${rows * cols}, tape together)` : ''}  ·  print at 100% scale`));
      pg.appendChild(toImg(cv, (x1 - x0) * inPerSt));
      pages.push(pg);
    }
    return pages;
  }

  /* opts: mode 'bw'|'colorsymbol'|'color', cover, key, chart, actual, big */
  CS.Print = {
    build(p, opts) {
      opts = Object.assign({ mode: 'colorsymbol', cover: true, key: true, chart: true, actual: false, big: false }, opts);
      let root = document.getElementById('print-root');
      if (!root) { root = el('div'); root.id = 'print-root'; document.body.appendChild(root); }
      root.innerHTML = '';
      const tw = opts.big ? 40 : 50, th = opts.big ? 52 : 65;
      const t = tiles(p, tw, th);
      if (opts.cover) root.appendChild(coverPage(p, opts, t));
      if (opts.key) keyPages(p, opts).forEach(x => root.appendChild(x));
      if (opts.chart) chartPages(p, opts, t).forEach(x => root.appendChild(x));
      if (opts.actual) actualSizePages(p).forEach(x => root.appendChild(x));
      return { root, pages: root.children.length };
    },
    async print(p, opts) {
      const { root } = this.build(p, opts);
      await Promise.all([...root.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : null));
      const prevTitle = document.title; document.title = (p.title || 'Pattern') + ' - cross stitch pattern';
      window.print();
      setTimeout(() => { document.title = prevTitle; }, 500);
    },
    pageCount(p, big) { return tiles(p, big ? 40 : 50, big ? 52 : 65).list.length; }
  };
})();
