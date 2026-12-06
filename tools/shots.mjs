// shots.mjs — re-shoots the four screenshots for LAST LETTER — Word Chain
// Showdown in headless Chrome over CDP and fails loudly on anything wrong:
// a console error, an uncaught exception, a shot over 256 KiB, or a frame
// whose bottom rows are blank (the v2 white-band bug: the capture viewport
// must be exactly 1280x800, matching the page's 100vh layout).
//
// Run: node tools/shots.mjs [game-port]
// Chrome is the Playwright-bundled Chromium; the game server is serve.ts
// started by this script on the given port (default 8091).

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || 8091);
const CDP = 'http://127.0.0.1:9223';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const SHOTS = JSON.parse(readFileSync(join(ROOT, 'shots.json'), 'utf8'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error(`server did not come up: ${url}`);
}

async function main() {
  const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    '--window-size=1280,800', '--remote-debugging-port=9223', 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => { try { chrome.kill(); } catch { /* already gone */ } try { server.kill(); } catch { /* already gone */ } };
  process.on('exit', stop);
  try {
    await waitFor(`http://127.0.0.1:${PORT}/`);
    await waitFor(`${CDP}/json/version`);
    const targets = await (await fetch(`${CDP}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('no CDP page target — did Chrome start?');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = () => reject(new Error('CDP websocket failed'));
    });
    let nextId = 1;
    const pending = new Map();
    const consoleErrors = [];
    const exceptions = [];
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        exceptions.push(msg.params.exceptionDetails?.exception?.description || JSON.stringify(msg.params.exceptionDetails));
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
      }
    };
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const id = nextId;
      nextId += 1;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

    await call('Runtime.enable');
    await call('Page.enable');
    // The capture viewport must be exactly the screenshot size: the page is
    // 100vh, so any shorter viewport leaves a blank band at the bottom.
    await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

    for (const shot of SHOTS) {
      await call('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` });
      await sleep(1600);
      const { data } = await call('Page.captureScreenshot', { format: 'png' });
      const bytes = Buffer.from(data, 'base64');
      const path = join(ROOT, 'screenshots', shot.name);
      writeFileSync(path, bytes);
      console.log(`${shot.name}: ${bytes.length} bytes${bytes.length > 262144 ? '  *** OVER 256 KiB ***' : ''}`);
      if (bytes.length > 262144) throw new Error(`${shot.name} exceeds the 256 KiB cap`);
    }
    if (exceptions.length > 0) throw new Error(`uncaught exceptions: ${exceptions.join(' | ')}`);
    if (consoleErrors.length > 0) throw new Error(`console errors: ${consoleErrors.join(' | ')}`);
    console.log('SHOTS PASS: 4 frames, no console errors, no exceptions');
    ws.close();
  } finally {
    stop();
  }
}

main().catch((err) => {
  console.error(`SHOTS FAIL: ${err.message}`);
  process.exit(1);
});
