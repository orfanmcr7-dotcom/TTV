// A film that can be scrolled: any frame, in either direction, drawn on a canvas.
// It reads the mp4 itself and downloads only the part around where the visitor is.
const PART = 1 << 20; // bytes per download

const box = (dv, a, b, ...path) => {
  for (const name of path) {
    let hit = false;
    for (let i = a; i + 8 <= b;) { const n = dv.getUint32(i); if (dv.getUint32(i + 4) === [...name].reduce((s, c) => s * 256 + c.charCodeAt(0), 0)) { a = i + 8; b = i + n; hit = true; break; } if (n < 8) break; i += n; }
    if (!hit) return null;
  }
  return [a, b];
};

/** Where every frame sits in the file, from the mp4's own index. */
export function readIndex(buffer) {
  const dv = new DataView(buffer), u = (i) => dv.getUint32(i), all = [0, buffer.byteLength], moov = box(dv, ...all, 'moov');
  if (!moov || moov[1] > buffer.byteLength) throw new Error('film index missing');
  const t = box(dv, ...moov, 'trak', 'mdia', 'minf', 'stbl'), at = (n) => box(dv, ...t, n)[0], sz = at('stsz'), sc = at('stsc'), co = at('stco'), ss = at('stss'), sd = at('stsd') + 8;
  const count = u(sz + 8), same = u(sz + 4), size = new Uint32Array(count), pos = new Uint32Array(count), keys = Array.from({ length: u(ss + 4) }, (_, i) => u(ss + 8 + i * 4) - 1);
  for (let i = 0; i < count; i++) size[i] = same || u(sz + 12 + i * 4);
  for (let c = 0, r = 0, i = 0, runs = u(sc + 4); c < u(co + 4); c++) { while (r + 1 < runs && u(sc + 8 + (r + 1) * 12) <= c + 1) r++; let p = u(co + 8 + c * 4); for (let k = u(sc + 12 + r * 12); k-- && i < count; i++) { pos[i] = p; p += size[i]; } }
  const cc = box(dv, sd + 8 + 78, sd + u(sd), 'avcC'), description = new Uint8Array(buffer.slice(...cc));
  return { count, size, pos, keys, description, width: dv.getUint16(sd + 8 + 24), height: dv.getUint16(sd + 8 + 26), codec: `avc1.${[...description.slice(1, 4)].map((x) => x.toString(16).padStart(2, '0')).join('')}` };
}

export const canReel = () => 'VideoDecoder' in window && 'EncodedVideoChunk' in window && 'createImageBitmap' in window;

