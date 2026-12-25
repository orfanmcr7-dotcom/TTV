// The house, framed the way a house is framed. Units are metres.
import * as THREE from 'three';
import { Kit, mat, cells, shared, clamp, range, smooth } from './parts.js';

export const DOOR_X = 2.6; // the camera walks in here and stops where the kitchen photo was taken
const X0 = -6, X1 = 6, Z = 4.2, H = 6, RISE = 3.1, FLOOR2 = 3.05;

export function makeHouse() {
  const kit = new Kit();
  const m = {
    concrete: mat('#a9a8a3'), gravel: mat('#7c766c'),
    stud: mat('#dcb27c', { pattern: 'wood', bone: true }),
    osb: mat('#c39a62', { pattern: 'osb', skin: true }),
    brick: mat('#8a4a3c', { pattern: 'brick', skin: true, roughness: 0.92 }),
    trim: mat('#e9e6df', { skin: true }), black: mat('#16181b', { roughness: 0.5, metalness: 0.3 }),
    roof: mat('#2a2f36', { pattern: 'seam', skin: true, roughness: 0.42, metalness: 0.55 }),
    cedar: mat('#a5673c', { pattern: 'siding', skin: true }),
    drywall: mat('#a89f95'), ceiling: mat('#cfccc7'),
    copper: mat('#d0703a', { bone: true, metalness: 0.6, roughness: 0.35 }), wire: mat('#f2d21f', { bone: true }),
    blue: mat('#2f6fe0', { bone: true }),
    glass: mat('#9fb6c6', { transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.2, skin: true, depthWrite: false }),
    lit: mat('#5a4a3a', { glow: 0.85, skin: true }),
    cab: mat('#d8d5d0', { roughness: 0.5 }), counter: mat('#f4f2ee', { pattern: 'marble', roughness: 0.2 }),
    island: mat('#10131b', { roughness: 0.5 }), floor: mat('#928f8b', { pattern: 'plank', roughness: 0.42 }),
    splash: mat('#dcd9d3', { pattern: 'hex', roughness: 0.35 }), steel: mat('#a9acb0', { roughness: 0.34, metalness: 0.6 }),
    bulb: mat('#fff1da', { emissive: '#ffe0b0', emissiveIntensity: 1.6 }), brass: mat('#b98d4a', { metalness: 0.8, roughness: 0.3 }),
    path: mat('#b7b3aa'),
  };
  const A = (k, ...r) => kit.add(m[k], ...r);

  // ---- ground works
  A('gravel', 0, 0.03, 0, 12.6, 0.06, 9, { t: 0, d: 0.05, from: [0, -0.4, 0] });
  A('gravel', 8.7, 0.03, 0.1, 6, 0.06, 6.9, { t: 0.01, d: 0.05, from: [0, -0.4, 0] });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++)
    A('concrete', X0 + 1 + i * 2, 0.16, -3.15 + j * 2.1, 2, 0.2, 2.1, { t: 0.02 + (i + j) * 0.006, d: 0.04, from: [0, 1.6, 0] });
  for (let i = 0; i < 3; i++) A('concrete', 6.9 + i * 1.8, 0.16, 0.1, 1.8, 0.2, 6.2, { t: 0.07 + i * 0.008, d: 0.04, from: [0, 1.6, 0] });

  // ---- a wall: studs, plates, pipe and wire, sheathing, drywall, skin
  const Y = 0.26;
  function wall({ axis, at, from, len, y = Y, h, out, ops = [], t, skin = 'brick', dry = true, order = 1 }) {
    // u runs along the wall, w is the offset outwards
    const place = (k, u, v, w, su, sv, sw, o) => axis === 'x'
      ? A(k, from + u, y + v, at + out * w, su, sv, sw, o)
      : A(k, at + out * w, y + v, from + u, sw, sv, su, o);
    const far = (n) => (axis === 'x' ? [0, 0, out * n] : [out * n, 0, 0]);
    const n = Math.round(len / 0.4);
    const time = (u) => t + (order > 0 ? u / len : 1 - u / len) * 0.07;
    for (let i = 0; i <= n; i++) {
      const u = clamp((i * len) / n, 0.03, len - 0.03);
      let lo = 0.05;
      const holes = ops.filter((o) => u > o.a - 0.02 && u < o.b + 0.02).sort((p, q) => p.y0 - q.y0);
      const stud = (a, b) => b - a > 0.08 && place('stud', u, (a + b) / 2, 0, 0.045, b - a, 0.14, { t: time(u), d: 0.045, from: [0, 2.6, 0], spin: 0.5 });
      holes.forEach((o) => { stud(lo, o.y0); lo = o.y1; });
      stud(lo, h - 0.09);
    }
    for (const c of cells(len, h, ops.filter((o) => o.y0 < 0.1), 3)) if (c[2] < 0.01) place('stud', (c[0] + c[1]) / 2, 0.025, 0, c[1] - c[0], 0.05, 0.14, { t: time(c[0]) - 0.012, d: 0.03, from: [0, 1, 0] });
    for (let u = 0; u < len; u += 3) { const w = Math.min(3, len - u); place('stud', u + w / 2, h - 0.045, 0, w, 0.09, 0.14, { t: time(u) + 0.03, d: 0.03, from: [0, 1.6, 0] }); }
    for (const o of ops) {
      place('stud', (o.a + o.b) / 2, o.y1 + 0.1, 0, o.b - o.a + 0.18, 0.2, 0.14, { t: time(o.a) + 0.035, d: 0.03, from: [0, 1.6, 0] });
      for (const u of [o.a - 0.03, o.b + 0.03]) place('stud', u, o.y1 / 2, 0, 0.05, o.y1, 0.14, { t: time(u), d: 0.04 });
    }
    // services in the cavity: a wire run, and pipes with risers where the wall is solid
    for (const c of cells(len, 1.02, ops, 2)) if (c[2] < 0.01 && c[3] > 0.95) {
      place('wire', (c[0] + c[1]) / 2, 0.62, 0.05, c[1] - c[0], 0.022, 0.022, { t: 0.4 + c[0] * 0.003, d: 0.03, from: far(0.8) });
      place('wire', c[0] + 0.3, 0.8, 0.05, 0.022, 0.36, 0.022, { t: 0.41, d: 0.03, from: far(0.8) });
      place('copper', (c[0] + c[1]) / 2, 0.26, 0.045, c[1] - c[0], 0.035, 0.035, { t: 0.4, d: 0.03, from: far(0.8) });
      place('blue', (c[0] + c[1]) / 2, 0.36, 0.045, c[1] - c[0], 0.03, 0.03, { t: 0.4, d: 0.03, from: far(0.8) });
    }
    cells(len, h, ops, 1.2, 2.4).forEach((c, i) => place('osb', (c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0.085, c[1] - c[0] - 0.008, c[3] - c[2] - 0.008, 0.02, { t: 0.43 + (i % 13) * 0.006 + y * 0.008, d: 0.045, from: far(4), spin: 0.25 }));
    if (dry) cells(len, h, ops).forEach((c) => place('drywall', (c[0] + c[1]) / 2, (c[2] + c[3]) / 2, -0.08, c[1] - c[0], c[3] - c[2], 0.015, { t: 0.5, d: 0.04, from: [0, 0, 0] }));
    // brick is laid by the shader, course by course, so the boxes just stand there
    if (skin === 'brick') cells(len, h, ops).forEach((c) => place('brick', (c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0.15, c[1] - c[0] + (c[0] === 0 || c[1] === len ? 0.0 : 0), c[3] - c[2], 0.11, { t: 0.5, d: 0.001, from: [0, 0, 0] }));
    else cells(len, h, ops, 0.8).forEach((c, i) => place(skin, (c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0.13, c[1] - c[0], c[3] - c[2], 0.06, { t: 0.62 + i * 0.006, d: 0.05, from: far(2.4) }));
    // windows: black frames, glass, lit room behind
    ops.filter((o) => !o.door).forEach((o, i) => {
      const w = o.b - o.a, hh = o.y1 - o.y0, u = (o.a + o.b) / 2, v = (o.y0 + o.y1) / 2, tt = 0.56 + i * 0.008 + y * 0.004;
      const opt = { t: tt, d: 0.05, from: far(3) };
      place('glass', u, v, 0.1, w, hh, 0.02, opt);
      for (const [du, dv, a, b] of [[0, hh / 2 - 0.03, w, 0.06], [0, -hh / 2 + 0.03, w, 0.06], [w / 2 - 0.03, 0, 0.06, hh], [-w / 2 + 0.03, 0, 0.06, hh]]) place('black', u + du, v + dv, 0.14, a, b, 0.12, opt);
      const bars = Math.max(1, Math.round(w / 0.95));
      for (let k = 1; k < bars; k++) place('black', o.a + (w * k) / bars, v, 0.12, 0.045, hh, 0.06, opt);
      place('black', u, o.y0 + hh * 0.68, 0.12, w, 0.035, 0.05, opt);
      if (skin === 'brick') place('trim', u, o.y0 - 0.05, 0.2, w + 0.2, 0.1, 0.18, { t: 0.7, d: 0.03, from: far(1) });
      if (o.lit) place('lit', u, v, -0.35, w + 0.5, hh + 0.4, 0.02, { t: 0.72, d: 0.02, from: [0, 0, 0] });
    });
  }

  const up = (a, w = 1.15) => ({ a, b: a + w, y0: 0.75, y1: 2.35, lit: true });
  const door = { a: DOOR_X - X0 - 0.6, b: DOOR_X - X0 + 0.6, y0: 0, y1: 2.35, door: true };
  const L = X1 - X0, h1 = FLOOR2 - Y, y2 = FLOOR2 + 0.28, h2 = H + Y - y2;
  // ground floor
  wall({ axis: 'x', at: Z, from: X0, len: L, h: h1, out: 1, t: 0.11, ops: [{ a: 0.9, b: 5.3, y0: 0.35, y1: 2.35 }, door, { a: 10, b: 11.1, y0: 0.35, y1: 2.35 }] });
  wall({ axis: 'z', at: X1, from: -Z, len: Z * 2, h: h1, out: 1, t: 0.14, ops: [], order: -1 });
  wall({ axis: 'x', at: -Z, from: X0, len: L, h: h1, out: -1, t: 0.17, order: -1 });
  wall({ axis: 'z', at: X0, from: -Z, len: Z * 2, h: h1, out: -1, t: 0.14, ops: [{ a: 1, b: 3.4, y0: 0.05, y1: 2.25 }, { a: 4.6, b: 7, y0: 0.35, y1: 2.35 }] });
  // floor joists
  for (let i = 0; i <= 30; i++) A('stud', X0 + (i * L) / 30, FLOOR2 + 0.13, 0, 0.045, 0.24, Z * 2, { t: 0.21 + i * 0.0012, d: 0.04, from: [0, 3, 0] });
  for (const s of [-1, 1]) A('brick', 0, FLOOR2 + 0.14, s * (Z + 0.15), L, 0.3, 0.11, { t: 0.5, d: 0.001 });
  for (const s of [-1, 1]) A('brick', s * (X1 + 0.15), FLOOR2 + 0.14, 0, 0.11, 0.3, Z * 2 + 0.4, { t: 0.5, d: 0.001 });
  for (const s of [-1, 1]) A('osb', 0, FLOOR2 + 0.14, s * (Z + 0.085), L, 0.27, 0.02, { t: 0.45, d: 0.04 });
  // corner bricks close the four outside corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A('brick', sx * (X1 + 0.15), Y + H / 2, sz * (Z + 0.15), 0.112, H, 0.4, { t: 0.5, d: 0.001 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A('brick', sx * (X1 + 0.05), Y + H / 2, sz * (Z + 0.15), 0.3, H, 0.112, { t: 0.5, d: 0.001 });
  // upper floor
  wall({ axis: 'x', at: Z, from: X0, len: L, y: y2, h: h2, out: 1, t: 0.24, ops: [up(1.1), up(3.95), up(6.3), up(9.95)] });
  wall({ axis: 'z', at: X1, from: -Z, len: Z * 2, y: y2, h: h2, out: 1, t: 0.26, order: -1, ops: [up(1.6), up(5.6)] });
  wall({ axis: 'x', at: -Z, from: X0, len: L, y: y2, h: h2, out: -1, t: 0.28, order: -1, ops: [up(2), up(8)] });
  wall({ axis: 'z', at: X0, from: -Z, len: Z * 2, y: y2, h: h2, out: -1, t: 0.26, ops: [up(1.6), up(5.6)] });

  // ---- roof
  const top = H + Y, ang = Math.atan2(RISE, Z), slope = Math.hypot(RISE, Z) + 0.6, cz = (slope / 2) * Math.cos(ang), cy = (slope / 2) * Math.sin(ang);
  for (let i = 0; i <= 20; i++) {
    const x = X0 + (i * L) / 20, t = 0.32 + i * 0.003;
    for (const s of [-1, 1]) A('stud', x, top + RISE - cy, s * cz, 0.045, 0.2, slope, { t, d: 0.045, from: [0, 4, s * 2], rx: s * ang });
    A('stud', x, top + 0.09, 0, 0.045, 0.16, Z * 2, { t: t - 0.015, d: 0.04 });
  }
  A('stud', 0, top + RISE - 0.05, 0, L, 0.26, 0.06, { t: 0.315, d: 0.04, from: [0, 4, 0] });
  for (const s of [-1, 1]) for (let i = 1; i < 21; i++) { const z = -Z + (i * Z * 2) / 21, hh = RISE * (1 - Math.abs(z) / Z) - 0.12; if (hh > 0.1) A('stud', s * X1, top + hh / 2, z, 0.14, hh, 0.045, { t: 0.36 + i * 0.001, d: 0.03 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const w = (L + 0.9) / 9, x = X0 - 0.45 + w * (i + 0.5), n = 0.13;
    A('osb', x, top + RISE - cy + Math.cos(ang) * n, s * (cz + Math.sin(ang) * n), w - 0.01, 0.02, slope, { t: 0.46 + i * 0.005, d: 0.05, from: [0, 4, s * 2], rx: s * ang });
    A('roof', x, top + RISE - cy + Math.cos(ang) * (n + 0.05), s * (cz + Math.sin(ang) * (n + 0.05)), w, 0.06, slope + 0.06, { t: 0.55 + i * 0.008, d: 0.05, from: [0, 5, s * 3], rx: s * ang });
  }
  A('roof', 0, top + RISE + 0.23, 0, L + 0.9, 0.08, 0.3, { t: 0.65, d: 0.04 });
  for (const s of [-1, 1]) A('black', 0, top + 0.02 - 0.12, s * (Z + 0.55), L + 0.9, 0.14, 0.14, { t: 0.66, d: 0.04, from: [0, 0, s * 3] });
  for (const s of [-1, 1]) A('trim', 0, top - 0.33, s * (Z + 0.45), L + 0.7, 0.32, 0.5, { t: 0.64, d: 0.05, from: [0, 0, s * 3] });
  // gable ends are triangles, so they are their own meshes
  const tri = new THREE.Shape([new THREE.Vector2(-Z - 0.18, 0), new THREE.Vector2(Z + 0.18, 0), new THREE.Vector2(0, RISE + 0.12)]);
  const gables = [];
  for (const s of [-1, 1]) for (const [k, off, dep] of [['osb', 0.075, 0.02], ['brick', 0.1, 0.105]]) {
    const g = new THREE.ExtrudeGeometry(tri, { depth: dep, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(s > 0 ? X1 + off : -X1 - off - dep, top, 0);
    const me = new THREE.Mesh(g, m[k]); me.castShadow = me.receiveShadow = true; me.userData = { k, s }; gables.push(me); kit.group.add(me);
  }
  // chimney
  A('brick', X0 - 0.55, 5.3, -1.0, 0.9, 10.4, 1.5, { t: 0.5, d: 0.001 }); A('concrete', X0 - 0.55, 10.55, -1.0, 1.1, 0.14, 1.7, { t: 0.78, d: 0.03 });

  // ---- cedar wing
  const wx = 6.2, wl = 5.4, wh = 3.2;
  wall({ axis: 'x', at: 3.2, from: wx, len: wl, h: wh, out: 1, t: 0.2, skin: 'cedar', ops: [{ a: 0.9, b: 4.5, y0: 0.05, y1: 2.5, lit: true }] });
  wall({ axis: 'z', at: wx + wl, from: -3, len: 6.2, h: wh, out: 1, t: 0.22, skin: 'cedar', order: -1, ops: [{ a: 1.2, b: 4.6, y0: 1.5, y1: 2.5, lit: true }] });
  wall({ axis: 'x', at: -3, from: wx, len: wl, h: wh, out: -1, t: 0.23, skin: 'cedar' });
  for (let i = 0; i <= 13; i++) A('stud', wx + (i * wl) / 13, Y + wh + 0.1, 0.1, 0.045, 0.2, 6.3, { t: 0.3 + i * 0.002, d: 0.04 });
  A('osb', wx + wl / 2, Y + wh + 0.22, 0.1, wl, 0.02, 6.3, { t: 0.5, d: 0.04 });
  A('roof', wx + wl / 2 + 0.15, Y + wh + 0.33, 0.3, wl + 0.7, 0.2, 7.3, { t: 0.62, d: 0.05, from: [0, 5, 0] });

  A('black', wx + wl / 2 + 0.1, Y + wh + 0.11, 3.36, wl + 0.42, 0.24, 0.12, { t: 0.66, d: 0.04, from: [0, 0, 3] });
  A('black', wx + wl + 0.17, Y + wh + 0.11, 0.1, 0.12, 0.24, 6.4, { t: 0.66, d: 0.04, from: [3, 0, 0] });

  // ---- porch, path
  A('black', DOOR_X, 2.95, Z + 0.95, 2.7, 0.12, 1.7, { t: 0.74, d: 0.05, from: [0, 0, 4] });
  for (const s of [-1, 1]) A('black', DOOR_X + s * 1.2, 1.55, Z + 1.65, 0.08, 2.75, 0.08, { t: 0.73, d: 0.04 });
  A('bulb', DOOR_X, 2.875, Z + 0.9, 0.7, 0.03, 0.08, { t: 0.8, d: 0.02 });
  A('path', DOOR_X, 0.13, Z + 1.05, 2.7, 0.26, 1.7, { t: 0.72, d: 0.04, from: [0, -0.6, 0] });
  for (let i = 0; i < 8; i++) A('path', DOOR_X, 0.05, Z + 2.55 + i * 0.95, 1.5, 0.08, 0.8, { t: 0.78 + i * 0.006, d: 0.03, from: [0, 1, 0] });
  for (const s of [-1, 1]) { A('trim', DOOR_X + s * 0.592, Y + 1.18, Z + 0.03, 0.02, 2.36, 0.34, { t: 0.7, d: 0.03 }); A('trim', DOOR_X + s * 0.68, Y + 1.2, Z + 0.17, 0.14, 2.5, 0.16, { t: 0.7, d: 0.03, from: [0, 0, 2] }); }
  A('trim', DOOR_X, Y + 2.45, Z + 0.17, 1.5, 0.18, 0.16, { t: 0.7, d: 0.03, from: [0, 0, 2] });

  kitchen(A);
  kit.finish({ noShadow: [m.glass, m.lit, m.brick, m.bulb] });

  // ---- the front door, in the red of the TTT mark
  const hinge = new THREE.Group(); hinge.position.set(DOOR_X - 0.6, Y, Z + 0.08);
  const red = mat('#c62738', { roughness: 0.45, skin: true });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.35, 0.06), red); slab.position.set(0.6, 1.175, 0);
  const pull = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.9, 0.05), m.brass); pull.position.set(1.06, 1.15, 0.07);
  slab.castShadow = true; hinge.add(slab, pull); kit.group.add(hinge);

  // ---- interior light
  const lights = [[-0.2, 2.2, 0.2, 9], [DOOR_X, 2.55, -0.6, 10], [DOOR_X, 2.5, 2.6, 6], [8.8, 2.4, 1.2, 8]].map(([x, y, z, k]) => {
    const l = new THREE.PointLight('#ffd9a8', 0, 9, 1.6); l.position.set(x, y, z); l.userData.k = k; kit.group.add(l); return l;
  });

  // one shadow-casting light at the ceiling gives the kitchen its depth
  const spot = new THREE.SpotLight('#fff0dc', 0, 14, 1.35, 0.6, 1.2); spot.position.set(DOOR_X - 0.3, 2.95, 0.5); spot.target.position.set(DOOR_X - 0.1, 0, -1.6);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.1; spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.02; spot.shadow.radius = 6; spot.shadow.autoUpdate = false; kit.group.add(spot, spot.target);
  const garden = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, 14), new THREE.MeshBasicMaterial({ color: '#9fb59a' })); garden.position.set(-9.5, 1.7, 0); kit.group.add(garden);

  return {
    group: kit.group,
    pose(b, dusk, open, inside) {
      shared.uBrick.value = range(b, 0.56, 0.8);
      kit.pose(b);
      gables.forEach((g) => { const k = g.userData.k === 'osb' ? outward(b, 0.47) : 1; g.visible = g.userData.k === 'osb' ? b > 0.47 : b > 0.56; g.position.x = g.userData.k === 'osb' ? g.userData.s * 4 * (1 - k) : 0; });
      const dk = smooth(range(b, 0.7, 0.76)); hinge.visible = dk > 0; hinge.position.z = Z + 0.08 + (1 - dk) * 4;
      hinge.rotation.y = -open * 1.75 * -1;
      lights.forEach((l) => l.color.lerpColors(WARM, WHITE, inside));
      const on = range(b, 0.8, 0.95);
      garden.visible = inside > 0.4; spot.intensity = 17 * inside; spot.shadow.needsUpdate = inside > 0 && inside < 1 || spot.userData.was !== inside; spot.userData.was = inside;
      lights.forEach((l) => { l.intensity = l.userData.k * (2 - inside) * on * Math.max(0.12, dusk) * (1 - inside * 0.72); });
    },
  };
}
const WARM = new THREE.Color('#ffb265'), WHITE = new THREE.Color('#ffe9cf');
const outward = (b, t) => 1 - (1 - range(b, t, t + 0.05)) ** 3;

