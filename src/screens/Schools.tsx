import { today, useGame } from '../state';
import { play } from '../copy';
import { londonDay } from '../game/time';
import { Page } from '../components/ui';
import { Board } from '../components/Board';

export function Schools() {
  const g = useGame();
  return (
    <Page>
      <h1 className="text-3xl font-bold">{play.schools}</h1>
      <p>{play.asOf(londonDay(g.cutoff) === today(g) ? 'today' : 'yesterday')}</p>
      <p className="card my-4 text-xl font-bold">{play.town(g.town)}</p>
      <p className="mb-2 text-right">{play.perFamily}</p>
      <Board rows={g.board} mine={g.identity!.family.schoolId} />
    </Page>
  );
}
