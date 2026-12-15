// Main menu, 3D showcase, settings, lobby browser/room, and match lifecycle
import * as THREE from '../vendor/three.module.min.js';
import { createCharacter, setCharacterWeapon, SKINS, buildWeapon, makeEnvMap } from './models.js?v=10';
import {
  WEAPONS, WEAPON_ORDER, WEAPON_CATEGORIES, DEFAULT_LOADOUT, ATTACHMENTS,
  getAttachmentSlotsFor, getAllowedOptions, defaultAttachmentsFor,
  sanitizeLoadout, sanitizeAttachments, getConfiguredWeapon, getAttachmentBadges,
} from './weapons.js?v=10';
import { NetClient, LocalServer, PeerHostNet, PeerGuestNet } from './net.js?v=10';
import { Game, escapeHtml } from './game.js?v=10';
import * as SFX from './audio.js?v=10';

window.__GB_BOOTED = true;
const $ = (id) => document.getElementById(id);

const DEFAULTS = {
  name: 'Operator' + ((Math.random() * 900 + 100) | 0),
  skin: 'viper',
  sensitivity: 1.0,
  scopeSens: 0.45,
  invertY: false,
  toggleAim: false,
  touchpadMode: false,
  fov: 75,
  volume: 0.7,
  quality: 'medium',
  crosshairColor: '#00ff88',
  showFps: false,
  nameTags: true,
  serverUrl: '',
  loadout: [...DEFAULT_LOADOUT],
  attachments: sanitizeAttachments({}),
};

function loadSettings() {
  try {
    const raw = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('gunsblaze_settings') || '{}') };
    raw.loadout = sanitizeLoadout(raw.loadout);
    raw.attachments = sanitizeAttachments(raw.attachments);
    return raw;
  } catch {
    return { ...DEFAULTS, loadout: [...DEFAULT_LOADOUT], attachments: sanitizeAttachments({}) };
  }
}
function saveSettings(s) {
  try { localStorage.setItem('gunsblaze_settings', JSON.stringify(s)); } catch {}
}

let settings = loadSettings();
let currentScreen = 'main';
let activeLoadoutSlot = 0;
let activeWeaponPreview = settings.loadout[0] || 'rifle';
let net = null;        // NetClient | PeerHostNet | PeerGuestNet
let netKind = 'ws';    // 'ws' | 'p2p-host' | 'p2p-guest'
let netUnsubs = [];
let currentLobby = null;
let game = null;
let lastPracticeOpts = null;

// ------------------------------------------------------------------ Toast & Modal
let toastTimer = null;
function toast(msg, ok = false) {
  const el = $('toast');
  el.textContent = msg;
  el.className = ok ? 'ok' : '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function promptPassword(text) {
  return new Promise((resolve) => {
    $('modal-text').textContent = text;
    $('modal-input').value = '';
    $('modal').classList.remove('hidden');
    $('modal-input').focus();
    const finish = (val) => {
      $('modal').classList.add('hidden');
      $('modal-ok').onclick = null;
      $('modal-cancel').onclick = null;
      $('modal-input').onkeydown = null;
      resolve(val);
    };
    $('modal-ok').onclick = () => finish($('modal-input').value);
    $('modal-cancel').onclick = () => finish(null);
    $('modal-input').onkeydown = (e) => {
      if (e.key === 'Enter') finish($('modal-input').value);
      if (e.key === 'Escape') finish(null);
    };
  });
}

// ------------------------------------------------------------------ 3D Menu Showcase
class MenuShowcase {
  constructor() {
    this.renderer = null;
    this.onPointerDown = (e) => { this.dragging = true; this.lastX = e.clientX; };
    this.initRenderer();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x141316);
    this.scene.fog = new THREE.FogExp2(0x141316, 0.075);

    this.camera = new THREE.PerspectiveCamera(40, (window.innerWidth || 1280) / (window.innerHeight || 720), 0.05, 100);
    this.camera.position.set(0.75, 1.45, 3.6);
    this.camTarget = new THREE.Vector3(-0.35, 1.05, 0);
    this.camWantPos = this.camera.position.clone();
    this.camWantTarget = this.camTarget.clone();

