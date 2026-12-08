/* Shared 2D renderer for patterns: used by the editor, thumbnails, the print charts and the 3D fabric texture. */
window.CS = window.CS || {};
(function () {
  const Color = () => CS.Color;
  const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]]; // tl tr bl br

  function threadInfo(p, ci) {
    const e = p.palette[ci - 1];
    if (!e) return { hex: '#888', kind: 'cotton' };
    const t = CS.DMC.get(e.dmc) || { hex: '#888888', kind: 'cotton' };
    const b = e.blend ? CS.DMC.get(e.blend) : null;
    return { hex: p.colorHex(ci), kind: t.kind, stops: t.stops, blendHex: b ? b.hex : null, baseHex: t.hex, strands: e.strands, bs: e.bsStrands };
  }
  CS.threadInfo = threadInfo;

  function variegatedAt(info, x, y) {
    if (!info.stops) return info.hex;
    const n = info.stops.length, t = ((x * 0.37 + y * 0.53) % 6) / 6 * (n - 1) * 2; // ping-pong along the strand
    let u = t > n - 1 ? 2 * (n - 1) - t : t;
    const i = Math.min(n - 2, Math.floor(u));
    return Color().mix(info.stops[i], info.stops[i + 1], u - i);
  }

  /* Draw one thread leg from (ax,ay) to (bx,by) with realistic shading */
  function leg(ctx, ax, ay, bx, by, w, hex, kind, blendHex) {
    const C = Color();
    ctx.lineCap = 'round';
    // shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = w * 1.15;
    ctx.beginPath(); ctx.moveTo(ax + w * 0.12, ay + w * 0.15); ctx.lineTo(bx + w * 0.12, by + w * 0.15); ctx.stroke();
    ctx.strokeStyle = C.shade(hex, -0.18); ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = hex; ctx.lineWidth = w * 0.7;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    // twist highlights (strand texture)
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(len / (w * 0.55)));
    const nx = -(by - ay) / len, ny = (bx - ax) / len;
    ctx.lineWidth = Math.max(0.5, w * 0.16);
    const hi = kind === 'metallic' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.28)';
    for (let i = 1; i < n; i++) {
      const t = i / n, cx = ax + (bx - ax) * t, cy = ay + (by - ay) * t;
      ctx.strokeStyle = blendHex && i % 2 ? blendHex : hi;
      ctx.beginPath();
      ctx.moveTo(cx + nx * w * 0.3 - (bx - ax) / len * w * 0.15, cy + ny * w * 0.3 - (by - ay) / len * w * 0.15);
      ctx.lineTo(cx - nx * w * 0.3 + (bx - ax) / len * w * 0.15, cy - ny * w * 0.3 + (by - ay) / len * w * 0.15);
      ctx.stroke();
    }
    if (kind === 'metallic') {
      ctx.strokeStyle = 'rgba(255,255,240,0.5)'; ctx.lineWidth = w * 0.2;
      ctx.beginPath(); ctx.moveTo(ax + nx * w * 0.15, ay + ny * w * 0.15); ctx.lineTo(bx + nx * w * 0.15, by + ny * w * 0.15); ctx.stroke();
    }
  }

  /* Pre-rendered realistic cross stitches (one per color and size): drawing thousands of shaded legs is slow */
  const SPR_PAD = 0.25, sprites = new Map();
  function crossSprite(s, w, hex, kind, blendHex) {
    const key = s.toFixed(3) + '|' + w.toFixed(3) + '|' + hex + '|' + kind + '|' + (blendHex || '');
    let c = sprites.get(key);
    if (c) return c;
    if (sprites.size > 600) sprites.clear();
    c = document.createElement('canvas');
    c.width = c.height = Math.ceil(s * (1 + SPR_PAD * 2));
    const g = c.getContext('2d'), o = SPR_PAD * s;
    leg(g, o + s * 0.12, o + s * 0.12, o + s * 0.88, o + s * 0.88, w, hex, kind, blendHex);
    leg(g, o + s * 0.12, o + s * 0.88, o + s * 0.88, o + s * 0.12, w, hex, kind, blendHex);
    sprites.set(key, c);
    return c;
  }

  /* opts: cell (px per stitch), mode 'color'|'symbol'|'colorsymbol'|'realistic', ox, oy (pixel offset of stitch 0,0),
     x0,y0,x1,y1 (visible stitch range), grid (bool), fabric (hex), highlight (ci or 0), dim (bool), noBackground */
  CS.renderPattern = function (ctx, p, opts) {
    const s = opts.cell, mode = opts.mode || 'color';
    const ox = opts.ox || 0, oy = opts.oy || 0;
    const x0 = Math.max(0, opts.x0 || 0), y0 = Math.max(0, opts.y0 || 0);
    const x1 = Math.min(p.width, opts.x1 == null ? p.width : opts.x1), y1 = Math.min(p.height, opts.y1 == null ? p.height : opts.y1);
    const fabric = opts.fabric || CS.getFabricColor(p.fabricColor).hex;
    const hl = opts.highlight || 0;
    const symbols = mode === 'symbol' || mode === 'colorsymbol';
    const realistic = mode === 'realistic';
    const infos = [null]; for (let i = 1; i <= p.palette.length; i++) infos.push(threadInfo(p, i));
    const fadeHex = hex => Color().mix(hex, '#FFFFFF', 0.82);
    const colorOf = (ci, x, y) => {
      const inf = infos[ci]; if (!inf) return '#000';
      let h = inf.kind === 'variegated' ? variegatedAt(inf, x, y) : inf.hex;
      if (hl && ci !== hl) h = fadeHex(h);
      return h;
    };

    if (!opts.noBackground) {
      ctx.fillStyle = mode === 'symbol' ? '#FFFFFF' : fabric;
      ctx.fillRect(ox + x0 * s, oy + y0 * s, (x1 - x0) * s, (y1 - y0) * s);
      if (realistic) drawWeave(ctx, ox + x0 * s, oy + y0 * s, x1 - x0, y1 - y0, s, fabric);
    }

    const fontPx = Math.max(6, s * 0.86);
    if (symbols) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${fontPx}px "Segoe UI Symbol","Apple Symbols","DejaVu Sans",sans-serif`; }

    const drawSymbol = (ci, cx, cy, size) => {
      const inf = infos[ci];
      if (mode === 'colorsymbol') ctx.fillStyle = Color().luminance(colorOf(ci, 0, 0)) > 0.55 ? '#000' : '#FFF';
      else ctx.fillStyle = hl && ci !== hl ? '#BBB' : '#000';
      if (size !== fontPx) ctx.font = `${size}px "Segoe UI Symbol","Apple Symbols","DejaVu Sans",sans-serif`;
      ctx.fillText(CS.symbolFor(ci), cx, cy + size * 0.04);
      if (size !== fontPx) ctx.font = `${fontPx}px "Segoe UI Symbol","Apple Symbols","DejaVu Sans",sans-serif`;
      return inf;
    };

    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * p.width + x, px = ox + x * s, py = oy + y * s;
      const f = p.full[i];
      if (f) {
        const hex = colorOf(f, x, y);
        if (realistic) {
          const inf = infos[f], w = s * (0.22 + 0.06 * Math.min(6, inf.strands || 2));
          ctx.drawImage(crossSprite(s, w, hex, inf.kind, inf.blendHex), px - SPR_PAD * s, py - SPR_PAD * s);
        } else {
          if (mode !== 'symbol') { ctx.fillStyle = hex; ctx.fillRect(px, py, s, s); }
          if (symbols && s >= 7) drawSymbol(f, px + s / 2, py + s / 2, fontPx);
        }
        continue;
      }
      const part = p.parts.get(i);
      if (!part) continue;
      // three-quarter: triangle at a corner
      for (let k = 0; k < 4; k++) {
        const ci = part[6 + k]; if (!ci) continue;
        const hex = colorOf(ci, x, y), [cx, cy] = CORNERS[k];
        if (realistic) {
          const inf = infos[ci], w = s * (0.22 + 0.06 * Math.min(6, inf.strands || 2));
          // long leg across the other diagonal, short leg from corner to center
          if (k === 0 || k === 3) leg(ctx, px + s * 0.12, py + s * 0.88, px + s * 0.88, py + s * 0.12, w, hex, inf.kind);
          else leg(ctx, px + s * 0.12, py + s * 0.12, px + s * 0.88, py + s * 0.88, w, hex, inf.kind);
          leg(ctx, px + cx * s + (cx ? -1 : 1) * s * 0.12, py + cy * s + (cy ? -1 : 1) * s * 0.12, px + s / 2, py + s / 2, w, hex, inf.kind);
        } else {
          if (mode !== 'symbol') {
            ctx.fillStyle = hex; ctx.beginPath();
            ctx.moveTo(px + cx * s, py + cy * s); ctx.lineTo(px + (1 - cx) * s, py + cy * s); ctx.lineTo(px + cx * s, py + (1 - cy) * s); ctx.closePath(); ctx.fill();
          }
          if (symbols && s >= 9) drawSymbol(ci, px + (cx ? 0.68 : 0.32) * s, py + (cy ? 0.68 : 0.32) * s, fontPx * 0.55);
        }
      }
      // halves
      for (let k = 0; k < 2; k++) {
        const ci = part[k]; if (!ci) continue;
        const hex = colorOf(ci, x, y);
        const a = k === 0 ? [px, py + s, px + s, py] : [px, py, px + s, py + s];
        if (realistic) { const inf = infos[ci]; leg(ctx, a[0] + (k ? 1 : 1) * s * 0.12, a[1] + (k ? 1 : -1) * s * 0.12, a[2] - s * 0.12, a[3] + (k ? -1 : 1) * s * 0.12, s * (0.22 + 0.06 * Math.min(6, inf.strands || 2)), hex, inf.kind); }
        else {
          if (mode !== 'symbol') { ctx.strokeStyle = hex; ctx.lineWidth = s * 0.34; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[2], a[3]); ctx.stroke(); }
          if (symbols && s >= 9) drawSymbol(ci, px + s * (k ? 0.72 : 0.28), py + s * 0.28, fontPx * 0.5);
        }
      }
      // quarters
      for (let k = 0; k < 4; k++) {
        const ci = part[2 + k]; if (!ci) continue;
        const hex = colorOf(ci, x, y), [cx, cy] = CORNERS[k];
        if (realistic) { const inf = infos[ci]; leg(ctx, px + cx * s + (cx ? -1 : 1) * s * 0.12, py + cy * s + (cy ? -1 : 1) * s * 0.12, px + s / 2, py + s / 2, s * (0.22 + 0.06 * Math.min(6, inf.strands || 2)), hex, inf.kind); }
        else {
          if (mode !== 'symbol') {
            ctx.fillStyle = hex; ctx.beginPath();
            ctx.moveTo(px + cx * s, py + cy * s); ctx.lineTo(px + (cx ? s : 0) + (cx ? -s / 2 : s / 2), py + cy * s);
            ctx.lineTo(px + s / 2, py + s / 2); ctx.lineTo(px + cx * s, py + (cy ? s / 2 : s / 2)); ctx.closePath(); ctx.fill();
          }
          if (symbols && s >= 9) drawSymbol(ci, px + (cx ? 0.75 : 0.25) * s, py + (cy ? 0.75 : 0.25) * s, fontPx * 0.45);
        }
      }
      // petites
      for (let k = 0; k < 4; k++) {
        const ci = part[10 + k]; if (!ci) continue;
        const hex = colorOf(ci, x, y), [cx, cy] = CORNERS[k];
        const qx = px + cx * s / 2, qy = py + cy * s / 2, h = s / 2;
        if (realistic) {
          const inf = infos[ci], w = s * 0.16;
          leg(ctx, qx + h * 0.15, qy + h * 0.15, qx + h * 0.85, qy + h * 0.85, w, hex, inf.kind);
          leg(ctx, qx + h * 0.15, qy + h * 0.85, qx + h * 0.85, qy + h * 0.15, w, hex, inf.kind);
        } else {
          if (mode !== 'symbol') { ctx.fillStyle = hex; ctx.fillRect(qx + h * 0.08, qy + h * 0.08, h * 0.84, h * 0.84); }
          if (symbols && s >= 12) drawSymbol(ci, qx + h / 2, qy + h / 2, fontPx * 0.45);
        }
      }
    }

    if (opts.grid && s >= 4) drawGrid(ctx, p, opts, x0, y0, x1, y1);

    // backstitch & straight stitches & lazy daisies
    p.lines.forEach(l => {
      const inf = infos[l.c]; if (!inf) return;
      const hex = colorOf(l.c, l.x1, l.y1);
      const ax = ox + l.x1 * s, ay = oy + l.y1 * s, bx = ox + l.x2 * s, by = oy + l.y2 * s;
      const w = Math.max(1.2, s * (0.08 + 0.05 * (inf.bs || 1)));
      if (l.type === 'daisy') {
        const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
        ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2); ctx.rotate(ang);
        ctx.strokeStyle = realistic ? Color().shade(hex, -0.1) : hex; ctx.lineWidth = w;
        ctx.beginPath(); ctx.ellipse(0, 0, len / 2, Math.max(1.5, len * 0.2), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        return;
      }
      if (realistic) leg(ctx, ax, ay, bx, by, w * 1.3, hex, inf.kind);
      else {
        ctx.strokeStyle = mode === 'symbol' ? (hl && l.c !== hl ? '#BBB' : Color().shade(hex, -0.25)) : hex;
        ctx.lineWidth = w; ctx.lineCap = 'round';
        if (l.type === 'straight') ctx.setLineDash([w * 3, w * 1.5]);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    // knots & beads
    p.knots.forEach(k => {
      const inf = infos[k.c]; if (!inf) return;
      const hex = colorOf(k.c, k.x, k.y), cx = ox + k.x * s, cy = oy + k.y * s;
      const r = Math.max(2, s * (k.type === 'bead' ? 0.38 : 0.3));
      if (realistic || k.type === 'bead') {
        const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
        g.addColorStop(0, Color().shade(hex, 0.5)); g.addColorStop(0.6, hex); g.addColorStop(1, Color().shade(hex, -0.35));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        if (k.type === 'bead') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.35, r * 0.22, 0, Math.PI * 2); ctx.fill(); }
        else if (realistic) { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = r * 0.25; ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0.5, 4.5); ctx.stroke(); }
      } else {
        ctx.fillStyle = mode === 'symbol' ? '#000' : hex;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = mode === 'symbol' ? '#FFF' : Color().shade(hex, -0.4); ctx.lineWidth = Math.max(1, r * 0.25); ctx.stroke();
      }
    });
  };

  function drawGrid(ctx, p, opts, x0, y0, x1, y1) {
    const s = opts.cell, ox = opts.ox || 0, oy = opts.oy || 0;
    const dark = opts.gridColor || 'rgba(0,0,0,';
    ctx.lineCap = 'butt';
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let x = x0; x <= x1; x++) {
        const major = x % 10 === 0 || x === p.width;
        if ((pass === 1) !== major) continue;
        const X = Math.round(ox + x * s) + 0.5; ctx.moveTo(X, oy + y0 * s); ctx.lineTo(X, oy + y1 * s);
      }
      for (let y = y0; y <= y1; y++) {
        const major = y % 10 === 0 || y === p.height;
        if ((pass === 1) !== major) continue;
        const Y = Math.round(oy + y * s) + 0.5; ctx.moveTo(ox + x0 * s, Y); ctx.lineTo(ox + x1 * s, Y);
      }
      ctx.strokeStyle = pass ? dark + '0.75)' : dark + (s > 10 ? '0.22)' : '0.12)');
      ctx.lineWidth = pass ? Math.max(1, s / 10) : 1;
      ctx.stroke();
    }
    if (opts.center) {
      const cx = Math.floor(p.width / 2), cy = Math.floor(p.height / 2);
      ctx.strokeStyle = 'rgba(220,30,60,0.7)'; ctx.lineWidth = Math.max(1, s / 8);
      ctx.beginPath();
      ctx.moveTo(ox + cx * s + 0.5, oy + y0 * s); ctx.lineTo(ox + cx * s + 0.5, oy + y1 * s);
      ctx.moveTo(ox + x0 * s, oy + cy * s + 0.5); ctx.lineTo(ox + x1 * s, oy + cy * s + 0.5);
      ctx.stroke();
    }
  }

  /* fabric weave texture */
  function drawWeave(ctx, X, Y, w, h, s, fabric) {
    const C = Color();
    const dark = C.shade(fabric, -0.1), light = C.shade(fabric, 0.25);
    if (s < 4) return;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = X + x * s, py = Y + y * s;
      ctx.fillStyle = dark;
      ctx.fillRect(px, py, s, s * 0.12); ctx.fillRect(px, py, s * 0.12, s);
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(px + s * 0.42, py + s * 0.42, s * 0.16, s * 0.16);
      ctx.fillStyle = light;
      ctx.fillRect(px + s * 0.2, py + s * 0.18, s * 0.6, s * 0.06);
    }
  }
  CS.drawWeave = drawWeave;

  /* Small thumbnail (color blocks) */
  CS.thumbnail = function (p, maxPx, mode) {
    const s = Math.max(1, Math.min(12, Math.floor(maxPx / Math.max(p.width, p.height))));
    const c = document.createElement('canvas');
    c.width = p.width * s; c.height = p.height * s;
    const ctx = c.getContext('2d');
    CS.renderPattern(ctx, p, { cell: s, mode: mode || (s >= 6 ? 'realistic' : 'color') });
    return c;
  };
})();
