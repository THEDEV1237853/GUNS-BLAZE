// Networking: WebSocket client + P2P lobbies + offline LocalServer (practice vs bots) with the same protocol
import * as THREE from '../vendor/three.module.min.js';
import { stepBody, STAND_HEIGHT } from './physics.js?v=10';
import { SKINS } from './models.js?v=10';

class Emitter {
  constructor() { this.handlers = new Map(); }
  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(fn);
    return () => this.handlers.get(type).delete(fn);
  }
  emit(msg) {
    const set = this.handlers.get(msg.t);
    if (set) for (const fn of [...set]) fn(msg);
    const any = this.handlers.get('*');
    if (any) for (const fn of [...any]) fn(msg);
  }
}

export class NetClient extends Emitter {
  constructor() { super(); this.ws = null; this.id = null; this.connected = false; }
  connect(customUrl) {
    return new Promise((resolve, reject) => {
      if (this.ws) { try { this.ws.close(); } catch {} }
      let url = customUrl && customUrl.trim();
      if (!url) {
        const proto = location.protocol === 'https:' ? 'wss' : 'ws';
        url = `${proto}://${location.host}`;
      } else if (!/^wss?:\/\//i.test(url)) {
        url = (url.startsWith('localhost') || url.startsWith('127.')) ? `ws://${url}` : `wss://${url}`;
      }
      let settled = false;
      let ws;
      try { ws = new WebSocket(url); } catch (err) { return reject(err); }
      this.ws = ws;
      const timer = setTimeout(() => { if (!settled) { settled = true; try { ws.close(); } catch {} reject(new Error('Connection timed out')); } }, 4500);
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.t === 'welcome' && !settled) { settled = true; this.id = msg.id; this.connected = true; clearTimeout(timer); resolve(this); }
        this.emit(msg);
      };
      ws.onerror = () => { if (!settled) { settled = true; clearTimeout(timer); reject(new Error('Could not connect to server')); } };
      ws.onclose = () => {
        const was = this.connected;
        this.connected = false;
        if (!settled) { settled = true; clearTimeout(timer); reject(new Error('Server closed connection')); }
        else if (was) this.emit({ t: 'disconnected' });
      };
    });
  }
  send(msg) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg)); }
  close() { if (this.ws) { const w = this.ws; this.ws = null; this.connected = false; w.close(); } }
}

// Lazy-load PeerJS only if P2P multiplayer is used (e.g. on static GitHub Pages)
let peerJsPromise = null;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => (window.Peer ? resolve(window.Peer) : reject(new Error('PeerJS did not initialize')));
    s.onerror = () => { s.remove(); reject(new Error('Failed to load ' + src)); };
    document.head.appendChild(s);
  });
}
function loadPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (!peerJsPromise) {
    peerJsPromise = loadScript('./vendor/peerjs.min.js')
      .catch(() => loadScript('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'))
      .catch(() => loadScript('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'))
      .catch((err) => { peerJsPromise = null; throw err; });
  }
  return peerJsPromise;
}

const PEER_OPTS = {
  secure: location.protocol === 'https:',
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  },
};
const P2P_PREFIX = 'gunsblaze-room-';
const P2P_WEAPONS = {
  rifle: { damage: 28, head: 2.2, interval: 0.10 },
  m4a1: { damage: 24, head: 2.1, interval: 0.085 },
  glock: { damage: 24, head: 2.0, interval: 0.14 },
  deagle: { damage: 54, head: 2.2, interval: 0.34 },
  knife: { damage: 55, head: 1.0, interval: 0.45 },
  karambit: { damage: 48, head: 1.0, interval: 0.32 },
  sniper: { damage: 100, head: 2.5, interval: 1.30 },
  barrett: { damage: 120, head: 2.5, interval: 0.95 },
};

