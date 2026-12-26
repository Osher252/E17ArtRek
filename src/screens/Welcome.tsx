import { useState } from 'react';
import { useGame } from '../state';
import { play } from '../copy';
import { makeNickname } from '../game/identity';
import { roll } from '../device/mode';
import { startLocation } from '../device/location';
import { unlockVoice } from '../device/speech';
import { AnimalFace, FACES, Magnifier } from '../components/art';

const NAMES = Object.keys(FACES);
export function Welcome({ onStart }: { onStart: () => void }) {
  const { join, world } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(() => makeNickname(roll));
  const [school, setSchool] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [animals, setAnimals] = useState<string[]>([]);
  const picking = step - 4;
  const ready = step >= 4 && animals.length === count;

  const start = async () => {
    // One tap frees sound, speech and location. Pocket mode asks for the screen lock itself.
    unlockVoice(); startLocation();
    await join(name, school, animals);
    onStart();
  };
  const pickAnimal = (a: string) => { const next = [...animals, a]; setAnimals(next); if (next.length < count) setStep(step + 1); };
  const back = () => { if (ready || picking > 0) { setAnimals(animals.slice(0, -1)); setStep(4 + animals.length - 1); } else setStep(step - 1); };

  let body;
  if (step === 0) body = (<>
    <div className="mx-auto"><Magnifier size={150} /></div>
    <h1 className="text-5xl font-bold">{play.title}</h1>
    <p className="text-2xl">{play.story}</p>
    <button className="btn-main" onClick={() => setStep(1)}>{play.begin}</button>
    <p className="text-faded">{play.credit}</p>
  </>);
  else if (step === 1) body = (<>
    <h1 className="text-2xl">{play.agencyTitle}</h1>
    <p className="py-6 text-4xl font-bold" aria-live="polite">{name}</p>
    <button className="btn-line" onClick={() => setName(makeNickname(roll))}>{play.reroll}</button>
    <button className="btn-main" onClick={() => setStep(2)}>{play.keepName}</button>
  </>);
  else if (step === 2) body = (<>
    <h1 className="text-3xl font-bold">{play.schoolTitle}</h1>
    <div className="grid gap-3">{[...world.schools, { id: null, name: play.noSchool }].map((s) =>
      <button key={s.name} className="btn-line" onClick={() => { setSchool(s.id); setStep(3); }}>{s.name}</button>)}</div>
  </>);
  else if (step === 3) body = (<>
    <h1 className="text-3xl font-bold">{play.countTitle}</h1><p>{play.countHint}</p>
    <div className="grid grid-cols-2 gap-4">{[1, 2, 3, 4].map((n) =>
      <button key={n} className="btn-line min-h-[110px]! text-5xl!" onClick={() => { setCount(n); setAnimals([]); setStep(4); }}>{n}</button>)}</div>
  </>);
  else if (!ready) body = (<>
    <h1 className="text-3xl font-bold">{play.animalTitle(picking + 1, count)}</h1>
    <div className="grid grid-cols-2 gap-3">{NAMES.map((a) =>
      <button key={a} className="btn-line" disabled={animals.includes(a)} onClick={() => pickAnimal(a)}><AnimalFace name={a} size={48} />{a}</button>)}</div>
  </>);
  else body = (<>
    <h1 className="text-3xl">{play.readyTitle}</h1>
    <p className="text-4xl font-bold">{name}</p>
    <div className="flex justify-center gap-3">{animals.map((a) => <AnimalFace key={a} name={a} size={68} />)}</div>
    <p>{play.readyBody}</p>
    <button className="btn-main min-h-[84px]! text-2xl!" onClick={() => void start()}>{play.start}</button>
  </>);
  return (
    <main className="notebook min-h-0 flex-1 overflow-y-auto p-5">
      <div className="flex min-h-full flex-col justify-center gap-6 text-center">{body}
        {step > 0 && <button className="mx-auto min-h-[64px] px-6 underline" onClick={back}>{play.back}</button>}
      </div>
    </main>
  );
}
