# Time Detectives

A working mock-up of a phone game for the Walthamstow Art Trail. Every secret spot is on the map from the start, but each opens only when the family is within 40 m. Then they listen, look closely and answer one question. Every fact comes from `content/time-detectives-content.md`.

## Run it

Needs Node 20.19 or later. No keys, accounts or network are needed.

```bash
npm install
```
```bash
npm run dev
```

Open `http://localhost:5173/?demo=1`. Without `?demo=1`, a desktop only shows "lives on your phone".

| Command | Does |
|---|---|
| `npm test` | Rules, content and wording tests |
| `npm run build` / `npm run preview` | Builds to `dist/` / serves it on port 4173 |
| `npm run content` | Re-reads the content file into `src/data/history.json` |
| `npm run seed:sql` | Rewrites `supabase/seed.sql` from the seed |

## The demo script

Before the meeting: use Chrome or Safari, turn the sound up, press **Reset demo**. With no internet the streets on the map are blank, but everything else works.

1. Open `/?demo=1`. Join: pick a name, a school, two children, two animals, **Start**, then how you are travelling.
2. **Map.** You are at Walthamstow Central and every spot shows. Tap the nearest "?" up and to the left. Its card gives the riddle and the distance, but it will not open. The dashed ring around you is the 40 m reach.
3. Press **Demo: walk there** (or tap streets to walk by hand). Ticks speed up on the way, then the arrival chime plays, the spot lights up and its card unlocks. The secrets that way are Lime Tree Walk and Walthamstow Library.
4. **Open the case.** Listen. Miss once ("Look again"), then get it right. The clue card is stamped.
5. **Close a case.** The demo player starts with The Case of the Bright Lights one spot short. From the station, the last one, the duelling men mural, is left and slightly down (about 165 m). Solve it.
6. **Jump to 6pm** and read the evening report. **Schools** has moved too.
7. Beside the phone, open **Artist form**. Write a line, record one, preview, send.
8. **Studio** → *Waiting from artists* → open the spot → *Load into the form* → tick *Answer checked on site* → *Approve and switch on*.
9. **Dashboard**: your visits are counted. **Prize draw**: type a prize, draw a winner. **Printed case file**: the keepsake.

Avoid the 13 spots whose question is still "to be set on a site visit" (for example Walthamstow Market or The Standard). They show three "To be confirmed" answers.

## For a real street test: approve spots first

**Outside demo mode families see only approved spots, and nothing is approved yet.** That is deliberate. Someone must stand at each place, check the answer, then approve it in `/organiser/studio`. With no Supabase keys, approvals stay on the one device that made them, so a test with several families needs Supabase.

If only a handful of spots are live, the town meter reaches 100% quickly and the finale appears early. Approve more than your testers will find.

## Supabase

1. Create a project. In the SQL editor run `supabase/schema.sql`, then `supabase/seed.sql`.
2. Authentication → Users → add one user with an email and password: the organiser.
3. Make that user an organiser. Signing in alone is not enough, because new projects let anyone sign up.
   ```sql
   insert into public.organisers select id from auth.users where email = 'the-organiser@example.org';
   ```
4. Turn off new sign-ups in the Authentication settings as well.
5. Put the project URL and the publishable (public) key in `.env.production`, which the live build reads. Never use the secret or service key.

The live site already has steps 1 and 5 done. `npm run dev` stays on this device only; to try it against Supabase, copy `.env.example` to `.env.local` and fill it in.

Demo mode ignores the keys and never writes to Supabase.

## Deploying

It is a static site: build with `npm run build` and serve `dist/`. Every path must fall back to `index.html`; `vercel.json` and `public/_redirects` do that on Vercel and Netlify. Set the two `VITE_` variables on the host before building. **Location and the microphone only work over HTTPS** (or on localhost). Print stickers from the final address, because the QR codes contain it.

## Correcting content