    // Lighting
    this.scene.add(new THREE.HemisphereLight(0x88aadd, 0x3a2b1c, 0.7));
    const key = new THREE.SpotLight(0xffe1b8, 28, 18, Math.PI / 4, 0.5, 1.4);
    key.position.set(3.2, 4.8, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xff7a1a, 2.2);
    rim.position.set(-3.5, 2.8, -2.5);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0x6ea0e8, 1.15);
    fill.position.set(-2.5, 1.4, 2.5);
    this.scene.add(fill);

    const front = new THREE.DirectionalLight(0xfff4e6, 0.95);
    front.position.set(0.5, 1.2, 4.2);
    this.scene.add(front);

    // Tactical floor & pedestal
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x1e1c1a, roughness: 0.92, metalness: 0.08 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.1, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.65, metalness: 0.45 }),
    );
    ped.position.set(0.65, 0.07, 0);
    ped.receiveShadow = true;
    this.scene.add(ped);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.015, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff6a00, emissiveIntensity: 1.6, roughness: 0.3 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.65, 0.145, 0);
    this.scene.add(ring);

    // Background tactical crates & barrel for depth
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x4b3824, roughness: 0.9 });
    const bg1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), crateMat);
    bg1.position.set(2.9, 0.55, -2.4); bg1.rotation.y = 0.35; bg1.castShadow = true; bg1.receiveShadow = true;
    this.scene.add(bg1);
    const bg2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), crateMat);
    bg2.position.set(2.2, 0.425, -3.1); bg2.rotation.y = -0.2; bg2.castShadow = true; bg2.receiveShadow = true;
    this.scene.add(bg2);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.95, 16),
      new THREE.MeshStandardMaterial({ color: 0x6e2018, roughness: 0.5, metalness: 0.5 }),
    );
    barrel.position.set(-1.8, 0.475, -2.9); barrel.castShadow = true; barrel.receiveShadow = true;
    this.scene.add(barrel);

    // Floating dust embers
    const pts = [];
    for (let i = 0; i < 80; i++) pts.push((Math.random() - 0.5) * 10, Math.random() * 4, (Math.random() - 0.5) * 8);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.embers = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffa04a, size: 0.035, transparent: true, opacity: 0.65 }));
    this.scene.add(this.embers);

    this.charStage = new THREE.Group();
    this.charStage.position.set(0.65, 0.14, 0);
    this.scene.add(this.charStage);

    this.gunStage = new THREE.Group();
    this.gunStage.position.set(0.65, 1.22, 0);
    this.gunStage.visible = false;
    this.scene.add(this.gunStage);

    this.mode = 'character';
    this.rotY = -0.45;
    this.dragging = false;
    this.lastX = 0;
    this.t = 0;
    this.active = true;

    window.addEventListener('pointerup', () => (this.dragging = false));
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.active) return;
      this.rotY += (e.clientX - this.lastX) * 0.01;
      this.lastX = e.clientX;
    });
    window.addEventListener('resize', () => {
      if (!this.renderer) return;
      const rw = window.innerWidth || 1280, rh = window.innerHeight || 720;
      this.camera.aspect = rw / rh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(rw, rh);
    });

    this.setOperator(settings.skin, activeWeaponPreview);
    this.setWeapon(activeWeaponPreview);
    this.applyEnv();
    this.loop();
  }

  applyEnv() {
    if (!this.renderer || !this.scene) return;
    if (this.scene.environment) { try { this.scene.environment.dispose(); } catch {} }
    this.scene.environment = makeEnvMap(this.renderer, 'studio');
  }

  initRenderer() {
    if (this.renderer) return;
    const oldCanvas = $('menu-canvas');
    const freshCanvas = document.createElement('canvas');
    freshCanvas.id = 'menu-canvas';
    oldCanvas.replaceWith(freshCanvas);
    this.canvas = freshCanvas;
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      this.rotY += d * 0.004;
    }, { passive: false });
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    } catch {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false });
    }
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    if (this.scene) this.applyEnv();
  }

  setOperator(skinKey, weaponKey) {
    while (this.charStage.children.length) this.charStage.remove(this.charStage.children[0]);
    this.char = createCharacter(skinKey);
    const wk = weaponKey || settings.loadout[0] || 'rifle';
    setCharacterWeapon(this.char, wk, settings.attachments[wk]);
    this.charStage.add(this.char);
  }

  setWeapon(weaponKey, att = null) {
    while (this.gunStage.children.length) this.gunStage.remove(this.gunStage.children[0]);
    const useAtt = att || settings.attachments[weaponKey] || null;
    const g = buildWeapon(weaponKey, useAtt);
    // Exclude long laser beam from Box3 framing so equipping Laser never shrinks the 3D showcase gun
    const laser = g.userData.laserBeam;
    if (laser) { laser.visible = false; g.remove(laser); }
    const box = new THREE.Box3().setFromObject(g);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = (
      weaponKey === 'glock' || weaponKey === 'deagle' ? 0.92
      : weaponKey === 'knife' || weaponKey === 'karambit' ? 1.05
      : weaponKey === 'barrett' ? 1.52
      : 1.45
    ) / maxDim;
    if (laser) {
      // Short sleek laser beam on the Armory turntable
      laser.scale.set(1, 0.28, 1);
      laser.position.z += 1.65 * 0.36;
      laser.visible = true;
      g.add(laser);
    }
    g.position.sub(center);
    const wrap = new THREE.Group();
    wrap.add(g);
    wrap.scale.setScalar(scale);
    wrap.rotation.y = Math.PI / 2;
    this.gunStage.add(wrap);
    this.gunModel = wrap;
    if (this.char) setCharacterWeapon(this.char, weaponKey, useAtt);
  }

  setView(mode) {
    this.mode = mode;
    this.charStage.visible = mode !== 'weapon';
    this.gunStage.visible = mode === 'weapon';
    if (mode === 'weapon') {
      this.camWantPos.set(0.25, 1.32, 2.25);
      this.camWantTarget.set(0.22, 1.2, 0);
    } else if (mode === 'operator') {
      this.camWantPos.set(0.4, 1.38, 2.95);
      this.camWantTarget.set(0.22, 1.05, 0);
    } else if (mode === 'wide') {
      this.camWantPos.set(1.6, 2.0, 5.2);
      this.camWantTarget.set(0.3, 1.0, 0);
    } else {
      this.camWantPos.set(0.55, 1.42, 3.35);
      this.camWantTarget.set(-0.05, 1.05, 0);
    }
  }

  pause() {
    this.active = false;
    cancelAnimationFrame(this.raf);
    if (this.scene?.environment) { try { this.scene.environment.dispose(); } catch {} this.scene.environment = null; }
    if (this.renderer) {
      this.renderer.dispose();
      try { this.renderer.forceContextLoss?.(); } catch {}
      this.renderer = null;
    }
  }
  resume() {
    if (this.active) return;
    try { this.initRenderer(); } catch (err) { console.error('MenuShowcase resume failed:', err); return; }
    this.active = true;
    this.loop();
  }

  loop() {
    if (!this.active || !this.renderer) return;
    this.raf = requestAnimationFrame(() => this.loop());
    this.t += 0.016;
    if (!this.dragging) this.rotY += this.mode === 'weapon' ? 0.008 : 0.0035;
    this.charStage.rotation.y = this.rotY;
    this.gunStage.rotation.y = this.rotY;
    if (this.gunModel) this.gunModel.position.y = Math.sin(this.t * 2) * 0.03;
    if (this.char) this.char.userData.upper.position.y = 0.95 + Math.sin(this.t * 1.8) * 0.008;
    this.embers.rotation.y += 0.0008;
    this.camera.position.lerp(this.camWantPos, 0.07);
    this.camTarget.lerp(this.camWantTarget, 0.07);
    this.camera.lookAt(this.camTarget);
    this.renderer.render(this.scene, this.camera);
  }
}

