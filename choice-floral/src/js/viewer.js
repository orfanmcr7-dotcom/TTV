// Full-screen photo viewer: opens out of the thumbnail, swipes, pinches, zooms, and walks between categories.
import { clamp, reduced } from './gl.js';
import { lenis } from './scroll.js';

const EASE = 'cubic-bezier(.16,1,.3,1)';
let ui, state = null, root = './', cats = [];
const cache = {};
export const loadCategory = (slug) => (cache[slug] ??= fetch(`${root}data/${slug}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete cache[slug]; throw e; }));
export const thumb = (p) => `${root}photos/${p.c}/${p.i}-t.webp`;
export const large = (p) => `${root}photos/${p.c}/${p.i}-l.webp`;
export const unpack = (slug, rows) => rows.map(([i, w, h, tint, alt, video]) => ({ c: slug, i, w, h, tint, alt, video }));
const film = (p) => `${root}video/${p.c}/${p.i}.mp4`;
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function initViewer(base, categories) {
  root = base; cats = categories;
  ui = document.createElement('dialog');
  ui.className = 'viewer'; ui.setAttribute('aria-label', 'Photo and video viewer');
  ui.innerHTML = `
    <div class="v-stage"></div>
    <div class="v-top"><label class="v-cat"><span class="sr">Category</span><select></select></label><p class="v-count" aria-live="polite"></p>
      <button class="v-btn v-zoom" type="button" aria-pressed="false">Zoom in</button><button class="v-btn v-close" type="button">Close</button></div>
    <button class="v-arrow v-prev" type="button" aria-label="Previous"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 8 13 20l12 12"/></svg></button>
    <button class="v-arrow v-next" type="button" aria-label="Next"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="m15 8 12 12-12 12"/></svg></button>
    <div class="v-strip" role="group" aria-label="Everything in this category"></div>`;
  document.body.append(ui);
  const $ = (s) => ui.querySelector(s);
  $('.v-close').onclick = () => close();
  $('.v-prev').onclick = () => step(-1);
  $('.v-next').onclick = () => step(1);
  $('.v-zoom').onclick = () => zoomTo(state.z > 1 ? 1 : 2.4);
  const sel = $('select');
  sel.onchange = async () => { const slug = sel.value; try { const list = unpack(slug, await loadCategory(slug)); if (state) { setList(list, 0); } } catch { sel.value = state.list[state.n].c; } };
  ui.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  ui.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    if (e.target.type === 'range') return;
    if (e.key === ' ' && state.film && !e.target.closest('button')) { e.preventDefault(); return state.film.toggle(); }
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(state.list.length - 1);
    else if (e.key === '+' || e.key === '=') zoomTo(state.z * 1.5); else if (e.key === '-') zoomTo(state.z / 1.5); else return;
    e.preventDefault();
  });
  gestures($('.v-stage'));
  addEventListener('popstate', () => { if (state && !location.hash.startsWith('#photo/')) shut(); });
  addEventListener('resize', () => state && place());
  const m = location.hash.match(/^#photo\/([\w-]+)\/([\w-]+)$/);
  if (m && cats.some((c) => c.slug === m[1])) loadCategory(m[1]).then((rows) => { const l = unpack(m[1], rows), n = l.findIndex((p) => p.i === m[2]); if (n >= 0) { history.replaceState(null, '', location.pathname + location.search); open(l, n); } }).catch(() => {});
}

const fitBox = (p) => {
  const W = innerWidth, H = innerHeight, small = W < 760, px = small ? 0 : 96, top = small ? 64 : 72, bot = small ? 92 : 112;
  const s = Math.min((W - px * 2) / p.w, (H - top - bot) / p.h);
  const w = p.w * s, h = p.h * s;
  return { w, h, x: (W - w) / 2, y: top + (H - top - bot - h) / 2 };
};

function slide(p) {
  const el = document.createElement('div'); el.className = 'v-slide';
  const box = document.createElement('div'); box.className = 'v-box'; box.style.background = p.tint;
  const lo = new Image(); lo.src = thumb(p); lo.alt = ''; lo.draggable = false;
  const hi = new Image(); hi.alt = p.alt; hi.draggable = false; hi.className = 'v-hi'; hi.decoding = 'async';
  hi.onload = () => hi.classList.add('on'); hi.src = large(p);
  box.append(lo, hi); el.append(box); el._p = p; el._box = box; if (p.video) box.insertAdjacentHTML('beforeend', '<span class="v-play" aria-hidden="true"></span>'); return el;
}

// Safari only plays a video its host can send in pieces. Some static hosts send whole files, so ask once, and if this
// host is one of them, fetch the file and play it from memory: that works, and seeks, everywhere.
let pieces = false;
async function source(p, signal) {
  const url = film(p); if (pieces) return url;
  const r = await fetch(url, { headers: { Range: 'bytes=0-1' }, signal });
  if (!r.ok) throw new Error(r.status);
  if (r.status === 206) { pieces = true; return url; }
  return URL.createObjectURL(await r.blob());
}

/** The video in view gets a player; every other slide stays a still frame. Starts silent, sound is one tap away. */
function player() {
  const el = state.slides[state.n], p = state.list[state.n];
  if (state.film?.el === el) return;
  state.film?.stop(); state.film = null; ui.classList.toggle('filming', !!p.video);
  if (!p.video) return;
  const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, loop: true, preload: 'auto' }); v.setAttribute('aria-label', p.alt);
  const bar = document.createElement('div'); bar.className = 'v-ctl';
  bar.innerHTML = `<button type="button" class="v-pp">Play</button><input type="range" min="0" max="1000" value="0" aria-label="Position in the video"><span>${clock(0)} / ${clock(p.video)}</span><button type="button" class="v-snd">Unmute</button>`;
  const [pp, seek, time, snd] = bar.children, sync = () => { const on = !v.paused; pp.textContent = on ? 'Pause' : 'Play'; el.classList.toggle('playing', on); };
  const halt = new AbortController(); let want = !reduced;
  const toggle = () => { if (!v.src) want = !want; else if (v.paused) v.play().catch(() => {}); else v.pause(); };
  pp.onclick = toggle; snd.onclick = () => { v.muted = !v.muted; snd.textContent = v.muted ? 'Unmute' : 'Mute'; };
  seek.oninput = () => { if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; };
  v.addEventListener('play', sync); v.addEventListener('pause', sync); v.addEventListener('playing', () => v.classList.add('on'));
  v.addEventListener('timeupdate', () => { if (!v.duration) return; seek.value = (v.currentTime / v.duration) * 1000; seek.style.setProperty('--p', `${seek.value / 10}%`); time.textContent = `${clock(v.currentTime)} / ${clock(v.duration)}`; });
  const fail = () => { time.textContent = 'This video could not be loaded'; };
  v.addEventListener('error', () => { if (v.getAttribute('src')) fail(); });
  el._box.insertBefore(v, el._box.querySelector('.v-play')); el._box.append(bar);
  state.film = { el, toggle, stop: () => { halt.abort(); v.pause(); if (v.src.startsWith('blob:')) URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); v.remove(); bar.remove(); el.classList.remove('playing'); } };
  source(p, halt.signal).then((s) => { if (halt.signal.aborted) return URL.revokeObjectURL(s); v.src = s; if (want) v.play().catch(() => {}); }).catch(() => { if (!halt.signal.aborted) fail(); });
}

export function open(list, n, origin) {
  if (!ui) return;
  state = { list, n, z: 1, x: 0, y: 0, drag: 0, slides: {}, origin };
  const sel = ui.querySelector('select');
  sel.innerHTML = cats.map((c) => `<option value="${c.slug}">${c.name}</option>`).join('');
  ui.showModal(); ui.classList.add('open'); lenis?.stop(); document.documentElement.classList.add('locked');
  strip(); show();
  history.pushState({ viewer: 1 }, '', hash());
  const o = origin?.getBoundingClientRect(), box = state.slides[n]._box;
  if (o && !reduced) {
    const f = fitBox(list[n]);
    const from = cover(o, f);
    box.animate([{ transform: from.t, clipPath: from.c }, { transform: 'none', clipPath: 'inset(0)' }], { duration: 620, easing: EASE });
  }
  ui.querySelector('.v-close').focus({ preventScroll: true });
}
// The thumbnail crops its photo; this is the transform and clip that make the full photo sit exactly on top of it.
function cover(o, f) {
  const s = Math.max(o.width / f.w, o.height / f.h), w = f.w * s, h = f.h * s, cx = (w - o.width) / 2, cy = (h - o.height) / 2;
  return { t: `translate(${o.left - cx - f.x}px,${o.top - cy - f.y}px) scale(${s})`, c: `inset(${(cy / s).toFixed(2)}px ${(cx / s).toFixed(2)}px)` };
}
const hash = () => `#photo/${state.list[state.n].c}/${state.list[state.n].i}`;

function setList(list, n) {
  Object.values(state.slides).forEach((s) => s.remove());
  state.slides = {}; state.list = list; state.n = n; state.origin = null; reset(); strip(); show();
  const b = state.slides[n]._box; if (!reduced) b.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
  history.replaceState({ viewer: 1 }, '', hash());
}
function show() {
  const { list, n } = state, stage = ui.querySelector('.v-stage');
  for (const k of Object.keys(state.slides)) if (Math.abs(k - n) > 1) { state.slides[k].remove(); delete state.slides[k]; }
  for (const k of [n, n - 1, n + 1]) if (list[k] && !state.slides[k]) { state.slides[k] = slide(list[k]); stage.append(state.slides[k]); }
  place();
  ui.querySelector('select').value = list[n].c;
  ui.querySelector('.v-count').textContent = `${n + 1} of ${list.length}`;
  ui.querySelector('.v-prev').disabled = n === 0; ui.querySelector('.v-next').disabled = n === list.length - 1;
  const s = ui.querySelector('.v-strip'), b = s.children[n];
  s.querySelector('[aria-current]')?.removeAttribute('aria-current'); b?.setAttribute('aria-current', 'true');
  if (b) s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + b.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
  player();
}
function place(animate) {
  const W = innerWidth;
  for (const [k, el] of Object.entries(state.slides)) {
    const f = fitBox(el._p), b = el._box, cur = +k === state.n;
    b.style.width = f.w + 'px'; b.style.height = f.h + 'px'; b.style.left = f.x + 'px'; b.style.top = f.y + 'px';
    el.style.transition = animate && !reduced ? `transform .6s ${EASE}` : 'none';
    el.style.transform = `translate3d(${(k - state.n) * (W + 40) + state.drag}px,${cur ? state.fall || 0 : 0}px,0)`;
    b.style.transition = animate && !reduced ? `transform .45s ${EASE}` : 'none';
    b.style.transform = cur && state.z > 1 ? `translate(${state.x}px,${state.y}px) scale(${state.z})` : '';
  }
  const zoomed = state.z > 1.01, zb = ui.querySelector('.v-zoom');
  ui.classList.toggle('zoomed', zoomed); zb.textContent = zoomed ? 'Zoom out' : 'Zoom in'; zb.setAttribute('aria-pressed', zoomed);
}
const reset = () => Object.assign(state, { z: 1, x: 0, y: 0, drag: 0, fall: 0 });
function go(n) {
  const { list } = state; n = clamp(n, 0, list.length - 1);
  const from = state.n, near = Math.abs(n - from) === 1; reset();
  if (n === from) return place(true);
  state.n = n;
  if (near) { // slide across
    if (!state.slides[n]) show();
    state.n = from; place(); void ui.offsetWidth; state.n = n; place(true); show2();
  } else { show(); if (!reduced) state.slides[n]._box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: EASE }); }
  history.replaceState({ viewer: 1 }, '', hash());
}
function show2() { // after a neighbour slide: top up the far side without interrupting the movement
  const { n } = state; clearTimeout(state.t);
  state.t = setTimeout(() => state && state.n === n && show(), reduced ? 0 : 620);
  const s = ui.querySelector('.v-strip'), b = s.children[n];
  ui.querySelector('.v-count').textContent = `${n + 1} of ${state.list.length}`;
  ui.querySelector('.v-prev').disabled = n === 0; ui.querySelector('.v-next').disabled = n === state.list.length - 1;
  s.querySelector('[aria-current]')?.removeAttribute('aria-current'); b?.setAttribute('aria-current', 'true');
  for (const k of [n - 1, n + 1]) if (state.list[k] && !state.slides[k]) { const el = (state.slides[k] = slide(state.list[k])), f = fitBox(el._p); ui.querySelector('.v-stage').append(el); Object.assign(el._box.style, { width: f.w + 'px', height: f.h + 'px', left: f.x + 'px', top: f.y + 'px' }); el.style.transform = `translate3d(${(k - n) * (innerWidth + 40)}px,0,0)`; }
}
const step = (d) => go(state.n + d);

