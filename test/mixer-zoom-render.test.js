import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { neumorphicBundle } from '../scripts/neumorphic-base.mjs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const python = process.env.COLORWAY_QT_PYTHON || '/usr/bin/python3';
const available = spawnSync(python, ['-c', 'import PyQt6.QtWidgets']).status === 0;
const probe = (base, variant, checks, ancestors = [], obsPadding = 1, obsFontScale = 10) => spawnSync(python,
  [fileURLToPath(new URL('test/helpers/qss-probe.py', root))], {
    input: JSON.stringify({ base, variant, checks, ancestors, root: fileURLToPath(root), obsPadding, obsFontScale }),
    encoding: 'utf8', timeout: 15000, env: { ...process.env, QT_QPA_PLATFORM: 'offscreen' },
  });

for (const file of [null, 'Colorway-90sAnime.ovt', 'Colorway-Fairyfloss.ovt', 'Colorway-CatppuccinLatte-Blue.ovt']) {
  for (const check of ['mixer', 'zoom']) {
    test(`Qt renders readable ${check} glyphs and distinct native states: ${file || 'base'}`, { skip: !available }, () => {
      const result = probe(read('themes/Colorway.obt'), file ? read('themes/' + file) : '', [check]);
      assert.equal(result.status, 0, result.stderr + '\n' + result.stdout);
    });
  }
}

test('mixer/zoom render probes reject dark fallback icons and fractional-pixel zoom paths', { skip: !available }, () => {
  for (const [check, rule, message] of [
    ['mixer', 'QPushButton.btn-mute { icon: url(theme:icons/colorway/mingcute/selected/volume-high.svg); }', 'mixer glyph'],
    ['mixer', 'QPushButton.btn-monitor:checked { icon: var(--cw_icon_headphone_off_base); }', 'mixer glyph'],
    ['mixer', 'QPushButton.btn-mute.mute-warning { icon: var(--cw_mixer_muted); }', 'mixer glyph'],
    ['zoom', 'QPushButton#previewZoomInButton { icon: var(--cw_icon_plus_base); }', 'zoom opaque strokes'],
  ]) {
    const result = probe(read('themes/Colorway.obt') + '\n' + rule, '', [check]);
    assert.notEqual(result.status, 0, 'probe accepted ' + rule);
    assert.match(result.stderr, new RegExp(message));
  }
});

