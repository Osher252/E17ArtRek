/* All day boundaries use Europe/London. Nothing here reads the clock. */
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export function londonParts(t: Date) {
  const p: Record<string, number> = {};
  for (const x of fmt.formatToParts(t)) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return p as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

const pad = (n: number) => String(n).padStart(2, '0');
export function londonDay(t: Date): string {
  const p = londonParts(t);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** The instant at which London clocks show this day and hour. */
export function londonTime(day: string, hour: number, minute = 0): Date {
  const [y, m, d] = day.split('-').map(Number);
  const wanted = Date.UTC(y, m - 1, d, hour, minute);
  let t = wanted;
  for (let i = 0; i < 2; i++) {
    const p = londonParts(new Date(t));
    t += wanted - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  }
  return new Date(t);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const CUTOFF_HOUR = 18;
/** The most recent 18:00 at or before now. */
export function lastCutoff(now: Date): Date {
  const today = londonDay(now);
  const c = londonTime(today, CUTOFF_HOUR);
  return c <= now ? c : londonTime(addDays(today, -1), CUTOFF_HOUR);
}

export function isPlayingTime(now: Date): boolean {
  const p = londonParts(now);
  const m = p.hour * 60 + p.minute;
  return m >= 7 * 60 + 30 && m < 19 * 60;
}
export const isEvening = (now: Date) => londonParts(now).hour >= CUTOFF_HOUR;
