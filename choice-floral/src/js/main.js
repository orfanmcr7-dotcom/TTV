import { clamp, lerp, range, smooth, easeOut, easeInOut, reduced } from './gl.js';
import { start, drive, onFrame, glide, lenis } from './scroll.js';
import { initViewer, open, loadCategory, unpack, thumb, clock } from './viewer.js';
import { createFlower } from './flower.js';
import { createDrapes } from './drape.js';
import { mix, tally, unique } from './mix.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement.dataset.root, cats = JSON.parse($('#cats').textContent);
start();
initViewer(root, cats);

/* ---------- header and menu ---------- */
{
  const head = $('.head'), menu = $('.menu'), btn = $('.head-menu');
  let last = scrollY;
  onFrame(() => {
    const y = scrollY; if (y === last) return;
    head.classList.toggle('solid', y > innerHeight * (head.dataset.over ? +head.dataset.over : 0.05));
    if (Math.abs(y - last) > 4 || y < 80) { head.classList.toggle('away', y > last && y > innerHeight * 0.6 && !menu.open); last = y; }
  });
  const pic = $('.menu-pic');
  btn.onclick = () => { menu.showModal(); lenis?.stop(); };
  const shut = () => menu.close(); menu.addEventListener('close', () => lenis?.start());
  $('.menu-close').onclick = shut;
  $$('a', menu).forEach((a) => {
    a.addEventListener('click', shut);
    if (a.dataset.pic) { const show = () => { if (pic.dataset.on === a.dataset.pic) return; pic.dataset.on = a.dataset.pic; const im = new Image(); im.src = a.dataset.pic; im.alt = ''; im.decode().catch(() => {}).then(() => { if (pic.dataset.on !== a.dataset.pic) return; pic.append(im); im.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: reduced ? 1 : 700, easing: 'cubic-bezier(.16,1,.3,1)' }); while (pic.children.length > 2) pic.firstChild.remove(); }); }; a.addEventListener('pointerenter', show); a.addEventListener('focus', show); }
  });
}
addEventListener('click', (e) => {
  const a = e.target.closest('a[href*="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
  const u = new URL(a.href); if (u.pathname !== location.pathname || u.hash.length < 2) return;
  const t = document.getElementById(u.hash.slice(1)); if (!t) return;
  e.preventDefault(); history.pushState(null, '', u.hash); glide(t);
  const f = t.querySelector('input,select,textarea'); if (a.dataset.focus && f) setTimeout(() => f.focus({ preventScroll: true }), reduced ? 0 : 1500);
});

/* ---------- reveals ---------- */
{
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-in]').forEach((el) => io.observe(el));
}

