import type { Family, Find, School, Spot } from './types';

export const MIN_FAMILIES = 3;
export type SchoolRow = { school: School; average: number; families: number; place: number };

const upTo = <T extends { createdAt: string }>(rows: T[], cutoff: Date) =>
  rows.filter((r) => Date.parse(r.createdAt) <= cutoff.getTime());

/** Points per family, counting only what happened up to the cut-off. */
export function schoolsBoard(schools: School[], families: Family[], finds: Find[], cutoff: Date): SchoolRow[] {
  const points = new Map<string, number>();
  for (const f of upTo(finds, cutoff)) points.set(f.familyId, (points.get(f.familyId) ?? 0) + f.points);
  const joined = upTo(families, cutoff);
  const rows = schools.map((school) => {
    const own = joined.filter((f) => f.schoolId === school.id);
    const total = own.reduce((n, f) => n + (points.get(f.id) ?? 0), 0);
    return { school, families: own.length, average: own.length ? total / own.length : 0, place: 0 };
  }).filter((r) => r.families >= MIN_FAMILIES)
    .sort((a, b) => b.average - a.average || a.school.name.localeCompare(b.school.name));
  rows.forEach((r, i) => { r.place = i > 0 && r.average === rows[i - 1].average ? rows[i - 1].place : i + 1; });
  return rows;
}

/** Share of the given (active, visible) spots solved by at least one family by the cut-off. */
export function townPercent(spots: Spot[], finds: Find[], cutoff: Date): number {
  if (!spots.length) return 0;
  const solved = new Set(upTo(finds, cutoff).map((f) => f.spotId));
  const n = spots.filter((s) => solved.has(s.id)).length;
  // Never round up to 100: that number sets off the finale.
  return n === spots.length ? 100 : Math.min(99, Math.round((100 * n) / spots.length));
}
