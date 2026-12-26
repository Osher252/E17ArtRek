import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useGame } from '../state';
import { org as t, play } from '../copy';
import { londonDay, londonParts } from '../game/time';
import { townPercent } from '../game/boards';
import type { Find, Spot } from '../game/types';

/** Frame and sign-in for every organiser page. */
export function OrgShell({ children }: { children: ReactNode }) {
  const { store, refresh, world } = useGame();
  const [inside, setInside] = useState<boolean | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => { void store.signedIn().then(setInside).catch(() => setInside(false)); }, [store]);
  if (inside === null) return null;
  if (!inside) return (
    <form className="mx-auto mt-16 grid max-w-sm gap-4 p-5" onSubmit={(e) => {
      e.preventDefault(); const d = new FormData(e.currentTarget);
      void store.signIn(String(d.get('email')), String(d.get('password'))).catch(() => false).then(async (ok) => { setBad(!ok); if (ok) { await refresh(); setInside(true); } });
    }}>
      <h1 className="text-3xl font-bold">{t.signIn}</h1>
      <label>{t.email}<input name="email" type="email" required autoComplete="username" className="field" /></label>
      <label>{t.password}<input name="password" type="password" required autoComplete="current-password" className="field" /></label>
      {bad && <p role="alert">{t.badLogin}</p>}<button className="btn-main">{t.go}</button>
    </form>);
  const tab = ({ isActive }: { isActive: boolean }) => `flex min-h-[44px] items-center rounded-lg px-3 ${isActive ? 'bg-ink text-card' : 'underline'}`;
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="no-print mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 border-b-3 border-ink pb-3">
        <b className="mr-4 text-xl">{play.title}: {t.title}</b>
        <NavLink end to="/organiser" className={tab}>{t.nav.dash}</NavLink><NavLink to="/organiser/studio" className={tab}>{t.nav.studio}</NavLink>
        <NavLink to="/organiser/draw" className={tab}>{t.nav.draw}</NavLink><NavLink to="/big-screen" className={tab}>{t.nav.big}</NavLink><NavLink to="/stickers" className={tab}>{t.nav.stickers}</NavLink>
        {store.kind === 'supabase' && <button className="ml-auto min-h-[44px] underline" onClick={() => void store.signOut().then(() => setInside(false))}>{t.out}</button>}
      </header>
      {world.offline && <p role="status" className="card mb-4">{t.offline}</p>}
      {children}
    </div>
  );
}

