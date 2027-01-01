/** Interleaves several galleries evenly, so the mixed view never shows a long run of one service. */
export function mix(sets) {
  const live = sets.filter((s) => s.length), at = live.map(() => 0), total = live.reduce((n, s) => n + s.length, 0), out = [];
  while (out.length < total) {
    let best = -1, low = Infinity;
    live.forEach((s, j) => { const f = (at[j] + 0.5) / s.length; if (at[j] < s.length && f < low) { low = f; best = j; } });
    out.push(live[best][at[best]++]);
  }
  return out;
}
/** Drops repeats across galleries: pipe and drape and ceiling draping share one album. */
export function unique(sets) { const seen = new Set(); return sets.map((s) => s.filter((p) => { const k = p.id ?? p.i; return !seen.has(k) && seen.add(k); })); }
/** "313 photographs and 28 videos" */
export function tally(list) {
  const v = list.filter((p) => p.video).length, n = list.length - v, say = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  return [n && say(n, 'photograph'), v && say(v, 'video')].filter(Boolean).join(' and ');
}
