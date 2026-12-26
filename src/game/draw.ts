import type { Case, Family, Find, Spot } from './types';
import { closedCases, ticketCount } from './scoring';

export type Entry = { family: Family; tickets: number };

export function drawEntries(families: Family[], finds: Find[], cases: Case[], spots: Spot[]): Entry[] {
  const byFamily = new Map<string, string[]>();
  for (const f of finds) byFamily.set(f.familyId, [...(byFamily.get(f.familyId) ?? []), f.spotId]);
  return families.map((family) => {
    const ids = byFamily.get(family.id) ?? [];
    return { family, tickets: ticketCount(new Set(ids).size, closedCases(cases, spots, ids).length) };
  }).sort((a, b) => b.tickets - a.tickets || a.family.nickname.localeCompare(b.family.nickname));
}

/** Weighted by tickets, leaving out earlier winners. `roll` is a random number in [0, 1). */
export function drawWinner(entries: Entry[], earlierWinnerIds: string[], roll: number): Entry | null {
  const pool = entries.filter((e) => e.tickets > 0 && !earlierWinnerIds.includes(e.family.id));
  let left = roll * pool.reduce((n, e) => n + e.tickets, 0);
  for (const e of pool) { left -= e.tickets; if (left < 0) return e; }
  return null;
}