export class PeerHostNet extends Emitter {
  constructor() {
    super();
    this.id = 1;
    this.nextId = 2;
    this.connected = false;
    this.players = new Map();
    this.conns = new Map();
    this.code = '';
    this.lobby = null;
    this.snapTimer = null;
    this.endTimer = null;
  }
  async host({ name, skin, lobbyName, max, scoreLimit, timeLimit, password }) {
    const Peer = await loadPeerJS();
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    this.code = Array.from({ length: 6 }, () => chars[(Math.random() * chars.length) | 0]).join('');
    await new Promise((resolve, reject) => {
      this.peer = new Peer(P2P_PREFIX + this.code, PEER_OPTS);
      const timer = setTimeout(() => reject(new Error('P2P signaling server timed out (0.peerjs.com may be blocked) — use Practice vs Bots or a custom server URL')), 8000);
      this.peer.on('open', () => { clearTimeout(timer); resolve(); });
      this.peer.on('error', (err) => { clearTimeout(timer); reject(new Error(err?.message || 'P2P error')); });
    });
    this.connected = true;
    this.lobby = {
      id: this.code, code: this.code, name: lobbyName || `${name}'s Lobby`, hostId: 1,
      max: max || 8, scoreLimit: scoreLimit || 25, timeLimit: timeLimit || 10,
      password: password || '', status: 'waiting', endTime: 0,
    };
    this.players.set(1, { id: 1, name, skin, hp: 100, alive: true, kills: 0, deaths: 0, state: null, lastHit: {} });
    this.peer.on('connection', (conn) => this.acceptGuest(conn));
    this.snapTimer = setInterval(() => this.tick(), 50);
    const info = this.lobbyInfo();
    this.emit({ t: 'lobbyJoined', lobby: info });
    return this;
  }
  lobbyInfo() {
    return {
      ...this.lobby,
      players: [...this.players.values()].map(({ id, name, skin, kills, deaths, alive, hp }) => ({ id, name, skin, kills, deaths, alive, hp })),
    };
  }
  sendTo(id, msg) {
    if (id === 1) this.emit(msg);
    else { const c = this.conns.get(id); if (c && c.open) c.send(msg); }
  }
  broadcast(msg, exceptId) {
    for (const id of this.players.keys()) if (id !== exceptId) this.sendTo(id, msg);
  }
  acceptGuest(conn) {
    let pid = null;
    conn.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'p2pJoin') {
        if (this.players.size >= this.lobby.max) { conn.send({ t: 'error', msg: 'Lobby is full' }); setTimeout(() => conn.close(), 200); return; }
        if (this.lobby.password && this.lobby.password !== m.password) { conn.send({ t: 'error', msg: 'Wrong password' }); setTimeout(() => conn.close(), 200); return; }
        pid = this.nextId++;
        this.conns.set(pid, conn);
        const p = { id: pid, name: String(m.name || `Player${pid}`).slice(0, 16), skin: m.skin || 'viper', hp: 100, alive: true, kills: 0, deaths: 0, state: null, lastHit: {} };
        this.players.set(pid, p);
        conn.send({ t: 'welcome', id: pid });
        conn.send({ t: 'lobbyJoined', lobby: this.lobbyInfo() });
        this.broadcast({ t: 'chat', name: 'SERVER', text: `${p.name} joined the lobby` }, pid);
        this.broadcast({ t: 'lobbyUpdate', lobby: this.lobbyInfo() });
        if (this.lobby.status === 'playing') conn.send({ t: 'gameStart', lobby: this.lobbyInfo() });
        return;
      }
      if (pid) this.handle(pid, m);
    });
    conn.on('close', () => {
      if (!pid || !this.players.has(pid)) return;
      const p = this.players.get(pid);
      clearTimeout(p.respawnTimer);
      this.players.delete(pid); this.conns.delete(pid);
      this.broadcast({ t: 'chat', name: 'SERVER', text: `${p.name} left the lobby` });
      this.broadcast({ t: 'lobbyUpdate', lobby: this.lobbyInfo() });
    });
  }
  send(msg) { this.handle(1, msg); }
  handle(id, m) {
    const c = this.players.get(id); if (!c) return;
    switch (m.t) {
      case 'start':
        if (id === 1 && this.lobby.status === 'waiting') {
          this.lobby.status = 'playing';
          this.lobby.endTime = Date.now() + this.lobby.timeLimit * 60000;
          for (const p of this.players.values()) { p.hp = 100; p.alive = true; p.kills = 0; p.deaths = 0; p.state = null; }
          this.broadcast({ t: 'gameStart', lobby: this.lobbyInfo() });
        }
        break;
      case 'state':
        if (this.lobby.status === 'playing') c.state = [+m.x || 0, +m.y || 0, +m.z || 0, +m.ry || 0, +m.px || 0, String(m.w || 'rifle').slice(0, 12), m.m ? 1 : 0, m.c ? 1 : 0];
        break;
      case 'shot':
        if (this.lobby.status === 'playing' && c.alive) this.broadcast({ t: 'shot', id, w: m.w, sup: m.sup ? 1 : 0, o: m.o, e: m.e }, id);
        break;
      case 'hit': {
        if (this.lobby.status !== 'playing' || !c.alive) return;
        const target = this.players.get(m.target), w = P2P_WEAPONS[m.w];
        if (!target || !w || !target.alive || target.id === id) return;
        const now = Date.now();
        if (now - (c.lastHit[m.w] || 0) < w.interval * 600) return;
        c.lastHit[m.w] = now;
        target.hp -= Math.round(w.damage * (m.head ? w.head : 1));
        const killed = target.hp <= 0;
        this.sendTo(target.id, { t: 'dmg', hp: Math.max(0, target.hp), from: id, w: m.w });
        this.sendTo(id, { t: 'hitConfirm', target: target.id, head: !!m.head, kill: killed });
        if (killed) {
          target.hp = 0; target.alive = false; target.deaths++; c.kills++;
          this.broadcast({ t: 'kill', killer: id, victim: target.id, w: m.w, head: !!m.head, kName: c.name, vName: target.name });
          target.respawnTimer = setTimeout(() => {
            if (!this.players.has(target.id) || this.lobby.status !== 'playing') return;
            target.hp = 100; target.alive = true;
            this.broadcast({ t: 'respawn', id: target.id });
          }, 3000);
          if (c.kills >= this.lobby.scoreLimit) this.endGame();
        }
        break;
      }
      case 'chat': {
        const text = String(m.text || '').trim().slice(0, 120);
        if (text) this.broadcast({ t: 'chat', name: c.name, text });
        break;
      }
      case 'leave':
        if (id === 1) this.close();
        break;
    }
  }
  endGame() {
    if (this.lobby.status !== 'playing') return;
    this.lobby.status = 'ended';
    const scores = [...this.players.values()].map(({ id, name, kills, deaths }) => ({ id, name, kills, deaths })).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    this.broadcast({ t: 'gameOver', scores });
    this.endTimer = setTimeout(() => {
      if (!this.connected) return;
      this.lobby.status = 'waiting';
      for (const p of this.players.values()) { p.hp = 100; p.alive = true; p.kills = 0; p.deaths = 0; }
      this.broadcast({ t: 'lobbyUpdate', lobby: this.lobbyInfo() });
    }, 10000);
  }
  tick() {
    if (!this.lobby || this.lobby.status !== 'playing') return;
    const now = Date.now();
    if (now >= this.lobby.endTime) { this.endGame(); return; }
    const p = [];
    for (const c of this.players.values()) if (c.state) p.push([c.id, ...c.state, c.alive ? 1 : 0]);
    this.broadcast({ t: 'snap', p, tl: this.lobby.endTime - now });
  }
  close() {
    this.connected = false;
    clearInterval(this.snapTimer); clearTimeout(this.endTimer);
    for (const p of this.players.values()) clearTimeout(p.respawnTimer);
    for (const c of this.conns.values()) try { c.close(); } catch {}
    if (this.peer) try { this.peer.destroy(); } catch {}
    this.conns.clear(); this.players.clear();
  }
}

