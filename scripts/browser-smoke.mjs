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
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => document.querySelector('#status')?.textContent?.length > 0,
    undefined,
    { timeout: 15_000 },
  );
  assert.deepEqual(pageErrors, []);
  assert.equal(await page.locator('#status').textContent(), 'converted');
  assert.equal(
    await page.locator('#latex').textContent(),
    '\\frac{\\sqrt{x^{2} + y^{2}}}{a + b}',
  );
  assert.deepEqual(
    JSON.parse((await page.locator('#mathjson').textContent()) ?? 'null'),
    [
      'Divide',
      ['Sqrt', ['Add', ['Power', 'x', 2], ['Power', 'y', 2]]],
      ['Add', 'a', 'b'],
    ],
  );
  console.log('Browser smoke test passed:', url);
} finally {
  await browser?.close();
  server.kill();
}
