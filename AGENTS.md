# AGENTS.md — Cross Stitch Studio Technical Reference

> Technical guide for AI coding agents working in `cross-stitch-studio`. Covers architecture, build invariants, data schemas, APIs, state/DOM contracts, extension checklists, and verified gotchas. End-user documentation lives in `README.md`.

## Quick Rules (Read First)

1. **Never edit built artifacts directly.** Edit files in `src/` (or `vendor/`), rebuild with `node build.mjs`, and **always sync `index.html`**:
   ```bash
   node build.mjs
   cp CrossStitchStudio.html index.html
   ```
   `build.mjs` writes **only** `CrossStitchStudio.html`. `index.html` is a tracked byte-identical copy served by GitHub Pages and must be kept in sync after every rebuild.
2. **Zero dependencies, no bundler, no ES modules in `src/`.** Every file in `src/` is a plain browser script attaching exports to `window.CS` inside an IIFE (`window.CS = window.CS || {}; (function () { ... })();`). Do not add `import`/`export` statements to `src/` or introduce `package.json`/npm packages.
3. **Strict offline guarantee.** The build fails if the bundled app text (excluding `vendor/three.min.js`) matches any of 6 external-resource/network regexes — including inside JS/CSS **comments**.
4. **DMC IDs are strings** (`'01'`, `'310'`, `'B5200'`, `'White'`, `'Ecru'`, `'E3821'`), and **pattern palette indices are 1-based** (`0` = empty cell; `palette[ci - 1]` = thread entry).

---

## 1. Overview & Hard Constraints

| Aspect | Specification |
|---|---|
| **App deliverable** | Single self-contained offline HTML file (`CrossStitchStudio.html`, ~1.65 MB / 1,733,822 bytes) + synced GitHub Pages copy (`index.html`). |
| **License** | MIT License (Copyright 2026 MaxNoStar). Vendored Three.js is MIT. |
| **Runtime stack** | Vanilla ES6+ browser JS on global `window.CS`, HTML5 2D Canvas, WebGL via vendored `vendor/three.min.js` (**Three.js r158**, 651,651 bytes, global `THREE`). |
| **Tooling stack** | Node.js **18+** native ESM `.mjs` scripts using Node built-ins only (`node:fs`, `node:path`, `node:child_process`, `node:url`, `node:vm`, `node:zlib`). No `package.json`, no bundler, no test runner, no linter. |
| **Module convention** | Plain browser IIFEs opening with `window.CS = window.CS || {}; (function () { ... })();`. Only `src/app.js` uses `'use strict'`. 2-space indent, semicolons, `const`/`let`, compact helpers. |
| **`node:vm` compatibility** | `src/data/dmc.js`, `src/library/registry.js`, and `src/library/designs/*.js` are executed by `tools/validate-designs.mjs` inside a `node:vm` context where `ctx.window = ctx` (no DOM). Keep data/registry/design modules DOM-free and use `window.CS` rather than `globalThis` or browser-only globals. |

---

## 2. Repository Map & Build/Validation Pipeline

### 2.1 File & Directory Map

| Path | Role |
|---|---|
| `build.mjs` | Build script: discovers designs, validates them, concatenates JS, injects CSS/JS into `src/index.html`, runs offline audit, writes `CrossStitchStudio.html`. |
| `CrossStitchStudio.html` | **Generated** single-file offline app. Never hand-edit. |
| `index.html` | **Generated copy** for GitHub Pages. Must stay byte-identical to `CrossStitchStudio.html`. |
| `tools/validate-designs.mjs` | Zero-dep pixel-design validator (`node:vm`) and optional PNG preview renderer (`node:zlib`). Exports `validate(lib, DMC)`. |
| `vendor/three.min.js` | Vendored Three.js r158 UMD/global bundle (`THREE`). |
| `src/index.html` | HTML shell with `<!--INJECT:css-->` and `<!--INJECT:js-->` markers, 4 view panes, modal, toast, `#print-root`. |
| `src/styles.css` | Complete stylesheet: `:root` warm-linen theme tokens, layout, components, `1100px` breakpoint, `@page`/`@media print`. |
| `src/app.js` | Top-level UI controller, view routing, modals, `localStorage` persistence, import/export, `window.CSApp`. Must load **last**. |
| `src/data/dmc.js` | `CS.DMC` catalog: 543 DMC threads (cotton, metallic, variegated). |
| `src/data/fabrics.js` | `CS.FABRICS` (13), `CS.FABRIC_COLORS` (16), `CS.HOOPS`, hoop capacity/fit math, skein length constant. |
| `src/core/color.js` | `CS.Color`: sRGB↔CIELAB, `deltaE2000`, `nearestDMC`, luminance/shade/mix/11 color families. |
| `src/core/pattern.js` | `CS.Pattern`, `CS.PART`, `CS.STITCH_TYPES`, `CS.patternFromDesign`: data model, transforms, stats, v1 RLE JSON. |
| `src/core/symbols.js` | `CS.SYMBOLS` (105 B&W-distinct glyphs) and `CS.symbolFor(ci)`. |
| `src/core/render.js` | `CS.renderPattern`, `CS.threadInfo`, `CS.drawWeave`, `CS.thumbnail`: shared 2D canvas renderer (4 modes). |
| `src/library/registry.js` | `CS.LIBRARY`, `CS.SEASONS`, `CS.HOLIDAYS`, `CS.COLLECTIONS`, taxonomy helpers, `CS.parseGrid`, `registerDesign`/`registerGenerator`. |
| `src/library/font.js` | `CS.FONTS` (`small` 5px, `large` 7px; 44 glyphs each) and `CS.textCells`. |
| `src/library/generators.js` | 33 scalable procedural generators (`generate(D, opts) => CS.Pattern`). |
| `src/library/designs/*.js` | 9 active hand-drawn pixel-design bundles (214 designs) + `_example.js` (1 template design, excluded from build). |
| `src/editor/editor.js` | `CS.Editor`: HiDPI 2D chart editor, rulers, 17 tools, symmetry, selection/clipboard, 100-step undo/redo. |
| `src/three/hoop3d.js` | `CS.Hoop3D`: Three.js r158 3D embroidery hoop viewer, procedural textures, custom `Orbit` controls. |
| `src/import/photo.js` | `CS.Photo`: local photo-to-pattern converter (4× supersampling, Lab k-means++, Floyd–Steinberg dithering). |
| `src/print/print.js` | `CS.Print`: printable cover, thread key, tiled charts with overlap, and 1:1 actual-size guide. |
| `docs/screenshots/` | 27 PNG screenshots used by `README.md` and the GitHub Wiki. |

### 2.2 CLI Commands

```bash
# 1. Validate non-_ library designs, build CrossStitchStudio.html, and run offline audit
node build.mjs

# 2. Build without running validate-designs.mjs (faster during non-library iteration)
node build.mjs --skip-validate

# 3. Sync GitHub Pages copy (REQUIRED after every rebuild)
cp CrossStitchStudio.html index.html

# 4. Validate all files in src/library/designs/ (NOTE: includes _example.js)
node tools/validate-designs.mjs

# 5. Validate specific file(s) and optionally emit 10px/cell PNG previews
node tools/validate-designs.mjs src/library/designs/christmas.js --png /tmp/previews
```

### 2.3 Build Pipeline Details (`build.mjs`)

1. **Design auto-discovery**: Reads `src/library/designs/`, selects `f.endsWith('.js') && !f.startsWith('_')`, sorts lexicographically (`sort()`). Adding a new non-`_` `.js` file there automatically includes it in both validation and the build; `_example.js` is excluded.
2. **Validation gate**: Unless `--skip-validate` is passed, runs `execFileSync(process.execPath, ['tools/validate-designs.mjs', ...designFiles])` and exits `1` on any error.
3. **Exact 16-stage JS concatenation order** (22 source files + `three.js`; each file prefixed with `/* ---- <path> ---- */\n`, joined by `\n;\n`, and `</script` escaped case-insensitively to `<\/script`):
   1. `vendor/three.min.js` (first-line `console.warn(...),\n` rewritten to `void 0,\n` to silence r150+ UMD deprecation notice)
   2. `src/data/dmc.js`
   3. `src/data/fabrics.js`
   4. `src/core/color.js`
   5. `src/core/pattern.js`
   6. `src/core/symbols.js`
   7. `src/core/render.js`
   8. `src/library/registry.js`
   9. `src/library/font.js`
   10. `src/library/generators.js`
   11. `...designFiles` (lexicographically sorted non-`_` files in `src/library/designs/`)
   12. `src/editor/editor.js`
   13. `src/three/hoop3d.js`
   14. `src/import/photo.js`
   15. `src/print/print.js`
   16. `src/app.js`
