import test from 'node:test';
import assert from 'node:assert/strict';
import {perceptualInk} from '../src/perceptual-contrast.js';
import {editPalette,readPaletteRoles,createPaletteHistory,paletteContrast} from '../src/palette-editor.js';
import {hexToOklch,perceptualDistance} from '../src/perceptual-color.js';
import {contrast,legibleInk,resolveAlias,flattenSurface,LEGIBILITY_ROLES} from '../scripts/theme-state-tokens.mjs';
import {referenceCatalog,themeLayers} from '../scripts/build-qt-reference-atlas.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {materialPreviewTokens} from '../src/material-roles.js';

const catalog=referenceCatalog();
const parentFor=file=>Object.assign({},...themeLayers(catalog,file).map(t=>parseOVT(t.source).vars));
const fixture=(file='Colorway-Monokai.ovt')=>{
 const parent=parentFor(file), meta=parseOVT(catalog.get(file).source).meta;
 return {parent,theme:{name:meta._name,id:'com.myrqyry.Colorway.Editor',dark:meta._dark,extendsId:meta._id,tokens:{},previewTokens:parent}};
};
test('perceptual ink preserves passing colors, minimizes hue shift, and checks actual quantized contrast',()=>{
 assert.equal(perceptualInk('#ffccaa',['#101010'],4.5),'#ffccaa');
 for(const [seed,bgs] of [['#bd2477',['#202020','#353535']],['#75aecc',['#eeeeee','#ffffff']],['#00bb22',['#eeeeee']]]){
  const color=perceptualInk(seed,bgs,4.5);
  assert.ok(bgs.every(bg=>contrast(color,bg)>=4.5));
  const a=hexToOklch(seed), b=hexToOklch(color);
  assert.ok(Math.abs(((a.h-b.h+540)%360)-180)<4);
  assert.ok(perceptualDistance(seed,color)<=perceptualDistance(seed,legibleInk(seed,bgs,4.5))+.012);
 }
 assert.throws(()=>perceptualInk('#888888',['#000000','#777777','#ffffff'],4.5),/no shared accessible ink/);
});
test('editing accent rederives dependent states, retains other authored colors and produces valid material roles',()=>{
 const {theme,parent}=fixture();
 const original=structuredClone(theme);
 const edited=editPalette(theme,parent,{'--primary':'#d28aff'});
 assert.equal(edited.tokens['--primary'],'#d28aff');
 assert.equal(edited.previewTokens['--warning'],parent['--warning']);
 assert.equal(edited.previewTokens['--meter_fg_nom'],'#d28aff');
 assert.notEqual(edited.previewTokens['--primary_light'],parent['--primary_light']);
 const vars=new Map(Object.entries(edited.previewTokens));
 for(const [role,,surfaces,min] of LEGIBILITY_ROLES)
  for(const surface of surfaces)assert.ok(contrast(resolveAlias(vars,role),flattenSurface(vars,surface))>=min,role);
 assert.deepEqual(theme,original);
 assert.throws(()=>editPalette(theme,parent,{'--arbitrary':'#ffffff'}),/Unknown palette role/);
 assert.throws(()=>editPalette(theme,parent,{'--primary':'red'}),/hex/);
});
test('background edits preserve related surface ordering and undo restores exact snapshots',()=>{
 const {theme,parent}=fixture();
 const one=editPalette(theme,parent,{'--bg_base':'#252d40'});
 assert.equal(readPaletteRoles(one.previewTokens)['--bg_base'],'#252d40');
 assert.notEqual(one.previewTokens['--bg_preview'],parent['--bg_preview']);
 const two=editPalette(one,parent,{'--danger':'#f090a0'});
 const history=createPaletteHistory(theme);
 history.push(one); history.push(two);
 assert.deepEqual(history.undo(),one);
 assert.deepEqual(history.undo(),theme);
 assert.equal(history.canUndo,false);
 history.push(two); assert.deepEqual(history.reset(),theme);
});

test('every curated palette can repair its actual per-surface ink and still generate perceptual material',()=>{
 let count=0;
 for(const [file] of catalog){
  if(!file.endsWith('.ovt'))continue;
  const {theme,parent}=fixture(file);
  const repaired=editPalette(theme,parent);
  assert.ok(paletteContrast(repaired.previewTokens)>=4.5,file);
  const vars=new Map(Object.entries(repaired.previewTokens));
  for(const [role,,surfaces,min] of LEGIBILITY_ROLES)
   for(const surface of surfaces)assert.ok(contrast(resolveAlias(vars,role),flattenSurface(vars,surface))>=min,file+' '+role);
  assert.doesNotThrow(()=>materialPreviewTokens({...repaired.previewTokens,_dark:theme.dark},'perceptual'),file);
  for(const key of ['--bg_base','--primary','--warning','--danger','--success'])
   assert.equal(repaired.previewTokens[key],parent[key],file+' '+key);
  count++;
 }
 assert.equal(count,196);
});
