import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Case, Family, Find, School, Spot, Submission, Winner } from '../game/types';
import { read, write } from '../device/mode';
import { fromRow, toRow } from './rows';
import { SEED_CASES, SEED_SCHOOLS, SEED_SPOTS } from './seed';
import type { DataStore, World } from './store';

type Queued = { table: 'families' | 'finds'; row: Family | Find };
const PAGE = 1000;
const TIMEOUT_MS = 8000;
const PATIENCE_MS = 5000;

export class SupabaseStore implements DataStore {
  readonly kind = 'supabase' as const;
  private db: SupabaseClient;
  private clips = new Map<string, Promise<string | null>>();
  private sending: Promise<void> | null = null;

  constructor(url: string, key: string) {
    this.db = createClient(url, key, {
      global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(String(input).includes("/storage/") ? 60000 : TIMEOUT_MS) }) },
    });
    addEventListener('online', () => void this.flush());
  }

  /** Reads a whole table: the API returns at most 1,000 rows at a time. */
  private async all<T>(table: string, order: string, columns = '*'): Promise<T[]> {
    const out: T[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.db.from(table).select(columns).order(order).range(from, from + PAGE - 1);
      if (error) throw error;
      out.push(...(data as unknown as object[]).map((r) => fromRow<T>(r)));
      if (data.length < PAGE) return out;
    }
  }

  cached() {
    const c = read<World | null>('cache', null);
    return c && this.withOwn(c);
  }
  /** Whatever this phone recorded counts straight away here, sent or not, even if a fetch was already under way. */
  private withOwn(world: World): World {
    for (const q of read<Queued[]>('own', [])) {
      const list = world[q.table] as { id: string }[];
      if (!list.some((x) => x.id === q.row.id)) list.push(q.row);
    }
    return world;
  }

  async load(): Promise<World> {
    // The client library retries for a while on a dead connection. A family should not have to wait for that.
    const slow = new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), PATIENCE_MS));
    try {
      return this.withOwn(await Promise.race([this.fetchAll(), slow]));
    } catch {
      const base = read<World | null>('cache', null) ?? { schools: SEED_SCHOOLS, cases: SEED_CASES, spots: SEED_SPOTS, families: [], finds: [], winners: [] };
      return this.withOwn({ ...base, offline: true });
    }
  }
  private async fetchAll(): Promise<World> {
    await this.flush();
    // Claim hashes are readable only by a signed-in organiser: see schema.sql.
    const organiser = await this.signedIn();
    const [schools, cases, spots, families, finds, winners] = await Promise.all([
      this.all<School>('schools', 'name'), this.all<Case>('cases', 'order'), this.all<Spot>('spots', 'id'),
      this.all<Family>('families', 'id', organiser ? '*' : 'id,nickname,school_id,created_at'),
      this.all<Find>('finds', 'id'), this.all<Winner>('winners', 'drawn_at'),
    ]);
    const world: World = { schools, cases, spots, families, finds, winners, offline: false };
    write('cache', world);
    return world;
  }

  private async enqueue(q: Queued) {
    write('queue', [...read<Queued[]>('queue', []), q]);
    write('own', [...read<Queued[]>('own', []), q]);
    void this.flush();
  }
  addFamily(f: Family) { return this.enqueue({ table: 'families', row: f }); }
  addFind(f: Find) { return this.enqueue({ table: 'finds', row: f }); }

  /** Sends waiting rows in order, so a family always arrives before its finds. */
  private flush(): Promise<void> {
    this.sending ??= (async () => {
      for (let q = read<Queued[]>('queue', [])[0]; q; q = read<Queued[]>('queue', [])[0]) {
        try {
          const { error } = await this.db.from(q.table).insert(toRow(q.row));
          // 23505: already there, so an earlier attempt got through. Other refusals from the database will
          // never succeed either; keep only what failed for want of a connection.
          if (error && !/^(2\d{4}|42\d{3})$/.test(error.code ?? '')) return;
          if (error && error.code !== '23505') console.warn(`${q.table} row refused`, error.message);
        } catch { return; }
        write('queue', read<Queued[]>('queue', []).slice(1));
      }
    })().finally(() => { this.sending = null; });
    return this.sending;
  }

  async submit(s: Submission, clip: Blob | null) {
    let voiceClipPath: string | null = null;
    if (clip) {
      voiceClipPath = `pending/${s.id}.${clip.type.includes('mp4') ? 'm4a' : 'webm'}`;
      const { error } = await this.db.storage.from('clips').upload(voiceClipPath, clip, { contentType: clip.type });
      if (error) throw error;
    }
    const { error } = await this.db.from('submissions').insert(toRow({ ...s, voiceClipPath }));
    if (error) throw error;
  }
  clipUrl(ref: string) {
    if (/^(data|blob|https?):/.test(ref)) return Promise.resolve(ref);
    let p = this.clips.get(ref);
    if (!p) {
      p = this.db.storage.from('clips').download(ref).then(({ data }) => (data ? URL.createObjectURL(data) : null)).catch(() => null);
      this.clips.set(ref, p);
      void p.then((u) => { if (!u) this.clips.delete(ref); });
    }
    return p;
  }

  async signedIn() { return !!(await this.db.auth.getSession()).data.session; }
  async signIn(email: string, password: string) { return !(await this.db.auth.signInWithPassword({ email, password })).error; }
  async signOut() { await this.db.auth.signOut(); }
  submissions() { return this.all<Submission>('submissions', 'created_at'); }

  private async update(table: string, id: string, row: object) {
    // Asking for the row back turns a silently refused update into a visible one.
    const { data, error } = await this.db.from(table).update(row).eq('id', id).select('id');
    if (error) throw error;
    if (!data.length) throw new Error('Not saved. Sign in again.');
  }
  async saveSpot(spot: Spot) { const { id, ...rest } = spot; await this.update('spots', id, toRow(rest)); }
  async approve(spot: Spot, from: Submission | null) {
    let clip = spot.voiceClipUrl;
    if (clip?.startsWith('pending/')) {
      const to = clip.replace('pending/', 'approved/');
      const { error } = await this.db.storage.from('clips').move(clip, to);
      if (error) throw error;
      clip = to;
    }
    await this.saveSpot({ ...spot, voiceClipUrl: clip, status: 'approved' });
    if (from) await this.update('submissions', from.id, { reviewed: true, voice_clip_path: clip });
  }
  async addWinner(w: Winner) { const { error } = await this.db.from('winners').insert(toRow(w)); if (error) throw error; }
  async claimWinner(id: string) { await this.update('winners', id, { claimed: true }); }
}
