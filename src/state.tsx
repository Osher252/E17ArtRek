import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Case, Family, Find, Method, Spot, Travel, Tries } from './game/types';
import { addFogPoint, clearAround, huntedIds, metres, nearest, percentRevealed, TICK_MS, updateShown, WARM_M, warmth, isAtSpot, MAX_ACCURACY_M } from './game/geo';
import type { LatLng } from './game/types';
import { closedCases, scoreFind, ticketCount, totalPoints, visibleSpots, type Score } from './game/scoring';
import { schoolsBoard, townPercent, type SchoolRow } from './game/boards';
import { rumourFor } from './game/rumour';
import { lastCutoff, londonDay } from './game/time';
import { hashClaimCode, makeClaimCode } from './game/identity';
import { demoHeadStart, DEMO_CENTRE, DEMO_START } from './data/demo';
import type { DataStore, World } from './data/store';
import { DEMO, clear, newId, read, write } from './device/mode';
import { jumpToSix, now as clock, saveClock } from './device/clock';
import { getLocation, subscribeLocation, type LocState } from './device/location';
import { play as sound, vibrate } from './device/audio';

export type Identity = {
  family: Family; claimCode: string; animals: string[]; lead: number;
  travel: Travel; travelDay: string; reportDay: string; finaleSeen: boolean; wonSeen: string[];
};
type Solved = Score & { find: Find };
type Game = {
  store: DataStore; world: World; now: Date; loc: LocState; identity: Identity | null; quiet: boolean; setQuiet: (q: boolean) => void;
  spots: Spot[]; cases: Case[]; mine: Find[]; solved: Set<string>; unsolved: Spot[]; closed: Case[]; tickets: number; points: number;
  fog: LatLng[]; shown: string[]; revealed: number; rumour: Spot | null; board: SchoolRow[]; town: number; cutoff: Date;
  hereSpot: Spot | null; tags: Set<string>; tag: (s: Spot) => void;
  refresh: () => Promise<void>; join: (nickname: string, schoolId: string | null, animals: string[]) => Promise<void>;
  solve: (spot: Spot, tries: Tries, method: Method) => Promise<Solved | null>;
  update: (p: Partial<Identity>) => void; toSix: () => void;
};
const Ctx = createContext<Game | null>(null);
export const useGame = () => { const g = useContext(Ctx); if (!g) throw new Error('No game'); return g; };

