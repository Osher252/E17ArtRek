import type { LatLng } from './types';

export const ARRIVE_M = 40;
export const MAX_ACCURACY_M = 50;
export const MAX_SPEED = 1.5;
export const WARM_M = 150;

export function metres(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export type Fix = LatLng & { accuracy: number; speed: number | null };

export const isAtSpot = (spot: LatLng, fix: Fix | null, tagged: boolean) =>
  tagged || (!!fix && fix.accuracy <= MAX_ACCURACY_M && metres(spot, fix) <= ARRIVE_M);

export const isStill = (fix: Fix | null) => !fix || fix.speed === null || fix.speed <= MAX_SPEED;

export const steps = (m: number) => Math.round(m / 0.7 / 10) * 10;

export type Warmth = 'far' | 'cool' | 'warm' | 'hot' | 'here';
export function warmth(m: number): Warmth {
  if (m <= ARRIVE_M) return 'here';
  if (m <= 60) return 'hot';
  if (m <= 100) return 'warm';
  if (m <= WARM_M) return 'cool';
  return 'far';
}
export const TICK_MS: Record<Warmth, number | null> = { far: null, cool: 8000, warm: 4000, hot: 2000, here: null };

export function nearest<T extends LatLng>(from: LatLng | null, spots: T[]): { spot: T; distance: number } | null {
  if (!from) return null;
  let best: { spot: T; distance: number } | null = null;
  for (const spot of spots) {
    const distance = metres(from, spot);
    if (!best || distance < best.distance) best = { spot, distance };
  }
  return best;
}
