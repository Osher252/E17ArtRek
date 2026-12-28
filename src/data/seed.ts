import historyRaw from './history.json';
import { BLURBS, RESTED, SAMPLES, WRITING } from './writing';
import type { Case, School, Spot } from '../game/types';
import { hash32 } from '../game/random';

type Row = { name: string; lat: number; lng: number; co: string; fact: string; lookFor: string; note: string;
  sources: { key: string; url: string }[] };
const history = historyRaw as { title: string; order: number; spots: Row[] }[];

export const slug = (s: string) => s.toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Six-character sticker code, always the same for the same spot. */
function stickerCode(id: string): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += ALPHABET[hash32(`${id}/${i}`) % ALPHABET.length];
  return out;
}

export const PLACEHOLDER_QUESTION = 'Question to be set on a site visit';
export const PLACEHOLDER_ANSWER = 'To be confirmed';

export const SEED_CASES: Case[] = history.map((c) => ({
  id: `case-${String(c.order).padStart(2, '0')}`, title: c.title, blurb: BLURBS[c.order - 1], order: c.order,
}));

const caseId = (order: number) => SEED_CASES[order - 1].id;

function historySpots(): Spot[] {
  let i = 0;
  return history.flatMap((c) => c.spots.map((row): Spot => {
    const [name, voice, riddle, question, answers, correct] = WRITING[i++];
    if (name !== row.name) throw new Error(`Writing out of step with content: ${name} / ${row.name}`);
    if ((question === null) !== (row.lookFor === 'Site visit')) throw new Error(`Site-visit mismatch: ${name}`);
    const id = slug(name);
    return {
      id, code: stickerCode(id), caseId: caseId(c.order), type: 'history', name, lat: row.lat, lng: row.lng,
      voiceText: voice, voiceClipUrl: null, speaker: null,
      question: question ?? PLACEHOLDER_QUESTION,
      answers: answers ?? [PLACEHOLDER_ANSWER, PLACEHOLDER_ANSWER, PLACEHOLDER_ANSWER],
      correctIndex: correct ?? 0, clueCard: row.fact, riddle,
      status: question === null ? 'placeholder' : 'draft', answerVerified: false,
      stepFree: false, active: !RESTED.includes(name),
      coordConfidence: row.co as Spot['coordConfidence'], lookFor: row.lookFor, reviewNote: row.note, sources: row.sources,
    };
  }));
}

function sampleSpots(): Spot[] {
  return SAMPLES.map((s): Spot => {
    const name = `${s.title}, ${s.venue}`;
    const id = slug(name);
    return {
      id, code: stickerCode(id), caseId: caseId(s.caseOrder), type: 'art', name, lat: s.lat, lng: s.lng,
      voiceText: s.voice, voiceClipUrl: null, speaker: 'A made-up artist', question: s.question, answers: s.answers,
      correctIndex: s.correct, clueCard: s.clue, riddle: s.riddle, status: 'placeholder', answerVerified: false,
      stepFree: false, active: true, coordConfidence: 'M', lookFor: 'Made-up artwork: there is nothing to find here yet',
      reviewNote: `${s.venue} was a venue on the 2026 trail map. The artwork, story and answer are invented. Ask the venue and a real artist before using this.`, sources: [],
    };
  });
}

export const SEED_SPOTS: Spot[] = [...historySpots(), ...sampleSpots()];

export const SEED_SCHOOLS: School[] = ['Greenleaf', 'Henry Maynard', 'Stoneydown Park', 'Mission Grove', 'Coppermill',
  'The Winns', 'Edinburgh', 'Hillyfield', "St Mary's", 'Barncroft'].map((name) => ({ id: slug(name), name }));
