import { encodeObsFunctionValue } from '../src/theme-value-codec.js';

/* OBS cannot choose contrasting ink or recolor theme SVGs through CSS variables.
 * Bake the state choices at authoring time, leaving the palette itself intact. */
export const ICON_FILES = [
  'arrow-down.svg', 'arrow-up.svg', 'audio.svg', 'brush.svg', 'check.svg',
  'checkbox_fill.svg', 'checkbox_line.svg', 'chevron-down.svg', 'chevron-right.svg',
  'chevron-up.svg', 'close.svg', 'cogs.svg', 'default.svg', 'display.svg',
  'dots-vert.svg', 'eye-off.svg', 'eye.svg', 'filter.svg', 'gamepad.svg', 'globe.svg',
  'group.svg', 'headphone.svg', 'headphone-off.svg', 'warning.svg', 'image.svg', 'interact.svg', 'layout-horizontal.svg',
  'layout-vertical.svg', 'lock.svg', 'media-play.svg', 'media-stop.svg', 'microphone.svg',
  'minus.svg', 'output.svg', 'pause.svg', 'pin.svg', 'plus.svg', 'popout.svg',
  'refresh.svg', 'revert.svg', 'save.svg', 'scene.svg', 'settings.svg', 'slideshow.svg',
  'skip_forward.svg', 'skip_previous.svg', 'text.svg', 'trash.svg', 'unlock.svg',
  'video.svg', 'volume-high.svg', 'volume-mute.svg', 'window.svg', 'download.svg',
];

export const iconToken = (file, role = 'base') =>
  `--cw_icon_${file.replace(/\.svg$/, '').replace(/-/g, '_')}_${role}`;

export function resolveAlias(vars, key, seen = new Set()) {
  if (seen.has(key)) throw new Error(`cyclic state token: ${key}`);
  seen.add(key);
  const value = vars.get(key);
  if (!value) throw new Error(`missing state token input: ${key}`);
  const alias = value.match(/^var\((--\w+)\)$/);
  return alias ? resolveAlias(vars, alias[1], seen) : value;
}

