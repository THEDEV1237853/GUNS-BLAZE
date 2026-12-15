// High-craft procedural 3D models: PBR environment, textures, 4 weapons, FP arms, and 5 tactical operators
import * as THREE from '../vendor/three.module.min.js';

const matCache = new Map();
export function mat(color, rough = 0.55, metal = 0.1, extra = {}) {
  const key = `${color}-${rough}-${metal}-${extra.map ? extra.map.uuid : ''}-${extra.emissive || 0}-${extra.emissiveIntensity || 0}-${extra.transparent ? 1 : 0}-${extra.opacity ?? 1}-${extra.side || 0}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
  }
  return matCache.get(key);
}

// ---------------------------------------------------------------- Procedural PBR Textures
let _texCache = null;
function getTextures() {
  if (_texCache) return _texCache;
  // Wood grain texture (AK furniture)
  const wc = document.createElement('canvas'); wc.width = 256; wc.height = 128;
  const wg = wc.getContext('2d');
  wg.fillStyle = '#8b4c22'; wg.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y++) {
    const wave = Math.sin(y * 0.18) * 14 + Math.sin(y * 0.45) * 6;
    wg.fillStyle = y % 3 === 0 ? 'rgba(42,18,6,0.22)' : 'rgba(175,105,52,0.14)';
    wg.fillRect(0, y, 256, 1 + (Math.abs(wave) > 10 ? 1 : 0));
  }
  for (let i = 0; i < 140; i++) {
    wg.fillStyle = `rgba(${50 + (i % 3) * 18},22,8,0.12)`;
    wg.fillRect(Math.random() * 256, Math.random() * 128, 25 + Math.random() * 60, 1.5);
  }
  const wood = new THREE.CanvasTexture(wc);
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.colorSpace = THREE.SRGBColorSpace;

  // Stippled polymer grip texture
  const gc = document.createElement('canvas'); gc.width = 64; gc.height = 64;
  const gg = gc.getContext('2d');
  gg.fillStyle = '#24272c'; gg.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 4) {
    for (let x = 0; x < 64; x += 4) {
      gg.fillStyle = (x + y) % 8 === 0 ? '#32363d' : '#181a1d';
      gg.fillRect(x, y, 2, 2);
    }
  }
  const grip = new THREE.CanvasTexture(gc);
  grip.wrapS = grip.wrapT = THREE.RepeatWrapping;
  grip.repeat.set(3, 3);
  grip.colorSpace = THREE.SRGBColorSpace;

  // Ghost skull balaclava mask texture (bold tactical ghost skull visible under visor)
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 256;
  const sg = sc.getContext('2d');
  sg.fillStyle = '#181a1e'; sg.fillRect(0, 0, 256, 256);
  sg.fillStyle = '#e8edf2';
  // bold cheekbones + zygomatic arch + upper jaw
  sg.beginPath();
  sg.moveTo(46, 98);
  sg.quadraticCurveTo(128, 70, 210, 98);
  sg.quadraticCurveTo(214, 152, 180, 174);
  sg.lineTo(176, 232);
  sg.quadraticCurveTo(128, 246, 80, 232);
  sg.lineTo(76, 174);
  sg.quadraticCurveTo(42, 152, 46, 98);
  sg.closePath();
  sg.fill();
  // dark hollow cheek recesses + inverted heart nasal cavity
  sg.fillStyle = '#181a1e';
  sg.beginPath(); sg.ellipse(66, 148, 20, 14, 0.35, 0, Math.PI * 2); sg.fill();
  sg.beginPath(); sg.ellipse(190, 148, 20, 14, -0.35, 0, Math.PI * 2); sg.fill();
  sg.beginPath(); sg.moveTo(128, 102); sg.lineTo(110, 146); sg.lineTo(124, 142); sg.lineTo(128, 150); sg.lineTo(132, 142); sg.lineTo(146, 146); sg.closePath(); sg.fill();
  // bold teeth slits
  sg.strokeStyle = '#181a1e'; sg.lineWidth = 6;
  sg.beginPath(); sg.moveTo(78, 196); sg.lineTo(178, 196); sg.stroke();
  for (let tx = 92; tx <= 164; tx += 18) {
    sg.beginPath(); sg.moveTo(tx, 168); sg.lineTo(tx, 226); sg.stroke();
  }
  const skull = new THREE.CanvasTexture(sc);
  skull.colorSpace = THREE.SRGBColorSpace;

  // Brushed machined steel texture (for slides, barrels, receivers, blades)
  const mc = document.createElement('canvas'); mc.width = 256; mc.height = 64;
  const mg = mc.getContext('2d');
  mg.fillStyle = '#c8cfd8'; mg.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y++) {
    const lum = 188 + Math.round(Math.sin(y * 1.7) * 14 + (Math.random() - 0.5) * 20);
    mg.fillStyle = `rgb(${lum},${lum + 2},${lum + 6})`;
    mg.fillRect(0, y, 256, 1);
  }
  const brushed = new THREE.CanvasTexture(mc);
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  brushed.colorSpace = THREE.SRGBColorSpace;

  // Carbon fiber / tactical G10 weave texture
  const cc = document.createElement('canvas'); cc.width = 64; cc.height = 64;
  const cg = cc.getContext('2d');
  cg.fillStyle = '#1b1d22'; cg.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      cg.fillStyle = ((x + y) / 8) % 2 === 0 ? '#2b2f38' : '#131519';
      cg.fillRect(x, y, 6, 4);
      cg.fillStyle = '#363b46';
      cg.fillRect(x + 2, y + 4, 4, 3);
    }
  }
  const carbon = new THREE.CanvasTexture(cc);
  carbon.wrapS = carbon.wrapT = THREE.RepeatWrapping;
  carbon.repeat.set(3, 3);
  carbon.colorSpace = THREE.SRGBColorSpace;

  // Anodized titanium fade gradient (Karambit blade finish)
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 64;
  const fg = fc.getContext('2d');
  const fgrd = fg.createLinearGradient(0, 0, 256, 0);
  fgrd.addColorStop(0.0, '#443266');
  fgrd.addColorStop(0.35, '#8c3572');
  fgrd.addColorStop(0.7, '#d46a34');
  fgrd.addColorStop(1.0, '#f0be4a');
  fg.fillStyle = fgrd; fg.fillRect(0, 0, 256, 64);
  const fade = new THREE.CanvasTexture(fc);
  fade.colorSpace = THREE.SRGBColorSpace;

  _texCache = { wood, grip, skull, brushed, carbon, fade };
  return _texCache;
}

const camoCache = new Map();
function camoTexture(baseHex, accentHex) {
  const k = `${baseHex}-${accentHex}`;
  if (camoCache.has(k)) return camoCache.get(k);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const acc = new THREE.Color(accentHex);
  g.fillStyle = '#' + col.getHexString();
  g.fillRect(0, 0, 128, 128);
  // subtle tactical ripstop weave + organic patches
  const dark = col.clone().multiplyScalar(0.76);
  const light = col.clone().lerp(new THREE.Color(0xffffff), 0.14);
  let seed = (baseHex ^ 0x5a3c) >>> 0;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 22; i++) {
    g.fillStyle = i % 3 === 0 ? '#' + dark.getHexString() : i % 3 === 1 ? '#' + light.getHexString() : '#' + acc.getHexString();
    g.globalAlpha = i % 3 === 2 ? 0.22 : 0.32;
    g.beginPath();
    g.ellipse(rand() * 128, rand() * 128, 10 + rand() * 22, 6 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.08;
  g.strokeStyle = '#000';
  for (let i = 0; i < 128; i += 8) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  camoCache.set(k, t);
  return t;
}

// ---------------------------------------------------------------- PBR Environment Reflections
// Gives metallic gun receivers, steel blades, scopes, and visors crisp highlights instead of black reflections
export function makeEnvMap(renderer, mode = 'desert') {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const env = new THREE.Scene();
    if (mode === 'studio') {
      env.background = new THREE.Color(0x20242c);
      const panel = (col, x, y, z, w, h, rx, ry) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
        m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m);
      };
      panel(0xfff5e6, 0, 8, 2, 14, 10, Math.PI / 2, 0);     // overhead softbox
      panel(0xffb870, 9, 3, 4, 8, 8, 0, -Math.PI / 2);      // warm key panel
      panel(0x7cb8ff, -9, 3, -2, 10, 8, 0, Math.PI / 2);    // cool rim panel
      panel(0xffffff, 2, 2, 9, 8, 4, 0, Math.PI);           // front fill strip
      panel(0x3a322a, 0, -5, 0, 20, 20, -Math.PI / 2, 0);   // floor bounce
    } else {
      env.background = new THREE.Color(0x88b8e8);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(20, 16, 12),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: `varying vec3 vP; void main(){
            vec3 sky = mix(vec3(0.95,0.86,0.72), vec3(0.32,0.58,0.92), clamp(vP.y*1.4,0.0,1.0));
            vec3 gnd = vec3(0.72,0.58,0.38);
            vec3 c = vP.y >= 0.0 ? sky : mix(vec3(0.92,0.82,0.68), gnd, clamp(-vP.y*2.0,0.0,1.0));
            float sun = max(dot(vP, normalize(vec3(0.5,0.6,0.3))), 0.0001);
            c += vec3(2.2,2.0,1.6) * pow(sun, 32.0);
            gl_FragColor = vec4(c, 1.0);
          }`,
        }),
      );
      env.add(dome);
    }
    const rt = pmrem.fromScene(env, 0.04);
    pmrem.dispose();
    return rt.texture;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Geometry Builders
function shadow(m) { m.castShadow = true; m.receiveShadow = true; return m; }

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return shadow(m);
}

// Chamfered/rounded rectangular block along Z
function bevelBox(w, h, d, r, material, x = 0, y = 0, z = 0) {
  const cr = Math.min(r, w * 0.45, h * 0.45);
  const hw = w / 2, hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  const b = Math.min(cr * 0.7, d * 0.25);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, d - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b * 0.5,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -(d - b * 2) / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return shadow(m);
}

// Extrude a 2D side silhouette where shape X = forward (-Z) and shape Y = up (+Y), centered on world X
function extrudeSide(shape, width, bevel, material, x = 0, y = 0, z = 0) {
  const b = Math.min(bevel, width * 0.35);
  const depth = Math.max(0.001, width - b * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, material);
  m.rotation.y = Math.PI / 2; // shape +X -> world -Z (forward), depth Z -> world X (width)
  m.position.set(x, y, z);
  return shadow(m);
}

function cylZ(r1, r2, len, material, x = 0, y = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), material);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  return shadow(m);
}
function cylY(r1, r2, len, material, x = 0, y = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), material);
  m.position.set(x, y, z);
  return shadow(m);
}
function cylX(r1, r2, len, material, x = 0, y = 0, z = 0, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), material);
  m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  return shadow(m);
}
function capsule(r, len, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 24), material);
  m.position.set(x, y, z);
  return shadow(m);
}
// Real notched MIL-STD-1913 Picatinny rail segment along Z
function addPicRail(parent, x, y, zStart, zEnd, width, height, material, pitch = 0.014) {
  const len = Math.abs(zEnd - zStart);
  const mid = (zStart + zEnd) / 2;
  parent.add(bevelBox(width * 0.72, height * 0.55, len, 0.001, material, x, y - height * 0.22, mid));
  const count = Math.max(2, Math.floor(len / pitch));
  const step = len / count;
  const minZ = Math.min(zStart, zEnd);
  for (let i = 0; i < count; i++) {
    parent.add(box(width, height * 0.55, step * 0.55, material, x, y + height * 0.15, minZ + (i + 0.5) * step));
  }
}

// Shared tactical PBR materials
const GUNMETAL = () => mat(0x3a4048, 0.28, 0.86, { map: getTextures().brushed });
const GUNMETAL_DARK = () => mat(0x23272d, 0.36, 0.80);
const PARKERIZED = () => mat(0x2d323a, 0.44, 0.74, { map: getTextures().brushed });
const BLACK_POLY = () => mat(0x24272d, 0.70, 0.12);
const STIPPLE_POLY = () => mat(0x282b30, 0.86, 0.08, { map: getTextures().grip });
const CARBON_FIBER = () => mat(0xffffff, 0.45, 0.22, { map: getTextures().carbon });
const FDE_POLY = () => mat(0xa8926d, 0.74, 0.06, { map: getTextures().grip });
const CHROME = () => mat(0xd8dee6, 0.14, 0.96, { map: getTextures().brushed });
const SATIN_STEEL = () => mat(0xc2cad4, 0.20, 0.94, { map: getTextures().brushed });
const RAZOR_STEEL = () => mat(0xe8eef6, 0.09, 0.98);
const FADE_STEEL = () => mat(0xffffff, 0.14, 0.94, { map: getTextures().fade });
const BRASS = () => mat(0xd8b24c, 0.24, 0.92);
const DARK_BORE = () => mat(0x08090b, 0.92, 0.08);
const WOOD_FINE = () => mat(0x9a5628, 0.42, 0.04, { map: getTextures().wood });
const WOOD_DARK = () => mat(0x6d3918, 0.48, 0.04, { map: getTextures().wood });
const BAKELITE = () => mat(0xa84618, 0.38, 0.08, { map: getTextures().wood });
const TRITIUM = () => mat(0x7dff9a, 0.2, 0, { emissive: 0x3dff6a, emissiveIntensity: 1.4 });
const RED_DOT = () => mat(0xff3030, 0.1, 0, { emissive: 0xff2424, emissiveIntensity: 2.2 });

// ---------------------------------------------------------------- RIFLE (AK-47)
export function createRifle() {
  const g = new THREE.Group();
  const metal = GUNMETAL();
  const dark = GUNMETAL_DARK();
  const chrome = CHROME();
  const wood = WOOD_FINE();
  const woodD = WOOD_DARK();

  // Machined beveled receiver + lower magwell dimple
  g.add(bevelBox(0.056, 0.076, 0.38, 0.008, metal, 0, 0.002, 0.0));
  g.add(bevelBox(0.060, 0.012, 0.35, 0.003, dark, 0, -0.032, 0.0));
  // Receiver rivets (authentic stamped AK look)
  for (const rz of [-0.14, -0.10, 0.04, 0.13]) {
    g.add(cylX(0.004, 0.004, 0.060, dark, 0, -0.012, rz, 10));
  }
  // Curved stamped dust cover with stiffening ribs
  const cover = cylZ(0.028, 0.027, 0.35, dark, 0, 0.038, 0.015, 20);
  cover.scale.set(1.0, 1.0, 0.56);
  g.add(cover);
  for (let i = 0; i < 3; i++) {
    const rib = cylZ(0.0295, 0.0295, 0.009, metal, 0, 0.038, -0.05 + i * 0.06, 18);
    rib.scale.set(1.0, 1.0, 0.56);
    g.add(rib);
  }
  // Chrome bolt carrier + curved charging handle + fire selector on right side
  g.add(bevelBox(0.010, 0.022, 0.11, 0.003, chrome, 0.027, 0.020, -0.06));
  const ch = cylX(0.006, 0.005, 0.034, chrome, 0.042, 0.018, -0.045, 12);
  ch.rotation.y = -0.25; g.add(ch);
  g.add(bevelBox(0.006, 0.014, 0.10, 0.002, dark, 0.031, 0.002, 0.03));

  // Rear sight block + glowing 2-dot iron sights (aligned at y=0.077 for ADS)
  g.add(bevelBox(0.034, 0.026, 0.065, 0.004, dark, 0, 0.058, -0.175));
  g.add(bevelBox(0.026, 0.014, 0.045, 0.003, metal, 0, 0.072, -0.17));
  g.add(box(0.004, 0.004, 0.003, TRITIUM(), -0.008, 0.077, -0.146));
  g.add(box(0.004, 0.004, 0.003, TRITIUM(), 0.008, 0.077, -0.146));

  // Barrel, gas tube, angled gas block, underbarrel cleaning rod
  g.add(cylZ(0.0115, 0.010, 0.49, metal, 0, 0.012, -0.43, 20));
  g.add(cylZ(0.0105, 0.0105, 0.27, dark, 0, 0.048, -0.325, 16));
  g.add(cylZ(0.0032, 0.0032, 0.40, dark, 0, -0.006, -0.41, 10)); // cleaning rod
  // Angled AK gas block
  const gb = new THREE.Shape();
  gb.moveTo(0.42, 0.0); gb.lineTo(0.47, 0.0); gb.lineTo(0.455, 0.058); gb.lineTo(0.43, 0.058); gb.closePath();
  g.add(extrudeSide(gb, 0.026, 0.003, dark));

  // Sculpted laminated wood handguards + steel barrel bands
  const lhg = new THREE.Shape();
  lhg.moveTo(0.18, -0.032);
  lhg.lineTo(0.41, -0.024);
  lhg.quadraticCurveTo(0.425, -0.01, 0.415, 0.024);
  lhg.lineTo(0.18, 0.026);
  lhg.closePath();
  g.add(extrudeSide(lhg, 0.062, 0.009, wood));
  const uhg = new THREE.Shape();
  uhg.moveTo(0.20, 0.030);
  uhg.lineTo(0.39, 0.030);
  uhg.quadraticCurveTo(0.40, 0.062, 0.37, 0.064);
  uhg.lineTo(0.21, 0.064);
  uhg.quadraticCurveTo(0.19, 0.058, 0.20, 0.030);
  g.add(extrudeSide(uhg, 0.046, 0.008, wood));
  // Handguard cooling slots & front retainer ferrule
  for (let i = 0; i < 3; i++) g.add(box(0.066, 0.005, 0.022, woodD, 0, 0.004, -0.24 - i * 0.055));
  g.add(bevelBox(0.054, 0.048, 0.018, 0.005, dark, 0, 0.004, -0.415));

  // Hooded front sight tower + glowing tritium front post
  const fs = new THREE.Shape();
  fs.moveTo(0.575, 0.0); fs.lineTo(0.625, 0.0); fs.lineTo(0.615, 0.062); fs.lineTo(0.59, 0.062); fs.closePath();
  g.add(extrudeSide(fs, 0.024, 0.003, dark));
  g.add(box(0.004, 0.034, 0.005, dark, -0.011, 0.065, -0.602));
  g.add(box(0.004, 0.034, 0.005, dark, 0.011, 0.065, -0.602));
  g.add(box(0.004, 0.022, 0.004, metal, 0, 0.067, -0.602));
  g.add(box(0.0045, 0.0045, 0.005, TRITIUM(), 0, 0.079, -0.602));

  // Slant muzzle compensator + dark hollow bore
  g.add(cylZ(0.014, 0.0155, 0.058, dark, 0, 0.012, -0.685, 18));
  g.add(cylZ(0.0085, 0.0085, 0.008, DARK_BORE(), 0, 0.012, -0.713, 14));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.012, -0.72); muzzle.name = 'muzzle';
  g.add(muzzle);

  // Smooth continuous curved Bakelite Banana Magazine (single sculpted curve!)
  const mag = new THREE.Group(); mag.name = 'mag';
  const ms = new THREE.Shape();
  ms.moveTo(0.065, -0.022);
  ms.lineTo(0.145, -0.022);
  ms.quadraticCurveTo(0.170, -0.135, 0.235, -0.225);
  ms.lineTo(0.165, -0.258);
  ms.quadraticCurveTo(0.100, -0.150, 0.065, -0.022);
  mag.add(extrudeSide(ms, 0.034, 0.005, BAKELITE()));
  // Metallic baseplate + reinforcing ribs
  const bp = bevelBox(0.038, 0.014, 0.078, 0.003, dark, 0, -0.244, -0.202);
  bp.rotation.x = 0.42; mag.add(bp);
  g.add(mag);

  // Trigger guard + curved trigger + mag release paddle
  const tg = new THREE.Shape();
  tg.moveTo(0.035, -0.032); tg.lineTo(0.035, -0.074); tg.lineTo(-0.048, -0.074); tg.lineTo(-0.056, -0.032);
  tg.lineTo(-0.046, -0.032); tg.lineTo(-0.040, -0.065); tg.lineTo(0.026, -0.065); tg.lineTo(0.026, -0.032); tg.closePath();
  g.add(extrudeSide(tg, 0.014, 0.002, dark));
  const trig = box(0.006, 0.026, 0.008, metal, 0, -0.050, 0.014); trig.rotation.x = 0.25; g.add(trig);

  // Contoured ergonomic pistol grip
  const gp = new THREE.Shape();
  gp.moveTo(-0.050, -0.032);
  gp.lineTo(-0.098, -0.032);
  gp.quadraticCurveTo(-0.125, -0.095, -0.138, -0.148);
  gp.lineTo(-0.088, -0.156);
  gp.quadraticCurveTo(-0.068, -0.095, -0.050, -0.032);
  g.add(extrudeSide(gp, 0.034, 0.007, woodD));

  // Tapered classic laminated wood buttstock + contoured steel buttplate + sling swivel loop
  const st = new THREE.Shape();
  st.moveTo(-0.175, 0.032);
  st.lineTo(-0.485, 0.012);
  st.lineTo(-0.495, -0.118);
  st.quadraticCurveTo(-0.34, -0.065, -0.175, -0.032);
  st.closePath();
  g.add(extrudeSide(st, 0.042, 0.008, wood));
  g.add(bevelBox(0.044, 0.132, 0.016, 0.005, dark, 0, -0.053, 0.495));
  const swivel = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 8, 16), dark));
  swivel.rotation.y = Math.PI / 2; swivel.position.set(0, -0.105, 0.41); g.add(swivel);
  // Stamped receiver magwell dimples + selector notch
  g.add(bevelBox(0.059, 0.016, 0.042, 0.003, dark, 0, -0.016, -0.088));
  g.add(cylX(0.005, 0.005, 0.064, chrome, 0, -0.022, 0.012, 10)); // trigger axis pin

  return g;
}

// ---------------------------------------------------------------- RIFLE 2: M4A1 TACTICAL
export function createM4A1() {
  const g = new THREE.Group();
  const metal = PARKERIZED();
  const dark = GUNMETAL_DARK();
  const poly = BLACK_POLY();
  const stipple = STIPPLE_POLY();
  const fde = FDE_POLY();
  const chrome = CHROME();

  // Sculpted AR-15 forged upper + lower receiver with flared magwell
  const rec = new THREE.Shape();
  rec.moveTo(0.16, 0.046);     // upper front
  rec.lineTo(0.16, -0.032);    // magwell front
  rec.lineTo(0.13, -0.052);
  rec.lineTo(0.045, -0.052);   // magwell rear
  rec.lineTo(0.035, -0.034);
  rec.lineTo(-0.085, -0.034);
  rec.lineTo(-0.145, -0.010);  // rear takedown lug
  rec.lineTo(-0.145, 0.046);   // upper rear
  rec.closePath();
  g.add(extrudeSide(rec, 0.048, 0.005, metal));

  // Brass deflector bump, forward assist plunger, ejection dust cover, T-charging handle, takedown pins
  g.add(bevelBox(0.016, 0.024, 0.024, 0.004, dark, 0.028, 0.024, 0.038)); // brass deflector
  const fa = cylZ(0.0085, 0.007, 0.036, dark, 0.028, 0.018, 0.078, 12); fa.rotation.y = 0.22; g.add(fa); // forward assist
  g.add(bevelBox(0.008, 0.018, 0.072, 0.002, dark, 0.025, 0.022, -0.042)); // dust cover
  g.add(bevelBox(0.006, 0.014, 0.052, 0.002, chrome, 0.024, 0.022, -0.040)); // bolt carrier peek
  g.add(bevelBox(0.040, 0.012, 0.018, 0.003, dark, 0, 0.041, 0.152)); // T-charging handle
  for (const pz of [-0.115, 0.112]) g.add(cylX(0.0045, 0.0045, 0.054, dark, 0, -0.008, pz, 12)); // takedown pins
  g.add(bevelBox(0.008, 0.010, 0.022, 0.002, dark, -0.027, -0.004, 0.055)); // fire selector

  // Full-length monolithic top notched MIL-STD-1913 Picatinny rail
  addPicRail(g, 0, 0.051, 0.135, -0.42, 0.023, 0.009, dark, 0.013);

  // Quad-rail free-float tactical handguard + barrel nut + tan FDE rail panels
  g.add(cylZ(0.024, 0.024, 0.032, dark, 0, 0.014, -0.172, 18)); // delta ring / barrel nut
  g.add(bevelBox(0.052, 0.056, 0.25, 0.010, metal, 0, 0.014, -0.31));
  // Cooling vent holes along handguard
  for (let i = 0; i < 6; i++) {
    g.add(cylX(0.0055, 0.0055, 0.055, DARK_BORE(), 0, 0.014, -0.215 - i * 0.036, 10));
  }
  // Textured FDE tan side rail covers + bottom Picatinny rail
  g.add(bevelBox(0.008, 0.022, 0.155, 0.003, fde, -0.028, 0.014, -0.305));
  g.add(bevelBox(0.008, 0.022, 0.125, 0.003, fde, 0.028, 0.014, -0.285));
  addPicRail(g, 0, -0.018, -0.20, -0.42, 0.020, 0.007, dark, 0.014);

  // Side-mounted PEQ-15 Tactical Laser Aiming Module (tan FDE box + red laser emitter)
  g.add(bevelBox(0.026, 0.022, 0.076, 0.004, fde, 0.036, 0.020, -0.375));
  g.add(cylZ(0.0055, 0.0055, 0.010, dark, 0.038, 0.024, -0.416, 12));
  g.add(cylZ(0.0032, 0.0032, 0.004, RED_DOT(), 0.038, 0.024, -0.421, 10));

  // Angled Tactical Foregrip (AFG) under handguard
  const afg = new THREE.Shape();
  afg.moveTo(0.24, -0.020);
  afg.lineTo(0.37, -0.020);
  afg.lineTo(0.39, -0.048);
  afg.lineTo(0.29, -0.068);
  afg.lineTo(0.24, -0.036);
  afg.closePath();
  const afgMesh = extrudeSide(afg, 0.028, 0.005, poly);
  afgMesh.name = 'stock_under';
  g.add(afgMesh);

  // SOCOM stepped heavy barrel + low-profile gas block + A2 Birdcage slotted flash hider
  g.add(cylZ(0.011, 0.010, 0.25, metal, 0, 0.014, -0.535, 20));
  g.add(cylZ(0.0135, 0.0135, 0.028, dark, 0, 0.014, -0.455, 16)); // gas block collar
  g.add(cylZ(0.0135, 0.0135, 0.056, dark, 0, 0.014, -0.680, 18)); // A2 birdcage body
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(box(0.005, 0.005, 0.026, DARK_BORE(), Math.cos(a) * 0.012, 0.014 + Math.sin(a) * 0.012, -0.684));
  }
  g.add(cylZ(0.008, 0.008, 0.008, DARK_BORE(), 0, 0.014, -0.708, 14));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.014, -0.715); muzzle.name = 'muzzle';
  g.add(muzzle);

  // Flip-up backup iron front & rear sights
  g.add(bevelBox(0.022, 0.026, 0.014, 0.002, dark, 0, 0.066, -0.415));
  g.add(bevelBox(0.024, 0.014, 0.026, 0.002, dark, 0, 0.060, 0.115));

  // EOTech EXPS3 Holographic Sight (aligned at y=0.090 for crisp red-dot ADS!)
  const holo = new THREE.Group();
  holo.name = 'stock_optic';
  holo.add(bevelBox(0.044, 0.018, 0.092, 0.004, dark, 0, 0.064, -0.028)); // battery housing & base
  // Protective aluminum hood (left/right walls + top bridge)
  holo.add(bevelBox(0.006, 0.044, 0.066, 0.002, metal, -0.021, 0.092, -0.022));
  holo.add(bevelBox(0.006, 0.044, 0.066, 0.002, metal, 0.021, 0.092, -0.022));
  holo.add(bevelBox(0.048, 0.006, 0.066, 0.002, metal, 0, 0.113, -0.022));
  // Tinted holographic glass lens + crisp floating red dot reticle
  const holoGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.036, 0.034),
    mat(0x203a48, 0.05, 0.3, { transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
  );
  holoGlass.position.set(0, 0.091, -0.022);
  holo.add(holoGlass);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0018, 12), RED_DOT());
  dot.position.set(0, 0.091, -0.021);
  holo.add(dot);
  const ringRet = new THREE.Mesh(new THREE.RingGeometry(0.0055, 0.0068, 20), RED_DOT());
  ringRet.position.set(0, 0.091, -0.021);
  holo.add(ringRet);
  g.add(holo);

  // Curved 30-rd Polymer PMAG with translucent window showing gleaming brass 5.56 rounds!
  const mag = new THREE.Group(); mag.name = 'mag';
  const pm = new THREE.Shape();
  pm.moveTo(0.052, -0.044);
  pm.lineTo(0.122, -0.044);
  pm.quadraticCurveTo(0.132, -0.140, 0.160, -0.215);
  pm.lineTo(0.092, -0.228);
  pm.quadraticCurveTo(0.064, -0.145, 0.052, -0.044);
  mag.add(extrudeSide(pm, 0.028, 0.004, fde));
  // Window cutout + visible brass rounds inside mag
  for (let i = 0; i < 4; i++) {
    mag.add(cylX(0.0045, 0.0045, 0.030, BRASS(), 0, -0.105 - i * 0.013, -0.102 - i * 0.003, 10));
  }
  const mbp = bevelBox(0.032, 0.012, 0.074, 0.003, dark, 0, -0.224, -0.126);
  mbp.rotation.x = 0.20; mag.add(mbp);
  g.add(mag);

  // Trigger guard + trigger + ergonomic stippled Magpul MOE pistol grip
  const tg = new THREE.Shape();
  tg.moveTo(0.042, -0.034); tg.lineTo(0.042, -0.074); tg.lineTo(-0.036, -0.074); tg.lineTo(-0.044, -0.034);
  tg.lineTo(-0.034, -0.034); tg.lineTo(-0.028, -0.066); tg.lineTo(0.034, -0.066); tg.lineTo(0.034, -0.034); tg.closePath();
  g.add(extrudeSide(tg, 0.014, 0.002, dark));
  const trig = box(0.005, 0.024, 0.007, chrome, 0, -0.050, 0.002); trig.rotation.x = 0.25; g.add(trig);

  const gp = new THREE.Shape();
  gp.moveTo(-0.038, -0.030);
  gp.lineTo(-0.092, -0.026);
  gp.quadraticCurveTo(-0.118, -0.092, -0.130, -0.146);
  gp.lineTo(-0.080, -0.154);
  gp.quadraticCurveTo(-0.060, -0.094, -0.038, -0.030);
  g.add(extrudeSide(gp, 0.032, 0.006, stipple));

  // Buffer tube + castle nut + collapsible SOPMOD / Crane tactical buttstock
  g.add(cylZ(0.016, 0.016, 0.25, metal, 0, 0.018, 0.26, 18));
  g.add(cylZ(0.020, 0.020, 0.016, dark, 0, 0.018, 0.155, 16)); // castle nut
  const cs = new THREE.Shape();
  cs.moveTo(-0.22, 0.036);
  cs.lineTo(-0.44, 0.036);
  cs.lineTo(-0.45, -0.105);
  cs.lineTo(-0.36, -0.105);
  cs.lineTo(-0.24, -0.022);
  cs.closePath();
  g.add(extrudeSide(cs, 0.044, 0.007, poly));
  // Crane stock cheek battery tubes on both sides + thick rubber buttpad
  g.add(cylZ(0.016, 0.015, 0.19, fde, -0.022, 0.014, 0.34, 14));
  g.add(cylZ(0.016, 0.015, 0.19, fde, 0.022, 0.014, 0.34, 14));
  g.add(bevelBox(0.048, 0.142, 0.018, 0.005, dark, 0, -0.034, 0.454));

  return g;
}

// ---------------------------------------------------------------- GLOCK-18
export function createGlock() {
  const g = new THREE.Group();
  const slideMat = mat(0x32373e, 0.26, 0.85);
  const dark = GUNMETAL_DARK();
  const poly = BLACK_POLY();
  const stipple = STIPPLE_POLY();
  const chrome = CHROME();

  // Machined chamfered slide
  g.add(bevelBox(0.031, 0.034, 0.195, 0.005, slideMat, 0, 0.031, -0.002));
  // Front & rear angled slide serrations
  for (let i = 0; i < 6; i++) {
    g.add(box(0.033, 0.025, 0.0028, dark, 0, 0.031, 0.054 + i * 0.006));
  }
  for (let i = 0; i < 4; i++) {
    g.add(box(0.033, 0.024, 0.0028, dark, 0, 0.031, -0.076 + i * 0.006));
  }
  // Exposed stainless steel barrel hood in ejection port
  g.add(bevelBox(0.018, 0.014, 0.044, 0.002, chrome, 0.007, 0.042, -0.018));
  // Glock-18 fire selector switch on left rear of slide
  g.add(cylX(0.006, 0.006, 0.006, dark, -0.017, 0.032, 0.074, 12));
  g.add(box(0.006, 0.004, 0.012, chrome, -0.019, 0.032, 0.074));
  // Crowned steel barrel tip + dark bore
  g.add(cylZ(0.0078, 0.0078, 0.014, chrome, 0, 0.031, -0.102, 16));
  g.add(cylZ(0.0055, 0.0055, 0.005, DARK_BORE(), 0, 0.031, -0.108, 14));
  // 3-dot tritium night sights (aligned cleanly at y=0.054 for ADS)
  g.add(bevelBox(0.006, 0.009, 0.008, 0.001, dark, 0, 0.052, -0.090));
  g.add(box(0.0032, 0.0032, 0.003, TRITIUM(), 0, 0.054, -0.085));
  g.add(bevelBox(0.024, 0.009, 0.009, 0.001, dark, 0, 0.052, 0.086));
  g.add(box(0.003, 0.003, 0.003, TRITIUM(), -0.0075, 0.054, 0.091));
  g.add(box(0.003, 0.003, 0.003, TRITIUM(), 0.0075, 0.054, 0.091));

  // Sculpted polymer frame + underbarrel Picatinny rail slots
  g.add(bevelBox(0.028, 0.020, 0.175, 0.004, poly, 0, 0.005, -0.006));
  for (let i = 0; i < 3; i++) {
    g.add(box(0.024, 0.006, 0.006, dark, 0, -0.006, -0.056 - i * 0.014));
  }
  // Contoured trigger guard + safety trigger
  const tg = new THREE.Shape();
  tg.moveTo(0.044, -0.002); tg.lineTo(0.044, -0.038); tg.lineTo(-0.018, -0.038); tg.lineTo(-0.024, -0.002);
  tg.lineTo(-0.016, -0.002); tg.lineTo(-0.012, -0.031); tg.lineTo(0.036, -0.031); tg.lineTo(0.036, -0.002); tg.closePath();
  g.add(extrudeSide(tg, 0.013, 0.002, poly));
  const trig = box(0.005, 0.022, 0.007, dark, 0, -0.016, -0.006); trig.rotation.x = 0.25; g.add(trig);

  // Ergonomic contoured beavertail grip + stippled side panels + flared mag baseplate
  const gp = new THREE.Shape();
  gp.moveTo(-0.020, 0.008);
  gp.lineTo(-0.085, 0.012); // beavertail
  gp.quadraticCurveTo(-0.075, -0.008, -0.082, -0.035);
  gp.lineTo(-0.106, -0.118);
  gp.lineTo(-0.056, -0.126);
  gp.quadraticCurveTo(-0.042, -0.080, -0.020, -0.022);
  gp.closePath();
  g.add(extrudeSide(gp, 0.028, 0.006, poly));
  // Stippled side grip inserts
  const panel = bevelBox(0.0305, 0.072, 0.036, 0.003, stipple, 0, -0.068, 0.068);
  panel.rotation.x = -0.25; g.add(panel);
  // Extended tactical magazine baseplate + slide stop + compact underbarrel SureFire tactical light
  const magBase = bevelBox(0.032, 0.018, 0.056, 0.004, dark, 0, -0.125, 0.082);
  magBase.rotation.x = -0.25; g.add(magBase);
  g.add(bevelBox(0.005, 0.006, 0.022, 0.001, dark, -0.016, 0.016, 0.012)); // slide stop lever
  // Compact tactical weapon light mounted on underbarrel rail
  g.add(bevelBox(0.026, 0.020, 0.052, 0.004, dark, 0, -0.014, -0.068));
  g.add(cylZ(0.011, 0.010, 0.032, GUNMETAL(), 0, -0.015, -0.098, 16));
  const wlLens = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 16), mat(0xd8ecff, 0.05, 0.9, { emissive: 0x88ccff, emissiveIntensity: 0.45 }));
  wlLens.position.set(0, -0.015, -0.115); wlLens.rotation.y = Math.PI; g.add(wlLens);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.031, -0.112); muzzle.name = 'muzzle';
  g.add(muzzle);
  return g;
}

// ---------------------------------------------------------------- PISTOL 2: DESERT EAGLE .50 AE
export function createDeagle() {
  const g = new THREE.Group();
  const steel = SATIN_STEEL();
  const chrome = CHROME();
  const dark = GUNMETAL_DARK();
  const rubber = STIPPLE_POLY();

  // Iconic heavy beveled triangular-fluted stationary barrel shroud
  const bShape = new THREE.Shape();
  bShape.moveTo(0.145, 0.014);   // front muzzle bottom
  bShape.lineTo(0.145, 0.054);   // front muzzle top
  bShape.lineTo(-0.015, 0.054);  // rear of fixed barrel hood
  bShape.lineTo(-0.015, 0.014);
  bShape.closePath();
  g.add(extrudeSide(bShape, 0.036, 0.006, steel));
  // Fluted side relief cuts along barrel + top Weaver rail slots
  g.add(bevelBox(0.038, 0.009, 0.11, 0.002, dark, 0, 0.042, -0.072));
  addPicRail(g, 0, 0.057, -0.02, -0.135, 0.020, 0.006, dark, 0.016);
  // Massive .50 AE hollow bore + recessed muzzle crown
  g.add(cylZ(0.011, 0.011, 0.008, chrome, 0, 0.035, -0.147, 18));
  g.add(cylZ(0.0082, 0.0082, 0.006, DARK_BORE(), 0, 0.035, -0.150, 16));

  // Heavy reciprocating scalloped rear slide + angled serrations + ambidextrous wing safety
  g.add(bevelBox(0.037, 0.040, 0.115, 0.006, steel, 0, 0.034, 0.052));
  g.add(bevelBox(0.018, 0.014, 0.042, 0.002, dark, 0.010, 0.046, -0.004)); // ejection port
  for (let i = 0; i < 6; i++) {
    const s = box(0.039, 0.028, 0.003, dark, 0, 0.034, 0.062 + i * 0.0065);
    s.rotation.x = 0.18; g.add(s);
  }
  // Ambidextrous safety wings + exposed spurred hammer
  g.add(bevelBox(0.044, 0.010, 0.022, 0.002, dark, 0, 0.042, 0.095));
  const hammer = bevelBox(0.010, 0.024, 0.018, 0.003, chrome, 0, 0.038, 0.114);
  hammer.rotation.x = 0.55; g.add(hammer);

  // High-contrast combat sights (aligned at y=0.062 for ADS)
  g.add(bevelBox(0.007, 0.011, 0.014, 0.002, dark, 0, 0.060, -0.136));
  g.add(box(0.0035, 0.0035, 0.003, RED_DOT(), 0, 0.062, -0.128));
  g.add(bevelBox(0.028, 0.011, 0.012, 0.002, dark, 0, 0.060, 0.098));
  g.add(box(0.0032, 0.0032, 0.003, TRITIUM(), -0.0085, 0.062, 0.104));
  g.add(box(0.0032, 0.0032, 0.003, TRITIUM(), 0.0085, 0.062, 0.104));

  // Heavy lower steel dust-cover frame + extended beavertail
  g.add(bevelBox(0.033, 0.024, 0.245, 0.005, steel, 0, 0.005, -0.015));
  // Angular Desert Eagle combat trigger guard + grooved trigger
  const tg = new THREE.Shape();
  tg.moveTo(0.058, -0.004); tg.lineTo(0.052, -0.044); tg.lineTo(-0.016, -0.044); tg.lineTo(-0.022, -0.004);
  tg.lineTo(-0.013, -0.004); tg.lineTo(-0.009, -0.036); tg.lineTo(0.044, -0.036); tg.lineTo(0.048, -0.004); tg.closePath();
  g.add(extrudeSide(tg, 0.016, 0.003, steel));
  const trig = box(0.006, 0.024, 0.008, dark, 0, -0.018, -0.008); trig.rotation.x = 0.22; g.add(trig);

  // Heavy wraparound ergonomic black rubber grip + steel mag baseplate
  const gp = new THREE.Shape();
  gp.moveTo(-0.016, 0.008);
  gp.lineTo(-0.115, 0.012); // long Desert Eagle beavertail
  gp.quadraticCurveTo(-0.092, -0.012, -0.098, -0.042);
  gp.lineTo(-0.122, -0.132);
  gp.lineTo(-0.058, -0.142);
  gp.quadraticCurveTo(-0.040, -0.088, -0.016, -0.022);
  gp.closePath();
  g.add(extrudeSide(gp, 0.035, 0.007, rubber));
  // Finger grooves on front strap
  for (let i = 0; i < 3; i++) {
    g.add(cylX(0.006, 0.006, 0.033, rubber, 0, -0.052 - i * 0.024, 0.044 + i * 0.008, 10));
  }
  const magBase = bevelBox(0.036, 0.016, 0.068, 0.004, dark, 0, -0.142, 0.092);
  magBase.rotation.x = -0.22; g.add(magBase);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.035, -0.155); muzzle.name = 'muzzle';
  g.add(muzzle);
  return g;
}

// ---------------------------------------------------------------- COMBAT KNIFE
export function createKnife() {
  const g = new THREE.Group();
  const darkBlade = mat(0x2d323a, 0.28, 0.88);
  const edgeSteel = RAZOR_STEEL();
  const guardMat = GUNMETAL();
  const rubber = STIPPLE_POLY();
  const accent = mat(0x5a6345, 0.72, 0.08); // olive tactical bands

  // Dark titanium-coated Bowie / tactical clip-point blade
  const bs = new THREE.Shape();
  bs.moveTo(0.0, -0.014);
  bs.lineTo(0.14, -0.016);
  bs.quadraticCurveTo(0.195, -0.012, 0.228, 0.010); // sweeping belly to razor tip
  bs.lineTo(0.170, 0.016);                          // aggressive clip-point swedge
  bs.quadraticCurveTo(0.152, 0.024, 0.128, 0.023);
  bs.lineTo(0.0, 0.022);
  bs.closePath();
  g.add(extrudeSide(bs, 0.0055, 0.0018, darkBlade));

  // Gleaming mirror-polished cutting bevel edge along lower belly
  const es = new THREE.Shape();
  es.moveTo(0.018, -0.0145);
  es.lineTo(0.142, -0.017);
  es.quadraticCurveTo(0.198, -0.013, 0.230, 0.010);
  es.quadraticCurveTo(0.192, -0.004, 0.140, -0.008);
  es.lineTo(0.018, -0.008);
  es.closePath();
  g.add(extrudeSide(es, 0.0062, 0.0008, edgeSteel));

  // Machined fuller blood-groove + spine sawback serrations
  g.add(bevelBox(0.0072, 0.0055, 0.105, 0.0015, GUNMETAL_DARK(), 0, 0.007, -0.074));
  for (let i = 0; i < 6; i++) {
    const tooth = box(0.004, 0.005, 0.005, edgeSteel, 0, 0.0235, -0.024 - i * 0.011);
    tooth.rotation.x = Math.PI / 4;
    g.add(tooth);
  }

  // Sculpted curved double crossguard
  const gd = new THREE.Shape();
  gd.moveTo(0.002, -0.032);
  gd.quadraticCurveTo(-0.006, -0.034, -0.012, -0.026);
  gd.lineTo(-0.010, 0.032);
  gd.quadraticCurveTo(-0.004, 0.038, 0.004, 0.034);
  gd.lineTo(0.006, -0.026);
  gd.closePath();
  g.add(extrudeSide(gd, 0.024, 0.003, guardMat));

  // Oval-contoured ergonomic grip with tactical olive grip bands & steel hex bolts
  const handle = cylZ(0.0155, 0.017, 0.118, rubber, 0, 0.003, 0.070, 20);
  handle.scale.set(0.78, 1.0, 1.18);
  g.add(handle);
  for (let i = 0; i < 4; i++) {
    const band = cylZ(0.0168, 0.0168, 0.009, accent, 0, 0.003, 0.030 + i * 0.024, 20);
    band.scale.set(0.79, 1.0, 1.2);
    g.add(band);
  }
  for (const bz of [0.042, 0.092]) g.add(cylX(0.0035, 0.0035, 0.026, CHROME(), 0, 0.003, bz, 10));

  // Beveled steel glass-breaker pommel + lanyard ring
  const pom = cylZ(0.017, 0.010, 0.024, guardMat, 0, 0.003, 0.140, 16);
  pom.scale.set(0.8, 1.0, 1.15);
  g.add(pom);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, -0.22); muzzle.name = 'muzzle';
  g.add(muzzle);
  return g;
}

// ---------------------------------------------------------------- MELEE 2: KARAMBIT FADE
export function createKarambit() {
  const g = new THREE.Group();
  const bladeMat = FADE_STEEL();
  const edgeSteel = RAZOR_STEEL();
  const carbon = CARBON_FIBER();
  const metal = GUNMETAL();
  const chrome = CHROME();

  // Sweeping curved hawkbill crescent blade (points forward & curves fiercely downward!)
  const bs = new THREE.Shape();
  bs.moveTo(0.005, -0.012);
  bs.quadraticCurveTo(0.095, -0.016, 0.165, -0.088); // razor curved claw tip
  bs.quadraticCurveTo(0.125, -0.002, 0.068, 0.022);  // sweeping outer spine arch
  bs.quadraticCurveTo(0.035, 0.026, 0.002, 0.020);
  bs.closePath();
  g.add(extrudeSide(bs, 0.0055, 0.0016, bladeMat));

  // Mirror-polished inner curved razor bevel
  const es = new THREE.Shape();
  es.moveTo(0.012, -0.013);
  es.quadraticCurveTo(0.096, -0.018, 0.166, -0.089);
  es.quadraticCurveTo(0.092, -0.006, 0.012, -0.005);
  es.closePath();
  g.add(extrudeSide(es, 0.0064, 0.0007, edgeSteel));

  // Curved steel full-tang spine + contoured carbon-fiber ergonomic grip with finger grooves
  const hs = new THREE.Shape();
  hs.moveTo(0.006, 0.021);
  hs.quadraticCurveTo(-0.048, 0.026, -0.105, 0.004);  // arched backstrap
  hs.lineTo(-0.118, -0.020);
  hs.quadraticCurveTo(-0.088, -0.010, -0.072, -0.022); // finger groove 3
  hs.quadraticCurveTo(-0.056, -0.008, -0.040, -0.020); // finger groove 2
  hs.quadraticCurveTo(-0.024, -0.006, -0.008, -0.022); // finger guard choil
  hs.lineTo(0.008, -0.012);
  hs.closePath();
  g.add(extrudeSide(hs, 0.010, 0.002, metal));        // exposed full-tang steel core
  g.add(extrudeSide(hs, 0.018, 0.004, carbon));       // contoured carbon-fiber handle scales

  // Machined titanium pivot bolt + handle scale torx screws
  g.add(cylX(0.0065, 0.0065, 0.021, chrome, 0, 0.005, -0.004, 14));
  g.add(cylX(0.0038, 0.0038, 0.020, chrome, 0, 0.006, 0.042, 12));
  g.add(cylX(0.0038, 0.0038, 0.020, chrome, 0, 0.000, 0.082, 12));

  // Iconic open circular Karambit pommel finger safety ring
  const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 12, 28), metal));
  ring.rotation.y = Math.PI / 2;
  ring.position.set(0, -0.014, 0.128);
  g.add(ring);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, -0.04, -0.17); muzzle.name = 'muzzle';
  g.add(muzzle);
  return g;
}

// ---------------------------------------------------------------- SNIPER (AWP-R)
export function createSniper() {
  const g = new THREE.Group();
  const chassis = mat(0x526143, 0.62, 0.10, { map: getTextures().grip });
  const chassisDark = mat(0x3a4630, 0.72, 0.08);
  const metal = GUNMETAL();
  const dark = GUNMETAL_DARK();
  const chrome = CHROME();

  // Sculpted Arctic-Warfare chassis with real thumbhole cutout
  const cs = new THREE.Shape();
  cs.moveTo(0.49, -0.002);     // front forend tip
  cs.lineTo(0.49, -0.048);
  cs.lineTo(0.16, -0.056);
  cs.lineTo(-0.08, -0.058);
  cs.lineTo(-0.10, -0.150);    // pistol grip front
  cs.lineTo(-0.155, -0.155);   // grip bottom
  cs.lineTo(-0.175, -0.105);
  cs.lineTo(-0.46, -0.118);    // lower stock toe
  cs.lineTo(-0.47, 0.018);     // upper stock heel
  cs.lineTo(-0.16, 0.014);
  cs.lineTo(-0.11, -0.006);
  cs.lineTo(0.49, -0.002);
  // Real thumbhole cutout in buttstock!
  const hole = new THREE.Path();
  hole.moveTo(-0.175, -0.018);
  hole.lineTo(-0.34, -0.018);
  hole.quadraticCurveTo(-0.37, -0.048, -0.34, -0.082);
  hole.lineTo(-0.19, -0.080);
  hole.quadraticCurveTo(-0.165, -0.050, -0.175, -0.018);
  cs.holes.push(hole);
  g.add(extrudeSide(cs, 0.054, 0.007, chassis));

  // Adjustable elevated cheek riser on twin steel rods + rubber buttpad
  g.add(bevelBox(0.048, 0.026, 0.16, 0.006, dark, 0, 0.036, 0.31));
  g.add(cylY(0.004, 0.004, 0.032, chrome, 0, 0.022, 0.27, 10));
  g.add(cylY(0.004, 0.004, 0.032, chrome, 0, 0.022, 0.35, 10));
  g.add(bevelBox(0.056, 0.145, 0.026, 0.006, BLACK_POLY(), 0, -0.050, 0.482));

  // Forend cooling vents & side tactical rails
  for (let i = 0; i < 4; i++) {
    g.add(box(0.058, 0.010, 0.032, chassisDark, 0, -0.026, -0.22 - i * 0.062));
  }
  g.add(bevelBox(0.060, 0.010, 0.18, 0.002, dark, 0, -0.026, -0.39));

  // Cylindrical machined steel receiver + recessed ejection port + chrome bolt
  g.add(cylZ(0.022, 0.022, 0.28, metal, 0, 0.015, -0.02, 24));
  g.add(bevelBox(0.012, 0.018, 0.085, 0.002, chrome, 0.016, 0.018, -0.025)); // exposed bolt body
  // Swept stainless bolt handle + oversized knurled knob
  const bh = cylX(0.0055, 0.005, 0.058, chrome, 0.046, 0.012, 0.058, 12);
  bh.rotation.z = Math.PI / 2 - 0.3; g.add(bh);
  const knob = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 12), dark));
  knob.position.set(0.076, 0.002, 0.062); g.add(knob);
  g.add(cylX(0.0135, 0.0135, 0.006, chrome, 0.076, 0.002, 0.062, 12));

  // Heavy free-float fluted barrel
  g.add(cylZ(0.015, 0.012, 0.72, metal, 0, 0.015, -0.52, 22));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(cylZ(0.0028, 0.0028, 0.46, dark, Math.cos(a) * 0.013, 0.015 + Math.sin(a) * 0.013, -0.46, 8));
  }
  // 3-chamber baffled tactical muzzle brake + hollow bore
  g.add(bevelBox(0.036, 0.030, 0.086, 0.004, dark, 0, 0.015, -0.895));
  for (let i = 0; i < 3; i++) {
    g.add(box(0.038, 0.014, 0.012, DARK_BORE(), 0, 0.015, -0.870 - i * 0.022));
  }
  g.add(cylZ(0.009, 0.009, 0.008, DARK_BORE(), 0, 0.015, -0.938, 14));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.015, -0.95); muzzle.name = 'muzzle';
  g.add(muzzle);

  // Detachable box magazine + trigger guard
  const mag = new THREE.Group(); mag.name = 'mag';
  mag.add(bevelBox(0.036, 0.082, 0.090, 0.004, dark, 0, -0.082, -0.045));
  mag.add(bevelBox(0.040, 0.010, 0.094, 0.002, metal, 0, -0.123, -0.045));
  g.add(mag);
  g.add(bevelBox(0.014, 0.008, 0.070, 0.002, dark, 0, -0.082, 0.068));
  const trig = box(0.005, 0.024, 0.006, chrome, 0, -0.064, 0.062); trig.rotation.x = 0.22; g.add(trig);

  // Folded spring-loaded tactical bipod
  g.add(bevelBox(0.048, 0.024, 0.038, 0.004, dark, 0, -0.056, -0.46));
  g.add(cylZ(0.0055, 0.005, 0.24, metal, 0.022, -0.060, -0.35, 12));
  g.add(cylZ(0.0055, 0.005, 0.24, metal, -0.022, -0.060, -0.35, 12));
  g.add(cylZ(0.009, 0.008, 0.026, BLACK_POLY(), 0.022, -0.060, -0.225, 12));
  g.add(cylZ(0.009, 0.008, 0.026, BLACK_POLY(), -0.022, -0.060, -0.225, 12));

  // Precision optical riflescope on real notched Picatinny rail + twin cantilever mounts + rear monopod
  const scopeMat = mat(0x282d35, 0.26, 0.78);
  const scope = new THREE.Group(); scope.name = 'scope';
  // Top notched Picatinny rail + scope rings + rear adjustable monopod leg
  addPicRail(g, 0, 0.040, 0.09, -0.14, 0.024, 0.009, dark, 0.014);
  g.add(cylY(0.008, 0.009, 0.048, dark, 0, -0.132, 0.425, 12)); // rear monopod foot
  for (const rz of [-0.085, 0.065]) {
    scope.add(bevelBox(0.022, 0.034, 0.024, 0.003, dark, 0, -0.024, rz));
    scope.add(cylZ(0.023, 0.023, 0.024, metal, 0, 0, rz, 20));
  }
  // 34mm tube, flared objective bell, sunshade, ocular eyepiece + throw lever
  scope.add(cylZ(0.019, 0.019, 0.30, scopeMat, 0, 0, 0, 24));
  scope.add(cylZ(0.031, 0.019, 0.085, scopeMat, 0, 0, -0.19, 24));
  scope.add(cylZ(0.0315, 0.0315, 0.065, scopeMat, 0, 0, -0.265, 24));
  scope.add(cylZ(0.033, 0.033, 0.010, dark, 0, 0, -0.295, 24));
  scope.add(cylZ(0.025, 0.019, 0.068, scopeMat, 0, 0, 0.18, 24));
  scope.add(cylZ(0.026, 0.026, 0.016, BLACK_POLY(), 0, 0, 0.212, 24));
  // Magnification throw lever (low-profile dark gunmetal)
  const lever = cylY(0.003, 0.0025, 0.016, dark, 0.022, 0.010, 0.145, 10);
  lever.rotation.z = -0.85;
  scope.add(lever);
  // Knurled elevation, windage, parallax turrets with silver indicator rings
  scope.add(cylY(0.0135, 0.0135, 0.032, dark, 0, 0.029, -0.01, 18));
  scope.add(cylY(0.014, 0.014, 0.005, chrome, 0, 0.020, -0.01, 18));
  scope.add(cylX(0.0135, 0.0135, 0.032, dark, 0.029, 0, -0.01, 18));
  scope.add(cylX(0.014, 0.014, 0.005, chrome, 0.020, 0, -0.01, 18));
  scope.add(cylX(0.011, 0.011, 0.022, dark, -0.026, 0, -0.01, 16));
  // Multi-coated optical lenses (front sapphire + rear emerald reflection)
  const fLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.029, 24),
    mat(0x2a66b8, 0.04, 0.95, { emissive: 0x16427a, emissiveIntensity: 0.7 }),
  );
  fLens.position.z = -0.296; fLens.rotation.y = Math.PI; scope.add(fLens);
  const rLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.022, 24),
    mat(0x20806a, 0.04, 0.95, { emissive: 0x0e4a3c, emissiveIntensity: 0.6 }),
  );
  rLens.position.z = 0.221; scope.add(rLens);

  scope.position.set(0, 0.080, -0.02);
  g.add(scope);
  return g;
}

// ---------------------------------------------------------------- SNIPER 2: BARRETT M82 .50 BMG
export function createBarrett() {
  const g = new THREE.Group();
  const steel = PARKERIZED();
  const metal = GUNMETAL();
  const dark = GUNMETAL_DARK();
  const poly = BLACK_POLY();
  const stipple = STIPPLE_POLY();
  const chrome = CHROME();

  // Iconic angular two-piece slab-sided steel anti-materiel upper + lower receiver
  const up = new THREE.Shape();
  up.moveTo(0.42, 0.044);     // front upper receiver
  up.lineTo(0.42, -0.018);
  up.lineTo(-0.46, -0.018);   // long monolithic rear stock/receiver tail
  up.lineTo(-0.46, 0.044);
  up.closePath();
  g.add(extrudeSide(up, 0.062, 0.005, steel));

  // Lower receiver housing (magwell + trigger group + buttstock underframe)
  const lo = new THREE.Shape();
  lo.moveTo(0.32, -0.014);
  lo.lineTo(0.28, -0.056);
  lo.lineTo(-0.08, -0.056);
  lo.lineTo(-0.14, -0.036);
  lo.lineTo(-0.46, -0.095);   // sloped lower stock heel
  lo.lineTo(-0.46, -0.014);
  lo.closePath();
  g.add(extrudeSide(lo, 0.054, 0.005, dark));

  // Side receiver rivets, ejection port, bolt handle, heavy rubber recoil pad, and rear monopod
  for (const rz of [-0.36, -0.22, -0.04, 0.14, 0.30]) {
    g.add(cylX(0.004, 0.004, 0.066, dark, 0, 0.010, rz, 10));
  }
  g.add(bevelBox(0.010, 0.022, 0.125, 0.002, chrome, 0.030, 0.016, -0.02)); // ejection port
  g.add(cylX(0.006, 0.006, 0.048, dark, 0.046, 0.016, -0.04, 12)); // charging handle
  g.add(bevelBox(0.062, 0.144, 0.030, 0.006, poly, 0, -0.026, 0.475)); // heavy Sorbothane recoil pad
  g.add(cylY(0.010, 0.012, 0.055, dark, 0, -0.105, 0.415, 12)); // rear monopod leg

  // Full-length notched top Picatinny rail + signature Barrett side carry handle
  addPicRail(g, 0, 0.050, 0.22, -0.40, 0.026, 0.010, dark, 0.015);
  // Folding carry handle on right side
  g.add(cylZ(0.007, 0.007, 0.14, poly, 0.048, 0.038, -0.24, 12));
  g.add(box(0.024, 0.008, 0.010, dark, 0.038, 0.038, -0.17));
  g.add(box(0.024, 0.008, 0.010, dark, 0.038, 0.038, -0.31));

  // Heavy deeply fluted .50 BMG barrel + recoil collar
  g.add(cylZ(0.024, 0.022, 0.065, dark, 0, 0.014, -0.45, 20)); // barrel bushing
  g.add(cylZ(0.019, 0.0155, 0.56, metal, 0, 0.014, -0.71, 24));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(cylZ(0.0036, 0.0036, 0.44, dark, Math.cos(a) * 0.016, 0.014 + Math.sin(a) * 0.016, -0.68, 8));
  }

  // Iconic massive Barrett M82 dual-chamber arrowhead / V-shaped tank muzzle brake!
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.022, 0.0);     // rear barrel collar left
  vShape.lineTo(-0.044, -0.055);  // rear swept wing left
  vShape.lineTo(-0.036, -0.140);  // front tapered face left
  vShape.lineTo(0.036, -0.140);   // front tapered face right
  vShape.lineTo(0.044, -0.055);   // rear swept wing right
  vShape.lineTo(0.022, 0.0);      // rear barrel collar right
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: 0.034, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
  vGeo.rotateX(Math.PI / 2);
  vGeo.translate(0, 0.031, -0.965);
  g.add(shadow(new THREE.Mesh(vGeo, dark)));
  // Twin recessed side blast baffle ports
  for (const bz of [-1.015, -1.072]) {
    g.add(box(0.088, 0.022, 0.022, DARK_BORE(), 0, 0.014, bz));
  }
  g.add(cylZ(0.012, 0.012, 0.010, DARK_BORE(), 0, 0.014, -1.106, 16));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.014, -1.115); muzzle.name = 'muzzle';
  g.add(muzzle);

  // Oversized angled 10-round .50 BMG stamped steel box magazine
  const mag = new THREE.Group(); mag.name = 'mag';
  const bm = new THREE.Shape();
  bm.moveTo(0.055, -0.048);
  bm.lineTo(0.205, -0.048);
  bm.lineTo(0.220, -0.185);
  bm.lineTo(0.068, -0.172);
  bm.closePath();
  mag.add(extrudeSide(bm, 0.042, 0.005, dark));
  // Vertical stamping ribs on .50 cal magazine
  for (const rz of [-0.105, -0.145, -0.180]) {
    mag.add(box(0.046, 0.105, 0.008, metal, 0, -0.115, rz));
  }
  const mbp = bevelBox(0.046, 0.012, 0.158, 0.003, metal, 0, -0.180, -0.142);
  mbp.rotation.x = 0.08; mag.add(mbp);
  g.add(mag);

  // Oversized trigger guard + M16-style stippled ergonomic pistol grip
  const tg = new THREE.Shape();
  tg.moveTo(0.045, -0.048); tg.lineTo(0.045, -0.090); tg.lineTo(-0.045, -0.090); tg.lineTo(-0.052, -0.048);
  tg.lineTo(-0.042, -0.048); tg.lineTo(-0.036, -0.080); tg.lineTo(0.036, -0.080); tg.lineTo(0.036, -0.048); tg.closePath();
  g.add(extrudeSide(tg, 0.016, 0.002, dark));
  const trig = box(0.006, 0.026, 0.008, chrome, 0, -0.066, 0.002); trig.rotation.x = 0.24; g.add(trig);

  const gp = new THREE.Shape();
  gp.moveTo(-0.046, -0.045);
  gp.lineTo(-0.102, -0.042);
  gp.quadraticCurveTo(-0.132, -0.112, -0.146, -0.168);
  gp.lineTo(-0.094, -0.176);
  gp.quadraticCurveTo(-0.070, -0.110, -0.046, -0.045);
  g.add(extrudeSide(gp, 0.035, 0.006, stipple));

  // Heavy-duty folded twin-leg bipod under front receiver
  g.add(bevelBox(0.062, 0.028, 0.046, 0.004, dark, 0, -0.032, -0.38));
  g.add(cylZ(0.0075, 0.007, 0.28, metal, 0.030, -0.038, -0.24, 12));
  g.add(cylZ(0.0075, 0.007, 0.28, metal, -0.030, -0.038, -0.24, 12));
  g.add(bevelBox(0.018, 0.022, 0.028, 0.003, dark, 0.030, -0.038, -0.095)); // spiked feet
  g.add(bevelBox(0.018, 0.022, 0.028, 0.003, dark, -0.030, -0.038, -0.095));

  // Massive high-magnification long-range scope on heavy 3-bolt tactical rings
  const scopeMat = mat(0x232830, 0.24, 0.80);
  const scope = new THREE.Group(); scope.name = 'scope';
  for (const rz of [-0.11, 0.06]) {
    scope.add(bevelBox(0.028, 0.042, 0.032, 0.004, dark, 0, -0.028, rz));
    scope.add(cylZ(0.026, 0.026, 0.030, metal, 0, 0, rz, 22));
  }
  scope.add(cylZ(0.021, 0.021, 0.34, scopeMat, 0, 0, -0.01, 24));
  scope.add(cylZ(0.036, 0.021, 0.095, scopeMat, 0, 0, -0.22, 24));
  scope.add(cylZ(0.0365, 0.0365, 0.085, scopeMat, 0, 0, -0.31, 24)); // long anti-glare sunshade
  scope.add(cylZ(0.038, 0.038, 0.012, dark, 0, 0, -0.352, 24));
  scope.add(cylZ(0.027, 0.021, 0.072, scopeMat, 0, 0, 0.19, 24));
  scope.add(cylZ(0.028, 0.028, 0.018, poly, 0, 0, 0.225, 24));
  // Oversized tactical elevation/windage/parallax turrets
  scope.add(cylY(0.016, 0.016, 0.038, dark, 0, 0.034, -0.02, 20));
  scope.add(cylY(0.0165, 0.0165, 0.005, chrome, 0, 0.024, -0.02, 20));
  scope.add(cylX(0.015, 0.015, 0.036, dark, 0.033, 0, -0.02, 20));
  scope.add(cylX(0.013, 0.013, 0.026, dark, -0.029, 0, -0.02, 18));
  const fLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.034, 24),
    mat(0x2a66b8, 0.04, 0.95, { emissive: 0x16427a, emissiveIntensity: 0.7 }),
  );
  fLens.position.z = -0.354; fLens.rotation.y = Math.PI; scope.add(fLens);
  const rLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.024, 24),
    mat(0x20806a, 0.04, 0.95, { emissive: 0x0e4a3c, emissiveIntensity: 0.6 }),
  );
  rLens.position.z = 0.235; scope.add(rLens);

  scope.position.set(0, 0.095, -0.01);
  g.add(scope);
  return g;
}

export const WEAPON_BUILDERS = {
  rifle: createRifle,
  m4a1: createM4A1,
  glock: createGlock,
  deagle: createDeagle,
  knife: createKnife,
  karambit: createKarambit,
  sniper: createSniper,
  barrett: createBarrett,
};

// ---------------------------------------------------------------- 3D GUNSMITH ATTACHMENTS & CAMOS
const SKIN_PALETTES = {
  desert:  { primary: 0xb89c72, accent: 0x6f583a, rough: 0.58, metal: 0.25 },
  arctic:  { primary: 0xdce4ec, accent: 0x5c7288, rough: 0.42, metal: 0.30 },
  gold:    { primary: 0xd9a838, accent: 0x1e2024, rough: 0.22, metal: 0.92 },
  crimson: { primary: 0xa81c22, accent: 0x22252b, rough: 0.30, metal: 0.72 },
  cyber:   { primary: 0x1c2430, accent: 0x00e5ff, rough: 0.26, metal: 0.78, emissive: 0x00b8e6 },
};

const WEAPON_MOUNTS = {
  rifle:    { optic: [0, 0.056, -0.02], akRail: true, muzzle: [0, 0.012, -0.715], under: [0, -0.028, -0.30], laser: [0.036, 0.008, -0.36], scale: 1.0, magTap: [0, -0.22, -0.18] },
  m4a1:     { optic: [0, 0.056, -0.025], muzzle: [0, 0.014, -0.708], under: [0, -0.022, -0.31], laser: [0.038, 0.024, -0.422], scale: 1.0, magTap: [0, -0.20, -0.115] },
  glock:    { optic: [0, 0.049, 0.042], muzzle: [0, 0.031, -0.108], laser: [0, -0.015, -0.115], pistolMag: [0, -0.125, 0.082, -0.25], scale: 0.62 },
  deagle:   { optic: [0, 0.060, -0.060], muzzle: [0, 0.035, -0.150], laser: [0, -0.008, -0.110], pistolMag: [0, -0.142, 0.092, -0.22], scale: 0.72 },
  sniper:   { optic: [0, 0.045, -0.020], muzzle: [0, 0.015, -0.942], laser: [0.034, -0.020, -0.43], scale: 1.05, magTap: [0, -0.115, -0.045] },
  barrett:  { optic: [0, 0.055, -0.010], muzzle: [0, 0.014, -1.108], laser: [0.038, 0.012, -0.39], scale: 1.15, magTap: [0, -0.172, -0.142] },
};

function buildOpticMesh(type, scale = 1) {
  const og = new THREE.Group();
  const dark = GUNMETAL_DARK();
  const metal = PARKERIZED();
  const glassMat = mat(0x1f3d4d, 0.05, 0.3, { transparent: true, opacity: 0.24, side: THREE.DoubleSide });
  const greenDot = mat(0x28ff88, 0.1, 0.0, { emissive: 0x20ff77, emissiveIntensity: 3.5 });

  if (type === 'reddot') {
    // Low-profile reflex sight with curved protective hood + crisp red dot
    og.add(bevelBox(0.030, 0.010, 0.052, 0.002, dark, 0, 0.005, 0));
    og.add(bevelBox(0.005, 0.028, 0.016, 0.0015, metal, -0.014, 0.023, -0.006));
    og.add(bevelBox(0.005, 0.028, 0.016, 0.0015, metal, 0.014, 0.023, -0.006));
    og.add(bevelBox(0.032, 0.005, 0.016, 0.0015, metal, 0, 0.036, -0.006));
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 0.024), glassMat);
    lens.position.set(0, 0.023, -0.006);
    og.add(lens);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0020, 12), RED_DOT());
    dot.position.set(0, 0.023, -0.005);
    og.add(dot);
  } else if (type === 'holo') {
    // Rugged holographic optic with green circle-dot reticle
    og.add(bevelBox(0.044, 0.016, 0.088, 0.004, dark, 0, 0.008, 0));
    og.add(bevelBox(0.006, 0.042, 0.064, 0.002, metal, -0.020, 0.034, 0.004));
    og.add(bevelBox(0.006, 0.042, 0.064, 0.002, metal, 0.020, 0.034, 0.004));
    og.add(bevelBox(0.046, 0.006, 0.064, 0.002, metal, 0, 0.054, 0.004));
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 0.032), glassMat);
    lens.position.set(0, 0.034, 0.004);
    og.add(lens);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0018, 12), greenDot);
    dot.position.set(0, 0.034, 0.005);
    og.add(dot);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.0055, 0.0068, 20), greenDot);
    ring.position.set(0, 0.034, 0.005);
    og.add(ring);
  } else if (type === 'acog') {
    // Compact 2.5x ACOG tactical prism scope with glowing fiber-optic tube on top
    og.add(bevelBox(0.026, 0.014, 0.095, 0.003, dark, 0, 0.007, 0));
    og.add(cylZ(0.016, 0.016, 0.135, metal, 0, 0.034, -0.005, 20));
    og.add(cylZ(0.023, 0.016, 0.045, metal, 0, 0.034, -0.085, 20)); // objective bell
    og.add(cylZ(0.019, 0.016, 0.036, dark, 0, 0.034, 0.072, 20));   // eyepiece
    og.add(cylZ(0.0032, 0.0032, 0.072, RED_DOT(), 0, 0.052, -0.022, 10)); // fiber optic rod
    og.add(cylY(0.008, 0.008, 0.016, dark, 0, 0.046, 0.016, 14));   // turret
    const fl = new THREE.Mesh(new THREE.CircleGeometry(0.020, 20), mat(0x2a66b8, 0.05, 0.9, { emissive: 0x184880, emissiveIntensity: 0.7 }));
    fl.position.set(0, 0.034, -0.109); fl.rotation.y = Math.PI; og.add(fl);
    const rl = new THREE.Mesh(new THREE.CircleGeometry(0.015, 20), mat(0x1e4a52, 0.05, 0.6, { transparent: true, opacity: 0.45 }));
    rl.position.set(0, 0.034, 0.091); og.add(rl);
    const chev = new THREE.Mesh(new THREE.CircleGeometry(0.0020, 12), RED_DOT());
    chev.position.set(0, 0.034, 0.092); og.add(chev);
  }
  og.scale.setScalar(scale);
  return og;
}

export function applyAttachments(g, key, att) {
  if (!att) return g;
  const m = WEAPON_MOUNTS[key];
  const dark = GUNMETAL_DARK();
  const metal = PARKERIZED();
  const poly = BLACK_POLY();
  const chrome = CHROME();
  const muzzleObj = g.getObjectByName('muzzle');

  // 1. Camo / Finish skin applied to base gun first so attachments keep clean tactical accents
  if (att.skin && att.skin !== 'stock' && SKIN_PALETTES[att.skin]) {
    const pal = SKIN_PALETTES[att.skin];
    let idx = 0;
    g.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mat0 = o.material;
      if (mat0.transparent || (mat0.emissiveIntensity && mat0.emissiveIntensity > 0.3)) return;
      const c = mat0.color ? mat0.color.getHex() : 0;
      if (c <= 0x101010) return; // keep dark bore holes black
      const nm = mat0.clone();
      const useAccent = (idx++ % 3 === 1);
      nm.color.setHex(useAccent ? pal.accent : pal.primary);
      if (pal.rough != null) nm.roughness = useAccent ? Math.min(0.85, pal.rough + 0.2) : pal.rough;
      if (pal.metal != null) nm.metalness = useAccent ? Math.max(0.15, pal.metal - 0.2) : pal.metal;
      if (pal.emissive && useAccent) {
        nm.emissive.setHex(pal.emissive);
        nm.emissiveIntensity = 0.65;
      }
      o.material = nm;
    });
  }

  // Melee grip paracord wrap
  if ((key === 'knife' || key === 'karambit') && att.grip && att.grip !== 'stock') {
    const wrapColors = { tan: 0xb6986c, crimson: 0xb82428, cyber: 0x00e5ff };
    const col = wrapColors[att.grip] || 0xb6986c;
    const wrapMat = mat(col, 0.7, 0.1, att.grip === 'cyber' ? { emissive: 0x00b8e6, emissiveIntensity: 0.9 } : {});
    if (key === 'knife') {
      for (let i = 0; i < 5; i++) {
        const ring = cylZ(0.0176, 0.0176, 0.011, wrapMat, 0, 0.003, 0.026 + i * 0.021, 18);
        ring.scale.set(0.80, 1.0, 1.22);
        g.add(ring);
      }
      const cord = cylZ(0.0045, 0.0035, 0.048, wrapMat, 0, -0.006, 0.168, 10);
      cord.rotation.x = 0.35;
      g.add(cord);
    } else {
      for (let i = 0; i < 4; i++) {
        g.add(bevelBox(0.021, 0.024, 0.010, 0.003, wrapMat, 0, 0.003 - i * 0.002, 0.016 + i * 0.024));
      }
      const ringAccent = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0032, 8, 24), wrapMat));
      ringAccent.rotation.y = Math.PI / 2;
      ringAccent.position.set(0, -0.014, 0.128);
      g.add(ringAccent);
    }
    return g;
  }

  if (!m) return g;

  // 2. Optic attachment
  if (att.optic && att.optic !== 'stock') {
    const stockOptic = g.getObjectByName('stock_optic');
    if (stockOptic) stockOptic.visible = false;
    const sniperScope = g.getObjectByName('scope');
    if (sniperScope) {
      if (att.optic === 'reddot') {
        sniperScope.visible = false;
        const rd = buildOpticMesh('reddot', 1.05);
        rd.position.set(...m.optic);
        g.add(rd);
      } else if (att.optic === 'acog') {
        // Thermal / 10x tactical upgrade pod mounted on top of the sniper scope
        const pod = new THREE.Group();
        pod.add(bevelBox(0.032, 0.022, 0.074, 0.004, dark, 0, 0.056, -0.08));
        const glow = mat(0x00ffaa, 0.1, 0.2, { emissive: 0x00ee88, emissiveIntensity: 1.6 });
        pod.add(cylZ(0.007, 0.007, 0.006, glow, 0, 0.056, -0.118, 14));
        pod.add(bevelBox(0.046, 0.014, 0.032, 0.003, metal, 0, 0.044, -0.08));
        sniperScope.add(pod);
      }
    } else {
      if (m.akRail) {
        // Side-dovetail AK optics rail bridge
        g.add(bevelBox(0.012, 0.046, 0.085, 0.003, dark, -0.032, 0.028, -0.01));
        addPicRail(g, 0, m.optic[1] - 0.002, 0.06, -0.10, 0.024, 0.007, dark, 0.014);
      }
      const opt = buildOpticMesh(att.optic, m.scale);
      opt.position.set(...m.optic);
      g.add(opt);
    }
  }

  // 3. Muzzle attachment (automatically updates muzzle node Z!)
  if (att.muzzle && att.muzzle !== 'stock') {
    const [mx, my, mz] = m.muzzle;
    const s = m.scale;
    if (att.muzzle === 'suppressor') {
      const len = 0.20 * s;
      const rad = 0.019 * Math.max(0.75, s);
      g.add(cylZ(rad * 1.08, rad * 1.08, 0.022 * s, metal, mx, my, mz - 0.011 * s, 20)); // QD collar
      g.add(cylZ(rad, rad, len, dark, mx, my, mz - len * 0.5 - 0.01 * s, 22));
      for (let i = 0; i < 4; i++) {
        g.add(cylZ(rad * 1.04, rad * 1.04, 0.008 * s, metal, mx, my, mz - (0.04 + i * 0.042) * s, 20));
      }
      g.add(cylZ(rad * 0.48, rad * 0.48, 0.008, DARK_BORE(), mx, my, mz - len - 0.012 * s, 14));
      if (muzzleObj) muzzleObj.position.z = mz - len - 0.018 * s;
    } else if (att.muzzle === 'compensator') {
      const len = 0.072 * s;
      g.add(bevelBox(0.034 * s, 0.028 * s, len, 0.004 * s, metal, mx, my, mz - len * 0.45));
      for (let i = 0; i < 3; i++) {
        g.add(box(0.036 * s, 0.013 * s, 0.010 * s, DARK_BORE(), mx, my, mz - (0.018 + i * 0.018) * s));
      }
      g.add(cylZ(0.008 * s, 0.008 * s, 0.008, DARK_BORE(), mx, my, mz - len * 0.92, 14));
      if (muzzleObj) muzzleObj.position.z = mz - len;
    } else if (att.muzzle === 'extbarrel') {
      const len = 0.16 * s;
      const rad = 0.013 * Math.max(0.8, s);
      g.add(cylZ(rad, rad * 0.92, len, metal, mx, my, mz - len * 0.5, 20));
      g.add(cylZ(rad * 1.25, rad * 1.25, 0.024 * s, chrome, mx, my, mz - len + 0.012 * s, 18));
      g.add(cylZ(rad * 0.6, rad * 0.6, 0.008, DARK_BORE(), mx, my, mz - len - 0.002, 14));
      if (muzzleObj) muzzleObj.position.z = mz - len - 0.008;
    }
  }

  // 4. Underbarrel attachment (Vertical Grip, Angled Grip, or 3D Tactical Laser!)
  if (att.underbarrel && att.underbarrel !== 'stock') {
    const stockUnder = g.getObjectByName('stock_under');
    if (stockUnder && att.underbarrel !== 'angled') stockUnder.visible = false;
    if (att.underbarrel === 'vertgrip' && m.under) {
      const [ux, uy, uz] = m.under;
      g.add(bevelBox(0.026, 0.014, 0.044, 0.003, dark, ux, uy - 0.006, uz));
      g.add(cylY(0.014, 0.016, 0.095, STIPPLE_POLY(), ux, uy - 0.058, uz, 16));
      for (let i = 0; i < 4; i++) {
        g.add(cylY(0.0165, 0.0165, 0.005, dark, ux, uy - 0.032 - i * 0.018, uz, 16));
      }
      g.add(cylY(0.015, 0.012, 0.012, dark, ux, uy - 0.108, uz, 16));
    } else if (att.underbarrel === 'angled' && m.under && key !== 'm4a1') {
      const [ux, uy, uz] = m.under;
      const afg = new THREE.Shape();
      afg.moveTo(-uz - 0.06, uy + 0.002);
      afg.lineTo(-uz + 0.07, uy + 0.002);
      afg.lineTo(-uz + 0.09, uy - 0.028);
      afg.lineTo(-uz - 0.01, uy - 0.048);
      afg.lineTo(-uz - 0.06, uy - 0.016);
      afg.closePath();
      g.add(extrudeSide(afg, 0.028, 0.005, poly));
    } else if (att.underbarrel === 'laser' && m.laser) {
      const [lx, ly, lz] = m.laser;
      // Compact side/under tactical laser box + glowing emitter + crisp 3D laser beam!
      if (key !== 'm4a1') {
        g.add(bevelBox(0.022, 0.020, 0.056, 0.004, dark, lx, ly, lz + 0.024));
      }
      const laserColor = (att.skin === 'cyber') ? 0x00ffff : 0xff2222;
      const emitterMat = mat(laserColor, 0.1, 0.0, { emissive: laserColor, emissiveIntensity: 4.0 });
      g.add(cylZ(0.0045, 0.0045, 0.006, emitterMat, lx, ly, lz - 0.004, 12));
      const beamLen = 1.65;
      const beamMat = new THREE.MeshBasicMaterial({ color: laserColor, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0022, beamLen, 8), beamMat);
      beam.rotation.x = Math.PI / 2;
      beam.position.set(lx, ly, lz - beamLen * 0.5 - 0.006);
      beam.name = 'laser_beam';
      g.add(beam);
      g.userData.laserBeam = beam;
    }
  }

  // 5. Magazine attachment (Extended Mag or Fast Mag pull-loop)
  if (att.mag && att.mag !== 'stock') {
    const mag = g.getObjectByName('mag');
    if (att.mag === 'extended') {
      if (mag) {
        mag.scale.y = 1.32;
      } else if (m.pistolMag) {
        // Extended tactical 33-rd stick magazine protruding cleanly from pistol grip!
        const [px, py, pz, rotX] = m.pistolMag;
        const ext = new THREE.Group(); ext.name = 'mag';
        const stick = bevelBox(0.024, 0.095, 0.036, 0.003, dark, 0, -0.042, 0);
        ext.add(stick);
        const pad = bevelBox(0.030, 0.016, 0.044, 0.004, metal, 0, -0.092, 0);
        ext.add(pad);
        for (let i = 0; i < 3; i++) {
          ext.add(cylX(0.0025, 0.0025, 0.026, BRASS(), 0, -0.020 - i * 0.022, 0.012, 8));
        }
        ext.position.set(px, py, pz);
        ext.rotation.x = rotX;
        g.add(ext);
      }
    } else if (att.mag === 'fast') {
      const pullMat = mat(0xe86c1a, 0.65, 0.10);
      if (mag && m.magTap) {
        const [tx, ty, tz] = m.magTap;
        mag.add(bevelBox(0.044, 0.022, 0.082, 0.004, pullMat, tx, ty + 0.018, tz));
        const loop = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0045, 8, 18), pullMat));
        loop.rotation.y = Math.PI / 2;
        loop.position.set(tx, ty - 0.028, tz);
        mag.add(loop);
      } else if (m.pistolMag) {
        const [px, py, pz, rotX] = m.pistolMag;
        const pad = bevelBox(0.036, 0.020, 0.058, 0.004, pullMat, px, py - 0.008, pz + 0.002);
        pad.rotation.x = rotX;
        g.add(pad);
      }
    }
  }

  return g;
}

export function buildWeapon(key, att = null) {
  const fn = WEAPON_BUILDERS[key] || createRifle;
  const g = fn();
  if (att) applyAttachments(g, key, att);
  return g;
}

// ---------------------------------------------------------------- CHARACTERS (5 Sculpted Tactical Operators)
export const SKINS = {
  viper:  { name: 'Viper',  desc: 'Desert assault operator', uniform: 0xb09468, vest: 0x6b583a, helmet: 0x8f7852, skin: 0xc9916a, pants: 0x9b8056, accent: 0xd48a28, visor: 0x9e5818, mask: 'none' },
  ghost:  { name: 'Ghost',  desc: 'Special forces recon',    uniform: 0x3b4048, vest: 0x1e2126, helmet: 0x262a30, skin: 0x996548, pants: 0x2e3238, accent: 0xb6c0cc, visor: 0x1a2634, mask: 'skull' },
  ranger: { name: 'Ranger', desc: 'Woodland tactical',       uniform: 0x4e5f38, vest: 0x344222, helmet: 0x3f4e2b, skin: 0xdfa985, pants: 0x455331, accent: 0x7ea14c, visor: 0x224a2c, mask: 'scarf' },
  frost:  { name: 'Frost',  desc: 'Arctic marksman',         uniform: 0xdce2e8, vest: 0x8896a4, helmet: 0xe6ebf0, skin: 0xefc6a6, pants: 0xc4cdd6, accent: 0x4aa3df, visor: 0x3696e8, mask: 'balaclava' },
  blaze:  { name: 'Blaze',  desc: 'Heavy breacher',          uniform: 0x2c2e33, vest: 0x961f1f, helmet: 0x1d1f24, skin: 0xb67b55, pants: 0x24262b, accent: 0xff6a1a, visor: 0xff5a18, mask: 'half' },
};

export function createCharacter(skinKey = 'viper') {
  const s = SKINS[skinKey] || SKINS.viper;
  const root = new THREE.Group();
  const uniTex = camoTexture(s.uniform, s.vest);
  const pantsTex = camoTexture(s.pants, s.vest);
  const uni = mat(0xffffff, 0.86, 0.02, { map: uniTex });
  const pants = mat(0xffffff, 0.88, 0.02, { map: pantsTex });
  const vest = mat(s.vest, 0.74, 0.08);
  const vestDark = mat(new THREE.Color(s.vest).multiplyScalar(0.72).getHex(), 0.78, 0.1);
  const helmetMat = mat(s.helmet, 0.52, 0.16);
  const skin = mat(s.skin, 0.68, 0.0);
  const boot = mat(0x1f1b18, 0.65, 0.12);
  const sole = mat(0x12100e, 0.9, 0.05);
  const accent = mat(s.accent, 0.42, 0.25);
  const glove = mat(0x222428, 0.75, 0.08);
  const metal = GUNMETAL();
  const visorMat = mat(s.visor, 0.08, 0.92, { emissive: s.visor, emissiveIntensity: 0.22 });

  // ---- Legs (smooth anatomical capsules + knee pads + sculpted combat boots)
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.11 * side, 0.92, 0);
    // Thigh
    hip.add(capsule(0.090, 0.30, pants, 0, -0.22, 0));
    // Cargo / drop-leg holster pouch on outer thigh
    hip.add(bevelBox(0.042, 0.13, 0.11, 0.008, vest, 0.085 * side, -0.20, -0.01));
    hip.add(cylY(0.095, 0.095, 0.022, vestDark, 0, -0.20, 0, 14)); // thigh strap
    // Knee + Shin + Combat Boot
    const knee = new THREE.Group(); knee.position.set(0, -0.45, 0); hip.add(knee);
    knee.add(capsule(0.076, 0.26, pants, 0, -0.18, 0));
    // Sculpted curved knee pad
    const kp = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10), vestDark));
    kp.scale.set(1.05, 1.15, 0.55); kp.position.set(0, -0.02, -0.068); knee.add(kp);
    // Combat boot (ankle collar, rounded vamp/toe, rugged tread sole)
    knee.add(cylY(0.078, 0.082, 0.11, boot, 0, -0.34, 0.0, 14));
    const foot = bevelBox(0.145, 0.085, 0.24, 0.024, boot, 0, -0.41, -0.045);
    knee.add(foot);
    knee.add(bevelBox(0.152, 0.028, 0.255, 0.008, sole, 0, -0.455, -0.045));
    hip.userData.knee = knee;
    root.add(hip); legs.push(hip);
  }

  // ---- Upper Body (athletic tapered torso + contoured MOLLE plate carrier + pack)
  const upper = new THREE.Group(); upper.position.set(0, 0.94, 0); root.add(upper);
  // Pelvis + tactical utility belt + buckle + side pouches
  upper.add(bevelBox(0.35, 0.14, 0.22, 0.045, pants, 0, 0.02, 0));
  upper.add(bevelBox(0.38, 0.044, 0.245, 0.014, vestDark, 0, 0.09, 0));
  upper.add(bevelBox(0.065, 0.048, 0.022, 0.006, CHROME(), 0, 0.09, -0.125));
  upper.add(bevelBox(0.065, 0.085, 0.075, 0.010, vest, 0.20, 0.08, 0.02));
  upper.add(bevelBox(0.065, 0.085, 0.075, 0.010, vest, -0.20, 0.08, 0.02));

  // Tapered athletic torso
  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.165, 0.50, 16), uni));
  torso.scale.set(1.05, 1, 0.65); torso.position.set(0, 0.35, 0); upper.add(torso);

  // Contoured MOLLE Plate Carrier (chamfered front/back plates + shoulder straps)
  upper.add(bevelBox(0.38, 0.37, 0.27, 0.045, vest, 0, 0.36, 0));
  upper.add(bevelBox(0.30, 0.31, 0.045, 0.018, vestDark, 0, 0.37, -0.13)); // front SAPI plate
  upper.add(bevelBox(0.30, 0.31, 0.045, 0.018, vestDark, 0, 0.37, 0.13));  // rear plate
  // Padded shoulder straps + collar
  for (const side of [-1, 1]) {
    upper.add(bevelBox(0.085, 0.055, 0.26, 0.016, vest, 0.125 * side, 0.57, 0));
  }
  upper.add(cylY(0.11, 0.13, 0.06, s.mask === 'scarf' ? accent : vestDark, 0, 0.61, 0, 16));
  // 3 rounded tactical magazine pouches + pull tabs
  for (let i = -1; i <= 1; i++) {
    upper.add(bevelBox(0.082, 0.125, 0.055, 0.012, vest, i * 0.102, 0.26, -0.165));
    upper.add(box(0.04, 0.012, 0.014, accent, i * 0.102, 0.325, -0.18));
  }
  // Unit ID morale patch on chest
  upper.add(bevelBox(0.10, 0.042, 0.012, 0.004, accent, -0.085, 0.48, -0.155));

  // Tactical hydration backpack + compression straps + radio + whip antenna
  upper.add(bevelBox(0.28, 0.34, 0.14, 0.04, vest, 0, 0.39, 0.20));
  upper.add(bevelBox(0.24, 0.15, 0.06, 0.025, vestDark, 0, 0.32, 0.265));
  upper.add(bevelBox(0.085, 0.11, 0.055, 0.010, metal, 0.11, 0.49, 0.265));
  upper.add(cylY(0.005, 0.003, 0.34, BLACK_POLY(), 0.135, 0.71, 0.265, 8));

  // ---- Head, FAST Tactical Helmet, Curved Reflective Visor, Dual NVG & Peltor Headset
  const head = new THREE.Group(); head.position.set(0, 0.67, 0); upper.add(head);
  head.add(cylY(0.062, 0.072, 0.11, s.mask === 'none' ? skin : BLACK_POLY(), 0, -0.01, 0, 14));

  // Sculpted head shape (rounded capsule-sphere)
  const headMat = s.mask === 'balaclava' ? mat(0xe4e8ec, 0.85, 0) : s.mask === 'skull' ? mat(0x181a1e, 0.88, 0) : skin;
  const cranium = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 14), headMat));
  cranium.scale.set(0.92, 1.12, 0.98); cranium.position.set(0, 0.135, 0); head.add(cranium);

  if (s.mask === 'skull') {
    // Curved skull-printed face mask sitting cleanly outside head sphere
    const maskMesh = shadow(new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.114, 0.17, 24, 1, true, Math.PI * 0.66, Math.PI * 0.68),
      mat(0xffffff, 0.80, 0, { map: getTextures().skull, side: THREE.DoubleSide }),
    ));
    maskMesh.position.set(0, 0.112, 0.004);
    head.add(maskMesh);
  } else if (s.mask === 'balaclava') {
    // Eye slit showing skin around eyes
    const slit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.126, 0.126, 0.052, 20, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      skin,
    );
    slit.position.set(0, 0.155, 0.003); head.add(slit);
  } else if (s.mask === 'half') {
    // Lower armored respirator / half-mask on Blaze (clean clearance, zero z-fighting)
    const half = shadow(new THREE.Mesh(
      new THREE.CylinderGeometry(0.130, 0.112, 0.105, 22, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      mat(0x1c1e22, 0.52, 0.25),
    ));
    half.position.set(0, 0.088, 0.004); head.add(half);
  } else {
    // Clean subtle facial features (eyes, nose bridge)
    head.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), BLACK_POLY())).translateX(-0.042).translateY(0.155).translateZ(-0.108));
    head.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), BLACK_POLY())).translateX(0.042).translateY(0.155).translateZ(-0.108));
    head.add(bevelBox(0.024, 0.040, 0.028, 0.008, skin, 0, 0.122, -0.115));
  }

  // Curved wrap-around tactical ballistic goggles / visor
  const visorFrame = shadow(new THREE.Mesh(
    new THREE.CylinderGeometry(0.130, 0.128, 0.068, 18, 1, true, Math.PI * 0.68, Math.PI * 0.64),
    BLACK_POLY(),
  ));
  visorFrame.position.set(0, 0.162, 0.002); head.add(visorFrame);
  const visorGlass = shadow(new THREE.Mesh(
    new THREE.CylinderGeometry(0.133, 0.131, 0.052, 18, 1, true, Math.PI * 0.71, Math.PI * 0.58),
    visorMat,
  ));
  visorGlass.position.set(0, 0.162, 0.002); head.add(visorGlass);

  // FAST Ballistic Helmet (smooth dome + contoured brim + side ARC rails + Dual NVG mount)
  const dome = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.150, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat));
  dome.scale.set(0.98, 0.90, 1.06); dome.position.set(0, 0.175, 0.005); head.add(dome);
  // Helmet rear nape wrap + side ARC accessory rails
  const brim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 24), helmetMat));
  brim.rotation.x = Math.PI / 2; brim.scale.set(0.98, 1.06, 1); brim.position.set(0, 0.185, 0.005); head.add(brim);
  for (const side of [-1, 1]) {
    head.add(bevelBox(0.022, 0.032, 0.13, 0.005, vestDark, 0.144 * side, 0.195, -0.01));
    // Rounded Peltor tactical ear-pro cups
    const cup = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), accent));
    cup.scale.set(0.62, 1.15, 0.95); cup.position.set(0.138 * side, 0.135, 0.012); head.add(cup);
  }
  // Dual-tube flipped-up NVG mount on helmet brow
  head.add(bevelBox(0.068, 0.042, 0.026, 0.005, metal, 0, 0.245, -0.145));
  head.add(cylZ(0.018, 0.016, 0.065, metal, -0.032, 0.275, -0.155, 14));
  head.add(cylZ(0.018, 0.016, 0.065, metal, 0.032, 0.275, -0.155, 14));
  head.add(cylZ(0.013, 0.013, 0.006, mat(0x30a8ff, 0.1, 0.9, { emissive: 0x1055aa, emissiveIntensity: 0.7 }), -0.032, 0.275, -0.189, 12));
  head.add(cylZ(0.013, 0.013, 0.006, mat(0x30a8ff, 0.1, 0.9, { emissive: 0x1055aa, emissiveIntensity: 0.7 }), 0.032, 0.275, -0.189, 12));

  // ---- Arms (smooth capsule upper/lower arms + shoulder pauldrons + tactical gloves)
  const arms = {};
  for (const side of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.245 * side, 0.54, 0); upper.add(sh);
    // Rounded ballistic shoulder pad
    const pad = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), vest));
    pad.scale.set(0.85, 0.95, 1.05); pad.position.set(0.01 * side, 0.0, 0); sh.add(pad);
    // Upper arm capsule
    sh.add(capsule(0.062, 0.18, uni, 0, -0.15, 0));
    const elbow = new THREE.Group(); elbow.position.set(0, -0.28, 0); sh.add(elbow);
    // Elbow pad + forearm capsule + wrist cuff + gloved hand
    elbow.add(capsule(0.054, 0.17, uni, 0, -0.13, 0));
    elbow.add(cylY(0.056, 0.052, 0.045, vestDark, 0, -0.23, 0, 12));
    elbow.add(capsule(0.048, 0.045, glove, 0, -0.29, 0));
    sh.userData.elbow = elbow;
    arms[side > 0 ? 'right' : 'left'] = sh;
  }

  // Weapon mount in front of chest
  const gunMount = new THREE.Group(); gunMount.position.set(0.08, 0.4, -0.32); upper.add(gunMount);

  // Invisible hitboxes for crisp raycast hit detection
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
  rifle:    { r: [0.46, 0.04, -0.28], re: [0.88, 0, 0], l: [1.08, -0.06, 0.58], le: [0.28, 0, 0], gun: [0.11, 0.36, -0.40] },
  m4a1:     { r: [0.46, 0.04, -0.28], re: [0.88, 0, 0], l: [1.08, -0.06, 0.58], le: [0.28, 0, 0], gun: [0.11, 0.36, -0.40] },
  sniper:   { r: [0.46, 0.04, -0.28], re: [0.88, 0, 0], l: [1.12, -0.06, 0.60], le: [0.24, 0, 0], gun: [0.11, 0.36, -0.45] },
  barrett:  { r: [0.44, 0.04, -0.28], re: [0.90, 0, 0], l: [1.14, -0.06, 0.60], le: [0.22, 0, 0], gun: [0.11, 0.36, -0.46] },
  glock:    { r: [1.16, 0.0, -0.40],  re: [0.22, 0, 0], l: [1.16, 0.0, 0.44],   le: [0.22, 0, 0], gun: [0.02, 0.39, -0.58] },
  deagle:   { r: [1.14, 0.0, -0.40],  re: [0.22, 0, 0], l: [1.14, 0.0, 0.44],   le: [0.22, 0, 0], gun: [0.02, 0.39, -0.56] },
  knife:    { r: [0.75, 0.0, -0.10],  re: [0.75, 0, 0], l: [0.25, 0.0, 0.14],   le: [0.55, 0, 0], gun: [0.20, 0.28, -0.46] },
  karambit: { r: [0.78, 0.0, -0.12],  re: [0.72, 0, 0], l: [0.25, 0.0, 0.14],   le: [0.55, 0, 0], gun: [0.20, 0.28, -0.46] },
};

export function setCharacterWeapon(char, key, att = null) {
  const u = char.userData;
  const sig = key + '|' + (att ? JSON.stringify(att) : '');
  if (u.weaponSig === sig) return;
  if (u.weapon) u.gunMount.remove(u.weapon);
  const w = buildWeapon(key, att);
  if (key === 'knife' || key === 'karambit') w.rotation.x = 0.3;
  u.gunMount.add(w);
  u.weapon = w; u.weaponKey = key; u.weaponSig = sig;
  const p = ARM_POSES[key] || ARM_POSES.rifle;
  u.arms.right.rotation.set(...p.r); u.arms.right.userData.elbow.rotation.set(...p.re);
  u.arms.left.rotation.set(...p.l); u.arms.left.userData.elbow.rotation.set(...p.le);
  u.gunMount.position.set(...p.gun);
}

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
  u.upper.position.y = 0.94 - drop + (moving ? Math.abs(Math.sin(u.walk)) * 0.03 : 0);
  u.upper.rotation.x = THREE.MathUtils.clamp(pitch, -1.2, 1.2) * 0.6;
  u.head.rotation.x = THREE.MathUtils.clamp(pitch, -1.2, 1.2) * 0.4;
  u.hitboxes[0].scale.y = crouch ? 0.75 : 1;
  u.hitboxes[0].position.y = crouch ? 0.6 : 0.8;
}

// ---------------------------------------------------------------- First-Person Sculpted Tactical Arms + Weapon
export function createViewModel(key, skinKey = 'viper', att = null) {
  const s = SKINS[skinKey] || SKINS.viper;
  const root = new THREE.Group();
  const gun = buildWeapon(key, att);
  root.add(gun);

  const uniTex = camoTexture(s.uniform, s.vest);
  const sleeve = mat(0xffffff, 0.86, 0.02, { map: uniTex });
  const cuff = mat(s.vest, 0.75, 0.08);
  const glove = mat(0x23262c, 0.72, 0.10);
  const knuckle = mat(0x16181c, 0.35, 0.55);
  const watchFace = mat(0x102820, 0.15, 0.6, { emissive: 0x10ff88, emissiveIntensity: 0.45 });

  function fpArm(hx, hy, hz, rx, ry, rz, isLeft = false) {
    const a = new THREE.Group();
    a.position.set(hx, hy, hz);
    a.rotation.set(rx, ry, rz);
    // Rounded gloved palm + armored knuckle guard + curled fingers + thumb
    a.add(bevelBox(0.052, 0.050, 0.076, 0.014, glove, 0, 0, 0.005));
    a.add(bevelBox(0.054, 0.016, 0.022, 0.005, knuckle, 0, 0.024, -0.022));
    for (let i = 0; i < 3; i++) {
      const f = capsule(0.0085, 0.026, glove, (i - 1) * 0.015, 0.014, -0.036);
      f.rotation.x = 0.75; a.add(f);
    }
    const thumb = capsule(0.0095, 0.024, glove, (isLeft ? 0.026 : -0.026), 0.022, -0.012);
    thumb.rotation.set(0.45, 0, isLeft ? -0.5 : 0.5);
    a.add(thumb);
    // Wrist strap + tactical watch on left wrist
    a.add(cylZ(0.031, 0.034, 0.042, glove, 0, -0.002, 0.058, 16));
    if (isLeft) {
      a.add(cylZ(0.035, 0.035, 0.020, BLACK_POLY(), 0, -0.002, 0.068, 16));
      a.add(bevelBox(0.024, 0.008, 0.026, 0.004, watchFace, 0, 0.034, 0.068));
    }
    // Rolled fabric cuff + smoothly tapered cylindrical tactical sleeve
    a.add(cylZ(0.039, 0.041, 0.045, cuff, 0, -0.003, 0.098, 28));
    a.add(cylZ(0.040, 0.050, 0.42, sleeve, 0, -0.006, 0.32, 28));
    return a;
  }

  if (key === 'rifle') {
    root.add(fpArm(0.004, -0.095, 0.095, 0.28, 0.08, 0, false));
    root.add(fpArm(-0.014, -0.030, -0.295, 0.14, -0.52, 0.32, true));
  } else if (key === 'm4a1') {
    root.add(fpArm(0.004, -0.092, 0.088, 0.28, 0.08, 0, false));
    root.add(fpArm(-0.012, -0.046, -0.305, 0.14, -0.52, 0.30, true));
  } else if (key === 'sniper') {
    root.add(fpArm(0.004, -0.095, 0.132, 0.32, 0.08, 0, false));
    root.add(fpArm(-0.014, -0.052, -0.325, 0.14, -0.50, 0.30, true));
  } else if (key === 'barrett') {
    root.add(fpArm(0.004, -0.112, 0.098, 0.30, 0.08, 0, false));
    root.add(fpArm(-0.016, -0.046, -0.330, 0.14, -0.50, 0.30, true));
  } else if (key === 'glock') {
    root.add(fpArm(0.004, -0.064, 0.068, 0.24, 0.12, 0, false));
    root.add(fpArm(-0.026, -0.072, 0.056, 0.22, -0.45, 0.38, true));
  } else if (key === 'deagle') {
    root.add(fpArm(0.004, -0.074, 0.078, 0.24, 0.12, 0, false));
    root.add(fpArm(-0.028, -0.082, 0.066, 0.22, -0.45, 0.38, true));
  } else if (key === 'knife') {
    root.add(fpArm(0.002, 0.002, 0.072, 0.10, 0.06, 0, false));
  } else if (key === 'karambit') {
    gun.rotation.set(0.18, 0.18, -0.25);
    root.add(fpArm(0.004, -0.002, 0.068, 0.14, 0.12, -0.15, false));
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  root.userData.gun = gun;
  root.userData.muzzle = gun.getObjectByName('muzzle');
  return root;
}
