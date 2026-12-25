// The room designer: what the visitor does, what is remembered, and the panel that shows it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CATALOG, COLOURS, FINISHES, GROUPS, model, slots as slotsOf, MADE } from './furniture.js';
import { scan, onArrive } from './real.js';
import { ROOMS, START, LOOKS } from './rooms.js';
import { SIZES, reach, roomOf } from './plan.js';
import { clamp, lerp } from './parts.js';

const KEY = 'ttv-rooms-2', $ = (s, el = document) => el.querySelector(s), rad = Math.PI / 180;
const $$ = (el) => [...el.querySelectorAll('button:not(:disabled)')];
const UP = new THREE.Vector3(0, 1, 0);
let nextId = 1;
const starting = (room) => START[room].map(([t, x, z, r, c, f]) => ({ id: nextId++, room, t, x, z, r, c: c ?? CATALOG[t].c, f: f ?? CATALOG[t].f, s: 1 }));
const fresh = () => ROOMS.flatMap((r) => starting(r.id));

/* ---------- fitting things in a room */
const quad = (x, z, w, d, r) => { const c = Math.cos(r * rad), s = Math.sin(r * rad); return { x, z, u: [c, -s], v: [s, c], w: w / 2, d: d / 2 }; };
const quadOf = (p) => quad(p.x, p.z, CATALOG[p.t].w * SIZES[p.s] - 0.05, CATALOG[p.t].d * SIZES[p.s] - 0.05, p.r);
function hit(a, b) { const dx = b.x - a.x, dz = b.z - a.z; for (const [x, z] of [a.u, a.v, b.u, b.v]) { const span = (q) => q.w * Math.abs(q.u[0] * x + q.u[1] * z) + q.d * Math.abs(q.v[0] * x + q.v[1] * z); if (Math.abs(dx * x + dz * z) >= span(a) + span(b)) return false; } return true; }
const solid = (p) => { const c = CATALOG[p.t]; return !c.rug && !c.wall && !c.hang && !c.small; };
export function fits(p, list, walls) {
  const c = CATALOG[p.t], r = roomOf(p.room);
  if (c.wall) { // wall pieces: not over a window or a door, not over each other
    const side = p.r % 180 === 0 ? 'x' : 'z', at = side === 'x' ? (p.r === 0 ? r.z0 : r.z1) : p.r === 90 ? r.x0 : r.x1, u = side === 'x' ? r.cx + p.x : r.cz + p.z, h = (c.w * SIZES[p.s]) / 2;
    if (walls.some((w) => w.axis === side && w.at === at && w.ops.some((o) => u + h > w.a + o.a && u - h < w.a + o.b))) return false;
    return !list.some((q) => q.id !== p.id && q.room === p.room && CATALOG[q.t].wall && q.r === p.r && hit(quadOf(p), quadOf(q)));
  }
  if (!solid(p)) return true;
  const a = quadOf(p);
  if ((r.blocked || []).some(([x, z, w, d]) => hit(a, quad(x + w / 2 - r.cx, z + d / 2 - r.cz, w, d, 0)))) return false;
  return !list.some((q) => { if (q.id === p.id || q.room !== p.room || !solid(q)) return false; const o = CATALOG[q.t]; if ((c.chair && o.table) || (c.table && o.chair)) return false; return hit(a, quadOf(q)); });
}
/** Keep a piece inside its room; hang wall pieces on the nearest wall. */
export function settle(p) {
  const c = CATALOG[p.t], r = roomOf(p.room);
  if (c.wall) {
    const h = (c.w * SIZES[p.s]) / 2 + 0.1, d = [[p.z + r.hd, 0], [r.hd - p.z, 180], [p.x + r.hw, 90], [r.hw - p.x, 270]].sort((a, b) => a[0] - b[0])[0][1];
    p.r = d; if (d % 180 === 0) { p.x = clamp(p.x, h - r.hw, r.hw - h); p.z = (d ? 1 : -1) * (r.hd - 0.09); } else { p.z = clamp(p.z, h - r.hd, r.hd - h); p.x = (d === 90 ? -1 : 1) * (r.hw - 0.09); } return p;
  }
  const [w, d] = reach(p), g = 0.09; p.x = clamp(p.x, Math.min(0, w + g - r.hw), Math.max(0, r.hw - w - g)); p.z = clamp(p.z, Math.min(0, d + g - r.hd), Math.max(0, r.hd - d - g)); return p;
}

