/* Draws the app icons from the same magnifying glass as the welcome screen. Needs Playwright. */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [name, s] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0;background:#f5ecd4;display:grid;place-items:center;height:100vh"><svg viewBox="8 8 108 108" width="62%"><circle cx="50" cy="50" r="34" fill="#fffaec" stroke="#1b2733" stroke-width="8"/><path d="M28 58c10-16 34-16 44 0-10 14-34 14-44 0z" fill="none" stroke="#1b2733" stroke-width="4"/><circle cx="50" cy="57" r="7" fill="#007a52"/><path d="M76 76l28 28" stroke="#1b2733" stroke-width="14" stroke-linecap="round"/></svg>`);
    await p.screenshot({ path: `public/${name}.png` });
  }
  await b.close();
})();
