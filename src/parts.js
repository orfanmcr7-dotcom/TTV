// The "kit of parts": every piece of the house and the tower is a unit box in an
// InstancedMesh, with its own moment to arrive. Setting one number (0 to 1) poses the whole build.
import * as THREE from 'three';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const outCubic = (t) => 1 - (1 - t) ** 3;

// Shared by every patched material.
export const shared = {
  uLens: { value: new THREE.Vector3(0, 0, 0) }, // x, y, radius in device pixels
  uBrick: { value: 1 }, // 0 to 1, how far up the masonry has been laid
  uDusk: { value: 1 },
};

const PATTERN = {
  none: '',
  brick: `
    float row = floor(q.y / .078); vec2 b = vec2(q.x / .24 + mod(row, 2.) * .5, q.y / .078);
    vec2 id = floor(b), f = fract(b); vec2 w = fwidth(b) * .8;
    float m = smoothstep(.04 - w.x, .04 + w.x, f.x) * smoothstep(.12 - w.y, .12 + w.y, f.y);
    m = mix(m, .86, smoothstep(.35, .9, max(w.x, w.y)));
    float h = h21(id);
    if (vP.y + h * .5 > uBrick * 11.) discard;
    diffuseColor.rgb = mix(vec3(.50,.45,.41), diffuseColor.rgb * (.68 + .6 * h), m);`,
  seam: `
    float s = q.x / .42; float w = fwidth(s); float l = 1. - smoothstep(.05, .05 + w, abs(fract(s) - .5));
    diffuseColor.rgb *= 1. + l * .9 * (1. - smoothstep(.3, 1., w));`,
  plank: `
    float r = floor(q.x / .3); float y = q.y / 1.5 + h21(vec2(r, 3.)) ; vec2 f = vec2(fract(q.x / .3), fract(y));
    vec2 w = vec2(fwidth(q.x / .3), fwidth(q.y / 1.5));
    float g = smoothstep(0., .012 + w.x, f.x) * smoothstep(0., .003 + w.y, f.y);
    float n = vn(vec2(q.x * 60., q.y * 1.1 + r * 7.)) * .6 + vn(vec2(q.x * 150., q.y * 2.)) * .4;
    diffuseColor.rgb *= (.82 + .28 * n) * (.94 + .1 * h21(vec2(r, floor(y)))) * mix(.8, 1., g);`,
  siding: `
    float s = q.x / .16; float w = fwidth(s); float g = smoothstep(.03, .09 + w, fract(s));
    float n = vn(vec2(q.x * 50., q.y * 1.6 + floor(s) * 9.));
    diffuseColor.rgb *= (.72 + .3 * n + .25 * h21(vec2(floor(s), 1.))) * mix(.35, 1., mix(g, .9, smoothstep(.4, 1., w)));`,
  wood: `
    float n = vn(vec2((vP.x + vP.z) * 42., vP.y * 2.4)) ;
    diffuseColor.rgb *= .84 + .26 * n;`,
  osb: `
    float n = vn(q * vec2(16., 46.)) * .5 + vn(q.yx * vec2(14., 38.) + 9.) * .5;
    diffuseColor.rgb *= .72 + .5 * n;`,
  marble: `
    float n = vn(q * 2.6 + vn(q * 5.) * 1.8); float v = 1. - smoothstep(0., .07, abs(n - .5));
    diffuseColor.rgb *= 1. - .3 * v;`,
  hex: `
    vec2 g = q / .11; vec2 id = floor(g); float n = vn(q * 7. + 3.); vec2 f = abs(fract(g + vec2(.5 * mod(id.y, 2.), 0.)) - .5);
    diffuseColor.rgb *= mix(.74, .88 + .14 * n, smoothstep(.0, .05, .5 - max(f.x, f.y))) * (.9 + .12 * h21(id));`,
};

const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;

