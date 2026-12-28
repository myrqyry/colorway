import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {referenceCatalog,themeLayers} from '../scripts/build-qt-reference-atlas.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {contrast,resolveAlias} from '../scripts/theme-state-tokens.mjs';
import {neumorphicBundle,dropInBase} from '../scripts/neumorphic-base.mjs';

test('separate OBT shares Colorway and preserves every curated palette and ancestor',()=>{
 const catalog=referenceCatalog(), bundle=neumorphicBundle(catalog);
 assert.equal(bundle.size,catalog.size);
 const base=bundle.get('Colorway-Neumorphic.obt');
 assert.equal(base,readFileSync(new URL('../themes/materials/Colorway-Neumorphic.obt',import.meta.url),'utf8'));
 assert.equal(parseOVT(base).meta._extends,'com.myrqyry.Colorway');
 assert.match(base,/colorway-soft-touch-v1/);
 assert.match(base,/qlineargradient[^\n]*var\(--cw_soft_thumbLight\)/);
 assert.doesNotMatch(base,/thumbRim/);
 assert.match(base,/QScrollBar::handle/);
 assert.match(base,/QCheckBox::indicator/);
 assert.doesNotMatch(base,/\b(?:min-height|padding|margin|font-size)\s*:/);
 for(const [file,entry] of catalog){
  if(!file.endsWith('.ovt'))continue;
  const src=bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'));
  const p=parseOVT(src),old=parseOVT(entry.source);
  assert.equal(p.meta._dark,old.meta._dark,file);
  assert.equal(src.match(/\bid:\s*'([^']+)'/)[1],entry.id.replace('com.myrqyry.Colorway','com.myrqyry.Colorway.Neumorphic'),file);
  assert.equal(p.meta._extends,entry.extendsId.replace('com.myrqyry.Colorway','com.myrqyry.Colorway.Neumorphic'),file);
  for(const [key,value] of Object.entries(old.vars))assert.equal(p.vars[key],value,file+' '+key);
  const vars=new Map(Object.entries(p.vars));
  for(const k of ['raisedLight','raisedMid','raisedDark'])assert.ok(contrast(resolveAlias(vars,'--cw_soft_ink'),resolveAlias(vars,'--cw_soft_'+k))>=4.5,file);
  for(const k of ['wellLight','wellMid','wellDark'])assert.ok(contrast(resolveAlias(vars,'--cw_soft_inputInk'),resolveAlias(vars,'--cw_soft_'+k))>=4.5,file);
 }
});
test('drop-in OBT keeps the original identity and tokens and needs no OVT changes',()=>{
 const cat=referenceCatalog(),base=cat.get('Colorway.obt').source,modified=dropInBase(cat);
 assert.equal(modified.match(/\bid:\s*'([^']+)'/)[1],base.match(/\bid:\s*'([^']+)'/)[1]);
 for(const [key,value] of Object.entries(parseOVT(base).vars))assert.equal(parseOVT(modified).vars[key],value,key);
 assert.match(modified,/colorway-soft-touch-v1/);
 assert.match(modified,/QSlider::groove/);
 assert.equal(dropInBase(cat),modified);
});

test('material shading preserves existing icon ink and gives tabs and active faces safe relief',()=>{
 const catalog=referenceCatalog(), bundle=neumorphicBundle(catalog);
 const base=bundle.get('Colorway-Neumorphic.obt');
 assert.match(base,/QTabBar::tab:selected:enabled/);
 assert.match(base,/QTabBar::tab:enabled:!selected/);
 assert.match(base,/QPushButton:enabled:!flat:!checked:pressed/);
 assert.match(base,/QPushButton:enabled:!flat:checked:pressed/);
 for(const [file] of catalog){
  if(!file.endsWith('.ovt'))continue;
  const original=new Map(themeLayers(catalog,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)));
  const roles=new Map(Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars));
  for(const [ink,seed,stops] of [
   ['ink','--on_button',['raisedLight','raisedMid','raisedDark']],
   ['inputInk','--on_input',['wellLight','wellMid','wellDark']],
   ['activeInk','--on_primary',['activeLight','activeMid','activeDark']],
   ['tabInk','--on_panel_accent',['tabLight','tabMid','tabDark']],
   ['idleTabInk','--on_base_muted',['idleTabLight','idleTabMid','idleTabDark']]
  ]){
   const color=resolveAlias(roles,'--cw_soft_'+ink);
   assert.equal(color.toLowerCase(),resolveAlias(original,seed).toLowerCase(),file+' '+ink);
   for(const stop of stops)assert.ok(contrast(color,resolveAlias(roles,'--cw_soft_'+stop))>=4.5,file+' '+stop);
  }
 }
});

