/* Color math: sRGB <-> CIELAB, deltaE2000, nearest DMC lookup */
window.CS = window.CS || {};
(function () {
  const C = {};
  C.hexToRgb = h => [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)];
  C.rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();

  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  C.rgbToLab = function (r, g, b) {
    const R = lin(r), G = lin(g), B = lin(b);
    let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    let y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
    let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    x = f(x); y = f(y); z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  C.hexToLab = h => { const c = C.hexToRgb(h); return C.rgbToLab(c[0], c[1], c[2]); };

  C.deltaE2000 = function (l1, l2) {
    const [L1, a1, b1] = l1, [L2, a2, b2] = l2;
    const rad = Math.PI / 180, deg = 180 / Math.PI;
    const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2;
    const G = 0.5 * (1 - Math.sqrt(Math.pow(Cb, 7) / (Math.pow(Cb, 7) + Math.pow(25, 7))));
    const a1p = a1 * (1 + G), a2p = a2 * (1 + G);
    const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
    let h1p = Math.atan2(b1, a1p) * deg; if (h1p < 0) h1p += 360;
    let h2p = Math.atan2(b2, a2p) * deg; if (h2p < 0) h2p += 360;
    const dLp = L2 - L1, dCp = C2p - C1p;
    let dhp = 0;
    if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * rad / 2);
    const Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
    let hbp = h1p + h2p;
    if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hbp += (h1p + h2p < 360) ? 360 : -360; hbp /= 2; }
    const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad);
    const dTh = 30 * Math.exp(-Math.pow((hbp - 275) / 25, 2));
    const Rc = 2 * Math.sqrt(Math.pow(Cbp, 7) / (Math.pow(Cbp, 7) + Math.pow(25, 7)));
    const Sl = 1 + (0.015 * Math.pow(Lbp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbp - 50, 2));
    const Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
    const Rt = -Math.sin(2 * dTh * rad) * Rc;
    return Math.sqrt(Math.pow(dLp / Sl, 2) + Math.pow(dCp / Sc, 2) + Math.pow(dHp / Sh, 2) + Rt * (dCp / Sc) * (dHp / Sh));
  };

  let labCache = null;
  function solidThreads() {
    if (!labCache) labCache = CS.DMC.list.filter(t => t.kind === 'cotton').map(t => ({ t, lab: C.hexToLab(t.hex) }));
    return labCache;
  }
  /* nearest DMC cotton to an [r,g,b]; optional exclude set */
  C.nearestDMC = function (r, g, b, allowed) {
    const lab = C.rgbToLab(r, g, b);
    let best = null, bd = 1e9;
    const pool = allowed ? solidThreads().filter(x => allowed.has(x.t.id)) : solidThreads();
    for (const x of pool) {
      const d = C.deltaE2000(lab, x.lab);
      if (d < bd) { bd = d; best = x.t; }
    }
    return best;
  };
  C.luminance = h => { const [r, g, b] = C.hexToRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  C.shade = function (hex, amt) { // amt -1..1
    const [r, g, b] = C.hexToRgb(hex);
    const f = v => amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
    return C.rgbToHex(f(r), f(g), f(b));
  };
  C.mix = function (h1, h2, t) {
    const a = C.hexToRgb(h1), b = C.hexToRgb(h2);
    return C.rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  };
  /* color family for the thread browser */
  C.family = function (hex) {
    const [r, g, b] = C.hexToRgb(hex);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
    if (s < 0.12 || mx - mn < 18) return l > 0.85 ? 'whites' : 'grays';
    let h;
    if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4;
    h *= 60; if (h < 0) h += 360;
    if ((h < 45 || h > 345) && l < 0.45 && s < 0.6) return 'browns';
    if (h >= 20 && h < 50 && l < 0.55) return 'browns';
    if (h < 12 || h >= 345) return l > 0.7 ? 'pinks' : 'reds';
    if (h < 40) return 'oranges';
    if (h < 68) return 'yellows';
    if (h < 165) return 'greens';
    if (h < 200) return 'teals';
    if (h < 255) return 'blues';
    if (h < 290) return 'purples';
    return 'pinks';
  };
  CS.Color = C;
})();
