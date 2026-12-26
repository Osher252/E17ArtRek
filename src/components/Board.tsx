import type { SchoolRow } from '../game/boards';
import { play } from '../copy';

export const Board = ({ rows, mine }: { rows: SchoolRow[]; mine?: string | null }) => rows.length ? (
  <ol className="grid gap-2">{rows.map((r) => {
    const own = r.school.id === mine;
    return (
      <li key={r.school.id} className={`flex min-h-[56px] items-center gap-3 rounded-lg border-2 px-3 py-2 ${own ? 'border-solved bg-solved text-white' : 'border-ink bg-card'}`}>
        <b className="w-8 text-2xl">{r.place}</b><span className="flex-1 leading-tight"><b>{r.school.name}</b>{own && <span className="block">{play.yours}</span>}</span><b className="text-xl">{r.average.toFixed(1)}</b>
      </li>);
  })}</ol>) : <p className="card">{play.noBoard}</p>;
