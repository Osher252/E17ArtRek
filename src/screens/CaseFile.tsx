import { Link } from 'react-router-dom';
import { useGame } from '../state';
import { play } from '../copy';
import type { Travel } from '../game/types';
import { isCleared } from '../game/geo';
import { CaseSymbol, Icon } from '../components/art';
import { ClueCard, Page } from '../components/ui';

export function CaseFile() {
  const g = useGame();
  const badges = (['feet', 'scooter', 'bike'] as Travel[]).filter((t) => g.mine.some((f) => f.travel === t));
  return (
    <Page>
      <h1 className="text-3xl font-bold">{play.caseFile}</h1>
      <p className="mb-5 text-xl">{play.total(g.points)}, {play.solvedCount(g.solved.size)}</p>
      {!g.cases.length && <p className="card">{play.noCases}</p>}
      {g.cases.map((c) => {
        const spots = g.spots.filter((s) => s.caseId === c.id);
        const got = spots.filter((s) => g.solved.has(s.id));
        const shut = g.closed.includes(c);
        return (
          <details key={c.id} open={got.length > 0} className="mb-4 rounded-xl border-2 border-ink bg-paper">
            <summary className="flex min-h-[72px] cursor-pointer items-center gap-3 p-3">
              <span className={shut ? 'text-solved' : ''}><CaseSymbol order={c.order} size={36} /></span>
              <span className="flex-1"><span className="block text-faded">{play.caseNumber(c.order)}</span><b className="block text-xl leading-tight">{c.title}</b></span>
              <b>{got.length}/{spots.length}</b>
            </summary>
            <div className="grid gap-3 p-3 pt-0">
              <p>{c.blurb}</p>
              {shut && <p className="py-3 text-center"><span className="stamp text-2xl!">{play.caseClosed}</span></p>}
              {got.map((s) => <ClueCard key={s.id} spot={s} order={c.order} />)}
              {spots.filter((s) => !g.solved.has(s.id)).map((s) => isCleared(g.fog, s) && g.shown.includes(s.id)
                ? <p key={s.id} className="rounded-xl border-2 border-dashed border-ink p-4">{s.riddle}</p>
                : <p key={s.id} className="rounded-xl border-2 border-dashed border-sepia p-3 text-center text-3xl font-bold text-faded" aria-label={play.notFound}>{play.unknown}</p>)}
            </div>
          </details>);
      })}
      <section className="card mt-6 grid gap-3">
        <p className="text-2xl font-bold">{play.tickets(g.tickets)}</p>
        <h2 className="font-bold">{play.badges}</h2>
        {badges.length ? <div className="flex flex-wrap gap-4">{badges.map((t) => <span key={t} className="flex items-center gap-2 text-solved"><Icon name={t} size={40} />{play.badgeText[t]}</span>)}</div> : <p>{play.noBadges}</p>}
      </section>
      <Link to="/case-file-print" className="btn-line mt-4">{play.print}</Link>
    </Page>
  );
}
