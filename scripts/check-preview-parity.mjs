import { cleanupBrowserProfile } from './browser-profile-cleanup.mjs';
import { OBS_REFERENCE_FILES } from '../src/obs-reference-themes.js';
// Runtime gate: compare browser paint with OBS QSS-derived roles and asset URLs.
// Run via pnpm check:preview; requires local Chromium, no external network.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const chromium = process.env.CHROMIUM_PATH || '/usr/bin/chromium';
if (!existsSync(chromium)) throw new Error('Chromium unavailable; set CHROMIUM_PATH');
const profile = mkdtempSync('/tmp/colorway-parity-');
const port = Number(process.env.COLORWAY_PREVIEW_PORT || 5189);
// The served document must be Colorway's own build. A bare HTTP 200 is not enough:
// any unrelated dev server left on this port would satisfy a status-only probe and
// the run would then fail later with a misleading "catalog did not mount".
// `pnpm build` emits a hashed /assets/ bundle and rewrites the module entry, so the
// title plus an #app mount point is the stable marker across dev and preview.
const servedAsColorway = async (url) => {
  try {
    const body = await (await fetch(url)).text();
    return body.includes('Colorway OBS Theme Preview') && body.includes('id="app"');
  } catch {
    return false;
  }
};
if (await servedAsColorway(`http://127.0.0.1:${port}/`)) {
  throw Error(`Port ${port} already serves a Colorway build; refusing to reuse a foreign server. ` +
    'Stop it or set COLORWAY_PREVIEW_PORT to a free port.');
}
const server = spawn('./node_modules/.bin/vite', ['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const browser = spawn(chromium, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--no-first-run', '--remote-debugging-port=0', '--remote-allow-origins=*',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore' });

let ws;
const fail = (message, details) => { throw Error(message + ': ' + JSON.stringify(details)); };

function inspect() {
  const root = document.documentElement;
  const vars = getComputedStyle(root);
  const eye = document.querySelector('.obs-sim-row-actions [data-source-action="visible"] .obs-sim-svg-icon');
  const selected = document.querySelector('.obs-sim-list-row.selected');
  const pattern = getComputedStyle(document.querySelector('.obs-sim-dialog-content')).backgroundImage;
  const status = document.querySelector('.obs-sim-status-icon');
  const actualAsset = vars.getPropertyValue('--cw_icon_eye_base').trim();
  const renderedAsset = getComputedStyle(eye).backgroundImage;
  const probe = document.createElement('span');
  probe.style.color = 'var(--on_primary)';
  root.append(probe);
  const expectedInk = getComputedStyle(probe).color;
  probe.remove();
  const statusRoles = {stream:'--on_status_live',record:'--on_status_danger',network:'--on_status_success'};
  const readColor = token => {
    probe.style.color='var('+token+')';
    root.append(probe);
    const result=getComputedStyle(probe).color;
    probe.remove();
    return result;
  };
  const sourceSelected = document.querySelector('.obs-sim-list-row[data-source-row].selected');
  const sourceColors = {
    ink: getComputedStyle(sourceSelected).color,
    expectedInk: readColor('--on_source_row'),
    background: getComputedStyle(sourceSelected).backgroundColor,
    expectedBackground: readColor('--cw_source_selected'),
    db: getComputedStyle(document.querySelector('.obs-sim-vchannel-db')).color,
    expectedDb: readColor('--on_status_text'),
  };
  const statusColors = () => Object.entries(statusRoles).map(([role,token])=>{
    const item=document.querySelector('[data-'+role+'-indicator]');
    const icon=item.querySelector(item.dataset.state==='active'?'.obs-sim-status-icon-active':'.obs-sim-status-icon-inactive');
    const expected=readColor(item.dataset.state==='active'?token:'--on_status_muted');
    return {role, state:item.dataset.state, expected, text:getComputedStyle(item.lastElementChild).color, icon:getComputedStyle(icon).backgroundColor};
  });
  // Exercise the inactive and active DOM states, even if a previous theme
  // iteration left the simulated controls active.
  for(const button of document.querySelectorAll('.obs-sim-control[data-control]')){
    if(button.getAttribute('aria-pressed')==='true')button.click();
  }
  const inactiveStatus=statusColors();
  for (const button of document.querySelectorAll('.obs-sim-control[data-control]')) {
    if (button.getAttribute('aria-pressed') !== 'true') button.click();
  }
  const roles = { stream: '--cw_live_ink', record: '--cw_recording_ink', virtualcam: '--cw_live_ink', studio: '--primary' };
  const controls = [...document.querySelectorAll('.obs-sim-control[data-control]')].map((button) => {
    probe.style.color = 'var(' + roles[button.dataset.control] + ')';
    root.append(probe);
    const expectedBorder = getComputedStyle(probe).color;
    probe.remove();
    return { role: button.dataset.control, expectedBorder, border: getComputedStyle(button).borderTopColor };
  });
  return {
    file: document.querySelector('.theme-row.active')?.dataset.file,
    sourceColors, actualAsset, renderedAsset, expectedInk, selectedInk: getComputedStyle(selected).color,
    pattern, statusMask: getComputedStyle(status).maskImage, controls, inactiveStatus, activeStatus:statusColors(),
    statusActive: [
      document.querySelector('[data-stream-indicator]')?.dataset.state,
      document.querySelector('[data-record-indicator]')?.dataset.state,
      document.querySelector('[data-network-indicator]')?.dataset.state,
    ],
  };
}

try {
  for (let i = 0; i < 100; i++) {
    try {
      if (await servedAsColorway('http://127.0.0.1:' + port + '/')) break;
    } catch {}
    if (i === 99) throw Error(`Vite preview did not start serving Colorway on port ${port}`);
    await delay(100);
  }
  let chromePort;
  for (let i = 0; i < 100; i++) {
    try {
      chromePort = Number(readFileSync(profile + '/DevToolsActivePort', 'utf8').split('\n')[0]);
      if (chromePort) break;
    } catch {}
    if (i === 99) throw Error('Chromium DevTools did not start');
    await delay(100);
  }
  const pages = await (await fetch('http://127.0.0.1:' + chromePort + '/json')).json();
  const target = pages.find((x) => x.type === 'page');
  if (!target) throw Error('Chromium page unavailable');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const calls = new Map();
  ws.addEventListener('message', (event) => {
    const result = JSON.parse(event.data);
    if (!result.id || !calls.has(result.id)) return;
    const { resolve, reject } = calls.get(result.id);
    calls.delete(result.id);
    if (result.error) reject(Error(JSON.stringify(result.error)));
    else resolve(result.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    calls.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', {enabled: true});
  await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
  await send('Emulation.setDeviceMetricsOverride', {width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/' });
  for (let i = 0; i < 120; i++) {
    if (await evaluate('document.querySelectorAll(".theme-row").length') >= 176) break;
    if (i === 119) throw Error('Theme catalog did not mount');
    await delay(100);
  }
  // Pause the shuffle so it cannot change variants during the fidelity comparison.
  if (await evaluate('document.querySelector("#slideshow-pause")?.getAttribute("aria-pressed")') === 'false') {
    await evaluate('document.querySelector("#slideshow-pause").click()');
  }

  const expectedPokemon = await evaluate('Array.from(document.querySelectorAll(".theme-row")).map(row => row.dataset.file).filter(file => file.startsWith("Colorway-Pokemon-")).sort()');
  await evaluate('document.querySelector("#theme-category-filter").value = "pokemon"');
  await evaluate('document.querySelector("#theme-category-filter").dispatchEvent(new Event("change",{bubbles:true}))');
  const visible = await evaluate('Array.from(document.querySelectorAll(".theme-row")).filter(row => !row.hidden && getComputedStyle(row).display !== "none").map(row => ({file:row.dataset.file,active:row.classList.contains("active")}))');
  // The catalog intentionally preserves the currently applied row outside a filter.
  const pokemon = visible.filter(row => row.file.startsWith('Colorway-Pokemon-'));
  if (!expectedPokemon.length || JSON.stringify(pokemon.map(row => row.file).sort()) !== JSON.stringify(expectedPokemon) ||
      visible.some(row => !row.file.startsWith('Colorway-Pokemon-') && !row.active))
    fail('Pokémon collection browser filter mismatch', visible);
  console.log('Pokémon category PASS', pokemon.length, 'palettes');
  for (const file of ['Colorway-CatppuccinLatte-Blue.ovt', 'Colorway-Monokai.ovt', 'Colorway-Pokemon-Espeon.ovt', 'Colorway-Pokemon-Suicune.ovt']) {
    await evaluate('document.querySelector("#theme-category-filter").value = "all"');
    await evaluate('document.querySelector("#theme-category-filter").dispatchEvent(new Event("change",{bubbles:true}))');
    await evaluate('document.querySelector("#theme-search").value = ""');
    await evaluate('document.querySelector("#theme-search").dispatchEvent(new Event("input",{bubbles:true}))');
    await evaluate('document.querySelector(' + JSON.stringify('.theme-row[data-file="' + file + '"]') + ')?.click()');
    for (let i = 0; i < 60; i++) {
      if (await evaluate('document.querySelector(".theme-row.active")?.dataset.file') === file) break;
      if (i === 59) throw Error('Theme selection did not settle: ' + file);
      await delay(100);
    }
    if (process.argv.includes('--replica-reference')) {
      // The state gate exercises active controls after each capture. Start
      // each screenshot with the same idle controls as the OBS reference.
      await evaluate('document.querySelectorAll(".obs-sim-control[data-control][aria-pressed=true]").forEach(button => button.click())');
      // Actual production replica: use its own layout and the normal visible UI.
      const geometry=await evaluate(`(async()=>{
        await document.fonts.ready;
        const root=document.querySelector('.obs-sim-window');
        root.scrollIntoView({block:'start',behavior:'instant'});
        const origin=root.getBoundingClientRect();
        const rect=selector=>{
          const r=root.querySelector(selector).getBoundingClientRect();
          return {x:r.x-origin.x,y:r.y-origin.y,width:r.width,height:r.height};
        };
        const boxes=Object.fromEntries(Object.entries({
          sceneBody:'.scenes .obs-sim-dock-body',sourceBody:'.sources .obs-sim-dock-body',
          sceneTitle:'.scenes .obs-sim-dock-title',sceneFooter:'.scenes .obs-sim-dock-footer',
          mixerBody:'.mixer .obs-sim-dock-body',controlsBody:'.controls .obs-sim-dock-body',
          controlsFirst:'.controls [data-control="stream"]',controlsLast:'.controls [data-open-settings]',
          left:'.obs-sim-left-column',right:'.obs-sim-main-column',
          mixer:'.obs-sim-mixer-slot',transitions:'.obs-sim-transition-slot',controls:'.obs-sim-controls-slot',
          sceneRow:'.scenes .obs-sim-list-row.selected',sourceRow:'.sources .obs-sim-list-row.selected',
          indicator:'.sources .obs-sim-icon-button',title:'.obs-sim-titlebar'
        }).map(([key,selector])=>[key,rect(selector)]));
        return {clip:{x:origin.x+scrollX,y:origin.y+scrollY,width:origin.width,height:origin.height,scale:1},boxes};
      })()`);
      const shot=await send('Page.captureScreenshot',{format:'png',clip:geometry.clip,captureBeyondViewport:true});
      const path=profile+'/'+file+'.png';
      writeFileSync(path,Buffer.from(shot.data,'base64'));
      if(process.env.COLORWAY_REPLICA_REPORT){
        writeFileSync(process.env.COLORWAY_REPLICA_REPORT+'/'+file+'.png',Buffer.from(shot.data,'base64'));
        writeFileSync(process.env.COLORWAY_REPLICA_REPORT+'/'+file+'.json',JSON.stringify(geometry,null,2));
      }
      const compare=spawnSync('/usr/bin/python3',['scripts/compare-replica-regions.py','public/obs-renders/'+file+'.webp',path,JSON.stringify(geometry)],{encoding:'utf8'});
      console.log(compare.stdout);
      if(compare.status!==0)fail('Replica differs from measured native regions',compare.stderr);
      const mixer=await evaluate(`(()=>{
        const ch=document.querySelector('.obs-sim-vchannel');
        const stage=ch.querySelector('.obs-sim-vchannel-stage').getBoundingClientRect();
        const fader=ch.querySelector('.obs-sim-vfader').getBoundingClientRect();
        const meter=ch.querySelector('.obs-sim-vmeter').getBoundingClientRect();
        const action=ch.querySelector('.obs-sim-vchannel-actions').getBoundingClientRect();
        const mute=ch.querySelector('[data-mute]'), monitor=ch.querySelector('[data-monitor]');
        const vars=getComputedStyle(document.documentElement);
        const check=(button,token)=>{
          button.click();
          const img=getComputedStyle(button.querySelector('.obs-sim-svg-icon')).backgroundImage;
          const expected=vars.getPropertyValue(token).trim().match(/url\(["']?([^"')]+)["']?\)/)?.[1];
          const good=button.getAttribute('aria-pressed')==='true'&&expected&&img.includes(expected);
          button.click();
          return good&&button.getAttribute('aria-pressed')==='false';
        };
        return {stageBottom:stage.bottom,faderBottom:fader.bottom,meterBottom:meter.bottom,actionTop:action.top,
          mute:check(mute,'--cw_mixer_muted'),monitor:check(monitor,'--cw_mixer_monitor')};
      })()`);
      if(Math.max(mixer.faderBottom,mixer.meterBottom,mixer.stageBottom)>mixer.actionTop+1 || !mixer.mute || !mixer.monitor)
        fail('Mixer controls overlap or use incorrect authored state icons',mixer);
      console.log('Mixer bounds and authored mute/monitor icons PASS',file);

    }
    const data = await evaluate('(' + inspect.toString() + ')()');
    if (process.argv.includes('--qt-reference')) {
      const result = spawnSync(process.env.COLORWAY_QT_PYTHON || '/usr/bin/python3',
        ['scripts/qt-preview-reference.py'], {
          input: JSON.stringify({ base: readFileSync('themes/Colorway.obt', 'utf8'),
            variant: readFileSync('themes/' + file, 'utf8'), root: process.cwd() }),
          encoding: 'utf8', timeout: 15000,
        });
      if (result.status !== 0) fail('Qt reference unavailable', result.stderr);
      if (!await evaluate('document.documentElement.hasAttribute("data-colorway-catalog")')) fail('Catalog projection not active', file);
      const reference = JSON.parse(result.stdout);
      for (const [family, selector] of [
        ['combo', '[data-obs-pattern-select]'],
        ['lineEdit', '.demo-input:not(:disabled)'],
      ]) {
        const native = reference[family];
        await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 0, y: 0});
        const web = await evaluate(`(async () => {
          const combo = document.querySelector(${JSON.stringify(selector)});
          if (!combo || !combo.getBoundingClientRect().height) throw Error('Mapped control not visible');
          const hex = value => '#' + value.match(/\\d+/g).slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('');
          const sample = () => { const css = getComputedStyle(combo); return {
            background: hex(css.backgroundColor), border: hex(css.borderLeftColor),
            height: combo.getBoundingClientRect().height, borderWidth: css.borderLeftWidth,
            focused: combo.matches(':focus'), hovered: combo.matches(':hover')
          }; };
          const settle = () => new Promise(resolve => setTimeout(resolve, 250));
          combo.blur();
          await settle();
          const normal = sample();
          combo.focus({preventScroll: true});
          if (document.activeElement !== combo) throw Error('Mapped control cannot receive focus');
          await settle();
          const focus = sample();
          combo.blur();
          combo.scrollIntoView({block: 'center', inline: 'center', behavior: 'instant'});
          const rect = combo.getBoundingClientRect();
          const point = {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
          if (document.elementFromPoint(point.x, point.y) !== combo) throw Error('Mapped control is obscured: ' + JSON.stringify({point, hit: document.elementFromPoint(point.x, point.y)?.outerHTML.slice(0, 300)}));
          return {normal, focus, point};
        })()`);
        await send('Input.dispatchMouseEvent', {type: 'mouseMoved', ...web.point});
        await delay(250);
        web.hover = await evaluate(`(() => {
          const combo = document.querySelector(${JSON.stringify(selector)});
          const css = getComputedStyle(combo);
          const hex = value => '#' + value.match(/\\d+/g).slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('');
          return {background: hex(css.backgroundColor), border: hex(css.borderLeftColor),
            height: combo.getBoundingClientRect().height, borderWidth: css.borderLeftWidth,
            focused: combo.matches(':focus'), hovered: combo.matches(':hover')};
        })()`);
        if (!web.hover.hovered || web.hover.focused || !web.focus.focused || web.focus.hovered || web.normal.focused || web.normal.hovered)
          fail('Browser combo state did not settle', web);
        await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 0, y: 0});
        delete web.point;
        console.log('Qt comparison', file, family, JSON.stringify({native, web}));
        for (const state of ['normal', 'focus', 'hover']) {
          for (const field of ['background', 'border']) {
            if (web[state][field] !== native[state][field])
              fail('Qt ' + family + ' ' + state + ' ' + field + ' mismatch', {file, native: native[state], web: web[state]});
          }
          if (web[state].borderWidth !== '2px') fail('Browser combo frame differs from native QSS', web[state]);
          if (web[state].height < native[state].minimumHeight)
            fail('Browser control below Qt minimum', {file, native: native[state], web: web[state]});
        }
      }
      // Validate the actual visible showcase, rather than detached test elements.
      const projected = await evaluate(`(() => {
        const probe = document.createElement('span');
        document.body.append(probe);
        const color = token => { probe.style.color = 'var(' + token + ')'; return getComputedStyle(probe).color; };
        const checks = [
          ['.demo-check input:checked:not(:disabled)', 'backgroundColor', '--bg_base'],
          ['.demo-check input:checked:not(:disabled)', 'borderTopColor', '--primary'],
          ['.demo-radio input:checked:not(:disabled)', 'backgroundColor', '--primary'],
          ['.demo-radio input:checked:not(:disabled)', 'borderTopColor', '--bg_base'],
          ['.demo-check input:disabled', 'backgroundColor', '--button_bg_disabled'],
          ['.demo-list-item.selected', 'backgroundColor', '--primary'],
          ['.demo-tab.active', 'backgroundColor', '--surface1'],
          ['.demo-progress-fill', 'backgroundColor', '--primary'],
          ['.demo-button:not(.primary):not(.recording):not(:disabled)', 'color', '--on_button'],
        ].map(([selector, property, token]) => {
          const el = document.querySelector(selector);
          return {selector, property, visible: !!el?.getClientRects().length,
            actual: el ? getComputedStyle(el)[property] : null, expected: color(token)};
        });
        const check = document.querySelector('.demo-check input:checked:not(:disabled)');
        const icon = getComputedStyle(check).backgroundImage;
        probe.remove();
        return {checks, icon};
      })()`);
      if (projected.checks.some(x => !x.visible || x.actual !== x.expected))
        fail('Visible QSS projection mismatch', projected.checks.filter(x => !x.visible || x.actual !== x.expected));
      if (!projected.icon.includes('/mingcute/') || !projected.icon.includes('check'))
        fail('Native checkbox SVG missing from the browser', projected.icon);
      console.log('CSS fallback projection PASS', file, projected.checks.length, 'checks');
    }
    if (!data.actualAsset.includes('/icons/colorway/mingcute/') || !data.renderedAsset.includes('/icons/colorway/mingcute/'))
      fail('Icon is not the authored OBS SVG', data);
    const polarity = data.actualAsset.match(/\/(normal|selected)\/eye\.svg/)?.[0];
    if (!polarity || !data.renderedAsset.includes(polarity)) fail('Icon polarity differs from OBS theme', data);
    if (!data.pattern.includes('/patterns/') || !data.statusMask.includes('/mingcute/status/'))
      fail('Pattern or semantic status asset is missing', data);
    if (data.selectedInk !== data.expectedInk) fail('QSS selected ink mismatch', data);
    const sc=data.sourceColors;
    if(sc.ink!==sc.expectedInk||sc.background!==sc.expectedBackground||sc.db!==sc.expectedDb)fail('Source selection/gain role mismatch',sc);
    if (data.controls.some((control) => control.border !== control.expectedBorder))
      fail('OBS active-control color mismatch', data);
    for (const sample of [...data.inactiveStatus,...data.activeStatus]) {
      if(sample.text!==sample.expected||sample.icon!==sample.expected)fail('Status text/icon role mismatch',sample);
    }
    if (data.statusActive.some((value) => value !== 'active')) fail('Status states did not react', data);
    console.log('PASS', file, polarity, 'icon, ink, QSS active roles, pattern, statuses');
  }
  // Exercise a real hover, not two tokens resolved by the same palette.
  // Keep the same inactive control through all three cases to isolate the paint rule.
  for (let i = 0; i < 60; i++) {
    if (!await evaluate('document.querySelector("#colorway-intro")')) break;
    if (i === 59) throw Error('Colorway intro did not release the preview');
    await delay(100);
  }
  await evaluate('document.querySelector(\'.theme-row[data-file="Colorway-RosePine-Iris.ovt"]\').click()');
  for (let i = 0; i < 60; i++) {
    if (await evaluate('document.querySelector(".theme-row.active")?.dataset.file') === 'Colorway-RosePine-Iris.ovt') break;
    if (i === 59) throw Error('Iris theme selection did not settle');
    await delay(100);
  }
  const stream = '.obs-sim-control[data-control="stream"]';
  const targetStream = 'document.querySelector(' + JSON.stringify(stream) + ')';
  const hoverPoint = await evaluate(`(() => {
    const button = ${targetStream};
    if (button.getAttribute('aria-pressed') === 'true') button.click();
    button.blur();
    button.scrollIntoView({block:'center', behavior:'instant'});
    const r = button.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    if (!button.contains(hit)) throw Error('Stream control is obscured: ' + JSON.stringify({x, y, hit: hit?.outerHTML.slice(0, 250)}));
    return {x, y};
  })()`);
  const streamPaint = () => evaluate(`(() => {
    const button = ${targetStream};
    const style = getComputedStyle(button);
    return {face: style.backgroundColor, text: style.color, hovered: button.matches(':hover'),
      active: button.getAttribute('aria-pressed') === 'true'};
  })()`);
  const moveMouse = (point) => send('Input.dispatchMouseEvent', {type: 'mouseMoved', ...point});
  const readStreamHover = async () => {
    await moveMouse({x: 0, y: 0});
    await delay(250);
    const idle = await streamPaint();
    await moveMouse(hoverPoint);
    await delay(250);
    const over = await streamPaint();
    if (idle.hovered || !over.hovered || idle.active || over.active)
      fail('Stream control hover did not reach the intended state', {idle, over});
    return {idle, over};
  };
  const luma = (rgb) => {
    const channels = rgb.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
    if (!channels) fail('Expected an opaque stream color', rgb);
    return channels.map(value => {
      const x = value / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
  };
  const checkStreamPaint = ({idle, over}) => {
    if (idle.face === over.face) fail('Stream hover face is visually unchanged', {idle, over});
    const fg = luma(over.text);
    const bg = luma(over.face);
    if ((Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05) < 4.5)
      fail('Stream hover text is below 4.5:1 contrast', over);
  };
  const setStreamHover = (color) => evaluate(`(() => {
    const button = ${targetStream};
    if (${JSON.stringify(color)} === null) button.style.removeProperty('--button_bg_hover');
    else button.style.setProperty('--button_bg_hover', ${JSON.stringify(color)});
  })()`);
  const normalPaint = await readStreamHover();
  checkStreamPaint(normalPaint);
  try {
    await setStreamHover(normalPaint.idle.face);
    const brokenPaint = await readStreamHover();
    let failedForNoOp = false;
    try { checkStreamPaint(brokenPaint); }
    catch (error) {
      if (!error.message.startsWith('Stream hover face is visually unchanged:')) throw error;
      failedForNoOp = true;
    }
    if (!failedForNoOp) fail('Hover audit did not catch the no-op test control', brokenPaint);

    await setStreamHover('#37334f');
    const alternatePaint = await readStreamHover();
    if (alternatePaint.over.face !== 'rgb(55, 51, 79)')
      fail('Alternate hover color did not reach the real control', alternatePaint);
    checkStreamPaint(alternatePaint);
  } finally {
    await setStreamHover(null);
    await moveMouse({x: 0, y: 0});
  }
  console.log('Stream hover rejects a no-op face and accepts a readable alternate PASS');

  const layout=await evaluate(`(()=>{
    const live=document.querySelector('[data-obs-window]'),gallery=document.querySelector('[data-obs-capture]');
    return {liveTop:live.getBoundingClientRect().top+scrollY,galleryTop:gallery.getBoundingClientRect().top+scrollY,
      open:gallery.open,loaded:!!gallery.querySelector('img[src]'),
      requests:performance.getEntriesByType('resource').filter(r=>r.name.includes('/obs-renders/')).length,
      options:[...gallery.querySelector('select').options].map(o=>o.value)};
  })()`);
  if(layout.liveTop>=layout.galleryTop||layout.open||layout.loaded||layout.requests||
     JSON.stringify(layout.options)!==JSON.stringify(OBS_REFERENCE_FILES))
    fail('Live preview must precede the collapsed, lazy native reference gallery',layout);
  console.log('Interactive-first layout and zero eager native image requests PASS');

  // Appearance is a native-style settings controller; navigating to a
  // different settings page and back must not reset its applied values.
  const appearance=await evaluate(`(async()=>{
    const root=document.querySelector('.obs-real-preview'),win=root.querySelector('[data-obs-window]');
    const range=root.querySelector('.obs-sim-font-slider');
    range.value='13';range.dispatchEvent(new Event('input',{bubbles:true}));
    root.querySelector('button[data-density="comfortable"]').click();
    root.querySelector('[data-settings-page="General"]').click();
    root.querySelector('[data-settings-page="Appearance"]').click();
    await new Promise(r=>setTimeout(r,350));
    const result={font:root.querySelector('.obs-sim-number').value,slider:root.querySelector('.obs-sim-font-slider').value,
      scale:win.style.getPropertyValue('--obs-sim-font-scale'),density:win.dataset.density,
      selected:root.querySelector('.obs-sim-density .selected')?.dataset.density};
    return result;
  })()`);
  if(appearance.font!=='13'||appearance.slider!=='13'||appearance.scale!=='1.3'||
     appearance.density!=='comfortable'||appearance.selected!=='comfortable')
    fail('Appearance controls lost applied state after navigation',appearance);
  console.log('Appearance settings roundtrip PASS');

  // The real browser finish selector must project the same full tab caps,
  // not just swap the background while retaining the old 2px underline.
  const initialTheme=await evaluate('document.querySelector(".theme-row.active")?.dataset.file');
  for(const file of ['Colorway-Hydrangea11.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+')?.click()');
    for(let i=0;i<60;i++){
      if(await evaluate('document.querySelector(".theme-row.active")?.dataset.file')===file)break;
      if(i===59)fail('Tab palette did not settle',file);
      await delay(100);
    }
    for(const finish of ['neumorphic','perceptual']){
      const result=await evaluate(`(async()=>{
        const selector=document.querySelector('[data-material-preview]');
        selector.value=${JSON.stringify(finish)};
        selector.dispatchEvent(new Event('change',{bubbles:true}));
        await new Promise(r=>setTimeout(r,220));
        const tabs=[...document.querySelectorAll('.demo-tab')];
        const readColor=key=>{
          const probe=document.createElement('span');probe.style.color='var('+key+')';document.body.append(probe);
          const color=getComputedStyle(probe).color;probe.remove();return color;
        };
        const info=tab=>{
          const paint=getComputedStyle(tab);const active=tab.getAttribute('aria-selected')==='true';
          return {active,ink:paint.color,expectedInk:readColor(active?'--cw_soft_activeInk':'--cw_soft_ink'),
            top:paint.borderTopColor,bottom:paint.borderBottomColor,
            expectedTop:readColor(active?'--cw_soft_activeDark':'--cw_soft_raisedRimLight'),
            expectedBottom:readColor(active?'--cw_soft_activeLight':'--cw_soft_raisedRimDark'),
            widths:[paint.borderTopWidth,paint.borderRightWidth,paint.borderBottomWidth,paint.borderLeftWidth],
            gradient:paint.backgroundImage,shadow:paint.boxShadow,
            height:tab.getBoundingClientRect().height};
        };
        const initial=tabs.map(info);
        tabs.find(t=>t.getAttribute('aria-selected')==='false')?.click();
        await new Promise(r=>setTimeout(r,220));
        const switched=tabs.map(info);
        return {finish:document.documentElement.dataset.colorwayMaterial,initial,switched};
      })()`);
      const valid=t=>t.ink===t.expectedInk&&t.top===t.expectedTop&&t.bottom===t.expectedBottom&&
        t.widths.every(w=>w==='1px')&&t.gradient.startsWith('linear-gradient')&&t.shadow==='none';
      if(result.finish!==finish||result.initial.length!==4||result.switched.length!==4||
         result.initial.filter(t=>t.active).length!==1||result.switched.filter(t=>t.active).length!==1||
         result.initial.findIndex(t=>t.active)===result.switched.findIndex(t=>t.active)||
         ![...result.initial,...result.switched].every(valid)||
         result.initial.some((t,i)=>t.height!==result.switched[i].height))
        fail('Neumorphic tab cap parity', {file,finish,result});
      console.log('Full raised/inset tab caps PASS',file,finish);
    }
  }
  await evaluate(`(()=>{
    const selector=document.querySelector('[data-material-preview]');
    selector.value='standard';selector.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector(${JSON.stringify('.theme-row[data-file="'+initialTheme+'"]')})?.click();
  })()`);
  await delay(300);


  if(process.argv.includes('--obs-screenshots')){
    const active=await evaluate('document.querySelector(".theme-row.active")?.dataset.file');
    const point=await evaluate(`(()=>{
      const summary=document.querySelector('[data-obs-capture] summary');
      summary.scrollIntoView({block:'center',behavior:'instant'});
      const r=summary.getBoundingClientRect();return {x:r.x+Math.min(60,r.width/2),y:r.y+r.height/2};
    })()`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
    const manifest=JSON.parse(readFileSync('public/obs-renders/index.json','utf8'));
    for(const file of OBS_REFERENCE_FILES){
      await evaluate(`(()=>{
        const p=document.querySelector('[data-obs-capture] select');p.value=${JSON.stringify(file)};
        p.dispatchEvent(new Event('change',{bubbles:true}));
      })()`);
      for(let i=0;i<100;i++){
        if(await evaluate('document.querySelector("[data-obs-capture-image]").dataset.file')===file)break;
        if(i===99)fail('Native reference did not decode',file);
        await delay(100);
      }
      const url='/obs-renders/'+encodeURIComponent(file)+'.webp';
      const info=await evaluate(`(async()=>{
        const panel=document.querySelector('[data-obs-capture]'),im=panel.querySelector('img');
        const bytes=await fetch(${JSON.stringify(url)}).then(r=>r.arrayBuffer());
        const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
        return {open:panel.open,visible:!im.hidden&&im.getBoundingClientRect().width>0,width:im.naturalWidth,height:im.naturalHeight,
          href:panel.querySelector('[data-obs-capture-full]').getAttribute('href'),hash,
          active:document.querySelector('.theme-row.active')?.dataset.file};
      })()`);
      if(!info.open||!info.visible||info.width!==1280||info.height!==960||info.href!==url||
        info.hash!==manifest.themes.find(t=>t.file===file)?.sha256||info.active!==active)
        fail('Native reference incorrect or changed the live theme',{file,info});
      console.log('Independent native reference PASS',file);
    }
    await evaluate('document.querySelector("[data-obs-capture]").open=false');
    await delay(100);
    if(await evaluate('!!document.querySelector("[data-obs-capture-image][src]")'))
      fail('Collapsed gallery retained an active image');
  }
  const discardedPopup = await evaluate(`(() => ({
    lab: !!document.querySelector('[data-state-lab]'),
    launcher: !!document.querySelector('[data-open-state-lab], [data-permanent-open-state-lab]')
  }))()`)
  if (discardedPopup.lab || discardedPopup.launcher) fail('Removed state lab is still mounted', discardedPopup);

  console.log('Chromium preview parity PASS');
} finally {
  ws?.close();
  server.kill('SIGTERM');
  await cleanupBrowserProfile(browser, profile);
}
