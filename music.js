/* Colonna sonora generata dal telefono: carillon di "Astro del ciel" (F. X. Gruber, 1818, pubblico dominio) + effetti. */
window.Music = (() => {
'use strict';
let ctx = null, master, dry, wet, timer = 0, idx = 0, loopStart = 0, on = true, started = false;
try { on = localStorage.getItem('pranzo-audio') !== '0'; } catch (e) {}

const E = 0.34;                       // secondi per croma (6/8)
// [nota MIDI, durata in crome]; tonalità Do, un'ottava sopra nel carillon
const MEL = [
  [67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6],
  [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6],
  [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
  [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
  [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6],
  [72, 2], [67, 2], [64, 2], [67, 3], [65, 1], [62, 2], [60, 6],
];
const CHORDS = 'CCCCGGCCFFCCFFCCGGCCCGCC';
const ROOT = { C: 48, G: 43, F: 41 };
const LOOP = 25 * 6;                  // 24 battute + una di pausa
const EV = [];
{
  let t = 0;
  MEL.forEach(([m, l]) => { EV.push({ t, m: m + 12, k: 'box' }); t += l; });
  [...CHORDS].forEach((c, b) => { EV.push({ t: b * 6, m: ROOT[c], k: 'bass' }); EV.push({ t: b * 6 + 3, m: ROOT[c] + 7, k: 'bass', v: 0.6 }); });
  EV.sort((a, b) => a.t - b.t);
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function init() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
  dry = ctx.createGain(); dry.gain.value = 0.8; dry.connect(master);
  wet = ctx.createGain(); wet.gain.value = 0.5;
  const conv = ctx.createConvolver(); conv.buffer = impulse(3); wet.connect(conv); conv.connect(master);
  return true;
}
function impulse(sec) {
  const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
  return b;
}
function out(n) { n.connect(dry); n.connect(wet); }
function box(f, t, v) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + 2.4);
  out(g);
  [[1, 1, 0], [2, 0.2, 0], [4.16, 0.08, 0.45], [6.8, 0.035, 0.25]].forEach(([mul, a, dec]) => {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.value = f * mul; og.gain.setValueAtTime(a, t);
    if (dec) og.gain.exponentialRampToValueAtTime(0.0004, t + dec);
    o.connect(og); og.connect(g); o.start(t); o.stop(t + 2.5);
  });
}
function bass(f, t, v) {
  const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 650;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0006, t + 2.8);
  o.connect(lp); lp.connect(g); out(g); o.start(t); o.stop(t + 2.9);
}
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  const ahead = ctx.currentTime + 0.5;
  for (;;) {
    const ev = EV[idx], t = loopStart + ev.t * E;
    if (t > ahead) break;
    if (t > ctx.currentTime - 0.05) {
      if (ev.k === 'box') box(hz(ev.m), t, 0.26 + Math.random() * 0.05);
      else bass(hz(ev.m), t, 0.16 * (ev.v || 1));
    }
    if (++idx >= EV.length) { idx = 0; loopStart += LOOP * E; }
  }
}
function fade(to, sec) {
  const g = master.gain, n = ctx.currentTime;
  g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(to, n + sec);
}
function save() { try { localStorage.setItem('pranzo-audio', on ? '1' : '0'); } catch (e) {} }
function noise(sec) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
const ready = () => ctx && on && ctx.state === 'running';

const api = {
  get on() { return on; },
  get started() { return started; },
  /* da chiamare dentro un tocco: sblocca l'audio su iPhone */
  start() {
    if (!ctx && !init()) return;
    ctx.resume();
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
    if (!started) { started = true; loopStart = ctx.currentTime + 0.8; idx = 0; timer = setInterval(schedule, 90); }
    if (on) fade(1, 3);
  },
  toggle() {
    on = !on; save();
    if (!ctx) { if (on) api.start(); return on; }
    if (on) { ctx.resume(); if (!started) api.start(); else fade(1, 0.8); }
    else { fade(0, 0.5); setTimeout(() => { if (!on && ctx) ctx.suspend(); }, 700); }
    return on;
  },
  chime(v = 1) {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    [[84, 0], [91, 0.12], [96, 0.26]].forEach(([m, d]) => {
      const f = hz(m), g = ctx.createGain();
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.12 * v, t + d + 0.005); g.gain.exponentialRampToValueAtTime(0.0005, t + d + 3);
      out(g);
      [[1, 1], [2.76, 0.4], [5.4, 0.2], [8.93, 0.08]].forEach(([mul, a]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * mul; og.gain.value = a; o.connect(og); og.connect(g); o.start(t + d); o.stop(t + d + 3); });
    });
  },
  whoosh() {
    if (!ready()) return;
    const t = ctx.currentTime, s = noise(1.6), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 1.1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 1.5);
    s.connect(bp); bp.connect(g); out(g); s.start(t);
  },
  boom() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.12 + Math.random() * 0.2;
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.5);
    og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.22, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0005, t + 0.9);
    o.connect(og); out(og); o.start(t); o.stop(t + 1);
    const s = noise(1.2), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t + 0.05); g.gain.linearRampToValueAtTime(0.08, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.1);
    s.connect(lp); lp.connect(g); out(g); s.start(t + 0.05);
  },
};
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
});
return api;
})();
