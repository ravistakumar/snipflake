// Every sound is made here from plain waves and noise. There are no audio files.
let ctx = null, out = null, end = null, hall = null, noise = null, muted = false;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -10; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = 0.001; stop.release.value = 0.09; end = ctx.createGain(); end.gain.value = 0.85; out.connect(stop).connect(end).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // cold, still air
    hall = ctx.createGain(); hall.gain.value = 0.32; for (const [t, back] of [[0.137, 0.55], [0.211, 0.5], [0.307, 0.44]]) { const e = ctx.createDelay(1), g = ctx.createGain(), dull = ctx.createBiquadFilter(); e.delayTime.value = t; g.gain.value = back; dull.type = "lowpass"; dull.frequency.value = 3800; hall.connect(e).connect(dull).connect(g).connect(e); dull.connect(out); }
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); const soft = ctx.createGain(); soft.gain.value = 0.5; end.connect(soft).connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(soft); } };
}
function hiss(wait, long, loud, freq, q = 1, type = "bandpass") { const t = ctx.currentTime + wait, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = freq; b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud, t + long * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + long + 0.01); }
// Two blades slide over each other, bite through the paper, and meet.
export function snip(loud = 1) { if (!ctx) return; hiss(0, 0.07, 0.3 * loud, 5200 + Math.random() * 900, 1.6); hiss(0.05, 0.05, 0.42 * loud, 2300 + Math.random() * 500, 1.2); hiss(0.085, 0.018, 0.6 * loud, 6800, 3); const t = ctx.currentTime + 0.085, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 3900 + Math.random() * 300; g.gain.setValueAtTime(0.05 * loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(out); o.start(t); o.stop(t + 0.06); }
export function flutter() { if (!ctx) return; for (let i = 0; i < 4; i++) hiss(i * 0.055 + Math.random() * 0.03, 0.05, 0.11, 3000 + Math.random() * 2500, 1.5); }
// Paper that moves: a soft slide with small crackles from the folds.
let slide = null, due = 0;
export function rustle(speed) {
  if (!ctx) return; const t = ctx.currentTime, v = Math.min(1, speed);
  if (!slide) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.Q.value = 0.6; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); slide = { b, g }; }
  slide.g.gain.setTargetAtTime(v * 0.15, t, 0.03); slide.b.frequency.setTargetAtTime(1900 + v * 2300, t, 0.05);
  if (v > 0.05 && t > due) { due = t + 0.015 + (Math.random() * 0.07) / (0.25 + v); hiss(0, 0.01 + Math.random() * 0.02, 0.2 + v * 0.5 * Math.random(), 1600 + Math.random() * 5000, 2.5); }
}
// A small glass bell. Real glass rings in tones that don't quite fit together.
export function glass(f, wait = 0, loud = 0.2, long = 1.8) { if (!ctx) return; const t = ctx.currentTime + wait; for (const [k, l, s] of [[1, 1, 1], [2.76, 0.42, 0.55], [5.4, 0.2, 0.3], [8.93, 0.07, 0.14]]) { if (f * k > 15000) continue; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * l, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + long * s); o.connect(g); g.connect(out); g.connect(hall); o.start(t); o.stop(t + long * s); } }
const LADDER = [523.25, 659.26, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 1975.53];
export const chime = (i, loud = 0.18) => glass(LADDER[i % LADDER.length], 0, loud);
export function shimmer() { [0, 2, 4, 5, 6, 7].forEach((n, i) => glass(LADDER[n], i * 0.085, 0.15, 2.6)); glass(LADDER[0] / 2, 0, 0.22, 3); }
// A music box waltz for the video.
const NOTE = { g: 392, a: 440, b: 493.88, c: 523.25, d: 587.33, e: 659.26, f: 698.46, G: 783.99, A: 880, B: 987.77, C: 1046.5, D: 1174.66, E: 1318.51 }, TUNE = "e.G.C.B.G.e.A.C.A.G.e...f.A.D.C.A.f.B.D.B.G.....", BASS = [262, 220, 175, 196, 262, 220, 147, 196]; let next = 0, beat = 0;
export function waltz(on) {
  if (!ctx || !on) { next = 0; return; } const t = ctx.currentTime; if (!next || next < t - 0.5) { next = t + 0.02; beat = 0; }
  while (next < t + 0.15) { const f = NOTE[TUNE[beat % TUNE.length]], w = next - t, b = BASS[Math.floor(beat / 6) % 8]; if (f) glass(f, w, 0.13, 0.9); if (beat % 6 === 0) pluck(b, w, 0.3); else if (beat % 2 === 0) { pluck(b * 1.5, w, 0.12); pluck(b * 2, w, 0.09); } beat++; next += 0.13; }
}
function pluck(f, wait, loud) { const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g).connect(out); o.start(t); o.stop(t + 0.41); }
