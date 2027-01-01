// Turns downloaded originals into web sizes and writes one gallery file per service, in the original order.
//   node scripts/encode-photos.mjs <originals dir> <web videos dir> [photos out] [galleries out] [video out]
// <originals dir>/<service slug>/index.json lists { id, file, url, type, alt } in gallery order.
// <web videos dir>/<service slug>/<id>.mp4 is the converted video and <id>.png its poster frame.
import sharp from 'sharp';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cpus } from 'node:os';

const [src, vids, out = 'public/photos', gal = 'content/galleries', vout = 'public/video'] = process.argv.slice(2);
const slugs = ['wedding-stages', 'pipe-and-drape', 'ceiling-draping', 'throne-chairs', 'bridal-bouquets', 'centerpieces', 'flower-walls', 'events-and-studio'];
mkdirSync(gal, { recursive: true });
sharp.concurrency(1);
let bytes = 0;
const failed = [];

async function encode(data, W, H, { width, long }, file, quality) {
  if (existsSync(file) && !process.env.FORCE) { const m = await sharp(file).metadata(); if (Math.abs(m.width / m.height - W / H) < 0.01) return { width: m.width, height: m.height }; }
  const k = Math.min(1, long ? long / Math.max(W, H) : width / W);
  const r = await sharp(data).resize({ width: Math.round(W * k) }).webp({ quality, effort: 4, smartSubsample: true }).toFile(file);
  bytes += r.size;
  return r;
}

/** Some originals are phone screenshots: the photograph sits between solid black bars. Keeps the photograph, drops the bars. */
const SCREENS = [828, 1125, 1170, 1284, 1290, 1320, 1440];
async function unbar(data, info) {
  if (!SCREENS.includes(info.width)) return { data, info };
  const N = 800, px = await sharp(data).greyscale().resize(48, N, { fit: 'fill' }).raw().toBuffer(), black = (y) => { let s = 0; for (let x = 0; x < 48; x++) s += px[y * 48 + x]; return s / 48 < 9; };
  let best = [0, 0], a = -1;
  for (let y = 0; y <= N; y++) { const on = y < N && !black(y); if (on && a < 0) a = y; if (!on && a >= 0) { if (y - a > best[1] - best[0]) best = [a, y]; a = -1; } }
  const [p, q] = best; if (q - p < N * 0.15 || q - p > N * 0.965) return { data, info };
  const top = Math.ceil(((p + (p ? 1 : 0)) / N) * info.height), end = Math.floor(((q - (q < N ? 1 : 0)) / N) * info.height);
  return sharp(data).extract({ left: 0, top, width: info.width, height: end - top }).toBuffer({ resolveWithObject: true });
}

for (const slug of slugs) {
  const f = `${src}/${slug}/index.json`;
  if (!existsSync(f)) { console.log(slug, 'no originals'); continue; }
  const list = JSON.parse(readFileSync(f)), rows = new Array(list.length);
  mkdirSync(`${out}/${slug}`, { recursive: true });
  let n = 0;
  const worker = async () => {
    for (let i; (i = n++) < list.length;) {
      const it = list[i], base = `${out}/${slug}/${it.id}`, video = it.type === 'video';
      try {
        const from = video ? `${vids}/${slug}/${it.id}.png` : `${src}/${slug}/${it.file}`;
        const whole = await sharp(from, { failOn: 'none' }).rotate().toBuffer({ resolveWithObject: true }), { data, info } = video ? whole : await unbar(whole.data, whole.info);
        const go = (size, name, q) => encode(data, info.width, info.height, size, `${base}-${name}.webp`, q);
        const t = await go({ width: 520 }, 't', 70), l = await go({ long: video ? 1400 : 2200 }, 'l', 78), m = l.width > 1250 ? await go({ width: 1000 }, 'm', 74) : null;
        const px = await sharp(data).resize(1, 1, { fit: 'fill' }).removeAlpha().raw().toBuffer();
        const tint = '#' + [...px.subarray(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
        let d;
        if (video) {
          const a = `${vids}/${slug}/${it.id}.mp4`, b = `${vout}/${slug}/${it.id}.mp4`; mkdirSync(`${vout}/${slug}`, { recursive: true });
          if (!existsSync(b) || statSync(a).size !== statSync(b).size) copyFileSync(a, b);
          d = Math.max(1, Math.round(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a])));
        }
        rows[i] = { id: it.id, w: l.width, h: l.height, tw: t.width, ...(m ? { mw: m.width } : {}), tint, ...(d ? { video: d } : {}), ...(it.alt ? { alt: it.alt } : {}), source: it.url };
      } catch (e) { failed.push(`${slug}/${it.file}: ${e.message}`); }
    }
  };
  await Promise.all(Array.from({ length: cpus().length }, worker));
  const ok = rows.filter(Boolean);
  writeFileSync(`${gal}/${slug}.json`, '[\n' + ok.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
  console.log(slug, `${ok.length} of ${list.length}, ${ok.filter((r) => r.video).length} videos`);
}
console.log((bytes / 1e6).toFixed(0), 'MB of photographs written');
if (failed.length) { console.error(`FAILED ${failed.length}\n${failed.join('\n')}`); process.exit(1); }
