import {assignRoles,prepareColorwayTheme} from './theme-workbench.js';
import {hexToOklab} from './perceptual-color.js';

const hex=rgb=>'#'+rgb.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;

/** Deterministic, bounded 5-bit histogram and weighted diversity selection.
 * Diversity uses cached OKLab coordinates of the emitted swatches.
 * Alpha affects population, not RGB; completely transparent pixels never vote. */
export function extractPhotoPalette(pixels,size=5){
 if(!Number.isInteger(size)||size<1||size>8)throw Error('Invalid palette size');
 if(!(pixels instanceof Uint8Array||pixels instanceof Uint8ClampedArray)||!pixels.length||pixels.length%4||pixels.length>32*32*4)throw Error('Invalid pixel buffer (maximum 32 × 32)');
 const bins=new Map();
 for(let i=0;i<pixels.length;i+=4){
  const a=pixels[i+3]/255;if(a<.063)continue;
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],key=(r>>3)*1024+(g>>3)*32+(b>>3);
  const bin=bins.get(key)??{key,weight:0,sum:[0,0,0]};
  bin.weight+=a;bin.sum[0]+=r*a;bin.sum[1]+=g*a;bin.sum[2]+=b*a;bins.set(key,bin);
 }
 const remaining=[...bins.values()].map(bin=>{
  const rgb=bin.sum.map(v=>v/bin.weight);
  return {...bin,rgb,lab:hexToOklab(hex(rgb))};
 });
 if(!remaining.length)throw Error('Image has no visible pixels');
 remaining.sort((a,b)=>b.weight-a.weight||a.key-b.key);
 const chosen=[remaining.shift()];
 while(chosen.length<size&&remaining.length){
  let best=0,score=-1;
  for(let i=0;i<remaining.length;i++){
   const item=remaining[i],s=Math.sqrt(item.weight)*Math.min(...chosen.map(c=>distance(c.lab,item.lab)));
   if(s>score){score=s;best=i;}
  }
  chosen.push(remaining.splice(best,1)[0]);
 }
 return [...new Set(chosen.map(c=>hex(c.rgb)))];
}

export function photoPaletteTheme(colors){
 if(!Array.isArray(colors)||!colors.length||colors.some(c=>!/^#[0-9a-f]{6}$/i.test(c)))throw Error('Invalid photo palette');
 const unique=[...new Set(colors.map(c=>c.toLowerCase()))];
 const rgb=unique[0].slice(1).match(/../g).map(v=>parseInt(v,16));
 const brightness=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 const anchor=unique.length===1?(brightness>128?'#171717':'#eeeeee'):null;
 const theme=assignRoles(anchor?[...unique,anchor]:unique,'Photo palette');
 if(!theme)throw Error('Could not derive a readable theme');
 return {theme:{...theme,author:'Local image'},anchor};
}

export async function fromPhotoFile(file){
 if(!file||!['image/png','image/jpeg','image/webp','image/gif','image/avif','image/bmp'].includes(file.type))throw Error('Choose a supported raster image (PNG, JPEG, WebP, GIF, AVIF or BMP)');
 if(file.size>25*1024*1024)throw Error('Image exceeds the 25 MB limit');
 const bitmap=await createImageBitmap(file,{resizeWidth:32,resizeHeight:32,resizeQuality:'high'});
 try{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
  ctx.drawImage(bitmap,0,0,32,32);
  const colors=extractPhotoPalette(ctx.getImageData(0,0,32,32).data);
  const result=photoPaletteTheme(colors);
  return {colors,anchor:result.anchor,theme:await prepareColorwayTheme(result.theme)};
 }finally{bitmap.close();}
}
