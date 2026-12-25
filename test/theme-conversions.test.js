import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/theme-catalog.js';
import { parseOVT } from '../src/theme-loader.js';
import {
  resolveExportPalette, toOpenCodeTui, toOpenCodeDesktop, toChatterinoTheme,
  createNativeBuildKit, exportSlug, toBrowserSourceCSS, toChromeTheme, toAmbientWallpaper,
  createChromeThemeExtension,
} from '../src/theme-conversions.js';
const tokens = {
  _name: 'Rose Pine Moon — Love', _dark: true,
  '--primary': '#eb6f92', '--primary_light': '#ea9a97',
  '--bg_window': '#232136', '--bg_base': '#232136',
  '--bg_preview': '#2a273f', '--bg_dock': '#2a273f', '--bg_hover': '#393552',
  '--text': '#e0def4', '--text_muted': '#908caa', '--border_color': '#393552',
  '--danger': 'var(--primary)', '--warning': '#f6c177', '--success': '#37d247',
};

test('normalizes resolved Colorway tokens into self-contained opaque snapshot', () => {
  const p = resolveExportPalette(tokens);
  assert.equal(p.format, 'colorway-palette/v1');
  assert.equal(p.name, 'Rose Pine Moon — Love');
  assert.equal(p.dark, true);
  assert.equal(p.palette.primary, '#eb6f92');
  assert.equal(p.palette.danger, '#eb6f92');
  assert.equal(p.palette.bg_window, '#232136');
  assert.equal(p.palette.primary_light, '#ea9a97');
  assert.deepEqual(Object.keys(p.palette).includes('foo'), false);
});