/* ---------- opening a photo from anywhere ---------- */
addEventListener('click', async (e) => {
  const a = e.target.closest('[data-photo]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.dataset.dragged) return;
  const [c, i] = a.dataset.photo.split('/'); e.preventDefault();
  const set = a.closest('[data-set]')?._set;
  try { const list = set || unpack(c, await loadCategory(c)); open(list, Math.max(0, list.findIndex((p) => p.i === i && p.c === c)), a.querySelector('img') || a); } catch { location.href = a.href; }
});

/* ---------- opening scene: silk drapes part over the photographs ---------- */
{
  const hero = $('.hero');
  if (hero) {
    const shots = $$('.hero-shot', hero), cv = $('canvas', hero), copy = $('.hero-copy', hero), pin = $('.hero-pin', hero);
    const drapes = reduced ? null : createDrapes(cv);
    let t0 = null, out = 0, cur = 0, seen = true;
    const openFor = (t) => { t0 ??= t; return easeInOut(range(t - t0, 0.25, 2.9)) * 0.86; };
    onFrame((ms) => {
      const r = hero.getBoundingClientRect(); seen = r.bottom > 0; if (!seen) return;
      const t = ms / 1000, p = clamp(-r.top / Math.max(1, r.height - innerHeight)), o = openFor(t);
      if (Math.abs(p - out) > 0.0001 || t - t0 < 4) {
        out = p; pin.style.setProperty('--z', (1.12 - 0.1 * easeOut(range(t - t0, 0, 4)) + p * 0.14).toFixed(4));
        copy.style.transform = `translate3d(0,${(-p * 16).toFixed(2)}vh,0)`; copy.style.opacity = (1 - range(p, 0.45, 0.85)).toFixed(3);
      }
      if (drapes && t - t0 < 6000) drapes.draw({ open: o + (1 - o) * smooth(range(p, 0.02, 0.7)), time: t, wind: 1 });
    });
    if (shots.length > 1 && !reduced) setInterval(() => { if (!seen || document.hidden) return; const n = (cur + 1) % shots.length, im = $('img', shots[n]); if (im.dataset.src) { const so = $('source', shots[n]); so.srcset = so.dataset.srcset; im.srcset = im.dataset.srcset; im.src = im.dataset.src; delete im.dataset.src; } im.decode().catch(() => {}).then(() => { shots[cur].classList.remove('on'); shots[n].classList.add('on'); cur = n; }); }, 6500);
  }
}

/* ---------- the flower that opens as you scroll ---------- */
{
  const sec = $('.bloom');
  if (sec) {
    const cv = $('canvas', sec), lines = $$('.bloom-step', sec); let flower, made = false;
    const make = () => { if (made) return; made = true; flower = createFlower(cv); };
    new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { make(); io.disconnect(); } }), { rootMargin: '60% 0px' }).observe(sec);
    drive(sec, (p, t) => {
      make();
      const wide = innerWidth > 860 || innerWidth > innerHeight * 1.2, b = smooth(range(p, 0.0, 0.62)), shed = range(p, 0.84, 1) * 0.55;
      flower?.draw({ bloom: reduced ? 1 : b, shed: reduced ? 0 : shed, time: reduced ? 0 : t, spin: 0.3 + p * 1.1 + (reduced ? 0 : Math.sin(t * 0.25) * 0.04), tilt: lerp(0.5, 1.02, b), size: (wide ? 1 : 0.62) * (reduced ? 0.96 : lerp(1.55, 1.18, b)), x: wide ? (reduced ? 0.56 : 0.46) : 0, y: wide ? lerp(-0.06, 0.04, b) : 0.42 });
      const n = Math.min(lines.length - 1, Math.floor(range(p, 0.04, 0.9) * lines.length));
      if (lines._n !== n) { lines._n = n; lines.forEach((l, i) => l.classList.toggle('on', i === n)); }
    }, { always: !reduced });
  }
}

/* ---------- services ---------- */
const reel = $('.s-reel');
if (reel) {
  const track = $('.reel-track', reel), cards = $$('.reel-card', reel), ims = cards.map((c) => $('img', c));
  drive(reel, (p) => {
    const vw = innerWidth, k = range(p, 0.02, 0.98), travel = Math.max(0, track.offsetLeft + track.scrollWidth - vw + vw * 0.04);
    track.style.transform = `translate3d(${(-k * travel).toFixed(1)}px,0,0)`;
    if (reduced) return;
    const pos = cards.map((c) => (c.offsetLeft + c.offsetWidth / 2 - k * travel - vw / 2) / vw);
    pos.forEach((o, i) => { ims[i].style.transform = `translate3d(${(o * -5).toFixed(2)}%,0,0) scale(1.12)`; });
  });
}
$$('.s-drape .veil').forEach((el, i) => drive(el, (p) => { const o = reduced ? 1 : easeInOut(range(p, 0.1 + i * 0.05, 0.42 + i * 0.05)); el.style.setProperty('--o', o.toFixed(4)); }, { mode: 'pass' }));
const sky = $('.s-sky');
if (sky) {
  const plane = $('.sky-plane', sky);
  drive($('.sky-stage', sky), (p) => { const k = easeOut(range(p, 0.05, 0.62)); plane.style.transform = reduced ? '' : `rotateX(${lerp(-68, 0, k).toFixed(2)}deg) translate3d(0,0,${lerp(-120, 0, k).toFixed(1)}px)`; plane.style.opacity = reduced ? '' : lerp(0.25, 1, k).toFixed(3); }, { mode: 'pass' });
}
$$('.ring').forEach((ring) => {
  const wheel = $('.ring-wheel', ring), items = $$('.ring-item', ring), N = items.length; if (!N) return;
  let a = 0, v = 0, drag = null, auto = 0, R = 0;
  const size = () => { R = (items[0].offsetWidth * 1.1) / 2 / Math.tan(Math.PI / N); items.forEach((el, i) => { el.style.transform = `rotateY(${(360 / N) * i}deg) translateZ(${R}px)`; }); };
  size(); addEventListener('resize', size);
  ring.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, a, m: 0, lx: e.clientX, t: e.timeStamp, id: e.pointerId }; });
  addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6 && !drag.m) { drag.m = 1; ring.classList.add('dragging'); } if (!drag.m) return; const k = 57.3 / R; a = drag.a + dx * k; v = ((e.clientX - drag.lx) * k) / Math.max(1, e.timeStamp - drag.t) * 16; drag.lx = e.clientX; drag.t = e.timeStamp; });
  const end = () => { if (!drag) return; if (drag.m) { items.forEach((i) => (i.dataset.dragged = 1)); setTimeout(() => items.forEach((i) => delete i.dataset.dragged), 60); } drag = null; ring.classList.remove('dragging'); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  ring.addEventListener('dragstart', (e) => e.preventDefault());
  ring.addEventListener('focusin', (e) => { const i = items.indexOf(e.target.closest('.ring-item')); if (i >= 0 && e.target.matches(':focus-visible')) { a = (-360 / N) * i - auto; v = 0; } });
  let prev = null;
  drive(ring, (p) => {
    if (prev !== null && !drag && !reduced) a += (p - prev) * -150; prev = p;
    if (!drag) { a += v; v *= 0.94; if (!reduced) a -= 0.035; }
    wheel.style.transform = `translateZ(${-R}px) rotateY(${a.toFixed(3)}deg)`;
    items.forEach((el, i) => { const d = Math.cos(((360 / N) * i + a) * Math.PI / 180); el.style.setProperty('--shade', (0.62 * (1 - smooth(clamp(d)))).toFixed(3)); el.style.visibility = d < -0.15 ? 'hidden' : ''; });
  }, { mode: 'pass', always: true });
});
const cols = $('.s-cols');
if (cols) { const cs = $$('.col', cols); drive(cols, (p) => { if (reduced) return; cs.forEach((c, i) => { const d = i % 2 ? 1 : -1, room = Math.max(0, c.scrollHeight - c.parentElement.clientHeight); c.style.transform = `translate3d(0,${(-(d > 0 ? 1 - p : p) * room).toFixed(1)}px,0)`; }); }, { mode: 'pass' }); }
$$('.s-wall .tile').forEach((el, i) => drive(el, (p) => { const k = reduced ? 1 : easeOut(range(p, 0.02 + (i % 4) * 0.03, 0.34 + (i % 4) * 0.03)); el.style.transform = k >= 1 ? '' : `rotateY(${lerp(i % 2 ? 78 : -78, 0, k).toFixed(2)}deg)`; el.style.opacity = clamp(k * 1.6).toFixed(3); }, { mode: 'pass' }));

