import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useGame } from '../state';
import { play } from '../copy';
import type { Spot } from '../game/types';
import type { Score } from '../game/scoring';
import { isAtSpot, isStill } from '../game/geo';
import { isPlayingTime } from '../game/time';
import { DEMO } from '../device/mode';
import { play as sound, vibrate } from '../device/audio';
import { hush } from '../device/speech';
import { AnimalFace, Icon } from '../components/art';
import { ClueCard, Notice, orderOf } from '../components/ui';
import { SpotPlay, tellSpot, useClip } from '../components/SpotPlay';

export function SpotScreen() {
  const { id } = useParams();
  const g = useGame();
  const spot = g.spots.find((s) => s.id === id);
  if (!spot) return <Notice title={play.badSticker} />;
  return <OneSpot key={spot.id} spot={spot} />;
}

function Result({ spot, score, tries }: { spot: Spot; score: Score; tries: 1 | 2 | 3 }) {
  const g = useGame();
  const c = g.cases.find((x) => x.id === spot.caseId)!;
  const why = [play.because[tries], score.newDay && play.bonusDay, score.closesCase && play.bonusCase, score.rumour && play.bonusRumour].filter(Boolean).join(' + ');
  const [caseStamp, setCaseStamp] = useState(false);
  useEffect(() => {
    // 0.81 s: a short pause, then the stamp lands with its thud.
    const a = setTimeout(() => { sound('stamp'); vibrate(60); }, 780);
    const b = score.closesCase ? setTimeout(() => { setCaseStamp(true); sound('closed'); vibrate([80, 60, 80, 60, 200]); }, 2000) : 0;
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [score.closesCase]);
  return (
    <div className="flex min-h-full flex-col justify-center gap-6">
      <div className="text-center"><p className="text-7xl font-bold leading-none text-solved">{score.points}</p><p className="mt-2 text-xl">{why}</p></div>
      <ClueCard spot={spot} order={c.order} landing />
      {caseStamp && <div className="text-center" role="status"><p className="mb-3 text-2xl font-bold">{c.title}</p><span className="stamp stamp-land text-3xl!" style={{ animationDelay: '0s, .26s' }}>{play.caseClosed}</span></div>}
      <Link to="/" className="btn-main">{play.away}</Link>
    </div>
  );
}

function OneSpot({ spot }: { spot: Spot }) {
  const g = useGame();
  const [done, setDone] = useState<{ score: Score; tries: 1 | 2 | 3 } | null>(null);
  const already = useRef(g.solved.has(spot.id)).current;
  const clip = useClip(g.store, spot.voiceClipUrl);
  const [said, setSaid] = useState(false);
  const [opened, setOpened] = useState(false);
  const tagged = g.tags.has(spot.id);
  const present = isAtSpot(spot, g.loc.fix, tagged);
  const awake = DEMO || isPlayingTime(g.now);
  const still = DEMO || isStill(g.loc.fix);
  const lead = g.identity!.animals[g.identity!.lead % g.identity!.animals.length];
  const leadShown = useRef(lead);

  const locked = !already && !done && !awake;
  useEffect(() => { if (locked) sound('asleep'); }, [locked]);
  useEffect(() => () => hush(), []);

  const wrap = (x: React.ReactNode) => <main className="notebook min-h-0 flex-1 overflow-y-auto p-5">{x}</main>;

  if (already) return wrap(
    <div className="flex min-h-full flex-col justify-center gap-6">
      <ClueCard spot={spot} order={orderOf(g.cases, spot)} />
      <button className="btn-line" onClick={() => void tellSpot(spot, clip).then((ok) => setSaid(!ok))}><Icon name="replay" />{play.replay}</button>
      {said && <p className="card text-xl">{spot.voiceText}</p>}
      <Link to="/" className="btn-main">{play.goHome}</Link>
    </div>);
  if (done) return wrap(<Result spot={spot} score={done.score} tries={done.tries} />);
  if (!awake) return <Notice title={play.asleep} />;
  if (!present && !opened) return <Notice title={play.notHere}><p className="text-xl">{g.loc.fix && g.loc.fix.accuracy > 50 ? play.stillFinding : play.notHereBody}</p><p className="card text-xl">{spot.riddle}</p></Notice>;

  return wrap(
    <div className="h-full" onClickCapture={() => { if (still) setOpened(true); }}>
      <SpotPlay spot={spot} clip={clip} disabled={!still && !opened}
        intro={<div className="grid justify-items-center gap-2 text-xl"><AnimalFace name={leadShown.current} size={84} />{play.leads(leadShown.current)}{!still && !opened && <b>{play.parkUp}</b>}</div>}
        onDone={(tries) => void g.solve(spot, tries, tagged ? 'tag' : 'gps').then((score) => { if (score) setDone({ score, tries }); })} />
    </div>);
}

/** /s/<code>: a window sticker counts as being there. */
export function TagLink() {
  const { code = '' } = useParams();
  const g = useGame();
  const spot = g.spots.find((s) => s.code === code.toUpperCase());
  const { tag } = g;
  useEffect(() => { if (spot) tag(spot); }, [spot, tag]);
  if (!spot) return <Notice title={play.badSticker} />;
  return g.tags.has(spot.id) ? <OneSpot key={spot.id} spot={spot} /> : null;
}
