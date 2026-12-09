import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {referenceCatalog,themeLayers} from './build-qt-reference-atlas.mjs';
import {softTouchVariant} from './soft-touch-material.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {resolveAlias,contrast,legibleInk} from './theme-state-tokens.mjs';
import {mixColor} from '../src/perceptual-color.js';

const id='com.myrqyry.Colorway';
const materialId=id+'.Neumorphic';
const repo=fileURLToPath(new URL('../',import.meta.url));
const token=k=>'var(--cw_soft_'+k+')';
const rim=(reverse=false)=>`border-top-color: ${token(reverse?'rimDark':'rimLight')};
    border-left-color: ${token(reverse?'rimDark':'rimLight')};
    border-bottom-color: ${token(reverse?'rimLight':'rimDark')};
    border-right-color: ${token(reverse?'rimLight':'rimDark')};`;
const line=(a,b,c,vertical=false)=>`qlineargradient(x1:0,y1:0,x2:${vertical?1:0},y2:${vertical?0:1},stop:0 ${token(a)},stop:0.32 ${token(b)},stop:0.76 ${token(b)},stop:1 ${token(c)})`;
// Opposing, short-axis relief on wide buttons avoids the unequal left
// and right face colors of a radial highlight. Keep the central bed quiet.
const lip=(prefix,recessed=true)=>`qlineargradient(x1:0,y1:0,x2:0,y2:1,stop:0 ${token(prefix+(recessed?'Dark':'Light'))},stop:0.24 ${token(prefix+'Mid')},stop:0.76 ${token(prefix+'Mid')},stop:1 ${token(prefix+(recessed?'Light':'Dark'))})`;
// A broad, almost planar face with a narrow bevel, like a shallow
// camera housing. Keep the existing relief colors and the deeper press.
const bevel=prefix=>`qlineargradient(x1:0,y1:0,x2:0,y2:1,stop:0 ${token(prefix+'Light')},stop:0.15 ${token(prefix+'Mid')},stop:0.85 ${token(prefix+'Mid')},stop:1 ${token(prefix+'Dark')})`;
const raised=bevel('raised');
const well=lip('well');
const raisedHover=bevel('hover');
const buttonRim=prefix=>`border-top-color: ${token(prefix+'RimLight')};
    border-bottom-color: ${token(prefix+'RimDark')};
    border-left-color: ${token(prefix+'RimSide')};
    border-right-color: ${token(prefix+'RimSide')};`;
const active=line('activeDark','activeMid','activeLight');
const selectedTab=line('tabLight','tabMid','tabDark');
const idleTab=token('idleTabMid');
const track=(v)=>line('trackDark','trackMid','trackLight',v);
const signal=(v)=>line('signalDark','signalMid','signalLight',v);
// A continuous circular face with gentle shading, no separate outline.
const thumb=(state='')=>state?token('thumb'+state):line('thumbLight','thumbMid','thumbDark');
const scroll=v=>line('scrollLight','scrollMid','scrollDark',v);
const channel=v=>line('panelDark','panelMid','panelLight',v);
const panelRim=(recessed=true)=>`border-top-color: ${token(recessed?'panelRimDark':'panelRimLight')};
    border-left-color: ${token(recessed?'panelRimDark':'panelRimLight')};
    border-bottom-color: ${token(recessed?'panelRimLight':'panelRimDark')};
    border-right-color: ${token(recessed?'panelRimLight':'panelRimDark')};`;
