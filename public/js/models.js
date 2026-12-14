// Procedural 3D models: weapons + characters
import * as THREE from '../vendor/three.module.min.js';

const matCache = new Map();
export function mat(color, rough = 0.6, metal = 0.1, extra = {}) {
  const key = `${color}-${rough}-${metal}-${JSON.stringify(extra)}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
  return matCache.get(key);
}

function shadow(m) { m.castShadow = true; m.receiveShadow = true; return m; }
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return shadow(m);
}
// cylinder pointing along Z axis
function cylZ(r1, r2, len, material, x = 0, y = 0, z = 0, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), material);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  return shadow(m);
}
function cylY(r1, r2, len, material, x = 0, y = 0, z = 0, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), material);
  m.position.set(x, y, z);
  return shadow(m);
}
function cylX(r1, r2, len, material, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), material);
  m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  return shadow(m);
}

const GUNMETAL = () => mat(0x26282b, 0.38, 0.75);
const BLACK_POLY = () => mat(0x1c1d1f, 0.85, 0.05);
const WOOD = () => mat(0x7b4520, 0.55, 0.0);
const WOOD_DARK = () => mat(0x5a3015, 0.6, 0.0);
const STEEL = () => mat(0xd5d9dd, 0.18, 0.95);

// ---------------------------------------------------------------- RIFLE (AK style)
export function createRifle() {
  const g = new THREE.Group();
  const metal = GUNMETAL();
  const wood = WOOD();
  // receiver + dust cover
  g.add(box(0.062, 0.085, 0.40, metal, 0, 0, 0));
  const cover = cylZ(0.031, 0.031, 0.38, metal, 0, 0.04, 0.0);
  cover.scale.set(1, 1, 0.55);
  g.add(cover);
  g.add(box(0.064, 0.012, 0.36, mat(0x18191b, 0.5, 0.6), 0, -0.035, 0)); // lower rail line
  // rear sight + block
  g.add(box(0.03, 0.022, 0.06, metal, 0, 0.06, -0.17));
  g.add(box(0.008, 0.02, 0.008, metal, 0, 0.078, -0.15));
  // gas block, gas tube, barrel
  g.add(cylZ(0.012, 0.012, 0.46, metal, 0, 0.012, -0.42));
  g.add(cylZ(0.011, 0.011, 0.24, metal, 0, 0.047, -0.33));
  g.add(box(0.03, 0.05, 0.03, metal, 0, 0.03, -0.46));
  // handguards (wood)
  g.add(box(0.07, 0.055, 0.22, wood, 0, -0.008, -0.31));
  g.add(box(0.05, 0.03, 0.19, wood, 0, 0.05, -0.31));
  for (let i = 0; i < 3; i++) g.add(box(0.072, 0.006, 0.012, WOOD_DARK(), 0, 0.0, -0.25 - i * 0.05));
  // front sight post + muzzle brake
  g.add(box(0.025, 0.012, 0.03, metal, 0, 0.03, -0.6));
  g.add(box(0.006, 0.05, 0.006, metal, 0, 0.055, -0.6));
  g.add(cylZ(0.017, 0.017, 0.06, metal, 0, 0.012, -0.67));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.012, -0.71); muzzle.name = 'muzzle';
  g.add(muzzle);
  // charging handle
  g.add(box(0.03, 0.012, 0.012, metal, 0.04, 0.018, -0.02));
  // magazine (curved, bakelite orange)
  const magMat = mat(0x8c3d14, 0.5, 0.05);
  const mag = new THREE.Group(); mag.name = 'mag';
  for (let i = 0; i < 4; i++) {
    const seg = box(0.036, 0.055, 0.07, magMat, 0, -0.05 - i * 0.047, -0.11 - i * 0.022);
    seg.rotation.x = 0.18 * i;
    mag.add(seg);
  }
  g.add(mag);
  // trigger guard + trigger
  g.add(box(0.008, 0.008, 0.07, metal, 0, -0.07, 0.02));
  g.add(box(0.006, 0.025, 0.006, metal, 0, -0.055, 0.015));
  // pistol grip
  const grip = box(0.038, 0.11, 0.05, WOOD_DARK(), 0, -0.095, 0.085);
  grip.rotation.x = -0.3; g.add(grip);
  // stock
  const stock = box(0.045, 0.07, 0.30, wood, 0, -0.025, 0.34);
  stock.rotation.x = 0.08; g.add(stock);
  const stock2 = box(0.046, 0.04, 0.12, wood, 0, -0.075, 0.44); stock2.rotation.x = 0.08; g.add(stock2);
  g.add(box(0.05, 0.12, 0.02, mat(0x1d1d1d, 0.7, 0.3), 0, -0.05, 0.5));
  return g;
}

// ---------------------------------------------------------------- GLOCK
export function createGlock() {
  const g = new THREE.Group();
  const slideMat = mat(0x202224, 0.35, 0.7);
  const poly = BLACK_POLY();
  g.add(box(0.03, 0.034, 0.19, slideMat, 0, 0.03, 0));
  // slide serrations
  for (let i = 0; i < 6; i++) g.add(box(0.031, 0.026, 0.003, mat(0x111111, 0.5, 0.5), 0, 0.03, 0.065 + i * 0.006));
  g.add(box(0.012, 0.01, 0.04, mat(0x0d0d0d, 0.4, 0.6), 0.011, 0.045, -0.02)); // ejection port
  g.add(cylZ(0.006, 0.006, 0.01, mat(0x0a0a0a, 0.3, 0.9), 0, 0.03, -0.096)); // bore
  // sights
  g.add(box(0.006, 0.008, 0.006, slideMat, 0, 0.051, -0.085));
  g.add(box(0.02, 0.008, 0.008, slideMat, 0, 0.051, 0.085));
  g.add(box(0.003, 0.003, 0.002, mat(0xffffff, 0.3, 0, { emissive: 0x88ff88, emissiveIntensity: 0.6 }), 0, 0.056, -0.088));
  // frame + rail
  g.add(box(0.028, 0.02, 0.17, poly, 0, 0.004, -0.005));
  // trigger guard
  g.add(box(0.012, 0.006, 0.045, poly, 0, -0.033, -0.015));
  g.add(box(0.012, 0.03, 0.006, poly, 0, -0.018, -0.04));
  g.add(box(0.004, 0.02, 0.005, mat(0x111111, 0.4, 0.5), 0, -0.014, -0.005));
  // grip (textured look via stacked boxes)
  const grip = new THREE.Group();
  grip.add(box(0.03, 0.11, 0.05, poly, 0, -0.055, 0));
  for (let i = 0; i < 3; i++) grip.add(box(0.031, 0.004, 0.051, mat(0x141414, 0.95, 0), 0, -0.03 - i * 0.025, 0));
  grip.add(box(0.032, 0.012, 0.054, mat(0x101010, 0.6, 0.2), 0, -0.114, 0.002)); // mag base
  grip.position.set(0, 0, 0.055); grip.rotation.x = -0.25;
  g.add(grip);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.03, -0.1); muzzle.name = 'muzzle';
  g.add(muzzle);
  return g;
}

// ---------------------------------------------------------------- KNIFE
export function createKnife() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.012);
  shape.lineTo(0.15, -0.012);
  shape.quadraticCurveTo(0.2, -0.008, 0.215, 0.012);
  shape.lineTo(0.17, 0.016);
  shape.quadraticCurveTo(0.155, 0.022, 0.13, 0.022);
  shape.lineTo(0, 0.022);
  shape.lineTo(0, -0.012);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 2 });
  geo.translate(0, 0, -0.0015);
  const blade = shadow(new THREE.Mesh(geo, STEEL()));
  blade.rotation.y = Math.PI / 2;
  g.add(blade);
  // fuller groove
  const fuller = box(0.0045, 0.005, 0.1, mat(0x8a8f94, 0.3, 0.9), 0, 0.008, -0.07);
  g.add(fuller);
  // guard
  g.add(box(0.022, 0.06, 0.012, mat(0x2a2a2a, 0.4, 0.8), 0, 0.005, 0.006));
  // handle with grip rings
  const handleMat = mat(0x1a1a1a, 0.9, 0.0);
  g.add(cylZ(0.014, 0.016, 0.12, handleMat, 0, 0.004, 0.072));
  for (let i = 0; i < 5; i++) g.add(cylZ(0.0165, 0.0165, 0.006, mat(0x3b3b2a, 0.8, 0), 0, 0.004, 0.03 + i * 0.02));
  g.add(cylZ(0.017, 0.012, 0.018, mat(0x2a2a2a, 0.4, 0.8), 0, 0.004, 0.14)); // pommel
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, -0.2); muzzle.name = 'muzzle';
  g.add(muzzle);
  return g;
}

// ---------------------------------------------------------------- SNIPER (bolt action)
export function createSniper() {
  const g = new THREE.Group();
  const body = mat(0x46523a, 0.75, 0.05); // olive polymer
  const metal = GUNMETAL();
  // receiver
  g.add(cylZ(0.022, 0.022, 0.26, metal, 0, 0.012, -0.02));
  g.add(box(0.06, 0.05, 0.36, body, 0, -0.025, -0.02));
  // long fluted barrel
  g.add(cylZ(0.014, 0.011, 0.68, metal, 0, 0.012, -0.5));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    g.add(cylZ(0.003, 0.003, 0.4, mat(0x111111, 0.4, 0.8), Math.cos(a) * 0.012, 0.012 + Math.sin(a) * 0.012, -0.42));
  }
  // muzzle brake
  g.add(box(0.034, 0.03, 0.07, metal, 0, 0.012, -0.86));
  g.add(box(0.036, 0.008, 0.015, mat(0x111111, 0.5, 0.5), 0, 0.012, -0.85));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.012, -0.9); muzzle.name = 'muzzle';
  g.add(muzzle);
  // forestock
  g.add(box(0.065, 0.055, 0.3, body, 0, -0.02, -0.33));
  // folded bipod
  g.add(cylZ(0.004, 0.004, 0.22, metal, 0.018, -0.055, -0.36));
  g.add(cylZ(0.004, 0.004, 0.22, metal, -0.018, -0.055, -0.36));
  g.add(box(0.05, 0.02, 0.03, metal, 0, -0.05, -0.47));
  // bolt handle
  g.add(cylX(0.005, 0.005, 0.06, metal, 0.05, 0.015, 0.06));
  const knob = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), metal));
  knob.position.set(0.08, 0.015, 0.06); g.add(knob);
  // magazine + trigger
  g.add(box(0.04, 0.07, 0.08, mat(0x1a1a1a, 0.6, 0.3), 0, -0.08, -0.05));
  g.add(box(0.008, 0.008, 0.07, metal, 0, -0.07, 0.07));
  g.add(box(0.005, 0.025, 0.006, metal, 0, -0.06, 0.06));
  // thumbhole stock
  const grip = box(0.04, 0.11, 0.05, body, 0, -0.095, 0.13); grip.rotation.x = -0.35; g.add(grip);
  g.add(box(0.05, 0.06, 0.3, body, 0, -0.01, 0.3));
  g.add(box(0.05, 0.05, 0.12, body, 0, -0.1, 0.4));
  g.add(box(0.048, 0.04, 0.16, body, 0, 0.035, 0.28)); // cheek rest
  g.add(box(0.055, 0.15, 0.025, mat(0x111111, 0.95, 0), 0, -0.04, 0.47)); // butt pad
  // scope
  const scopeMat = mat(0x15171a, 0.35, 0.6);
  const scope = new THREE.Group(); scope.name = 'scope';
  scope.add(cylZ(0.019, 0.019, 0.3, scopeMat, 0, 0, 0));
  scope.add(cylZ(0.03, 0.019, 0.08, scopeMat, 0, 0, -0.19));
  scope.add(cylZ(0.03, 0.03, 0.04, scopeMat, 0, 0, -0.25));
  scope.add(cylZ(0.024, 0.019, 0.06, scopeMat, 0, 0, 0.17));
  scope.add(cylY(0.013, 0.013, 0.035, scopeMat, 0, 0.03, 0));
  scope.add(cylX(0.013, 0.013, 0.035, scopeMat, 0.03, 0, 0));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.027, 20), mat(0x3060a0, 0.05, 0.9, { emissive: 0x112244, emissiveIntensity: 0.5 }));
  lens.position.z = -0.271; lens.rotation.y = Math.PI; scope.add(lens);
  scope.add(box(0.018, 0.03, 0.022, metal, 0, -0.025, -0.08)); // mounts
  scope.add(box(0.018, 0.03, 0.022, metal, 0, -0.025, 0.07));
  scope.position.set(0, 0.075, -0.02);
  g.add(scope);
  return g;
}

export const WEAPON_BUILDERS = { rifle: createRifle, glock: createGlock, knife: createKnife, sniper: createSniper };

// ---------------------------------------------------------------- CHARACTERS
export const SKINS = {
  viper: { name: 'Viper', desc: 'Desert operator', uniform: 0xa88d62, vest: 0x6b5a3a, helmet: 0x8a7550, skin: 0xc58c65, pants: 0x957b52, accent: 0x3d3324, mask: false },
  ghost: { name: 'Ghost', desc: 'Urban special forces', uniform: 0x3a3d42, vest: 0x1d1f22, helmet: 0x232527, skin: 0x8d5a3b, pants: 0x2d3034, accent: 0x9aa3ad, mask: true },
  ranger: { name: 'Ranger', desc: 'Woodland recon', uniform: 0x4c5a35, vest: 0x34401f, helmet: 0x3e4a2a, skin: 0xe0ac8a, pants: 0x46512e, accent: 0x2a2f1a, mask: false },
  frost: { name: 'Frost', desc: 'Arctic sniper', uniform: 0xd8dde2, vest: 0x8f9aa5, helmet: 0xe8ecef, skin: 0xf1c7a6, pants: 0xc4cad0, accent: 0x4a6075, mask: true },
  blaze: { name: 'Blaze', desc: 'Mercenary heavy', uniform: 0x2a2a2a, vest: 0x8c1d1d, helmet: 0x1a1a1a, skin: 0xb07650, pants: 0x232323, accent: 0xff5a1f, mask: false },
};

export function createCharacter(skinKey = 'viper') {
  const s = SKINS[skinKey] || SKINS.viper;
  const root = new THREE.Group();
  const uni = mat(s.uniform, 0.9, 0);
  const vest = mat(s.vest, 0.8, 0.05);
  const skin = mat(s.skin, 0.7, 0);
  const pants = mat(s.pants, 0.9, 0);
  const boot = mat(0x1e1a16, 0.7, 0.1);
  const accent = mat(s.accent, 0.6, 0.2);
  const glove = mat(0x1f1f1f, 0.8, 0.05);

  // legs (pivot at hip)
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.1 * side, 0.92, 0);
    const thigh = box(0.17, 0.46, 0.19, pants, 0, -0.23, 0); hip.add(thigh);
    hip.add(box(0.18, 0.12, 0.08, vest, 0.0, -0.22, -0.1)); // knee pad-ish pocket
    const knee = new THREE.Group(); knee.position.set(0, -0.46, 0); hip.add(knee);
    knee.add(box(0.16, 0.38, 0.17, pants, 0, -0.19, 0));
    knee.add(box(0.17, 0.1, 0.06, mat(0x2b2b2b, 0.8, 0), 0, -0.02, -0.09)); // knee pad
    knee.add(box(0.18, 0.12, 0.27, boot, 0, -0.4, -0.04));
    hip.userData.knee = knee;
    root.add(hip); legs.push(hip);
  }
  // upper body pivots at waist for aim pitch
  const upper = new THREE.Group(); upper.position.set(0, 0.95, 0); root.add(upper);
  upper.add(box(0.36, 0.14, 0.22, pants, 0, 0.02, 0)); // hips
  upper.add(box(0.38, 0.03, 0.23, mat(0x2a2218, 0.6, 0.2), 0, 0.09, 0)); // belt
  upper.add(box(0.06, 0.04, 0.02, mat(0xb0a070, 0.3, 0.8), 0, 0.09, -0.118)); // buckle
  upper.add(box(0.38, 0.5, 0.22, uni, 0, 0.35, 0)); // torso
  upper.add(box(0.43, 0.38, 0.28, vest, 0, 0.36, 0)); // plate carrier
  for (let i = -1; i <= 1; i++) upper.add(box(0.1, 0.12, 0.05, vest, i * 0.13, 0.25, -0.16)); // mag pouches
  upper.add(box(0.12, 0.05, 0.01, accent, -0.11, 0.48, -0.145)); // patch
  upper.add(box(0.3, 0.36, 0.14, mat(s.vest, 0.9, 0), 0, 0.38, 0.2)); // backpack
  upper.add(box(0.12, 0.08, 0.05, mat(0x222222, 0.6, 0.3), 0.1, 0.5, 0.29)); // radio
  upper.add(cylY(0.006, 0.006, 0.3, mat(0x111111), 0.13, 0.7, 0.29)); // antenna
  // neck + head
  const head = new THREE.Group(); head.position.set(0, 0.68, 0); upper.add(head);
  head.add(cylY(0.07, 0.08, 0.1, skin, 0, -0.02, 0));
  head.add(box(0.22, 0.25, 0.23, s.mask ? mat(0x1b1b1b, 0.9, 0) : skin, 0, 0.13, 0));
  if (s.mask) head.add(box(0.225, 0.07, 0.01, skin, 0, 0.16, -0.116)); // eye slit
  else {
    head.add(box(0.04, 0.03, 0.01, mat(0x222222), -0.05, 0.16, -0.116)); // eyes
    head.add(box(0.04, 0.03, 0.01, mat(0x222222), 0.05, 0.16, -0.116));
    head.add(box(0.03, 0.05, 0.03, skin, 0, 0.11, -0.125)); // nose
  }
  const helmet = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(s.helmet, 0.7, 0.1)));
  helmet.scale.set(1, 0.85, 1.05); helmet.position.set(0, 0.2, 0.0); head.add(helmet);
  head.add(box(0.33, 0.03, 0.34, mat(s.helmet, 0.7, 0.1), 0, 0.2, 0)); // brim
  head.add(box(0.2, 0.05, 0.03, mat(0x111111, 0.2, 0.6), 0, 0.27, -0.15)); // NVG mount
  const goggles = box(0.2, 0.05, 0.03, mat(0x1a2a3a, 0.1, 0.8, { emissive: 0x0a1520 }), 0, 0.235, -0.14);
  head.add(goggles);
  head.add(box(0.05, 0.08, 0.05, accent, 0.15, 0.17, 0.0)); // headset
  head.add(box(0.05, 0.08, 0.05, accent, -0.15, 0.17, 0.0));

  // arms (holding weapon pose)
  const arms = {};
  for (const side of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.25 * side, 0.55, 0); upper.add(sh);
    sh.add(box(0.14, 0.12, 0.16, vest, 0, 0, 0)); // shoulder pad
    sh.add(box(0.12, 0.3, 0.13, uni, 0, -0.15, 0));
    const elbow = new THREE.Group(); elbow.position.set(0, -0.3, 0); sh.add(elbow);
    elbow.add(box(0.11, 0.28, 0.12, uni, 0, -0.14, 0));
    elbow.add(box(0.1, 0.1, 0.11, glove, 0, -0.31, 0));
    sh.userData.elbow = elbow;
    arms[side > 0 ? 'right' : 'left'] = sh;
  }
  // gun mount in front of chest
  const gunMount = new THREE.Group(); gunMount.position.set(0.08, 0.4, -0.32); upper.add(gunMount);

  // hitboxes (invisible, used for raycasts)
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const bodyHit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.6, 0.45), hitMat);
  bodyHit.position.y = 0.8; bodyHit.userData.part = 'body';
  const headHit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), hitMat);
  headHit.position.y = 0.15; headHit.userData.part = 'head';
  head.add(headHit);
  root.add(bodyHit);

  root.userData = { legs, upper, head, arms, gunMount, hitboxes: [bodyHit, headHit], weapon: null, weaponKey: null, walk: 0 };
  setCharacterWeapon(root, 'rifle');
  return root;
}

const ARM_POSES = {
  rifle: { r: [1.25, 0, -0.1], re: [0.45, 0, 0], l: [1.45, 0, 0.55], le: [0.25, 0, 0], gun: [0.08, 0.4, -0.32] },
  sniper: { r: [1.25, 0, -0.1], re: [0.45, 0, 0], l: [1.5, 0, 0.6], le: [0.2, 0, 0], gun: [0.08, 0.4, -0.38] },
  glock: { r: [1.45, 0, -0.25], re: [0.15, 0, 0], l: [1.4, 0, 0.45], le: [0.25, 0, 0], gun: [0.02, 0.42, -0.6] },
  knife: { r: [1.0, 0, -0.1], re: [0.8, 0, 0], l: [0.3, 0, 0.15], le: [0.6, 0, 0], gun: [0.2, 0.3, -0.48] },
};

export function setCharacterWeapon(char, key) {
  const u = char.userData;
  if (u.weaponKey === key) return;
  if (u.weapon) u.gunMount.remove(u.weapon);
  const w = WEAPON_BUILDERS[key] ? WEAPON_BUILDERS[key]() : createRifle();
  if (key === 'knife') w.rotation.x = 0.3;
  u.gunMount.add(w);
  u.weapon = w; u.weaponKey = key;
  const p = ARM_POSES[key] || ARM_POSES.rifle;
  u.arms.right.rotation.set(...p.r); u.arms.right.userData.elbow.rotation.set(...p.re);
  u.arms.left.rotation.set(...p.l); u.arms.left.userData.elbow.rotation.set(...p.le);
  u.gunMount.position.set(...p.gun);
}

// animate walk cycle + aim pitch
export function animateCharacter(char, dt, moving, pitch, crouch) {
  const u = char.userData;
  u.walk += dt * (moving ? 9 : 0);
  const swing = moving ? Math.sin(u.walk) * 0.6 : 0;
  const crouchAmt = crouch ? 1 : 0;
  u.legs[0].rotation.x = swing + crouchAmt * 0.9;
  u.legs[1].rotation.x = -swing + crouchAmt * 0.3;
  u.legs[0].userData.knee.rotation.x = -(Math.max(0, swing) * 0.8 + crouchAmt * 1.4);
  u.legs[1].userData.knee.rotation.x = -(Math.max(0, -swing) * 0.8 + crouchAmt * 0.6);
  const drop = crouchAmt * 0.32;
  u.legs.forEach((l) => (l.position.y = 0.92 - drop));
  u.upper.position.y = 0.95 - drop + (moving ? Math.abs(Math.sin(u.walk)) * 0.03 : 0);
  u.upper.rotation.x = THREE.MathUtils.clamp(pitch, -1.2, 1.2) * 0.6;
  u.head.rotation.x = THREE.MathUtils.clamp(pitch, -1.2, 1.2) * 0.4;
  u.hitboxes[0].scale.y = crouch ? 0.75 : 1;
  u.hitboxes[0].position.y = crouch ? 0.6 : 0.8;
}

// ---------------------------------------------------------------- First-person arms + weapon
export function createViewModel(key, skinKey = 'viper') {
  const s = SKINS[skinKey] || SKINS.viper;
  const root = new THREE.Group();
  const gun = WEAPON_BUILDERS[key]();
  root.add(gun);
  const glove = mat(0x222222, 0.8, 0.05);
  const sleeve = mat(s.uniform, 0.9, 0);
  const cuff = mat(s.vest, 0.85, 0);
  function arm(hx, hy, hz, rx, ry, rz) {
    const a = new THREE.Group();
    a.position.set(hx, hy, hz);
    a.rotation.set(rx, ry, rz);
    a.add(box(0.05, 0.055, 0.09, glove, 0, 0, 0));
    a.add(box(0.06, 0.022, 0.03, glove, 0, 0.03, -0.03)); // fingers
    a.add(box(0.07, 0.075, 0.08, cuff, 0, 0, 0.08));
    a.add(box(0.075, 0.08, 0.5, sleeve, 0, 0, 0.36));
    return a;
  }
  if (key === 'rifle') {
    root.add(arm(0, -0.09, 0.09, 0.3, 0.1, 0));
    root.add(arm(-0.01, -0.035, -0.3, 0.15, -0.5, 0.3));
  } else if (key === 'sniper') {
    root.add(arm(0, -0.09, 0.14, 0.35, 0.1, 0));
    root.add(arm(-0.01, -0.06, -0.33, 0.15, -0.5, 0.3));
  } else if (key === 'glock') {
    root.add(arm(0, -0.06, 0.06, 0.25, 0.15, 0));
    root.add(arm(-0.03, -0.075, 0.05, 0.2, -0.45, 0.4));
  } else if (key === 'knife') {
    root.add(arm(0, 0.004, 0.08, 0.1, 0.05, 0));
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  root.userData.gun = gun;
  root.userData.muzzle = gun.getObjectByName('muzzle');
  return root;
}
