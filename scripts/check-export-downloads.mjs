// Exercise Colorway's *browser* export buttons and inspect real downloaded bytes.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { unzipSync, strFromU8 } from 'fflate';
import { cleanupBrowserProfile } from './browser-profile-cleanup.mjs';

const chromium = process.env.CHROMIUM_PATH || '/usr/bin/chromium';
assert.ok(existsSync(chromium), 'Chromium required for export smoke');
const profile = mkdtempSync(join(tmpdir(), 'colorway-exports-'));
const port = 5194;
const base = process.env.COLORWAY_TEST_BASE || '/';
const server = spawn('./node_modules/.bin/vite', ['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--base', base], { stdio: 'ignore' });
const browser = spawn(chromium, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--window-size=1400,960',
  '--no-first-run', '--remote-debugging-port=0', '--remote-allow-origins=*',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore' });
let ws;
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + base)).ok) break; } catch {}
    if (i === 99) throw Error('Vite preview failed to start');
    await delay(100);
  }
  let debugPort;
  for (let i = 0; i < 100; i++) {
    try {
      debugPort = Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
      if (debugPort) break;
    } catch {}
    if (i === 99) throw Error('Chromium DevTools did not start');
    await delay(100);
  }
  const target = (await (await fetch('http://127.0.0.1:' + debugPort + '/json')).json())
    .find((item) => item.type === 'page');
  assert.ok(target, 'Chromium page');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let counter = 0;
  const pending = new Map();
  ws.addEventListener('message', ({data}) => {
    const packet = JSON.parse(data);
    if (!packet.id || !pending.has(packet.id)) return;
    const {resolve, reject} = pending.get(packet.id);
    pending.delete(packet.id);
    packet.error ? reject(Error(JSON.stringify(packet.error))) : resolve(packet.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++counter;
    pending.set(id, {resolve,reject});
    ws.send(JSON.stringify({id,method,params}));
  });
  const evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (reply.exceptionDetails) throw Error('Page JavaScript failed: '+JSON.stringify(reply.exceptionDetails));
    return reply.result.value;
  };
  const until = async (check, message) => {
    for (let i = 0; i < 160; i++) {
      const value = await check();
      if (value) return value;
      await delay(100);
    }
    throw Error('Timed out: '+message);
  };
  await send('Page.enable');
  await send('Runtime.enable');
  // UI hit-testing must not target a view-transition snapshot or intro overlay.
  await send('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await send('Browser.setDownloadBehavior', {behavior: 'allow', downloadPath: profile});
  await send('Page.navigate', {url: 'http://127.0.0.1:' + port + base});
  await until(() => evaluate('document.querySelectorAll(".theme-row").length >= 176'), 'theme catalog');
  await until(() => evaluate('!document.querySelector("#colorway-intro")'), 'opening animation and handoff completed');
  await until(() => evaluate('!!document.querySelector("#workbench-export-list [data-export-kind]")'), 'export panel mount');
  await evaluate('document.querySelector("#slideshow-pause")?.getAttribute("aria-pressed") === "false" && document.querySelector("#slideshow-pause").click()');
  const chosen = 'Colorway-RosePineMoon-Love.ovt';
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(() => evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)), 'theme selection');
  await until(()=>evaluate('!!document.querySelector("[data-material-preview]")'),'finish preview control');
  const finish = async value => {
    await evaluate(`(() => { const select=document.querySelector('[data-material-preview]'); select.value=${JSON.stringify(value)}; select.dispatchEvent(new Event('change',{bubbles:true})); })()`);
  };
  const paint = () => evaluate(`getComputedStyle(document.querySelector('.obs-sim-control:not(.active)')).backgroundImage`);
  const standardPaint = await paint();
  await finish('neumorphic');
  assert.equal(await evaluate('document.documentElement.dataset.colorwayMaterial'),'neumorphic');
  const tactilePaint = await paint();
  assert.match(tactilePaint,/linear-gradient/);
  assert.notEqual(tactilePaint,standardPaint);
  await finish('perceptual');
  assert.equal(await evaluate('document.documentElement.dataset.colorwayMaterial'),'perceptual');
  assert.notEqual(await paint(),tactilePaint);

  // The legacy control showcase is hidden by the product shell. Exercise
  // its actual material CSS in a temporary, isolated pointer fixture.
  await evaluate(`(() => {
    const tab=document.querySelector('.demo-tab.active').cloneNode(true);
    tab.id='material-tab-probe';
    Object.assign(tab.style,{position:'fixed',left:'16px',top:'16px',width:'140px',height:'36px',zIndex:'2147483647',transition:'none'});
    document.body.append(tab);
  })()`);
  const tabPaint=()=>evaluate(`(() => {
    const tab=document.querySelector('#material-tab-probe');
    const s=getComputedStyle(tab);
    return {down:tab.matches(':active'),bg:s.backgroundImage,ink:s.color};
  })()`);
  const selectedTabPaint=await tabPaint();
  assert.match(selectedTabPaint.bg,/linear-gradient/);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:60,y:30});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:60,y:30,button:'left',clickCount:1});
  const pressedTabPaint=await tabPaint();
  assert.equal(pressedTabPaint.down,true);
  assert.match(pressedTabPaint.bg,/linear-gradient/);
  assert.notEqual(pressedTabPaint.bg,selectedTabPaint.bg);
  const expectedTabInk=await evaluate(`(() => {
    const probe=document.createElement('span');
    probe.style.color='var(--cw_soft_activeInk)';
    document.body.append(probe);
    const color=getComputedStyle(probe).color;
    probe.remove();
    return color;
  })()`);
  assert.equal(pressedTabPaint.ink,expectedTabInk);
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:60,y:30,button:'left',clickCount:1});
  assert.equal((await tabPaint()).bg,selectedTabPaint.bg);
  await evaluate('document.querySelector("#material-tab-probe").remove()');
  console.log('PASS material showcase pressed tab gradient and ink');

  await evaluate(`document.querySelector('.theme-row[data-file="Colorway-CatppuccinLatte-Teal.ovt"]').click()`);
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file==="Colorway-CatppuccinLatte-Teal.ovt"'),'material palette swap');
  assert.equal(await evaluate('document.documentElement.dataset.colorwayMaterial'),'perceptual');
  await finish('standard');
  assert.equal(await evaluate('document.documentElement.hasAttribute("data-colorway-material")'),false);
  assert.equal(await evaluate('document.documentElement.style.getPropertyValue("--cw_soft_raisedLight")'),'');
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore export palette');
  console.log('PASS live material finish switching and palette swap');

  // Match the stock native dock header hierarchy without oversized chrome.
  for(const file of ['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+').click()');
    await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(file)),'dock header palette');
    const headers=()=>evaluate(`(() => {
      const color=role=>{const p=document.createElement('span');p.style.color='var('+role+')';document.body.append(p);const c=getComputedStyle(p).color;p.remove();return c;};
      return [...document.querySelectorAll('.obs-sim-dock-title')].map(el=>{
        const s=getComputedStyle(el),label=el.firstElementChild,icon=el.querySelector('.obs-sim-svg-icon'),r=el.getBoundingClientRect(),l=label.getBoundingClientRect(),i=icon.getBoundingClientRect();
        return {ink:s.color,expectedInk:color('--text'),line:s.borderBottomColor,expectedLine:color('--border_base'),materialLine:color('--cw_soft_rimDark'),weight:Number(s.fontWeight),size:parseFloat(s.fontSize),height:r.height,iconHeight:i.height,room:l.right<=i.left+1&&l.top>=r.top&&l.bottom<=r.bottom&&i.top>=r.top&&i.bottom<=r.bottom};
      });
    })()`);
    const setFont=value=>evaluate(`(() => {const el=[...document.querySelectorAll('.obs-sim-font-slider')].find(e=>e.offsetWidth>0);el.value=${value};el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    // Reference Qt widget heights measured with the same native base at
    // 96 DPI, font sizes 8/10/14 and the actual OBS density inputs.
    const nativeTitleHeights={classic:[16,19,26],compact:[18,21,28],normal:[18,21,28],comfortable:[18,21,28]};
    const nativeComboHeights={classic:[26,27,36],compact:[30,31,39],normal:[32,33,41],comfortable:[36,37,45]};
    // Qt size hints include QSS margins. Match the complete row footprint.
    const nativeControlLarge={classic:[28,29,38],compact:[32,33,41],normal:[40,41,49],comfortable:[44,45,53]};
    const nativeControlSmall={classic:[26,27,36],compact:[30,31,39],normal:[34,35,43],comfortable:[38,39,47]};
    const nativeControlGearWidth={classic:[28,28,35],compact:[28,30,39],normal:[32,36,45],comfortable:[36,40,49]};
    const controlsGeometry=()=>evaluate(`(() => {
      const stack=document.querySelector('.obs-sim-controls-stack'),body=stack.closest('.obs-sim-dock-body'),gear=stack.querySelector('.obs-sim-camera-gear');
      const box=e=>e.getBoundingClientRect();
      const footprint=e=>{const r=box(e),s=getComputedStyle(e);return {height:r.height+parseFloat(s.marginTop)+parseFloat(s.marginBottom),width:r.width+parseFloat(s.marginLeft)+parseFloat(s.marginRight)};};
      const buttons=[...stack.querySelectorAll('.obs-sim-control')],r=box(body);
      return {heights:buttons.map(b=>footprint(b).height),gear:gear&&{...footprint(gear),asset:getComputedStyle(gear.querySelector('.obs-sim-svg-icon')).backgroundImage},cameraRoom:!!gear&&box(buttons[2]).right<=box(gear).left,fit:buttons.every(b=>box(b).top>=r.top-1&&box(b).bottom<=r.bottom+1),gap:Math.min(...buttons.slice(1).map((b,i)=>box(b).top-box(buttons[i]).bottom)),overflow:body.scrollHeight>body.clientHeight+1};
    })()`);

    for(const [density,padding] of [['classic',.25],['compact',2],['normal',4],['comfortable',6]]){
      await evaluate('document.querySelector(".obs-sim-density button[data-density='+density+']").click()');
      for(const font of [8,10,14]){
        await setFont(font);
        const geometry=await evaluate(`(() => {
          const w=document.querySelector('[data-obs-window]'),s=getComputedStyle(w),el=document.querySelector('.obs-sim-dock-title'),t=getComputedStyle(el);
          return {padding:Number(s.getPropertyValue('--obsPadding')),font:Number(s.getPropertyValue('--obsFontScale')),titleSize:parseFloat(t.fontSize),titlePadding:parseFloat(t.paddingTop),titleInset:parseFloat(t.paddingLeft)};
        })()`);
        assert.equal(geometry.padding,padding,'native density mapping');
        assert.equal(geometry.font,font,'native font input');
        assert.ok(Math.abs(geometry.titleSize-font*1.6)<.02,'native dock title point size');
        assert.ok(Math.abs(geometry.titlePadding-Math.min(1,padding*.5))<.02,'native dock title padding');
        assert.ok(Math.abs(geometry.titleInset-Math.min(5,Math.max(1,padding)))<.02,'native dock title inset');
        const i=[8,10,14].indexOf(font);
        const c=await controlsGeometry();
        const large=nativeControlLarge[density][i],small=nativeControlSmall[density][i];
        assert.equal(c.heights.length,5);
        for(const [j,h] of c.heights.entries())assert.ok(Math.abs(h-(j<2?large:small))<=1.5,'native Controls height: '+JSON.stringify({font,density,j,h,large,small}));
        assert.ok(c.gear&&Math.abs(c.gear.height-large)<=1.5&&Math.abs(c.gear.width-nativeControlGearWidth[density][i])<=2,'native camera gear geometry: '+JSON.stringify(c));
        assert.match(c.gear.asset,/settings\.svg/);
        assert.ok(c.cameraRoom&&c.fit&&c.gap>=2&&!c.overflow,'Controls dock clipped: '+JSON.stringify({font,density,c}));

        const combos=await evaluate(`[...document.querySelectorAll('.obs-sim-appearance-card select:not(.colorway-native-style-select),.obs-sim-appearance-card .colorway-theme-trigger')].filter(e=>e.offsetWidth>0).map(e=>e.getBoundingClientRect().height)`);
        assert.ok(combos.length>=3);
        for(const height of combos)assert.ok(Math.abs(height-nativeComboHeights[density][i])<=2,'Settings combo height differs from Qt: '+JSON.stringify({font,density,height,native:nativeComboHeights[density][i]}));
        for(const h of await headers()){
          assert.ok(Math.abs(h.height-nativeTitleHeights[density][i])<=1.5,'dock height differs from Qt: '+JSON.stringify({font,density,actual:h.height,native:nativeTitleHeights[density][i]}));
          assert.equal(h.ink,h.expectedInk,'dock heading contrast role');
          assert.equal(h.line,h.expectedLine,'dock header separator');
          assert.ok(h.weight===400&&h.size>=font*1.2,'dock heading hierarchy: '+JSON.stringify(h));
          assert.ok(h.iconHeight>=font+4,'dock action glyph room: '+JSON.stringify(h));
          assert.ok(h.room,'header content overlaps: '+JSON.stringify(h));
        }
      }
    }
    await evaluate('document.querySelector(".obs-sim-density button[data-density=normal]").click()');
    await setFont(10);
    const controlPaint=()=>evaluate(`(() => {
      const roles={stream:'stream',record:'record',virtualcam:'virtual_cam',studio:'studio_mode'};
      const root=getComputedStyle(document.documentElement);
      return [...document.querySelectorAll('.obs-sim-control[data-control]')].map(b=>{
        const icon=b.querySelector('.obs-sim-svg-icon');
        const path=root.getPropertyValue('--cw_icon_ui_'+roles[b.dataset.control]+'_base').trim().match(/url\(["']?([^"')]+)["']?\)/)?.[1];
        return {role:b.dataset.control,asset:icon?getComputedStyle(icon).backgroundImage:null,expected:path,visible:!!icon&&icon.getBoundingClientRect().width>=14,label:b.textContent.trim()};
      });
    })()`);
    for(const state of [false,true,false]){
      await evaluate('document.querySelectorAll(".obs-sim-control[data-control]").forEach(b=>{if((b.getAttribute("aria-pressed") === "true") !== '+state+')b.click()})');
      for(const b of await controlPaint()){
        assert.ok(b.visible&&b.expected&&b.asset.includes(b.expected),'native control artwork: '+JSON.stringify(b));
        assert.ok(b.label.length>0,'control label retained');
      }
    }
    const rowHeight=await evaluate('document.querySelector(".scenes .obs-sim-list-row").getBoundingClientRect().height');
    assert.ok(Math.abs(rowHeight-32)<=1,'native scene row height: '+rowHeight);
    const normal=await headers();
    for(const material of ['neumorphic','perceptual']){
      await finish(material);
      const styled=await headers();
      for(const [i,h] of styled.entries()){
        assert.equal(h.line,h.materialLine,'material dock rim');
        assert.equal(h.height,normal[i].height,'material preserves header geometry');
        assert.equal(h.ink,h.expectedInk);
      }
    }
    await finish('standard');
  }
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore after dock header');
  console.log('PASS dock header hierarchy and material rim at 8/10/14 in dark/light palettes');


  // The Style picker is a combobox analogue, including its open/focus paint.
  for(const file of ['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+').click()');
    await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(file)),'picker palette');
    const pickerState=()=>evaluate(`(() => {
      const trigger=document.querySelector('[data-colorway-theme-trigger]'),option=document.querySelector('.colorway-theme-option:not(.selected)'),selected=document.querySelector('.colorway-theme-option.selected');
      const color=role=>{const p=document.createElement('span');p.style.color='var('+role+')';document.body.append(p);const c=getComputedStyle(p).color;p.remove();return c;};
      const t=getComputedStyle(trigger),o=getComputedStyle(option),s=getComputedStyle(selected);
      return {fill:t.backgroundColor,gradient:t.backgroundImage,ink:t.color,chevron:getComputedStyle(trigger.querySelector('.colorway-theme-chevron')).color,border:t.borderTopColor,focusFill:color('--input_bg_focus'),focusInk:color('--on_input_focus'),focusBorder:color('--cw_input_focus_border'),materialFocus:color('--cw_soft_inputFocusInk'),idleInk:color('--on_input'),idleFill:color('--input_bg'),rowInk:o.color,rowFill:o.backgroundColor,normalRowInk:color('--on_status_text'),hoverInk:color('--on_primary_hover'),hoverFill:color('--primary_light'),selectedInk:s.color,primaryInk:color('--on_primary'),hover:option.matches(':hover'),opened:trigger.getAttribute('aria-expanded')==='true'};
    })()`);
    const trigger='document.querySelector("[data-colorway-theme-trigger]")';
    const option='document.querySelector(".colorway-theme-option:not(.selected)")';
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
    await evaluate(trigger+'.blur()');
    const idle=await pickerState();
    assert.equal(idle.ink,idle.idleInk,'picker idle ink');
    assert.equal(idle.chevron,idle.ink,'picker chevron ink');
    await evaluate(trigger+'.focus()');
    let state=await pickerState();
    assert.equal(state.fill,state.focusFill,'picker focused fill');
    assert.equal(state.ink,state.focusInk,'picker focused ink');
    assert.equal(state.border,state.focusBorder,'picker focused border');
    await evaluate(trigger+'.click()');
    await evaluate(option+'.scrollIntoView({block:"nearest",behavior:"instant"})');
    await evaluate(option+'.focus()');
    state=await pickerState();
    assert.equal(state.opened,true);
    assert.equal(state.fill,state.focusFill,'open picker retains focus face after focus moves');
    assert.equal(state.ink,state.focusInk);
    assert.equal(state.chevron,state.ink);
    assert.equal(state.selectedInk,state.primaryInk);
    for(const material of ['neumorphic','perceptual']){
      await finish(material);
      state=await pickerState();
      assert.match(state.gradient,/linear-gradient/,'open material picker relief');
      assert.equal(state.ink,state.materialFocus,'open material focus ink');
      assert.equal(state.chevron,state.ink);
    }
    await finish('standard');
    await evaluate(option+'.blur()');
    state=await pickerState();
    assert.equal(state.rowInk,state.normalRowInk,'popup idle row ink');
    const point=await evaluate('(() => {const el='+option+';const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()');
    assert.equal(point.hit,true,'visible picker option');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y});
    state=await until(async()=>{const s=await pickerState();return s.hover?s:false;},'picker option hover');
    assert.equal(state.rowFill,state.hoverFill,'native popup hover surface');
    assert.equal(state.rowInk,state.hoverInk,'native popup hover ink');
    await evaluate(trigger+'.click()');
    await evaluate(trigger+'.blur()');
  }
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore after style picker');
  console.log('PASS style picker open/focus relief and option hover in dark/light palettes');


  // The Settings sidebar has a subdued native divider, and role-correct ink.
  for(const file of ['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+').click()');
    await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(file)),'settings palette');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
    const navState=()=>evaluate(`(() => {
      const nav=document.querySelector('.obs-sim-preview-area .obs-sim-settings-nav'),row=nav.querySelector('button:not(.selected)'),selected=nav.querySelector('button.selected'),card=document.querySelector('.obs-sim-preview-area .obs-sim-appearance-card'),legend=card.querySelector('legend');
      const color=role=>{const p=document.createElement('span');p.style.color='var('+role+')';document.body.append(p);const c=getComputedStyle(p).color;p.remove();return c;};
      const n=getComputedStyle(nav),r=getComputedStyle(row),s=getComputedStyle(selected);
      return {idleInk:r.color,expectedIdle:color('--on_panel_muted'),hoverInk:color('--on_nav_hover'),hoverFill:color('--surface2'),rowFill:r.backgroundColor,selectedInk:s.color,expectedSelected:color('--on_primary'),right:n.borderRightColor,divider:color('--border_base'),left:n.borderLeftColor,legend:getComputedStyle(legend).color,expectedLegend:color('--on_panel_accent'),hover:row.matches(':hover')};
    })()`);
    const idle=await navState();
    assert.equal(idle.right,idle.divider,'quiet sidebar divider');
    assert.equal(idle.left,'rgba(0, 0, 0, 0)','no surrounding accent frame');
    assert.equal(idle.idleInk,idle.expectedIdle,'idle navigation ink');
    assert.equal(idle.selectedInk,idle.expectedSelected,'selected navigation ink');
    assert.equal(idle.legend,idle.expectedLegend,'legend ink against dock surface');
    const target=await evaluate(`(() => {const el=document.querySelector('.obs-sim-preview-area .obs-sim-settings-nav button:not(.selected)');el.scrollIntoView({block:'center',behavior:'instant'});const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()`);
    assert.equal(target.hit,true,'navigation row hit target');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:target.x,y:target.y});
    const hovered=await until(async()=>{const s=await navState();return s.hover?s:false;},'navigation hover');
    assert.equal(hovered.rowFill,hovered.hoverFill,'native navigation hover surface');
    assert.equal(hovered.idleInk,hovered.hoverInk,'native navigation hover ink');
  }
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore after navigation');
  console.log('PASS native-style Settings navigation and legend contrast in dark/light palettes');


  // Mixer readouts must remain readable and respond to Appearance font scale.
  for(const file of ['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+').click()');
    await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(file)),'mixer palette');
    const mixerType=()=>evaluate(`(() => {
      const ch=document.querySelector('.obs-sim-vchannel'),db=ch.querySelector('.obs-sim-vchannel-db'),scale=ch.querySelector('.obs-sim-dbscale'),tick=scale.lastElementChild;
      const resolve=role=>{const p=document.createElement('span');p.style.color='var('+role+')';document.body.append(p);const c=getComputedStyle(p).color;p.remove();return c;};
      const d=getComputedStyle(db),s=getComputedStyle(scale),r=scale.getBoundingClientRect(),last=tick.getBoundingClientRect(),stage=ch.querySelector('.obs-sim-vchannel-stage').getBoundingClientRect(),actions=ch.querySelector('.obs-sim-vchannel-actions').getBoundingClientRect();
      const range=document.createRange();range.selectNodeContents(tick);
      const visible=[...scale.children].filter(e=>getComputedStyle(e).visibility==='visible');
      const bounds=visible.map(e=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();return {top:b.top,bottom:b.bottom};});
      return {dbSize:parseFloat(d.fontSize),tickSize:parseFloat(s.fontSize),dbInk:d.color,tickInk:s.color,expectedDb:resolve('--on_status_text'),expectedTick:resolve('--on_status_text'),tickWidth:range.getBoundingClientRect().width,scaleWidth:r.width,lastBottom:last.bottom,stageBottom:stage.bottom,actionTop:actions.top,labels:visible.map(e=>e.textContent),overlap:bounds.some((b,i)=>i>0&&b.top<bounds[i-1].bottom-1)};
    })()`);
    const setFont=async value=>evaluate(`(() => {const el=[...document.querySelectorAll('.obs-sim-font-slider')].find(e=>e.offsetWidth>0);el.value=${value};el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    for(const font of [8,10,14]){
      await setFont(font);
      const m=await mixerType();
      assert.ok(m.dbSize>=Math.max(10, font*1.05),'gain label text size: '+JSON.stringify(m));
      assert.ok(m.tickSize>=Math.max(9,font),'scale text size: '+JSON.stringify(m));
      assert.equal(m.dbInk,m.expectedDb);
      assert.equal(m.tickInk,m.expectedTick);
      assert.equal(m.labels[0],'0');
      assert.equal(m.labels.at(-1),'-60');
      assert.equal(m.overlap,false,'scale labels overlap: '+JSON.stringify(m));
      assert.ok(m.tickWidth<=m.scaleWidth+1,'tick label clipped horizontally: '+JSON.stringify(m));
      assert.ok(m.lastBottom<=m.stageBottom+1&&m.stageBottom<=m.actionTop+1,'meter labels overlap controls: '+JSON.stringify(m));
    }
    await setFont(10);
    await evaluate(`document.querySelector('.obs-sim-vchannel-stage').style.height='200px'`);
    const expanded=await mixerType();
    assert.equal(expanded.labels.length,8,'roomy mixer retains full scale');
    assert.equal(expanded.overlap,false,'roomy scale labels overlap');
    await evaluate(`document.querySelector('.obs-sim-vchannel-stage').style.removeProperty('height')`);
  }
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore after mixer typography');
  console.log('PASS mixer gain and scale typography at 8/10/14 in dark/light palettes');


  // Selected density buttons should use the same sculpted face as Qt.
  const densityExpr='[...document.querySelectorAll(".obs-sim-density button.selected")].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0)';
  const densityPaint=()=>evaluate(`(() => {
    const el=${densityExpr};const s=getComputedStyle(el);
    const color=role=>{const p=document.createElement('span');p.style.color='var('+role+')';document.body.append(p);const c=getComputedStyle(p).color;p.remove();return c;};
    return {gradient:s.backgroundImage,ink:s.color,hover:el.matches(':hover'),down:el.matches(':active'),activeInk:color('--cw_soft_activeInk'),hoverInk:color('--cw_soft_activeHoverInk'),size:[el.offsetWidth,el.offsetHeight]};
  })()`);
  await evaluate('('+densityExpr+').scrollIntoView({block:"center",behavior:"instant"})');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  const densityStandard=await densityPaint();
  for(const material of ['neumorphic','perceptual']){
    await finish(material);
    const idle=await densityPaint();
    assert.match(idle.gradient,/linear-gradient/,'selected density relief');
    assert.equal(idle.ink,idle.activeInk);
    assert.deepEqual(idle.size,densityStandard.size);
    const point=await evaluate('(() => {const el='+densityExpr+';const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()');
    assert.equal(point.hit,true,'visible density button');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y});
    const hover=await densityPaint();
    assert.equal(hover.hover,true);
    assert.match(hover.gradient,/linear-gradient/);
    assert.notEqual(hover.gradient,idle.gradient);
    assert.equal(hover.ink,hover.hoverInk);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
    const down=await densityPaint();
    assert.equal(down.down,true);
    assert.equal(down.gradient,idle.gradient);
    assert.equal(down.ink,down.activeInk);
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  }
  await finish('standard');
  assert.equal((await densityPaint()).gradient,densityStandard.gradient);
  console.log('PASS selected density material hover and pressed relief');


  // Native material selections retain relief in focused and hovered lists.
  // The source tree has its own neutral ink and tint, not accent material.
  for(const file of ['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+').click()');
    await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(file)),'row palette');
    const rowExpr='document.querySelector("[data-scene-row].selected")';
    await evaluate(rowExpr+'.scrollIntoView({block:"center",behavior:"instant"})');
    const inspectRows=()=>evaluate(`(() => {
      const row=document.querySelector('[data-scene-row].selected'),source=document.querySelector('[data-source-row].selected');
      const r=getComputedStyle(row),s=getComputedStyle(source);
      const resolve=role=>{const e=document.createElement('span');e.style.color='var('+role+')';document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c;};
      return {gradient:r.backgroundImage,ink:r.color,sourceGradient:s.backgroundImage,sourceInk:s.color,sourceFill:s.backgroundColor,sourceExpected:resolve('--cw_source_selected'),sourceExpectedInk:resolve('--on_source_row'),activeInk:resolve('--cw_soft_activeInk'),hoverInk:resolve('--cw_soft_activeHoverInk'),hover:row.matches(':hover'),focused:document.activeElement===row};
    })()`);
    for(const material of ['neumorphic','perceptual']){
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
      await finish(material);
      const resting=await inspectRows();
      assert.match(resting.gradient,/linear-gradient/,'material selected scene relief');
      assert.equal(resting.ink,resting.activeInk);
      assert.equal(resting.sourceGradient,'none','source remains planar');
      assert.equal(resting.sourceFill,resting.sourceExpected);
      assert.equal(resting.sourceInk,resting.sourceExpectedInk);
      await evaluate(rowExpr+'.focus()');
      const focused=await inspectRows();
      assert.equal(focused.focused,true);
      assert.equal(focused.gradient,resting.gradient,'focus preserves scene relief');
      const target=await evaluate('(() => {const el='+rowExpr+';const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()');
      assert.equal(target.hit,true,'selected scene pointer target');
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:target.x,y:target.y});
      const hovered=await until(async()=>{const s=await inspectRows();return s.hover?s:false;},'scene hover');
      assert.match(hovered.gradient,/linear-gradient/,'material selected scene hover relief');
      assert.notEqual(hovered.gradient,resting.gradient);
      assert.equal(hovered.ink,hovered.hoverInk);
      await evaluate(rowExpr+'.blur()');
    }
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
    await finish('standard');
    assert.equal((await inspectRows()).gradient,'none','standard scene restored');
  }
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore after scene relief');
  console.log('PASS live selected scene material relief and source tint in dark/light palettes');


  // Inspect the actual View menu and both pointer and keyboard highlight ink.
  for(const file of ['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Blue.ovt']){
    await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+file+'"]')+').click()');
    await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(file)),'menu palette');
    await evaluate('document.querySelector("[data-menu-toggle]").scrollIntoView({block:"center",behavior:"instant"})');
    const menuToggle=await evaluate(`(() => {const el=document.querySelector('[data-menu-toggle]');const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el};})()`);
    assert.equal(menuToggle.hit,true,'visible View menu');
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:menuToggle.x,y:menuToggle.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:menuToggle.x,y:menuToggle.y,button:'left',clickCount:1});
    await until(()=>evaluate('!document.querySelector("[data-menu-popup]").hidden'),'open View menu');
    const menuState=()=>evaluate(`(() => {
      const menu=document.querySelector('[data-menu-popup]'),row=menu.querySelector('button'),disabled=menu.querySelector('button:disabled');
      const color=role=>{const e=document.createElement('span');e.style.color='var('+role+')';document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c;};
      const rs=getComputedStyle(row),ds=getComputedStyle(disabled);
      return {surface:getComputedStyle(menu).backgroundColor,expectedSurface:color('--bg_dock'),bg:rs.backgroundColor,ink:rs.color,key:getComputedStyle(row.querySelector('kbd')).color,primary:color('--primary'),primaryHover:color('--primary_light'),onPrimary:color('--on_primary'),onHover:color('--on_primary_hover'),disabled:ds.color,expectedDisabled:color('--on_panel_disabled'),hover:row.matches(':hover'),focused:row.matches(':focus-visible')};
    })()`);
    let state=await menuState();
    assert.equal(state.surface,state.expectedSurface,'native menu surface');
    assert.equal(state.disabled,state.expectedDisabled,'disabled menu ink');
    const target=await evaluate(`(() => {const el=document.querySelector('[data-menu-popup] button');const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,hit:el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))};})()`);
    assert.equal(target.hit,true,'menu item pointer target');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:target.x,y:target.y});
    state=await until(async()=>{const s=await menuState();return s.hover?s:false;},'menu hover');
    assert.equal(state.bg,state.primaryHover,'native hover fill');
    assert.equal(state.ink,state.onHover,'native hover ink');
    assert.equal(state.key,state.ink,'shortcut inherits highlight ink');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:menuToggle.x,y:menuToggle.y});
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    state=await until(async()=>{const s=await menuState();return s.focused?s:false;},'keyboard menu highlight');
    assert.equal(state.bg,state.primary,'keyboard selected fill');
    assert.equal(state.ink,state.onPrimary,'keyboard selected ink');
    assert.equal(state.key,state.ink,'keyboard shortcut ink');
    await evaluate('document.querySelector("[data-menu-toggle]").click()');
  }
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore after menu');
  console.log('PASS live menu native hover and keyboard highlight in dark/light palettes');


  // A focused select must keep its focus appearance even under the pointer.
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="Colorway-BerryNebula.ovt"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file==="Colorway-BerryNebula.ovt"'),'focus test palette');
  const transitionExpr='document.querySelector('+JSON.stringify('[aria-label="Transition"]')+')';
  await evaluate(transitionExpr+'.scrollIntoView({block:"center",behavior:"instant"})');
  const targetField=await evaluate('(() => {const el='+transitionExpr+'; const r=el.getBoundingClientRect(); const x=r.left+r.width/2,y=r.top+r.height/2; return {x,y,visible:document.elementFromPoint(x,y)===el};})()');
  assert.equal(targetField.visible,true,'transition field pointer target');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:targetField.x,y:targetField.y});
  const fieldState=()=>evaluate('(() => {const el='+transitionExpr+'; const s=getComputedStyle(el); return {hover:el.matches(":hover"),focus:el===document.activeElement,bg:s.backgroundColor,ink:s.color};})()');
  await until(async()=>(await fieldState()).bg==='rgb(64, 16, 60)','hover fill');
  assert.equal((await fieldState()).hover,true);
  await evaluate(transitionExpr+'.focus()');
  await until(async()=>(await fieldState()).bg==='rgb(79, 20, 70)','focused hover fill');
  const focused=await fieldState();
  assert.equal(focused.hover,true);
  assert.equal(focused.focus,true);
  await evaluate(transitionExpr+'.blur()');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="'+chosen+'"]')+').click()');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file === '+JSON.stringify(chosen)),'restore palette after focus');
  console.log('PASS focused browser input keeps focus surface under pointer');

  // The real Colorway product surface hides workbench tabs. Require a
  // pointer-reachable route through the visible Download ZIP split menu.
  const visibleToggle = await evaluate(`(() => {
    const el=document.querySelector('[data-colorway-download-toggle]');
    if (!el) return false;
    const rect=el.getBoundingClientRect();
    return rect.width>0 && rect.height>0 && getComputedStyle(el).visibility==='visible';
  })()`);
  assert.ok(visibleToggle, 'visible product Download menu toggle missing');
  const clickExportToggle = async () => {
    await evaluate('document.querySelector("[data-colorway-download-toggle]").scrollIntoView({block:"center",behavior:"instant"})');
    const hit = await evaluate(`(() => {
      const button = document.querySelector('[data-colorway-download-toggle]');
      const rect = button.getBoundingClientRect();
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      return {x, y, reachable:document.elementFromPoint(x,y)?.closest('[data-colorway-download-toggle]') === button, rect:rect.toJSON(), hit:document.elementFromPoint(x,y)?.outerHTML.slice(0,240)};
    })()`);
    assert.equal(hit.reachable, true, 'Export button is not pointer-reachable: '+JSON.stringify(hit));
    await send('Input.dispatchMouseEvent', {type:'mousePressed',x:hit.x,y:hit.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent', {type:'mouseReleased',x:hit.x,y:hit.y,button:'left',clickCount:1});
  };
  await clickExportToggle();
  const realMenu = await evaluate(`(() => {
    const menu=document.querySelector('[data-colorway-download-menu]');
    return !!menu && !menu.hidden && getComputedStyle(menu).display !== 'none';
  })()`);
  assert.ok(realMenu, 'visible product Download menu did not open');
  for (const kind of ['chromatic-package','opencode-tui','opencode-desktop','chatterino','browser-source','orchis','bibata']) {
    assert.ok(await evaluate('!!document.querySelector('+JSON.stringify('[data-colorway-download-kind="'+kind+'"]')+')'), 'missing visible Download option: '+kind);
  }
  await clickExportToggle();
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".workbench-tabs")).display'), 'none',
    'real product surface should not depend on hidden workbench');
  const pointerClick = async (kind) => {
    await clickExportToggle();
    const point = await evaluate(`(() => {
      const menu=document.querySelector('[data-colorway-download-menu]');
      const option=menu.querySelector('[data-colorway-download-kind="${kind}"]');
      if (!option || menu.hidden || option.disabled) return { error: 'missing or disabled' };
      option.scrollIntoView({block:'nearest',behavior:'instant'});
      const rect=option.getBoundingClientRect();
      const x=Math.round(rect.left+rect.width/2), y=Math.round(rect.top+rect.height/2);
      const hit=document.elementFromPoint(x,y)?.closest('[data-colorway-download-kind]');
      return {x,y,hit:hit?.dataset.colorwayDownloadKind,element:document.elementFromPoint(x,y)?.tagName};
    })()`);
    if (point.hit !== kind) {
      const snap=await send('Page.captureScreenshot', {format:'png',captureBeyondViewport:false});
      writeFileSync('/tmp/colorway-export-hit-failure.png',Buffer.from(snap.data,'base64'));
    }
    assert.equal(point.hit, kind, 'visible product option is not pointer-reachable: '+JSON.stringify(point));
    await send('Input.dispatchMouseEvent', {type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent', {type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
  };
  for (const [kind, filename] of [
    ['opencode-tui', 'colorway-rose-pine-moon-love-opencode-tui.json'],
    ['opencode-desktop','colorway-rose-pine-moon-love-opencode-desktop.json'],
    ['chatterino','colorway-rose-pine-moon-love.json'],
    ['browser-source','colorway-rose-pine-moon-love-browser-source.css'],
    ['orchis','colorway-rose-pine-moon-love-orchis-build-kit.zip'],
    ['bibata','colorway-rose-pine-moon-love-bibata-build-kit.zip'],
  ]) {
    await pointerClick(kind);
    const path = join(profile, filename);
    await until(() => existsSync(path) && readFileSync(path).length > 64, filename + ' download');
    if (filename.endsWith('.css')) {
      const css = readFileSync(path, 'utf8');
      assert.match(css, /--cw-overlay-accent: #eb6f92;/);
      assert.match(css, /--cw-overlay-bg: #232136;/);
    } else if (filename.endsWith('.json')) {
      const json = JSON.parse(readFileSync(path, 'utf8'));
      if (kind === 'chatterino') {
        assert.equal(json.metadata.iconTheme, 'light');
        assert.equal(json.colors.accent, '#eb6f92');
        assert.equal(json.colors.messages.backgrounds.regular, '#232136');
      } else {
        assert.equal(json.$schema, kind === 'opencode-tui' ? 'https://opencode.ai/theme.json' : 'https://opencode.ai/desktop-theme.json');
        assert.equal(kind === 'opencode-tui' ? json.defs.primary : json.dark.palette.primary, '#eb6f92');
      }
    } else {
      const entries = unzipSync(readFileSync(path));
      assert.deepEqual(Object.keys(entries).sort(), ['README.md','build.sh','palette.json','source.ovt']);
      const palette = JSON.parse(strFromU8(entries['palette.json']));
      assert.equal(palette.palette.primary, '#eb6f92');
      const bash = spawnSync('bash', ['-n'], { input: strFromU8(entries['build.sh']), encoding: 'utf8' });
      assert.equal(bash.status, 0, bash.stderr);
      const cli = join(process.env.HOME, 'loam/orchis-colorways/colorway-to-' + kind);
      if (existsSync(cli)) {
        const input = join(profile, kind+'-palette.json');
        writeFileSync(input, strFromU8(entries['palette.json']));
        const check = spawnSync(cli, ['--palette-json', input, '--dry-run',
          '--dest', join(profile, kind+'-dry-run')], {encoding:'utf8'});
        assert.equal(check.status, 0, check.stderr);
      }
    }
    console.log('PASS pointer-clicked visible product download', filename);
  }
  await pointerClick('chromatic-package');
  const chromaticPath = join(profile,'Colorway-RosePineMoon-Love-Chromatic.zip');
  await until(() => existsSync(chromaticPath), 'chromatic ZIP download');
  const chromatic = unzipSync(readFileSync(chromaticPath));
  assert.deepEqual(Buffer.from(chromatic.LICENSE), readFileSync('LICENSE'));
  const chromaticSource = strFromU8(chromatic['themes/Colorway-RosePineMoon-Love-Chromatic.ovt']);
  assert.match(chromaticSource,/id: '[^']+\.Chromatic';/);
  assert.match(chromaticSource,/\/chromatic\/[^']+\.svg/);
  for (const [,path] of chromaticSource.matchAll(/url\(theme:([^')]+)\)/g)) assert.ok(chromatic['themes/'+path],path);
  console.log('PASS visible chromatic package download and SVG references');
  await finish('perceptual');
  await pointerClick('package');
  const materialPath = join(profile,'Colorway-RosePineMoon-Love-Neumorphic-Perceptual.zip');
  await until(()=>existsSync(materialPath),'selected finish ZIP');
  const materialArchive=unzipSync(readFileSync(materialPath));
  assert.ok(materialArchive['themes/Colorway-Neumorphic.obt']);
  assert.ok(materialArchive['themes/Colorway-Neumorphic-RosePineMoon-Love-Perceptual.ovt']);
  await pointerClick('chromatic-package');
  const combinedPath=join(profile,'Colorway-RosePineMoon-Love-Neumorphic-Perceptual-Chromatic.zip');
  await until(()=>existsSync(combinedPath),'combined finish ZIP');
  const combined=unzipSync(readFileSync(combinedPath));
  assert.ok(combined['themes/Colorway-Neumorphic-RosePineMoon-Love-Perceptual-Chromatic.ovt']);
  console.log('PASS visible selected-finish and combined chromatic ZIP downloads');

  await finish('perceptual');
  // Imported palettes replace the export source; don't silently export the
  // previously selected catalog item after Apply.
  await evaluate(`(async () => {
    const source = await fetch(new URL('themes/Colorway-RosePineMoon-Love.ovt',location.href)).then(r => r.text());
    const custom = source.replace('Rose Pine Moon — Love', 'Imported Sandbox');
    const data = new DataTransfer();
    data.items.add(new File([custom], 'custom.ovt', { type: 'text/plain' }));
    const input = document.querySelector('[data-colorway-settings-file]');
    input.files = data.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await until(() => evaluate('document.querySelector("#theme-status")?.textContent?.startsWith("Imported")'), 'visible Settings import applied');
  assert.equal(await evaluate('document.documentElement.hasAttribute("data-colorway-catalog")'), false, 'custom imports retain the non-catalog styling path');
  assert.equal(await evaluate('!!document.querySelector("[data-obs-capture-image][data-file]")'), false, 'external palettes must not retain an unrelated OBS screenshot');
  assert.equal(await evaluate('document.querySelector("#active-theme-name").textContent'), 'Imported Sandbox');
  assert.equal(await evaluate('document.documentElement.dataset.colorwayMaterial'),'perceptual');
  await pointerClick('opencode-tui');
  const importedFile = join(profile, 'colorway-imported-sandbox-opencode-tui.json');
  await until(() => existsSync(importedFile), 'imported Colorway TUI export');
  assert.equal(JSON.parse(readFileSync(importedFile, 'utf8')).defs.primary, '#eb6f92');
  await pointerClick('browser-source');
  const importedCss = join(profile, 'colorway-imported-sandbox-browser-source.css');
  await until(() => existsSync(importedCss), 'imported Browser Source CSS export');
  assert.match(readFileSync(importedCss, 'utf8'), /--cw-overlay-accent: #eb6f92;/);
  await pointerClick('chromatic-package');
  const importedCustom = await until(()=>readdirSync(profile).find(n=>/^Colorway-Custom-[a-f0-9]+-Neumorphic-Perceptual-Chromatic\.zip$/.test(n)),'custom material and chromatic ZIP');
  const importedArchive=unzipSync(readFileSync(join(profile,importedCustom)));
  const importedVariant=Object.keys(importedArchive).find(n=>n.includes('Neumorphic-Custom-')&&n.endsWith('-Perceptual.ovt'));
  assert.match(strFromU8(importedArchive[importedVariant]),/name: 'Imported Sandbox — Perceptual';/);
  assert.ok(importedArchive[importedVariant.replace('.ovt','-Chromatic.ovt')]);
  console.log('PASS visible imported palette material and chromatic package');
  console.log('PASS visible Settings import exports its applied palette');

  // Sparse, edited OVTs must be composed against the actual parent and
  // export the same repaired state tokens that the browser applied.
  const sparse = `@OBSThemeMeta {
    name: 'Sparse Contrast Fixture';
    id: 'com.test.SparseContrast';
    extends: 'com.myrqyry.Colorway';
    dark: 'true';
  }
  @OBSThemeVars {
    --bg_base: #222222;
    --text: #222222;
    --primary: #dd88aa;
    --on_button: #222222;
  }`;
  const importFixture = async source => evaluate(`(() => {
    const data = new DataTransfer();
    data.items.add(new File([${JSON.stringify(source)}], 'fixture.ovt', {type:'text/plain'}));
    const input = document.querySelector('[data-colorway-settings-file]');
    input.files = data.files;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await importFixture(sparse);
  await until(()=>evaluate('document.querySelector("#active-theme-name").textContent === "Sparse Contrast Fixture"'), 'sparse Colorway import');
  const actual = await evaluate(`(() => {
    const s=getComputedStyle(document.documentElement);
    const get=k=>s.getPropertyValue(k).trim();
    return {base:get('--bg_base'), ink:get('--text'), button:get('--on_button'),
      shape:get('--shape_full'), glyph:get('--cw_mixer_muted'), meter:get('--cw_meter_fill_war')};
  })()`);
  assert.equal(actual.base,'#222222');
  assert.notEqual(actual.ink,actual.base);
  assert.notEqual(actual.button,'#222222');
  assert.equal(actual.shape,'999px');
  assert.ok(actual.glyph.startsWith('url("'+base+'icons/colorway/mingcute/'),actual.glyph);
  const glyphPath=actual.glyph.match(/url\("([^"]+)"\)/)[1];
  assert.ok((await fetch('http://127.0.0.1:'+port+glyphPath)).ok,'custom mixer glyph exists');
  await pointerClick('colorway');
  const sparseFile = join(profile,'com.test.SparseContrast.ovt');
  await until(()=>existsSync(sparseFile),'corrected native variant download');
  const sparseExport=readFileSync(sparseFile,'utf8');
  assert.ok(sparseExport.includes('--on_button: '+actual.button+';'));
  assert.ok(sparseExport.includes('--cw_meter_fill_war: '+actual.meter+';'));
  assert.doesNotMatch(sparseExport,/--shape_full:|--cw_soft_raisedLight:/);
  await importFixture(sparse.replace("com.myrqyry.Colorway';","com.myrqyry.Colorway.MissingParent';"));
  await until(()=>evaluate('document.querySelector("[data-colorway-download-status]").textContent.includes("Unavailable Colorway parent")'),'unavailable parent error');
  assert.equal(await evaluate('document.querySelector("#active-theme-name").textContent'),'Sparse Contrast Fixture');
  console.log('PASS sparse native variant uses actual parent and exports the repaired roles; missing parent leaves active theme intact');

  // Exercise the real photo file input with saturated local pixels, not a
  // mocked theme object or a network-dependent Lospec response.
  await evaluate(`(async () => {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=32;
    const ctx=canvas.getContext('2d');
    for(const [color,x,w] of [['#000001',0,16],['#00ffff',16,8],['#ffffff',24,8]]){
      ctx.fillStyle=color;ctx.fillRect(x,0,w,32);
    }
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    const data=new DataTransfer();
    data.items.add(new File([blob],'gamut-fixture.png',{type:'image/png'}));
    const input=document.querySelector('[data-colorway-settings-file]');
    input.files=data.files;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await until(()=>evaluate('document.querySelector("[data-colorway-download-status]").textContent.startsWith("Photo colors:")'),'local photo import');
  assert.equal(await evaluate('document.querySelector("#active-theme-name").textContent'),'Photo palette');
  await pointerClick('package');
  const photoCustom = await until(()=>readdirSync(profile).find(n=>/^Colorway-Custom-[a-f0-9]+-Neumorphic-Perceptual\.zip$/.test(n)),'photo material ZIP');
  const photoArchive=unzipSync(readFileSync(join(profile,photoCustom)));
  const photoVariant=Object.keys(photoArchive).find(n=>n.includes('Neumorphic-Custom-')&&n.endsWith('-Perceptual.ovt'));
  assert.match(strFromU8(photoArchive[photoVariant]),/name: 'Photo palette — Perceptual';/);
  console.log('PASS visible photo material package');

  assert.equal(await evaluate('document.documentElement.dataset.colorwayMaterial'),'perceptual');
  const photoTokens=await evaluate(`(() => {
    const style=getComputedStyle(document.documentElement);
    return Object.fromEntries(['--bg_base','--bg_hover','--text','--primary','--text_inverse'].map(k=>[k,style.getPropertyValue(k).trim()]));
  })()`);
  const {contrast}=await import('./theme-state-tokens.mjs');
  assert.ok(contrast(photoTokens['--text'],photoTokens['--bg_hover'])>=4.5);
  assert.ok(contrast(photoTokens['--text_inverse'],photoTokens['--primary'])>=4.5);
  await pointerClick('colorway');
  const photoPath=join(profile,'com.myrqyry.Colorway.photo-palette.ovt');
  await until(()=>existsSync(photoPath),'photo theme download');
  const photoExport=readFileSync(photoPath,'utf8');
  for(const [key,value] of Object.entries(photoTokens))assert.ok(photoExport.includes(key+': '+value+';'),key+' export/preview parity');
  console.log('PASS local PNG photo import applies gamut-fitted accessible tokens and exports the same values');

  // Exercise the visible palette editor, including undo and a real download.
  const editorClick = async selector => {
    const hit=await evaluate(`(() => {
      const el=document.querySelector(${JSON.stringify(selector)});
      el.scrollIntoView({block:'center',behavior:'instant'});
      const rect=el.getBoundingClientRect(),x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
      return {x,y,hit:el.contains(document.elementFromPoint(x,y))};
    })()`);
    assert.ok(hit.hit,'visible palette editor control: '+selector);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:hit.x,y:hit.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:hit.x,y:hit.y,button:'left',clickCount:1});
  };
  await editorClick('[data-palette-editor] summary');
  await until(()=>evaluate('document.querySelector("[data-edit-hex]").value.startsWith("#")'),'palette editor populated');
  const changeRole=async (role,value)=>evaluate(`(() => {
    const select=document.querySelector('[data-edit-role]');select.value=${JSON.stringify(role)};
    select.dispatchEvent(new Event('change',{bubbles:true}));
    const field=document.querySelector('[data-edit-hex]');field.value=${JSON.stringify(value)};
    field.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  const setHex=async value=>evaluate(`(() => {
    const field=document.querySelector('[data-edit-hex]');field.value=${JSON.stringify(value)};
    field.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  await changeRole('--primary',photoTokens['--primary']);
  await until(()=>evaluate('document.querySelector("[data-edit-hex]").value==='+JSON.stringify(photoTokens['--primary'])),'selected accent role');
  await setHex('#dd88cc');
  await editorClick('[data-edit-apply]');
  await until(()=>evaluate('document.documentElement.style.getPropertyValue("--primary")==="#dd88cc" && !document.querySelector("[data-edit-undo]").disabled'),'applied edited photo palette');
  assert.equal(await evaluate('document.documentElement.dataset.colorwayMaterial'),'perceptual');
  await pointerClick('colorway');
  const editedName=await until(()=>readdirSync(profile).find(n=>/^com\.myrqyry\.Colorway\.Edited\.[a-f0-9]+\.ovt$/.test(n)),'edited native OVT download');
  assert.match(readFileSync(join(profile,editedName),'utf8'),/--primary: #dd88cc;/);
  await editorClick('[data-edit-undo]');
  await until(()=>evaluate('document.documentElement.style.getPropertyValue("--primary")==='+JSON.stringify(photoTokens['--primary'])),'undo exact photo palette');
  assert.equal(await evaluate('document.querySelector("[data-edit-undo]").disabled'),true);
  await editorClick('[data-palette-editor] summary');
  console.log('PASS visible palette editor photo edit, export and undo');
  // A custom palette remains selected while browsing catalog families.
  await pointerClick('collection');
  await until(()=>evaluate('document.querySelector("[data-theme-collection]")?.open'),'collection modal');
  assert.equal(await evaluate('document.querySelector("[data-collection-custom]").checked'),true);
  await evaluate(`(() => {
    const search=document.querySelector('[data-collection-search]');
    search.value='Dracula';search.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  await until(()=>evaluate('!!document.querySelector('+JSON.stringify('[data-collection-list] input[value="Colorway-DraculaRefined.ovt"]')+')'),'collection filtered Dracula');
  await editorClick('[data-collection-list] input[value="Colorway-DraculaRefined.ovt"]');
  await evaluate(`(() => {
    const search=document.querySelector('[data-collection-search]');
    search.value='Monokai';search.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  await editorClick('[data-collection-list] input[value="Colorway-Monokai.ovt"]');
  assert.equal(await evaluate('document.querySelector("[data-collection-count]").textContent'),'3 selected');
  await editorClick('[data-collection-chromatic]');
  assert.equal(await evaluate('document.querySelector("[data-collection-finish]").value'),'perceptual');
  await editorClick('[data-collection-download]');
  const collectionFile=join(profile,'Colorway-Collection-Neumorphic-Perceptual-Chromatic.zip');
  await until(()=>existsSync(collectionFile),'collection ZIP download');
  const collection=unzipSync(readFileSync(collectionFile));
  assert.ok(collection['themes/Colorway-Dracula.ovt']);
  assert.ok(collection['themes/Colorway-Neumorphic-DraculaRefined-Perceptual-Chromatic.ovt']);
  assert.ok(collection['themes/Colorway-Neumorphic-Monokai-Perceptual-Chromatic.ovt']);
  assert.equal(Object.keys(collection).filter(p=>p.includes('Neumorphic-Custom-')&&p.endsWith('-Chromatic.ovt')).length,1);
  assert.ok(!collection['themes/Colorway-CatppuccinLatte-Teal.ovt']);
  await until(()=>evaluate('!document.querySelector("[data-theme-collection]")'),'collection closed');
  console.log('PASS visible mixed custom/catalog collection ZIP and filtered selections');


  // The converter cannot build light GTK themes; do not offer an unsupported build.
  await evaluate('document.querySelector('+JSON.stringify('.theme-row[data-file="Colorway-CatppuccinLatte-Blue.ovt"]')+').click()');
  await until(() => evaluate('document.querySelector(".theme-row.active")?.dataset.file === "Colorway-CatppuccinLatte-Blue.ovt"'), 'light theme selection');
  assert.equal(await evaluate('document.querySelector("[data-colorway-download-kind=orchis]").disabled'), true);
  assert.equal(await evaluate('document.querySelector("[data-colorway-download-kind=bibata]").disabled'), false);
  console.log('PASS light palette disables unsupported Orchis export');
  await editorClick('[data-palette-editor] summary');
  await until(()=>evaluate('document.querySelector("[data-edit-hex]").value.startsWith("#")'),'catalog role editor populated');
  await editorClick('[data-edit-repair]');
  await until(()=>evaluate('document.querySelector("#active-theme-name").textContent.endsWith(" — Custom")'),'repair creates editable copy');
  await editorClick('[data-edit-reset]');
  await until(()=>evaluate('document.querySelector(".theme-row.active")?.dataset.file==="Colorway-CatppuccinLatte-Blue.ovt"'),'reset restores curated palette');
  console.log('PASS catalog contrast repair and reset');

  console.log('Browser export smoke PASS');
} finally {
  ws?.close();
  server.kill('SIGTERM');
  await cleanupBrowserProfile(browser, profile);
}
