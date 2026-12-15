// Client-side weapon definitions (8 weapons, 3 loadout slots, and full Gunsmith attachments)
export const WEAPONS = {
  // ---- Assault Rifles ----
  rifle: {
    key: 'rifle', name: 'AK-47', short: 'AK-47', slot: 1, category: 'Rifles', type: 'Assault Rifle',
    damage: 28, head: 2.2, interval: 0.10, auto: true, mag: 30, reserve: 120, reload: 2.3,
    spread: 0.014, adsSpread: 0.003, moveSpread: 0.045, airSpread: 0.12,
    recoil: 0.011, range: 250, speed: 0.95, adsFov: 0.78,
    vm: [0.17, -0.165, -0.36], ads: [0, -0.077, -0.22],
    opticAdsY: { reddot: -0.094, holo: -0.098, acog: -0.102 },
    stats: { damage: 64, rate: 80, range: 74, mobility: 62, control: 54 },
  },
  m4a1: {
    key: 'm4a1', name: 'M4A1 Tactical', short: 'M4A1', slot: 2, category: 'Rifles', type: 'Assault Rifle',
    damage: 24, head: 2.1, interval: 0.085, auto: true, mag: 30, reserve: 150, reload: 2.0,
    spread: 0.011, adsSpread: 0.002, moveSpread: 0.036, airSpread: 0.10,
    recoil: 0.0085, range: 260, speed: 0.97, adsFov: 0.74,
    vm: [0.17, -0.172, -0.35], ads: [0, -0.091, -0.22],
    opticAdsY: { stock: -0.091, reddot: -0.088, holo: -0.091, acog: -0.096 },
    stats: { damage: 56, rate: 92, range: 78, mobility: 68, control: 78 },
  },
  // ---- Pistols ----
  glock: {
    key: 'glock', name: 'Glock-18', short: 'GLOCK', slot: 3, category: 'Pistols', type: 'Pistol',
    damage: 24, head: 2.0, interval: 0.14, auto: false, mag: 17, reserve: 68, reload: 1.6,
    spread: 0.016, adsSpread: 0.005, moveSpread: 0.03, airSpread: 0.08,
    recoil: 0.018, range: 120, speed: 1.02, adsFov: 0.85,
    vm: [0.14, -0.15, -0.30], ads: [0, -0.054, -0.24],
    opticAdsY: { reddot: -0.070, holo: -0.075, acog: -0.078 },
    stats: { damage: 42, rate: 72, range: 42, mobility: 92, control: 78 },
  },
  deagle: {
    key: 'deagle', name: 'Desert Eagle .50', short: 'DEAGLE', slot: 4, category: 'Pistols', type: 'Heavy Pistol',
    damage: 54, head: 2.2, interval: 0.34, auto: false, mag: 7, reserve: 42, reload: 2.0,
    spread: 0.022, adsSpread: 0.003, moveSpread: 0.048, airSpread: 0.12,
    recoil: 0.042, range: 160, speed: 0.98, adsFov: 0.82,
    vm: [0.15, -0.158, -0.31], ads: [0, -0.062, -0.24],
    opticAdsY: { reddot: -0.080, holo: -0.084, acog: -0.088 },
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
export const DEFAULT_LOADOUT = ['rifle', 'glock', 'sniper'];

export const GUN_SKINS = {
  stock:   { name: 'Factory',       desc: 'Original tactical finish',        primary: null,     accent: null,     emissive: null,     swatch: '#4a5058' },
  desert:  { name: 'Desert Tan',    desc: 'Matte FDE desert camo',           primary: 0xb89c72, accent: 0x6f583a, emissive: null,     swatch: '#b89c72' },
  arctic:  { name: 'Arctic Frost',  desc: 'Winter white & steel slate',      primary: 0xdce4ec, accent: 0x5c7288, emissive: null,     swatch: '#dce4ec' },
  gold:    { name: 'Carbon Gold',   desc: 'Obsidian carbon & 24k gold',      primary: 0xd9a838, accent: 0x1e2024, emissive: null,     swatch: '#d9a838', metalness: 0.92, roughness: 0.22 },
  crimson: { name: 'Crimson Blaze', desc: 'Anodized crimson & titanium',     primary: 0xa81c22, accent: 0x22252b, emissive: null,     swatch: '#c4242b', metalness: 0.72, roughness: 0.30 },
  cyber:   { name: 'Neon Cyber',    desc: 'Dark alloy with glowing cyan',    primary: 0x1c2430, accent: 0x00e5ff, emissive: 0x00c8ff, swatch: '#00d8f5', metalness: 0.75, roughness: 0.26 },
};

export const ATTACHMENTS = {
  optic: {
    label: 'Optic',
    items: {
      stock:  { name: 'Stock Sights', desc: 'Factory iron sights / scope', stats: {} },
      reddot: { name: 'Red Dot',      desc: 'Fast reflex sight · tighter ADS', adsSpreadMul: 0.72, adsSpeedMul: 1.15, adsFov: 0.80, sniperScopeFov: 18, stats: { control: 6, range: 4 } },
      holo:   { name: 'Holo Sight',   desc: 'EOTech reticle · crisp zoom',     adsSpreadMul: 0.62, adsSpeedMul: 1.05, adsFov: 0.70, sniperScopeFov: 16, stats: { control: 8, range: 6 } },
      acog:   { name: 'ACOG 2.5x',    desc: 'Magnified optic · long-range',    adsSpreadMul: 0.45, adsSpeedMul: 0.92, adsFov: 0.50, sniperScopeFov: 9, thermalScope: true, stats: { range: 14, control: 6, mobility: -4 } },
    },
  },
  muzzle: {
    label: 'Muzzle',
    items: {
      stock:       { name: 'Standard',     desc: 'Factory muzzle device',            stats: {} },
      suppressor:  { name: 'Suppressor',   desc: 'Quiet shot · hides flash & radar', suppressed: true, recoilMul: 0.88, spreadMul: 0.92, stats: { control: 10, range: 4 } },
      compensator: { name: 'Compensator',  desc: 'Ported brake · -28% recoil',       recoilMul: 0.72, moveSpreadMul: 0.88, stats: { control: 16 } },
      extbarrel:   { name: 'Heavy Barrel', desc: '+18% range · tighter hip spread',  rangeMul: 1.18, spreadMul: 0.85, speedMul: 0.97, damageMul: 1.06, stats: { damage: 6, range: 12, mobility: -4 } },
    },
  },
  underbarrel: {
    label: 'Underbarrel',
    items: {
      stock:    { name: 'None',           desc: 'Clean handguard / rail',             stats: {} },
      vertgrip: { name: 'Vertical Grip',  desc: '-22% recoil · steady strafe',        recoilMul: 0.78, moveSpreadMul: 0.80, stats: { control: 14, mobility: -2 } },
      angled:   { name: 'Angled Grip',    desc: '+25% ADS speed · faster movement',   adsSpeedMul: 1.25, speedMul: 1.04, recoilMul: 0.90, stats: { mobility: 6, control: 6 } },
      laser:    { name: 'Tactical Laser', desc: 'Visible 3D laser · -35% hip spread', laser: true, spreadMul: 0.65, moveSpreadMul: 0.75, stats: { control: 10, mobility: 6 } },
    },
  },
  mag: {
    label: 'Magazine',
    items: {
      stock:    { name: 'Standard Mag', desc: 'Balanced capacity & reload',      stats: {} },
      extended: { name: 'Extended Mag', desc: '+40% mag & reserve capacity',     magMul: 1.4, reserveMul: 1.4, reloadMul: 1.12, stats: { rate: 6, mobility: -4 } },
      fast:     { name: 'Fast Mag',     desc: '-30% reload time · quick pull',   reloadMul: 0.70, stats: { mobility: 6, control: 4 } },
    },
  },
  grip: {
    label: 'Grip Wrap',
    items: {
      stock:   { name: 'Standard',     desc: 'Factory tactical handle',    stats: {} },
      tan:     { name: 'Desert Wrap',  desc: 'FDE paracord grip',          speedMul: 1.02, stats: { mobility: 2 } },
      crimson: { name: 'Crimson Wrap', desc: 'Red tactical paracord',      speedMul: 1.02, stats: { mobility: 2 } },
      cyber:   { name: 'Neon Wrap',    desc: 'Glowing cyan grip accent',   speedMul: 1.03, stats: { mobility: 3 } },
    },
  },
  skin: {
    label: 'Camo / Finish',
    items: GUN_SKINS,
  },
};

export function getAttachmentSlotsFor(key) {
  const w = WEAPONS[key];
  if (!w) return [];
  if (w.melee) return ['skin', 'grip'];
  return ['optic', 'muzzle', 'underbarrel', 'mag', 'skin'];
}

export function getAllowedOptions(key, slot) {
  const w = WEAPONS[key];
  const all = Object.keys(ATTACHMENTS[slot]?.items || {});
  if (!w) return all;
  if (slot === 'underbarrel' && (w.category === 'Pistols' || w.category === 'Snipers')) {
    return ['stock', 'laser'];
  }
  if (slot === 'optic' && w.scope) {
    return ['stock', 'reddot', 'acog'];
  }
  return all;
}

export function defaultAttachmentsFor(key) {
  const w = WEAPONS[key];
  if (w?.melee) return { skin: 'stock', grip: 'stock' };
  return { optic: 'stock', muzzle: 'stock', underbarrel: 'stock', mag: 'stock', skin: 'stock' };
}

export function sanitizeLoadout(raw) {
  const out = [];
  if (Array.isArray(raw)) {
    for (const k of raw) {
      if (WEAPONS[k] && !out.includes(k)) out.push(k);
      if (out.length === 3) break;
    }
  }
  for (const k of DEFAULT_LOADOUT) {
    if (out.length >= 3) break;
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

export function sanitizeAttachments(raw) {
  const out = {};
  for (const key of WEAPON_ORDER) {
    const def = defaultAttachmentsFor(key);
    const src = (raw && raw[key]) || {};
    const clean = { ...def };
    for (const slot of getAttachmentSlotsFor(key)) {
      const allowed = getAllowedOptions(key, slot);
      if (src[slot] && allowed.includes(src[slot])) clean[slot] = src[slot];
    }
    out[key] = clean;
  }
  return out;
}

export function getConfiguredWeapon(key, attMap) {
  const base = WEAPONS[key] || WEAPONS.rifle;
  const att = { ...defaultAttachmentsFor(key), ...((attMap && attMap[key]) || {}) };
  const w = {
    ...base,
    ads: base.ads ? [...base.ads] : null,
    stats: { ...base.stats },
    statDeltas: { damage: 0, rate: 0, range: 0, mobility: 0, control: 0 },
    att,
    suppressed: false,
    laser: false,
    thermalScope: false,
    adsSpeed: 14,
  };

  for (const slot of getAttachmentSlotsFor(key)) {
    const optKey = att[slot];
    const item = ATTACHMENTS[slot]?.items?.[optKey];
    if (!item) continue;
    if (item.damageMul) w.damage = Math.round(w.damage * item.damageMul);
    if (item.rangeMul) w.range = Math.round(w.range * item.rangeMul);
    if (item.spreadMul && w.spread != null) w.spread *= item.spreadMul;
    if (item.adsSpreadMul && w.adsSpread != null) w.adsSpread *= item.adsSpreadMul;
    if (item.moveSpreadMul && w.moveSpread != null) w.moveSpread *= item.moveSpreadMul;
    if (item.recoilMul && w.recoil != null) w.recoil *= item.recoilMul;
    if (item.speedMul) w.speed *= item.speedMul;
    if (item.magMul && w.mag) w.mag = Math.round(w.mag * item.magMul);
    if (item.reserveMul && w.reserve) w.reserve = Math.round(w.reserve * item.reserveMul);
    if (item.reloadMul && w.reload) w.reload = +(w.reload * item.reloadMul).toFixed(2);
    if (item.adsSpeedMul) w.adsSpeed *= item.adsSpeedMul;
    if (item.suppressed) w.suppressed = true;
    if (item.laser) w.laser = true;
    if (slot === 'optic' && optKey !== 'stock') {
      if (w.scope) {
        if (optKey === 'reddot') { w.scope = false; w.adsFov = 0.78; w.ads = [0, -0.095, -0.22]; }
        else if (item.sniperScopeFov) { w.scopeFov = item.sniperScopeFov; w.thermalScope = !!item.thermalScope; }
      } else {
        if (item.adsFov) w.adsFov = item.adsFov;
        if (w.ads && base.opticAdsY?.[optKey] != null) w.ads[1] = base.opticAdsY[optKey];
      }
    }
    if (item.stats) {
      for (const [sk, dv] of Object.entries(item.stats)) {
        if (w.stats[sk] != null) {
          w.stats[sk] = Math.max(1, Math.min(100, w.stats[sk] + dv));
          w.statDeltas[sk] = (w.statDeltas[sk] || 0) + dv;
        }
      }
    }
  }
  return w;
}

export function getAttachmentBadges(key, attMap) {
  const att = (attMap && attMap[key]) || {};
  const badges = [];
  for (const slot of getAttachmentSlotsFor(key)) {
    const v = att[slot];
    if (v && v !== 'stock') {
      const name = ATTACHMENTS[slot]?.items?.[v]?.name;
      if (name) badges.push(name);
    }
  }
  return badges;
}