let showcase;
try {
  showcase = new MenuShowcase();
} catch (err) {
  console.error('3D MenuShowcase failed:', err);
  showcase = { setOperator() {}, setWeapon() {}, setView() {}, pause() {}, resume() {} };
}

// ------------------------------------------------------------------ Screen Navigation
function showScreen(name) {
  currentScreen = name;
  document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
  const el = $('screen-' + name);
  if (el) el.classList.remove('hidden');
  if (name === 'armory') showcase.setView('weapon');
  else if (name === 'operators') showcase.setView('operator');
  else if (name === 'browser' || name === 'lobby') showcase.setView('wide');
  else showcase.setView('main');
}

document.querySelectorAll('[data-go]').forEach((btn) => {
  btn.addEventListener('click', () => {
    SFX.initAudio(); SFX.playUI();
    const to = btn.dataset.go;
    if (to === 'back-settings') { showScreen('main'); return; }
    if (to === 'browser') openBrowser();
    else showScreen(to);
  });
});

// Callsign input
const nameInput = $('player-name');
nameInput.value = settings.name;
nameInput.addEventListener('change', () => {
  settings.name = nameInput.value.trim().slice(0, 16) || DEFAULTS.name;
  nameInput.value = settings.name;
  saveSettings(settings);
  if (net && netKind === 'ws' && net.connected) net.send({ t: 'hello', name: settings.name, skin: settings.skin });
});

// ------------------------------------------------------------------ Operators Screen
function renderOperators() {
  const list = $('skin-list');
  list.innerHTML = '';
  for (const [key, s] of Object.entries(SKINS)) {
    const hex = '#' + s.uniform.toString(16).padStart(6, '0');
    const vestHex = '#' + s.vest.toString(16).padStart(6, '0');
    const card = document.createElement('div');
    card.className = 'card' + (settings.skin === key ? ' selected' : '');
    card.innerHTML = `<div class="swatch" style="background:linear-gradient(135deg,${hex} 55%,${vestHex} 55%)"></div><div><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.desc)}</small></div>`;
    card.onclick = () => {
      SFX.initAudio(); SFX.playUI();
      settings.skin = key;
      saveSettings(settings);
      showcase.setOperator(key, activeWeaponPreview);
      renderOperators();
      if (net && netKind === 'ws' && net.connected) net.send({ t: 'hello', name: settings.name, skin: settings.skin });
    };
    list.appendChild(card);
  }
}
renderOperators();

// ------------------------------------------------------------------ 3-Slot Loadout & Gunsmith Screen
let armoryMode = 'weapons'; // 'weapons' | 'customize'
let activeArmoryCat = 'All';
let activeAttSlot = 'optic';

function updateMainLoadoutNote() {
  const el = $('main-loadout-note');
  if (!el) return;
  const names = settings.loadout.map((k, i) => `${i + 1} ${WEAPONS[k]?.short || k}`);
  el.innerHTML = `3 Slots: <b>${escapeHtml(names.join(' · '))}</b>`;
}

function equipWeaponToSlot(slotIdx, weaponKey) {
  const prevIdx = settings.loadout.indexOf(weaponKey);
  if (prevIdx !== -1 && prevIdx !== slotIdx) {
    // Swap cleanly so all 3 slots remain distinct weapons
    settings.loadout[prevIdx] = settings.loadout[slotIdx];
  }
  settings.loadout[slotIdx] = weaponKey;
  activeWeaponPreview = weaponKey;
  saveSettings(settings);
  showcase.setWeapon(weaponKey, settings.attachments[weaponKey]);
  updateMainLoadoutNote();
}

document.querySelectorAll('[data-amode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    SFX.initAudio(); SFX.playUI();
    armoryMode = btn.dataset.amode;
    renderArmory();
  });
});

if ($('att-reset')) {
  $('att-reset').onclick = () => {
    SFX.initAudio(); SFX.playUI();
    settings.attachments[activeWeaponPreview] = defaultAttachmentsFor(activeWeaponPreview);
    saveSettings(settings);
    showcase.setWeapon(activeWeaponPreview, settings.attachments[activeWeaponPreview]);
    renderArmory();
    toast(`${WEAPONS[activeWeaponPreview].name} reset to stock`, true);
  };
}

