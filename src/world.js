// Lot, sky, light and camera for the house. One number, p, is the scroll position of the stage.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeHouse, DOOR_X } from './house.js';
import { makeTower } from './tower.js';
import { shared, mat, clamp, lerp, range, smooth } from './parts.js';

// scroll windows of the house stage
export const BEATS = { rewind: [0.05, 0.16], build: [0.23, 0.66], door: [0.7, 0.755], walk: [0.7, 0.86], photo: [0.9, 0.955] };
export const buildAt = (p) => (p < 0.2 ? 1 - smooth(range(p, ...BEATS.rewind)) : range(p, ...BEATS.build));

const PITCH = 70 / 540; // the photo's horizon sits 70 px above centre at 1080 wide
const EYE = [DOOR_X, 0.27 + 1.74, 3.8];
const look = (z) => [DOOR_X, EYE[1] - PITCH * 8, z - 8];
// p, camera, target
const PATH = [
  [0, [-6.5, 1.9, 27], [3.2, 4.3, 0]], [0.05, [-5.5, 2.4, 27], [3.2, 4.3, 0]], [0.16, [-1, 26, 17], [2.8, 0, 0.8]], [0.225, [4.5, 27, 13], [2.8, 0, 0.8]],
  [0.33, [20, 11, 20], [3.2, 2.4, 0]], [0.45, [26, 6.5, 14], [3.2, 3.7, 0]], [0.57, [16, 6, 26], [3.2, 3.9, 0]], [0.67, [5, 2.2, 26], [3.2, 4.3, 0]],
  [0.76, [DOOR_X, 2.0, 11.5], [DOOR_X, 1.7, 2]], [0.86, EYE, look(EYE[2])], [1, EYE, look(EYE[2])],
];
// p, sky top, horizon, ground, sun colour, sun strength, ambient, dusk
const DAY = [
  [0, '#1b3263', '#f0a27c', '#36432f', '#ffab7d', 1.0, 0.62, 1], [0.05, '#1b3263', '#f0a27c', '#36432f', '#ffab7d', 1.0, 0.62, 1],
  [0.13, '#17325c', '#1d3d6e', '#1b3867', '#cfe0ff', 1.4, 1.1, 0.2], [0.235, '#17325c', '#1d3d6e', '#1b3867', '#cfe0ff', 1.4, 1.1, 0],
  [0.31, '#8fb2cc', '#f1dcc3', '#a08a6c', '#ffe2ba', 3.0, 1.1, 0], [0.46, '#7fabcd', '#e3ebec', '#a08a6c', '#fff3e0', 3.4, 1.25, 0],
  [0.58, '#8aa6c4', '#f0cfa8', '#7c8455', '#ffc88c', 3.0, 1.0, 0.1], [0.68, '#1b3263', '#f0a27c', '#36432f', '#ffab7d', 1.0, 0.62, 1], [1, '#1b3263', '#f0a27c', '#36432f', '#ffab7d', 1.0, 0.62, 1],
];
const DAYC = DAY.map((k) => k.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));
const seg = (keys, p) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; return [i, clamp((p - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))]; };
function path(p, k) { // cubic through the keys, so the camera never stops at one
  const [i, t] = seg(PATH, p), a = PATH[i], b = PATH[i + 1], dt = b[0] - a[0];
  const tan = (n) => { const l = PATH[n - 1], r = PATH[n + 1]; return l && r ? (c) => { const d0 = (PATH[n][k][c] - l[k][c]) / (PATH[n][0] - l[0]), d1 = (r[k][c] - PATH[n][k][c]) / (r[0] - PATH[n][0]); return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1); } : () => 0; };
  const ma = tan(i), mb = tan(i + 1), t2 = t * t, t3 = t2 * t;
  return [0, 1, 2].map((c) => (2 * t3 - 3 * t2 + 1) * a[k][c] + (t3 - 2 * t2 + t) * dt * ma(c) + (3 * t2 - 2 * t3) * b[k][c] + (t3 - t2) * dt * mb(c));
}