test('quiet structural panels and scrollbar relief preserve control geometry',()=>{
 const cat=referenceCatalog(), bundle=neumorphicBundle(cat),base=bundle.get('Colorway-Neumorphic.obt');
 assert.doesNotMatch(base,/QGroupBox:enabled\s*\{/);
 assert.doesNotMatch(base,/QListWidget:enabled:!focus/);
 assert.match(base,/QTabBar::tab:enabled:!selected:!hover:!pressed\s*\{[^}]*cw_soft_raisedLight[^}]*border: 1px solid[^}]*cw_soft_raisedRimDark/);
 assert.match(base,/QScrollBar:vertical:enabled\s*\{/);
 assert.match(base,/QScrollBar::handle:horizontal:enabled:!hover:!pressed\s*\{[^}]*x2:0,y2:1/);
 assert.match(base,/QScrollBar::handle:vertical:enabled:!hover:!pressed\s*\{[^}]*x2:1,y2:0/);
 assert.match(base,/QListView::item:selected:enabled:!hover,/);
 for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const original=new Map(themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)));
   const roles=new Map(Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars));
   for(const [role,seed] of [['panelMid','--bg_base']]){
     assert.equal(resolveAlias(new Map([...original,...roles]),'--cw_soft_'+role),resolveAlias(original,seed),file+' '+role);
   }
   for(const role of ['scrollLight','scrollDark','panelLight','panelDark','panelRimLight','panelRimDark']){
     assert.match(roles.get('--cw_soft_'+role),/^#[0-9a-f]{6}$/i,file+' '+role);
   }
 }
});

test('molded scroll and slider gradients preserve visible separation throughout their color ramps',()=>{
 const cat=referenceCatalog(), bundle=neumorphicBundle(cat);
 // Include intermediate interpolated sRGB colors, not just endpoints.
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 const failures=[];
 for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const vars=new Map([...themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)),
      ...Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars)]);
   const ramp=prefix=>{
     const stops=['Light','Mid','Dark'].map(k=>resolveAlias(vars,'--cw_soft_'+prefix+k));
     return [0,1].flatMap(i=>Array.from({length:9},(_,j)=>mix(stops[i],stops[i+1],j/8)));
   };
   for(const [foreground,background] of [['scroll','panel'],['signal','track'],['thumb','track']]){
     const score=Math.min(...ramp(foreground).flatMap(a=>ramp(background).map(b=>contrast(a,b))));
     if(score<3)failures.push(file+' '+foreground+'/'+background+' '+score.toFixed(2));
   }
 }
 assert.equal(failures.length,0,failures.slice(0,10).join('\n')+'\nTotal: '+failures.length);
});

test('Neumorphic hovered and pressed controls retain contrast against their shaded rails',()=>{
 const cat=referenceCatalog(),bundle=neumorphicBundle(cat);
 for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const vars=new Map([...themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)),
      ...Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars)]);
   for(const [role,background] of [['scrollHover','panel'],['scrollPressed','panel'],['thumbHover','track'],['thumbPressed','track']]){
     const ink=resolveAlias(vars,'--cw_soft_'+role);
     for(const stop of ['Light','Mid','Dark'])assert.ok(contrast(ink,resolveAlias(vars,'--cw_soft_'+background+stop))>=3,file+' '+role+' '+stop);
   }
 }
});

test('older material palettes inherit new handle stops from their fitted interaction color',()=>{
 const base=parseOVT(neumorphicBundle().get('Colorway-Neumorphic.obt')).vars;
 for(const role of ['thumbHover','thumbPressed','scrollHover','scrollPressed']){
   const vars=new Map(Object.entries({...base,['--cw_soft_'+role]:'#123456'}));
   for(const suffix of ['Light','Mid','Dark'])assert.equal(resolveAlias(vars,'--cw_soft_'+role+suffix),'#123456',role+suffix);
 }
});

