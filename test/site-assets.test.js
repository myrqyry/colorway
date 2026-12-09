import test from 'node:test';
import assert from 'node:assert/strict';
import {siteAsset} from '../src/site-assets.js';

test('public assets work under both root hosting and a repository Pages prefix',()=>{
 for(const path of ['themes/Colorway.obt','/icons/colorway/mingcute/normal/eye.svg','patterns/pattern.svg','theme-assets.json']){
  assert.equal(siteAsset(path,'/'),'/'+path.replace(/^\//,''));
  assert.equal(siteAsset(path,'/colorway/'),'/colorway/'+path.replace(/^\//,''));
 }
});
