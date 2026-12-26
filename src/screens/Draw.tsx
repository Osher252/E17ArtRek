import { useMemo, useState } from 'react';
import { useGame } from '../state';
import { org as t } from '../copy';
import { drawEntries, drawWinner } from '../game/draw';
import { hashClaimCode } from '../game/identity';
import { newId, roll } from '../device/mode';
import { now } from '../device/clock';
import { OrgShell } from './Organiser';
import type { Winner } from '../game/types';

export function Draw() {
  return <OrgShell><Inner /></OrgShell>;
}
function Inner() {
  const { world, cases, spots, store, refresh } = useGame();
  const entries = useMemo(() => drawEntries(world.families, world.finds, cases, spots), [world, cases, spots]);
  const [prize, setPrize] = useState('');
  const [last, setLast] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [found, setFound] = useState<Winner | 'none' | null>(null);
  const nameOf = (id: string) => world.families.find((f) => f.id === id)?.nickname ?? '';

  const draw = async () => {
    setBusy(true);
    try {
      const w = drawWinner(entries, world.winners.map((x) => x.familyId), roll());
      if (!w) { setLast(t.noEntries); return; }
      await store.addWinner({ id: newId(), familyId: w.family.id, prizeLabel: prize.trim(), drawnAt: now().toISOString(), claimed: false });
      setLast(t.winner(w.family.nickname)); setPrize(''); await refresh();
    } catch (e) { setLast(t.saveFailed((e as Error).message)); } finally { setBusy(false); }
  };
  const check = () => {
    const hash = hashClaimCode(code);
    const ids = world.families.filter((f) => f.claimHash === hash).map((f) => f.id);
    const mine = world.winners.filter((w) => ids.includes(w.familyId));
    setFound(mine.find((w) => !w.claimed) ?? mine[0] ?? 'none');
  };
  const claim = async (w: Winner) => { try { await store.claimWinner(w.id); await refresh(); setFound(null); setCode(''); setLast(''); } catch (e) { setLast(t.saveFailed((e as Error).message)); } };
  return (<>
    <h1 className="mb-4 text-3xl font-bold">{t.drawTitle}</h1>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="grid gap-5">
        <form className="card grid gap-3" onSubmit={(e) => { e.preventDefault(); void draw(); }}>
          <label className="font-bold">{t.prize}<input className="field font-normal" required value={prize} placeholder={t.prizePlaceholder} onChange={(e) => setPrize(e.target.value)} /></label>
          <button className="btn-main" disabled={busy || !prize.trim()}>{t.drawButton}</button>
          {last && <p role="status" className="text-2xl font-bold text-solved">{last}</p>}
        </form>
        <form className="card grid gap-3" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <label className="font-bold">{t.check}<input className="field font-type text-2xl! uppercase" autoComplete="off" spellCheck={false} value={code} onChange={(e) => { setCode(e.target.value); setFound(null); }} /></label>
          <button className="btn-line" disabled={!code.trim()}>{t.checkButton}</button>
          {found === 'none' && <p role="status">{t.checkNo}</p>}
          {found && found !== 'none' && <div role="status" className="grid gap-3"><p className="text-xl">{found.claimed ? t.checkUsed(nameOf(found.familyId)) : t.checkYes(nameOf(found.familyId), found.prizeLabel)}</p>
            {!found.claimed && <button type="button" className="btn-main" onClick={() => void claim(found)}>{t.markClaimed}</button>}</div>}
        </form>
        <section className="card"><h2 className="mb-2 font-bold">{t.earlier}</h2>{world.winners.length ? <ul className="grid gap-2">{world.winners.map((w) => <li key={w.id}><b>{nameOf(w.familyId)}</b>: {w.prizeLabel}. {w.claimed ? t.claimed : t.unclaimed}</li>)}</ul> : <p>{t.noWinners}</p>}</section>
      </div>
      <section className="card max-h-[80vh] overflow-y-auto"><table className="w-full"><thead><tr className="border-b-2 border-ink text-left"><th>{t.agency}</th><th className="text-right">{t.tickets}</th></tr></thead>
        <tbody>{entries.map((e) => <tr key={e.family.id} className="border-b border-rule"><td className="py-1">{e.family.nickname}</td><td className="text-right tabular-nums">{e.tickets}</td></tr>)}</tbody></table></section>
    </div>
  </>);
}
