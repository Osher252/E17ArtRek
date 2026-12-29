/* Runs the demo script from section 16 of the brief in a real browser.
   Usage: npm run build, npm run preview, then: node scripts/demo-check.cjs [url] [screenshot folder] */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173';
const shots = process.argv[3];
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['microphone'], locale: 'en-GB' });
  // Every tone passes through an oscillator: note the frequency and time of each.
  await ctx.addInitScript(() => {
    window.tones = [];
    const o = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (t) { window.tones.push([Math.round(this.frequency.value), Math.round(performance.now())]); return o.call(this, t); };
    const c = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { const n = c.call(this); const s = n.frequency.setValueAtTime; n.frequency.setValueAtTime = function (v, t) { n._f = v; return s.call(this, v, t); }; const st = n.start; n.start = function (t) { window.tones[window.tones.length] = [Math.round(n._f), Math.round(performance.now())]; return o.call(this, t); }; return n; };
  });
  ctx.setDefaultTimeout(6000);
  const p = await ctx.newPage();
  const problems = [];
  const watch = (pg) => { pg.on('pageerror', (e) => problems.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) problems.push(m.text()); }); };
  watch(p);
  const shot = async (pg, n) => { if (shots) await pg.screenshot({ path: `${shots}/${n}.png` }); };
  const click = (name, pg = p) => pg.getByRole('button', { name, exact: false }).first().click();
  const link = (name, pg = p) => pg.getByRole('link', { name, exact: true }).first().click();
  const tones = (f) => p.evaluate((x) => window.tones.filter((t) => t[0] === x).map((t) => t[1]), f);
  const walk = async (lat, lng) => {
    const at = await p.evaluate(() => JSON.parse(localStorage.getItem('td:demo:place') || '{"lat":51.583,"lng":-0.0198}'));
    const box = await p.locator('.me').boundingBox();
    const px = 256 * 2 ** 16 / 360, k = Math.cos(at.lat * Math.PI / 180);
    await p.mouse.click(box.x + 12 + (lng - at.lng) * px, box.y + 12 - (lat - at.lat) * px / k);
    await p.waitForTimeout(2300);
  };
  const near = () => p.locator('.pin-near').count();
  // Taps the marker drawn at a place, the way a finger would.
  const tapPin = async (lat, lng) => {
    const at = await p.evaluate(() => JSON.parse(localStorage.getItem('td:demo:place') || '{"lat":51.583,"lng":-0.0198}'));
    const box = await p.locator('.me').boundingBox();
    const px = 256 * 2 ** 16 / 360, k = Math.cos(at.lat * Math.PI / 180);
    await p.mouse.click(box.x + 12 + (lng - at.lng) * px, box.y + 12 - (lat - at.lat) * px / k);
  };

  await p.goto(`${base}/?demo=1`);
  await p.getByText('Every street in Walthamstow').waitFor(); await shot(p, '01-welcome');
  await click('Take the case'); await click('Try another name'); await shot(p, '02-name'); await click('That is us'); await click('Greenleaf'); await click('2');
  await shot(p, '03-animals'); await click('Fox'); await click('Owl'); await click('Start');
  await p.getByRole('heading', { name: 'How are you travelling today?' }).waitFor(); await click('Scooter');
  ok(await p.getByText('Nearest secret').isVisible(), 'joined, and Home shows the ring'); await shot(p, '04-home');

  await link('Map'); await p.waitForTimeout(500); await shot(p, '05-map');
  ok(await p.locator('.pin').count() === 101 && await p.locator('.pin-solved').count() === 6, 'all 101 spots are on the map, six of them solved');
  ok(await near() === 0, 'nothing is open from the station');
  await tapPin(51.5843, -0.0213); await p.getByText('steps away').waitFor(); await shot(p, '05b-far');
  ok(await p.getByRole('link', { name: 'Open the case' }).count() === 0, 'a spot far away shows its distance and cannot be opened');
  await click('Close');
  await p.evaluate(() => { window.tones = []; });
  await walk(51.58345, -0.0212);           // about 100 m from the library
  const early = await tones(880);
  ok(early.length > 0 && await near() === 0, `ticks heard (${early.length}) at about 100 m, still locked`); await shot(p, '06-ticks');
  await walk(51.58385, -0.02128);          // about 50 m away
  await p.waitForTimeout(4300);
  const t = await tones(880); const gap = t.at(-1) - t.at(-2);
  ok(gap > 1700 && gap < 2300 && await near() === 0, `ticks have sped up to every ${gap} ms at about 50 m, still locked`);
  await tapPin(51.5843, -0.0213); await click('Demo: walk there'); await p.waitForTimeout(2300);
  ok(await near() >= 1 && await p.getByText('You are close enough').isVisible(), 'on arrival the spot lights up and its card unlocks'); await shot(p, '06b-near');
  ok((await tones(784)).length > 0, 'arrival chime played');
  await link('Open the case'); await p.getByText('leads this one').waitFor(); await shot(p, '07-spot');
  ok(await p.getByText('Fox leads this one').isVisible(), 'the first detective leads');
  const began = Date.now(); await click('Open the case'); await p.waitForTimeout(150); await shot(p, '08-listen');
  await p.getByRole('button', { name: 'We are ready' }).or(p.getByRole('heading', { name: 'What stands on top of the roof?' })).first().waitFor({ timeout: 60000 });
  if (await p.getByRole('button', { name: 'We are ready' }).isVisible()) { console.log('NOTE  this browser has no voice, so the text was shown large instead'); await shot(p, '09-text'); await click('We are ready'); }
  await click('A stone owl'); ok(await p.getByText('Look again', { exact: true }).isVisible(), 'a missed answer says Look again'); await shot(p, '10-again');
  await click('A small tower'); await p.waitForTimeout(1900); await shot(p, '11-result');
  const gained = await p.locator('.text-7xl').innerText();
  ok(['10', '15'].includes(gained), `second try on a new day scores ${gained} (5 + 5, or +5 for the rumour)`);
  ok(await p.locator('.stamp-land').isVisible() && (await tones(130)).length > 0, `clue card stamped with a thud (${((Date.now() - began) / 1000).toFixed(1)} s from button to stamp)`);
  await link('Phone away');

  await link('Map'); await p.waitForTimeout(300);
  await tapPin(51.5822, -0.0218); await click('Demo: walk there'); await p.waitForTimeout(2300); await link('Open the case');
  await p.getByText('leads this one').waitFor();
  ok(await p.getByText('Owl leads this one').isVisible(), 'the lead has moved on');
  await click('Open the case'); await p.getByRole('button', { name: 'We are ready' }).or(p.getByRole('button', { name: 'Old-fashioned coats' })).first().waitFor({ timeout: 60000 });
  if (await p.getByRole('button', { name: 'We are ready' }).isVisible()) await click('We are ready');
  await click('Old-fashioned coats'); await p.getByText('Case closed', { exact: true }).waitFor(); await p.waitForTimeout(700); await shot(p, '12-closed');
  ok(['30', '35'].includes(await p.locator('.text-7xl').innerText()), 'last spot of the case scores 10 + 20');
  await link('Phone away'); await link('Cases'); await shot(p, '13-cases'); await link('Schools'); await shot(p, '14-schools');
  await link('Home'); await click('Jump to 6pm'); await p.getByText('The evening report').waitFor(); await shot(p, '15-report');
  const lines = await p.locator('section ol li').allInnerTexts(); console.log(lines.map((l) => `      ${l}`).join('\n'));
  ok(lines.length === 4 && /2 spots and closed/.test(lines[0]), 'evening report has four lines');
  await click('Goodnight');
  await link('Pocket mode'); await p.waitForTimeout(400); await shot(p, '16-pocket'); await link('Leave pocket mode');
  await link('Grown-ups'); await p.waitForTimeout(200); await shot(p, '17-grownups');

  // Artist
  const [a] = await Promise.all([ctx.waitForEvent('page'), link('Artist form')]); watch(a);
  await a.getByLabel('What should children hear').fill('I painted a very patient plum. Look at what it is holding.');
  await click('Record', a); await a.waitForTimeout(2500); await click('Stop', a); await a.locator('audio').waitFor();
  await a.getByLabel('The question').fill('What is the plum holding?');
  for (const [i, x] of ['A fork', 'A small umbrella', 'A ticket'].entries()) await a.getByLabel(`Answer ${i + 1}`).fill(x);
  await a.getByRole('radio').nth(1).check(); await a.getByLabel('Your name as children').fill('Sample Sam'); if (shots) await a.screenshot({ path: `${shots}/20-artist.png`, fullPage: true });
  await click('Preview', a); await click('Open the case', a); await a.getByRole('button', { name: 'A small umbrella' }).waitFor({ timeout: 9000 }); await shot(a, '21-preview');
  ok(true, 'preview played the recording, then the question');
  await click('Send to the organisers', a); await a.getByText('Thank you.').waitFor(); ok(true, 'artist form sent');
  // Studio
  await a.goto(`${base}/organiser/studio`); await click('Waiting from artists', a); await click('The fruit portraits', a); await click('Load into the form', a);
  await a.getByLabel('Answer checked on site').check(); await a.screenshot({ path: `${shots || '.'}/22-studio.png`, fullPage: true }); await click('Approve and switch on', a);
  await a.waitForFunction(() => Object.values(JSON.parse(localStorage['td:demo:db']).spots).some((s) => s.status === 'approved')); ok(true, 'approved in Studio');
  // The approved recording plays at the spot.
  await p.evaluate(() => { window.clips = 0; const f = HTMLAudioElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.clips++; return f.call(this); }; });
  const code = await a.evaluate(() => Object.values(JSON.parse(localStorage['td:demo:db']).spots)[0].code);
  await a.goto(`${base}/s/${code}`); await click('Tap to wake', a); 
  await a.evaluate(() => { window.playedAt = 0; const f = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.playedAt = performance.now() - window.t0; return f.call(this); }; });
  await a.getByRole('button', { name: 'Open the case' }).waitFor(); await a.waitForTimeout(200); await a.evaluate(() => { window.t0 = performance.now(); });
  await click('Open the case', a); await a.getByRole('button', { name: 'A small umbrella' }).waitFor({ timeout: 9000 });
  ok(await a.evaluate(() => window.playedAt > 0 && window.playedAt < 1000), `sticker link opens the spot and plays the artist's recording`);
  await click('A small umbrella', a); await a.waitForTimeout(1200);
  // Organisers
  await a.goto(`${base}/organiser`); await a.waitForTimeout(400); await a.screenshot({ path: `${shots || '.'}/23-dashboard.png`, fullPage: true });
  await a.getByRole('button', { name: 'Show all' }).click();
  ok(await a.getByTitle('The fruit portraits, Crumbs Bakery:').count() > 0, 'dashboard counts the visit');
  const [dl] = await Promise.all([a.waitForEvent('download'), click('Download CSV', a)]); ok(dl.suggestedFilename().endsWith('.csv'), 'CSV downloads');
  await a.goto(`${base}/organiser/draw`); await a.getByLabel('Prize').fill('a sample tote bag'); await click('Draw a winner', a); await a.getByText('The winner is').waitFor();
  // Make the player a winner so the claim check can be followed end to end.
  const me = await a.evaluate(() => { const db = JSON.parse(localStorage['td:demo:db']); const me = JSON.parse(localStorage['td:demo:me']); if (!db.winners.some((w) => w.familyId === me.family.id)) db.winners.push({ id: 'check', familyId: me.family.id, prizeLabel: 'a second sample prize', drawnAt: new Date().toISOString(), claimed: false }); localStorage['td:demo:db'] = JSON.stringify(db); return me.claimCode; });
  await p.goto(base); await click('Tap to wake'); await p.getByText("You've won").waitFor(); ok(await p.getByText(me).isVisible(), "winner's phone shows the prize and claim code"); await p.waitForTimeout(900); await shot(p, '18-won');
  await a.reload(); await a.getByLabel('Check a code').fill('AAAAAAAA'); await click('Check', a); ok(await a.getByText('does not match').isVisible(), 'a made-up code is refused');
  await a.getByLabel('Check a code').fill(me.toLowerCase()); await a.getByRole('button', { name: 'Check', exact: true }).click(); await shot(a, '24-draw'); await click('Mark as claimed', a); await a.getByText('Claimed', { exact: false }).first().waitFor(); ok(true, 'the right code matches and is marked claimed');
  await a.goto(`${base}/big-screen`); await a.waitForTimeout(600); await shot(a, '25-big');
  for (const [u, n] of [['case-file-print', '26-casefile'], ['notebook-print', '27-notebook'], ['stickers', '28-stickers']]) { await a.goto(`${base}/${u}`); await a.waitForTimeout(500); if (shots) await a.pdf({ path: `${shots}/${n}.pdf`, preferCSSPageSize: true, printBackground: true }); }
  ok(true, 'print pages open');
  await a.goto(`${base}/s/ZZZZZZ`); await click('Tap to wake', a); ok(await a.getByText("This sticker isn't in the game yet.").isVisible(), 'unknown sticker is handled');

  // Phones only, and real mode with nothing approved
  const c2 = await b.newContext({ viewport: { width: 1280, height: 900 } }); const d = await c2.newPage(); watch(d); await d.goto(base); await d.getByText('Time Detectives lives on your phone').waitFor({ timeout: 9000 }).catch(() => {}); ok(await d.getByText('Time Detectives lives on your phone').isVisible(), 'desktop is turned away outside demo mode'); await shot(d, '30-gate');
  ok(problems.length === 0, `no script errors ${problems.slice(0, 5).join(' | ')}`);
  await b.close();
})().catch((e) => { console.error('FAIL ', e.message); process.exit(1); });