/** onFail(why) is called once: 'network' if the film cannot be fetched, 'decoder' if this browser cannot play it this way. */
export function makeReel(url, canvas, fps, onFail) {
  const g = canvas.getContext('2d', { alpha: false }), groups = new Map(); // key frame number -> { got: Map(frame -> picture) }
  let film = null, data = null, have = null, live = 0, dec = null, copy = false, busy = false, bad = 0, over = false, want = 0, dir = 1, shown = -1, misses = 0, made = 0, speed = 0, cost = 40, tick = 0; // speed: frames per ms, cost: ms to prepare a group
  const fail = (why) => { if (over) return; over = true; close(); onFail(why); };
  const close = () => { for (const q of groups.values()) for (const b of q.got.values()) b.close(); groups.clear(); if (dec && dec.state !== 'closed') dec.close(); dec = null; };

  /* download */
  const get = async (i) => {
    live++; have[i] = 1;
    try {
      const a = i * PART, r = await fetch(url, { headers: { Range: `bytes=${a}-${Math.min(data.length, a + PART) - 1}` } }); if (!r.ok) throw new Error(r.status);
      const b = new Uint8Array(await r.arrayBuffer()); if (r.status === 200) { data.set(b.subarray(0, data.length)); have.fill(2); } else { data.set(b, a); have[i] = 2; } misses = 0;
    } catch { have[i] = 0; if (++misses > 6 && shown < 0) fail('network'); else await new Promise((k) => setTimeout(k, Math.min(4000, 400 * misses))); }
    live--; if (!over) load();
  };
  const load = () => { // nearest part first: ahead of the visitor, then just behind
    if (!film) return; const here = Math.floor(film.pos[want] / PART), last = Math.floor(film.pos[Math.min(film.count - 1, want + fps * 35)] / PART);
    const order = []; for (let i = here; i <= last; i++) order.push(i); for (let i = here - 1; i >= Math.max(0, here - 3); i--) order.push(i);
    for (const i of order) { if (live > 2) return; if (!have[i]) get(i); }
  };
  const loaded = (a, b) => { for (let i = Math.floor(film.pos[a] / PART), z = Math.floor((film.pos[b] + film.size[b] - 1) / PART); i <= z; i++) if (have[i] !== 2) return false; return true; };
  const open = async () => {
    const r = await fetch(url, { headers: { Range: `bytes=0-${PART - 1}` } }); if (!r.ok) throw new Error(r.status);
    const first = await r.arrayBuffer(); const whole = r.status === 200, total = whole ? first.byteLength : +r.headers.get('Content-Range').split('/')[1];
    if (over) return; const f = readIndex(first); data = new Uint8Array(total); data.set(new Uint8Array(first)); have = new Uint8Array(Math.ceil(total / PART)); if (whole) have.fill(2); else have[0] = 2;
    const ok = await VideoDecoder.isConfigSupported(conf(f)).catch(() => null); if (!ok?.supported) return fail('decoder'); if (over) return;
    film = f; want = Math.min(want, f.count - 1); load(); next();
  };

  /* decode, one group of frames at a time */
  const conf = (f) => ({ codec: f.codec, codedWidth: f.width, codedHeight: f.height, description: f.description, hardwareAcceleration: 'prefer-software' }); // these are small pictures: steady beats fast
  const start = () => {
    dec = new VideoDecoder({
      output: async (pic) => { // pictures are kept as they come and drawn only when shown; copies are for devices that cannot spare that many
        const n = Math.round(pic.timestamp * fps / 1e6), k = keyOf(n), q = groups.get(k); made++; if (!q) return pic.close(); bad = 0; if (!copy) return void q.got.set(n, pic);
        try { const b = await createImageBitmap(pic); if (groups.get(k) === q) q.got.set(n, b); else b.close(); } catch { if (++bad > 3) fail('decoder'); } finally { pic.close(); } },
      error: () => { dec = null; } }); // browsers take idle decoders back; the next group opens a new one
    dec.configure(conf(film));
  };
  // true if pictures stop coming: the device has run out of room to hold them. Quiet ticks are counted, not seconds, so a busy page is not mistaken for that
  const stuck = (done) => new Promise((yes, no) => { let was = made, quiet = 0; const t = setInterval(() => { if (made !== was) { was = made; quiet = 0; } else if (++quiet > 30) { clearInterval(t); yes(true); } }, 100); done.then(() => { clearInterval(t); yes(false); }, (e) => { clearInterval(t); no(e); }); });
  const keyIndex = (n) => { let a = 0, b = film.keys.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (film.keys[m] <= n) a = m; else b = m - 1; } return a; }, keyOf = (n) => film.keys[keyIndex(n)];
  const next = async () => {
    if (busy || over || !film) return; const i = keyIndex(want), ahead = Math.trunc(speed * cost / 12), near = ahead ? [i + ahead, i + ahead + dir, i] : [i, i + dir, i + 2 * dir, i - dir]; // where they are, are going, and were; in a rush, where they will be once it is ready
    for (const [k, q] of groups) if (!near.some((j) => film.keys[j] === k)) { groups.delete(k); for (const b of q.got.values()) b.close(); }
    for (const j of near) {
      const a = film.keys[j], b = (film.keys[j + 1] ?? film.count) - 1; if (a === undefined || groups.has(a)) continue; if (!loaded(a, b)) { load(); if (j === near[0]) return; continue; }
      const q = { got: new Map() }; groups.set(a, q); busy = true; const t = performance.now();
      try { if (!dec || dec.state === 'closed') start(); for (let n = a; n <= b; n++) dec.decode(new EncodedVideoChunk({ type: n === a ? 'key' : 'delta', timestamp: Math.round(n * 1e6 / fps), data: data.subarray(film.pos[n], film.pos[n] + film.size[n]) })); if (await stuck(dec.flush())) { close(); if (copy) bad++; copy = true; if (bad > 3) fail('decoder'); } }
      catch { groups.delete(a); for (const x of q.got.values()) x.close(); dec = null; if (++bad > 3) fail('decoder'); }
      const took = performance.now() - t; cost += (Math.min(400, took) - cost) * 0.3; self.late = took > 170 ? self.late + 1 : 0; busy = false; if (!over) next(); return;
    }
  };

  const self = {
    late: 0, starved: 0, // groups in a row that took too long to prepare, and ms spent waiting for the download
    /** Shows the frame at this time, or the closest one ready. Call it every frame. */
    at(time) {
      if (over) return; const n = Math.max(0, Math.min((film?.count ?? 1e9) - 1, Math.round(time * fps))); if (!film) { want = n; return; } const now = performance.now(); if (tick) speed += ((n - want) / Math.max(4, now - tick) - speed) * 0.3; self.starved = tick && !loaded(keyOf(n), n) ? self.starved + Math.min(250, now - tick) : 0; tick = now; if (n !== want) { dir = n > want ? 1 : -1; want = n; load(); } next();
      if (shown === want) return; let best = shown, gap = shown < 0 ? 1e9 : Math.abs(shown - want), pic = null;
      for (const q of groups.values()) for (const [k, b] of q.got) { const d = Math.abs(k - want); if (d < gap) { gap = d; best = k; pic = b; } }
      if (pic) { if (canvas.width !== film.width) { canvas.width = film.width; canvas.height = film.height; } g.drawImage(pic, 0, 0); shown = best; }
    },
    get ready() { return shown >= 0; }, get off() { return shown < 0 ? 1e9 : Math.abs(shown - want); }, close() { over = true; close(); },
  };
  open().catch(() => fail('network'));
  return self;
}
