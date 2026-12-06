// Builds dist/mainline.html: the whole game in one file (CSS, fonts and every script inlined).
// First it stamps index.html's stylesheet and script links with a hash of each file (app.css?v=1a2b3c4d), so a browser
// that cached an old file fetches the new one, and a new script never runs with an old stylesheet.
// Usage: node tools/build-single.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const stamp = p => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, p))).digest('hex').slice(0, 8);
const page = read('index.html');
let html = page.replace(/(<link rel="stylesheet" href="|<script src=")((?:css|js)\/[^"?]+)(?:\?v=[^"]*)?"/g, (m, a, p) => `${a}${p}?v=${stamp(p)}"`);
if (html !== page) { fs.writeFileSync(path.join(root, 'index.html'), html); console.log('index.html: links stamped with new file hashes'); }

/* inline the stylesheets, with the fonts they name (url('../assets/fonts/…')) as data URLs */
let fonts = 0;
const inlineFonts = css => css.replace(/url\('\.\.\/(assets\/fonts\/[\w.-]+\.woff2)'\)/g, (m, p) => { fonts++; return `url('data:font/woff2;base64,${fs.readFileSync(path.join(root, p)).toString('base64')}')`; });
html = html.replace(/<link rel="stylesheet" href="(css\/[^"?]+)(?:\?[^"]*)?">/g, (m, href) => `<style>\n${inlineFonts(read(href))}\n</style>`);

/* pictures a script names ('assets/…') go inside the file too, as data URLs, so the single file still has them */
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' };
let pics = 0;
const inlinePics = code => code.replace(/(['"])(assets\/[\w/.-]+\.(webp|png|jpe?g|svg))\1/g, (m, q, p, ext) => {
  const f = path.join(root, p);
  if (!fs.existsSync(f)) { console.warn(`  missing picture: ${p} (left as a path)`); return m; }
  pics++;
  return `${q}data:${MIME[ext]};base64,${fs.readFileSync(f).toString('base64')}${q}`;
});

/* inline every local script, in the same order; keep "</script" from closing the tag early */
let count = 0;
html = html.replace(/<script src="(js\/[^"?]+)(?:\?[^"]*)?"><\/script>/g, (m, src) => {
  count++;
  const code = inlinePics(read(src)).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  return `<script>/* ${src} */\n${code}\n</script>`;
});

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'mainline.html');
fs.writeFileSync(out, html);
console.log(`dist/mainline.html: ${count} scripts, ${pics} pictures and ${fonts} fonts inlined, ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
