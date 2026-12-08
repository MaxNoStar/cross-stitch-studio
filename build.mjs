// Builds CrossStitchStudio.html: one self-contained file with CSS, Three.js and all app code inlined.
// Usage: node build.mjs [--skip-validate]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const r = p => path.join(root, p);
const read = p => fs.readFileSync(r(p), 'utf8');

const designFiles = fs.readdirSync(r('src/library/designs')).filter(f => f.endsWith('.js') && !f.startsWith('_')).sort().map(f => 'src/library/designs/' + f);

if (!process.argv.includes('--skip-validate')) {
  try { execFileSync(process.execPath, [r('tools/validate-designs.mjs'), ...designFiles.map(r)], { stdio: 'inherit' }); }
  catch (e) { console.error('\nBuild stopped: fix the design problems above.'); process.exit(1); }
}

const order = [
  'src/data/dmc.js', 'src/data/fabrics.js',
  'src/core/color.js', 'src/core/pattern.js', 'src/core/symbols.js', 'src/core/render.js',
  'src/library/registry.js', 'src/library/font.js', 'src/library/generators.js',
  ...designFiles,
  'src/editor/editor.js', 'src/three/hoop3d.js', 'src/import/photo.js', 'src/print/print.js',
  'src/app.js'
];

// Three.js: silence its "build/three.min.js is deprecated" console warning (first line), keep the rest untouched.
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const three = safe(read('vendor/three.min.js').replace(/^console\.warn\([^\n]*\),\n/, 'void 0,\n'));
const js = [
  '/* three.js r158, MIT License */\n' + three,
  ...order.map(f => `/* ---- ${f} ---- */\n` + safe(read(f)))
].join('\n;\n');

let html = read('src/index.html');
if (!html.includes('<!--INJECT:css-->') || !html.includes('<!--INJECT:js-->')) throw new Error('index.html is missing INJECT markers');
html = html.replace('<!--INJECT:css-->', () => read('src/styles.css'));
html = html.replace('<!--INJECT:js-->', () => js);

// Offline guarantee: no external resources may be referenced (links in comments/strings are fine).
const bad = [];
const resourceRes = [
  /<(?:script|img|link|iframe|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["']?(?:https?:)?\/\//gi,
  /url\(\s*["']?(?:https?:)?\/\//gi,
  /@import\s+["']?(?:url\()?["']?https?:/gi,
  /\b(?:fetch|importScripts)\s*\(\s*["'`]https?:/gi,
  /new\s+(?:WebSocket|EventSource)\s*\(/gi,
  /XMLHttpRequest/g
];
const appPart = html.replace(three, '');
for (const re of resourceRes) { let m; while ((m = re.exec(appPart))) bad.push(m[0].slice(0, 80)); }
if (bad.length) { console.error('Build stopped: external resource references found:\n  ' + bad.join('\n  ')); process.exit(1); }

const out = r('CrossStitchStudio.html');
fs.writeFileSync(out, html);
const kb = fs.statSync(out).size / 1024;
console.log(`Built ${path.relative(process.cwd(), out)}  (${kb > 1024 ? (kb / 1024).toFixed(2) + ' MB' : kb.toFixed(0) + ' KB'}, ${order.length} source files + three.js)`);
