// Client-side weapon definitions (server has its own authoritative damage table)
export const WEAPONS = {
  rifle: {
    key: 'rifle', name: 'AK-47', slot: 1, type: 'Assault Rifle',
    damage: 28, head: 2.2, interval: 0.1, auto: true, mag: 30, reserve: 120, reload: 2.3,
    spread: 0.014, adsSpread: 0.003, moveSpread: 0.045, airSpread: 0.12,
    recoil: 0.011, range: 250, speed: 0.95, adsFov: 0.78,
    vm: [0.17, -0.165, -0.36], ads: [0, -0.077, -0.22],
    stats: { damage: 55, rate: 85, range: 70, mobility: 60, control: 55 },
  },
  glock: {
    key: 'glock', name: 'Glock-18', slot: 2, type: 'Pistol',
    damage: 24, head: 2.0, interval: 0.14, auto: false, mag: 17, reserve: 68, reload: 1.6,
    spread: 0.016, adsSpread: 0.005, moveSpread: 0.03, airSpread: 0.08,
    recoil: 0.02, range: 120, speed: 1.0, adsFov: 0.85,
    vm: [0.14, -0.15, -0.3], ads: [0, -0.054, -0.24],
    stats: { damage: 40, rate: 70, range: 40, mobility: 90, control: 75 },
  },
  knife: {
    key: 'knife', name: 'Combat Knife', slot: 3, type: 'Melee',
    damage: 55, head: 1.0, interval: 0.45, melee: true, range: 2.6, speed: 1.12,
    vm: [0.2, -0.2, -0.32], ads: null,
    stats: { damage: 65, rate: 45, range: 5, mobility: 100, control: 100 },
  },
  sniper: {
    key: 'sniper', name: 'AWP-R', slot: 4, type: 'Sniper Rifle',
    damage: 100, head: 2.5, interval: 1.3, auto: false, mag: 5, reserve: 25, reload: 3.0,
    spread: 0.09, adsSpread: 0.0, moveSpread: 0.12, airSpread: 0.25,
    recoil: 0.06, range: 600, speed: 0.85, scope: true, scopeFov: 14,
    vm: [0.17, -0.17, -0.36], ads: [0, -0.1, -0.2],
    stats: { damage: 100, rate: 15, range: 100, mobility: 35, control: 30 },
  },
};
export const WEAPON_ORDER = ['rifle', 'glock', 'knife', 'sniper'];
