import { unlockAudio } from './audio';

const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
const clip = typeof Audio === 'undefined' ? null : new Audio();
let turn = 0;
let settle: (() => void) | null = null;
// Kept here because some browsers drop an utterance, and its end event, once nothing points at it.
export const held: { u: SpeechSynthesisUtterance | null } = { u: null };

/** Call from inside a tap: frees sound and speech for the rest of the visit. */
export function unlockVoice() {
  unlockAudio();
  try { if (synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } } catch { /* no speech */ }
}
export function hush() {
  turn++;
  try { synth?.cancel(); clip?.pause(); } catch { /* already quiet */ }
  held.u = null;
  settle?.(); settle = null;
}

function voice(): SpeechSynthesisVoice | undefined {
  const all = synth?.getVoices() ?? [];
  const gb = all.filter((v) => v.lang.replace('_', '-').toLowerCase() === 'en-gb');
  const en = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
  // A voice that lives on the phone first, so nothing depends on signal.
  return gb.find((v) => v.localService) ?? gb[0] ?? en.find((v) => v.localService);
}

/** Resolves true when spoken, false when this device cannot speak (the caller then shows the text). */
export function speak(text: string): Promise<boolean> {
  hush();
  const mine = turn;
  return new Promise((resolve) => {
    if (!synth) return resolve(false);
    let started = false;
    let done = false;
    const finish = (ok: boolean) => { if (done) return; done = true; clearTimeout(t1); clearTimeout(t2); if (turn === mine) { held.u = null; settle = null; } resolve(ok); };
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB'; u.rate = 0.9;
    const v = voice(); if (v) u.voice = v;
    u.onstart = () => { started = true; clearTimeout(t1); };
    u.onend = () => finish(started);
    u.onerror = () => finish(false);
    const t1 = setTimeout(() => { if (!started) { synth.cancel(); finish(false); } }, 2500);
    // Some phones never report the end of speech.
    const t2 = setTimeout(() => finish(started), 4000 + text.split(/\s+/).length * 700);
    held.u = u; settle = () => finish(started);
    try { synth.speak(u); } catch { finish(false); }
  });
}

/** Plays the artist's own recording. Resolves false if it will not load or play. */
export function playClip(url: string): Promise<boolean> {
  hush();
  return new Promise((resolve) => {
    if (!clip) return resolve(false);
    let done = false;
    const finish = (ok: boolean) => { if (done) return; done = true; clearTimeout(t); clip.onended = clip.onerror = null; settle = null; resolve(ok); };
    const t = setTimeout(() => finish(clip.currentTime > 0), 25000);
    clip.onended = () => finish(true);
    clip.onerror = () => finish(false);
    settle = () => finish(true);
    clip.src = url;
    clip.play().catch(() => finish(false));
  });
}
