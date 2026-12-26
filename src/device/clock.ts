import { DEMO, read, write } from './mode';
import { DEMO_START } from '../data/demo';
import { addDays, isEvening, londonDay, londonTime } from '../game/time';

/* The only place the app reads the clock. In demo mode it runs from a pretend Saturday at 10:00. */
let base = read<number>('clock', DEMO_START);
let since = Date.now();

export const now = (): Date => new Date(DEMO ? base + (Date.now() - since) : Date.now());

/** Remembers how far demo time has got, so a reload or a second tab never goes back before a find. */
export function saveClock() {
  if (!DEMO) return;
  base = Math.max(now().getTime(), read<number>('clock', 0));
  since = Date.now();
  write('clock', base);
}
export function jumpToSix() {
  const t = now();
  const day = londonDay(t);
  base = londonTime(isEvening(t) ? addDays(day, 1) : day, 18).getTime() + 1000;
  since = Date.now();
  write('clock', base);
}