function blueprint() { // the plan the house grows out of, drawn to scale: 48 px to the metre
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'), S = 72;
  g.translate(1024 - 2.8 * S, 1024); g.scale(S, S); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'square';
  const line = (w, a, ...pts) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const wall = (x0, y0, x1, y1) => line(0.17, 1, [x0, y0], [x1, y1]);
  wall(-6, -4.2, 6, -4.2); wall(-6, -4.2, -6, 4.2); wall(6, -4.2, 6, 4.2); wall(-6, 4.2, -5.1, 4.2); wall(-0.7, 4.2, 2, 4.2); wall(3.2, 4.2, 4, 4.2); wall(5.1, 4.2, 6, 4.2);
  wall(6, -3, 11.6, -3); wall(11.6, -3, 11.6, 3.2); wall(6, 3.2, 7.1, 3.2); wall(10.7, 3.2, 11.6, 3.2); wall(5.45, -1.6, 5.45, 4.2); wall(5.45, -1.6, 6, -1.6);
  for (const [a, b, y] of [[-5.1, -0.7, 4.2], [4, 5.1, 4.2], [7.1, 10.7, 3.2]]) { line(0.03, 1, [a, y - 0.07], [b, y - 0.07]); line(0.03, 1, [a, y + 0.07], [b, y + 0.07]); }
  g.globalAlpha = 1; g.lineWidth = 0.03; g.beginPath(); g.arc(2, 4.2, 1.2, 0, -Math.PI / 2, true); g.stroke(); line(0.05, 1, [2, 4.2], [2, 3]);
  const rect = (x, y, w, h) => { g.globalAlpha = 0.9; g.lineWidth = 0.03; g.strokeRect(x, y, w, h); };
  rect(-1, -4.05, 6.3, 0.65); rect(-0.8, -4.05, 1.2, 3.85); rect(1.8, -2.4, 1.7, 2); rect(4.7, -1.75, 0.74, 0.95); rect(-0.3, -2.45, 0.5, 0.95); rect(1.5, -3.95, 0.95, 0.45);
  for (let i = 0; i < 9; i++) line(0.02, 0.8, [-5.6 + i * 0.27, -3.9], [-5.6 + i * 0.27, -2.8]); rect(-5.75, -3.9, 2.45, 1.1);
  g.globalAlpha = 0.95; g.textAlign = 'center'; const text = (s, x, y, z = 0.34) => { g.font = `600 ${z}px "Archivo Variable", sans-serif`; g.fillText(s, x, y); };
  text('Kitchen', 2.65, 0.6); text('Living', -3.3, 0.6); text('Wing', 8.8, 0.3); text('Entry', 2.6, 2.7, 0.26);
  const dim = (x0, y0, x1, y1, s) => { line(0.025, 0.9, [x0, y0], [x1, y1]); const v = x0 === x1; for (const [x, y] of [[x0, y0], [x1, y1]]) { line(0.025, 0.9, v ? [x - 0.2, y] : [x, y - 0.2], v ? [x + 0.2, y] : [x, y + 0.2]); line(0.05, 1, [x - 0.12, y + 0.12], [x + 0.12, y - 0.12]); } g.save(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); if (v) g.rotate(-Math.PI / 2); text(s, 0, -0.16, 0.3); g.restore(); };
  dim(-6, -5.5, 6, -5.5, '39 ft 4 in'); dim(6, -5.5, 11.6, -5.5, '18 ft 4 in'); dim(-7.3, -4.2, -7.3, 4.2, '27 ft 7 in'); dim(-6, 5.6, 2, 5.6, '26 ft 3 in');
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return [t, 2048 / S];
}