function strip() {
  const s = ui.querySelector('.v-strip');
  s.innerHTML = state.list.map((p, k) => `<button type="button" data-k="${k}" aria-label="${p.video ? 'Video' : 'Photo'} ${k + 1}"${p.video ? ' class="film"' : ''} style="background:${p.tint}"><img src="${thumb(p)}" alt="" loading="lazy" decoding="async" width="56" height="56"></button>`).join('');
  s.onclick = (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.k); };
}

function bound() {
  const f = fitBox(state.list[state.n]), mx = Math.max(0, (f.w * state.z - innerWidth) / 2 + 24), my = Math.max(0, (f.h * state.z - innerHeight) / 2 + 24);
  state.x = clamp(state.x, -mx, mx); state.y = clamp(state.y, -my, my);
}
/** Zoom about a screen point, so what is under the finger stays there. */
function zoomTo(z, px = innerWidth / 2, py = innerHeight / 2, animate = true) {
  if (state.film) return;
  const f = fitBox(state.list[state.n]), cx = f.x + f.w / 2, cy = f.y + f.h / 2, z0 = state.z; z = clamp(z, 1, 5);
  state.x = (px - cx) - ((px - cx - state.x) / z0) * z; state.y = (py - cy) - ((py - cy - state.y) / z0) * z; state.z = z;
  if (z <= 1) { state.x = state.y = 0; } else bound();
  place(animate);
}
function gestures(el) {
  const pts = new Map(); let sx, sy, ox, oy, axis, t0, pinch, lastTap = 0, moved, onPhoto;
  el.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('.v-ctl')) return; onPhoto = !!e.target.closest('.v-box'); el.setPointerCapture(e.pointerId); pts.set(e.pointerId, e);
    sx = e.clientX; sy = e.clientY; ox = state.x; oy = state.y; axis = ''; t0 = e.timeStamp; if (pts.size === 1) moved = false;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: state.z }; state.drag = state.fall = 0; }
  });
  el.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; moved = true; return zoomTo(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, false); }
    if (pinch) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.hypot(dx, dy) > 6) moved = true;
    if (state.z > 1) { state.x = ox + dx; state.y = oy + dy; bound(); return place(); }
    if (!axis && moved) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (axis === 'x') { const end = (state.n === 0 && dx > 0) || (state.n === state.list.length - 1 && dx < 0); state.drag = end ? dx * 0.3 : dx; place(); }
    if (axis === 'y' && dy > 0) { state.fall = dy; ui.style.setProperty('--dim', clamp(1 - dy / 500, 0.3)); place(); }
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return; if (pinch) { if (!pts.size) { pinch = null; if (state.z < 1.05) zoomTo(1); } return; }
    const dx = e.clientX - sx, dy = e.clientY - sy, v = Math.abs(dx) / Math.max(1, e.timeStamp - t0);
    ui.style.removeProperty('--dim');
    if (axis === 'x' && state.z <= 1) { if (Math.abs(dx) > innerWidth * 0.18 || (v > 0.45 && Math.abs(dx) > 24)) { const k = state.n - Math.sign(dx); if (state.list[k]) { const d = state.drag; reset(); state.drag = d; place(); void ui.offsetWidth; state.drag = 0; state.n = k; place(true); show2(); history.replaceState({ viewer: 1 }, '', hash()); return; } } state.drag = 0; return place(true); }
    if (axis === 'y' && state.z <= 1) { if (dy > 110) return close(); state.fall = 0; return place(true); }
    if (!moved) {
      if (state.film && onPhoto) return state.film.toggle();
      if (e.timeStamp - lastTap < 320) { lastTap = 0; zoomTo(state.z > 1 ? 1 : 2.4, e.clientX, e.clientY); }
      else { lastTap = e.timeStamp; if (!onPhoto && state.z <= 1) close(); }
    }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(state.z * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, false); }, { passive: false });
}

