import type { ReactNode } from 'react';
import { useGame } from '../state';
import { play, print as t } from '../copy';
import { CaseSymbol } from '../components/art';
import { Qr } from '../components/ui';
import type { Case, Spot } from '../game/types';

const Sheet = ({ size, width, children }: { size: 'A4' | 'A5'; width: string; children: ReactNode }) => (
  <div className="mx-auto bg-white p-6 print:p-0" style={{ maxWidth: width }}>
    <style>{`@page { size: ${size}; margin: 12mm }`}</style>
    <button className="wide-main no-print mb-6" onClick={() => print()}>{t.button}</button>{children}
  </div>
);
const Clues = ({ c, spots }: { c: Case; spots: Spot[] }) => (
  <div className="grid grid-cols-2 gap-3">{spots.map((s) => (
    <article key={s.id} className="break-inside-avoid rounded-lg border-2 border-ink p-3 text-[15px] leading-snug"><b className="mb-1 flex items-center gap-2 text-base"><CaseSymbol order={c.order} size={20} />{s.name}</b>{s.clueCard}</article>))}</div>
);
export function CaseFilePrint() {
  const g = useGame();
  if (!g.identity) return <p className="p-8 text-xl">{t.noFamily}</p>;
  const got = (c: Case) => g.spots.filter((s) => s.caseId === c.id && g.solved.has(s.id));
  const part = g.cases.filter((c) => !g.closed.includes(c) && got(c).length);
  return (
    <Sheet size="A4" width="210mm">
      <header className="mb-6 border-b-4 border-ink pb-4 text-center"><p>{t.caseTitle}</p><h1 className="text-4xl font-bold">{g.identity.family.nickname}</h1><p className="mt-3 text-xl">{t.summary(g.solved.size)}</p></header>
      {!g.closed.length && <p className="mb-5">{t.noneClosed}</p>}
      {g.closed.map((c) => <section key={c.id} className="mb-7"><div className="mb-3 flex items-center justify-between gap-4"><h2 className="text-2xl font-bold">{c.title}</h2><span className="stamp">{play.caseClosed}</span></div><Clues c={c} spots={got(c)} /></section>)}
      {part.length > 0 && <><h2 className="mb-3 text-xl font-bold">{t.soFar}</h2>{part.map((c) => <section key={c.id} className="mb-4"><h3 className="mb-2 font-bold">{c.title}</h3><Clues c={c} spots={got(c)} /></section>)}</>}
      <footer className="mt-8 text-center text-sm">{play.title}. {play.credit}</footer>
    </Sheet>
  );
}
export function NotebookPrint() {
  const { world, cases } = useGame();
  const list = cases.length ? cases : [...world.cases].sort((a, b) => a.order - b.order);
  return (
    <Sheet size="A5" width="148mm">
      <header className="mb-5 flex items-end justify-between border-b-4 border-ink pb-3"><h1 className="text-3xl font-bold">{t.notebook}</h1></header>
      <p className="mb-5 flex items-end gap-2">{t.belongs}<span className="flex-1 border-b-2 border-ink" /></p>
      {list.map((c) => (
        <section key={c.id} className="mb-5 break-inside-avoid"><h2 className="mb-2 flex items-center gap-2 text-lg font-bold"><CaseSymbol order={c.order} size={22} />{c.title}</h2>
          <div className="h-[30mm] rounded-lg border-2 border-ink p-2 text-sm text-faded">{t.sketch}</div>
          <div className="text-sm text-faded" aria-label={t.notes}>{[0, 1, 2].map((i) => <div key={i} className="h-[8mm] border-b border-ink" />)}</div></section>))}
    </Sheet>
  );
}
export function Stickers() {
  const { spots } = useGame();
  return (
    <Sheet size="A4" width="210mm">
      {!spots.length && <p>{t.noStickers}</p>}
      <div className="grid grid-cols-2 gap-4">{spots.map((s) => (
        <article key={s.id} className="flex break-inside-avoid flex-col items-center gap-1 rounded-2xl border-4 border-ink p-4 text-center"><h2 className="flex min-h-[3rem] items-center text-xl font-bold leading-tight">{s.name}</h2>
          <Qr text={`${location.origin}/s/${s.code}`} size={170} /><p className="text-base font-bold">{play.hiddenHere}</p><p className="text-sm">{t.code(s.code)}</p></article>))}</div>
    </Sheet>
  );
}
