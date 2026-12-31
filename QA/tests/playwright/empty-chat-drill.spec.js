/**
 * Invariant:
 * - Scenario choices grow with copy; no fixed-height CTA clips their text.
 * Why this exists:
 * - The live preview exposed clipped two-line choices; phone layout and
 *   keyboard selection must work on the actual generated article.
 * What breaks if it fails:
 * - Hold staging until all scenario labels and verdicts are readable.
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const {test, expect} = require('playwright/test');
const root = path.resolve(__dirname, '../../..');
let server, base;
test.beforeAll(async () => {
  const mime = {'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
  server = http.createServer((req,res) => {
    let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
    if (!fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(async () => { if (server) await new Promise(resolve => server.close(resolve)); });

for (const width of [1440, 1024, 390, 320]) test(`Empty Chat scenario cards at ${width}px`, async ({page}) => {
  await page.setViewportSize({width,height:900});
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text => {window.__copiedPrompt = text;}}});
  });
  await page.goto(`${base}/blog/empty-chat-test-ai-coding-handoff/`);
  await page.evaluate(() => document.fonts.ready);
  const choices = page.locator('[data-drill-choice]');
  await expect(choices).toHaveCount(3);
  await expect(choices.first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const choice of await choices.all()) {
    const fit = await choice.evaluate(node => {
      const box = node.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node);
      const text = Array.from(range.getClientRects());
      return node.clientHeight >= node.scrollHeight - 1 && node.clientWidth >= node.scrollWidth - 1 &&
        box.height >= 44 && text.every(r => r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1);
    });
    expect(fit).toBe(true);
    await expect(choice).not.toHaveClass(/resource-primary-cta/);
  }
  const original = await choices.first().evaluate(n => getComputedStyle(n).backgroundColor);
  await choices.first().focus();
  await page.keyboard.press('Enter');
  await expect(choices.first()).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-drill-result]')).toContainText('HANDOFF PASS · RELEASE NOT VERIFIED');
  expect(await choices.first().evaluate(n => getComputedStyle(n).backgroundColor)).not.toBe(original);
  await page.keyboard.press('Tab');
  await expect(choices.nth(1)).toBeFocused();
  expect(await choices.nth(1).evaluate(n => n.matches(':focus-visible'))).toBe(true);
  await page.keyboard.press('Space');
  await expect(choices.first()).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('[data-drill-result]')).toContainText('HANDOFF BLOCKED · RELEASE NOT VERIFIED');
  await choices.nth(2).click();
  await expect(page.locator('[data-drill-result]')).toContainText('HANDOFF PARTIAL · RELEASE NOT VERIFIED');
  const disclosure = page.locator('details[data-copy-prompt]');
  await expect(disclosure).not.toHaveAttribute('open','');
  await disclosure.locator('summary').click();
  const prompt = await disclosure.locator('pre code').textContent();
  await disclosure.getByRole('button',{name:'Copy prompt'}).click();
  await expect(disclosure.locator('[role="status"]')).toHaveText('Copied!');
  expect(await page.evaluate(() => window.__copiedPrompt)).toBe(prompt);
});
test('Empty Chat no-JS fallback is readable', async ({browser}) => {
  const context = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});
  try {
    const page = await context.newPage();
    await page.goto(`${base}/blog/empty-chat-test-ai-coding-handoff/`);
    await expect(page.locator('[data-drill-options]')).toBeHidden();
    await expect(page.locator('[data-drill-reference]')).toBeVisible();
    await expect(page.locator('[data-drill-reference]')).toContainText('HANDOFF PARTIAL');
    await page.locator('details[data-copy-prompt] summary').click();
    await expect(page.locator('details[data-copy-prompt] pre code')).toBeVisible();
  } finally {
    await context.close();
  }
});
