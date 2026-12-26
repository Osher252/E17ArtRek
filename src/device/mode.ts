/* Demo mode is decided once, when the page loads. Turning it on or off reloads the page. */
const FLAG = 'td-demo-on';
const q = new URLSearchParams(location.search).get('demo');
try { if (q === '1') localStorage.setItem(FLAG, '1'); if (q === '0') localStorage.removeItem(FLAG); } catch { /* private window */ }
const stored = (() => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } })();

export const DEMO = q === '1' || (q !== '0' && stored);
const PREFIX = DEMO ? 'td:demo:' : 'td:';

export function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(PREFIX + key); return v === null ? fallback : (JSON.parse(v) as T); } catch { return fallback; }
}
export function write(key: string, value: unknown): boolean {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch { return false; }
}
/** Clears only this mode's data, or only the named keys. */
export function clear(keys?: string[]) {
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith(PREFIX) && (DEMO || !k.startsWith('td:demo:')) && (!keys || keys.includes(k.slice(PREFIX.length)))) localStorage.removeItem(k);
  } catch { /* nothing stored */ }
}
export function setDemo(on: boolean) { location.assign(on ? '/?demo=1' : '/?demo=0'); }

export function newId(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
export const roll = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
