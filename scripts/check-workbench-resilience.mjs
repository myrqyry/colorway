// Exercise the base workbench and rebuilt Appearance picker in Chromium.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { cleanupBrowserProfile } from './browser-profile-cleanup.mjs';

const profile = mkdtempSync(join(tmpdir(), 'colorway-workbench-'));
const port = Number(process.env.COLORWAY_WORKBENCH_PORT || '5197');
const url = 'http://127.0.0.1:' + port;
const server = spawn('./node_modules/.bin/vite', ['--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const browser = spawn(process.env.CHROMIUM_PATH || '/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--no-first-run', '--remote-debugging-port=0', '--remote-allow-origins=*',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore' });
const browserLaunch = new Promise((_, reject) => browser.once('error', reject));
let ws;
try {
  const until = async (read, message) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      const value = await read();
      if (value) return value;
      await delay(50);
    }
    throw Error('Timed out: ' + message);
  };
  await until(async () => { try { return (await fetch(url)).ok; } catch { return false; } }, 'Vite');
  const debug = await Promise.race([browserLaunch, until(() => {
    try { return Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch { return 0; }
  }, 'Chromium')]);
  const [target] = await (await fetch('http://127.0.0.1:' + debug + '/json')).json();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  const requests = [];
  ws.addEventListener('message', ({data}) => {
    const packet = JSON.parse(data);
    if (packet.method === 'Network.requestWillBeSent') requests.push(packet.params.request.url);
    if (!pending.has(packet.id)) return;
    const {resolve, reject} = pending.get(packet.id);
    pending.delete(packet.id);
    packet.error ? reject(Error(JSON.stringify(packet.error))) : resolve(packet.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, {resolve,reject});
    ws.send(JSON.stringify({id,method,params}));
  });
  const evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (reply.exceptionDetails) throw Error(JSON.stringify(reply.exceptionDetails));
    return reply.result.value;
  };
  const failures = [];
  const check = async (label, fn) => {
    try { await fn(); console.log('PASS ' + label); }
    catch (error) { failures.push(label); console.error('FAIL ' + label + ': ' + error.message); }
  };
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await send('Page.enable');
  await send('Network.enable');
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    window.testState = {errors: [], cleared: [], shuffle: null, parsedNameAsMarkup: false};
    addEventListener('error', event => testState.errors.push(event.message));
    addEventListener('unhandledrejection', event => testState.errors.push(String(event.reason)));
    const origSet = window.setInterval;
    const origClear = window.clearInterval;
    window.setInterval = function (callback, ms, ...args) {
      const id = origSet.call(this, callback, ms, ...args);
      if (ms === 100 && new Error().stack.includes('/src/main.js')) testState.shuffle = id;
      return id;
    };
    window.clearInterval = function (id) {
      testState.cleared.push(id);
      return origClear.call(this, id);
    };
    const descriptor = Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
    Object.defineProperty(Element.prototype,'innerHTML', {...descriptor, set(value) {
      descriptor.set.call(this, value);
      if (this.matches('[data-colorway-theme-picker]') && this.querySelector('[data-colorway-theme-name] b')) {
        testState.parsedNameAsMarkup = true;
      }
    }});
  })()` });
  const load = async (refine) => {
    await send('Network.setBlockedURLs', { urls: refine ? [] : ['*/src/obs-preview-refine.js*'] });
    await send('Page.navigate', { url: url + '/?resilience=' + refine });
    await until(() => evaluate('!!document.querySelector("[data-settings-dialog]") && !document.querySelector("#colorway-intro") && !!document.querySelector("#workbench-file") && testState.shuffle !== null'), 'Colorway ready');
  };
  const name = 'Aster <b>Preview</b>';
  const source = readFileSync(new URL('../themes/Colorway-Monokai.ovt', import.meta.url), 'utf8')
    .replace("name: 'Monokai';", "name: '" + name + "';")
    .replace("id: 'com.myrqyry.Colorway.Monokai';", "id: 'com.myrqyry.Colorway.WorkbenchFixture';");
  const applyImport = async () => {
    await evaluate(`(() => {
      const input = document.querySelector('#workbench-file');
      const transfer = new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(source)}], 'fixture.ovt', { type: 'text/plain' }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await until(async () => {
      const status = await evaluate(`({ready: !document.querySelector('#workbench-apply').disabled, error: document.querySelector('#workbench-error')?.textContent})`);
      if (status.error) throw Error(status.error);
      return status.ready;
    }, 'import ready');
    await click('#workbench-apply');
  };
  await load(false);
  await check('base settings opens and closes without refinement', async () => {
    assert.equal(await evaluate('document.querySelector("[data-settings-dialog]").hidden'), true);
    await click('[data-open-settings]');
    assert.equal(await evaluate('document.querySelector("[data-settings-dialog]").hidden'), false);
    await click('[data-close-settings]');
    assert.equal(await evaluate('document.querySelector("[data-settings-dialog]").hidden'), true);
  });
  await check('custom Yami fallback downloads without requesting themes/null', async () => {
    await applyImport();
    await click('#workbench-download-yami');
    const result = await until(() => readdirSync(profile).find(f => f.endsWith('-yami.ovt')), 'Yami download');
    assert.match(readFileSync(join(profile, result),'utf8'), /extends: 'com\.obsproject\.Yami';/);
    assert.ok(!requests.some(r => r.endsWith('/themes/null')));
  });
  await check('unload clears the live slideshow timer', async () => {
    const result = await evaluate(`(() => {
      const {shuffle} = testState;
      const count = testState.cleared.length;
      const errors = testState.errors.length;
      dispatchEvent(new Event('beforeunload'));
      return { valid: shuffle !== null, cleared: testState.cleared.slice(count).includes(shuffle),
        errors: testState.errors.slice(errors) };
    })()`);
    assert.deepEqual(result, { valid: true, cleared: true, errors: [] });
  });
  await load(true);
  await check('rebuilt theme picker treats imported names as plain text', async () => {
    await until(() => evaluate('!!document.querySelector("[data-colorway-theme-name]")'), 'refined picker');
    await applyImport();
    await click('[data-settings-page="General"]');
    await click('[data-settings-page="Appearance"]');
    const result = await until(() => evaluate(`(() => {
      const label = document.querySelector('[data-colorway-theme-name]');
      if (!label) return null;
      return { text: label.textContent, parsed: testState.parsedNameAsMarkup };
    })()`), 'rebuilt picker');
    assert.deepEqual(result, { text: name, parsed: false });
  });
  assert.deepEqual(failures, []);
} finally {
  ws?.close();
  await cleanupBrowserProfile(browser, profile);
  server.kill('SIGTERM');
}