- **One spot:** Studio. Text, answers, position and status can all be edited there.
- **Facts for everyone:** edit `content/time-detectives-content.md`, run `npm run content`, and match the voice, riddle and question in `src/data/writing.ts` (same order; tests fail if they drift).
- **Cases:** headings in the content file, blurbs in `writing.ts`. **Schools:** the list at the end of `src/data/seed.ts`.
- Then `npm run seed:sql`. Seeding again adds new rows but never overwrites existing ones, so change live rows in Studio or the Supabase table editor.
- **Other wording:** `src/copy.ts`.

## Known limits

- **Scores are worked out on the phone.** Anyone technical could post false finds. This is mock-up security; a real launch needs server-side checks.
- **The device clock is trusted.**
- **No tracking with the phone locked.** A web app cannot do it. That is why pocket mode keeps a dim screen on, and why window stickers exist.
- **History is unverified draft. No answer has been checked on site.** Many positions are estimates (Studio shows which).
- **The 25 art spots are half real.** The venues are real public places from the official 2026 trail map (no private homes or schools), placed with OpenStreetMap. Every story, artwork and answer is invented, no real artist is named or quoted, and no venue has agreed to anything. Replace them before a public launch.
- **The map comes from OpenStreetMap's servers,** which can tell roughly which area a phone is viewing. The app never sends a position itself. Their free tiles suit a mock-up; use a paid tile host for a launch.
- **Voices vary by phone.** A few browsers send text to their maker to be spoken; the app prefers a voice stored on the phone.
- **Recordings:** Chrome and Firefox may record WebM, which older iPhones cannot play. The app then reads the written line instead.
- **Boards, tickets and the town meter are computed on each phone** from the full list of finds. Fine for a mock-up, not for thousands of families.
- **Approving a new spot reopens its case** for families who had closed it, and that case's ticket pauses until they solve it. Settle the list before the trail.
- Vibration does not work on iPhone. Sound is the main signal.

## Decisions the brief did not cover

- **Village history halved.** Nine of 18 spots in cases 1 to 3 are switched off, not deleted. Tick *In the game* in Studio to bring one back; the list is `RESTED` in `src/data/writing.ts`.
- **No fog (changed after the brief).** The brief hid the map under fog and found spots by ear. Now every spot shows from the start and unlocks within 40 m, or by its window sticker. A spot's name stays hidden until it is solved; its riddle and distance do not. Ticks remain, as the cue for pocket mode. The big screen shows every spot, with solved ones in green.
- **Demo time** is a pretend Saturday, 5 June 2027, from 10:00. It is not a real trail date.
- **The demo head start:** the player joins with six spots of case 4 already solved "yesterday", so one find closes a case.
- **The town meter follows the 18:00 cut-off** on every family screen, like the schools board. The organisers' dashboard is live.
- **The rumour** depends only on what was unsolved at that 18:00. A family gets none before its first evening.
- **"Today" in the report** is the calendar day so far.
- **Extra database rules:** an `organisers` table (see above); claim hashes are hidden from phones, because an 8-character code can be guessed from its hash; nicknames must fit the fixed pattern; organisers may mark submissions reviewed; the clips bucket is private until approval.
- **Studio will not approve** a spot with a placeholder question. It warns about, but allows, an unchecked answer.
- **Four tabs, not five:** Grown-ups is a link on Home, so labels stay at 18 px.
- "Load into the form" sits between an artist's submission and approval, so organisers can edit first.

## Ideas for later

Server-side scoring; a clip converter so every phone plays every recording; tiles stored for offline use; a second fact per spot; more languages; a site-visit checklist to print from Studio.

## Checks

`scripts/demo-check.cjs` runs the demo script in a real browser. `scripts/shared-check.cjs` runs two phones, an artist and an organiser against `scripts/fake-supabase.mjs`, which runs the real `schema.sql` in an embedded Postgres. Both need Playwright, which is not a dependency of the app.
