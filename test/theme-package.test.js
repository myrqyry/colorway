import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { buildThemePackage } from '../src/theme-package.js';
import { chromaticIconPlan, recolorIcon } from '../src/chromatic-icons.js';
import { referenceCatalog, themeLayers } from '../scripts/build-qt-reference-atlas.mjs';
import { parseOVT } from '../src/theme-loader.js';
import { contrast, flattenSurface } from '../scripts/theme-state-tokens.mjs';

const root = new URL('../', import.meta.url);
const variant = 'Colorway-CatppuccinLatte-Teal.ovt';
const realAssets = async (url) => {
  try { return new Response(readFileSync(new URL('public' + url, root))); }
  catch { return new Response('', { status: 404 }); }
};

for (const includeBase of [true, false]) {
  test(`ZIP preserves the install layout and bytes (include base: ${includeBase})`, async () => {
    const zip = unzipSync(await buildThemePackage(variant, includeBase, realAssets));
    assert.equal(Object.hasOwn(zip, 'themes/Colorway.obt'), includeBase);
    assert.equal(strFromU8(zip['themes/' + variant]), readFileSync(new URL('themes/' + variant, root), 'utf8'));
    const manifest = JSON.parse(readFileSync(new URL('public/theme-assets.json', root), 'utf8'));
    assert.ok(zip['LICENSE'], 'standalone ZIP includes the Colorway project license');
    assert.deepEqual(Buffer.from(zip['LICENSE']), readFileSync(new URL('LICENSE', root)));
    assert.equal(Object.keys(zip).length, manifest.length + (includeBase ? 8 : 7));
    for (const path of manifest) {
      const target = path.startsWith('fonts/') ? path : 'themes/' + path;
      assert.deepEqual(Buffer.from(zip[target]), readFileSync(new URL(path, root)), target);
    }
    for (const companion of ['colorway-patterns.lua', 'colorway-preview.html', 'README.md']) {
      const path = 'companion/' + companion;
      assert.deepEqual(Buffer.from(zip[path]), readFileSync(new URL('public/' + path, root)), path);
    }
    assert.ok(zip['themes/patterns/pattern.svg']);
    assert.ok(zip['themes/icons/colorway/mingcute/normal/check.svg']);
    assert.ok(zip['themes/icons/colorway/mingcute/selected/check.svg']);
    assert.match(strFromU8(zip['INSTALL.md']), /OS font/);
    assert.match(strFromU8(zip['THEME_CREDITS.md']), /Colorway theme provenance and credits/);
    assert.match(strFromU8(zip['THEME_CREDITS.md']), /Catppuccin contributors/);
    assert.ok(zip['fonts/OFL.txt']);
    assert.ok(zip['themes/icons/colorway/mingcute/LICENSE']);
  });
}

test('missing assets fail the whole package instead of downloading a partial success', async () => {
  await assert.rejects(buildThemePackage(variant, true, async (url) => url.endsWith('/normal/eye.svg')
    ? new Response('', { status: 404 }) : realAssets(url)), /normal\/eye.svg: HTTP 404/);
});

test('unsafe filenames and manifest entries never become archive paths', async () => {
  await assert.rejects(buildThemePackage('../Colorway-test.ovt', true, realAssets), /Invalid Colorway variant/);
  await assert.rejects(buildThemePackage(variant, true, async (url) => url === '/theme-assets.json'
    ? Response.json(['icons/colorway/mingcute/../../outside.svg']) : realAssets(url)), /Invalid theme asset manifest/);
});

