// Builds the whole site into dist/. No framework: pages are plain HTML, one stylesheet, one script.
//   node build.mjs           build once
//   node build.mjs --serve   build, serve on http://localhost:5610 and rebuild on change
import { build as esbuild } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, watch, writeFileSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { extname, join } from 'node:path';

const OUT = process.env.OUT || 'dist', J = (f) => JSON.parse(readFileSync(f, 'utf8'));
const PHOTOS = process.env.PHOTOS || 'public/photos', GALLERIES = process.env.GALLERIES || 'content/galleries';

async function run() {
  const { pages } = await import(`./src/pages.mjs?${Date.now()}`);
  const site = J('content/site.json'), featured = existsSync('content/featured.json') ? J('content/featured.json') : {};
  for (const s of [...site.services, site.album]) s.photos = existsSync(`${GALLERIES}/${s.slug}.json`) ? J(`${GALLERIES}/${s.slug}.json`) : [];
  // The chosen photographs open each gallery, then the rest in their original order; logo cards go to the end.
  for (const s of site.services) { const lead = [...(featured[`${s.slug}:cover`] || []), ...(featured[s.slug] || [])], last = featured.last || [], at = (p) => (lead.includes(p.id) ? lead.indexOf(p.id) : last.includes(p.id) ? 1e9 : 1e6); s.photos = s.photos.map((p, i) => [p, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([p]) => p); }
  mkdirSync(OUT, { recursive: true });
  const r = await esbuild({ entryPoints: { site: 'src/js/main.js', style: 'src/css/style.css' }, bundle: true, minify: true, write: false, outdir: OUT, format: 'iife', target: ['es2021', 'safari15'], external: ['*.woff2'], logLevel: 'warning' });
  const assets = {}; mkdirSync(`${OUT}/assets`, { recursive: true });
  for (const f of r.outputFiles) { const ext = extname(f.path), h = createHash('sha256').update(f.contents).digest('hex').slice(0, 8), n = `${ext === '.js' ? 'site' : 'style'}${ext}`; writeFileSync(`${OUT}/assets/${n}`, f.contents); assets[ext.slice(1)] = `assets/${n}?v=${h}`; }
  for (const f of readdirSync('public')) if (f !== 'photos' && f !== 'video') cpSync(`public/${f}`, `${OUT}/${f}`, { recursive: true });
  for (const [from, to] of [[PHOTOS, 'photos'], ['public/video', 'video']]) if (existsSync(from)) cpSync(from, `${OUT}/${to}`, { recursive: true, force: true, filter: (s, d) => !existsSync(d) || statSync(s).isDirectory() || statSync(s).size !== statSync(d).size });
  mkdirSync(`${OUT}/data`, { recursive: true });
  for (const s of [...site.services, site.album]) writeFileSync(`${OUT}/data/${s.slug}.json`, JSON.stringify(s.photos.map((p, i) => [p.id, p.w, p.h, p.tint, p.alt || `${s.alt}, ${p.video ? 'video' : 'photograph'} ${i + 1} of ${s.photos.length}`, ...(p.video ? [p.video] : [])])));
  const list = pages({ site, featured, assets });
  for (const [path, html] of Object.entries(list)) { const f = join(OUT, path); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, html); }
  console.log(`built ${Object.keys(list).length} files, ${[...site.services, site.album].reduce((n, s) => n + s.photos.length, 0)} gallery items`);
}
await run();

if (process.argv.includes('--serve')) {
  const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain' };
  createServer((q, res) => { let f = join(OUT, decodeURIComponent(q.url.split('?')[0])); if (existsSync(f) && statSync(f).isDirectory()) { if (!q.url.split('?')[0].endsWith('/')) { res.writeHead(301, { location: q.url.split('?')[0] + '/' }); return res.end(); } f = join(f, 'index.html'); } const ok = existsSync(f); if (!ok) f = join(OUT, '404.html'); res.writeHead(ok ? 200 : 404, { 'content-type': T[extname(f)] || 'application/octet-stream' }); createReadStream(f).pipe(res); }).listen(+(process.env.PORT || 5610), () => console.log('http://localhost:' + (process.env.PORT || 5610)));
  let t; for (const d of ['src', 'content']) watch(d, { recursive: true }, () => { clearTimeout(t); t = setTimeout(() => run().catch(console.error), 150); });
}
