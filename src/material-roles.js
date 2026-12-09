import {resolveAlias,contrast,legibleInk} from '../scripts/theme-state-tokens.mjs';
import {mixColor} from './perceptual-color.js';

// Shared deterministic material roles. The browser and native generators
// use identical authored stops; Qt and browser interpolate in sRGB.
function legacyMix(a,b,t){
  if(!/^#[\da-f]{6}$/i.test(a)||!/^#[\da-f]{6}$/i.test(b)) throw Error('Soft Touch requires opaque surface colors');
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}
export function softTouchRoles(vars,dark,{perceptual=false}={}){
  const mix=perceptual ? (a,b,t)=>mixColor(a,b,t,'oklab') : legacyMix;
  const color=k=>resolveAlias(vars,k);
  const surface=color('--button_bg'), well=color('--input_bg');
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
  return roles;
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
export function neumorphicRoles(vars,dark,{perceptual=false}={}){
 const mix=perceptual ? (a,b,t)=>mixColor(a,b,t,'oklab') : legacyMix;
 const roles=softTouchRoles(vars,dark,{perceptual});
   const color=k=>resolveAlias(vars,k);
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
   ]){
     const surfaces=sampledRamp(rampKeys(background).map(k=>roles[k]));
     const mid=legibleInk(color(seed),surfaces,3);
     roles[role]=mid;
     roles[role+'Mid']=mid;
     // Preserve the already-fitted interaction color at the center.
     // Attenuate each edge independently against the whole rail.
     for(const [suffix,pole,amount] of [['Light','#ffffff',dark?.16:.28],['Dark','#000000',dark?.22:.16]]){
       let edge=mix(mid,pole,amount);
       for(let i=0;i<=20;i++){
         if(sampledRamp([edge,mid,mid]).every(c=>surfaces.every(b=>contrast(c,b)>=3)))break;
         edge=i===20?mid:mix(edge,mid,.4);
       }
       roles[role+suffix]=edge;
     }
   }
 return roles;
}

export function materialPreviewTokens(input,finish){
 if(finish==='standard')return {};
 if(!['neumorphic','perceptual'].includes(finish))throw Error('Unknown material finish: '+finish);
 const roles=neumorphicRoles(new Map(Object.entries(input)),input._dark!==false,{perceptual:finish==='perceptual'});
 return Object.fromEntries(Object.entries(roles).map(([key,value])=>['--cw_soft_'+key,value]));
}
