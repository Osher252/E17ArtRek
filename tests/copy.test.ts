import { expect, it } from 'vitest';
import { play } from '../src/copy';
import { SEED_SPOTS } from '../src/data/seed';

const leaves = (o: unknown): string[] => typeof o === 'string' ? [o]
  : typeof o === 'function' ? [String((o as (...a: unknown[]) => unknown)(...(o.length === 3 ? ['Fox', 2, 'Owl'] : o.length === 2 ? [2, ['Fox']] : [2])))]
  : o && typeof o === 'object' ? Object.values(o).flatMap(leaves) : [];
const all = leaves(play);

it('keeps play sentences to ten words', () => {
  const quoted = [play.story];
  const long = all.filter((s) => !quoted.includes(s)).flatMap((s) => s.split(/(?<=[.?!:])\s+/)).filter((s) => s.split(/\s+/).length > 10);
  expect(long).toEqual([]);
});
it('never uses the banned words', () => {
  const banned = /\b(users?|check in|captur\w*|portal|errors?|wrong)\b/i;
  expect([...all, ...SEED_SPOTS.flatMap((s) => [s.voiceText, s.question, s.riddle, s.clueCard])].filter((s) => banned.test(s))).toEqual([]);
});
