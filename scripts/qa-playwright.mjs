import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SHOTS_DIR = path.join(ROOT, 'docs/screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 20000) {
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
  const preview = spawn('npx', ['vite', 'preview', '--port', '4199', '--strictPort'], {
    cwd: ROOT,
    shell: true,
    stdio: 'ignore',
  });

  const url = 'http://localhost:4199/';
  try {
    await waitForServer(url);
    const browser = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
    });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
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
      if (res.status() >= 400) {
        failedRequests.push(`${res.status()} ${u}`);
      }
      if (u.includes('brain.glb') || u.includes('manifest.json') || u.includes('draco')) {
        modelStatuses[u.split('/').pop()] = res.status();
      }
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const viewports = [
      { name: '1920x1080', width: 1920, height: 1080, checkNoScroll: true },
      { name: '1366x768', width: 1366, height: 768, checkNoScroll: true },
      { name: '390x844', width: 390, height: 844, checkNoScroll: false },
    ];

    const screenTabs = ['1.Opening', '2.Neglect', '3.Blindsight', '4.Alien Hand', '5.Synthesis'];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(400);

      for (let i = 0; i < screenTabs.length; i++) {
        await page.keyboard.press(String(i + 1));
        await page.waitForTimeout(1000);

        const metrics = await page.evaluate(() => {
          const canvases = [...document.querySelectorAll('canvas')];
          const canvasInfo = canvases.map((c) => {
            const rect = c.getBoundingClientRect();
            return { w: rect.width, h: rect.height };
          });
          return {
            scrollHeight: document.documentElement.scrollHeight,
            innerHeight: window.innerHeight,
            canvasCount: canvases.length,
            canvasInfo,
          };
        });

        if (metrics.canvasCount === 0 || metrics.canvasInfo.some((c) => c.w < 50 || c.h < 50)) {
          throw new Error(`Blank or missing canvas on screen ${i + 1} at ${vp.name}`);
        }
        if (vp.checkNoScroll && metrics.scrollHeight > metrics.innerHeight + 2) {
          const debug = await page.evaluate(() =>
            ['#root', 'header', 'main', 'section', 'aside', 'footer'].map((s) => ({
              s,
              rects: [...document.querySelectorAll(s)].map((e) => {
                const r = e.getBoundingClientRect();
                return { top: Math.round(r.top), h: Math.round(r.height), sh: e.scrollHeight };
              }),
            })),
          );
          console.error('Layout debug:', JSON.stringify(debug));
          throw new Error(
            `Page scroll detected on screen ${i + 1} at ${vp.name}: scrollHeight=${metrics.scrollHeight} > innerHeight=${metrics.innerHeight}`,
          );
        }

        if (vp.name === '1366x768' || i === 0) {
          await page.screenshot({
            path: path.join(SHOTS_DIR, `screen-${i + 1}-${vp.name}.png`),
          });
        }
      }
    }

    await browser.close();

    console.log('Model statuses:', modelStatuses);
    console.log('Console errors:', consoleErrors.length);
    console.log('Page errors:', pageErrors.length);
    console.log('Failed requests:', failedRequests.length);

    if (consoleErrors.length || pageErrors.length || failedRequests.length) {
      console.error({ consoleErrors, pageErrors, failedRequests });
      process.exit(1);
    }
    console.log('Playwright QA PASSED across all 5 screens and 3 viewports.');
  } finally {
    preview.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
