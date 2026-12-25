// Lot, sky, light and camera for the house. One number, p, is the scroll position of the stage.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';
import roomLight from '@pmndrs/assets/hdri/apartment.exr.js';
import { makeHouse, DOOR_X } from './house.js';
import { makeTower } from './tower.js';
import { makePlan } from './plan.js';
import { surface, flat, onArrive, settled } from './real.js';
import { shared, mat, clamp, lerp, range, smooth } from './parts.js';

// scroll windows of the house stage
export const BEATS = { rewind: [0.05, 0.16], build: [0.23, 0.66], door: [0.7, 0.755], walk: [0.7, 0.86], photo: [0.9, 0.955] };
export const buildAt = (p) => (p < 0.2 ? 1 - smooth(range(p, ...BEATS.rewind)) : range(p, ...BEATS.build));

const PITCH = 70 / 540; // the photo's horizon sits 70 px above centre at 1080 wide
const EYE = [DOOR_X, 0.27 + 1.74, 3.8];
const look = (z) => [DOOR_X, EYE[1] - PITCH * 8, z - 8];
// p, camera, target
const PATH = [
  [0, [-19, 3.2, 52], [5.5, 6.6, 0]], [0.05, [-16, 3.6, 52], [5.5, 6.6, 0]], [0.16, [-4, 62, 38], [3.2, 0, 3]], [0.225, [8, 64, 32], [3.2, 0, 3]],
  [0.33, [42, 24, 50], [9, 3, 0]], [0.45, [54, 14, 40], [10, 5, 0]], [0.57, [32, 9, 54], [7, 5.6, 0]], [0.665, [10, 3.2, 50], [3.2, 6, 0]],
  [0.725, [8, 2.6, 25], [2.8, 3.6, 0]], [0.775, [DOOR_X, 2.1, 12.5], [DOOR_X, 1.9, 2]], [0.86, EYE, look(EYE[2])], [1, EYE, look(EYE[2])],
];
// p, sky top, horizon, ground, sun colour, sun strength, ambient, dusk
const DAY = [
  [0, '#6d6a92', '#8c8099', '#4c5a34', '#ffc3a0', 0.75, 0.75, 1], [0.05, '#6d6a92', '#8c8099', '#4c5a34', '#ffc3a0', 0.75, 0.75, 1],
  [0.13, '#17325c', '#1d3d6e', '#1b3867', '#cfe0ff', 1.4, 1.1, 0.2], [0.235, '#17325c', '#1d3d6e', '#1b3867', '#cfe0ff', 1.4, 1.1, 0],
  [0.31, '#8fb2cc', '#b9c6d6', '#a08a6c', '#ffe2ba', 3.0, 1.1, 0], [0.46, '#7fabcd', '#bccad9', '#a08a6c', '#fff3e0', 3.4, 1.25, 0],
  [0.58, '#8aa6c4', '#b9bfcc', '#7c8455', '#ffc88c', 3.0, 1.0, 0.1], [0.68, '#6d6a92', '#8c8099', '#4c5a34', '#ffc3a0', 0.75, 0.75, 1], [1, '#6d6a92', '#8c8099', '#4c5a34', '#ffc3a0', 0.75, 0.75, 1],
];
const DAYC = DAY.map((k) => k.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));
const seg = (keys, p) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; return [i, clamp((p - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))]; };
function path(p, k) { // cubic through the keys, so the camera never stops at one
  const [i, t] = seg(PATH, p), a = PATH[i], b = PATH[i + 1], dt = b[0] - a[0];
  const tan = (n) => { const l = PATH[n - 1], r = PATH[n + 1]; return l && r ? (c) => { const d0 = (PATH[n][k][c] - l[k][c]) / (PATH[n][0] - l[0]), d1 = (r[k][c] - PATH[n][k][c]) / (r[0] - PATH[n][0]); return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1); } : () => 0; };
  const ma = tan(i), mb = tan(i + 1), t2 = t * t, t3 = t2 * t;
  return [0, 1, 2].map((c) => (2 * t3 - 3 * t2 + 1) * a[k][c] + (t3 - 2 * t2 + t) * dt * ma(c) + (3 * t2 - 2 * t3) * b[k][c] + (t3 - t2) * dt * mb(c));
}

