// The first-person walkthrough: a film that takes over at the front door and plays while the page rests there.
import MARKS from './tour.json';
import { clamp, range, smooth } from './parts.js';

export const HOLD = 0.785; // where on the house stage the page rests
const $ = (s) => document.querySelector(s);

export function makeTour({ still, plain }) {
  const box = $('#tour'), v = $('#walk'), play = $('#tplay'), name = $('#tname'), segs = $('#tsegs'), { seconds, rooms } = MARKS, end = (i) => rooms[i + 1]?.[1] ?? seconds;
  let asked = false, dead = false, wants = !still, shown = -1, on = false, room = -1, ready = 0, idle = 0, last = 0;
  const load = () => { if (asked) return; asked = true; v.src = innerWidth / innerHeight < 0.9 ? './tour/walk-tall.mp4' : './tour/walk.mp4'; v.preload = 'auto'; v.load(); };
  v.addEventListener('error', () => { if (asked) dead = true; }); // no film: the 3D camera walks in by itself
  if (plain) { load(); v.controls = true; return { step: () => 0 }; }

  segs.innerHTML = rooms.map(([n], i) => `<button type="button" data-i="${i}" title="${n}" aria-label="${n}"></button>`).join('');
  const bars = [...segs.children]; bars.forEach((b, i) => b.style.setProperty('--w', (end(i) - rooms[i][1]).toFixed(1)));
  // an interrupted start is only a pause or a jump; anything else means the browser wants a tap first
  const go = () => { v.play().catch((e) => { if (e.name === 'NotAllowedError') { wants = false; label(); } }); };
  const label = () => { play.textContent = v.ended ? 'Walk again' : wants ? 'Pause' : 'Play'; };
  play.addEventListener('click', () => { if (v.ended) { v.currentTime = 0; wants = true; go(); } else { wants = !wants; if (wants) go(); else v.pause(); } label(); });
  segs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; v.currentTime = rooms[b.dataset.i][1] + 0.05; if (!still) { wants = true; go(); } label(); });
  v.addEventListener('ended', label); v.addEventListener('playing', label); label();

  /** p is the house stage's scroll position, or -1 when it is off screen. Returns how much of the picture the film covers. */
  return { step(p) {
    if (p > 0.3) load();
    if (!asked || dead || v.readyState < 2) { if (ready < 1 || dead) ready = 0; } else ready = Math.min(1, ready + Math.min(0.2, (performance.now() - last) / 500)); // arrives gently even if it loads late
    last = performance.now();
    const k = dead || p < 0 ? 0 : ready * smooth(range(p, 0.745, 0.768)) * (1 - smooth(range(p, 0.835, 0.862)));
    if (k !== shown) { shown = k; box.style.opacity = k; box.style.visibility = k > 0.004 ? 'visible' : 'hidden'; box.style.pointerEvents = k > 0.5 ? 'auto' : 'none'; v.style.transform = p < HOLD ? `scale(${(1.12 - k * 0.12).toFixed(4)})` : ''; }
    const now = k > 0.6; if (now !== on) { on = now; if (on && wants && !v.ended) go(); else v.pause(); } else if (on && wants && v.paused && !v.ended && !v.seeking && v.readyState > 2 && ++idle > 20) { idle = 0; go(); }
    if (k > 0) { const t = v.currentTime, i = Math.max(0, rooms.findLastIndex((r) => r[1] <= t + 0.01)); if (i !== room) { room = i; name.textContent = rooms[i][0]; } bars.forEach((b, j) => b.style.setProperty('--k', `${(clamp((t - rooms[j][1]) / (end(j) - rooms[j][1])) * 100).toFixed(1)}%`)); }
    return k;
  } };
}
