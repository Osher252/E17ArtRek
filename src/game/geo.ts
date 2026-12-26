import type { LatLng, Spot } from './types';

export const ARRIVE_M = 40;
export const MAX_ACCURACY_M = 50;
export const MAX_SPEED = 1.5;
export const FOG_POINT_GAP_M = 30;
export const FOG_CLEAR_M = 120;
export const FOG_MAX_POINTS = 3000;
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

/** Adds a point when it is 30 m or more from every stored one. Returns the same array if nothing changed. */
export function addFogPoint(points: LatLng[], p: LatLng): LatLng[] {
  if (points.length >= FOG_MAX_POINTS) return points;
  if (points.some((q) => metres(p, q) < FOG_POINT_GAP_M)) return points;
  return [...points, { lat: p.lat, lng: p.lng }];
}
/** Clears the fog around a spot opened from its window tag, however close an older point is. */
export function clearAround(points: LatLng[], p: LatLng): LatLng[] {
  if (isCleared(points, p) || points.length >= FOG_MAX_POINTS) return points;
  return [...points, { lat: p.lat, lng: p.lng }];
}
export const isCleared = (points: LatLng[], p: LatLng) => points.some((q) => metres(p, q) <= FOG_CLEAR_M);
export function percentRevealed(points: LatLng[], spots: Spot[]): number {
  if (!spots.length) return 0;
  return Math.round((100 * spots.filter((s) => isCleared(points, s)).length) / spots.length);
}

/** Unsolved spots close enough to be heard but not yet reached. */
export const huntedIds = (from: LatLng | null, unsolved: Spot[]) =>
  from ? unsolved.filter((s) => { const d = metres(from, s); return d <= WARM_M && d > ARRIVE_M; }).map((s) => s.id) : [];

/**
 * Which markers to draw. A marker needs cleared ground, and is held back while its spot is
 * still within ticking range and not yet reached, so the ticks are always heard before anything shows.
 * Once drawn, a marker stays.
 */
export function updateShown(shown: string[], points: LatLng[], spots: Spot[], hunted: string[]): string[] {
  const add = spots.filter((s) => !hunted.includes(s.id) && !shown.includes(s.id) && isCleared(points, s)).map((s) => s.id);
  return add.length ? [...shown, ...add] : shown;
}
