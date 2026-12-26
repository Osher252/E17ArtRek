let ctx: AudioContext | null = null;
export type Sound = 'tick' | 'arrive' | 'right' | 'again' | 'closed' | 'asleep' | 'stamp';

/** Call from inside a tap. */
export function unlockAudio() {
  try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; }
}
export const audioBlocked = () => !!ctx && ctx.state !== 'running';

function note(freq: number, at: number, ms: number, gain = 0.2, type: OscillatorType = 'sine', slideTo?: number) {
  if (!ctx) return;
  const t = ctx.currentTime + at / 1000;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + ms / 1000);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + ms / 1000 + 0.02);
}

function thud() {
  if (!ctx) return;
  note(130, 0, 180, 0.7, 'sine', 45);
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 900;
  const g = ctx.createGain(); g.gain.value = 0.35;
  src.connect(low).connect(g).connect(ctx.destination); src.start();
}

const played: Sound[] = [];
/** The last few sounds asked for, so a browser check can confirm them. */
export const soundLog = played;

export function play(s: Sound) {
  played.push(s); if (played.length > 200) played.shift();
  switch (s) {
    case 'tick': return note(880, 0, 60, 0.18);
    case 'arrive': return [523.25, 659.25, 783.99].forEach((f, i) => note(f, i * 120, 120, 0.25));
    case 'right': note(659.25, 0, 110); return note(987.77, 100, 180);
    case 'again': return note(220, 0, 350, 0.15);
    case 'closed':
      [523.25, 587.33, 659.25, 783.99].forEach((f, i) => note(f, i * 130, 130, 0.2));
      return [523.25, 659.25, 783.99, 1046.5].forEach((f) => note(f, 540, 900, 0.12));
    case 'asleep': note(440, 0, 220, 0.14); return note(330, 230, 320, 0.14);
    case 'stamp': return thud();
  }
}
export function vibrate(pattern: number | number[]) { try { navigator.vibrate?.(pattern); } catch { /* not on iPhone */ } }
