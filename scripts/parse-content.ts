/* Reads content/time-detectives-content.md and writes src/data/history.json, word for word. */
import { readFileSync, writeFileSync } from 'node:fs';

const md = readFileSync('content/time-detectives-content.md', 'utf8');
const links = new Map<string, string>();
for (const m of md.split('## Sources')[1].matchAll(/^- ([\w-]+): <(.+)>$/gm)) links.set(m[1], m[2]);

const cases: { title: string; order: number; spots: unknown[] }[] = [];
let current: (typeof cases)[number] | null = null;
for (const line of md.split('\n')) {
  const head = line.match(/^## Case (\d+): (.+)$/);
  if (head) { current = { title: head[2].trim(), order: Number(head[1]), spots: [] }; cases.push(current); continue; }
  if (line.startsWith('## ')) { current = null; continue; }
  if (!current || !line.startsWith('|') || line.startsWith('|---') || line.startsWith('| Spot ')) continue;
  const c = line.slice(1, line.lastIndexOf('|')).split('|').map((s) => s.trim());
  if (c.length !== 8) throw new Error(`Bad row: ${line}`);
  const sources = c[7].split(',').map((k) => k.trim()).map((key) => {
    const url = links.get(key);
    if (!url) throw new Error(`No link for source ${key}`);
    return { key, url };
  });
  current.spots.push({ name: c[0], lat: +c[1], lng: +c[2], co: c[3], fact: c[4], lookFor: c[5], note: c[6], sources });
}
writeFileSync('src/data/history.json', JSON.stringify(cases, null, 1) + '\n');
console.log(`${cases.length} cases, ${cases.reduce((n, c) => n + c.spots.length, 0)} spots`);
