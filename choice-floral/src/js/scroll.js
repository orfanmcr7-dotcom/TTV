// One animation loop for the whole page. Lenis smooths the wheel; each pinned section reads its own position.
import Lenis from 'lenis';
import { clamp, reduced } from './gl.js';
const subs = new Set();
export let lenis = null;
export function start() {
  if (!reduced) lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.95 });
  const loop = (t) => { lenis?.raf(t); subs.forEach((f) => f(t)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
export const onFrame = (f) => (subs.add(f), () => subs.delete(f));
/** Calls render(p) while `el` is on screen. mode 'pin': 0..1 through a tall section with a sticky child. mode 'pass': 0 entering from below, 1 gone off the top. */
export function drive(el, render, { mode = 'pin', always = false } = {}) {
  let last = -9;
  return onFrame((t) => {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < -60 || r.top > vh + 60) return;
    const p = mode === 'pin' ? clamp(-r.top / Math.max(1, r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
    if (!always && Math.abs(p - last) < 0.00005) return;
    last = p; render(p, t / 1000, r);
  });
}
export function glide(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (!lenis) return el.scrollIntoView();
  // if the page changed length on the way, settle exactly on the target
  lenis.scrollTo(el, { duration: 1.5, onComplete: () => { if (Math.abs(el.getBoundingClientRect().top) > 4) lenis.scrollTo(el, { duration: 0.5 }); } });
}
