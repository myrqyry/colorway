import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import {referenceCatalog,themeLayers} from '../scripts/build-qt-reference-atlas.mjs';
import { parseOVT } from '../src/theme-loader.js';
import { LEGIBILITY_ROLES, legibleInk } from '../scripts/theme-state-tokens.mjs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const catalog=referenceCatalog();
const vars=file=>Object.assign({},...themeLayers(catalog,file).map(layer=>parseOVT(layer.source.replace(/\/\*[^]*?\*\//g,'')).vars));
const toRGB = (hex) => [1, 3, 5].map((n) => Number.parseInt(hex.slice(n, n + 2), 16) / 255);
const luminance = (hex) => toRGB(hex).map((v) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05)
  / (Math.min(luminance(a), luminance(b)) + 0.05);
const resolve = (map, key, seen = new Set()) => {
  assert.ok(!seen.has(key), 'cycle at ' + key);
  seen.add(key);
  const value = map[key];
  assert.ok(value, 'missing ' + key);
  const match = value.match(/^var\((--[\w]+)\)$/);
  return match ? resolve(map, match[1], seen) : value;
};

test('all base/variant derived legibility roles meet independent surface contrast checks', () => {
  let checked = 0;
  for (const file of ['Colorway.obt', ...readdirSync(new URL('themes/', root)).filter((x) => x.endsWith('.ovt'))]) {
    const map = vars(file);
    for (const [name, , backgrounds, minimum] of LEGIBILITY_ROLES) {
      const ink = resolve(map, name);
      assert.match(ink, /^#[0-9a-f]{6}$/i, file + ' ' + name);
      for (const background of backgrounds) {
        let surface = resolve(map, background);
        if (/^#[0-9a-f]{8}$/i.test(surface)) {
          const alpha = Number.parseInt(surface.slice(7), 16) / 255;
          const beneath = toRGB(resolve(map, '--bg_base'));
          const overlay = toRGB(surface);
          surface = '#' + overlay.map((v, i) => Math.round((v * alpha + beneath[i] * (1 - alpha)) * 255)
            .toString(16).padStart(2, '0')).join('');
        }
        assert.match(surface, /^#[0-9a-f]{6}$/i, file + ' ' + background);
        const score = contrast(ink, surface);
        assert.ok(score >= minimum - 0.0001,
          `${file} ${name} on ${background}: ${score.toFixed(2)}:1 < ${minimum}:1`);
        checked++;
      }
    }
  }
  assert.equal(checked, (1 + readdirSync(new URL('themes/', root)).filter((x) => x.endsWith('.ovt')).length)
    * LEGIBILITY_ROLES.reduce((sum, x) => sum + x[2].length, 0));
});

test('generated ink preserves a legible seed and corrects transparent foregrounds', () => {
  assert.equal(legibleInk('#eeeeee', ['#121212'], 4.5), '#eeeeee');
  const background = '#544e68';
  const fromAlpha = legibleInk('#e4e4e45e', [background], 4.5);
  assert.match(fromAlpha, /^#[0-9a-f]{6}$/i);
  assert.ok(contrast(fromAlpha, background) >= 4.5);
  const repaired = legibleInk(background, [background], 3);
  assert.ok(contrast(repaired, background) >= 3);
});

test('shared Colorway stylesheet consumes the surface-matched text and control tokens', () => {
  const qss = read('themes/Colorway.obt').replace(/\/\*[^]*?\*\//g, '');
  for (const [selector, token] of [
    ['OBSBasicSettings QListWidget::item', '--on_panel_muted'],
    ['OBSBasicSettings QGroupBox QCheckBox:disabled', '--on_panel_disabled'],
    ['OBSBasicSettings QGroupBox QCheckBox::indicator:unchecked', '--on_panel_outline'],
    ['OBSBasicSettings QGroupBox::title', '--on_section_heading'],
    ['QPushButton:disabled', '--on_button_disabled'],
    ['QPushButton', '--on_button'],
    ['QComboBox:focus', '--on_input_focus'],
  ]) {
    // Follow the first concrete selector declaration, excluding commented-out QSS.
    const body = [...qss.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .find((match) => match[1].split(',').some((s) => s.trim() === selector))?.[2];
    assert.ok(body, 'selector not found: ' + selector);
    assert.ok(body.includes('var(' + token + ')'), `${selector} must use ${token}`);
  }
});

test('actual Qt palette roles and meter surfaces meet contrast targets across the catalog', () => {
  const failures = [];
  for (const file of ['Colorway.obt', ...readdirSync(new URL('themes/', root)).filter(x => x.endsWith('.ovt'))]) {
    const map = vars(file);
    for (const [fg, bg, minimum] of [
      ['--palette_buttonText', '--palette_button', 4.5],
      ['--palette_link', '--palette_base', 4.5],
      ['--palette_linkVisited', '--palette_base', 4.5],
      ['--on_primary_container', '--primary_container', 4.5],
      ['--on_secondary_container', '--secondary_container', 4.5],
      ['--scrollbar_handle', '--scrollbar_bg', 3],
      ['--cw_meter_fill_nom', '--cw_meter_track_nom', 3],
      ['--cw_meter_fill_war', '--cw_meter_track_war', 3],
      ['--cw_meter_fill_err', '--cw_meter_track_err', 3],
    ]) {
      if (!map[fg] || !map[bg]) { failures.push(file + ': missing ' + fg + '/' + bg); continue; }
      const score = contrast(resolve(map, fg), resolve(map, bg));
      if (!(score >= minimum)) failures.push(file + ': ' + fg + '/' + bg + ' ' + score.toFixed(2));
    }
  }
  assert.equal(failures.length, 0, failures.slice(0, 20).join('\n') + '\nTotal failures: ' + failures.length);
});

test('native dock titles and meters consume the corrected surface roles', () => {
  const qss = read('themes/Colorway.obt');
  assert.match(qss, /QDockWidget::title\s*\{[^}]*color: var\(--on_panel_accent\)/);
  for (const [state, role] of [['Nominal','nom'],['Warning','war'],['Error','err']]) {
    assert.ok(qss.includes('qproperty-background' + state + 'Color: var(--cw_meter_track_' + role + ')'));
    assert.ok(qss.includes('qproperty-foreground' + state + 'Color: var(--cw_meter_fill_' + role + ')'));
  }
});

test('browser meter and accent consumers use the same corrected roles as native OBS', () => {
  const css = read('src/styles.css');
  const syncCss = read('src/page-shell-sync.css');
  for (const role of ['nom','war','err']) {
    for (const style of [css,syncCss]) {
      assert.ok(style.includes('var(--cw_meter_fill_' + role + ','), role + ' fill');
      assert.ok(style.includes('var(--cw_meter_track_' + role + ','), role + ' track');
    }
  }
  assert.ok(!css.includes('color: var(--text_inverse)'));
  const template = read('obs-companion/preview.template.html');
  assert.ok(template.includes("'cw_meter_fill_nom':'--meter'"));
  assert.ok(template.includes("'cw_meter_track_nom':'--meter-track'"));
});

test('focus and selection ink follows the actual widget surface rather than raw accent seeds', () => {
  const failures = [];
  for (const file of ['Colorway.obt', ...readdirSync(new URL('themes/',root)).filter(x=>x.endsWith('.ovt'))]) {
    const map = vars(file);
    for (const [fg,bg,min] of [
      ['--on_list_selected','--list_item_bg_selected',4.5],
      ['--cw_input_focus_border','--input_bg_focus',3],
      ['--cw_input_hover_border','--input_bg_hover',3],
      ['--cw_view_focus_border','--bg_base',3],
      ['--cw_view_focus_border','--bg_dock',3],
    ]) {
      if (!map[fg]) { failures.push(file+' missing '+fg); continue; }
      let surface=resolve(map,bg);
      if(surface.length===9){
        const alpha=parseInt(surface.slice(7),16)/255;
        surface='#'+toRGB(surface).map((v,i)=>Math.round(255*(v*alpha+toRGB(resolve(map,'--bg_base'))[i]*(1-alpha))).toString(16).padStart(2,'0')).join('');
      }
      const ratio=contrast(resolve(map,fg),surface);
      if(ratio<min) failures.push(file+' '+fg+'/'+bg+' '+ratio.toFixed(2));
    }
  }
  assert.equal(failures.length,0,failures.slice(0,12).join('\n'));
});

test('native properties dropdown and focus outlines consume corrected roles', () => {
  const qss=read('themes/Colorway.obt');
  assert.match(qss,/idian--Row QComboBox QAbstractItemView::item:selected\s*\{[^}]*color: var\(--on_list_selected\)/);
  assert.match(qss,/QDoubleSpinBox:focus, QLineEdit:focus\s*\{[^}]*border: 2px solid var\(--cw_input_focus_border\)/);
  assert.match(qss,/QTableView:focus\s*\{[^}]*border: 1px solid var\(--cw_view_focus_border\)/);
  assert.match(qss,/QDoubleSpinBox:hover:!focus, QLineEdit:hover:!focus\s*\{[^}]*border-color: var\(--cw_input_hover_border\)/);
});

test('active control labels and state borders are readable over sampled semantic gradients and hover surfaces', () => {
  const failures=[];
  for (const file of ['Colorway.obt',...readdirSync(new URL('themes/',root)).filter(x=>x.endsWith('.ovt'))]) {
    const map=vars(file);
    for (const role of ['live','recording']) {
      const keys=['start','end','ink','hover_border'].map(k=>'--cw_'+role+'_'+k);
      if(keys.some(k=>!map[k])) {failures.push(file+' missing '+role+' roles');continue;}
      const [start,end,ink,hover]=keys.map(k=>resolve(map,k));
      const icon=resolve(map,role==='live'?'--cw_icon_ui_stream_base':'--cw_icon_ui_record_base');
      const asset=icon.match(/^url\(theme:([^)]*)\)$/)[1];
      const glyph=read(asset).match(/(?:stroke|fill)="(#[0-9a-f]{6})"/i)[1];
      for(let i=0;i<=16;i++){
        const surface='#'+toRGB(start).map((v,j)=>Math.round(255*(v+(toRGB(end)[j]-v)*i/16)).toString(16).padStart(2,'0')).join('');
        if(contrast(ink,surface)<4.5)failures.push(file+' '+role+' gradient');
        if(contrast(glyph,surface)<3)failures.push(file+' '+role+' glyph');
      }
      if(contrast(hover,resolve(map,'--button_bg_hover'))<3)failures.push(file+' '+role+' hover');
    }
    for(const [fg,bg] of [['--on_warning_hover','--bg_hover'],['--on_success_hover','--bg_hover']]){
      if(!map[fg]||contrast(resolve(map,fg),resolve(map,bg))<4.5)failures.push(file+' '+fg);
    }
  }
  assert.equal(failures.length,0,failures.slice(0,12).join('\n')+'\nTotal '+failures.length);
});

test('standalone status labels are legible across ordinary base, dock and window surfaces', () => {
  for (const file of ['Colorway.obt',...readdirSync(new URL('themes/',root)).filter(x=>x.endsWith('.ovt'))]) {
    const map=vars(file);
    for(const role of ['text','muted','live','warning','danger','success','bright']){
      const ink=resolve(map,'--on_status_'+role);
      for(const bg of ['--bg_base','--bg_dock','--bg_window'])
        assert.ok(contrast(ink,resolve(map,bg))>=4.5,file+' '+role+' '+bg);
    }
    assert.ok(contrast(resolve(map,'--on_mixer_inactive_name'),resolve(map,'--button_bg_disabled'))>=4.5,file+' inactive mixer name');
    assert.ok(contrast(resolve(map,'--on_mixer_hidden_category'),resolve(map,'--bg_base'))>=4.5,file+' hidden mixer category');
  }
});

test('standalone labels use corrected status roles without overriding tinted InfoChip pairs', () => {
  const qss=read('themes/Colorway.obt');
  for(const role of ['muted','warning','danger','success','bright']){
    assert.ok(qss.includes('.text-'+role+' {\n    color: var(--on_status_'+role+');'),role);
  }
  for(const role of ['warning','danger','success'])
    assert.ok(qss.includes('.bg-'+role+'.text-'+role+' { color: var(--chip_fg_'+role+'); }'),role);
  const css=read('src/obs-preview.css');
  assert.ok(css.includes('.obs-sim-status-item[data-state="inactive"] { color: var(--on_status_muted'));
  assert.ok(css.includes('.obs-sim-record-indicator[data-state="active"] { color: var(--on_status_danger'));
});

test('native source rows keep one readable label ink on quiet and selected surfaces',()=>{
 for(const file of ['Colorway.obt',...readdirSync(new URL('themes/',root)).filter(x=>x.endsWith('.ovt'))]){
   const map=vars(file);
   const ink=resolve(map,'--on_source_row');
   const glyph=resolve(map,'--cw_icon_source_color_base').includes('/normal/')?'#e0def4':'#191724';
   for(const key of ['--bg_base','--cw_source_hover','--cw_source_selected','--cw_source_selected_hover']){
     const surface=resolve(map,key);
     assert.ok(contrast(ink,surface)>=4.5,file+' '+key+' label');
     assert.ok(contrast(glyph,surface)>=3,file+' '+key+' icon');
   }
   for(const key of ['--cw_source_selected','--cw_source_selected_hover']){
     assert.ok(contrast(resolve(map,'--cw_source_outline'),resolve(map,key))>=3,file+' '+key+' outline');
   }
   assert.notEqual(resolve(map,'--cw_source_selected'),resolve(map,'--bg_base'),file+' selected tint');
 }
});