export class PeerGuestNet extends Emitter {
  constructor() { super(); this.id = null; this.connected = false; this.peer = null; this.conn = null; }
  async join({ code, name, skin, password }) {
    const Peer = await loadPeerJS();
    const room = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!room) throw new Error('Enter a room code');
    await new Promise((resolve, reject) => {
      this.peer = new Peer(undefined, PEER_OPTS);
      let done = false;
      const fail = (err) => { if (!done) { done = true; clearTimeout(timer); reject(new Error(err?.message || String(err))); } };
      const timer = setTimeout(() => fail('Room not found or timed out'), 10000);
      this.peer.on('error', fail);
      this.peer.on('open', () => {
        const conn = this.peer.connect(P2P_PREFIX + room, { reliable: true });
        this.conn = conn;
        conn.on('open', () => conn.send({ t: 'p2pJoin', name, skin, password: password || '' }));
        conn.on('data', (m) => {
          if (m.t === 'welcome' && !done) { this.id = m.id; this.connected = true; done = true; clearTimeout(timer); resolve(this); }
          if (m.t === 'error' && !done) { fail(m.msg); return; }
          this.emit(m);
        });
        conn.on('close', () => {
          const was = this.connected; this.connected = false;
          if (!done) fail('Disconnected');
          else if (was) this.emit({ t: 'disconnected' });
        });
        conn.on('error', fail);
      });
    });
    return this;
  }
  send(msg) { if (this.conn && this.conn.open) this.conn.send(msg); }
  close() {
    this.connected = false;
    if (this.conn) try { this.conn.close(); } catch {}
    if (this.peer) try { this.peer.destroy(); } catch {}
  }
}

