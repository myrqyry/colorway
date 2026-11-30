// Real workbench upload -> local decode -> role assignment -> preview -> OVT.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {preview} from 'vite';
const root=resolve(import.meta.dirname,'..');
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_ENTRY??resolve(root,'../neural-field-notes/node_modules/playwright/index.mjs')).href);
const server=await preview({root,preview:{host:'127.0.0.1',port:0},logLevel:'error'});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BIN??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true,reducedMotion:'reduce'});
 const errors=[];const writes=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.url());});
 await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelectorAll('.theme-row').length>=176&&!document.querySelector('#colorway-intro'));
 await page.waitForFunction(()=>!!document.querySelector('#workbench-export-list [data-export-kind]'));
 await page.evaluate(()=>{const button=document.querySelector('#slideshow-pause');if(button?.getAttribute('aria-pressed')==='false')button.click();});
 await page.locator('[data-colorway-import]').waitFor({state:'visible'});
 const png=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');
  ctx.fillStyle='#142864';ctx.fillRect(0,0,16,32);ctx.fillStyle='#d2b4a0';ctx.fillRect(16,0,16,32);
  return c.toDataURL('image/png').split(',')[1];
 });
 await page.locator('[data-colorway-settings-file]').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await page.waitForFunction(()=>document.querySelector('#theme-status').textContent.startsWith('Generated'));
 const colors=await page.locator('[data-colorway-download-status]').innerText();
 assert.match(colors,/#142864/);assert.match(colors,/#d2b4a0/);
 assert.equal(await page.locator('#active-theme-name').innerText(),'Photo palette');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-colorway-download-main]').click()]);
 assert.equal(download.suggestedFilename(),'com.myrqyry.Colorway.photo-palette.ovt');
 const ovt=await readFile(await download.path(),'utf8');
 assert.match(ovt,/author: 'Local image'/);assert.match(ovt,/--primary:/);
 assert.deepEqual(writes,[],'No photo data upload request');
 await page.locator('[data-colorway-settings-file]').setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('broken image')});
 await page.waitForFunction(()=>document.querySelector('[data-colorway-download-status]').textContent.startsWith('Import failed:'));
 assert.equal(await page.locator('#active-theme-name').innerText(),'Photo palette');
 const prior=await page.evaluate(async()=>await fetch('/themes/Colorway-RosePineMoon-Love.ovt').then(r=>r.text()));
 await page.locator('[data-colorway-settings-file]').setInputFiles({name:'fixture.ovt',mimeType:'text/plain',buffer:Buffer.from(prior)});
 await page.waitForFunction(()=>document.querySelector('#theme-status').textContent.startsWith('Imported'));
 assert.notEqual(await page.locator('#active-theme-name').innerText(),'Photo palette');
 assert.deepEqual(errors,[]);
 console.log('PHOTO_PALETTE_BROWSER_PASS',colors.replace(/\s+/g,' '),'local preview, actual OVT download and bad-file recovery');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
