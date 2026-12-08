import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/theme-catalog.js';
import { getThemeCategory, filterThemeCatalog } from '../src/theme-categories.js';
import { parseOVT } from '../src/theme-loader.js';
import { referenceCatalog, themeLayers } from '../scripts/build-qt-reference-atlas.mjs';
import { neumorphicBundle } from '../scripts/neumorphic-base.mjs';
import { contrast, resolveAlias } from '../scripts/theme-state-tokens.mjs';

const expected=['Umbreon','Espeon','Vaporeon','Flareon','Leafeon','Glaceon','Jolteon','Sylveon','Gengar','Suicune','ShinyDratini','ShinyAzurill','Butterfree','ShinyTeddiursa','Milotic','Mewtwo','Togepi','Venusaur','Sableye','Spiritomb','ShinyLapras'];
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Pokémon collection has twenty-one named character-inspired palettes in its own category',()=>{
  const entries=filterThemeCatalog(THEMES,{category:'pokemon'});
  assert.equal(entries.length,expected.length);
  const catalog=referenceCatalog(),bundle=neumorphicBundle(catalog);
  const provenance=JSON.parse(read('data/theme-provenance.json')).themes;
  let light=0,dark=0;
  const distinct=new Set();
  for(const character of expected){
    const file='Colorway-Pokemon-'+character+'.ovt';
    const entry=entries.find(t=>t.file===file);
    assert.ok(entry,file);
    assert.equal(getThemeCategory(file),'pokemon');
    const src=read('themes/'+file);
    assert.equal(src,read('public/themes/'+file));
    assert.match(src,/Colorway authored palette snapshot/);
    assert.match(provenance[file].note,/not an official/i);
    assert.equal(provenance[file].relation,'inspired');
    const meta=parseOVT(src).meta;
    meta._dark?dark++:light++;
    const vars=new Map(themeLayers(catalog,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)));
    const color=k=>resolveAlias(vars,'--'+k);
    distinct.add(color('bg_base')+' '+color('primary'));
    for(const [ink,bg] of [['text','bg_base'],['on_panel','bg_dock'],['on_button','button_bg'],['on_input','input_bg'],['on_button','button_bg_hover'],['on_list_selected','list_item_bg_selected']]){
      assert.ok(contrast(color(ink),color(bg))>=4.5,file+' '+ink+'/'+bg);
    }
    const material=bundle.get('Colorway-Neumorphic-Pokemon-'+character+'.ovt');
    assert.ok(material,file+' missing Neumorphic companion');
    assert.equal(parseOVT(material).meta._dark,meta._dark);
  }
  assert.equal(distinct.size,expected.length);
  assert.ok(light>=3&&dark>=3);
});