/* ---------- portfolio with filters ---------- */
{
  const pf = $('.portfolio');
  if (pf) {
    const grid = $('.masonry', pf), chips = $$('.chip', pf), more = $('.more', pf), full = pf.dataset.full === '1', STEP = full ? 48 : 24;
    let list = [], shown = 0, busy = 0;
    const tile = (p, k) => { const s = Math.round((50 * p.h) / p.w) + 2; return `<a class="ph" style="--s:${s};--t:${p.tint};--d:${k % 12}" href="${root}${p.video ? `video/${p.c}/${p.i}.mp4` : `photos/${p.c}/${p.i}-l.webp`}" data-photo="${p.c}/${p.i}"><img src="${thumb(p)}" alt="${p.alt.replace(/"/g, '&quot;')}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">${p.video ? `<span class="play">${clock(p.video)}</span>` : ''}</a>`; };
    const add = () => { const next = list.slice(shown, shown + STEP); grid.insertAdjacentHTML('beforeend', next.map((p, k) => tile(p, shown + k)).join('')); shown += next.length; more.hidden = shown >= list.length; $('.pf-count', pf).textContent = tally(list); };
    const pick = async (slug, push) => {
      const me = ++busy; chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.slug === slug));
      try {
        const want = slug === 'all' ? cats.map((c) => c.slug) : [slug], sets = await Promise.all(want.map(async (s) => unpack(s, await loadCategory(s))));
        if (me !== busy) return; const first = !grid._set; if (!first && !reduced) await grid.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished;
        if (me !== busy) return; list = slug === 'all' ? mix(unique(sets)) : sets[0]; grid._set = list; grid.replaceChildren(); shown = 0; add(); grid.getAnimations().forEach((a) => a.cancel());
        const link = $('.pf-all', pf); if (link) link.href = slug === 'all' ? `${root}portfolio/` : `${root}portfolio/?c=${slug}`;
        if (push && full) history.replaceState(null, '', slug === 'all' ? location.pathname : `?c=${slug}`);
      } catch { $('.pf-count', pf).textContent = 'This gallery could not be loaded. Please try again.'; }
    };
    chips.forEach((c) => (c.onclick = () => pick(c.dataset.slug, true)));
    if (full) { // watching again after each batch makes the observer report afresh, so jumping to the end keeps loading
      const io = new IntersectionObserver((es) => { if (es.at(-1).isIntersecting && shown && shown < list.length) { add(); io.unobserve(more); io.observe(more); } }, { rootMargin: '900px' }); io.observe(more); $('button', more).onclick = add;
    }
    const first = full && new URLSearchParams(location.search).get('c'); const go = () => pick(cats.some((c) => c.slug === first) ? first : 'all');
    if (full) go(); else new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '800px' }).observe(pf);
  }
}