export function makeStudio({ plan, canvas, cam, still, onOpen, onClose, onQuote, snapshot }) {
  const el = $('#studio'), body = $('#s-body'), say = $('#s-say');
  let list = fresh(), open = false, room = 'living', chosen = null, eye = false, night = false, group = null, back = [], ahead = [], touched = new Set();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s?.list) && s.list.every((p) => CATALOG[p.t] && START[p.room] && COLOURS[p.c] && FINISHES[p.f] && SIZES[p.s] && [p.x, p.z, p.r].every(Number.isFinite))) { list = s.list.map((p) => ({ ...p, id: nextId++ })); touched = new Set(s.touched); } } catch { /* a private window has no memory, and that is fine */ }
  for (const p of list) settle(p);
  plan.sync(list, { instant: true }); plan.open(null, false);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ list, touched: [...touched] })); } catch { /* as above */ } };
  const piece = () => list.find((p) => p.id === chosen), pack = () => JSON.stringify({ list, touched: [...touched] });
  const tell = (t) => { say.textContent = ''; requestAnimationFrame(() => { say.textContent = t; }); clearTimeout(tell.t); tell.t = setTimeout(() => { say.textContent = ''; }, 3600); };

  /** Every change goes through here, so every change can be undone. */
  function change(fn, r = room) { const was = pack(); if (fn() === false) return false; const now = pack(); if (now === was) return true; back.push(was); if (back.length > 80) back.shift(); ahead = []; touched.add(r); commit(); return true; }
  function commit() { save(); plan.sync(list); draw(); }
  function restore(from, to) { const s = from.pop(); if (!s) return; to.push(pack()); const d = JSON.parse(s); list = d.list; touched = new Set(d.touched); if (!piece()) pick(null, true); commit(); }
  const undo = () => restore(back, ahead), redo = () => restore(ahead, back);

  function pick(id, quiet) { chosen = id; plan.choose(id); if (!quiet) { draw(); if (id) body.scrollTop = 0; } }
  const NO = 'That doesn’t fit there. Something is in the way.';
  function edit(fn) { const p = piece(); if (!p) return; change(() => { const q = fn({ ...p }); settle(q); if (!fits(q, list, plan.walls)) { const f = freeSpot(q, 1.2); if (!f) { tell(NO); return false; } Object.assign(q, f); } Object.assign(p, q); }); }
  function freeSpot(p, limit = 9) {
    const r = roomOf(p.room), best = [];
    if (CATALOG[p.t].wall) { for (const turn of [[0, -1], [-1, 0], [1, 0], [0, 1]]) for (let i = 0; i <= 24; i++) { const u = (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 12, q = settle({ ...p, x: turn[0] ? turn[0] * r.hw : u * r.hw, z: turn[1] ? turn[1] * r.hd : u * r.hd }); if (fits(q, list, plan.walls)) return q; } return null; }
    for (let x = -r.hw; x <= r.hw; x += 0.2) for (let z = -r.hd; z <= r.hd; z += 0.2) { const d = Math.hypot(x - p.x, z - p.z); if (d <= limit) best.push([d, x, z]); }
    best.sort((a, b) => a[0] - b[0]); for (const [, x, z] of best) { const q = settle({ ...p, x, z }); if (fits(q, list, plan.walls)) return q; } return null;
  }
  function add(t) { let id = null; const c = CATALOG[t]; change(() => { const q = freeSpot({ id: nextId++, room, t, x: 0, z: 0, r: 0, c: c.c, f: c.f, s: 1 }); if (!q) { tell('No space left for that. Move or remove something first.'); return false; } list.push(q); id = q.id; }); if (id) { pick(id); tell(`${c.name} added.`); } }
  const actions = {
    turn: () => edit((p) => (CATALOG[p.t].wall ? p : { ...p, r: (p.r + 45) % 360 })), turnback: () => edit((p) => (CATALOG[p.t].wall ? p : { ...p, r: (p.r + 315) % 360 })),
    remove: () => { const p = piece(); if (!p) return; pick(null, true); change(() => { list = list.filter((q) => q !== p); }); tell(`${CATALOG[p.t].name} removed. Undo brings it back.`); },
    copy: () => { const p = piece(); let id; if (p) change(() => { const q = freeSpot({ ...p, id: nextId++ }); if (!q) { tell('No space left for another one.'); return false; } list.push(q); id = q.id; }); if (id) pick(id); },
    swap: () => { const p = piece(), same = Object.keys(CATALOG).filter((k) => CATALOG[k].group === CATALOG[p.t].group && CATALOG[k].wall === CATALOG[p.t].wall && CATALOG[k].rug === CATALOG[p.t].rug && CATALOG[k].hang === CATALOG[p.t].hang), i = same.indexOf(p.t); if (same.length < 2) return tell('There’s only one of these.'); change(() => { for (let k = 1; k < same.length; k++) { let q = settle({ ...p, t: same[(i + k) % same.length] }); if (!fits(q, list, plan.walls)) q = freeSpot(q, 1); if (q) { Object.assign(p, q); return true; } } tell('Nothing else fits in that spot.'); return false; }); },
    done: () => pick(null), undo, redo, exit: () => close(),
    reset: () => { change(() => { list = [...list.filter((p) => p.room !== room), ...starting(room).map(settle)]; }); touched.delete(room); save(); pick(null); tell(`${roomOf(room).name} is back to how it started. Undo brings yours back.`); },
    clear: () => { pick(null, true); change(() => { list = list.filter((p) => p.room !== room); }); tell('Room emptied. Undo brings it all back.'); },
    eye: () => { eye = !eye; enter(room); }, night: () => { night = !night; plan.evening(night); draw(); },
    picture: () => snapshot((ok) => tell(ok ? 'Picture saved to your downloads.' : 'Your browser blocked the picture. A screenshot works too.')),
    quote: () => { close(); onQuote(); },
  };

  /* ---------- the panel */
  const btn = (act, label, extra = '') => `<button type="button" data-act="${act}" ${extra}>${label}</button>`;
  const dots = (set, kind, on, made) => `<div class="dots" role="group" aria-label="${kind === 'c' ? 'Colour' : 'Finish'}">${set.map(([n, h], i) => !h && !made ? '' : `<button type="button" data-${kind}="${i}" aria-pressed="${i === on}" aria-label="${n}" title="${n}" ${h ? `style="--c:${h}"` : 'class="made"'}></button>`).join('')}</div>`;
  function draw() {
    if (!open) return; const p = piece(), r = room && roomOf(room), keep = document.activeElement?.closest?.('#studio') ? [...document.activeElement.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${a.value}"]`)[0] : null;
    $('#s-rooms').innerHTML = [['', 'Whole house'], ...ROOMS.map((q) => [q.id, q.name])].map(([id, n]) => `<button type="button" data-room="${id}" aria-pressed="${id === (room || '')}">${n}</button>`).join('');
    $('#s-tools').innerHTML = btn('undo', 'Undo', back.length ? '' : 'disabled') + btn('redo', 'Redo', ahead.length ? '' : 'disabled') + (room ? btn('eye', eye ? 'See from above' : 'Stand inside') : '') + btn('night', night ? 'Daytime' : 'Evening') + btn('picture', 'Save picture');
    let h = '';
    if (!room) h = `<h2>Pick a room</h2><p>Tap a room in the house, or choose one above. Everything in it can be moved, recoloured, swapped or removed.</p>${touched.size ? `<p>You’ve changed ${touched.size} of ${ROOMS.length} rooms.</p>` : ''}`;
    else if (p) {
      const c = CATALOG[p.t], slots = slotsOf(p.t);
      h = `<div class="s-head"><h2>${c.name}</h2>${btn('done', 'Done')}</div><p>${c.wall ? 'Drag it along the walls.' : c.small ? 'Drag it anywhere. It sits on top of tables and cabinets.' : 'Drag it anywhere in the room.'}</p>
      <div class="acts">${c.wall ? '' : btn('turnback', 'Turn left') + btn('turn', 'Turn right')}${btn('swap', 'Swap style')}${btn('copy', 'Duplicate')}${btn('remove', 'Remove')}</div>
      ${slots.includes('A') ? `<h3>Colour: ${COLOURS[p.c][0]}</h3>${dots(COLOURS, 'c', p.c, c.file)}` : ''}${slots.includes('B') ? `<h3>Finish: ${FINISHES[p.f][0]}</h3>${dots(FINISHES, 'f', p.f, c.file)}` : ''}
      <h3>Size</h3><div class="acts">${['Small', 'Medium', 'Large'].map((n, i) => `<button type="button" data-s="${i}" aria-pressed="${i === p.s}">${n}</button>`).join('')}</div>`;
    } else {
      const here = list.filter((q) => q.room === room), g = group && r.wants.includes(group) ? group : group || r.wants[0], order = [...r.wants, ...GROUPS.filter((x) => !r.wants.includes(x))];
      h = `<h2>${r.name}</h2><p>${eye ? 'Drag to look around. Tap the floor to walk there.' : 'Tap any piece to change it. Drag it to move it.'}</p>
      <h3>Add furniture</h3><div class="tabs">${order.map((x) => `<button type="button" data-group="${x}" aria-pressed="${x === g}">${x}</button>`).join('')}</div>
      <div class="shop">${Object.entries(CATALOG).filter(([, c]) => c.group === g).map(([k, c]) => `<button type="button" data-add="${k}"><img alt="" width="96" height="96" src="${thumb(k)}"><span>${c.name}</span></button>`).join('')}</div>
      <h3>Recolour the whole room</h3><div class="looks">${LOOKS.map(([n, c], i) => `<button type="button" data-look="${i}"><i>${c.map((q) => `<b style="background:${COLOURS[q][1]}"></b>`).join('')}</i>${n}</button>`).join('')}</div>
      <h3>In this room</h3><div class="here">${here.map((q) => `<button type="button" data-pick="${q.id}">${CATALOG[q.t].name}</button>`).join('') || '<p>Nothing yet. Add something above.</p>'}</div>
      <div class="acts end">${btn('clear', 'Empty the room')}${btn('reset', 'Start this room over')}</div>`;
    }
    const st = body.scrollTop, tabs = $('.tabs', body)?.scrollLeft || 0; body.innerHTML = h; body.scrollTop = p ? Math.min(st, body.scrollHeight) : st; const nt = $('.tabs', body); if (nt) nt.scrollLeft = tabs;
    if (keep) $(keep, el)?.focus({ preventScroll: true });
  }

  /* little pictures of each piece, taken once by a second, tiny camera */
  const shots = {}, BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; let photo = null, soon = 0;
  onArrive(() => { if (open && !soon) soon = setTimeout(() => { soon = 0; body.querySelectorAll('[data-add] img').forEach((i) => { i.src = thumb(i.parentNode.dataset.add); }); }, 250); });
  function thumb(t) {
    if (shots[t]) return shots[t]; const f = CATALOG[t].file && scan(CATALOG[t].file); if (f && !f.scene && !f.failed) return BLANK;
    try {
      if (!photo) { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(192, 192, false); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.7; const l = new THREE.DirectionalLight('#fff', 3); l.position.set(3, 6, 5); s.add(l, new THREE.HemisphereLight('#fff', '#a99', 1.6)); photo = { r, s, c: new THREE.PerspectiveCamera(26, 1, 0.1, 60) }; }
      const m = model(t, CATALOG[t].c, CATALOG[t].f), b = new THREE.Box3().setFromObject(m), o = b.getBoundingSphere(new THREE.Sphere()); photo.s.add(m); const d = o.radius / Math.sin(13 * rad); photo.c.position.set(o.center.x + d * 0.42, o.center.y + d * 0.42, o.center.z + d * 0.8); photo.c.lookAt(o.center); photo.r.render(photo.s, photo.c); photo.s.remove(m); shots[t] = photo.r.domElement.toDataURL('image/webp', 0.8);
    } catch { shots[t] = BLANK; }
    return shots[t];
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act) actions[d.act](); else if ('room' in d) enter(d.room || null); else if (d.group) { group = d.group; draw(); } else if (d.add) add(d.add); else if (d.pick) pick(+d.pick);
    else if (d.c) edit((p) => ({ ...p, c: +d.c })); else if (d.f) edit((p) => ({ ...p, f: +d.f })); else if (d.s) edit((p) => ({ ...p, s: +d.s }));
    else if (d.look) { const [n, cs, wood, metal] = LOOKS[d.look]; change(() => { const seen = {}; list.filter((p) => p.room === room && p.t !== 'fireplace').forEach((p) => { const c = CATALOG[p.t]; seen[p.t] ??= Object.keys(seen).length; p.c = c.group === 'Kitchen' || c.group === 'Bath' ? (p.t === 'island' || p.t === 'vanity' ? cs[0] : cs[2]) : c.rug ? cs[1] : cs[seen[p.t] % 4]; p.f = c.group === 'Lighting' || c.f === 4 || c.f === 5 ? metal : c.f === 3 ? 3 : wood; }); }); tell(`${n} colours, all through the room.`); }
  });
  addEventListener('keydown', key);
  function key(e) {
    if (!open) return; const mod = e.ctrlKey || e.metaKey, p = piece();
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? redo() : undo(); } if (mod) return;
    if (e.key === 'Tab') { const f = $$(el); if (!f.length) return; const i = f.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (e.key === 'Escape') { e.preventDefault(); return p ? pick(null) : close(); }
    const step = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (p && step) { e.preventDefault(); change(() => { const q = settle({ ...p, x: p.x + step[0], z: p.z + step[1] }); if (!fits(q, list, plan.walls)) return false; Object.assign(p, q); }); }
    else if (p && e.key.toLowerCase() === 'r') actions.turn(); else if (p && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); actions.remove(); }
  }

  /* ---------- camera and pointer */
  const view = { yaw: 0.5, tilt: 0.86, zoom: 1, look: 0, pitch: -0.12, ex: 0, ez: 0 }, pos = new THREE.Vector3(), aim = new THREE.Vector3(), wantP = new THREE.Vector3(), wantA = new THREE.Vector3(); let fov = 36;
  function enter(id) { room = id; if (!id) eye = false; pick(null, true); const r = id && roomOf(id); if (r) { view.ex = 0; view.ez = r.hd * 0.72; view.look = 0; view.pitch = -0.14; if (id === 'foyer') { view.ex = 1; } } view.yaw = id ? 0.5 : 0.25; view.tilt = id ? 0.86 : 0.95; view.zoom = 1; plan.open(id, eye); draw(); if (id) tell(roomOf(id).name); }
  function target(W, H) {
    const r = room && roomOf(room), a = W / H;
    if (eye && r) { wantP.set(r.cx + view.ex, 1.62, r.cz + view.ez); wantA.set(wantP.x + Math.sin(view.look) * Math.cos(view.pitch), wantP.y + Math.sin(view.pitch), wantP.z - Math.cos(view.look) * Math.cos(view.pitch)); return a < 0.9 ? 74 : 62; }
    const size = r ? Math.hypot(r.hw, r.hd) : 19.5, d = (size / Math.sin(17 * rad)) * (r ? 1 : 0.82) * Math.max(1, (a < 0.9 ? 0.72 : 1.05) / Math.min(a, 1.05)) * view.zoom;
    wantA.set(r ? r.cx : 0, r ? 0.5 : 0, r ? r.cz : 1); wantP.set(wantA.x + Math.sin(view.yaw) * Math.cos(view.tilt) * d, wantA.y + Math.sin(view.tilt) * d, wantA.z + Math.cos(view.yaw) * Math.cos(view.tilt) * d); return 36;
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3(), bb = new THREE.Box3(), touches = new Map(); let drag = null, spread = 0;
  function aimRay(e) { const b = canvas.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(ndc, cam); }
  function under() {
    let best = null; const inv = new THREE.Matrix4(), r2 = new THREE.Ray(), v = new THREE.Vector3();
    for (const [id, o] of plan.things) { if (o.p.room !== room || o.pop < 0.9) continue; o.g.updateMatrixWorld(); let at = null; if (CATALOG[o.p.t].hang || CATALOG[o.p.t].table) { const h = ray.intersectObject(o.g, true)[0]; at = h?.point; } else { r2.copy(ray.ray).applyMatrix4(inv.copy(o.g.matrixWorld).invert()); at = r2.intersectBox(bb.copy(o.box).expandByScalar(0.03), v)?.clone().applyMatrix4(o.g.matrixWorld); } if (!at) continue; const d = at.distanceTo(ray.ray.origin) + (CATALOG[o.p.t].rug ? 0.4 : 0); if (!best || d < best.d) best = { id, d, at: at.clone() }; }
    return best;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!open || (e.pointerType === 'mouse' && e.button)) return; canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { if (drag?.id) finish(); drag = null; const [a, b] = [...touches.values()]; spread = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
    aimRay(e); const h = room && under(); drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    if (h) { const p = list.find((q) => q.id === h.id), r = roomOf(room); Object.assign(drag, { id: h.id, was: pack(), h: h.at.y, dx: h.at.x - r.cx - p.x, dz: h.at.z - r.cz - p.z }); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!open) return; if (!drag && !touches.size) { if (e.pointerType === 'mouse') { aimRay(e); canvas.style.cursor = room ? (under() ? 'grab' : '') : 'pointer'; } return; }
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { const [a, b] = [...touches.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) view.zoom = clamp(view.zoom * (spread / s), 0.45, 1.5); spread = s; return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    if (!drag.moved) { drag.moved = true; if (drag.id) { pick(drag.id); plan.lift(drag.id, true); canvas.style.cursor = 'grabbing'; } } drag.x = e.clientX; drag.y = e.clientY;
    if (drag.id) {
      const p = piece(), r = roomOf(room); if (!p) return; aimRay(e);
      if (CATALOG[p.t].wall) { const h = wallPoint(r); if (h) drop({ ...p, x: h[0], z: h[1] }); return; }
      ground.set(UP, -drag.h); if (!ray.ray.intersectPlane(ground, pt)) return;
      const x = pt.x - r.cx - drag.dx, z = pt.z - r.cz - drag.dz; drop({ ...p, x, z }) || drop({ ...p, x }) || drop({ ...p, z });
    } else if (eye) { view.look -= dx * 0.0042; view.pitch = clamp(view.pitch + dy * 0.0036, -0.9, 0.7); } else { view.yaw -= dx * 0.006; view.tilt = clamp(view.tilt + dy * 0.005, 0.35, 1.45); }
  });
  function drop(q) { settle(q); if (!fits(q, list, plan.walls)) return false; Object.assign(piece(), q); plan.sync(list); return true; }
  function wallPoint(r) { let best = null; for (const [n, c] of [[[0, 0, 1], -r.z0], [[0, 0, -1], r.z1], [[1, 0, 0], -r.x0], [[-1, 0, 0], r.x1]]) { ground.set(new THREE.Vector3(...n), c); if (ray.ray.direction.dot(ground.normal) >= 0) continue; if (!ray.ray.intersectPlane(ground, pt)) continue; const d = pt.distanceTo(ray.ray.origin); if (pt.x >= r.x0 - 0.05 && pt.x <= r.x1 + 0.05 && pt.z >= r.z0 - 0.05 && pt.z <= r.z1 + 0.05 && pt.y > -1 && (!best || d < best[2])) best = [pt.x - r.cx, pt.z - r.cz, d]; } return best; }
  function finish() { if (drag?.id) { plan.lift(drag.id, false); if (drag.moved && drag.was !== pack()) { back.push(drag.was); ahead = []; touched.add(room); commit(); } } canvas.style.cursor = ''; }
  const up = (e) => {
    touches.delete(e.pointerId); spread = 0; if (!drag) return; if (e.type === 'pointercancel') { finish(); drag = null; return; }
    if (!drag.moved) { if (drag.id) pick(drag.id); else { aimRay(e); const f = ray.intersectObjects(plan.floors)[0]; if (!room && f) enter(f.object.userData.room); else if (chosen) pick(null); else if (eye && f && f.object.userData.room === room) { const r = roomOf(room); view.ex = clamp(f.point.x - r.cx, 0.5 - r.hw, r.hw - 0.5); view.ez = clamp(f.point.z - r.cz, 0.5 - r.hd, r.hd - 0.5); } } }
    finish(); drag = null;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { if (!open) return; e.preventDefault(); view.zoom = clamp(view.zoom * Math.exp(e.deltaY * 0.0011), 0.45, 1.5); }, { passive: false });

  let returnTo = null;
  function show(id, from) { returnTo = from; open = true; el.hidden = false; document.documentElement.classList.add('editing'); pos.copy(cam.position); cam.getWorldDirection(aim).multiplyScalar(30).add(pos); plan.stage(1); enter(id); onOpen(); $('#s-rooms button[aria-pressed=true]')?.focus({ preventScroll: true }); }
  function close() { if (!open) return; open = false; eye = false; night = false; plan.evening(false); pick(null, true); plan.open(null, false); el.hidden = true; document.documentElement.classList.remove('editing'); canvas.style.cursor = ''; onClose(); returnTo?.focus?.({ preventScroll: true }); }

  return {
    show, close, get open() { return open; }, get touched() { return touched.size; },
    /** Move the camera one step towards where it should be. Returns true while it travels. */
    step(dt, W, H) {
      const f = target(W, H), k = still ? 1 : 1 - Math.exp(-dt * (drag && !drag.id ? 18 : 4.6)); const gap = pos.distanceTo(wantP) + aim.distanceTo(wantA) + Math.abs(fov - f) * 0.1; pos.lerp(wantP, k); aim.lerp(wantA, k); fov = lerp(fov, f, k); cam.position.copy(pos); cam.lookAt(aim); cam.fov = fov;
      const wide = W > 860; cam.setViewOffset(W, H, wide ? 190 : 0, wide ? -24 : H * 0.2, W, H); cam.updateProjectionMatrix(); plan.faceCamera(cam); return gap > 0.004;
    },
    /** The design in words, for the quote email. */
    summary() {
      if (!touched.size) return ''; const line = (r) => { const n = {}; for (const p of list) if (p.room === r) { const c = CATALOG[p.t], s = slotsOf(p.t), look = [s.includes('A') && COLOURS[p.c], s.includes('B') && FINISHES[p.f]].filter((q) => q && q[1]).map((q) => q[0].toLowerCase()).join(', '), k = look ? `${c.name} (${look})` : c.name; n[k] = (n[k] || 0) + 1; } return `${roomOf(r).name}: ${Object.entries(n).map(([k, v]) => (v > 1 ? `${v} x ${k}` : k)).join(', ') || 'empty'}`; };
      const t = ROOMS.filter((r) => touched.has(r.id)).map((r) => line(r.id)).join('\n'); return t.length > 1300 ? `${t.slice(0, 1300)}…` : t;
    },
    debug: { get list() { return list; }, fits: (p) => fits(p, list, plan.walls), change },
  };
}
