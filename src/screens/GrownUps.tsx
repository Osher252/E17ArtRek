import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { resetPhone, useGame } from '../state';
import { adult, play } from '../copy';
import { DEMO, setDemo } from '../device/mode';
import { Page, Toggle } from '../components/ui';

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="card"><h2 className="mb-2 text-xl font-bold">{title}</h2>{children}</section>;
export function GrownUps() {
  const g = useGame();
  const [sure, setSure] = useState(false);
  const words: [string, string] = [adult.on, adult.off];
  return (
    <Page className="grid content-start gap-4">
      <h1 className="text-3xl font-bold">{play.grownUps}</h1>
      <Part title={adult.howTitle}><ol className="grid list-decimal gap-1 pl-6">{adult.how.map((x) => <li key={x}>{x}</li>)}</ol></Part>
      <Part title={adult.privacyTitle}><ul className="grid list-disc gap-1 pl-6">{adult.privacy.map((x) => <li key={x}>{x}</li>)}</ul></Part>
      <Part title={adult.hoursTitle}><p>{adult.hours}</p></Part>
      <Part title={adult.drawTitle}><p>{adult.draw}</p></Part>
      <Part title={adult.codeTitle}><p className="font-type text-4xl font-bold tracking-widest">{g.identity!.claimCode}</p><p>{adult.codeHint}</p></Part>
      <Toggle label={adult.quiet} hint={adult.quietHint} on={g.quiet} set={g.setQuiet} words={words} />
      <Toggle label={adult.demo} hint={adult.demoHint} on={DEMO} set={setDemo} words={words} />
      <Part title={adult.backendTitle}><p>{adult.backend[g.store.kind]}</p></Part>
      {sure ? <section className="card grid gap-3 border-4!" role="alert"><p className="text-xl">{adult.resetWarn}</p>
        <button className="btn-line" onClick={resetPhone}>{adult.resetYes}</button><button className="btn-main" onClick={() => setSure(false)}>{adult.resetNo}</button></section>
        : <button className="btn-line" onClick={() => setSure(true)}>{adult.reset}</button>}
      <Link to="/" className="btn-main">{play.goHome}</Link>
    </Page>
  );
}
