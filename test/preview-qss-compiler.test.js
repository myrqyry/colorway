import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { compilePreviewCSS } from '../scripts/generate-preview-css.mjs';

const base = readFileSync(new URL('../themes/Colorway.obt', import.meta.url), 'utf8');
const declarations = (source, selector) => {
  const values = {};
  postcss.parse(source).walkRules(rule => {
    if (rule.selectors.includes(':where(:root[data-colorway-catalog]) ' + selector)) rule.walkDecls(d => {values[d.prop] = d.value;});
  });
  return values;
};

test('mapped browser controls derive their state declarations from actual QSS', () => {
  const css = compilePreviewCSS(base);
  assert.equal(declarations(css, '.demo-check input:checked')['background-color'], 'var(--bg_base)');
  assert.equal(declarations(css, '.demo-check input:checked')['background-image'], 'var(--checkbox_check_icon)');
  assert.equal(declarations(css, '.demo-radio input:checked').border, '3px solid var(--bg_base)');
  assert.equal(declarations(css, '.demo-input:focus').color, 'var(--on_input_focus)');
  for(const selector of ['.demo-input','.demo-select','.obs-sim-select','.obs-sim-window input.obs-sim-input']){
    assert.equal(declarations(css,selector+':hover:not(:focus)').color,'var(--on_input_hover)');
    assert.equal(declarations(css,selector+':focus').color,'var(--on_input_focus)');
    assert.deepEqual(declarations(css,selector+':hover'),{});
  }
  assert.equal(declarations(css, '.demo-list-item.selected').background, 'var(--primary)');
  assert.equal(declarations(css, '.demo-tab.active').background, 'var(--surface1)');
  assert.equal(declarations(css, '.demo-tab.active:active').color,'var(--on_primary)');
  assert.equal(declarations(css, '.demo-tab:active').background,'var(--tab_bg_down)');
  assert.equal(declarations(css, '.demo-tab:not(.active):hover:not(:active)').background,'var(--surface2)');

  assert.equal(declarations(css, '.demo-progress-fill').background, 'var(--primary)');
  assert.equal(declarations(css, '.demo-slider::-webkit-slider-thumb').background, 'var(--text_bright)');
  assert.doesNotMatch(css, /qproperty-|qradialgradient|@OBSTheme|::indicator/);
  postcss.parse(css).walkRules(rule => assert.ok(rule.selectors.every(s => s.startsWith(':where(:root[data-colorway-catalog]) '))));
  const changed = compilePreviewCSS(base.replace(/(QRadioButton::indicator:checked\s*\{\s*background:\s*)var\(--primary\)/, '$1#123456'));
  assert.equal(declarations(changed, '.demo-radio input:checked')['background-color'], '#123456');
});

test('checked-in browser projection matches the current base theme', () => {
  assert.equal(readFileSync(new URL('../src/qt-preview.generated.css', import.meta.url), 'utf8'), compilePreviewCSS(base));
});

test('native dock header paint and layout tokens are projected from QSS, not copied estimates',()=>{
  const css=compilePreviewCSS(base);
  const title=declarations(css,'.obs-sim-dock-title');
  assert.equal(title.color,'var(--text)');
  assert.equal(title['font-size'],'var(--dock_title_font)');
  assert.equal(title.padding,'var(--dock_title_padding) var(--padding_large)');
  assert.equal(title['font-weight'],'normal');
  const geometry=declarations(css,'.obs-sim-window');
  assert.equal(geometry['--dock_title_font'],'calc(1.2pt * var(--font_base_value))');
  assert.equal(geometry['--padding_base_value'],'var(--obsPadding)');
  assert.equal(geometry['--icon_small'],'calc(4px + 1px * var(--font_base_value))');
  const changed=compilePreviewCSS(base.replace('calc(1.2pt * var(--font_base_value))','calc(1.3pt * var(--font_base_value))'));
  assert.equal(declarations(changed,'.obs-sim-window')['--dock_title_font'],'calc(1.3pt * var(--font_base_value))');
});

test('OBS control icons are projected from their native widget declarations',()=>{
  const css=compilePreviewCSS(base);
  for(const [control,icon] of [['stream','stream'],['record','record'],['virtualcam','virtual_cam'],['studio','studio_mode']]){
    assert.equal(declarations(css,'.obs-sim-control[data-control="'+control+'"] .obs-sim-svg-icon')['--obs-icon'],'var(--cw_icon_ui_'+icon+'_base)');
  }
});
