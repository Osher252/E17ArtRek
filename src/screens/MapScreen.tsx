import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGame, useWarmer } from '../state';
import { play } from '../copy';
import { TICK_MS } from '../game/geo';
import { DEMO } from '../device/mode';
import { DEMO_CENTRE } from '../data/demo';
import { walkTo } from '../device/location';
import { ClueCard, Nav, orderOf } from '../components/ui';
import { MapView } from '../components/MapView';
import { Glow } from './Pocket';

export function MapScreen() {
  const g = useGame();
  const [picked, setPicked] = useState<string | null>(null);
  // In demo mode the map is where the walking happens, so the ticks play here too.
  const heat = useWarmer(DEMO);
  const every = DEMO ? TICK_MS[heat] : null;
  const spot = g.spots.find((s) => s.id === picked);
  const markers = g.spots.filter((s) => g.shown.includes(s.id)).map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, solved: g.solved.has(s.id), order: orderOf(g.cases, s), name: g.solved.has(s.id) ? s.name : play.locked }));
  return (<>
    <header className="shrink-0 border-b-3 border-ink bg-card px-4 py-2">
      <p className="font-bold">{play.town(g.town)}</p>
      <div className="my-1 h-4 overflow-hidden rounded-full border-2 border-ink" role="meter" aria-valuenow={g.town} aria-valuemin={0} aria-valuemax={100} aria-label={play.town(g.town)}><div className="h-full bg-solved" style={{ width: `${g.town}%` }} /></div>
      <p>{play.uncovered(g.revealed)}</p>
    </header>
    <div className="relative isolate min-h-0 flex-1">
      <MapView centre={g.loc.fix ?? DEMO_CENTRE} clear={g.fog} markers={markers} me={g.loc.fix} onMarker={setPicked}
        onTap={(p) => { setPicked(null); if (DEMO) walkTo(p); }} />
      {every && g.quiet && <div className="pointer-events-none absolute inset-0 z-[900] grid place-items-center"><Glow every={every} size={160} /></div>}
      <div className="pointer-events-none absolute inset-x-3 bottom-7 z-[1000] grid gap-3 *:pointer-events-auto">
        {spot ? <div className="appear">
          {g.solved.has(spot.id) ? <ClueCard spot={spot} order={orderOf(g.cases, spot)} /> : <p className="card text-xl"><b className="block font-type">{play.locked}</b>{spot.riddle}</p>}
          <button className="btn-line mt-2" onClick={() => setPicked(null)}>{play.close}</button>
        </div>
          : g.hereSpot ? <Link to={`/spot/${g.hereSpot.id}`} className="btn-main appear">{play.openCase}</Link>
          : DEMO ? <p className="pointer-events-none! mx-auto rounded-full bg-ink px-5 py-2 text-card">{every ? (g.quiet ? play.watchGlow : play.listen) : play.tapToWalk}</p> : null}
      </div>
    </div>
    <Nav />
  </>);
}