function blueprint(px) { // the plan the house grows out of, drawn to scale
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), M = 64, S = px / M;
  g.scale(S, S); g.translate(M / 2, M / 2); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'square';
  const line = (w, a, ...pts) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const text = (s, x, y, z = 0.8) => { g.globalAlpha = 0.95; g.textAlign = 'center'; g.font = `600 ${z}px "Archivo Variable", sans-serif`; g.fillText(s, x, y); };
  const room = (x, y, w, h, n, z) => { g.globalAlpha = 1; g.lineWidth = 0.26; g.strokeRect(x, y, w, h); if (n) text(n, x + w / 2, y + h / 2 + 0.3, z); };
  room(-18, -5.5, 8, 6.2, 'Theater'); room(-18, 0.7, 8, 6.8, 'Living'); room(10, -5.5, 8, 6.2, 'Bath'); room(10, 0.7, 8, 6.8, 'Bedroom');
  room(-10, -4.2, 7, 4.2, 'Kitchen'); room(-10, 0, 7, 4.2, 'Dining'); room(3, -4.2, 7, 4.2, 'Kids'); room(3, 0, 7, 4.2, 'Office'); room(-3, -4.2, 6, 8.4, 'Foyer'); room(18.2, -4, 10.8, 9.4, 'Garage'); room(-27, -4, 8.8, 9.4, 'Pool house');
  for (const x of [-4.9, -3.2, -1.5, 1.5, 3.2, 4.9]) { g.globalAlpha = 1; g.beginPath(); g.arc(x, 7.3, 0.3, 0, 7); g.fill(); } line(0.06, 0.9, [-5.6, 4.2], [-5.6, 8.6], [5.6, 8.6], [5.6, 4.2]);
  g.lineWidth = 0.06; for (const r of [3, 5, 8.2]) { g.globalAlpha = 0.9; g.beginPath(); g.arc(0, 22, r, 0, 7); g.stroke(); } g.strokeRect(-26.4, 8.9, 7.6, 5.4); text('Pool', -22.6, 11.9);
  g.globalAlpha = 1; g.beginPath(); g.moveTo(-0.6, 4.2); g.arc(-0.6, 4.2, 1.2, 0, -Math.PI / 2, true); g.stroke(); for (let i = 0; i < 10; i++) line(0.05, 0.8, [-2.8, -3.8 + i * 0.36], [-1.7, -3.8 + i * 0.36]);
  const dim = (x0, y0, x1, y1, s) => { line(0.05, 0.9, [x0, y0], [x1, y1]); const v = x0 === x1; for (const [x, y] of [[x0, y0], [x1, y1]]) line(0.12, 1, [x - 0.3, y + 0.3], [x + 0.3, y - 0.3]); g.save(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); if (v) g.rotate(-Math.PI / 2); text(s, 0, -0.4, 0.75); g.restore(); };
  dim(-18, -8, 18, -8, '118 ft'); dim(18, -8, 29, -8, '36 ft'); dim(-27, -8, -18, -8, '30 ft'); dim(-29, -5.5, -29, 7.5, '43 ft');
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return [t, M];
}

