/* Writes supabase/seed.sql from the same seed the app uses. */
import { writeFileSync } from 'node:fs';
import { SEED_CASES, SEED_SCHOOLS, SEED_SPOTS } from '../src/data/seed';
import { toRow } from '../src/data/rows';

const q = (v: unknown): string => v === null ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v)
  : `'${(typeof v === 'string' ? v : JSON.stringify(v)).replace(/'/g, "''")}'`;
const insert = (table: string, items: object[]) => {
  const rows = items.map(toRow);
  const cols = Object.keys(rows[0]);
  return `insert into public.${table} (${cols.map((c) => `"${c}"`).join(', ')}) values\n${rows.map((r) => `  (${cols.map((c) => q(r[c])).join(', ')})`).join(',\n')}\non conflict (id) do nothing;\n`;
};
writeFileSync('supabase/seed.sql', `-- Made by "npm run seed:sql". Safe to run again: it never overwrites an organiser's edits.\n\n${insert('schools', SEED_SCHOOLS)}\n${insert('cases', SEED_CASES)}\n${insert('spots', SEED_SPOTS)}`);
console.log(`seed.sql: ${SEED_SPOTS.length} spots`);
