import { type ReactNode } from 'react';

/* One line-drawn symbol per case, by case order. Plain path data so the map can use it too. */
const SYMBOLS: string[] = [
  'M12 2v4M10 4h4M7 21V11l5-5 5 5v10zM10 21v-4h4v4',
  'M6 21V7a6 6 0 0 1 12 0v14zM15 13v2M3 21h18',
  'M3 21V9l9-6 9 6v12zM3 9h18M8 21v-8M12 21v-8M16 21v-8',
  'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z',
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 3v7M12 14v7M3 12h7M14 12h7',
  'M3 10h18l-2 11H5zM8 10l3-7M16 10l-3-7M9 14v4M15 14v4',
  'M4 4c2 7 2 12-1 16M10 3c2 8 2 13-1 18M16 3c2 8 2 13-1 18M21 5c1 6 1 10-1 14',
  'M9 21l1.5-12h3L15 21zM9.5 9V5h5v4M12 2v3M2 4l5 2M22 4l-5 2M7 21h10',
  'M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 12v10M12 17c-4 0-6-2-7-5 4 0 6 2 7 5zM12 20c4 0 6-2 7-5-4 0-6 2-7 5zM12 2v4M8 9H5M19 9h-3',
  'M6 4h12v13a3 3 0 0 0 3 3H9a3 3 0 0 1-3-3zM6 4a2 2 0 0 0-3 2v2h3M9 8h6M9 12h6',
  'M5 21V10a7 7 0 0 1 14 0v11l-3-2-2 2-2-2-2 2-2-2zM9 10v2M15 10v2',
  'M3 21V11l6 4v-4l6 4V5h4v16zM7 18h1M12 18h1M17 18h1',
  'M2 13l20-8-6 15-4-6zM12 14l10-9',
  'M3 7h18v12H3zM3 11h18M7 7v4M12 7v4M17 7v4M10 13.5v4l4-2z',
  'M13 2L5 13h6l-1 9 9-12h-6z',
];
export const symbolSvg = (order: number, size = 24) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SYMBOLS[(order - 1) % SYMBOLS.length]}"/></svg>`;

const Svg = ({ size = 24, children, box = 24 }: { size?: number; children: ReactNode; box?: number }) => (
  <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{children}</svg>
);
export const CaseSymbol = ({ order, size }: { order: number; size?: number }) => <Svg size={size}><path d={SYMBOLS[(order - 1) % SYMBOLS.length]} /></Svg>;

const ICONS: Record<string, string> = {
  home: 'M3 11l9-8 9 8M6 9v12h12V9M10 21v-6h4v6',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  cases: 'M3 6h6l2 2h10v12H3zM7 13h10M7 16h6',
  schools: 'M5 21V3M5 4h13l-3 4 3 4H5',
  replay: 'M4 12a8 8 0 1 0 3-6.2M4 3v4.5h4.5',
  ear: 'M7 10a5 5 0 0 1 10 0c0 5-5 5-5 9a3 3 0 0 1-5 1M10 10a2 2 0 0 1 4 0c0 2-2 2-2 4',
  feet: 'M8 3c-2 0-3 3-2 6l1 4h4c0-4 0-10-3-10zM7 16c0 3 4 3 4 0M16 7c-3 0-3 6-3 9h4l1-4c1-3 0-5-2-5zM13 19c0 3 4 3 4 0',
  scooter: 'M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19h7l2-13h-4M17 17l-1-5',
  bike: 'M6 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM18 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM6 16l4-8h6l2 8M10 8l4 8H6M8 8h3M16 8V5h2',
};
export const Icon = ({ name, size = 28 }: { name: keyof typeof ICONS | string; size?: number }) => <Svg size={size}><path d={ICONS[name]} /></Svg>;

export const Magnifier = ({ size = 120 }: { size?: number }) => (
  <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
    <circle cx="50" cy="50" r="34" fill="#fffaec" stroke="#1b2733" strokeWidth="8" />
    <path d="M28 58c10-16 34-16 44 0-10 14-34 14-44 0z" fill="none" stroke="#1b2733" strokeWidth="4" />
    <circle cx="50" cy="57" r="7" fill="#007a52" />
    <path d="M76 76l28 28" stroke="#1b2733" strokeWidth="14" strokeLinecap="round" />
    <path d="M34 34c5-6 11-8 17-8" stroke="#b39a6b" strokeWidth="4" fill="none" strokeLinecap="round" />
  </svg>
);

/* Eight detective animals from a handful of shared shapes. */
type Face = { fur: string; ears: 'point' | 'round' | 'long' | 'tuft' | 'none'; muzzle: string; extra?: ReactNode };
export const FACES: Record<string, Face> = {
  Fox: { fur: '#c8662b', ears: 'point', muzzle: '#fff4e0' },
  Badger: { fur: '#e9e6df', ears: 'round', muzzle: '#fff', extra: <path d="M20 14c2 12 2 20 5 30M44 14c-2 12-2 20-5 30" stroke="#23282e" strokeWidth="7" fill="none" /> },
  Owl: { fur: '#8a6b43', ears: 'tuft', muzzle: '#d9b678', extra: <><circle cx="24" cy="30" r="8" fill="#fff4e0" /><circle cx="40" cy="30" r="8" fill="#fff4e0" /></> },
  Hedgehog: { fur: '#a98357', ears: 'round', muzzle: '#f1dcb8', extra: <path d="M12 26l-7-5M14 18l-5-8M22 11l-3-9M32 9V0M42 11l3-9M50 18l5-8M52 26l7-5" stroke="#4d3a24" strokeWidth="4" strokeLinecap="round" /> },
  Otter: { fur: '#6d4a2f', ears: 'none', muzzle: '#e5cfae' },
  Hare: { fur: '#b79a74', ears: 'long', muzzle: '#fff4e0' },
  Frog: { fur: '#5f9444', ears: 'none', muzzle: '#cfe3a6', extra: <><circle cx="21" cy="17" r="8" fill="#5f9444" /><circle cx="43" cy="17" r="8" fill="#5f9444" /></> },
  Squirrel: { fur: '#9b4a2a', ears: 'tuft', muzzle: '#f6dfc4' },
};
const EARS: Record<Face['ears'], ReactNode> = {
  none: null,
  point: <path d="M12 28L10 4l16 10zM52 28l2-24-16 10z" />,
  round: <><circle cx="15" cy="15" r="7" /><circle cx="49" cy="15" r="7" /></>,
  long: <><ellipse cx="22" cy="9" rx="5" ry="13" /><ellipse cx="42" cy="9" rx="5" ry="13" /></>,
  tuft: <path d="M14 22L13 5l11 8zM50 22l1-17-11 8z" />,
};
export const AnimalFace = ({ name, size = 56 }: { name: string; size?: number }) => {
  const f = FACES[name] ?? FACES.Fox;
  const eyes = name === 'Frog' ? 16 : 30;
  return (
    <svg viewBox="0 -6 64 70" width={size} height={size} aria-hidden="true" className="shrink-0">
      <g fill={f.fur} stroke="#1b2733" strokeWidth="2.5" strokeLinejoin="round">{EARS[f.ears]}<ellipse cx="32" cy="34" rx="22" ry="22" /></g>
      {f.extra}
      <ellipse cx="32" cy="44" rx="11" ry="9" fill={f.muzzle} />
      <circle cx="24" cy={eyes} r="3" fill="#1b2733" /><circle cx="40" cy={eyes} r="3" fill="#1b2733" />
      <ellipse cx="32" cy="40" rx="3.5" ry="2.5" fill="#1b2733" /><path d="M28 47q4 4 8 0" stroke="#1b2733" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
};