/* ---------- invitation cards: a card taller than the window waits until its last line has been seen ---------- */
$$('.card').forEach((c) => new ResizeObserver(() => c.style.setProperty('--h', `${c.offsetHeight}px`)).observe(c));

/* ---------- mailing list ---------- */
{
  const f = $('.sub');
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault(); const note = $('.sub-note', f), btn = $('button', f); if (f.elements._honey.value) return;
    btn.disabled = true; note.textContent = 'Sending…';
    try {
      const r = await fetch(f.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))) }), j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) !== 'true') throw new Error(r.status);
      f.reset(); note.textContent = 'Thank you. You are on the list.';
    } catch { note.textContent = 'That did not go through. Please try again, or email us.'; } finally { btn.disabled = false; }
  });
}

/* ---------- enquiry form ---------- */
{
  const f = $('.enquiry');
  if (f) {
    const note = $('.form-note', f), btn = $('button[type=submit]', f), label = btn.textContent, d = f.elements['Event date'];
    const now = new Date(); if (d) d.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const fields = () => [...new FormData(f)].filter(([k, v]) => !k.startsWith('_') && String(v).trim());
    const bad = (el) => { const m = $(`#${el.id}-e`); const msg = el.validity.valid ? '' : el.validity.valueMissing ? el.dataset.need : el.validity.typeMismatch || el.validity.patternMismatch ? el.dataset.bad : el.validity.rangeUnderflow ? 'Choose a date from today onwards.' : el.validationMessage; if (m) m.textContent = msg; el.setAttribute('aria-invalid', !!msg); return msg; };
    f.noValidate = true;
    f.addEventListener('focusout', (e) => { if (e.target.id && (e.target.value || e.target.getAttribute('aria-invalid') === 'true')) bad(e.target); });
    f.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') bad(e.target); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const els = $$('input[id],select[id],textarea[id]', f), wrong = els.filter((x) => bad(x)); if (wrong.length) { wrong[0].focus(); return; }
      if (f.elements._honey.value) return;
      btn.disabled = true; btn.textContent = 'Sending…'; note.className = 'form-note'; note.textContent = '';
      const fd = new FormData(f), data = Object.fromEntries(fd); data['Design requirements'] = fd.getAll('Design requirements').join(', '); data._replyto = data.Email; data._subject = `Consultation inquiry from ${data.Name}`;
      try {
        const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
        const r = await fetch(f.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: c.signal }); clearTimeout(t);
        const j = await r.json().catch(() => ({})); if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || r.status);
        f.classList.add('sent'); note.classList.add('good'); note.textContent = `Thank you, ${data.Name.trim().split(/\s+/)[0]}. Your inquiry has been sent to Choice Floral Design.`; f.reset(); note.focus();
      } catch {
        const body = fields().map(([k, v]) => `${k}: ${v}`).join('\n'); note.classList.add('bad');
        note.innerHTML = 'Your inquiry was not sent. Nothing you typed is lost: <a></a> and press send, or call <a></a>.';
        const [a, c] = $$('a', note); c.textContent = f.dataset.tel; c.href = `tel:${f.dataset.tel.replace(/[^+\d]/g, '')}`; a.textContent = 'open it as an email'; a.href = `mailto:${f.dataset.to}?subject=${encodeURIComponent(data._subject)}&body=${encodeURIComponent(body)}`; note.focus();
      } finally { btn.disabled = false; btn.textContent = label; }
    });
  }
}

/* ---------- closing wordmark spans the page ---------- */
$$('.fit').forEach((el) => { const fit = () => { el.style.fontSize = '100px'; const w = el.parentElement.clientWidth; el.style.fontSize = `${(100 * w) / el.offsetWidth}px`; }; fit(); document.fonts.ready.then(fit); new ResizeObserver(fit).observe(el.parentElement); });
