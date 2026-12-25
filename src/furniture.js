// The furniture, all modelled in code. Every piece stands on y = 0, centred, and faces +z.
// Slots: A = the main colour, B = the wood or metal finish (both editable), F = fixed parts, L = lamp glow.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from './parts.js';
import { scan, dye } from './real.js';

export const COLOURS = [['Ivory', '#e6dfd2'], ['Sand', '#c2a988'], ['Stone', '#8f8c86'], ['Charcoal', '#34363b'], ['Navy', '#21375f'], ['Sky', '#7fa3bd'], ['Forest', '#33513f'], ['Sage', '#94a488'], ['Rust', '#a9502f'], ['Red', '#c62738'], ['Mustard', '#cf9a35'], ['Blush', '#d7a59b'], ['Plum', '#5d3450'], ['Cognac', '#8a4f2a'], ['As made', null]];
export const FINISHES = [['Oak', '#b98a56'], ['Walnut', '#5f3d27'], ['Ebony', '#1d1b1a'], ['White', '#e9e6e0'], ['Brass', '#b8903f'], ['Steel', '#8d9298'], ['As made', null]];
export const MADE = [COLOURS.length - 1, FINISHES.length - 1]; // a scanned piece in its own photographed colours

function kit(draw) {
  const S = { A: [], B: [], F: [], L: [] }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  const put = (slot, g, x, y, z, { rx = 0, ry = 0, rz = 0, c = '#888' } = {}) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
    g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    if (slot === 'F') { col.set(c); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    S[slot].push(g);
  };
  // b: soft box from its underside. c: cylinder. s: ball
  const b = (slot, x, y, z, w, h, d, r = 0.02, o) => put(slot, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05)) : new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, o);
  const c = (slot, x, y, z, r, h, o = {}) => put(slot, new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 20), x, y + h / 2, z, o);
  const s = (slot, x, y, z, r, o = {}) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1); put(slot, g, x, y, z, o); };
  const legs = (slot, w, d, h, r = 0.022, inset = 0.06) => { for (const i of [-1, 1]) for (const j of [-1, 1]) c(slot, i * (w / 2 - inset), 0, j * (d / 2 - inset), r * 0.7, h, { top: r, n: 10 }); };
  draw({ b, c, s, legs, put });
  return Object.fromEntries(Object.entries(S).filter(([, l]) => l.length).map(([k, l]) => [k, mergeGeometries(l)]));
}

/* ---- shared drawings */
const seat = (w, d, n, { arm = 0.16, back = 0.82, chaise = 0 } = {}) => ({ b, legs }) => {
  legs('B', w, d, 0.13, 0.03, 0.1); b('A', 0, 0.12, 0, w, 0.2, d, 0.05);
  const inner = w - arm * 2, cw = inner / n;
  for (let i = 0; i < n; i++) { const x = -inner / 2 + cw * (i + 0.5); b('A', x, 0.31, 0.06, cw - 0.015, 0.17, d - 0.22, 0.06); b('A', x, 0.42, -d / 2 + 0.25, cw - 0.03, 0.42, 0.18, 0.08, { rx: -0.16 }); }
  b('A', 0, 0.2, -d / 2 + 0.09, w, back - 0.2, 0.17, 0.07);
  if (arm) for (const s of [-1, 1]) b('A', s * (w / 2 - arm / 2), 0.2, 0, arm, 0.42, d, 0.06);
  if (chaise) { b('A', w / 2 - 0.5, 0.12, d / 2 + chaise / 2 - 0.05, 1, 0.2, chaise, 0.05); b('A', w / 2 - 0.5, 0.31, d / 2 + chaise / 2 - 0.1, 0.96, 0.17, chaise + 0.1, 0.06); }
  if (n > 1) for (const s of [-1, 1]) b('F', s * (inner / 2 - 0.22), 0.5, 0.0, 0.4, 0.36, 0.13, 0.06, { c: '#d9cfbf', rx: -0.35, rz: s * 0.12 });
};
const table = (w, d, h, r = 0.03) => ({ b, legs }) => { b('B', 0, h - 0.05, 0, w, 0.05, d, r); legs('B', w, d, h - 0.04, 0.04, 0.12); };
const rounds = (r, h) => ({ c }) => { c('B', 0, h - 0.04, 0, r, 0.04, { n: 40 }); c('B', 0, 0.03, 0, 0.05, h - 0.06); c('B', 0, 0, 0, r * 0.55, 0.03, { n: 32 }); };
const bed = (w, d) => ({ b, legs }) => {
  legs('B', w, d, 0.14, 0.04, 0.1); b('B', 0, 0.12, 0, w, 0.2, d, 0.03); b('A', 0, 0.1, -d / 2 + 0.05, w + 0.12, 1.15, 0.14, 0.06); b('F', 0, 0.3, 0.04, w - 0.06, 0.24, d - 0.14, 0.08, { c: '#f1eee8' });
  b('A', 0, 0.36, d * 0.17, w + 0.02, 0.21, d * 0.62, 0.08); b('F', 0, 0.56, -d * 0.16, w - 0.02, 0.035, 0.32, 0.015, { c: '#f1eee8' });
  const n = w > 1.4 ? 2 : 1; for (let i = 0; i < n; i++) { const x = n > 1 ? (i - 0.5) * w * 0.48 : 0; b('F', x, 0.53, -d / 2 + 0.36, Math.min(0.8, w * 0.66), 0.17, 0.42, 0.08, { c: '#faf8f4', rx: 0.35 }); if (n > 1) b('A', x * 0.8, 0.56, -d / 2 + 0.62, 0.48, 0.14, 0.32, 0.06, { rx: 0.55 }); }
};
const drawers = (w, h, d, cols, rows) => ({ b, legs }) => { legs('B', w, d, 0.12, 0.025, 0.06); b('B', 0, 0.1, 0, w, h - 0.1, d, 0.015); const cw = (w - 0.06) / cols, rh = (h - 0.17) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = -w / 2 + 0.03 + cw * (i + 0.5), y = 0.13 + rh * j; b('A', x, y + 0.01, d / 2 + 0.005, cw - 0.025, rh - 0.025, 0.025, 0.008); b('F', x, y + rh / 2 - 0.008, d / 2 + 0.03, Math.min(0.16, cw * 0.5), 0.016, 0.02, 0.005, { c: '#c09a4e' }); } };
const shelf = (w, h, d) => ({ b }) => { for (const s of [-1, 1]) b('B', s * (w / 2 - 0.02), 0, 0, 0.04, h, d, 0.006); b('A', 0, 0, -d / 2 + 0.012, w - 0.04, h, 0.02, 0); const n = Math.round(h / 0.36), C = ['#7b2f2c', '#24405f', '#d8c9ae', '#3e5445', '#c08a3c', '#53504d']; for (let i = 0; i <= n; i++) b('B', 0, (i * (h - 0.04)) / n, 0, w, 0.035, d, 0.004); for (let i = 0; i < n; i++) { let x = -w / 2 + 0.09; const y = (i * (h - 0.04)) / n + 0.035, end = w * (i % 2 ? 0.1 : 0.3); let k = i * 3; while (x < end) { const bw = 0.03 + ((k * 7) % 5) * 0.007, bh = 0.2 + ((k * 5) % 4) * 0.022; b('F', x, y, 0, bw, bh, d * 0.66, 0, { c: C[k++ % 6] }); x += bw + 0.004; } b('F', w * 0.33, y, 0, 0.16, 0.13 + (i % 3) * 0.04, 0.16, 0.05, { c: i % 2 ? '#e3dccf' : '#8f5b3c' }); } };
const plant = (h, r, pot, n) => ({ c, s, put }) => { c('A', 0, 0, 0, pot * 0.76, pot * 1.5, { top: pot }); c('F', 0, pot * 1.42, 0, pot * 0.9, 0.03, { c: '#3a2a1e' }); c('F', 0, pot * 1.4, 0, 0.022, h - pot * 1.6 - r * 0.6, { c: '#6b4d33', n: 7 }); for (let i = 0; i < n; i++) { const a = i * 2.4, u = i / n, g = new THREE.SphereGeometry(r * 0.42, 7, 5); g.scale(0.5, 0.1, 1.25); g.translate(0, 0, r * 0.5); put('F', g, 0, h - r * (1.25 - u * 1.1), 0, { ry: a, rx: -0.75 + u * 0.2 - (i % 3) * 0.24, c: ['#3f6b3c', '#527f47', '#335a35'][i % 3] }); } };
const chair = (soft) => ({ b, legs }) => { legs('B', 0.46, 0.48, 0.45, 0.022, 0.04); b(soft ? 'A' : 'B', 0, 0.43, 0, 0.48, soft ? 0.09 : 0.035, 0.48, soft ? 0.035 : 0.012); if (soft) b('A', 0, 0.5, -0.215, 0.46, 0.44, 0.07, 0.03, { rx: -0.1 }); else { for (const x of [-0.2, 0.2]) b('B', x, 0.45, -0.22, 0.035, 0.5, 0.035, 0.01, { rx: -0.08 }); for (let i = 0; i < 3; i++) b('B', 0, 0.58 + i * 0.13, -0.235, 0.4, 0.06, 0.02, 0.006); b('A', 0, 0.465, 0, 0.42, 0.035, 0.42, 0.015); } };
const tv = (w) => ({ b, put }) => { b('F', 0, 0, 0, w, w * 0.57, 0.05, 0.012, { c: '#101114' }); b('F', 0, 0.025, 0.028, w - 0.05, w * 0.57 - 0.05, 0.006, 0, { c: '#24466e' }); b('F', w * 0.18, w * 0.12, 0.032, w * 0.4, w * 0.2, 0.004, 0, { c: '#d98f5f' }); b('F', -w * 0.2, w * 0.1, 0.032, w * 0.3, w * 0.12, 0.004, 0, { c: '#7fb0cf' }); };
const cabinet = (w, h, d, n, top) => ({ b }) => { b('F', 0, 0, -0.02, w - 0.04, 0.09, d - 0.08, 0, { c: '#2a2a2c' }); b('A', 0, 0.09, 0, w, h - 0.09 - (top ? 0.04 : 0), d, 0.008); const cw = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + cw * (i + 0.5); b('A', x, 0.13, d / 2 + 0.008, cw - 0.03, h - 0.24, 0.02, 0.008); b('B', x + (i % 2 ? -1 : 1) * (cw / 2 - 0.06), h > 1 ? h * 0.45 : h - 0.36, d / 2 + 0.035, 0.016, 0.18, 0.02, 0.006); } if (top) b('F', 0, h - 0.04, 0.01, w + 0.03, 0.04, d + 0.04, 0.008, { c: '#efece6' }); };

