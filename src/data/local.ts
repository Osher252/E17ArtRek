import type { Family, Find, Spot, Submission, Winner } from '../game/types';
import { DEMO, read, write } from '../device/mode';
import { demoWorld } from './demo';
import { SEED_CASES, SEED_SCHOOLS, SEED_SPOTS } from './seed';
import type { DataStore, World } from './store';

type Saved = { families: Family[]; finds: Find[]; submissions: Submission[]; winners: Winner[]; spots: Record<string, Spot> };
const EMPTY: Saved = { families: [], finds: [], submissions: [], winners: [], spots: {} };

const toDataUrl = (b: Blob) => new Promise<string>((ok, bad) => {
  const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => bad(r.error); r.readAsDataURL(b);
});

/** Everything on this device: the seed file plus whatever has been added since. */
export class LocalStore implements DataStore {
  readonly kind = DEMO ? 'demo' as const : 'local' as const;
  private base = DEMO ? demoWorld(SEED_SCHOOLS, SEED_CASES, SEED_SPOTS) : { families: [], finds: [] };

  private change(f: (s: Saved) => void) {
    const s = { ...EMPTY, ...read<Partial<Saved>>('db', {}) } as Saved;
    const next = structuredClone(s); f(next);
    if (!write('db', next)) throw new Error('This device has no room left to save');
  }
  private get saved(): Saved { return { ...EMPTY, ...read<Partial<Saved>>('db', {}) }; }

  cached() { return null; }

  async load(now: Date): Promise<World> {
    const s = this.saved;
    const t = now.getTime();
    return {
      schools: SEED_SCHOOLS, cases: SEED_CASES, spots: SEED_SPOTS.map((x) => s.spots[x.id] ?? x),
      families: [...this.base.families, ...s.families],
      // The demo day is written in advance: only show what has happened by now.
      finds: [...this.base.finds.filter((f) => Date.parse(f.createdAt) <= t), ...s.finds],
      winners: s.winners, offline: false,
    };
  }
  async addFamily(f: Family) { this.change((s) => { s.families.push(f); }); }
  async addFind(f: Find) {
    this.change((s) => { if (!s.finds.some((x) => x.familyId === f.familyId && x.spotId === f.spotId)) s.finds.push(f); });
  }
  async submit(sub: Submission, clip: Blob | null) {
    const voiceClipPath = clip ? await toDataUrl(clip) : null;
    this.change((s) => { s.submissions.push({ ...sub, voiceClipPath }); });
  }
  async clipUrl(ref: string) { return ref; }
  async signedIn() { return true; }
  async signIn() { return true; }
  async signOut() { /* no login in local mode */ }
  async submissions() { return this.saved.submissions; }
  async saveSpot(spot: Spot) { this.change((s) => { s.spots[spot.id] = spot; }); }
  async approve(spot: Spot, from: Submission | null) {
    this.change((s) => {
      s.spots[spot.id] = { ...spot, status: 'approved' };
      const sub = from && s.submissions.find((x) => x.id === from.id);
      // The clip now lives on the spot, so drop the second copy.
      if (sub) { sub.reviewed = true; sub.voiceClipPath = null; }
    });
  }
  async addWinner(w: Winner) { this.change((s) => { s.winners.push(w); }); }
  async claimWinner(id: string) { this.change((s) => { const w = s.winners.find((x) => x.id === id); if (w) w.claimed = true; }); }
}
