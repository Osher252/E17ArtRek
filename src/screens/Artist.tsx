import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useGame } from '../state';
import { artist as t } from '../copy';
import { newId } from '../device/mode';
import { now } from '../device/clock';
import { MAX_CLIP_MS, record, type Recording } from '../device/recording';
import { hush, unlockVoice } from '../device/speech';
import { SpotPlay } from '../components/SpotPlay';

export const MAX_WORDS = 45;
export const countWords = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export function Artist() {
  const { code = '' } = useParams();
  const { world, store } = useGame();
  const spot = world.spots.find((s) => s.code === code.toUpperCase());
  const [text, setText] = useState('');
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState<[string, string, string]>(['', '', '']);
  const [correct, setCorrect] = useState<0 | 1 | 2 | null>(null);
  const [speaker, setSpeaker] = useState('');
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [rec, setRec] = useState<Recording | null>(null);
  const [left, setLeft] = useState(20);
  const [micNo, setMicNo] = useState(false);
  const [stage, setStage] = useState<'form' | 'preview' | 'done'>('form');
  const [heard, setHeard] = useState(0);
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');
  const sent = useRef<string>(newId());
  const recRef = useRef<Recording | null>(null); recRef.current = rec;
  useEffect(() => () => { recRef.current?.stop(); hush(); }, []);

  if (!spot) return <Shell><h1 className="text-3xl font-bold">{t.unknown}</h1></Shell>;
  if (stage === 'done') return <Shell><span className="stamp stamp-land self-center">✓</span><h1 className="text-center text-3xl font-bold">{t.thanks}</h1></Shell>;

  const words = countWords(text);
  const clean = answers.map((a) => a.trim()) as [string, string, string];
  const ok = words > 0 && words <= MAX_WORDS && question.trim() && clean.every(Boolean) && new Set(clean.map((a) => a.toLowerCase())).size === 3 && correct !== null && !rec;

  const startRec = async () => {
    try {
      const r = await record();
      setRec(r); setMicNo(false);
      const began = Date.now();
      const tick = setInterval(() => setLeft(Math.max(0, Math.ceil((MAX_CLIP_MS - (Date.now() - began)) / 1000))), 250);
      const blob = await r.result;
      clearInterval(tick); setRec(null); setLeft(20);
      if (blob) setClip((old) => { if (old) URL.revokeObjectURL(old.url); return { blob, url: URL.createObjectURL(blob) }; });
    } catch { setRec(null); setMicNo(true); }
  };
  const send = async () => {
    setState('sending'); hush();
    try {
      await store.submit({ id: sent.current, spotCode: spot.code, speaker: speaker.trim() || null, voiceText: text.trim(), voiceClipPath: null, question: question.trim(), answers: clean, correctIndex: correct!, createdAt: now().toISOString(), reviewed: false }, clip?.blob ?? null);
      setStage('done');
    } catch { sent.current = newId(); setState('failed'); }
  };

  if (stage === 'preview') return (
    <Shell>
      <h1 className="text-2xl font-bold">{t.previewTitle}</h1>
      <div className="notebook mx-auto h-[560px] w-full max-w-[370px] overflow-y-auto rounded-3xl border-8 border-ink bg-paper p-5">
        <SpotPlay key={heard} spot={{ name: spot.name, voiceText: text.trim(), question: question.trim(), answers: clean, correctIndex: correct!, speaker: speaker.trim() || null }} clip={clip?.url ?? null} onDone={() => setHeard(heard + 1)} />
      </div>
      {heard > 0 && <p className="text-center">{t.previewDone}</p>}
      {state === 'failed' && <p role="alert" className="card">{t.failed}</p>}
      <button className="btn-main" disabled={state === 'sending'} onClick={() => void send()}>{state === 'sending' ? t.sending : t.send}</button>
      <button className="btn-line" onClick={() => { hush(); setStage('form'); }}>{t.edit}</button>
    </Shell>);

  return (
    <Shell>
      <header><h1 className="text-3xl font-bold">{t.title}</h1><p className="mt-2 text-xl font-bold">{t.forSpot(spot.name)}</p><p>{t.intro}</p></header>
      <section className="grid gap-2">
        <label htmlFor="line" className="text-xl font-bold">1. {t.q1}</label><p>{t.q1hint}</p>
        <textarea id="line" className="field" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
        <p className={words > MAX_WORDS ? 'font-bold underline' : ''} aria-live="polite">{t.count(words)}</p>
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">2. {t.q2}</h2><p>{t.q2hint}</p>
        {rec ? <button className="btn-main" onClick={rec.stop}>{t.stop} ({t.left(left)})</button> : <button className="btn-line" onClick={() => void startRec()}>{clip ? t.again : t.record}</button>}
        {clip && !rec && <><audio controls src={clip.url} className="w-full" /><button className="min-h-[48px] underline" onClick={() => setClip(null)}>{t.remove}</button></>}
        {micNo && <p role="status" className="card">{t.micNo}</p>}
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">3. {t.q3}</h2>
        <label>{t.question}<input className="field" value={question} onChange={(e) => setQuestion(e.target.value)} /></label>
        {answers.map((a, i) => (
          <div key={i} className="grid gap-1">
            <label>{t.answer(i + 1)}<input className="field" value={a} onChange={(e) => setAnswers(answers.map((x, j) => (j === i ? e.target.value : x)) as [string, string, string])} /></label>
            <label className="flex min-h-[44px] items-center gap-3"><input type="radio" name="correct" className="h-6 w-6 accent-solved" checked={correct === i} onChange={() => setCorrect(i as 0 | 1 | 2)} />{t.correct}</label>
          </div>))}
      </section>
      <section><label className="text-xl font-bold">4. {t.q4} <span className="font-normal">({t.optional})</span><input className="field mt-2 font-normal" value={speaker} onChange={(e) => setSpeaker(e.target.value)} /></label></section>
      {!ok && <p>{t.incomplete}</p>}
      <button className="btn-main" disabled={!ok} onClick={() => { unlockVoice(); setHeard(0); setState('idle'); setStage('preview'); scrollTo(0, 0); }}>{t.preview}</button>
    </Shell>
  );
}
const Shell = ({ children }: { children: React.ReactNode }) => <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-7 p-5 py-8">{children}</main>;