function renderArmory() {
  activeWeaponPreview = settings.loadout[activeLoadoutSlot] || settings.loadout[0] || 'rifle';

  // 1. Top 3 Gun Slots bar
  const lbar = $('loadout-bar');
  if (lbar) {
    lbar.innerHTML = '';
    settings.loadout.forEach((k, idx) => {
      const w = WEAPONS[k];
      const badges = getAttachmentBadges(k, settings.attachments);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lslot' + (activeLoadoutSlot === idx ? ' active' : '');
      btn.dataset.slot = String(idx + 1);
      btn.innerHTML = `<small>SLOT ${idx + 1}</small><b>${escapeHtml(w.name)}</b><span>${badges.length ? `${badges.length} mod${badges.length > 1 ? 's' : ''}` : 'Stock'}</span>`;
      btn.onclick = () => {
        SFX.initAudio(); SFX.playSwitch();
        activeLoadoutSlot = idx;
        activeWeaponPreview = settings.loadout[idx];
        showcase.setWeapon(activeWeaponPreview, settings.attachments[activeWeaponPreview]);
        renderArmory();
      };
      lbar.appendChild(btn);
    });
  }

  // 2. Mode tabs (Choose Gun vs Gun Attachments)
  document.querySelectorAll('[data-amode]').forEach((b) => b.classList.toggle('active', b.dataset.amode === armoryMode));
  $('armory-weapons-view')?.classList.toggle('hidden', armoryMode !== 'weapons');
  $('armory-custom-view')?.classList.toggle('hidden', armoryMode !== 'customize');

  // 3A. Choose Gun view (assign any of the 8 guns to the active slot 1/2/3)
  if (armoryMode === 'weapons') {
    const tabs = $('armory-tabs');
    if (tabs) {
      tabs.innerHTML = '';
      for (const cat of ['All', ...WEAPON_CATEGORIES]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atab' + (activeArmoryCat === cat ? ' active' : '');
        btn.textContent = cat;
        btn.onclick = () => {
          SFX.initAudio(); SFX.playUI();
          activeArmoryCat = cat;
          renderArmory();
        };
        tabs.appendChild(btn);
      }
    }
    const list = $('weapon-list');
    list.innerHTML = '';
    for (const key of WEAPON_ORDER) {
      const w = getConfiguredWeapon(key, settings.attachments);
      if (activeArmoryCat !== 'All' && w.category !== activeArmoryCat) continue;
      const inSlot = settings.loadout.indexOf(key);
      const card = document.createElement('div');
      card.className = 'card' + (activeWeaponPreview === key ? ' selected' : '');
      card.dataset.w = key;
      const magText = w.melee ? 'Melee' : `${w.mag} / ${w.reserve}`;
      const badge = inSlot !== -1
        ? `<span class="slot-badge">SLOT ${inSlot + 1}</span>`
        : `<span class="muted">PUT IN SLOT ${activeLoadoutSlot + 1}</span>`;
      card.innerHTML = `<div style="flex:1"><b>${escapeHtml(w.name)}</b><small>${escapeHtml(w.type)} · ${magText}</small></div>${badge}`;
      card.onclick = () => {
        SFX.initAudio(); SFX.playSwitch();
        equipWeaponToSlot(activeLoadoutSlot, key);
        renderArmory();
      };
      list.appendChild(card);
    }
  } else {
    // 3B. Gun Attachments ("Stuff for Guns") view
    const slots = getAttachmentSlotsFor(activeWeaponPreview);
    if (!slots.includes(activeAttSlot)) activeAttSlot = slots[0] || 'skin';
    const stabs = $('att-slot-tabs');
    if (stabs) {
      stabs.innerHTML = '';
      for (const s of slots) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atab' + (activeAttSlot === s ? ' active' : '');
        btn.dataset.attslot = s;
        btn.textContent = ATTACHMENTS[s]?.label || s;
        btn.onclick = () => {
          SFX.initAudio(); SFX.playUI();
          activeAttSlot = s;
          renderArmory();
        };
        stabs.appendChild(btn);
      }
    }
    const alist = $('att-list');
    if (alist) {
      alist.innerHTML = '';
      const curAtt = settings.attachments[activeWeaponPreview] || defaultAttachmentsFor(activeWeaponPreview);
      const opts = getAllowedOptions(activeWeaponPreview, activeAttSlot);
      for (const optKey of opts) {
        const item = ATTACHMENTS[activeAttSlot]?.items?.[optKey];
        if (!item) continue;
        const selected = curAtt[activeAttSlot] === optKey;
        const card = document.createElement('div');
        card.className = 'card' + (selected ? ' selected' : '');
        card.dataset.att = optKey;
        const sw = item.swatch ? `<div class="swatch sm" style="background:${item.swatch}"></div>` : '';
        card.innerHTML = `${sw}<div style="flex:1"><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.desc || '')}</small></div>${selected ? '<span class="slot-badge">ON</span>' : ''}`;
        card.onclick = () => {
          SFX.initAudio(); SFX.playUI();
          if (!settings.attachments[activeWeaponPreview]) {
            settings.attachments[activeWeaponPreview] = defaultAttachmentsFor(activeWeaponPreview);
          }
          settings.attachments[activeWeaponPreview][activeAttSlot] = optKey;
          saveSettings(settings);
          showcase.setWeapon(activeWeaponPreview, settings.attachments[activeWeaponPreview]);
          renderArmory();
        };
        alist.appendChild(card);
      }
    }
  }

  // 4. Live Configured Stats Panel with green/red attachment deltas
  const cfg = getConfiguredWeapon(activeWeaponPreview, settings.attachments);
  const magInfo = cfg.melee ? cfg.type : `${cfg.type} · ${cfg.mag}/${cfg.reserve} · ${cfg.reload}s`;
  $('weapon-stats').innerHTML = `
    <div class="panel-head"><span>SLOT ${activeLoadoutSlot + 1} · ${escapeHtml(cfg.name)}</span><span class="muted">${escapeHtml(magInfo)}</span></div>
    ${Object.entries(cfg.stats).map(([k, v]) => {
      const d = cfg.statDeltas[k] || 0;
      const dHtml = d > 0 ? `<em class="pos">+${d}</em>` : d < 0 ? `<em class="neg">${d}</em>` : '';
      return `<div class="stat"><span>${k}</span><div class="bar"><i style="width:${v}%"></i></div><span class="sval">${v}${dHtml}</span></div>`;
    }).join('')}
  `;
  updateMainLoadoutNote();
}
renderArmory();

