import test from 'node:test';
import assert from 'node:assert/strict';
import {hexToOklch,oklchToHex,mixColor,compositeOver,perceptualDistance} from '../src/perceptual-color.js';
import {assignRoles} from '../src/theme-workbench.js';
import {contrast} from '../scripts/theme-state-tokens.mjs';

const angular=(a,b)=>Math.abs(((a-b+540)%360)-180);
test('reference primaries and neutral roundtrips',()=>{
  const red=hexToOklch('#ff0000');
  assert.ok(Math.abs(red.L-.62795536)<1e-6);
  assert.ok(Math.abs(red.C-.2576833)<1e-6);
  assert.ok(angular(red.h,29.233885)<1e-5);
  for(const r of [0,17,64,128,192,255])
    for(const g of [0,17,64,128,192,255])
      for(const b of [0,17,64,128,192,255]){
        const hex='#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join('');
        const {L,C,h}=hexToOklch(hex);
        assert.equal(oklchToHex(L,C,h),hex);
      }
});
test('out-of-gamut color retains intended lightness and hue',()=>{
  for(const h of [15,60,130,195,260,320]){
    const c=hexToOklch(oklchToHex(.72,.40,h));
    assert.ok(Math.abs(c.L-.72)<.003,JSON.stringify(c));
    assert.ok(angular(c.h,h)<1.8,JSON.stringify(c));
    assert.ok(c.C>0 && c.C<.40);
  }
  assert.equal(oklchToHex(0,.3,120),'#000000');
  assert.equal(oklchToHex(1,.3,120),'#ffffff');
});
test('explicit interpolation and alpha compositing contracts',()=>{
  assert.equal(mixColor('#000000','#ffffff',.5,'srgb'),'#808080');
  assert.equal(mixColor('#000000','#ffffff',.5,'linear'),'#bcbcbc');
  assert.equal(mixColor('#000000','#ffffff',.5,'oklab'),'#636363');
  assert.equal(mixColor('#ff0000','#0000ff',0,'oklab'),'#ff0000');
  assert.equal(compositeOver('#ff000000','#00ff0000','linear'),'#00000000');
  assert.equal(compositeOver('#ff000080','#0000ffff','srgb'),'#80007fff');
  assert.equal(compositeOver('#ffffff80','#000000ff','linear'),'#bcbcbcff');
  assert.equal(compositeOver('#ff0000ff','#0000ff80','srgb'),'#ff0000ff');
  assert.equal(perceptualDistance('#ffffff','#ffffff'),0);
  assert.equal(perceptualDistance('#ff0000','#0000ff'),perceptualDistance('#0000ff','#ff0000'));
  assert.throws(()=>mixColor('#000000','#ffffff',NaN),/finite/i);
  assert.throws(()=>hexToOklch('#wrong'),/hex/i);
  assert.throws(()=>oklchToHex(.5,Infinity,0),/finite/i);
  assert.throws(()=>mixColor('#000000','#ffffff',.5,'unknown'),/space/i);
});
test('generated palettes retain contrast after gamut mapping',()=>{
  for(const colors of [['#000001','#00ffff','#ffffff'],['#fffefa','#f900ff','#c2c2c2'],['#333333','#ff0000','#777777']]){
    const t=assignRoles(colors,'Gamut probe').tokens;
    for(const k of ['--bg_base','--bg_hover','--button_bg','--input_bg'])
      assert.ok(contrast(t['--text'],t[k])>=4.5);
    assert.ok(contrast(t['--text_inverse'],t['--primary'])>=4.5);
    assert.ok(contrast(t['--primary'],t['--bg_base'])>=3);
  }
});
