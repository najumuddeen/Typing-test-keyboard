// Zero-asset Web Audio API synthesizer for optional tactile keystroke feedback.

let audioCtx = null;

function ensureContext() {
  if (!audioCtx && typeof window !== "undefined") {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playKeySound(isError = false) {
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = isError ? "sawtooth" : "triangle";
  osc.frequency.setValueAtTime(isError ? 145 : 320, now);
  osc.frequency.exponentialRampToValueAtTime(isError ? 85 : 110, now + 0.028);

  gain.gain.setValueAtTime(isError ? 0.08 : 0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.035);
}