4. **HTML template injection**: Reads `src/index.html`, throws if `<!--INJECT:css-->` or `<!--INJECT:js-->` is missing, replaces them with `src/styles.css` (inside `<style>`) and the concatenated JS (inside `<script>` at the bottom of `<body>`) using replacer functions `() => ...` (avoiding `$&` substitution hazards).
5. **Offline-resource audit**: Strips the `three` string via `appPart = html.replace(three, '')` and fails the build (exit `1`) if **any** of these 6 regexes match anywhere in `appPart`:
   - `/<(?:script|img|link|iframe|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["']?(?:https?:)?\/\//gi`
   - `/url\(\s*["']?(?:https?:)?\/\//gi`
   - `/@import\s+["']?(?:url\()?["']?https?:/gi`
   - ``/\b(?:fetch|importScripts)\s*\(\s*["'`]https?:/gi``
   - `/new\s+(?:WebSocket|EventSource)\s*\(/gi`
   - `/XMLHttpRequest/g`
   > **Watch out:** These scan raw HTML/CSS/JS text. Mentioning `XMLHttpRequest` or `new WebSocket(` even inside a comment in `src/` will fail `node build.mjs`.
6. **Output**: Writes **only** `CrossStitchStudio.html`.

---

## 3. Data Catalogs & Core Engine (`src/data/`, `src/core/`)

### 3.1 `CS.DMC` (`src/data/dmc.js`)

- **API**: `CS.DMC = { list, byId, get(id) }` (`get` coerces via `byId[String(id)]`).
- **Counts**: **543** unique threads total:
  - **489** `'cotton'` (mouliné 117)
  - **14** `'metallic'` (Light Effects, IDs prefixed with `'E'`, e.g. `'E3821'`, `'E168'`, `'E5200'`)
  - **40** `'variegated'` (Variegated & Color Variations)
- **Thread schema**:
  ```ts
  type DMCThread = {
    id: string;        // e.g. 'B5200', 'White', 'Ecru', '01'..'09', '310', 'E3821', '4250'
    name: string;
    hex: string;       // '#RRGGBB' (for variegated, computed as RGB average of stops)
    kind: 'cotton' | 'metallic' | 'variegated';
    stops?: string[];  // variegated only: ['#RRGGBB', ...]
  };
  ```
- **ID invariant**: Always pass DMC IDs as **strings**. Numeric `1` becomes `'1'` and misses `'01'` in `byId`.

### 3.2 Fabrics, Fabric Colors & Hoops (`src/data/fabrics.js`)

- **`CS.FABRICS` (13 presets)** — each entry has `{ id, name, type: 'aida'|'evenweave'|'linen', count, over, strands, spi }` where `spi = count / over` (stitches per inch):
  - Aida (`over: 1`): `aida11` (11 spi, 3 strands), `aida14` (14, 2), `aida16` (16, 2), `aida18` (18, 2), `aida20` (20, 1), `aida22` (*Hardanger 22 count*, `type: 'aida'`, 22, 1).
  - Evenweave (`over: 2`): `even25` (12.5 spi, 2), `even28` (14, 2), `even32` (16, 2).
  - Linen (`over: 2`): `linen28` (14 spi, 2), `linen32` (16, 2), `linen36` (18, 1), `linen40` (20, 1).
  - `CS.getFabric(id)` falls back to `CS.FABRICS[1]` (`'aida14'`).
- **`CS.FABRIC_COLORS` (16 presets)** — `{ id, name, hex }`: `white`, `antique`, `ivory`, `cream`, `oatmeal`, `natural`, `sage`, `skyblue`, `pink`, `lavender`, `lemon`, `gray`, `christmasred`, `christmasgreen`, `navy`, `black`.
  - `CS.getFabricColor(id)` falls back to `CS.FABRIC_COLORS[0]` (`'white'`).
- **Hoop & skein constants / helpers**:
  - `CS.HOOPS = [1.2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14]` (inner diameter in inches; `1.2"` = 30 mm mini hoop).
  - `CS.HOOP_MARGIN_IN = 0.5` (stitch-free margin per side for standard hoops `≥ 3"`); `CS.hoopMargin(hoopIn)` returns `0.125` (`⅛"`) for mini hoops `< 3"` (`0.95"` usable diameter for `1.2"`), else `CS.HOOP_MARGIN_IN`.
  - `CS.STRAND_LENGTH_SKEIN_CM = 800` (8 m skein × 6 strands = 4,800 strand-cm).
  - `CS.hoopCapacity(hoopIn, fabricId)` → `Math.floor(Math.max(0.25, hoopIn - CS.hoopMargin(hoopIn) * 2) * f.spi)`.
  - `CS.fitsHoopReach(reach, hoopIn, fabricId)` → `reach <= CS.hoopCapacity(hoopIn, fabricId) + 0.5` (circular stitched diameter check).
  - `CS.fitsHoop(w, h, hoopIn, fabricId)` → `CS.fitsHoopReach(Math.sqrt(w * w + h * h), hoopIn, fabricId)` (inscribed rectangle check).

### 3.3 `CS.Color` (`src/core/color.js`)

| Function | Signature / Behavior |
|---|---|
| `hexToRgb(h)` | `'#RRGGBB'` → `[r, g, b]` (`0..255`). |
| `rgbToHex(r, g, b)` | Clamps/rounds to `0..255`, returns uppercase `'#RRGGBB'`. |
| `rgbToLab(r, g, b)` | sRGB (D65) → CIELAB `[L*, a*, b*]`. |
| `hexToLab(h)` | Shorthand for `rgbToLab(...hexToRgb(h))`. |
| `deltaE2000(l1, l2)` | Full CIEDE2000 perceptual color difference between two Lab triplets. |
| `nearestDMC(r, g, b, allowed?)` | Searches **cotton threads only** (`t.kind === 'cotton'`) using a lazy `labCache` and `deltaE2000`. Optional `allowed` is a `Set<string>` **allowlist** (`allowed.has(x.t.id)`) — **not** an exclude set despite the misleading comment in `color.js`. |
| `luminance(hex)` | BT.601 luminance `(0.299r + 0.587g + 0.114b) / 255` in `0..1`. |
| `shade(hex, amt)` | `amt` in `-1..1`; `< 0` darkens toward black, `> 0` lightens toward white. |
| `mix(h1, h2, t)` | Linear RGB interpolation between two hex strings (`t` in `0..1`). |
| `family(hex)` | Classifies into 11 thread-picker families: `whites`, `grays`, `browns`, `pinks`, `reds`, `oranges`, `yellows`, `greens`, `teals`, `blues`, `purples`. |

### 3.4 `CS.Pattern` (`src/core/pattern.js`)

#### Constants
- `CS.PART = { H1: 0, H2: 1, Q: 2, T: 6, P: 10 }` — slot offsets into each cell's 14-element `Int16Array`:

| Slot index | Constant | Meaning |
|---|---|---|
| `0` | `CS.PART.H1` | Half stitch `/` (bottom-left to top-right) |
| `1` | `CS.PART.H2` | Half stitch `\` (top-left to bottom-right) |
| `2..5` | `CS.PART.Q + corner` | Quarter stitch (`0`=TL, `1`=TR, `2`=BL, `3`=BR) |
| `6..9` | `CS.PART.T + corner` | Three-quarter stitch (`0`=TL, `1`=TR, `2`=BL, `3`=BR) |
| `10..13` | `CS.PART.P + corner` | Petite cross (`0`=TL, `1`=TR, `2`=BL, `3`=BR) |

- `CS.STITCH_TYPES` (6 types): `full` (`frac: 1`), `half1` (`0.5`), `half2` (`0.5`), `quarter` (`0.25`), `three` (`0.75`), `petite` (`0.3`).

#### Instance Fields (`new CS.Pattern(w, h, opts?)`)
- Metadata: `width`, `height`, `title` (default `'Untitled'`), `fabricId` (`'aida14'`), `fabricColor` (`'white'`), `hoop` (`6`), `source` (`null` or design ID / `'photo'`).
- `palette`: `Array<{ dmc: string, blend: string | null, strands: number, bsStrands: number }>`. **1-based indexing**: palette index `ci` refers to `palette[ci - 1]`; `0` means empty.
- `full`: `Uint16Array(width * height)` — full cross stitches (`ci` or `0`).
- `parts`: `Map<cellIdx, Int16Array(14)>` — sparse fractional stitches.
  - **Mutual exclusion invariant**: `full[i]` and `parts.get(i)` never coexist. `setFull(x, y, c)` deletes `parts.get(i)` when `c > 0`; `setPart(x, y, slot, c)` zeroes `full[i]` when `c > 0` and deletes the `parts` entry when all 14 slots are `0`.
- `lines`: `Array<{ x1, y1, x2, y2, c, type: 'back' | 'straight' | 'daisy' }>` in stitch corner / `.5`-center coordinates (`0..width`, `0..height`).
- `knots`: `Array<{ x, y, c, type: 'french' | 'colonial' | 'bead' }>` in stitch coordinates (`0..width`, `0..height`).

#### Key Methods
- **Indexing**: `idx(x, y)`, `inside(x, y)`.
- **Palette**:
  - `addColor(dmc, opts?)` — dedupes on `(String(dmc), opts.blend || null)`, defaults `strands` to `CS.getFabric(this.fabricId).strands`, `bsStrands` to `1`; returns 1-based `ci`.
  - `colorHex(ci)` — returns DMC hex, or 50/50 `CS.Color.mix` if `blend` is set (`'#000000'` if invalid `ci`, `'#888888'` if unknown DMC).
  - `colorLabel(ci)` — `'DMC <id> <name>'` plus `' + <blend> <name>'` if blended.
- **Cells**: `getFull(x, y)`, `setFull(x, y, c)`, `getPart(x, y)`, `setPart(x, y, slot, c)`, `clearCell(x, y)`, `cellColor(x, y)` (returns `-1` if OOB, `full[i]` if non-zero, else first non-zero slot in `parts`, else `0`), `isEmpty()`.
- **Whole-pattern**:
  - `clone()` — deep-copies `palette`, `full`, `parts`, `lines`, `knots`, `title`, `source`, fabric/hoop metadata.
  - `resize(w, h, ox=0, oy=0)` — shifts all layers by `(ox, oy)` and drops out-of-bounds cells/lines/knots.
  - `bounds()` — returns `{ x, y, w, h }` bounding all full/part/line/knot content, or `null` if empty.
  - `cropToContent(margin=0)` — resizes tightly around `bounds()` plus `margin`.
  - `transform(kind)` — `'fliph' | 'flipv' | 'rotcw' | 'rotccw'`. Swaps half slots `0 ↔ 1`, permutes quarter/three-quarter/petite corners (`fliph: [1,0,3,2]`, `flipv: [2,3,0,1]`, `rotcw: [1,3,0,2]`, `rotccw: [2,0,3,1]`), and maps line/knot corner coordinates.
  - `replaceColor(from, to)` — rewrites `ci` across `full`, `parts`, `lines`, `knots`.
  - `compactPalette()` — drops unused palette entries and renumbers all 4 stitch layers.
- **Statistics (`stats()`, `stitchCount()`, `finishedSize()`)**:
  - `finishedSize()` → `{ w: width / f.spi, h: height / f.spi }` (inches).
  - `stitchCount()` → count of non-zero `full` cells + non-zero `parts` slots (excludes `lines`/`knots`).
  - `stats()` returns an array of per-palette objects `{ ci, full, half, quarter, three, petite, backLen, lines, knots, beads, cm, skeins, total }` where:
    - `total = full + half + quarter + three + petite`
    - `cmPerStitch = 2.54 / f.spi`
    - `crossUnits = full + 0.5*half + 0.3*quarter + 0.8*three + 0.35*petite`
    - `crossCm = crossUnits * cmPerStitch * (2 * 1.414 + 2) * p.strands`
    - `backCm = backLen * cmPerStitch * 2.2 * p.bsStrands`
    - `knotCm = knots * 3 * p.strands` (beads add `0` thread cm)
    - `cm = (crossCm + backCm + knotCm) * 1.2` (halved `cm /= 2` if `p.blend` is set)
    - `skeins = cm > 0 ? Math.max(1, Math.ceil(cm / (CS.STRAND_LENGTH_SKEIN_CM * 6))) : 0`
- **Serialization (`toJSON()` / `CS.Pattern.fromJSON(o)`)**:
  ```json
  {
    "app": "CrossStitchStudio",
    "v": 1,
    "title": "Untitled",
    "width": 60,
    "height": 60,
    "fabricId": "aida14",
    "fabricColor": "white",
    "hoop": 6,
    "source": null,
    "palette": [{ "dmc": "310", "blend": null, "strands": 2, "bsStrands": 1 }],
    "full": [0, 120, 1, 5],
    "parts": [[42, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    "lines": [{ "x1": 0, "y1": 0, "x2": 2, "y2": 0, "c": 1, "type": "back" }],
    "knots": [{ "x": 6.5, "y": 5.5, "c": 1, "type": "french" }]
  }
  ```
  `full` is run-length encoded as flat `[value, runLength, ...]` pairs; `parts` is `[[cellIdx, ...14slots], ...]`. `fromJSON` accepts a JSON string or parsed object, defaults missing `strands` to `2`, `bsStrands` to `1`, `lines[].type` to `'back'`, `knots[].type` to `'french'`.
- **`CS.patternFromDesign(d, opts?)`**: Builds a `Pattern` from a registered pixel design. `opts`: `{ scale = 1, pad = 0, fabricId, fabricColor, hoop }`. Sets `source: d.id`, populates `legend` + any extra backstitch/knot DMC colors via `addColor`, scales grid/lines/knots by `scale`, and sets `e.bsStrands = Math.min(3, scale)` on all palette entries when `scale > 1`.

### 3.5 Chart Symbols (`src/core/symbols.js`)

- `CS.SYMBOLS`: **105** B&W-distinct symbols (geometric/dingbats + unambiguous uppercase/lowercase letters + `2-9` + punctuation), split surrogate-safely via `Array.from`.
- `CS.symbolFor(ci)`: returns `CS.SYMBOLS[(ci - 1) % CS.SYMBOLS.length]` (1-based wraparound).

### 3.6 Shared 2D Renderer (`src/core/render.js`)

- **`CS.threadInfo(p, ci)`** → `{ hex, kind, stops, blendHex, baseHex, strands, bs }`.
- **`CS.renderPattern(ctx, p, opts)`**:
  - `opts`: `{ cell, mode = 'color', ox = 0, oy = 0, x0 = 0, y0 = 0, x1 = p.width, y1 = p.height, grid, gridColor = 'rgba(0,0,0,', center, fabric, highlight = 0, noBackground }`.
  - **4 modes**:
    - `'color'`: solid blocks/shapes on fabric background.
    - `'symbol'`: B&W symbols on `#FFFFFF` background (no color fills; lines darkened by `shade(hex, -0.25)`, knots black with white outline).
    - `'colorsymbol'`: colored blocks + black/white symbols chosen by `luminance(colorOf(ci, 0, 0)) > 0.55`.
    - `'realistic'`: fabric weave (`drawWeave`) + shaded twisted thread legs (`leg()`), metallic specular highlights, ping-pong variegated sampling (`variegatedAt(info, x, y)`), and offscreen `crossSprite` cache (`SPR_PAD = 0.25`, cleared when `sprites.size > 600`).
  - **Viewport culling**: Iterates only `x0..x1`, `y0..y1` for cells/grid (note: `lines` and `knots` iterate full arrays).
  - **Size cutoffs**: Grid draws when `opts.grid && cell >= 4` (major lines every 10 + borders, optional red center crosshairs when `opts.center`). Symbols draw only when `cell >= 7` (full), `>= 9` (three-quarter/half/quarter), `>= 12` (petite).
  - **Highlight**: When `highlight = ci`, non-matching colors fade 82% toward `#FFFFFF` (`Color.mix(hex, '#FFFFFF', 0.82)`), or `#BBB` in `'symbol'` mode.
- **`CS.drawWeave(ctx, X, Y, w, h, s, fabric)`**: Procedural fabric weave; no-op if `s < 4`.
- **`CS.thumbnail(p, maxPx, mode?)`**: Returns an offscreen `<canvas>` with `cell = clamp(1..12, floor(maxPx / max(w, h)))`; defaults `mode` to `'realistic'` if `cell >= 6` else `'color'`.

---

## 4. Application Shell, Styling & State (`src/index.html`, `src/styles.css`, `src/app.js`)

### 4.1 Views, DOM ID Conventions & Modals (`src/index.html`)

- `#app` is a `100vh` flex column (`html, body { overflow: hidden }`) containing a `54px` `.topbar` (`.brand`, `.tabs` with `.tab[data-tab]`, `#btn-help`) and 4 `<main class="view" id="view-<name>">` panes toggled via `.active` (`showTab`):
  1. `#view-library` (default `.active`): `270px` `.lib-side` (search, season/holiday/collection chips, hoop/fabric/color/fit-only filters) + `.lib-main` (`#lib-count`, `#lib-grid` lazy-rendered via `IntersectionObserver` with `rootMargin: '300px'`).
  2. `#view-designer`: `58px` `.d-toolbar#d-tools` + `.d-center` (`.d-top` action bar, `.d-work#d-work` with `layout-split` | `layout-chart` | `layout-3d` housing `#d-chart` and `#d-3d-host`/`#hoop-host`, `28px` `#d-status`) + `300px` `.d-side` (hoop/fabric panel, growable `#d-threads` + `#d-thread-edit`, contextual `#d-textpanel` and `#d-selpanel`).
  3. `#view-photo`: `300px` `.ph-side` (`#ph-drop`/`#ph-file`, `#ph-opts` sliders/selects) + `.ph-main` (`#ph-orig`/`#ph-result`, `#ph-stats`, `#ph-reset`, `#ph-open`, `#ph-palette`).
  4. `#view-mine`: `.mine-top` (`#m-new`, `#m-exportall`, `#m-restore`, `#m-import`, `#m-backup-note`) + `#m-grid`.
- **Outside `#app`**: `#modal-bg[hidden]` > `#modal` (`#modal-x`, `#modal-body`), `#toast` (2.8s), `#print-root` (`display: none` on screen).
- **ID prefix conventions**: `lib-*` (library), `dt-*`/`detail-*` (pattern detail modal), `d-*` (designer), `h-*` (3D hoop controls), `te-*` (thread editor), `pk-*` (DMC picker), `nd-*` (new design), `sn-*` (start-new confirm), `rs-*` (resize), `pr-*` (print dialog), `m-*` (my designs), `ph-*` (photo).
- **State classes**: `.active` (tabs/views), `.on` (chips/`.seg`/`.tool`/`.thread`), `.open` (`.menu` dropdowns), `.show` (`.toast`), `.over` (`.drop`), `.sel` (`.pk`).
- **Synchronized chart mode dropdowns**: All 3 chart-mode `<select>` elements (`#d-mode`, `#dt-mode`, `#ph-mode`) carry class `.chart-mode` and stay synchronized through `setChartMode(m)` (persisted to `prefs.chartMode`).
- **Non-stacking modal lifecycle**: `openModal(content, onClose)` closes any active modal first (invoking its `onClose`), renders string or DOM node into `#modal-body`, and unhides `#modal-bg`. Closed by `#modal-x`, backdrop `pointerdown`, or `Escape`. Dynamic modals: `openDetail(d)`, `openPicker(o)`, `openNewDialog()`, `startNewDesign()`, `openResizeDialog()`, `openPrintDialog(p)`, `openHelp()`.

### 4.2 CSS Theming & Print Rules (`src/styles.css`)

- **`:root` theme tokens** (warm linen palette, no dark theme):
  `--bg: #F4EEE4`, `--panel: #FFFDF9`, `--ink: #3A3129`, `--muted: #85786A`, `--line: #E3D8C8`, `--line2: #CFC1AD`, `--accent: #B5485D`, `--accent-d: #973649`, `--accent-l: #F6E3E6`, `--wood: #B07A45`, `--ok: #3E7C55`, `--warn: #B4691F`, `--r: 10px`, `--shadow`.
- **Responsive breakpoint**: Single breakpoint `@media (max-width: 1100px)` (narrows `.d-side` to `250px`, collapses `.detail` modal to 1 column).
- **Print isolation**: `@page { size: letter portrait; margin: 0.4in; }` and `@media print` hides `#app, .modal-bg, .toast`, reveals `#print-root` in Georgia serif, and breaks pages on `.pp` (`break-after: page`).
- **`[hidden]` override rule**: Any element with `display: flex` or `display: grid` toggled via `el.hidden = true` **must** have an explicit `[hidden] { display: none; }` rule (already present for `.modal-bg[hidden]`, `.detail-view .flat[hidden]`, `.flat-hint[hidden]`, `.sym-key[hidden]`), because author `display` declarations override the UA `[hidden]` stylesheet.

### 4.3 Boot Sequence, `window.CSApp`, Persistence & I/O (`src/app.js`)

- **Boot order** (bottom of `src/app.js`): `buildLibrary()` → `buildToolbar()` → `buildPhoto()` → `restore()` IIFE (restores `css.current` or creates a blank inscribed-square pattern titled `'My First Design'` with 6 starter DMC colors `['310', '321', '699', '797', '973', '3865']`, sets `editor.mode = prefs.chartMode`, calls `editor.setPattern(p)`) → publishes:
  ```js
  window.CSApp = { editor, showTab, openDetail, loadIntoDesigner, get hoop() { return hoop3d; } };
  ```
- **`localStorage` schema** (4 keys, wrapped in `store.get`/`store.set`; quota/storage errors show a toast):

| Key | Schema | Write Trigger |
|---|---|---|
| `css.prefs` | `{ hoop: number, fabricId: string, fabricColor: string, chartMode: 'colorsymbol'\|'symbol'\|'color'\|'realistic' }` | Changing library hoop/fabric/color or any `select.chart-mode`. |
| `css.current` | `{ docId: string \| null, data: PatternJSON }` | 700ms debounced autosave on `editor` `change`, `#d-title` input, `loadIntoDesigner`, `saveToMine`. |
| `css.designs` | `Array<{ id: string, title: string, updated: number, data: PatternJSON }>` | `saveToMine`, copy/delete in My Designs, single/backup import. |
| `css.lastBackup` | `number` (epoch ms) | Clicking `#m-exportall` ("Back up all designs"). |

- **Import / Export formats**:
  - **Single design `.json`**: `p.toJSON()`. Imported via `#m-import`/`#m-restore` (`importFile` checks `o.app === 'CrossStitchStudio' && o.width`), auto-saved to `css.designs`, and opened in Designer.
  - **Full backup `.json`**: `{ app: 'CrossStitchStudio', backup: true, saved: epochMs, designs: [...] }`. Export includes an unsaved Designer canvas if `p && !docId && p.bounds()`. Restore deduplicates by `d.id`.
  - **Chart PNG** (`<title> chart.png`): offscreen `CS.renderPattern` at `s = clamp(4..24, floor(2400 / max(w, h)))`, mode `'colorsymbol'` if `s >= 10` else `'color'`, `grid: true`, `center: true`.
  - **3D Hoop PNG** (`<title> in hoop.png`): `hoop3d.screenshot()`.
  - **Print / PDF**: `CS.Print.print(p, opts)` into `#print-root`.
  - **Explicitly absent**: No SVG export, no stitching progress tracker, and no URL hash/query routing state.

---

## 5. Interactive 2D Pattern Editor (`src/editor/editor.js`)

### 5.1 Canvas, Coordinates & Rendering
- Creates `<canvas class="editor-canvas" tabindex="0">` inside `host`, scaled by `window.devicePixelRatio`, observed via `ResizeObserver`.
- **Rulers**: `RULER = 26` px top/left bars with adaptive tick step (`s >= 8 ? 10 : s >= 4 ? 20 : 50`) and red (`#D21035`) center arrows at `Math.floor(width / 2)`, `Math.floor(height / 2)`.
- **`toGrid(e)`** returns `{ sx, sy, fx, fy, x, y, corner, hx, hy }`:
  - `sx, sy`: CSS canvas pixels; `fx, fy`: floating stitch coords.
  - `x, y`: integer cell (`Math.floor(fx/fy)`).
  - `corner`: `0` (TL), `1` (TR), `2` (BL), `3` (BR) based on `(fx - x) >= 0.5` and `(fy - y) >= 0.5`.
  - `hx, hy`: 0.5-snapped corner/center coordinates (`Math.round(fx * 2) / 2`) for lines/knots/beads.
- **Redraw**: Coalesced via `requestAnimationFrame` (`redraw()`/`_raf`), viewport-culled `CS.renderPattern`, followed by `_drawHoopGuide` (outer hoop & usable-capacity dashed rings when `this.showHoop`), `_drawOverlay` (symmetry axes, previews, marquee, floating clip, cursor), and `_drawRulers`.
- **Zoom/Pan**: `zoomAt(factor, sx?, sy?)` clamps `cell` to `2..60` in `0.5` steps (`fit()` clamps `3..40`). Pan via `hand` tool, middle-drag, `Space`+left-drag, or unmodified wheel; zoom via `Ctrl/Cmd`+wheel or `+`/`-`.

### 5.2 Tools, Stitch Types & Symmetry

- **17 tools** (toolbar defined in `TOOLS` in `src/app.js`):
  - **Drawing**: `pencil` (`P`, Bresenham drag, `Alt` erases), `eraser` (`E`, clears cell + lines whose midpoint is inside cell + knots inside cell), `fill` (`G`, 4-way flood fill with symmetry; `Shift+click` replaces target color globally), `picker` (`I` or right-click).
  - **Shapes** (live preview, symmetry-aware, painted at `corner = 0`): `line` (`L`), `rect` (`R`), `rectf`, `ellipse` (`O`), `ellipsef`.
  - **Lettering**: `text` (`T`, uses `textCellsAt(g.x, g.y - 3)` via `CS.textCells`, stamps full stitches, **no symmetry**).
  - **Selection**: `select` (`M`): drag to create marquee; drag inside marquee to move (single merged undo step — pops extra stamp snapshot); `copySelection(cut)`, `deleteSelection()`, `startPaste()` (cursor-centered floating preview; `stampClip` merges clip palette via `p.addColor`), `flipSelection('h'|'v')` (preserves `this.clip`) / `flipClip('h'|'v')`.
  - **Half-grid specialty tools** (snap to `hx, hy`, symmetry-aware via `op.pt`): `backstitch` (`B`, click-to-click chain or click-drag; double-click/right-click/`Esc` ends chain), `straight`, `daisy` (pushed to `p.lines` as `type: 'back' | 'straight' | 'daisy'`), `knot` (`K`, `'french'`), `bead` (`'bead'`, toggles entry in `p.knots` at matching `(x, y)`).
  - **Navigation**: `hand` (`H`).
- **6 stitch types & `SLOT` mapping**: `'full'` calls `p.setFull`; fractional types map via `SLOT = { half1: () => 0, half2: () => 1, quarter: c => 2 + c, three: c => 6 + c, petite: c => 10 + c }` into `p.setPart(tx, ty, slot, ci)`. Half stitches swap `0 ↔ 1` when `op.swap` is true.
- **5 symmetry modes (`symOps()`)**: `'none'`, `'h'`, `'v'`, `'quad'`, `'eight'` (8-way snowflake via transpose + reflections). Each op supplies `{ cell(x,y), pt(x,y), perm[4], swap }`.

### 5.3 Undo/Redo, Events, Shortcuts & External Wiring

- **Undo/Redo**: `snapshot()` pushes `pattern.clone()` to `undoStack` (capped at **100** entries) and clears `redoStack`. `_restore(p)` mutates `this.pattern` **in-place** via an explicit property allowlist:
  `{ width, height, palette, full, parts, lines, knots, fabricId, fabricColor, hoop, title }` (note: `source` is excluded).
- **Emitter events (`editor.on(ev, fn)`)**:
  `change` (`{ structural: boolean }`), `tool` (`toolId`), `hover` (`toGrid` object or `null`), `color` (`ci`), `needcolor`, `selection` (`{ x, y, w, h } | null`), `key` (`KeyboardEvent` unhandled by `_key`).
- **External wiring in `src/app.js`**:
  - `editor.showHoop = true` is set in `app.js` (not initialized in `Editor` constructor).
  - `editor.spaceDown` is driven by `window` `keydown`/`keyup` listeners in `app.js`, which also forward non-input Designer keystrokes to `editor._key(e)`.
  - Canvas-wide ops (`new`, `resize`, `crop`, `fliph`, `flipv`, `rotcw`, `rotccw`, `clear`) live in `app.js` (`#d-canvas-menu`), not `editor.js`.

#### Keyboard Shortcuts
| Shortcut | Action |
|---|---|
| `P` / `E` / `G` / `I` | Stitch / Eraser / Fill (`Shift` = global) / Eyedropper |
| `L` / `R` / `O` / `T` / `M` | Line / Rectangle / Ellipse / Words / Select |
| `B` / `K` / `H` | Backstitch / French knot / Hand pan |
| `Alt` (hold) / `Space` (hold) | Temporary erase while painting / Temporary pan |
| Right-click | End active backstitch chain first; otherwise eyedropper |
| `Ctrl/Cmd+Z` | Undo |
| `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y` | Redo |
| `Ctrl/Cmd+C` / `X` / `V` | Copy / Cut / Paste selection |
| `Delete` / `Backspace` | Clear selected area |
| `F` / `Shift+F` | Flip selection or floating paste H / V |
| `Esc` | Cancel backstitch chain, paste, or selection |
| `+` / `=` / `-` or `Ctrl/Cmd`+wheel | Zoom in / out |

---

## 6. Built-in Design Library, Procedural Generators & Fonts (`src/library/`)

### 6.1 Registry & Counts (`src/library/registry.js`)

- **`CS.LIBRARY`**: Flat array of **247** built-in items (**214** `kind: 'pixel'` + **33** `kind: 'generator'`; excludes `_example.js`'s `example-heart`).
- **Active pixel design files (`src/library/designs/*.js`)**:

| File | Bundled | Designs | Primary Seasons / Scope |
|---|---|---|---|
| `christmas.js` | Yes | 36 | Holiday (Christmas) |
| `holiday-everyday.js` | Yes | 32 | 22 holiday, 10 everyday |
| `holidays-more.js` | Yes | 30 | 30 holiday (multi-holiday) |
| `autumn-winter.js` | Yes | 28 | 14 autumn, 14 winter |
| `spring-summer.js` | Yes | 28 | 14 spring, 14 summer |
| `mini-hoops.js` | Yes | 18 | Multi-season micro patterns (`mini-hoop` collection, `reach <= 13`, `< 1"` on 14ct) |
| `jewelry.js` | Yes | 14 | Everyday (`jewelry`/`wearable` collection) |
| `music.js` | Yes | 14 | 13 everyday, 1 spring (`music` collection) |
| `tulips-roses.js` | Yes | 14 | 6 spring, 7 everyday, 1 summer (`flowers` collection) |
| `_example.js` | **No** | 1 | Template (`example-heart`); excluded by `build.mjs`, checked by bare `validate-designs.mjs` |

- **Taxonomies & helpers** (note: designs use `title`, `season`, `tags` — no `name`, `category`, or `difficulty`):
  - `CS.SEASONS` (6): `spring`, `summer`, `autumn`, `winter`, `holiday`, `everyday`.
  - `CS.HOLIDAYS` (13 sub-groups for `season === 'holiday'`, matched by first matching tag; unmatched → `'other'`): `christmas`, `hanukkah`, `newyear`, `valentine`, `stpatrick`, `easter`, `parents` (`mothersday`/`fathersday`), `july4`, `halloween`, `thanksgiving`, `world` (`kwanzaa`/`diwali`/`lunarnewyear`/`diadelosmuertos`), `celebrations` (`birthday`/`wedding`), `other`.
  - `CS.HOLIDAY_NAMES`, `CS.holidayOf(d)`, `CS.holidayLabel(d)` (returns specific holiday name or group label, or `null` for `'other'`/non-holiday).
  - `CS.COLLECTIONS` (4 cross-season tag groups): `mini` (`mini-hoop`), `music` (`music`/`violin`), `flowers` (`tulip`/`tulips`/`rose`/`roses`), `jewelry` (`jewelry`/`wearable`). Helper: `CS.inCollection(d, id)`.
  - `CS.parseGrid(grid)`: trims trailing whitespace, drops blank lines, strips common leading indentation.
  - `CS.designReach(d)`: computes circular stitched diameter through `(d.width / 2, d.height / 2)` across non-`.` cells, `backstitch`, and `knots` (DOM-free).
  - `CS.registerDesign(d)`: sets `kind: 'pixel'`, `rows`, `width`, `height`, defaults `backstitch = []` and `knots = []`, computes `d.reach = CS.designReach(d)`, pushes to `CS.LIBRARY`.
  - `CS.registerGenerator(g)`: sets `kind: 'generator'`, pushes to `CS.LIBRARY`.

### 6.2 Pixel Design Schema & `validate-designs.mjs` Constraints

```js
CS.registerDesign({
  id: 'my-design',               // required: /^[a-z0-9-]+$/, unique across all loaded files
  title: 'My Design',            // required: non-empty string
  season: 'everyday',            // required: one of CS.SEASONS ids
  tags: ['tag1', 'tag2'],        // used by search, CS.HOLIDAYS, CS.COLLECTIONS, 'wearable' / 'mini-hoop' detail hints
  legend: { R: '321', W: 'White' }, // 1-char keys (not '.' or ' '); values must exist in CS.DMC.byId
  grid: `...`,                   // rectangular rows, 10 <= width <= 120, 10 <= height <= 120; '.' = empty
  backstitch: [[0, 0, 2, 0, '310']],        // optional: [x1, y1, x2, y2, dmcId], len 5, coords 0..w / 0..h
  knots: [[6.5, 5.5, '310', 'french']],     // optional: [x, y, dmcId, type?], len 3-4, type 'french'|'bead'
  note: 'Optional detail subtitle'          // optional: rendered in openDetail()
});
```
- **Strict validator rules**: Every grid character other than `'.'` must be in `legend`, **every legend key must be used at least once** in `grid`, all DMC IDs (in `legend`, `backstitch`, `knots`) must exist in `CS.DMC.byId`, and knot type (if given) must be `'french'` or `'bead'` (`'colonial'` fails validation).

### 6.3 Procedural Generators (`src/library/generators.js`)

- **Contract**: `CS.registerGenerator({ id, title, season, tags, textOption?, random?, generate(D, opts) })` where `D` is the usable hoop diameter in stitches (`CS.hoopCapacity(hoop, fabricId)`) and `opts` supplies `{ fabricId, fabricColor, hoop, title?, text?, seed? }`. Generators should fit within diameter `D` and call `p.compactPalette()`.
- **33 generators across 13 families**:
  - 5 mandalas (`gen-mandala-*`), 3 snowflakes (`gen-snowflake-*`, add French knots), 6 quilt blocks (`gen-quilt-*` using `sawtooth`/`pinwheel`/`ninepatch`/`hourglass` and `p.setPart` with `CS.PART.T` + `CS.PART.Q` for diagonal cells), 7 wreaths (`gen-wreath-*` + `gen-rose-wreath`), 1 monogram (`gen-monogram`, slices `text` to 3 uppercase chars), 2 Nordic samplers (`gen-nordic-red`/`blue`), 1 heart medallion (`gen-heart-medallion`), 1 sunburst (`gen-sunburst`), 1 rainbow (`gen-rainbow`), 1 kaleidoscope (`gen-kaleidoscope`, `random: true`, 8-fold symmetry, picks 6 harmonious cotton DMC threads via `deltaE2000`), 1 words sampler (`gen-words`), 3 Christmas specials (`gen-ornament-christmas`, `gen-candycane-frame`, `gen-xmas-sampler`), 1 music staff banner (`gen-music-banner`, adds backstitch staves/barlines/stems and switches to 2 staves when `D >= 100`).
- **`textOption: { label, default }`** is declared on **14** generators (the 7 wreaths, `gen-monogram`, `gen-heart-medallion`, `gen-words`, the 3 Christmas specials, and `gen-music-banner`). Only `gen-words` and `stampLines`-based generators (`gen-ornament-christmas`, `gen-candycane-frame`, `gen-xmas-sampler`, `gen-music-banner`) split multi-line input on `|`; wreaths, monogram, and heart medallion do not.
- **Internal helpers**: `rng(seed)` (xorshift32), `make(w, h, opts, title)`, `odd(n)`, `inscribed(D)` (`Math.floor(D / Math.SQRT2)`), `seg(...)`, `heartIn(x, y)`, `stampLines(p, text, cx, cy, maxW, maxH, colors)` (cascades `large` multi → `large` single → `small` multi → `small` single with integer scaling, returning `null` rather than overflowing), `stampMotif(p, rows, x0, y0, map, s, clip?)`, plus bitmaps `XMAS_MOTIFS` (6 × 9×9), `HOLLY` (11×6), `CLEF` (9×19), `NOTE_HEAD` (3×2).

### 6.4 Pixel Stitch Fonts (`src/library/font.js`)

- `CS.FONTS = { small: { h: 5, glyphs }, large: { h: 7, glyphs } }`.
- **44 variable-width `#`/`.` glyphs each**: `A–Z` (26), `0–9` (10), `&`, `!`, `.`, `,`, `'`, `-`, `♥` (U+2665), and `' '` (`SPACE`).
- **`CS.textCells(text, fontId, spacing = 1)`** → `{ cells: Array<[x, y]>, width, height }`. Folds lowercase to uppercase; unknown characters (e.g., `?`, `:`, `/`, accented letters) **silently render as `' '`**.

---

## 7. Feature Subsystems (`src/import/`, `src/print/`, `src/three/`)

### 7.1 Photo-to-Pattern (`src/import/photo.js` → `CS.Photo`)

- `CS.Photo.loadFile(file)` → `Promise<HTMLImageElement>` via local `FileReader.readAsDataURL`.
- `CS.Photo.fitSize(aspect, hoop, fabricId, shape?)` → `{ w, h }` (min 4) from `CS.hoopCapacity`. `'circle'` fits max dimension to `D`; otherwise inscribes rectangle (`D cos t × D sin t`).
- `CS.Photo.convert(img, opts)` → `CS.Pattern` (`source: 'photo'`):
  - **Options**: `width`, `height` (min 4), `maxColors` (clamped `2..80`, default `16`), `brightness` (`0`), `contrast` (`0`), `saturation` (`0`), `dither` (`0..1`), `cleanup` (bool), `removeBg` (bool), `crop` (`{ x, y, w, h }` in `0..1`), `allowed` (optional `Set<string>` of DMC IDs — **note**: header comment says `palette`, code reads `opts.allowed`), `fabricId`, `fabricColor`, `hoop`, `title`.
  - **8-stage pipeline**:
    1. `sample()`: 4× supersampled offscreen canvas (`imageSmoothingQuality: 'high'`), premultiplied-alpha box-averaging to `w × h`, contrast/brightness/BT.601 saturation adjustment.
    2. Convert pixels to CIE Lab (`CS.Color.rgbToLab`), keeping `alpha > 0.5`.
    3. Deterministic k-means++ in Lab (`seed = 12345`, strided subsample targeting ~6,000 points via `step = Math.max(1, Math.floor(idxs.length / 6000))`, ≤ 16 iterations, stop delta `< 0.5`) over-clustered to `round(k * 1.4)`.
    4. Convert centroids via internal `labToRgb` → `CS.Color.nearestDMC(r, g, b, opts.allowed || null)`, count Lab Euclidean nearest-neighbor usage, keep top `k` threads.
    5. Assign stitches with optional **Floyd–Steinberg error diffusion in Lab** scaled by `dither` (`7/16, 3/16, 5/16, 1/16`).
    6. Optional `cleanup`: 2-pass lone-stitch filter (8-neighbor majority replacement when `same === 0`).
    7. Optional `removeBg`: 4-connected flood-fill from all border pixels matching the most frequent edge color.
    8. Sort used palette dark-to-light by Lab `L*`, add via `p.addColor`, and write indices directly to `p.full[i]`.

### 7.2 Print & PDF Generation (`src/print/print.js` → `CS.Print`)

- **API**:
  - `CS.Print.build(p, opts?)` → `{ root, pages }`. Builds DOM into `#print-root` (creates it if absent). Defaults: `{ mode: 'colorsymbol', cover: true, key: true, chart: true, actual: false, big: false }`.
  - `async CS.Print.print(p, opts?)`: calls `build()`, awaits `img.decode()` on all generated PNG `<img>`s, sets `document.title = '<title> - cross stitch pattern'` (for Save-as-PDF filename), calls `window.print()`, restores title after `500ms`.
  - `CS.Print.pageCount(p, big?)`: returns chart tile page count.
- **Mode mapping**: Print accepts `'bw' | 'colorsymbol' | 'color'` (`'bw'` maps to renderer `'symbol'`). `app.js` translates screen `prefs.chartMode === 'symbol'` → print `'bw'`.
- **Paging & tiling**: `PX_PER_IN = 200`, `PAGE = { w: 7.7, h: 10.1 }` in (fits Letter 0.4" margins & A4). Tile capacities: `50×65` stitches (`0.135"` cells) or `big: true` → `40×52` (`0.17"` cells), evenly divided across `cols × rows` to avoid sliver pages. Multi-page tiles include a **2-stitch overlap** faded with `rgba(255,255,255,0.62)`, bold black border, 10-stitch absolute rulers on all 4 sides, red (`#C8102E`) center arrows, and a `pageMap` minimap.
- **4 `.pp` sections**:
  1. `.pp-cover`: realistic/color preview (`<= 5.2"`), specs table with cut-fabric formula `Math.ceil(Math.max(fin + 6, p.hoop + 4))` inches, stitching tips, multi-page map.
  2. `.pp-key`: 22 threads/page, 44×44px swatch + `CS.symbolFor(ci)` (`luminance > 0.55` contrast), per-kind stitch breakdown, `e.skeins || 1`, blend/metallic/variegated notes.
  3. `.pp-chart`: tiled chart images scaled to fit `PAGE`.
  4. `.pp-actual`: optional 1:1 color guide (`1 / f.spi` in/stitch), tiled for taping, dashed hoop ring when single-page.

### 7.3 3D Hoop Viewer (`src/three/hoop3d.js` → `CS.Hoop3D`)

- **Scene & renderer**: Global `THREE` (r158); world units are **inches**. `WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })` (required for `screenshot()`), DPR ≤ 2, `SRGBColorSpace`, `ACESFilmicToneMapping` (exposure `1.05`), `PCFSoftShadowMap` (2048² key light + hemisphere/rim/fill + `ShadowMaterial` backdrop wall auto-hidden when camera goes behind hoop).
- **Geometry (`_buildHoop(hoopIn)`)**: Inner & outer 160-segment `LatheGeometry` rings with procedural 1024×64 wood `CanvasTexture`, wooden clamp tabs + brass screw/head/nut (`metalness: 0.9`), `TubeGeometry` hanging ribbon (`ribbonColor || 0xB33B4B`), and a `140×140` subdivided `PlaneGeometry` (`F = hoopIn + 3.2"`) radially displaced (taut over inner ring, tucked between rings, ruffled/drooping in back) shared by `frontMat` (`FrontSide` + `bumpMap`) and `backMat` (`BackSide`).
- **Procedural textures (`updateTexture()`)**: `2048²` canvases (auto-upgraded to `4096²` if `2048 / stitchesAcross < 14` and `maxTextureSize >= 4096`), reused in-place with max anisotropy:
  - **Front**: `CS.drawWeave` + `CS.renderPattern` (`realistic` if `px >= 5` else `color`).
  - **Bump**: `#3a3a3a` + weave + `p.clone()` with all palette entries forced to `{ dmc: 'B5200', blend: null }`.
  - **Back** (auto-mirrored via `BackSide`): `'color'` render + deterministic (`seed = 7`) semi-transparent travelling threads (12% prob, max 400/color) + 25% `fabricHex` mute wash.
- **Custom `Orbit` controls** (no Three.js `OrbitControls`): left-drag rotate (0.92 velocity inertia), right/Shift-drag pan, wheel + 2-finger pinch zoom (`setPointerCapture`).
- **Public methods**: `setPattern(p)`, `updateTexture()`, `attach(host)`, `resize()`, `resetView()`, `setAutoRotate(on)`, `showBack()`, `screenshot()`.
- **Singleton lifecycle & caveats**:
  - `app.js` creates one `hoop3d` instance lazily via `getHoop()` and reparents it between Designer (`#hoop-host`) and the Library detail modal (`#detail-hoop`) using `attach(host)` (re-attached in `openDetail`'s `onClose`).
  - `app.js`'s `update3D()` skips while `#modal-bg` is open or outside Designer tab, throttling updates to `900ms` during `editor.drag` and `350ms` otherwise.
  - On-demand `requestAnimationFrame` loop skips rendering when `!this.host.offsetParent` and only renders when `dirty` or controls are moving.
  - **No `dispose()` method** and **no internal WebGL fallback** (callers must wrap `new CS.Hoop3D(...)` in `try/catch`, as `app.js` does).

---

## 8. Common Extension Recipes & Modification Checklists

### 8.1 Adding a Hand-Drawn Pixel Design
1. Pick an existing file in `src/library/designs/` (matching season/collection) or create a new non-`_` `.js` file (auto-discovered by `build.mjs`).
2. Add a `CS.registerDesign({ id, title, season, tags, legend, grid, backstitch?, knots?, note? })` call:
   - `id`: unique `/^[a-z0-9-]+$/`.
   - `season`: valid `CS.SEASONS` id; include matching tags from `CS.HOLIDAYS` (for `season: 'holiday'`) or `CS.COLLECTIONS` (`mini-hoop`, `music`/`violin`, `tulip`/`rose`, `jewelry`/`wearable`).
   - `grid`: rectangular `10..120` × `10..120`, `.` for empty; **every** `legend` key must be used in `grid`; all DMC IDs must be strings present in `CS.DMC.byId`.
   - `knots`: optional 4th element must be `'french'` or `'bead'` (not `'colonial'`).
3. Validate & visually check: `node tools/validate-designs.mjs src/library/designs/<file>.js --png /tmp/check`.
4. Rebuild and sync: `node build.mjs && cp CrossStitchStudio.html index.html`.

### 8.2 Adding a Procedural Generator
1. Add `CS.registerGenerator({ id, title, season, tags, textOption?, random?, generate(D, opts) })` in `src/library/generators.js`.
2. Size the returned `CS.Pattern` to fit inside usable diameter `D` (use `odd(D)` for circular motifs or `inscribed(D)` for square samplers), honor `opts.fabricId`/`fabricColor`/`hoop`/`text`/`seed`, and call `p.compactPalette()` before returning.
3. Verify thumbnails render cleanly at `D = 64` (the fixed diameter used by `designThumb()` in `src/app.js`) as well as small (`3"`) and large (`14"`) hoops.
4. Rebuild and sync: `node build.mjs && cp CrossStitchStudio.html index.html`.

### 8.3 Adding a New JS Module
1. Wrap the module in `window.CS = window.CS || {}; (function () { ... })();` (no ES `import`/`export`).
2. Avoid external URLs or forbidden network identifiers (even in comments — see §2.3).
3. Insert the file path into `order` in `build.mjs` **after** its `CS.*` dependencies and **before** `src/app.js` (and before any consumer).
4. Rebuild and sync: `node build.mjs && cp CrossStitchStudio.html index.html`.

### 8.4 Adding a New `Pattern` Field or Stitch Layer (Complete Touchpoint Checklist)
Adding a field or stitch layer to `CS.Pattern` touches **all 5 layers**. Check every item:
- [ ] **`src/core/pattern.js`**: `constructor`, `isEmpty`, `clone`, `resize`, `bounds`, `transform`, `replaceColor`, `compactPalette`, `stats`, `stitchCount` (if applicable), `toJSON`, `Pattern.fromJSON`, and `CS.patternFromDesign` (if designs can specify it).
- [ ] **`src/editor/editor.js`**:
  - `_restore(p)` explicit `Object.assign` property allowlist (otherwise undo/redo silently drops the field!).
  - `_eraseAt(x, y)` (if erasable by cell).
  - Selection pipeline: `copySelection`, `_clearSelection`, `stampClip`, `flipClip`.
  - `symOps()` / painting / overlay preview if interactive.
- [ ] **`src/app.js`**:
  - `renumberAfterDelete(p, ci)` (for any 1-based palette index references).
  - `#te-del` thread deletion filter & `#d-canvas-menu` `clear` action.
  - `stitchReach(p)` (for hoop fit detection).
  - `makeLibPattern(d, st)` (when copying into ring/words padded canvas).
  - `startNewDesign()` `hasWork` check & `openDetail()` `used` filter if it is a stitch layer.
- [ ] **`src/core/render.js`**: Render across all 4 modes (`color`, `symbol`, `colorsymbol`, `realistic`) + `highlight` dimming.
- [ ] **`src/three/hoop3d.js`**: Verify front, bump (`mono` clone), and back texture rendering handle the new layer cleanly.

### 8.5 Modifying UI, Modals & Styles Safely
- Follow existing ID prefixes (`lib-*`, `d-*`, `dt-*`, `ph-*`, `m-*`, etc.) and state classes (`.active`, `.on`, `.open`, `.show`).
- If adding a new chart-mode dropdown, give it class `chart-mode` and wire `onchange` to `setChartMode(e.target.value)`.
- If toggling `.hidden` on any `display: flex` or `display: grid` container, add an explicit `[hidden] { display: none; }` rule in `src/styles.css`.
- Remember modals do **not** stack (`openModal` closes any open modal and invokes its `onClose` callback). If a modal hosts `hoop3d`, always restore `hoop3d.attach($('#hoop-host'))` in `onClose`.
- Keep HTML defaults (`value`/`checked`) in `#ph-opts` (`src/index.html`) accurate, because `resetPhoto()` resets inputs from `el.defaultValue` / `el.defaultChecked`.
- Keep print-only markup inside `#print-root`; `@media print` hides `#app`, `.modal-bg`, and `.toast`.

---

## 9. Verified Gotchas & Pre-Commit Verification

### 9.1 Verified Pitfalls & Code-vs-Comment Mismatches

1. **Manual `index.html` sync**: `node build.mjs` only writes `CrossStitchStudio.html`. Always follow with `cp CrossStitchStudio.html index.html`.
2. **`_example.js` build vs validator split**: `build.mjs` skips `_`-prefixed files in `src/library/designs/`, while bare `node tools/validate-designs.mjs` includes them. Keep `_example.js`'s `id` (`example-heart`) unique.
3. **Offline audit scans comments**: Writing `XMLHttpRequest`, `new WebSocket(`, `new EventSource(`, `fetch("https:...`, or `url(https://...` even in comments inside `src/` fails `node build.mjs`.
4. **String DMC IDs**: `CS.DMC.byId` uses exact string keys (`'01'`, `'B5200'`, `'White'`, `'Ecru'`). Numeric `1` will not match `'01'`.
5. **Comment-vs-code mismatch in `src/core/color.js`**: Comment above `nearestDMC` says `optional exclude set`, but implementation treats `allowed` as an **allowlist** (`allowed.has(x.t.id)`) and searches `'cotton'` threads only.
6. **Comment-vs-code mismatch in `src/library/registry.js`**: Header comment says `generate(w, h, opts)`, but actual generator signature is `generate(D, opts)` (usable hoop diameter in stitches).
7. **Comment-vs-code mismatch in `src/import/photo.js`**: Comment above `Photo.convert` mentions `opts.palette`, but code reads `opts.allowed || null` (`opts.palette` is ignored).
8. **`'colonial'` knot mismatch**: `pattern.js` comments list `'colonial'` as a knot type, but `tools/validate-designs.mjs` rejects any knot type other than `'french'` or `'bead'` in library designs.
9. **Screen `'symbol'` vs Print `'bw'`**: The 2D renderer and `prefs.chartMode` use `'symbol'`, while `CS.Print` expects `'bw'` (mapped in `app.js`'s `openPrintDialog`).
10. **Hidden-tab zero-size canvas trap**: Inactive views are `display: none`. `loadIntoDesigner` sets `pendingFit = true` so `editor.fit()` runs when Designer activates, and `#d-layout` switches defer `editor.resize()` / `hp.resize()` via `setTimeout(..., 0)`.
11. **`editor._restore()` allowlist**: Undo/redo restores only an explicit subset of `Pattern` properties (`width`, `height`, `palette`, `full`, `parts`, `lines`, `knots`, `fabricId`, `fabricColor`, `hoop`, `title`); `source` and any unadded fields do not undo/redo.
12. **`Hoop3D` material leak & singleton lifecycle**: `_buildHoop()` disposes child geometries on hoop-size changes, but **not** their materials (`woodMat`, `brass`, ribbon, `frontMat`/`backMat`). `Hoop3D` has no `dispose()` and no internal WebGL fallback.
13. **44-glyph silent space fallback & `|` splitting**: `CS.textCells` silently renders unsupported characters as spaces. Only `gen-words` and `stampLines`-based generators split on `|`; wreaths, monogram, and heart medallion treat `|` as an unknown glyph (space).
14. **Selection drag overwrites clipboard**: Moving a selection calls `copySelection(true)` then `stampClip()`, overwriting `editor.clip` (whereas `flipSelection` saves and restores `this.clip`).
15. **External `Editor` state wired in `app.js`**: `editor.spaceDown` and `editor.showHoop = true` are set/updated from `src/app.js`, not inside `src/editor/editor.js`.
16. **Right-click precedence in `Editor`**: Right-click ends an active backstitch `chain` first and returns early; it acts as eyedropper only when no chain is active.
17. **Renderer subtleties (`src/core/render.js`)**: `blendHex` twisted-strand highlights are passed to `leg()` only for full crosses (`crossSprite`), not fractional stitches or lines; `'colorsymbol'` computes symbol black/white contrast from `colorOf(ci, 0, 0)` even for variegated threads.
18. **Direct `p.full` writes & `fromJSON` strand default**: `Photo.convert` writes directly to `p.full[i]` (skipping `setFull`), safe only on a fresh `Pattern`. `Pattern.fromJSON` defaults missing `strands` to `2` rather than `CS.getFabric(fabricId).strands`.

### 9.2 Pre-Commit Verification Checklist

When modifying code in `src/` or `vendor/`:
```bash
# 1. Validate all designs (including _example.js)
node tools/validate-designs.mjs

# 2. Rebuild CrossStitchStudio.html (validates bundled designs + runs offline audit)
node build.mjs

# 3. Sync GitHub Pages copy and verify byte equality
cp CrossStitchStudio.html index.html
cmp -s CrossStitchStudio.html index.html && echo "HTML outputs in sync"

# 4. Inspect git status/diff before committing
git status -s
```
If modifying only documentation (e.g., `README.md`, `AGENTS.md`), do **not** touch `CrossStitchStudio.html` or `index.html`.
