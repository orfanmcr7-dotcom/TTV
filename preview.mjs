// Packs dist/ into one self-contained HTML file.
import { readFileSync as r, writeFileSync, readdirSync } from 'node:fs';
const b64 = (f, t) => `data:${t};base64,${r(f).toString('base64')}`, A = readdirSync('dist/assets'), f = (x) => 'dist/assets/' + A.find((n) => n.endsWith(x));
const photos = Object.fromEntries(readdirSync('dist/photos').map((n) => [n.replace('.webp', ''), b64('dist/photos/' + n, 'image/webp')]));
const css = r(f('.css'), 'utf8').replace(/url\([^)]*\.woff2\)/g, () => `url(${b64(f('.woff2'), 'font/woff2')})`);
const js = r(f('.js'), 'utf8').replaceAll('</script', '<\\/script').replace(/\.\/photos\/\$\{([^}]+)\}\.webp/g, (_, e) => '${window.__P[' + e + ']}');
let h = r('dist/index.html', 'utf8').replace(/\s*<script defer[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace('./favicon.svg', b64('dist/favicon.svg', 'image/svg+xml')).replace(/\.\/photos\/([\w-]+)\.webp/g, (_, n) => photos[n]);
h = h.replace('</body>', () => `<script>window.__P=${JSON.stringify(photos)}</script><script>${js}</script></body>`);
writeFileSync('ttt-ventures-preview.html', h); console.log((h.length / 1e6).toFixed(1) + ' MB', 'left:', (h.match(/\.\/photos/g) || []).length);
