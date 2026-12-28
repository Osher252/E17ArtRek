import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SEED_CASES, SEED_SCHOOLS, SEED_SPOTS } from '../src/data/seed';
import { DEMO_LAST_SPOT, DEMO_START, demoHeadStart, demoWorld } from '../src/data/demo';
import { visibleSpots } from '../src/game/scoring';
import { townPercent } from '../src/game/boards';
import { lastCutoff } from '../src/game/time';

const words = (s: string) => s.trim().split(/\s+/).length;
const sentences = (s: string) => s.split(/(?<=[.?!])\s+/);
const history = SEED_SPOTS.filter((s) => s.type === 'history');

describe('seed content', () => {
  it('has 15 cases, 85 history spots and 25 made-up art spots, all unique', () => {
    expect([SEED_CASES.length, history.length, SEED_SPOTS.length]).toEqual([15, 85, 110]);
    expect(new Set(SEED_SPOTS.map((s) => s.id)).size).toBe(110);
    expect(new Set(SEED_SPOTS.map((s) => s.code)).size).toBe(110);
  });
  it('halves the Village history without deleting any of it', () => {
    const village = history.filter((s) => ['case-01', 'case-02', 'case-03'].includes(s.caseId));
    expect([village.length, village.filter((s) => s.active).length]).toEqual([18, 9]);
    expect(history.filter((s) => !s.active)).toHaveLength(9);
    expect(visibleSpots(SEED_SPOTS, true)).toHaveLength(101);
  });
  it('labels every invented artwork as made up', () => {
    for (const s of SEED_SPOTS.filter((x) => x.type === 'art')) { expect(s.clueCard).toMatch(/^Made-up art: /); expect(s.speaker).toBe('A made-up artist'); }
  });
  it('keeps every clue card word for word', () => {
    const md = readFileSync('content/time-detectives-content.md', 'utf8');
    for (const s of history) expect(md).toContain(`| ${s.clueCard} |`);
  });
  it('never exceeds 45 spoken words, or ten in a riddle or question sentence', () => {
    expect(SEED_SPOTS.filter((s) => words(s.voiceText) > 45).map((s) => `${s.name}: ${words(s.voiceText)}`)).toEqual([]);
    expect(SEED_SPOTS.flatMap((s) => [...sentences(s.riddle), ...sentences(s.question)]).filter((x) => words(x) > 10)).toEqual([]);
  });
  it('is honest about status', () => {
    expect(SEED_SPOTS.some((s) => s.answerVerified || s.status === 'approved')).toBe(false);
    expect(history.filter((s) => s.status === 'placeholder')).toHaveLength(history.filter((s) => s.lookFor === 'Site visit').length);
    expect(visibleSpots(SEED_SPOTS, false)).toHaveLength(0);
  });
  it('does not name the place in its riddle', () => {
    const dull = new Set(['the', 'old', 'house', 'school', 'first', 'street', 'sample', 'window', 'william', 'five', 'stone', 'four', 'shop', 'mural', 'fire', 'clock', 'factory']);
    const bad = SEED_SPOTS.filter((s) => s.name.toLowerCase().replace(/'s/g, '').split(/[^a-z]+/).some((w) => w.length > 3 && !dull.has(w)
      && new RegExp(`\\b${w}\\b`, 'i').test(s.riddle)));
    expect(bad.map((s) => `${s.name}: ${s.riddle}`)).toEqual([]);
  });
});

describe('demo world', () => {
  const w = demoWorld(SEED_SCHOOLS, SEED_CASES, SEED_SPOTS);
  it('is identical every time', () => expect(demoWorld(SEED_SCHOOLS, SEED_CASES, SEED_SPOTS)).toEqual(w));
  it('has 60 families and a town meter near 60%', () => {
    expect(w.families).toHaveLength(60);
    const now = townPercent(visibleSpots(SEED_SPOTS, true), w.finds, lastCutoff(new Date(DEMO_START)));
    const later = townPercent(visibleSpots(SEED_SPOTS, true), w.finds, new Date(DEMO_START + 8 * 3600e3));
    console.log({ finds: w.finds.length, now, later });
    expect(now).toBeGreaterThanOrEqual(55); expect(later).toBeLessThanOrEqual(65);
  });
  it('gives the player a case one spot short of closed', () => {
    const got = demoHeadStart(w.families[0], SEED_SPOTS).map((f) => f.spotId);
    const left = visibleSpots(SEED_SPOTS, true).filter((s) => s.caseId === 'case-04' && !got.includes(s.id)).map((s) => s.id);
    expect(left).toEqual([DEMO_LAST_SPOT]);
  });
});
