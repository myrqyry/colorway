const materialId='com.myrqyry.Colorway.Neumorphic';
const declarations=roles=>Object.entries(roles).map(([key,value])=>'    --cw_soft_'+key+': '+value+';').join('\n');
function insertRoles(source,roles){
 const block=/@OBSThemeVars\s*\{[\s\S]*?\}/;
 if(!block.test(source))throw Error('Missing theme vars');
 return source.replace(block,v=>v.slice(0,-1)+'\n'+declarations(roles)+'\n}');
}
function remapMeta(source){
 return source.replace(/@OBSThemeMeta\s*\{[\s\S]*?\}/,meta=>meta.replace(/((?:id|extends):\s*')com\.myrqyry\.Colorway/g,'$1'+materialId));
}
export function materialVariant(file,original,roles,{perceptual=false}={}){
   let source=remapMeta(original), output=file.replace(/^Colorway-/,'Colorway-Neumorphic-');
   if(perceptual){
     output=output.replace(/\.ovt$/,'-Perceptual.ovt');
     source=source.replace(/@OBSThemeMeta\s*\{[\s\S]*?\}/,meta=>meta
       .replace(/(name:\s*')([^']+)(')/, '$1$2 — Perceptual$3')
       .replace(/(id:\s*')([^']+)(')/, '$1$2.Perceptual$3')
       .replace(/(extends:\s*')([^']+)(')/, (all,start,parent,end)=>start+parent+(parent===materialId?'':'.Perceptual')+end));
   }
   return {file:output,source:insertRoles(source,roles)};
}
