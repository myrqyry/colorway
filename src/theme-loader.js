import {siteAsset} from './site-assets.js';
import { materialPreviewTokens } from './material-roles.js';
import { THEMES } from './theme-catalog.js';
import { decodeObsFunctionValue } from './theme-value-codec.js';

const LOCAL_THEMES = siteAsset('themes/');

const cache = new Map();

const PALETTE_GROUPS = [
  {
    label: 'Backgrounds',
    vars: [
      ['--bg_window', 'Window'],
      ['--bg_base', 'Base'],
      ['--bg_preview', 'Preview'],
      ['--bg_dock', 'Dock'],
      ['--bg_hover', 'Hover'],
    ],
  },
  {
    label: 'Text',
    vars: [
      ['--text', 'Text'],
      ['--text_light', 'Text light'],
      ['--text_muted', 'Muted'],
      ['--text_inactive', 'Inactive'],
      ['--text_inverse', 'Inverse'],
      ['--text_disabled', 'Disabled'],
    ],
  },
  {
    label: 'Accent / Primary',
    vars: [
      ['--primary', 'Primary'],
      ['--primary_light', 'Light'],
      ['--primary_lighter', 'Lighter'],
      ['--primary_dark', 'Dark'],
      ['--primary_darker', 'Darker'],
    ],
  },
  {
    label: 'Inputs & Borders',
    vars: [
      ['--input_bg', 'Input bg'],
      ['--input_bg_hover', 'Input bg hover'],
      ['--input_bg_focus', 'Input bg focus'],
      ['--input_border', 'Input border'],
      ['--input_border_hover', 'Border hover'],
    ],
  },
  {
    label: 'Buttons & Lists',
    vars: [
      ['--button_bg', 'Button bg'],
      ['--button_bg_hover', 'Button hover'],
      ['--button_bg_disabled', 'Button disabled'],
      ['--list_item_bg_hover', 'List hover'],
      ['--list_item_bg_selected', 'List selected'],
    ],
  },
  {
    label: 'UI Elements',
    vars: [
      ['--border_color', 'Border'],
      ['--ico', 'Icon'],
      ['--ico_selected', 'Icon selected'],
      ['--accent_bg_start', 'Accent start'],
      ['--accent_bg_end', 'Accent end'],
      ['--warning', 'Warning'],
      ['--danger', 'Danger'],
      ['--success', 'Success'],
      ['--meter_bg_nom', 'Meter bg norm'],
      ['--meter_bg_war', 'Meter bg warn'],
      ['--meter_bg_err', 'Meter bg error'],
      ['--meter_fg_nom', 'Meter fg norm'],
      ['--meter_fg_war', 'Meter fg warn'],
      ['--meter_fg_err', 'Meter fg error'],
    ],
  },
];

export const PALETTE_VARS = PALETTE_GROUPS.flatMap((g) => g.vars);
export { PALETTE_GROUPS };

