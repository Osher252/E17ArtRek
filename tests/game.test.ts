import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import type { Family, Find, Spot, Tries } from '../src/game/types';
import { closedCases, scoreFind, ticketCount, visibleSpots } from '../src/game/scoring';
import { schoolsBoard, townPercent } from '../src/game/boards';
import { rumourFor } from '../src/game/rumour';
import { drawEntries, drawWinner } from '../src/game/draw';
import { ADJECTIVES, ANIMALS, CODE_ALPHABET, hashClaimCode, makeClaimCode, sha256 } from '../src/game/identity';
import { isPlayingTime, lastCutoff, londonDay, londonTime } from '../src/game/time';
import { addFogPoint, clearAround, huntedIds, isAtSpot, isCleared, isStill, percentRevealed, steps, TICK_MS, updateShown, warmth } from '../src/game/geo';
import { SEED_CASES, SEED_SCHOOLS, SEED_SPOTS } from '../src/data/seed';

const spots = visibleSpots(SEED_SPOTS, true);
const DAY = '2027-06-05';
const at = (h: number, m = 0, day = DAY) => londonTime(day, h, m);
const find = (spot: Spot, when: Date, familyId = 'f1', points = 10, tries: Tries = 1): Find =>
  ({ id: `${familyId}-${spot.id}`, spotId: spot.id, familyId, tries, points, method: 'gps', travel: 'feet', createdAt: when.toISOString() });
const family = (id: string, schoolId: string | null, when = at(8, 0, '2027-06-01')): Family =>
  ({ id, nickname: `The ${id} Agency`, schoolId, claimHash: '', createdAt: when.toISOString() });
const inCase = (id: string) => spots.filter((s) => s.caseId === id);
const [a, b, c] = inCase('case-07');
const points = (o: Partial<Parameters<typeof scoreFind>[0]> & { spot: Spot }) => {
  const r = scoreFind({ tries: 1, spots, mine: [], rumourSpotId: null, now: at(9), ...o });
  return r.ok ? r.points : r.reason;
};

describe('worked examples from the brief, section 5', () => {
  it('1: first ever find, right first time = 15', () => expect(points({ spot: a })).toBe(15));
  it('2: second find same day, second try = 5', () =>
    expect(points({ spot: b, tries: 2, mine: [find(a, at(8, 30))] })).toBe(5));
  it('3: third find same day, revealed = 2', () =>
    expect(points({ spot: c, tries: 3, mine: [find(a, at(8, 30)), find(b, at(8, 40))] })).toBe(2));
  it('4: later day, first time, closes a case = 35', () => {
    const list = inCase('case-07');
    const mine = list.slice(1).map((s) => find(s, at(9, 0, '2027-06-04')));
    expect(points({ spot: list[0], mine })).toBe(35);
  });
  it('5: rumour spot, not first of the day = 15', () =>
    expect(points({ spot: b, mine: [find(a, at(8, 30))], rumourSpotId: b.id })).toBe(15));
  it('6: already solved is refused', () => expect(points({ spot: a, mine: [find(a, at(8, 30))] })).toBe('already-solved'));
  it('7: 9 solved, 1 closed = 2 tickets', () => expect(ticketCount(9, 1)).toBe(2));
  it('8: 10 solved, 2 closed = 4 tickets', () => expect(ticketCount(10, 2)).toBe(4));
  it('9: a school with 2 families is hidden', () => {
    const fams = [family('p', 'greenleaf'), family('q', 'greenleaf'), ...['r', 's', 't'].map((x) => family(x, 'edinburgh'))];
    expect(schoolsBoard(SEED_SCHOOLS, fams, [], at(18)).map((r) => r.school.id)).toEqual(['edinburgh']);
  });
  it('10: points at 18:05 wait for the next 18:00', () => {
    const fams = ['r', 's', 't'].map((x) => family(x, 'edinburgh'));
    const finds = [find(a, at(18, 5), 'r', 15)];
    expect(schoolsBoard(SEED_SCHOOLS, fams, finds, lastCutoff(at(18, 10)))[0].average).toBe(0);
    expect(schoolsBoard(SEED_SCHOOLS, fams, finds, lastCutoff(at(18, 0, '2027-06-06')))[0].average).toBe(5);
  });
});

describe('time', () => {
  it('uses London days in summer and winter', () => {
    expect(londonDay(new Date('2027-06-04T23:30:00Z'))).toBe('2027-06-05');
    expect(londonTime('2027-01-05', 18).toISOString()).toBe('2027-01-05T18:00:00.000Z');
    expect(londonTime('2027-06-05', 18).toISOString()).toBe('2027-06-05T17:00:00.000Z');
  });
  it('plays from 07:30 to 19:00', () => {
    expect([at(7, 29), at(7, 30), at(18, 59), at(19)].map(isPlayingTime)).toEqual([false, true, true, false]);
  });
});

describe('rumour', () => {
  const fam = family('f1', null);
  it('is stable for a date and family, even after more finds', () => {
    const first = rumourFor(fam, at(18), spots, [])!;
    expect(rumourFor(fam, at(18), [...spots].reverse(), [find(first, at(18, 30))])!.id).toBe(first.id);
  });
  it('is never a spot already solved, and varies', () => {
    const first = rumourFor(fam, at(18), spots, [])!;
    expect(rumourFor(fam, at(18), spots, [find(first, at(9))])!.id).not.toBe(first.id);
    const ids = new Set(['1', '2', '3', '4', '5', '6'].map((d) => rumourFor(fam, at(18, 0, `2027-06-0${d}`), spots, [])!.id));
    expect(ids.size).toBeGreaterThan(3);
  });
  it('skips evenings before the family joined', () => expect(rumourFor(family('n', null, at(9)), at(18, 0, '2027-06-04'), spots, [])).toBeNull());
});

