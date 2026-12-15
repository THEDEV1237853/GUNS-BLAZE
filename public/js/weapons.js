// Client-side weapon definitions (2 of each class = 8 total; server has authoritative damage table)
export const WEAPONS = {
  // ---- Assault Rifles ----
  rifle: {
    key: 'rifle', name: 'AK-47', short: 'AK-47', slot: 1, category: 'Rifles', type: 'Assault Rifle',
    damage: 28, head: 2.2, interval: 0.10, auto: true, mag: 30, reserve: 120, reload: 2.3,
    spread: 0.014, adsSpread: 0.003, moveSpread: 0.045, airSpread: 0.12,
    recoil: 0.011, range: 250, speed: 0.95, adsFov: 0.78,
    vm: [0.17, -0.165, -0.36], ads: [0, -0.077, -0.22],
    stats: { damage: 64, rate: 80, range: 74, mobility: 62, control: 54 },
  },
  m4a1: {
    key: 'm4a1', name: 'M4A1 Tactical', short: 'M4A1', slot: 2, category: 'Rifles', type: 'Assault Rifle',
    damage: 24, head: 2.1, interval: 0.085, auto: true, mag: 30, reserve: 150, reload: 2.0,
    spread: 0.011, adsSpread: 0.002, moveSpread: 0.036, airSpread: 0.10,
    recoil: 0.0085, range: 260, speed: 0.97, adsFov: 0.74,
    vm: [0.17, -0.172, -0.35], ads: [0, -0.091, -0.22],
    stats: { damage: 56, rate: 92, range: 78, mobility: 68, control: 78 },
  },
  // ---- Pistols ----
  glock: {
    key: 'glock', name: 'Glock-18', short: 'GLOCK', slot: 3, category: 'Pistols', type: 'Pistol',
    damage: 24, head: 2.0, interval: 0.14, auto: false, mag: 17, reserve: 68, reload: 1.6,
    spread: 0.016, adsSpread: 0.005, moveSpread: 0.03, airSpread: 0.08,
    recoil: 0.018, range: 120, speed: 1.02, adsFov: 0.85,
    vm: [0.14, -0.15, -0.30], ads: [0, -0.054, -0.24],
    stats: { damage: 42, rate: 72, range: 42, mobility: 92, control: 78 },
  },
  deagle: {
    key: 'deagle', name: 'Desert Eagle .50', short: 'DEAGLE', slot: 4, category: 'Pistols', type: 'Heavy Pistol',
    damage: 54, head: 2.2, interval: 0.34, auto: false, mag: 7, reserve: 42, reload: 2.0,
    spread: 0.022, adsSpread: 0.003, moveSpread: 0.048, airSpread: 0.12,
    recoil: 0.042, range: 160, speed: 0.98, adsFov: 0.82,
    vm: [0.15, -0.158, -0.31], ads: [0, -0.062, -0.24],
    stats: { damage: 82, rate: 38, range: 60, mobility: 84, control: 42 },
  },
  // ---- Melee ----
  knife: {
    key: 'knife', name: 'Combat Knife', short: 'KNIFE', slot: 5, category: 'Melee', type: 'Tactical Melee',
    damage: 55, head: 1.0, interval: 0.45, melee: true, range: 2.7, speed: 1.12,
    vm: [0.20, -0.20, -0.32], ads: null,
    stats: { damage: 68, rate: 50, range: 6, mobility: 98, control: 100 },
  },
  karambit: {
    key: 'karambit', name: 'Karambit Fade', short: 'KARAMBIT', slot: 6, category: 'Melee', type: 'Fast Melee',
    damage: 48, head: 1.0, interval: 0.32, melee: true, range: 2.5, speed: 1.16,
    vm: [0.18, -0.16, -0.30], ads: null,
    stats: { damage: 60, rate: 74, range: 5, mobility: 100, control: 100 },
  },
  // ---- Snipers ----
  sniper: {
    key: 'sniper', name: 'AWP-R', short: 'AWP-R', slot: 7, category: 'Snipers', type: 'Bolt Sniper',
    damage: 100, head: 2.5, interval: 1.30, auto: false, mag: 5, reserve: 25, reload: 3.0, bolt: true,
    spread: 0.09, adsSpread: 0.0, moveSpread: 0.12, airSpread: 0.25,
    recoil: 0.055, range: 600, speed: 0.86, scope: true, scopeFov: 14,
    vm: [0.17, -0.17, -0.36], ads: [0, -0.10, -0.20],
    stats: { damage: 96, rate: 16, range: 98, mobility: 38, control: 36 },
  },
  barrett: {
    key: 'barrett', name: 'Barrett M82 .50', short: 'M82 .50', slot: 8, category: 'Snipers', type: 'Anti-Materiel Sniper',
    damage: 120, head: 2.5, interval: 0.95, auto: false, mag: 10, reserve: 30, reload: 3.5, bolt: false,
    spread: 0.11, adsSpread: 0.0, moveSpread: 0.15, airSpread: 0.28,
    recoil: 0.080, range: 700, speed: 0.78, scope: true, scopeFov: 12,
    vm: [0.18, -0.18, -0.38], ads: [0, -0.11, -0.22],
    stats: { damage: 100, rate: 26, range: 100, mobility: 28, control: 22 },
  },
};

export const WEAPON_ORDER = ['rifle', 'm4a1', 'glock', 'deagle', 'knife', 'karambit', 'sniper', 'barrett'];
export const WEAPON_CATEGORIES = ['Rifles', 'Pistols', 'Melee', 'Snipers'];