/** skin: vanishes inside the X-ray lens. bone: glows inside it. */
export function mat(color, { pattern = 'none', skin = false, bone = false, glow = 0, ...opts } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        #ifdef USE_INSTANCING
        attribute vec3 aC;
        #endif
        varying vec3 vP; varying vec3 vPN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPN = abs(normal);
        #ifdef USE_INSTANCING
        vP = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + aC;
        #else
        vP = position;
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vP; varying vec3 vPN; uniform vec3 uLens; uniform float uBrick; uniform float uDusk; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float inLens = step(distance(gl_FragCoord.xy, uLens.xy), uLens.z);
        ${skin ? 'if (inLens > .5) discard;' : ''}
        vec2 q = vPN.x > .6 ? vP.zy : (vPN.y > .6 ? vP.xz : vP.xy);
        ${PATTERN[pattern]}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${bone ? 'totalEmissiveRadiance += diffuseColor.rgb * inLens * mix(.25, .95, uDusk);' : ''}
        ${glow ? `totalEmissiveRadiance += vec3(1., .42, .1) * ${glow.toFixed(2)} * uDusk * (.75 + .45 * smoothstep(-.9, .9, vP.y - floor(vP.y / 3.3) * 3.3 - 1.6));` : ''}`);
  };
  m.customProgramCacheKey = () => [pattern, skin, bone, glow].join();
  return m;
}

const box = new THREE.BoxGeometry(1, 1, 1);

export class Kit {
  constructor() { this.group = new THREE.Group(); this.lists = new Map(); this.meshes = []; this.last = -1; }

  /** Centre, size, and how it arrives: t start, d duration, from offset, rx final tilt. */
  add(material, x, y, z, sx, sy, sz, { t = 0, d = 0.05, from = [0, 3, 0], rx = 0, rz = 0, spin = 0 } = {}) {
    if (!this.lists.has(material)) this.lists.set(material, []);
    this.lists.get(material).push({ x, y, z, sx, sy, sz, t, d, from, rx, rz, spin });
  }

  finish({ noShadow = [] } = {}) {
    for (const [material, parts] of this.lists) {
      const geo = box.clone();
      const c = new Float32Array(parts.length * 3);
      parts.forEach((p, i) => c.set([p.x, p.y, p.z], i * 3));
      geo.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
      const mesh = new THREE.InstancedMesh(geo, material, parts.length);
      mesh.castShadow = !noShadow.includes(material);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.meshes.push([mesh, parts]);
      this.group.add(mesh);
    }
    return this;
  }

  pose(b) {
    if (Math.abs(b - this.last) < 1e-5) return false;
    this.last = b;
    for (const [mesh, parts] of this.meshes) {
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const k = clamp((b - p.t) / p.d);
        const e = outCubic(k);
        const o = 1 - e;
        if (k <= 0) { M.makeScale(0, 0, 0); } else {
          const g = Math.min(1, k * 5);
          P.set(p.x + p.from[0] * o, p.y + p.from[1] * o, p.z + p.from[2] * o);
          E.set(p.rx + p.spin * o, 0, p.rz + p.spin * 0.6 * o);
          M.compose(P, Q.setFromEuler(E), S.set(p.sx * g, p.sy * g, p.sz * g));
        }
        mesh.setMatrixAt(i, M);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    return true;
  }
}
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();

/** Split a wall into rectangles that leave its openings clear, no bigger than maxW by maxH. */
export function cells(len, h, ops, maxW = 99, maxH = 99) {
  const cuts = new Set([0, len]);
  ops.forEach((o) => { cuts.add(o.a); cuts.add(o.b); });
  for (let x = maxW; x < len; x += maxW) cuts.add(x);
  const xs = [...cuts].sort((a, b) => a - b), out = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i], xs[i + 1]], mid = (a + b) / 2;
    if (b - a < 0.001) continue;
    let y = 0;
    const holes = ops.filter((o) => o.a < mid && o.b > mid).sort((p, q) => p.y0 - q.y0);
    const push = (y0, y1) => { for (let v = y0; v < y1 - 0.001; v += maxH) out.push([a, b, v, Math.min(y1, v + maxH)]); };
    holes.forEach((o) => { if (o.y0 > y) push(y, o.y0); y = o.y1; });
    if (y < h) push(y, h);
  }
  return out;
}