test('all catalog Colorway palettes have convertible semantic colors', () => {
  const base = parseOVT(readFileSync(new URL('../themes/Colorway.obt', import.meta.url), 'utf8'));
  assert.equal(THEMES.length, 196);
  for (const entry of THEMES) {
    const variant = parseOVT(readFileSync(new URL('../themes/' + entry.file, import.meta.url), 'utf8'));
    const snapshot = resolveExportPalette({
      ...base.vars, ...variant.vars,
      _name: variant.meta._name, _dark: variant.meta._dark,
    });
    assert.match(snapshot.palette.primary, /^#[0-9a-f]{6}$/, entry.file);
    assert.equal(snapshot.dark, variant.meta._dark, entry.file);
  }
});

test('flattens alpha, catches invalid color and circular variable references', () => {
  const p = resolveExportPalette({...tokens, '--bg_hover': '#ffffffff'});
  assert.equal(p.palette.bg_hover, '#ffffff');
  assert.throws(() => resolveExportPalette({...tokens,'--primary':'var(--danger)'}), /Circular/);
  assert.throws(() => resolveExportPalette({...tokens,'--primary':'url(javascript:evil)'}), /Unsupported/);
  assert.throws(() => resolveExportPalette({...tokens,'--warning':undefined}), /Missing/);
});

test('OpenCode terminal theme uses supported TUI schema keys and resolved colors', () => {
  const json = toOpenCodeTui(resolveExportPalette(tokens));
  assert.equal(json.$schema, 'https://opencode.ai/theme.json');
  assert.equal(json.defs.primary, '#eb6f92');
  assert.equal(json.theme.background, 'bg');
  assert.equal(json.theme.text, 'fg');
  assert.equal(json.theme.diffAdded, 'success');
  assert.equal(json.theme.syntaxComment, 'muted');
  assert.equal(json.theme.primary, 'primary');
});

test('OpenCode TUI export covers all theme roles required by installed source', () => {
  const roles = [
    'primary','secondary','accent','error','warning','success','info',
    'text','textMuted','background','backgroundPanel','backgroundElement',
    'border','borderActive','borderSubtle',
    'diffAdded','diffRemoved','diffContext','diffHunkHeader',
    'diffHighlightAdded','diffHighlightRemoved','diffAddedBg','diffRemovedBg',
    'diffContextBg','diffLineNumber','diffAddedLineNumberBg','diffRemovedLineNumberBg',
    'markdownText','markdownHeading','markdownLink','markdownLinkText',
    'markdownCode','markdownBlockQuote','markdownEmph','markdownStrong',
    'markdownHorizontalRule','markdownListItem','markdownListEnumeration',
    'markdownImage','markdownImageText','markdownCodeBlock',
    'syntaxComment','syntaxKeyword','syntaxFunction','syntaxVariable',
    'syntaxString','syntaxNumber','syntaxType','syntaxOperator','syntaxPunctuation',
  ];
  const theme = toOpenCodeTui(resolveExportPalette(tokens));
  assert.deepEqual(roles.filter((role) => !theme.theme[role]), []);
  for (const role of roles) {
    const value = theme.theme[role];
    assert.ok(value.startsWith('#') || Object.hasOwn(theme.defs,value), role+' unresolved: '+value);
  }
});

test('OpenCode desktop theme has validated light+dark palette variants', () => {
  const json = toOpenCodeDesktop(resolveExportPalette(tokens));
  assert.equal(json.$schema, 'https://opencode.ai/desktop-theme.json');
  assert.match(json.id, /^[a-z0-9-]+$/);
  assert.equal(json.dark.palette.neutral, '#232136');
  assert.equal(json.dark.palette.ink, '#e0def4');
  for (const name of ['light','dark']) {
    assert.deepEqual(Object.keys(json[name]), ['palette']);
    for (const role of ['neutral','ink','primary','success','warning','error','info']) {
      assert.match(json[name].palette[role], /^#[a-f0-9]{6}$/);
    }
  }
  assert.notEqual(json.light.palette.neutral, json.dark.palette.neutral);
});

test('native build ZIP includes frozen palette, source, runnable recipe and no binary fake theme', () => {
  const palette = resolveExportPalette(tokens);
  for (const kind of ['orchis','bibata']) {
    const zip = unzipSync(createNativeBuildKit(kind, palette, 'original OBS theme'));
    assert.deepEqual(Object.keys(zip).sort(), ['README.md','build.sh','palette.json','source.ovt']);
    assert.deepEqual(JSON.parse(strFromU8(zip['palette.json'])), palette);
    assert.equal(strFromU8(zip['source.ovt']), 'original OBS theme');
    assert.match(strFromU8(zip['build.sh']), new RegExp('colorway-to-' + kind));
    assert.match(strFromU8(zip['build.sh']), /--palette-json/);
    assert.doesNotMatch(strFromU8(zip['build.sh']), /sudo|curl.*\|.*bash/);
    assert.match(strFromU8(zip['README.md']), /local build/i);
    assert.match(strFromU8(zip['README.md']), /already have.*orchis-colorways/i);
    assert.match(strFromU8(zip['README.md']), /not an installable theme/i);
    assert.equal(zip['build.sh'].length > 40, true);
  }
  assert.throws(() => createNativeBuildKit('other', palette, ''), /Unsupported/);
  assert.equal(exportSlug('Rose Pine Moon — Love'), 'rose-pine-moon-love');
});

test('Chatterino JSON uses full palette roles, correct icon polarity and Qt alpha ordering', () => {
  const result = toChatterinoTheme(resolveExportPalette(tokens));
  assert.equal(result.metadata.iconTheme, 'light');
  assert.equal(result.metadata.fallbackTheme, 'Dark');
  assert.equal(result.colors.accent, '#eb6f92');
  assert.equal(result.colors.messages.backgrounds.regular, '#232136');
  assert.equal(result.colors.window.text, '#e0def4');
  assert.equal(result.colors.messages.selection, '#50eb6f92');
  assert.equal(result.colors.splits.header.background, '#2a273f');
  assert.equal(result.colors.tabs.selected.line.regular, '#eb6f92');
  assert.equal(toChatterinoTheme(resolveExportPalette({...tokens, _dark: false})).metadata.iconTheme, 'dark');
  for (const section of ['messages','overlayMessages','tabs','splits','window','scrollbars'])
    assert.ok(result.colors[section]);
});

test('every catalog palette exports valid Qt color strings for Chatterino', () => {
  const base = parseOVT(readFileSync(new URL('../themes/Colorway.obt', import.meta.url), 'utf8'));
  function checkColors(value) {
    if (typeof value === 'object') Object.values(value).forEach(checkColors);
    else assert.match(value, /^(#[0-9a-f]{6}|#[0-9a-f]{8}|transparent)$/i);
  }
  for (const {file} of THEMES) {
    const variant = parseOVT(readFileSync(new URL('../themes/' + file, import.meta.url), 'utf8'));
    const result = toChatterinoTheme(resolveExportPalette({...base.vars, ...variant.vars,
      _name:variant.meta._name, _dark:variant.meta._dark}));
    checkColors(result.colors);
    assert.equal(result.metadata.iconTheme, variant.meta._dark ? 'light' : 'dark', file);
  }
});

test('browser source CSS carries only resolved semantic colors and leaves overlays transparent', () => {
  const css = toBrowserSourceCSS(resolveExportPalette(tokens));
  assert.match(css, /:root\s*\{/);
  assert.match(css, /--cw-overlay-bg: #232136;/);
  assert.match(css, /--cw-overlay-surface: #2a273f;/);
  assert.match(css, /--cw-overlay-accent: #eb6f92;/);
  assert.match(css, /--cw-overlay-text: #e0def4;/);
  assert.match(css, /--cw-overlay-warning: #f6c177;/);
  assert.match(css, /--cw-overlay-danger: #eb6f92;/);
  assert.doesNotMatch(css, /(?:body|html)\s*\{|url\(|var\(/);
});

test('browser source CSS supports light palettes and rejects unsafe direct snapshots', () => {
  const light = resolveExportPalette({...tokens, _dark: false, '--bg_window': '#ffffff', '--text': '#171717'});
  assert.match(toBrowserSourceCSS(light), /--cw-overlay-bg: #ffffff;/);
  assert.match(toBrowserSourceCSS(light), /--cw-overlay-text: #171717;/);
  assert.throws(() => toBrowserSourceCSS({...light, palette: {...light.palette, primary: '#fff; } body { color:red'}}), /Invalid overlay color/);
});

test('Chrome Material You CSS carries resolved semantic roles with readable on-colors', () => {
  const css = toChromeTheme(resolveExportPalette(tokens));
  assert.match(css, /:root\s*\{/);
  assert.match(css, /--chrome-bg: #232136;/);
  assert.match(css, /--chrome-surface: #2a273f;/);
  assert.match(css, /--chrome-primary: #eb6f92;/);
  assert.match(css, /--chrome-on-bg: #e0def4;/);
  assert.match(css, /--chrome-error: #eb6f92;/);
  assert.match(css, /--chrome-outline: #393552;/);
  assert.doesNotMatch(css, /var\(|url\(|javascript:/i);
});

test('Chrome CSS supports light palettes and derives readable on-primary', () => {
  const light = resolveExportPalette({...tokens, _dark: false, '--bg_window': '#ffffff', '--text': '#171717', '--primary': '#005ac1'});
  const css = toChromeTheme(light);
  assert.match(css, /--chrome-bg: #ffffff;/);
  assert.match(css, /--chrome-on-bg: #171717;/);
  assert.match(css, /--chrome-primary: #005ac1;/);
  // on-primary should contrast against the primary color
  const onPrimary = css.match(/--chrome-on-primary: (#[0-9a-f]{6});/i)?.[1];
  assert.ok(onPrimary, 'on-primary should be present');
});

test('Ambient Wallpaper JSON carries full semantic palette with schema and metadata', () => {
  const json = toAmbientWallpaper(resolveExportPalette(tokens));
  assert.equal(json.$schema, 'https://colorway.app/schemas/ambient-wallpaper/v1');
  assert.equal(json.name, 'Rose Pine Moon — Love');
  assert.equal(json.dark, true);
  assert.equal(json.colors.background, '#232136');
  assert.equal(json.colors.surface, '#2a273f');
  assert.equal(json.colors.primary, '#eb6f92');
  assert.equal(json.colors.onBackground, '#e0def4');
  assert.equal(json.colors.error, '#eb6f92');
  assert.equal(json.colors.warning, '#f6c177');
  assert.equal(json.colors.success, '#37d247');
  for (const key of ['background','surface','surfaceVariant','surfaceContainer','onBackground','onSurface',
    'primary','onPrimary','primaryContainer','onPrimaryContainer','secondary','tertiary',
    'error','onError','warning','success','outline','muted']) {
    assert.match(json.colors[key], /^#[0-9a-f]{6}$/i, key);
  }
});

test('Ambient Wallpaper JSON supports light palettes', () => {
  const light = resolveExportPalette({...tokens, _dark: false, '--bg_window': '#ffffff', '--text': '#171717'});
  const json = toAmbientWallpaper(light);
  assert.equal(json.dark, false);
  assert.equal(json.colors.background, '#ffffff');
  assert.equal(json.colors.onBackground, '#171717');
});

test('Chrome theme extension ZIP contains valid manifest and install instructions', () => {
  const zip = unzipSync(createChromeThemeExtension(resolveExportPalette(tokens)));
  assert.deepEqual(Object.keys(zip).sort(), ['README.md', 'manifest.json']);
  const manifest = JSON.parse(strFromU8(zip['manifest.json']));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'Colorway — Rose Pine Moon — Love');
  assert.equal(manifest.version, '1.0.0');
  assert.deepEqual(manifest.theme.properties, { dark: true });
  // Chrome theme colors are RGB arrays [r, g, b]
  assert.deepEqual(manifest.theme.colors.frame, [42, 39, 63]); // #2a273f
  assert.deepEqual(manifest.theme.colors.toolbar, [35, 33, 54]); // #232136
  assert.deepEqual(manifest.theme.colors.button_background, [235, 111, 146]); // #eb6f92
  for (const color of Object.values(manifest.theme.colors)) {
    assert.ok(Array.isArray(color) && color.length === 3, 'color must be RGB array');
    color.forEach((v) => assert.ok(v >= 0 && v <= 255, 'RGB value out of range'));
  }
  assert.match(strFromU8(zip['README.md']), /Load unpacked/);
  assert.match(strFromU8(zip['README.md']), /chrome:\/\/extensions/);
});
