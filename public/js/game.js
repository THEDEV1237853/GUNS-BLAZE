// Core FPS game: rendering, player controller, weapons, remote players, effects, HUD
import * as THREE from '../vendor/three.module.min.js';
import { buildMap, buildEnvironment } from './map.js?v=10';
import { createCharacter, setCharacterWeapon, animateCharacter, createViewModel, makeEnvMap } from './models.js?v=10';
import { WEAPONS, WEAPON_ORDER, sanitizeLoadout, sanitizeAttachments, getConfiguredWeapon, getAttachmentBadges } from './weapons.js?v=10';
import { stepBody, canStand, STAND_HEIGHT, CROUCH_HEIGHT } from './physics.js?v=10';
import * as SFX from './audio.js?v=10';

const $ = (id) => document.getElementById(id);
const SEND_HZ = 20;

function radialTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function nameTag(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px Rajdhani, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(text, 128, 32);
  g.fillStyle = color; g.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true }));
  s.scale.set(1.6, 0.4, 1); s.position.y = 2.25;
  return s;
}

export class Game {
  constructor(opts) {
    this.opts = opts; // { net, myId, lobby, settings, mode, onLeave }
    this.net = opts.net;
    this.myId = opts.myId;
    this.settings = opts.settings;
    this.mode = opts.mode;
    this.players = new Map(); // id -> info {name, skin, kills, deaths}
    this.remotes = new Map(); // id -> remote render state
    this.unsubs = [];
    this.keys = {};
    this.mouseDown = false;
    this.running = false;
    this.timeLeft = opts.lobby.endTime ? opts.lobby.endTime - Date.now() : 0;
    for (const p of opts.lobby.players) this.players.set(p.id, { ...p });
    this.scoreLimit = opts.lobby.scoreLimit;
    this.initRenderer();
    this.initWorld();
    this.initPlayer();
    this.initEffects();
    this.bindInput();
    this.bindNet();
    this.buildMinimap();
  }

