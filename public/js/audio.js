// Synthesized sound effects (no audio files needed)
let ctx = null, master = null, noiseBuf = null;
let volume = 0.7;

export function initAudio() {
  try {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; }
}
export function setVolume(v) { volume = v; if (master) master.gain.value = v; }

function out(gainVal, pan) {
  const g = ctx.createGain(); g.gain.value = gainVal;
  if (pan !== undefined && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p); p.connect(master);
  } else g.connect(master);
  return g;
}
function noise(dest, dur, type, freq, q = 1, attack = 0.001, decay = dur, t0 = 0) {
  const t = ctx.currentTime + t0;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + attack);
  g.gain.exponentialRampToValueAtTime(0.001, t + decay);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}
function tone(dest, dur, f1, f2, type = 'sine', vol = 1, t0 = 0) {
  const t = ctx.currentTime + t0;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}

// distance 0 = local player
export function playShot(weapon, distance = 0, pan = 0, suppressed = false) {
  if (!ctx) return;
  const maxDist = suppressed ? 55 : 120;
  const att = distance > 0 ? Math.max(0.02, 1 - distance / maxDist) : 1;
  const dest = out(att * (suppressed ? 0.55 : 0.9), pan);
  if (suppressed && weapon !== 'knife' && weapon !== 'karambit') {
    const heavy = weapon === 'sniper' || weapon === 'barrett' || weapon === 'deagle';
    noise(dest, heavy ? 0.14 : 0.09, 'highpass', heavy ? 2200 : 3200, 1.4, 0.001, heavy ? 0.12 : 0.075);
    noise(dest, heavy ? 0.10 : 0.06, 'bandpass', heavy ? 1100 : 1600, 1.8, 0.001, heavy ? 0.09 : 0.05);
    tone(dest, heavy ? 0.09 : 0.055, heavy ? 180 : 280, heavy ? 55 : 95, 'triangle', heavy ? 0.45 : 0.28);
    return;
  }
  if (weapon === 'rifle') {
    noise(dest, 0.25, 'lowpass', 2600, 0.8, 0.001, 0.22);
    noise(dest, 0.08, 'bandpass', 900, 1.2, 0.001, 0.07);
    tone(dest, 0.12, 160, 50, 'triangle', 0.8);
  } else if (weapon === 'm4a1') {
    noise(dest, 0.19, 'bandpass', 2400, 0.7, 0.001, 0.17);
    noise(dest, 0.07, 'highpass', 1800, 0.9, 0.001, 0.06);
    tone(dest, 0.09, 220, 72, 'triangle', 0.65);
  } else if (weapon === 'glock') {
    noise(dest, 0.16, 'bandpass', 2000, 0.8, 0.001, 0.14);
    tone(dest, 0.08, 300, 80, 'square', 0.25);
  } else if (weapon === 'deagle') {
    noise(dest, 0.36, 'lowpass', 2200, 0.7, 0.001, 0.32);
    noise(dest, 0.12, 'bandpass', 1400, 1.0, 0.001, 0.10);
    tone(dest, 0.18, 190, 42, 'sawtooth', 0.72);
  } else if (weapon === 'sniper') {
    noise(dest, 0.9, 'lowpass', 1800, 0.6, 0.001, 0.8);
    noise(dest, 0.12, 'highpass', 3000, 0.7, 0.001, 0.1);
    tone(dest, 0.35, 120, 30, 'sawtooth', 0.7);
    noise(dest, 1.2, 'lowpass', 400, 0.5, 0.05, 1.1, 0.08);
  } else if (weapon === 'barrett') {
    noise(dest, 1.1, 'lowpass', 1400, 0.5, 0.001, 0.95);
    noise(dest, 0.16, 'highpass', 2400, 0.6, 0.001, 0.14);
    tone(dest, 0.48, 95, 24, 'sawtooth', 0.92);
    noise(dest, 1.4, 'lowpass', 320, 0.5, 0.04, 1.3, 0.06);
  } else if (weapon === 'knife') {
    noise(dest, 0.18, 'bandpass', 3500, 2, 0.04, 0.16);
  } else if (weapon === 'karambit') {
    noise(dest, 0.14, 'bandpass', 4800, 2.5, 0.02, 0.12);
    tone(dest, 0.09, 2600, 1900, 'sine', 0.18);
  }
}
export function playBoltCycle() { if (!ctx) return; const d = out(0.35); noise(d, 0.06, 'highpass', 2500, 1, 0.001, 0.05, 0.25); noise(d, 0.06, 'highpass', 3200, 1, 0.001, 0.05, 0.55); }
export function playReload(weapon) {
  if (!ctx) return;
  const d = out(0.4);
  const times = (weapon === 'sniper' || weapon === 'barrett') ? [0.3, 1.2, 2.2, 2.6]
    : (weapon === 'glock' || weapon === 'deagle') ? [0.3, 1.0, 1.3]
    : [0.3, 1.2, 1.8, 2.0];
  times.forEach((t, i) => { noise(d, 0.07, 'bandpass', 1800 + i * 600, 3, 0.001, 0.06, t); tone(d, 0.05, 900 + i * 200, 500, 'square', 0.1, t); });
}
export function playEmpty() { if (!ctx) return; const d = out(0.3); tone(d, 0.04, 1800, 1200, 'square', 0.3); }
export function playHitmarker(head) { if (!ctx) return; const d = out(0.35); tone(d, 0.07, head ? 2400 : 1500, head ? 2000 : 1300, 'square', 0.25); }
export function playKill() { if (!ctx) return; const d = out(0.35); tone(d, 0.12, 900, 900, 'triangle', 0.5); tone(d, 0.18, 1350, 1350, 'triangle', 0.5, 0.1); }
export function playHurt() { if (!ctx) return; const d = out(0.5); noise(d, 0.15, 'lowpass', 600, 1, 0.001, 0.14); tone(d, 0.15, 200, 90, 'sine', 0.6); }
export function playStep(distance = 0, pan = 0) {
  if (!ctx) return;
  const att = distance > 0 ? Math.max(0, 1 - distance / 25) : 1;
  if (att <= 0) return;
  const d = out(0.18 * att, pan); noise(d, 0.08, 'lowpass', 500 + Math.random() * 300, 1, 0.005, 0.07);
}
export function playJumpLand() { if (!ctx) return; const d = out(0.25); noise(d, 0.12, 'lowpass', 300, 1, 0.002, 0.1); }
export function playSwitch() { if (!ctx) return; const d = out(0.3); noise(d, 0.05, 'highpass', 2000, 1, 0.001, 0.04); noise(d, 0.05, 'highpass', 2800, 1, 0.001, 0.04, 0.1); }
export function playUI() { if (!ctx) return; const d = out(0.2); tone(d, 0.06, 700, 900, 'sine', 0.4); }
export function playScope() { if (!ctx) return; const d = out(0.3); noise(d, 0.08, 'bandpass', 1200, 2, 0.01, 0.07); }
