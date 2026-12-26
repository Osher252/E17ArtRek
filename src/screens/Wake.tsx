import { today, useGame } from '../state';
import { play } from '../copy';
import { startLocation } from '../device/location';
import { unlockVoice } from '../device/speech';
import { Icon, Magnifier } from '../components/art';

export const Wake = ({ onWake }: { onWake: () => void }) => (
  <button className="notebook flex flex-1 flex-col items-center justify-center gap-8 p-6 text-3xl font-bold" onClick={() => { unlockVoice(); startLocation(); onWake(); }}>
    <Magnifier size={170} />{play.wake}
  </button>
);
export function TravelToday() {
  const g = useGame();
  return (
    <main className="notebook flex min-h-0 flex-1 flex-col justify-center gap-5 overflow-y-auto p-5 text-center">
      <h1 className="text-3xl font-bold">{play.travelTitle}</h1>
      {(['feet', 'scooter', 'bike'] as const).map((t) => (
        <button key={t} className="btn-line min-h-[120px]! text-2xl!" onClick={() => g.update({ travel: t, travelDay: today(g) })}><Icon name={t} size={68} />{play.travel[t]}</button>
      ))}
    </main>
  );
}
export function Finale() {
  const g = useGame();
  return (
    <main className="notebook flex flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
      <span className="stamp stamp-land text-3xl!">100%</span>
      <h1 className="text-4xl font-bold">{play.finale}</h1><p className="text-2xl">{play.finaleBody}</p>
      <button className="btn-main" onClick={() => g.update({ finaleSeen: true })}>{play.finaleClose}</button>
    </main>
  );
}
