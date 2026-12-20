import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4174;
const url = `http://127.0.0.1:${port}/`;
const executableCandidates = [
  process.env.CHROME_PATH,
  chromium.executablePath(),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = executableCandidates.find((candidate) => existsSync(candidate));
if (!executablePath) {
  throw new Error('No Chrome/Chromium executable found; set CHROME_PATH to run this check.');
}

const server = spawn(process.execPath, [path.join(root, 'scripts/serve-demo.mjs')], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: 'ignore',
});

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Demo server did not start at ${url}`);
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => document.querySelector('#latex-output')?.textContent?.length > 0,
    undefined,
    { timeout: 15_000 },
  );
  assert.deepEqual(pageErrors, []);
  assert.equal(await page.locator('.status').textContent(), '已转换');
  assert.equal(
    await page.locator('#latex-output').textContent(),
    '\\sum_{n = 1}^{+ \\infty} \\frac{1}{n^{2}} = \\frac{\\pi^{2}}{6}',
  );
  assert.equal(await page.locator('.preview-expression .katex-display').count(), 1);

  await page.locator('#asciimath-input').fill('x^2');
  await page.waitForFunction(
    () => document.querySelector('#latex-output')?.textContent === 'x^{2}',
  );
  await page.locator('.copy-button').click();
  await page.waitForFunction(
    () => document.querySelector('.copy-button')?.textContent === '已复制 ✓',
  );
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'x^{2}');

  await page.locator('#tab-mathml').click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('#mathml-output')
        ?.textContent?.includes('<msup><mi>x</mi><mn>2</mn></msup>'),
    undefined,
    { timeout: 15_000 },
  );
  assert.equal(await page.locator('.preview-expression math').count(), 1);
  assert.match(
    await page.locator('.preview-expression math').evaluate((element) => {
      return getComputedStyle(element).display;
    }),
    /math/,
  );
  assert.equal(await page.locator('.preview-expression math msup mn').textContent(), '2');
  assert.ok(
    (await page.locator('#mathml-output').textContent())?.startsWith(
      '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">',
    ),
  );
  await page.locator('.copy-button').click();
  await page.waitForFunction(
    () => document.querySelector('.copy-button')?.textContent === '已复制 ✓',
  );
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    await page.locator('#mathml-output').textContent(),
  );

  await page.locator('#asciimath-input').fill('x^');
  await page.waitForFunction(() =>
    document.querySelector('.status')?.textContent?.includes('转换失败'),
  );
  assert.ok(await page.locator('.diagnostics').isVisible());
  await page.locator('#asciimath-input').fill('|[a,b]');
  await page.waitForFunction(() =>
    document.querySelector('.diagnostics')?.textContent?.includes('syntax errors'),
  );
  assert.doesNotMatch((await page.locator('.diagnostics').textContent()) ?? '', /unreachable/);
  await page.locator('#asciimath-input').fill('|[a,b], [c,d]|');
  await page.waitForFunction(() =>
    document.querySelector('.status')?.textContent?.includes('已转换'),
  );
  await page.locator('#asciimath-input').fill('x^2');
  await page.waitForFunction(() =>
    document.querySelector('.status')?.textContent?.includes('已转换'),
  );

  await page.locator('.cheat-category', { hasText: '希腊字母' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.cheat-item').length === 51);
  await page.locator('.cheat-search input').fill('alpha');
  await page.waitForFunction(() => document.querySelectorAll('.cheat-item').length === 2);
  await page.locator('.cheat-item', { hasText: 'alpha' }).first().click();
  await page.waitForFunction(() => document.querySelector('#asciimath-input')?.value === 'alpha');
  await page.locator('#tab-latex').click();
  await page.waitForFunction(
    () => document.querySelector('#latex-output')?.textContent === '\\alpha',
  );

  const themeBefore = await page.locator('html').getAttribute('data-theme');
  await page.locator('.icon-button').click();
  assert.notEqual(await page.locator('html').getAttribute('data-theme'), themeBefore);
  console.log('Browser smoke test passed:', url);
} finally {
  await browser?.close();
  server.kill();
}