// ------------------------------------------------------------------ Settings Form (shared by Menu + In-Game)
function buildSettingsForm(container) {
  container.innerHTML = `
    <h4>CONTROLS & AIM</h4>
    <label>Touchpad mode <input type="checkbox" data-k="touchpadMode" /></label>
    <label>Sensitivity <input type="range" data-k="sensitivity" min="0.2" max="3" step="0.05" /><span></span></label>
    <label>Scope sens <input type="range" data-k="scopeSens" min="0.1" max="1.2" step="0.05" /><span></span></label>
    <label>Invert Y <input type="checkbox" data-k="invertY" /></label>
    <label>Toggle ADS <input type="checkbox" data-k="toggleAim" /></label>
    <h4>VIDEO & HUD</h4>
    <label>Field of View <input type="range" data-k="fov" min="60" max="110" step="1" /><span></span></label>
    <label>Graphics
      <select data-k="quality"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
    </label>
    <label>Crosshair <input type="color" data-k="crosshairColor" /></label>
    <label>Show FPS <input type="checkbox" data-k="showFps" /></label>
    <label>Name tags <input type="checkbox" data-k="nameTags" /></label>
    <h4>AUDIO</h4>
    <label>Volume <input type="range" data-k="volume" min="0" max="1" step="0.05" /><span></span></label>
  `;
  const sync = () => {
    container.querySelectorAll('[data-k]').forEach((el) => {
      const k = el.dataset.k;
      if (el.type === 'checkbox') el.checked = !!settings[k];
      else el.value = settings[k];
      const sp = el.nextElementSibling;
      if (sp && sp.tagName === 'SPAN') {
        sp.textContent = k === 'volume' ? Math.round(settings[k] * 100) + '%' : k === 'fov' ? settings[k] + '°' : Number(settings[k]).toFixed(2);
      }
    });
  };
  container.querySelectorAll('[data-k]').forEach((el) => {
    el.addEventListener('input', () => {
      const k = el.dataset.k;
      if (el.type === 'checkbox') settings[k] = el.checked;
      else if (el.type === 'range') settings[k] = parseFloat(el.value);
      else settings[k] = el.value;
      saveSettings(settings);
      applyGlobalSettings();
      syncAllSettings();
    });
  });
  container._sync = sync;
  sync();
}

function applyGlobalSettings() {
  SFX.setVolume(settings.volume);
  document.documentElement.style.setProperty('--xhair', settings.crosshairColor);
  if (game) game.applySettings(settings);
}
function syncAllSettings() {
  $('settings-form')._sync?.();
  $('ingame-settings-form')._sync?.();
}

buildSettingsForm($('settings-form'));
buildSettingsForm($('ingame-settings-form'));
applyGlobalSettings();

$('settings-reset').onclick = () => {
  const keepName = settings.name, keepSkin = settings.skin, keepLoadout = settings.loadout, keepAtts = settings.attachments;
  settings = { ...DEFAULTS, name: keepName, skin: keepSkin, loadout: keepLoadout, attachments: keepAtts };
  saveSettings(settings);
  applyGlobalSettings();
  syncAllSettings();
  toast('Settings reset to defaults', true);
};

// ------------------------------------------------------------------ Practice vs Bots
$('pr-bots').oninput = () => ($('pr-bots-v').textContent = $('pr-bots').value);
$('practice-start').onclick = () => {
  SFX.initAudio(); SFX.playUI();
  settings.name = nameInput.value.trim().slice(0, 16) || settings.name;
  saveSettings(settings);
  lastPracticeOpts = {
    name: settings.name,
    skin: settings.skin,
    bots: parseInt($('pr-bots').value, 10) || 5,
    difficulty: $('pr-diff').value,
    scoreLimit: parseInt($('pr-score').value, 10) || 20,
    timeLimit: parseInt($('pr-time').value, 10) || 10,
  };
  startPractice(lastPracticeOpts);
};

function startPractice(opts) {
  const local = new LocalServer(opts);
  launchMatch({ net: local, myId: 1, lobby: local.lobbyInfo(), mode: 'practice' });
}

// ------------------------------------------------------------------ Online Lobbies (WebSocket + P2P fallback)
function setConnStatus(text, online) {
  const el = $('conn-status');
  el.textContent = text;
  el.classList.toggle('on', !!online);
}

