import { useEffect, useMemo } from 'react';
import { today, useGame } from '../state';
import { play } from '../copy';
import { londonDay } from '../game/time';
import { MapView } from '../components/MapView';
import { Board } from '../components/Board';
import { orderOf } from '../components/ui';

export function BigScreen() {
  const g = useGame();
  const { refresh } = g;
  useEffect(() => { const t = setInterval(() => void refresh(), 30000); return () => clearInterval(t); }, [refresh]);
  // Every spot shows. The ones somebody has solved by the cut-off are green.
  const found = useMemo(() => {
    return new Set(g.world.finds.filter((f) => Date.parse(f.createdAt) <= g.cutoff.getTime()).map((f) => f.spotId));
  }, [g.world.finds, g.cutoff]);
  return (
    <main className="grid h-dvh grid-cols-[1fr_minmax(300px,28vw)] grid-rows-[auto_1fr]">
      <header className="col-span-2 flex items-center gap-6 border-b-4 border-ink bg-card px-6 py-3">
        <h1 className="text-[2.4vw] font-bold whitespace-nowrap">{play.town(g.town)}</h1>
        <div className="h-8 flex-1 overflow-hidden rounded-full border-3 border-ink"><div className="h-full bg-solved" style={{ width: `${g.town}%` }} /></div>
      </header>
      <div className="isolate min-h-0"><MapView display centre={{ lat: 51.584, lng: -0.022 }} zoom={14} fitAll={g.spots} markers={g.spots.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, name: found.has(s.id) ? s.name : play.locked, solved: found.has(s.id), order: orderOf(g.cases, s) }))} /></div>
      <aside className="overflow-y-auto border-l-4 border-ink p-5"><h2 className="text-3xl font-bold">{play.schools}</h2><p className="mb-3">{play.asOf(londonDay(g.cutoff) === today(g) ? 'today' : 'yesterday')}, {play.perFamily}</p><Board rows={g.board} /><p className="mt-4 text-base">{play.credit}</p></aside>
    </main>
  );
}
