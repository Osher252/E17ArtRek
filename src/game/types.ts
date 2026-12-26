export type Travel = 'feet' | 'scooter' | 'bike';
export type SpotType = 'art' | 'history';
export type ContentStatus = 'placeholder' | 'draft' | 'approved';
export type School = { id: string; name: string };
export type Case = { id: string; title: string; blurb: string; order: number };

export type Spot = {
  id: string; code: string; caseId: string; type: SpotType;
  name: string; lat: number; lng: number;
  voiceText: string; voiceClipUrl: string | null; speaker: string | null;
  question: string; answers: [string, string, string]; correctIndex: 0 | 1 | 2;
  clueCard: string; riddle: string; status: ContentStatus; answerVerified: boolean;
  stepFree: boolean; active: boolean;
  coordConfidence: 'H' | 'M' | 'L'; lookFor: string; reviewNote: string; sources: { key: string; url: string }[];
};

export type Family = { id: string; nickname: string; schoolId: string | null; claimHash: string; createdAt: string };
export type Tries = 1 | 2 | 3;
export type Method = 'gps' | 'tag';
export type Find = {
  id: string; spotId: string; familyId: string; tries: Tries; points: number;
  method: Method; travel: Travel; createdAt: string;
};
export type Submission = {
  id: string; spotCode: string; speaker: string | null; voiceText: string; voiceClipPath: string | null;
  question: string; answers: [string, string, string]; correctIndex: 0 | 1 | 2; createdAt: string; reviewed: boolean;
};
export type Winner = { id: string; familyId: string; prizeLabel: string; drawnAt: string; claimed: boolean };
export type LatLng = { lat: number; lng: number };