export function parseOVT(text) {
  const meta = {};
  const vars = {};

  const idMatch = text.match(/\bid:\s*['"]([^'"]+)['"]/);
  if (idMatch) meta._id = idMatch[1];
  const nameMatch = text.match(/name:\s*['"]([^'"]+)['"]/);
  const darkMatch = text.match(/dark:\s*['"]([^'"]+)['"]/);
  const extendsMatch = text.match(/extends:\s*['"]([^'"]+)['"]/);

  if (nameMatch) meta._name = nameMatch[1];
  meta._dark = darkMatch ? darkMatch[1].toLowerCase() === 'true' : true;
  if (extendsMatch) meta._extends = extendsMatch[1];

  const blockMatch = text.match(/@OBSThemeVars\s*\{([\s\S]*?)\}/);
  if (blockMatch) {
    // Comments can contain a complete historical palette snapshot. They
    // are documentation, not active OBS declarations: parsing them as vars
    // injects stale or unrelated colors into previews and exported themes.
    const active = blockMatch[1].replace(/\/\*[\s\S]*?\*\//g, '');
    for (const line of active.split('\n')) {
      const match = line.match(/^\s*(--[\w-]+)\s*:\s*(.+?);/);
      if (match) vars[match[1]] = decodeObsFunctionValue(match[2].trim());
    }
  }

  return { meta, vars };
}

async function loadRaw(file) {
  if (cache.has(file)) return cache.get(file);

  const response = await fetch(`${LOCAL_THEMES}${encodeURIComponent(file)}`);
  if (!response.ok) {
    throw new Error(`Failed to load ${file}: HTTP ${response.status}`);
  }

  const parsed = parseOVT(await response.text());
  cache.set(file, parsed);
  return parsed;
}

async function resolveTheme(file) {
  const parsed = await loadRaw(file);
  if (!parsed.meta._extends) {
    return { ...parsed.vars, _name: parsed.meta._name, _dark: parsed.meta._dark };
  }
  const parentFile = file.endsWith('.ovt') ? findThemeFile(parsed.meta._extends) : null;
  return parentFile
    ? { ...await resolveTheme(parentFile), ...parsed.vars, _name: parsed.meta._name, _dark: parsed.meta._dark }
    : { ...parsed.vars, _name: parsed.meta._name, _dark: parsed.meta._dark };
}

function findThemeFile(baseId) {
  if (!baseId) return 'Colorway.obt';

  const exactMatch = THEMES.find(t => t.file === baseId);
  if (exactMatch) return exactMatch.file;

  const nameMatch = THEMES.find(t => t.name.toLowerCase() === baseId.toLowerCase());
  if (nameMatch) return nameMatch.file;

  if (baseId.startsWith('com.myrqyry.Colorway.')) {
    const relativePart = baseId.substring('com.myrqyry.Colorway.'.length);
    const convertedFileName = `Colorway-${relativePart.replace(/\./g, '-')}.ovt`;
    const idMatch = THEMES.find(t => t.file.toLowerCase() === convertedFileName.toLowerCase());
    if (idMatch) return idMatch.file;
  }

  const parts = baseId.split('.');
  if (parts.length > 2) {
    const suffix = parts.slice(2).join('-');
    const convertedFileName = `Colorway-${suffix}.ovt`;
    const suffixMatch = THEMES.find(t => t.file.toLowerCase() === convertedFileName.toLowerCase());
    if (suffixMatch) return suffixMatch.file;
  }

  console.warn(`[colorway] Could not resolve extends: '${baseId}', falling back to Colorway.obt`);
  return 'Colorway.obt';
}

export async function loadTheme(file) {
  const cachedKey = `resolved:${file}`;
  if (cache.has(cachedKey)) return cache.get(cachedKey);

  const vars = await resolveTheme(file);
  cache.set(cachedKey, vars);
  return vars;
}

// Imported variants must use an actual installed/catalog parent; never
// silently substitute the default palette for an unrecognized theme ID.
export async function loadColorwayParent(id) {
  const root = 'com.myrqyry.Colorway';
  if (id === root) return loadTheme('Colorway.obt');
  if (!id?.startsWith(root + '.')) throw new Error('Unsupported Colorway parent: ' + id);
  const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const expected = normalize(id.slice(root.length + 1));
  const candidates = THEMES.filter(t => normalize(t.file.slice('Colorway-'.length, -'.ovt'.length)) === expected);
  for (const {file} of candidates) {
    if ((await loadRaw(file)).meta._id === id) return loadTheme(file);
  }
  throw new Error('Unavailable Colorway parent: ' + id);
}

// OBS resolves `theme:` through its theme-search path. Browsers cannot, so
// translate only known, packaged assets at the DOM boundary. The .obt/.ovt
// source and the palette parser retain the original Qt URLs unchanged.
export function browserThemeAssetValue(value) {
  if (typeof value !== 'string') return value;
  const unquoted = decodeObsFunctionValue(value);
  const match = unquoted.match(/^url\(theme:((?:icons\/colorway\/mingcute\/(?:normal|selected|status|spin|mixer|zoom)\/[\w-]+\.svg)|(?:icons\/colorway\/plugins\/(?:normal|selected)\/[\w-]+\.svg)|(?:patterns\/[\w-]+\.svg))\)$/);
  return match ? `url("${siteAsset(match[1])}")` : unquoted;
}

let _appliedVars = new Set();
let appliedPalette = null;
let previewFinish = 'standard';
let materialError = '';
let previewKeys = new Set();

function refreshMaterialPreview() {
  const root = document.documentElement;
  for (const key of previewKeys) {
    root.style.removeProperty(key);
    // Restore original authored values on disable, if present.
    if (appliedPalette && Object.hasOwn(appliedPalette,key))
      root.style.setProperty(key,browserThemeAssetValue(appliedPalette[key]));
  }
  previewKeys.clear();
  root.removeAttribute('data-colorway-material');
  materialError = '';
  if (previewFinish === 'standard' || !appliedPalette) return;
  try {
    const tokens = materialPreviewTokens(appliedPalette,previewFinish);
    for (const [key,value] of Object.entries(tokens)) {
      root.style.setProperty(key,value);
      previewKeys.add(key);
    }
    root.setAttribute('data-colorway-material',previewFinish);
  } catch(error) {
    materialError = 'Material preview unavailable: '+error.message;
  }
}

export function materialPreviewState() {
  return {finish:previewFinish,error:materialError};
}
export function setPreviewMaterial(finish) {
  if (!['standard','neumorphic','perceptual'].includes(finish)) throw Error('Unknown material finish');
  previewFinish = finish;
  refreshMaterialPreview();
  return materialPreviewState();
}

export function applyTheme(vars, { catalog = false } = {}) {
  const root = document.documentElement;
  root.toggleAttribute('data-colorway-catalog', catalog);
  previewKeys.forEach(key => root.style.removeProperty(key));
  previewKeys.clear();
  _appliedVars.forEach(key => root.style.removeProperty(key));
  _appliedVars.clear();
  appliedPalette = {...vars};
  Object.entries(vars).forEach(([key, value]) => {
    if (key.startsWith('--')) {
      root.style.setProperty(key, browserThemeAssetValue(value));
      _appliedVars.add(key);
    }
  });
  refreshMaterialPreview();
}
