import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {referenceCatalog,themeLayers} from './build-qt-reference-atlas.mjs';
import {parseOVT} from '../src/theme-loader.js';
import {resolveAlias,legibleInk} from './theme-state-tokens.mjs';
import {mixColor} from '../src/perceptual-color.js';

function legacyMix(a,b,t){
  if(!/^#[\da-f]{6}$/i.test(a)||!/^#[\da-f]{6}$/i.test(b)) throw Error('Soft Touch requires opaque surface colors');
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}
export function softTouchVariant(file,catalog=referenceCatalog(),{perceptual=false}={}){
  const mix=perceptual ? (a,b,t)=>mixColor(a,b,t,'oklab') : legacyMix;
  const suffix=perceptual?'SoftTouch.Perceptual':'SoftTouch';
  if(!file.endsWith(".ovt"))throw Error("Choose a curated palette variant");
  const layers=themeLayers(catalog,file);
  const parent=layers.at(-1), parsed=parseOVT(parent.source);
  const vars=new Map(layers.flatMap(t=>Object.entries(parseOVT(t.source).vars)));
  const color=k=>resolveAlias(vars,k);
  const dark=parsed.meta._dark, surface=color('--button_bg'), well=color('--input_bg');
  // Same-tone material; broad diffuse face, stronger directional rim.
  const roles={
    raisedLight:mix(surface,'#ffffff',dark?.105:.32),
    raisedMid:surface,
    raisedDark:mix(surface,'#000000',dark?.24:.10),
    rimLight:mix(surface,'#ffffff',dark?.22:.65),
    rimDark:mix(surface,'#000000',dark?.40:.20),
    wellDark:mix(well,'#000000',dark?.30:.13),
    wellMid:well,
    wellLight:mix(well,'#ffffff',dark?.075:.24),
    thumbLight:mix(color('--text_bright'),'#ffffff',.20),
    thumbDark:mix(color('--text_bright'),'#000000',.18),
  };
  // Mid-luminance palettes can straddle the black/white contrast boundary.
  // Reduce relief only as necessary; never trade readable ink for depth.
  const fitInk=(preferred,keys,base)=>{
    for(let i=0;i<=8;i++){
      const candidates=keys.map(k=>roles[k]);
      try{return legibleInk(preferred,[...candidates,base],4.5);}
      catch(error){
        if(!error.message.startsWith('no shared accessible ink')||i===8)throw error;
        for(const k of keys)roles[k]=mix(roles[k],base,i===7?1:.45);
      }
    }
  };
  roles.ink=fitInk(color('--on_button'),['raisedLight','raisedDark'],surface);
  roles.inputInk=fitInk(color('--on_input'),['wellDark','wellLight'],well);
  // Cross-section of a molded track: dark lip, colored bed, soft reflected edge.
  const track=color('--button_bg'), signal=color('--primary');
  Object.assign(roles,{
    trackDark:mix(track,'#000000',dark?.32:.15),
    trackMid:track,
    trackLight:mix(track,'#ffffff',dark?.09:.26),
    signalDark:mix(signal,'#000000',.16),
    signalMid:signal,
    signalLight:mix(signal,'#ffffff',.12),
  });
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