export function GameProvider({ store, first, children }: { store: DataStore; first: World; children: ReactNode }) {
  const [world, setWorld] = useState(first);
  const [now, setNow] = useState(clock);
  const [identity, setIdentity] = useState<Identity | null>(() => read('me', null));
  const [quiet, setQuietState] = useState(() => read('quiet', false));
  const [fog, setFog] = useState<LatLng[]>(() => read('fog', DEMO ? [DEMO_CENTRE] : []));
  const [shown, setShown] = useState<string[]>(() => read('shown', []));
  const [tags, setTags] = useState<Set<string>>(new Set());
  const loc = useSyncExternalStore(subscribeLocation, getLocation);

  const refresh = useCallback(async () => { const t = clock(); setWorld(await store.load(t)); setNow(t); }, [store]);

  useEffect(() => { if (store.cached()) void refresh(); }, [store, refresh]);
  useEffect(() => {
    const tick = setInterval(() => { setNow(clock()); saveClock(); }, 5000);
    const reload = setInterval(() => void refresh(), 60000);
    const back = () => { if (document.visibilityState === 'visible') { setIdentity(read('me', null)); void refresh(); } };
    // Another tab (Studio, the draw, the artist form) changed something on this device.
    const other = (e: StorageEvent) => { if (e.key?.endsWith(':db')) void refresh(); };
    document.addEventListener('visibilitychange', back); addEventListener('storage', other); addEventListener('online', back);
    return () => { clearInterval(tick); clearInterval(reload); document.removeEventListener('visibilitychange', back); removeEventListener('storage', other); removeEventListener('online', back); };
  }, [refresh]);

  const spots = useMemo(() => visibleSpots(world.spots, DEMO), [world.spots]);
  const cases = useMemo(() => world.cases.filter((c) => spots.some((s) => s.caseId === c.id)).sort((a, b) => a.order - b.order), [world.cases, spots]);
  const familyId = identity?.family.id;
  const mine = useMemo(() => world.finds.filter((f) => f.familyId === familyId), [world.finds, familyId]);
  const solved = useMemo(() => new Set(mine.map((f) => f.spotId)), [mine]);
  const unsolved = useMemo(() => spots.filter((s) => !solved.has(s.id)), [spots, solved]);
  const closed = useMemo(() => closedCases(cases, spots, solved), [cases, spots, solved]);
  const cutoffMs = lastCutoff(now).getTime();
  const cutoff = useMemo(() => new Date(cutoffMs), [cutoffMs]);
  const board = useMemo(() => schoolsBoard(world.schools, world.families, world.finds, cutoff), [world, cutoff]);
  const town = useMemo(() => townPercent(spots, world.finds, cutoff), [spots, world.finds, cutoff]);
  const rumour = useMemo(() => (identity ? rumourFor(identity.family, cutoff, spots, mine) : null), [identity, cutoff, spots, mine]);

  // The fog lives on this phone only.
  const { fix } = loc;
  useEffect(() => { if (fix && fix.accuracy <= MAX_ACCURACY_M && identity) setFog((p) => addFogPoint(p, fix)); }, [fix, identity]);
  useEffect(() => { write('fog', fog); }, [fog]);
  const near = useMemo(() => nearest(fix, unsolved), [fix, unsolved]);
  const hunted = huntedIds(fix, unsolved);
  const huntedKey = hunted.join();
  useEffect(() => { setShown((s) => updateShown(s, fog, spots, hunted)); }, [fog, spots, huntedKey]);
  useEffect(() => { write('shown', shown); }, [shown]);
  const revealed = useMemo(() => percentRevealed(fog, spots), [fog, spots]);
  const hereSpot = near && isAtSpot(near.spot, fix, false) ? near.spot : null;

  const saveMe = (me: Identity) => { write('me', me); setIdentity(me); };
  const update = (p: Partial<Identity>) => { const me = read<Identity | null>('me', identity); if (me) saveMe({ ...me, ...p }); };

  const join: Game['join'] = async (nickname, schoolId, animals) => {
    const claimCode = makeClaimCode(crypto.getRandomValues(new Uint8Array(8)));
    const joined = DEMO ? new Date(DEMO_START - 24 * 3600e3) : clock();
    const family: Family = { id: newId(), nickname, schoolId, claimHash: hashClaimCode(claimCode), createdAt: joined.toISOString() };
    await store.addFamily(family);
    if (DEMO) for (const f of demoHeadStart(family, spots)) await store.addFind(f);
    saveMe({ family, claimCode, animals, lead: 0, travel: 'feet', travelDay: '', reportDay: '', finaleSeen: false, wonSeen: [] });
    await refresh();
  };

  const busy = useRef(false);
  const solve: Game['solve'] = async (spot, tries, method) => {
    if (!identity || busy.current) return null;
    busy.current = true;
    try {
      const t = clock();
      const s = scoreFind({ spot, tries, spots, mine, rumourSpotId: rumour?.id ?? null, now: t });
      if (!s.ok) return null;
      const find: Find = { id: newId(), spotId: spot.id, familyId: identity.family.id, tries, points: s.points, method, travel: identity.travel, createdAt: t.toISOString() };
      setWorld((w) => ({ ...w, finds: [...w.finds, find] }));
      await store.addFind(find).catch(() => { /* still counted for this visit */ });
      saveClock();
      update({ lead: (identity.lead + 1) % identity.animals.length });
      return { ...s, find };
    } finally { busy.current = false; }
  };

  const tag = useCallback((s: Spot) => { setTags((t) => new Set(t).add(s.id)); setFog((p) => clearAround(p, s)); }, []);

  const value: Game = {
    store, world, now, loc, identity, quiet, setQuiet: (q) => { write('quiet', q); setQuietState(q); },
    spots, cases, mine, solved, unsolved, closed, tickets: ticketCount(solved.size, closed.length), points: totalPoints(mine),
    fog, shown, revealed, rumour, board, town, cutoff, hereSpot, tags, tag, refresh, join, solve, update,
    toSix: () => { jumpToSix(); update({ reportDay: '' }); void refresh(); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Forgets this phone's agency (and, in demo mode, puts the whole pretend town back). */
export function resetPhone() {
  clear(DEMO ? undefined : ['me', 'fog', 'shown', 'quiet', 'own']);
  location.assign('/');
}

/* Spots already chimed for on this visit. They go quiet until the family walks away. */
const chimed = new Set<string>();

/** Warmer and colder: ticks on the way in, one chime on arrival. */
export function useWarmer(active: boolean, onArrive?: (s: Spot) => void) {
  const { loc, unsolved, quiet } = useGame();
  const { fix } = loc;
  if (fix) for (const id of chimed) { const s = unsolved.find((x) => x.id === id); if (!s || metres(s, fix) > WARM_M) chimed.delete(id); }
  const usable = !!fix && fix.accuracy <= MAX_ACCURACY_M;
  const near = usable ? nearest(fix, unsolved.filter((s) => !chimed.has(s.id))) : null;
  const heat = near ? warmth(near.distance) : 'far';
  const spotId = near?.spot.id;
  const arrive = useRef(onArrive); arrive.current = onArrive;
  const target = useRef<Spot | null>(null); target.current = near?.spot ?? null;

  useEffect(() => {
    if (!active) return;
    if (heat === 'here' && target.current) {
      chimed.add(target.current.id);
      sound('arrive'); vibrate([120, 60, 120]);
      arrive.current?.(target.current);
      return;
    }
    const every = TICK_MS[heat];
    if (!every || quiet) return;
    const go = () => { sound('tick'); vibrate(30); };
    go();
    const t = setInterval(go, every);
    return () => clearInterval(t);
  }, [active, heat, spotId, quiet]);
  return heat;
}

export const today = (g: Game) => londonDay(g.now);
