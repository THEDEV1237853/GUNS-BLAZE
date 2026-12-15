// GUNS BLAZE - multiplayer game server
// Serves the client and runs lobbies + matches over WebSockets.
const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.use('/three', express.static(path.join(__dirname, 'node_modules/three')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Server-side weapon table (authoritative damage + fire-rate checks)
const WEAPONS = {
  rifle: { damage: 28, head: 2.2, interval: 0.10 },
  m4a1: { damage: 24, head: 2.1, interval: 0.085 },
  glock: { damage: 24, head: 2.0, interval: 0.14 },
  deagle: { damage: 54, head: 2.2, interval: 0.34 },
  knife: { damage: 55, head: 1.0, interval: 0.45 },
  karambit: { damage: 48, head: 1.0, interval: 0.32 },
  sniper: { damage: 100, head: 2.5, interval: 1.30 },
  barrett: { damage: 120, head: 2.5, interval: 0.95 },
};
const SKINS = ['viper', 'ghost', 'ranger', 'frost', 'blaze'];
const RESPAWN_MS = 3000;
const SNAP_HZ = 20;

let nextId = 1;
let nextLobbyId = 1;
const clients = new Map(); // id -> client
const lobbies = new Map(); // id -> lobby

function send(c, msg) {
  if (c.ws.readyState === 1) c.ws.send(JSON.stringify(msg));
}
function broadcast(lobby, msg, exceptId) {
  const s = JSON.stringify(msg);
  for (const id of lobby.players) {
    if (id === exceptId) continue;
    const c = clients.get(id);
    if (c && c.ws.readyState === 1) c.ws.send(s);
  }
}
function clean(str, max) {
  return String(str || '').replace(/[<>]/g, '').trim().slice(0, max);
}

function lobbySummary(l) {
  return {
    id: l.id, name: l.name, players: l.players.size, max: l.max,
    status: l.status, locked: !!l.password, host: clients.get(l.hostId)?.name || '?',
    scoreLimit: l.scoreLimit, timeLimit: l.timeLimit,
  };
}
function lobbyInfo(l) {
  return {
    id: l.id, name: l.name, hostId: l.hostId, max: l.max,
    scoreLimit: l.scoreLimit, timeLimit: l.timeLimit, status: l.status,
    endTime: l.endTime,
    players: [...l.players].map((id) => {
      const c = clients.get(id);
      return { id, name: c.name, skin: c.skin, kills: c.kills, deaths: c.deaths, alive: c.alive, hp: c.hp };
    }),
  };
}
function sendLobbyList(c) {
  send(c, { t: 'lobbyList', lobbies: [...lobbies.values()].map(lobbySummary) });
}
function broadcastLobbyList() {
  for (const c of clients.values()) if (!c.lobby) sendLobbyList(c);
}
function updateLobby(l) {
  broadcast(l, { t: 'lobbyUpdate', lobby: lobbyInfo(l) });
  broadcastLobbyList();
}

function resetPlayer(c) {
  c.hp = 100; c.alive = true; c.kills = 0; c.deaths = 0;
  c.state = null; c.lastHit = {};
}

function leaveLobby(c) {
  const l = c.lobby;
  if (!l) return;
  l.players.delete(c.id);
  c.lobby = null;
  clearTimeout(c.respawnTimer);
  if (l.players.size === 0) {
    clearTimeout(l.endTimer);
    lobbies.delete(l.id);
  } else {
    if (l.hostId === c.id) l.hostId = [...l.players][0];
    broadcast(l, { t: 'chat', name: 'SERVER', text: `${c.name} left the lobby` });
    updateLobby(l);
  }
  broadcastLobbyList();
}

function joinLobby(c, l) {
  if (c.lobby) leaveLobby(c);
  l.players.add(c.id);
  c.lobby = l;
  resetPlayer(c);
  send(c, { t: 'lobbyJoined', lobby: lobbyInfo(l) });
  broadcast(l, { t: 'chat', name: 'SERVER', text: `${c.name} joined the lobby` }, c.id);
  updateLobby(l);
  if (l.status === 'playing') {
    send(c, { t: 'gameStart', lobby: lobbyInfo(l) });
  }
}

function startGame(l) {
  l.status = 'playing';
  l.endTime = Date.now() + l.timeLimit * 60000;
  for (const id of l.players) resetPlayer(clients.get(id));
  broadcast(l, { t: 'gameStart', lobby: lobbyInfo(l) });
  broadcastLobbyList();
}

function endGame(l) {
  if (l.status !== 'playing') return;
  l.status = 'ended';
  const scores = [...l.players].map((id) => {
    const c = clients.get(id);
    return { id, name: c.name, kills: c.kills, deaths: c.deaths };
  }).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
  broadcast(l, { t: 'gameOver', scores });
  for (const id of l.players) clearTimeout(clients.get(id).respawnTimer);
  l.endTimer = setTimeout(() => {
    if (!lobbies.has(l.id)) return;
    l.status = 'waiting';
    for (const id of l.players) resetPlayer(clients.get(id));
    updateLobby(l);
  }, 10000);
  broadcastLobbyList();
}

function handleHit(c, m) {
  const l = c.lobby;
  if (!l || l.status !== 'playing' || !c.alive) return;
  const target = clients.get(m.target);
  const w = WEAPONS[m.w];
  if (!target || !w || target.lobby !== l || !target.alive || target.id === c.id) return;
  // basic anti-cheat: fire rate limit per weapon
  const now = Date.now();
  if (now - (c.lastHit[m.w] || 0) < w.interval * 1000 * 0.6) return;
  c.lastHit[m.w] = now;
  const dmg = Math.round(w.damage * (m.head ? w.head : 1));
  target.hp -= dmg;
  const killed = target.hp <= 0;
  send(target, { t: 'dmg', hp: Math.max(0, target.hp), from: c.id, w: m.w });
  send(c, { t: 'hitConfirm', target: target.id, head: !!m.head, kill: killed });
  if (killed) {
    target.hp = 0; target.alive = false; target.deaths++;
    c.kills++;
    broadcast(l, { t: 'kill', killer: c.id, victim: target.id, w: m.w, head: !!m.head, kName: c.name, vName: target.name });
    target.respawnTimer = setTimeout(() => {
      if (target.lobby !== l || l.status !== 'playing') return;
      target.hp = 100; target.alive = true;
      broadcast(l, { t: 'respawn', id: target.id });
    }, RESPAWN_MS);
    if (c.kills >= l.scoreLimit) endGame(l);
  }
}

wss.on('connection', (ws) => {
  const c = {
    id: nextId++, ws, name: 'Player', skin: 'viper', lobby: null,
    hp: 100, alive: true, kills: 0, deaths: 0, state: null, lastHit: {},
  };
  clients.set(c.id, c);
  send(c, { t: 'welcome', id: c.id });

  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const l = c.lobby;
    switch (m.t) {
      case 'hello':
        c.name = clean(m.name, 16) || `Player${c.id}`;
        c.skin = SKINS.includes(m.skin) ? m.skin : 'viper';
        sendLobbyList(c);
        break;
      case 'list':
        sendLobbyList(c);
        break;
      case 'create': {
        const lobby = {
          id: nextLobbyId++,
          name: clean(m.name, 24) || `${c.name}'s Lobby`,
          hostId: c.id,
          max: Math.min(12, Math.max(2, m.max | 0 || 8)),
          scoreLimit: Math.min(100, Math.max(5, m.scoreLimit | 0 || 25)),
          timeLimit: Math.min(30, Math.max(2, m.timeLimit | 0 || 10)),
          password: clean(m.password, 20),
          status: 'waiting', players: new Set(), endTime: 0,
        };
        lobbies.set(lobby.id, lobby);
        joinLobby(c, lobby);
        break;
      }
      case 'join': {
        const lobby = lobbies.get(m.id);
        if (!lobby) return send(c, { t: 'error', msg: 'Lobby not found' });
        if (lobby.players.size >= lobby.max) return send(c, { t: 'error', msg: 'Lobby is full' });
        if (lobby.password && lobby.password !== m.password) return send(c, { t: 'error', msg: 'Wrong password' });
        joinLobby(c, lobby);
        break;
      }
      case 'leave':
        leaveLobby(c);
        sendLobbyList(c);
        break;
      case 'start':
        if (l && l.hostId === c.id && l.status === 'waiting') startGame(l);
        break;
      case 'state':
        if (l && l.status === 'playing') {
          c.state = [+m.x || 0, +m.y || 0, +m.z || 0, +m.ry || 0, +m.px || 0, String(m.w || 'rifle').slice(0, 12), m.m ? 1 : 0, m.c ? 1 : 0];
        }
        break;
      case 'shot':
        if (l && l.status === 'playing' && c.alive) {
          broadcast(l, { t: 'shot', id: c.id, w: m.w, sup: m.sup ? 1 : 0, o: m.o, e: m.e }, c.id);
        }
        break;
      case 'hit':
        handleHit(c, m);
        break;
      case 'chat':
        if (l) {
          const text = clean(m.text, 120);
          if (text) broadcast(l, { t: 'chat', name: c.name, text });
        }
        break;
    }
  });

  ws.on('close', () => {
    leaveLobby(c);
    clients.delete(c.id);
  });
});

// Snapshot + match timer loop
setInterval(() => {
  const now = Date.now();
  for (const l of lobbies.values()) {
    if (l.status !== 'playing') continue;
    if (now >= l.endTime) { endGame(l); continue; }
    const p = [];
    for (const id of l.players) {
      const c = clients.get(id);
      if (c.state) p.push([id, ...c.state, c.alive ? 1 : 0]);
    }
    broadcast(l, { t: 'snap', p, tl: l.endTime - now });
  }
}, 1000 / SNAP_HZ);

server.listen(PORT, () => console.log(`GUNS BLAZE server running on http://localhost:${PORT}`));
