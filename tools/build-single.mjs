// Builds dist/mainline.html: the whole game in one file (CSS and every script inlined).
// Usage: node tools/build-single.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
let html = read('index.html');

/* inline the stylesheet */
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (m, href) => `<style>\n${read(href)}\n</style>`);

/* inline every local script, in the same order; keep "</script" from closing the tag early */
let count = 0;
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (m, src) => {
  count++;
  const code = read(src).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  return `<script>/* ${src} */\n${code}\n</script>`;
});

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'mainline.html');
fs.writeFileSync(out, html);
console.log(`dist/mainline.html: ${count} scripts inlined, ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
