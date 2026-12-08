/* Photo -> cross stitch pattern. Everything happens locally in a canvas; nothing is uploaded. */
window.CS = window.CS || {};
(function () {
  const Photo = {};

  Photo.loadFile = function (file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('Could not read that file.'));
      fr.onload = () => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('That file does not look like a picture (try JPG or PNG).'));
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  };

  /* Sample the image at w x h stitches with area averaging. crop = {x,y,w,h} in 0..1 of the image */
  function sample(img, w, h, crop, adj) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const sx = crop.x * iw, sy = crop.y * ih, sw = crop.w * iw, sh = crop.h * ih;
    const k = 4; // supersample, then box-average
    const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w * k, h * k);
    const d = g.getImageData(0, 0, w * k, h * k).data;
    const out = new Float32Array(w * h * 3), alpha = new Float32Array(w * h);
    const bright = adj.brightness || 0, contrast = adj.contrast || 0, sat = adj.saturation == null ? 0 : adj.saturation;
    const cf = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, gg = 0, b = 0, a = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const o = ((y * k + j) * w * k + x * k + i) * 4, al = d[o + 3] / 255;
        r += d[o] * al; gg += d[o + 1] * al; b += d[o + 2] * al; a += al;
      }
      const n = y * w + x;
      alpha[n] = a / (k * k);
      if (a > 0) { r /= a; gg /= a; b /= a; }
      // brightness / contrast / saturation
      r = cf * (r - 128) + 128 + bright * 255; gg = cf * (gg - 128) + 128 + bright * 255; b = cf * (b - 128) + 128 + bright * 255;
      const L = 0.299 * r + 0.587 * gg + 0.114 * b;
      r = L + (r - L) * (1 + sat); gg = L + (gg - L) * (1 + sat); b = L + (b - L) * (1 + sat);
      out[n * 3] = Math.max(0, Math.min(255, r)); out[n * 3 + 1] = Math.max(0, Math.min(255, gg)); out[n * 3 + 2] = Math.max(0, Math.min(255, b));
    }
    return { rgb: out, alpha };
  }

  function kmeans(labs, idxs, k, iters) {
    // k-means++ seeding on a subsample
    const pick = [];
    const step = Math.max(1, Math.floor(idxs.length / 6000));
    for (let i = 0; i < idxs.length; i += step) pick.push(idxs[i]);
    let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const cents = [];
    const first = pick[Math.floor(rnd() * pick.length)];
    cents.push([labs[first * 3], labs[first * 3 + 1], labs[first * 3 + 2]]);
    const dist = new Float32Array(pick.length).fill(1e9);
    while (cents.length < k) {
      const c = cents[cents.length - 1]; let sum = 0;
      for (let i = 0; i < pick.length; i++) {
        const o = pick[i] * 3, d = (labs[o] - c[0]) ** 2 + (labs[o + 1] - c[1]) ** 2 + (labs[o + 2] - c[2]) ** 2;
        if (d < dist[i]) dist[i] = d; sum += dist[i];
      }
      if (sum <= 0) break;
      let r = rnd() * sum, j = 0;
      for (; j < pick.length - 1; j++) { r -= dist[j]; if (r <= 0) break; }
      const o = pick[j] * 3; cents.push([labs[o], labs[o + 1], labs[o + 2]]);
    }
    const assign = new Int32Array(idxs.length);
    for (let it = 0; it < iters; it++) {
      const acc = cents.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < idxs.length; i++) {
        const o = idxs[i] * 3; let best = 0, bd = 1e18;
        for (let c = 0; c < cents.length; c++) {
          const ce = cents[c], d = (labs[o] - ce[0]) ** 2 + (labs[o + 1] - ce[1]) ** 2 + (labs[o + 2] - ce[2]) ** 2;
          if (d < bd) { bd = d; best = c; }
        }
        assign[i] = best; const a = acc[best]; a[0] += labs[o]; a[1] += labs[o + 1]; a[2] += labs[o + 2]; a[3]++;
      }
      let moved = 0;
      cents.forEach((ce, c) => { const a = acc[c]; if (!a[3]) return; const n = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; moved += Math.abs(n[0] - ce[0]) + Math.abs(n[1] - ce[1]) + Math.abs(n[2] - ce[2]); cents[c] = n; });
      if (moved < 0.5) break;
    }
    return cents;
  }

  function labToRgb(L, a, b) {
    let y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
    const f = t => t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787;
    x = f(x) * 0.95047; y = f(y); z = f(z) * 1.08883;
    let r = x * 3.2406 + y * -1.5372 + z * -0.4986, g = x * -0.9689 + y * 1.8758 + z * 0.0415, bb = x * 0.0557 + y * -0.204 + z * 1.057;
    const gam = v => 255 * Math.max(0, Math.min(1, v > 0.0031308 ? 1.055 * Math.pow(v, 1 / 2.4) - 0.055 : 12.92 * v));
    return [gam(r), gam(g), gam(bb)];
  }

  /* opts: width, height, maxColors, brightness, contrast, saturation, dither (0..1), cleanup (bool), removeBg (bool),
           crop, fabricId, fabricColor, hoop, title, palette ('all' | Set of DMC ids) */
  Photo.convert = function (img, opts) {
    const w = Math.max(4, opts.width | 0), h = Math.max(4, opts.height | 0);
    const crop = opts.crop || { x: 0, y: 0, w: 1, h: 1 };
    const { rgb, alpha } = sample(img, w, h, crop, opts);
    const N = w * h, labs = new Float32Array(N * 3), idxs = [];
    for (let i = 0; i < N; i++) {
      const L = CS.Color.rgbToLab(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
      labs[i * 3] = L[0]; labs[i * 3 + 1] = L[1]; labs[i * 3 + 2] = L[2];
      if (alpha[i] > 0.5) idxs.push(i);
    }
    const p = new CS.Pattern(w, h, { title: opts.title || 'My Photo', fabricId: opts.fabricId, fabricColor: opts.fabricColor, hoop: opts.hoop, source: 'photo' });
    if (!idxs.length) return p;
    const k = Math.max(2, Math.min(80, opts.maxColors || 16));
    // over-cluster a little, because several clusters can snap to the same thread
    const cents = kmeans(labs, idxs, Math.min(idxs.length, Math.round(k * 1.4)), 16);
    const threads = new Map();
    cents.forEach(ce => {
      const [r, g, b] = labToRgb(ce[0], ce[1], ce[2]);
      const t = CS.Color.nearestDMC(r, g, b, opts.allowed || null);
      if (t && !threads.has(t.id)) threads.set(t.id, { t, lab: CS.Color.hexToLab(t.hex), n: 0 });
    });
    let pal = [...threads.values()];
    const nearest = (L, A, B) => {
      let best = 0, bd = 1e18;
      for (let c = 0; c < pal.length; c++) { const q = pal[c].lab, d = (L - q[0]) ** 2 + (A - q[1]) ** 2 + (B - q[2]) ** 2; if (d < bd) { bd = d; best = c; } }
      return best;
    };
    // count usage, then keep the k most used threads
    idxs.forEach(i => { pal[nearest(labs[i * 3], labs[i * 3 + 1], labs[i * 3 + 2])].n++; });
    pal = pal.filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, k);

    // map pixels (optionally with Floyd-Steinberg error diffusion in LAB)
    const out = new Int32Array(N).fill(-1), dither = Math.max(0, Math.min(1, opts.dither || 0));
    const err = dither ? Float32Array.from(labs) : labs;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (alpha[i] <= 0.5) continue;
      const L = err[i * 3], A = err[i * 3 + 1], B = err[i * 3 + 2];
      const c = nearest(L, A, B); out[i] = c;
      if (dither) {
        const q = pal[c].lab, e = [(L - q[0]) * dither, (A - q[1]) * dither, (B - q[2]) * dither];
        const push = (xx, yy, f) => { if (xx < 0 || xx >= w || yy >= h) return; const j = (yy * w + xx) * 3; err[j] += e[0] * f; err[j + 1] += e[1] * f; err[j + 2] += e[2] * f; };
        push(x + 1, y, 7 / 16); push(x - 1, y + 1, 3 / 16); push(x, y + 1, 5 / 16); push(x + 1, y + 1, 1 / 16);
      }
    }
    // confetti cleanup: lone stitches take their most common neighbour's color
    if (opts.cleanup) {
      for (let pass = 0; pass < 2; pass++) {
        const src = out.slice();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x, c = src[i]; if (c < 0) continue;
          const cnt = new Map(); let same = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const v = src[yy * w + xx]; if (v === c) same++; else if (v >= 0) cnt.set(v, (cnt.get(v) || 0) + 1);
          }
          if (same === 0 && cnt.size) { let bv = c, bn = 0; cnt.forEach((n, v) => { if (n > bn) { bn = n; bv = v; } }); out[i] = bv; }
        }
      }
    }
    // remove background: the most common edge color, flood-filled in from the edges
    if (opts.removeBg) {
      const edge = new Map();
      for (let x = 0; x < w; x++) [out[x], out[(h - 1) * w + x]].forEach(v => v >= 0 && edge.set(v, (edge.get(v) || 0) + 1));
      for (let y = 0; y < h; y++) [out[y * w], out[y * w + w - 1]].forEach(v => v >= 0 && edge.set(v, (edge.get(v) || 0) + 1));
      let bg = -1, bn = 0; edge.forEach((n, v) => { if (n > bn) { bn = n; bg = v; } });
      if (bg >= 0) {
        const stack = [];
        for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
        for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
        while (stack.length) {
          const i = stack.pop(); if (out[i] !== bg) continue;
          out[i] = -1; const x = i % w, y = (i / w) | 0;
          if (x > 0) stack.push(i - 1); if (x < w - 1) stack.push(i + 1); if (y > 0) stack.push(i - w); if (y < h - 1) stack.push(i + w);
        }
      }
    }
    // build pattern; palette ordered dark to light for nicer symbol assignment
    const used = new Set(out); const order = pal.map((x, i) => i).filter(i => used.has(i)).sort((a, b) => pal[a].lab[0] - pal[b].lab[0]);
    const map = {}; order.forEach(i => { map[i] = p.addColor(pal[i].t.id); });
    for (let i = 0; i < N; i++) if (out[i] >= 0) p.full[i] = map[out[i]];
    return p;
  };

  /* Stitch size that fits a hoop for an image aspect ratio */
  Photo.fitSize = function (aspect, hoop, fabricId, shape) {
    const D = CS.hoopCapacity(hoop, fabricId);
    if (shape === 'circle') { const s = Math.floor(D); return aspect >= 1 ? { w: s, h: Math.max(4, Math.round(s / aspect)) } : { w: Math.max(4, Math.round(s * aspect)), h: s }; }
    // rectangle inscribed in the circle: w = D cos t, h = D sin t, w/h = aspect
    const t = Math.atan2(1, aspect);
    return { w: Math.max(4, Math.floor(D * Math.cos(t))), h: Math.max(4, Math.floor(D * Math.sin(t))) };
  };

  CS.Photo = Photo;
})();
