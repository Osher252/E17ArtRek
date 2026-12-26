import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import { App, Safety } from './App';
import { GameProvider } from './state';
import { openStore } from './data/store';
import { now } from './device/clock';
import { play } from './copy';

const root = createRoot(document.getElementById('root')!);
root.render(<p className="p-8 text-center text-xl">{play.loading}</p>);
const store = await openStore();
// Open from the phone's own copy if there is one; GameProvider refreshes it straight away.
const first = store.cached() ?? (await store.load(now()));
root.render(<Safety><BrowserRouter><GameProvider store={store} first={first}><App /></GameProvider></BrowserRouter></Safety>);