for (const file of ['CatppuccinMacchiato-Rosewater', 'CatppuccinLatte-Blue']) {
  test('Neumorphic preserves native mixer glyphs in every enabled state: ' + file, { skip: !available }, () => {
    const bundle = neumorphicBundle();
    const result = probe(read('themes/Colorway.obt'), bundle.get('Colorway-Neumorphic-' + file + '.ovt'),
      ['mixer'], [bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status, 0, result.stderr + '\n' + result.stdout);
  });
}

for (const file of ['BerryNebula','CatppuccinLatte-Blue']) {
  test('Neumorphic multiline content retains planar focus treatment: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['multiline-focus'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['Nord','CatppuccinLatte-Blue']) {
  test('Neumorphic selected row retains shading during focus and hover: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['material-row-focus'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['Nord','CatppuccinLatte-Blue']) {
  test('Neumorphic selected tab retains relief under keyboard focus: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['material-tab-focus'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['Nord','CatppuccinLatte-Blue','Hydrangea11']) {
  for(const perceptual of [false,true])test('Neumorphic full tab caps and stable geometry: '+file+' '+perceptual,{skip:!available},()=>{
    const bundle=neumorphicBundle(undefined,{perceptual});
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+(perceptual?'-Perceptual':'')+'.ovt'),
      ['material-tab-caps'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['NOPAL12','DevilsMachine','CatppuccinLatte-Blue']) {
  test('Neumorphic real Qt rail and slider pixels remain distinguishable: ' + file, {skip: !available}, () => {
    const bundle = neumorphicBundle();
    const result = probe(read('themes/Colorway.obt'), bundle.get('Colorway-Neumorphic-' + file + '.ovt'),
      ['material-rails'], [bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status, 0, result.stderr + '\n' + result.stdout);
  });
}

for (const file of ['CatppuccinMacchiato-Rosewater','CatppuccinLatte-Blue','NOPAL12']) {
  test('Neumorphic relief remains through hover, neutral press and focused input: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['material-interactions'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['CatppuccinMacchiato-Rosewater','CatppuccinLatte-Blue','NOPAL12']) {
  test('Neumorphic mixer dB values use readable ordinary text: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['material-mixer-text'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['CatppuccinMacchiato-Rosewater','CatppuccinLatte-Blue','NOPAL12']) {
  test('Checked material controls retain recessed hover and focus relief: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['material-checked'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['90sAnime','KickDark','CatppuccinLatte-Blue']) {
  test('Compact buttons preserve consistent material, hover and keyboard focus: '+file,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-'+file+'.ovt'),
      ['compact-button-material'],[bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const character of ['Umbreon','Espeon','Vaporeon','Flareon','Leafeon','Glaceon','Jolteon','Sylveon','Gengar','Suicune']) {
  test('Pokémon Neumorphic native controls retain material and semantic glyph states: '+character,{skip:!available},()=>{
    const bundle=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),bundle.get('Colorway-Neumorphic-Pokemon-'+character+'.ovt'),
      ['mixer','zoom','compact-button-material','material-interactions','material-checked','material-rails'],
      [bundle.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for (const file of ['Kanagawa','90sAnime','Pokemon-Espeon']) {
  test('Neumorphic steppers retain compact clickable housing and glyphs: '+file,{skip:!available},()=>{
    const b=neumorphicBundle();
    const result=probe(read('themes/Colorway.obt'),b.get('Colorway-Neumorphic-'+file+'.ovt'),['spinbox-housing','control-polish'],[b.get('Colorway-Neumorphic.obt')]);
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  });
}

for(const file of ['Kanagawa','CatppuccinLatte-Blue']){
  test('Standalone buttons have round ends in regular and Neumorphic Qt: '+file,{skip:!available},()=>{
    const base=read('themes/Colorway.obt');
    const bundle=neumorphicBundle();
    for(const [variant,ancestors] of [[read('themes/Colorway-'+file+'.ovt'),[]],[bundle.get('Colorway-Neumorphic-'+file+'.ovt'),[bundle.get('Colorway-Neumorphic.obt')]]]){
      const result=probe(base,variant,['button-capsule'],ancestors);
      assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
    }
  });
}

for(const file of ['Hydrangea11','CatppuccinLatte-Blue']){
  test('Compact icon-only tab actions have rounded corners: '+file,{skip:!available},()=>{
    const base=read('themes/Colorway.obt');
    const bundle=neumorphicBundle();
    for(const [variant,ancestors] of [[read('themes/Colorway-'+file+'.ovt'),[]],[bundle.get('Colorway-Neumorphic-'+file+'.ovt'),[bundle.get('Colorway-Neumorphic.obt')]]]){
      const result=probe(base,variant,['compact-tab-actions'],ancestors);
      assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
    }
  });
}

for(const file of ['OsakaJade','Silkpukian24']){
  test('Regular tool buttons maintain proportions at narrow/wide widths: '+file,{skip:!available},()=>{
    const base=read('themes/Colorway.obt');
    const bundle=neumorphicBundle(undefined,{perceptual:true});
    for(const [variant,ancestors] of [[read('themes/Colorway-'+file+'.ovt'),[]],
      [bundle.get('Colorway-Neumorphic-'+file+'-Perceptual.ovt'),[bundle.get('Colorway-Neumorphic.obt')]]]){
      for(const [padding,font] of [[.25,8],[2,10],[4,10],[6,10],[4,14]]){
        const result=probe(base,variant,['tool-button-proportion'],ancestors,padding,font);
        assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
      }
    }
  });
}
