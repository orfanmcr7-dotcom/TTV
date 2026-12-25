import Lenis from 'lenis';
import { PHOTOS, CAPABILITIES, EMAIL } from './content.js';
import { clamp, lerp, range, smooth, outCubic } from './parts.js';
import { makeWorld } from './world.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600, touch = matchMedia('(hover: none)').matches;

/* ---------- photos */
$('#photos').innerHTML = PHOTOS.map(([f, w, h, kind, alt], i) => `<button type="button" data-i="${i}" data-k="${kind}" style="--r:${(w / h).toFixed(3)}"><img src="./photos/${f}.webp" alt="${alt}" width="${w}" height="${h}" loading="lazy"><span aria-hidden="true">${alt}</span></button>`).join('');
$('#filters').innerHTML = [['All', ''], ['Kitchens', 'Kitchen'], ['Bathrooms', 'Bathroom'], ['Floors', 'Flooring']].map(([t, k], i) => `<button class="btn" type="button" data-k="${k}" aria-pressed="${!i}">${t}</button>`).join('');
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('#photos button').forEach((x) => { x.hidden = !!b.dataset.k && x.dataset.k !== b.dataset.k; }); });
const box = $('#box'); let at = 0;
const show = (i) => { at = i; const p = PHOTOS[i]; $('img', box).src = `./photos/${p[0]}.webp`; $('img', box).alt = p[4]; $('p', box).textContent = p[4]; };
const step = (d) => { const on = $$('#photos button:not([hidden])').map((b) => +b.dataset.i); show(on[(on.indexOf(at) + d + on.length) % on.length]); };
$('#photos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i); box.showModal(); lenis?.stop(); } });
box.addEventListener('click', (e) => { const d = e.target.dataset.d; if (d === '0') box.close(); else if (d) step(+d); });
box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
box.addEventListener('close', () => lenis?.start());

/* ---------- quote form: composes an email, sends nothing by itself */
$('#form').addEventListener('submit', (e) => {
  e.preventDefault(); const d = new FormData(e.target);
  const body = `Hi TTT Ventures,\n\nProject: ${d.get('kind')}\nWhere: ${d.get('where')}\n\n${d.get('msg')}\n\n${d.get('name')}`;
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`${d.get('kind')} quote: ${d.get('name')}`)}&body=${encodeURIComponent(body)}`;
  $('#note').textContent = `Your email app should be open. If it isn’t, write to ${EMAIL}.`;
});

/* ---------- lists that follow the scroll */
$('#floors').innerHTML = CAPABILITIES.map((c) => `<li style="position:relative">${c}</li>`).join('');
const PHASES = [['Finished', 0, 0.05], ['Drawing', 0.05, 0.235], ['Foundation', 0.235, 0.33], ['Framing', 0.33, 0.465], ['Shell', 0.465, 0.61], ['Handover', 0.61, 0.76], ['Inside', 0.76, 1]];
const JUMP = [0, 0.19, 0.3, 0.44, 0.57, 0.675, 1];
$('#rail').innerHTML = PHASES.map(([n], i) => `<li><button type="button" data-i="${i}" aria-label="${n}">${n}</button></li>`).join('');

/* ---------- scroll */
let lenis = null;
if (!still) lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
const house = $('#top'), tower = $('#commercial'), contact = $('#contact'), pin = $('#pin'), nav = $('#nav');
const glide = (y, duration = 1.6) => (lenis ? lenis.scrollTo(y, { duration, force: true }) : scrollTo(0, y));
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); glide(t.getBoundingClientRect().top + scrollY); history.replaceState(null, '', a.hash); if (a.className === 'skip') { t.tabIndex = -1; t.focus({ preventScroll: true }); } });
const stageY = (p) => house.offsetTop + p * (house.offsetHeight - innerHeight);
$('#rail').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) glide(stageY(JUMP[b.dataset.i]), 2.2); });
$('#play').addEventListener('click', () => (lenis ? lenis.scrollTo(stageY(0.675), { duration: 17, easing: (t) => lerp(t, smooth(t), 0.6) }) : glide(stageY(0.3))));

/* ---------- 3D */
let world = null; const canvas = $('#gl');
try { world = makeWorld(canvas, CAPABILITIES.length, small); } catch (err) { root.classList.add('nogl'); console.info('3D is unavailable here, showing the plain page.', err.message); }
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('nogl'); world = null; });
let W, H; const size = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; world?.resize(W, H); dirty = true; };
let dirty = true; addEventListener('resize', size); size();
document.fonts?.ready.then(() => { dirty = true; });

// the X-ray lens follows the pointer; on touch, or until you move, it wanders over the house
const lens = { x: W * 0.68, y: H * 0.5, tx: W * 0.68, ty: H * 0.5, r: 0, until: 0 }, lensEl = $('#lens');
const aim = (e) => { lens.tx = e.clientX; lens.ty = e.clientY; lens.until = performance.now() + (e.pointerType === 'mouse' ? 1e9 : 2500); };
addEventListener('pointermove', aim, { passive: true }); addEventListener('pointerdown', aim, { passive: true });

const caps = $$('.cap').map((el) => ({ el, a: +el.dataset.in, b: +el.dataset.out })), real = $('#real'), seam = $('#seam'), railLi = $$('#rail li'), floorLi = $$('#floors li'), crew = $('.crew img');
const progress = (r) => clamp(-r.top / Math.max(1, r.height - innerHeight));
const NIGHT = [[12, 1.8, 25], [3.4, 4.0, 0]];
let lastP = -1, lastY = 0, lastT = -1, prev = 0, slow = 0, seen = 0;

function frame(now) {
  lenis?.raf(now); requestAnimationFrame(frame);
  const hr = house.getBoundingClientRect(), tr = tower.getBoundingClientRect(), cr = contact.getBoundingClientRect(), cw = crew.parentElement.getBoundingClientRect(), y = scrollY;
  const onHouse = hr.bottom > 0, onTower = tr.top < innerHeight && tr.bottom > 0, onContact = cr.top < innerHeight && cr.bottom > 0;

  // nav: out of the way going down, back going up
  if (Math.abs(y - lastY) > 4) { nav.classList.toggle('up', y > lastY && y > 200); lastY = y; }
  const p = progress(hr), day = p > 0.27 && p < 0.615, under = (r) => r.top < 40 && r.bottom > 40;
  nav.classList.toggle('dark', (onHouse && day) || (!under(hr) && !under(tr) && !under(cr))); nav.classList.toggle('red', under(tr));
  if (cw.top < innerHeight && cw.bottom > 0 && !still) crew.style.transform = `translate3d(0,${-15 * clamp((innerHeight - cw.top) / (innerHeight + cw.height))}%,0)`;
  if (!world) return;
  if (onHouse || onTower) { const dt = now - prev; if (dt < 400) { seen++; if (dt > 30) slow++; } if (seen >= 60) { if (slow > 36 && world.relax()) dirty = true; seen = slow = 0; } }
  prev = now;

  // lens
  const lensOn = onHouse ? 1 - range(p, 0.02, 0.05) : onContact && !small ? 1 : 0;
  const full = Math.min(W, H) * (W < 700 ? 0.24 : 0.17);
  if (now > lens.until) { const a = still ? 0.6 : now / 1000, m = W / H < 0.9; lens.tx = W * (m ? 0.5 : 0.66) + Math.sin(a * 0.42) * W * (m ? 0.26 : 0.17); lens.ty = H * (m ? 0.34 : 0.5) + Math.sin(a * 0.71) * H * 0.1; }
  const k = still ? 1 : 0.14; lens.x = lerp(lens.x, lens.tx, k); lens.y = lerp(lens.y, lens.ty, k); lens.r = lerp(lens.r, full * lensOn, still ? 1 : 0.1); if (lens.r < 0.5) lens.r = 0;

  if (onHouse) {
    if (Math.abs(p - lastP) > 1e-5 || lens.r > 0 || dirty) world.house(p, lens, W > 860 ? 0.18 : 0);
    if (Math.abs(p - lastP) > 1e-5 || dirty) {
      pin.classList.toggle('dark', day); pin.style.setProperty('--shade', day ? 0 : p > 0.08 && p < 0.27 ? 0.35 : p > 0.8 ? 0.7 : 1);
      for (const c of caps) { const i = outCubic(range(p, c.a, c.a + 0.022)), o = range(p, c.b - 0.018, c.b), v = i * (1 - o); c.el.style.opacity = v; c.el.style.visibility = v > 0.01 ? 'visible' : 'hidden'; c.el.style.transform = `translate3d(0,${(1 - i) * 36 - o * 28}px,0)`; }
      const w = smooth(range(p, 0.9, 0.955)); real.style.clipPath = `inset(0 0 0 ${(1 - w) * 100}%)`; seam.style.left = `${(1 - w) * 100}%`; seam.style.opacity = w > 0 && w < 1 ? 1 : 0;
      PHASES.forEach(([, a, b], i) => { railLi[i].style.setProperty('--k', `${range(p, a, b) * 100}%`); railLi[i].classList.toggle('on', p >= a && (p < b || i === PHASES.length - 1)); });
      lastP = p;
    }
    lensEl.style.opacity = lens.r > 2 ? 1 : 0; lensEl.style.transform = `translate3d(${lens.x}px,${lens.y}px,0)`; lensEl.style.setProperty('--d', `${lens.r * 2}px`);
  } else if (onTower) {
    const t = progress(tr), f = clamp(t / 0.94); world.tower(f, still ? 0 : now);
    if (Math.abs(t - lastT) > 1e-5) { const n = Math.min(CAPABILITIES.length - 1, Math.floor(f * (CAPABILITIES.length + 0.6))); floorLi.forEach((li, i) => { li.classList.toggle('done', i < n); li.classList.toggle('on', i === n); }); lastT = t; }
  } else if (onContact) { world.house(1e-9, lens, W > 860 ? -0.02 : 0, NIGHT); lastP = -1; }
  dirty = false;
}
requestAnimationFrame(frame);
