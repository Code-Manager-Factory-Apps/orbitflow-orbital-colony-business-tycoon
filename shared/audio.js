const MUTE_KEY = 'orbitflow-mute-v1';

function readMuted() {
  try { return globalThis.localStorage?.getItem(MUTE_KEY) === '1'; } catch { return false; }
}
function writeMuted(value) {
  try { globalThis.localStorage?.setItem(MUTE_KEY, value ? '1' : '0'); } catch { /* Storage can be disabled. */ }
}

let muted = readMuted();
let context = null;
let unlockBound = false;

function getContext() {
  if (context) return context;
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctor) return null;
  try { context = new Ctor(); } catch { return null; }
  return context;
}

function unlock() {
  const ctx = getContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return true;
}

// Browsers require a real user gesture before audio can start. Keep a one-shot
// fallback here so the console is unlocked even when a caller misses the hook.
if (typeof window !== 'undefined' && !unlockBound) {
  unlockBound = true;
  const onGesture = () => { unlock(); window.removeEventListener('pointerdown', onGesture, true); window.removeEventListener('keydown', onGesture, true); };
  window.addEventListener('pointerdown', onGesture, { once: true, capture: true });
  window.addEventListener('keydown', onGesture, { once: true, capture: true });
}

function tone(frequency, start, duration, type = 'sine', volume = 0.035, endFrequency = frequency) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx || ctx.state === 'closed') return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== frequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.018, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.start(start); oscillator.stop(start + duration + 0.015);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  } catch { /* Audio is an enhancement; unavailable devices stay silent. */ }
}

function playCue(notes) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + 0.012;
  for (const [offset, hz, duration, type, volume, endHz] of notes) tone(hz, now + offset, duration, type, volume, endHz);
}

export const audioEngine = Object.freeze({
  unlock,
  isMuted: () => muted,
  toggleMute() { muted = !muted; writeMuted(muted); return muted; },
  playRoll() { playCue([[0, 170, 0.12, 'triangle', 0.025, 310], [0.09, 245, 0.14, 'triangle', 0.02, 390]]); },
  playStep() { playCue([[0, 440, 0.055, 'sine', 0.012, 520]]); },
  playConfirm() { playCue([[0, 520, 0.09, 'sine', 0.022], [0.075, 780, 0.12, 'sine', 0.018]]); },
  playBuy() { playCue([[0, 360, 0.11, 'triangle', 0.025], [0.085, 540, 0.13, 'triangle', 0.022], [0.17, 720, 0.16, 'sine', 0.018]]); },
  playPayday() { playCue([[0, 392, 0.16, 'sine', 0.02], [0.12, 523.25, 0.18, 'sine', 0.022], [0.25, 659.25, 0.24, 'sine', 0.02]]); },
  playIncident() { playCue([[0, 330, 0.12, 'triangle', 0.022, 280], [0.11, 277, 0.16, 'triangle', 0.02, 220]]); },
  playWarning() { playCue([[0, 620, 0.13, 'square', 0.012], [0.19, 620, 0.13, 'square', 0.012]]); },
  playVictory() { playCue([[0, 523.25, 0.16, 'sine', 0.02], [0.12, 659.25, 0.16, 'sine', 0.02], [0.24, 783.99, 0.22, 'sine', 0.022], [0.42, 1046.5, 0.34, 'sine', 0.02]]); },
});
