import { Link } from 'react-router-dom';
import { today, useGame } from '../state';
import { play } from '../copy';
import { ARRIVE_M, MAX_ACCURACY_M, nearest, steps } from '../game/geo';
import { isEvening, isPlayingTime, londonDay } from '../game/time';
import { closedCases } from '../game/scoring';
import { DEMO } from '../device/mode';
import { startLocation } from '../device/location';
import { Page } from '../components/ui';

function EveningReport() {
  const g = useGame();
  const day = today(g);
  const r = play.report;
  const isToday = (iso: string) => londonDay(new Date(iso)) === day;
  const todays = g.mine.filter((f) => isToday(f.createdAt));
  const before = closedCases(g.cases, g.spots, g.mine.filter((f) => !isToday(f.createdAt)).map((f) => f.spotId));
  const newlyClosed = g.closed.filter((c) => !before.includes(c)).map((c) => c.title);
  const school = g.world.schools.find((s) => s.id === g.identity!.family.schoolId);
  const i = g.board.findIndex((x) => x.school.id === school?.id);
  const at = (n: number) => g.board[n]?.school.name;
  let line: string;
  if (school && i >= 0) {
    const me = g.board[i];
    const above = g.board[i - 1];
    line = above ? (above.place === me.place ? r.level(school.name, me.place, above.school.name) : r.behind(school.name, me.place, above.school.name))
      : at(1) ? (g.board[1].place === 1 ? r.level(school.name, 1, at(1)) : r.ahead(school.name, at(1))) : r.only(school.name);
  } else if (school) line = r.few(school.name);
  else line = at(0) ? r.leader(at(0)) : r.none;
  return (
    <section className="card appear mb-6 border-4! text-xl">
      <h2 className="mb-2 font-type text-2xl font-bold">{play.reportTitle}</h2>
      <ol className="grid gap-3">
        <li>{r.today(r.solved(todays.length, newlyClosed))}</li><li>{r.school(line)}</li><li>{r.town(g.town)}</li>
        <li>{r.rumour(g.rumour?.riddle ?? r.noRumour)}</li>
      </ol>
      <button className="btn-main mt-4" onClick={() => g.update({ reportDay: day })}>{play.dismiss}</button>
    </section>
  );
}

const R = 118;
const LEN = 2 * Math.PI * R;
export function Home() {
  const g = useGame();
  const { fix, status } = g.loc;
  const near = fix && fix.accuracy <= MAX_ACCURACY_M ? nearest(fix, g.unsolved) : null;
  const here = g.hereSpot;
  const fill = near ? Math.max(0.03, Math.min(1, 1 - (near.distance - ARRIVE_M) / 460)) : 0;
  const lost = status === 'refused' || status === 'unavailable';
  const asleep = !DEMO && !isPlayingTime(g.now);
  const won = g.world.winners.find((w) => w.familyId === g.identity!.family.id && !w.claimed);

  let middle: string;
  if (!g.spots.length) middle = play.noSpots;
  else if (!g.unsolved.length) middle = play.allSolved;
  else if (here) middle = play.here;
  else if (near) middle = play.aboutSteps(steps(near.distance));
  else middle = lost ? play.refused : fix ? play.stillFinding : play.findingYou;
  const small = middle.length > 24;

  return (
    <Page>
      <header className="mb-4 flex items-start justify-between gap-3">
        <h1 className="text-xl font-bold leading-tight">{g.identity!.family.nickname}{g.world.offline && <span className="ml-2 rounded border-2 border-faded px-2 text-[18px] font-normal text-faded">{play.offline}</span>}</h1>
        <Link to="/grown-ups" className="-mt-3 flex min-h-[64px] items-center underline">{play.grownUps}</Link>
      </header>
      {won && <Link to="/won" className="btn-main mb-5 bg-solved!">{play.wonBanner}</Link>}
      {isEvening(g.now) && g.identity!.reportDay !== today(g) && <EveningReport />}
      <div className="relative mx-auto h-[264px] w-[264px]">
        <svg viewBox="0 0 264 264" className="h-full w-full" aria-hidden="true">
          <circle cx="132" cy="132" r={R} fill="var(--color-card)" stroke="var(--color-rule)" strokeWidth="22" />
          <circle cx="132" cy="132" r={R} fill="none" stroke={here ? 'var(--color-solved)' : 'var(--color-ink)'} strokeWidth="22" strokeLinecap="round" strokeDasharray={`${LEN * fill} ${LEN}`} transform="rotate(-90 132 132)" style={{ transition: 'stroke-dasharray .4s' }} />
        </svg>
        <div className="absolute inset-[34px] flex flex-col items-center justify-center text-center">
          {near && !here && <span>{play.nearest}</span>}
          <b className={small ? 'text-[18px] leading-snug' : 'text-3xl leading-tight'}>{middle}</b>
        </div>
      </div>
      <div className="mt-6 grid gap-4">
        {asleep && <p className="card text-center text-xl font-bold">{play.asleep}</p>}
        {here && <Link to={`/spot/${here.id}`} className="btn-main">{play.openCase}</Link>}
        {lost && <button className="btn-line" onClick={startLocation}>{play.tryAgain}</button>}
        <section className="card">
          <h2 className="font-type font-bold">{play.rumourTitle}</h2>
          <p className="text-xl">{g.rumour?.riddle ?? (g.unsolved.length ? play.noRumour : play.allSolved)}</p>
          {g.rumour && g.solved.has(g.rumour.id) && <p className="font-bold text-solved">{play.rumourSolved}</p>}
        </section>
        <Link to="/cases" className="card flex min-h-[64px] items-center text-xl font-bold">{play.tickets(g.tickets)}</Link>
        <Link to="/pocket" className="btn-main bg-night!">{play.pocket}</Link>
      </div>
    </Page>
  );
}
