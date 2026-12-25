// The furnished ground floor: rooms, walls that drop when they are in the way, and every piece of furniture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, cells, clamp, lerp, outCubic } from './parts.js';
import { CATALOG, model, recolour, glow } from './furniture.js';
import { onArrive } from './real.js';
import { ROOMS, OPENINGS } from './rooms.js';

export const SIZES = [0.85, 1, 1.15];
const TALL = 2.9, HALF = 1.15, LOW = 0.1, THICK = 0.16, rad = Math.PI / 180;
export const roomOf = (id) => ROOMS.find((r) => r.id === id);
/** Half-extents of a piece on the floor, allowing for its turn. */
export function reach(p) { const c = CATALOG[p.t], s = SIZES[p.s], a = p.r * rad, w = (c.w * s) / 2, d = (c.d * s) / 2; return [Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d, Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d]; }

export function makePlan(small) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#fff', 70, 190);
  const hemi = new THREE.HemisphereLight('#ffffff', '#b9ac9c', 1.2), sun = new THREE.DirectionalLight('#fff3e0', 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target);
  const lamps = [0, 1].map(() => { const l = new THREE.PointLight('#ffb56b', 0, 11, 1.5); scene.add(l); return l; });
  const table = new THREE.Mesh(new THREE.CircleGeometry(240, 64), mat('#6d8a48', { tex: 'grass', scale: 1.3, pattern: 'lawn', roughness: 1, envMapIntensity: 0.4 })); table.rotation.x = -Math.PI / 2; table.position.y = -0.1; table.receiveShadow = true; scene.add(table);

  // floors
  const inner = new THREE.Group(); scene.add(inner);
  const floors = ROOMS.map((r) => {
    const g = new THREE.BoxGeometry(r.x1 - r.x0, 0.1, r.z1 - r.z0); g.translate(r.cx, -0.05, r.cz);
    const m = new THREE.Mesh(g, r.floor === 'tile' || r.floor === 'marble' ? mat(r.tint, { pattern: r.floor, roughness: 0.12, envMapIntensity: 0.9 }) : r.floor === 'carpet' ? mat(r.tint, { tex: 'terry', scale: 1.6, bump: 1.4, roughness: 1 }) : mat(r.tint, { tex: r.floor, bump: 0.7, roughness: 0.38 })); m.receiveShadow = true; m.userData.room = r.id; inner.add(m); return m;
  });
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(37, 0.2, 14), new THREE.MeshStandardMaterial({ color: '#f2f0ec', roughness: 1 })); ceiling.castShadow = ceiling.receiveShadow = true; ceiling.position.set(0, TALL + 0.095, 1); ceiling.visible = false; inner.add(ceiling);
  const stair = new THREE.Group(), tread = mat('#8f6844', { tex: 'oak', up: true }), riser = mat('#efece6'); inner.add(stair);
  for (let i = 0; i < 14; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2 * (i + 1) - 0.03, 0.3), riser); a.position.set(-2.32, (0.2 * (i + 1) - 0.03) / 2, 0.05 - i * 0.3); const b = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.035, 0.34), tread); b.position.set(-2.32, 0.2 * (i + 1) - 0.015, 0.07 - i * 0.3); a.castShadow = b.castShadow = a.receiveShadow = b.receiveShadow = true; stair.add(a, b); if (i % 2 === 0) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.85, 0.03), riser); q.position.set(-1.73, 0.2 * (i + 1) + 0.42, 0.05 - i * 0.3); stair.add(q); } }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.75), tread); rail.position.set(-1.73, 2.42, -1.9); rail.rotation.x = Math.atan2(2.6, 3.9); stair.add(rail);

  // walls: every room edge, split where another room meets it, each shared wall built once
  const segs = new Map();
  for (const r of ROOMS) for (const [axis, at, a, b] of [['x', r.z0, r.x0, r.x1], ['x', r.z1, r.x0, r.x1], ['z', r.x0, r.z0, r.z1], ['z', r.x1, r.z0, r.z1]]) {
    const cuts = new Set([a, b]); for (const o of ROOMS) for (const v of axis === 'x' ? [o.x0, o.x1] : [o.z0, o.z1]) if (v > a && v < b && (axis === 'x' ? o.z0 <= at && o.z1 >= at : o.x0 <= at && o.x1 >= at)) cuts.add(v);
    const xs = [...cuts].sort((p, q) => p - q); for (let i = 0; i < xs.length - 1; i++) { const k = [axis, at, xs[i], xs[i + 1]].join(); if (!segs.has(k)) segs.set(k, { axis, at, a: xs[i], b: xs[i + 1], rooms: [] }); segs.get(k).rooms.push(r.id); }
  }
  const walls = [...segs.values()].map((w) => {
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), HALF), clip = { clippingPlanes: [plane] };
    const ops = OPENINGS.filter((o) => o[0] === w.axis && o[1] === w.at && o[2] >= w.a - 0.01 && o[3] <= w.b + 0.01).map((o) => ({ a: o[2] - w.a, b: o[3] - w.a, y0: o[4], y1: o[5], kind: o[6] }));
    const len = w.b - w.a, turn = (g) => { if (w.axis === 'z') { g.rotateY(-Math.PI / 2); g.translate(w.at, 0, w.a); } else g.translate(w.a, 0, w.at); return g; };
    const bx = (x0, x1, y0, y1, d) => { const e0 = x0 < 0.001 ? THICK / 2 : 0, e1 = x1 > len - 0.001 ? THICK / 2 : 0, g = new THREE.BoxGeometry(x1 - x0 + (d === THICK ? e0 + e1 : 0), y1 - y0, d); g.translate((x0 + x1) / 2 + (d === THICK ? (e1 - e0) / 2 : 0), (y0 + y1) / 2, 0); return g; };
    const g = new THREE.Group(); inner.add(g);
    const body = new THREE.Mesh(turn(mergeGeometries(cells(len, TALL, ops).map((c) => bx(c[0], c[1], c[2], c[3], THICK)))), mat('#ece6dc', { tex: 'plaster', bump: 0.3, soft: 0.25, roughness: 0.95, ...clip })); body.castShadow = body.receiveShadow = true; g.add(body);
    const trims = [], panes = [];
    for (const o of ops) {
      for (const [a, b, c, d] of [[o.a, o.a + 0.06, o.y0, o.y1], [o.b - 0.06, o.b, o.y0, o.y1], [o.a, o.b, o.y1 - 0.06, o.y1]]) trims.push(bx(a, b, c, d, THICK + 0.05));
      if (o.kind === 'glass') { const n = Math.max(2, Math.round((o.b - o.a) / 0.95)); for (let i = 1; i < n; i++) { const x = o.a + ((o.b - o.a) * i) / n; trims.push(bx(x - 0.02, x + 0.02, o.y0, o.y1, 0.06)); } trims.push(bx(o.a, o.b, o.y0, o.y0 + 0.06, THICK + 0.05), bx(o.a, o.b, o.y0 + (o.y1 - o.y0) * 0.68, o.y0 + (o.y1 - o.y0) * 0.68 + 0.035, 0.06)); panes.push(bx(o.a, o.b, o.y0, o.y1, 0.02)); }
      if (o.kind === 'front') panes.push(null);
    }
    for (const [y0, y1, d] of [[0, 0.15, 0.035], [0.15, 0.165, 0.02], [TALL - 0.1, TALL, 0.09], [TALL - 0.15, TALL - 0.1, 0.04]]) for (const c of cells(len, 1, ops.filter((o) => o.y0 < y1 && o.y1 > y0).map((o) => ({ ...o, y0: 0, y1: 1 })))) trims.push(bx(c[0], c[1], y0, y1, THICK + d)); // skirting and cornice
    if (trims.length) { const t = new THREE.Mesh(turn(mergeGeometries(trims)), new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.6, ...clip })); t.castShadow = true; g.add(t); }
    const gl = panes.filter(Boolean); if (gl.length) g.add(new THREE.Mesh(turn(mergeGeometries(gl)), new THREE.MeshStandardMaterial({ color: '#bcd8e6', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false, ...clip })));
    if (panes.includes(null)) { const o = ops.find((q) => q.kind === 'front'), d = new THREE.Mesh(turn(bx(o.a + 0.06, o.b - 0.06, 0, o.y1 - 0.06, 0.07)), new THREE.MeshStandardMaterial({ color: '#c62738', roughness: 0.45, ...clip })); d.castShadow = true; g.add(d); }
    // the cut face, drawn dark like a section on a drawing
    const cap = {}, dark = new THREE.MeshStandardMaterial({ color: '#28344a', roughness: 0.9 });
    for (const y of [LOW, HALF, TALL]) { const c = new THREE.Mesh(turn(mergeGeometries(cells(len, 1, ops.filter((o) => o.y0 < y && o.y1 > y).map((o) => ({ ...o, y0: 0, y1: 1 }))).map((q) => bx(q[0], q[1], y, y + 0.012, THICK)))), dark); c.visible = false; g.add(c); cap[y] = c; }
    return { ...w, ops, plane, cap, to: HALF, mid: new THREE.Vector2(w.axis === 'x' ? (w.a + w.b) / 2 : w.at, w.axis === 'x' ? w.at : (w.a + w.b) / 2) };
  });

  // selection frame
  const ring = new THREE.Group(), red = new THREE.MeshBasicMaterial({ color: '#c62738' }), bars = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), red); ring.add(m); return m; }); ring.visible = false; inner.add(ring);
  const things = new Map(), leaving = []; let version = 0, active = null, eye = false, evening = 0, eveningTo = 0, staged = 1, chosen = null;

  function sync(list, { instant = false } = {}) {
    const keep = new Set();
    list.forEach((p, i) => {
      keep.add(p.id); let o = things.get(p.id); const room = roomOf(p.room);
      if (o && o.p.t !== p.t) { drop(o); things.delete(p.id); o = null; }
      if (!o) { o = { g: model(p.t, p.c, p.f), pop: instant ? 1 : 0, bump: 0, lift: 0, liftTo: 0, order: i, x: room.cx + p.x, z: room.cz + p.z, yaw: p.r * rad, size: SIZES[p.s] }; { const c = CATALOG[p.t]; if (c.file) o.box = new THREE.Box3(new THREE.Vector3(-c.w / 2, c.hang ? 2.89 - c.h : c.o.y || 0, -c.d / 2), new THREE.Vector3(c.w / 2, c.hang ? 2.89 : (c.o.y || 0) + c.h, c.d / 2)); else o.box = new THREE.Box3().setFromObject(o.g); } inner.add(o.g); things.set(p.id, o); }
      else if (o.c !== p.c || o.f !== p.f) { recolour(o.g, p.t, p.c, p.f); o.bump = 1; }
      o.p = { ...p }; o.c = p.c; o.f = p.f; o.tx = room.cx + p.x; o.tz = room.cz + p.z;
      let t = p.r * rad; while (t - o.yaw > Math.PI) t -= Math.PI * 2; while (t - o.yaw < -Math.PI) t += Math.PI * 2; o.tyaw = t; o.tsize = SIZES[p.s]; o.tbase = 0;
      if (CATALOG[p.t].small) for (const q of list) { const c = CATALOG[q.t]; if (!c.top || q.room !== p.room) continue; const a = q.r * rad, dx = p.x - q.x, dz = p.z - q.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a), k = SIZES[q.s]; if (Math.abs(u) < (c.w * k) / 2 && Math.abs(v) < (c.d * k) / 2) o.tbase = Math.max(o.tbase, c.top * k); }
      o.base ??= o.tbase;
    });
    for (const [id, o] of things) if (!keep.has(id)) { drop(o); things.delete(id); }
    version++;
  }
  const drop = (o) => { o.pop = Math.min(o.pop, 1); leaving.push(o); };

  /** One step of every animation. Returns true while anything is still moving. */
  function tick(dt, still) {
    let moving = false; const k = still ? 1 : 1 - Math.exp(-dt * 13), near = (a, b, e = 0.0015) => Math.abs(a - b) < e;
    for (const w of walls) { if (!near(w.plane.constant, w.to, 0.004)) { w.plane.constant = lerp(w.plane.constant, w.to, still ? 1 : 1 - Math.exp(-dt * 7)); moving = true; } else w.plane.constant = w.to + 0.002; for (const y in w.cap) w.cap[y].visible = +y === w.to && !(eye && w.to === TALL) && near(w.plane.constant, w.to, 0.03); }
    if (!near(evening, eveningTo)) { evening = lerp(evening, eveningTo, still ? 1 : 1 - Math.exp(-dt * 4)); moving = true; }
    for (const o of things.values()) {
      const show = !active || o.p.room === active ? 1 : 0;
      for (const [a, b] of [['x', 'tx'], ['z', 'tz'], ['yaw', 'tyaw'], ['size', 'tsize'], ['lift', 'liftTo'], ['base', 'tbase']]) if (!near(o[a], o[b])) { o[a] = lerp(o[a], o[b], k); moving = true; } else o[a] = o[b];
      if (o.pop !== show) { o.pop = still ? show : clamp(o.pop + (show ? 1 : -1.8) * dt * 2.4); moving = true; } if (o.bump > 0) { o.bump = still ? 0 : Math.max(0, o.bump - dt * 3); moving = true; }
      pose(o, staged < 1 ? clamp((staged * 1.32 - o.order / things.size) / 0.32) : 1);
    }
    for (let i = leaving.length - 1; i >= 0; i--) { const o = leaving[i]; o.pop = still ? 0 : o.pop - dt * 4; moving = true; if (o.pop <= 0) { inner.remove(o.g); leaving.splice(i, 1); } else pose(o, 1); }
    const o = things.get(chosen); ring.visible = !!o && o.pop > 0.5;
    if (o) { const c = CATALOG[o.p.t], w = c.w * o.size + 0.14, d = c.d * o.size + 0.14, t = 0.035; ring.position.set(o.x, 0.03, o.z); ring.rotation.y = o.yaw; [[0, -d / 2, w, t], [0, d / 2, w, t], [-w / 2, 0, t, d], [w / 2, 0, t, d]].forEach(([x, z, a, b], i) => { bars[i].position.set(x, 0, z); bars[i].scale.set(a, 0.02, b); }); }
    if (moving) version++; return moving;
  }
  function pose(o, stage) {
    const e = Math.min(o.pop, stage), b = e >= 1 ? 1 : e <= 0 ? 0.0001 : 1 + 2.2 * (e - 1) ** 3 + 1.2 * (e - 1) ** 2, s = Math.max(0.0001, b) * o.size * (1 + Math.sin(o.bump * Math.PI) * 0.06);
    o.g.visible = e > 0; o.g.scale.setScalar(s); o.g.position.set(o.x, (1 - outCubic(e)) * (stage < 1 ? 7 : 1.6) + o.lift + (o.base || 0), o.z); o.g.rotation.y = o.yaw;
  }

  onArrive(() => { version++; });
  const DAY = ['#aebfd2', '#fff3e0', 2.6, 1.15, 0.42], EVE = ['#18233c', '#8fa6e0', 0.5, 0.42, 0.14], c1 = new THREE.Color(), c2 = new THREE.Color();
  return {
    scene, ring, floors, things, walls,
    get version() { return version; }, get dark() { return evening; }, get standing() { return eye; }, touch() { version++; },
    sync, tick,
    stage(p) { if (p !== staged) { staged = p; version++; for (const o of things.values()) pose(o, clamp((p * 1.32 - o.order / things.size) / 0.32) || (p >= 1 ? 1 : 0)); } },
    /** Which room is open, and from where. eye: standing in it, so every wall and the ceiling are there. */
    open(room, isEye) { active = room; eye = isEye; ceiling.visible = isEye; const r = room && roomOf(room), h = isEye ? 8 : r ? 9 : 26; Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 110 }); sun.shadow.camera.updateProjectionMatrix(); const x = r ? r.cx : 0, z = r ? r.cz : 1; sun.target.position.set(x, 0, z); sun.position.set(x + (isEye ? 15 : 16), isEye ? 19 : 34, z + (isEye ? 24 : 17)); lamps[0].position.set(x - (r ? r.hw * 0.4 : 9), 2.1, z); lamps[1].position.set(x + (r ? r.hw * 0.4 : 9), 2.1, z); stair.visible = !room || room === 'foyer'; version++; },
    /** Drop the walls that stand between the camera and the room. */
    faceCamera(cam) {
      const r = active && roomOf(active);
      for (const w of walls) {
        let to = HALF;
        if (r) { if (eye) to = TALL; else if (!w.rooms.includes(active)) to = LOW; else { const nx = w.mid.x - r.cx, nz = w.mid.y - r.cz, n = w.axis === 'x' ? [0, Math.sign(nz)] : [Math.sign(nx), 0], cx = cam.position.x - r.cx, cz = cam.position.z - r.cz, l = Math.hypot(cx, cz) || 1; to = (cx * n[0] + cz * n[1]) / l > 0.12 ? LOW : TALL; } }
        w.to = to;
      }
    },
    light() {
      const e = evening, L = (i) => lerp(DAY[i], EVE[i], e); scene.background.lerpColors(c1.set(DAY[0]), c2.set(EVE[0]), e); scene.fog.color.copy(scene.background); sun.color.lerpColors(c1.set(DAY[1]), c2.set(EVE[1]), e);
      sun.intensity = L(2) * (eye ? 1.5 : 1); hemi.intensity = L(3) * (eye ? 0.75 : 0.8); scene.environmentIntensity = L(4) * (eye ? 1.7 : 1.3); glow.emissiveIntensity = 0.35 + e * 1.5; for (const l of lamps) l.intensity = (e * 15 + (eye ? 3 : 0)) * (active ? 1 : 1.6);
    },
    evening(on) { eveningTo = on ? 1 : 0; }, choose(id) { chosen = id; version++; }, lift(id, on) { const o = things.get(id); if (o) o.liftTo = on && !CATALOG[o.p.t].rug ? 0.09 : 0; },
  };
}