test('interactive material rail handles retain tonal relief with safe contrast in both finishes',()=>{
 const cat=referenceCatalog();
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 for(const perceptual of [false,true]){
  const bundle=neumorphicBundle(cat,{perceptual});
  for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const name=file.replace(/^Colorway-/,'Colorway-Neumorphic-').replace(/\.ovt$/,perceptual?'-Perceptual.ovt':'.ovt');
   const vars=new Map([...themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)),
     ...Object.entries(parseOVT(bundle.get(name)).vars)]);
   const role=k=>resolveAlias(vars,'--cw_soft_'+k);
   const ramp=prefix=>{const stops=['Light','Mid','Dark'].map(k=>role(prefix+k));return [0,1].flatMap(i=>Array.from({length:17},(_,j)=>mix(stops[i],stops[i+1],j/16)));};
   for(const [prefix,background] of [['scrollHover','panel'],['scrollPressed','panel'],['thumbHover','track'],['thumbPressed','track']]){
    assert.equal(role(prefix+'Mid'),role(prefix),file+' '+prefix+' center');
    assert.notEqual(role(prefix+'Light'),role(prefix+'Dark'),file+' '+prefix+' relief');
    for(const c of ramp(prefix))for(const b of ramp(background))assert.ok(contrast(c,b)>=3,file+' '+prefix+' ramp contrast');
   }
  }
 }
});

test('neutral button and input interaction relief fits each lip independently across all palettes',()=>{
 const cat=referenceCatalog(),bundle=neumorphicBundle(cat);
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const vars=new Map([...themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)),
     ...Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars)]);
   const role=k=>resolveAlias(vars,'--cw_soft_'+k);
   for(const [prefix,ink,mid] of [
     ['hover','ink',null],['press','ink','--button_bg'],
     ['inputHover','inputHoverInk','--input_bg_hover'],['inputFocus','inputFocusInk','--input_bg_focus']
   ]){
     const stops=['Light','Mid','Dark'].map(k=>role(prefix+k));
     if(mid)assert.equal(stops[1],resolveAlias(vars,mid),file+' '+prefix+' central bed');
     for(let i=0;i<2;i++)for(let j=0;j<=16;j++)
       assert.ok(contrast(role(ink),mix(stops[i],stops[i+1],j/16))>=4.5,file+' '+prefix+' '+i+' '+j);
     assert.notEqual(stops[0],stops[2],file+' '+prefix+' relief flattened');
   }
   assert.notEqual(role('hoverMid'),role('raisedMid'),file+' unchanged hover face');
 }
});

test('material thumbs have no contrasting contact ring, and checked hover gradients preserve text and fixed glyph ink',()=>{
 const cat=referenceCatalog(),bundle=neumorphicBundle(cat);
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const vars=new Map([...themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)),
     ...Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars)]);
   const role=k=>resolveAlias(vars,'--cw_soft_'+k);
   const ramp=prefix=>{
     const stops=['Light','Mid','Dark'].map(k=>role(prefix+k));
     return [0,1].flatMap(i=>Array.from({length:17},(_,j)=>mix(stops[i],stops[i+1],j/16)));
   };
   assert.doesNotMatch(bundle.get('Colorway-Neumorphic.obt'), /thumbRim/, 'thumb must not paint a separate outline');
   const glyph=resolveAlias(vars,'--cw_icon_plus_primary_hover').includes('/normal/')?'#e0def4':'#191724';
   for(const surface of ramp('activeHover')){
     assert.ok(contrast(role('activeHoverInk'),surface)>=4.5,file+' checked text');
     assert.ok(contrast(glyph,surface)>=3,file+' checked glyph');
     assert.ok(contrast(role('activeHoverRim'),surface)>=3,file+' checked outline');
   }
   for(const surface of ramp('press'))assert.ok(contrast(role('toolCheckedRim'),surface)>=3,file+' checked tool outline');
 }
});

test('compact button material keeps focus and disabled ink legible across the catalog',()=>{
 const cat=referenceCatalog(),bundle=neumorphicBundle(cat);
 for(const [file] of cat){
   if(!file.endsWith('.ovt'))continue;
   const vars=new Map([...themeLayers(cat,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)),
     ...Object.entries(parseOVT(bundle.get(file.replace(/^Colorway-/,'Colorway-Neumorphic-'))).vars)]);
   const role=k=>resolveAlias(vars,'--cw_soft_'+k);
   for(const prefix of ['raised','hover']){
     for(const stop of ['Light','Mid','Dark'])
       assert.ok(contrast(role('buttonFocusRim'),role(prefix+stop))>=3,file+' '+prefix+' focus');
     assert.notEqual(role(prefix+'RimLight'),role(prefix+'RimDark'),file+' '+prefix+' directional rim');
   }
   assert.ok(contrast(role('disabledInk'),role('disabledFace'))>=3,file+' disabled ink');
   assert.notEqual(role('disabledRim'),role('disabledFace'),file+' disabled outline');
 }
});


