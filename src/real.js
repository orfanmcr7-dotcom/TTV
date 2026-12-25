// Photo-scanned materials, skies and trees (Poly Haven, public domain), fetched as they are needed.
// Until a file arrives, or if it never does, a flat average colour stands in.
import * as THREE from 'three';

// metres covered by one tile, and its mean colour (linear)
const T = {
  brick: [1, [0.1485, 0.0922, 0.0755]], slate: [3, [0.2833, 0.2413, 0.1825]], pave: [2, [0.2151, 0.1575, 0.1144]], ply: [0.5, [0.2105, 0.1201, 0.0525]], oak: [1.83, [0.3585, 0.2098, 0.097]],
  laminate: [1.7, [0.3299, 0.2179, 0.1263]], cedar: [2, [0.1706, 0.0782, 0.0403]],
  plaster: [2, [0.4073, 0.3661, 0.351]], concrete: [2, [0.1904, 0.1595, 0.1065]], grass: [2, [0.2877, 0.3115, 0.0638]],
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