/* ---- the catalogue: [name, group, width, depth, colour, finish, drawing, flags] */
const T = {
  sofa: ['Three-seat sofa', 'Seating', 2.3, 0.98, 4, 1, seat(2.3, 0.98, 3)],
  sectional: ['Corner sofa', 'Seating', 2.9, 1.9, 2, 1, (k) => { const g = { ...k, b: (s, x, y, z, ...r) => k.b(s, x, y, z - 0.46, ...r), legs: () => {} }; seat(2.9, 0.98, 3, { chaise: 0.95 })(g); for (const [x, z] of [[-1.35, -0.85], [1.35, -0.85], [-1.35, -0.05], [1.35, 0.85], [0.55, 0.85]]) k.c('B', x, 0, z, 0.025, 0.13); }],
  loveseat: ['Loveseat', 'Seating', 1.65, 0.95, 7, 0, seat(1.65, 0.95, 2)],
  armchair: ['Armchair', 'Seating', 0.92, 0.9, 13, 1, seat(0.92, 0.9, 1, { arm: 0.17 })],
  lounge: ['Lounge chair', 'Seating', 0.78, 0.86, 8, 1, ({ b, legs }) => { legs('B', 0.72, 0.76, 0.3, 0.024, 0.05); b('A', 0, 0.28, 0.05, 0.66, 0.14, 0.68, 0.06, { rx: 0.08 }); b('A', 0, 0.36, -0.28, 0.66, 0.62, 0.14, 0.06, { rx: -0.32 }); for (const s of [-1, 1]) { b('B', s * 0.36, 0.52, 0, 0.05, 0.03, 0.66, 0.012); b('B', s * 0.36, 0.28, 0.28, 0.035, 0.26, 0.035, 0.01); } }],
  ottoman: ['Ottoman', 'Seating', 0.8, 0.8, 10, 1, ({ b, legs }) => { legs('B', 0.7, 0.7, 0.12, 0.03); b('A', 0, 0.1, 0, 0.8, 0.32, 0.8, 0.09); }],
  bench: ['Bench', 'Seating', 1.35, 0.44, 0, 1, ({ b, legs }) => { legs('B', 1.3, 0.42, 0.4, 0.026); b('A', 0, 0.38, 0, 1.35, 0.11, 0.44, 0.045); }],
  recliner: ['Theater recliner', 'Seating', 0.95, 1.05, 3, 2, ({ b }) => { b('F', 0, 0, 0, 0.85, 0.12, 0.8, 0.02, { c: '#17181a' }); b('A', 0, 0.12, 0.08, 0.6, 0.34, 0.8, 0.09); b('A', 0, 0.36, -0.34, 0.64, 0.78, 0.24, 0.1, { rx: -0.2 }); b('A', 0, 0.2, 0.47, 0.58, 0.24, 0.12, 0.05, { rx: 0.35 }); for (const s of [-1, 1]) { b('A', s * 0.385, 0.08, 0.02, 0.18, 0.54, 0.9, 0.07); b('B', s * 0.385, 0.6, 0.26, 0.1, 0.03, 0.12, 0.01); } }],
  coffee: ['Coffee table', 'Tables', 1.3, 0.7, 0, 1, ({ b, legs }) => { table(1.3, 0.7, 0.4)({ b, legs }); b('B', 0, 0.12, 0, 1.12, 0.025, 0.54, 0.008); b('F', -0.3, 0.4, 0, 0.3, 0.04, 0.22, 0.004, { c: '#24405f' }); b('F', -0.29, 0.44, 0, 0.26, 0.035, 0.2, 0.004, { c: '#d8c9ae' }); b('F', 0.32, 0.4, 0.05, 0.17, 0.12, 0.17, 0.05, { c: '#e6e0d5' }); }],
  coffeeround: ['Round coffee table', 'Tables', 0.95, 0.95, 0, 0, rounds(0.47, 0.38)],
  side: ['Side table', 'Tables', 0.5, 0.5, 0, 4, ({ c, b }) => { rounds(0.25, 0.56)({ c }); b('F', 0.05, 0.56, 0.02, 0.17, 0.03, 0.12, 0.004, { c: '#7b2f2c' }); }],
  console: ['Console table', 'Tables', 1.5, 0.4, 0, 1, ({ b, legs, c, s }) => { table(1.5, 0.4, 0.8)({ b, legs }); b('A', 0, 0.62, 0, 1.36, 0.12, 0.34, 0.01); c('F', -0.5, 0.8, 0, 0.07, 0.24, { top: 0.045, c: '#d8d2c6' }); s('F', -0.5, 1.12, 0, 0.13, { c: '#c9a0a0' }); b('F', 0.45, 0.8, 0, 0.26, 0.05, 0.2, 0.006, { c: '#3e5445' }); }],
  dining: ['Dining table', 'Tables', 2.3, 1.05, 0, 1, ({ b, c, s }) => { b('B', 0, 0.71, 0, 2.3, 0.055, 1.05, 0.02); for (const x of [-0.78, 0.78]) { b('B', x, 0.06, 0, 0.12, 0.65, 0.56, 0.015); b('B', x, 0, 0, 0.16, 0.06, 0.82, 0.015); } b('A', 0, 0.767, 0, 1.6, 0.006, 0.34, 0); c('F', 0, 0.77, 0, 0.09, 0.18, { top: 0.06, c: '#e8e3d9' }); s('F', 0, 1.06, 0, 0.17, { c: '#5b8050', sy: 0.8 }); for (const x of [-0.7, 0, 0.7]) for (const z of [-0.36, 0.36]) c('F', x, 0.767, z, 0.12, 0.012, { c: '#f3f0ea' }); }, 't'],
  dininground: ['Round dining table', 'Tables', 1.4, 1.4, 0, 0, ({ c, s }) => { c('B', 0, 0.71, 0, 0.7, 0.05, { n: 48 }); c('B', 0, 0.06, 0, 0.16, 0.66, { top: 0.1 }); c('B', 0, 0, 0, 0.36, 0.06, { n: 32 }); c('F', 0, 0.76, 0, 0.12, 0.09, { top: 0.17, c: '#d8d2c6' }); s('F', 0.04, 0.86, 0, 0.05, { c: '#a9502f' }); s('F', -0.05, 0.86, 0.03, 0.05, { c: '#cf9a35' }); }, 't'],
  desk: ['Desk', 'Tables', 1.6, 0.75, 0, 1, ({ b }) => { b('B', 0, 0.7, 0, 1.6, 0.045, 0.75, 0.012); b('B', -0.76, 0, 0, 0.045, 0.7, 0.68, 0.008); b('A', 0.55, 0.1, 0, 0.42, 0.6, 0.66, 0.01); for (let i = 0; i < 3; i++) b('F', 0.55, 0.22 + i * 0.19, -0.34, 0.14, 0.015, 0.02, 0.004, { c: '#c09a4e' }); b('F', 0, 0.745, 0.2, 0.24, 0.012, 0.16, 0.004, { c: '#8d9298' }); b('F', 0, 0.76, 0.22, 0.03, 0.14, 0.03, 0, { c: '#8d9298' }); b('F', 0, 0.86, 0.2, 0.62, 0.36, 0.025, 0.008, { c: '#15171b' }); b('F', 0, 0.875, 0.184, 0.59, 0.33, 0.004, 0, { c: '#3f6f9c' }); b('F', 0, 0.745, -0.12, 0.42, 0.015, 0.14, 0.004, { c: '#e3e1dc' }); }, 't'],
  dchair: ['Upholstered chair', 'Chairs', 0.48, 0.52, 7, 1, chair(true), 'c'],
  wchair: ['Wooden chair', 'Chairs', 0.48, 0.5, 0, 0, chair(false), 'c'],
  officechair: ['Office chair', 'Chairs', 0.62, 0.62, 3, 5, ({ b, c }) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; b('B', Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15, 0.045, 0.035, 0.3, 0.01, { ry: a }); c('F', Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28, 0.03, 0.06, { c: '#17181a', n: 10 }); } c('B', 0, 0.07, 0, 0.03, 0.36); b('A', 0, 0.43, 0.02, 0.5, 0.09, 0.5, 0.04); b('A', 0, 0.55, -0.24, 0.46, 0.62, 0.07, 0.03, { rx: -0.12 }); for (const s of [-1, 1]) { b('B', s * 0.28, 0.48, 0, 0.03, 0.18, 0.04, 0.008); b('F', s * 0.28, 0.65, 0.02, 0.06, 0.03, 0.26, 0.012, { c: '#17181a' }); } }, 'c'],
  stool: ['Counter stool', 'Chairs', 0.42, 0.42, 13, 2, ({ b, legs }) => { legs('B', 0.4, 0.4, 0.62, 0.02, 0.03); b('B', 0, 0.2, 0, 0.34, 0.02, 0.34, 0.006); b('A', 0, 0.61, 0, 0.42, 0.08, 0.4, 0.035); b('A', 0, 0.72, -0.18, 0.4, 0.2, 0.05, 0.02); }, 'c'],
  tvunit: ['TV and media unit', 'Storage', 2.1, 0.46, 0, 1, (k) => { drawers(2.1, 0.52, 0.42, 4, 1)(k); tv(1.6)({ ...k, b: (s, x, y, z, ...r) => k.b(s, x, y + 0.58, z - 0.08, ...r) }); }],
  bookcase: ['Bookcase', 'Storage', 1.2, 0.34, 0, 1, shelf(1.2, 2.1, 0.34)],
  lowshelf: ['Low bookshelf', 'Storage', 1.3, 0.34, 5, 3, shelf(1.3, 0.8, 0.34)],
  sideboard: ['Sideboard', 'Storage', 1.75, 0.46, 0, 1, (k) => { drawers(1.75, 0.82, 0.44, 3, 1)(k); k.c('F', 0.55, 0.82, 0, 0.09, 0.26, { top: 0.05, c: '#8f5b3c' }); k.b('F', -0.4, 0.82, 0, 0.44, 0.03, 0.26, 0.01, { c: '#c09a4e' }); }],
  dresser: ['Dresser', 'Storage', 1.5, 0.48, 0, 1, drawers(1.5, 0.86, 0.46, 2, 3)],
  nightstand: ['Nightstand with lamp', 'Storage', 0.52, 0.42, 0, 1, (k) => { drawers(0.52, 0.55, 0.4, 1, 2)(k); k.c('B', 0, 0.55, 0, 0.07, 0.24, { top: 0.03 }); k.c('L', 0, 0.78, 0, 0.15, 0.2, { top: 0.11 }); }],
  wardrobe: ['Wardrobe', 'Storage', 1.7, 0.62, 0, 4, cabinet(1.7, 2.2, 0.6, 3)],
  toybox: ['Toy chest', 'Storage', 0.85, 0.45, 5, 3, ({ b, s }) => { b('A', 0, 0, 0, 0.85, 0.4, 0.45, 0.03); b('B', 0, 0.4, 0, 0.88, 0.05, 0.48, 0.015); s('F', -0.2, 0.55, 0, 0.1, { c: '#c62738' }); b('F', 0.15, 0.45, 0.02, 0.15, 0.15, 0.15, 0.015, { c: '#cf9a35', ry: 0.4 }); }],
  bed: ['King bed', 'Beds', 2.05, 2.2, 4, 1, bed(1.95, 2.15)],
  queen: ['Queen bed', 'Beds', 1.65, 2.15, 7, 0, bed(1.55, 2.1)],
  single: ['Single bed', 'Beds', 1.15, 2.05, 5, 3, bed(1.05, 2)],
  bunk: ['Bunk bed', 'Beds', 1.15, 2.1, 5, 0, ({ b }) => { for (const x of [-0.52, 0.52]) for (const z of [-0.98, 0.98]) b('B', x, 0, z, 0.08, 1.8, 0.08, 0.01); for (const y of [0.28, 1.2]) { b('B', 0, y, 0, 1.04, 0.1, 1.96, 0.01); b('F', 0, y + 0.08, 0, 0.98, 0.15, 1.88, 0.05, { c: '#f1eee8' }); b('A', 0, y + 0.13, 0.28, 1.01, 0.13, 1.3, 0.05); b('F', 0, y + 0.22, -0.72, 0.62, 0.12, 0.34, 0.05, { c: '#faf8f4' }); } b('B', 0.52, 1.52, -0.3, 0.03, 0.08, 1.3, 0.008); for (let i = 0; i < 5; i++) b('B', 0.56, 0.3 + i * 0.27, 0.72, 0.04, 0.035, 0.42, 0.008); }],
  crib: ['Crib', 'Beds', 0.75, 1.35, 11, 3, ({ b }) => { for (const x of [-0.35, 0.35]) { for (let i = 0; i <= 10; i++) b('B', x, 0.1, -0.64 + i * 0.128, 0.02, 0.8, 0.02, 0); b('B', x, 0.9, 0, 0.04, 0.05, 1.34, 0.012); } for (const z of [-0.655, 0.655]) b('B', 0, 0.05, z, 0.74, 0.95, 0.035, 0.015); b('F', 0, 0.38, 0, 0.66, 0.12, 1.26, 0.04, { c: '#f7f4ee' }); b('A', 0, 0.48, 0.2, 0.64, 0.05, 0.7, 0.02); }],
  floorlamp: ['Floor lamp', 'Lighting', 0.45, 0.45, 0, 4, ({ c }) => { c('B', 0, 0, 0, 0.16, 0.025); c('B', 0, 0.02, 0, 0.013, 1.4, { n: 10 }); c('L', 0, 1.36, 0, 0.22, 0.28, { top: 0.16 }); }],
  arclamp: ['Arc lamp', 'Lighting', 0.5, 1.2, 0, 4, ({ c, b }) => { b('F', 0, 0, -0.45, 0.32, 0.06, 0.32, 0.01, { c: '#e6e3dc' }); c('B', 0, 0.05, -0.45, 0.016, 1.55, { n: 10 }); for (let i = 0; i < 6; i++) { const a = (i + 0.5) * 0.26; c('B', 0, 1.6 + Math.sin(a) * 0.42 - 0.09, -0.45 + (1 - Math.cos(a)) * 0.9, 0.015, 0.21, { rx: a, n: 8 }); } c('L', 0, 1.7, 0.48, 0.2, 0.16, { top: 0.1 }); }],
  chandelier: ['Chandelier', 'Lighting', 0.9, 0.9, 0, 4, ({ c, s, b }) => { c('B', 0, 2.1, 0, 0.012, 0.75, { n: 8 }); c('B', 0, 2.82, 0, 0.08, 0.04); s('B', 0, 2.08, 0, 0.07); for (let i = 0; i < 8; i++) { const a = i * 0.7854; b('B', Math.sin(a) * 0.2, 2.03, Math.cos(a) * 0.2, 0.018, 0.018, 0.42, 0.004, { ry: a }); c('B', Math.sin(a) * 0.4, 2.04, Math.cos(a) * 0.4, 0.025, 0.06, { n: 10 }); c('L', Math.sin(a) * 0.4, 2.1, Math.cos(a) * 0.4, 0.028, 0.12, { top: 0.018, n: 10 }); } }, 'h'],
  pendants: ['Pendant trio', 'Lighting', 1.5, 0.3, 0, 4, ({ c, b }) => { b('B', 0, 2.83, 0, 1.3, 0.03, 0.08, 0.008); for (const x of [-0.52, 0, 0.52]) { c('B', x, 2.05, 0, 0.008, 0.78, { n: 8 }); c('L', x, 1.86, 0, 0.13, 0.2, { top: 0.05 }); } }, 'h'],
  island: ['Kitchen island', 'Kitchen', 2.2, 1, 3, 4, (k) => { cabinet(2.1, 0.92, 0.72, 4)(k); k.b('F', 0, 0.9, -0.08, 2.2, 0.05, 1, 0.01, { c: '#f1eee8' }); k.b('F', 0.5, 0.94, 0.08, 0.5, 0.012, 0.36, 0.004, { c: '#22252a' }); k.c('B', 0.5, 0.94, -0.16, 0.014, 0.32, { n: 8 }); k.b('B', 0.5, 1.24, -0.07, 0.024, 0.024, 0.2, 0.006); k.c('F', -0.5, 0.95, 0, 0.16, 0.07, { top: 0.2, c: '#8f5b3c' }); for (let i = 0; i < 4; i++) k.s('F', -0.5 + Math.cos(i * 1.57) * 0.07, 1.04, Math.sin(i * 1.57) * 0.07, 0.05, { c: i % 2 ? '#a9502f' : '#cf9a35' }); }, 't'],
  counter: ['Base cabinets', 'Kitchen', 2, 0.64, 0, 4, cabinet(1.97, 0.92, 0.6, 4, true)],
  sinkunit: ['Sink cabinet', 'Kitchen', 1.2, 0.64, 0, 4, (k) => { cabinet(1.17, 0.92, 0.6, 2, true)(k); k.b('F', 0, 0.916, 0.03, 0.72, 0.01, 0.4, 0.004, { c: '#595e64' }); k.c('B', 0, 0.92, -0.22, 0.015, 0.34, { n: 8 }); k.b('B', 0, 1.24, -0.12, 0.026, 0.026, 0.22, 0.006); }],
  pantry: ['Tall pantry', 'Kitchen', 1, 0.62, 0, 4, cabinet(1, 2.3, 0.6, 2)],
  fridge: ['Refrigerator', 'Kitchen', 0.95, 0.78, 0, 5, ({ b }) => { b('B', 0, 0.03, 0, 0.93, 1.85, 0.7, 0.015); for (const s of [-1, 1]) { b('B', s * 0.232, 0.72, 0.36, 0.455, 1.13, 0.05, 0.015); b('F', s * 0.05, 0.9, 0.41, 0.025, 0.75, 0.03, 0.008, { c: '#d5d8db' }); } b('B', 0, 0.06, 0.36, 0.92, 0.63, 0.05, 0.015); b('F', 0, 0.58, 0.41, 0.7, 0.025, 0.03, 0.008, { c: '#d5d8db' }); b('F', -0.23, 1.2, 0.388, 0.2, 0.3, 0.004, 0, { c: '#1b1d21' }); }],
  range: ['Range and hood', 'Kitchen', 0.92, 0.7, 0, 5, ({ b, c }) => { b('B', 0, 0.06, 0, 0.9, 0.86, 0.64, 0.01); b('F', 0, 0.2, 0.325, 0.7, 0.4, 0.01, 0.004, { c: '#15171b' }); b('F', 0, 0.66, 0.36, 0.72, 0.028, 0.03, 0.008, { c: '#d5d8db' }); for (let i = 0; i < 5; i++) c('F', -0.32 + i * 0.16, 0.78, 0.34, 0.03, 0.04, { c: '#c62738', rx: 1.57, n: 12 }); b('F', 0, 0.92, 0, 0.86, 0.02, 0.58, 0.004, { c: '#17181a' }); for (const x of [-0.27, 0, 0.27]) for (const z of [-0.14, 0.14]) c('F', x, 0.94, z, 0.09, 0.02, { c: '#33363b' }); b('B', 0, 1.7, -0.06, 0.92, 0.1, 0.5, 0.01); b('B', 0, 1.8, -0.17, 0.34, 1, 0.28, 0.01); }],
  tub: ['Freestanding tub', 'Bath', 1.75, 0.85, 0, 4, ({ put, c, b }) => { const o = new THREE.CylinderGeometry(0.44, 0.34, 0.58, 40, 1, true); o.scale(1.95, 1, 0.95); put('A', o, 0, 0.29, 0); const i = new THREE.CylinderGeometry(0.4, 0.3, 0.5, 40, 1, true); i.scale(1.95, 1, 0.95); i.index.array.reverse(); i.computeVertexNormals(); put('A', i, 0, 0.33, 0); const r = new THREE.TorusGeometry(0.42, 0.022, 8, 48); r.rotateX(Math.PI / 2); r.scale(1.95, 1, 0.95); put('A', r, 0, 0.58, 0); const w = new THREE.CylinderGeometry(0.38, 0.38, 0.01, 40); w.scale(1.95, 1, 0.95); put('F', w, 0, 0.44, 0, { c: '#a9cfdc' }); c('B', 0, 0, -0.41, 0.018, 0.85, { n: 10 }); b('B', 0, 0.83, -0.33, 0.03, 0.03, 0.2, 0.008); }],
  vanity: ['Double vanity', 'Bath', 1.7, 0.56, 4, 4, (k) => { cabinet(1.66, 0.86, 0.52, 4, true)(k); for (const x of [-0.42, 0.42]) { k.c('F', x, 0.86, 0.02, 0.15, 0.1, { top: 0.2, c: '#fbfaf7' }); k.c('B', x, 0.86, -0.19, 0.013, 0.26, { n: 8 }); k.b('B', x, 1.1, -0.13, 0.02, 0.02, 0.14, 0.005); k.b('F', x, 1.25, -0.25, 0.6, 0.8, 0.02, 0.01, { c: '#b9ccd6' }); k.b('L', x, 2.1, -0.24, 0.42, 0.06, 0.05, 0.01); } }],
  toilet: ['Toilet', 'Bath', 0.42, 0.72, 0, 3, ({ b, c, put }) => { b('F', 0, 0, 0.02, 0.24, 0.36, 0.42, 0.08, { c: '#f7f5f1' }); const g = new THREE.CylinderGeometry(0.19, 0.14, 0.16, 28); g.scale(1, 1, 1.3); put('F', g, 0, 0.36, 0.08, { c: '#fbfaf7' }); const l = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 28); l.scale(1, 1, 1.3); put('B', l, 0, 0.455, 0.08); b('F', 0, 0.34, -0.27, 0.4, 0.42, 0.17, 0.03, { c: '#fbfaf7' }); }],
  shower: ['Glass shower', 'Bath', 1.3, 1, 0, 2, ({ b, c }) => { b('F', 0, 0, 0, 1.3, 0.07, 1, 0.01, { c: '#dedbd5' }); b('F', 0, 0.07, -0.48, 1.3, 2.13, 0.04, 0, { c: '#cfcac2' }); for (const x of [-0.63, 0.63]) for (const z of [-0.46, 0.48]) b('B', x, 0.07, z, 0.03, 2.1, 0.03, 0.004); for (const z of [0.48]) b('B', 0, 2.14, z, 1.28, 0.03, 0.03, 0.004); for (const x of [-0.63, 0.63]) b('B', x, 2.14, 0, 0.03, 0.03, 0.95, 0.004); b('B', 0.1, 0.95, 0.51, 0.02, 0.4, 0.02, 0.005); c('B', 0, 2.02, -0.2, 0.13, 0.02); b('B', 0, 2.05, -0.33, 0.02, 0.02, 0.28, 0.004); }, 'g'],
  towels: ['Towel ladder', 'Bath', 0.6, 0.3, 5, 0, ({ b }) => { for (const x of [-0.25, 0.25]) b('B', x, 0, 0, 0.035, 1.75, 0.035, 0.008, { rx: -0.12 }); for (let i = 0; i < 5; i++) b('B', 0, 0.3 + i * 0.33, 0.07 - i * 0.04, 0.5, 0.025, 0.025, 0.006); b('A', 0, 0.62, 0.03, 0.42, 0.36, 0.07, 0.02); b('F', 0, 1.06, -0.02, 0.4, 0.24, 0.06, 0.02, { c: '#f1eee8' }); }],
  piano: ['Grand piano', 'Fun', 1.5, 1.75, 0, 2, ({ put, b, c }) => { const sh = new THREE.Shape(); sh.moveTo(-0.73, 0.62); sh.lineTo(0.73, 0.62); sh.lineTo(0.73, 0.1); sh.bezierCurveTo(0.7, -0.5, 0.1, -0.35, 0.02, -0.75); sh.bezierCurveTo(-0.05, -1.05, -0.73, -1.05, -0.73, -0.7); const body = new THREE.ExtrudeGeometry(sh, { depth: 0.27, bevelEnabled: false, curveSegments: 16 }); body.rotateX(Math.PI / 2); body.scale(1, 1, 1); put('B', body, 0, 0.93, 0); const lid = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false, curveSegments: 16 }); lid.rotateX(Math.PI / 2); lid.translate(0.73, 0, 0); put('B', lid, -0.73, 0.96, 0, { rz: 0.5 }); b('B', 0, 0.66, 0.68, 1.46, 0.07, 0.28, 0.01); b('F', 0, 0.73, 0.7, 1.3, 0.015, 0.16, 0, { c: '#f7f5f1' }); for (let i = 0; i < 25; i++) if (![2, 6].includes(i % 7)) b('F', -0.62 + i * 0.052, 0.744, 0.66, 0.02, 0.014, 0.09, 0, { c: '#141414' }); for (const [x, z] of [[-0.6, 0.55], [0.6, 0.55], [-0.35, -0.65]]) c('B', x, 0, z, 0.03, 0.67, { top: 0.05 }); }],
  pool: ['Pool table', 'Fun', 2.6, 1.45, 6, 1, ({ b, c, s }) => { b('B', 0, 0.5, 0, 2.56, 0.26, 1.42, 0.03); b('A', 0, 0.755, 0, 2.32, 0.012, 1.18, 0); for (const z of [-0.65, 0.65]) b('B', 0, 0.74, z, 2.6, 0.07, 0.13, 0.02); for (const x of [-1.235, 1.235]) b('B', x, 0.74, 0, 0.13, 0.07, 1.43, 0.02); for (const x of [-1.05, 1.05]) for (const z of [-0.52, 0.52]) b('B', x, 0, z, 0.16, 0.5, 0.16, 0.03); for (const x of [-1.13, 0, 1.13]) for (const z of [-0.57, 0.57]) c('F', x, 0.767, z, 0.055, 0.004, { c: '#0d0d0d' }); const C = ['#c62738', '#cf9a35', '#21375f', '#5d3450', '#a9502f', '#33513f']; let k = 0; for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) s('F', 0.5 + i * 0.07, 0.797, (j - i / 2) * 0.08, 0.034, { c: C[k++ % 6] }); s('F', -0.6, 0.797, 0.1, 0.034, { c: '#ffffff' }); b('F', -0.75, 0.82, 0.2, 1.3, 0.02, 0.02, 0.006, { c: '#b98a56', ry: 0.25 }); }],
  barcart: ['Bar cart', 'Fun', 0.8, 0.45, 0, 4, ({ b, c }) => { for (const x of [-0.37, 0.37]) for (const z of [-0.19, 0.19]) { b('B', x, 0.08, z, 0.02, 0.78, 0.02, 0.004); c('F', x, 0, z, 0.035, 0.07, { c: '#17181a', n: 10 }); } for (const y of [0.25, 0.7]) b('B', 0, y, 0, 0.76, 0.025, 0.42, 0.005); for (let i = 0; i < 5; i++) { c('F', -0.28 + i * 0.12, 0.725, -0.06, 0.035, 0.2, { c: ['#33513f', '#8a4f2a', '#cfd8d6', '#5d3450', '#a9502f'][i], n: 12 }); c('F', -0.28 + i * 0.12, 0.92, -0.06, 0.014, 0.08, { c: '#c09a4e', n: 8 }); } }],
  tent: ['Play tent', 'Fun', 1.2, 1.2, 0, 0, ({ put, b, c }) => { const g = new THREE.CylinderGeometry(0.06, 0.8, 1.55, 4, 1, true); g.rotateY(Math.PI / 4); put('A', g, 0, 0.78, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) c('B', i * 0.02, 1.4, j * 0.02, 0.012, 0.35, { rz: -i * 0.3, rx: j * 0.3, n: 6 }); b('F', 0, 0.02, 0.44, 0.5, 0.85, 0.03, 0.01, { c: '#3a3f47', rx: -0.36 }); }],
  screen: ['Cinema screen', 'Fun', 3.4, 0.1, 0, 2, ({ b }) => { b('B', 0, 0.55, 0.03, 3.4, 1.95, 0.05, 0.01); b('F', 0, 0.61, 0.06, 3.28, 1.83, 0.01, 0, { c: '#1c3a63' }); b('F', 0, 0.61, 0.067, 3.28, 0.7, 0.006, 0, { c: '#c4683f' }); b('F', 0, 1.25, 0.067, 3.28, 0.12, 0.006, 0, { c: '#e6a36a' }); b('F', 0.7, 1.4, 0.067, 0.42, 0.42, 0.006, 0.0, { c: '#f7dfb4' }); b('F', -0.9, 0.9, 0.072, 0.9, 0.62, 0.006, 0, { c: '#141c2c' }); b('F', -0.2, 0.9, 0.072, 0.5, 0.4, 0.006, 0, { c: '#1b2438' }); }, 'w'],
  tvwall: ['Wall TV', 'Fun', 1.7, 0.08, 0, 2, (k) => tv(1.7)({ ...k, b: (s, x, y, z, ...r) => k.b(s, x, y + 1.05, z + 0.02, ...r) }), 'w'],
  speaker: ['Tower speaker', 'Fun', 0.3, 0.34, 0, 2, ({ b, c }) => { b('B', 0, 0, 0, 0.27, 1.1, 0.32, 0.015); for (const [y, r] of [[0.3, 0.09], [0.55, 0.09], [0.8, 0.07], [0.97, 0.035]]) c('F', 0, y - 0.01, 0.16, r, 0.02, { c: '#2e3238', rx: 1.5708 }); }],
  fireplace: ['Fireplace', 'Decor', 1.9, 0.5, 0, 3, ({ b }) => { b('A', 0, 0, 0, 1.7, 1.12, 0.4, 0.01); b('B', 0, 1.1, 0.03, 1.9, 0.09, 0.5, 0.012); for (const s of [-1, 1]) b('B', s * 0.72, 0, 0.2, 0.2, 1.1, 0.06, 0.01); b('F', 0, 0.02, 0.2, 0.98, 0.72, 0.015, 0, { c: '#141212' }); b('F', 0, 0.06, 0.23, 0.6, 0.08, 0.08, 0.03, { c: '#5a3a24' }); for (let i = 0; i < 5; i++) b('L', -0.2 + i * 0.1, 0.12, 0.23, 0.07, 0.16 + (i % 2) * 0.1, 0.03, 0.03, { rz: (i - 2) * 0.1 }); }],
  rug: ['Area rug', 'Decor', 3, 2, 0, 1, ({ b }) => { b('B', 0, 0, 0, 3, 0.012, 2, 0); b('A', 0, 0.003, 0, 2.84, 0.014, 1.84, 0); b('B', 0, 0.006, 0, 2.5, 0.0125, 1.5, 0); b('A', 0, 0.009, 0, 2.44, 0.0115, 1.44, 0); }, 'r'],
  rugbig: ['Large rug', 'Decor', 4, 2.8, 4, 3, ({ b }) => { b('B', 0, 0, 0, 4, 0.012, 2.8, 0); b('A', 0, 0.003, 0, 3.8, 0.014, 2.6, 0); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) b('B', -1.56 + i * 0.52, 0.0175, -0.9 + j * 0.6, 0.2, 0.002, 0.2, 0, { ry: 0.785 }); }, 'r'],
  ruground: ['Round rug', 'Decor', 2.3, 2.3, 7, 3, ({ c }) => { c('B', 0, 0, 0, 1.15, 0.012, { n: 56 }); c('A', 0, 0.002, 0, 1.06, 0.014, { n: 56 }); c('B', 0, 0.004, 0, 0.74, 0.0145, { n: 48 }); c('A', 0, 0.006, 0, 0.69, 0.0145, { n: 48 }); }, 'r'],
  plant: ['House plant', 'Decor', 0.5, 0.5, 0, 0, plant(1, 0.42, 0.17, 13)],
  tree: ['Indoor tree', 'Decor', 0.85, 0.85, 3, 0, plant(2, 0.68, 0.23, 26)],
  art: ['Large painting', 'Decor', 1.3, 0.06, 4, 0, ({ b }) => { b('B', 0, 1.2, 0.02, 1.3, 0.95, 0.04, 0.006); b('F', 0, 1.24, 0.04, 1.22, 0.87, 0.012, 0, { c: '#ece6da' }); b('A', -0.18, 1.34, 0.05, 0.6, 0.52, 0.006, 0); b('F', 0.24, 1.42, 0.056, 0.36, 0.5, 0.004, 0, { c: '#c62738' }); b('F', 0.05, 1.32, 0.062, 0.72, 0.1, 0.004, 0, { c: '#cf9a35' }); }, 'w'],
  prints: ['Trio of prints', 'Decor', 1.5, 0.05, 6, 2, ({ b }) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.52; b('B', x, 1.3, 0.015, 0.44, 0.6, 0.03, 0.005); b('F', x, 1.325, 0.03, 0.39, 0.55, 0.01, 0, { c: '#f3efe6' }); b('A', x, 1.42 + (i % 2) * 0.08, 0.037, 0.22, 0.24, 0.006, 0); } }, 'w'],
  mirror: ['Round mirror', 'Decor', 0.95, 0.06, 0, 4, ({ c }) => { c('B', 0, 1.6, 0.02, 0.47, 0.035, { rx: 1.5708, n: 48 }); c('F', 0, 1.6, 0.03, 0.43, 0.035, { rx: 1.5708, n: 48, c: '#b9ccd6' }); }, 'w'],
};
/* ---- photo-scanned pieces. file, name, group, width, height, depth, then: scale, which part takes colour, whether the wood takes a finish, flags, stand-in */
const S = {
  sofa: ['sofa_02', 'Chesterfield sofa', 'Seating', 1.81, 0.71, 0.82, { k: 1.24, part: 'dull', wood: 1 }],
  loveseat: ['Sofa_01', 'Classic loveseat', 'Seating', 1.57, 0.8, 0.66, { k: 1.16, part: 'light', wood: 1 }],
  oldsofa: ['sofa_03', 'Traditional sofa', 'Seating', 2.73, 1.12, 0.93, {}],
  armchair: ['ArmChair_01', 'Classic armchair', 'Seating', 0.85, 1.07, 0.77, { part: 'light', wood: 1 }],
  lounge: ['mid_century_lounge_chair', 'Leather lounge chair', 'Seating', 1.01, 1.17, 1.19, { k: 0.86 }],
  easy: ['modern_arm_chair_01', 'Oak armchair', 'Seating', 0.82, 1.02, 0.99, { k: 0.9, part: 'all', mesh: 'pillow', wood: 1 }],
  rocker: ['Rockingchair_01', 'Rocking chair', 'Seating', 0.71, 0.99, 0.83, { wood: 1 }],
  ottoman: ['Ottoman_01', 'Leather ottoman', 'Seating', 0.88, 0.62, 0.62, { k: 0.85, part: 'all' }],
  coffee: ['CoffeeTable_01', 'Carved coffee table', 'Tables', 1.54, 0.52, 0.97, { k: 0.88, wood: 1, top: 0.45 }],
  coffeemod: ['modern_coffee_table_01', 'Concrete coffee table', 'Tables', 1.2, 0.39, 0.6, { top: 0.385 }],
  coffeeround: ['coffee_table_round_01', 'Marble coffee table', 'Tables', 1.3, 0.49, 1.3, { k: 0.8, top: 0.385 }],
  side: ['side_table_01', 'Side table', 'Tables', 0.55, 0.55, 0.45, { wood: 1, top: 0.55 }],
  sidetall: ['side_table_tall_01', 'Tall side table', 'Tables', 0.38, 0.76, 0.38, { wood: 1, top: 0.76 }],
  console: ['ClassicConsole_01', 'Carved console', 'Tables', 1.54, 0.95, 0.59, { k: 0.92, wood: 1, top: 0.86 }],
  dininground: ['round_wooden_table_01', 'Round dining table', 'Tables', 1.4, 1.01, 1.4, { k: 0.8, wood: 1, flag: 't', top: 0.8 }],
  dchair: ['dining_chair_02', 'Tufted dining chair', 'Chairs', 0.43, 0.97, 0.58, { part: 'high', flag: 'c' }],
  carver: ['GreenChair_01', 'Carver chair', 'Chairs', 0.67, 1.06, 0.66, { part: 'green', wood: 1, flag: 'c' }],
  stool: ['bar_chair_round_01', 'Counter stool', 'Chairs', 0.48, 0.75, 0.49, { k: 0.9, wood: 1, flag: 'c' }],
  sideboard: ['modern_wooden_cabinet', 'Slatted sideboard', 'Storage', 2.44, 0.68, 0.52, { k: 0.86, top: 0.58 }],
  drawers: ['vintage_wooden_drawer_01', 'Drawer chest', 'Storage', 1.72, 1.09, 1.01, { k: 0.78, wood: 1, top: 0.85 }],
  shelfunit: ['drawer_cabinet', 'Oak shelf unit', 'Storage', 1.14, 1.88, 0.49, {}],
  china: ['vintage_cabinet_01', 'China cabinet', 'Storage', 2.02, 2.24, 0.67, { k: 0.95, wood: 1 }],
  dresser: ['GothicCommode_01', 'Dresser', 'Storage', 1.2, 1.21, 0.58, { k: 0.9, wood: 1, top: 1.09 }],
  nightstand: ['ClassicNightstand_01', 'Nightstand', 'Storage', 0.57, 0.7, 0.42, { k: 0.9, wood: 1, top: 0.63 }],
  chandelier: ['Chandelier_03', 'Brass chandelier', 'Lighting', 0.78, 1.04, 0.79, { k: 1.15, flag: 'h', lamp: 1 }],
  globe: ['modern_ceiling_lamp_01', 'Globe pendant', 'Lighting', 0.43, 0.95, 0.43, { flag: 'h', lamp: 1 }],
  desklamp: ['desk_lamp_arm_01', 'Desk lamp', 'Lighting', 0.62, 0.88, 0.41, { k: 0.62, flag: 's' }],
  plant: ['potted_plant_02', 'House plant', 'Decor', 0.7, 0.84, 0.66, { k: 1.05 }],
  tree: ['potted_plant_01', 'Tall plant', 'Decor', 0.59, 1.35, 0.64, { k: 1.4 }],
  succulent: ['potted_plant_04', 'Succulent', 'Decor', 0.17, 0.27, 0.19, { flag: 's' }],
  mirror: ['ornate_mirror_01', 'Gilt mirror', 'Decor', 0.49, 0.74, 0.03, { k: 1.6, flag: 'w', y: 1.05 }],
  art: ['fancy_picture_frame_01', 'Landscape painting', 'Decor', 0.6, 0.46, 0.02, { k: 2.2, flag: 'w', y: 1.25 }],
  clock: ['vintage_grandfather_clock_01', 'Grandfather clock', 'Decor', 1, 2.19, 0.8, { k: 0.95, wood: 1, trim: [0.62, 0.45] }],
  vase: ['ceramic_vase_01', 'White vase', 'Decor', 0.2, 0.4, 0.21, { k: 0.85, flag: 's' }],
  books: ['book_encyclopedia_set_01', 'Row of books', 'Decor', 0.55, 0.24, 0.16, { flag: 's' }],
  bust: ['marble_bust_01', 'Marble bust', 'Decor', 0.27, 0.51, 0.3, { flag: 's' }],
  bowl: ['wooden_bowl_01', 'Wooden bowl', 'Decor', 0.31, 0.09, 0.31, { flag: 's' }],
  pillows: ['throw_pillows_01', 'Floor pillows', 'Decor', 1.02, 0.45, 0.63, { k: 0.85 }],
  chess: ['chess_set', 'Chess set', 'Fun', 0.55, 0.11, 0.55, { k: 0.75, flag: 's' }],
};
const flags = (f) => ({ wall: f === 'w', rug: f === 'r', hang: f === 'h', chair: f === 'c', table: f === 't', glass: f === 'g', small: f === 's' });
const TOPS = { dining: 0.77, desk: 0.75, tvunit: 0.52, island: 0.95, counter: 0.92, sinkunit: 0.92, vanity: 0.86, lowshelf: 0.8, toybox: 0.45, piano: 0.96, barcart: 0.73, fireplace: 1.19 };
export const CATALOG = Object.fromEntries(Object.entries(T).map(([k, [name, group, w, d, c, f, draw, flag = '']]) => [k, { name, group, w, d, c, f, draw, top: TOPS[k], ...flags(flag) }]));
for (const [k, [file, name, group, w, h, d, o]] of Object.entries(S)) { const z = o.k || 1; CATALOG[k] = { name, group, w: (o.trim ? o.trim[0] : w) * z, d: (o.trim ? o.trim[1] : d) * z, h: h * z, c: MADE[0], f: MADE[1], draw: CATALOG[k]?.draw, file, k: z, o, top: o.top, ...flags(o.flag || '') }; }
export const GROUPS = ['Seating', 'Tables', 'Chairs', 'Beds', 'Storage', 'Lighting', 'Kitchen', 'Bath', 'Decor', 'Fun'];