function detachNet() {
  for (const u of netUnsubs) u();
  netUnsubs = [];
  if (net) { net.close(); net = null; }
}

function wireNetEvents(client, kind) {
  for (const u of netUnsubs) u();
  netUnsubs = [];
  net = client;
  netKind = kind;
  const on = (t, fn) => netUnsubs.push(client.on(t, fn));
  on('lobbyList', (m) => renderLobbyList(m.lobbies));
  on('lobbyJoined', (m) => {
    currentLobby = m.lobby;
    $('lobby-chat').innerHTML = '';
    renderLobbyRoom(m.lobby);
    showScreen('lobby');
  });
  on('lobbyUpdate', (m) => {
    currentLobby = m.lobby;
    if (!game) renderLobbyRoom(m.lobby);
  });
  on('chat', (m) => {
    if (!game) addLobbyChat(m.name, m.text);
  });
  on('gameStart', (m) => {
    currentLobby = m.lobby;
    launchMatch({ net: client, myId: client.id, lobby: m.lobby, mode: 'online' });
  });
  on('error', (m) => toast(m.msg || 'Server error'));
  on('disconnected', () => {
    setConnStatus('OFFLINE', false);
    if (!game && (currentScreen === 'lobby' || currentScreen === 'browser')) {
      toast('Disconnected from server');
      if (currentScreen === 'lobby') showScreen('browser');
    }
  });
}

const IS_STATIC_HOST = /\.github\.io$|\.pages\.dev$|\.netlify\.app$|\.vercel\.app$/i.test(location.hostname) || location.protocol === 'file:';

function showP2pMode() {
  setConnStatus('P2P READY', true);
  $('p2p-banner').classList.remove('hidden');
  $('lobby-rows').innerHTML = '';
  $('lobby-empty').classList.remove('hidden');
  $('lobby-empty').textContent = 'Direct P2P Multiplayer active — click CREATE on the right to start a room and share the Room Code / Invite Link with friends, or enter a friend\'s code above!';
}

async function ensureWsConnected(customUrl) {
  if (net && netKind === 'ws' && net.connected && !customUrl) {
    net.send({ t: 'hello', name: settings.name, skin: settings.skin });
    return true;
  }
  const targetUrl = (customUrl !== undefined ? customUrl : settings.serverUrl || '').trim();
  if (IS_STATIC_HOST && !targetUrl) {
    if (netKind === 'ws') detachNet();
    showP2pMode();
    return false;
  }
  detachNet();
  setConnStatus('CONNECTING…', false);
  const client = new NetClient();
  try {
    await client.connect(targetUrl);
    wireNetEvents(client, 'ws');
    setConnStatus('ONLINE', true);
    $('p2p-banner').classList.add('hidden');
    $('lobby-empty').textContent = 'No lobbies yet — create one!';
    client.send({ t: 'hello', name: settings.name, skin: settings.skin });
    return true;
  } catch {
    showP2pMode();
    return false;
  }
}

async function openBrowser() {
  settings.name = nameInput.value.trim().slice(0, 16) || settings.name;
  saveSettings(settings);
  if ($('custom-server') && settings.serverUrl) $('custom-server').value = settings.serverUrl;
  showScreen('browser');
  await ensureWsConnected();
}

function renderLobbyList(list) {
  const tbody = $('lobby-rows');
  tbody.innerHTML = '';
  $('lobby-empty').classList.toggle('hidden', list.length > 0);
  for (const l of list) {
    const tr = document.createElement('tr');
    const lock = l.locked ? '🔒 ' : '';
    const full = l.players >= l.max;
    tr.innerHTML = `
      <td><b>${lock}${escapeHtml(l.name)}</b></td>
      <td>${escapeHtml(l.host)}</td>
      <td>${l.players} / ${l.max}</td>
      <td>${l.scoreLimit} kills · ${l.timeLimit}m</td>
      <td><span class="status-tag ${l.status}">${l.status.toUpperCase()}</span></td>
      <td><button class="btn small primary" ${full ? 'disabled' : ''}>JOIN</button></td>
    `;
    tr.querySelector('button').onclick = async () => {
      SFX.initAudio(); SFX.playUI();
      let password = '';
      if (l.locked) {
        password = await promptPassword(`Enter password for "${l.name}"`);
        if (password === null) return;
      }
      net.send({ t: 'hello', name: settings.name, skin: settings.skin });
      net.send({ t: 'join', id: l.id, password });
    };
    tbody.appendChild(tr);
  }
}

$('refresh-lobbies').onclick = async () => {
  SFX.initAudio(); SFX.playUI();
  if (net && netKind === 'ws' && net.connected) net.send({ t: 'list' });
  else await ensureWsConnected();
};

$('connect-server-btn').onclick = async () => {
  SFX.initAudio(); SFX.playUI();
  const url = $('custom-server').value.trim();
  settings.serverUrl = url;
  saveSettings(settings);
  const ok = await ensureWsConnected(url);
  if (ok) toast('Connected to multiplayer server!', true);
  else toast('Could not reach that server');
};

