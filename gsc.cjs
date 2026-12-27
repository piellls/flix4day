const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const ctx = browser.contexts()[0];
  const page = ctx.pages()[0] || (await ctx.newPage());
  await page.goto('https://search.google.com/search-console/welcome', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(5000);
  await page.screenshot({ path: '/tmp/flix4day/gsc-1.png' });
  console.log('URL:', page.url());
  console.log('TITLE:', await page.title());
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
