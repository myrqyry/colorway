import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceCatalog,themeLayers} from '../scripts/build-qt-reference-atlas.mjs';
import {neumorphicBundle} from '../scripts/neumorphic-base.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {materialPreviewTokens} from '../src/material-roles.js';
import {assignRoles,adaptColorwayImport} from '../src/theme-workbench.js';

test('live material roles match the native generator across the entire catalog in both finishes',()=>{
 const catalog=referenceCatalog();
 for(const [finish,perceptual] of [['neumorphic',false],['perceptual',true]]){
  const bundle=neumorphicBundle(catalog,{perceptual});
  for(const [file] of catalog){
   if(!file.endsWith('.ovt'))continue;
   const layers=themeLayers(catalog,file).map(t=>parseOVT(t.source));
   const input={...Object.assign({},...layers.map(l=>l.vars)),_dark:layers.at(-1).meta._dark};
   const native=parseOVT(bundle.get(file.replace('Colorway-','Colorway-Neumorphic-').replace(/\.ovt$/,perceptual?'-Perceptual.ovt':'.ovt'))).vars;
   const expected=Object.fromEntries(Object.entries(native).filter(([k])=>k.startsWith('--cw_soft_')));
   assert.deepEqual(materialPreviewTokens(input,finish),expected,file);
  }
 }
});
test('standard finish clears derived roles; incomplete palettes fail explicitly; generated palettes work without mutation',()=>{
 assert.deepEqual(materialPreviewTokens({},'standard'),{});
 assert.throws(()=>materialPreviewTokens({},'perceptual'),/missing state token/);
 const parent=parseOVT(referenceCatalog().get('Colorway.obt').source).vars;
 const generated=adaptColorwayImport(assignRoles(['#151923','#e476a1','#a6dac3'],'Photo'),parent);
 const input={...generated.previewTokens,_dark:generated.dark};
 const before=structuredClone(input);
 const roles=materialPreviewTokens(input,'perceptual');
 assert.match(roles['--cw_soft_raisedLight'],/^#[0-9a-f]{6}$/);
 assert.deepEqual(input,before);
});
