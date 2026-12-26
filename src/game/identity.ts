export const ADJECTIVES = ['Brave', 'Bright', 'Busy', 'Calm', 'Careful', 'Cheerful', 'Clever', 'Curious', 'Daring', 'Eager',
  'Fearless', 'Friendly', 'Gentle', 'Golden', 'Happy', 'Honest', 'Jolly', 'Keen', 'Kind', 'Lively',
  'Lucky', 'Merry', 'Nimble', 'Patient', 'Quick', 'Quiet', 'Sharp', 'Silver', 'Sunny', 'Wise'];
export const ANIMALS = ['Badger', 'Bat', 'Beaver', 'Bee', 'Cat', 'Crow', 'Deer', 'Dolphin', 'Duck', 'Falcon',
  'Ferret', 'Fox', 'Frog', 'Goose', 'Hare', 'Hedgehog', 'Heron', 'Kestrel', 'Magpie', 'Mole',
  'Mouse', 'Newt', 'Otter', 'Owl', 'Pigeon', 'Rabbit', 'Robin', 'Squirrel', 'Swift', 'Toad'];

/** `rand` returns numbers in [0, 1). */
export function makeNickname(rand: () => number): string {
  const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
  return `The ${pick(ADJECTIVES)} ${pick(ANIMALS)} Agency`;
}

export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Eight characters. The alphabet has 32 letters, so each random byte maps evenly. */
export const makeClaimCode = (bytes: Uint8Array) => Array.from(bytes.slice(0, 8), (b) => CODE_ALPHABET[b % 32]).join('');
export const tidyCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const hashClaimCode = (code: string) => sha256(tidyCode(code));

/* Plain SHA-256, because crypto.subtle is missing on http:// phone previews. */
const primes = (() => {
  const out: number[] = [];
  for (let n = 2; out.length < 64; n++) if (out.every((p) => n % p)) out.push(n);
  return out;
})();
const frac = (x: number) => ((x - Math.floor(x)) * 4294967296) >>> 0;
const K = primes.map((p) => frac(Math.cbrt(p)));
const H0 = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)));

export function sha256(text: string): string {
  const msg = new TextEncoder().encode(text);
  const data = new Uint8Array(((msg.length + 72) >> 6) << 6);
  data.set(msg);
  data[msg.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(data.length - 4, msg.length * 8);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const h = [...H0];
  const w = new Array<number>(64);
  for (let o = 0; o < data.length; o += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) { w[i] = view.getUint32(o + i * 4); continue; }
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) | 0;
    }
    let [a, b, c, d, e, f, g, i7] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (i7 + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      i7 = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, i7].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
