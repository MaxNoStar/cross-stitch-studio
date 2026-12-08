/* Procedural designs. generate(D, opts) receives D = usable diameter in stitches for the chosen hoop/fabric,
   and returns a CS.Pattern sized to fit inside that circle. */
window.CS = window.CS || {};
(function () {
  const P = () => CS.Pattern;
  const TAU = Math.PI * 2;

  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function make(w, h, opts, title) { return new (P())(Math.max(4, w | 0), Math.max(4, h | 0), Object.assign({}, opts, { title })); }
  function odd(n) { n = Math.floor(n); return n % 2 ? n : n - 1; }
  const inscribed = D => Math.floor(D / Math.SQRT2);

  function seg(px, py, ax, ay, bx, by) { // distance point->segment
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    let t = ((px - ax) * dx + (py - ay) * dy) / l2; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  /* ---------- Mandala ---------- */
  const MANDALA_PALETTES = {
    spring: { a: '3326', a2: '818', b: '3347', c: '209', c2: '211', d: '725', e: '3348', f: '899' },
    summer: { a: '740', a2: '742', b: '3845', c: '973', c2: '445', d: '947', e: '996', f: '666' },
    autumn: { a: '920', a2: '922', b: '3347', c: '783', c2: '3855', d: '919', e: '469', f: '898' },
    winter: { a: '312', a2: '3325', b: 'E168', c: '334', c2: '3753', d: '820', e: '775', f: '336' },
    everyday: { a: '3685', a2: '3687', b: '501', c: '3608', c2: '3609', d: '783', e: '503', f: '550' }
  };
  function mandala(D, opts, pal, k1, k2) {
    const N = odd(D);
    const p = make(N, N, opts, opts.title);
    const col = {}; Object.keys(pal).forEach(k => { col[k] = p.addColor(pal[k]); });
    const c = (N - 1) / 2, R = N / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - c, dy = y - c, r = Math.hypot(dx, dy) / R, th = Math.atan2(dy, dx) + Math.PI / 2;
      if (r > 1) continue;
      let v = 0;
      // outer petals
      const outerShape = Math.pow(Math.abs(Math.cos(k1 * th / 2)), 0.6);
      if (r >= 0.6 && (r - 0.6) / 0.4 < outerShape) v = (r - 0.6) / 0.4 < outerShape * 0.55 ? col.a2 : col.a;
      // ring band
      if (r >= 0.55 && r < 0.6) v = col.b;
      // mid scallops
      const sc = 0.32 + 0.23 * Math.pow(Math.abs(Math.cos(k2 * th / 2)), 1.5);
      if (r >= 0.3 && r < sc) v = r < sc - 0.06 ? col.c2 : col.c;
      // dots ring between petals
      const dotAng = Math.round(th / (TAU / k1)) * (TAU / k1) + TAU / k1 / 2;
      const ddx = r * Math.cos(th) - 0.52 * Math.cos(dotAng), ddy = r * Math.sin(th) - 0.52 * Math.sin(dotAng);
      if (!v && Math.hypot(ddx, ddy) < Math.max(0.035, 1.2 / R)) v = col.d;
      // inner star
      const st = 0.14 + 0.12 * Math.pow(Math.abs(Math.cos(k2 * th / 4 + Math.PI / 4)), 3);
      if (r < 0.3 && r < st) v = col.e;
      if (r >= 0.27 && r < 0.3) v = col.f;
      if (r < 0.1) v = col.d;
      if (r < 0.05) v = col.f;
      if (v) p.setFull(x, y, v);
    }
    p.compactPalette();
    return p;
  }
  [['spring', 'Spring Blossom Mandala', 12, 6], ['summer', 'Summer Sun Mandala', 16, 8], ['autumn', 'Harvest Mandala', 10, 5],
   ['winter', 'Frost Mandala', 12, 12], ['everyday', 'Rosewood Mandala', 8, 8]].forEach(([season, title, k1, k2]) => {
    CS.registerGenerator({
      id: 'gen-mandala-' + season, title, season, tags: ['mandala', 'geometric', 'scalable'],
      generate: (D, opts) => mandala(D, Object.assign({}, opts, { title }), MANDALA_PALETTES[season], k1, k2)
    });
  });

  /* ---------- Snowflake ---------- */
  function snowflake(D, opts, colors, seed) {
    const N = odd(D), p = make(N, N, opts, opts.title);
    const main = p.addColor(colors[0]), light = p.addColor(colors[1]), tip = p.addColor(colors[2]);
    const c = (N - 1) / 2, R = N / 2 - 2 - N * 0.008; // leave room for branch tips and stitch width
    const rand = rng(seed);
    const segs = [];
    const branches = [0.3 + rand() * 0.1, 0.5 + rand() * 0.1, 0.72 + rand() * 0.06];
    const blen = [0.18 + rand() * 0.08, 0.2 + rand() * 0.08, 0.12 + rand() * 0.05];
    for (let a = 0; a < 6; a++) {
      const ang = a * TAU / 6 - Math.PI / 2, ux = Math.cos(ang), uy = Math.sin(ang);
      segs.push([0, 0, ux * R, uy * R, 0]);
      branches.forEach((t, i) => {
        const bx = ux * R * t, by = uy * R * t, L = R * blen[i];
        [-1, 1].forEach(s => {
          const ba = ang + s * Math.PI / 3;
          segs.push([bx, by, bx + Math.cos(ba) * L, by + Math.sin(ba) * L, 1]);
        });
      });
    }
    const thick = Math.max(0.55, N / 90);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = x - c, py = y - c, r = Math.hypot(px, py);
      let hit = -1;
      for (const s of segs) if (seg(px, py, s[0], s[1], s[2], s[3]) <= thick) { hit = Math.max(hit, s[4]); }
      // center hexagon
      const hexR = R * 0.13;
      if (r < hexR) hit = Math.max(hit, 0);
      if (hit >= 0) p.setFull(x, y, r > R * 0.88 ? tip : (hit === 1 ? light : main));
    }
    for (let a = 0; a < 6; a++) {
      const ang = a * TAU / 6 - Math.PI / 2;
      p.knots.push({ x: Math.round(c + Math.cos(ang) * (R + 0.8)) + 0.5, y: Math.round(c + Math.sin(ang) * (R + 0.8)) + 0.5, c: tip, type: 'french' });
    }
    return p;
  }
  CS.registerGenerator({ id: 'gen-snowflake-ice', title: 'Ice Crystal Snowflake', season: 'winter', tags: ['snowflake', 'scalable'],
    generate: (D, o) => snowflake(D, Object.assign({}, o, { title: 'Ice Crystal Snowflake' }), ['312', '3325', 'E168'], 7) });
  CS.registerGenerator({ id: 'gen-snowflake-frost', title: 'Frosted Snowflake', season: 'winter', tags: ['snowflake', 'scalable'],
    generate: (D, o) => snowflake(D, Object.assign({}, o, { title: 'Frosted Snowflake' }), ['820', '334', 'E5200'], 23) });
  CS.registerGenerator({ id: 'gen-snowflake-christmas', title: 'Christmas Snowflake', season: 'holiday', tags: ['christmas', 'snowflake', 'scalable'],
    generate: (D, o) => snowflake(D, Object.assign({}, o, { title: 'Christmas Snowflake' }), ['321', '699', 'E3821'], 41) });

  /* ---------- Quilt blocks ---------- */
  // unit notation: 'X' solid; 'X/Y' X upper-left, Y lower-right; 'X\\Y' X upper-right, Y lower-left
  const BLOCKS = {
    sawtooth: [['B', 'B/A', 'B\\A', 'B'], ['B/A', 'C', 'C', 'B\\A'], ['A\\B', 'C', 'C', 'A/B'], ['B', 'A\\B', 'A/B', 'B']],
    pinwheel: [['B\\A', 'A/B'], ['B/A', 'A\\B']],
    ninepatch: [['A', 'B', 'A'], ['B', 'C', 'B'], ['A', 'B', 'A']],
    hourglass: [['A/B', 'B\\A'], ['B\\A', 'A/B']]
  };
  function quilt(D, opts, blockId, colors, grid) {
    const block = BLOCKS[blockId], bu = block.length;
    const side = inscribed(D);
    while (grid > 1 && Math.floor((side - 2) / (bu * grid)) < 2) grid--; // fewer blocks in small hoops
    const units = bu * grid;
    const u = Math.max(2, Math.floor((side - 2) / units));
    const inner = u * units, S = inner + 2;
    const p = make(S, S, opts, opts.title);
    const col = {}; Object.keys(colors).forEach(k => { col[k] = p.addColor(colors[k]); });
    const put = (x, y, c) => p.setFull(x, y, c);
    for (let by = 0; by < grid; by++) for (let bx = 0; bx < grid; bx++) {
      const alt = (bx + by) % 2 === 1 && colors.A2;
      for (let uy = 0; uy < bu; uy++) for (let ux = 0; ux < bu; ux++) {
        let spec = block[uy][ux];
        if (alt) spec = spec.replace(/A/g, 'D');
        const ox = 1 + (bx * bu + ux) * u, oy = 1 + (by * bu + uy) * u;
        const m = spec.match(/^(\w)(?:([\/\\])(\w))?$/);
        const A = col[m[1] === 'D' ? 'A2' : m[1]], sep = m[2], B = m[3] ? col[m[3] === 'D' ? 'A2' : m[3]] : 0;
        for (let j = 0; j < u; j++) for (let i = 0; i < u; i++) {
          const x = ox + i, y = oy + j;
          if (!sep) { put(x, y, A); continue; }
          if (sep === '/') { // diagonal from bottom-left to top-right
            const s = i + j - (u - 1);
            if (s < 0) put(x, y, A); else if (s > 0) put(x, y, B);
            else { p.setPart(x, y, CS.PART.T + 0, A); p.setPart(x, y, CS.PART.Q + 3, B); }
          } else {
            const s = i - j;
            if (s > 0) put(x, y, A); else if (s < 0) put(x, y, B);
            else { p.setPart(x, y, CS.PART.T + 1, A); p.setPart(x, y, CS.PART.Q + 2, B); }
          }
        }
      }
    }
    // binding
    const bind = col.E || col.A;
    for (let i = 0; i < S; i++) { put(i, 0, bind); put(i, S - 1, bind); put(0, i, bind); put(S - 1, i, bind); }
    p.compactPalette();
    return p;
  }
  [
    ['gen-quilt-spring', 'Spring Sawtooth Star Quilt', 'spring', 'sawtooth', { A: '3326', A2: '3347', B: 'White', C: '727', E: '3348' }, 3],
    ['gen-quilt-summer', 'Summer Pinwheel Quilt', 'summer', 'pinwheel', { A: '996', A2: '740', B: 'White', E: '973' }, 4],
    ['gen-quilt-autumn', 'Autumn Hourglass Quilt', 'autumn', 'hourglass', { A: '920', A2: '3347', B: '3855', E: '898' }, 4],
    ['gen-quilt-winter', 'Winter Star Quilt', 'winter', 'sawtooth', { A: '334', A2: '820', B: 'White', C: 'E168', E: '336' }, 3],
    ['gen-quilt-christmas', 'Christmas Star Quilt', 'holiday', 'sawtooth', { A: '321', A2: '699', B: 'Ecru', C: 'E3821', E: '498' }, 3],
    ['gen-quilt-ninepatch', 'Country Nine-Patch', 'everyday', 'ninepatch', { A: '3721', B: 'Ecru', C: '3768', E: '3371' }, 3]
  ].forEach(([id, title, season, block, colors, grid]) => {
    CS.registerGenerator({ id, title, season, tags: ['quilt', 'geometric', 'scalable', season === 'holiday' ? 'christmas' : season],
      generate: (D, o) => quilt(D, Object.assign({}, o, { title }), block, colors, grid) });
  });

  /* ---------- Wreath (with optional center text) ---------- */
  const WREATHS = {
    spring: { vine: '3347', leaf: ['3347', '3348'], flower: [['3326', '899'], ['211', '209'], ['727', '725']], center: '725', word: 'Spring' },
    summer: { vine: '702', leaf: ['702', '704'], flower: [['973', '972'], ['740', '741'], ['3705', '3706']], center: '898', word: 'Summer' },
    autumn: { vine: '433', leaf: ['920', '783', '3347'], flower: [['971', '970'], ['919', '921']], center: '938', word: 'Autumn', leafy: true },
    winter: { vine: '890', leaf: ['699', '701'], flower: [['321', '498']], center: '321', word: 'Winter', berries: true },
    christmas: { vine: '890', leaf: ['699', '701', '3346'], flower: [['666', '321']], center: 'E3821', word: 'Noel', berries: true },
    welcome: { vine: '3346', leaf: ['3346', '3347'], flower: [['3687', '3688'], ['3823', '3822']], center: '783', word: 'Welcome' },
    roses: { vine: '3345', leaf: ['3346', '3347', '989'], flower: [['3705', '321', '815'], ['3689', '3688', '3687']], center: '815', word: 'Love', roses: true, textColor: '815' }
  };
  function wreath(D, opts, w, defaultWord) {
    const N = odd(D), p = make(N, N, opts, opts.title);
    const c = (N - 1) / 2, R = N / 2 * 0.78;
    const vine = p.addColor(w.vine);
    const leaves = w.leaf.map(l => p.addColor(l));
    const flowers = w.flower.map(f => f.map(id => p.addColor(id)));
    const center = p.addColor(w.center);
    const scale = N / 60;
    // vine ring
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const r = Math.hypot(x - c, y - c);
      if (Math.abs(r - R) < Math.max(0.6, 0.5 * scale)) p.setFull(x, y, vine);
    }
    // leaves: ellipses tangent to the ring, alternating in/out
    const nLeaves = Math.max(12, Math.round(TAU * R / (4.2 * scale)));
    const L = 3.4 * scale, Wd = 1.4 * scale;
    for (let i = 0; i < nLeaves; i++) {
      const a = i / nLeaves * TAU, side = i % 2 ? 1 : -1;
      const baseX = c + Math.cos(a) * R, baseY = c + Math.sin(a) * R;
      const tilt = a + Math.PI / 2 + side * 0.75; // direction of leaf
      const cx = baseX + Math.cos(tilt) * L * 0.9, cy = baseY + Math.sin(tilt) * L * 0.9;
      const lc = leaves[i % leaves.length];
      const ext = Math.ceil(L + 2);
      for (let y = Math.floor(cy - ext); y <= cy + ext; y++) for (let x = Math.floor(cx - ext); x <= cx + ext; x++) {
        const dx = x - cx, dy = y - cy;
        const u = dx * Math.cos(tilt) + dy * Math.sin(tilt), v = -dx * Math.sin(tilt) + dy * Math.cos(tilt);
        if ((u * u) / (L * L) + (v * v) / (Wd * Wd) <= 1) p.setFull(x, y, lc);
      }
    }
    // flowers or berries
    const nFl = Math.max(5, Math.round(nLeaves / (w.roses ? 3 : 4)));
    for (let i = 0; i < nFl; i++) {
      const a = (i + 0.5) / nFl * TAU;
      const fx = c + Math.cos(a) * R, fy = c + Math.sin(a) * R;
      const [pc, pd, pk] = flowers[i % flowers.length];
      if (w.roses) {
        // spiral rose: light rim on the upper left, mid petals, a dark spiral and heart
        const fr = Math.max(2.2, 3.4 * scale);
        for (let y = Math.floor(fy - fr - 1); y <= fy + fr + 1; y++) for (let x = Math.floor(fx - fr - 1); x <= fx + fr + 1; x++) {
          const dx = x - fx, dy = y - fy, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
          const edge = fr * (0.88 + 0.12 * Math.cos(5 * ang + i)); // scalloped outer petals
          if (d > edge) continue;
          const sN = d / edge, sp = ((sN * 2.2 - ang / TAU) % 1 + 1) % 1;
          let v = pd;
          if (sN < 0.78 && sp < 0.3) v = pk;
          if (sN >= 0.72 && dx + dy < 0) v = pc;
          if (sN < 0.18) v = pk;
          p.setFull(x, y, v);
        }
      } else if (w.berries) {
        const br = Math.max(0.9, 1.1 * scale);
        [[0, 0], [1.6, 1], [-1.4, 1.2]].forEach(([ox, oy]) => {
          const bx = fx + ox * scale * 1.2, by = fy + oy * scale * 1.2;
          for (let y = Math.floor(by - 3 * scale - 1); y <= by + 3 * scale + 1; y++) for (let x = Math.floor(bx - 3 * scale - 1); x <= bx + 3 * scale + 1; x++) {
            const d = Math.hypot(x - bx, y - by);
            if (d <= br) p.setFull(x, y, d < br * 0.5 && br > 1.5 ? pc : pd);
          }
        });
      } else {
        const fr = 2.6 * scale, k = 5;
        for (let y = Math.floor(fy - fr - 1); y <= fy + fr + 1; y++) for (let x = Math.floor(fx - fr - 1); x <= fx + fr + 1; x++) {
          const dx = x - fx, dy = y - fy, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx) + a;
          const petal = fr * (0.55 + 0.45 * Math.abs(Math.cos(k * th / 2)));
          if (d <= petal) p.setFull(x, y, d < fr * 0.3 ? center : (d < petal * 0.6 ? pd : pc));
        }
      }
    }
    // center text
    const text = (opts.text != null ? opts.text : defaultWord) || '';
    if (text) {
      const maxW = R * 1.5;
      let font = 'large';
      let t = CS.textCells(text, font, 1);
      if (t.width > maxW) { font = 'small'; t = CS.textCells(text, font, 1); }
      const s = Math.max(1, Math.floor(Math.min(maxW / t.width, (R * 0.6) / t.height)));
      const tc = p.addColor(w.textColor || w.flower[0][1]);
      const ox = Math.round(c - t.width * s / 2), oy = Math.round(c - t.height * s / 2);
      t.cells.forEach(([x, y]) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.setFull(ox + x * s + i, oy + y * s + j, tc); });
    }
    p.compactPalette();
    return p;
  }
  [['spring', 'Spring Flower Wreath', 'spring'], ['summer', 'Summer Sunflower Wreath', 'summer'], ['autumn', 'Autumn Leaf Wreath', 'autumn'],
   ['winter', 'Winter Berry Wreath', 'winter'], ['christmas', 'Christmas Holly Wreath', 'holiday'], ['welcome', 'Welcome Wreath', 'everyday']].forEach(([k, title, season]) => {
    CS.registerGenerator({ id: 'gen-wreath-' + k, title, season, tags: ['wreath', 'text', 'scalable'].concat(k === 'christmas' ? ['christmas'] : []),
      textOption: { label: 'Center words', default: WREATHS[k].word },
      generate: (D, o) => wreath(D, Object.assign({}, o, { title }), WREATHS[k], WREATHS[k].word) });
  });

  CS.registerGenerator({
    id: 'gen-rose-wreath', title: 'Rose Wreath (any size)', season: 'everyday', tags: ['rose', 'roses', 'flower', 'wreath', 'love', 'text', 'scalable'],
    textOption: { label: 'Center words', default: 'Love' },
    generate: (D, o) => wreath(D, Object.assign({}, o, { title: 'Rose Wreath' }), WREATHS.roses, 'Love')
  });

  /* ---------- Monogram ---------- */
  CS.registerGenerator({
    id: 'gen-monogram', title: 'Floral Monogram', season: 'everyday', tags: ['monogram', 'initial', 'wedding', 'gift', 'scalable'],
    textOption: { label: 'Initial(s)', default: 'A' },
    generate: function (D, o) {
      const w = Object.assign({}, WREATHS.welcome, { textColor: '3685' });
      return wreath(D, Object.assign({}, o, { title: 'Floral Monogram', text: (o.text || 'A').slice(0, 3).toUpperCase() }), w, 'A');
    }
  });

  /* ---------- Nordic star sampler ---------- */
  function nordic(D, opts, c1, c2) {
    const S = inscribed(D);
    const p = make(S, S, opts, opts.title);
    const a = p.addColor(c1), b = p.addColor(c2);
    const star = (cx, cy, R, col) => {
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const ax = Math.abs(x), ay = Math.abs(y);
        const inStar = (ax + ay <= R) || (Math.max(ax, ay) <= Math.round(R * 0.62));
        const cut = (x === 0 || y === 0 || ax === ay) && (ax + ay) > 0;
        if (inStar && !cut) p.setFull(cx + x, cy + y, col);
      }
    };
    const R = Math.max(4, Math.floor(S / 9));
    const cell = R * 2 + 3;
    const n = Math.max(1, Math.floor((S - 6) / cell));
    const off = Math.floor((S - n * cell) / 2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      star(off + i * cell + Math.floor(cell / 2), off + j * cell + Math.floor(cell / 2), R, (i + j) % 2 ? b : a);
    }
    // zigzag border
    for (let i = 0; i < S; i++) {
      const z = i % 4 < 2 ? i % 4 : 4 - i % 4;
      p.setFull(i, z, a); p.setFull(i, S - 1 - z, a); p.setFull(z, i, a); p.setFull(S - 1 - z, i, a);
    }
    return p;
  }
  CS.registerGenerator({ id: 'gen-nordic-red', title: 'Nordic Star Sampler', season: 'winter', tags: ['nordic', 'stars', 'scalable'],
    generate: (D, o) => nordic(D, Object.assign({}, o, { title: 'Nordic Star Sampler' }), '321', '498') });
  CS.registerGenerator({ id: 'gen-nordic-blue', title: 'Blue Nordic Stars', season: 'winter', tags: ['nordic', 'stars', 'scalable'],
    generate: (D, o) => nordic(D, Object.assign({}, o, { title: 'Blue Nordic Stars' }), '820', '334') });

  /* ---------- Heart medallion ---------- */
  function heartIn(x, y) { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; }
  CS.registerGenerator({
    id: 'gen-heart-medallion', title: 'Valentine Heart Medallion', season: 'holiday', tags: ['valentine', 'hearts', 'love', 'scalable'],
    textOption: { label: 'Words', default: 'Love' },
    generate: function (D, o) {
      const N = odd(D), p = make(N, N, o, 'Valentine Heart Medallion');
      const red = p.addColor('321'), pink = p.addColor('3326'), dark = p.addColor('498'), lt = p.addColor('818');
      const c = (N - 1) / 2, R = N / 2;
      // big heart
      const big = R * 0.62;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const hx = (x - c) / big, hy = -(y - c) / big + 0.15;
        if (heartIn(hx * 0.9, hy * 0.9)) {
          const edge = !heartIn(hx * 0.98, hy * 0.98);
          p.setFull(x, y, edge ? dark : red);
        }
      }
      // ring of small hearts
      const n = Math.max(10, Math.round(N / 6)), sr = Math.max(2.2, R * 0.09);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, hx0 = c + Math.cos(a) * R * 0.86, hy0 = c + Math.sin(a) * R * 0.86;
        for (let y = Math.floor(hy0 - sr * 1.5); y <= hy0 + sr * 1.5; y++) for (let x = Math.floor(hx0 - sr * 1.5); x <= hx0 + sr * 1.5; x++) {
          if (heartIn((x - hx0) / sr, -(y - hy0) / sr + 0.15)) p.setFull(x, y, i % 2 ? pink : red);
        }
      }
      const text = o.text != null ? o.text : 'Love';
      if (text) {
        let t = CS.textCells(text, 'large', 1);
        if (t.width > big * 1.3) t = CS.textCells(text, 'small', 1);
        const s = Math.max(1, Math.floor(Math.min(big * 1.3 / t.width, big * 0.5 / t.height)));
        const ox = Math.round(c - t.width * s / 2), oy = Math.round(c - t.height * s / 2 - big * 0.05);
        t.cells.forEach(([x, y]) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.setFull(ox + x * s + i, oy + y * s + j, lt); });
      }
      return p;
    }
  });

  /* ---------- Sunburst ---------- */
  CS.registerGenerator({
    id: 'gen-sunburst', title: 'Sunburst', season: 'summer', tags: ['sun', 'geometric', 'scalable'],
    generate: function (D, o) {
      const N = odd(D), p = make(N, N, o, 'Sunburst');
      const y1 = p.addColor('973'), y2 = p.addColor('972'), or1 = p.addColor('740'), or2 = p.addColor('947'), face = p.addColor('445');
      const c = (N - 1) / 2, R = N / 2, k = 16;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x - c, dy = y - c, r = Math.hypot(dx, dy) / R, th = Math.atan2(dy, dx);
        if (r > 1) continue;
        const ray = 1 - Math.abs(((th / TAU * k) % 1 + 1) % 1 * 2 - 1); // 0..1 triangle wave
        const idx = Math.floor(((th / TAU * k) % k + k) % k);
        const long = idx % 2 === 0 ? 1 : 0.8;
        if (r < 0.4) p.setFull(x, y, r < 0.33 ? face : y2);
        else if (r < 0.42 + (long - 0.42) * ray) p.setFull(x, y, idx % 2 ? (r < 0.6 ? y1 : y2) : (r < 0.65 ? or1 : or2));
      }
      return p;
    }
  });

  /* ---------- Rainbow ---------- */
  CS.registerGenerator({
    id: 'gen-rainbow', title: 'Rainbow Arch (fills any hoop)', season: 'spring', tags: ['rainbow', 'scalable'],
    generate: function (D, o) {
      const W = Math.floor(D * 0.9), H = Math.floor(W * 0.62);
      const p = make(W, H, o, 'Rainbow Arch (fills any hoop)');
      const bands = ['3705', '741', '973', '703', '996', '3746'].map(id => p.addColor(id));
      const cloud = p.addColor('White'), cloudSh = p.addColor('3072');
      const cx = (W - 1) / 2, cy = H * 0.86, R = W * 0.44, bw = R * 0.5 / bands.length;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const r = Math.hypot(x - cx, y - cy);
        if (y > cy) continue;
        const i = Math.floor((R - r) / bw);
        if (i >= 0 && i < bands.length) p.setFull(x, y, bands[i]);
      }
      [cx - R + bw * 3, cx + R - bw * 3].forEach(px => {
        const s = W / 50;
        [[0, 0, 4], [-3.5, 1, 3], [3.5, 1, 3], [-1.5, -2.2, 3]].forEach(([ox, oy, rr]) => {
          const bx = px + ox * s, by = cy + oy * s, r0 = rr * s;
          for (let y = Math.floor(by - r0); y <= by + r0; y++) for (let x = Math.floor(bx - r0); x <= bx + r0; x++) {
            const d = Math.hypot(x - bx, y - by);
            if (d <= r0) p.setFull(x, y, (y - by) > r0 * 0.45 ? cloudSh : cloud);
          }
        });
      });
      return p;
    }
  });

  /* ---------- Kaleidoscope (random, 8-fold) ---------- */
  CS.registerGenerator({
    id: 'gen-kaleidoscope', title: 'Kaleidoscope (new every time)', season: 'everyday', tags: ['geometric', 'random', 'scalable'],
    random: true,
    generate: function (D, o) {
      const N = odd(Math.floor(D * 0.95)), p = make(N, N, o, 'Kaleidoscope');
      const rand = rng(o.seed || (Date.now() & 0xffff));
      const cottons = CS.DMC.list.filter(t => t.kind === 'cotton' && !['White', 'B5200', 'Ecru'].includes(t.id));
      const base = cottons[Math.floor(rand() * cottons.length)];
      const baseLab = CS.Color.hexToLab(base.hex);
      // pick a harmonious palette: colors with varied lightness, moderate distance from base
      const picks = [base];
      for (let tries = 0; picks.length < 6 && tries < 3000; tries++) {
        const t = cottons[Math.floor(rand() * cottons.length)];
        const lab = CS.Color.hexToLab(t.hex);
        const dB = CS.Color.deltaE2000(lab, baseLab);
        if (dB > 12 && dB < 45 && picks.every(q => CS.Color.deltaE2000(lab, CS.Color.hexToLab(q.hex)) > 9)) picks.push(t);
      }
      const cols = picks.map(t => p.addColor(t.id));
      const c = (N - 1) / 2;
      const blobs = [];
      for (let i = 0; i < 14; i++) blobs.push({ r: rand() * 0.95, a: rand() * Math.PI / 4, s: 0.04 + rand() * 0.12, col: cols[Math.floor(rand() * cols.length)] });
      blobs.sort((u, v) => v.s - u.s);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let dx = Math.abs(x - c), dy = Math.abs(y - c);
        if (dy > dx) { const t = dx; dx = dy; dy = t; }
        const r = Math.hypot(dx, dy) / (N / 2);
        if (r > 1) continue;
        const a = Math.atan2(dy, dx);
        let v = 0;
        for (const b of blobs) {
          const ex = r * Math.cos(a) - b.r * Math.cos(b.a), ey = r * Math.sin(a) - b.r * Math.sin(b.a);
          if (Math.hypot(ex, ey) < b.s) v = b.col;
        }
        if (Math.abs(r - 0.98) < 0.02 + 0.5 / N) v = cols[0];
        if (v) p.setFull(x, y, v);
      }
      p.compactPalette();
      return p;
    }
  });

  /* ---------- Words sampler ---------- */
  CS.registerGenerator({
    id: 'gen-words', title: 'Your Words Sampler', season: 'everyday', tags: ['text', 'name', 'custom', 'gift', 'scalable'],
    textOption: { label: 'Words (use | for a new line)', default: 'Home|Sweet|Home' },
    generate: function (D, o) {
      const lines = String(o.text || 'Home|Sweet|Home').split('|').map(s => s.trim()).filter(Boolean);
      const S = inscribed(D);
      const p = make(S, S, o, 'Words Sampler');
      const tc = p.addColor('3721'), bc = p.addColor('3346'), hc = p.addColor('3712');
      // border of little hearts and vines
      for (let i = 0; i < S; i++) {
        [[i, 1], [i, S - 2], [1, i], [S - 2, i]].forEach(([x, y]) => p.setFull(x, y, bc));
      }
      const step = 8;
      for (let i = 5; i < S - 5; i += step) {
        [[i, 4], [i, S - 7], [4, i], [S - 7, i]].forEach(([x, y]) => {
          ['.#.#.', '#####', '.###.', '..#..'].forEach((row, j) => { for (let k = 0; k < 5; k++) if (row[k] === '#' && x + k < S - 3 && y + j < S - 3) p.setFull(x + k - 1, y + j, hc); });
        });
      }
      // text block
      const rendered = lines.map(l => CS.textCells(l, 'large', 1));
      const inner = S - 20;
      const maxW = Math.max(...rendered.map(r => r.width));
      const totalH = rendered.length * 7 + (rendered.length - 1) * 3;
      const s = Math.max(1, Math.floor(Math.min(inner / maxW, inner / totalH)));
      let y0 = Math.round((S - totalH * s) / 2);
      rendered.forEach(r => {
        const x0 = Math.round((S - r.width * s) / 2);
        r.cells.forEach(([x, y]) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.setFull(x0 + x * s + i, y0 + y * s + j, tc); });
        y0 += (7 + 3) * s;
      });
      return p;
    }
  });

  /* ---------- Christmas generators ---------- */
  // Stamp lines of text centred on (cx, cy) inside maxW x maxH. Tries the large font, then the small one,
  // then puts everything on one line. Returns the box used, or null if nothing fits (never overflows).
  function stampLines(p, text, cx, cy, maxW, maxH, colors) {
    let lines = String(text || '').split('|').map(s => s.trim()).filter(Boolean);
    if (!lines.length || maxW < 3 || maxH < 5) return null;
    const tries = [];
    ['large', 'small'].forEach(f => { tries.push([f, lines]); if (lines.length > 1) tries.push([f, [lines.join(' ')]]); });
    for (const [font, ls] of tries) {
      const r = ls.map(l => CS.textCells(l, font, 1));
      const fh = r[0].height, gap = font === 'large' ? 2 : 1;
      const w = Math.max(...r.map(t => t.width)), h = r.length * fh + (r.length - 1) * gap;
      if (w > maxW || h > maxH) continue;
      const s = Math.max(1, Math.floor(Math.min(maxW / w, maxH / h)));
      let y0 = Math.round(cy - h * s / 2);
      r.forEach((t, li) => {
        const x0 = Math.round(cx - t.width * s / 2), col = colors[li % colors.length];
        t.cells.forEach(([x, y]) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.setFull(x0 + x * s + i, y0 + y * s + j, col); });
        y0 += (fh + gap) * s;
      });
      return { x: Math.round(cx - w * s / 2), y: Math.round(cy - h * s / 2), w: w * s, h: h * s };
    }
    return null;
  }
  // Stamp a small bitmap motif; map: char -> palette index. Scale s >= 1.
  function stampMotif(p, rows, x0, y0, map, s, clip) {
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!map[ch]) return;
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
        const px = x0 + x * s + i, py = y0 + y * s + j;
        if (!clip || clip(px, py)) p.setFull(px, py, map[ch]);
      }
    }));
  }
  const XMAS_MOTIFS = {
    // every motif is 9 x 9
    tree: ['....Y....', '...GGG...', '..GGRGG..', '...GGG...', '..GGGGG..', '.GRGGGGG.', 'GGGGGGRGG', '....B....', '...BBB...'],
    star: ['....Y....', '...YYY...', 'YYYYYYYYY', '.YYYYYYY.', '..YYYYY..', '..YYYYY..', '.YYY.YYY.', '.YY...YY.', '.........'],
    heart: ['.........', '.RR...RR.', 'RRRR.RRRR', 'RRRRRRRRR', 'RRRRRRRRR', '.RRRRRRR.', '..RRRRR..', '...RRR...', '....R....'],
    flake: ['....I....', '.I..I..I.', '..I.I.I..', '...III...', 'IIIIIIIII', '...III...', '..I.I.I..', '.I..I..I.', '....I....'],
    gift: ['..R...R..', '...R.R...', 'GGGGRGGGG', 'GGGGRGGGG', 'GGGGRGGGG', 'RRRRRRRRR', 'GGGGRGGGG', 'GGGGRGGGG', 'GGGGRGGGG'],
    bell: ['....Y....', '...YYY...', '..YYYYY..', '..YYYYY..', '..YYYYY..', '.YYYYYYY.', 'YYYYYYYYY', '....D....', '.........']
  };
  const HOLLY = ['GG.......GG', 'GGGG...GGGG', '.GGGG.GGGG.', 'GGGGRRRGGGG', '.GG.RRR.GG.', '.....R.....'];

  // Christmas Bauble: round ornament with cap and loop, Nordic star band and gold zigzags; optional name/year on the band.
  CS.registerGenerator({
    id: 'gen-ornament-christmas', title: 'Christmas Bauble', season: 'holiday', tags: ['christmas', 'ornament', 'nordic', 'name', 'scalable'],
    textOption: { label: 'Name or year on the band (optional)', default: '' },
    generate: function (D, o) {
      const N = odd(D), p = make(N, N, o, 'Christmas Bauble');
      const red = p.addColor('321'), dark = p.addColor('498'), shine = p.addColor('3705'), green = p.addColor('699'),
        white = p.addColor('B5200'), gold = p.addColor('E3821'), goldD = p.addColor('E3852');
      const c = (N - 1) / 2, H = N / 2, R = H * 0.72, bcx = c, bcy = c + H * 0.2;
      // band height: big enough for stars, or for the text if there is any
      const text = String(o.text || '').trim();
      let bandHalf = Math.max(2.5, R * 0.17);
      const chord = h => 2 * Math.sqrt(Math.max(0, R * R - h * h)) - 4; // usable band width at half-height h
      let textFits = false;
      if (text) {
        if (CS.textCells(text, 'large', 1).width <= chord(Math.max(bandHalf, 4.5))) { bandHalf = Math.max(bandHalf, 4.5); textFits = true; }
        else if (CS.textCells(text, 'small', 1).width <= chord(Math.max(bandHalf, 3.5))) { bandHalf = Math.max(bandHalf, 3.5); textFits = true; }
      }
      const zig = Math.max(1, Math.round(R / 14));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x - bcx, dy = y - bcy, d = Math.hypot(dx, dy);
        if (d > R) continue;
        let v = red;
        if (d > R * 0.82 && dx + dy > R * 0.35) v = dark;
        // curved highlight on the upper left
        const ang = Math.atan2(dy, dx);
        if (d > R * 0.62 && d < R * 0.62 + Math.max(1.2, R * 0.1) && ang < -Math.PI * 0.6 && ang > -Math.PI * 0.85) v = shine;
        if (Math.abs(dy) < bandHalf) v = green;
        else if (Math.abs(dy) < bandHalf + 1) v = gold;
        // zigzag rows above and below the band
        const zy = Math.abs(dy) - (bandHalf + 1 + R * 0.16);
        const tri = Math.abs(((x % (zig * 4)) + zig * 4) % (zig * 4) - zig * 2) - zig; // -zig..zig
        if (Math.abs(zy - tri) < 0.6 && Math.abs(dy) < R * 0.85) v = gold;
        p.setFull(x, y, v);
      }
      // stars or text on the band
      const bandTop = Math.round(bcy - bandHalf), bandBot = Math.round(bcy + bandHalf);
      if (textFits) {
        stampLines(p, text, bcx, bcy, chord(bandHalf), bandBot - bandTop - 1, [white]);
      } else {
        const sr = Math.max(1, Math.floor(bandHalf - 1.2));
        const step = sr * 2 + 3, n = Math.max(1, Math.floor((R * 1.7) / step));
        for (let i = 0; i < n; i++) {
          const sx = Math.round(bcx + (i - (n - 1) / 2) * step), sy = Math.round(bcy);
          for (let y = -sr; y <= sr; y++) for (let x = -sr; x <= sr; x++) {
            const ax = Math.abs(x), ay = Math.abs(y);
            const inStar = sr < 2 ? (ax + ay <= sr) : ((ax + ay <= sr) || (Math.max(ax, ay) <= Math.round(sr * 0.5)));
            if (inStar && Math.hypot(sx + x - bcx, sy + y - bcy) < R - 1) p.setFull(sx + x, sy + y, white);
          }
        }
      }
      // cap and loop
      const capW = Math.max(3, Math.round(H * 0.15)), capTop = Math.round(bcy - R - H * 0.1), capBot = Math.round(bcy - R + 1);
      for (let y = capTop; y <= capBot; y++) for (let x = Math.round(c - capW); x <= Math.round(c + capW); x++)
        p.setFull(x, y, (x - Math.round(c - capW)) % 2 ? gold : goldD);
      const lr = Math.max(1.5, H * 0.09), lcy = capTop - lr - 0.5;
      for (let y = Math.floor(lcy - lr - 1); y <= lcy + lr + 1; y++) for (let x = Math.floor(c - lr - 1); x <= c + lr + 1; x++) {
        if (Math.abs(Math.hypot(x - c, y - lcy) - lr) < 0.65 && y < capTop) p.setFull(x, y, goldD);
      }
      p.compactPalette();
      return p;
    }
  });

  // Candy Cane Frame: twisted red-and-white ring with holly, words in the middle.
  CS.registerGenerator({
    id: 'gen-candycane-frame', title: 'Candy Cane Frame', season: 'holiday', tags: ['christmas', 'candy cane', 'holly', 'text', 'scalable'],
    textOption: { label: 'Center words (use | for a new line)', default: 'Joy' },
    generate: function (D, o) {
      const N = odd(D), p = make(N, N, o, 'Candy Cane Frame');
      const red = p.addColor('321'), white = p.addColor('B5200'), edge = p.addColor('415'),
        g1 = p.addColor('699'), g2 = p.addColor('701'), berry = p.addColor('666'), gold = p.addColor('E3821'), textC = p.addColor('498');
      const c = (N - 1) / 2, Rout = N / 2 - 1.2, T = Math.max(2, Math.round(N * 0.065)), Rin = Rout - T, Rmid = (Rout + Rin) / 2;
      const sw = Math.max(2, T * 1.1);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x - c, dy = y - c, r = Math.hypot(dx, dy);
        if (r > Rout || r < Rin) continue;
        const arc = (Math.atan2(dy, dx) + Math.PI) * Rmid;
        const k = Math.floor((arc + (r - Rmid) * 1.2) / sw);
        let v = k % 2 ? red : white;
        if (v === white && (r > Rout - 0.9 || r < Rin + 0.9)) v = edge;
        p.setFull(x, y, v);
      }
      // holly clusters at the top and bottom of the ring
      const s = Math.max(1, Math.round(N / 40));
      const hw = HOLLY[0].length * s, hh = HOLLY.length * s;
      const hOff = Rout - hh / 2 - 0.5; // sit the holly just inside the ring's outer edge
      [[c, c - hOff], [c, c + hOff]].forEach(([hx, hy], i) => {
        // keep every stitch (all four corners) inside the ring's outer edge so it never spills past the hoop
        stampMotif(p, HOLLY, Math.round(hx - hw / 2), Math.round(hy - hh / 2), { G: i ? g2 : g1, R: berry }, s,
          (x, y) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].every(([a, b]) => Math.hypot(a - N / 2, b - N / 2) <= N / 2 - 0.2));
      });
      // words
      const used = stampLines(p, o.text != null ? o.text : 'Joy', c, c + 1, Rin * 1.6, Rin * 0.85, [textC, g1]);
      // a little gold star above the words and sparkles around them
      const st = ['..Y..', '..Y..', 'YYYYY', '.YYY.', '.Y.Y.'];
      const ss = Math.max(1, Math.round(s / 2)), stTop = (used ? used.y : c) - 7 * ss;
      if (Math.hypot(0, stTop - c) < Rin - 2) stampMotif(p, st, Math.round(c - 2.5 * ss), Math.round(stTop), { Y: gold }, ss);
      if (used) {
        [[used.x - 2, used.y + used.h / 2], [used.x + used.w + 2, used.y + used.h / 2]].forEach(([kx, ky]) => {
          if (Math.hypot(kx - c, ky - c) < Rin - 1) p.knots.push({ x: Math.round(kx) + 0.5, y: Math.round(ky) + 0.5, c: gold, type: 'french' });
        });
      }
      p.compactPalette();
      return p;
    }
  });

  // Christmas Sampler: border, rows of little motifs and a greeting.
  CS.registerGenerator({
    id: 'gen-xmas-sampler', title: 'Christmas Sampler', season: 'holiday', tags: ['christmas', 'sampler', 'text', 'scalable'],
    textOption: { label: 'Greeting (use | for a new line)', default: 'Merry|Christmas' },
    generate: function (D, o) {
      const S = inscribed(D), p = make(S, S, o, 'Christmas Sampler');
      const red = p.addColor('321'), green = p.addColor('699'), gold = p.addColor('E3821'), brown = p.addColor('801'),
        ice = p.addColor('3755'), goldD = p.addColor('783');
      const map = { G: green, R: red, Y: gold, B: brown, I: ice, D: goldD };
      // border: red/green dashes outside, a solid green line inside
      for (let i = 0; i < S; i++) {
        const dc = (i >> 1) % 2 ? green : red;
        [[i, 0], [i, S - 1], [0, i], [S - 1, i]].forEach(([x, y]) => p.setFull(x, y, dc));
        if (i >= 2 && i <= S - 3) [[i, 2], [i, S - 3], [2, i], [S - 3, i]].forEach(([x, y]) => p.setFull(x, y, green));
      }
      const inner = S - 8;
      const text = o.text != null ? o.text : 'Merry|Christmas';
      if (inner < 22) { // tiny hoop: just a star and as much text as fits
        stampLines(p, text, (S - 1) / 2, (S - 1) / 2, inner, inner, [red, green]) ||
          stampMotif(p, XMAS_MOTIFS.star, Math.round(S / 2 - 4.5), Math.round(S / 2 - 4), map, 1);
        p.compactPalette();
        return p;
      }
      const s = Math.max(1, Math.floor(S / 70));
      const mw = 9 * s, mh = 9 * s, gapX = 3 * s, gapY = 3 * s;
      const n = Math.max(1, Math.floor((inner + gapX) / (mw + gapX)));
      const order = ['tree', 'star', 'heart', 'flake', 'gift', 'bell'];
      // motif rows on top and bottom (two each when there is room)
      const rowsEach = (inner - 2 * (mh + gapY) - 16 * s) >= 2 * (mh + gapY) ? 2 : 1;
      const rowY = [];
      for (let r = 0; r < rowsEach; r++) { rowY.push(4 + r * (mh + gapY)); rowY.push(S - 4 - mh - r * (mh + gapY)); }
      const x0 = Math.round((S - (n * mw + (n - 1) * gapX)) / 2);
      rowY.forEach((y, ri) => {
        for (let i = 0; i < n; i++) stampMotif(p, XMAS_MOTIFS[order[(i + ri * 2) % order.length]], x0 + i * (mw + gapX), y, map, s);
      });
      const top = 4 + rowsEach * (mh + gapY), bot = S - 4 - rowsEach * (mh + gapY);
      stampLines(p, text, (S - 1) / 2, (top + bot) / 2, inner - 2, bot - top - 2, [red, green]);
      p.compactPalette();
      return p;
    }
  });

  /* ---------- Music ---------- */
  // Treble clef, 9 x 19. Staff lines fall on grid lines 3, 6, 9, 12 and 15 of this bitmap (scaled by s).
  const CLEF = ['.....##..', '....#..#.', '....#..#.', '....#.##.', '....###..', '....##...', '...##....', '..##.#...', '.##..#...',
    '##..####.', '#..#.#..#', '#..#.#..#', '#...##..#', '.#...#.#.', '..####...', '.....#...', '.##..#...', '.##..#...', '..###....'];
  const NOTE_HEAD = ['###', '###'];

  // Music Staff Name Banner: a five-line staff with a treble clef and notes, the words beneath it,
  // and on big hoops a second staff below the words. The banner is as wide as the hoop allows.
  CS.registerGenerator({
    id: 'gen-music-banner', title: 'Music Staff Name Banner', season: 'everyday', tags: ['music', 'notes', 'name', 'text', 'scalable'],
    textOption: { label: 'Name or words (use | for a new line)', default: 'Music' },
    generate: function (D, o) {
      const s = Math.max(1, Math.floor(D / 70)), g = 3 * s, block = 19 * s + 2;
      const text = String(o.text != null ? o.text : 'Music').trim();
      const two = !!text && D >= 100;
      let H = text ? Math.floor(D * (two ? 0.62 : 0.5)) : block + 2;
      H = Math.max(H, block + 2);
      const W = Math.max(block, odd(2 * Math.sqrt(Math.max(0, (D / 2) * (D / 2) - (H / 2) * (H / 2))) - 1));
      const p = make(W, H, o, 'Music Staff Banner');
      const ink = p.addColor('310'), staffC = p.addColor('414'), wine = p.addColor('815'), gold = p.addColor('E3821');
      const back = (x1, y1, x2, y2, c) => p.lines.push({ x1, y1, x2, y2, c, type: 'back' });
      const PITCH = [3, 1, 2, 4, 0, 2, 3, 1, 4, 2];
      const GROUPS = ['q', 'pair', 'e', 'q', 'pair', 'bar', 'e', 'pair', 'q', 'bar'];

      function staff(y0, k) {
        const L = i => y0 + 1 + g + i * g; // grid line of staff line i (0 = top)
        const x0 = 1, x1 = W - 1;
        for (let i = 0; i < 5; i++) back(x0, L(i), x1, L(i), staffC);
        // end bar line (thin + thick)
        back(x1 - s - 1, L(0), x1 - s - 1, L(4), ink);
        for (let y = L(0); y < L(4); y++) for (let j = 0; j < s; j++) p.setFull(x1 - j - 1, y, ink);
        stampMotif(p, CLEF, x0 + s, y0 + 1, { '#': gold }, s);
        let x = x0 + 9 * s + 3 * s, n = k;
        const right = x1 - 2 * s - 3;
        const head = (hx, i) => stampMotif(p, NOTE_HEAD, hx, L(i) - s, { '#': (n % 3 === 2 ? wine : ink) }, s);
        while (x < right) {
          const kind = GROUPS[n % GROUPS.length], i = PITCH[n % PITCH.length];
          if (kind === 'bar') {
            if (x + 2 * s > right) break;
            back(x, L(0), x, L(4), ink); x += 3 * s; n++; continue;
          }
          const len = 3 * g;
          let up = i >= 2;
          if (kind === 'pair') {
            const j = PITCH[(n + 3) % PITCH.length], xb = x + 6 * s;
            if (xb + 3 * s > right) break;
            head(x, i); head(xb, j);
            up = i + j >= 4;
            if (up) {
              const by = Math.max(y0 + 1, Math.min(L(i), L(j)) - len), ax = x + 3 * s, bx = xb + 3 * s;
              back(ax, L(i), ax, by, ink); back(bx, L(j), bx, by, ink);
              for (let yy = by; yy < by + s; yy++) for (let xx = ax; xx < bx; xx++) p.setFull(xx, yy, ink);
            } else {
              const by = Math.min(y0 + block - 1, Math.max(L(i), L(j)) + len);
              back(x, L(i), x, by, ink); back(xb, L(j), xb, by, ink);
              for (let yy = by - s; yy < by; yy++) for (let xx = x; xx < xb; xx++) p.setFull(xx, yy, ink);
            }
            x = xb + 3 * s + 4 * s;
          } else {
            if (x + 5 * s > right) break;
            head(x, i);
            if (up) {
              const sx = x + 3 * s, t = L(i) - len;
              back(sx, L(i), sx, t, ink);
              if (kind === 'e') back(sx, t, sx + 2 * s, t + Math.round(2.5 * s), ink);
            } else {
              const b = L(i) + len;
              back(x, L(i), x, b, ink);
              if (kind === 'e') back(x, b, x + 2 * s, b - Math.round(2.5 * s), ink);
            }
            x += (kind === 'e' ? 6 : 5) * s + 2 * s;
          }
          n++;
        }
      }

      staff(0, 0);
      if (two) staff(H - block, 4);
      if (text) {
        const top = block + 1, bot = two ? H - block - 1 : H - 1;
        stampLines(p, text, (W - 1) / 2, (top + bot) / 2, W - 6, bot - top - 1, [wine, ink]);
      }
      p.compactPalette();
      return p;
    }
  });
})();
