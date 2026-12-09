import { contrast, flattenSurface, legibleInk, resolveAlias } from '../scripts/theme-state-tokens.mjs';

// Shared icons used on unknown surfaces (Settings navigation, checkbox,
// spinbox, zoom and arbitrary plugin bindings) retain their original inks.
const sourceGlyph = /^--cw_icon_(?:source_\w+|default|lock|unlock|eye|eye_off)_base$/;
const mixerGlyph = /^--cw_icon_(?:volume_high|headphone_off)_base$/;
const asset = /^url\(theme:(icons\/colorway\/(mingcute|plugins)\/(normal|selected)\/([\w-]+)\.svg)\)$/;

export function chromaticIconPlan(vars) {
  const color = key => flattenSurface(vars,key);
  const row = ['--bg_base','--cw_source_hover','--cw_source_selected','--cw_source_selected_hover',
    '--bg_dock','--bg_hover','--list_item_bg_hover'].map(color);
  const groups = [
    [sourceGlyph,'--on_source_row',row],
    [mixerGlyph,'--on_base',[color('--bg_base'),color('--button_bg_hover')]],
    [/_primary$/,'--on_primary',[color('--primary')]],
    [/_primary_hover$/,'--on_primary_hover',[color('--primary_light')]],
  ];
  const plan = [];
  for (const [key,value] of vars) {
    if (!key.startsWith('--cw_icon_')) continue;
    const match = value.match(asset);
    const group = groups.find(([pattern])=>pattern.test(key));
    if (!match || !group) continue;
    const [,path,family,polarity,glyph] = match;
    const oldInk = polarity === 'normal' ? '#e0def4' : '#191724';
    const [,seed,surfaces] = group;
    let ink;
    try { ink = legibleInk(resolveAlias(vars,seed),surfaces,3).toLowerCase(); }
    catch(error) {
      if (!error.message.startsWith('no shared accessible ink')) throw error;
      continue;
    }
    if (ink === oldInk || !surfaces.every(bg=>contrast(ink,bg)>=3)) continue;
    const target = 'icons/colorway/'+family+'/chromatic/'+glyph+'-'+ink.slice(1)+'.svg';
    plan.push({key,path,target,oldInk,ink});
  }
  return plan;
}

// Recolor only the known single-ink generated glyph, never geometry or
// unrelated colors. Reject unexpected assets instead of packaging bad URLs.
export function recolorIcon(source,oldInk,ink) {
  if (!/^#[0-9a-f]{6}$/.test(oldInk) || !/^#[0-9a-f]{6}$/.test(ink) ||
      !source.startsWith('<svg ') || !source.includes(oldInk) ||
      /<script|<image|\bon\w+=|href=/i.test(source)) throw Error('Invalid chromatic SVG');
  return source.replaceAll(oldInk,ink);
}
