import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')),
  '..',
);
const SHOTS_DIR =
  'C:/Users/lokes/.gemini/antigravity/brain/67c0af2b-2c10-46eb-a4bf-9f2cc142b3a9/scratch/qa-screenshots';
fs.mkdirSync(SHOTS_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Preview server did not start within ${timeoutMs}ms`);
}

async function main() {
  const preview = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--port', '4203', '--strictPort', '--host', '127.0.0.1'],
    {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  let serverLog = '';
  preview.stdout?.on('data', (d) => { serverLog += d.toString(); });
  preview.stderr?.on('data', (d) => { serverLog += d.toString(); });

  const url = 'http://127.0.0.1:4203/';
  try {
    try {
      await waitForServer(url);
    } catch (err) {
      console.log('Server failed to start. Output:', serverLog);
      throw err;
    }
    console.log('Preview server ready at', url);
    const browser = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
    });
    console.log('Browser launched');

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const consoleErrors = [];
    const pageErrors = [];
    const failedRequests = [];
    const modelStatuses = {};

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      const u = res.url();
      if (res.status() >= 400) failedRequests.push(`${res.status()} ${u}`);
      if (u.includes('brain.glb') || u.includes('manifest.json') || u.includes('draco')) {
        modelStatuses[u.split('/').pop()] = res.status();
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Normal Brain' }).waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(2000);
    console.log('Main page ready');

    // 1. Test all 4 sections in Normal Brain and Brain Lesion at 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    for (let s = 1; s <= 4; s++) {
      await page.keyboard.press(String(s));
      await page.waitForTimeout(900);

      // Normal Brain active by default
      const normalBtn = page.getByRole('button', { name: 'Normal Brain' });
      const lesionBtn = page.getByRole('button', { name: 'Brain Lesion' });
      if ((await normalBtn.getAttribute('aria-pressed')) !== 'true') {
        throw new Error(`Screen ${s}: Normal Brain should be pressed by default`);
      }

      // Advance simulation slightly before capture
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(SHOTS_DIR, `s${s}-normal-1440.png`), timeout: 60000 });

      // Toggle to Brain Lesion mid-playback
      await lesionBtn.click();
      await page.waitForTimeout(1500);
      if ((await lesionBtn.getAttribute('aria-pressed')) !== 'true') {
        throw new Error(`Screen ${s}: Brain Lesion should be pressed after click`);
      }
      await page.screenshot({ path: path.join(SHOTS_DIR, `s${s}-lesion-1440.png`), timeout: 60000 });
      console.log(`Captured s${s}-normal/lesion-1440`);

      // Pause, Replay, and Scrub checks
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(200);
      const replayBtn = page.getByRole('button', { name: 'Replay simulation' });
      await replayBtn.click();
      await page.waitForTimeout(300);

      // Verify zero vertical/horizontal scroll on desktop 1440x900
      const deskMetrics = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
        sh: document.documentElement.scrollHeight,
        ih: window.innerHeight,
        canvases: document.querySelectorAll('canvas').length,
      }));
      if (deskMetrics.sw > deskMetrics.iw + 1 || deskMetrics.sh > deskMetrics.ih + 2) {
        throw new Error(`Overflow at 1440x900 on screen ${s}: ${JSON.stringify(deskMetrics)}`);
      }
      if (deskMetrics.canvases === 0) {
        throw new Error(`Missing WebGL canvas on screen ${s}`);
      }
    }

    // Also test Neglect subtype & Alien Hand subtypes + Synthesis + Sources modal
    await page.keyboard.press('2');
    await page.getByRole('button', { name: 'Brain Lesion' }).click();
    await page.getByRole('button', { name: 'Hemianopia' }).click();
    await page.waitForTimeout(400);

    await page.keyboard.press('4');
    await page.getByRole('button', { name: 'Brain Lesion' }).click();
    await page.getByRole('button', { name: 'Frontal' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Posterior' }).click();
    await page.waitForTimeout(400);

    await page.keyboard.press('5');
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Sources/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Close modal' }).click();

    // 2. Responsive horizontal-overflow checks across 320, 360, 390, 430, 768, 1440
    const widths = [320, 360, 390, 430, 768, 1440];
    for (const w of widths) {
      console.log('Responsive width:', w);
      await page.setViewportSize({ width: w, height: w >= 1100 ? 900 : 844 });
      for (let s = 1; s <= 5; s++) {
        await page.keyboard.press(String(s));
        await page.waitForTimeout(450);
        const m = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        if (m.sw > m.iw + 1) {
          throw new Error(
            `Horizontal overflow on screen ${s} at width ${w}: scrollWidth=${m.sw} > innerWidth=${m.iw}`,
          );
        }
        if (w === 390 && s <= 4) {
          await page.getByRole('button', { name: 'Brain Lesion' }).click();
          await page.waitForTimeout(500);
          await page.screenshot({ path: path.join(SHOTS_DIR, `s${s}-lesion-390.png`), timeout: 60000 });
        }
      }
    }

    await context.close();
    console.log('Closed main context, starting reduced-motion check');

    // 3. Reduced-motion check
    const rmContext = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmContext.newPage();
    rmPage.on('pageerror', (err) => pageErrors.push(`rm: ${err.message}`));
    await rmPage.goto(url, { waitUntil: 'domcontentloaded' });
    const playPauseBtn = rmPage.getByRole('button', { name: /Play simulation|Pause simulation/ });
    await playPauseBtn.waitFor({ state: 'visible', timeout: 20000 });
    const playLabel = await playPauseBtn.getAttribute('aria-label');
    if (playLabel !== 'Play simulation') {
      throw new Error(`Expected initial paused state under prefers-reduced-motion, got: ${playLabel}`);
    }
    console.log('Reduced-motion check passed');
    await rmContext.close();

    await browser.close();

    console.log('Model statuses:', modelStatuses);
    console.log('Console errors:', consoleErrors.length);
    console.log('Page errors:', pageErrors.length);
    console.log('Failed requests:', failedRequests.length);

    if (consoleErrors.length || pageErrors.length || failedRequests.length) {
      console.error({ consoleErrors, pageErrors, failedRequests });
      process.exit(1);
    }
    console.log('Full Playwright QA PASSED across all scenarios, widths, and interactions.');
  } finally {
    if (process.platform === 'win32' && preview.pid) {
      try {
        execSync(`taskkill /PID ${preview.pid} /T /F`, { stdio: 'ignore' });
      } catch {
        // already exited
      }
    } else {
      preview.kill();
    }
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
