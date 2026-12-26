import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGame } from '../state';
import { org as t, artist } from '../copy';
import type { Spot, Submission } from '../game/types';
import { mergeSubmission } from '../data/store';
import { PLACEHOLDER_ANSWER, PLACEHOLDER_QUESTION } from '../data/seed';
import { OrgShell } from './Organiser';
import { countWords, MAX_WORDS } from './Artist';
import { useClip } from '../components/SpotPlay';

type Filter = 'all' | 'placeholder' | 'draft' | 'approved' | 'visit' | 'waiting';
const chip = { placeholder: 'border-dashed border-ink', draft: 'border-ink', approved: 'border-solved bg-solved text-white' };

export function Studio() {
  return <OrgShell><Inner /></OrgShell>;
}
function Inner() {
  const { world, store, refresh } = useGame();
  const [subs, setSubs] = useState<Submission[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [find, setFind] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => { setSubs((await store.submissions().catch(() => [])).filter((s) => !s.reviewed)); }, [store]);
  useEffect(() => { void load(); }, [load, world]);
  const waiting = (s: Spot) => subs.filter((x) => x.spotCode === s.code);
  const test: Record<Filter, (s: Spot) => boolean> = {
    all: () => true, placeholder: (s) => s.status === 'placeholder', draft: (s) => s.status === 'draft', approved: (s) => s.status === 'approved',
    visit: (s) => !s.answerVerified, waiting: (s) => waiting(s).length > 0,
  };
  const labels: Record<Filter, string> = { all: t.allSpots, placeholder: t.placeholder, draft: t.draft, approved: t.approved, visit: t.needVisit, waiting: t.waiting };
  const cases = [...world.cases].sort((a, b) => a.order - b.order);
  const rows = world.spots.filter((s) => test[filter](s) && s.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (<>
    <h1 className="mb-4 text-3xl font-bold">{t.studio}</h1>
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{(Object.keys(labels) as Filter[]).map((f) => (
      <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-xl border-2 border-ink p-3 text-left ${filter === f ? 'bg-ink text-card' : 'bg-card'}`}><span className="block text-3xl font-bold">{world.spots.filter(test[f]).length}</span><span className="text-base leading-tight">{labels[f]}</span></button>))}</div>
    <input className="field mb-5 max-w-md" type="search" placeholder={t.search} aria-label={t.search} value={find} onChange={(e) => setFind(e.target.value)} />
    {!rows.length && <p className="card">{t.nothing}</p>}
    {cases.map((c) => { const list = rows.filter((s) => s.caseId === c.id); return list.length ? (
      <section key={c.id} className="mb-6"><h2 className="mb-2 text-xl font-bold">{c.order}. {c.title}</h2>
        <ul className="grid gap-2">{list.map((s) => (
          <li key={s.id} className="rounded-xl border-2 border-ink bg-card">
            <button aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="flex min-h-[52px] w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-left">
              <b className="flex-1">{s.name}</b>
              {waiting(s).length > 0 && <span className="rounded bg-ink px-2 text-base text-card">{t.newFrom}</span>}
              <span className="text-base">{s.answerVerified ? `✓ ${t.verified}` : t.unverified}</span>
              <span className={`w-28 rounded border-2 px-2 text-center text-base ${chip[s.status]}`}>{t[s.status]}</span>
            </button>
            {open === s.id && <Editor key={s.id} spot={s} subs={waiting(s)} done={async () => { await refresh(); await load(); }} />}
          </li>))}</ul>
      </section>) : null; })}
  </>);
}

function Clip({ src }: { src: string | null }) {
  const { store } = useGame();
  const url = useClip(store, src);
  return url ? <audio controls src={url} className="w-full max-w-md" /> : null;
}
function Editor({ spot, subs, done }: { spot: Spot; subs: Submission[]; done: () => Promise<void> }) {
  const { store } = useGame();
  const [d, setD] = useState(spot);
  const [from, setFrom] = useState<Submission | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const put = (p: Partial<Spot>) => { setD({ ...d, ...p }); setMsg(''); };
  const words = countWords(d.voiceText);
  const real = d.question.trim() && d.question !== PLACEHOLDER_QUESTION && d.answers.every((a) => a.trim() && a !== PLACEHOLDER_ANSWER) && new Set(d.answers.map((a) => a.trim().toLowerCase())).size === 3;
  const act = async (f: () => Promise<void>) => { setBusy(true); try { await f(); await done(); setMsg(t.saved); } catch (e) { setMsg(t.saveFailed((e as Error).message)); } finally { setBusy(false); } };
  const text = (k: keyof typeof t.field, long = false) => {
    const p = { id: `${spot.id}-${k}`, className: 'field text-base!', value: String(d[k] ?? ''), onChange: (e: { target: { value: string } }) => put({ [k]: k === 'speaker' ? e.target.value || null : e.target.value }) };
    return <label className="block text-base font-bold">{t.field[k]}{long ? <textarea rows={3} {...p} /> : <input {...p} />}</label>;
  };
  const coord = (k: 'lat' | 'lng') => <label className="block text-base font-bold">{t.field[k]}<input type="number" step="0.0001" className="field text-base!" value={d[k]} onChange={(e) => { const n = e.target.valueAsNumber; if (Number.isFinite(n)) put({ [k]: n }); }} /></label>;
  return (
    <div className="grid gap-4 border-t-2 border-rule p-4 text-base">
      {subs.map((s) => (
        <section key={s.id} className="grid gap-2 rounded-lg border-2 border-solved p-3">
          <b>{t.newFrom}{s.speaker ? `: ${s.speaker}` : ''}</b><p>{s.voiceText}</p><Clip src={s.voiceClipPath} />
          <p><b>{s.question}</b> {s.answers.map((a, i) => (i === s.correctIndex ? `${a} ✓` : a)).join(' / ')}</p>
          <button className="wide-main justify-self-start" onClick={() => { setD({ ...mergeSubmission(d, s), answerVerified: false }); setFrom(s); setMsg(t.loaded); }}>{t.use}</button>
        </section>))}
      <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
        <div className="grid content-start gap-3">{text('name')}{text('voiceText', true)}<p className={words > MAX_WORDS ? 'font-bold underline' : ''}>{artist.count(words)}</p>{text('clueCard', true)}{text('riddle')}{text('speaker')}</div>
        <div className="grid content-start gap-3">{text('question')}
          <fieldset className="grid gap-2"><legend className="font-bold">{t.answers}</legend>{d.answers.map((a, i) => (
            <span key={i} className="flex items-center gap-2"><input type="radio" className="h-6 w-6 accent-solved" name={`${spot.id}-right`} aria-label={artist.correct} checked={d.correctIndex === i} onChange={() => put({ correctIndex: i as 0 | 1 | 2, answerVerified: false })} />
              <input className="field text-base!" aria-label={artist.answer(i + 1)} value={a} onChange={(e) => put({ answers: d.answers.map((x, j) => (j === i ? e.target.value : x)) as Spot['answers'] })} /></span>))}</fieldset>
          {(['answerVerified', 'stepFree', 'active'] as const).map((k) => <label key={k} className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-6 w-6 accent-solved" checked={d[k]} onChange={(e) => put({ [k]: e.target.checked })} />{{ answerVerified: t.tickVerified, stepFree: t.stepFree, active: t.active }[k]}</label>)}
          <div className="grid grid-cols-2 gap-3">{coord('lat')}{coord('lng')}</div>
        </div>
      </div>
      <section><b>{t.clip}: </b>{d.voiceClipUrl ? <><Clip src={d.voiceClipUrl} /><button className="min-h-[44px] underline" onClick={() => put({ voiceClipUrl: null })}>{t.removeClip}</button></> : t.noClip}</section>
      <dl className="grid gap-1 rounded-lg bg-paper p-3">
        <div><b>{t.lookFor}: </b>{d.lookFor}</div>{d.reviewNote && <div><b>{t.caution}: </b>{d.reviewNote}</div>}<div><b>{t.coord}: </b>{t.coordText[d.coordConfidence]}</div>
        {d.sources.length > 0 && <div><b>{t.sources}: </b>{d.sources.map((x) => <a key={x.key} href={x.url} target="_blank" rel="noreferrer" className="mr-3 underline">{x.key}</a>)}</div>}
      </dl>
      {!real && <p>{t.cantApprove}</p>}{words > MAX_WORDS && <p className="font-bold">{t.tooLong}</p>}{real && !d.answerVerified && <p>⚠ {t.warnUnverified}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button className="wide-btn" disabled={busy || words > MAX_WORDS || !!from} onClick={() => void act(() => store.saveSpot(d))}>{t.save}</button>
        {d.status === 'approved' && <button className="wide-btn" disabled={busy} onClick={() => void act(async () => { const next = { ...d, status: 'draft' as const }; await store.saveSpot(next); setD(next); })}>{t.unapprove}</button>}
        {(d.status !== 'approved' || from) && <button className="wide-main" disabled={busy || !real || words > MAX_WORDS} onClick={() => void act(async () => { await store.approve(d, from); setD({ ...d, status: 'approved' }); setFrom(null); })}>{t.approve}</button>}
        <span role="status">{msg}</span>
        <span className="ml-auto flex gap-4"><Link className="underline" to={`/artist/${spot.code}`} target="_blank">{t.artistLink}</Link><Link className="underline" to={`/s/${spot.code}`} target="_blank">{t.stickerLink}</Link></span>
      </div>
    </div>
  );
}