const mixerStates=[
 'enabled:!checked:!pressed:!hover', 'enabled:!checked:hover:!pressed',
 'enabled:!checked:focus:!pressed:!hover', 'enabled:!checked:focus:hover:!pressed',
 'enabled:pressed', 'enabled:!checked:pressed', 'enabled:checked:pressed', 'enabled:checked:!hover', 'enabled:checked:hover', 'enabled:checked:hover:!pressed',
];
const mixerSelectors=(classes,states=mixerStates)=>classes.flatMap(c=>states.map(s=>'QPushButton.'+c+':'+s)).join(',\n');
const mixerRule=(classes,body,states)=>mixerSelectors(classes,states)+' {\n    '+body+'\n}';
const mixerMaterial=[
 mixerRule(['btn-mute','btn-monitor'],'background: var(--bg_base); color: var(--on_base); border-color: transparent;'),
 mixerRule(['btn-mute','btn-monitor'],'border-color: var(--primary_lighter);',['enabled:hover:!checked:!pressed','enabled:focus:!checked:!pressed','enabled:!checked:focus:!pressed:!hover','enabled:!checked:focus:hover:!pressed']),
 mixerRule(['btn-mute'],'icon: var(--cw_mixer_muted); color: var(--on_mixer_muted); border-color: var(--on_mixer_muted);',['enabled:checked:!hover','enabled:checked:hover','enabled:checked:hover:!pressed','enabled:checked:pressed']),
 mixerRule(['btn-monitor'],'icon: var(--cw_mixer_monitor); color: var(--on_mixer_monitor); border-color: var(--on_mixer_monitor);',['enabled:checked:!hover','enabled:checked:hover','enabled:checked:hover:!pressed','enabled:checked:pressed']),
 mixerRule(['btn-mute.checked'],'icon: var(--cw_mixer_muted); color: var(--on_mixer_muted); border-color: var(--on_mixer_muted);'),
 mixerRule(['btn-monitor.checked'],'icon: var(--cw_mixer_monitor); color: var(--on_mixer_monitor); border-color: var(--on_mixer_monitor);'),
 mixerRule(['btn-mute.mute-warning','btn-mute.mute-unassigned'],'icon: var(--cw_mixer_warning); color: var(--on_mixer_warning); border-color: var(--on_mixer_warning);')
].join('\n');
// Colors only. Keep original dimensions, icon state mappings and special
// source/recording button selectors. Selected/pressed accent fills retain
// their native ink pairs; directional rims communicate depression.
const material=`
/* colorway-soft-touch-v1: shared Neumorphic material for Colorway. */
QPushButton:enabled:!flat:!checked:!pressed:!hover,
QToolButton:enabled:!checked:!pressed:!hover:!focus {
    background: ${raised};
    /* aftermarket-surface:buttons */ background-image: var(--cw_texture_buttons);
    color: ${token('ink')};
    ${buttonRim('raised')}
}
QPushButton:enabled:!flat:!checked:hover:!pressed,
QToolButton:enabled:!checked:hover:!pressed {
    background: ${raisedHover};
    /* aftermarket-surface:buttons */ background-image: var(--cw_texture_buttons);
    color: ${token('ink')};
    ${buttonRim('hover')}
}
/* Keyboard focus is a distinct outline, not a competing face color. */
QPushButton:enabled:!flat:!checked:focus:!pressed:!hover,
QToolButton:enabled:!checked:focus:!pressed:!hover {
    background: ${raised};
    /* aftermarket-surface:buttons */ background-image: var(--cw_texture_buttons);
    color: ${token('ink')};
    border-color: ${token('buttonFocusRim')};
}
QPushButton:enabled:!flat:!checked:focus:hover:!pressed,
QToolButton:enabled:!checked:focus:hover:!pressed {
    background: ${raisedHover};
    /* aftermarket-surface:buttons */ background-image: var(--cw_texture_buttons);
    color: ${token('ink')};
    border-color: ${token('buttonFocusRim')};
}
QPushButton:disabled:!flat, QToolButton:disabled {
    background: ${token('disabledFace')};
    color: ${token('disabledInk')};
    border-color: ${token('disabledRim')};
}
QPushButton:enabled:pressed, QToolButton:enabled:pressed {
    ${rim(true)}
}
/* Momentary controls compress into their own material, not the
   selected accent fill. Checked controls retain their semantic accent. */
QPushButton:enabled:!flat:!checked:pressed,
QToolButton:enabled:!checked:pressed {
    background: ${lip('press')};
    color: ${token('ink')};
    ${rim(true)}
}
QPushButton:enabled:!flat:checked:pressed,
QPushButton:enabled:!flat:checked:!hover {
    background: ${active};
    color: ${token('activeInk')};
    ${rim(true)}
}
QPushButton:enabled:!flat:checked:hover:!pressed {
    background: ${lip('activeHover')};
    color: ${token('activeHoverInk')};
    ${rim(true)}
    border-left-color: ${token('activeHoverRim')};
    border-right-color: ${token('activeHoverRim')};
}
/* OBS mixer glyphs are pre-colored for bg_base, not active button faces.
   Restore their neutral surface and state-colored outlines. */
${mixerMaterial}
QPushButton#appearanceDensity1:enabled:!checked:!pressed:!hover,
QPushButton#appearanceDensity2:enabled:!checked:!pressed:!hover,
QPushButton#appearanceDensity3:enabled:!checked:!pressed:!hover,
QPushButton#appearanceDensity4:enabled:!checked:!pressed:!hover {
    border-color: var(--input_border);
}
QPushButton#appearanceDensity1:enabled:checked:!hover,
QPushButton#appearanceDensity2:enabled:checked:!hover,
QPushButton#appearanceDensity3:enabled:checked:!hover,
QPushButton#appearanceDensity4:enabled:checked:!hover {
    border-color: var(--primary_light);
}
QToolButton:enabled:checked:!pressed:!hover:!focus {
    background: ${lip('press')};
    color: ${token('ink')};
    ${rim(true)}
    border-left-color: ${token('toolCheckedRim')};
    border-right-color: ${token('toolCheckedRim')};
}
QToolButton:enabled:checked:hover:!pressed,
QToolButton:enabled:checked:focus:!pressed {
    background: ${lip('hover')};
    color: ${token('ink')};
    ${rim(true)}
    border-left-color: ${token('hoverRim')};
    border-right-color: ${token('hoverRim')};
}
QToolButton:enabled:checked:pressed {
    background: ${lip('press')};
    color: ${token('ink')};
    ${rim(true)}
    border-left-color: ${token('toolCheckedRim')};
    border-right-color: ${token('toolCheckedRim')};
}
QLineEdit:enabled:!read-only:!focus:!hover,
QSpinBox:enabled:!focus:!hover,
QDoubleSpinBox:enabled:!focus:!hover,
QDateTimeEdit:enabled:!focus:!hover {
    background: ${well};
    /* aftermarket-surface:inputs */ background-image: var(--cw_texture_inputs);
    color: ${token('inputInk')};
    ${rim(true)}
}
/* A shallow, continuous highlight gives the selector a molded face
   without a dark upper band or abrupt internal gradient stops. */
QComboBox:enabled:!focus:!hover:!on {
    background: ${lip('well',false)};
    /* aftermarket-surface:inputs */ background-image: var(--cw_texture_inputs);
    color: ${token('inputInk')};
    border-color: var(--input_border);
}
QLineEdit:enabled:!read-only:hover:!focus,
QSpinBox:enabled:hover:!focus,
QDoubleSpinBox:enabled:hover:!focus,
QDateTimeEdit:enabled:hover:!focus {
    background: ${lip('inputHover')};
    /* aftermarket-surface:inputs */ background-image: var(--cw_texture_inputs);
    color: ${token('inputHoverInk')};
    border-color: var(--cw_input_hover_border);
}
QComboBox:enabled:hover:!focus:!on {
    background: ${lip('inputHover',false)};
    /* aftermarket-surface:inputs */ background-image: var(--cw_texture_inputs);
    color: ${token('inputHoverInk')};
    border-color: var(--cw_input_hover_border);
}
QLineEdit:enabled:!read-only:focus,
QSpinBox:enabled:focus,
QDoubleSpinBox:enabled:focus,
QDateTimeEdit:enabled:focus {
    background: ${lip('inputFocus')};
    /* aftermarket-surface:inputs */ background-image: var(--cw_texture_inputs);
    color: ${token('inputFocusInk')};
    border-color: var(--cw_input_focus_border);
}
QComboBox:enabled:focus,
QComboBox:enabled:on {
    background: ${lip('inputFocus',false)};
    /* aftermarket-surface:inputs */ background-image: var(--cw_texture_inputs);
    color: ${token('inputFocusInk')};
    border-color: var(--cw_input_focus_border);
}
QCheckBox::indicator:enabled:unchecked:!hover,
QRadioButton::indicator:enabled:unchecked:!hover,
QGroupBox::indicator:enabled:unchecked:!hover {
    ${rim(true)}
}
QSlider::groove:horizontal:enabled,
QSlider::add-page:horizontal:enabled,
#hVolumeWidgets VolumeControl QSlider::groove:horizontal:enabled {
    background: ${track(false)};
}
QSlider::sub-page:horizontal:enabled { background: ${signal(false)}; }
QSlider::groove:vertical:enabled,
#vVolumeWidgets VolumeControl QSlider::groove:vertical:enabled {
    background: ${track(true)};
}
QSlider::add-page:vertical:enabled { background: ${signal(true)}; }
QSlider::sub-page:vertical:enabled { background: ${track(true)}; }
QSlider::handle:horizontal:enabled:!hover:!pressed,
QSlider::handle:vertical:enabled:!hover:!pressed { background: ${thumb()}; }
QSlider::handle:horizontal:enabled:hover:!pressed,
QSlider::handle:vertical:enabled:hover:!pressed { background: ${thumb('Hover')}; }
QSlider::handle:horizontal:enabled:pressed,
QSlider::handle:vertical:enabled:pressed { background: ${thumb('Pressed')}; }
/* Content planes retain the quiet native structural border. Save relief
   for actual controls, selected objects, and inset tracks. */
QListView::item:selected:enabled:!hover:!focus,
QListWidget::item:selected:enabled:!hover:!focus,
QTreeView::item:selected:enabled:!hover:!focus,
SourceTreeItem:selected:enabled:!hover:!focus {
    background: ${active};
    /* aftermarket-surface:selected-rows */ background-image: var(--cw_texture_selected_rows);
    color: ${token('activeInk')};
}
QScrollBar:vertical:enabled {
    background: ${channel(true)};
}
QScrollBar:horizontal:enabled {
    background: ${channel(false)};
}
QScrollBar::handle:vertical:enabled:!hover:!pressed {
    background: ${scroll(true)};
}
QScrollBar::handle:horizontal:enabled:!hover:!pressed {
    background: ${scroll(false)};
}
/* Numeric gain is primary information, not disabled or decorative text. */
VolumeControl #volLabel {
    color: var(--on_status_text);
}
/* Preserve the native underline, focus, icon mapping and tab sizing. */
QTabBar::tab:selected:enabled:!pressed:!focus {
    background: ${selectedTab};
    color: ${token('tabInk')};
}
QTabBar::tab:enabled:!selected:!hover:!pressed:!focus {
    background: ${idleTab};
    color: ${token('idleTabInk')};
}
QTabBar::tab:enabled:pressed {
    background: ${active};
    color: ${token('activeInk')};
}
QScrollBar::handle:horizontal:enabled:hover:!pressed,
QScrollBar::handle:vertical:enabled:hover:!pressed { background: ${token('scrollHover')}; }
QScrollBar::handle:horizontal:enabled:pressed,
QScrollBar::handle:vertical:enabled:pressed { background: ${token('scrollPressed')}; }
QDockWidget::title {
    border-bottom-color: ${token('rimDark')};
}
`;
// Unchanged OVTs can only use roles that are already present. Keep their
// face/ink pairs intact; depth comes from directional rims and track lips.
const safe={
 raisedLight:'var(--button_bg)',raisedMid:'var(--button_bg)',raisedDark:'var(--button_bg)',
 raisedRimLight:'var(--button_border)',raisedRimDark:'var(--button_border)',raisedRimSide:'var(--button_border)',
 hoverRimLight:'var(--button_border_hover)',hoverRimDark:'var(--button_border)',hoverRimSide:'var(--button_border_hover)',
 buttonFocusRim:'var(--cw_input_focus_border)',disabledFace:'var(--button_bg_disabled)',disabledInk:'var(--on_button_disabled)',disabledRim:'var(--border_color)',
 ink:'var(--on_button)',inputInk:'var(--on_input)',
 hoverLight:'var(--button_bg)',hoverMid:'var(--button_bg)',hoverDark:'var(--button_bg)',hoverRim:'var(--primary)',
 pressLight:'var(--button_bg)',pressMid:'var(--button_bg)',pressDark:'var(--button_bg)',
 inputHoverLight:'var(--input_bg_hover)',inputHoverMid:'var(--input_bg_hover)',inputHoverDark:'var(--input_bg_hover)',inputHoverInk:'var(--on_input_hover)',
 inputFocusLight:'var(--input_bg_focus)',inputFocusMid:'var(--input_bg_focus)',inputFocusDark:'var(--input_bg_focus)',inputFocusInk:'var(--on_input_focus)',
 activeHoverInk:'var(--on_primary_hover)',activeHoverLight:'var(--primary_light)',activeHoverMid:'var(--primary_light)',activeHoverDark:'var(--primary_light)',activeHoverRim:'var(--on_primary_hover)',toolCheckedRim:'var(--primary)',
 activeInk:'var(--on_primary)',activeLight:'var(--primary)',activeMid:'var(--primary)',activeDark:'var(--primary)',
 tabInk:'var(--on_panel_accent)',tabLight:'var(--surface1)',tabMid:'var(--surface1)',tabDark:'var(--surface1)',
 idleTabInk:'var(--on_base_muted)',idleTabLight:'var(--bg_base)',idleTabMid:'var(--bg_base)',idleTabDark:'var(--bg_base)',
 wellDark:'var(--input_bg)',wellMid:'var(--input_bg)',wellLight:'var(--input_bg)',
 rimLight:"'rgba(255, 255, 255, 0.26)'",rimDark:"'rgba(0, 0, 0, 0.42)'",
 trackDark:'var(--bg_base)',trackMid:'var(--button_bg)',trackLight:'var(--input_border)',
 signalDark:'var(--primary)',signalMid:'var(--primary)',signalLight:'var(--primary)',
 thumbLight:'var(--text_bright)',thumbMid:'var(--text_bright)',thumbDark:'var(--text_bright)',
 thumbHover:'var(--primary_hover)',thumbPressed:'var(--primary)',
 scrollHover:'var(--scrollbar_hover)',scrollPressed:'var(--scrollbar_down)',
 scrollLight:'var(--scrollbar_handle)',scrollMid:'var(--scrollbar_handle)',scrollDark:'var(--scrollbar_handle)',
 panelLight:'var(--bg_base)',panelMid:'var(--bg_base)',panelDark:'var(--bg_base)',
 panelRimLight:"'rgba(255, 255, 255, 0.26)'",panelRimDark:"'rgba(0, 0, 0, 0.42)'"
};
const declarations=roles=>Object.entries(roles).map(([key,value])=>'    --cw_soft_'+key+': '+value+';').join('\n');
function insertRoles(source,roles){
 const block=/@OBSThemeVars\s*\{[\s\S]*?\}/;
 if(!block.test(source))throw Error('Missing theme vars');
 return source.replace(block,v=>v.slice(0,-1)+'\n'+declarations(roles)+'\n}');
}
function remapMeta(source){
 return source.replace(/@OBSThemeMeta\s*\{[\s\S]*?\}/,meta=>meta.replace(/((?:id|extends):\s*')com\.myrqyry\.Colorway/g,'$1'+materialId));
}
// The root OBT owns the shape scale. Repeat only these paint roles in the
// separate material base so an older installed parent remains compatible.
function sharedShapeBlock(kind){
 const source=readFileSync(join(repo,'themes/Colorway.obt'),'utf8');
 const start='/* colorway:shape-'+kind+':start */',end='/* colorway:shape-'+kind+':end */';
 const a=source.indexOf(start),b=source.indexOf(end);
 if(a<0||b<a)throw Error('Missing shared shape '+kind);
 return source.slice(a+start.length,b).trim();
}
export function materialBase(){
 return `@OBSThemeMeta {
    name: 'Colorway Neumorphic';
    id: '${materialId}';
    extends: '${id}';
    author: 'myrqyry';
    dark: 'true';
}
@OBSThemeVars {
${sharedShapeBlock("tokens")}
    --border_radius: var(--shape_md);
    --border_radius_small: var(--shape_sm);
    --border_radius_large: var(--shape_panel);
${declarations(safe)}
}
${material}
${sharedShapeBlock("rules")}`;
}
// Never change the original ink polarity: fixed SVG icon assets share it.
function legacyMix(a,b,t){
 return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}
function preserveInk(seed,surface,stops,mix=legacyMix){
 // Fit each lip independently. When ink is near the contrast floor, the
 // opposing lip can still retain relief instead of collapsing both edges.
 return stops.map(stop=>{
   for(let i=0;i<20;i++){
     if(sampledRamp([stop,surface,surface]).every(c=>contrast(seed,c)>=4.5))return stop;
     stop=mix(stop,surface,.4);
   }
   return surface;
 });
}
// Check the interpolated sRGB ramp, not just the authored stops. A light
// edge on a dark rail (or a shadow on a light rail) can erase the handle.
const rampKeys=prefix=>['Light','Mid','Dark'].map(s=>prefix+s);
function sampledRamp(stops){
 return [0,1].flatMap(i=>Array.from({length:9},(_,j)=>legacyMix(stops[i],stops[i+1],j/8)));
}
function fitRamp(roles,foreground,background,mix=legacyMix){
 const fg=rampKeys(foreground),bg=rampKeys(background);
 const backgrounds=()=>sampledRamp(bg.map(k=>roles[k]));
 // Retain the recessed rail unless its own tonal range makes contrast impossible.
 let surfaces=backgrounds(),mid;
 for(let i=0;i<12;i++){
   try{mid=legibleInk(roles[fg[1]],surfaces,3);break;}
   catch(error){
     if(!error.message.startsWith('no shared accessible ink'))throw error;
     bg.forEach(k=>roles[k]=mix(roles[k],roles[bg[1]],i===10?1:.4));
     surfaces=backgrounds();
   }
 }
 if(!mid)throw Error('No accessible '+foreground+' ramp');
 const original=fg.map(k=>roles[k]);
 const adjusted=original.map(c=>legibleInk(c,surfaces,3));
 adjusted[1]=mid;
 // Independent ink corrections can select opposite poles on a middle-gray
 // surface. Pull relief back toward the fitted midpoint until the full
 // interpolation stays on a readable side.
 for(let i=0;i<=20;i++){
   const stops=adjusted.map((c,j)=>j===1?mid:mix(c,mid,i===20?1:i/20));
   if(sampledRamp(stops).every(c=>surfaces.every(b=>contrast(c,b)>=3))){
     fg.forEach((k,j)=>roles[k]=stops[j]);return;
   }
 }
 throw Error('Cannot fitMaterialContrast '+foreground+' ramp');
}
export function neumorphicBundle(catalog=referenceCatalog(),{perceptual=false}={}){
 const mix=perceptual ? (a,b,t)=>mixColor(a,b,t,'oklab') : legacyMix;
 const bundle=new Map([['Colorway-Neumorphic.obt',materialBase()]]);
 for(const [file,t] of catalog){
   if(!file.endsWith('.ovt'))continue;
   const {roles}=softTouchVariant(file,catalog,{perceptual});
   const vars=new Map(themeLayers(catalog,file).flatMap(t=>Object.entries(parseOVT(t.source).vars)));
   const color=k=>resolveAlias(vars,k);
   const dark=parseOVT(t.source).meta._dark;
   const fitMaterialContrast=(ink,seed,mid,keys,stops)=>{
      roles[ink]=color(seed);
      const result=preserveInk(roles[ink],color(mid),stops,mix);
      keys.forEach((key,i)=>roles[key]=result[i]);
   };
   fitMaterialContrast('ink','--on_button','--button_bg',['raisedLight','raisedMid','raisedDark'],
       [roles.raisedLight,roles.raisedMid,roles.raisedDark]);
   fitMaterialContrast('inputInk','--on_input','--input_bg',['wellLight','wellMid','wellDark'],
       [roles.wellLight,roles.wellMid,roles.wellDark]);
   // Neutral press keeps the same glyph polarity and places shading at the
   // edges. Hover adds a small material tint without flattening the rim.
   const button=color('--button_bg'), buttonInk=roles.ink;
   const pole=contrast(buttonInk,'#ffffff')>contrast(buttonInk,'#000000')?'#ffffff':'#000000';
   // Choose a visible safe hover tint, falling back to the ink-opposed pole
   // when a palette's primary would consume its remaining contrast budget.
   let hover=mix(mix(button,color('--button_bg_hover'),.36),color('--primary'),.045);
   // Use the actual palette hover tone rather than a bright primary wash.
   // Keep a visible change even if the authored hover face is identical.
   const difference=(a,b)=>[1,3,5].reduce((sum,i)=>sum+Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16)),0);
   if(contrast(buttonInk,hover)<4.5||difference(button,hover)<12)hover=mix(button,pole,.12);
   if(contrast(buttonInk,hover)<4.5)hover=button;
   for(const [prefix,surface,ink] of [
     ['hover',hover,buttonInk],['press',button,buttonInk],
     ['inputHover',color('--input_bg_hover'),color('--on_input_hover')],
     ['inputFocus',color('--input_bg_focus'),color('--on_input_focus')]
   ]){
     const stops=preserveInk(ink,surface,[mix(surface,'#ffffff',prefix==='hover'?(dark?.18:.42):(dark?.13:.29)),surface,mix(surface,'#000000',prefix==='hover'?(dark?.20:.10):(dark?.32:.18))],mix);
     ['Light','Mid','Dark'].forEach((suffix,i)=>roles[prefix+suffix]=stops[i]);
     if(prefix.startsWith('input'))roles[prefix+'Ink']=ink;
   }
   // A thinner-looking rim: tone-on-tone sides, stronger top light,
   // shallow lower contact edge. Focus has its own accessible outline.
   for(const [prefix,surface] of [['raised',button],['hover',hover]]){
     roles[prefix+'RimLight']=mix(surface,'#ffffff',prefix==='hover'?(dark?.19:.46):(dark?.12:.34));
     roles[prefix+'RimDark']=mix(surface,'#000000',prefix==='hover'?(dark?.25:.15):(dark?.32:.17));
     roles[prefix+'RimSide']=mix(surface,color('--primary'),prefix==='hover'?.15:.035);
   }
   roles.buttonFocusRim=legibleInk(color('--primary'),[...sampledRamp(rampKeys('raised').map(k=>roles[k])),...sampledRamp(rampKeys('hover').map(k=>roles[k]))],3);
   roles.disabledFace=mix(color('--button_bg_disabled'),button,.18);
   roles.disabledInk=legibleInk(color('--on_button_disabled'),[roles.disabledFace],3);
   roles.disabledRim=mix(roles.disabledFace,roles.disabledInk,.16);
   roles.hoverRim=legibleInk(color('--primary'),sampledRamp(rampKeys('hover').map(k=>roles[k])),3);
   roles.toolCheckedRim=legibleInk(color('--primary'),sampledRamp(rampKeys('press').map(k=>roles[k])),3);
   for(const [prefix,ink,seed,mid] of [
       ['active','activeInk','--on_primary','--primary'],
       ['activeHover','activeHoverInk','--on_primary_hover','--primary_light'],
       ['tab','tabInk','--on_panel_accent','--surface1'],
       ['idleTab','idleTabInk','--on_base_muted','--bg_base']]){
      const surface=color(mid);
      fitMaterialContrast(ink,seed,mid,[prefix+'Light',prefix+'Mid',prefix+'Dark'],
          [mix(surface,'#ffffff',dark?.13:.32),surface,mix(surface,'#000000',dark?.22:.12)]);
   }
   roles.activeHoverRim=legibleInk(roles.activeHoverInk,sampledRamp(rampKeys('activeHover').map(k=>roles[k])),3);
   // Use the idle scrollbar's own hue, not the hover/pressed accent.
   // Shade across the short axis so the handle reads as a molded rail.
   const panel=color('--bg_base'), handle=color('--scrollbar_handle');
   Object.assign(roles,{
     thumbMid:color('--text_bright'),
     scrollMid:handle,scrollLight:mix(handle,'#ffffff',dark?.14:.28),
     scrollDark:mix(handle,'#000000',dark?.22:.16),
     panelMid:panel,panelLight:mix(panel,'#ffffff',dark?.07:.20),
     panelDark:mix(panel,'#000000',dark?.30:.13),
     panelRimLight:mix(panel,'#ffffff',dark?.18:.50),
     panelRimDark:mix(panel,'#000000',dark?.42:.23)
   });
   fitRamp(roles,'scroll','panel',mix);
   fitRamp(roles,'signal','track',mix);
   fitRamp(roles,'thumb','track',mix);
   for(const [role,seed,background] of [
     ['scrollHover','--scrollbar_hover','panel'],['scrollPressed','--scrollbar_down','panel'],
     ['thumbHover','--primary_hover','track'],['thumbPressed','--primary','track']
   ])roles[role]=legibleInk(color(seed),sampledRamp(rampKeys(background).map(k=>roles[k])),3);
   let source=remapMeta(t.source), output=file.replace(/^Colorway-/,'Colorway-Neumorphic-');
   if(perceptual){
     output=output.replace(/\.ovt$/,'-Perceptual.ovt');
     source=source.replace(/@OBSThemeMeta\s*\{[\s\S]*?\}/,meta=>meta
       .replace(/(name:\s*')([^']+)(')/, '$1$2 — Perceptual$3')
       .replace(/(id:\s*')([^']+)(')/, '$1$2.Perceptual$3')
       .replace(/(extends:\s*')([^']+)(')/, (all,start,parent,end)=>start+parent+(parent===materialId?'':'.Perceptual')+end));
   }
   bundle.set(output,insertRoles(source,roles));
 }
 return bundle;
}
export function dropInBase(catalog=referenceCatalog()){
 return insertRoles(catalog.get('Colorway.obt').source,safe)+material;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {values}=parseArgs({options:{output:{type:'string'},'drop-in':{type:'boolean'},'write-base':{type:'boolean'},'add-missing':{type:'boolean'},perceptual:{type:'boolean'}}});
 if(values.perceptual&&(values['drop-in']||values['write-base']))throw Error('--perceptual requires separate variant generation');
 if(values['add-missing']&&(values['drop-in']||values['write-base']))throw Error('--add-missing requires the separate Neumorphic family');
 if(values['write-base']){
   const path=join(repo,'themes/materials/Colorway-Neumorphic.obt');
   mkdirSync(dirname(path),{recursive:true});writeFileSync(path,materialBase());
 }else{
   if(!values.output)throw Error('Supply --output DIRECTORY (optional --drop-in)');
   const dir=resolve(values.output);
   // A drop-in is generated to a staging location, never over an installed base.
   if(values['drop-in']&&existsSync(join(dir,'Colorway.obt')))throw Error('Refusing to overwrite an existing Colorway base; use an empty staging directory');
   const bundle=values['drop-in']?new Map([['Colorway.obt',dropInBase()]]):neumorphicBundle(undefined,{perceptual:values.perceptual});
   if(values['add-missing']){
     const parent=join(dir,'Colorway.obt');
     if(!existsSync(parent)||readFileSync(parent,'utf8')!==referenceCatalog().get('Colorway.obt').source)
       throw Error('Install the matching regular Colorway base and assets first');
     const pending=[];
     // Preflight the entire family before writing anything. Existing local
     // edits or obsolete material releases require an explicit staged upgrade.
     for(const [file,src] of bundle){
       const path=join(dir,file);
       if(!existsSync(path))pending.push([path,src]);
       else if(readFileSync(path,'utf8')!==src)throw Error('Neumorphic installation conflict: '+path+'; generate a staged family and review differences first');
     }
     for(const [path,src] of pending)writeFileSync(path,src,{flag:'wx'});
     console.log('Added '+pending.length+' missing theme file(s); '+(bundle.size-pending.length)+' already match in '+dir);
   }else{
     mkdirSync(dir,{recursive:true});
     for(const [file,src] of bundle)writeFileSync(join(dir,file),src);
     console.log('Generated '+bundle.size+' theme file(s) in '+dir);
   }
 }
}
