import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {referenceCatalog,themeLayers} from './build-qt-reference-atlas.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {softTouchRoles} from '../src/material-roles.js';

export function softTouchVariant(file,catalog=referenceCatalog(),{perceptual=false}={}){
  const suffix=perceptual?'SoftTouch.Perceptual':'SoftTouch';
  if(!file.endsWith(".ovt"))throw Error("Choose a curated palette variant");
  const layers=themeLayers(catalog,file);
  const parent=layers.at(-1), parsed=parseOVT(parent.source);
  const vars=new Map(layers.flatMap(t=>Object.entries(parseOVT(t.source).vars)));
  const dark=parsed.meta._dark;
  const roles=softTouchRoles(vars,dark,{perceptual});
  const token=k=>'var(--cw_soft_'+k+')';
  const gradient=(a,b,c)=>'qlineargradient(x1:0,y1:0,x2:0.8,y2:1,stop:0 '+token(a)+',stop:0.46 '+token(b)+',stop:1 '+token(c)+')';
  const raised=gradient('raisedLight','raisedMid','raisedDark');
  const recessed=gradient('wellDark','wellMid','wellLight');
  const channel=(a,b,c,vertical)=>'qlineargradient(x1:0,y1:0,x2:'+(vertical?1:0)+',y2:'+(vertical?0:1)+',stop:0 '+token(a)+',stop:0.45 '+token(b)+',stop:1 '+token(c)+')';
  const rim='border-top-color: '+token('rimLight')+'; border-left-color: '+token('rimLight')+'; border-bottom-color: '+token('rimDark')+'; border-right-color: '+token('rimDark')+';';
  const reversed='border-top-color: '+token('rimDark')+'; border-left-color: '+token('rimDark')+'; border-bottom-color: '+token('rimLight')+'; border-right-color: '+token('rimLight')+';';
  const source=`@OBSThemeMeta {
    name: '${parent.name} — Soft Touch${perceptual?' Perceptual':''}';
    id: '${parent.id}.${suffix}';
    extends: '${parent.id}';
    author: 'myrqyry';
    dark: '${dark}';
}
@OBSThemeVars {
${Object.entries(roles).map(([k,v])=>'    --cw_soft_'+k+': '+v+';').join('\n')}
}
/* colorway-soft-touch-v1: opt-in native material contract for Aftermarket. */
QPushButton:enabled:!flat:!checked:!pressed:!hover,
QToolButton:enabled:!checked:!pressed:!hover:!focus {
    background: ${raised};
    color: ${token('ink')};
    ${rim}
}
QPushButton:enabled:!flat:!checked:hover:!pressed,
QToolButton:enabled:!checked:hover:!pressed {
    background: ${raised};
    color: ${token('ink')};
    border-color: var(--primary);
}
QPushButton:pressed:enabled:!checked,
QToolButton:pressed:enabled:!checked {
    background: ${recessed};
    color: ${token('inputInk')};
    ${reversed}
}
QLineEdit:enabled:!read-only:!focus:!hover,
QComboBox:enabled:!focus:!hover,
QSpinBox:enabled:!focus:!hover,
QDoubleSpinBox:enabled:!focus:!hover {
    background: ${recessed};
    color: ${token('inputInk')};
    ${reversed}
}
QSlider::groove:horizontal:enabled,
QSlider::add-page:horizontal:enabled,
#hVolumeWidgets VolumeControl QSlider::groove:horizontal:enabled {
    background: ${channel('trackDark','trackMid','trackLight',false)};
}
QSlider::sub-page:horizontal:enabled {
    background: ${channel('signalDark','signalMid','signalLight',false)};
}
QSlider::groove:vertical:enabled,
#vVolumeWidgets VolumeControl QSlider::groove:vertical:enabled {
    background: ${channel('trackDark','trackMid','trackLight',true)};
}
QSlider::add-page:vertical:enabled,
QSlider::sub-page:vertical:enabled {
    background: ${channel('signalDark','signalMid','signalLight',true)};
}
QSlider::handle:horizontal:enabled:!hover:!pressed,
QSlider::handle:vertical:enabled:!hover:!pressed {
    background: ${gradient('thumbLight','thumbLight','thumbDark')};
}
`;
  return {source,roles,file:parent.file.replace(/\.ovt$/,perceptual?'-SoftTouch-Perceptual.ovt':'-SoftTouch.ovt'),id:parent.id+'.'+suffix};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {values}=parseArgs({options:{theme:{type:'string',multiple:true},output:{type:'string'},perceptual:{type:'boolean'}}});
  if(!values.output||!values.theme?.length)throw Error('Supply --output DIRECTORY and one or more --theme Colorway-….ovt');
  const catalog=referenceCatalog();
  const variants=values.theme.map(file=>softTouchVariant(file,catalog,{perceptual:values.perceptual}));
  mkdirSync(values.output,{recursive:true});
  for(const v of variants){writeFileSync(join(values.output,v.file),v.source);console.log(v.id);}
}