  // ------------------------------------------------------------------ setup
  initRenderer() {
    const q = this.settings.quality;
    $('game-root').classList.remove('hidden');
    // Replace canvas element so every match gets a fresh WebGL context
    const oldCanvas = $('game-canvas');
    const freshCanvas = document.createElement('canvas');
    freshCanvas.id = 'game-canvas';
    oldCanvas.replaceWith(freshCanvas);
    this.canvas = freshCanvas;

    const tryCreate = (opts) => new THREE.WebGLRenderer({ canvas: this.canvas, ...opts });
    try {
      this.renderer = tryCreate({ antialias: q !== 'low', powerPreference: 'high-performance' });
    } catch {
      try {
        this.renderer = tryCreate({ antialias: false, powerPreference: 'default' });
      } catch {
        this.renderer = tryCreate({ antialias: false, failIfMajorPerformanceCaveat: false });
      }
    }
    const w = window.innerWidth || document.documentElement.clientWidth || 1280;
    const h = window.innerHeight || document.documentElement.clientHeight || 720;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.25 : 0.85));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = q !== 'low' && (this.renderer.capabilities?.maxTextureSize || 0) >= 1024;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.scene.environment = makeEnvMap(this.renderer, 'desert');
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, w / h, 0.03, 900);
    this.scene.add(this.camera);
    this.onResize = () => {
      const rw = window.innerWidth || document.documentElement.clientWidth || 1280;
      const rh = window.innerHeight || document.documentElement.clientHeight || 720;
      this.camera.aspect = rw / rh; this.camera.updateProjectionMatrix();
      this.renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', this.onResize);
  }

  initWorld() {
    this.env = buildEnvironment(this.scene, this.renderer, this.settings.quality);
    this.map = buildMap(this.scene, this.settings.quality);
    if (this.net.attachMap) this.net.attachMap(this.map);
    this.raycaster = new THREE.Raycaster();
  }

  getWeapon(key) {
    return this.wCfg?.[key] || getConfiguredWeapon(key, this.attachments);
  }

  rebuildLoadout(keepActive = false) {
    this.loadout = sanitizeLoadout(this.settings.loadout);
    this.attachments = sanitizeAttachments(this.settings.attachments);
    this.wCfg = {};
    for (const k of this.loadout) this.wCfg[k] = getConfiguredWeapon(k, this.attachments);
    while (this.vmHolder.children.length) this.vmHolder.remove(this.vmHolder.children[0]);
    this.viewModels = {};
    for (const k of this.loadout) {
      const w = this.wCfg[k];
      const vm = createViewModel(k, this.settings.skin, this.attachments[k]);
      vm.position.fromArray(w.vm);
      vm.visible = false;
      this.vmHolder.add(vm);
      this.viewModels[k] = vm;
      if (!keepActive || !this.ammo[k]) {
        this.ammo[k] = { mag: w.mag || 0, reserve: w.reserve || 0 };
      } else {
        this.ammo[k].mag = Math.min(this.ammo[k].mag, w.mag || 0);
        this.ammo[k].reserve = Math.min(this.ammo[k].reserve, w.reserve || 0);
      }
    }
    this.renderWeaponSlots();
    if (!keepActive || !this.loadout.includes(this.weapon)) {
      this.weapon = this.loadout[0];
      this.prevWeapon = this.loadout[1] || this.loadout[0];
    }
    for (const k of this.loadout) if (this.viewModels[k]) this.viewModels[k].visible = k === this.weapon;
    this.updateWeaponHud();
  }

  applyLoadout(loadout, attachments) {
    this.settings.loadout = sanitizeLoadout(loadout);
    this.settings.attachments = sanitizeAttachments(attachments);
    this.toggleAim(false, true);
    this.reloadT = 0;
    this.rebuildLoadout(false);
    this.selectWeapon(this.loadout[0], true);
  }

  renderWeaponSlots() {
    const wrap = document.querySelector('#ammo-box .wslots');
    if (!wrap) return;
    if (this.slotClicks) {
      for (const [el, fn] of this.slotClicks) el.removeEventListener('mousedown', fn);
    }
    this.slotClicks = [];
    wrap.innerHTML = '';
    this.loadout.forEach((k, idx) => {
      const w = this.getWeapon(k);
      const sp = document.createElement('span');
      sp.className = 'wslot' + (this.weapon === k ? ' active' : '');
      sp.dataset.w = k;
      sp.textContent = `${idx + 1} ${w.short || w.name}`;
      const fn = (e) => {
        e.stopPropagation();
        if (!this.isActive() || this.locked) return;
        SFX.initAudio();
        this.selectWeapon(k);
      };
      sp.addEventListener('mousedown', fn);
      this.slotClicks.push([sp, fn]);
      wrap.appendChild(sp);
    });
  }

  initPlayer() {
    this.body = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), onGround: true, height: STAND_HEIGHT };
    this.yaw = 0; this.pitch = 0;
    this.hp = 100; this.alive = true;
    this.crouch = false; this.eyeH = 1.6;
    this.ammo = {};
    this.fireCd = 0; this.reloadT = 0; this.switchT = 0; this.swingT = 0;
    this.ads = false; this.adsAmt = 0; this.scoped = false;
    this.kick = 0; this.recoilPitch = 0;
    this.stepDist = 0; this.bobT = 0; this.sendAcc = 0;
    this.sway = new THREE.Vector2();
    this.lastAttacker = null;
    // view models (only the 3 equipped loadout slots, built with Gunsmith attachments!)
    this.viewModels = {};
    this.vmHolder = new THREE.Group();
    this.camera.add(this.vmHolder);
    // viewmodel lights so weapon metal/wood/camo details always read cleanly
    const vmLight = new THREE.PointLight(0xfff1dc, 1.4, 3); vmLight.position.set(0.35, 0.35, 0.25); this.camera.add(vmLight);
    const vmRim = new THREE.PointLight(0x9ec5ff, 0.6, 2.5); vmRim.position.set(-0.4, 0.2, -0.2); this.camera.add(vmRim);
    this.rebuildLoadout(false);
    this.selectWeapon(this.loadout[0], true);
    this.spawn();
  }

  initEffects() {
    this.tracers = [];
    this.particles = [];
    this.decals = [];
    this.flashTex = radialTexture('rgba(255,230,150,1)', 'rgba(255,120,20,0)');
    this.flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.flashSprite.visible = false; this.flashSprite.scale.set(0.25, 0.25, 1);
    this.scene.add(this.flashSprite);
    this.flashLight = new THREE.PointLight(0xffb060, 0, 8);
    this.scene.add(this.flashLight);
    this.flashT = 0;
    this.decalGeo = new THREE.CircleGeometry(0.05, 10);
    this.decalMat = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
    this.partGeo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
    this.dustMat = new THREE.MeshBasicMaterial({ color: 0xc9b083 });
    this.bloodMat = new THREE.MeshBasicMaterial({ color: 0xaa1111 });
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xffcc66 });
    this.tracerMat = new THREE.LineBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.9 });
    this.remoteFlashes = [];
  }

  // ------------------------------------------------------------------ input
  isActive() {
    return this.running && !this.paused && !this.chatOpen && !this.gameOver;
  }
  updateAimHint() {
    const el = $('aim-hint');
    if (!el) return;
    if (!this.isActive() || this.touchMode) {
      el.classList.add('hidden');
      return;
    }
    if (this.locked) {
      if (this.startHintActive) {
        el.textContent = 'WASD Move · Touchpad/Mouse Look · F/Click Shoot · E/2-Finger Tap Aim · Esc Pause';
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
      return;
    }
    el.textContent = this.settings.touchpadMode
      ? 'TOUCHPAD MODE · Glide to look · F or Tap Shoot · E or 2-Finger Tap Aim · Click to lock'
      : this.freeAim
        ? 'FREE-AIM · Glide touchpad/mouse or Arrows to look · F/LMB Shoot · E/RMB Aim · Esc Pause'
        : 'Click to lock cursor (or glide touchpad to look) · F Shoot · E Aim · Esc Pause';
    el.classList.remove('hidden');
  }
  enableFreeAim() {
    if (this.freeAim) return;
    this.freeAim = true;
    this.updateAimHint();
    clearTimeout(this.hintHideTimer);
    this.hintHideTimer = setTimeout(() => {
      if (this.freeAim) $('aim-hint')?.classList.add('hidden');
    }, 5500);
  }
  applyLook(dx, dy) {
    if (!this.alive) return;
    // Reject impossible single-frame pointer-lock/touchpad teleport spikes
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    if (Math.abs(dx) > 180 || Math.abs(dy) > 180) return;
    dx = Math.max(-120, Math.min(120, dx));
    dy = Math.max(-120, Math.min(120, dy));
    if (this.settings.touchpadMode) {
      // Gentle micro-jitter smoothing on tiny trackpad movements, instant on fast turns
      const mag = Math.hypot(dx, dy);
      if (mag < 6) {
        this.lookSmooth.x = this.lookSmooth.x * 0.35 + dx * 0.65;
        this.lookSmooth.y = this.lookSmooth.y * 0.35 + dy * 0.65;
        dx = this.lookSmooth.x;
        dy = this.lookSmooth.y;
      } else {
        this.lookSmooth.x = dx;
        this.lookSmooth.y = dy;
      }
    }
    let sens = 0.0022 * this.settings.sensitivity * (this.settings.touchpadMode ? 1.55 : 1);
    if (this.scoped) sens *= this.settings.scopeSens;
    else if (this.ads) sens *= 0.75;
    const inv = this.settings.invertY ? -1 : 1;
    this.yaw -= dx * sens;
    this.pitch -= dy * sens * inv;
    this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch));
    this.sway.x += dx * 0.00004;
    this.sway.y += dy * 0.00004;
  }
  bindInput() {
    this.paused = false;
    this.locked = false;
    this.lockAt = 0;
    this.freeAim = false;
    this.touchMode = false;
    this.startHintActive = true;
    this.lastMouse = null;
    this.cursorX = null;
    this.lastCursorMoveAt = 0;
    this.keyFireDown = false;
    this.fireBufT = 0;
    this.lastAimKeyAt = 0;
    this.rmbDownAt = 0;
    this.rmbToggledOff = false;
    this.wheelAcc = 0;
    this.lastWheelEvtAt = 0;
    this.lastWheelSwitchAt = 0;
    this.lookSmooth = { x: 0, y: 0 };
    this.touchMove = { x: 0, y: 0, id: null, sx: 0, sy: 0 };
    this.touchLook = { id: null, lx: 0, ly: 0 };

    this.onKeyDown = (e) => {
      if (this.chatOpen) {
        if (e.code === 'Enter') { this.sendChat(); e.preventDefault(); }
        else if (e.code === 'Escape') this.closeChat();
        return;
      }
      if (e.code === 'Tab') { e.preventDefault(); $('scoreboard').classList.remove('hidden'); this.renderScoreboard(); return; }
      if ((e.code === 'Escape' || e.code === 'KeyP') && this.running && !this.gameOver) {
        e.preventDefault();
        if (this.paused) {
          if (performance.now() - (this.pausedAt || 0) < 200) return;
          if (!$('ingame-settings').classList.contains('hidden')) $('ingame-settings').classList.add('hidden');
          else if ($('ingame-loadout') && !$('ingame-loadout').classList.contains('hidden')) $('ingame-loadout').classList.add('hidden');
          else this.resume();
        } else {
          this.setPaused(true);
        }
        return;
      }
      if (!this.isActive()) return;
      if (e.ctrlKey && ['KeyS', 'KeyR', 'KeyF', 'KeyD', 'KeyE'].includes(e.code)) e.preventDefault();
      const wasDown = !!this.keys[e.code];
      this.keys[e.code] = true;
      if (e.code.startsWith('Digit')) {
        const idx = parseInt(e.code.slice(5), 10) - 1;
        if (idx >= 0 && idx < this.loadout.length) this.selectWeapon(this.loadout[idx]);
      }
      if (e.code === 'KeyQ') {
        const next = (this.prevWeapon && this.loadout.includes(this.prevWeapon) && this.prevWeapon !== this.weapon)
          ? this.prevWeapon
          : this.loadout[(this.loadout.indexOf(this.weapon) + 1) % this.loadout.length];
        this.selectWeapon(next);
      }
      if (e.code === 'KeyR') this.startReload();
      if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') {
        SFX.initAudio();
        this.keyFireDown = true;
        if (!e.repeat && !wasDown) { this.triggerPulled = true; this.fireBufT = 0.11; }
      }
      if ((e.code === 'KeyE' || e.key === 'e' || e.key === 'E') && !e.repeat) {
        const now = performance.now();
        if (now - this.lastAimKeyAt > 150) {
          this.lastAimKeyAt = now;
          SFX.initAudio();
          this.toggleAim(!this.ads, true);
        }
      }
      if (e.code === 'KeyT' || e.code === 'Enter') { e.preventDefault(); this.openChat(); }
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    };
    this.onKeyUp = (e) => {
      this.keys[e.code] = false;
      if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') this.keyFireDown = false;
      if (e.code === 'Tab') $('scoreboard').classList.add('hidden');
    };
    this.onMouseMove = (e) => {
      if (!this.isActive() || !this.alive) return;
      const now = performance.now();
      if (this.locked) {
        // Drop initial pointer-lock acquisition jump on trackpads/mice
        if (now - this.lockAt < 90 && (Math.abs(e.movementX) > 60 || Math.abs(e.movementY) > 60)) return;
        this.applyLook(e.movementX, e.movementY);
        return;
      }
      // Unlocked / Free-Aim mode: always allow smooth touchpad glide to look
      this.cursorX = e.clientX;
      this.lastCursorMoveAt = now;
      if (this.lastMouse) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        if (Math.abs(dx) < 160 && Math.abs(dy) < 160) this.applyLook(dx * 1.45, dy * 1.45);
      }
      this.lastMouse = { x: e.clientX, y: e.clientY };
    };
    this.onMouseLeave = () => {
      this.lastMouse = null;
      this.cursorX = null;
    };
    this.onMouseDown = (e) => {
      if (!this.isActive()) return;
      if (!this.locked && e.target !== this.canvas) return;
      SFX.initAudio();
      this.lastMouse = { x: e.clientX, y: e.clientY };
      if (!this.locked && !this.freeAim) this.requestLock();
      if (e.button === 0) {
        this.mouseDown = true;
        this.triggerPulled = true;
        this.fireBufT = 0.11;
      }
      if (e.button === 2) {
        if (this.settings.toggleAim || this.settings.touchpadMode) {
          this.toggleAim(!this.ads, true);
        } else {
          this.rmbDownAt = performance.now();
          if (this.ads) {
            this.toggleAim(false, true);
            this.rmbToggledOff = true;
          } else {
            this.toggleAim(true, true);
            this.rmbToggledOff = false;
          }
        }
      }
    };
    this.onMouseUp = (e) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2 && !this.settings.toggleAim && !this.settings.touchpadMode) {
        if (!this.rmbToggledOff) {
          const heldMs = performance.now() - (this.rmbDownAt || 0);
          // Quick 2-finger touchpad tap (<220ms) stays aimed; holding RMB (>=220ms) releases on mouseup
          if (heldMs >= 220) this.toggleAim(false, true);
        }
        this.rmbToggledOff = false;
      }
    };
    this.onWheel = (e) => {
      if (!this.isActive()) return;
      // Block browser pinch-zoom and two-finger horizontal Back/Forward swipes while playing
      e.preventDefault();
      if (e.ctrlKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const now = performance.now();
      if (now - this.lastWheelEvtAt > 220 || Math.sign(e.deltaY) !== Math.sign(this.wheelAcc)) {
        this.wheelAcc = 0;
      }
      this.lastWheelEvtAt = now;
      this.wheelAcc += e.deltaY;
      // Accumulate small precision-touchpad scroll deltas so one flick switches 1 weapon
      const threshold = e.deltaMode === 1 ? 2 : 65;
      if (Math.abs(this.wheelAcc) < threshold || now - this.lastWheelSwitchAt < 180) return;
      const dir = this.wheelAcc > 0 ? 1 : -1;
      this.wheelAcc = 0;
      this.lastWheelSwitchAt = now;
      const i = this.loadout.indexOf(this.weapon);
      const n = (i + dir + this.loadout.length) % this.loadout.length;
      this.selectWeapon(this.loadout[n]);
    };
    this.onLockChange = () => {
      const wasLocked = this.locked;
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) {
        this.lockAt = performance.now();
        this.freeAim = false;
        this.cursorX = null;
        this.lookSmooth = { x: 0, y: 0 };
        this.setPaused(false);
      } else if (wasLocked) {
        this.keys = {}; this.mouseDown = false; this.keyFireDown = false; this.fireBufT = 0;
        if (!this.chatOpen && this.running && !this.gameOver) this.setPaused(true);
      }
      this.updateAimHint();
    };
    this.onLockError = () => {
      this.enableFreeAim();
    };
    this.onContext = (e) => e.preventDefault();
    this.onBlur = () => {
      this.keys = {}; this.mouseDown = false; this.keyFireDown = false;
      this.fireBufT = 0; this.lastMouse = null; this.cursorX = null;
    };

    // Touch controls (phones / tablets)
    this.onTouchStart = (e) => {
      if (!this.isActive()) return;
      if (!this.touchMode) {
        this.touchMode = true;
        $('touch-controls')?.classList.remove('hidden');
        this.updateAimHint();
      }
      SFX.initAudio();
      if (e.target !== this.canvas) return;
      e.preventDefault();
      const half = window.innerWidth * 0.45;
      for (const t of e.changedTouches) {
        if (t.clientX < half && this.touchMove.id === null) {
          this.touchMove = { x: 0, y: 0, id: t.identifier, sx: t.clientX, sy: t.clientY };
        } else if (this.touchLook.id === null) {
          this.touchLook = { id: t.identifier, lx: t.clientX, ly: t.clientY };
        }
      }
    };
    this.onTouchMove = (e) => {
      if (!this.isActive()) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.touchMove.id) {
          e.preventDefault();
          const dx = t.clientX - this.touchMove.sx, dy = t.clientY - this.touchMove.sy;
          const dist = Math.hypot(dx, dy) || 1;
          const mag = Math.min(1, dist / 55);
          this.touchMove.x = (dx / dist) * mag;
          this.touchMove.y = (dy / dist) * mag;
        } else if (t.identifier === this.touchLook.id) {
          e.preventDefault();
          this.applyLook((t.clientX - this.touchLook.lx) * 2.2, (t.clientY - this.touchLook.ly) * 2.2);
          this.touchLook.lx = t.clientX; this.touchLook.ly = t.clientY;
        }
      }
    };
    this.onTouchEnd = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touchMove.id) this.touchMove = { x: 0, y: 0, id: null, sx: 0, sy: 0 };
        if (t.identifier === this.touchLook.id) this.touchLook = { id: null, lx: 0, ly: 0 };
      }
    };

    const bindTouchBtn = (id, down, up) => {
      const el = $(id); if (!el) return;
      el.ontouchstart = (e) => { e.preventDefault(); SFX.initAudio(); down(); };
      el.ontouchend = (e) => { e.preventDefault(); up && up(); };
    };
    bindTouchBtn('tb-fire', () => { this.mouseDown = true; this.triggerPulled = true; this.fireBufT = 0.11; }, () => { this.mouseDown = false; });
    bindTouchBtn('tb-aim', () => this.toggleAim(!this.ads, true));
    bindTouchBtn('tb-jump', () => { if (this.body.onGround) { this.body.vel.y = 7.2; this.body.onGround = false; } });
    bindTouchBtn('tb-reload', () => this.startReload());
    bindTouchBtn('tb-weapon', () => {
      const i = (this.loadout.indexOf(this.weapon) + 1) % this.loadout.length;
      this.selectWeapon(this.loadout[i]);
    });
    bindTouchBtn('tb-pause', () => this.setPaused(true));

    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mouseleave', this.onMouseLeave);
    document.addEventListener('mousedown', this.onMouseDown);
    document.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onLockError);
    document.addEventListener('contextmenu', this.onContext);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.onTouchEnd);
    this.canvas.addEventListener('touchcancel', this.onTouchEnd);
  }
  requestLock() {
    SFX.initAudio();
    if (!this.canvas.requestPointerLock) { this.enableFreeAim(); return; }
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => this.enableFreeAim());
    } catch {
      this.enableFreeAim();
    }
  }
  setPaused(show) {
    this.paused = !!show;
    if (show) {
      this.pausedAt = performance.now();
      this.keys = {}; this.mouseDown = false; this.keyFireDown = false;
      this.fireBufT = 0; this.lastMouse = null; this.cursorX = null;
      try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch {}
    } else {
      $('ingame-settings')?.classList.add('hidden');
      $('ingame-loadout')?.classList.add('hidden');
    }
    $('pause-menu').classList.toggle('hidden', !show);
    this.updateAimHint();
  }
  showPause(show) { this.setPaused(show); }
  resume() {
    this.setPaused(false);
    if (!this.touchMode) this.requestLock();
  }
  openChat() {
    this.chatOpen = true;
    this.keys = {}; this.mouseDown = false; this.keyFireDown = false; this.fireBufT = 0;
    $('chat-input-wrap').classList.remove('hidden');
    $('chat-input').value = '';
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch {}
    this.updateAimHint();
    setTimeout(() => $('chat-input').focus(), 0);
  }
  closeChat() {
    this.chatOpen = false;
    $('chat-input-wrap').classList.add('hidden');
    $('chat-input').blur();
    if (!this.freeAim && !this.touchMode) this.requestLock();
    this.updateAimHint();
  }
  sendChat() {
    const text = $('chat-input').value.trim();
    if (text) this.net.send({ t: 'chat', text });
    this.closeChat();
  }
  addChat(name, text) {
    const log = $('chat-log');
    const div = document.createElement('div');
    div.className = 'chat-line' + (name === 'SERVER' ? ' server' : '');
    div.innerHTML = `<b></b> <span></span>`;
    div.querySelector('b').textContent = name === 'SERVER' ? '' : name + ':';
    div.querySelector('span').textContent = text;
    log.appendChild(div);
    while (log.children.length > 8) log.removeChild(log.firstChild);
    setTimeout(() => div.classList.add('fade'), 8000);
  }

  // ------------------------------------------------------------------ network
  bindNet() {
    const on = (t, fn) => this.unsubs.push(this.net.on(t, fn));
    on('snap', (m) => {
      this.timeLeft = m.tl;
      const seen = new Set();
      for (const s of m.p) {
        const [id, x, y, z, ry, px, w, mv, cr, alive] = s;
        if (id === this.myId) continue;
        seen.add(id);
        let r = this.remotes.get(id);
        if (!r) r = this.addRemote(id);
        if (!r) continue;
        r.target.set(x, y, z); r.ry = ry; r.px = px; r.moving = !!mv; r.crouch = !!cr;
        if (r.weapon !== w) { r.weapon = w; setCharacterWeapon(r.char, w); }
        if (alive && !r.alive) this.reviveRemote(r);
        if (!alive && r.alive) this.killRemote(r);
        if (r.fresh) { r.char.position.set(x, y, z); r.fresh = false; }
      }
      for (const [id, r] of this.remotes) if (!seen.has(id) && !this.players.has(id)) this.removeRemote(id);
    });
    on('shot', (m) => this.onRemoteShot(m));
    on('dmg', (m) => this.onDamaged(m));
    on('hitConfirm', (m) => this.onHitConfirm(m));
    on('kill', (m) => this.onKill(m));
    on('respawn', (m) => {
      if (m.id === this.myId) this.spawn();
      else { const r = this.remotes.get(m.id); if (r) { this.reviveRemote(r); r.fresh = true; } }
    });
    on('lobbyUpdate', (m) => this.syncPlayers(m.lobby));
    on('chat', (m) => this.addChat(m.name, m.text));
    on('gameOver', (m) => this.onGameOver(m));
    on('disconnected', () => { this.addChat('SERVER', 'Disconnected from server'); setTimeout(() => this.leave(), 1500); });
  }
  syncPlayers(lobby) {
    const ids = new Set(lobby.players.map((p) => p.id));
    for (const p of lobby.players) {
      const cur = this.players.get(p.id);
      this.players.set(p.id, { ...(cur || {}), ...p });
    }
    for (const id of [...this.players.keys()]) if (!ids.has(id)) { this.players.delete(id); this.removeRemote(id); }
    if (lobby.status === 'waiting' && this.gameOver && this.opts.onLobbyReturn) this.opts.onLobbyReturn(lobby);
  }
  addRemote(id) {
    const info = this.players.get(id);
    if (!info) return null;
    const char = createCharacter(info.skin);
    char.traverse((o) => { if (o.isMesh && o.material.visible !== false && this.settings.quality === 'low') o.castShadow = false; });
    const tag = nameTag(info.name, '#ff5544');
    char.add(tag);
    this.scene.add(char);
    for (const h of char.userData.hitboxes) h.userData.playerId = id;
    const r = { id, char, tag, target: new THREE.Vector3(), ry: 0, px: 0, moving: false, crouch: false, weapon: 'rifle', alive: true, fresh: true, deathT: 0, stepT: 0, seenT: 0 };
    this.remotes.set(id, r);
    return r;
  }
  removeRemote(id) {
    const r = this.remotes.get(id);
    if (!r) return;
    this.scene.remove(r.char);
    this.remotes.delete(id);
  }
  killRemote(r) {
    r.alive = false; r.deathT = 0;
  }
  reviveRemote(r) {
    r.alive = true; r.char.visible = true; r.char.rotation.x = 0; r.char.rotation.z = 0;
  }

  onRemoteShot(m) {
    const o = new THREE.Vector3().fromArray(m.o), e = new THREE.Vector3().fromArray(m.e);
    const dist = o.distanceTo(this.camera.position);
    SFX.playShot(m.w, Math.max(1, dist), this.panFor(o), !!m.sup);
    if (!WEAPONS[m.w]?.melee) {
      if (!m.sup) this.addTracer(o, e);
      if (!m.sup) this.remoteFlashes.push({ pos: o, t: 0.05 });
      if (m.miss) this.addImpact(e, null, this.dustMat, 4);
    }
    const r = this.remotes.get(m.id);
    if (r) r.seenT = m.sup ? 0.35 : 1.5; // suppressed shots stay stealthier on minimap
  }
  panFor(pos) {
    const rel = pos.clone().sub(this.camera.position).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    return rel.dot(right);
  }
  onDamaged(m) {
    if (!this.alive) return;
    this.hp = m.hp;
    SFX.playHurt();
    const v = $('damage-vignette'); v.style.opacity = 0.85; clearTimeout(this.vigTimer);
    this.vigTimer = setTimeout(() => (v.style.opacity = this.hp < 35 ? 0.4 : 0), 250);
    this.lastAttacker = m.from;
    // direction indicator
    const r = this.remotes.get(m.from);
    if (r) {
      const dx = r.char.position.x - this.body.pos.x, dz = r.char.position.z - this.body.pos.z;
      const ang = Math.atan2(-dx, -dz) - this.yaw;
      const ind = document.createElement('div');
      ind.className = 'dmg-dir';
      ind.style.transform = `translate(-50%,-50%) rotate(${-ang}rad)`;
      $('dmg-indicators').appendChild(ind);
      setTimeout(() => ind.remove(), 1200);
    }
    this.camShake = 0.04;
  }
  onHitConfirm(m) {
    const hm = $('hitmarker');
    hm.className = m.kill ? 'kill show' : m.head ? 'head show' : 'show';
    clearTimeout(this.hmTimer);
    this.hmTimer = setTimeout(() => (hm.className = ''), 180);
    SFX.playHitmarker(m.head);
    if (m.kill) SFX.playKill();
  }
  onKill(m) {
    const k = this.players.get(m.killer), v = this.players.get(m.victim);
    if (k) k.kills = (k.kills || 0) + 1;
    if (v) v.deaths = (v.deaths || 0) + 1;
    const feed = $('killfeed');
    const row = document.createElement('div');
    row.className = 'kf-row' + (m.killer === this.myId ? ' mine' : '') + (m.victim === this.myId ? ' me-dead' : '');
    const wname = WEAPONS[m.w]?.name || m.w;
    row.innerHTML = `<span class="kf-k"></span><span class="kf-w">${wname}${m.head ? ' <i class="hs">✛HS</i>' : ''}</span><span class="kf-v"></span>`;
    row.querySelector('.kf-k').textContent = m.kName;
    row.querySelector('.kf-v').textContent = m.vName;
    feed.prepend(row);
    while (feed.children.length > 6) feed.removeChild(feed.lastChild);
    setTimeout(() => row.classList.add('fade'), 6000);
    setTimeout(() => row.remove(), 7000);
    if (m.killer === this.myId && m.victim !== this.myId) {
      this.centerMsg(m.head ? `HEADSHOT · ${m.vName}` : `ELIMINATED · ${m.vName}`, m.head ? 'gold' : '');
      this.killStreak = (this.killStreak || 0) + 1;
      if (this.killStreak >= 3) setTimeout(() => this.centerMsg(`${this.killStreak} KILL STREAK!`, 'gold'), 900);
    }
    if (m.victim === this.myId) this.die(m);
    else { const r = this.remotes.get(m.victim); if (r) this.killRemote(r); }
  }
  centerMsg(text, cls = '') {
    const el = $('center-msg');
    el.textContent = text; el.className = 'show ' + cls;
    clearTimeout(this.cmTimer);
    this.cmTimer = setTimeout(() => (el.className = ''), 1600);
  }
  die(m) {
    this.alive = false; this.hp = 0; this.killStreak = 0;
    this.toggleAim(false);
    this.vmHolder.visible = false;
    $('death-screen').classList.remove('hidden');
    $('death-killer').textContent = m.kName;
    $('death-weapon').textContent = (WEAPONS[m.w]?.name || m.w) + (m.head ? ' · HEADSHOT' : '');
    this.deathT = 0;
    this.respawnCountdown = 3;
    this.killerId = m.killer;
  }
  spawn() {
    // choose spawn far from enemies
    const sp = this.map.spawns;
    let best = sp[0], bestScore = -Infinity;
    for (const s of sp) {
      let minD = 999;
      for (const r of this.remotes.values()) if (r.alive) minD = Math.min(minD, r.char.position.distanceTo(s));
      const score = minD + Math.random() * 8;
      if (score > bestScore) { bestScore = score; best = s; }
    }
    this.body.pos.copy(best); this.body.vel.set(0, 0, 0);
    this.yaw = Math.atan2(best.x, best.z); // face map centre
    this.pitch = 0;
    this.hp = 100; this.alive = true;
    for (const k of this.loadout) { const w = this.getWeapon(k); this.ammo[k] = { mag: w.mag || 0, reserve: w.reserve || 0 }; }
    this.reloadT = 0;
    this.vmHolder.visible = true;
    this.selectWeapon(this.loadout[0], true);
    $('death-screen')?.classList.add('hidden');
    $('damage-vignette') && ($('damage-vignette').style.opacity = 0);
  }
  onGameOver(m) {
    this.gameOver = true;
    this.toggleAim(false);
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch {}
    $('pause-menu').classList.add('hidden');
    $('aim-hint')?.classList.add('hidden');
    const el = $('gameover');
    el.classList.remove('hidden');
    const winner = m.scores[0];
    $('go-winner').textContent = winner ? (winner.id === this.myId ? 'VICTORY' : `${winner.name} WINS`) : 'MATCH OVER';
    $('go-winner').className = winner && winner.id === this.myId ? 'win' : '';
    $('go-table').innerHTML = '<tr><th>#</th><th>Player</th><th>K</th><th>D</th><th>K/D</th></tr>' + m.scores.map((s, i) =>
      `<tr class="${s.id === this.myId ? 'me' : ''}"><td>${i + 1}</td><td>${escapeHtml(s.name)}</td><td>${s.kills}</td><td>${s.deaths}</td><td>${(s.kills / Math.max(1, s.deaths)).toFixed(2)}</td></tr>`).join('');
    $('go-note').textContent = this.mode === 'online' ? 'Returning to lobby in 10 seconds…' : '';
    $('go-again').classList.toggle('hidden', this.mode === 'online');
  }

  // ------------------------------------------------------------------ weapons
  selectWeapon(key, instant = false) {
    if (!this.loadout.includes(key)) return;
    if (!instant && (key === this.weapon || !this.alive)) return;
    if (this.weapon !== key) this.prevWeapon = this.weapon;
    this.toggleAim(false, true);
    this.weapon = key;
    this.reloadT = 0;
    for (const k of this.loadout) if (this.viewModels[k]) this.viewModels[k].visible = k === key;
    this.switchT = instant ? 0 : 0.4;
    this.fireCd = Math.max(this.fireCd, instant ? 0 : 0.35);
    if (!instant) SFX.playSwitch();
    this.updateWeaponHud();
  }
  toggleAim(on, direct = false) {
    const w = this.getWeapon(this.weapon);
    if (!direct && (this.settings.toggleAim || this.settings.touchpadMode) && on) on = !this.ads;
    if (!w || !w.ads || !this.alive || this.reloadT > 0) on = false;
    this.ads = on;
    const scoped = on && !!w?.scope;
    if (scoped !== this.scoped) {
      this.scoped = scoped;
      if (scoped) SFX.playScope();
      const ov = $('scope-overlay');
      ov.classList.toggle('hidden', !scoped);
      ov.classList.toggle('thermal', !!(scoped && w.thermalScope));
      $('crosshair').classList.toggle('hidden', scoped);
    }
  }
  startReload() {
    const w = this.getWeapon(this.weapon), a = this.ammo[this.weapon];
    if (w.melee || this.reloadT > 0 || a.mag >= w.mag || a.reserve <= 0 || !this.alive) return;
    this.toggleAim(false, true);
    this.reloadT = w.reload;
    SFX.playReload(this.weapon);
  }
  finishReload() {
    const w = this.getWeapon(this.weapon), a = this.ammo[this.weapon];
    const need = w.mag - a.mag, take = Math.min(need, a.reserve);
    a.mag += take; a.reserve -= take;
    this.updateWeaponHud();
  }
  fire() {
    const w = this.getWeapon(this.weapon);
    if (this.fireCd > 0 || this.reloadT > 0 || this.switchT > 0 || !this.alive) return;
    const semiReady = this.triggerPulled || this.fireBufT > 0;
    if (!w.auto && !semiReady) return;
    this.triggerPulled = false;
    this.fireBufT = 0;
    const camPos = this.camera.getWorldPosition(new THREE.Vector3());
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);

    if (w.melee) {
      this.fireCd = w.interval; this.swingT = w.key === 'karambit' ? 0.28 : 0.35;
      SFX.playShot(this.weapon);
      const hit = this.castShot(camPos, fwd, w.range);
      if (hit && hit.playerId) this.net.send({ t: 'hit', target: hit.playerId, w: this.weapon, head: hit.head });
      else if (hit) this.addImpact(hit.point, hit.normal, this.sparkMat, 4);
      return;
    }
    const a = this.ammo[this.weapon];
    if (a.mag <= 0) { SFX.playEmpty(); this.fireCd = 0.25; this.startReload(); return; }
    a.mag--; this.fireCd = w.interval;
    // spread (reflects optics, suppressor, heavy barrel, foregrip, and laser!)
    const horizSpeed = Math.hypot(this.body.vel.x, this.body.vel.z);
    let spread = this.ads ? w.adsSpread : w.spread;
    spread += Math.min(1, horizSpeed / 6) * w.moveSpread * (this.ads ? 0.5 : 1);
    if (!this.body.onGround) spread += w.airSpread;
    if (this.crouch) spread *= 0.7;
    if (w.auto) spread += Math.min(this.kick, 1) * 0.02;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const ang = Math.random() * Math.PI * 2, rad = Math.sqrt(Math.random()) * spread;
    const dir = fwd.clone().addScaledVector(right, Math.cos(ang) * rad).addScaledVector(up, Math.sin(ang) * rad).normalize();
    const hit = this.castShot(camPos, dir, w.range);
    const end = hit ? hit.point : camPos.clone().addScaledVector(dir, w.range);
    if (hit && hit.playerId) {
      this.net.send({ t: 'hit', target: hit.playerId, w: this.weapon, head: hit.head });
      this.addImpact(hit.point, null, this.bloodMat, 8);
    } else if (hit) {
      this.addDecal(hit.point, hit.normal);
      this.addImpact(hit.point, hit.normal, this.dustMat, 6);
    }
    // visuals (suppressor hides muzzle flash & uses stealthier tracers!)
    const vm = this.viewModels[this.weapon];
    const muzzle = vm.userData.muzzle.getWorldPosition(new THREE.Vector3());
    const tracerFrom = this.scoped ? camPos.clone().addScaledVector(fwd, 0.5).add(new THREE.Vector3(0, -0.1, 0)) : muzzle;
    if (!w.suppressed && (w.scope || this.weapon === 'deagle' || Math.random() < 0.6)) this.addTracer(tracerFrom, end);
    if (!this.scoped && !w.suppressed) {
      this.flashSprite.position.copy(muzzle); this.flashSprite.visible = true; this.flashSprite.material.rotation = Math.random() * 6;
      this.flashLight.position.copy(muzzle); this.flashLight.intensity = w.scope ? 9 : 6; this.flashT = 0.05;
    }
    this.net.send({ t: 'shot', w: this.weapon, sup: w.suppressed ? 1 : 0, o: muzzle.toArray().map((n) => +n.toFixed(2)), e: end.toArray().map((n) => +n.toFixed(2)) });
    SFX.playShot(this.weapon, 0, 0, w.suppressed);
    // recoil (reflects compensator, suppressor, vertical/angled grip!)
    const rec = w.recoil * (this.ads ? 0.65 : 1) * (this.crouch ? 0.8 : 1);
    this.pitch = Math.min(1.55, this.pitch + rec);
    this.yaw += (Math.random() - 0.5) * rec * 0.8;
    const kickBase = this.weapon === 'barrett' ? 1.25 : this.weapon === 'sniper' ? 1.0 : this.weapon === 'deagle' ? 0.72 : 0.35;
    const kickScale = w.recoil / (WEAPONS[this.weapon]?.recoil || w.recoil);
    this.kick = Math.min(this.kick + kickBase * kickScale, 1.6);
    if (w.bolt) {
      setTimeout(() => this.toggleAim(false, true), 120);
      SFX.playBoltCycle();
    }
    if (a.mag === 0 && a.reserve > 0) setTimeout(() => { if (this.weapon === w.key) this.startReload(); }, 300);
    this.updateWeaponHud();
  }
  castShot(origin, dir, range) {
    this.raycaster.set(origin, dir);
    this.raycaster.far = range;
    const hitboxes = [];
    for (const r of this.remotes.values()) if (r.alive) hitboxes.push(...r.char.userData.hitboxes);
    const pHits = this.raycaster.intersectObjects(hitboxes, false);
    const wHits = this.raycaster.intersectObjects(this.map.solids, false);
    const pH = pHits[0], wH = wHits[0];
    if (pH && (!wH || pH.distance < wH.distance)) {
      return { point: pH.point, playerId: pH.object.userData.playerId, head: pH.object.userData.part === 'head' };
    }
    if (wH) {
      const n = wH.face ? wH.face.normal.clone().transformDirection(wH.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
      return { point: wH.point, normal: n };
    }
    return null;
  }

  // ------------------------------------------------------------------ effects
  addTracer(a, b) {
    const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
    const line = new THREE.Line(geo, this.tracerMat.clone());
    this.scene.add(line);
    this.tracers.push({ line, t: 0.07 });
  }
  addImpact(point, normal, material, n) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.partGeo, material);
      m.position.copy(point);
      const v = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3);
      if (normal) v.addScaledVector(normal, 2.5);
      this.scene.add(m);
      this.particles.push({ m, v, t: 0.35 + Math.random() * 0.25 });
    }
  }
  addDecal(point, normal) {
    const d = new THREE.Mesh(this.decalGeo, this.decalMat);
    d.position.copy(point).addScaledVector(normal, 0.01);
    d.lookAt(point.clone().add(normal));
    this.scene.add(d);
    this.decals.push(d);
    if (this.decals.length > 80) this.scene.remove(this.decals.shift());
  }
  updateEffects(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i]; tr.t -= dt;
      tr.line.material.opacity = Math.max(0, tr.t / 0.07);
      if (tr.t <= 0) { this.scene.remove(tr.line); tr.line.geometry.dispose(); tr.line.material.dispose(); this.tracers.splice(i, 1); }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.t -= dt;
      p.v.y -= 12 * dt; p.m.position.addScaledVector(p.v, dt);
      p.m.scale.setScalar(Math.max(0.1, p.t * 2));
      if (p.t <= 0) { this.scene.remove(p.m); this.particles.splice(i, 1); }
    }
    this.flashT -= dt;
    if (this.flashT <= 0) { this.flashSprite.visible = false; this.flashLight.intensity = 0; }
    for (let i = this.remoteFlashes.length - 1; i >= 0; i--) {
      const f = this.remoteFlashes[i];
      if (!f.sprite) {
        f.sprite = new THREE.Sprite(this.flashSprite.material); f.sprite.scale.set(0.5, 0.5, 1);
        f.sprite.position.copy(f.pos); this.scene.add(f.sprite);
      }
      f.t -= dt;
      if (f.t <= 0) { this.scene.remove(f.sprite); this.remoteFlashes.splice(i, 1); }
    }
  }

  // ------------------------------------------------------------------ minimap
  buildMinimap() {
    const c = $('minimap'); const size = 180; c.width = c.height = size;
    this.mm = c.getContext('2d');
    const bg = document.createElement('canvas'); bg.width = bg.height = size;
    const g = bg.getContext('2d');
    const S = this.map.bounds; this.mmScale = size / (S * 2 + 4);
    g.fillStyle = 'rgba(40,32,20,0.85)'; g.fillRect(0, 0, size, size);
    g.fillStyle = 'rgba(200,180,140,0.9)';
    for (const col of this.map.colliders) {
      const b = col.box;
      if (b.max.y < 0.9) continue;
      g.fillRect((b.min.x + S + 2) * this.mmScale, (b.min.z + S + 2) * this.mmScale, Math.max(1, (b.max.x - b.min.x) * this.mmScale), Math.max(1, (b.max.z - b.min.z) * this.mmScale));
    }
    this.mmBg = bg;
  }
  drawMinimap() {
    const g = this.mm, S = this.map.bounds, k = this.mmScale;
    g.drawImage(this.mmBg, 0, 0);
    const toMM = (x, z) => [(x + S + 2) * k, (z + S + 2) * k];
    for (const r of this.remotes.values()) {
      if (!r.alive || r.seenT <= 0) continue;
      const [x, y] = toMM(r.char.position.x, r.char.position.z);
      g.fillStyle = `rgba(255,60,50,${Math.min(1, r.seenT)})`;
      g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
    }
    const [px, py] = toMM(this.body.pos.x, this.body.pos.z);
    g.save(); g.translate(px, py); g.rotate(-this.yaw);
    g.fillStyle = '#3cf0a0'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 2); g.lineTo(-5, 5); g.closePath(); g.fill();
    g.restore();
  }

  // ------------------------------------------------------------------ HUD
  updateWeaponHud() {
    const w = this.getWeapon(this.weapon), a = this.ammo[this.weapon] || { mag: 0, reserve: 0 };
    $('weapon-name').textContent = w.name;
    const modsEl = $('weapon-mods');
    if (modsEl) {
      const badges = getAttachmentBadges(this.weapon, this.attachments);
      modsEl.textContent = badges.length ? badges.join(' · ') : '';
      modsEl.classList.toggle('hidden', badges.length === 0);
    }
    $('ammo-mag').textContent = w.melee ? '∞' : a.mag;
    $('ammo-res').textContent = w.melee ? '' : `/ ${a.reserve}`;
    $('ammo-mag').classList.toggle('low', !w.melee && a.mag <= Math.ceil(w.mag * 0.25));
    document.querySelectorAll('.wslot').forEach((el) => el.classList.toggle('active', el.dataset.w === this.weapon));
  }
  updateHud(dt) {
    $('hp-text').textContent = Math.max(0, Math.ceil(this.hp));
    $('hp-fill').style.width = `${Math.max(0, this.hp)}%`;
    $('hp-fill').className = this.hp < 35 ? 'low' : '';
    const t = Math.max(0, this.timeLeft || 0);
    const mm = Math.floor(t / 60000), ss = Math.floor((t % 60000) / 1000);
    $('timer').textContent = `${mm}:${ss.toString().padStart(2, '0')}`;
    const me = this.players.get(this.myId);
    const sorted = [...this.players.values()].sort((a, b) => (b.kills || 0) - (a.kills || 0));
    const lead = sorted[0];
    $('score-me').textContent = me ? me.kills || 0 : 0;
    $('score-lead').textContent = lead ? lead.kills || 0 : 0;
    $('score-limit').textContent = this.scoreLimit;
    const w = this.getWeapon(this.weapon);
    if (this.reloadT > 0) {
      $('reload-bar').classList.remove('hidden');
      $('reload-fill').style.width = `${(1 - this.reloadT / w.reload) * 100}%`;
    } else $('reload-bar').classList.add('hidden');
    // dynamic crosshair gap
    const speed = Math.hypot(this.body.vel.x, this.body.vel.z);
    const gap = 5 + (w.melee ? 0 : (speed / 6) * 10 + (this.body.onGround ? 0 : 12) + this.kick * 10) * (this.ads ? 0.3 : w.laser ? 0.72 : 1);
    $('crosshair').style.setProperty('--gap', `${gap}px`);
    $('crosshair').style.opacity = this.ads && !w.scope ? (w.att?.optic && w.att.optic !== 'stock' ? 0.12 : 0.25) : 1;
    if (this.settings.showFps) {
      this.fpsAcc = (this.fpsAcc || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
      if (this.fpsAcc > 0.5) { $('fps').textContent = `${Math.round(this.fpsN / this.fpsAcc)} FPS`; this.fpsAcc = 0; this.fpsN = 0; }
    }
    if (!this.alive) {
      this.respawnCountdown = Math.max(0, this.respawnCountdown - dt);
      $('death-timer').textContent = `Respawning in ${this.respawnCountdown.toFixed(1)}s`;
    }
  }
  renderScoreboard() {
    const rows = [...this.players.values()].sort((a, b) => (b.kills || 0) - (a.kills || 0) || (a.deaths || 0) - (b.deaths || 0));
    $('sb-body').innerHTML = rows.map((p, i) => `<tr class="${p.id === this.myId ? 'me' : ''}"><td>${i + 1}</td><td>${escapeHtml(p.name)}</td><td>${p.kills || 0}</td><td>${p.deaths || 0}</td><td>${((p.kills || 0) / Math.max(1, p.deaths || 0)).toFixed(2)}</td></tr>`).join('');
    $('sb-title').textContent = this.opts.lobby.name + ' · Free For All · First to ' + this.scoreLimit;
  }

  applySettings(s) {
    this.settings = s;
    this.baseFov = s.fov;
    SFX.setVolume(s.volume);
    $('fps').classList.toggle('hidden', !s.showFps);
    document.documentElement.style.setProperty('--xhair', s.crosshairColor);
    this.updateAimHint();
  }

  // ------------------------------------------------------------------ main loop
  start() {
    this.running = true;
    $('game-root').classList.remove('hidden');
    this.applySettings(this.settings);
    this.updateWeaponHud();
    this.addChat('SERVER', this.mode === 'online' ? `Match started in ${this.opts.lobby.name}. First to ${this.scoreLimit} kills wins!` : `Practice started vs ${this.players.size - 1} bots. Good luck!`);
    this.setPaused(false);
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      this.touchMode = true;
      $('touch-controls')?.classList.remove('hidden');
    } else {
      this.requestLock();
    }
    this.updateAimHint();
    clearTimeout(this.startHintTimer);
    this.startHintTimer = setTimeout(() => { this.startHintActive = false; this.updateAimHint(); }, 5500);
    this.clock = new THREE.Clock();
    const loop = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const raw = this.clock.getDelta();
      const dt = Math.min(0.05, raw);
      const timerDt = Math.min(0.5, raw);
      this.update(dt, timerDt);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }
  update(dt, timerDt = dt) {
    if (this.net.update) this.net.update(dt);
    if (this.alive) this.updatePlayer(dt, timerDt);
    else this.updateDead(dt);
    this.updateCamera(dt);
    this.updateViewModel(dt);
    this.updateRemotes(dt);
    this.updateEffects(dt);
    this.updateHud(timerDt);
    this.drawMinimap();
    // send state
    this.sendAcc += timerDt;
    if (this.sendAcc >= 1 / SEND_HZ) {
      this.sendAcc = 0;
      const p = this.body.pos;
      this.net.send({ t: 'state', x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), ry: +this.yaw.toFixed(3), px: +this.pitch.toFixed(3), w: this.weapon, m: Math.hypot(this.body.vel.x, this.body.vel.z) > 0.5, c: this.crouch });
    }
  }
  updatePlayer(dt, timerDt = dt) {
    const k = this.keys;
    const w = this.getWeapon(this.weapon);
    // keyboard arrow look + unlocked touchpad edge-panning for full 360° turning
    if (this.isActive()) {
      const turnRate = 2.2 * (this.scoped ? this.settings.scopeSens : 1);
      const inv = this.settings.invertY ? -1 : 1;
      if (k.ArrowLeft) this.yaw += turnRate * dt;
      if (k.ArrowRight) this.yaw -= turnRate * dt;
      if (k.ArrowUp) this.pitch = Math.min(1.55, this.pitch + turnRate * 0.75 * dt * inv);
      if (k.ArrowDown) this.pitch = Math.max(-1.55, this.pitch - turnRate * 0.75 * dt * inv);
      if (!this.locked && !this.touchMode && this.cursorX != null && performance.now() - this.lastCursorMoveAt < 2500) {
        const edge = 36;
        const vw = window.innerWidth || 1280;
        const edgeSpeed = 2.35 * this.settings.sensitivity * (this.scoped ? this.settings.scopeSens : 1);
        if (this.cursorX < edge) this.yaw += edgeSpeed * (1 - this.cursorX / edge) * dt;
        else if (this.cursorX > vw - edge) this.yaw -= edgeSpeed * (1 - (vw - this.cursorX) / edge) * dt;
      }
    }
    // crouch
    const wantCrouch = !!(k.KeyC || k.ControlLeft);
    if (wantCrouch) this.crouch = true;
    else if (this.crouch && canStand(this.body, this.map.colliders)) this.crouch = false;
    this.body.height = this.crouch ? CROUCH_HEIGHT : STAND_HEIGHT;
    // movement (keyboard + optional touch joystick)
    let fx = this.touchMove ? this.touchMove.x : 0;
    let fz = this.touchMove ? this.touchMove.y : 0;
    if (k.KeyW) fz -= 1; if (k.KeyS) fz += 1; if (k.KeyA) fx -= 1; if (k.KeyD) fx += 1;
    const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
    const sprint = !!k.ShiftLeft && fz < 0 && !this.crouch && !this.ads;
    let speed = 6.0 * w.speed;
    if (sprint) speed *= 1.4;
    if (this.crouch) speed *= 0.5;
    if (this.ads) speed *= this.scoped ? 0.45 : 0.65;
    if (k.AltLeft) speed *= 0.5; // walk (quiet)
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = (fx * cos + fz * sin) * speed, wz = (-fx * sin + fz * cos) * speed;
    const accel = this.body.onGround ? 14 : 2.5;
    this.body.vel.x += (wx - this.body.vel.x) * Math.min(1, accel * dt);
    this.body.vel.z += (wz - this.body.vel.z) * Math.min(1, accel * dt);
    if (k.Space && this.body.onGround) { this.body.vel.y = 7.2; this.body.onGround = false; }
    const wasGround = this.body.onGround, fallV = this.body.vel.y;
    stepBody(this.body, this.body.vel.x * dt, this.body.vel.z * dt, dt, this.map.colliders, this.map.bounds);
    if (!wasGround && this.body.onGround && fallV < -6) { SFX.playJumpLand(); this.kick += 0.2; }
    // footsteps
    const hs = Math.hypot(this.body.vel.x, this.body.vel.z);
    if (this.body.onGround && hs > 1) {
      this.stepDist += hs * dt; this.bobT += dt * hs * 1.6;
      if (this.stepDist > (sprint ? 2.6 : 2.1)) { this.stepDist = 0; if (!this.crouch && !k.AltLeft) SFX.playStep(); }
    }
    // timers (real wall-clock delta so reloads never stall at low FPS)
    this.fireCd -= timerDt; this.switchT = Math.max(0, this.switchT - timerDt); this.swingT = Math.max(0, this.swingT - timerDt);
    this.fireBufT = Math.max(0, (this.fireBufT || 0) - timerDt);
    if (this.reloadT > 0) { this.reloadT -= timerDt; if (this.reloadT <= 0) { this.reloadT = 0; this.finishReload(); } }
    if ((this.mouseDown || this.keyFireDown || this.triggerPulled || this.fireBufT > 0) && this.isActive()) this.fire();
    this.triggerPulled = false;
    if (sprint && this.ads) this.toggleAim(false, true);
  }
  updateDead(dt) {
    this.deathT += dt;
    this.body.vel.set(0, this.body.vel.y, 0);
    stepBody(this.body, 0, 0, dt, this.map.colliders, this.map.bounds);
  }
  updateCamera(dt) {
    const targetEye = this.alive ? (this.crouch ? 1.1 : 1.6) : 0.4;
    this.eyeH += (targetEye - this.eyeH) * Math.min(1, dt * (this.alive ? 12 : 4));
    this.camera.position.set(this.body.pos.x, this.body.pos.y + this.eyeH, this.body.pos.z);
    let roll = 0;
    if (!this.alive) {
      roll = Math.min(1, this.deathT * 2) * 0.5;
      // look at killer
      const r = this.remotes.get(this.killerId);
      if (r) {
        const dx = r.char.position.x - this.body.pos.x, dz = r.char.position.z - this.body.pos.z;
        const want = Math.atan2(-dx, -dz);
        const da = ((want - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        this.yaw += da * Math.min(1, dt * 3);
      }
    }
    this.camShake = Math.max(0, (this.camShake || 0) - dt * 0.2);
    const sh = this.camShake;
    this.camera.rotation.set(this.pitch + (Math.random() - 0.5) * sh, this.yaw + (Math.random() - 0.5) * sh, roll, 'YXZ');
    // FOV for ADS / scope
    const w = this.getWeapon(this.weapon);
    const base = this.settings.fov;
    const target = this.scoped ? w.scopeFov : this.ads ? base * (w.adsFov || 0.8) : (this.keys.ShiftLeft && this.alive && Math.hypot(this.body.vel.x, this.body.vel.z) > 6 ? base + 6 : base);
    this.camera.fov += (target - this.camera.fov) * Math.min(1, dt * (this.scoped ? 30 : w.adsSpeed || 14));
    this.camera.updateProjectionMatrix();
  }
  updateViewModel(dt) {
    const w = this.getWeapon(this.weapon);
    const vm = this.viewModels[this.weapon];
    if (!vm) return;
    this.adsAmt += ((this.ads ? 1 : 0) - this.adsAmt) * Math.min(1, dt * (w.adsSpeed || 14));
    vm.visible = !this.scoped;
    if (vm.userData.gun?.userData?.laserBeam) {
      vm.userData.gun.userData.laserBeam.visible = !this.scoped && this.alive;
    }
    const base = new THREE.Vector3().fromArray(w.vm);
    if (w.ads) base.lerp(new THREE.Vector3().fromArray(w.ads), this.adsAmt);
    // bob
    const hs = Math.hypot(this.body.vel.x, this.body.vel.z);
    const bobAmt = Math.min(1, hs / 6) * (this.body.onGround ? 1 : 0.2) * (1 - this.adsAmt * 0.85);
    base.x += Math.sin(this.bobT) * 0.012 * bobAmt;
    base.y += -Math.abs(Math.cos(this.bobT)) * 0.012 * bobAmt;
    // idle breathing
    const tt = performance.now() / 1000;
    base.y += Math.sin(tt * 1.6) * 0.002 * (1 - this.adsAmt);
    // sway
    this.sway.multiplyScalar(Math.max(0, 1 - dt * 8));
    base.x -= this.sway.x * (1 - this.adsAmt * 0.8);
    base.y += this.sway.y * (1 - this.adsAmt * 0.8);
    // recoil kick
    this.kick = Math.max(0, this.kick - dt * (w.scope ? 2.4 : this.weapon === 'deagle' ? 4.2 : 6));
    base.z += this.kick * 0.04;
    let rx = this.kick * 0.12, ry = 0, rz = 0;
    // bolt cycle tilt on bolt-action sniper
    if (w.bolt && this.fireCd > 0.2 && this.fireCd < 1.05 && this.reloadT <= 0) {
      const bp = Math.sin(((this.fireCd - 0.2) / 0.85) * Math.PI);
      rz += bp * 0.28; rx += bp * 0.12;
    }
    // reload animation
    const mag = vm.userData.gun.getObjectByName('mag');
    if (this.reloadT > 0) {
      const p = 1 - this.reloadT / w.reload;
      const s = Math.sin(Math.min(1, p) * Math.PI);
      rx -= s * 0.5; rz += s * 0.4; base.y -= s * 0.08;
      if (mag) mag.position.y = p > 0.2 && p < 0.6 ? -0.15 : 0;
    } else if (mag) {
      mag.position.y = 0;
    }
    // switch (draw) animation (Karambit gets a sleek ring-spin draw!)
    if (this.switchT > 0) {
      const s = this.switchT / 0.4;
      base.y -= s * 0.22;
      if (this.weapon === 'karambit') rz += s * Math.PI * 2;
      else rx -= s * 0.8;
    }
    // melee slash (Karambit = fast horizontal sweeping claw arc)
    if (this.swingT > 0) {
      const dur = this.weapon === 'karambit' ? 0.28 : 0.35;
      const s = Math.sin((1 - this.swingT / dur) * Math.PI);
      if (this.weapon === 'karambit') {
        ry += s * 1.35; rz -= s * 0.7; base.x -= s * 0.16; base.z -= s * 0.10;
      } else {
        ry += s * 0.9; rx -= s * 0.4; base.x -= s * 0.12; base.z -= s * 0.12;
      }
    }
    // sprint pose
    if (this.keys.ShiftLeft && hs > 6.5 && this.alive) { ry += 0.5; rx -= 0.25; base.x -= 0.03; }
    vm.position.lerp(base, Math.min(1, dt * 25));
    vm.rotation.x += (rx - vm.rotation.x) * Math.min(1, dt * 20);
    vm.rotation.y += (ry - vm.rotation.y) * Math.min(1, dt * 20);
    vm.rotation.z += (rz - vm.rotation.z) * Math.min(1, dt * 20);
    if (this.flashSprite.visible && !this.scoped) this.flashSprite.position.copy(vm.userData.muzzle.getWorldPosition(new THREE.Vector3()));
  }
  updateRemotes(dt) {
    for (const r of this.remotes.values()) {
      const c = r.char;
      c.position.lerp(r.target, Math.min(1, dt * 14));
      const da = ((r.ry - c.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      c.rotation.y += da * Math.min(1, dt * 14);
      r.seenT = Math.max(0, r.seenT - dt);
      if (r.alive) {
        animateCharacter(c, dt, r.moving, r.px, r.crouch);
        if (r.moving && !r.crouch) {
          r.stepT -= dt;
          if (r.stepT <= 0) {
            r.stepT = 0.38;
            const d = c.position.distanceTo(this.body.pos);
            if (d < 25) SFX.playStep(Math.max(1, d), this.panFor(c.position));
          }
        }
      } else {
        r.deathT += dt;
        c.rotation.x = -Math.min(1, r.deathT * 3) * Math.PI / 2;
        if (r.deathT > 2.5) c.visible = false;
      }
      r.tag.visible = r.alive && this.settings.nameTags !== false;
    }
  }

  leave() {
    if (this.left) return;
    this.left = true;
    this.destroy();
    this.opts.onLeave && this.opts.onLeave();
  }
  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.hintHideTimer);
    clearTimeout(this.startHintTimer);
    for (const u of this.unsubs) u();
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mouseleave', this.onMouseLeave);
    document.removeEventListener('mousedown', this.onMouseDown);
    document.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('pointerlockerror', this.onLockError);
    document.removeEventListener('contextmenu', this.onContext);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    if (this.slotClicks) for (const [el, fn] of this.slotClicks) el.removeEventListener('mousedown', fn);
    this.canvas.removeEventListener('touchstart', this.onTouchStart);
    this.canvas.removeEventListener('touchmove', this.onTouchMove);
    this.canvas.removeEventListener('touchend', this.onTouchEnd);
    this.canvas.removeEventListener('touchcancel', this.onTouchEnd);
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch {}
    if (this.scene.environment) { try { this.scene.environment.dispose(); } catch {} this.scene.environment = null; }
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.renderer.dispose();
    try { this.renderer.forceContextLoss?.(); } catch {}
    for (const id of ['scoreboard', 'pause-menu', 'gameover', 'death-screen', 'scope-overlay', 'chat-input-wrap', 'aim-hint', 'touch-controls', 'ingame-settings', 'ingame-loadout']) $(id)?.classList.add('hidden');
    $('scope-overlay')?.classList.remove('thermal');
    $('crosshair').classList.remove('hidden');
    $('killfeed').innerHTML = ''; $('chat-log').innerHTML = ''; $('dmg-indicators').innerHTML = '';
    $('game-root').classList.add('hidden');
  }
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