export function makeWorld(canvas, floors, small) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // redrawn only when the build moves
  let posed = ''; const shadows = (key) => { if (key !== posed) { posed = key; renderer.shadowMap.needsUpdate = true; } };
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const scene = new THREE.Scene(); scene.environment = env; scene.fog = new THREE.Fog('#fff', 40, 150);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
  const house = makeHouse(); scene.add(house.group);
  const tower = makeTower(floors); tower.scene.environment = env; tower.scene.environmentIntensity = 0.35;

  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b; varying vec3 d; void main(){ float t = pow(clamp(d.y * 1.75, 0., 1.), .75); gl_FragColor = vec4(mix(b, a, t), 1.); gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.23))) * 43758.5) - .5) / 255.;\n#include <colorspace_fragment>\n}' })); scene.add(sky);

  const [plan, size] = blueprint(), bp = { value: 0 }, draw = { value: 0 };
  const gm = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.2 });
  gm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uPlan: { value: plan }, uBp: bp, uDraw: draw });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = vec2(position.x, -position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vG; uniform sampler2D uPlan; uniform float uBp, uDraw; float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
      float gr(vec2 p){ vec2 w = fwidth(p), g = abs(fract(p - .5) - .5) / w; return (1. - min(min(g.x, g.y), 1.)) * (1. - smoothstep(.2, .7, max(w.x, w.y))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(.8 + .4 * nn(vG * .7) * (.7 + .6 * nn(vG * 9.)), 1., uBp);`)
      .replace('#include <opaque_fragment>', `
      vec2 u = (vG - vec2(2.8, 0.)) / ${size.toFixed(4)} + .5; float r = length(vG - vec2(2.8, 0.));
      float ink = texture2D(uPlan, vec2(u.x, 1. - u.y)).a * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5);
      float ln = max(ink, max(gr(vG) * .16, gr(vG / 5.) * .3) * smoothstep(55., 12., r)) * smoothstep(uDraw * 26., uDraw * 26. - 3., r);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb, uBp * .85) + vec3(.86, .93, 1.) * ln * uBp;
      #include <opaque_fragment>`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(300, 64), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // trees
  const raw = new THREE.IcosahedronGeometry(1, small ? 5 : 7); raw.deleteAttribute('uv'); raw.deleteAttribute('normal'); const leaf = mergeVertices(raw), pos = leaf.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const k = 1 + 0.13 * Math.sin(v.x * 5.1 + v.y * 3) * Math.cos(v.z * 4.7 + v.y * 6) + 0.06 * Math.sin(v.x * 13 + v.z * 11) * Math.sin(v.y * 12) + 0.035 * Math.sin(v.x * 29 + v.y * 23) * Math.sin(v.z * 27); pos.setXYZ(i, v.x * k, v.y * k, v.z * k); } leaf.computeVertexNormals();
  const spots = [[-10.5, -3, 3.1], [-14, 4, 2.4], [15.5, -4, 3.4], [16.5, 5, 2.1], [-8.2, 6.6, 0.75], [-4.6, 6.0, 0.6], [-3.2, 6.1, 0.5], [-1.8, 5.9, 0.62], [-0.4, 6.1, 0.5], [5.6, 6, 0.6], [11.6, 5.2, 0.7]];
  let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) { const a = Math.PI + (i / 45) * Math.PI + (rnd() - 0.5) * 0.1, r = 30 + rnd() * 22; spots.push([Math.cos(a) * r + 2, Math.sin(a) * r * 0.9 - 2, 3 + rnd() * 3.4]); }
  const crowns = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ color: '#4c5f3d', roughness: 1, envMapIntensity: 0.3 }), spots.length * 3);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 7), new THREE.MeshStandardMaterial({ color: '#4a3a2e', roughness: 1 }), spots.length);
  crowns.castShadow = trunks.castShadow = true; crowns.receiveShadow = true; crowns.frustumCulled = trunks.frustumCulled = false; scene.add(crowns, trunks);
  const o = new THREE.Object3D(); let treeK = -1;
  function trees(k) {
    if (k === treeK) return; treeK = k; crowns.visible = trunks.visible = k > 0.001; if (!crowns.visible) return;
    spots.forEach(([x, z, s], i) => {
      const e = clamp(k * 1.6 - (i % 7) * 0.08), shrub = s < 1; o.rotation.set(0, i * 1.7, 0);
      [[0, 1.75, 0, 0.95], [0.55, 1.35, 0.25, 0.68], [-0.5, 1.25, -0.2, 0.72]].forEach(([a, b, c, q], j) => { o.position.set(x + a * s * e, (shrub ? 0.45 * b * s : b * s) * e, z + c * s * e); o.scale.setScalar(Math.max(1e-4, q * s * e * (shrub ? 0.85 : 1))); o.updateMatrix(); crowns.setMatrixAt(i * 3 + j, o.matrix); });
      o.position.set(x, (s * e) / 2, z); o.scale.set(Math.max(1e-4, s * e), Math.max(1e-4, s * e * 1.1), Math.max(1e-4, s * e)); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    }); crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true;
  }

  const hemi = new THREE.HemisphereLight('#dfe8f5', '#8a7a66', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff', 2); sun.castShadow = true; const ms = small ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 90 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035; sun.target.position.set(2.5, 2, 0); scene.add(sun, sun.target);

  let W = 1, H = 1, dpr = 1, ease = 1;
  function resize(w, h) { W = w; H = h; dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.8) * ease; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; }
  const C = new THREE.Color();

  function light(p) {
    const [i, t] = seg(DAYC, p), a = DAYC[i], b = DAYC[i + 1], mix = (k) => C.lerpColors(a[k], b[k], t);
    sky.material.uniforms.a.value.copy(mix(1)); sky.material.uniforms.b.value.copy(mix(2)); scene.fog.color.copy(C); gm.color.copy(mix(3)); sun.color.copy(mix(4));
    const inside = smooth(range(p, 0.78, 0.86)); // the exposure of the room, not of the street
    sun.intensity = lerp(a[5], b[5], t) * (1 - inside); hemi.intensity = lerp(a[6], b[6], t) + inside * 0.55; scene.environmentIntensity = lerp(0.22, 0.42, inside);
    const dusk = lerp(a[7], b[7], t); shared.uDusk.value = dusk; const ang = lerp(-0.9, 0.95, range(p, 0.2, 0.66));
    sun.position.set(2.5 + (p < 0.1 ? -20 : Math.sin(ang) * 24), p < 0.1 ? 12 : 13 + Math.cos(ang) * 14, 22); return [dusk, inside];
  }

  return {
    resize,
    /** Give up some sharpness to keep the motion smooth on a slow machine. */
    relax() { if (dpr * 0.8 < 0.75) return false; ease *= 0.8; resize(W, H); return true; },
    /** lens: {x, y, r} in CSS pixels, or null. shift moves the picture sideways to leave room for type. */
    house(p, lens, shift = 0, view = null) {
      const portrait = W / H < 0.9, b = buildAt(p), [dusk, inside] = light(p);
      if (lens && lens.r > 0.5) shared.uLens.value.set(lens.x * dpr, (H - lens.y) * dpr, lens.r * dpr); else shared.uLens.value.z = 0;
      house.pose(b, dusk, smooth(range(p, ...BEATS.door)), inside);
      trees(p < 0.2 ? 1 - smooth(range(p, 0.05, 0.1)) : smooth(range(p, 0.55, 0.64)));
      bp.value = p < 0.2 ? smooth(range(p, 0.08, 0.14)) : 1 - smooth(range(p, 0.24, 0.3)); draw.value = range(p, 0.09, 0.165);
      const c = view ? view[0] : path(p, 1), t = view ? view[1] : path(p, 2), k = smooth(range(p, 0.68, 0.84)) * (view ? 0 : 1), back = lerp(portrait ? 1.9 : W / H < 1.35 ? 1.25 : 1, 1, k);
      cam.position.set(t[0] + (c[0] - t[0]) * back, lerp(t[1] + (c[1] - t[1]) * back, c[1], c[1] < 4 ? 1 : 0), t[2] + (c[2] - t[2]) * back); cam.lookAt(...t);
      // at the end the lens is exactly the photograph's: focal length = half its displayed width
      const shown = Math.max(W, H * (1000 / 667)), match = THREE.MathUtils.radToDeg(2 * Math.atan(H / 2 / (0.5 * shown)));
      cam.fov = lerp(portrait ? 46 : 36, match, k);
      const s = shift * (1 - smooth(range(p, 0.66, 0.74))); if (portrait) cam.setViewOffset(W, H, 0, H * 0.1 * (1 - k), W, H); else cam.setViewOffset(W, H, -W * s, 0, W, H);
      cam.updateProjectionMatrix(); renderer.toneMappingExposure = lerp(1.05, 0.9, inside); shadows(`h${p}`); renderer.render(scene, cam);
    },
    tower(p, time) {
      const portrait = W / H < 0.9; shared.uLens.value.z = 0; shared.uDusk.value = 0; renderer.toneMappingExposure = 1; tower.pose(p, time); tower.camera(cam, p, portrait);
      if (portrait) cam.setViewOffset(W, H, 0, -H * 0.17, W, H); else cam.setViewOffset(W, H, -W * 0.19, 0, W, H);
      cam.updateProjectionMatrix(); shadows(`t${p.toFixed(5)}`); renderer.render(tower.scene, cam);
    },
    renderer,
  };
}
