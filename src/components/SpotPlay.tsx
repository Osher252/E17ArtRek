import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Spot, Tries } from '../game/types';
import type { DataStore } from '../data/store';
import { hush, playClip, speak } from '../device/speech';
import { play as sound, unlockAudio } from '../device/audio';
import { play } from '../copy';
import { Icon } from './art';

/** Fetches the recording ahead of the button press so it starts at once. */
export function useClip(store: DataStore, ref: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let live = true; setUrl(null); if (ref) void store.clipUrl(ref).then((u) => { if (live) setUrl(u); }); return () => { live = false; }; }, [store, ref]);
  return url;
}
/** The recording if there is one, else the reading voice. False means this phone stayed silent. */
export const tellSpot = async (spot: Pick<Spot, 'voiceText'>, clip: string | null) => (!!clip && (await playClip(clip))) || speak(spot.voiceText);

type Phase = 'intro' | 'listen' | 'text' | 'ask' | 'again' | 'reveal';
type Playable = Pick<Spot, 'name' | 'voiceText' | 'question' | 'answers' | 'correctIndex' | 'speaker'>;

/** One spot from "Open the case" to the answer. The artist's preview uses exactly this. */
export function SpotPlay({ spot, clip, intro, disabled, onDone }: { spot: Playable; clip: string | null; intro?: ReactNode; disabled?: boolean; onDone: (t: Tries) => void }) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [missed, setMissed] = useState<number[]>([]);
  const alive = useRef(true);
  const run = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; hush(); }; }, []);

  const listen = async () => {
    const mine = ++run.current;
    unlockAudio();
    setPhase('listen');
    const heard = await tellSpot(spot, clip);
    if (!alive.current || mine !== run.current) return;
    if (heard) ask(); else setPhase('text');
  };
  const ask = () => { setPhase('ask'); void speak(spot.question); };
  const answer = (i: number) => {
    hush();
    if (i === spot.correctIndex) { sound('right'); onDone(missed.length ? 2 : 1); return; }
    sound('again');
    setMissed([...missed, i]);
    setPhase(missed.length ? 'reveal' : 'again');
  };
  const replay = (
    <button onClick={() => void listen()} className="mx-auto flex min-h-[64px] items-center gap-2 px-4 underline"><Icon name="replay" />{play.replay}</button>
  );

  if (phase === 'intro') return (
    <div className="flex min-h-full flex-col justify-center gap-7 text-center">
      <h1 className="text-4xl font-bold">{spot.name}</h1>
      {intro}
      <button className="btn-main min-h-[96px]! text-2xl!" disabled={disabled} onClick={() => void listen()}>{play.openCase}</button>
    </div>
  );
  if (phase === 'listen') return (
    <div className="flex min-h-full flex-col items-center justify-center gap-10 text-center" aria-live="polite">
      <h1 className="text-5xl font-bold">{play.lookUp}</h1>{replay}
    </div>
  );
  if (phase === 'text') return (
    <div className="flex min-h-full flex-col justify-center gap-6">
      {spot.speaker && <p>{play.saidBy(spot.speaker)}</p>}
      <p className="text-2xl">{spot.voiceText}</p>
      <button className="btn-main" onClick={ask}>{play.ready}</button>
    </div>
  );
  if (phase === 'reveal') return (
    <div className="flex min-h-full flex-col justify-center gap-7 text-center">
      <h1 className="text-3xl font-bold">{play.reveal(spot.answers[spot.correctIndex])}</h1>
      <button className="btn-main" onClick={() => onDone(3)}>{play.carryOn}</button>
    </div>
  );
  return (
    <div className="flex min-h-full flex-col justify-center gap-4">
      {phase === 'again' && <p role="status" className="appear text-center font-type text-4xl font-bold">{play.lookAgain}</p>}
      <h1 className="pb-2 text-center text-2xl font-bold">{spot.question}</h1>
      {spot.answers.map((a, i) => <button key={i} className="btn-line min-h-[76px]!" disabled={missed.includes(i)} onClick={() => answer(i)}>{a}</button>)}
      {replay}
    </div>
  );
}
