import { Component, useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { resetPhone, today, useGame } from './state';
import { demoCopy as d, play } from './copy';
import { DEMO, setDemo } from './device/mode';
import { Notice, Qr } from './components/ui';
import { Welcome } from './screens/Welcome';
import { Finale, TravelToday, Wake } from './screens/Wake';
import { Home } from './screens/Home';
import { Pocket } from './screens/Pocket';
import { SpotScreen, TagLink } from './screens/SpotScreen';
import { MapScreen } from './screens/MapScreen';
import { CaseFile } from './screens/CaseFile';
import { Schools } from './screens/Schools';
import { GrownUps } from './screens/GrownUps';
import { Won } from './screens/Won';
import { Artist } from './screens/Artist';
import { Dashboard } from './screens/Organiser';
import { Studio } from './screens/Studio';
import { Draw } from './screens/Draw';
import { BigScreen } from './screens/BigScreen';
import { CaseFilePrint, NotebookPrint, Stickers } from './screens/Print';

/** Anything unexpected gets a friendly page and a way back, never a blank screen. */
export class Safety extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    return this.state.broken
      ? <div className="phone"><Notice title={play.oops} onBack={<button className="btn-main" onClick={() => location.assign('/')}>{play.goHome}</button>} /></div>
      : this.props.children;
  }
}

function useWide() {
  const q = '(min-width: 821px)';
  const [wide, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return wide;
}

function PhoneFlow() {
  const g = useGame();
  const [awake, setAwake] = useState(false);
  const { pathname } = useLocation();
  const me = g.identity;
  if (!me) return <Welcome onStart={() => setAwake(true)} />;
  if (!awake) return <Wake onWake={() => setAwake(true)} />;
  if (g.town === 100 && !me.finaleSeen) return <Finale />;
  const win = g.world.winners.find((w) => w.familyId === me.family.id && !w.claimed && !me.wonSeen.includes(w.id));
  if (win && pathname === '/') return <Navigate to="/won" replace />;
  if (me.travelDay !== today(g) && pathname !== '/won') return <TravelToday />;
  return (
    <Routes>
      <Route path="/" element={<Home />} /><Route path="/pocket" element={<Pocket />} /><Route path="/map" element={<MapScreen />} />
      <Route path="/cases" element={<CaseFile />} /><Route path="/schools" element={<Schools />} /><Route path="/grown-ups" element={<GrownUps />} />
      <Route path="/spot/:id" element={<SpotScreen />} /><Route path="/s/:code" element={<TagLink />} /><Route path="/won" element={<Won />} />
      <Route path="*" element={<Notice title={play.lost} />} />
    </Routes>
  );
}

function Presenter() {
  const { toSix, spots } = useGame();
  const artistSpot = spots.find((s) => s.type === 'art' && s.caseId === 'case-06') ?? spots[0];
  const links: [string, string][] = [[`/artist/${artistSpot?.code}`, d.sceneArtist], ['/organiser/studio', d.sceneStudio], ['/organiser', d.sceneDash], ['/organiser/draw', d.sceneDraw], ['/big-screen', d.sceneBig], ['/case-file-print', d.scenePrint], ['/notebook-print', d.sceneNotebook], ['/stickers', d.sceneStickers]];
  return (
    <aside className="grid w-64 content-center gap-3">
      <b className="font-type text-2xl">{d.bar}</b><p className="text-base">{d.note}</p>
      <button className="wide-main" onClick={toSix}>{d.jump}</button><button className="wide-btn" onClick={resetDemo}>{d.reset}</button>
      <b className="mt-4">{d.links}</b><ul className="grid gap-1">{links.map(([to, label]) => <li key={to}><Link target="_blank" to={to} className="underline">{label}</Link></li>)}</ul>
    </aside>
  );
}
const resetDemo = () => resetPhone();

function Play() {
  const wide = useWide();
  const { toSix, identity } = useGame();
  if (!DEMO && wide && navigator.maxTouchPoints === 0) return (
    <div className="phone"><Notice title={play.gateTitle} onBack={<><Qr text={location.href} size={240} /><button className="wide-btn" onClick={() => setDemo(true)}>{d.bar}</button></>}><p>{play.gateBody}</p></Notice></div>);
  if (DEMO && wide) return <div className="flex min-h-dvh items-center justify-center gap-14 bg-rule"><div className="phone framed"><PhoneFlow /></div><Presenter /></div>;
  return (
    <div className="phone mx-auto max-w-[820px]">
      <PhoneFlow />
      {DEMO && <div className="shrink-0 bg-ink text-center text-card">
        <p className="px-2 py-1 text-base">{d.phoneNote}</p>
        {identity && <div className="grid grid-cols-2"><button className="min-h-[48px] underline" onClick={toSix}>{d.jump}</button><button className="min-h-[48px] underline" onClick={resetDemo}>{d.reset}</button></div>}
      </div>}
    </div>
  );
}

export const App = () => (
  <Routes>
    <Route path="/artist/:code" element={<Artist />} />
    <Route path="/organiser" element={<Dashboard />} /><Route path="/organiser/studio" element={<Studio />} /><Route path="/organiser/draw" element={<Draw />} />
    <Route path="/big-screen" element={<BigScreen />} />
    <Route path="/case-file-print" element={<CaseFilePrint />} /><Route path="/notebook-print" element={<NotebookPrint />} /><Route path="/stickers" element={<Stickers />} />
    <Route path="*" element={<Play />} />
  </Routes>
);
