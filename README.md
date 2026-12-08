# Cross Stitch Studio

A free cross stitch pattern designer that runs entirely in your browser. Pick a pattern from a library of 229 designs, draw your own with every DMC thread colour, turn a photo into a chart, see it stitched in a 3D hoop, and print a clear pattern with symbols and skein counts. Nothing is uploaded, and it works offline from a single file.

**[Use it online](https://maxnostar.github.io/cross-stitch-studio/)** · **[Download for offline use](https://github.com/MaxNoStar/cross-stitch-studio/releases)** · **[Read the wiki](https://github.com/MaxNoStar/cross-stitch-studio/wiki)**

![The Designer showing a cardinal pattern as a chart next to a 3D hoop preview](docs/screenshots/designer.png)

## Contents

- [What it does](#what-it-does)
- [Features](#features)
  - [Pattern Library](#pattern-library)
  - [Designer](#designer)
  - [Stitches, lines and knots](#stitches-lines-and-knots)
  - [Mirror drawing](#mirror-drawing)
  - [Chart styles](#chart-styles)
  - [3D hoop preview](#3d-hoop-preview)
  - [Photo to Pattern](#photo-to-pattern)
  - [Printing](#printing)
  - [My Designs and backups](#my-designs-and-backups)
  - [Exporting](#exporting)
- [Examples](#examples)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Fabrics and hoops](#fabrics-and-hoops)
- [Privacy](#privacy)
- [Running offline and building from source](#running-offline-and-building-from-source)
- [Adding a design to the library](#adding-a-design-to-the-library)
- [Project layout](#project-layout)
- [Credits and license](#credits-and-license)

## What it does

| | |
|---|---|
| **229 library patterns** | Spring, summer, autumn, winter, 12 holiday groups and every-day designs, plus Music & Violin, Tulips & Roses and Jewelry collections. 33 of them redraw themselves to fill whatever hoop you choose. |
| **543 DMC threads** | Stranded cotton, Light Effects (metallic) and Color Variations (variegated), searchable by number or name. |
| **Full stitch set** | Full, half, three-quarter, quarter and petite stitches; backstitch, long straight stitches, lazy daisy petals, French knots and beads. |
| **Real-size planning** | 13 fabrics (Aida, Hardanger, evenweave and linen), 16 fabric colours and hoops from 3" to 14". It tells you whether a design fits and how big it will be when stitched. |
| **3D hoop preview** | See the design on fabric in a wooden hoop, turn it around, and look at the back. |
| **Photo to Pattern** | Turn any picture into a DMC chart with control over size, colours, brightness, contrast and dithering. |
| **Printable patterns** | Cover page, thread key with skein estimates, numbered chart pages with centre arrows, and an actual-size colour guide. Save as PDF from the print window. |
| **Private and offline** | One HTML file, no accounts, no tracking, no network requests. |

## Features

Each section links to a wiki page with the full details.

### Pattern Library

Browse the library by season, holiday or collection, or search by name ("pumpkin", "bird", "Christmas"). Tell it your hoop and fabric and it shows which patterns fit: a 6" hoop on 14-count Aida holds a design up to about 70 stitches corner to corner, leaving a ½" margin.

![The Pattern Library grid with season filters and hoop settings](docs/screenshots/library.png)

Filters combine. Here the library shows Christmas designs that fit an 8" hoop:

![Library filtered to Holidays, Christmas, with "Only show patterns that fit this hoop" ticked](docs/screenshots/library-filters.png)

Click a pattern to see it in the hoop on your chosen fabric, check the finished size, stitch count and number of threads, then print it or open it in the Designer.

![Pattern detail for "Cardinal on a Snowy Branch" shown in a 3D hoop with size and thread information](docs/screenshots/pattern-detail.png)

You can make a pattern bigger (2×, 3× and so on, while it still fits), add a stitched ring around it, or add words underneath. Scalable patterns such as mandalas, wreaths, samplers and monograms fill whichever hoop you pick and take their own text:

| Floral Monogram with an initial | Holly wreath with words in the centre |
|---|---|
| ![Floral Monogram pattern with the letter E](docs/screenshots/pattern-detail-options.png) | ![Christmas Holly Wreath with NOEL in the centre](docs/screenshots/pattern-detail-words.png) |

Wiki: [Pattern Library](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Pattern-Library)

### Designer

The Designer is where you draw. The chart sits on the left with rulers, a grid with a bold line every 10 stitches and red centre lines. The 3D hoop updates on the right as you work. Use the layout buttons to show the chart, the 3D view, or both.

![The Designer toolbar with drawing tools, stitch types and mirror options](docs/screenshots/designer-toolbar.png)

Tools:

- Stitch, Eraser, Fill area, Pick colour.
- Line, Rectangle, Filled rectangle, Circle/oval, Filled circle/oval.
- Words, for lettering in two fonts and three sizes.
- Select, move, copy, cut and flip part of a design.
- The line tools: Backstitch, Long straight stitch, Lazy daisy petal, French knot and Bead.
- Move the view.

Undo keeps your last 100 steps, and the design saves itself in the browser as you work.

With the **Select** tool (`M`), drag a box around part of the design. Drag inside the box to move it. The **Selection** panel appears in the sidebar with Copy, Cut, Paste, Clear and Flip buttons. `F` flips the selection left/right and `Shift+F` flips it top/bottom. Half stitches, backstitch and knots flip with it.

![The cardinal's body selected with a dashed box, and the Selection panel with Copy, Cut, Paste, Clear and Flip buttons in the sidebar](docs/screenshots/designer-selection.png)

The **Threads in this design** panel lists each thread with its symbol, stitch count and skein estimate. From there you can:

- Set strands for cross stitch and backstitch.
- Blend two threads in one needle.
- Change a thread to another colour, or merge it into another thread.
- Highlight one colour so it is easy to find on the chart.
- Remove a thread, or remove every unused thread.

| Threads panel | Adding a DMC thread |
|---|---|
| ![Thread list with strands, blend, colour and highlight options](docs/screenshots/designer-threads.png) | ![The DMC thread picker searched for "blue"](docs/screenshots/thread-picker.png) |

The **Canvas** menu has:

- New design.
- Resize canvas (5–500 stitches each way).
- Crop to stitches.
- Flip left/right and flip top/bottom.
- Rotate right and rotate left.
- Clear all stitches.

**Export** saves a chart picture, a 3D hoop picture or a design file.

| Canvas menu | Export menu | New design |
|---|---|---|
| ![Canvas menu](docs/screenshots/canvas-menu.png) | ![Export menu](docs/screenshots/export-menu.png) | ![New design dialog](docs/screenshots/new-design-dialog.png) |

Wiki: [Designer overview](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Designer-Overview), [Drawing tools](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Drawing-Tools), [Threads and DMC colours](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Threads-and-DMC-Colours), [Text and lettering](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Text-and-Lettering), [Selection, copy and paste](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Selection-Copy-Paste)

### Stitches, lines and knots

| Stitch | How to place it |
|---|---|
| Full cross stitch | Click or drag over squares |
| Half stitch `/` and `\` | Click a square |
| Three-quarter stitch | Click in the corner you want |
| Quarter stitch | Click in the corner you want |
| Petite stitch | A tiny cross in the corner you click |
| Backstitch | Click from point to point; double-click, right-click or press Esc to finish |
| Long straight stitch | Drag from one point to another |
| Lazy daisy petal | Drag from the base of the petal to its tip |
| French knot / Bead | Click a grid point; click it again to remove it |

Lines and knots snap to the corners and centres of squares. The corner you are about to stitch is highlighted under the cursor.

Wiki: [Stitch types](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Stitch-Types)

### Mirror drawing

Turn on a mirror and everything you draw is copied across the design. The choices are left/right, top/bottom, four ways, or snowflake, which mirrors eight ways. Half stitches flip direction correctly. It is the quickest way to draw mandalas, borders and snowflakes.

![A snowflake drawn with eight-way mirroring; blue dashed lines show the mirror axes](docs/screenshots/mirror-snowflake.png)

Wiki: [Mirror and symmetry](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Mirror-and-Symmetry)

### Chart styles

Switch the chart between four styles at any time. Your choice is remembered across the Designer, the library and the photo preview.

| Color + symbols | Symbols only (black & white) |
|---|---|
| ![Colour chart with symbols](docs/screenshots/mode-colorsymbol.png) | ![Black and white symbol chart](docs/screenshots/mode-symbol.png) |
| **Color blocks** | **Realistic stitches** |
| ![Plain colour blocks](docs/screenshots/mode-color.png) | ![Realistic stitches on fabric](docs/screenshots/mode-realistic.png) |

### 3D hoop preview

The 3D view shows the design on your fabric in a wooden hoop. It has a brass screw, a ribbon loop, and loose fabric gathered behind.

- Drag to turn it, scroll to zoom, and right-drag to move it.
- **Back** shows the reverse of the work, including the threads carried between areas.
- **Spin** turns it slowly.

| Front | Back of the work |
|---|---|
| ![The design in a 3D hoop](docs/screenshots/hoop-3d.png) | ![The back of the work, mirrored, with travelling threads](docs/screenshots/hoop-back.png) |

The 3D view needs WebGL. If your browser has it turned off, everything else still works.

Wiki: [3D hoop preview](https://github.com/MaxNoStar/cross-stitch-studio/wiki/3D-Hoop-Preview)

### Photo to Pattern

Choose or drop a picture and it becomes a cross stitch chart using real DMC colours. You can adjust:

- The width in stitches (20–250), or tick **Fit the hoop automatically**.
- The number of colours (2–80).
- Brightness, contrast and colour boost.
- Blending (dithering), for smooth gradients.
- **Remove lone stitches**, which gets rid of single stitches that are tedious to work.
- **Leave the background unstitched**, which leaves plain backgrounds empty.

The picture never leaves your computer.

![Photo to Pattern converting a picture of a flower at sunset into a 20-colour, 55×43 stitch chart](docs/screenshots/photo-to-pattern.png)

Wiki: [Photo to Pattern](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Photo-to-Pattern)

### Printing

**Print pattern** builds a complete pattern. Choose a chart style (colour with symbols, black & white symbols to save ink, or colour only) and which pages to include:

- **Cover page**: a picture, the design and finished size, the fabric, how much fabric to cut, the hoop, and the strands to use.
- **Thread key**: symbol, DMC number, colour name, strands, stitch count and skeins for each thread.
- **Chart pages**: up to 50 × 65 stitches per page, or 40 × 52 with **Larger squares**. Each page has numbered rulers on every side, red arrows marking the centre, a faded overlap from the neighbouring pages, and a small page map.
- **Actual-size colour guide**: printed at the real stitched size, so you can hold it up to your fabric.

To keep a PDF, choose **Save as PDF** as the printer.

| Print dialog | Printed pages |
|---|---|
| ![Print dialog with chart style and page options](docs/screenshots/print-dialog.png) | ![Cover page, thread key and a chart page](docs/screenshots/print-pages.png) |

Wiki: [Printing patterns](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Printing-Patterns)

### My Designs and backups

**Save** keeps a design in My Designs. Each saved design can be opened, copied, downloaded as a file or deleted.

Designs are stored only in the browser you are using. Use **Back up all designs** now and then to download everything as one file, and **Restore a backup…** to bring it back on any computer. **Open a design file…** opens a single design someone shared with you.

![My Designs with three saved designs and the backup buttons](docs/screenshots/my-designs.png)

Wiki: [My Designs and backups](https://github.com/MaxNoStar/cross-stitch-studio/wiki/My-Designs-and-Backups)

### Exporting

From the Designer's **Export** menu:

| Export | File | Use it for |
|---|---|---|
| Chart picture (PNG) | `{title} chart.png` | Sharing the chart, or viewing it on a tablet while you stitch |
| 3D hoop picture (PNG) | `{title} in hoop.png` | Showing off the finished look |
| Design file (.json) | `{title}.json` | Sending an editable design to someone else, or keeping a copy |

Wiki: [Exporting and sharing](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Exporting-and-Sharing)

## Examples

### 1. Stitch a library pattern in a 6" hoop on 14-count Aida

1. Open **Pattern Library**. Under **My hoop & fabric**, choose `6" hoop` and `Aida 14`, then tick **Only show patterns that fit this hoop**.
2. Click **Winter** and pick **Cardinal on a Snowy Branch**.
3. The detail window shows it in the hoop. It is 46 × 34 stitches, about 3.3" × 2.4" finished, which fits a 6" hoop with room to spare. To fill more of the hoop, tick **Add a stitched ring around it**. For **Size → 2× bigger**, switch to a larger hoop: that option only appears when the bigger version fits.
4. Type a name or year in **Add words underneath** if you like.
5. Click **Print pattern…** and keep **Color with symbols**, the cover page, thread key and chart pages. In the print window, choose your printer or **Save as PDF**.
6. Buy the skeins listed in the thread key, cut your fabric to the "Cut fabric to" size on the cover page, and start from the centre, which the red arrows mark.

### 2. Turn a photo into a pattern

1. Open **Photo to Pattern** and click **Choose a photo**, or drop one on the page.
2. Pick your hoop and fabric, and leave **Fit the hoop automatically** ticked. The chart is sized to the largest rectangle that fits.
3. Start with about **16–24 colours**. More colours look more like the photo but take longer to stitch.
4. If the result looks flat, raise **Contrast** and **Color boost**. For skies and skin tones, add a little **Blending**. Keep **Remove lone stitches** on.
5. For a portrait or a pet on a plain background, tick **Leave the background unstitched**.
6. Click **Open in Designer** to tidy up stray stitches, add a backstitch outline, then **Save** and **Print pattern**.

### 3. Make a monogram or a name sampler

The quick way:

1. In the Library, search for "monogram".
2. Open **Floral Monogram**, type up to three initials, and pick your hoop. The pattern redraws to fill it.

The hands-on way:

1. In the Designer, choose **Canvas → New design…**, pick your hoop and fabric, and choose **Fill the hoop**.
2. Choose the **Words** tool (`T`), type your text, and pick **Large (7 tall)** or **Small (5 tall)** letters at size 1, 2 or 3. Click the chart to place them.
3. Add a border with the **Rectangle** tool, or turn on **Mirror four ways** and draw a corner motif once to get it in all four corners.
4. Outline letters with **Backstitch** (`B`) and dot the i's with **French knots** (`K`).

More walkthroughs are in the wiki's [Getting started](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Getting-Started) page.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `P` | Stitch |
| `E` (or hold `Alt`) | Eraser |
| `G` | Fill area (`Shift`+click replaces that colour everywhere) |
| `I` (or right-click) | Pick colour from chart |
| `L` / `R` / `O` | Line / Rectangle / Circle or oval |
| `T` | Words |
| `M` | Select, move, copy |
| `B` | Backstitch |
| `K` | French knot |
| `H` (or hold `Space`) | Move the view |
| `Ctrl`+`Z` | Undo |
| `Ctrl`+`Y` or `Ctrl`+`Shift`+`Z` | Redo |
| `Ctrl`+`C` / `Ctrl`+`X` / `Ctrl`+`V` | Copy / cut / paste the selection |
| `Delete` or `Backspace` | Clear the selection |
| `F` / `Shift`+`F` | Flip the selection, or a paste, left/right / top/bottom |
| `Esc` | Finish a backstitch line, or cancel a paste or selection |
| `+` / `-` | Zoom in / out |
| `Ctrl`+scroll | Zoom at the cursor |

On a Mac, use `Cmd` instead of `Ctrl`. The full list is on the wiki's [Keyboard shortcuts](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Keyboard-Shortcuts) page.

## Fabrics and hoops

| Fabric | Stitches per inch | Default strands |
|---|---|---|
| Aida 11 | 11 | 3 |
| Aida 14 / 16 / 18 | 14 / 16 / 18 | 2 |
| Aida 20 | 20 | 1 |
| Hardanger 22 | 22 | 1 |
| Evenweave 25 / 28 / 32 (over 2) | 12.5 / 14 / 16 | 2 |
| Linen 28 / 32 (over 2) | 14 / 16 | 2 |
| Linen 36 / 40 (over 2) | 18 / 20 | 1 |

Hoops come in 3, 4, 5, 6, 7, 8, 9, 10, 12 and 14 inches. There are 16 fabric colours, from white and antique white to navy and black.

A design fits a hoop when its corner-to-corner size fits inside the hoop, leaving ½" all round. For example:

| Hoop | Aida 14 | Aida 18 |
|---|---|---|
| 4" | 42 stitches | 54 stitches |
| 6" | 70 stitches | 90 stitches |
| 8" | 98 stitches | 126 stitches |
| 10" | 126 stitches | 162 stitches |

Wiki: [Fabrics, hoops and sizing](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Fabrics-Hoops-and-Sizing)

## Privacy

Everything happens in your browser:

- Nothing is uploaded, including photos you turn into patterns.
- There are no accounts, cookies, analytics or ads.
- The app makes no network requests, and the build checks that it never does.

Designs are saved in your browser's local storage. Clearing browsing data deletes them, and Safari may clear them if you don't visit for a while, so back them up. See [Privacy](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Privacy).

## Running offline and building from source

**Offline:** download `CrossStitchStudio.html` from [Releases](https://github.com/MaxNoStar/cross-stitch-studio/releases) and double-click it. It is one file of about 1.7 MB with everything inside.

**From source:** you need [Node.js](https://nodejs.org) 18 or later. There are no dependencies to install.

```bash
node build.mjs                  # validate library designs, then build CrossStitchStudio.html
node build.mjs --skip-validate  # build without the design check
cp CrossStitchStudio.html index.html   # update the GitHub Pages copy
```

The build:

1. Checks every library design.
2. Inlines the HTML, CSS, JavaScript and Three.js into `CrossStitchStudio.html`.
3. Fails if the app code would load anything from the network.

Wiki: [Building from source](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Building-from-Source)

## Adding a design to the library

Library designs are plain JavaScript files in `src/library/designs/`. Each design is a grid of characters with a legend that maps each character to a DMC number:

```js
CS.registerDesign({
  id: 'example-heart',              // unique, lowercase letters, numbers and dashes
  title: 'Little Heart',
  season: 'holiday',                // spring, summer, autumn, winter, holiday or everyday
  tags: ['valentine', 'love', 'small'],
  legend: { R: '321', D: '498', P: '3326' },
  grid: `
    ..RRR...RRR..
    .RPPRR.RRRRR.
    RPPRRRRRRRRRD
    RPRRRRRRRRRRD
    RRRRRRRRRRRRD
    .RRRRRRRRRRD.
    ..RRRRRRRRD..
    ...RRRRRRD...
    ....RRRRD....
    .....RRD.....
    ......D......
  `,
  backstitch: [[0, 0, 2, 0, '310']],   // [x1, y1, x2, y2, dmc] on grid corners
  knots: [[6.5, 5.5, '310']]           // [x, y, dmc] French knots; add 'bead' for a bead
});
```

`.` is an empty square. Tags such as `valentine`, `halloween` or `christmas` put a design in a holiday group. `music`, `tulip`/`rose` and `jewelry` put it in a collection. Check your work with:

```bash
node tools/validate-designs.mjs src/library/designs/my-file.js --png previews/
```

Wiki: [Adding library designs](https://github.com/MaxNoStar/cross-stitch-studio/wiki/Adding-Library-Designs)

## Project layout

```
build.mjs                 build script (validate, inline, offline check)
CrossStitchStudio.html    built single-file app
index.html                copy of the build for GitHub Pages
src/
  index.html, styles.css, app.js     app shell and UI
  core/       pattern model, chart rendering, colour maths, chart symbols
  data/       DMC threads, fabrics and hoops
  editor/     drawing tools, selection, mirror, undo
  import/     photo to pattern
  print/      printable pattern pages
  three/      3D hoop preview
  library/    pattern registry, scalable pattern generators, fonts, designs/
tools/validate-designs.mjs   library design checker
vendor/three.min.js          Three.js r158
docs/screenshots/            images used in this README and the wiki
```

## Credits and license

- Released under the [MIT License](LICENSE).
- Includes [Three.js](https://threejs.org) (MIT).
- DMC is a trademark of DMC. This project is not affiliated with or endorsed by DMC. Thread colours on screen are close, but always check real floss in good light.
