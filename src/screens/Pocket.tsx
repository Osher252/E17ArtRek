import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGame, useWarmer } from '../state';
import { play } from '../copy';
import { TICK_MS } from '../game/geo';
import { isPlayingTime } from '../game/time';
import { DEMO, read, write } from '../device/mode';
import { keepAwake } from '../device/wakelock';
import { audioBlocked, unlockAudio } from '../device/audio';

export const Glow = ({ every, size = 220 }: { every: number; size?: number }) => (
  <div key={every} aria-hidden="true" className="pulse rounded-full bg-glow" style={{ '--beat': `${every}ms`, width: size, height: size, filter: 'blur(18px)' } as CSSProperties} />
);
export function Pocket() {
  const g = useGame();
  const go = useNavigate();
  const [hint, setHint] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const asleep = !DEMO && !isPlayingTime(g.now);
  const heat = useWarmer(!asleep, (s) => go(`/spot/${s.id}`));
  useEffect(() => keepAwake(() => { if (!read('hinted', false)) { write('hinted', true); setHint(true); } }), []);
  useEffect(() => { const t = setInterval(() => setBlocked(audioBlocked()), 1500); return () => clearInterval(t); }, []);
  const every = TICK_MS[heat];
  const line = asleep ? play.asleep : g.loc.status === 'refused' ? play.refused : !g.loc.fix ? play.findingYou : g.loc.fix.accuracy > 50 ? play.stillFinding : g.quiet ? play.pocketQuiet : play.pocketLine;
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-10 bg-night p-8 text-center text-[#9a9384]">
      {g.quiet && every && <div className="absolute inset-0 grid place-items-center"><Glow every={every} size={260} /></div>}
      <h1 className="relative text-3xl">{line}</h1>
      {hint && <p className="relative">{play.keepScreen}</p>}
      {blocked && !g.quiet && <button className="btn relative border-2 border-[#9a9384]" onClick={() => { unlockAudio(); setBlocked(false); }}>{play.wake}</button>}
      <Link to="/" className="absolute bottom-6 flex min-h-[64px] items-center px-6 underline">{play.pocketStop}</Link>
    </main>
  );
}
