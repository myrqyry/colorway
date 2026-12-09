import {adaptColorwayImport} from './theme-workbench.js';
import {hexToOklch,oklchToHex} from './perceptual-color.js';
import {perceptualInk} from './perceptual-contrast.js';
import {resolveAlias,flattenSurface,contrast} from '../scripts/theme-state-tokens.mjs';

export const EDITABLE_ROLES=[
  ['--bg_base','Background'],['--text','Text'],['--primary','Accent'],
  ['--warning','Warning'],['--danger','Danger'],['--success','Success'],
];
const surfaceRoles=['--bg_window','--bg_dock','--bg_preview','--bg_hover',
  '--input_bg','--input_bg_hover','--input_bg_focus','--button_bg','--button_bg_hover',
  '--button_bg_disabled','--list_item_bg_hover','--scrollbar_bg','--surface0','--surface1','--surface2'];
const hex=/^#[0-9a-f]{6}$/i;
export function readPaletteRoles(tokens){
  const vars=new Map(Object.entries(tokens));
  return Object.fromEntries(EDITABLE_ROLES.map(([key])=>[key,flattenSurface(vars,key)]));
}
export function editPalette(theme,parent,patch={},assets=new Set()){
  const vars=new Map(Object.entries({...parent,...theme.tokens}));
  const tokens={...theme.tokens};
  const set=(key,value)=>{tokens[key]=value;vars.set(key,value);};
  const color=key=>flattenSurface(vars,key);
  for(const [key,value] of Object.entries(patch)){
    if(!EDITABLE_ROLES.some(([role])=>role===key))throw Error('Unknown palette role: '+key);
    if(!hex.test(value))throw Error('Expected hex color #RRGGBB');
    const next=value.toLowerCase();
    if(key==='--bg_base'){
      const old=hexToOklch(color(key)), to=hexToOklch(next);
      const related=surfaceRoles.filter(k=>vars.has(k)).map(k=>[k,color(k)]);
      for(const [k,v] of related){
        if(!hex.test(v))continue;
        const c=hexToOklch(v);
        set(k,oklchToHex(to.L+c.L-old.L,Math.max(0,to.C+c.C-old.C),to.h));
      }
    }
    set(key,next);
    if(key==='--primary'){
      const {L,C,h}=hexToOklch(next);
      for(const [suffix,delta] of [['light',.05],['lighter',.1],['dark',-.05],['darker',-.1]])
        set('--primary_'+suffix,oklchToHex(L+delta,C,h));
      set('--primary_hover',tokens['--primary_light']);
      for(const k of ['--list_item_bg_selected','--button_bg_down','--meter_fg_nom','--input_border_hover','--highlight_color'])set(k,next);
      const rgb=[1,3,5].map(i=>parseInt(next.slice(i,i+2),16)).join(', ');
      for(const [k,a] of [['--accent_bg_start',.3],['--accent_bg_end',.1],['--focus_glow',.15]])set(k,'rgba('+rgb+', '+a+')');
    }
    if(key==='--warning')set('--meter_fg_war',next);
    if(key==='--danger')set('--meter_fg_err',next);
  }
  // Keep ordinary text usable across core surfaces. Derived state colors
  // are repaired separately, using the same perceptual solver.
  // Accent-colored buttons use their own foreground; requiring a single
  // generic text color on both dark and bright controls is often impossible.
  const seed=resolveAlias(vars,'--text');
  let text;
  try{text=perceptualInk(seed,['--bg_base','--bg_window'].map(color),4.5);}
  catch(error){if(!error.message.startsWith('no shared accessible ink'))throw error;text=perceptualInk(seed,[color('--bg_base')],4.5);}
  set('--text',text);
  set('--text_inverse',perceptualInk(resolveAlias(vars,'--text_inverse'),[color('--primary')],4.5));
  return adaptColorwayImport({...theme,tokens},parent,assets,perceptualInk);
}
export function paletteContrast(tokens){
  const vars=new Map(Object.entries(tokens));
  return Math.min(...[['--text','--bg_base'],['--palette_windowText','--bg_window'],['--on_panel','--bg_dock'],['--on_button','--button_bg'],['--on_input','--input_bg']].map(([ink,bg])=>contrast(resolveAlias(vars,ink),flattenSurface(vars,bg))));
}
export function createPaletteHistory(initial){
  const stack=[initial];
  return {
    get current(){return stack.at(-1);},
    get canUndo(){return stack.length>1;},
    push(next){stack.push(next);return next;},
    undo(){if(stack.length>1)stack.pop();return stack.at(-1);},
    reset(){stack.length=1;return stack[0];},
  };
}
