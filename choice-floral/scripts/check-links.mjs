// Checks the built site: every local link, image, video, font and #anchor resolves, every gallery item has its files,
// every old address still leads somewhere, and no draft text is left.
//   node scripts/check-links.mjs [dist]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const root = process.argv[2] || 'dist', bad = new Set(), outside = new Set();
const site = JSON.parse(readFileSync('content/site.json', 'utf8'));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = new Set(walk(root).map((f) => relative(root, f))), ids = {};
const idsOf = (f) => (ids[f] ??= new Set([...readFileSync(join(root, f), 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
const pages = [...files].filter((f) => f.endsWith('.html'));
let links = 0;

function check(from, raw) {
  const url = raw.replace(/&amp;/g, '&').trim();
  if (/^(mailto|tel):/.test(url)) return;
  if (/^https?:/.test(url)) { if (!url.startsWith(site.url)) outside.add(url); return; }
  links++;
  const [path, hash] = url.split('#'), clean = path.split('?')[0];
  let f = clean.startsWith('/') ? clean.slice(1) : join(dirname(from), clean);
  if (!clean) f = from;
  if (f === '.' || f === './' || f === '') f = 'index.html';
  if (f.endsWith('/')) f += 'index.html';
  if (!files.has(f) && existsSync(join(root, f)) && statSync(join(root, f)).isDirectory()) f = join(f, 'index.html');
  if (!files.has(f)) return bad.add(`${from}: ${raw} is missing`);
  if (hash && f.endsWith('.html') && !idsOf(f).has(hash)) bad.add(`${from}: #${hash} is not on ${f}`);
}

for (const f of pages) {
  const html = readFileSync(join(root, f), 'utf8');
  for (const m of html.matchAll(/\s(?:href|src|data-src|data-pic|action)="([^"]*)"/g)) check(f, m[1]);
  for (const m of html.matchAll(/srcset="([^"]*)"/g)) for (const s of m[1].split(',')) check(f, s.trim().split(/\s+/)[0]);
  for (const m of html.matchAll(/url=([^"]+)"/g)) check(f, m[1]);
  if (/DRAFT|lorem ipsum|undefined|\[object/i.test(html.replace(/m\[s\]!==undefined/, ''))) bad.add(`${f}: unfinished text`);
  if (!/<title>[^<]{5,}<\/title>/.test(html)) bad.add(`${f}: no title`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) bad.add(`${f}: image without alt`);
}
for (const m of readFileSync(join(root, 'assets/style.css'), 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!m[1].startsWith('data:')) check('assets/style.css', m[1]);

let items = 0; const seen = new Set();
for (const s of [...site.services, site.album]) {
  for (const [id, , , , , video] of JSON.parse(readFileSync(join(root, `data/${s.slug}.json`), 'utf8'))) {
    items++; seen.add(id);
    for (const want of [`photos/${s.slug}/${id}-t.webp`, `photos/${s.slug}/${id}-l.webp`, ...(video ? [`video/${s.slug}/${id}.mp4`] : [])]) if (!files.has(want)) bad.add(`data/${s.slug}.json: ${want} is missing`);
    const page = `${s.slug}/index.html`; if (files.has(page) && !readFileSync(join(root, page), 'utf8').includes(`data-photo="${s.slug}/${id}"`)) bad.add(`${page}: ${id} is not on its page`);
  }
}
for (const old of Object.keys(site.redirects)) if (!files.has(`${old}/index.html`)) bad.add(`old address /${old} leads nowhere`);

console.log(`${pages.length} pages, ${links} local links, ${items} gallery entries (${seen.size} different photographs and videos)`);
console.log(`outside links: ${[...outside].join('  ')}`);
if (bad.size) { console.error(`${bad.size} problems\n${[...bad].slice(0, 40).join('\n')}`); process.exit(1); }
console.log('no problems');