// A model of a kitchen TTT really built. Positions were solved from the photograph's perspective:
// eye height 1.74 m, 7.9 m from the back wall, focal length half the picture's width.
function kitchen(A) {
  const c = DOOR_X, f = 0.27, back = -4.1, o = (i = 0) => ({ t: 0.84 + i * 0.004, d: 0.05, from: [0, 0.8, 0] });
  const e = f; // finished floor
  A('floor', 0, f - 0.005, 0, 11.8, 0.02, 8.3, { t: 0.8, d: 0.02, from: [0, 0, 0] });
  A('ceiling', 0, e + 2.77, 0, 11.8, 0.03, 8.3, { t: 0.8, d: 0.02, from: [0, 0, 0] });
  // right-hand partition with a white door
  A('drywall', c + 2.86, e + 1.4, 1.2, 0.1, 2.8, 5.6, o());
  A('drywall', c + 3.3, e + 1.4, -1.6, 0.9, 2.8, 0.1, o());
  A('drywall', c + 3.36, e + 1.4, -2.9, 0.06, 2.8, 2.7, o());
  A('cab', c + 2.79, e + 1.02, 0.95, 0.05, 2.04, 0.86, o()); for (const z of [0.46, 1.44]) A('cab', c + 2.77, e + 1.06, z, 0.07, 2.12, 0.11, o());
  A('cab', c + 2.77, e + 2.14, 0.95, 0.07, 0.11, 1.12, o()); A('brass', c + 2.73, e + 1.0, 0.62, 0.08, 0.06, 0.06, o());
  // a run of cabinets along x or z, doors facing the room
  const run = (n, w, place) => { for (let i = 0; i < n; i++) place(i, w); };
  const frontX = (x, y, z, w, h, handleY, i) => { // faces +z
    A('cab', x, y, z, w - 0.02, h - 0.03, 0.03, o(i)); A('ceiling', x, y, z + 0.017, w - 0.16, h - 0.17, 0.008, o(i)); A('steel', x + (i % 2 ? -1 : 1) * (w / 2 - 0.07), y + handleY, z + 0.04, 0.014, 0.15, 0.02, o(i)); };
  const frontZ = (x, y, z, w, h, handleY, i, s) => { // faces s * x
    A('cab', x, y, z, 0.03, h - 0.03, w - 0.02, o(i)); A('ceiling', x + s * 0.017, y, z, 0.008, h - 0.17, w - 0.16, o(i)); A('steel', x + s * 0.04, y + handleY, z + (i % 2 ? -1 : 1) * (w / 2 - 0.07), 0.02, 0.15, 0.014, o(i)); };
  // back wall
  A('cab', c - 0.75, e + 0.46, back + 0.32, 5.0, 0.84, 0.58, o()); A('counter', c - 0.75, e + 0.91, back + 0.33, 5.0, 0.05, 0.66, o(2));
  run(9, 0.5, (i, w) => frontX(c - 2.0 + 0.27 + i * w * 0.86, e + 0.42, back + 0.62, w * 0.86, 0.6, 0.18, i));
  run(6, 0.6, (i, w) => { A('cab', c - 1.72 + i * w, e + 0.81, back + 0.62, w - 0.02, 0.15, 0.03, o(i)); A('steel', c - 1.72 + i * w, e + 0.81, back + 0.65, 0.18, 0.014, 0.02, o(i)); });
  A('splash', c - 0.8, e + 1.19, back + 0.03, 5.0, 0.52, 0.02, o(3));
  A('cab', c - 0.85, e + 1.94, back + 0.18, 4.7, 0.98, 0.34, o(4)); A('cab', c - 0.85, e + 2.46, back + 0.2, 4.76, 0.07, 0.42, o(4));
  run(9, 0.5, (i, w) => { const hood = i === 4 || i === 5; frontX(c - 2.72 + i * w * 0.93, e + (hood ? 2.12 : 1.94), back + 0.37, w * 0.93, hood ? 0.6 : 0.95, -0.2, i); });
  A('splash', c - 0.62, e + 1.6, back + 0.37, 0.95, 0.4, 0.03, o(4)); A('steel', c - 0.64, e + 1.66, back + 0.32, 1.15, 0.2, 0.52, o(5)); A('black', c - 0.64, e + 0.95, back + 0.33, 0.95, 0.03, 0.46, o(5));
  // oven tower
  A('cab', c + 2.0, e + 1.22, back + 0.32, 0.98, 2.44, 0.64, o(5)); A('steel', c + 2.0, e + 1.06, back + 0.65, 0.76, 1.3, 0.03, o(6));
  for (const y of [0.72, 1.34]) { A('black', c + 2.0, e + y, back + 0.67, 0.68, 0.44, 0.02, o(6)); A('steel', c + 2.0, e + y + 0.26, back + 0.71, 0.62, 0.025, 0.03, o(6)); }
  frontX(c + 1.76, e + 2.1, back + 0.66, 0.46, 0.66, -0.2, 0); frontX(c + 2.23, e + 2.1, back + 0.66, 0.46, 0.66, -0.2, 1);
  // peninsula down the left, glass-front cabinet facing the camera
  const px = c - 2.62, near = -0.2;
  A('cab', px, e + 0.46, (near + back) / 2, 1.16, 0.84, near - back, o(6)); A('counter', px - 0.62, e + 0.91, (near + 0.2 + back) / 2, 2.5, 0.05, near + 0.2 - back, o(7));
  A('drywall', px - 0.72, e + 0.44, (near + back) / 2, 0.3, 0.88, near - back + 0.06, o(6));
  run(6, 0.52, (i, w) => { frontZ(px + 0.6, e + 0.4, near - 0.3 - i * w, w, 0.58, 0.18, i, 1); A('cab', px + 0.6, e + 0.79, near - 0.3 - i * w, 0.03, 0.14, w - 0.02, o(i)); A('steel', px + 0.63, e + 0.79, near - 0.3 - i * w, 0.02, 0.014, 0.18, o(i)); });
  for (const s of [-1, 1]) { A('steel', px + s * 0.25, e + 0.47, near + 0.012, 0.42, 0.66, 0.012, o(8)); for (const k of [-1, 0, 1]) { A('cab', px + s * 0.25 + k * 0.2, e + 0.47, near + 0.025, k ? 0.05 : 0.02, 0.72, 0.02, o(8)); A('cab', px + s * 0.25, e + 0.47 + k * 0.33, near + 0.025, 0.44, k ? 0.06 : 0.02, 0.02, o(8)); } }
  A('black', px + 0.1, e + 0.945, -2.0, 0.5, 0.012, 0.95, o(8)); A('black', px - 0.3, e + 1.16, -2.0, 0.03, 0.46, 0.03, o(9)); A('black', px - 0.15, e + 1.39, -2.0, 0.33, 0.03, 0.03, o(9)); A('black', px, e + 1.31, -2.0, 0.035, 0.16, 0.035, o(9));
  A('cab', px - 0.72, e + 1.94, back + 0.75, 0.34, 0.98, 1.5, o(8)); run(3, 0.48, (i, w) => frontZ(px - 0.53, e + 1.94, back + 0.5 + i * w, w, 0.95, -0.2, i, 1));
  A('drywall', px - 0.95, e + 1.4, back + 0.75, 0.1, 2.8, 1.7, o(8));
  // island
  A('island', c + 0.03, e + 0.46, -1.45, 1.3, 0.86, 1.75, o(10)); A('island', c + 0.03, e + 0.47, -0.565, 1.12, 0.66, 0.03, o(10)); A('cab', c + 0.03, e + 0.035, -1.45, 1.33, 0.06, 1.79, o(10));
  A('counter', c + 0.13, e + 0.91, -1.43, 1.7, 0.05, 2.0, o(11));
  for (let i = 0; i < 3; i++) { const z = -0.95 - i * 0.5, x = c + 0.1 - i * 0.03; A('brass', x, e + 2.74, z, 0.13, 0.03, 0.13, o(12)); A('brass', x, e + 2.35, z, 0.012, 0.8, 0.012, o(12)); A('bulb', x, e + 1.88, z, 0.045, 0.14, 0.045, o(12)); A('glass', x, e + 1.86, z, 0.11, 0.24, 0.11, o(12)); A('brass', x, e + 2.0, z, 0.12, 0.04, 0.12, o(12)); }
  // fridge wall
  A('steel', c + 2.47, e + 0.93, -1.25, 0.74, 1.82, 0.95, o(9)); A('black', c + 2.09, e + 0.72, -1.25, 0.012, 0.018, 0.95, o(9)); A('black', c + 2.09, e + 1.3, -1.25, 0.012, 1.1, 0.014, o(9));
  for (const s of [-1, 1]) A('steel', c + 2.05, e + 1.32, -1.25 + s * 0.07, 0.035, 0.8, 0.025, o(9)); A('steel', c + 2.05, e + 0.63, -1.25, 0.035, 0.025, 0.8, o(9));
  A('cab', c + 2.55, e + 0.46, -0.2, 0.6, 0.84, 1.1, o(9)); A('counter', c + 2.52, e + 0.91, -0.2, 0.68, 0.05, 1.12, o(10)); run(2, 0.54, (i, w) => { frontZ(c + 2.24, e + 0.38, -0.47 + i * w, w, 0.56, 0.18, i, -1); A('cab', c + 2.24, e + 0.77, -0.47 + i * w, 0.03, 0.15, w - 0.02, o(i)); A('steel', c + 2.2, e + 0.77, -0.47 + i * w, 0.02, 0.014, 0.18, o(i)); });
  A('splash', c + 2.8, e + 1.18, -0.2, 0.02, 0.5, 1.1, o(9)); A('steel', c + 2.62, e + 1.62, -0.2, 0.42, 0.42, 0.8, o(10)); A('black', c + 2.4, e + 1.63, -0.14, 0.02, 0.32, 0.56, o(10));
  A('cab', c + 2.6, e + 2.17, -0.7, 0.42, 0.52, 2.1, o(10)); run(4, 0.52, (i, w) => frontZ(c + 2.37, e + 2.17, -1.48 + i * w, w, 0.5, -0.12, i, -1)); A('cab', c + 2.58, e + 2.46, -0.7, 0.5, 0.06, 2.16, o(10));
  A('cab', c + 2.62, e + 0.46, -2.05, 0.6, 0.84, 0.5, o(9)); A('counter', c + 2.6, e + 0.91, -2.05, 0.66, 0.05, 0.5, o(9));
  // recessed lights
  for (const [x, z] of [[-2.2, -0.6], [-1.6, 0.2], [-1.6, -2.6], [-0.2, -3], [1.2, -2.8], [1.5, -1.9], [1.75, 1.0], [-3.8, 1.6]]) A('bulb', c + x, e + 2.752, z, 0.16, 0.008, 0.16, o(12));
}
