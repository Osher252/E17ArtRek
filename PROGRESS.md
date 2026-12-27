# Progress

**Phase A, the presentable core.** Joining, Home, the spot sequence, fog map, case file, schools and demo mode work, with all rules in `src/game/` under test. All ten worked examples pass. `scripts/demo-check.cjs` runs the demo script end to end on a laptop-sized browser.

**Phase B, the experience.** Every sound is synthesised, including a stamp thud. The browser check measured ticks quickening to one every two seconds before any marker appeared, then the arrival chime. Pocket mode, quiet mode, the rotating lead, rumour, evening report, case-closed stamp and finale work. Not judged by ear or on a real phone.

**Phase C, artists, organisers and paper.** In demo mode an artist's recording was sent, approved in Studio and played at its spot from the sticker link; a winner was drawn and a claim code confirmed. The dashboard, big screen, CSV and three print pages work.

**Phase D, the real world.** `schema.sql` and `seed.sql` were run in an embedded Postgres behind a stand-in for Supabase's API, not in a real Supabase project. Against that: two phones in different schools saw each other's points after 18:00 and not before; a clip uploaded from one device played on another after approval; a find made with no signal was kept and sent once; the public key was refused everything it should be. Location refused, poor accuracy, out of hours and microphone refused were each checked.

**After the brief: fog removed.** The paragraphs above describe the first version. Every spot now shows on the map and unlocks within 40 m; see "Decisions" in the README.
