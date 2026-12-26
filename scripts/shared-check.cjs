/* Phase D check, against scripts/fake-supabase.mjs: two phones, an artist and an organiser. Also the "when things go wrong" table.
   Usage: node scripts/shared-check.cjs <url of a build with keys> <url of a build without keys> */
const { chromium } = require('playwright');
const [, , shared, local] = process.argv;
const api = 'http://localhost:54329';
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) process.exitCode = 1; };
const LIB = { latitude: 51.5843, longitude: -0.0213, accuracy: 10 };
const say = (r) => r.then((x) => x.status);
const rest = (method, path, body, token) => fetch(`${api}${path}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const problems = [];
  const phone = async (base, { at = '2027-06-05T11:00:00+01:00', where = LIB, permissions = ['geolocation'] } = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', permissions, geolocation: where });
    c.setDefaultTimeout(6000);
    const p = await c.newPage(); p.on('pageerror', (e) => problems.push(String(e)));
    await p.clock.install({ time: new Date(at) }); await p.goto(base); return { c, p };
  };
  const press = (p, name) => p.getByRole('button', { name, exact: false }).first().click();
  const join = async (p, school) => { await press(p, 'Take the case'); await press(p, 'That is us'); await press(p, school); await press(p, '1'); await press(p, 'Fox'); await p.getByRole('button', { name: 'Start', exact: true }).click(); await press(p, 'Feet'); };
  const solve = async (p, answer) => { await press(p, 'Open the case'); await p.getByRole('button', { name: 'We are ready' }).or(p.getByRole('button', { name: answer })).first().waitFor(); if (await p.getByRole('button', { name: 'We are ready' }).isVisible()) await press(p, 'We are ready'); await press(p, answer); await p.getByRole('link', { name: 'Phone away' }).waitFor(); };
  const tests = [];
  const group = (f) => tests.push(f().catch((e) => ok(false, `${f.name}: ${e.message.split('\n').slice(0, 4).join(' ')}`)));

  group(async function rules() {
    const code = (await (await rest('GET', '/rest/v1/spots?select=*&order=id')).json())[0].code;
    ok(await say(rest('GET', '/rest/v1/submissions?select=*&order=id')) === 403, 'public key cannot read submissions');
    ok(await say(rest('GET', '/rest/v1/families?select=*&order=id')) === 403, 'public key cannot read claim hashes');
    ok(await say(rest('PATCH', '/rest/v1/finds?id=eq.00000000-0000-4000-8000-0000000000aa', { points: 40 })) === 403 && await say(rest('DELETE', '/rest/v1/families')) === 403, 'public key cannot change finds or delete families');
    ok(await say(rest('PATCH', '/rest/v1/spots?id=eq.the-bell', { name: 'x' })) === 403, 'public key cannot edit spots');
    ok(await say(rest('POST', '/rest/v1/winners', { id: '00000000-0000-4000-8000-0000000000aa', family_id: '00000000-0000-4000-8000-0000000000aa', prize_label: 'x' })) === 403, 'public key cannot make a winner');
    ok(await say(rest('POST', '/rest/v1/submissions', { id: '00000000-0000-4000-8000-0000000000ab', spot_code: code, voice_text: 'x', question: 'x', answers: ['a', 'b', 'c'], correct_index: 0, reviewed: true })) === 403, 'nobody can submit something already marked reviewed');
    const st = (await (await rest('POST', '/auth/v1/token', { email: 'stranger@example.test', password: 'test-only' })).json()).access_token;
    const edits = await (await rest('PATCH', '/rest/v1/spots?id=eq.the-bell', { name: 'x' }, st)).json();
    ok(edits.length === 0 && (await (await rest('GET', '/rest/v1/families?select=*&order=id', undefined, st)).json()).length === 0, 'a stranger who signs up gets no organiser powers');
  });

  group(async function sharedPlay() {
    // An artist sends a recording, an organiser approves it.
    const spots = await (await rest('GET', '/rest/v1/spots?select=*&order=id')).json();
    const code = spots.find((s) => s.id === 'walthamstow-library').code;
    const art = await phone(`${shared}/artist/${code}`, { permissions: ['microphone'] }); const a = art.p;
    await a.getByLabel('What should children hear').fill('Look up at the roof.'); await press(a, 'Record'); await new Promise((r) => setTimeout(r, 1500)); await press(a, 'Stop'); await a.locator('audio').waitFor();
    await a.getByLabel('The question').fill('What is up there?'); for (const [i, x] of ['A tower', 'A goat', 'A drum'].entries()) await a.getByLabel(`Answer ${i + 1}`).fill(x);
    await a.getByRole('radio').first().check(); await press(a, 'Preview'); await press(a, 'Send to the organisers'); await a.getByText('Thank you.').waitFor();
    const early = await phone(`${shared}/s/${code}`); await join(early.p, 'Greenleaf'); ok(await early.p.getByText("isn't in the game yet").isVisible(), 'the sticker does nothing before approval, and joins first'); await early.c.close();
    await a.goto(`${shared}/organiser/studio`); await a.getByText('Organiser sign-in').waitFor(); ok(true, 'Studio asks for a sign-in');
    await a.getByLabel('Email').fill('organiser@example.test'); await a.getByLabel('Password').fill('nope'); await a.getByRole('button', { name: 'Sign in' }).click(); await a.getByText('That did not match').waitFor();
    await a.getByLabel('Password').fill('test-only'); await a.getByRole('button', { name: 'Sign in' }).click(); await press(a, 'Waiting from artists'); await press(a, 'Walthamstow Library'); await press(a, 'Load into the form'); await a.getByLabel('Answer checked on site').check(); await press(a, 'Approve and switch on'); await a.getByText('No spots match').waitFor();
    const live = (await (await rest('GET', '/rest/v1/spots?select=*&order=id')).json()).find((s) => s.code === code);
    ok(live.status === 'approved' && live.voice_clip_url.startsWith('approved/'), 'the spot is live and its clip has moved out of pending');
    ok(true, 'artist sent a clip from one device; organiser signed in and approved it');

    // Greenleaf ends with four families (the early sticker phone joined it) and Edinburgh with three: 35/4 and 35/3.
    const g = await phone(shared), h = await phone(shared);
    for (let i = 0; i < 4; i++) await rest('POST', '/rest/v1/families', { id: `00000000-0000-4000-8000-00000000010${i}`, nickname: 'The Calm Toad Agency', school_id: i < 2 ? 'greenleaf' : 'edinburgh', claim_hash: 'a'.repeat(64), created_at: '2027-06-04T09:00:00Z' });
    await join(g.p, 'Greenleaf'); await join(h.p, 'Edinburgh');
    await g.p.evaluate(() => { window.clips = []; const f = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.clips.push(this.src); return f.call(this); }; });
    await g.p.getByRole('link', { name: 'Open the case' }).click(); await solve(g.p, 'A tower');
    ok((await g.p.evaluate(() => window.clips)).some((s) => s.startsWith('blob:')), 'the approved recording plays on another device');
    ok(/^(35|40)$/.test(await g.p.locator('.text-7xl').innerText()), 'a real GPS fix opens the case and it scores');
    // The second phone solves with no signal, then comes back.
    await h.p.getByRole('link', { name: 'Open the case' }).waitFor(); await h.c.route(`${api}/**`, (r) => r.abort());
    await h.p.getByRole('link', { name: 'Open the case' }).click(); await solve(h.p, 'A tower'); await h.p.getByRole('link', { name: 'Phone away' }).click();
    ok(await h.p.evaluate(() => JSON.parse(localStorage['td:queue']).length) === 1, 'no signal: the find shows at once and waits on the phone');
    await h.p.reload(); await h.p.getByText('offline').or(h.p.getByRole('button', { name: 'Tap to wake' })).first().waitFor(); await press(h.p, 'Tap to wake'); await h.p.getByText('offline').waitFor({ timeout: 9000 }); ok(true, 'database unreachable: cached game with an offline mark');
    await h.c.unroute(`${api}/**`); await h.p.evaluate(() => dispatchEvent(new Event('online'))); await h.p.waitForFunction(() => JSON.parse(localStorage['td:queue']).length === 0); 
    ok((await (await rest('GET', '/rest/v1/finds?select=*&order=id')).json()).length === 2, 'back online: the find is sent, once');
    const board = async (x) => { await x.p.getByRole('link', { name: 'Schools' }).click().catch(async (e) => { console.log('SCREEN', x.p.url(), (await x.p.locator('body').innerText()).slice(0, 200)); throw e; }); await x.p.waitForTimeout(100); return x.p.locator('main li').allInnerTexts(); };
    await g.p.getByRole('link', { name: 'Phone away' }).click();
    const before = (await board(g)).join(' '); ok(!/[1-9]\d*\.\d/.test(before.replace(/\b[12]\b/g, '')), 'before 18:00 neither school shows the new points');
    for (const x of [g, h]) { await x.p.clock.setSystemTime(new Date('2027-06-05T18:01:00+01:00')); await x.p.reload(); await press(x.p, 'Tap to wake'); await press(x.p, 'Take a bow'); }
    ok(true, 'finale shown once the only live spot is found');
    const seen = [await board(g), await board(h)].map((l) => l.join(' ').replace(/\s+/g, ' ')); console.log(`      ${seen.join(" | ")}`);
    ok(seen.every((s) => /Edinburgh.*?11\.7/.test(s) && /Greenleaf.*8\.8/.test(s)), 'after 18:00 each phone sees the other school\'s points');
  });

  group(async function troubles() {
    const empty = await phone(local); await join(empty.p, 'Greenleaf'); ok(await empty.p.getByText('No secrets are switched on yet').isVisible(), 'nothing approved: families are told so');
    // Switch one spot on through Studio on this device, then play it.
    const approve = async (x) => { await x.p.goto(`${local}/organiser/studio`); await press(x.p, 'Lime Tree Walk'); await press(x.p, 'Approve and switch on'); await x.p.getByText('Saved', { exact: true }).waitFor(); };
    await approve(empty); await empty.p.goto(local); await press(empty.p, 'Tap to wake'); await empty.p.getByText('steps').first().waitFor(); ok(true, 'an approved spot appears without demo mode');
    await empty.c.setGeolocation({ latitude: 51.5837, longitude: -0.0222, accuracy: 80 }); await empty.p.getByText('Still finding you').waitFor(); ok(true, 'poor accuracy: still finding you');
    await empty.p.clock.setSystemTime(new Date('2027-06-05T19:30:00+01:00')); await empty.p.reload(); await press(empty.p, 'Tap to wake'); await empty.p.getByText('Back at 7:30').first().waitFor(); ok(true, 'out of hours: asleep');
    await empty.p.setViewportSize({ width: 320, height: 568 }); ok(await empty.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits a small phone');
    const no = await phone(local, { permissions: [] }); await approve(no); await no.p.goto(local); await join(no.p, 'Greenleaf'); await no.p.getByText('Window stickers still work').waitFor(); ok(await no.p.getByRole('button', { name: 'Try again' }).isVisible(), 'location refused: explained, with a way forward');
    const code = await no.p.evaluate(() => Object.values(JSON.parse(localStorage['td:db']).spots)[0].code);
    await no.p.goto(`${local}/s/${code}`); await press(no.p, 'Tap to wake'); await solve(no.p, 'In long rows'); ok(await no.p.evaluate(() => JSON.parse(localStorage['td:db']).finds[0].method) === 'tag', 'a sticker works with location refused');
    const mic = await b.newContext({ viewport: { width: 390, height: 844 } }); const m = await mic.newPage(); await m.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
    await m.goto(`${local}/artist/${code}`); await press(m, 'Record'); await m.getByText('your written line is enough').waitFor({ timeout: 5000 }); ok(true, 'microphone refused: the written line is enough');
  });
  await Promise.all(tests);
  ok(!problems.length, `no script errors ${problems.slice(0, 3).join(' | ')}`);
  await b.close();
})();