test('add-missing installation fills the family without overwriting existing themes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'cw-neumorphic-add-'));
 try{
   const catalog=referenceCatalog(),bundle=neumorphicBundle(catalog);
   const base=catalog.get('Colorway.obt').source;
   writeFileSync(join(dir,'Colorway.obt'),base);
   const first=[...bundle.keys()].find(f=>f.endsWith('.ovt'));
   writeFileSync(join(dir,first),bundle.get(first));
   const run=()=>spawnSync(process.execPath,['scripts/neumorphic-base.mjs','--output',dir,'--add-missing'],{encoding:'utf8'});
   const result=run();assert.equal(result.status,0,result.stderr);
   for(const [file,source] of bundle)assert.equal(readFileSync(join(dir,file),'utf8'),source,file);
   assert.equal(readFileSync(join(dir,'Colorway.obt'),'utf8'),base);
   const second=run();assert.equal(second.status,0,second.stderr);assert.match(second.stdout,/Added 0/);
   writeFileSync(join(dir,first),'custom material');
   const missing=[...bundle.keys()].find(f=>f!==first&&f.endsWith('.ovt'));
   rmSync(join(dir,missing));
   const conflict=run();assert.notEqual(conflict.status,0);assert.match(conflict.stderr,/conflict/i);
   assert.equal(readFileSync(join(dir,first),'utf8'),'custom material');assert.equal(existsSync(join(dir,missing)),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('perceptual family uses distinct variant identities and preserves the existing base',()=>{
 const cat=referenceCatalog(),legacy=neumorphicBundle(cat),bundle=neumorphicBundle(cat,{perceptual:true});
 assert.equal(bundle.size,legacy.size);
 assert.equal(bundle.get('Colorway-Neumorphic.obt'),legacy.get('Colorway-Neumorphic.obt'));
 for(const [file,entry] of cat){
  if(!file.endsWith('.ovt'))continue;
  const normal=file.replace(/^Colorway-/,'Colorway-Neumorphic-');
  const name=normal.replace(/\.ovt$/,'-Perceptual.ovt');
  const src=bundle.get(name);
  assert.ok(src,name);
  const old=parseOVT(entry.source), p=parseOVT(src);
  assert.equal(p.meta._dark,old.meta._dark,file);
  for(const [key,value] of Object.entries(old.vars))assert.equal(p.vars[key],value,file+' '+key);
  assert.equal(p.meta._extends,entry.extendsId.replace('com.myrqyry.Colorway','com.myrqyry.Colorway.Neumorphic')+(entry.extendsId==='com.myrqyry.Colorway'?'':'.Perceptual'),file);
  assert.equal(src.match(/\bid:\s*'([^']+)'/)[1],entry.id.replace('com.myrqyry.Colorway','com.myrqyry.Colorway.Neumorphic')+'.Perceptual',file);
  const roles=new Map(Object.entries(p.vars));
  for(const [ink,prefix] of [['ink','raised'],['inputInk','well'],['activeInk','active'],['activeHoverInk','activeHover'],['tabInk','tab'],['idleTabInk','idleTab'],['ink','hover'],['ink','press'],['inputHoverInk','inputHover'],['inputFocusInk','inputFocus']]){
   const color=resolveAlias(roles,'--cw_soft_'+ink);
   const stops=['Light','Mid','Dark'].map(k=>resolveAlias(roles,'--cw_soft_'+prefix+k));
   const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
   for(let i=0;i<2;i++)for(let j=0;j<=16;j++)assert.ok(contrast(color,mix(stops[i],stops[i+1],j/16))>=4.5,file+' '+prefix);
  }
  const ramp=prefix=>{
   const stops=['Light','Mid','Dark'].map(k=>resolveAlias(roles,'--cw_soft_'+prefix+k));
   return [0,1].flatMap(i=>Array.from({length:9},(_,j)=>'#'+[1,3,5].map(k=>Math.round(parseInt(stops[i].slice(k,k+2),16)*(1-j/8)+parseInt(stops[i+1].slice(k,k+2),16)*j/8).toString(16).padStart(2,'0')).join('')));
  };
  for(const [fg,bg] of [['scroll','panel'],['signal','track'],['thumb','track']])
   assert.ok(ramp(fg).every(a=>ramp(bg).every(b=>contrast(a,b)>=3)),file+' '+fg+'/'+bg);
  for(const prefix of ['raised','hover'])
   assert.ok(ramp(prefix).every(bg=>contrast(resolveAlias(roles,'--cw_soft_buttonFocusRim'),bg)>=3),file+' focus '+prefix);
 }
 const warm='Colorway-Neumorphic-RosePine-Love';
 assert.notEqual(parseOVT(bundle.get(warm+'-Perceptual.ovt')).vars['--cw_soft_raisedRimLight'],parseOVT(legacy.get(warm+'.ovt')).vars['--cw_soft_raisedRimLight']);
});
