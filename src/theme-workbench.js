import { parseOVT, loadColorwayParent } from './theme-loader.js';
import { stateTokens, legibleInk, resolveAlias, flattenSurface } from '../scripts/theme-state-tokens.mjs';
import { encodeObsFunctionValue } from './theme-value-codec.js';

export { parseOVT };

const META_RE = /@OBSThemeMeta\s*\{([\s\S]*?)\}/;
const VARS_RE = /@OBSThemeVars\s*\{([\s\S]*?)\}/;
const META_FIELD_RE = /^\s*([a-zA-Z_]+)\s*:\s*['"]([^'"]*)['"]/;
const VAR_LINE_RE = /^\s*(--[\w-]+)\s*:\s*(.+?);/;

function readMetaFields(text) {
  const meta = {};
  const block = text.match(META_RE);
  if (!block) return meta;
  for (const line of block[1].split('\n')) {
    const m = line.match(META_FIELD_RE);
    if (m) meta[m[1]] = m[2];
  }
  return meta;
}

export function toNormalizedTheme(text) {
  const parsed = parseOVT(text);
  const meta = readMetaFields(text);
  return {
    id: meta.id || parsed.meta._name || 'imported',
    name: parsed.meta._name || meta.name || 'Imported',
    author: meta.author,
    dark: parsed.meta._dark,
    extendsId: parsed.meta._extends || meta.extends,
    tokens: parsed.vars,
    sourceFormat: parsed.meta._extends ? 'colorway' : 'external',
  };
}

function formatMeta({ name, author, dark, extendsId, id }) {
  const lines = ['@OBSThemeMeta {'];
  if (name) lines.push(`    name: '${name.replace(/'/g, "\\'")}';`);
  if (id) lines.push(`    id: '${id.replace(/'/g, "\\'")}';`);
  if (extendsId) lines.push(`    extends: '${extendsId.replace(/'/g, "\\'")}';`);
  if (author) lines.push(`    author: '${author.replace(/'/g, "\\'")}';`);
  if (typeof dark === 'boolean') lines.push(`    dark: '${dark ? 'true' : 'false'}';`);
  lines.push('}');
  return lines.join('\n');
}

function formatVars(tokens) {
  const entries = Object.entries(tokens).filter(([k]) => k.startsWith('--'));
  if (!entries.length) return '@OBSThemeVars {\n}';
  const body = entries
    .map(([k, v]) => `    ${k}: ${encodeObsFunctionValue(v)};`)
    .join('\n');
  return `@OBSThemeVars {\n${body}\n}`;
}

export function serializeOVT(theme) {
  return [formatMeta(theme), '', formatVars(theme.tokens), ''].join('\n');
}

const YAMI_SEMANTIC_COLOR_TOKENS = new Set([
  '--bg_window', '--bg_base', '--bg_preview',
  '--primary', '--primary_light', '--primary_lighter', '--primary_dark', '--primary_darker',
  '--text', '--text_light', '--text_muted', '--text_disabled', '--text_inactive',
  '--highlight_color', '--border_highlight',
  '--scrollbar_handle', '--scrollbar_bg', '--scrollbar_hover', '--scrollbar_down', '--scrollbar_border',
  '--border_color',
  '--input_bg', '--input_bg_hover', '--input_bg_focus',
  '--list_item_bg_selected', '--list_item_bg_hover',
  '--input_border', '--input_border_hover', '--input_border_focus',
  '--button_bg', '--button_bg_hover', '--button_bg_down', '--button_bg_disabled',
  '--button_border', '--button_border_hover', '--button_border_focus',
  '--tab_bg', '--tab_bg_hover', '--tab_bg_down', '--tab_bg_disabled',
  '--tab_border', '--tab_border_hover', '--tab_border_focus', '--tab_border_selected',
  '--separator_hover',
]);

const YAMI_PALETTE_TOKEN_RE = /^--(?:blue|red|pink|teal|purple|green|yellow|grey|white|black)\d+$/;

function firstToken(tokens, ...keys) {
  for (const key of keys) {
    if (tokens[key] != null) return tokens[key];
  }
  return undefined;
}

function assignToken(target, key, value) {
  if (value != null) target[key] = value;
}

