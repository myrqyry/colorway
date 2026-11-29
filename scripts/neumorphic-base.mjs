import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {referenceCatalog} from './build-qt-reference-atlas.mjs';
import {softTouchVariant} from './soft-touch-material.mjs';

const id='com.myrqyry.Colorway';
const materialId=id+'.Neumorphic';
const repo=fileURLToPath(new URL('../',import.meta.url));
const token=k=>'var(--cw_soft_'+k+')';
const rim=(reverse=false)=>`border-top-color: ${token(reverse?'rimDark':'rimLight')};
    border-left-color: ${token(reverse?'rimDark':'rimLight')};
    border-bottom-color: ${token(reverse?'rimLight':'rimDark')};
    border-right-color: ${token(reverse?'rimLight':'rimDark')};`;
const line=(a,b,c,vertical=false)=>`qlineargradient(x1:0,y1:0,x2:${vertical?1:0},y2:${vertical?0:1},stop:0 ${token(a)},stop:0.32 ${token(b)},stop:0.76 ${token(b)},stop:1 ${token(c)})`;
const raised=`qradialgradient(cx:0.33,cy:0.18,radius:1.05,fx:0.33,fy:0.18,stop:0 ${token('raisedLight')},stop:0.48 ${token('raisedMid')},stop:0.8 ${token('raisedMid')},stop:1 ${token('raisedDark')})`;
const well=line('wellDark','wellMid','wellLight');
const track=(v)=>line('trackDark','trackMid','trackLight',v);
const signal=(v)=>line('signalDark','signalMid','signalLight',v);
const thumb=line('thumbLight','thumbMid','thumbDark');
// Colors only. Keep original dimensions, icon state mappings and special
// source/recording button selectors. Selected/pressed accent fills retain
// their native ink pairs; directional rims communicate depression.
const material=`
/* colorway-soft-touch-v1: shared Neumorphic material for Colorway. */
QPushButton:enabled:!flat:!checked:!pressed:!hover,
QToolButton:enabled:!checked:!pressed:!hover:!focus {
    background: ${raised};
    color: ${token('ink')};
    ${rim()}
}
QPushButton:enabled:!flat:!checked:hover:!pressed,
QToolButton:enabled:!checked:hover:!pressed {
    background: ${raised};
    color: ${token('ink')};
    border-color: var(--primary);
}
QPushButton:enabled:pressed, QToolButton:enabled:pressed {
    ${rim(true)}
}
QToolButton:enabled:checked:!pressed:!hover {
    background: ${raised};
    color: ${token('ink')};
    border-top-color: var(--primary);
    border-left-color: var(--primary);
    border-bottom-color: ${token('rimDark')};
    border-right-color: ${token('rimDark')};
}
QLineEdit:enabled:!read-only:!focus:!hover,
QComboBox:enabled:!focus:!hover:!on,
QSpinBox:enabled:!focus:!hover,
QDoubleSpinBox:enabled:!focus:!hover,
QDateTimeEdit:enabled:!focus:!hover {
    background: ${well};
    color: ${token('inputInk')};
    ${rim(true)}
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
QSlider::add-page:vertical:enabled,
QSlider::sub-page:vertical:enabled { background: ${signal(true)}; }
QSlider::handle:horizontal:enabled:!hover:!pressed,
QSlider::handle:vertical:enabled:!hover:!pressed { background: ${thumb}; }
QScrollBar::handle:vertical:enabled:!hover:!pressed,
QScrollBar::handle:horizontal:enabled:!hover:!pressed {
    background: ${line('scrollLight','scrollMid','scrollDark',true)};
}
/* Native selected tab underline, focus and label ink remain untouched. */
QDockWidget::title {
    border-bottom-color: ${token('rimDark')};
}
`;
// Unchanged OVTs can only use roles that are already present. Keep their
// face/ink pairs intact; depth comes from directional rims and track lips.
const safe={
 raisedLight:'var(--button_bg)',raisedMid:'var(--button_bg)',raisedDark:'var(--button_bg)',
 ink:'var(--on_button)',inputInk:'var(--on_input)',
 wellDark:'var(--input_bg)',wellMid:'var(--input_bg)',wellLight:'var(--input_bg)',
 rimLight:"'rgba(255, 255, 255, 0.26)'",rimDark:"'rgba(0, 0, 0, 0.42)'",
 trackDark:'var(--bg_base)',trackMid:'var(--button_bg)',trackLight:'var(--input_border)',
 signalDark:'var(--primary)',signalMid:'var(--primary)',signalLight:'var(--primary)',
 thumbLight:'var(--text_bright)',thumbMid:'var(--text_bright)',thumbDark:'var(--text_bright)',
 scrollLight:'var(--scrollbar_hover)',scrollMid:'var(--scrollbar_handle)',scrollDark:'var(--scrollbar_down)'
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
export function materialBase(){
 return `@OBSThemeMeta {
    name: 'Colorway Neumorphic';
    id: '${materialId}';
    extends: '${id}';
    author: 'myrqyry';
    dark: 'true';
}
@OBSThemeVars {
${declarations(safe)}
}
${material}`;
}
export function neumorphicBundle(catalog=referenceCatalog()){
 const bundle=new Map([['Colorway-Neumorphic.obt',materialBase()]]);
 for(const [file,t] of catalog){
   if(!file.endsWith('.ovt'))continue;
   const {roles}=softTouchVariant(file,catalog);
   // Preserve the original thumb center and scrollbar semantic colors.
   Object.assign(roles,{thumbMid:'var(--text_bright)',scrollLight:'var(--scrollbar_hover)',
     scrollMid:'var(--scrollbar_handle)',scrollDark:'var(--scrollbar_down)'});
   bundle.set(file.replace(/^Colorway-/,'Colorway-Neumorphic-'),insertRoles(remapMeta(t.source),roles));
 }
 return bundle;
}
export function dropInBase(catalog=referenceCatalog()){
 return insertRoles(catalog.get('Colorway.obt').source,safe)+material;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {values}=parseArgs({options:{output:{type:'string'},'drop-in':{type:'boolean'},'write-base':{type:'boolean'}}});
 if(values['write-base']){
   const path=join(repo,'themes/materials/Colorway-Neumorphic.obt');
   mkdirSync(dirname(path),{recursive:true});writeFileSync(path,materialBase());
 }else{
   if(!values.output)throw Error('Supply --output DIRECTORY (optional --drop-in)');
   const dir=resolve(values.output);
   // A drop-in is generated to a staging location, never over an installed base.
   if(values['drop-in']&&existsSync(join(dir,'Colorway.obt')))throw Error('Refusing to overwrite an existing Colorway base; use an empty staging directory');
   const bundle=values['drop-in']?new Map([['Colorway.obt',dropInBase()]]):neumorphicBundle();
   mkdirSync(dir,{recursive:true});
   for(const [file,src] of bundle)writeFileSync(join(dir,file),src);
   console.log('Generated '+bundle.size+' theme file(s) in '+dir);
 }
}
