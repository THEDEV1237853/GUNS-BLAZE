// "Dust Yard" map - procedural desert compound with buildings, a sniper tower, cover and vehicles
import * as THREE from '../vendor/three.module.min.js';

function noiseTexture(base, variance, size = 256, extra) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * variance;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  if (extra) extra(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeTextures() {
  const sand = noiseTexture('#c9a46a', 28, 256, (ctx, s) => {
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = `rgba(${120 + Math.random() * 60},${90 + Math.random() * 40},50,0.25)`;
      ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 3, 0, 7); ctx.fill();
    }
  });
  const wall = noiseTexture('#d8c49c', 18, 256, (ctx, s) => {
    ctx.strokeStyle = 'rgba(90,70,40,0.25)'; ctx.lineWidth = 2;
    for (let y = 0; y < s; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
      for (let x = (y / 32) % 2 ? 0 : 32; x < s; x += 64) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke(); }
    }
  });
  const concrete = noiseTexture('#8d8d88', 22, 256, (ctx, s) => {
    ctx.strokeStyle = 'rgba(40,40,40,0.25)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(Math.random() * s, Math.random() * s); ctx.lineTo(Math.random() * s, Math.random() * s); ctx.stroke(); }
  });
  const crate = noiseTexture('#9a6b3a', 20, 128, (ctx, s) => {
    ctx.strokeStyle = '#5a3a18'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, s - 10, s - 10);
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(s - 8, s - 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,35,10,0.4)'; ctx.lineWidth = 1;
    for (let y = 16; y < s; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke(); }
  });
  const metal = noiseTexture('#5e6b5a', 14, 128, (ctx, s) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < s; x += 16) ctx.fillRect(x, 0, 4, s);
  });
  return { sand, wall, concrete, crate, metal };
}