function assignSemanticRamp(target, family, seed) {
  if (!/^#[0-9a-f]{6}$/i.test(seed ?? '')) return;
  const { L, C, h } = hexToOklch(seed);
  const offsets = [0.16, 0.08, 0, -0.08, -0.16, -0.24];
  offsets.forEach((offset, index) => {
    target[`--${family}${index + 1}`] = derive(L, C, h, offset, 0);
  });
}

function toYamiColorTokens(source) {
  const tokens = {};

  for (const [key, value] of Object.entries(source)) {
    if (YAMI_SEMANTIC_COLOR_TOKENS.has(key) || YAMI_PALETTE_TOKEN_RE.test(key)) {
      tokens[key] = value;
    }
  }

  const mapped = {
    '--grey1': firstToken(source, '--input_border_hover', '--primary_darker', '--border_color', '--text_muted'),
    '--grey2': firstToken(source, '--input_border', '--border_color', '--input_bg_hover'),
    '--grey3': firstToken(source, '--button_bg_hover', '--list_item_bg_hover', '--input_bg_hover'),
    '--grey4': firstToken(source, '--input_bg', '--border_color', '--button_bg'),
    '--grey5': firstToken(source, '--bg_dock', '--button_bg', '--input_bg'),
    '--grey6': firstToken(source, '--bg_base', '--button_bg_disabled'),
    '--grey7': firstToken(source, '--bg_window', '--button_bg_down', '--input_bg_focus'),
    '--grey8': firstToken(source, '--bg_preview', '--bg_base'),
    '--white1': firstToken(source, '--text_light', '--text'),
    '--white2': firstToken(source, '--text', '--text_light'),
    '--white3': firstToken(source, '--text', '--text_light'),
    '--white4': firstToken(source, '--text_muted', '--text_disabled', '--text'),
    '--white5': firstToken(source, '--text_disabled', '--text_muted', '--text'),
    '--black3': firstToken(source, '--bg_base', '--bg_window'),
    '--black4': firstToken(source, '--input_bg', '--bg_base'),
    '--black5': firstToken(source, '--input_bg_hover', '--border_color', '--input_bg'),
    '--blue1': firstToken(source, '--primary_lighter', '--primary_light', '--primary'),
    '--blue2': firstToken(source, '--primary_light', '--primary'),
    '--blue3': firstToken(source, '--primary'),
    '--blue4': firstToken(source, '--primary_dark', '--primary'),
    '--blue5': firstToken(source, '--primary_darker', '--primary_dark', '--primary'),
    '--blue6': firstToken(source, '--primary_darker', '--primary_dark', '--primary'),
  };

  for (const [key, value] of Object.entries(mapped)) assignToken(tokens, key, value);

  assignSemanticRamp(tokens, 'red', source['--danger']);
  assignSemanticRamp(tokens, 'yellow', source['--warning']);
  assignSemanticRamp(tokens, 'green', source['--success']);

  return tokens;
}

export function toYamiOVT(theme) {
  const yami = {
    ...theme,
    name: theme.name,
    author: theme.author,
    dark: theme.dark,
    extendsId: 'com.obsproject.Yami',
    id: theme.id ? theme.id.replace(/^com\.myrqyry\./, 'com.yami.') : undefined,
    tokens: toYamiColorTokens(theme.tokens),
  };
  return serializeOVT(yami);
}

export function downloadThemeText(text, filename) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return url;
}

export async function importThemeFile(file) {
  const text = await file.text();
  return prepareColorwayTheme(toNormalizedTheme(text));
}

export function previewThemeTokens(theme) {
  return { ...(theme.previewTokens || theme.tokens), _name: theme.name, _dark: theme.dark };
}

export function adaptColorwayImport(theme, parent, assets = new Set()) {
  const tokens = {...theme.tokens};
  const composed = new Map(Object.entries({...parent, ...tokens}));
  const put = (key,value) => { tokens[key] = value; composed.set(key,value); };
  // Correct the ordinary foreground used by native widgets, while preserving
  // all other imported palette seeds and never mutating the original file.
  const ink = resolveAlias(composed, '--text');
  const base = flattenSurface(composed, '--bg_base');
  const window = flattenSurface(composed, '--bg_window');
  let corrected;
  try { corrected = legibleInk(ink, [base,window], 4.5); }
  catch { corrected = legibleInk(ink, [base], 4.5); }
  if (corrected !== ink) put('--text', corrected);
  put('--palette_windowText', legibleInk(corrected,[window],4.5));
  put('--button_hover_text', legibleInk(corrected,[flattenSurface(composed,'--button_bg_hover')],4.5));
  Object.assign(tokens, derivePortableStates(Object.fromEntries(composed), assets));
  return {...theme, tokens, previewTokens: {...parent, ...tokens}};
}