type Row = { key: string; label: string; value: number; show: string; tip: string };
/** Horizontal bars, one hue, every value written beside its bar. */
function Bars({ rows, max }: { rows: Row[]; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return <ul className="grid gap-[6px]">{rows.map((r) => (
    <li key={r.key} title={r.tip} className="group grid grid-cols-[minmax(0,12rem)_1fr] items-center gap-3 rounded text-base hover:bg-rule/50">
      <span className="truncate text-right">{r.label}</span>
      <span className="flex items-center gap-2"><span className="h-4 rounded-r-[4px] bg-solved" style={{ width: `${(82 * r.value) / top}%`, minWidth: r.value ? 3 : 0 }} /><span className="tabular-nums">{r.show}</span></span>
    </li>))}</ul>;
}
/** Upright columns for days and hours. */
function Columns({ rows }: { rows: Row[] }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return <ul className="flex h-48 items-stretch gap-[2px]">{rows.map((r) => (
    <li key={r.key} title={r.tip} className="flex min-w-0 max-w-20 flex-1 flex-col items-center text-base hover:bg-rule/50">
      <span className="flex w-full flex-1 flex-col items-center justify-end border-b-2 border-ink"><span className="tabular-nums text-sm">{r.show}</span><span className="w-full max-w-6 rounded-t-[4px] bg-solved" style={{ height: `${(78 * r.value) / top}%` }} /></span>
      <span className="whitespace-nowrap text-sm">{r.label}</span>
    </li>))}</ul>;
}
const Panel = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => <section className="card min-w-0"><h2 className="text-xl font-bold">{title}</h2>{hint && <p className="text-base">{hint}</p>}<div className="mt-3">{children}</div></section>;
const Tile = ({ label, value }: { label: string; value: string | number }) => <div className="card"><p className="text-base">{label}</p><p className="text-4xl font-bold">{value}</p></div>;

type SpotStat = { spot: Spot; visits: number; first: number };
export function spotStats(spots: Spot[], finds: Find[]): SpotStat[] {
  const m = new Map(spots.map((s) => [s.id, { spot: s, visits: 0, first: 0 }]));
  for (const f of finds) { const x = m.get(f.spotId); if (x) { x.visits++; if (f.tries === 1) x.first++; } }
  return [...m.values()].sort((a, b) => b.visits - a.visits || a.spot.name.localeCompare(b.spot.name));
}
const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
const cell = (v: string | number) => { const s = String(v); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };

export function Dashboard() {
  const { world, spots, now } = useGame();
  const [all, setAll] = useState(false);
  const { finds } = world;
  const stats = useMemo(() => spotStats(spots, finds), [spots, finds]);
  const days = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const f of finds) { const d = londonDay(new Date(f.createdAt)); m.set(d, (m.get(d) ?? new Set()).add(f.familyId)); }
    return [...m].sort(([a], [b]) => a.localeCompare(b)).slice(-14);
  }, [finds]);
  const hours = useMemo(() => { const h = new Array<number>(24).fill(0); for (const f of finds) h[londonParts(new Date(f.createdAt)).hour]++; return h; }, [finds]);
  const visited = stats.filter((s) => s.visits);
  const missing = stats.filter((s) => !s.visits);
  const travel = (['feet', 'scooter', 'bike'] as const).map((k) => ({ k, n: finds.filter((f) => f.travel === k).length }));
  const dayName = (d: string) => new Date(`${d}T12:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
  const caseTitle = (s: Spot) => world.cases.find((c) => c.id === s.caseId)?.title ?? '';
  const download = () => {
    const lines = [['Spot', 'Case', 'Type', 'Visits', 'Right first time', 'Right first time %'], ...stats.map((s) => [s.spot.name, caseTitle(s.spot), s.spot.type, s.visits, s.first, s.visits ? pct(s.first, s.visits) : ''])];
    const url = URL.createObjectURL(new Blob(['\ufeff', lines.map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'time-detectives-visits.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <OrgShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">{t.nav.dash}</h1><button className="wide-btn" onClick={download}>{t.csv}</button></div>
      <p className="mb-4">{t.totalsOnly}</p>
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label={t.visits} value={stats.reduce((n, s) => n + s.visits, 0).toLocaleString('en-GB')} /><Tile label={t.families} value={world.families.length} />
        <Tile label={t.townNow} value={`${townPercent(spots, finds, now)}%`} /><Tile label={t.notFound} value={missing.length} />
      </div>
      {!finds.length ? <p className="card">{t.empty}</p> : <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 gap-4"><Panel title={t.perSpot}>
          <Bars rows={(all ? visited : visited.slice(0, 20)).map((s) => ({ key: s.spot.id, label: s.spot.name, value: s.visits, show: String(s.visits), tip: `${s.spot.name}: ${t.visitsUnit(s.visits)}` }))} />
          {visited.length > 20 && <button className="wide-btn mt-4" onClick={() => setAll(!all)}>{all ? t.fewer : t.all}</button>}
        </Panel>
          <Panel title={t.firstTry} hint={t.firstTryHint}><Bars max={100} rows={visited.filter((s) => s.visits >= 5).sort((a, b) => a.first / a.visits - b.first / b.visits).slice(0, all ? undefined : 10).map((s) => ({ key: s.spot.id, label: s.spot.name, value: pct(s.first, s.visits), show: `${pct(s.first, s.visits)}%`, tip: `${s.spot.name}: ${s.first} / ${s.visits}` }))} /></Panel>
        </div>
        <div className="grid min-w-0 gap-4">
          <Panel title={t.perDay}><Columns rows={days.map(([d, f]) => ({ key: d, label: dayName(d), value: f.size, show: String(f.size), tip: `${dayName(d)}: ${t.familiesUnit(f.size)}` }))} /></Panel>
          <Panel title={t.perHour}><Columns rows={hours.map((n, h) => ({ key: String(h), label: String(h), value: n, show: n ? String(n) : '', tip: `${h}:00: ${t.visitsUnit(n)}` })).slice(7, 20)} /></Panel>
          <Panel title={t.travel}><Bars rows={travel.map(({ k, n }) => ({ key: k, label: play.travel[k], value: n, show: `${pct(n, finds.length)}%`, tip: `${play.travel[k]}: ${t.visitsUnit(n)}` }))} /></Panel>
          <Panel title={t.nobody}>{missing.length ? <p className="text-base">{missing.map((s) => s.spot.name).join(' · ')}</p> : <p>{t.none}</p>}</Panel>
        </div>
      </div>}
    </OrgShell>
  );
}
