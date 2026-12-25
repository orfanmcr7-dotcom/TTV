// Fourteen floors, one for each capability on TTT's commercial page.
import * as THREE from 'three';
import { Kit, mat, clamp, range, smooth } from './parts.js';

export const FLOOR = 1.32;
export function makeTower(n) {
  const scene = new THREE.Scene(), kit = new Kit(), RED = '#c62738';
  scene.fog = new THREE.Fog('#4b4560', 60, 190);
  const white = mat('#d8d4cc', { tex: 'concrete', bump: 0.5 }), navy = mat('#132238', { roughness: 0.14, metalness: 0.55, pattern: 'office' }), block = mat('#5b5763', { tex: 'concrete', pattern: 'city', roughness: 0.7 }), core = mat('#d9d4cb');
  const W = 8, D = 6.4;
  for (let i = 0; i < n; i++) {
    const y = i * FLOOR, t = i / (n + 1), d = 0.9 / (n + 1), o = (k, from) => ({ t: t + k * d, d: d * 1.1, from });
    kit.add(white, 0, y, 0, W + 0.5, 0.17, D + 0.5, o(0, [0, 5, 0]));
    kit.add(core, -0.6, y + FLOOR / 2, -0.4, 2.4, FLOOR - 0.17, 2, o(0.15, [0, 5, 0]));
    for (let a = 0; a < 5; a++) for (const s of [-1, 1]) kit.add(white, -W / 2 + 0.2 + (a * (W - 0.4)) / 4, y + FLOOR / 2, s * (D / 2 - 0.2), 0.2, FLOOR - 0.17, 0.2, o(0.1 + a * 0.05, [0, 4, 0]));
    for (let a = 1; a < 4; a++) for (const s of [-1, 1]) kit.add(white, s * (W / 2 - 0.2), y + FLOOR / 2, -D / 2 + 0.2 + (a * (D - 0.4)) / 4, 0.2, FLOOR - 0.17, 0.2, o(0.1 + a * 0.05, [0, 4, 0]));
    // glass follows two floors behind the structure
    const g = (k, from) => ({ t: Math.min(0.94, t + 2 * d + k * d * 0.09), d: 0.05, from });
    for (let a = 0; a < 8; a++) for (const s of [-1, 1]) kit.add(navy, -W / 2 + 0.5 + a, y + FLOOR / 2, s * (D / 2 + 0.06), 0.93, FLOOR - 0.2, 0.05, g(a, [0, 0, s * 5]));
    for (let a = 0; a < 6; a++) for (const s of [-1, 1]) kit.add(navy, s * (W / 2 + 0.06), y + FLOOR / 2, -D / 2 + 0.55 + a * 1.06, 0.05, FLOOR - 0.2, 1, g(a, [s * 5, 0, 0]));
  }
  kit.add(white, 0, n * FLOOR, 0, W + 0.5, 0.17, D + 0.5, { t: 0.93, d: 0.06, from: [0, 5, 0] });
  kit.add(white, -0.6, n * FLOOR + 0.6, -0.4, 3.2, 1.1, 2.6, { t: 0.95, d: 0.05, from: [0, 4, 0] });
  kit.finish(); scene.add(kit.group);

  // the neighbourhood, one shade off the ground
  const city = new Kit(); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = -7; i <= 7; i++) for (let j = -7; j <= 3; j++) { if (Math.abs(i) < 2 && j > -2) continue; const h = 1 + r() * 5 * (j < -2 ? 1.5 : 0.6); city.add(block, i * 7.5 + r() * 1.5, h / 2, j * 7.5 + r(), 4 + r() * 1.8, h, 4 + r() * 1.8, { t: Math.hypot(i, j) * 0.07, d: 0.3, from: [0, -h - 1, 0] }); }
  city.finish(); scene.add(city.group);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat('#4a4852', { tex: 'concrete', scale: 3 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // tower crane: lattice drawn from thin boxes
  const crane = new THREE.Group(), jib = new THREE.Group(), mast = new Kit(), arm = new Kit(), hh = n * FLOOR + 5;
  const stick = (k, x, y, z, a, b, c, rz = 0, rx = 0) => k.add(white, x, y, z, a, b, c, { rz, rx });
  for (const x of [-0.35, 0.35]) for (const z of [-0.35, 0.35]) stick(mast, x, hh / 2, z, 0.09, hh, 0.09);
  for (let y = 0, i = 0; y < hh - 0.7; y += 0.7, i++) for (const z of [-0.35, 0.35]) { stick(mast, 0, y + 0.35, z, 0.05, 0.98, 0.05, i % 2 ? 0.785 : -0.785); stick(mast, z, y + 0.35, 0, 0.05, 0.98, 0.05, 0, i % 2 ? 0.785 : -0.785); }
  for (const z of [-0.3, 0.3]) stick(arm, 3.5, 0, z, 15, 0.08, 0.08); stick(arm, 4.5, 0.62, 0, 13, 0.08, 0.08);
  for (let i = 0; i < 18; i++) stick(arm, -1.7 + i * 0.7, 0.31, 0, 0.045, 0.92, 0.5, i % 2 ? 0.8 : -0.8);
  stick(arm, 0, 1.3, 0, 0.14, 2.6, 0.14); stick(arm, 4, 1.62, 0, 8.3, 0.04, 0.04, -0.24); stick(arm, -1.9, 1.6, 0, 4.2, 0.04, 0.04, 0.62); stick(arm, -3.4, -0.4, 0, 1, 0.9, 0.9); stick(arm, 0.5, -0.4, 0.4, 0.7, 0.7, 0.6);
  mast.finish(); arm.finish(); mast.pose(1); arm.pose(1);
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.03), white); cable.position.x = 7.5;
  const load = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.7), white); load.castShadow = true; load.position.x = 7.5;
  jib.add(arm.group, cable, load); jib.position.y = hh; crane.add(mast.group, jib); crane.position.set(-6.2, 0, -3.4); scene.add(crane);

  scene.add(new THREE.HemisphereLight('#b9b4d6', '#4a4452', 1.1));
  const sun = new THREE.DirectionalLight('#ffc79a', 2.1); sun.position.set(18, 34, 22); sun.target.position.set(0, 9, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  return {
    scene,
    pose(p, time) {
      const b = range(p, 0, 0.8); kit.pose(b); city.pose(range(p, -0.1, 0.3));
      const lv = clamp(b * (n + 1), 0, n) * FLOOR;
      jib.rotation.y = -0.3 + Math.sin(p * 16) * 0.75 + time * 0.00004;
      const drop = Math.max(1.5, hh - lv - 1.8 - Math.sin(p * 40) * 1); cable.scale.y = drop; cable.position.y = -drop / 2; load.position.y = -drop;
    },
    camera(cam, p, portrait) {
      const e = smooth(p), a = 1.15 - e * 2.5, r = portrait ? 50 + e * 14 : 33 + e * 9, y = 3 + e * 15;
      cam.position.set(Math.sin(a) * r, y + 5 - e * 3, Math.cos(a) * r);
      cam.lookAt(0, 4.5 + e * (portrait ? 6 : 7), 0); cam.fov = portrait ? 42 : 40;
    },
  };
}
