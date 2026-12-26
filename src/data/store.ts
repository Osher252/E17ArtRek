import type { Case, Family, Find, School, Spot, Submission, Winner } from '../game/types';
import { DEMO } from '../device/mode';
import { LocalStore } from './local';

export type World = {
  schools: School[]; cases: Case[]; spots: Spot[]; families: Family[]; finds: Find[]; winners: Winner[]; offline: boolean;
};

export interface DataStore {
  readonly kind: 'supabase' | 'local' | 'demo';
  /** Never throws: falls back to what the phone already has, with `offline` set. */
  load(now: Date): Promise<World>;
  /** What this phone saved last time, so the game opens at once while `load` runs behind it. */
  cached(): World | null;
  /** Saved on the phone at once and sent when there is signal. */
  addFamily(f: Family): Promise<void>;
  addFind(f: Find): Promise<void>;
  submit(s: Submission, clip: Blob | null): Promise<void>;
  /** Turns a stored clip reference into something an audio element can play. */
  clipUrl(ref: string): Promise<string | null>;
  // Organisers only
  signedIn(): Promise<boolean>;
  signIn(email: string, password: string): Promise<boolean>;
  signOut(): Promise<void>;
  submissions(): Promise<Submission[]>;
  saveSpot(spot: Spot): Promise<void>;
  /** Copies the submission into the spot (if there is one) and switches the spot on. */
  approve(spot: Spot, from: Submission | null): Promise<void>;
  addWinner(w: Winner): Promise<void>;
  claimWinner(id: string): Promise<void>;
}

export const mergeSubmission = (spot: Spot, s: Submission): Spot => ({
  ...spot, voiceText: s.voiceText, voiceClipUrl: s.voiceClipPath, speaker: s.speaker,
  question: s.question, answers: s.answers, correctIndex: s.correctIndex,
});

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export async function openStore(): Promise<DataStore> {
  if (!DEMO && url && key) {
    const { SupabaseStore } = await import('./supabase');
    return new SupabaseStore(url, key);
  }
  return new LocalStore();
}