$('create-lobby').onclick = async () => {
  SFX.initAudio(); SFX.playUI();
  settings.name = nameInput.value.trim().slice(0, 16) || settings.name;
  saveSettings(settings);
  const payload = {
    name: $('cl-name').value.trim() || `${settings.name}'s Lobby`,
    max: parseInt($('cl-max').value, 10) || 8,
    scoreLimit: parseInt($('cl-score').value, 10) || 25,
    timeLimit: parseInt($('cl-time').value, 10) || 10,
    password: $('cl-pass').value.trim(),
  };
  if (net && netKind === 'ws' && net.connected) {
    net.send({ t: 'hello', name: settings.name, skin: settings.skin });
    net.send({ t: 'create', ...payload });
    return;
  }
  // P2P fallback when running on static hosting
  const btn = $('create-lobby');
  btn.disabled = true; btn.textContent = 'CREATING…';
  try {
    detachNet();
    const host = new PeerHostNet();
    wireNetEvents(host, 'p2p-host');
    await host.host({ ...payload, lobbyName: payload.name, name: settings.name, skin: settings.skin });
    setConnStatus('P2P HOST', true);
    toast(`Room created! Code: ${host.code}`, true);
  } catch (err) {
    toast(err.message || 'Failed to create P2P lobby');
  } finally {
    btn.disabled = false; btn.textContent = 'CREATE';
  }
};

async function joinP2pCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) { toast('Enter a room code first'); return; }
  const btn = $('join-code-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'JOINING…'; }
  try {
    detachNet();
    const guest = new PeerGuestNet();
    wireNetEvents(guest, 'p2p-guest');
    await guest.join({ code, name: settings.name, skin: settings.skin, password: $('cl-pass')?.value.trim() || '' });
    setConnStatus('P2P ONLINE', true);
  } catch (err) {
    if (/password/i.test(err.message)) {
      const pw = await promptPassword(`Enter password for room ${code}`);
      if (pw !== null) {
        try {
          detachNet();
          const guest = new PeerGuestNet();
          wireNetEvents(guest, 'p2p-guest');
          await guest.join({ code, name: settings.name, skin: settings.skin, password: pw });
          setConnStatus('P2P ONLINE', true);
          return;
        } catch (e2) { toast(e2.message || 'Could not join room'); return; }
      }
    }
    toast(err.message || 'Could not join room');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'JOIN CODE'; }
  }
}

$('join-code-btn').onclick = () => {
  SFX.initAudio(); SFX.playUI();
  joinP2pCode($('join-code').value);
};

function renderLobbyRoom(lobby) {
  $('lobby-title').textContent = lobby.name;
  $('lobby-count').textContent = `Players (${lobby.players.length} / ${lobby.max})`;
  $('lobby-rules').textContent = `Dust Yard · First to ${lobby.scoreLimit} · ${lobby.timeLimit} min`;
  const codePill = $('lobby-code-pill');
  if (lobby.code) {
    $('lobby-code-val').textContent = lobby.code;
    codePill.classList.remove('hidden');
  } else {
    codePill.classList.add('hidden');
  }
  const ul = $('lobby-players');
  ul.innerHTML = '';
  for (const p of lobby.players) {
    const sk = SKINS[p.skin] || SKINS.viper;
    const hex = '#' + sk.uniform.toString(16).padStart(6, '0');
    const li = document.createElement('li');
    if (net && p.id === net.id) li.className = 'me';
    li.innerHTML = `<span class="swatch" style="background:${hex}"></span><span>${escapeHtml(p.name)}</span><span class="muted" style="font-size:13px">${escapeHtml(sk.name)}</span>${p.id === lobby.hostId ? '<span class="tag">HOST</span>' : ''}`;
    ul.appendChild(li);
  }
  const isHost = net && lobby.hostId === net.id;
  $('start-match').classList.toggle('hidden', !isHost);
  $('lobby-wait').classList.toggle('hidden', isHost);
}

function addLobbyChat(name, text) {
  const box = $('lobby-chat');
  const div = document.createElement('div');
  if (name === 'SERVER') { div.className = 'srv'; div.textContent = text; }
  else { div.innerHTML = `<b></b> <span></span>`; div.querySelector('b').textContent = name + ':'; div.querySelector('span').textContent = text; }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

$('lobby-chat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const text = e.target.value.trim();
    if (text && net) net.send({ t: 'chat', text });
    e.target.value = '';
  }
});

$('copy-code').onclick = () => {
  const code = $('lobby-code-val').textContent;
  const invite = `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}`;
  navigator.clipboard?.writeText(invite).then(() => toast(`Copied invite link (Code: ${code})`, true)).catch(() => toast(`Room code: ${code}`, true));
};

$('leave-lobby').onclick = () => {
  SFX.initAudio(); SFX.playUI();
  currentLobby = null;
  if (netKind === 'ws' && net) {
    net.send({ t: 'leave' });
    showScreen('browser');
  } else {
    detachNet();
    showP2pMode();
    showScreen('browser');
  }
};

$('start-match').onclick = () => {
  SFX.initAudio(); SFX.playUI();
  if (net) net.send({ t: 'start' });
};

