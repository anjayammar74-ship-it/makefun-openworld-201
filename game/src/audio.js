// audio.js — tiny WebAudio synth: bell tolls, pearl chimes, splashes.
// No audio files; everything is oscillators and filtered noise.
let ctx = null, muted = false;
export function audioInit() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* silent */ } }
  if (ctx && ctx.state === "suspended") ctx.resume();
}
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  bell(n = 0) { const base = 392 * Math.pow(2, n / 12); tone(base, 2.4, "sine", 0.20); tone(base * 2.76, 1.4, "sine", 0.07); tone(base * 5.4, 0.5, "sine", 0.03); },
  pearl() { tone(1180, 0.35, "sine", 0.10, 1760); },
  splash() { tone(300, 0.25, "triangle", 0.05, 120); },
  pinch() { tone(220, 0.15, "square", 0.05, 140); },
  tide(up) { tone(up ? 180 : 320, 0.9, "sine", 0.05, up ? 340 : 170); },
  talk() { tone(660, 0.12, "triangle", 0.06, 880); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 1.2, "sine", 0.14), i * 180)); },
  lose() { tone(392, 1.6, "sine", 0.14, 130); },
};