test('chromatic export includes a separate native variant, unchanged originals and matching SVG ink', async () => {
  const file = 'Colorway-Monokai.ovt';
  const zip = unzipSync(await buildThemePackage(file, true, realAssets, {chromatic:true}));
  const original = strFromU8(zip['themes/'+file]);
  const child = strFromU8(zip['themes/Colorway-Monokai-Chromatic.ovt']);
  assert.equal(original, readFileSync(new URL('themes/'+file, root), 'utf8'));
  assert.match(child, /id: 'com\.myrqyry\.Colorway\.Monokai\.Chromatic';/);
  assert.match(child, /extends: 'com\.myrqyry\.Colorway\.Monokai';/);
  const path = child.match(/--cw_icon_source_image_base: 'url\(theme:([^']+)\)'/)[1];
  assert.match(path, /\/chromatic\/source-image-f8f8f2\.svg$/);
  assert.match(strFromU8(zip['themes/'+path]), /#f8f8f2/);
  assert.doesNotMatch(strFromU8(zip['themes/'+path]), /#e0def4|currentColor/);
  for (const [,asset] of child.matchAll(/url\(theme:([^')]+)\)/g)) assert.ok(zip['themes/'+asset],asset);
});

test('chromatic package includes inherited palette ancestors and requires its base', async () => {
  const zip = unzipSync(await buildThemePackage('Colorway-DraculaRefined.ovt', true, realAssets, {chromatic:true}));
  assert.ok(zip['themes/Colorway-Dracula.ovt']);
  assert.ok(zip['themes/Colorway-DraculaRefined-Chromatic.ovt']);
  await assert.rejects(buildThemePackage(variant,false,realAssets,{chromatic:true}),/requires the base/);
});


test('all curated palettes produce deterministic chromatic assets with surface contrast and unchanged geometry',()=>{
 const catalog=referenceCatalog();
 let changed=0;
 for(const [file] of catalog){
  if(!file.endsWith('.ovt'))continue;
  const vars=new Map(themeLayers(catalog,file).flatMap(layer=>Object.entries(parseOVT(layer.source).vars)));
  const plan=chromaticIconPlan(vars);
  assert.deepEqual(plan,chromaticIconPlan(vars),file);
  if(plan.length)changed++;
  for(const {key,path,oldInk,ink,target} of plan){
   const source=readFileSync(new URL(path,root),'utf8');
   const result=recolorIcon(source,oldInk,ink);
   assert.equal(result.replaceAll(ink,oldInk),source,file+' '+key);
   assert.ok(target.endsWith(ink.slice(1)+'.svg'),target);
   const surfaces=key.endsWith('_primary_hover')?['--primary_light']:key.endsWith('_primary')?['--primary']:
     /(?:volume_high|headphone_off)_base$/.test(key)?['--bg_base','--button_bg_hover']:
       ['--bg_base','--cw_source_hover','--cw_source_selected','--cw_source_selected_hover','--bg_dock','--bg_hover','--list_item_bg_hover'];
   for(const bg of surfaces)assert.ok(contrast(ink,flattenSurface(vars,bg))>=3,file+' '+key+' '+bg);
  }
 }
 assert.ok(changed>180,changed+' changed palettes');
 assert.throws(()=>recolorIcon('<svg onload="bad()">#e0def4</svg>','#e0def4','#123456'),/Invalid/);
});

test('material ZIP includes exact native material variants and a working inheritance chain',async()=>{
 const file='Colorway-DraculaRefined.ovt';
 const archive=unzipSync(await buildThemePackage(file,true,realAssets,{finish:'perceptual'}));
 const {referenceCatalog}=await import('../scripts/build-qt-reference-atlas.mjs');
 const {neumorphicBundle}=await import('../scripts/neumorphic-base.mjs');
 const native=neumorphicBundle(referenceCatalog(),{perceptual:true});
 for(const name of ['Colorway-Neumorphic.obt','Colorway-Neumorphic-Dracula-Perceptual.ovt','Colorway-Neumorphic-DraculaRefined-Perceptual.ovt'])
   assert.equal(strFromU8(archive['themes/'+name]),native.get(name),name);
 assert.ok(archive['themes/Colorway.obt']);
 await assert.rejects(buildThemePackage(file,false,realAssets,{finish:'perceptual'}),/requires the base/);
});

test('combined native finish and chromatic package extends the actual material variant',async()=>{
 const archive=unzipSync(await buildThemePackage('Colorway-Monokai.ovt',true,realAssets,{finish:'perceptual',chromatic:true}));
 const child=parseOVT(strFromU8(archive['themes/Colorway-Neumorphic-Monokai-Perceptual-Chromatic.ovt']));
 assert.equal(child.meta._extends,'com.myrqyry.Colorway.Neumorphic.Monokai.Perceptual');
 assert.equal(child.meta._id,child.meta._extends+'.Chromatic');
 assert.ok(archive['themes/Colorway-Neumorphic-Monokai-Perceptual.ovt']);
 assert.ok(Object.keys(child.vars).length>0);
 for(const value of Object.values(child.vars)){
   const path=value.match(/^url\(theme:(.+)\)$/)?.[1];
   assert.ok(path && archive['themes/'+path],value);
 }
});

test('custom material package uses applied snapshot and actual catalog parent without replacing catalog IDs',async()=>{
 const {adaptColorwayImport}=await import('../src/theme-workbench.js');
 const catalog=referenceCatalog();
 const layers=themeLayers(catalog,'Colorway-Dracula.ovt').map(t=>parseOVT(t.source));
 const parent=Object.assign({},...layers.map(l=>l.vars));
 const manifest=new Set(JSON.parse(readFileSync(new URL('public/theme-assets.json',root),'utf8')));
 const input=adaptColorwayImport({id:'com.myrqyry.Colorway.Dracula',name:'Custom ink',dark:true,extendsId:'com.myrqyry.Colorway.Dracula',tokens:{'--primary':'#cc88ff'}},parent,manifest);
 const {buildCustomThemePackage}=await import('../src/theme-package.js');
 const before=structuredClone(input);
 const result=await buildCustomThemePackage(input,realAssets,{finish:'perceptual',chromatic:true});
 const archive=unzipSync(result.bytes);
 assert.match(result.filename,/^Colorway-Custom-[a-f0-9]+-Neumorphic-Perceptual-Chromatic.zip$/);
 const custom=Object.keys(archive).filter(p=>p.includes('Neumorphic-Custom-')&&p.endsWith('-Perceptual.ovt'));
 assert.equal(custom.length,1);
 const parsed=parseOVT(strFromU8(archive[custom[0]]));
 assert.equal(parsed.meta._extends,'com.myrqyry.Colorway.Neumorphic.Dracula.Perceptual');
 assert.match(parsed.meta._id,/\.Custom\.[a-f0-9]+\.Perceptual$/);
 assert.equal(parsed.vars['--primary'],'#cc88ff');
 assert.equal(parsed.vars['--cw_soft_ink'],input.previewTokens['--on_button']);
 assert.ok(archive['themes/Colorway-Neumorphic-Dracula-Perceptual.ovt']);
 assert.ok(archive[custom[0].replace('.ovt','-Chromatic.ovt')]);
 assert.deepEqual(input,before);
 const repeated=await buildCustomThemePackage(input,realAssets,{finish:'perceptual'});
 assert.equal(repeated.filename,result.filename.replace('-Chromatic',''));
 const changed=await buildCustomThemePackage({...input,tokens:{...input.tokens,'--primary':'#aa77ee'}},realAssets,{finish:'standard'});
 assert.notEqual(changed.filename,repeated.filename.replace('-Neumorphic-Perceptual',''));
 await assert.rejects(buildCustomThemePackage({...input,tokens:{...input.tokens,'--unknown_asset':'url(theme:icons/not-packaged.svg)'}},realAssets),/not packaged/);
 await assert.rejects(buildCustomThemePackage({...input,extendsId:'com.obsproject.Yami'},realAssets,{finish:'perceptual'}),/Colorway parent/);
});

test('collection fetches shared assets once and includes exactly selected variants and required ancestors',async()=>{
 const {buildThemeCollection}=await import('../src/theme-package.js');
 const counts=new Map();
 const fetcher=async url=>{counts.set(url,(counts.get(url)||0)+1);return realAssets(url);};
 const files=['Colorway-DraculaRefined.ovt','Colorway-Dracula.ovt','Colorway-CatppuccinLatte-Teal.ovt','Colorway-DraculaRefined.ovt'];
 const archive=unzipSync(await buildThemeCollection(files,fetcher,{finish:'perceptual',chromatic:true}));
 assert.ok([...counts.values()].every(n=>n===1),JSON.stringify([...counts].filter(([,n])=>n!==1)));
 assert.deepEqual(Object.keys(archive).filter(p=>p.endsWith('.ovt')&&!p.includes('Neumorphic')).sort(),[...new Set(files)].map(f=>'themes/'+f).sort());
 assert.ok(archive['themes/Colorway-Neumorphic.obt']);
 assert.ok(archive['themes/Colorway-Neumorphic-DraculaRefined-Perceptual-Chromatic.ovt']);
 assert.ok(archive['themes/Colorway-Neumorphic-CatppuccinLatte-Teal-Perceptual-Chromatic.ovt']);
 const ids=new Set(Object.entries(archive).filter(([p])=>/\.(?:ovt|obt)$/.test(p)).map(([,b])=>parseOVT(strFromU8(b)).meta._id));
 for(const [path,bytes] of Object.entries(archive).filter(([p])=>p.endsWith('.ovt'))){
   const parsed=parseOVT(strFromU8(bytes));
   assert.ok(ids.has(parsed.meta._extends),path);
   for(const value of Object.values(parsed.vars))for(const [,asset] of value.matchAll(/url\(theme:([^)]*)\)/g))assert.ok(archive['themes/'+asset],path+' '+asset);
 }
 const standard=unzipSync(await buildThemeCollection(['Colorway-DraculaRefined.ovt'],realAssets));
 assert.ok(standard['themes/Colorway-Dracula.ovt']);
 assert.ok(!standard['themes/Colorway-Neumorphic.obt']);
 await assert.rejects(buildThemeCollection([],realAssets),/Select at least one/);
 await assert.rejects(buildThemeCollection(['Colorway-NotACatalogTheme.ovt'],realAssets),/Unknown catalog/);
});

test('packages that resolve custom sources or ancestors require the base before fetching', async () => {
  let requests = 0;
  const fetcher = path => { requests++; return realAssets(path); };
  for (const options of [
    {customSource: readFileSync(new URL('themes/' + variant, root), 'utf8')},
    {forceAncestors: true},
  ]) {
    await assert.rejects(buildThemePackage(variant, false, fetcher, options), /Enhanced package requires the base/);
  }
  assert.equal(requests, 0);
});