// ------------------------------------------------------------------ Match Lifecycle & In-Game Controls
function launchMatch({ net: client, myId, lobby, mode }) {
  if (game) { game.destroy(); game = null; }
  showcase.pause();
  $('menu-root').classList.add('hidden');
  $('game-root').classList.remove('hidden');
  try {
    game = new Game({
      net: client,
      myId,
      lobby,
      settings,
      mode,
      onLobbyReturn: (updatedLobby) => {
        if (game) { game.destroy(); game = null; }
        $('menu-root').classList.remove('hidden');
        showcase.resume();
        currentLobby = updatedLobby;
        renderLobbyRoom(updatedLobby);
        showScreen('lobby');
      },
      onLeave: () => {
        if (mode === 'practice') {
          client.close();
        } else if (netKind === 'ws' && net) {
          net.send({ t: 'leave' });
        } else {
          detachNet();
          showP2pMode();
        }
        game = null;
        currentLobby = null;
        $('menu-root').classList.remove('hidden');
        showcase.resume();
        showScreen(mode === 'online' ? 'browser' : 'main');
        if (mode === 'online' && net && netKind === 'ws' && net.connected) net.send({ t: 'list' });
      },
    });
    game.start();
  } catch (err) {
    console.error('Failed to launch match:', err);
    if (game) { try { game.destroy(); } catch {} game = null; }
    $('game-root').classList.add('hidden');
    $('menu-root').classList.remove('hidden');
    showcase.resume();
    const msg = 'Could not start 3D match: ' + (err?.message || err);
    toast(msg);
    window.__gbShowErr?.(msg);
  }
}

$('pause-resume').onclick = () => { SFX.playUI(); if (game) game.resume(); };

let igDraftLoadout = null;
let igDraftAtts = null;
function renderIngameLoadout() {
  const wrap = $('ig-loadout-slots');
  if (!wrap) return;
  wrap.innerHTML = '';
  igDraftLoadout.forEach((weaponKey, idx) => {
    const card = document.createElement('div');
    card.className = 'ig-slot-card';
    card.innerHTML = `<h4>SLOT ${idx + 1} (KEY ${idx + 1})</h4>`;
    const gunLabel = document.createElement('label');
    gunLabel.textContent = 'Weapon';
    const gunSel = document.createElement('select');
    for (const k of WEAPON_ORDER) {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = `${WEAPONS[k].name} (${WEAPONS[k].type})`;
      if (k === weaponKey) opt.selected = true;
      gunSel.appendChild(opt);
    }
    gunSel.onchange = () => {
      const next = gunSel.value;
      const other = igDraftLoadout.indexOf(next);
      if (other !== -1 && other !== idx) igDraftLoadout[other] = igDraftLoadout[idx];
      igDraftLoadout[idx] = next;
      renderIngameLoadout();
    };
    gunLabel.appendChild(gunSel);
    card.appendChild(gunLabel);

    const attSlots = getAttachmentSlotsFor(weaponKey);
    const curAtt = igDraftAtts[weaponKey] || (igDraftAtts[weaponKey] = defaultAttachmentsFor(weaponKey));
    for (const s of attSlots) {
      const lbl = document.createElement('label');
      lbl.textContent = ATTACHMENTS[s]?.label || s;
      const sel = document.createElement('select');
      for (const optKey of getAllowedOptions(weaponKey, s)) {
        const item = ATTACHMENTS[s]?.items?.[optKey];
        if (!item) continue;
        const opt = document.createElement('option');
        opt.value = optKey;
        opt.textContent = item.name;
        if (curAtt[s] === optKey) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.onchange = () => { curAtt[s] = sel.value; };
      lbl.appendChild(sel);
      card.appendChild(lbl);
    }
    wrap.appendChild(card);
  });
}

$('pause-loadout').onclick = () => {
  SFX.playUI();
  igDraftLoadout = [...settings.loadout];
  igDraftAtts = sanitizeAttachments(JSON.parse(JSON.stringify(settings.attachments)));
  renderIngameLoadout();
  $('ingame-loadout').classList.remove('hidden');
};
$('ig-loadout-cancel').onclick = () => {
  SFX.playUI();
  $('ingame-loadout').classList.add('hidden');
};
$('ig-loadout-apply').onclick = () => {
  SFX.playUI();
  settings.loadout = sanitizeLoadout(igDraftLoadout);
  settings.attachments = sanitizeAttachments(igDraftAtts);
  saveSettings(settings);
  renderArmory();
  $('ingame-loadout').classList.add('hidden');
  if (game) {
    game.applyLoadout(settings.loadout, settings.attachments);
    game.resume();
  }
};

$('pause-settings').onclick = () => {
  SFX.playUI();
  syncAllSettings();
  $('ingame-settings').classList.remove('hidden');
};
$('ingame-settings-done').onclick = () => {
  SFX.playUI();
  $('ingame-settings').classList.add('hidden');
};
$('pause-leave').onclick = () => { SFX.playUI(); if (game) game.leave(); };
$('go-menu').onclick = () => { SFX.playUI(); if (game) game.leave(); };
$('go-again').onclick = () => {
  SFX.playUI();
  if (game) { game.net.close(); game.destroy(); game = null; }
  if (lastPracticeOpts) startPractice(lastPracticeOpts);
};

// Initial connection check (skip WS probe on static hosts so GitHub Pages is instant)
(async () => {
  const roomParam = new URLSearchParams(location.search).get('room');
  if (roomParam) {
    showP2pMode();
    showScreen('browser');
    $('join-code').value = roomParam.toUpperCase();
    joinP2pCode(roomParam);
    return;
  }
  if (IS_STATIC_HOST && !settings.serverUrl) {
    setConnStatus('P2P READY', true);
    return;
  }
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    const client = new NetClient();
    try {
      await client.connect(settings.serverUrl);
      wireNetEvents(client, 'ws');
      setConnStatus('ONLINE', true);
      client.send({ t: 'hello', name: settings.name, skin: settings.skin });
    } catch {
      setConnStatus('P2P READY', true);
    }
  }
})();
