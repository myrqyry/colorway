import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {PATTERNS} from '../src/theme-catalog.js';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const names=['clouded-paper','mineral-veins','cellular-suede'];
test('procedural tiles are portable monochrome low-opacity artwork in both catalogs',()=>{
  const shapes=new Set();
  for(const name of names){
    const file=name+'.svg',source=read('patterns/'+file);
    assert.ok(PATTERNS.some(p=>p.file===file));
    assert.equal(read('public/patterns/'+file),source);
    assert.ok(JSON.parse(read('public/theme-assets.json')).includes('patterns/'+file));
    assert.match(read('obs-companion/colorway-patterns.lua'),new RegExp('file = "'+file+'"'));
    assert.equal([...source.matchAll(/fill="(#[0-9a-f]{6})"/g)].every(m=>m[1]==='#908caa'),true);
    const alpha=[...source.matchAll(/fill-opacity="([0-9.]+)"/g)].map(m=>Number(m[1]));
    assert.ok(alpha.length>=3&&alpha.every(a=>a>0&&a<=.12));
    assert.match(source,/width="64" height="64" viewBox="0 0 64 64"/);
    assert.doesNotMatch(source,/<(?:image|filter|script|foreignObject)\b|href=/);
    assert.ok(source.length<24000);
    shapes.add(source.replace(/<!--.*?-->/g,''));
  }
  assert.equal(shapes.size,3);
});
test('every authored pattern has a byte-identical public mirror and catalog entry',()=>{
  const source=readdirSync(new URL('../patterns/',import.meta.url)).filter(f=>f.endsWith('.svg')).sort();
  const mirror=readdirSync(new URL('../public/patterns/',import.meta.url)).filter(f=>f.endsWith('.svg')).sort();
  assert.deepEqual(mirror,source);
  assert.deepEqual(PATTERNS.map(p=>p.file).sort(),source);
  for(const file of source)assert.equal(read('patterns/'+file),read('public/patterns/'+file),file);
});
