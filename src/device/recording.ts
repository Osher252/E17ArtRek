export const MAX_CLIP_MS = 20000;
export type Recording = { stop: () => void; result: Promise<Blob | null> };

/** Rejects if the microphone is refused or missing. */
export async function record(): Promise<Recording> {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices) throw new Error('no microphone');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  // MP4 first: every phone can play it back. Chrome and Firefox may only offer WebM.
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
  const parts: Blob[] = [];
  let timer = 0;
  const result = new Promise<Blob | null>((resolve) => {
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => {
      clearTimeout(timer); stream.getTracks().forEach((t) => t.stop());
      resolve(parts.length ? new Blob(parts, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] }) : null);
    };
  });
  rec.start();
  const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
  timer = window.setTimeout(stop, MAX_CLIP_MS);
  return { stop, result };
}
