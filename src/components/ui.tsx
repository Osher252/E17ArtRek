import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import QRCode from 'qrcode';
import type { Case, Spot } from '../game/types';
import { play } from '../copy';
import { CaseSymbol, Icon } from './art';

export const Nav = () => (
  <nav aria-label={play.navLabel} className="grid shrink-0 grid-cols-4 border-t-3 border-ink bg-card pb-[env(safe-area-inset-bottom)]">
    {(['home', 'map', 'cases', 'schools'] as const).map((k) => (
      <NavLink key={k} to={k === 'home' ? '/' : `/${k}`} end className={({ isActive }) =>
        `flex min-h-[68px] flex-col items-center justify-center text-[18px] leading-tight ${isActive ? 'bg-ink font-bold text-card' : ''}`}>
        <Icon name={k} size={26} />{play.nav[k]}
      </NavLink>
    ))}
  </nav>
);

/** A play screen: scrolling page with the tab bar under it. */
export const Page = ({ children, nav = true, className = '' }: { children: ReactNode; nav?: boolean; className?: string }) => (
  <><main className={`notebook min-h-0 flex-1 overflow-y-auto p-5 ${className}`}>{children}</main>{nav && <Nav />}</>
);

export const Notice = ({ title, children, onBack }: { title: string; children?: ReactNode; onBack?: ReactNode }) => (
  <main className="notebook flex min-h-0 flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
    <h1 className="text-3xl font-bold">{title}</h1>{children}
    {onBack ?? <Link to="/" className="btn-main">{play.goHome}</Link>}
  </main>
);

export const ClueCard = ({ spot, order, landing = false }: { spot: Spot; order: number; landing?: boolean }) => (
  <article className={`card relative ${landing ? 'stamp-shake' : ''}`}>
    <div className="flex items-start gap-3"><span className="text-solved"><CaseSymbol order={order} size={32} /></span><h3 className="text-xl font-bold leading-tight">{spot.name}</h3></div>
    <p className="mt-2 pb-9">{spot.clueCard}</p>
    <span className={`stamp absolute right-3 bottom-2 ${landing ? 'stamp-land' : ''}`}>{play.solved}</span>
  </article>
);
export const orderOf = (cases: Case[], s: Spot) => cases.find((c) => c.id === s.caseId)?.order ?? 1;

export function Qr({ text, size = 160 }: { text: string; size?: number }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { let live = true; void QRCode.toString(text, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }).then((s) => { if (live) setSvg(s); }); return () => { live = false; }; }, [text]);
  return <div role="img" aria-label={text} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />;
}
export const Toggle = ({ label, hint, on, set, words }: { label: string; hint: string; on: boolean; set: (v: boolean) => void; words: [string, string] }) => (
  <button role="switch" aria-checked={on} onClick={() => set(!on)} className="card flex min-h-[64px] w-full items-center justify-between gap-4 text-left">
    <span><b className="block">{label}</b>{hint}</span>
    <span className={`shrink-0 rounded-full border-2 border-ink px-4 py-1 font-bold ${on ? 'bg-solved text-white' : ''}`}>{on ? words[0] : words[1]}</span>
  </button>
);
