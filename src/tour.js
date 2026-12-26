// The first-person walkthrough: the visitor's scroll walks the camera through the house, forwards or back.
import MARKS from './tour.json';
import { clamp } from './parts.js';
import { makeReel, canReel } from './reel.js';

export const HOLD = 0.785; // where on the house stage the build rests while the walk takes over
export const WALK = [0.757, 0.845]; // the stretch of the stage, around that rest, that the walk covers
const $ = (s) => document.querySelector(s), FPS = 30;

/** scrollTo(walk 0..1), skip() and lost() belong to the page: go to a spot in the walk, leave it, and carry on without a film. */
export function makeTour({ still, touch, plain, scrollTo, skip, lost }) {
  const box = $('#tour'), v = $('#walk'), c = $('#reel'), play = $('#tplay'), name = $('#tname'), hint = $('#thint'), segs = $('#tsegs'), { seconds, rooms } = MARKS, end = (i) => rooms[i + 1]?.[1] ?? seconds;
  // big screens get full HD; phones, small screens and data savers get lighter films
  const link = navigator.connection ?? {}, px = Math.max(innerWidth, (innerHeight * 16) / 9) * devicePixelRatio;
  const url = (hd) => `./tour/walk${innerWidth / innerHeight < 0.9 ? '-tall' : hd && px > 1500 && !(touch && innerHeight < 500) && !link.saveData && !(link.downlink < 5) ? '-hd' : ''}.mp4`;
  const native = () => { v.src = url(); v.preload = 'auto'; v.controls = true; c.hidden = true; v.hidden = false; };
  if (plain) { native(); return { step: () => 0, plain: native }; }

  let film = null, dead = false, cur = 0, k = 0, shown = -1, room = -1, auto = -1, cut = false, lastGoal = -1, seen = false; // seen: a first picture has arrived
  // browsers without frame access scrub an ordinary video instead
  const scrub = () => {
    c.hidden = true; v.hidden = false; v.preload = 'auto'; v.addEventListener('error', gone); v.src = url(); v.load(); v.play().then(() => v.pause()).catch(() => {});
    film = { at(t) { if (v.readyState > 0 && !v.seeking && Math.abs(v.currentTime - t) > 0.5 / FPS) v.currentTime = Math.min(t, v.duration - 0.05); }, get ready() { return v.readyState > 1; }, get off() { return Math.abs(v.currentTime - cur) * FPS; } };
  };
  const gone = () => { if (dead) return; dead = true; stop(); lost(); };
  let hd = false; const reel = (big) => { const u = url(big); hd = u.includes('-hd'); film = makeReel(u, c, FPS, (why) => (hd ? reel(false) : why === 'decoder' ? scrub() : gone())); };
  const load = () => { if (film || dead) return; if (canReel()) reel(true); else scrub(); };

  segs.innerHTML = rooms.map(([n], i) => `<button type="button" data-i="${i}" title="${n}" aria-label="${n}"></button>`).join('');
  const bars = [...segs.children]; bars.forEach((b, i) => b.style.setProperty('--w', (end(i) - rooms[i][1]).toFixed(1)));
  const label = () => { play.textContent = auto >= 0 ? 'Pause' : 'Play'; }, stop = () => { if (auto >= 0) { auto = -1; label(); } };
  play.addEventListener('click', () => { auto = auto >= 0 ? -1 : lastGoal >= seconds - 0.5 ? 0 : Math.max(0, lastGoal); if (auto >= 0) scrollTo(auto / seconds); label(); });
  segs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const t = rooms[b.dataset.i][1] + 0.4; if (auto >= 0) auto = t; scrollTo(t / seconds); });
  $('#tskip').addEventListener('click', () => { stop(); skip(); });
  for (const n of ['wheel', 'touchmove']) addEventListener(n, stop, { passive: true }); addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End)/.test(e.key) || (e.key === ' ' && e.target.tagName !== 'BUTTON')) stop(); }); label();

  return { plain: native, get time() { return cur; }, get film() { return film; }, /** p: the stage's position, walk: how far through the house the scroll is (0..1), on: the stage is in view. Returns how much of the picture the film covers. */
    step(p, walk, on, dt) {
      if (on && p > 0.3) load(); if (dead || !film) return 0;
      if (auto >= 0) { if (!on || Math.abs(walk * seconds - auto) > 1) stop(); /* they took over */ else { auto = Math.min(seconds, auto + dt); scrollTo(auto / seconds); if (auto >= seconds) stop(); } }
      const goal = walk * seconds, leapt = lastGoal >= 0 && Math.abs(goal - lastGoal) > 9; lastGoal = goal;
      // the camera eases after the scroll; a leap across the house is a short dip to black, not a blur of rooms
      if (leapt && k > 0 && !still) cut = true;
      if (cut) { if (+c.style.opacity === 0 || k === 0) cur = goal; } else if (still) cur = goal; else { cur = k === 0 ? goal : cur + (goal - cur) * (1 - Math.exp(-dt * (touch ? 8 : 13))); if (Math.abs(goal - cur) < 0.004) cur = goal; }
      if (on && p > 0.3) film.at(cur);
      if (cut && cur === goal && film.off < 3) cut = false;
      const o = still ? (cut ? 0 : 1) : clamp((c.style.opacity === '' ? 1 : +c.style.opacity) + (cut ? -dt : dt) / 0.16); if (`${o}` !== c.style.opacity) c.style.opacity = v.style.opacity = o;
      // the film arrives and leaves on its own clock, so nobody can stop halfway between two pictures
      k = !on ? 0 : clamp(k + (walk > 0 && walk < 1 && (seen ||= film.ready) ? dt : -dt) / 0.45); const cover = k * k * (3 - 2 * k);
      if (hd && cover < 1) film.late = film.starved = 0; else if (hd && (film.late > 5 || film.starved > 1800)) { film.close(); reel(false); } // this device or connection cannot keep up with HD: carry on in the lighter film
      if (cover !== shown) { shown = cover; box.style.opacity = cover; box.style.visibility = cover > 0.004 ? 'visible' : 'hidden'; box.style.pointerEvents = cover > 0.5 ? 'auto' : 'none'; }
      if (cover > 0) { const i = Math.max(0, rooms.findLastIndex((r) => r[1] <= cur + 1)); if (i !== room) { room = i; name.textContent = rooms[i][0]; } hint.style.opacity = clamp((5 - cur) / 1.5); bars.forEach((b, j) => b.style.setProperty('--k', `${(clamp((cur - rooms[j][1]) / (end(j) - rooms[j][1])) * 100).toFixed(1)}%`)); }
      return cover;
    } };
}