const geos = new Map(), mats = new Map();
export const glow = new THREE.MeshStandardMaterial({ color: '#f3d9ae', emissive: '#ff9f45', emissiveIntensity: 0.35, roughness: 0.8 });
const fixed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
const pane = new THREE.MeshStandardMaterial({ color: '#cfe4ea', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.6, depthWrite: false });
const CLOTH = { recliner: 'leather', rug: 'terry', rugbig: 'terry', ruground: 'terry', bed: 'linen', queen: 'linen' }, HARD = new Set(['tub', 'pantry', 'counter', 'sinkunit', 'vanity', 'wardrobe', 'island', 'dresser', 'nightstand', 'tvunit', 'toybox', 'desk', 'fireplace', 'bookcase', 'lowshelf']);
function paint(hex, kind) {
  const k = hex + kind; if (mats.has(k)) return mats.get(k);
  const m = kind === 'metal' ? new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.95 }) : kind === 'hard' ? new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42 }) : kind === 'oak' ? mat(hex, { tex: 'oak', up: true, scale: 0.8, roughness: 0.5, bump: 0.5 }) : mat(hex, { tex: kind, scale: kind === 'leather' ? 1.6 : 1.3, bump: kind === 'terry' ? 1.6 : 1, roughness: kind === 'leather' ? 0.42 : 0.96 });
  mats.set(k, m); return m;
}
const slotsOf = (type) => { const e = CATALOG[type]; return e.file && !scan(e.file).failed ? [e.o.part && 'A', e.o.wood && 'B'].filter(Boolean) : Object.keys(built(type)); };
const built = (type) => { if (!geos.has(type)) geos.set(type, kit(CATALOG[type].draw || (({ b }) => b('B', 0, 0, 0, CATALOG[type].w, CATALOG[type].h || 0.5, CATALOG[type].d, 0.03)))); return geos.get(type); };
export const slots = slotsOf;

