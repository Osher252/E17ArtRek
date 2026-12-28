import type { Case, Family, Find, School, Spot, Travel } from '../game/types';
import { seededRandom } from '../game/random';
import { makeNickname, sha256 } from '../game/identity';
import { addDays, lastCutoff, londonDay, londonTime } from '../game/time';
import { scoreFind, visibleSpots } from '../game/scoring';
import { rumourFor } from '../game/rumour';

/** The demo always opens on the same pretend Saturday morning, so it is identical every time. */
export const DEMO_DAY = '2027-06-05';
export const DEMO_START = londonTime(DEMO_DAY, 10).getTime();
export const DEMO_CENTRE = { lat: 51.583, lng: -0.0198 };
/** Case 4 starts one spot short of closed, so the presenter can close a case with a single find. */
export const DEMO_LAST_SPOT = 'the-duelling-men-mural';
const HEAD_START_CASE = 'case-04';

/** About 60 fictional families and four days of finds, the last of them being the demo day itself. */
export function demoWorld(schools: School[], cases: Case[], all: Spot[]): { families: Family[]; finds: Find[] } {
  const spots = visibleSpots(all, true);
  const rand = seededRandom('time-detectives-demo');
  const names = new Set<string>();
  const families: Family[] = [];
  const sizes = [8, 5, 7, 6, 8, 4, 6, 5, 7, 4];
  schools.forEach((school, i) => {
    for (let n = 0; n < sizes[i % sizes.length]; n++) {
      let nickname = makeNickname(rand);
      while (names.has(nickname)) nickname = makeNickname(rand);
      names.add(nickname);
      const id = `demo-family-${families.length + 1}`;
      families.push({ id, nickname, schoolId: school.id, claimHash: sha256(id),
        createdAt: londonTime(addDays(DEMO_DAY, -3), 7, 30).toISOString() });
    }
  });

  // About three in five spots have been found by somebody. The rest stay secret, including the presenter's own targets.
  const found = Math.round(spots.length * 0.62);
  const popular = spots.filter((s) => s.id !== DEMO_LAST_SPOT && s.question !== 'Question to be set on a site visit')
    .map((s) => ({ s, k: rand() })).sort((a, b) => a.k - b.k).slice(0, found).map((x) => x.s);
  // Six of them turn up only on the demo day, so "Jump to 6pm" visibly moves the town meter.
  const fresh = new Set(popular.slice(0, 6).map((s) => s.id));
  const difficulty = new Map(popular.map((s) => [s.id, 0.45 + rand() * 0.5]));

  const finds: Find[] = [];
  const mine = new Map<string, Find[]>(families.map((f) => [f.id, []]));
  for (let d = -3; d <= 0; d++) {
    const day = addDays(DEMO_DAY, d);
    for (const family of families) {
      if (rand() < 0.22) continue;
      const own = mine.get(family.id)!;
      const start = Math.floor(rand() * cases.length);
      const near = popular.filter((s) => { if (d < 0 && fresh.has(s.id)) return false; const o = Number(s.caseId.slice(-2)) - 1; return (o - start + cases.length) % cases.length < 4; });
      const count = 1 + Math.floor(rand() * 5);
      const travel: Travel = rand() < 0.62 ? 'feet' : rand() < 0.6 ? 'scooter' : 'bike';
      // Weekdays cluster on the school run; the Saturday spreads across the day.
      let minute = d === 0 ? 8 * 60 + rand() * 480 : rand() < 0.55 ? 8 * 60 + rand() * 35 : 15 * 60 + 15 + rand() * 90;
      for (let n = 0; n < count; n++) {
        const spot = near[Math.floor(rand() ** 1.6 * near.length)];
        if (!spot || own.some((f) => f.spotId === spot.id)) continue;
        const now = londonTime(day, Math.floor(minute / 60), Math.floor(minute % 60));
        const p = difficulty.get(spot.id)!;
        const r = rand();
        const tries = r < p ? 1 : r < p + (1 - p) * 0.75 ? 2 : 3;
        const rumour = rumourFor(family, lastCutoff(now), spots, own);
        const score = scoreFind({ spot, tries, spots, mine: own, rumourSpotId: rumour?.id ?? null, now });
        if (score.ok) {
          const find: Find = { id: `demo-find-${finds.length + 1}`, spotId: spot.id, familyId: family.id, tries,
            points: score.points, method: rand() < 0.35 ? 'tag' : 'gps', travel, createdAt: now.toISOString() };
          own.push(find); finds.push(find);
        }
        minute += 6 + rand() * 14;
      }
    }
  }
  return { families, finds };
}

/** Yesterday's finds for a newly joined demo player. */
export function demoHeadStart(family: Family, all: Spot[]): Find[] {
  const spots = visibleSpots(all, true);
  const day = addDays(londonDay(new Date(DEMO_START)), -1);
  const out: Find[] = [];
  spots.filter((s) => s.caseId === HEAD_START_CASE && s.id !== DEMO_LAST_SPOT).forEach((spot, i) => {
    const now = londonTime(day, 15, 30 + i * 4);
    const score = scoreFind({ spot, tries: i === 1 ? 2 : 1, spots, mine: out, rumourSpotId: null, now });
    if (score.ok) out.push({ id: `${family.id}-start-${i}`, spotId: spot.id, familyId: family.id, tries: i === 1 ? 2 : 1,
      points: score.points, method: 'gps', travel: 'feet', createdAt: now.toISOString() });
  });
  return out;
}
