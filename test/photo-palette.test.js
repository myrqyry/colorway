import test from 'node:test';
import assert from 'node:assert/strict';
import {extractPhotoPalette,photoPaletteTheme} from '../src/photo-palette.js';
const rgba=(...colors)=>new Uint8ClampedArray(colors.flat());
test('palette extraction is deterministic and ignores transparent garbage RGB',()=>{
 const input=rgba([255,0,0,255],[255,0,0,255],[0,0,255,255],[0,255,0,0]);
 assert.deepEqual(extractPhotoPalette(input),['#ff0000','#0000ff']);
 assert.deepEqual(extractPhotoPalette(input),extractPhotoPalette(input));
});
test('alpha-weighted dominance and bounded diversity retain a rare contrasting color',()=>{
 const input=rgba(...Array(12).fill([210,180,160,255]),...Array(9).fill([208,182,160,20]),[20,40,100,255]);
 const colors=extractPhotoPalette(input,2);
 assert.equal(colors.length,2);assert.equal(colors[1],'#142864');
 assert.match(colors[0],/^#[0-9a-f]{6}$/);
});
test('flat-color photo gets an explicit generated contrast anchor for the theme, not a fictional sampled swatch',()=>{
 const colors=extractPhotoPalette(rgba([230,200,180,255]));
 assert.deepEqual(colors,['#e6c8b4']);
 const result=photoPaletteTheme(colors);
 assert.equal(result.anchor,'#171717');
 assert.equal(result.theme.author,'Local image');
 assert.ok(result.theme.tokens['--text']);assert.ok(result.theme.tokens['--primary']);
 assert.deepEqual(colors,['#e6c8b4']);
});
test('fully transparent and invalid pixel buffers fail clearly',()=>{
 assert.throws(()=>extractPhotoPalette(rgba([1,2,3,0])),/visible/i);
 assert.throws(()=>extractPhotoPalette(new Uint8Array(3)),/pixel/i);
 assert.throws(()=>extractPhotoPalette(new Uint8Array(4),99),/size/i);
});
test('equal-weight diversity prefers the more perceptually distinct swatch',()=>{
 const base=[112,112,112,255],red=[160,112,112,255],blue=[112,112,176,255];
 assert.deepEqual(extractPhotoPalette(rgba(base,base,base,red,blue),2),['#707070','#7070b0']);
});