/** A fresh model of one piece. A scan that is still on its way fills itself in when it lands. */
export function model(type, colour, finish) {
  const g = new THREE.Group(), e = CATALOG[type]; g.userData = { colour, finish };
  if (!e.file) { build(g, type); return g; }
  const s = scan(e.file), put = () => { if (s.scene) place(g, type, s.scene); else build(g, type); };
  if (s.scene || s.failed) put(); else s.ready.then(put); return g;
}
function build(g, type) {
  const geo = built(type), e = CATALOG[type];
  for (const slot of Object.keys(geo)) { const m = new THREE.Mesh(geo[slot], slot === 'F' ? fixed : slot === 'L' ? glow : null); m.userData.slot = slot; m.castShadow = slot !== 'L' && !e.rug; m.receiveShadow = true; g.add(m); }
  if (e.glass) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.05, 0.01), pane); p.position.set(0, 1.1, 0.48); g.add(p); for (const x of [-0.63, 0.63]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.01, 2.05, 0.92), pane); q.position.set(x, 1.1, 0); g.add(q); } }
  recolour(g, type, g.userData.colour, g.userData.finish);
}
const box = new THREE.Box3(), mid = new THREE.Vector3();
function place(g, type, scene) {
  const e = CATALOG[type], s = scene.clone(true), hold = new THREE.Group(); s.updateMatrixWorld(true); box.setFromObject(s, true).getCenter(mid);
  s.position.x -= mid.x; s.position.z -= e.wall ? box.min.z : mid.z; s.position.y -= e.hang ? box.max.y : box.min.y; hold.add(s); hold.scale.setScalar(e.k); hold.position.y = e.hang ? 2.89 : e.o.y || 0;
  s.traverse((m) => { if (!m.isMesh) return; m.userData.own = m.material; m.castShadow = m.receiveShadow = true; });
  g.add(hold); recolour(g, type, g.userData.colour, g.userData.finish);
}
export function recolour(g, type, colour, finish) {
  g.userData.colour = colour; g.userData.finish = finish; const e = CATALOG[type];
  g.traverse((m) => {
    if (m.userData.own) { const own = m.userData.own, part = !e.o.part ? 'none' : e.o.mesh && !own.name.includes(e.o.mesh) ? 'none' : e.o.part; m.material = dye(own, part, e.o.part && COLOURS[colour][1], e.o.wood && FINISHES[finish][1]); return; }
    if (m.userData.slot === 'A') m.material = paint(COLOURS[colour][1] || '#8f8c86', HARD.has(type) ? 'hard' : CLOTH[type] || 'linen');
    if (m.userData.slot === 'B') m.material = paint(FINISHES[finish][1] || '#5f3d27', finish === 4 || finish === 5 ? 'metal' : finish === 3 ? 'hard' : CATALOG[type].rug ? 'terry' : 'oak');
  });
}