export function buildMap(scene, quality = 'high') {
  const tex = makeTextures();
  const colliders = []; // { box: Box3, mesh }
  const solids = [];   // meshes for bullet raycasts
  const group = new THREE.Group(); scene.add(group);

  const mats = {
    wall: new THREE.MeshStandardMaterial({ map: tex.wall, roughness: 0.95 }),
    concrete: new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.9 }),
    crate: new THREE.MeshStandardMaterial({ map: tex.crate, roughness: 0.85 }),
    metal: new THREE.MeshStandardMaterial({ map: tex.metal, roughness: 0.6, metalness: 0.4 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x8a6e4b, roughness: 0.9 }),
    sandbag: new THREE.MeshStandardMaterial({ color: 0xb59a6a, roughness: 1 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6e4a2a, roughness: 0.9 }),
    barrelR: new THREE.MeshStandardMaterial({ color: 0x9b2a1e, roughness: 0.5, metalness: 0.5 }),
    barrelB: new THREE.MeshStandardMaterial({ color: 0x2a4a7b, roughness: 0.5, metalness: 0.5 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b5235, roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f7a2c, roughness: 0.9, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.8 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }),
  };

  function texScale(mesh, w, h, d) {
    // scale UVs so textures tile at a consistent world size
    const uv = mesh.geometry.attributes.uv;
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      const [su, sv] = sizes[f];
      for (let i = 0; i < 4; i++) {
        const idx = f * 4 + i;
        uv.setXY(idx, uv.getX(idx) * su / 2, uv.getY(idx) * sv / 2);
      }
    }
    uv.needsUpdate = true;
  }

  // solid box: x,z = center, y = bottom
  function addBox(x, y, z, w, h, d, material, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, material);
    if (opts.tile !== false) texScale(m, w, h, d);
    m.position.set(x, y + h / 2, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    m.castShadow = opts.cast !== false; m.receiveShadow = true;
    group.add(m);
    if (opts.collide !== false) {
      const b = new THREE.Box3().setFromObject(m);
      colliders.push({ box: b, mesh: m });
    }
    solids.push(m);
    return m;
  }
  function deco(mesh) { mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh; }

  // ground
  const groundTex = tex.sand; groundTex.repeat.set(30, 30);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  group.add(ground); solids.push(ground);

  // paved road through the middle
  const roadTex = tex.concrete.clone(); roadTex.needsUpdate = true; roadTex.repeat.set(2, 24);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 96), new THREE.MeshStandardMaterial({ map: roadTex, color: 0x77746c, roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; group.add(road);

  const S = 48; // half size of playable area
  // perimeter walls
  addBox(0, 0, -S, S * 2 + 2, 6, 1, mats.wall);
  addBox(0, 0, S, S * 2 + 2, 6, 1, mats.wall);
  addBox(-S, 0, 0, 1, 6, S * 2, mats.wall);
  addBox(S, 0, 0, 1, 6, S * 2, mats.wall);
  // wall caps
  for (const [x, z, w, d] of [[0, -S, S * 2 + 2.4, 1.4], [0, S, S * 2 + 2.4, 1.4], [-S, 0, 1.4, S * 2], [S, 0, 1.4, S * 2]]) {
    addBox(x, 6, z, w, 0.3, d, mats.concrete, { collide: false });
  }

  // building: hollow with door gaps. doors: {n,s,e,w} -> door center offset
  function building(cx, cz, w, d, h, doors = {}, opts = {}) {
    const t = 0.4, doorW = 2.2, doorH = 2.6;
    const wallSide = (axis, fixed, from, to, doorAt) => {
      const segs = doorAt === undefined ? [[from, to]] : [[from, doorAt - doorW / 2], [doorAt + doorW / 2, to]];
      for (const [a, b] of segs) {
        const len = b - a; if (len <= 0.05) continue;
        const mid = (a + b) / 2;
        if (axis === 'x') addBox(mid, 0, fixed, len, h, t, mats.wall);
        else addBox(fixed, 0, mid, t, h, len, mats.wall);
      }
      if (doorAt !== undefined) { // lintel over door
        if (axis === 'x') addBox(doorAt, doorH, fixed, doorW, h - doorH, t, mats.wall);
        else addBox(fixed, doorH, doorAt, t, h - doorH, doorW, mats.wall);
      }
    };
    wallSide('x', cz - d / 2, cx - w / 2, cx + w / 2, doors.n !== undefined ? cx + doors.n : undefined);
    wallSide('x', cz + d / 2, cx - w / 2, cx + w / 2, doors.s !== undefined ? cx + doors.s : undefined);
    wallSide('z', cx - w / 2, cz - d / 2 + t / 2, cz + d / 2 - t / 2, doors.w !== undefined ? cz + doors.w : undefined);
    wallSide('z', cx + w / 2, cz - d / 2 + t / 2, cz + d / 2 - t / 2, doors.e !== undefined ? cz + doors.e : undefined);
    addBox(cx, h, cz, w + 0.6, 0.3, d + 0.6, mats.roof); // roof (walkable)
    // parapet
    if (opts.parapet) {
      const gap = opts.parapetGap;
      addBox(cx, h + 0.3, cz - d / 2 - 0.15, w + 0.6, 0.8, 0.3, mats.wall);
      addBox(cx, h + 0.3, cz + d / 2 + 0.15, w + 0.6, 0.8, 0.3, mats.wall);
      if (gap !== 'w') addBox(cx - w / 2 - 0.15, h + 0.3, cz, 0.3, 0.8, d, mats.wall);
      if (gap !== 'e') addBox(cx + w / 2 + 0.15, h + 0.3, cz, 0.3, 0.8, d, mats.wall);
    }
    // windows (dark decorative panels)
    if (opts.windows) {
      for (const sx of [-w / 4, w / 4]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), mats.glass);
        win.position.set(cx + sx, h * 0.6, cz - d / 2 - 0.21); win.rotation.y = Math.PI; group.add(win);
        const win2 = win.clone(); win2.position.z = cz + d / 2 + 0.21; win2.rotation.y = 0; group.add(win2);
      }
    }
  }

  // stairs: rising along a direction
  function stairs(x, z, dirX, dirZ, steps, width, stepH = 0.3, stepD = 0.45) {
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * stepH;
      const px = x + dirX * i * stepD, pz = z + dirZ * i * stepD;
      const w = dirX ? stepD : width, d = dirZ ? stepD : width;
      addBox(px, 0, pz, w, h, d, mats.concrete);
    }
  }

  function crate(x, z, size = 1.4, y = 0, rot = 0) { addBox(x, y, z, size, size, size, mats.crate, { tile: false, rotY: rot }); }
  function crateStack(x, z) { crate(x, z); crate(x + 1.45, z); crate(x + 0.7, z, 1.4, 1.4); }
  function barrel(x, z, red = true) {
    const m = deco(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 16), red ? mats.barrelR : mats.barrelB));
    m.position.set(x, 0.65, z); solids.push(m);
    for (const y of [0.3, 1.0]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.03, 6, 20), mats.metal); r.rotation.x = Math.PI / 2; r.position.set(x, y, z); group.add(r); }
    colliders.push({ box: new THREE.Box3(new THREE.Vector3(x - 0.45, 0, z - 0.45), new THREE.Vector3(x + 0.45, 1.3, z + 0.45)), mesh: m });
  }
  function sandbags(x, z, len, alongX = true) {
    const w = alongX ? len : 1, d = alongX ? 1 : len;
    addBox(x, 0, z, w, 1.1, d, mats.sandbag, { tile: false });
    const n = Math.floor(len / 0.6);
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), mats.sandbag);
      bag.scale.set(alongX ? 1 : 1.5, 0.55, alongX ? 1.5 : 1);
      const off = -len / 2 + 0.3 + i * 0.6 + (r % 2) * 0.3;
      if (off > len / 2 - 0.2) continue;
      bag.position.set(alongX ? x + off : x, 0.2 + r * 0.36, alongX ? z : z + off);
      bag.castShadow = true; group.add(bag);
    }
  }
  function car(x, z, color, rot = 0) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 4.4), paint); body.position.y = 0.75; g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 2.2), paint); cab.position.set(0, 1.5, 0.3); g.add(cab);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 2.25), mats.glass); ws.position.set(0, 1.52, 0.3); g.add(ws);
    for (const [wx, wz] of [[-1, -1.4], [1, -1.4], [-1, 1.4], [1, 1.4]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), mats.tire);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(wx, 0.38, wz); g.add(wheel);
    }
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffcc, emissive: 0xffffaa, emissiveIntensity: 0.4 }));
    light.position.set(-0.6, 0.85, -2.21); g.add(light); const l2 = light.clone(); l2.position.x = 0.6; g.add(l2);
    g.position.set(x, 0, z); g.rotation.y = rot;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; solids.push(o); } });
    group.add(g);
    g.updateMatrixWorld(true);
    const b1 = new THREE.Box3().setFromObject(body); const b2 = new THREE.Box3().setFromObject(cab);
    b1.min.y = 0; colliders.push({ box: b1, mesh: body }, { box: b2, mesh: cab });
  }
  function palm(x, z) {
    const h = 6 + Math.random() * 2;
    const trunk = deco(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h, 8), mats.trunk));
    trunk.position.set(x, h / 2, z); trunk.rotation.z = (Math.random() - 0.5) * 0.15; solids.push(trunk);
    colliders.push({ box: new THREE.Box3(new THREE.Vector3(x - 0.25, 0, z - 0.25), new THREE.Vector3(x + 0.25, h, z + 0.25)), mesh: trunk });
    for (let i = 0; i < 7; i++) {
      const leaf = deco(new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.2, 1, 4), mats.leaf));
      const pos = leaf.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) pos.setZ(v, -Math.pow((pos.getY(v) + 1.6) / 3.2, 2) * 1.2);
      leaf.geometry.computeVertexNormals();
      leaf.geometry.translate(0, 1.6, 0);
      leaf.position.set(x, h, z);
      leaf.rotation.set(-1.0, (i / 7) * Math.PI * 2, 0, 'YXZ');
    }
  }

  // ---- Layout ----
  // North compound (two-storey style building with roof access)
  building(-24, -30, 14, 10, 4.2, { s: 2, w: 0 }, { parapet: true, parapetGap: 'e', windows: true });
  stairs(-15.9, -27.5, 0, -1, 14, 1.6); // outside stairs up to roof (14*0.3=4.2)
  building(22, -32, 12, 9, 3.6, { s: -2, w: 1 }, { windows: true });
  building(30, -14, 8, 8, 3.2, { w: 0, n: 0 }, {});
  // South compound
  building(24, 30, 14, 10, 4.2, { n: -2, e: 0 }, { parapet: true, parapetGap: 'w', windows: true });
  stairs(15.9, 27.5, 0, 1, 14, 1.6);
  building(-22, 32, 12, 9, 3.6, { n: 2, e: -1 }, { windows: true });
  building(-30, 14, 8, 8, 3.2, { e: 0, s: 0 }, {});

  // Central sniper tower
  const tx = 0, tz = 0, th = 5.4;
  for (const [ox, oz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) addBox(tx + ox, 0, tz + oz, 0.4, th, 0.4, mats.wood);
  addBox(tx, th, tz, 4.4, 0.25, 4.4, mats.wood);
  for (const [ox, oz, w, d] of [[0, -2.1, 4.4, 0.15], [0, 2.1, 4.4, 0.15], [-2.1, 1.3, 0.15, 1.6]]) addBox(tx + ox, th + 0.25, tz + oz, w, 1.0, d, mats.wood);
  addBox(tx, th + 2.6, tz, 4.8, 0.2, 4.8, mats.metal, { collide: true }); // tower roof
  for (const [ox, oz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) addBox(tx + ox, th + 0.25, tz + oz, 0.15, 2.35, 0.15, mats.wood);
  // ladder-like stairs on the west side (rising toward the platform)
  for (let i = 0; i < 18; i++) addBox(tx - 9.8 + i * 0.45, 0, tz - 0.9, 0.45, (i + 1) * 0.3, 1.4, mats.concrete);
  // sandbag nest around tower base
  sandbags(-5, 5, 4); sandbags(5, -5, 4); sandbags(5, 5, 4, false);

  // Containers (east/west lanes)
  function container(x, z, alongX, color) {
    const m = new THREE.MeshStandardMaterial({ map: tex.metal, color, roughness: 0.6, metalness: 0.4 });
    addBox(x, 0, z, alongX ? 6 : 2.5, 2.6, alongX ? 2.5 : 6, m, { tile: false });
  }
  container(-36, -4, false, 0xb23b2b); container(-36, 4, false, 0x2b6cb2); container(-33, 0, true, 0xd69a2a);
  container(36, 4, false, 0x2b8a4a); container(36, -4, false, 0xb23b2b); container(33, 0, true, 0x2b6cb2);
  addBox(-36, 2.6, -4, 2.5, 2.6, 6, new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x777777, metalness: 0.4 }), { tile: false });

  // crates & cover
  crateStack(-10, -14); crateStack(8, 14); crateStack(14, -6); crateStack(-16, 6);
  crate(-6, -22); crate(6, 22); crate(-40, -40); crate(40, 40); crate(-41.5, -40, 1.4, 0, 0.4); crate(41.5, 40, 1.4, 0, 0.4);
  crate(20, -20, 1.2, 0, 0.6); crate(-20, 20, 1.2, 0, 0.6); crate(-28, -6); crate(28, 6);
  barrel(-12, 0); barrel(-12.9, 0.6, false); barrel(12, 0); barrel(12.9, -0.6, false);
  barrel(-30, -22); barrel(30, 22, false); barrel(-8, 36); barrel(8, -36, false); barrel(40, -24); barrel(-40, 24, false);
  sandbags(0, -16, 5); sandbags(0, 16, 5); sandbags(-20, -10, 4, false); sandbags(20, 10, 4, false);
  // low walls
  addBox(-8, 0, -40, 10, 1.4, 0.5, mats.wall); addBox(8, 0, 40, 10, 1.4, 0.5, mats.wall);
  addBox(-42, 0, 0, 0.5, 1.4, 6, mats.wall); addBox(42, 0, 0, 0.5, 1.4, 6, mats.wall);
  // vehicles
  car(4, -26, 0x9a2222, 0.2); car(-4, 26, 0x2a4a9a, 3.0); car(-26, -16, 0xd2c8a0, 1.4); car(26, 16, 0x333333, -1.7);
  // palms
  for (const [x, z] of [[-44, -44], [44, -44], [-44, 44], [44, 44], [-12, -42], [12, 42], [-42, -18], [42, 18], [-8, 8], [9, -10]]) palm(x, z);

  // spawn points (spread around the map)
  const spawns = [
    [-40, -34], [-8, -32], [10, -42], [40, -38], [42, -8], [20, -8], [-20, 8], [-42, 8],
    [-40, 38], [-10, 42], [10, 34], [40, 36], [0, -8], [-28, 0], [28, 0], [0, 10],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z));

  // waypoints for bots: spawns + key spots
  const waypoints = spawns.concat([[0, -20], [0, 20], [-20, -20], [20, 20], [-30, 30], [30, -30], [-24, -30], [24, 30]].map(([x, z]) => new THREE.Vector3(x, 0, z)));

  group.updateMatrixWorld(true);
  return { group, colliders, solids, spawns, waypoints, bounds: S };
}

// sky dome + lighting
export function buildEnvironment(scene, renderer, quality) {
  const skyGeo = new THREE.SphereGeometry(400, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(0x3b7bd4) }, bottom: { value: new THREE.Color(0xf2d9b0) }, sunDir: { value: new THREE.Vector3(0.5, 0.6, 0.3).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; varying vec3 vP;
      void main(){ float h = max(vP.y,0.0001); vec3 c = mix(bottom, top, pow(h,0.6));
      float s = max(dot(vP, sunDir),0.0001); c += vec3(1.0,0.9,0.7)*pow(s,400.0)*2.0 + vec3(1.0,0.8,0.5)*pow(s,8.0)*0.25;
      gl_FragColor = vec4(c,1.0);}`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat); sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(0xe8d4b0, 70, 240);

  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0xb08a5a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.position.set(50, 60, 30);
  const maxTex = renderer?.capabilities?.maxTextureSize || 2048;
  if (quality !== 'low' && maxTex >= 1024) {
    sun.castShadow = true;
    const size = Math.min(maxTex, quality === 'high' ? 2048 : 1024);
    sun.shadow.mapSize.set(size, size);
    const c = sun.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.near = 1; c.far = 200;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  }
  scene.add(sun);
  return { sky, sun };
}