// ---------------------------------------------------------------------------
const BOT_NAMES = ['Havoc', 'Reaper', 'Nomad', 'Specter', 'Talon', 'Raptor', 'Jackal', 'Cobra', 'Wraith', 'Onyx', 'Sable'];
const BOT_WEAPONS = {
  rifle: { dmg: 28, interval: 0.11, auto: true },
  m4a1: { dmg: 24, interval: 0.095, auto: true },
  glock: { dmg: 24, interval: 0.22 },
  deagle: { dmg: 52, interval: 0.42 },
  sniper: { dmg: 100, interval: 1.6, sniper: true },
  barrett: { dmg: 115, interval: 1.35, sniper: true },
};
const BOT_POOL = ['rifle', 'm4a1', 'rifle', 'm4a1', 'sniper', 'barrett', 'deagle', 'glock'];
const DIFF = {
  easy: { acc: 0.22, react: 0.9, turn: 3, head: 0.05 },
  normal: { acc: 0.38, react: 0.55, turn: 5, head: 0.12 },
  hard: { acc: 0.55, react: 0.3, turn: 9, head: 0.22 },
};

export class LocalServer extends Emitter {
  constructor(opts) {
    super();
    this.id = 1;
    this.opts = opts; // { name, skin, bots, difficulty, scoreLimit, timeLimit }
    this.diff = DIFF[opts.difficulty] || DIFF.normal;
    this.map = null;
    this.ray = new THREE.Raycaster();
    this.status = 'playing';
    this.endTime = Date.now() + opts.timeLimit * 60000;
    this.player = { id: 1, name: opts.name, skin: opts.skin, hp: 100, alive: true, kills: 0, deaths: 0, pos: new THREE.Vector3(), moving: false };
    this.bots = [];
    const skins = Object.keys(SKINS);
    for (let i = 0; i < opts.bots; i++) {
      const w = BOT_POOL[i % BOT_POOL.length];
      this.bots.push({
        id: 100 + i, name: `[BOT] ${BOT_NAMES[i % BOT_NAMES.length]}`, skin: skins[(i + 1) % skins.length],
        hp: 100, alive: true, kills: 0, deaths: 0, weapon: w,
        body: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), onGround: true, height: STAND_HEIGHT },
        ry: 0, px: 0, wp: null, fireCd: 0, seeT: 0, target: null, losTimer: Math.random() * 0.2,
        stuckT: 0, lastPos: new THREE.Vector3(), strafe: 1, strafeT: 0, respawnAt: 0, moving: false,
      });
    }
    this.snapAcc = 0;
  }
  lobbyInfo() {
    const all = [this.player, ...this.bots];
    return {
      id: 0, name: 'Practice', hostId: 1, max: 12, scoreLimit: this.opts.scoreLimit, timeLimit: this.opts.timeLimit,
      status: this.status, endTime: this.endTime,
      players: all.map((p) => ({ id: p.id, name: p.name, skin: p.skin, kills: p.kills, deaths: p.deaths, alive: p.alive, hp: p.hp })),
    };
  }
  attachMap(map) {
    this.map = map;
    for (const b of this.bots) this.spawnBot(b);
  }
  spawnBot(b) {
    const sp = this.map.spawns;
    let best = sp[0], bestD = -1;
    for (let i = 0; i < 6; i++) {
      const s = sp[(Math.random() * sp.length) | 0];
      const d = s.distanceTo(this.player.pos);
      if (d > bestD) { bestD = d; best = s; }
    }
    b.body.pos.copy(best); b.body.vel.set(0, 0, 0);
    b.hp = 100; b.alive = true; b.wp = null; b.target = null;
  }
  send(msg) {
    // messages from the local game client
    const p = this.player;
    switch (msg.t) {
      case 'state':
        p.pos.set(msg.x, msg.y, msg.z); p.moving = !!msg.m; p.crouch = !!msg.c;
        break;
      case 'hit': {
        if (this.status !== 'playing' || !p.alive) return;
        const b = this.bots.find((x) => x.id === msg.target);
        const W = P2P_WEAPONS[msg.w];
        if (!b || !b.alive || !W) return;
        const dmg = Math.round(W.damage * (msg.head ? W.head : 1));
        b.hp -= dmg;
        b.target = p; b.seeT = Math.max(b.seeT, this.diff.react * 0.5); // turn toward attacker
        const kill = b.hp <= 0;
        this.emit({ t: 'hitConfirm', target: b.id, head: !!msg.head, kill });
        if (kill) this.kill(p, b, msg.w, msg.head);
        break;
      }
      case 'chat':
        this.emit({ t: 'chat', name: p.name, text: String(msg.text).slice(0, 120) });
        break;
    }
  }
  kill(killer, victim, w, head) {
    victim.alive = false; victim.hp = 0; victim.deaths++; killer.kills++;
    this.emit({ t: 'kill', killer: killer.id, victim: victim.id, w, head: !!head, kName: killer.name, vName: victim.name });
    const respawn = () => {
      if (this.status !== 'playing') return;
      if (victim === this.player) { victim.hp = 100; victim.alive = true; }
      else this.spawnBot(victim);
      this.emit({ t: 'respawn', id: victim.id });
    };
    setTimeout(respawn, 3000);
    if (killer.kills >= this.opts.scoreLimit) this.endGame();
  }
  endGame() {
    if (this.status !== 'playing') return;
    this.status = 'ended';
    const scores = [this.player, ...this.bots].map((p) => ({ id: p.id, name: p.name, kills: p.kills, deaths: p.deaths }))
      .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    this.emit({ t: 'gameOver', scores });
  }
  los(from, to) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const dist = dir.length(); dir.normalize();
    this.ray.set(from, dir); this.ray.far = dist;
    return this.ray.intersectObjects(this.map.solids, false).length === 0;
  }
  update(dt) {
    if (!this.map || this.status !== 'playing') return;
    if (Date.now() >= this.endTime) { this.endGame(); return; }
    const p = this.player;
    const eye = new THREE.Vector3(), tEye = new THREE.Vector3();
    const all = [p, ...this.bots];
    for (const b of this.bots) {
      if (!b.alive) continue;
      const pos = b.body.pos;
      eye.set(pos.x, pos.y + 1.6, pos.z);
      // target acquisition (throttled LOS checks)
      b.losTimer -= dt;
      if (b.losTimer <= 0) {
        b.losTimer = 0.2;
        let best = null, bestD = 90;
        for (const e of all) {
          if (e === b || !e.alive) continue;
          const ep = e === p ? p.pos : e.body.pos;
          const d = ep.distanceTo(pos);
          if (d >= bestD) continue;
          // field of view check (bots see ~220 degrees, or anyone very close)
          const ang = Math.atan2(-(ep.x - pos.x), -(ep.z - pos.z));
          let diffA = Math.abs(((ang - b.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (diffA > 1.9 && d > 8 && b.target !== e) continue;
          tEye.set(ep.x, ep.y + 1.4, ep.z);
          if (this.los(eye, tEye)) { best = e; bestD = d; }
        }
        if (best !== b.target) { b.target = best; b.seeT = 0; }
        if (!best) b.target = null;
      }
      const W = BOT_WEAPONS[b.weapon] || BOT_WEAPONS.rifle;
      let mx = 0, mz = 0, speed = W.sniper ? 4.2 : 5;
      if (b.target && b.target.alive) {
        const t = b.target; const tp = t === p ? p.pos : t.body.pos;
        const dx = tp.x - pos.x, dz = tp.z - pos.z, dist = Math.hypot(dx, dz);
        const want = Math.atan2(-dx, -dz);
        let da = ((want - b.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        b.ry += Math.sign(da) * Math.min(Math.abs(da), this.diff.turn * dt);
        b.px = Math.atan2((tp.y + 1.4) - (pos.y + 1.6), dist);
        b.seeT += dt;
        // strafe while fighting
        b.strafeT -= dt;
        if (b.strafeT <= 0) { b.strafe = Math.random() < 0.5 ? -1 : 1; b.strafeT = 0.6 + Math.random() * 1.2; if (Math.random() < 0.3) b.strafe = 0; }
        if (!W.sniper || dist < 15) {
          mx = Math.cos(b.ry) * b.strafe; mz = -Math.sin(b.ry) * b.strafe;
          if (dist > 25) { mx += -Math.sin(b.ry) * 0.7; mz += -Math.cos(b.ry) * 0.7; }
          speed *= 0.7;
        }
        b.fireCd -= dt;
        if (b.seeT > this.diff.react && Math.abs(da) < 0.25 && b.fireCd <= 0) {
          b.fireCd = W.interval * (0.9 + Math.random() * 0.5);
          if (W.auto && Math.random() < 0.15) b.fireCd += 0.6; // burst pauses
          let chance = this.diff.acc * Math.max(0.15, 1 - dist / 110);
          if (W.sniper) chance = this.diff.acc * 0.8;
          if (t === p && p.moving) chance *= 0.75;
          if (t === p && p.crouch) chance *= 0.85;
          const hit = Math.random() < chance;
          const end = new THREE.Vector3(tp.x, tp.y + 1.3, tp.z);
          if (!hit) end.add(new THREE.Vector3((Math.random() - 0.5) * 2.5, (Math.random() - 0.3) * 1.5, (Math.random() - 0.5) * 2.5));
          const origin = eye.clone().add(new THREE.Vector3(-Math.sin(b.ry) * 0.6, -0.25, -Math.cos(b.ry) * 0.6));
          if (!hit) { // extend miss past the target
            const dir = end.clone().sub(origin).normalize();
            end.copy(origin).addScaledVector(dir, dist + 15);
          }
          this.emit({ t: 'shot', id: b.id, w: b.weapon, o: origin.toArray(), e: end.toArray(), miss: !hit });
          if (hit) {
            const head = Math.random() < this.diff.head;
            const dmg = Math.round(W.dmg * (head ? 2.2 : 1));
            t.hp -= dmg;
            if (t === p) this.emit({ t: 'dmg', hp: Math.max(0, p.hp), from: b.id, w: b.weapon });
            else { t.target = b; }
            if (t.hp <= 0) { this.kill(b, t, b.weapon, head); b.target = null; }
          }
        }
      } else {
        // patrol between waypoints
        if (!b.wp || Math.hypot(b.wp.x - pos.x, b.wp.z - pos.z) < 1.5) {
          const wps = this.map.waypoints; b.wp = wps[(Math.random() * wps.length) | 0];
        }
        const dx = b.wp.x - pos.x, dz = b.wp.z - pos.z, d = Math.hypot(dx, dz) || 1;
        mx = dx / d; mz = dz / d;
        const want = Math.atan2(-dx, -dz);
        let da = ((want - b.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        b.ry += Math.sign(da) * Math.min(Math.abs(da), 6 * dt);
        b.px *= 0.9;
        b.stuckT += dt;
        if (b.stuckT > 1) {
          if (b.lastPos.distanceTo(pos) < 1.2) b.wp = this.map.waypoints[(Math.random() * this.map.waypoints.length) | 0];
          b.lastPos.copy(pos); b.stuckT = 0;
        }
      }
      const len = Math.hypot(mx, mz);
      if (len > 1) { mx /= len; mz /= len; }
      b.moving = len > 0.1;
      stepBody(b.body, mx * speed * dt, mz * speed * dt, dt, this.map.colliders, this.map.bounds);
    }
    this.snapAcc += dt;
    if (this.snapAcc >= 0.05) {
      this.snapAcc = 0;
      const ps = this.bots.map((b) => [b.id, b.body.pos.x, b.body.pos.y, b.body.pos.z, b.ry, b.px, b.weapon, b.moving ? 1 : 0, 0, b.alive ? 1 : 0]);
      this.emit({ t: 'snap', p: ps, tl: this.endTime - Date.now() });
    }
  }
  close() { this.status = 'closed'; }
}
