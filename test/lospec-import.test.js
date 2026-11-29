import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { assignRoles, lospecSlugFromUrl, fromLospecPalette } from '../src/theme-workbench.js';

// Moonside-8 palette from Lospec: 8 colors, pixel-art palette
const MOONSIDE_8 = [
  '#0f0518', '#36275b', '#505a96', '#7387c6',
  '#93b0da', '#b4cbdc', '#d2e0e0', '#efe8d8',
];

test('lospecSlugFromUrl extracts slug from full URL', () => {
  assert.equal(lospecSlugFromUrl('https://lospec.com/palette-list/moonside-8'), 'moonside-8');
  assert.equal(lospecSlugFromUrl('https://lospec.com/palette-list/moonside-8?foo=bar'), 'moonside-8');
  assert.equal(lospecSlugFromUrl('moonside-8'), 'moonside-8');
  assert.equal(lospecSlugFromUrl(''), null);
  assert.equal(lospecSlugFromUrl('   '), null);
});

describe('assignRoles', () => {
  test('returns null for fewer than 2 colors', () => {
    assert.equal(assignRoles(['#ff0000'], 'test'), null);
    assert.equal(assignRoles([], 'test'), null);
  });

  test('returns a normalized theme with all core tokens for moonside-8', () => {
    const theme = assignRoles(MOONSIDE_8, 'Moonside-8');
    assert.ok(theme);
    assert.equal(theme.name, 'Moonside-8');
    assert.equal(theme.author, 'Lospec');
    assert.equal(theme.extendsId, 'com.myrqyry.Colorway');
    assert.match(theme.id, /^com\.myrqyry\.Colorway\.moonside/);

    // Verify all required keys are present
    const required = [
      '--bg_window', '--bg_base', '--bg_dock', '--bg_preview', '--bg_hover',
      '--text', '--text_light', '--text_muted', '--text_inactive', '--text_disabled', '--text_inverse',
      '--primary', '--primary_light', '--primary_lighter', '--primary_dark', '--primary_darker',
      '--input_bg', '--input_bg_hover', '--input_border', '--input_border_hover',
      '--button_bg', '--button_bg_hover', '--button_bg_disabled',
      '--list_item_bg_hover', '--border_color', '--ico', '--ico_selected',
      '--warning', '--danger', '--success',
    ];
    for (const key of required) {
      assert.ok(theme.tokens[key], `missing token ${key}`);
      assert.match(theme.tokens[key], /^#/, `${key} is not a hex color: ${theme.tokens[key]}`);
    }
  });

  test('produces a dark theme for moonside-8 (which has very dark colors)', () => {
    const theme = assignRoles(MOONSIDE_8, 'test');
    assert.equal(theme.dark, true);
  });

  test('generates distinct background/text/accent values', () => {
    const theme = assignRoles(MOONSIDE_8, 'test');
    assert.notEqual(theme.tokens['--bg_base'], theme.tokens['--text']);
    assert.notEqual(theme.tokens['--bg_base'], theme.tokens['--primary']);
  });
});

test('fromLospecPalette fetches and assigns from live API', { timeout: 15000, skip: 'requires network' }, async () => {
  const theme = await fromLospecPalette('nintendo-entertainment-system');
  assert.ok(theme);
  assert.ok(theme.tokens['--bg_base']);
  assert.ok(theme.tokens['--text']);
  assert.ok(theme.tokens['--primary']);
});

test('sparse and low-contrast palettes export complete readable Colorway states without missing icon assets', async () => {
  const {readFileSync, existsSync} = await import('node:fs');
  const {parseOVT} = await import('../src/theme-loader.js');
  const {serializeOVT} = await import('../src/theme-workbench.js');
  const {LEGIBILITY_ROLES} = await import('../scripts/theme-state-tokens.mjs');
  const base = parseOVT(readFileSync(new URL('../themes/Colorway.obt', import.meta.url),'utf8')).vars;
  const luminance = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const ratio = (a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  const samples = [
    MOONSIDE_8, ['#111111','#eeeeee','#e75d7a'], ['#ffffff','#e2e2e2','#c1c1c1'],
    ['#333333','#555555','#777777'], ['#ff0000','#0000ff'], ['#222222','#dddddd'],
    ['#998877','#aa9988','#bbaa99'], ['#000000','#000001'], ['#ffffff','#fffffe'],
    ['#4b5031','#55563f','#67664d'], ['#ff00ff','#00ff00'], ['#777777','#888888']
  ];
  for (const colors of samples) {
    const theme = assignRoles(colors, 'Edge Case');
    const variant = parseOVT(serializeOVT(theme)).vars;
    const map = {...base,...variant};
    const get = key => {
      assert.ok(map[key], key);
      const alias = map[key].match(/^var\((--[\w-]+)\)$/);
      return alias ? get(alias[1]) : map[key];
    };
    const pairs = [
      ...LEGIBILITY_ROLES.flatMap(([fg,,bgs,min])=>bgs.map(bg=>[fg,bg,min])),
      ...['window','base','dock','preview','hover'].map(s=>['--text','--bg_'+s,4.5]),
      ...['input_bg','input_bg_hover','input_bg_focus','button_bg','button_bg_hover'].map(s=>['--text','--'+s,4.5]),
      ['--text_inverse','--primary',4.5],['--primary','--bg_base',3],
      ['--on_primary','--primary',4.5],['--on_primary_hover','--primary_light',4.5],
      ...['nom','war','err'].map(s=>['--cw_meter_fill_'+s,'--cw_meter_track_'+s,3])
    ];
    for (const [fg,bg,min] of pairs) {
      assert.ok(ratio(get(fg),get(bg))>=min, colors.join(',')+' '+fg+'/'+bg);
      if(fg.startsWith('--on_')||fg.startsWith('--cw_meter_')) assert.ok(variant[fg], 'derived token missing from exported variant: '+fg);
    }
    for (const [key,value] of Object.entries(variant)) {
      const match = value.match(/^url\(theme:([^)]*)\)$/);
      if (!match) continue;
      assert.ok(existsSync(new URL('../'+match[1],import.meta.url)),key+': '+value);
    }
    assert.ok(variant['--cw_mixer_muted']);
    assert.notEqual(variant['--danger'],variant['--success']);
    assert.notEqual(variant['--warning'],variant['--danger']);
  }
});

test('generated palettes tolerate 1000 deterministic mixed-hue and two-color seeds', async () => {
  const {contrast, LEGIBILITY_ROLES, resolveAlias} = await import('../scripts/theme-state-tokens.mjs');
  let seed = 20261129;
  const next = () => (seed = (1664525 * seed + 1013904223) >>> 0);
  for (let i = 0; i < 1000; i++) {
    const colors = Array.from({length: 2 + i % 8}, () => '#' + (next() >>> 8).toString(16).padStart(6,'0'));
    const theme = assignRoles(colors, 'Stress');
    const vars = new Map(Object.entries(theme.tokens));
    for (const [fg,,surfaces,min] of LEGIBILITY_ROLES) {
      for (const bg of surfaces) {
        assert.ok(contrast(resolveAlias(vars,fg),resolveAlias(vars,bg)) >= min, colors.join(',')+' '+fg);
      }
    }
    assert.ok(contrast(theme.tokens['--primary'],theme.tokens['--bg_base']) >= 3);
    assert.equal(new Set(['--danger','--warning','--success'].map(k=>theme.tokens[k])).size,3);
  }
});

test('Lospec fetch prepares the same inherited preview and native variant without a live network dependency', async t => {
  const {readFileSync} = await import('node:fs');
  const {previewThemeTokens} = await import('../src/theme-workbench.js');
  const requested = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requested.push(url);
    if (url === 'https://lospec.com/palette-list/test.json') return new Response(JSON.stringify({name:'Mock palette', colors:['ffffff','e2e2e2','c1c1c1']}));
    if (url === '/themes/Colorway.obt') return new Response(readFileSync(new URL('../themes/Colorway.obt',import.meta.url),'utf8'));
    if (url === '/theme-assets.json') return new Response(readFileSync(new URL('../public/theme-assets.json',import.meta.url),'utf8'));
    throw Error('Unexpected fetch: '+url);
  });
  const theme = await fromLospecPalette('test');
  const preview = previewThemeTokens(theme);
  assert.equal(preview['--shape_full'],'999px');
  assert.equal(theme.tokens['--shape_full'],undefined);
  assert.equal(preview['--on_button'],theme.tokens['--on_button']);
  assert.equal(preview._dark,false);
  assert.equal(requested.length,3);
});
