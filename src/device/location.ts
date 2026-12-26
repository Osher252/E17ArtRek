import type { Fix } from '../game/geo';
import type { LatLng } from '../game/types';
import { DEMO, read, write } from './mode';
import { DEMO_CENTRE } from '../data/demo';

export type LocState = { status: 'idle' | 'waiting' | 'ok' | 'refused' | 'unavailable'; fix: Fix | null };
let state: LocState = DEMO
  ? { status: 'ok', fix: { ...read<LatLng>('place', DEMO_CENTRE), accuracy: 5, speed: 0 } }
  : { status: 'idle', fix: null };
const listeners = new Set<() => void>();
const set = (s: LocState) => { state = s; listeners.forEach((l) => l()); };
export const subscribeLocation = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getLocation = () => state;

let watch: number | null = null;
/** Call from inside a tap. The position is only ever used on this phone. */
export function startLocation() {
  if (DEMO) return;
  if (!('geolocation' in navigator)) return set({ status: 'unavailable', fix: null });
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  if (!state.fix) set({ status: 'waiting', fix: null });
  watch = navigator.geolocation.watchPosition(
    ({ coords: c }) => set({ status: 'ok', fix: { lat: c.latitude, lng: c.longitude, accuracy: c.accuracy, speed: c.speed === null || Number.isNaN(c.speed) ? null : c.speed } }),
    (e) => set(e.code === e.PERMISSION_DENIED ? { status: 'refused', fix: null } : { status: 'unavailable', fix: null }),
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 },
  );
}

let walking = 0;
/** Demo only: strolls to a point over two seconds. */
export function walkTo(to: LatLng) {
  if (!DEMO || !state.fix) return;
  const from = state.fix;
  const mine = ++walking;
  const start = performance.now();
  const step = () => {
    if (mine !== walking) return;
    const k = Math.min(1, (performance.now() - start) / 2000);
    set({ status: 'ok', fix: { lat: from.lat + (to.lat - from.lat) * k, lng: from.lng + (to.lng - from.lng) * k, accuracy: 5, speed: 0 } });
    if (k < 1) setTimeout(step, 50); else write('place', to);
  };
  step();
}
