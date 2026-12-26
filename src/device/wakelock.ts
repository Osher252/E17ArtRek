/** Keeps the screen on until the returned function is called. `onMissing` runs if the phone cannot. */
export function keepAwake(onMissing: () => void): () => void {
  let lock: WakeLockSentinel | null = null;
  let live = true;
  const get = async () => {
    if (!live || document.visibilityState !== 'visible') return;
    try { lock = await navigator.wakeLock.request('screen'); if (!live) void lock.release(); } catch { if (live) onMissing(); }
  };
  if ('wakeLock' in navigator) { void get(); document.addEventListener('visibilitychange', get); } else onMissing();
  return () => { live = false; document.removeEventListener('visibilitychange', get); void lock?.release().catch(() => {}); };
}
