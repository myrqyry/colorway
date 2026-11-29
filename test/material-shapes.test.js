import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseOVT} from '../src/theme-loader.js';
import {materialBase} from '../scripts/neumorphic-base.mjs';
const base=readFileSync(new URL('../themes/Colorway.obt',import.meta.url),'utf8');
test('shared shape roles carry into the independent Neumorphic base',()=>{
 const normal=parseOVT(base).vars, tactile=parseOVT(materialBase()).vars;
 for(const [role,value] of Object.entries({xs:'4px',sm:'8px',md:'9px',lg:'16px',panel:'12px'})){
   assert.equal(normal['--shape_'+role],value);
   assert.equal(tactile['--shape_'+role],value);
 }
 for(const source of [base,materialBase()]){
   assert.match(source,/QMenu,\s*QMenu > QMenu\s*\{[^}]*border-radius:\s*var\(--shape_panel\)/);
   assert.match(source,/QDockWidget::title\s*\{[^}]*border-top-left-radius:\s*var\(--shape_sm\)/);
 }
});