describe('places and fog', () => {
  const here = { lat: 51.583, lng: -0.0198 };
  const north = (m: number) => ({ lat: here.lat + m / 111195, lng: here.lng });
  const fix = (m: number, accuracy = 10, speed: number | null = 0) => ({ ...north(m), accuracy, speed });
  it('needs 40 m and good accuracy, or a tag', () => {
    expect(isAtSpot(here, fix(39), false)).toBe(true);
    expect(isAtSpot(here, fix(42), false)).toBe(false);
    expect(isAtSpot(here, fix(5, 51), false)).toBe(false);
    expect(isAtSpot(here, null, true)).toBe(true);
  });
  it('needs the family to stand still, when speed is known', () =>
    expect([isStill(fix(0, 5, 1.5)), isStill(fix(0, 5, 1.6)), isStill(fix(0, 5, null))]).toEqual([true, false, true]));
  it('clears 120 m around a point and no more', () => {
    expect(isCleared([here], north(119))).toBe(true);
    expect(isCleared([here], north(121))).toBe(false);
  });
  it('stores points 30 m apart, up to 3,000', () => {
    expect(addFogPoint([here], north(29))).toHaveLength(1);
    expect(addFogPoint([here], north(31))).toHaveLength(2);
    expect(addFogPoint(Array(3000).fill(here), north(500))).toHaveLength(3000);
    expect(clearAround([here], north(500))).toHaveLength(2);
  });
  it('measures the share of spots revealed', () =>
    expect(percentRevealed([{ lat: spots[0].lat, lng: spots[0].lng }], [spots[0], spots[60]])).toBe(50));
  it('ticks faster as the spot gets closer', () =>
    expect([151, 150, 100, 60, 40].map((m) => [warmth(m), TICK_MS[warmth(m)]])).toEqual(
      [['far', null], ['cool', 8000], ['warm', 4000], ['hot', 2000], ['here', null]]));
  it('holds back the hunted marker, then keeps it once shown', () => {
    const pts = [{ lat: a.lat, lng: a.lng }];
    expect(updateShown([], pts, [a], [a.id])).toEqual([]);
    const shown = updateShown([], pts, [a], []);
    expect(shown).toEqual([a.id]);
    expect(updateShown(shown, pts, [a], [a.id])).toEqual([a.id]);
    expect(huntedIds(a, [a, b, c])).not.toContain(a.id);
    expect(huntedIds({ lat: a.lat + 100 / 111195, lng: a.lng }, [a])).toEqual([a.id]);
  });
  it('gives distance in tens of steps', () => expect(steps(84)).toBe(120));
});

describe('town, cases and draw', () => {
  it('counts a spot once however many families solve it', () => {
    const four = spots.slice(0, 4);
    expect(townPercent(four, [find(four[0], at(9)), find(four[0], at(9), 'f2')], at(18))).toBe(25);
    expect(townPercent(four, four.map((s) => find(s, at(9))), at(18))).toBe(100);
  });
  it('closes a case only when every spot is solved', () => {
    const list = inCase('case-07');
    expect(closedCases(SEED_CASES, spots, list.slice(1).map((s) => s.id))).toEqual([]);
    expect(closedCases(SEED_CASES, spots, list.map((s) => s.id)).map((x) => x.id)).toEqual(['case-07']);
  });
  it('weights by tickets and leaves out earlier winners', () => {
    const entries = [{ family: family('p', null), tickets: 3 }, { family: family('q', null), tickets: 1 }, { family: family('z', null), tickets: 0 }];
    expect([0, 0.74, 0.76, 0.999].map((r) => drawWinner(entries, [], r)!.family.id)).toEqual(['p', 'p', 'q', 'q']);
    expect([0, 0.5, 0.999].map((r) => drawWinner(entries, ['p'], r)!.family.id)).toEqual(['q', 'q', 'q']);
    expect(drawWinner(entries, ['p', 'q'], 0.5)).toBeNull();
  });
  it('works out tickets from finds', () => {
    const list = inCase('case-07');
    const e = drawEntries([family('f1', null)], list.map((s) => find(s, at(9))), SEED_CASES, spots);
    expect(e[0].tickets).toBe(Math.floor(list.length / 5) + 1);
  });
});

describe('identity', () => {
  it('has 30 of each word', () => { expect(new Set(ADJECTIVES).size).toBe(30); expect(new Set(ANIMALS).size).toBe(30); });
  it('makes eight characters without 0, O, 1 or I', () => {
    expect(CODE_ALPHABET).toHaveLength(32);
    expect(makeClaimCode(new Uint8Array([0, 31, 32, 255, 7, 8, 9, 10]))).toMatch(/^[2-9A-HJ-NP-Z]{8}$/);
  });
  it('hashes as SHA-256, forgiving spaces and case', () => {
    for (const t of ['', 'ABCD2345', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(200)])
      expect(sha256(t)).toBe(createHash('sha256').update(t).digest('hex'));
    expect(hashClaimCode(' abcd-2345 ')).toBe(sha256('ABCD2345'));
  });
});
