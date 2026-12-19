/* Cross Stitch Studio: application wiring */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const h = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) Object.entries(attrs).forEach(([k, v]) => { if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); }); if (html != null) e.innerHTML = html; return e; };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter', 'holiday', 'everyday'];
  const seasonLabel = id => (CS.SEASONS.find(s => s.id === id) || { label: id }).label;

  /* ---------------- storage ---------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Could not save in this browser (storage is full or blocked). Use Export to keep a copy.'); return false; } }
  };
  const prefs = Object.assign({ hoop: 6, fabricId: 'aida14', fabricColor: 'white', chartMode: 'colorsymbol' }, store.get('css.prefs', {}));
  const savePrefs = () => store.set('css.prefs', prefs);
  /* how charts are drawn on screen; remembered and shared by the Designer, library chart and photo preview */
  const CHART_MODES = [['colorsymbol', 'Color + symbols'], ['symbol', 'Symbols only (black & white)'], ['color', 'Color blocks'], ['realistic', 'Realistic stitches']];
  if (!CHART_MODES.some(m => m[0] === prefs.chartMode)) prefs.chartMode = 'colorsymbol';
  const setChartMode = m => {
    prefs.chartMode = m; savePrefs();
    $$('select.chart-mode').forEach(sel => { sel.value = m; });
    if (editor.mode !== m) { editor.mode = m; editor.redraw(); }
  };

  /* ---------------- small UI helpers ---------------- */
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); }
  function download(name, data) {
    const a = document.createElement('a');
    a.href = typeof data === 'string' ? data : URL.createObjectURL(data);
    a.download = name.replace(/[\\/:*?"<>|]+/g, '_');
    document.body.appendChild(a); a.click(); a.remove();
    if (typeof data !== 'string') setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  let modalClose = null;
  function openModal(content, onClose) {
    if (modalClose) closeModal();
    const body = $('#modal-body'); body.innerHTML = '';
    if (typeof content === 'string') body.innerHTML = content; else body.appendChild(content);
    $('#modal-bg').hidden = false; modalClose = onClose || null;
  }
  function closeModal() {
    if ($('#modal-bg').hidden) return;
    $('#modal-bg').hidden = true; $('#modal-body').innerHTML = '';
    const f = modalClose; modalClose = null; if (f) f();
  }
  $('#modal-x').onclick = closeModal;
  $('#modal-bg').addEventListener('pointerdown', e => { if (e.target.id === 'modal-bg') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal-bg').hidden) closeModal(); });

  function fillSelect(sel, items, value) {
    sel.innerHTML = items.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  }
  const hoopItems = () => CS.HOOPS.map(n => [n, n + '" hoop (' + Math.round(n * 2.54) + ' cm)']);
  const fabricItems = () => CS.FABRICS.map(f => [f.id, f.name]);
  const fcolorItems = () => CS.FABRIC_COLORS.map(c => [c.id, c.name]);
  const minHoop = (w, hh, fabricId) => CS.HOOPS.find(n => CS.fitsHoop(w, hh, n, fabricId));
  const minHoopReach = (reach, fabricId) => CS.HOOPS.find(n => CS.fitsHoopReach(reach, n, fabricId));
  const inscribed = (hoop, fabricId) => Math.floor(CS.hoopCapacity(hoop, fabricId) / Math.SQRT2);
  const fmtIn = v => v < 2 ? v.toFixed(2) : v.toFixed(1);

  /* ---------------- 3D hoop (one shared WebGL view) ---------------- */
  let hoop3d = null, hoopFailed = false;
  function getHoop() {
    if (hoop3d || hoopFailed) return hoop3d;
    try { hoop3d = new CS.Hoop3D($('#hoop-host')); }
    catch (e) {
      hoopFailed = true; console.warn(e);
      $('#hoop-host').innerHTML = '<div class="empty-note" style="padding:30px">The 3D hoop needs WebGL, which this browser has turned off. Everything else still works.</div>';
    }
    return hoop3d;
  }

  /* ---------------- tabs ---------------- */
  let currentTab = 'library', pendingFit = true;
  function showTab(name) {
    currentTab = name;
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    if (name === 'designer') { editor.resize(); if (pendingFit) { pendingFit = false; editor.fit(); } const hp = getHoop(); if (hp) { hp.attach($('#hoop-host')); hp.resize(); update3D(true); } }
    if (name === 'mine') renderMine();
  }
  $$('.tab').forEach(t => t.onclick = () => showTab(t.dataset.tab));

  /* ===================================================================== LIBRARY */
  const lib = { season: 'all', holiday: 'all', collection: 'all', q: '', fitOnly: false };
  const holIdx = d => d.season === 'holiday' ? CS.HOLIDAYS.findIndex(g => g.id === CS.holidayOf(d)) : 0;
  const libSorted = () => CS.LIBRARY.slice().sort((a, b) => SEASON_ORDER.indexOf(a.season) - SEASON_ORDER.indexOf(b.season) || holIdx(a) - holIdx(b) || (a.kind === b.kind ? 0 : a.kind === 'pixel' ? -1 : 1) || a.title.localeCompare(b.title));
  const cardLabel = d => CS.holidayLabel(d) || seasonLabel(d.season);
  const cards = new Map();
  const thumbCache = new Map();

  function designThumb(d) {
    if (thumbCache.has(d.id)) return thumbCache.get(d.id);
    let p;
    if (d.kind === 'pixel') p = CS.patternFromDesign(d, { fabricColor: 'white' });
    else p = d.generate(64, { fabricId: 'aida14', fabricColor: 'white', hoop: 6, text: d.textOption ? d.textOption.default : '', seed: 7 });
    const c = CS.thumbnail(p, 200);
    thumbCache.set(d.id, c);
    return c;
  }

  function buildLibrary() {
    const chips = $('#lib-seasons');
    chips.innerHTML = '';
    [{ id: 'all', label: 'All' }].concat(CS.SEASONS).forEach(s => {
      const n = s.id === 'all' ? CS.LIBRARY.length : CS.LIBRARY.filter(d => d.season === s.id).length;
      const b = h('button', { class: 'chip' + (s.id === lib.season ? ' on' : '') }, `${esc(s.label)} <small>${n}</small>`);
      b.onclick = () => { lib.season = s.id; lib.holiday = 'all'; $$('#lib-seasons .chip').forEach(c => c.classList.remove('on')); b.classList.add('on'); buildHolidayChips(); filterLibrary(); };
      chips.appendChild(b);
    });
    buildHolidayChips();
    buildCollectionChips();
    fillSelect($('#lib-hoop'), hoopItems(), prefs.hoop);
    fillSelect($('#lib-fabric'), fabricItems(), prefs.fabricId);
    fillSelect($('#lib-fcolor'), fcolorItems(), prefs.fabricColor);
    $('#lib-hoop').onchange = e => { prefs.hoop = +e.target.value; savePrefs(); filterLibrary(); };
    $('#lib-fabric').onchange = e => { prefs.fabricId = e.target.value; savePrefs(); filterLibrary(); };
    $('#lib-fcolor').onchange = e => { prefs.fabricColor = e.target.value; savePrefs(); };
    $('#lib-fitonly').onchange = e => { lib.fitOnly = e.target.checked; filterLibrary(); };
    $('#lib-search').oninput = debounce(e => { lib.q = e.target.value.trim().toLowerCase(); filterLibrary(); }, 120);

    const grid = $('#lib-grid'); grid.innerHTML = '';
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const card = en.target; io.unobserve(card);
      const d = card._design, box = card.querySelector('.card-img');
      setTimeout(() => { try { box.innerHTML = ''; box.appendChild(designThumb(d)); } catch (err) { console.error(d.id, err); box.textContent = '—'; } }, 0);
    }), { root: $('.lib-main'), rootMargin: '300px' });
    libSorted().forEach(d => {
      const card = h('div', { class: 'card', tabindex: '0' });
      card._design = d;
      card.innerHTML = `<div class="card-img"></div><div class="card-b"><div class="card-t">${esc(d.title)}</div><div class="card-m"><span class="tag ${d.season}">${esc(cardLabel(d))}</span><span class="fitinfo"></span></div></div>`;
      card.onclick = () => openDetail(d);
      card.onkeydown = e => { if (e.key === 'Enter') openDetail(d); };
      grid.appendChild(card); cards.set(d.id, card); io.observe(card);
    });
    filterLibrary();
  }

  /* second row of chips (Christmas, Halloween, ...) shown only while the Holidays season is picked */
  function buildHolidayChips() {
    const wrap = $('#lib-holidays-wrap'), box = $('#lib-holidays');
    wrap.hidden = lib.season !== 'holiday';
    if (wrap.hidden) return;
    box.innerHTML = '';
    const hol = CS.LIBRARY.filter(d => d.season === 'holiday');
    [{ id: 'all', label: 'All holidays' }].concat(CS.HOLIDAYS).forEach(g => {
      const n = g.id === 'all' ? hol.length : hol.filter(d => CS.holidayOf(d) === g.id).length;
      if (!n) return;
      const b = h('button', { class: 'chip' + (g.id === lib.holiday ? ' on' : '') }, `${esc(g.label)} <small>${n}</small>`);
      b.onclick = () => { lib.holiday = g.id; $$('#lib-holidays .chip').forEach(c => c.classList.remove('on')); b.classList.add('on'); filterLibrary(); };
      box.appendChild(b);
    });
  }

  /* themed collections (Music & Violin, Tulips & Roses, Jewelry) that cut across seasons */
  function buildCollectionChips() {
    const box = $('#lib-collections');
    box.innerHTML = '';
    [{ id: 'all', label: 'Any' }].concat(CS.COLLECTIONS).forEach(c => {
      const n = c.id === 'all' ? CS.LIBRARY.length : CS.LIBRARY.filter(d => CS.inCollection(d, c.id)).length;
      const b = h('button', { class: 'chip' + (c.id === lib.collection ? ' on' : '') }, `${esc(c.label)} <small>${n}</small>`);
      b.onclick = () => { lib.collection = c.id; $$('#lib-collections .chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); filterLibrary(); };
      box.appendChild(b);
    });
  }

  function filterLibrary() {
    let shown = 0;
    const cap = CS.hoopCapacity(prefs.hoop, prefs.fabricId);
    const m = CS.hoopMargin(prefs.hoop);
    const mTxt = m === 0.5 ? '½"' : m === 0.125 ? '⅛"' : m.toFixed(2) + '"';
    $('#lib-capacity').textContent = `A ${prefs.hoop}" hoop on ${CS.getFabric(prefs.fabricId).name} holds a design up to about ${cap} stitches across, leaving a ${mTxt} margin.`;
    cards.forEach(card => {
      const d = card._design;
      let ok = lib.season === 'all' || d.season === lib.season;
      if (ok && lib.season === 'holiday' && lib.holiday !== 'all') ok = CS.holidayOf(d) === lib.holiday;
      if (ok && lib.collection !== 'all') ok = CS.inCollection(d, lib.collection);
      if (ok && lib.q) ok = (d.title + ' ' + (d.tags || []).join(' ') + ' ' + d.season + ' ' + seasonLabel(d.season) + ' ' + cardLabel(d)).toLowerCase().includes(lib.q);
      const fi = card.querySelector('.fitinfo');
      if (d.kind === 'pixel') {
        const fits = CS.fitsHoopReach(d.reach, prefs.hoop, prefs.fabricId);
        const mh = minHoopReach(d.reach, prefs.fabricId);
        fi.innerHTML = fits ? `${d.width}×${d.height}` : `<span class="tag nofit">needs ${mh ? mh + '"' : 'finer fabric'}</span>`;
        if (lib.fitOnly && !fits) ok = false;
      } else fi.textContent = 'fits any hoop';
      card.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    $('#lib-count').textContent = `${shown} pattern${shown === 1 ? '' : 's'}` + (lib.season !== 'all' ? ` for ${lib.season === 'holiday' && lib.holiday !== 'all' ? CS.HOLIDAYS.find(g => g.id === lib.holiday).label : seasonLabel(lib.season)}` : '') + (lib.collection !== 'all' ? ` in ${CS.COLLECTIONS.find(c => c.id === lib.collection).label}` : '') + (lib.q ? ` matching "${lib.q}"` : '');
  }

  /* compose a library design for a hoop: scale, optional ring frame and words */
  function makeLibPattern(d, st) {
    const base = { fabricId: st.fabricId, fabricColor: st.fabricColor, hoop: st.hoop };
    if (d.kind === 'generator') {
      const D = CS.hoopCapacity(st.hoop, st.fabricId);
      const p = d.generate(D, Object.assign({}, base, { text: st.text, seed: st.seed }));
      Object.assign(p, base); p.source = d.id;
      return p;
    }
    let p = CS.patternFromDesign(d, Object.assign({ scale: st.scale }, base));
    if (!st.ring && !st.words) return p;
    // pick the frame color: the most-used mid-tone thread
    const stats = p.stats();
    let ringCi = 0, best = -1;
    stats.forEach(e => { const L = CS.Color.luminance(p.colorHex(e.ci)); if (L > 0.08 && L < 0.55 && e.total > best) { best = e.total; ringCi = e.ci; } });
    if (!ringCi) ringCi = stats.length ? stats.slice().sort((a, b) => b.total - a.total)[0].ci : p.addColor('321');
    const words = st.words ? CS.textCells(st.words.toUpperCase(), 'small', 1) : null;
    const blockW = Math.max(p.width, words ? words.width : 0), blockH = p.height + (words ? words.height + 3 : 0);
    let W, H;
    if (st.ring) { const span = words ? Math.hypot(blockW, blockH) : d.reach * st.scale; W = H = Math.max(CS.hoopCapacity(st.hoop, st.fabricId), Math.ceil(span) + (st.hoop < 3 ? 3 : 6)); if (W % 2 !== blockW % 2) W = H = W + 1; }
    else { W = blockW + 2; H = blockH + 2; }
    const out = new CS.Pattern(W, H, Object.assign({ title: d.title, source: d.id }, base));
    out.palette = p.palette.map(e => Object.assign({}, e));
    const ox = Math.floor((W - p.width) / 2), oy = Math.floor((H - blockH) / 2);
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const v = p.full[y * p.width + x]; if (v) out.setFull(ox + x, oy + y, v); }
    p.lines.forEach(l => out.lines.push(Object.assign({}, l, { x1: l.x1 + ox, x2: l.x2 + ox, y1: l.y1 + oy, y2: l.y2 + oy })));
    p.knots.forEach(k => out.knots.push(Object.assign({}, k, { x: k.x + ox, y: k.y + oy })));
    if (words) {
      const wx = Math.floor((W - words.width) / 2), wy = oy + p.height + 3;
      words.cells.forEach(([x, y]) => out.setFull(wx + x, wy + y, ringCi));
    }
    if (st.ring) {
      const c = (W - 1) / 2, R = W / 2 - 0.5;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const r = Math.hypot(x - c, y - c);
        if (r <= R && r > R - 1.6) out.setFull(x, y, ringCi);
      }
    }
    return out;
  }

  function openDetail(d) {
    const st = { hoop: prefs.hoop, fabricId: prefs.fabricId, fabricColor: prefs.fabricColor, scale: 1, ring: false, words: '', text: d.textOption ? d.textOption.default : '', seed: 7, view: '3d' };
    const wrap = h('div', { class: 'detail' });
    wrap.innerHTML = `
      <div><div class="detail-view"><div class="seg detail-switch"><button data-v="3d" class="on">In the hoop</button><button data-v="flat">Chart</button></div>
        <div class="hoop-host" id="detail-hoop"></div>
        <div class="flat" id="detail-flat" hidden>
          <div class="flat-bar"><select class="input chart-mode" id="dt-mode" title="How the chart is drawn"></select>
            <div class="seg"><button data-z="out" title="Zoom out">&minus;</button><button data-z="fit" title="Fit the whole chart">Fit</button><button data-z="in" title="Zoom in">+</button></div></div>
          <div class="flat-scroll" id="detail-scroll"></div>
          <div class="flat-hint" id="detail-hint" hidden>Zoom in (+) to see the symbols</div>
        </div></div>
        <div class="sym-key" id="detail-key" hidden></div></div>
      <div class="detail-info">
        <h2>${esc(d.title)}</h2>
        <span class="tag ${d.season}">${esc(cardLabel(d))}</span>
        ${d.note ? `<p class="hint">${esc(d.note)}</p>` : ''}
        ${d.kind === 'pixel' && (d.tags || []).includes('wearable') ? `<p class="hint">Tiny pattern for jewelry: about ${(d.width / 18).toFixed(2)}&Prime; &times; ${(d.height / 18).toFixed(2)}&Prime; on 18-count Aida (${(d.width / 14).toFixed(2)}&Prime; &times; ${(d.height / 14).toFixed(2)}&Prime; on 14-count). Stitch it on a scrap in a small hoop, then trim it and set it into a pendant tray, earring blank or brooch.</p>` : ''}
        ${d.kind === 'pixel' && (d.tags || []).includes('mini-hoop') ? `<p class="hint">Mini-hoop pattern for a 1.2&Prime; (30 mm) hoop: about ${(d.width / 14).toFixed(2)}&Prime; &times; ${(d.height / 14).toFixed(2)}&Prime; on 14-count Aida (${(d.width / 18).toFixed(2)}&Prime; &times; ${(d.height / 18).toFixed(2)}&Prime; on 18-count), keeping the stitched area under 1&Prime; across.</p>` : ''}
        <div style="height:12px"></div>
        <div class="row2"><label class="field">Hoop <select class="input" id="dt-hoop"></select></label>
          <label class="field">Fabric color <select class="input" id="dt-fcolor"></select></label></div>
        <label class="field">Fabric <select class="input" id="dt-fabric"></select></label>
        <div id="dt-extra"></div>
        <div id="dt-warn"></div>
        <table id="dt-table"></table>
        <div class="swatches" id="dt-sw"></div>
        <div class="modal-actions">
          <button class="btn" id="dt-print">Print pattern&hellip;</button>
          <button class="btn primary" id="dt-open">Open in Designer</button>
        </div>
      </div>`;
    openModal(wrap, () => { const hp = getHoop(); if (hp) { hp.attach($('#hoop-host')); if (editor.pattern) hp.setPattern(editor.pattern); } });
    fillSelect($('#dt-hoop'), hoopItems(), st.hoop);
    fillSelect($('#dt-fabric'), fabricItems(), st.fabricId);
    fillSelect($('#dt-fcolor'), fcolorItems(), st.fabricColor);
    const extra = $('#dt-extra');
    if (d.kind === 'pixel') {
      extra.innerHTML = `<label class="field">Size <select class="input" id="dt-scale"></select></label>
        <label class="check sm"><input type="checkbox" id="dt-ring"> Add a stitched ring around it</label>
        <label class="field" style="margin-top:8px">Add words underneath (optional) <input class="input" id="dt-words" placeholder="e.g. a name or year" maxlength="24"></label>`;
    } else {
      extra.innerHTML = (d.textOption ? `<label class="field">${esc(d.textOption.label)} <input class="input" id="dt-text" value="${esc(st.text)}" maxlength="40"></label>` : '') +
        (d.random ? `<button class="btn sm" id="dt-shuffle" style="margin-bottom:10px">Shuffle the design</button>` : '') +
        `<p class="hint">This pattern is drawn to fill whichever hoop you choose.</p>`;
    }
    const hp = getHoop();
    if (hp) hp.attach($('#detail-hoop')); else { st.view = 'flat'; }
    let pat = null;
    const refresh = () => {
      if (d.kind === 'pixel') {
        let maxS = 1; while (CS.fitsHoopReach(d.reach * (maxS + 1), st.hoop, st.fabricId) && maxS < 8) maxS++;
        if (st.scale > maxS) st.scale = maxS;
        fillSelect($('#dt-scale'), Array.from({ length: maxS }, (_, i) => [i + 1, i === 0 ? `Original (${d.width}×${d.height} stitches)` : `${i + 1}× bigger (${d.width * (i + 1)}×${d.height * (i + 1)})`]), st.scale);
      }
      pat = makeLibPattern(d, st);
      const reach = stitchReach(pat);
      const fits = CS.fitsHoopReach(reach, st.hoop, st.fabricId) || d.kind === 'generator' || st.ring;
      const mh = minHoopReach(reach, st.fabricId);
      const fin = pat.finishedSize(), stats = pat.stats();
      const used = stats.filter(e => e.total || e.lines || e.knots);
      $('#dt-warn').innerHTML = fits ? '' : `<div class="warn">This design is bigger than a ${st.hoop}" hoop on this fabric. ${mh ? `Try a ${mh}" hoop` : 'Try a bigger hoop'} or a finer (higher count) fabric.</div>`;
      const small = d.kind === 'pixel' && fits && reach < CS.hoopCapacity(st.hoop, st.fabricId) * 0.45;
      if (small) $('#dt-warn').innerHTML = `<p class="hint">This design looks small in a ${st.hoop}" hoop. Try a bigger size, a smaller hoop, or add a ring.</p>`;
      $('#dt-table').innerHTML = `
        <tr><td>Design size</td><td>${pat.width} × ${pat.height} stitches</td></tr>
        <tr><td>Finished size</td><td>${fmtIn(fin.w)}" × ${fmtIn(fin.h)}" (${(fin.w * 2.54).toFixed(1)} × ${(fin.h * 2.54).toFixed(1)} cm)</td></tr>
        <tr><td>Stitches</td><td>${stats.reduce((a, e) => a + e.total, 0).toLocaleString()}</td></tr>
        <tr><td>Threads</td><td>${used.length} DMC colors</td></tr>
        <tr><td>Chart pages</td><td>${CS.Print.pageCount(pat)}</td></tr>`;
      $('#dt-sw').innerHTML = used.map(e => `<span title="${esc(pat.colorLabel(e.ci))}" style="background:${pat.colorHex(e.ci)}"></span>`).join('');
      if (hp && st.view === '3d') hp.setPattern(pat);
      if (st.view === 'flat') drawFlat();
    };
    /* on-screen chart: chosen style, zoom (st.zoom = px per stitch, or null to pick automatically) and a symbol key */
    const ZOOMS = [3, 4, 6, 8, 10, 12, 16, 20, 24, 32];
    const flatSizes = () => {
      const big = Math.max(pat.width, pat.height), box = $('#detail-scroll');
      const avail = Math.max(200, Math.min(box.clientWidth, box.clientHeight || box.clientWidth) - 16);
      const dpr = window.devicePixelRatio || 1;
      const maxS = Math.max(2, Math.floor(8000 / dpr / big)); // keep the canvas a size browsers can draw
      const fitS = Math.max(2, Math.min(32, maxS, Math.floor(avail / big)));
      return { fitS, maxS, dpr };
    };
    const drawFlat = () => {
      const mode = prefs.chartMode, symbols = mode === 'colorsymbol' || mode === 'symbol';
      const { fitS, maxS, dpr } = flatSizes();
      if (st.zoomFor !== pat.width + 'x' + pat.height) { st.zoom = null; st.zoomFor = pat.width + 'x' + pat.height; }
      let s = st.zoom == null ? (symbols && fitS < 10 ? Math.min(12, maxS) : fitS) : Math.min(st.zoom, maxS);
      st.cur = s;
      const c = document.createElement('canvas');
      c.width = Math.round(pat.width * s * dpr); c.height = Math.round(pat.height * s * dpr);
      c.style.width = pat.width * s + 'px'; c.style.height = pat.height * s + 'px';
      CS.renderPattern(c.getContext('2d'), pat, { cell: s * dpr, mode, grid: s >= 4, center: s >= 4 });
      const box = $('#detail-scroll'); box.innerHTML = ''; box.appendChild(c);
      $('#detail-hint').hidden = !(symbols && s < 8);
      // key: the symbol, DMC number and name for every thread in the chart
      const st2 = pat.stats().filter(e => e.total || e.lines || e.knots || e.beads);
      $('#detail-key').innerHTML = `<div class="sym-key-h">Symbol key</div>` + st2.map(e => {
        const hex = pat.colorHex(e.ci);
        const bg = mode === 'symbol' ? '#FFF' : hex, fg = mode === 'symbol' ? '#000' : (CS.Color.luminance(hex) > 0.55 ? '#000' : '#FFF');
        const sym = mode === 'color' || mode === 'realistic' ? '' : esc(CS.symbolFor(e.ci));
        const what = e.total ? e.total.toLocaleString() + ' st' : e.lines ? 'backstitch' : e.knots ? 'knots' : 'beads';
        return `<div class="k" title="${esc(pat.colorLabel(e.ci))}"><span class="sw" style="background:${bg};color:${fg}">${sym}</span><span class="k-l">${esc(pat.colorLabel(e.ci))}</span><span class="hint">${what}</span></div>`;
      }).join('');
    };
    fillSelect($('#dt-mode'), CHART_MODES, prefs.chartMode);
    $('#dt-mode').onchange = e => { setChartMode(e.target.value); drawFlat(); };
    $$('#detail-flat [data-z]').forEach(b => b.onclick = () => {
      const { fitS, maxS } = flatSizes(), cur = st.cur || fitS;
      if (b.dataset.z === 'fit') st.zoom = fitS;
      else if (b.dataset.z === 'in') st.zoom = Math.min(maxS, ZOOMS.find(z => z > cur) || cur);
      else st.zoom = Math.max(2, [...ZOOMS].reverse().find(z => z < cur) || cur);
      drawFlat();
    });
    const setView = v => {
      if (!hp) v = 'flat';
      st.view = v; $$('.detail-switch button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
      $('#detail-flat').hidden = v !== 'flat'; $('#detail-key').hidden = v !== 'flat'; $('#detail-hoop').style.visibility = v === '3d' ? '' : 'hidden';
      refresh();
    };
    $$('.detail-switch button').forEach(b => b.onclick = () => setView(b.dataset.v));
    $('#dt-hoop').onchange = e => { st.hoop = +e.target.value; refresh(); };
    $('#dt-fabric').onchange = e => { st.fabricId = e.target.value; refresh(); };
    $('#dt-fcolor').onchange = e => { st.fabricColor = e.target.value; refresh(); };
    if ($('#dt-scale')) $('#dt-scale').onchange = e => { st.scale = +e.target.value; refresh(); };
    if ($('#dt-ring')) $('#dt-ring').onchange = e => { st.ring = e.target.checked; refresh(); };
    if ($('#dt-words')) $('#dt-words').oninput = debounce(e => { st.words = e.target.value; refresh(); }, 300);
    if ($('#dt-text')) $('#dt-text').oninput = debounce(e => { st.text = e.target.value; refresh(); }, 300);
    if ($('#dt-shuffle')) $('#dt-shuffle').onclick = () => { st.seed = (Math.random() * 1e9) | 0; refresh(); };
    $('#dt-open').onclick = () => { const p = pat.clone(); closeModal(); loadIntoDesigner(p, null); showTab('designer'); toast('Opened "' + p.title + '" in the Designer'); };
    $('#dt-print').onclick = () => { const p = pat.clone(); closeModal(); openPrintDialog(p); };
    setView(st.view);
  }

  /* ===================================================================== DESIGNER */
  const editor = new CS.Editor($('#d-chart'));
  editor.showHoop = true;
  let docId = null;

  const I = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${d}</svg>`;
  const TOOLS = [
    { id: 'pencil', name: 'Stitch (P)', key: 'p', icon: I('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>') },
    { id: 'eraser', name: 'Eraser (E) - or hold Alt', key: 'e', icon: I('<path d="M4 15l9-9 7 7-6 6H8z"/><path d="M9 10l7 7M8 20h12"/>') },
    { id: 'fill', name: 'Fill area (G) - Shift+click replaces that color everywhere', key: 'g', icon: I('<path d="M5 12l7-7 7 7-7 7z"/><path d="M5 12h14"/><path d="M20 16c0 1.5-1 2.3-1 3.3a1 1 0 0 0 2 0c0-1-1-1.8-1-3.3z" fill="currentColor"/>') },
    { id: 'picker', name: 'Pick color from chart (I) - or right-click', key: 'i', icon: I('<path d="M15 4l5 5-2 2-5-5z"/><path d="M14 7l-9 9v3h3l9-9"/>') },
    { sep: true },
    { id: 'line', name: 'Line (L)', key: 'l', icon: I('<path d="M5 19L19 5"/>') },
    { id: 'rect', name: 'Rectangle (R)', key: 'r', icon: I('<rect x="4" y="6" width="16" height="12" rx="1"/>') },
    { id: 'rectf', name: 'Filled rectangle', icon: I('<rect x="4" y="6" width="16" height="12" rx="1" fill="currentColor"/>') },
    { id: 'ellipse', name: 'Circle / oval (O)', key: 'o', icon: I('<ellipse cx="12" cy="12" rx="8" ry="6.5"/>') },
    { id: 'ellipsef', name: 'Filled circle / oval', icon: I('<ellipse cx="12" cy="12" rx="8" ry="6.5" fill="currentColor"/>') },
    { id: 'text', name: 'Words (T)', key: 't', icon: I('<path d="M5 6h14M12 6v13"/>') },
    { id: 'select', name: 'Select, move, copy (M) - Ctrl+C / Ctrl+V', key: 'm', icon: I('<rect x="4" y="5" width="16" height="14" stroke-dasharray="3 2.5"/>') },
    { sep: true, label: 'Lines' },
    { id: 'backstitch', name: 'Backstitch (B) - click point to point, double-click to finish', key: 'b', icon: I('<path d="M4 18l5-7 5 4 6-9"/><circle cx="4" cy="18" r="1.3" fill="currentColor"/><circle cx="9" cy="11" r="1.3" fill="currentColor"/><circle cx="14" cy="15" r="1.3" fill="currentColor"/><circle cx="20" cy="6" r="1.3" fill="currentColor"/>') },
    { id: 'straight', name: 'Long straight stitch', icon: I('<path d="M5 19L19 5" stroke-width="2.6"/>') },
    { id: 'daisy', name: 'Lazy daisy petal (drag from base to tip)', icon: I('<ellipse cx="12" cy="9" rx="3.4" ry="6"/><path d="M12 15v5"/>') },
    { id: 'knot', name: 'French knot (K)', key: 'k', icon: I('<circle cx="12" cy="12" r="4.5" fill="currentColor"/>') },
    { id: 'bead', name: 'Bead', icon: I('<circle cx="12" cy="12" r="6"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/>') },
    { sep: true },
    { id: 'hand', name: 'Move the view (H) - or hold Space', key: 'h', icon: I('<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>') }
  ];
  const CELL = '<rect x="3" y="3" width="18" height="18" stroke-width="1" opacity=".45"/>';
  const STITCHES = [
    { id: 'full', name: 'Full cross stitch', icon: I(CELL + '<path d="M5 5l14 14M19 5L5 19" stroke-width="2.6"/>') },
    { id: 'half1', name: 'Half stitch /', icon: I(CELL + '<path d="M5 19L19 5" stroke-width="2.6"/>') },
    { id: 'half2', name: 'Half stitch \\', icon: I(CELL + '<path d="M5 5l14 14" stroke-width="2.6"/>') },
    { id: 'three', name: 'Three-quarter stitch (click in the corner you want)', icon: I(CELL + '<path d="M5 19L19 5M5 5l7 7" stroke-width="2.6"/>') },
    { id: 'quarter', name: 'Quarter stitch (click in the corner you want)', icon: I(CELL + '<path d="M5 5l7 7" stroke-width="2.6"/>') },
    { id: 'petite', name: 'Petite stitch (a tiny cross in one corner)', icon: I(CELL + '<path d="M5 5l6 6M11 5l-6 6" stroke-width="2.2"/>') }
  ];
  const SYMS = [
    { id: 'none', name: 'No mirror', icon: I('<circle cx="12" cy="12" r="2" fill="currentColor"/>') },
    { id: 'h', name: 'Mirror left/right', icon: I('<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 8l-5 4 5 4M15 8l5 4-5 4"/>') },
    { id: 'v', name: 'Mirror top/bottom', icon: I('<path d="M3 12h18" stroke-dasharray="2 2"/><path d="M8 9l4-5 4 5M8 15l4 5 4-5"/>') },
    { id: 'quad', name: 'Mirror four ways', icon: I('<path d="M12 3v18M3 12h18" stroke-dasharray="2 2"/><circle cx="7" cy="7" r="1.6" fill="currentColor"/><circle cx="17" cy="7" r="1.6" fill="currentColor"/><circle cx="7" cy="17" r="1.6" fill="currentColor"/><circle cx="17" cy="17" r="1.6" fill="currentColor"/>') },
    { id: 'eight', name: 'Snowflake (eight ways)', icon: I('<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>') }
  ];

  function buildToolbar() {
    const bar = $('#d-tools'); bar.innerHTML = '';
    TOOLS.forEach(t => {
      if (t.sep) { bar.appendChild(h('div', { class: 'tool-sep' })); if (t.label) bar.appendChild(h('div', { class: 'tool-label' }, t.label)); return; }
      const b = h('button', { class: 'tool', title: t.name, 'data-tool': t.id }, t.icon);
      b.onclick = () => editor.setTool(t.id);
      bar.appendChild(b);
    });
    bar.appendChild(h('div', { class: 'tool-sep' })); bar.appendChild(h('div', { class: 'tool-label' }, 'Stitch'));
    STITCHES.forEach(t => {
      const b = h('button', { class: 'tool', title: t.name, 'data-stitch': t.id }, t.icon);
      b.onclick = () => { editor.stitchType = t.id; if (!['pencil', 'line', 'rect', 'rectf', 'ellipse', 'ellipsef', 'fill'].includes(editor.tool)) editor.setTool('pencil'); syncToolbar(); };
      bar.appendChild(b);
    });
    bar.appendChild(h('div', { class: 'tool-sep' })); bar.appendChild(h('div', { class: 'tool-label' }, 'Mirror'));
    SYMS.forEach(t => {
      const b = h('button', { class: 'tool', title: t.name, 'data-sym': t.id }, t.icon);
      b.onclick = () => { editor.symmetry = t.id; editor.redraw(); syncToolbar(); };
      bar.appendChild(b);
    });
    syncToolbar();
  }
  function syncToolbar() {
    $$('#d-tools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === editor.tool));
    $$('#d-tools [data-stitch]').forEach(b => b.classList.toggle('on', b.dataset.stitch === editor.stitchType));
    $$('#d-tools [data-sym]').forEach(b => b.classList.toggle('on', b.dataset.sym === editor.symmetry));
    $('#d-textpanel').hidden = editor.tool !== 'text';
    $('#d-selpanel').hidden = editor.tool !== 'select';
  }
  $$('#d-selpanel [data-sel]').forEach(b => b.onclick = () => {
    const act = b.dataset.sel;
    if (act === 'paste') { if (editor.clip) editor.startPaste(); else toast('Copy or cut a selection first.'); }
    else if (act.startsWith('flip')) { if (!editor.flipSelection(act === 'flip-h' ? 'h' : 'v')) toast('Select an area first.'); }
    else if (!editor.selection) toast('Select an area first.');
    else if (act === 'copy') { editor.copySelection(false); toast('Copied. Press Paste or Ctrl+V to place a copy.'); }
    else if (act === 'cut') editor.copySelection(true);
    else if (act === 'delete') editor.deleteSelection();
  });

  /* -------- threads panel -------- */
  let statsCache = null;
  function renderThreads() {
    const p = editor.pattern, list = $('#d-threads');
    if (!p) return;
    statsCache = p.stats();
    list.innerHTML = '';
    if (!p.palette.length) list.innerHTML = '<div class="empty-note">No threads yet. Click <b>+ Add thread</b> to choose DMC colors.</div>';
    p.palette.forEach((e, i) => {
      const ci = i + 1, t = CS.DMC.get(e.dmc), s = statsCache[i] || {}, hex = p.colorHex(ci);
      const bg = t && t.kind === 'variegated' && t.stops ? `linear-gradient(135deg,${t.stops.join(',')})` : hex;
      const parts = [];
      if (s.total) parts.push(s.total.toLocaleString() + ' st');
      if (s.lines) parts.push('bs');
      if (s.knots) parts.push(s.knots + ' kn');
      if (s.beads) parts.push(s.beads + ' bd');
      const row = h('div', { class: 'thread' + (ci === editor.ci ? ' on' : ''), title: p.colorLabel(ci) });
      row.innerHTML = `<div class="sw" style="background:${bg};color:${CS.Color.luminance(hex) > 0.55 ? '#000' : '#FFF'}">${esc(CS.symbolFor(ci))}</div>
        <div class="nm"><b>${esc(e.dmc)}${e.blend ? ' + ' + esc(e.blend) : ''}</b><span>${esc(t ? t.name : '')}${e.blend ? ' (blend)' : ''}</span></div>
        <div class="ct">${parts.join('<br>') || '<i>unused</i>'}<br>${s.skeins ? s.skeins + ' skein' + (s.skeins > 1 ? 's' : '') : ''}</div>`;
      row.onclick = () => { editor.ci = ci; if (['eraser', 'picker', 'hand', 'select'].includes(editor.tool)) editor.setTool('pencil'); renderThreads(); };
      list.appendChild(row);
    });
    renderThreadEdit();
  }
  function renderThreadEdit() {
    const p = editor.pattern, box = $('#d-thread-edit'), ci = editor.ci, e = p && p.palette[ci - 1];
    if (!e) { box.innerHTML = ''; return; }
    const opt = (n, v) => Array.from({ length: n }, (_, i) => `<option${i + 1 === v ? ' selected' : ''}>${i + 1}</option>`).join('');
    const others = p.palette.map((x, i) => i + 1 === ci ? '' : `<option value="${i + 1}">${esc(x.dmc)}${x.blend ? '+' + esc(x.blend) : ''} ${esc((CS.DMC.get(x.dmc) || {}).name || '')}</option>`).join('');
    box.innerHTML = `
      <div class="row"><span>Strands</span><select class="input" id="te-str">${opt(6, e.strands)}</select><span style="min-width:0">backstitch</span><select class="input" id="te-bs">${opt(6, e.bsStrands)}</select></div>
      <div class="row"><span>Blend</span>${e.blend ? `<b>${esc(e.blend)}</b> <button class="btn sm" id="te-unblend">Remove</button>` : '<button class="btn sm" id="te-blend">Blend with another thread&hellip;</button>'}</div>
      <div class="row"><span>Color</span><button class="btn sm" id="te-change">Change to&hellip;</button>${others ? `<select class="input" id="te-merge" style="max-width:120px"><option value="">Merge into&hellip;</option>${others}</select>` : ''}</div>
      <div class="row"><span>Chart</span><label class="check sm"><input type="checkbox" id="te-hl"${editor.highlight === ci ? ' checked' : ''}> Highlight this color</label></div>
      <div class="row"><button class="btn sm danger" id="te-del">Remove thread &amp; its stitches</button><button class="btn sm" id="te-clean">Remove unused</button></div>`;
    $('#te-str').onchange = ev => { editor.snapshot(); e.strands = +ev.target.value; editor.changed(true); };
    $('#te-bs').onchange = ev => { editor.snapshot(); e.bsStrands = +ev.target.value; editor.changed(true); };
    if ($('#te-blend')) $('#te-blend').onclick = () => openPicker({ title: 'Blend ' + e.dmc + ' with…', onPick: id => { editor.snapshot(); e.blend = id; e.strands = 2; editor.changed(true); } });
    if ($('#te-unblend')) $('#te-unblend').onclick = () => { editor.snapshot(); e.blend = null; editor.changed(true); };
    $('#te-change').onclick = () => openPicker({ title: 'Change DMC ' + e.dmc + ' to…', current: e.dmc, onPick: id => { editor.snapshot(); e.dmc = id; editor.changed(true); } });
    if ($('#te-merge')) $('#te-merge').onchange = ev => { const to = +ev.target.value; if (!to) return; editor.snapshot(); p.replaceColor(ci, to); p.compactPalette(); editor.ci = Math.min(to, p.palette.length); editor.highlight = 0; editor.changed(true); };
    $('#te-hl').onchange = ev => { editor.highlight = ev.target.checked ? ci : 0; editor.redraw(); };
    $('#te-del').onclick = () => { editor.snapshot(); p.replaceColor(ci, 0); p.lines = p.lines.filter(l => l.c); p.knots = p.knots.filter(k => k.c); p.palette.splice(ci - 1, 1); renumberAfterDelete(p, ci); editor.ci = Math.min(ci, p.palette.length); editor.highlight = 0; editor.changed(true); };
    $('#te-clean').onclick = () => { editor.snapshot(); const cur = p.palette[ci - 1]; p.compactPalette(); const ni = p.palette.indexOf(cur); editor.ci = ni >= 0 ? ni + 1 : (p.palette.length ? 1 : 0); editor.changed(true); };
  }
  function renumberAfterDelete(p, ci) {
    const f = v => (v > ci ? v - 1 : v);
    for (let i = 0; i < p.full.length; i++) p.full[i] = f(p.full[i]);
    p.parts.forEach(a => { for (let k = 0; k < a.length; k++) a[k] = f(a[k]); });
    p.lines.forEach(l => { l.c = f(l.c); }); p.knots.forEach(k => { k.c = f(k.c); });
  }

  /* -------- DMC picker -------- */
  function openPicker(o) {
    const fams = ['all', 'reds', 'pinks', 'oranges', 'yellows', 'greens', 'teals', 'blues', 'purples', 'browns', 'grays', 'whites'];
    const st = { q: '', fam: 'all', kind: 'cotton' };
    const box = h('div', { class: 'picker' });
    box.innerHTML = `<h2>${esc(o.title || 'Choose a DMC thread')}</h2>
      <div class="picker-top"><input class="input" id="pk-q" placeholder="Search by number or name (e.g. 321, sky blue)">
      <div class="seg" id="pk-kind"><button data-k="cotton" class="on">Stranded cotton</button><button data-k="metallic">Light Effects</button><button data-k="variegated">Variegated</button><button data-k="all">All</button></div></div>
      <div class="chips" id="pk-fam">${fams.map(f => `<button class="chip${f === 'all' ? ' on' : ''}" data-f="${f}">${f === 'all' ? 'All colors' : f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
      <div class="picker-grid" id="pk-grid"></div>
      <div class="picker-foot hint" id="pk-foot"></div>`;
    openModal(box);
    const famOf = new Map();
    const draw = () => {
      const q = st.q.toLowerCase();
      const list = CS.DMC.list.filter(t => {
        if (st.kind !== 'all' && t.kind !== st.kind) return false;
        if (q && !(t.id.toLowerCase().startsWith(q) || t.name.toLowerCase().includes(q))) return false;
        if (st.fam !== 'all') { if (!famOf.has(t.id)) famOf.set(t.id, CS.Color.family(t.hex)); if (famOf.get(t.id) !== st.fam) return false; }
        return true;
      });
      const g = $('#pk-grid'); g.innerHTML = '';
      const frag = document.createDocumentFragment();
      list.forEach(t => {
        const bg = t.stops ? `linear-gradient(90deg,${t.stops.join(',')})` : t.kind === 'metallic' ? `linear-gradient(135deg,${t.hex},#FFFFFF 45%,${t.hex} 60%,${CS.Color.shade(t.hex, -0.3)})` : t.hex;
        const b = h('button', { class: 'pk' + (t.id === o.current ? ' sel' : ''), title: 'DMC ' + t.id + ' ' + t.name }, `<div class="c" style="background:${bg}"></div><div class="l"><b>${esc(t.id)}</b><span>${esc(t.name)}</span></div>`);
        b.onclick = () => { closeModal(); o.onPick(t.id); };
        frag.appendChild(b);
      });
      g.appendChild(frag);
      $('#pk-foot').textContent = `${list.length} thread${list.length === 1 ? '' : 's'}. Colors on screen are close, but always check real floss in good light.`;
    };
    $('#pk-q').oninput = debounce(e => { st.q = e.target.value.trim(); draw(); }, 80);
    $$('#pk-kind button').forEach(b => b.onclick = () => { st.kind = b.dataset.k; $$('#pk-kind button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $$('#pk-fam .chip').forEach(b => b.onclick = () => { st.fam = b.dataset.f; $$('#pk-fam .chip').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
    setTimeout(() => $('#pk-q') && $('#pk-q').focus(), 30);
  }

  /* -------- designer state sync -------- */
  function syncDesignerControls() {
    const p = editor.pattern; if (!p) return;
    $('#d-title').value = p.title || 'Untitled';
    fillSelect($('#d-hoop'), hoopItems(), p.hoop);
    fillSelect($('#d-fabric'), fabricItems(), p.fabricId);
    fillSelect($('#d-fcolor'), fcolorItems(), p.fabricColor);
    updateFitInfo();
  }
  /* widest stitched span through the design's center (the hoop is centered on the design), in stitches */
  function stitchReach(p) {
    const cx = p.width / 2, cy = p.height / 2;
    let m = 0;
    const cell = (x, y) => { const dx = Math.max(Math.abs(x - cx), Math.abs(x + 1 - cx)), dy = Math.max(Math.abs(y - cy), Math.abs(y + 1 - cy)); m = Math.max(m, dx * dx + dy * dy); };
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.full[y * p.width + x]) cell(x, y);
    p.parts.forEach((_, i) => cell(i % p.width, Math.floor(i / p.width)));
    p.lines.forEach(l => { m = Math.max(m, (l.x1 - cx) ** 2 + (l.y1 - cy) ** 2, (l.x2 - cx) ** 2 + (l.y2 - cy) ** 2); });
    p.knots.forEach(k => { m = Math.max(m, (k.x - cx) ** 2 + (k.y - cy) ** 2); });
    return 2 * Math.sqrt(m);
  }
  function updateFitInfo() {
    const p = editor.pattern; if (!p) return;
    const cap = CS.hoopCapacity(p.hoop, p.fabricId), b = p.bounds();
    const diag = b ? stitchReach(p) : 0;
    $('#d-fit-info').innerHTML = !b ? `This hoop holds about ${cap} stitches across.` :
      diag <= cap + 0.5 ? `The stitched area fits this hoop (${Math.round(diag)} of ${cap} stitches across).` :
        `<span class="warn">The stitches reach past the hoop's working area. Choose a bigger hoop or a finer fabric.</span>`;
  }
  function updateStatus(hover) {
    const p = editor.pattern; if (!p) return;
    const f = CS.getFabric(p.fabricId), fin = p.finishedSize();
    const n = statsCache ? statsCache.reduce((a, e) => a + e.total, 0) : p.stitchCount();
    $('#d-status').innerHTML = `<span><b>${p.width} × ${p.height}</b> grid</span><span><b>${n.toLocaleString()}</b> stitches</span><span><b>${p.palette.length}</b> threads</span>
      <span>Finished <b>${fmtIn(fin.w)}" × ${fmtIn(fin.h)}"</b> on ${esc(f.name)}</span>` + (hover ? `<span>Column <b>${hover.x + 1}</b>, row <b>${hover.y + 1}</b></span>` : '');
  }
  let hoverPos = null;
  editor.on('hover', g => { hoverPos = g && editor.pattern && editor.pattern.inside(g.x, g.y) ? g : null; updateStatus(hoverPos); });

  const update3D = (() => {
    let t = 0;
    return now => {
      clearTimeout(t);
      const run = () => { const hp = getHoop(); if (hp && editor.pattern && currentTab === 'designer' && $('#modal-bg').hidden) hp.setPattern(editor.pattern); };
      if (now) run(); else t = setTimeout(run, editor.drag ? 900 : 350);
    };
  })();
  const autosave = debounce(() => { if (editor.pattern) store.set('css.current', { docId, data: editor.pattern.toJSON() }); }, 700);
  const refreshPanels = debounce(() => { renderThreads(); updateStatus(hoverPos); updateFitInfo(); }, 150);

  editor.on('change', ev => {
    refreshPanels(); update3D(); autosave();
    if (ev && ev.structural && $('#d-title').value !== editor.pattern.title) $('#d-title').value = editor.pattern.title;
  });
  editor.on('tool', syncToolbar);
  editor.on('color', () => renderThreads());
  editor.on('needcolor', () => { toast('Choose a thread color first'); openPicker({ title: 'Choose a thread to stitch with', onPick: id => { editor.ci = editor.pattern.addColor(id); editor.changed(true); } }); });
  editor.on('key', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = TOOLS.find(x => x.key === e.key.toLowerCase());
    if (t) editor.setTool(t.id);
  });

  function loadIntoDesigner(p, id) {
    docId = id || null;
    editor.setPattern(p);
    editor.highlight = 0;
    if (currentTab !== 'designer') pendingFit = true;
    syncDesignerControls(); renderThreads(); updateStatus(); autosave();
    if (currentTab === 'designer') update3D(true);
  }

  function blankPattern(w, hh, o) {
    const p = new CS.Pattern(w, hh, o);
    ['310', '321', '699', '797', '973', '3865'].forEach(id => p.addColor(id));
    return p;
  }

  /* -------- top bar handlers -------- */
  $('#d-title').oninput = e => { if (editor.pattern) { editor.pattern.title = e.target.value || 'Untitled'; autosave(); } };
  $('#d-undo').onclick = () => editor.undo();
  $('#d-redo').onclick = () => editor.redo();
  $('#d-mode').onchange = e => setChartMode(e.target.value);
  $('#d-grid').onchange = e => { editor.showGrid = e.target.checked; editor.redraw(); };
  $('#d-hoopguide').onchange = e => { editor.showHoop = e.target.checked; editor.redraw(); };
  $('#d-zoomin').onclick = () => editor.zoomAt(1.25);
  $('#d-zoomout').onclick = () => editor.zoomAt(0.8);
  $('#d-fit').onclick = () => editor.fit();
  const patSet = (k, v) => { const p = editor.pattern; if (!p) return; editor.snapshot(); p[k] = v; editor.changed(true); updateFitInfo(); update3D(true); };
  $('#d-hoop').onchange = e => patSet('hoop', +e.target.value);
  $('#d-fabric').onchange = e => patSet('fabricId', e.target.value);
  $('#d-fcolor').onchange = e => patSet('fabricColor', e.target.value);
  $('#d-addthread').onclick = () => openPicker({ title: 'Add a DMC thread', onPick: id => { const p = editor.pattern; editor.snapshot(); editor.ci = p.addColor(id); if (['eraser', 'picker', 'hand', 'select'].includes(editor.tool)) editor.setTool('pencil'); editor.changed(true); } });
  $('#d-text').oninput = e => { editor.textOpts.text = e.target.value; editor.redraw(); };
  $('#d-font').onchange = e => { editor.textOpts.font = e.target.value; editor.redraw(); };
  $('#d-textscale').onchange = e => { editor.textOpts.scale = +e.target.value; editor.redraw(); };
  $$('#d-layout button').forEach(b => b.onclick = () => {
    $$('#d-layout button').forEach(x => x.classList.toggle('on', x === b));
    const w = $('#d-work'); w.className = 'd-work layout-' + b.dataset.l;
    setTimeout(() => { editor.resize(); if (b.dataset.l === 'chart') editor.fit(); const hp = getHoop(); if (hp) { hp.resize(); update3D(true); } }, 0);
  });
  $('#h-reset').onclick = () => hoop3d && hoop3d.resetView();
  $('#h-back').onclick = () => hoop3d && hoop3d.showBack();
  $('#h-spin').onchange = e => hoop3d && hoop3d.setAutoRotate(e.target.checked);

  // dropdown menus
  function menu(btn, m, handler) {
    $(btn).onclick = e => { e.stopPropagation(); const open = !$(m).classList.contains('open'); $$('.menu').forEach(x => x.classList.remove('open')); if (open) $(m).classList.add('open'); };
    $$(m + ' button').forEach(b => b.onclick = () => { $(m).classList.remove('open'); handler(b.dataset.act); });
  }
  document.addEventListener('click', () => $$('.menu').forEach(x => x.classList.remove('open')));
  menu('#d-canvas-btn', '#d-canvas-menu', act => {
    const p = editor.pattern;
    if (act === 'new') return openNewDialog();
    if (act === 'resize') return openResizeDialog();
    if (act === 'crop') { if (!p.bounds()) return toast('There are no stitches to crop to yet.'); editor.snapshot(); p.cropToContent(0); editor.changed(true); editor.fit(); return; }
    if (act === 'clear') { if (!confirm('Clear every stitch from this design? (You can undo this.)')) return; editor.snapshot(); p.full.fill(0); p.parts.clear(); p.lines = []; p.knots = []; editor.changed(true); return; }
    editor.snapshot(); p.transform(act); editor.changed(true); if (act.startsWith('rot')) editor.fit();
  });
  menu('#d-export-btn', '#d-export-menu', act => {
    const p = editor.pattern; if (!p) return;
    if (act === 'json') download((p.title || 'design') + '.json', new Blob([JSON.stringify(p.toJSON())], { type: 'application/json' }));
    if (act === 'png') {
      const s = Math.max(4, Math.min(24, Math.floor(2400 / Math.max(p.width, p.height))));
      const c = document.createElement('canvas'); c.width = p.width * s; c.height = p.height * s;
      CS.renderPattern(c.getContext('2d'), p, { cell: s, mode: s >= 10 ? 'colorsymbol' : 'color', grid: true, center: true });
      download((p.title || 'design') + ' chart.png', c.toDataURL('image/png'));
    }
    if (act === 'shot') { const hp = getHoop(); if (!hp) return toast('The 3D view is not available in this browser.'); hp.setPattern(p); download((p.title || 'design') + ' in hoop.png', hp.screenshot()); }
  });
  $('#d-startnew').onclick = () => startNewDesign();
  $('#d-save').onclick = () => { saveToMine(editor.pattern); };
  $('#d-print').onclick = () => openPrintDialog(editor.pattern);

  // keyboard: space to pan, tool keys when the page (not a text box) has focus
  const typing = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  window.addEventListener('keydown', e => {
    if (currentTab !== 'designer' || typing(e) || !$('#modal-bg').hidden) return;
    if (e.code === 'Space') { editor.spaceDown = true; editor.canvas.style.cursor = 'grab'; if (e.target === document.body || e.target === editor.canvas) e.preventDefault(); return; }
    if (e.target !== editor.canvas) editor._key(e);
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') { editor.spaceDown = false; editor.canvas.style.cursor = editor.tool === 'hand' ? 'grab' : 'crosshair'; } });

  /* -------- dialogs -------- */
  function openNewDialog() {
    const box = h('div', { class: 'print-dlg' });
    box.innerHTML = `<h2>New design</h2>
      <label class="field">Title <input class="input" id="nd-title" value="My Design"></label>
      <div class="row2"><label class="field">Hoop <select class="input" id="nd-hoop"></select></label><label class="field">Fabric color <select class="input" id="nd-fcolor"></select></label></div>
      <label class="field">Fabric <select class="input" id="nd-fabric"></select></label>
      <label class="check"><input type="radio" name="nd-size" value="fill" checked> Fill the hoop <span class="hint" id="nd-fillinfo"></span></label>
      <label class="check"><input type="radio" name="nd-size" value="custom"> Exact size:
        <input class="input" id="nd-w" type="number" min="5" max="500" value="60" style="width:76px"> × <input class="input" id="nd-h" type="number" min="5" max="500" value="60" style="width:76px"> stitches</label>
      <div class="modal-actions"><button class="btn" id="nd-cancel">Cancel</button><button class="btn primary" id="nd-ok">Create</button></div>`;
    openModal(box);
    fillSelect($('#nd-hoop'), hoopItems(), prefs.hoop);
    fillSelect($('#nd-fabric'), fabricItems(), prefs.fabricId);
    fillSelect($('#nd-fcolor'), fcolorItems(), prefs.fabricColor);
    const info = () => { const s = inscribed(+$('#nd-hoop').value, $('#nd-fabric').value); $('#nd-fillinfo').textContent = `(${s} × ${s} stitches)`; };
    $('#nd-hoop').onchange = info; $('#nd-fabric').onchange = info; info();
    $('#nd-cancel').onclick = closeModal;
    $('#nd-ok').onclick = () => {
      const hoop = +$('#nd-hoop').value, fabricId = $('#nd-fabric').value, fabricColor = $('#nd-fcolor').value;
      const title = $('#nd-title').value || 'My Design';
      let w, hh;
      if ($('input[name=nd-size]:checked').value === 'fill') w = hh = inscribed(hoop, fabricId);
      else { w = Math.max(5, Math.min(500, +$('#nd-w').value || 60)); hh = Math.max(5, Math.min(500, +$('#nd-h').value || 60)); }
      closeModal();
      loadIntoDesigner(blankPattern(w, hh, { title, hoop, fabricId, fabricColor }), null);
      showTab('designer');
    };
  }
  // One-click "start over": a blank design with the app's default size, threads and settings.
  function startNewDesign() {
    const p = editor.pattern;
    const reset = () => {
      const s = inscribed(prefs.hoop, prefs.fabricId);
      editor.ci = 1;
      loadIntoDesigner(blankPattern(s, s, { title: 'My Design', hoop: prefs.hoop, fabricId: prefs.fabricId, fabricColor: prefs.fabricColor }), null);
      editor.textOpts = { text: 'Hello', font: 'large', scale: 1 };
      $('#d-text').value = 'Hello'; $('#d-font').value = 'large'; $('#d-textscale').value = '1';
      editor.setTool('pencil');
      showTab('designer');
      toast('Started a new design');
    };
    const hasWork = p && (p.bounds() || p.lines.length || p.knots.length);
    if (!hasWork) return reset();
    const box = h('div', { class: 'print-dlg' });
    box.innerHTML = `<h2>Start a new design?</h2>
      <p class="hint">This clears everything on the canvas and starts fresh with the default size, threads and settings.</p>
      <div class="modal-actions"><button class="btn" id="sn-cancel">Cancel</button><button class="btn" id="sn-save">Save, then start new</button><button class="btn primary" id="sn-ok">Start new</button></div>`;
    openModal(box);
    $('#sn-cancel').onclick = closeModal;
    $('#sn-save').onclick = () => { saveToMine(p); closeModal(); reset(); };
    $('#sn-ok').onclick = () => { closeModal(); reset(); };
  }
  function openResizeDialog() {
    const p = editor.pattern;
    const box = h('div', { class: 'print-dlg' });
    box.innerHTML = `<h2>Resize canvas</h2><p class="hint">Adds or removes empty space around the design. Stitches stay where they are relative to the anchor.</p>
      <div class="row2"><label class="field">Width (stitches) <input class="input" type="number" id="rs-w" min="5" max="500" value="${p.width}"></label>
      <label class="field">Height (stitches) <input class="input" type="number" id="rs-h" min="5" max="500" value="${p.height}"></label></div>
      <label class="field">Keep the design <select class="input" id="rs-a"><option value="c">centered</option><option value="tl">at the top left</option></select></label>
      <div class="modal-actions"><button class="btn" id="rs-cancel">Cancel</button><button class="btn primary" id="rs-ok">Resize</button></div>`;
    openModal(box);
    $('#rs-cancel').onclick = closeModal;
    $('#rs-ok').onclick = () => {
      const w = Math.max(5, Math.min(500, +$('#rs-w').value | 0)), hh = Math.max(5, Math.min(500, +$('#rs-h').value | 0));
      const c = $('#rs-a').value === 'c';
      closeModal(); editor.snapshot();
      p.resize(w, hh, c ? Math.floor((w - p.width) / 2) : 0, c ? Math.floor((hh - p.height) / 2) : 0);
      editor.changed(true); editor.fit();
    };
  }
  function openPrintDialog(p) {
    if (!p) return;
    const box = h('div', { class: 'print-dlg' });
    box.innerHTML = `<h2>Print "${esc(p.title)}"</h2>
      <p class="hint">To keep a PDF copy, choose <b>Save as PDF</b> as the printer in the next window.</p>
      <div class="opts">
        <b>Chart style</b>
        <label class="check"><input type="radio" name="pr-mode" value="colorsymbol" checked> Color with symbols (easiest to follow)</label>
        <label class="check"><input type="radio" name="pr-mode" value="bw"> Black &amp; white symbols (saves ink)</label>
        <label class="check"><input type="radio" name="pr-mode" value="color"> Color only</label>
        <b style="margin-top:8px">Include</b>
        <label class="check"><input type="checkbox" id="pr-cover" checked> Cover page with picture and sizes</label>
        <label class="check"><input type="checkbox" id="pr-key" checked> Thread key with skein counts</label>
        <label class="check"><input type="checkbox" id="pr-chart" checked> Chart pages</label>
        <label class="check"><input type="checkbox" id="pr-big"> Larger squares (easier on the eyes, more pages)</label>
        <label class="check"><input type="checkbox" id="pr-actual"> Actual-size color guide (shows the real stitched size)</label>
      </div>
      <div class="hint" id="pr-count"></div>
      <div class="modal-actions"><button class="btn" id="pr-cancel">Cancel</button><button class="btn primary" id="pr-go">Print&hellip;</button></div>`;
    openModal(box);
    // start on the style chosen for the screen chart
    const prDefault = prefs.chartMode === 'symbol' ? 'bw' : prefs.chartMode === 'color' ? 'color' : 'colorsymbol';
    $(`input[name=pr-mode][value=${prDefault}]`).checked = true;
    const opts = () => ({ mode: $('input[name=pr-mode]:checked').value, cover: $('#pr-cover').checked, key: $('#pr-key').checked, chart: $('#pr-chart').checked, big: $('#pr-big').checked, actual: $('#pr-actual').checked });
    const count = () => { const n = CS.Print.pageCount(p, $('#pr-big').checked); $('#pr-count').textContent = `${n} chart page${n > 1 ? 's' : ''} for ${p.width} × ${p.height} stitches.`; };
    $('#pr-big').onchange = count; count();
    $('#pr-cancel').onclick = closeModal;
    $('#pr-go').onclick = () => { const o = opts(); closeModal(); setTimeout(() => CS.Print.print(p, o), 50); };
  }
  function openHelp() {
    openModal(`<div class="help"><h2>How to use Cross Stitch Studio</h2>
      <h3>Pattern Library</h3>Pick your hoop size and fabric on the left, then click any pattern. You can see it in a 3D hoop, change the size, add words, print it, or open it in the Designer to change anything.
      <h3>Designer</h3>Choose a thread on the right (or <b>+ Add thread</b> for any DMC color), pick a tool on the left, and click or drag on the chart.
      Choose the stitch type (full, half, three-quarter, quarter, petite) under <b>Stitch</b>. Use <b>Mirror</b> to draw symmetrical designs.
      Backstitch: click from point to point; double-click or press <kbd>Esc</kbd> to finish a line.
      <h3>Shortcuts</h3><kbd>Ctrl</kbd>+<kbd>Z</kbd> undo, <kbd>Ctrl</kbd>+<kbd>Y</kbd> redo, <kbd>Ctrl</kbd>+<kbd>C</kbd>/<kbd>X</kbd>/<kbd>V</kbd> copy, cut and paste a selection, <kbd>Delete</kbd> clears a selection, <kbd>F</kbd> flips it left/right and <kbd>Shift</kbd>+<kbd>F</kbd> top/bottom.
      Right-click picks up a color. Hold <kbd>Alt</kbd> to erase. Hold <kbd>Space</kbd> and drag, or scroll, to move around. <kbd>Ctrl</kbd>+scroll or <kbd>+</kbd>/<kbd>-</kbd> to zoom.
      Tools: <kbd>P</kbd> stitch, <kbd>E</kbd> erase, <kbd>G</kbd> fill, <kbd>I</kbd> pick color, <kbd>L</kbd> line, <kbd>R</kbd> rectangle, <kbd>O</kbd> oval, <kbd>T</kbd> words, <kbd>M</kbd> select, <kbd>B</kbd> backstitch, <kbd>K</kbd> French knot, <kbd>H</kbd> move view.
      <h3>3D hoop</h3>Drag to turn it, scroll to zoom, right-drag to move it. <b>Back</b> shows the back of the work.
      <h3>Photo to Pattern</h3>Choose a photo and adjust the colors and size. The picture never leaves this computer.
      <h3>Printing</h3>Click <b>Print pattern</b>. You get a cover page, a thread key with the number of skeins to buy, and chart pages numbered so they fit together. Start stitching from the center (red arrows).
      <h3>Saving and backups</h3>Your current design is saved automatically in this browser. <b>Save</b> adds it to My Designs. Use <b>Export</b> &rarr; Design file to keep a copy or share it.
      Designs live only in this browser on this device: clearing browsing data deletes them, and some browsers (Safari especially) clear sites you haven't visited for a while.
      In <b>My Designs</b>, use <b>Back up all designs</b> now and then, and <b>Restore a backup&hellip;</b> to bring them back or move them to another computer or browser.
      <h3>Privacy</h3>Everything happens on your own device. Your designs and photos are never uploaded or sent anywhere. There are no accounts, cookies, ads, analytics or tracking.
      The app only stores your designs and settings in this browser so they are there next time.
      <h3>About</h3>Cross Stitch Studio is free, open-source software under the MIT License, provided "as is" without warranty of any kind.
      DMC is a trademark of DMC; this app is not affiliated with or endorsed by DMC, and on-screen thread colors are approximate. Includes Three.js (MIT License).</div>`);
  }
  $('#btn-help').onclick = openHelp;

  /* ===================================================================== MY DESIGNS */
  const mineGet = () => store.get('css.designs', []);
  function saveToMine(p, silent) {
    if (!p) return;
    const list = mineGet(), now = Date.now();
    let e = docId && list.find(x => x.id === docId);
    if (e) { e.title = p.title; e.updated = now; e.data = p.toJSON(); }
    else { e = { id: 'd' + now.toString(36) + Math.random().toString(36).slice(2, 6), title: p.title, updated: now, data: p.toJSON() }; list.unshift(e); docId = e.id; }
    if (store.set('css.designs', list)) { autosave(); if (!silent) toast('Saved "' + p.title + '" to My Designs'); }
  }
  const mineThumbs = new Map();
  function renderMine() {
    const list = mineGet(), grid = $('#m-grid');
    grid.innerHTML = '';
    updateBackupNote();
    if (!list.length) { grid.innerHTML = '<div class="empty-note">Nothing saved yet. Designs you save from the Designer appear here.</div>'; return; }
    list.forEach(e => {
      const card = h('div', { class: 'card' });
      card.innerHTML = `<div class="card-img"></div><div class="card-b"><div class="card-t">${esc(e.title)}</div><div class="card-m"><span>${e.data.width}×${e.data.height}</span><span>${new Date(e.updated).toLocaleDateString()}</span></div></div>
        <div class="actions"><button class="btn sm primary" data-a="open">Open</button><button class="btn sm" data-a="copy">Copy</button><button class="btn sm" data-a="file">File</button><button class="btn sm danger" data-a="del">Delete</button></div>`;
      const key = e.id + ':' + e.updated;
      try {
        let c = mineThumbs.get(key);
        if (!c) { c = CS.thumbnail(CS.Pattern.fromJSON(e.data), 200); mineThumbs.set(key, c); }
        const img = new Image(); img.src = c.toDataURL(); card.querySelector('.card-img').appendChild(img);
      } catch (err) { card.querySelector('.card-img').textContent = '(could not draw)'; }
      card.querySelector('.card-img').onclick = () => openMine(e);
      card.querySelectorAll('[data-a]').forEach(b => b.onclick = ev => {
        ev.stopPropagation();
        const a = b.dataset.a;
        if (a === 'open') openMine(e);
        if (a === 'copy') { const l = mineGet(), c = Object.assign({}, e, { id: 'd' + Date.now().toString(36), title: e.title + ' (copy)', updated: Date.now() }); c.data = Object.assign({}, e.data, { title: c.title }); l.unshift(c); store.set('css.designs', l); renderMine(); }
        if (a === 'file') download(e.title + '.json', new Blob([JSON.stringify(e.data)], { type: 'application/json' }));
        if (a === 'del') { if (!confirm('Delete "' + e.title + '" from My Designs? This cannot be undone.')) return; store.set('css.designs', mineGet().filter(x => x.id !== e.id)); if (docId === e.id) docId = null; renderMine(); }
      });
      grid.appendChild(card);
    });
  }
  function openMine(e) {
    try { loadIntoDesigner(CS.Pattern.fromJSON(e.data), e.id); showTab('designer'); }
    catch (err) { console.error(err); toast('That design could not be opened.'); }
  }
  $('#m-new').onclick = openNewDialog;
  function updateBackupNote() {
    const last = store.get('css.lastBackup', 0), n = mineGet().length;
    $('#m-backup-note').innerHTML = 'Designs are saved only in this browser on this device. Clearing browsing data deletes them, and Safari may clear them if you don\'t visit for a while, so back up now and then. ' +
      (last ? `Last backup: ${new Date(last).toLocaleDateString()}.` : n ? '<b>Not backed up yet.</b>' : '');
  }
  $('#m-exportall').onclick = () => {
    const l = mineGet().slice(), p = editor.pattern, now = new Date();
    // include an unsaved Designer canvas too, so nothing on screen is left out
    if (p && !docId && p.bounds()) l.unshift({ id: 'c' + now.getTime().toString(36), title: (p.title || 'Untitled') + ' (unsaved canvas)', updated: now.getTime(), data: p.toJSON() });
    if (!l.length) return toast('Nothing to back up yet.');
    const ymd = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    download(`Cross Stitch Studio backup ${ymd}.json`, new Blob([JSON.stringify({ app: 'CrossStitchStudio', backup: true, saved: now.getTime(), designs: l })], { type: 'application/json' }));
    store.set('css.lastBackup', now.getTime()); updateBackupNote();
    toast(`Backed up ${l.length} design${l.length === 1 ? '' : 's'}. Keep the file somewhere safe.`);
  };
  const importFile = ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const o = JSON.parse(fr.result);
        if (o.backup && Array.isArray(o.designs)) {
          const l = mineGet(), ids = new Set(l.map(x => x.id));
          let n = 0, had = 0; o.designs.forEach(d => { if (!d || !d.data) return; if (ids.has(d.id)) { had++; return; } l.push(d); ids.add(d.id); n++; });
          if (!store.set('css.designs', l)) return;
          renderMine(); toast(!n && had ? 'Everything in that backup is already in My Designs.' : `Restored ${n} design${n === 1 ? '' : 's'}` + (had ? ` (${had} ${had === 1 ? 'was' : 'were'} already here)` : ''));
        } else if (o.app === 'CrossStitchStudio' && o.width) {
          const p = CS.Pattern.fromJSON(o); docId = null; saveToMine(p, true); renderMine(); loadIntoDesigner(p, docId); showTab('designer'); toast('Opened "' + p.title + '"');
        } else throw new Error('not ours');
      } catch (err) { toast('That file is not a Cross Stitch Studio design.'); }
    };
    fr.readAsText(f);
  };
  $('#m-import').onchange = importFile;
  $('#m-restore').onchange = importFile;

  /* ===================================================================== PHOTO */
  const ph = { img: null, result: null, aspect: 1 };
  function buildPhoto() {
    fillSelect($('#ph-hoop'), hoopItems(), prefs.hoop);
    fillSelect($('#ph-fabric'), fabricItems(), prefs.fabricId);
    fillSelect($('#ph-mode'), CHART_MODES, prefs.chartMode);
    $('#ph-mode').onchange = e => { setChartMode(e.target.value); drawPhotoResult(); };
    const labels = { 'ph-w': v => v + ' (' + Math.round(v * ph.h_over_w()) + ' tall)', 'ph-k': v => v, 'ph-b': v => v, 'ph-c': v => v, 'ph-s': v => v, 'ph-d': v => v + '%' };
    ph.h_over_w = () => 1 / ph.aspectNow();
    ph.aspectNow = () => $('#ph-crop').value === 'square' ? 1 : ph.aspect;
    const showVals = () => Object.keys(labels).forEach(id => { $('#' + id + '-val').textContent = labels[id](+$('#' + id).value); });
    const autoW = () => { if (!$('#ph-autofit').checked) return; const s = CS.Photo.fitSize(ph.aspectNow(), +$('#ph-hoop').value, $('#ph-fabric').value); $('#ph-w').max = Math.max(250, s.w); $('#ph-w').value = s.w; };
    const run = debounce(() => { showVals(); convertPhoto(); }, 220);
    ['ph-k', 'ph-b', 'ph-c', 'ph-s', 'ph-d'].forEach(id => $('#' + id).oninput = () => { showVals(); run(); });
    $('#ph-w').oninput = () => { $('#ph-autofit').checked = false; showVals(); run(); };
    ['ph-hoop', 'ph-fabric', 'ph-crop', 'ph-autofit'].forEach(id => $('#' + id).onchange = () => { autoW(); showVals(); run(); });
    ['ph-clean', 'ph-bg'].forEach(id => $('#' + id).onchange = run);
    ph.autoW = autoW; ph.showVals = showVals;
    showVals();
    const drop = $('#ph-drop');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) loadPhoto(f); });
    $('#ph-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadPhoto(f); };
    $('#ph-reset').onclick = resetPhoto;
    $('#ph-open').onclick = () => { if (!ph.result) return; const p = ph.result.clone(); p.title = $('#ph-title').value || 'My Photo'; loadIntoDesigner(p, null); showTab('designer'); };
  }
  // Forget the photo and put every control back to its default (the HTML's initial values).
  function resetPhoto() {
    ph.img = null; ph.result = null; ph.aspect = 1;
    $('#ph-orig').innerHTML = '<div class="empty">No picture yet</div>';
    $('#ph-result').innerHTML = '<div class="empty">Choose a photo to begin</div>';
    $('#ph-stats').innerHTML = ''; $('#ph-palette').innerHTML = '';
    $('#ph-open').disabled = true; $('#ph-reset').disabled = true;
    $('#ph-w').max = 250;
    $$('#ph-opts input').forEach(el => { if (el.type === 'checkbox') el.checked = el.defaultChecked; else el.value = el.defaultValue; });
    $('#ph-crop').value = 'none';
    $('#ph-hoop').value = prefs.hoop; $('#ph-fabric').value = prefs.fabricId;
    ph.showVals();
    toast('Photo cleared. Choose a new one to begin.');
  }
  async function loadPhoto(file) {
    try {
      const img = await CS.Photo.loadFile(file);
      ph.img = img; ph.aspect = (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
      $('#ph-orig').innerHTML = ''; $('#ph-orig').appendChild(img);
      $('#ph-title').value = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 40) || 'My Photo';
      $('#ph-autofit').checked = true; ph.autoW(); ph.showVals(); convertPhoto(); $('#ph-reset').disabled = false;
    } catch (err) { toast(err.message); }
  }
  function drawPhotoResult() {
    const p = ph.result; if (!p) return;
    const box = $('#ph-result'); box.innerHTML = '';
    const dpr = window.devicePixelRatio || 1;
    const s = Math.max(1, Math.min(10, Math.floor(560 / Math.max(p.width, p.height))));
    const mode = s >= 4 ? prefs.chartMode : 'color'; // too small for symbols or stitch texture: plain color
    const c = document.createElement('canvas'); c.width = p.width * s * dpr; c.height = p.height * s * dpr; // the box's CSS scales it to fit
    CS.renderPattern(c.getContext('2d'), p, { cell: s * dpr, mode, grid: s >= 5 });
    box.appendChild(c);
  }
  function convertPhoto() {
    if (!ph.img) return;
    const w = +$('#ph-w').value, aspect = ph.aspectNow(), hh = Math.max(4, Math.round(w / aspect));
    let crop = { x: 0, y: 0, w: 1, h: 1 };
    if ($('#ph-crop').value === 'square') { if (ph.aspect >= 1) crop = { x: (1 - 1 / ph.aspect) / 2, y: 0, w: 1 / ph.aspect, h: 1 }; else crop = { x: 0, y: (1 - ph.aspect) / 2, w: 1, h: ph.aspect }; }
    const t0 = performance.now();
    const p = CS.Photo.convert(ph.img, {
      width: w, height: hh, crop, maxColors: +$('#ph-k').value, brightness: +$('#ph-b').value / 100, contrast: +$('#ph-c').value / 100,
      saturation: +$('#ph-s').value / 100, dither: +$('#ph-d').value / 100, cleanup: $('#ph-clean').checked, removeBg: $('#ph-bg').checked,
      fabricId: $('#ph-fabric').value, fabricColor: prefs.fabricColor, hoop: +$('#ph-hoop').value, title: $('#ph-title').value
    });
    ph.result = p;
    drawPhotoResult();
    const st = p.stats(), fin = p.finishedSize(), fits = CS.fitsHoopReach(stitchReach(p), p.hoop, p.fabricId);
    $('#ph-stats').innerHTML = `<b>${p.width} × ${p.height}</b> stitches &middot; <b>${st.reduce((a, e) => a + e.total, 0).toLocaleString()}</b> stitches &middot; <b>${p.palette.length}</b> DMC colors &middot; ${fmtIn(fin.w)}" × ${fmtIn(fin.h)}" finished` +
      (fits ? '' : ` &middot; <span class="warn">bigger than a ${p.hoop}" hoop</span>`) + ` <small>(${Math.round(performance.now() - t0)} ms)</small>`;
    $('#ph-palette').innerHTML = st.filter(e => e.total).sort((a, b) => b.total - a.total).map(e => `<span class="pc"><i style="background:${p.colorHex(e.ci)}"></i>${esc(p.palette[e.ci - 1].dmc)} <span class="hint">${e.total}</span></span>`).join('');
    $('#ph-open').disabled = false;
  }

  /* ===================================================================== START */
  buildLibrary();
  buildToolbar();
  buildPhoto();
  (function restore() {
    const cur = store.get('css.current', null);
    let p = null;
    if (cur && cur.data) { try { p = CS.Pattern.fromJSON(cur.data); docId = cur.docId || null; } catch (e) { p = null; } }
    if (!p) { const s = inscribed(prefs.hoop, prefs.fabricId); p = blankPattern(s, s, { title: 'My First Design', hoop: prefs.hoop, fabricId: prefs.fabricId, fabricColor: prefs.fabricColor }); }
    fillSelect($('#d-mode'), CHART_MODES, prefs.chartMode); editor.mode = prefs.chartMode;
    editor.setPattern(p);
    syncDesignerControls(); renderThreads(); updateStatus();
  })();
  window.CSApp = { editor, showTab, openDetail, loadIntoDesigner, get hoop() { return hoop3d; } };
})();
