// The mansion, framed the way a house is framed. Units are metres.
// Three storeys in the middle, two-storey wings that come forward, a portico, a garage and a pool house.
import * as THREE from 'three';
import { Kit, mat, cells, shared, clamp, range, smooth } from './parts.js';

export const DOOR_X = 2.6; // the camera walks in here and stops where the kitchen photo was taken
const Z = 4.2, Y = 0.26, FLOOR2 = 3.05, STOREY = 3.05;

export function makeHouse() {
  const kit = new Kit(), cyl = { cyl: true };
  const m = {
    concrete: mat('#a9a8a3', { tex: 'concrete' }), gravel: mat('#7c766c'),
    stud: mat('#dcb27c', { tex: 'oak', bone: true }),
    osb: mat('#b98f5a', { tex: 'ply', scale: 2.4, skin: true }),
    brick: mat('#f0c8b4', { pattern: 'brick', tex: 'brick', tint: 0, bump: 1.3, skin: true, roughness: 0.9 }),
    trim: mat('#d9d3c6', { tex: 'concrete', scale: 0.8, bump: 0.5, soft: 0.25, skin: true }), white: mat('#efece5', { tex: 'plaster', bump: 0.6 }), column: mat('#f3f0ea', { tex: 'plaster', bump: 0.5, roughness: 0.6 }),
    black: mat('#16181b', { roughness: 0.5, metalness: 0.3 }),
    roof: mat('#454a50', { tex: 'slate', bump: 1.3, skin: true, roughness: 0.75 }),
    roofz: mat('#454a50', { tex: 'slate', bump: 1.3, up: true, skin: true, roughness: 0.75 }),
    cedar: mat('#a5673c', { tex: 'cedar', skin: true }),
    drywall: mat('#a89f95', { tex: 'plaster', bump: 0.4 }), ceiling: mat('#cfccc7'),
    copper: mat('#d0703a', { bone: true, metalness: 0.6, roughness: 0.35 }), wire: mat('#f2d21f', { bone: true }),
    blue: mat('#2f6fe0', { bone: true }),
    glass: mat('#9fb6c6', { transparent: true, opacity: 0.32, roughness: 0.03, metalness: 0.9, envMapIntensity: 1.3, skin: true, depthWrite: false }),
    lit: mat('#5a4a3a', { glow: 1.15, skin: true }),
    cab: mat('#d8d5d0', { roughness: 0.5 }), counter: mat('#f4f2ee', { pattern: 'marble', roughness: 0.2 }),
    island: mat('#10131b', { roughness: 0.5 }), floor: mat('#928f8b', { tex: 'laminate', roughness: 0.42 }),
    splash: mat('#dcd9d3', { pattern: 'hex', roughness: 0.35 }), steel: mat('#a9acb0', { roughness: 0.34, metalness: 0.6 }),
    bulb: mat('#fff1da', { emissive: '#ffe0b0', emissiveIntensity: 1.6 }), brass: mat('#b98d4a', { metalness: 0.8, roughness: 0.3 }),
    path: mat('#b7b3aa', { tex: 'concrete', soft: 0.35, bump: 0.6 }), hedge: mat('#3d5a2a', { tex: 'grass', scale: 0.55, bump: 2.6 }), water: mat('#2f86a6', { roughness: 0.03, metalness: 0.4, envMapIntensity: 1.6 }), pave: mat('#c9bfb2', { tex: 'pave', tint: 1, scale: 0.9 }),
  };
  m.column.userData = cyl; m.brick.color.setRGB(2.1, 1.5, 1.25);
  const yard = new Kit(); let on = kit; const A = (k, ...r) => on.add(m[k], ...r); // the yard is its own kit, so the building can lift off it

  // ---- ground works: footings and slabs under every block
  const slab = (x0, x1, z0, z1, t) => {
    A('gravel', (x0 + x1) / 2, 0.03, (z0 + z1) / 2, x1 - x0 + 0.7, 0.06, z1 - z0 + 0.7, { t, d: 0.05, from: [0, -0.4, 0] });
    const n = Math.round((x1 - x0) / 2.6), k = Math.round((z1 - z0) / 2.6), a = (x1 - x0) / n, b = (z1 - z0) / k;
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) A('concrete', x0 + a * (i + 0.5), 0.16, z0 + b * (j + 0.5), a, 0.2, b, { t: t + 0.015 + (i + j) * 0.004, d: 0.04, from: [0, 2, 0] });
  };
  slab(-7.4, 12.6, -Z, Z, 0); slab(-15.4, -7.4, -5.5, 7.5, 0.015); slab(12.6, 20.6, -5.5, 7.5, 0.015); slab(20.6, 31.6, -4, 5.4, 0.03); slab(-24.4, -15.4, -4, 5.4, 0.03);

  // ---- a wall: studs, plates, pipe and wire, sheathing, drywall, skin
  function wall({ axis, at, from, len, y = Y, h, out, ops = [], t, skin = 'brick', dry = true, order = 1 }) {
    // u runs along the wall, w is the offset outwards
    const place = (k, u, v, w, su, sv, sw, o) => axis === 'x'
      ? A(k, from + u, y + v, at + out * w, su, sv, sw, o)
      : A(k, at + out * w, y + v, from + u, sw, sv, su, o);
    const far = (n) => (axis === 'x' ? [0, 0, out * n] : [out * n, 0, 0]);
    const n = Math.round(len / 0.55);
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
    cells(len, h, ops, 1.2, 2.4).forEach((c, i) => place('osb', (c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0.085, c[1] - c[0] - 0.008, c[3] - c[2] - 0.008, 0.02, { t: 0.43 + (i % 13) * 0.004 + y * 0.006, d: 0.045, from: far(4), spin: 0.25 }));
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


  const tall = (c, w = 1.3, o = {}) => ({ a: c - w / 2, b: c + w / 2, y0: 0.4, y1: 2.35, lit: true, ...o });
  /** One rectangular block, storey by storey. sides: which walls it owns, and the windows in each. */
  function block({ x0, x1, z0, z1, storeys, t = 0.1, front = [], back = [], left = [], right = [], own = 'fblr' }) {
    const w = x1 - x0, d = z1 - z0;
    for (let f = 0; f < storeys; f++) {
      const y = f ? FLOOR2 + 0.28 + (f - 1) * STOREY : Y, h = f ? STOREY - 0.28 : FLOOR2 - Y, tf = t + f * 0.062, at = (l) => (l[f] || l[l.length - 1] || []);
      if (own.includes('f')) wall({ axis: 'x', at: z1, from: x0, len: w, y, h, out: 1, t: tf, ops: at(front) });
      if (own.includes('b')) wall({ axis: 'x', at: z0, from: x0, len: w, y, h, out: -1, t: tf + 0.025, order: -1, ops: at(back) });
      if (own.includes('l')) wall({ axis: 'z', at: x0, from: z0, len: d, y, h, out: -1, t: tf + 0.012, ops: at(left) });
      if (own.includes('r')) wall({ axis: 'z', at: x1, from: z0, len: d, y, h, out: 1, t: tf + 0.012, order: -1, ops: at(right) });
      if (f < storeys - 1) {
        const n = Math.round(w / 0.55), yy = y + h + 0.14;
        for (let i = 0; i <= n; i++) A('stud', x0 + (i * w) / n, yy, (z0 + z1) / 2, 0.045, 0.24, d, { t: tf + 0.04 + (i / n) * 0.02, d: 0.04, from: [0, 3, 0] });
        const band = (k, off, th, o) => { for (const [s, q] of [['f', z1 + off], ['b', z0 - off]]) if (own.includes(s)) A(k, (x0 + x1) / 2, yy, q, w, 0.29, th, o); for (const [s, q] of [['l', x0 - off], ['r', x1 + off]]) if (own.includes(s)) A(k, q, yy, (z0 + z1) / 2, th, 0.29, d + 0.3, o); };
        band('osb', 0.085, 0.02, { t: 0.46, d: 0.04 }); band('brick', 0.15, 0.11, { t: 0.5, d: 0.001 });
        band('trim', 0.21, 0.1, { t: 0.68 + f * 0.01, d: 0.04, from: [0, 2, 0] });
      }
    }
    const top = FLOOR2 + (storeys - 1) * STOREY;
    for (const [sx, x] of [[-1, x0], [1, x1]]) for (const [sz, z] of [[-1, z0], [1, z1]]) {
      A('brick', x + sx * 0.15, (Y + top) / 2, z + sz * 0.05, 0.112, top - Y, 0.312, { t: 0.5, d: 0.001 });
      A('brick', x + sx * 0.05, (Y + top) / 2, z + sz * 0.15, 0.312, top - Y, 0.112, { t: 0.5, d: 0.001 });
      for (let q = 0; q < Math.round(top / 0.62); q++) A('white', x + sx * 0.16, Y + 0.3 + q * 0.62, z + sz * 0.16, q % 2 ? 0.36 : 0.5, 0.34, q % 2 ? 0.5 : 0.36, { t: 0.7 + q * 0.004, d: 0.03, from: [sx * 2, 0, sz * 2] });
    }
    return top;
  }

  // ---- the five blocks, symmetrical about the front door
  const door = { a: 9.4, b: 10.6, y0: 0, y1: 2.35, door: true }, row = [2, 4.6, 7.1, 12.9, 15.4, 18];
  const upper = [...row, 10].map((c) => tall(c, 1.25, { y0: 0.45, y1: 2.2 }));
  const mainTop = block({ x0: -7.4, x1: 12.6, z0: -Z, z1: Z, storeys: 3, front: [[...row.map((c) => tall(c)), door], upper], back: [[], [3, 7, 13, 17].map((c) => tall(c))], left: [[], [], [tall(2.4), tall(6)]], right: [[], [], [tall(2.4), tall(6)]] });
  const three = [tall(1.7), tall(4), tall(6.3)], side = [tall(2.4), tall(6.5), tall(10.6)];
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -15.4 : 12.6, x1 = x0 + 8;
    block({ x0, x1, z0: -5.5, z1: 7.5, storeys: 2, t: 0.12, own: s < 0 ? 'fbl' : 'fbr', front: [[tall(4, 4.4)], three], back: [three], left: s < 0 ? [[], side] : [], right: s > 0 ? [[], side] : [] });
    // the return walls, where the wing steps in front of the main house
    const ix = s < 0 ? x1 : x0;
    for (let f = 0; f < 2; f++) { const y = f ? FLOOR2 + 0.28 : Y, h = f ? STOREY - 0.28 : FLOOR2 - Y; wall({ axis: 'z', at: ix, from: Z + 0.2, len: 3.3, y, h, out: -s, t: 0.15 + f * 0.06, ops: [tall(1.7, 1.2)] }); }
    A('brick', ix - s * 0.15, FLOOR2 + 0.14, Z + 1.85, 0.11, 0.3, 3.3, { t: 0.5, d: 0.001 });
  }
  const wingTop = FLOOR2 + STOREY;

  // garage on the right, pool house on the left: one storey, flat roof, cedar
  const low = (x0, x1, front, ends) => {
    const w = x1 - x0, h = 3.3;
    wall({ axis: 'x', at: 5.4, from: x0, len: w, h, out: 1, t: 0.2, skin: 'cedar', ops: front });
    wall({ axis: 'x', at: -4, from: x0, len: w, h, out: -1, t: 0.23, skin: 'cedar' });
    wall({ axis: 'z', at: x0 < 0 ? x0 : x1, from: -4, len: 9.4, h, out: x0 < 0 ? -1 : 1, t: 0.22, skin: 'cedar', order: -1, ops: ends });
    const n = Math.round(w / 0.55); for (let i = 0; i <= n; i++) A('stud', x0 + (i * w) / n, Y + h + 0.1, 0.7, 0.045, 0.2, 9.5, { t: 0.3 + i * 0.002, d: 0.04 });
    A('osb', x0 + w / 2, Y + h + 0.22, 0.7, w, 0.02, 9.5, { t: 0.5, d: 0.04 });
    A('roof', x0 + w / 2, Y + h + 0.36, 0.8, w + 0.7, 0.24, 10.5, { t: 0.62, d: 0.05, from: [0, 5, 0] });
    A('trim', x0 + w / 2, Y + h + 0.1, 5.66, w + 0.42, 0.3, 0.12, { t: 0.66, d: 0.04, from: [0, 0, 3] });
    A('trim', x0 < 0 ? x0 - 0.2 : x1 + 0.2, Y + h + 0.1, 0.7, 0.12, 0.3, 9.7, { t: 0.66, d: 0.04, from: [x0 < 0 ? -3 : 3, 0, 0] });
  };
  low(20.8, 31.6, [], [tall(3, 2), tall(6.5, 2)]);
  for (let i = 0; i < 3; i++) { // three carriage doors
    const x = 22.8 + i * 3.4; A('white', x, 1.6, 5.6, 2.9, 2.7, 0.08, { t: 0.68 + i * 0.012, d: 0.05, from: [0, 0, 4] });
    for (let r = 0; r < 4; r++) A(r === 3 ? 'lit' : 'trim', x, 0.65 + r * 0.64, 5.65, 2.6, r === 3 ? 0.42 : 0.52, 0.04, { t: 0.7 + i * 0.012, d: 0.05, from: [0, 0, 4] });
    for (const q of [-0.65, 0, 0.65]) A('white', x + q, 2.57, 5.68, 0.06, 0.44, 0.04, { t: 0.71 + i * 0.012, d: 0.05, from: [0, 0, 4] });
  }
  low(-24.4, -15.6, [tall(2.3, 3.4, { y0: 0.05, y1: 2.7 }), tall(6.4, 3.4, { y0: 0.05, y1: 2.7 })], [tall(4.7, 5, { y0: 0.05, y1: 2.7 })]);

  // ---- roofs. A gable roof over any block, ridge along x or along z
  const gables = [];
  const triangle = (half, rise, alongX, at, base, mid, dir, t) => {
    for (const [k, off, dep] of [['osb', 0.075, 0.02], ['brick', 0.1, 0.105]]) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-half - 0.18, 0), new THREE.Vector2(half + 0.18, 0), new THREE.Vector2(0, rise + 0.12)]), { depth: dep, bevelEnabled: false }), p = dir > 0 ? at + off : at - off - dep;
      if (alongX) { g.rotateY(Math.PI / 2); g.translate(p, base, mid); } else g.translate(mid, base, p);
      const me = new THREE.Mesh(g, m[k]); me.castShadow = me.receiveShadow = true; me.userData = { k, t, v: alongX ? [dir * 5, 0] : [0, dir * 5] }; gables.push(me); kit.group.add(me);
    }
  };
  function gable({ alongX, from, len, mid, half, rise, base, t, ends = [-1, 1] }) {
    // u runs along the ridge, v across it
    const put = (k, u, y, v, su, sy, sv, rot, o) => (alongX ? A(k, u, y, v, su, sy, sv, { ...o, rx: rot }) : A(k, v, y, u, sv, sy, su, { ...o, rz: -rot }));
    const fly = (s, n) => (alongX ? [0, n, s * 3] : [s * 3, n, 0]);
    const ang = Math.atan2(rise, half), slope = Math.hypot(rise, half) + 0.6, cv = (slope / 2) * Math.cos(ang), cy = (slope / 2) * Math.sin(ang), n = Math.round(len / 0.62), c = from + len / 2;
    for (let i = 0; i <= n; i++) {
      const u = from + (i * len) / n, tt = t + (i / n) * 0.05;
      for (const s of [-1, 1]) put('stud', u, base + rise - cy, mid + s * cv, 0.045, 0.2, slope, s * ang, { t: tt, d: 0.045, from: fly(s, 5) });
      put('stud', u, base + 0.09, mid, 0.045, 0.16, half * 2, 0, { t: tt - 0.015, d: 0.04 });
    }
    put('stud', c, base + rise - 0.05, mid, len, 0.26, 0.06, 0, { t: t - 0.01, d: 0.04, from: [0, 5, 0] });
    for (const s of ends) {
      const e = s < 0 ? from : from + len, q = Math.round(half / 0.25);
      for (let i = 1; i < q * 2; i++) { const v = -half + (i * half) / q, hh = rise * (1 - Math.abs(v) / half) - 0.12; if (hh > 0.1) put('stud', e, base + hh / 2, mid + v, 0.14, hh, 0.045, 0, { t: t + 0.04 + i * 0.001, d: 0.03 }); }
      triangle(half, rise, alongX, e, base, mid, s, 0.48);
    }
    const pn = Math.round((len + 0.9) / 1.4), pw = (len + 0.9) / pn;
    for (const s of [-1, 1]) {
      for (let i = 0; i < pn; i++) {
        const u = from - 0.45 + pw * (i + 0.5), at = (o) => [base + rise - cy + Math.cos(ang) * o, mid + s * (cv + Math.sin(ang) * o)], [y1, v1] = at(0.13), [y2, v2] = at(0.18), k = i / pn;
        put('osb', u, y1, v1, pw - 0.01, 0.02, slope, s * ang, { t: 0.46 + k * 0.05, d: 0.05, from: fly(s, 5) });
        put(alongX ? 'roof' : 'roofz', u, y2, v2, pw, 0.06, slope + 0.06, s * ang, { t: 0.55 + k * 0.07, d: 0.05, from: fly(s, 6) });
      }
      put('trim', c, base - 0.33, mid + s * (half + 0.45), len + 0.7, 0.32, 0.5, 0, { t: 0.64, d: 0.05, from: fly(s, 0) });
      put('black', c, base - 0.1, mid + s * (half + 0.57), len + 0.9, 0.14, 0.14, 0, { t: 0.66, d: 0.04, from: fly(s, 0) });
    }
    put(alongX ? 'roof' : 'roofz', c, base + rise + 0.23, mid, len + 0.9, 0.08, 0.3, 0, { t: 0.65, d: 0.04, from: [0, 4, 0] });
  }
  gable({ alongX: true, from: -7.4, len: 20, mid: 0, half: Z, rise: 3.2, base: mainTop, t: 0.34 });
  for (const s of [-1, 1]) gable({ alongX: false, from: -5.5, len: 13, mid: s < 0 ? -11.4 : 16.6, half: 4, rise: 3, base: wingTop, t: 0.31 });

  // dormers in the main roof
  for (const [i, x] of [-4.6, 0, 5.2, 9.8].entries()) {
    const y = mainTop, o = (k) => ({ t: 0.66 + i * 0.012 + k, d: 0.05, from: [0, 4, 2] });
    A('white', x, y + 1.42, 2.1, 1.5, 1.5, 1.9, o(0)); A('lit', x, y + 1.42, 3.06, 0.9, 1.05, 0.03, o(0.01));
    for (const [dx, dy, a, b] of [[0, 0.52, 0.98, 0.07], [0, -0.52, 0.98, 0.07], [0.46, 0, 0.07, 1.1], [-0.46, 0, 0.07, 1.1], [0, 0, 0.05, 1.05]]) A('black', x + dx, y + 1.42 + dy, 3.09, a, b, 0.05, o(0.01));
    for (const s of [-1, 1]) A('roofz', x + s * 0.44, y + 2.4, 2.05, 1.12, 0.08, 2.3, { ...o(0.02), rz: -s * 0.62 });
    A('white', x, y + 2.3, 2.95, 0.8, 0.34, 0.08, o(0.015));
  }
  // chimneys
  for (const [x, z, h] of [[-6.2, -1.6, 13.6], [11.4, -1.6, 13.6], [-15.95, 1, 10.6], [21.15, 1, 10.6]]) { A('brick', x, h / 2, z, 1, h, 1.5, { t: 0.5, d: 0.001 }); A('concrete', x, h + 0.07, z, 1.25, 0.16, 1.75, { t: 0.79, d: 0.03 }); }

  // ---- the portico: steps, six columns, pediment, balcony
  const pz = Z + 3.1;
  for (let i = 0; i < 3; i++) A('path', DOOR_X, 0.045 + i * 0.09, Z + 2.35 - i * 0.2, 11.4 - i * 0.5, 0.09, 4.6 - i * 0.4, { t: 0.69 + i * 0.01, d: 0.04, from: [0, -0.6, 0] });
  for (const [i, x] of [1.5, -1.5, 3.2, -3.2, 4.9, -4.9].entries()) {
    const o = (k) => ({ t: 0.7 + i * 0.008 + k, d: 0.06, from: [0, 9, 0] });
    A('column', DOOR_X + x, 3.28, pz, 0.56, 5.9, 0.56, o(0)); A('white', DOOR_X + x, 0.38, pz, 0.78, 0.22, 0.78, o(-0.01)); A('white', DOOR_X + x, 6.16, pz, 0.8, 0.2, 0.8, o(0.01));
  }
  A('white', DOOR_X, 6.55, Z + 1.75, 11, 0.6, 3.5, { t: 0.75, d: 0.05, from: [0, 7, 0] }); A('white', DOOR_X, 6.92, Z + 1.8, 11.5, 0.16, 3.9, { t: 0.76, d: 0.05, from: [0, 7, 0] });
  const pg = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-5.6, 0), new THREE.Vector2(5.6, 0), new THREE.Vector2(0, 2)]), { depth: 3.4, bevelEnabled: false }); pg.translate(DOOR_X, 7, Z + 0.15);
  const ped = new THREE.Mesh(pg, m.white); ped.castShadow = ped.receiveShadow = true; ped.userData = { k: 'white', t: 0.77, v: [0, 6] }; gables.push(ped); kit.group.add(ped);
  { const a = Math.atan2(2, 5.6), l = Math.hypot(2, 5.6) + 0.35; for (const s of [-1, 1]) A('roofz', DOOR_X + s * 2.86, 8.08, Z + 1.9, l, 0.1, 4, { t: 0.785, d: 0.05, from: [0, 6, 0], rz: -s * a }); }
  A('lit', DOOR_X, 7.75, Z + 3.57, 0.9, 0.5, 0.04, { t: 0.8, d: 0.03 });
  A('white', DOOR_X, 3.12, Z + 0.65, 3.6, 0.16, 1.1, { t: 0.76, d: 0.04, from: [0, 0, 3] });
  for (let i = 0; i <= 14; i++) A('black', DOOR_X - 1.75 + i * 0.25, 3.62, Z + 1.16, 0.03, 0.85, 0.03, { t: 0.77 + i * 0.001, d: 0.03 }); A('black', DOOR_X, 4.06, Z + 1.16, 3.56, 0.05, 0.07, { t: 0.78, d: 0.03 });
  A('bulb', DOOR_X, 3.02, Z + 0.7, 0.7, 0.03, 0.08, { t: 0.8, d: 0.02 });
  for (const s of [-1, 1]) { A('trim', DOOR_X + s * 0.592, Y + 1.18, Z + 0.03, 0.02, 2.36, 0.34, { t: 0.7, d: 0.03 }); A('trim', DOOR_X + s * 0.7, Y + 1.2, Z + 0.17, 0.2, 2.5, 0.16, { t: 0.7, d: 0.03, from: [0, 0, 2] }); }
  A('trim', DOOR_X, Y + 2.47, Z + 0.17, 1.6, 0.24, 0.16, { t: 0.7, d: 0.03, from: [0, 0, 2] });

  // ---- the grounds: drive, fountain, pool, hedges, lamps
  on = yard;
  for (let i = 0; i < 7; i++) A('path', DOOR_X, 0.05, 9.7 + i * 0.95, 3.2, 0.08, 0.85, { t: 0.8 + i * 0.005, d: 0.03, from: [0, 1, 0] });
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; A('pave', DOOR_X + Math.cos(a) * 6.6, 0.04, 22 + Math.sin(a) * 6.6, 3.1, 0.07 + (i % 4) * 0.002, 3.1, { t: 0.8 + i * 0.002, d: 0.03, from: [0, 1, 0] }); }
  for (let i = 0; i < 9; i++) A('pave', 26.2, 0.035, 7.3 + i * 2, 10, 0.07, 1.96, { t: 0.79 + i * 0.006, d: 0.03, from: [0, 1, 0] });
  for (let i = 0; i < 8; i++) A('pave', 10 + i * 2, 0.03, 23, 1.96, 0.07, 5, { t: 0.82 + i * 0.006, d: 0.03, from: [0, 1, 0] });
  A('path', -20, 0.05, 11.4, 11, 0.1, 9.4, { t: 0.76, d: 0.04, from: [0, -0.4, 0] }); A('water', -20, 0.085, 11.6, 7.6, 0.08, 5.4, { t: 0.82, d: 0.06, from: [0, -0.4, 0] });
  for (let i = 0; i < 3; i++) { const x = -22.6 + i * 2.6; A('white', x, 0.36, 7.9, 0.75, 0.1, 1.7, { t: 0.86 + i * 0.01, d: 0.04 }); A('white', x, 0.62, 7.2, 0.75, 0.1, 0.8, { t: 0.86 + i * 0.01, d: 0.04, rx: 0.8 }); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) A('hedge', DOOR_X + s * 2.4, 0.4, 9.7 + i * 0.75, 0.6, 0.8, 0.72, { t: 0.83 + i * 0.004, d: 0.04, from: [0, -1, 0] });
    A('hedge', DOOR_X + s * 8, 0.45, Z + 0.95, 3.2, 0.9, 0.8, { t: 0.84, d: 0.04, from: [0, -1, 0] }); A('hedge', DOOR_X + s * 14, 0.4, 8.5, 6.6, 0.8, 0.8, { t: 0.85, d: 0.04, from: [0, -1, 0] });
    for (const z of [9.4]) { const s2 = s * 5.6; A('black', DOOR_X + s2, 1.2, z, 0.08, 2.4, 0.08, { t: 0.86, d: 0.04 }); A('black', DOOR_X + s2, 2.76, z, 0.36, 0.06, 0.36, { t: 0.87, d: 0.04 }); A('bulb', DOOR_X + s2, 2.55, z, 0.22, 0.34, 0.22, { t: 0.87, d: 0.04 }); }
  }
  const fountain = new THREE.Group(); fountain.position.set(DOOR_X, 0, 22); yard.group.add(fountain);
  for (const [r0, r1, h, y, k] of [[2.9, 3, 0.55, 0.27, 'white'], [2.65, 2.65, 0.06, 0.53, 'water'], [0.28, 0.4, 1.7, 1.2, 'white'], [1.35, 0.5, 0.3, 1.75, 'white'], [1.2, 1.2, 0.05, 1.89, 'water'], [0.16, 0.22, 1, 2.4, 'white'], [0.7, 0.25, 0.2, 2.85, 'white'], [0.6, 0.6, 0.04, 2.94, 'water']]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 40), m[k]); c.position.y = y; c.castShadow = c.receiveShadow = true; fountain.add(c); }
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, 1.1, 8), new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.7, emissive: '#9fd0ea', emissiveIntensity: 0.25 })); jet.position.y = 3.4; fountain.add(jet);

  on = kit; yard.finish({ noShadow: [m.bulb] }); kitchen(A);
  kit.finish({ noShadow: [m.glass, m.lit, m.brick, m.bulb] });

  // ---- the front door, in the red of the TTT mark
  const hinge = new THREE.Group(); hinge.position.set(DOOR_X - 0.6, Y, Z + 0.08);
  const red = mat('#c62738', { roughness: 0.45, skin: true });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.35, 0.06), red); leaf.position.set(0.6, 1.175, 0);
  const pull = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.9, 0.05), m.brass); pull.position.set(1.06, 1.15, 0.07);
  leaf.castShadow = true; hinge.add(leaf, pull); kit.group.add(hinge);

  // ---- light. Kept apart from the building, so the building can be lifted into another scene
  const rig = new THREE.Group();
  const lights = [[-0.2, 2.2, 0.2, 9, 9], [DOOR_X, 2.55, -0.6, 10, 9], [DOOR_X, 5.2, Z + 2.2, 26, 13], [-20, 1.6, 9, 16, 14]].map(([x, y, z, k, far]) => {
    const l = new THREE.PointLight('#ffd9a8', 0, far, 1.6); l.position.set(x, y, z); l.userData.k = k; rig.add(l); return l;
  });
  // one shadow-casting light at the ceiling gives the kitchen its depth
  const spot = new THREE.SpotLight('#fff0dc', 0, 14, 1.35, 0.6, 1.2); spot.position.set(DOOR_X - 0.3, 2.95, 0.5); spot.target.position.set(DOOR_X - 0.1, 0, -1.6);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.1; spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.02; spot.shadow.radius = 6; spot.shadow.autoUpdate = false; rig.add(spot, spot.target);
  const garden = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4, 8.2), new THREE.MeshBasicMaterial({ color: '#9fb59a' })); garden.position.set(-7.0, 1.7, 0); kit.group.add(garden);

  return {
    group: kit.group, yard: yard.group, rig, parts: [...kit.meshes, ...yard.meshes].reduce((n, [, p]) => n + p.length, 0),
    pose(b, dusk, open, inside) {
      shared.uBrick.value = range(b, 0.56, 0.8);
      kit.pose(b); yard.pose(b);
      gables.forEach((g) => { const { k, t, v } = g.userData, e = k === 'brick' ? 1 : outward(b, t); g.visible = k === 'brick' ? b > 0.56 : b > t; g.position.set(v[0] * (1 - e), k === 'white' ? 6 * (1 - e) : 0, v[1] * (1 - e)); });
      const fk = smooth(range(b, 0.84, 0.92)); fountain.scale.setScalar(Math.max(1e-4, fk)); fountain.visible = fk > 0;
      const dk = smooth(range(b, 0.7, 0.76)); hinge.visible = dk > 0; hinge.position.z = Z + 0.08 + (1 - dk) * 4;
      hinge.rotation.y = open * 1.75;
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
  // left-hand partition, with tall windows onto the garden
  for (const [a, b, y0, y1] of cells(8.2, 2.8, [{ a: 1, b: 3.4, y0: 0.05, y1: 2.25 }, { a: 4.6, b: 7, y0: 0.35, y1: 2.35 }])) A('drywall', -6, e + (y0 + y1) / 2, -4.1 + (a + b) / 2, 0.1, y1 - y0, b - a, o());
  for (const [a, b, y0, y1] of [[1, 3.4, 0.05, 2.25], [4.6, 7, 0.35, 2.35]]) for (let k = 0; k <= 4; k++) { A('cab', -5.98, e + (y0 + y1) / 2, -4.1 + a + ((b - a) * k) / 4, 0.12, y1 - y0, k % 4 ? 0.04 : 0.1, o()); A('cab', -5.98, e + y0 + ((y1 - y0) * k) / 4, -4.1 + (a + b) / 2, 0.12, k % 4 ? 0.03 : 0.1, b - a, o()); }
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