export function makeWorld(canvas, floors, small) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // redrawn only when the build moves
  let posed = ''; const shadows = (key) => { if (key !== posed) { posed = key; renderer.shadowMap.needsUpdate = true; } };
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // light measured from real places: a park for the outdoors, an apartment for the rooms
  const pm = new THREE.PMREMGenerator(renderer), real = (uri) => { const bin = atob(uri.split(',')[1]), u = Uint8Array.from(bin, (c) => c.charCodeAt(0)), d = new EXRLoader().parse(u.buffer), t = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type); t.colorSpace = d.colorSpace || THREE.LinearSRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; const e = pm.fromEquirectangular(t).texture; t.dispose(); return e; };
  let env = null, envDusk = null; const indoor = real(roomLight);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#fff', 80, 260);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 900);
  const house = makeHouse(); scene.add(house.group, house.yard, house.rig);
  const tower = makeTower(floors); tower.scene.environmentIntensity = 0.5;

  // two photographed skies, mixed by the hour, that fade to flat blue for the drawing
  const dayPic = flat('day', [150, 172, 200]), duskPic = flat('dusk', [140, 124, 150]);
  const dome = (extra) => { const m = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, uDay: dayPic, uNight: duskPic, uPhoto: { value: 1 }, uMixS: { value: 0 }, uGain: { value: 1.25 }, uTurn: { value: 0.12 }, ...extra }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 a, b; uniform sampler2D uDay, uNight; uniform float uPhoto, uMixS, uGain, uTurn; varying vec3 d;
    vec3 pic(sampler2D s, vec3 n, float turn){ vec2 u = vec2(atan(n.z, n.x) / 6.28319 + .5 + turn, 1. - min(acos(clamp(n.y, -1., 1.)) / 3.14159 * 1.862, .925)); vec2 g = vec2(.0007, .0011); return textureGrad(s, vec2(fract(u.x), u.y), vec2(g.x, 0.), vec2(0., g.y)).rgb; }
    void main(){ vec3 n = normalize(d); vec3 f = mix(b, a, pow(clamp(n.y * 1.75, 0., 1.), .75)); vec3 p = mix(pic(uDay, n, uTurn), pic(uNight, n, uTurn + .32), uMixS) * uGain; p = mix(p, b, (1. - smoothstep(-.005, .13, n.y)) * .92); gl_FragColor = vec4(mix(f, p, uPhoto), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); m.renderOrder = -1; return m; };
  const sky = dome({}); scene.add(sky);
  // the same skies light the walls and show up in the glass
  const skyEnv = (pic, soft, lawn) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.filter = `saturate(${soft})`; g.fillStyle = '#c4ccd6'; g.fillRect(0, 0, 1024, 512); const im = pic.value.image; if (im && im.width > 1) g.drawImage(im, 0, 0, im.width, im.height * 0.925, 0, 0, 1024, 254); g.filter = 'none'; g.fillStyle = lawn; g.fillRect(0, 254, 1024, 258); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; const e = pm.fromEquirectangular(t).texture; t.dispose(); return e; };
  const relight = () => { env?.dispose(); envDusk?.dispose(); env = skyEnv(dayPic, 0.45, '#6f7560'); envDusk = skyEnv(duskPic, 0.8, '#3a3c3a'); scene.environment = env; tower.scene.environment = envDusk; };
  relight(); let lit = 0;

  // the furnished ground floor, in its own bright studio
  const rooms = makePlan(small); rooms.scene.environment = indoor; renderer.localClippingEnabled = true;
  const roomSky = dome({}); roomSky.material.uniforms.a.value.set('#dfe4e8'); roomSky.material.uniforms.b.value.set('#b9c6d6'); rooms.scene.add(roomSky);
  const lid = (on, y = 0) => { const to = on ? rooms.scene : scene; if (house.group.parent !== to) { to.add(house.group, house.yard, greens); posed = ''; } house.group.position.set(on ? -DOOR_X : 0, on ? y - 0.12 : 0, 0); house.yard.position.set(on ? -DOOR_X : 0, on ? -0.12 : 0, 0); greens.position.copy(house.yard.position); };
  onArrive(() => { posed = ''; const n = [dayPic, duskPic].filter((q) => q.value.image?.width > 1).length; if (n !== lit) { lit = n; relight(); } });

  const [plan, size] = blueprint(small ? 2048 : 3072), bp = { value: 0 }, draw = { value: 0 };
  const lawn = surface('grass'), lawnK = { value: 1 }; const gm = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.2 });
  gm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uPlan: { value: plan }, uBp: bp, uDraw: draw, uGrass: lawn.map, uGrassN: lawn.nor, uLawn: lawnK });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = vec2(position.x, -position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vG; uniform sampler2D uPlan, uGrass, uGrassN; uniform float uBp, uDraw, uLawn; float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
      float gr(vec2 p){ vec2 w = fwidth(p), g = abs(fract(p - .5) - .5) / w; return (1. - min(min(g.x, g.y), 1.)) * (1. - smoothstep(.2, .7, max(w.x, w.y))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 g1 = texture2D(uGrass, vG / 2.2).rgb, g2 = texture2D(uGrass, vG.yx / 7.9 + .37).rgb; float gl = dot(mix(g1, g2, .45), vec3(.2126, .7152, .0722)) / .289, big = .8 + .4 * nn(vG * .12) * (.6 + .8 * nn(vG * .5));
      vec3 real = mix(diffuseColor.rgb * gl, mix(g1, g2, .45) * vec3(.52, .72, .44), uLawn) * big; diffuseColor.rgb = mix(real, diffuseColor.rgb, uBp);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 nt = texture2D(uGrassN, vG / 2.2).xyz * 2. - 1.; normal = normalize(mix(normal, normalize((viewMatrix * vec4(nt.x * 1.4, nt.z, -nt.y * 1.4, 0.)).xyz), 1. - uBp)); }`)
      .replace('#include <opaque_fragment>', `
      vec2 u = (vG - vec2(2.6, 0.)) / ${size.toFixed(4)} + .5; float r = length(vG - vec2(2.6, 2.));
      float ink = texture2D(uPlan, vec2(u.x, 1. - u.y)).a * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5);
      float ln = max(ink, max(gr(vG) * .16, gr(vG / 5.) * .3) * smoothstep(95., 30., r)) * smoothstep(uDraw * 62., uDraw * 62. - 6., r);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb, uBp * .85) + vec3(.86, .93, 1.) * ln * uBp;
      #include <opaque_fragment>`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(300, 64), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const greens = new THREE.Group(); scene.add(greens);
  // trees: photographs of real ones that turn to face you, and clipped shrubs near the house
  const spots = [[-30, -7, 4.2], [-34, 6, 3.6], [39, -6, 4.6], [41, 9, 3.4], [34, 19, 3], [-3, -13, 4.4], [12, -14, 4.6]], shrubs = [[-17, 8.6, 0.8], [-6.4, 8.7, 0.8], [11.6, 8.7, 0.8], [22, 8.6, 0.8], [-4.4, 11, 0.65], [9.6, 11, 0.65]];
  let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 74; i++) { const a = Math.PI * 0.97 + (i / 73) * Math.PI * 1.06 + (rnd() - 0.5) * 0.08, r = 44 + rnd() * 46; spots.push([Math.cos(a) * r * 1.2 + 2, Math.sin(a) * r * 0.75 - 4, 4.4 + rnd() * 3]); }
  const card = new THREE.PlaneGeometry(1, 1); card.translate(0, 0.487, 0); const o = new THREE.Object3D(), groves = [0, 1, 2].map((v) => {
    const pic = flat(`tree${v}`, [60, 74, 40]), m = new THREE.MeshBasicMaterial({ transparent: false, alphaTest: 0.42, side: THREE.DoubleSide }), own = spots.filter((_, i) => i % 3 === v), mesh = new THREE.InstancedMesh(card, m, own.length);
    mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false; greens.add(mesh); return { pic, m, own, mesh };
  });
  const raw = new THREE.IcosahedronGeometry(1, 6); raw.deleteAttribute('uv'); raw.deleteAttribute('normal'); const leaf = mergeVertices(raw); { const pos = leaf.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const k = 1 + 0.05 * Math.sin(v.x * 9 + v.y * 7) * Math.sin(v.z * 11) + 0.04 * Math.sin(v.x * 31 + v.y * 27) * Math.sin(v.z * 29); pos.setXYZ(i, v.x * k, v.y * k, v.z * k); } leaf.computeVertexNormals(); }
  const bushes = shrubs.map(([x, z]) => { const b = new THREE.Mesh(leaf, mat('#3d5a2a', { tex: 'grass', scale: 0.4, bump: 2.4 })); b.position.set(x, 0, z); b.castShadow = b.receiveShadow = true; greens.add(b); return b; });
  const shade = new THREE.Color();
  function trees(k, low = k) {
    bushes.forEach((b, i) => { b.visible = low > 0.001; const s = Math.max(1e-4, shrubs[i][2] * low); b.scale.setScalar(s); b.position.y = s * 0.72; });
    for (const g of groves) {
      g.mesh.visible = k > 0.001 && !!g.pic.value.image?.width && g.pic.value.image.width > 1; if (!g.mesh.visible) continue; if (g.m.map !== g.pic.value) { g.m.map = g.pic.value; g.m.needsUpdate = true; } g.m.color.copy(shade);
      g.own.forEach(([x, z, s], i) => { const e = clamp(k * 1.6 - (i % 7) * 0.08), q = Math.max(1e-4, s * 3.1 * e); o.position.set(x, 0, z); o.rotation.set(0, Math.atan2(cam.position.x - x - greens.position.x, cam.position.z - z), 0); o.scale.set(q * (i % 2 ? 1 : -1), q, q); o.updateMatrix(); g.mesh.setMatrixAt(i, o.matrix); }); g.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  const hemi = new THREE.HemisphereLight('#dfe8f5', '#8a7a66', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff', 2); sun.castShadow = true; const ms = small ? 2048 : 4096; sun.shadow.mapSize.set(ms, ms);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 34, bottom: -34, near: 1, far: 150 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035; sun.target.position.set(3, 3, 4); scene.add(sun, sun.target);

  let W = 1, H = 1, dpr = 1, ease = 1;
  // Soft contact shadows where surfaces meet. The first thing to go on a slow machine; phones do without.
  let fine = !small, composer = null, ao = null;
  function draw3(sc, radius = 1.2, strength = 2.6) {
    if (!fine) return renderer.render(sc, cam);
    if (!composer) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })); ao = new N8AOPass(sc, cam, W, H); Object.assign(ao.configuration, { halfRes: true, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 8, distanceFalloff: 0.6, gammaCorrection: false }); composer.addPass(ao); composer.addPass(new OutputPass()); composer.addPass(new SMAAPass()); composer.setPixelRatio(dpr); composer.setSize(W, H); }
    ao.scene = sc; ao.configuration.aoRadius = radius; ao.configuration.intensity = strength; composer.render();
  }
  function resize(w, h) { W = w; H = h; dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.8) * ease; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); } cam.aspect = w / h; }
  const C = new THREE.Color();

  function light(p) {
    const [i, t] = seg(DAYC, p), a = DAYC[i], b = DAYC[i + 1], mix = (k) => C.lerpColors(a[k], b[k], t);
    sky.material.uniforms.a.value.copy(mix(1)); sky.material.uniforms.b.value.copy(mix(2)); scene.fog.color.copy(C); gm.color.copy(mix(3)); sun.color.copy(mix(4));
    const inside = smooth(range(p, 0.78, 0.86)); // the exposure of the room, not of the street
    sun.intensity = lerp(a[5], b[5], t) * (1 - inside); hemi.intensity = lerp(a[6], b[6], t) + inside * 0.55; scene.environmentIntensity = lerp(lerp(0.55, 0.32, lerp(a[7], b[7], t)), 0.42, inside);
    const dusk = lerp(a[7], b[7], t); shared.uDusk.value = dusk; const su = sky.material.uniforms, drawn = p < 0.2 ? smooth(range(p, 0.07, 0.13)) : 1 - smooth(range(p, 0.24, 0.3)); su.uMixS.value = p < 0.2 ? 1 : smooth(range(p, 0.55, 0.67)); su.uPhoto.value = 1 - drawn; su.uGain.value = lerp(1.35, 0.95, su.uMixS.value); lawnK.value = smooth(range(p, 0.55, 0.62)) + (p < 0.2 ? 1 : 0);
    shade.set('#ffffff').lerp(C.set('#a59db4'), su.uMixS.value); if (dusk > 0.5 !== (scene.environment === envDusk)) { scene.environment = dusk > 0.5 ? envDusk : env; } const ang = lerp(-0.9, 0.95, range(p, 0.2, 0.66));
    sun.position.set(3 + (p < 0.1 ? -40 : Math.sin(ang) * 48), p < 0.1 ? 24 : 26 + Math.cos(ang) * 28, 46); return [dusk, inside];
  }

  return {
    resize,
    /** Give up some sharpness to keep the motion smooth on a slow machine. */
    relax() { if (fine) { fine = false; composer?.dispose(); composer = null; return true; } if (dpr * 0.8 < 0.75) return false; ease *= 0.8; resize(W, H); return true; },
    /** lens: {x, y, r} in CSS pixels, or null. shift moves the picture sideways to leave room for type. */
    house(p, lens, shift = 0, view = null) {
      lid(false); house.group.visible = true; const portrait = W / H < 0.9, b = buildAt(p), [dusk, inside] = light(p);
      if (lens && lens.r > 0.5) shared.uLens.value.set(lens.x * dpr, (H - lens.y) * dpr, lens.r * dpr); else shared.uLens.value.z = 0;
      house.pose(b, dusk, smooth(range(p, ...BEATS.door)), inside);
      bp.value = p < 0.2 ? smooth(range(p, 0.08, 0.14)) : 1 - smooth(range(p, 0.24, 0.3)); draw.value = range(p, 0.09, 0.165);
      const c = view ? view[0] : path(p, 1), t = view ? view[1] : path(p, 2), k = smooth(range(p, 0.7, 0.84)) * (view ? 0 : 1), back = lerp(portrait ? 1.6 : W / H < 1.35 ? 1.2 : 1, 1, k);
      cam.position.set(t[0] + (c[0] - t[0]) * back, lerp(t[1] + (c[1] - t[1]) * back, c[1], c[1] < 4 ? 1 : 0), t[2] + (c[2] - t[2]) * back); cam.lookAt(...t);
      trees(p < 0.2 ? 1 - smooth(range(p, 0.05, 0.1)) : smooth(range(p, 0.55, 0.64)));
      // at the end the lens is exactly the photograph's: focal length = half its displayed width
      const shown = Math.max(W, H * (1000 / 667)), match = THREE.MathUtils.radToDeg(2 * Math.atan(H / 2 / (0.5 * shown)));
      cam.fov = lerp(portrait ? 46 : 36, match, k);
      const s = shift * (1 - smooth(range(p, 0.66, 0.74))); if (portrait) cam.setViewOffset(W, H, 0, H * 0.1 * (1 - k), W, H); else cam.setViewOffset(W, H, -W * s, 0, W, H);
      cam.updateProjectionMatrix(); renderer.toneMappingExposure = lerp(1.05, 0.9, inside); shadows(`h${p}`); draw3(scene, 1.6);
    },
    rooms, cam,
    /** The mansion lifts away like a lid, and the furniture lands in every room below. */
    design(p, dt, still) {
      const portrait = W / H < 0.9, up = smooth(range(p, 0.06, 0.36)), a = lerp(-0.5, 0.5, smooth(range(p, 0, 1))), t = lerp(0.24, 0.98, smooth(range(p, 0.04, 0.4))), d = lerp(66, 60, up) * (portrait ? 1.65 : W / H < 1.35 ? 1.2 : 1);
      lid(true, up * 40); house.group.visible = up < 0.98; house.pose(1, 0, 0, 0); roomSky.material.uniforms.uPhoto.value = 1; shared.uLens.value.z = 0; shared.uDusk.value = 0;
      rooms.stage(range(p, 0.22, 0.74)); rooms.tick(dt, still); rooms.light();
      cam.position.set(Math.sin(a) * Math.cos(t) * d, Math.sin(t) * d + 3 * (1 - up), 1 + Math.cos(a) * Math.cos(t) * d); cam.lookAt(0, 4 * (1 - up), 1); cam.fov = 36; shade.set('#ffffff'); trees(1 - smooth(range(p, 0.05, 0.2)), 1);
      if (portrait) cam.setViewOffset(W, H, 0, H * 0.14, W, H); else cam.setViewOffset(W, H, -W * lerp(0.13, 0.19, up), 0, W, H); cam.updateProjectionMatrix();
      renderer.toneMappingExposure = 0.95; shadows(`d${p.toFixed(5)}${rooms.version}`); draw3(rooms.scene);
    },
    studio() { lid(true); shade.set('#ffffff').lerp(C.set('#2d3350'), rooms.dark); trees(rooms.standing ? 1 : 0, 1); house.group.visible = false; house.pose(1, 0, 0, 0); roomSky.material.uniforms.uMixS.value = rooms.dark; roomSky.material.uniforms.uGain.value = lerp(1.35, 0.5, rooms.dark); shared.uDusk.value = 0; shared.uLens.value.z = 0; rooms.light(); renderer.toneMappingExposure = 0.95; shadows(`s${rooms.version}`); draw3(rooms.scene, 0.7, 2.2); },
    settled,
    /** Compile the later scenes while the visitor is still looking at the first one. */
    async warm() { house.pose(1, 0, 0, 0); lid(true); house.group.visible = true; const a = renderer.compileAsync(rooms.scene, cam); lid(false); const b = renderer.compileAsync(tower.scene, cam); await Promise.all([a, b]); },
    tower(p, time) {
      const portrait = W / H < 0.9; shared.uLens.value.z = 0; shared.uDusk.value = 0; renderer.toneMappingExposure = 1; shared.uLit.value = smooth(range(p, 0.72, 0.96)); tower.pose(p, time); tower.camera(cam, p, portrait);
      if (portrait) cam.setViewOffset(W, H, 0, -H * 0.17, W, H); else cam.setViewOffset(W, H, -W * 0.19, 0, W, H);
      cam.updateProjectionMatrix(); shadows(`t${p.toFixed(5)}`); if (!tower.sky) { tower.sky = dome({}); tower.sky.material.uniforms.uMixS.value = 1; tower.sky.material.uniforms.uGain.value = 0.62; tower.sky.material.uniforms.b.value.set('#4b4560'); tower.scene.add(tower.sky); } draw3(tower.scene, 2.5);
    },
    renderer,
  };
}
