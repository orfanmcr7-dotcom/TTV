// The "kit of parts": every piece of the house and the tower is a unit box in an
// InstancedMesh, with its own moment to arrive. Setting one number (0 to 1) poses the whole build.
import * as THREE from 'three';
import { surface } from './real.js';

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
  uLit: { value: 0 }, // the tower's windows coming on
};

const PATTERN = {
  none: '',
  brick: `
    float row = floor(q.y / .0835); float h = h21(vec2(floor(q.x / .25 + mod(row, 2.) * .5), row));
    if (vP.y + h * .5 > uBrick * 15.) discard;`,
  seam: `
    float s = q.x / .42; float w = fwidth(s); float l = 1. - smoothstep(.05, .05 + w, abs(fract(s) - .5));
    diffuseColor.rgb *= 1. + l * .9 * (1. - smoothstep(.3, 1., w));`,
  seamz: `
    float s = q.y / .42; float w = fwidth(s); float l = 1. - smoothstep(.05, .05 + w, abs(fract(s) - .5));
    diffuseColor.rgb *= 1. + l * .9 * (1. - smoothstep(.3, 1., w));`,
  office: `
    vec2 pane = vec2(floor(q.x * 1.02 + 40.), floor(vP.y / 1.32)); float on = step(.38, h21(pane + 3.7)) * step(h21(pane * 1.7 + 9.), uLit * 1.05) * (.35 + .75 * h21(pane + 21.)) * mix(.45, 1.15, fract(vP.y / 1.32));`,
  city: `
    vec2 cell = q * vec2(1.9, 1.7), pane = floor(cell), cf = fract(cell); vec2 cw = fwidth(cell); float hole = smoothstep(.22 - cw.x, .22 + cw.x, cf.x) * smoothstep(.2 - cw.y, .2 + cw.y, cf.y) * step(vPN.y, .5);
    float on = hole * step(.62, h21(pane + vI * 40.)) * (.25 + .5 * h21(pane + 5.)) * (.25 + .75 * uLit); diffuseColor.rgb *= mix(1., .16, hole);`,
  lawn: `
    diffuseColor.rgb *= .72 + .55 * vn(q * .13) * (.6 + .8 * vn(q * .55));`,
  tile: `
    vec2 g = q / .6, f = fract(g), w = fwidth(g); float l = smoothstep(.0, .012 + w.x, f.x) * smoothstep(.0, .012 + w.y, f.y); float n = vn(q * 2.2 + vn(q * 4.) * 1.5);
    diffuseColor.rgb *= mix(.8, 1., l) * (.93 + .08 * h21(floor(g))) * (1. - .1 * (1. - smoothstep(0., .08, abs(n - .5))));`,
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

// A photographed surface laid on in real metres. tint 1 keeps only its light and dark, so it can be any colour.
const PHOTO = (tint, up, soft) => `
        vec3 dX = dFdx(vP), dY = dFdy(vP); vec2 gx, gy, pq = q;
        if (vPN.x > .6) { gx = dX.zy; gy = dY.zy; } else if (vPN.y > .6) { gx = dX.xz; gy = dY.xz; ${up ? 'pq = pq.yx; gx = gx.yx; gy = gy.yx;' : ''} } else { gx = dX.xy; gy = dY.xy; }
        pq /= uSize; gx /= uSize; gy /= uSize; vec3 tx = textureGrad(uTex, pq, gx, gy).rgb;
        diffuseColor.rgb = ${tint ? 'diffuseColor.rgb * pow(clamp(dot(tx, vec3(.2126, .7152, .0722)) / dot(uMean, vec3(.2126, .7152, .0722)), 0., 2.5), ' + soft.toFixed(2) + ')' : 'diffuseColor.rgb * tx'};`;
const BUMP = `
        { vec3 nt = textureGrad(uNor, pq, gx, gy).xyz * 2. - 1.; nt.xy *= uBump; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a = cross(q1, normal), b = cross(normal, q0), T = a * gx.x + b * gy.x, B = a * gx.y + b * gy.y; float det = max(dot(T, T), dot(B, B)), sc = det == 0. ? 0. : inversesqrt(det); normal = normalize(T * nt.x * sc + B * nt.y * sc + normal * nt.z); }`;

/** skin: vanishes inside the X-ray lens. bone: glows inside it. */
export function mat(color, { pattern = 'none', skin = false, bone = false, glow = 0, tex = null, scale = 1, bump = 1, tint = 1, up = false, soft = 1, ...opts } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
  const ph = tex && surface(tex);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared); if (ph) Object.assign(s.uniforms, { uTex: ph.map, uNor: ph.nor, uMean: { value: ph.mean }, uSize: { value: ph.size * scale }, uBump: { value: bump } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        #ifdef USE_INSTANCING
        attribute vec3 aC;
        #endif
        varying vec3 vP; varying vec3 vPN; varying vec3 vU; varying float vI;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPN = abs(normal); vU = position + .5; vI = 0.;
        #ifdef USE_INSTANCING
        vI = fract(sin(dot(aC, vec3(12.99, 78.23, 37.72))) * 4375.85);
        vP = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + aC;
        #else
        vP = position;
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vP; varying vec3 vPN; varying vec3 vU; varying float vI; ${ph ? 'uniform sampler2D uTex, uNor; uniform vec3 uMean; uniform float uSize, uBump;' : ''} uniform vec3 uLens; uniform float uBrick; uniform float uDusk; uniform float uLit; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float inLens = step(distance(gl_FragCoord.xy, uLens.xy), uLens.z);
        ${skin ? 'if (inLens > .5) discard;' : ''}
        vec2 q = vPN.x > .6 ? vP.zy : (vPN.y > .6 ? vP.xz : vP.xy);
        ${PATTERN[pattern]}
        ${ph ? PHOTO(tint, up, soft) : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${ph && bump ? BUMP : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${bone ? 'totalEmissiveRadiance += diffuseColor.rgb * inLens * mix(.25, .95, uDusk);' : ''}
        ${pattern === 'office' || pattern === 'city' ? 'totalEmissiveRadiance += vec3(1., .6, .27) * on * .85;' : ''}
        ${glow > 0.1 ? `{ // a room behind each window: curtains at the sides, a lamp, some rooms dark
          float u = vPN.x > .6 ? vU.z : vU.x, v = vU.y, side = min(u, 1. - u), on = step(.24, vI), cur = 1. - smoothstep(.2, .225, side); float fold = .72 + .28 * sin(u * 95. + vI * 6.);
          vec2 lp = vec2(u - mix(.36, .64, fract(vI * 7.)), (v - .5) * 1.25); float lamp = exp(-dot(lp, lp) * 26.);
          vec3 room = mix(vec3(.5, .22, .07), vec3(1., .56, .22), v) * (.42 + .3 * fract(vI * 13.)) + vec3(1., .66, .3) * lamp * 1.5; vec3 cloth = vec3(1., .58, .27) * fold * (.3 + .32 * v);
          totalEmissiveRadiance += mix(room, cloth, cur) * mix(.07, 1., on) * uDusk * ${glow.toFixed(2)}; diffuseColor.rgb *= mix(.5, 1.3, cur); }` : ''}`);
  };
  m.customProgramCacheKey = () => [pattern, skin, bone, glow, !!tex, tint, up, soft, !!bump].join();
  return m;
}

const box = new THREE.BoxGeometry(1, 1, 1), tube = new THREE.CylinderGeometry(0.46, 0.5, 1, 28);

export class Kit {
  constructor() { this.group = new THREE.Group(); this.lists = new Map(); this.meshes = []; this.last = -1; }

  /** Centre, size, and how it arrives: t start, d duration, from offset, rx final tilt. */
  add(material, x, y, z, sx, sy, sz, { t = 0, d = 0.05, from = [0, 3, 0], rx = 0, rz = 0, spin = 0 } = {}) {
    if (!this.lists.has(material)) this.lists.set(material, []);
    this.lists.get(material).push({ x, y, z, sx, sy, sz, t, d, from, rx, rz, spin });
  }

  finish({ noShadow = [] } = {}) {
    for (const [material, parts] of this.lists) {
      const geo = (material.userData.cyl ? tube : box).clone();
      const c = new Float32Array(parts.length * 3);
      parts.forEach((p, i) => c.set([p.x, p.y, p.z], i * 3));
      geo.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
      const mesh = new THREE.InstancedMesh(geo, material, parts.length);
      mesh.castShadow = !noShadow.includes(material);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.meshes.push([mesh, parts, new Float32Array(parts.length).fill(-1)]);
      this.group.add(mesh);
    }
    return this;
  }

  pose(b) {
    if (Math.abs(b - this.last) < 1e-5) return false;
    this.last = b;
    for (const [mesh, parts, was] of this.meshes) {
      let moved = false;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const k = clamp((b - p.t) / p.d);
        if (k === was[i]) continue; // most of the house is standing still at any moment
        was[i] = k; moved = true;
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
      if (moved) mesh.instanceMatrix.needsUpdate = true;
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