export function contrast(a, b) {
  const luminance = (hex) => {
    if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error(`expected hex color: ${hex}`);
    const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
      .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

/* Palette colors remain the authored source values. These are derived ink roles
 * for concrete Qt surfaces: unlike a generic "muted" or "disabled" token, the
 * role includes the background it must actually be legible on. */
function mixHex(source, target, fraction) {
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const from = channels(source), to = channels(target);
  return '#' + from.map((n, i) => Math.round(n + (to[i] - n) * fraction)
    .toString(16).padStart(2, '0')).join('');
}

export function legibleInk(preferred, surfaces, minimum) {
  if (!/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(preferred)) throw new Error('invalid ink seed: ' + preferred);
  if (!Array.isArray(surfaces) || !surfaces.length) throw new Error('ink needs surfaces');
  // #RRGGBBAA is legal in curated palettes. Resolve translucent ink against
  // its actual surface before checking or improving contrast; treating it as
  // opaque would substantially overstate legibility.
  if (preferred.length === 9) {
    const alpha = parseInt(preferred.slice(7), 16) / 255;
    preferred = mixHex(surfaces[0], preferred.slice(0, 7), alpha);
  }
  const passes = (color) => surfaces.every((background) => contrast(color, background) >= minimum);
  if (passes(preferred)) return preferred;
  const candidates = ['#000000', '#ffffff'].flatMap((target) => {
    if (!passes(target)) return [];
    let lo = 0, hi = 1;
    for (let i = 0; i < 22; i++) {
      const t = (lo + hi) / 2;
      if (passes(mixHex(preferred, target, t))) hi = t;
      else lo = t;
    }
    return [{ color: mixHex(preferred, target, hi), amount: hi }];
  });
  if (!candidates.length) throw new Error('no shared accessible ink for ' + surfaces.join(','));
  candidates.sort((a, b) => a.amount - b.amount);
  return candidates[0].color;
}

export const LEGIBILITY_ROLES = [
  ['--on_panel', '--text', ['--bg_dock'], 4.5],
  ['--on_link', '--primary_light', ['--bg_base'], 4.5],
  ['--on_link_visited', '--primary', ['--bg_base'], 4.5],
  ['--on_scrollbar', '--border_color', ['--scrollbar_bg'], 3],
  ['--on_scrollbar_hover', '--primary', ['--scrollbar_bg'], 3],
  ['--on_scrollbar_down', '--primary_dark', ['--scrollbar_bg'], 3],
  ['--on_meter_tick', '--text_light', ['--bg_base'], 4.5],
  ['--on_meter_tick_minor', '--text_disabled', ['--bg_base'], 3],

  ['--on_panel_muted', '--text_muted', ['--bg_dock'], 4.5],
  ['--on_base_muted', '--text_muted', ['--bg_base'], 4.5],
  ['--on_preview_muted', '--text_muted', ['--bg_preview'], 4.5],
  ['--on_preview', '--text_light', ['--bg_preview'], 4.5],
  ['--on_list_selected', '--text_inverse', ['--list_item_bg_selected'], 4.5],
  ['--cw_input_focus_border', '--primary', ['--input_bg_focus', '--bg_base', '--bg_dock'], 3],
  ['--cw_input_hover_border', '--input_border_hover', ['--input_bg_hover', '--bg_base'], 3],
  ['--cw_view_focus_border', '--primary', ['--bg_base', '--bg_dock'], 3],
  ['--on_list_hover', '--text_light', ['--list_item_bg_hover'], 4.5],
  ['--on_hover', '--text_light', ['--bg_hover'], 4.5],
  ['--on_panel_disabled', '--text_disabled', ['--bg_dock'], 3],
  ['--on_base_disabled', '--text_disabled', ['--bg_base'], 3],
  ['--on_panel_outline', '--border_color', ['--bg_dock'], 3],
  ['--on_section_heading', '--primary', ['--bg_window'], 4.5],
  ['--on_panel_accent', '--primary', ['--bg_dock'], 4.5],
  ['--on_button', '--text', ['--button_bg'], 4.5],
  ['--on_button_disabled', '--text_disabled', ['--button_bg_disabled'], 3],
  ['--on_input', '--text', ['--input_bg'], 4.5],
  ['--on_input_hover', '--text', ['--input_bg_hover'], 4.5],
  ['--on_input_focus', '--text', ['--input_bg_focus'], 4.5],
  ['--on_nav_hover', '--text_light', ['--bg_preview'], 4.5],
  ['--on_status_text', '--text', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_status_muted', '--text_muted', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_status_live', '--primary', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_status_warning', '--warning', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_status_danger', '--danger', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_status_success', '--success', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_status_bright', '--primary_light', ['--bg_base', '--bg_dock', '--bg_window'], 4.5],
  ['--on_mixer_inactive_name', '--text_muted', ['--button_bg_disabled'], 4.5],
  ['--on_mixer_hidden_category', '--primary_dark', ['--bg_base'], 4.5],
  ['--on_warning_hover', '--warning', ['--bg_hover'], 4.5],
  ['--on_success_hover', '--success', ['--bg_hover'], 4.5],
  ['--on_mixer_muted', '--danger', ['--bg_base'], 3],
  ['--on_mixer_monitor', '--success', ['--bg_base'], 3],
  ['--on_mixer_warning', '--warning', ['--bg_base'], 3],
];

export function flattenSurface(vars, key) {
  const color = resolveAlias(vars, key);
  if (!/^#[\da-f]{8}$/i.test(color)) return color;
  // A translucent list hover overlays the list's base background; do not
  // pretend the RGBA token's RGB channels are an opaque visible surface.
  const under = resolveAlias(vars, '--bg_base');
  return mixHex(under, color.slice(0, 7), parseInt(color.slice(7), 16) / 255);
}

export function stateTokens(vars, inkSolver = legibleInk) {
  const tokens = new Map();
  for (const [name, foreground, backgrounds, minimum] of LEGIBILITY_ROLES) {
    tokens.set(name, inkSolver(resolveAlias(vars, foreground),
      backgrounds.map((key) => flattenSurface(vars, key)), minimum));
  }
  // Active controls retain their semantic hue, but must have readable ink
  // over the entire gradient rather than just over the ordinary dock.
  const dock = flattenSurface(vars, '--bg_dock');
  const base = flattenSurface(vars, '--bg_base');
  const hover = flattenSurface(vars, '--button_bg_hover');
  const tint = (key, fallback) => {
    if (!vars.has(key)) return fallback;
    const value = resolveAlias(vars, key);
    const m = value.match(/^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/);
    if (m) {
      const rgb = '#' + m.slice(1,4).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
      return mixHex(dock, rgb, Number(m[4]));
    }
    if (/^#[\da-f]{8}$/i.test(value)) return mixHex(dock,value.slice(0,7),parseInt(value.slice(7),16)/255);
    if (/^#[\da-f]{6}$/i.test(value)) return value;
    return fallback;
  };
  for (const [role, seedKey, fallbackKey] of [
    ['live','--live','--primary'], ['recording','--recording','--danger']
  ]) {
    const seed = flattenSurface(vars, vars.has(seedKey) ? seedKey : fallbackKey);
    const live = role === 'live';
    let start = live ? tint('--live_bg_start', tint('--accent_bg_start',mixHex(dock,seed,.3)))
      : tint('--recording_bg_start',flattenSurface(vars,'--bg_hover'));
    let end = live ? tint('--live_bg_end',tint('--accent_bg_end',mixHex(dock,seed,.1)))
      : tint('--recording_bg_end',base);
    // Fixed native SVGs follow the base ink polarity. Keep that silhouette
    // visible when a strong tint would otherwise erase it.
    const baseInk = resolveAlias(vars,'--text');
    const glyph = ['#e0def4','#191724'].filter(c=>contrast(c,base)>=3)
      .sort((a,b)=>contrast(a,baseInk)-contrast(b,baseInk))[0]
      || (contrast('#e0def4',base)>contrast('#191724',base)?'#e0def4':'#191724');
    let ink;
    for(let i=0;i<=12;i++){
      const ramp = Array.from({length:17},(_,j)=>mixHex(start,end,j/16));
      try {
        const candidate = inkSolver(seed,ramp,4.5);
        if (ramp.every(c=>contrast(glyph,c)>=Math.min(3,contrast(glyph,base)))) {
          ink=candidate;break;
        }
      } catch(error) {
        if(!error.message.startsWith('no shared accessible ink'))throw error;
      }
      start=mixHex(start,base,i===11?1:.4);
      end=mixHex(end,base,i===11?1:.4);
    }
    if (!ink) throw Error('Unable to fit '+role+' control gradient');
    tokens.set('--cw_'+role+'_start',start);
    tokens.set('--cw_'+role+'_end',end);
    tokens.set('--cw_'+role+'_ink',ink);
    tokens.set('--cw_'+role+'_hover_border',inkSolver(seed,[hover],3));
  }
  // SourceTree uses transparent index widgets with persistent base-polarity
  // artwork and labels over a delegate-painted selection. Keep one readable
  // ink across states and carry the accent into a quiet container instead.
  const sourceAccent=flattenSurface(vars,'--primary');
  const sourceSeed=resolveAlias(vars,'--text');
  const sourceInk=inkSolver(sourceSeed,[base],4.5);
  const pole=contrast('#ffffff',base)>contrast('#000000',base)?'#ffffff':'#000000';
  const baseInk=contrast(sourceSeed,base)>=4.5?sourceSeed:pole;
  const glyphs=['#e0def4','#191724'];
  const sourceGlyph=glyphs.filter(c=>contrast(c,base)>=3)
    .sort((a,b)=>contrast(a,baseInk)-contrast(b,baseInk))[0]
    ??glyphs.sort((a,b)=>contrast(b,base)-contrast(a,base))[0];
  // Preserve a common readable polarity even for imported midtone palettes.
  const tintSource=(amount)=>{
    let target=sourceAccent;
    if(contrast(target,base)<1.08)target=pole;
    const passes=c=>contrast(sourceGlyph,c)>=3&&contrast(pole,c)>=4.5;
    let surface=mixHex(base,target,amount);
    for(let i=0;i<24&&!passes(surface);i++)surface=mixHex(surface,base,.4);
    if(!passes(surface)||surface===base){
      const away=pole==='#ffffff'?'#000000':'#ffffff';
      const alternative=mixHex(base,away,amount);
      surface=passes(alternative)?alternative:base;
    }
    return surface;
  };
  const sourceHover=tintSource(.09),selected=tintSource(.22),selectedHover=tintSource(.30);
  const sourceSurfaces=[base,sourceHover,selected,selectedHover];
  tokens.set('--cw_source_hover',sourceHover);
  tokens.set('--cw_source_selected',selected);
  tokens.set('--cw_source_selected_hover',selectedHover);
  tokens.set('--on_source_row',inkSolver(sourceInk,sourceSurfaces,4.5));
  tokens.set('--on_source_muted',inkSolver(resolveAlias(vars,'--text_muted'),sourceSurfaces,4.5));
  tokens.set('--cw_source_outline',inkSolver(sourceAccent,sourceSurfaces,3));
  // Meter track seeds often equal their fill seeds. Keep authored pairs
  // when usable; otherwise recess the track into the channel surface and
  // correct only the rendered fill. Never rewrite the palette seeds.
  for (const role of ['nom', 'war', 'err']) {
    const seed = flattenSurface(vars, `--meter_fg_${role}`);
    let track = flattenSurface(vars, `--meter_bg_${role}`);
    if (contrast(seed, track) < 3) {
      track = mixHex(flattenSurface(vars, '--bg_base'), track, 0.15);
    }
    tokens.set(`--cw_meter_track_${role}`, track);
    tokens.set(`--cw_meter_fill_${role}`, inkSolver(seed, [track], 3));
  }
  // OBS 33 InfoChip status classes need palette-specific tinted containers and
  // readable labels. Derive both together; widget QSS cannot do color mixing.
  const chipSurface = flattenSurface(vars, '--bg_preview');
  for (const [role, seed] of [
    ['primary', '--primary'], ['secondary', '--primary_dark'],
    ['info', '--text_muted'], ['warning', '--warning'],
    ['danger', '--danger'], ['success', '--success'],
  ]) {
    const accent = flattenSurface(vars, seed);
    const background = mixHex(chipSurface, accent, 0.22);
    tokens.set(`--chip_bg_${role}`, background);
    tokens.set(`--chip_fg_${role}`, inkSolver(accent, [background], 4.5));
  }
  for (const [role, background] of [
    ['primary', '--primary'], ['primary_hover', '--primary_light'],
    ['primary_dark', '--primary_dark'], ['base', '--bg_base'], ['button', '--button_bg'],
  ]) {
    const bg = resolveAlias(vars, background);
    const preferred = role === 'base' ? ['--text'] : ['--text_inverse', '--text', '--bg_base'];
    const ink = preferred.map((key) => [key, resolveAlias(vars, key)])
      .find(([, color]) => contrast(color, bg) >= 4.5);
    if (role !== 'button') {
      tokens.set(`--on_${role}`, ink ? `var(${ink[0]})`
        : contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#000000' : '#ffffff');
    }
    // A glyph that contrasts with a button can still be the *opposite*
    // color from its label (Fairyfloss, Twitch Dark, Vercel). Prefer the
    // polarity closest to the actual foreground when it remains readable;
    // fall back to maximal surface contrast only when necessary.
    const foreground = tokens.get(`--on_${role}`);
    const visibleInk = foreground.startsWith('var(')
      ? resolveAlias(vars, foreground.slice(4, -1)) : foreground;
    const candidates = [
      ['normal', '#e0def4'],
      ['selected', '#191724'],
    ];
    const matching = candidates
      .filter(([, color]) => contrast(color, bg) >= 3)
      .sort((a, b) => contrast(a[1], visibleInk) - contrast(b[1], visibleInk));
    const polarity = matching.length ? matching[0][0]
      : candidates.sort((a, b) => contrast(b[1], bg) - contrast(a[1], bg))[0][0];
    if (role === 'primary_dark') continue;
    // Native OBS source-category icons use the custom artwork, with
    // exactly the same contrast polarity as the existing base glyphs.
    if (role === 'base') for (const file of ["source-image.svg", "source-color.svg", "source-image-slideshow.svg", "source-audio-input.svg", "source-audio-output.svg", "source-display-capture.svg", "source-window-capture.svg", "source-game-capture.svg", "source-video-capture.svg", "source-text.svg", "source-media.svg", "source-browser.svg", "source-group.svg", "source-scene.svg", "source-app-audio.svg"]) {
      tokens.set(iconToken(file, role), `url(theme:icons/colorway/plugins/${polarity}/${file})`);
    }
    if (role === 'base') for (const file of ["ui-stream.svg","ui-record.svg","ui-replay-buffer.svg","ui-virtual-cam.svg","ui-studio-mode.svg"]) {
      tokens.set(iconToken(file, role), `url(theme:icons/colorway/plugins/${polarity}/${file})`);
    }
    // State glyphs use existing fixed-color assets; no SVG currentColor assumption.
    for (const file of role === 'button' ? ['cogs.svg', 'filter.svg'] : ICON_FILES) {
      tokens.set(iconToken(file, role), `url(theme:icons/colorway/mingcute/${polarity}/${file})`);
    }
  }
  // Small chevrons sit on the continuous input face, not button fills.
  const spinPolarity = tokens.get(iconToken('chevron-up.svg')).includes('/normal/') ? 'normal' : 'selected';
  for (const direction of ['up','down']) {
    tokens.set('--cw_spin_chevron_' + direction,
      `url(theme:icons/colorway/mingcute/spin/chevron-${direction}-${spinPolarity}.svg)`);
  }
  for (const [role, glyph] of [['muted', 'volume-mute'], ['monitor', 'headphone'], ['warning', 'warning']]) {
    const ink = tokens.get('--on_mixer_' + role).slice(1).toLowerCase();
    tokens.set('--cw_mixer_' + role, `url(theme:icons/colorway/mingcute/mixer/${glyph}-${ink}.svg)`);
  }
  for (const glyph of ['plus', 'minus']) {
    const polarity = tokens.get(iconToken(glyph + '.svg')).includes('/normal/') ? 'normal' : 'selected';
    tokens.set('--cw_zoom_' + glyph, `url(theme:icons/colorway/mingcute/zoom/${glyph}-${polarity}.svg)`);
  }
  return tokens;
}

export function renderStateOverrides(vars, baseVars = null) {
  const defaults = baseVars ? stateTokens(baseVars) : new Map();
  const lines = [...stateTokens(vars)]
    .filter(([key, value]) => defaults.get(key) !== value)
    .map(([key, value]) => `    ${key}: ${encodeObsFunctionValue(value)};`);
  return lines.length ? [
    '    /* colorway:state-tokens:start @generated — DO NOT EDIT MANUALLY. Run `pnpm sync:themes`. */',
    ...lines,
    '    /* colorway:state-tokens:end @generated */',
  ].join('\n') : '';
}

export function injectStateOverrides(text, block) {
  const clean = text.replace(/\n\s*\/\* colorway:state-tokens:start[^]*?\/\* colorway:state-tokens:end[^*]*\*\/\n?/g, '\n');
  const match = clean.match(/@OBSThemeVars\s*\{[^]*?\n\}/);
  if (!match) throw new Error('theme vars block missing for state tokens');
  if (!block) return clean;
  const end = match.index + match[0].length - 2;
  return clean.slice(0, end).replace(/\n+$/, '') + '\n\n' + block + '\n' + clean.slice(end);
}

export function normalizeBaseIcons(text) {
  // Normalize the legacy literal icon rules once; generated token definitions are
  // excluded so a second sync cannot turn their URLs into self-referencing aliases.
  const clean = text.replace(/\n\s*\/\* colorway:state-tokens:start[^]*?\/\* colorway:state-tokens:end[^*]*\*\/\n?/g, '\n');
  return clean.replace(/([^{}]+)\{([^{}]*)\}/g, (rule, selectors, body) => {
    if (!/qproperty-icon:|image:/.test(body) || /@OBSTheme/.test(selectors)) return rule;
    const kept = selectors.split(',').filter((selector) =>
      !/::item:selected:hover\s+|SourceTreeItem:selected:hover\s+|QMenu::item:selected:hover\s+/.test(selector));
    return kept.some((selector) => selector.trim()) ? kept.join(',') + '{' + body + '}' : '';
  }).replace(/url\(theme:icons\/colorway\/mingcute\/normal\/([\w-]+)\.svg\)/g,
    (_, file) => `var(${iconToken(file + '.svg')})`);
}

export function renderButtonIconRules(base) {
  const uncommented = base.replace(/\/\*[^]*?\*\//g, '');
  const bindings = [...uncommented.matchAll(/([^{}]+)\{\s*qproperty-icon:\s*var\(--cw_icon_(\w+)_base\);\s*\}/g)]
    .flatMap(([, selectors, name]) => selectors.trim().split(',').map((selector) => [selector.trim(), name]))
    .filter(([selector]) => /^\.icon-[\w-]+$|^\*\[themeID="\w+"\]$/.test(selector));
  bindings.push(['.btn-create-new', 'plus']);
  for (const [id, name] of Object.entries({ addIconSmall: 'plus', removeIconSmall: 'minus',
    upArrowIconSmall: 'chevron_up', downArrowIconSmall: 'chevron_down', refreshIconSmall: 'refresh' })) {
    bindings.push([`*[themeID="${id}"]`, name]);
  }
  const pairs = bindings.map(([selector, name]) => ({
    name,
    button: selector.startsWith('*') ? selector.replace('*', 'QPushButton') : `QPushButton${selector}`,
    tool: selector.startsWith('*') ? selector.replace('*', 'QToolButton') : `QToolButton${selector}`,
  }));
  // Factor the shared state declarations into comma-grouped rules; only the
  // icon: value differs per binding, so it stays in per-binding rules below.
  // Phases keep the original declaration order, and icon rules keep binding
  // order, so every selector resolves to the same declarations as the old
  // per-binding repetition (selector text dominates the block size, which
  // caps the saving well below the declaration repetition it removes).
  const sharedPhases = [
    [({ button }) => [button], 'background: var(--bg_base); color: var(--text);'],
    [({ button }) => [`${button}:hover:!checked:!pressed:!disabled`],
      'background: var(--icon_button_hover_bg);'],
    [({ button }) => [`${button}:checked`, `${button}:pressed`],
      'background: var(--primary); color: var(--on_primary);'],
    [({ button }) => [`${button}:checked:hover:!pressed`],
      'background: var(--primary_light); color: var(--on_primary_hover);'],
    [({ button }) => [`${button}:disabled`],
      'background: var(--button_bg_disabled); color: var(--on_button_disabled);'],
    [({ tool }) => [tool, `${tool}:checked`, `${tool}:pressed`],
      'background: var(--bg_base); color: var(--text);'],
    [({ tool }) => [`${tool}:hover:!pressed:!disabled`],
      'background: var(--button_bg_hover); border-color: var(--input_border_hover);'],
    [({ tool }) => [`${tool}:checked`, `${tool}:pressed`], 'border-color: var(--primary);'],
    [({ tool }) => [`${tool}:checked:hover:!pressed`],
      'background: var(--button_bg_hover); border-color: var(--primary_lighter);'],
  ];
  const rules = sharedPhases.map(([selectorsFor, declarations]) =>
    `${pairs.flatMap(selectorsFor).join(',\n')} { ${declarations} }`);
  for (const { button, name } of pairs) {
    rules.push(
      `${button} { icon: var(--cw_icon_${name}_base); }`,
      `${button}:checked, ${button}:pressed { icon: var(--cw_icon_${name}_primary); }`,
      `${button}:checked:hover:!pressed { icon: var(--cw_icon_${name}_primary_hover); }`,
    );
  }
  // OBSBasic.ui supplies these native resource icons without an icon class or
  // themeID. Bind their actual object names; leave the normal button geometry
  // and backgrounds intact instead of applying the neutral toolbar rules.
  for (const [id, name] of [['sourcePropertiesButton', 'cogs'], ['sourceFiltersButton', 'filter']]) {
    const button = `QPushButton#${id}`;
    rules.push(
      `${button}, ${button}:hover { icon: var(--cw_icon_${name}_button); color: var(--on_button); }`,
      `${button}:checked, ${button}:pressed { icon: var(--cw_icon_${name}_primary); color: var(--on_primary); }`,
      `${button}:checked:hover:!pressed { icon: var(--cw_icon_${name}_primary_hover); color: var(--on_primary_hover); }`,
      `${button}:disabled { color: var(--on_button_disabled); }`,
    );
  }
  // OBS 32.2 Qt applies the effective Settings window backdrop only when
  // its concrete class rule is the final QSS declaration. Earlier placements
  // leave QPalette::Window black in light variants despite resolved tokens.
  // Keep this footer inside the generated region so theme sync always leaves
  // it after all icon selectors. Child pages still paint their SVG patterns.
  return '/* colorway:button-icons:start @generated — DO NOT EDIT MANUALLY. Run `pnpm sync:themes`. Render-time QPushButton icons. */\n'
     + rules.join('\n')
     + '\n/* Native Filters window and its auto-filled property area need an opaque palette. */\n'
     + 'OBSBasicFilters { background-color: var(--bg_window); /* aftermarket-surface:filters */ background-image: var(--cw_texture_filters); }\n'
     + '\n/* Native Settings window backdrop — order matters in Qt */\n'
    + 'OBSBasicSettings { background-color: var(--bg_window); /* aftermarket-surface:settings */ background-image: var(--cw_texture_settings); }\n'
    + '/* colorway:button-icons:end @generated */\n';
}

export function injectButtonIconRules(base) {
  const clean = base.replace(/\n?\/\* colorway:button-icons:start[^]*?\/\* colorway:button-icons:end[^*]*\*\/\n?/g, '');
  return clean.trimEnd() + '\n\n' + renderButtonIconRules(clean);
}
