import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseOVT} from '../src/theme-loader.js';
import {contrast} from '../scripts/theme-state-tokens.mjs';
import {softTouchVariant} from '../scripts/soft-touch-material.mjs';
import {referenceCatalog,themeLayers} from '../scripts/build-qt-reference-atlas.mjs';

for (const file of ['Colorway-RosePine-Love.ovt','Colorway-RosePineDawn-Pine.ovt']) {
  test(file+' adds tactile roles without overriding original palette or geometry tokens', () => {
    const layers=themeLayers(referenceCatalog(),file);
    const original=parseOVT(layers.at(-1).source);
    const {source,roles}=softTouchVariant(file);
    const variant=parseOVT(source);
    assert.equal(variant.meta._dark,original.meta._dark);
    assert.equal(variant.meta._extends,layers.at(-1).id);
    assert.ok(Object.keys(variant.vars).every(k=>k.startsWith('--cw_soft_')));
    assert.ok(contrast(roles.raisedLight,roles.raisedDark)>1.08);
    assert.ok(contrast(roles.ink,roles.raisedLight)>=4.5);
    assert.ok(contrast(roles.ink,roles.raisedDark)>=4.5);
    assert.match(source,/colorway-soft-touch-v1/);
    assert.match(source,/QPushButton:pressed/);
    assert.match(source,/QLineEdit/);
    assert.match(source,/QSlider::handle/);
    assert.match(source,/QSlider::add-page:horizontal:enabled/);
    assert.match(source,/QSlider::sub-page:horizontal:enabled/);
    assert.match(source,/QSlider::groove:vertical:enabled/);
    assert.ok(contrast(roles.trackLight,roles.trackDark)>1.08);
    assert.ok(contrast(roles.signalLight,roles.signalDark)>1.04);
    assert.doesNotMatch(source,/\b(?:min-height|padding|margin|font-size)\s*:/);
    assert.equal(softTouchVariant(file).source,source);
  });
}

test('all curated palettes can generate legible opt-in materials',()=>{
  const catalog=referenceCatalog();
  for(const file of catalog.keys()){
    if(!file.endsWith('.ovt'))continue;
    const {roles}=softTouchVariant(file,catalog);
    for(const surface of [roles.raisedLight,roles.raisedMid,roles.raisedDark])
      assert.ok(contrast(roles.ink,surface)>=4.5,file+' button ink');
    for(const surface of [roles.wellLight,roles.wellMid,roles.wellDark])
      assert.ok(contrast(roles.inputInk,surface)>=4.5,file+' field ink');
  }
});

test('perceptual material shading is an opt-in variant, preserving legacy output',()=>{
  const file='Colorway-RosePine-Love.ovt', catalog=referenceCatalog();
  const legacy=softTouchVariant(file,catalog);
  const perceptual=softTouchVariant(file,catalog,{perceptual:true});
  assert.notEqual(perceptual.file,legacy.file);
  assert.notEqual(perceptual.id,legacy.id);
  assert.notEqual(perceptual.roles.rimLight,legacy.roles.rimLight);
  assert.equal(perceptual.roles.raisedMid,legacy.roles.raisedMid);
  assert.equal(softTouchVariant(file,catalog).source,legacy.source);
});