function close() { if (!state) return; if (history.state?.viewer) history.back(); else shut(); }
function shut() {
  const s = state; if (!s || s.closing) return; s.closing = true; s.film?.stop(); s.film = null; ui.classList.remove('filming');
  const p = s.list[s.n], box = s.slides[s.n]._box, fall = s.fall || 0;
  const el = [...document.querySelectorAll(`[data-photo="${p.c}/${p.i}"]`)].find((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
  const done = () => { ui.close(); ui.classList.remove('open', 'closing', 'zoomed'); ui.querySelector('.v-stage').replaceChildren(); ui.querySelector('.v-strip').replaceChildren(); document.documentElement.classList.remove('locked'); lenis?.start(); (el ?? s.origin)?.closest('a,button')?.focus({ preventScroll: true }); state = null; };
  if (reduced) return done();
  ui.classList.add('closing');
  if (el && !el.closest('.ring')) { const to = cover(el.getBoundingClientRect(), fitBox(p)); box.animate([{ transform: getComputedStyle(box).transform, clipPath: 'inset(0)' }, { transform: to.t.replace(/,(-?[\d.]+)px\)/, (_, y) => `,${y - fall}px)`), clipPath: to.c }], { duration: 480, easing: EASE, fill: 'forwards' }).onfinish = done; }
  else box.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.94)' }], { duration: 300, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
}