let assetManifest;
async function portableAssets() {
  if (!assetManifest) assetManifest = fetch('/theme-assets.json')
    .then(r => r.ok ? r.json() : []).then(paths => new Set(Array.isArray(paths) ? paths : []))
    .catch(() => new Set());
  return assetManifest;
}

export async function prepareColorwayTheme(theme) {
  if (theme.extendsId !== 'com.myrqyry.Colorway' &&
      !theme.extendsId?.startsWith('com.myrqyry.Colorway.')) return theme;
  const [parent, assets] = await Promise.all([loadColorwayParent(theme.extendsId), portableAssets()]);
  return adaptColorwayImport(theme, parent, assets);
}

// ---- Colour conversion (sRGB ↔ OKLCH, no deps) ----

function srgbToLinear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function hexToLinear(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}

function hexToOklch(hex) {
  const [lr, lg, lb] = hexToLinear(hex);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

  return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) * (180 / Math.PI) };
}

function oklchToHex(L, C, h) {
  const hr = h * (Math.PI / 180);
  const a = C * Math.cos(hr);
  const b = C * Math.sin(hr);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const lr = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  const clamp = (v) => Math.round(Math.max(0, Math.min(255, (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255)));
  return `#${[lr, lg, lb].map((c) => clamp(c).toString(16).padStart(2, '0')).join('')}`;
}

function derive(L, C, h, dL, dC) {
  return oklchToHex(Math.max(0, Math.min(1, L + dL)), Math.max(0, C + dC), h);
}

// ---- Role assignment ----

// Runtime variants cannot mint SVG files on the user's disk. Reuse an exact
// packaged semantic glyph where available; otherwise use the already-packaged
// contrasting glyph of the same meaning (the border still carries state ink).
export function derivePortableStates(tokens, assets = new Set()) {
  const vars = new Map(Object.entries(tokens));
  const derived = stateTokens(vars);
  for (const [role, glyph] of [['muted','volume_mute'], ['monitor','headphone'], ['warning','warning']]) {
    const key = '--cw_mixer_' + role;
    const path = derived.get(key).slice('url(theme:'.length, -1);
    if (!assets.has(path)) derived.set(key, derived.get('--cw_icon_' + glyph + '_base'));
  }
  return Object.fromEntries(derived);
}

export function assignRoles(hexes, paletteName) {
  const colors = [...new Set(hexes.filter(h => typeof h === 'string')
    .map(h => (h.startsWith('#') ? h : '#' + h).toLowerCase())
    .filter(h => /^#[0-9a-f]{6}$/i.test(h)))];
  const parsed = colors.map(hex => ({hex, ...hexToOklch(hex)}));
  if (parsed.length < 2) return null;

  const byLightness = parsed.toSorted((a, b) => a.L - b.L);
  const isDark = byLightness[0].L < 0.55;
  const bg = isDark ? byLightness[0] : byLightness.at(-1);
  const fg = isDark ? byLightness.at(-1) : byLightness[0];
  const accent = parsed.filter(c => c.hex !== bg.hex)
    .toSorted((a,b) => b.C - a.C)[0];
  // Keep an anchored tonal ladder instead of making controls halfway between
  // text and background. Bound narrow palettes so either ink polarity remains
  // readable across raised and recessed surfaces.
  const baseL = isDark ? Math.min(bg.L, .40) : Math.max(bg.L, .84);
  const direction = isDark ? 1 : -1;
  const surface = offset => derive(baseL, bg.C, bg.h, offset * direction, 0);
  const tokens = {
    '--bg_window': surface(0), '--bg_base': surface(0),
    '--bg_dock': surface(.025), '--bg_preview': surface(.045), '--bg_hover': surface(.075),
    '--input_bg': surface(.045), '--input_bg_hover': surface(.08), '--input_bg_focus': surface(.065),
    '--button_bg': surface(.035), '--button_bg_hover': surface(.075), '--button_bg_disabled': surface(.02),
    '--list_item_bg_hover': surface(.08), '--input_border': surface(.115), '--border_color': surface(.12),
    '--scrollbar_bg': surface(0),
  };
  const surfaces = Object.entries(tokens).filter(([k]) =>
    /^(--bg_|--input_bg|--button_bg|--list_item_bg_hover)/.test(k)).map(([,v]) => v);
  const text = legibleInk(fg.hex, surfaces, 4.5);
  const textTone = hexToOklch(text);
  const textOffset = n => derive(textTone.L, textTone.C, textTone.h, n * direction, 0);
  const primary = legibleInk(accent.hex, [tokens['--bg_base']], 3);
  const a = hexToOklch(primary);
  const accentTone = n => derive(a.L,a.C,a.h,n,0);
  const onPrimary = legibleInk(bg.hex,[primary],4.5);
  const status = hue => legibleInk(oklchToHex(Math.max(.36,Math.min(.78,a.L)),
    Math.max(.12,Math.min(.20,a.C)), hue), [tokens['--bg_base']], 4.5);
  Object.assign(tokens, {
    '--text': text,
    '--text_light': legibleInk(textOffset(.04), surfaces, 4.5),
    '--text_muted': legibleInk(textOffset(-.10), surfaces, 4.5),
    '--text_inactive': legibleInk(textOffset(-.18), surfaces, 3),
    '--text_disabled': legibleInk(textOffset(-.22), surfaces, 3),
    '--text_inverse': onPrimary, '--ico': text, '--ico_selected': onPrimary,
    '--primary': primary, '--primary_light': accentTone(.05),
    '--primary_lighter': accentTone(.1), '--primary_dark': accentTone(-.05),
    '--primary_darker': accentTone(-.1),
    '--warning': status(75), '--danger': status(25), '--success': status(145),
    '--list_item_bg_selected': primary, '--button_bg_down': primary,
    '--input_border_hover': legibleInk(primary, [tokens['--input_bg']], 3),
    '--input_border_focus': legibleInk(primary, [tokens['--input_bg_focus']], 3),
    '--highlight_color': legibleInk(primary, [tokens['--bg_base']], 3),
    '--button_hover_text': text,
  });
  Object.assign(tokens, {
    '--meter_bg_nom': tokens['--bg_hover'],
    '--meter_bg_war': tokens['--bg_hover'],
    '--meter_bg_err': tokens['--bg_hover'],
    '--meter_fg_nom': tokens['--primary'],
    '--meter_fg_war': tokens['--warning'],
    '--meter_fg_err': tokens['--danger'],
  });
  const rgb = [1,3,5].map(i => parseInt(primary.slice(i,i+2),16)).join(', ');
  for (const [key,alpha] of [['--accent_bg_start',.3],['--accent_bg_end',.1],['--focus_glow',.15]]) {
    tokens[key] = `rgba(${rgb}, ${alpha})`;
  }
  Object.assign(tokens, derivePortableStates(tokens));

  const slug = paletteName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lospec';
  return {
    id: `com.myrqyry.Colorway.${slug}`,
    name: paletteName,
    author: 'Lospec',
    dark: isDark,
    extendsId: 'com.myrqyry.Colorway',
    tokens,
    sourceFormat: 'external',
  };
}

export function lospecSlugFromUrl(url) {
  const m = url.match(/lospec\.com\/palette-list\/([^/?#]+)/);
  return m ? m[1] : url.trim() || null;
}

export async function fromLospecPalette(slug) {
  const res = await fetch(`https://lospec.com/palette-list/${slug}.json`);
  if (!res.ok) throw new Error(`Lospec API returned HTTP ${res.status} for "${slug}"`);
  const data = await res.json();
  if (!data.colors || !data.colors.length) throw new Error(`Palette "${slug}" has no colors`);
  if (!data.name) data.name = slug;
  const theme = assignRoles(data.colors, data.name);
  if (!theme) throw new Error(`Palette "${slug}" has fewer than 2 distinct colors`);
  return prepareColorwayTheme(theme);
}

