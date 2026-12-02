// Dependency-free SDR sRGB color operations. Hex is CSS #RRGGBB[AA],
// not Qt's #AARRGGBB. Alpha is straight; compositing is explicit.
// OKLab matrices: Björn Ottosson, https://bottosson.github.io/posts/oklab/
const clamp = n => Math.max(0, Math.min(1, n));
const byte = n => Math.round(clamp(n)*255).toString(16).padStart(2,'0');
function finite(...values) {
  if (!values.every(Number.isFinite)) throw new TypeError('Color components must be finite');
}
function parseHex(hex, alpha = false) {
  if (typeof hex !== 'string' || !(alpha ? /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i : /^#[0-9a-f]{6}$/i).test(hex))
    throw new TypeError('Expected hex color #RRGGBB' + (alpha ? '[AA]' : ''));
  const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
  return alpha ? [...rgb,hex.length===9 ? parseInt(hex.slice(7),16)/255 : 1] : rgb;
}
const toLinear = c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
const toSrgb = c => c <= .0031308 ? 12.92*c : 1.055*c**(1/2.4)-.055;
const encode = rgb => '#'+rgb.map(byte).join('');
function linearToLab([r,g,b]) {
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.7936177850*m-.0040720468*s,
    1.9779984951*l-2.4285922050*m+.4505937099*s,
    .0259040371*l+.7827717662*m-.8086757660*s];
}
function labToLinear([L,a,b]) {
  const l=(L+.3963377774*a+.2158037573*b)**3;
  const m=(L-.1055613458*a-.0638541728*b)**3;
  const s=(L-.0894841775*a-1.2914855480*b)**3;
  return [4.0767416621*l-3.3077115913*m+.2309699292*s,
    -1.2684380046*l+2.6097574011*m-.3413193965*s,
    -.0041960863*l-.7034186147*m+1.7076147010*s];
}
function polar([L,a,b]) {
  return {L,C:Math.hypot(a,b),h:Math.atan2(b,a)*180/Math.PI};
}
export function hexToOklab(hex) { return linearToLab(parseHex(hex).map(toLinear)); }
export function hexToOklch(hex) { return polar(hexToOklab(hex)); }
// Constant lightness/hue chroma reduction. This is intentionally not
// the CSS Color 4 local-MINDE algorithm. Tolerance only absorbs matrix
// roundoff at the boundary; clamp happens after chroma has been fitted.
export function oklchToHex(L,C,h) {
  finite(L,C,h);
  L=clamp(L);
  if(L===0)return '#000000';
  if(L===1)return '#ffffff';
  C=Math.max(0,C);
  const angle=(h%360)*Math.PI/180;
  const at = c => labToLinear([L,c*Math.cos(angle),c*Math.sin(angle)]);
  const inside = rgb => rgb.every(n => n>=-1e-7 && n<=1+1e-7);
  // All in-gamut sRGB colors have OKLCH chroma below 0.5.
  let lo=0,hi=Math.min(C,.5),rgb=at(hi);
  if(!inside(rgb)){
    for(let i=0;i<28;i++){
      const mid=(lo+hi)/2;
      if(inside(at(mid)))lo=mid;else hi=mid;
    }
    rgb=at(lo);
  }
  return encode(rgb.map(toSrgb));
}
export function perceptualDistance(a,b) {
  const x=hexToOklab(a),y=hexToOklab(b);
  return Math.hypot(...x.map((n,i)=>n-y[i]));
}
export function mixColor(a,b,t,space='oklab') {
  finite(t);
  if(!['srgb','linear','oklab'].includes(space))throw new TypeError('Unknown interpolation space');
  const from=parseHex(a),to=parseHex(b);
  t=clamp(t);
  if(t===0)return encode(from);
  if(t===1)return encode(to);
  const mix=(x,y)=>x.map((n,i)=>n+(y[i]-n)*t);
  if(space==='srgb')return encode(mix(from,to));
  const x=from.map(toLinear),y=to.map(toLinear);
  if(space==='linear')return encode(mix(x,y).map(toSrgb));
  const {L,C,h}=polar(mix(linearToLab(x),linearToLab(y)));
  return oklchToHex(L,C,h);
}
// Porter-Duff source over, with straight alpha input and output.
// Compositing in encoded sRGB is an explicit compatibility mode.
export function compositeOver(source,destination,space='linear') {
  if(!['srgb','linear'].includes(space))throw new TypeError('Unknown compositing space');
  const s=parseHex(source,true),d=parseHex(destination,true);
  const a=s[3]+d[3]*(1-s[3]);
  if(a===0)return '#00000000';
  const decode=space==='linear'?toLinear:n=>n;
  const encodeChannel=space==='linear'?toSrgb:n=>n;
  const rgb=s.slice(0,3).map((n,i)=>encodeChannel((decode(n)*s[3]+decode(d[i])*d[3]*(1-s[3]))/a));
  return encode([...rgb,a]);
}
