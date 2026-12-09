import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceCatalog,themeLayers} from '../scripts/build-qt-reference-atlas.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {resolveAlias,contrast,flattenSurface} from '../scripts/theme-state-tokens.mjs';

// Values checked against the local tm-themes source definitions; retain
// the existing OBS accents and geometry, not a wholesale editor port.
const expected={
 Nord:'#a3be8c', Monokai:'#86b42b', Dracula:'#50fa7b',
 NightOwl:'#9ccc65', OneDark:'#8cc265', Tokyonight:'#73daca',
 Synthwave84:'#72f1b8', Vesper:'#99ffe4', SolarizedDark:'#859900',
 Ayu:'#7fd962',
};
const catalog=referenceCatalog();
const varsFor=file=>new Map(themeLayers(catalog,'Colorway-'+file+'.ovt').flatMap(layer=>Object.entries(parseOVT(layer.source).vars)));
test('source-specific success colors do not fall through to generic Colorway green',()=>{
 for(const [name,value] of Object.entries(expected)){
   const vars=varsFor(name);
   assert.equal(resolveAlias(vars,'--success').toLowerCase(),value,name);
   assert.ok(contrast(resolveAlias(vars,'--on_status_success'),flattenSurface(vars,'--bg_dock'))>=4.5,name);
   assert.ok(contrast(resolveAlias(vars,'--on_mixer_monitor'),flattenSurface(vars,'--bg_base'))>=3,name);
 }
});
test('Nord structural surfaces stay in its blue-gray Polar Night ladder',()=>{
 const vars=varsFor('Nord');
 for(const [key,value] of Object.entries({'--bg_preview':'#3b4252','--input_bg':'#3b4252','--bg_hover':'#434c5e','--input_bg_hover':'#434c5e','--button_bg_hover':'#434c5e','--list_item_bg_hover':'#434c5e','--border_color':'#434c5e','--input_border':'#434c5e','--primary':'#88c0d0','--bg_base':'#2e3440'})){
   assert.equal(resolveAlias(vars,key).toLowerCase(),value,key);
 }
});
