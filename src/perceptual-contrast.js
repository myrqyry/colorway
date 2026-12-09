import {hexToOklch,oklchToHex,perceptualDistance,mixColor} from './perceptual-color.js';
import {contrast} from '../scripts/theme-state-tokens.mjs';

// Preserve hue, reduce chroma only to fit sRGB, and verify the rounded
// output against every actual background. Search both lightness directions;
// a mixed set of surfaces can have an interior feasible interval.
export function perceptualInk(preferred,surfaces,minimum=4.5) {
  if(!/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(preferred))throw Error('invalid ink seed: '+preferred);
  if(!Array.isArray(surfaces)||!surfaces.length)throw Error('ink needs surfaces');
  if(preferred.length===9)preferred=mixColor(surfaces[0],preferred.slice(0,7),parseInt(preferred.slice(7),16)/255,'srgb');
  const passes=color=>surfaces.every(bg=>contrast(color,bg)>=minimum);
  if(passes(preferred))return preferred;
  const {L,C,h}=hexToOklch(preferred);
  const at=t=>oklchToHex(t,C,h);
  const candidates=[];
  for(const end of [0,1]){
    let previous=L;
    for(let i=1;i<=128;i++){
      const current=L+(end-L)*i/128;
      if(passes(at(current))){
        let bad=previous,good=current;
        for(let j=0;j<16;j++){
          const mid=(bad+good)/2;
          if(passes(at(mid)))good=mid;else bad=mid;
        }
        candidates.push(at(good));break;
      }
      previous=current;
    }
  }
  if(!candidates.length)throw Error('no shared accessible ink for '+surfaces.join(','));
  return candidates.sort((a,b)=>perceptualDistance(preferred,a)-perceptualDistance(preferred,b))[0];
}
