import type { Family, Find, Spot } from './types';
import { hash32 } from './random';
import { londonDay } from './time';

/**
 * The spot whose riddle this family is given at the 18:00 in `evening`.
 * Chosen only from the date, the family and what they had solved by then, so it never shifts afterwards.
 * A family that joined after that evening has no rumour yet.
 */
export function rumourFor(family: Pick<Family, 'id' | 'createdAt'>, evening: Date, spots: Spot[], mine: Find[]): Spot | null {
  if (Date.parse(family.createdAt) > evening.getTime()) return null;
  const solved = new Set(mine.filter((f) => Date.parse(f.createdAt) <= evening.getTime()).map((f) => f.spotId));
  const day = londonDay(evening);
  let best: Spot | null = null;
  let low = Infinity;
  for (const s of spots) {
    if (solved.has(s.id)) continue;
    const h = hash32(`${day}|${family.id}|${s.id}`);
    if (h < low) { low = h; best = s; }
  }
  return best;
}
