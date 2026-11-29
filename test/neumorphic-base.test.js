import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
 assert.match(base,/qradialgradient/);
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
