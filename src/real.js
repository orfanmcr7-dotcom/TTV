// Photo-scanned materials, skies, trees and furniture (Poly Haven, public domain), fetched as they are needed.
// Until a file arrives, or if it never does, a flat average colour stands in.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// metres covered by one tile, and its mean colour (linear)
const T = {
  brick: [1, [0.1485, 0.0922, 0.0755]], slate: [3, [0.2833, 0.2413, 0.1825]], pave: [2, [0.2151, 0.1575, 0.1144]], ply: [0.5, [0.2105, 0.1201, 0.0525]], oak: [1.83, [0.3585, 0.2098, 0.097]],
  plank: [1.7, [0.2163, 0.1166, 0.0549]], laminate: [1.7, [0.3299, 0.2179, 0.1263]], parquet: [3.4, [0.293, 0.1625, 0.0748]], cedar: [2, [0.1706, 0.0782, 0.0403]], linen: [0.271, [0.285, 0.4082, 0.614]],
  terry: [0.367, [0.0016, 0.0659, 0.3061]], leather: [0.4, [0.0824, 0.0268, 0.0052]], plaster: [2, [0.4073, 0.3661, 0.351]], concrete: [2, [0.1904, 0.1595, 0.1065]], grass: [2, [0.2877, 0.3115, 0.0638]],
};
const got = new Map(), waiting = new Set(); let count = 0;
export const arrived = () => count; // goes up whenever something new can be drawn
const listeners = new Set(); export const onArrive = (f) => listeners.add(f);
const landed = () => { count++; listeners.forEach((f) => f()); };
const enc = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function picture(url, px, colour, repeat = true) {
  const t = new THREE.DataTexture(new Uint8Array([...px, 255]), 1, 1); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const u = { value: t };
  const p = new Promise((done) => new THREE.TextureLoader().load(url, (r) => { r.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) r.wrapS = r.wrapT = THREE.RepeatWrapping; r.anisotropy = 8; u.value = r; landed(); done(r); }, undefined, () => done(null)));
  waiting.add(p); p.then(() => waiting.delete(p)); return u;
}
export function surface(name) {
  if (!got.has(name)) { const [size, mean] = T[name]; got.set(name, { size, mean: new THREE.Vector3(...mean), map: picture(`./real/t/${name}.webp`, mean.map(enc), true), nor: picture(`./real/t/${name}_n.webp`, [128, 128, 255], false) }); }
  return got.get(name);
}
export const flat = (name, px) => picture(`./real/s/${name}.webp`, px, true, false);
export const settled = () => Promise.all([...waiting]);

/* ---------- scanned models */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), scans = new Map();
let openGate; const gate = new Promise((r) => { openGate = r; }); // furniture waits until the house has its materials
export const fetchFurniture = () => { openGate(); return Promise.all([...scans.values()].map((e) => e.ready)); };
export function scan(file) {
  if (!scans.has(file)) { const e = { scene: null, failed: false }; e.ready = gate.then(() => loader.loadAsync(`./real/m/${file}.glb`)).then((g) => { e.scene = g.scene; landed(); }).catch(() => { e.failed = true; landed(); }); scans.set(file, e); }
  return scans.get(file);
}

// Which part of a scan is upholstery, so it can be dyed and the rest stained. Same test in the shader and here, where the average is measured.
const HSV = 'float mx = max(t.r, max(t.g, t.b)), mn = min(t.r, min(t.g, t.b)), sat = mx > .0001 ? (mx - mn) / mx : 0.;';
const PART = {
  light: ['smoothstep(.1, .28, L)', (t, L) => (L > 0.19 ? 1 : 0)], dull: ['1. - smoothstep(.012, .035, t.r - t.g)', (t) => (t[0] - t[1] < 0.024 ? 1 : 0)],
  green: ['smoothstep(-.02, .08, (t.g - t.r) / max(mx, .001))', (t, L, s, m) => ((t[1] - t[0]) / Math.max(m, 0.001) > 0.03 ? 1 : 0)], all: ['1.', () => 1], none: ['0.', () => 0], high: ['step(.4, vO.y)', () => 1],
};
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), means = new Map();
function average(map, part) {
  const key = map.uuid + part; if (means.has(key)) return means.get(key); const out = [0.1, 0.1];
  try {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(map.image, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, n = [0, 0], s = [0, 0];
    for (let i = 0; i < d.length; i += 4) { const t = [lin(d[i]), lin(d[i + 1]), lin(d[i + 2])], L = t[0] * 0.2126 + t[1] * 0.7152 + t[2] * 0.0722, m = Math.max(...t); if (L < 0.002) continue; const k = PART[part][1](t, L, m > 0.0001 ? (m - Math.min(...t)) / m : 0, m) ? 0 : 1; n[k]++; s[k] += L; }
    for (const k of [0, 1]) if (n[k]) out[k] = s[k] / n[k];
  } catch { /* keep the guess */ }
  means.set(key, out); return out;
}
const dyed = new Map();
/** A scan's own material, with its cloth dyed and its wood stained if asked. */
export function dye(m, part, a, b) {
  if ((!a || part === 'none') && !b) return m; const key = [m.uuid, part, a, b].join(); if (dyed.has(key)) return dyed.get(key);
  const k = m.clone(), avg = m.map ? average(m.map, part) : [0.1, 0.1], ca = new THREE.Color(a || '#fff'), cb = new THREE.Color(b || '#fff');
  k.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uA: { value: ca }, uB: { value: cb }, uAvg: { value: new THREE.Vector2(...avg) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform vec3 uA, uB; uniform vec2 uAvg;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 t = diffuseColor.rgb; float L = dot(t, vec3(.2126, .7152, .0722)); ${HSV} float w = ${PART[part][0]};
        ${a && part !== 'none' ? `t = mix(t, uA * clamp(pow(L / uAvg.x, ${part === 'light' ? '.8' : '.45'}), 0., 1.7), w);` : ''} ${b ? 't = mix(t, uB * clamp(pow(L / uAvg.y, .8), 0., 2.2), 1. - w);' : ''} diffuseColor.rgb = t; }`);
  };
  k.customProgramCacheKey = () => ['dye', part, !!a, !!b].join(); dyed.set(key, k); return k;
}
