import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseOVT} from '../src/theme-loader.js';
import {resolveAlias} from '../scripts/theme-state-tokens.mjs';
const base=readFileSync('themes/Colorway.obt','utf8');
test('standalone texture roles explicitly inherit or disable independently',()=>{
 const vars=new Map(Object.entries(parseOVT(base).vars));
 for(const role of ['workspace','settings','filters','dock-headers','dock-bodies','buttons','inputs','selected-rows','status-bar']){
   assert.ok(base.includes('/* aftermarket-surface:'+role+' */ background-image:'),role);
   const val=resolveAlias(vars,'--cw_texture_'+role.replaceAll('-','_'));
   assert.equal(val,['workspace','settings','filters'].includes(role)?'url(theme:patterns/pattern.svg)':'none',role);
 }
});

test('regular push and tool button rules expose the same texture slot',()=>{
  for(const selector of ['QPushButton','QPushButton:hover','QToolButton,\n.btn-tool']){
    const a=base.indexOf('\n '+selector+' {');
    assert.ok(a>=0,selector);
    assert.match(base.slice(a,base.indexOf('}',a)),/aftermarket-surface:buttons/);
  }
});
