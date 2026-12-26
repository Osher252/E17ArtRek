import type { Case, Find, Spot, Tries } from './types';
import { londonDay } from './time';

export const TRY_POINTS: Record<Tries, number> = { 1: 10, 2: 5, 3: 2 };
export const CASE_BONUS = 20;
export const DAY_BONUS = 5;
export const RUMOUR_BONUS = 5;

/** What families may see: approved spots only, or everything in demo mode. */
export const visibleSpots = (spots: Spot[], demo: boolean) =>
  spots.filter((s) => s.active && (demo || s.status === 'approved'));

export type Score = { ok: true; points: number; base: number; newDay: boolean; closesCase: boolean; rumour: boolean };

/** `spots` is the visible list; `mine` is this family's finds so far. */
export function scoreFind(a: {
  spot: Spot; tries: Tries; spots: Spot[]; mine: Find[]; rumourSpotId: string | null; now: Date;
}): Score | { ok: false; reason: 'already-solved' } {
  const { spot, tries, spots, mine, rumourSpotId, now } = a;
  if (mine.some((f) => f.spotId === spot.id)) return { ok: false, reason: 'already-solved' };
  const today = londonDay(now);
  const solved = new Set(mine.map((f) => f.spotId)).add(spot.id);
  const newDay = !mine.some((f) => londonDay(new Date(f.createdAt)) === today);
  const closesCase = spots.filter((s) => s.caseId === spot.caseId).every((s) => solved.has(s.id));
  const rumour = rumourSpotId === spot.id;
  const base = TRY_POINTS[tries];
  return {
    ok: true, base, newDay, closesCase, rumour,
    points: base + (newDay ? DAY_BONUS : 0) + (closesCase ? CASE_BONUS : 0) + (rumour ? RUMOUR_BONUS : 0),
  };
}

export function closedCases(cases: Case[], spots: Spot[], solvedIds: Iterable<string>): Case[] {
  const solved = new Set(solvedIds);
  return cases.filter((c) => {
    const inCase = spots.filter((s) => s.caseId === c.id);
    return inCase.length > 0 && inCase.every((s) => solved.has(s.id));
  });
}

export const ticketCount = (spotsSolved: number, casesClosed: number) => Math.floor(spotsSolved / 5) + casesClosed;
export const totalPoints = (finds: Find[]) => finds.reduce((n, f) => n + f.points, 0);
