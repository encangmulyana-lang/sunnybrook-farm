// Tiny WebAudio sound effects, synthesized — no audio files, no network.
// Each effect is a short oscillator blip; the game stays silent until the
// player first interacts, as browsers require.
let context = null;
let muted = false;

export function ensureAudio() {
  if (!context) {
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      context = null;
    }
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const sfx = {
  till() { blip(140, 0.12, 'triangle', 0.15, 90); },
  plant() { blip(520, 0.1, 'sine', 0.12, 700); },
  water() { blip(900, 0.18, 'sine', 0.08, 500); },
  harvest() { blip(660, 0.12, 'triangle', 0.14, 990); blip(880, 0.15, 'triangle', 0.1, 1320); },
  coin() { blip(980, 0.1, 'square', 0.07, 1240); },
  error() { blip(180, 0.15, 'sawtooth', 0.08, 120); },
  sleep() { blip(330, 0.4, 'sine', 0.1, 220); },
  chicken() { blip(700, 0.08, 'square', 0.05, 900); },
};
