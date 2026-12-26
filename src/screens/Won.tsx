import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useGame } from '../state';
import { play } from '../copy';
import { Notice } from '../components/ui';

export function Won() {
  const g = useGame();
  const me = g.identity!;
  const wins = g.world.winners.filter((w) => w.familyId === me.family.id);
  const w = wins.find((x) => !x.claimed) ?? wins[0];
  useEffect(() => { if (w && !me.wonSeen.includes(w.id)) g.update({ wonSeen: [...me.wonSeen, w.id] }); });
  if (!w) return <Notice title={play.notWon} />;
  return (
    <main className="notebook flex flex-1 flex-col items-center justify-center gap-6 p-5 text-center">
      <h1><span className="stamp stamp-land text-4xl!">{play.wonTitle}</span></h1>
      <p className="mt-4 text-3xl font-bold">{w.prizeLabel}</p>
      <p className="card font-type text-5xl font-bold tracking-wider">{me.claimCode}</p>
      <p className="text-2xl">{play.wonShow}</p>
      <Link to="/" className="btn-main">{play.goHome}</Link>
    </main>
  );
}
