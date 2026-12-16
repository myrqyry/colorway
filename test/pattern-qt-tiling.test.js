import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const base = readFileSync(new URL('themes/Colorway.obt', root), 'utf8');
const python = process.env.COLORWAY_QT_PYTHON || '/usr/bin/python3';
const qtAvailable = spawnSync(python, ['-c', 'import PyQt6.QtSvg, PyQt6.QtWidgets'], { encoding: 'utf8' }).status === 0;

test('OBS repeating SVG pattern QSS does not disable Qt tiling', () => {
  const qss = base.replace(/\/\*[\s\S]*?\*\//g, '');
  const patternRules = [...qss.matchAll(/([^{}]+)\{([^{}]*background-image:\s*var\(--cw_texture_(?:workspace|settings|filters)\)[^{}]*)\}/g)];
  assert.ok(patternRules.length >= 3, 'Decorative background and Settings page must retain tiling');
  for (const [full, selector, declarations] of patternRules) {
    assert.doesNotMatch(declarations, /background-repeat\s*:/, selector.trim());
  }
});

test('patterns decorate structural surfaces, not dense lists, tree data, or dock contents', () => {
  const qss = base.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = [...qss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,selector,style]) => ({selector: selector.trim(), style}));
  const rulesFor = (name) => blocks.filter(({selector}) => selector.split(',').some(part => part.trim() === name));
  for (const name of ['OBSBasic > QWidget', 'OBSBasicSettings QScrollArea > QWidget > QWidget']) {
    assert.ok(rulesFor(name).some(({style}) => /background-image:\s*var\(--cw_texture_(?:workspace|settings|filters)\)/.test(style)), name + ' lost decorative texture');
  }
  for (const name of ['SceneTree', 'SourceTree', 'QListWidget', 'QTreeView', 'QTableView',
    'OBSBasicFilters QListWidget', 'QAbstractItemView',
    'OBSDock > QWidget']) {
    assert.ok(rulesFor(name).length, name + ' is missing from the theme');
    for (const {style} of rulesFor(name))
      assert.doesNotMatch(style, /background-image:\s*var\(--cw_texture_(?:workspace|settings|filters)\)/, name + ' must have a calm readable content surface');
  }
});

test('Settings outer shell keeps the decorative pattern, navigation sidebar stays readable', () => {
  const qss = base.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...qss.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const exact = (selector) => rules.filter(([, selectors]) => selectors.split(',').some((x) => x.trim() === selector)).map(([, , body]) => body);
  const shell = exact('OBSBasicSettings');
  assert.ok(shell.length, 'native Settings shell rule exists');
  const lastShell = shell.at(-1);
  assert.match(lastShell, /background-image:\s*var\(--cw_texture_(?:workspace|settings|filters)\)/, 'final Settings rule must retain the image');
  assert.match(lastShell, /background-color:\s*var\(--bg_window\)/, 'final Settings rule must supply theme color');
  const navigation = exact('OBSBasicSettings QListWidget').join('\n');
  assert.doesNotMatch(navigation, /background-image:\s*var\(--cw_texture_(?:workspace|settings|filters)\)/, 'Settings sidebar pattern removed for a calm readable surface');
  assert.doesNotMatch(navigation, /background-repeat\s*:/, 'Qt does not support CSS pattern tiling override');
});

test('real Qt paints contrasting pixels from the explicitly chosen Diagonal pattern SVG', { skip: !qtAvailable }, () => {
  const result = spawnSync(python,
    [fileURLToPath(new URL('test/helpers/pattern-render-probe.py', root))], {
      input: JSON.stringify({ base, root: fileURLToPath(root), pattern: 'diagonal.svg' }),
      encoding: 'utf8', timeout: 15000,
      env: { ...process.env, QT_QPA_PLATFORM: 'offscreen' },
    });
  assert.equal(result.status, 0, result.stderr + '\n' + result.stdout);
  assert.equal(JSON.parse(result.stdout).qt, 'passed');
});

const newTextures=['micro-perforation','carbon-weave','fine-grid','circuit-traces','honeycomb','pinstripe','scallop','silk-wave','scanline','crosshatch','clouded-paper','mineral-veins','cellular-suede'];
test('new surface textures are catalogued, mirrored and render as transparent native tiles', {skip: !qtAvailable},()=>{
  for(const id of newTextures){
    const file=id+'.svg';
    const source=readFileSync(new URL('patterns/'+file,root),'utf8');
    assert.equal(readFileSync(new URL('public/patterns/'+file,root),'utf8'),source);
    const result=spawnSync(python,[fileURLToPath(new URL('test/helpers/pattern-render-probe.py',root))],{
      input:JSON.stringify({base,root:fileURLToPath(root),pattern:file,period:['clouded-paper','mineral-veins','cellular-suede'].includes(id)?64:0}),encoding:'utf8',timeout:15000,
      env:{...process.env,QT_QPA_PLATFORM:'offscreen'}
    });
    assert.equal(result.status,0,file+': '+result.stderr+result.stdout);
  }
});
