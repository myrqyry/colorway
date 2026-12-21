import {siteAsset} from './site-assets.js';
import { zipSync, strToU8, strFromU8 } from 'fflate';
import { parseOVT } from './theme-loader.js';
import { serializeOVT } from './theme-workbench.js';
import { THEMES } from './theme-catalog.js';
import {neumorphicRoles} from './material-roles.js';
import {materialVariant} from './material-variant.js';
import { chromaticIconPlan, recolorIcon } from './chromatic-icons.js';

const safePath = (path) => typeof path === 'string' && /^[\w./-]+$/.test(path)
  && !path.startsWith('/') && !path.split('/').some((part) => part === '..' || part === '.' || !part);

export async function buildThemePackage(file, includeBase = true, fetcher = fetch, options = {}) {
  return buildPackage([{file,customSource:options.customSource}],includeBase,fetcher,options);
}

async function buildPackage(selections,includeBase,fetcher,{chromatic=false,finish='standard',forceAncestors=false}={}){
  if (!['standard','neumorphic','perceptual'].includes(finish)) throw Error('Unknown material finish');
  if (!includeBase && (chromatic || finish!=='standard' || forceAncestors || selections.some(s=>s.customSource))) {
    throw new Error('Enhanced package requires the base');
  }
  for(const {file} of selections)
    if (!/^Colorway-[\w-]+\.ovt$/.test(file)) throw Error('Invalid Colorway variant filename');
  const get = async (path) => {
    const response = await fetcher(siteAsset(path));
    if (!response.ok) throw new Error(`Could not package ${path}: HTTP ${response.status}`);
    return response;
  };
  const manifest = await (await get('theme-assets.json')).json();
  if (!Array.isArray(manifest) || !manifest.length || !manifest.every((path) => safePath(path)
    && /^(icons\/colorway\/(?:mingcute|plugins)\/|patterns\/|fonts\/)/.test(path))) {
    throw new Error('Invalid theme asset manifest');
  }
  const companion = [
    'companion/colorway-patterns.lua',
    'companion/colorway-preview.html',
    'companion/README.md',
  ];
  const sources = [...selections.filter(s=>!s.customSource).map(s=>'themes/'+s.file), ...(includeBase ? ['themes/Colorway.obt'] : []),
    ...new Set(manifest), ...companion];
  const entries = {};
  for(const {file,customSource} of selections)if(customSource) entries['themes/'+file]=strToU8(customSource);
  // Keep network demand bounded rather than firing a hundred requests at once.
  for (let i = 0; i < sources.length; i += 8) {
    await Promise.all(sources.slice(i, i + 8).map(async (path) => {
      const bytes = new Uint8Array(await (await get(path)).arrayBuffer());
      entries[path.startsWith('fonts/') || path.startsWith('themes/') || path.startsWith('companion/') ? path : 'themes/' + path] = bytes;
    }));
  }
  for(const {file,customSource} of selections){
    if (chromatic || finish!=='standard' || customSource || forceAncestors) {
      let leaf = parseOVT(strFromU8(entries['themes/'+file]));
      let outputFile = file;
      const root = 'com.myrqyry.Colorway';
      const layers = [{...leaf,file,source:strFromU8(entries['themes/'+file])}];
      const seen = new Set([leaf.meta._id]);
      while (layers[0].meta._extends !== root) {
        const id = layers[0].meta._extends;
        if (!id?.startsWith(root+'.') || seen.has(id)) throw Error('Invalid enhanced theme ancestry');
        seen.add(id);
        const key = id.slice(root.length+1).replace(/[^a-z0-9]/gi,'').toLowerCase();
        const candidate = THEMES.find(t=>t.file.slice(9,-4).replace(/[^a-z0-9]/gi,'').toLowerCase()===key);
        if (!candidate) throw Error('Missing enhanced theme ancestor: '+id);
        const path = 'themes/'+candidate.file;
        const bytes = entries[path] || new Uint8Array(await (await get(path)).arrayBuffer());
        const parent = parseOVT(strFromU8(bytes));
        if (parent.meta._id !== id) throw Error('Incorrect enhanced theme ancestor: '+id);
        entries[path]=bytes;
        layers.unshift({...parent,file:candidate.file,source:strFromU8(bytes)});
      }
      layers.unshift(parseOVT(strFromU8(entries['themes/Colorway.obt'])));
      const vars = new Map(layers.flatMap(layer=>Object.entries(layer.vars)));
      if (customSource) {
        for (const [key,value] of vars) {
          for (const [,path] of value.matchAll(/url\(theme:([^)]*)\)/g)) {
            if (!safePath(path) || !entries['themes/'+path])
              throw Error('Custom theme asset is not packaged: '+key+' ('+path+')');
          }
        }
      }
      let materialRoles = null;
      if (finish !== 'standard') {
        const source = entries['themes/Colorway-Neumorphic.obt'] ? strFromU8(entries['themes/Colorway-Neumorphic.obt']) : await (await get('themes/materials/Colorway-Neumorphic.obt')).text();
        if (parseOVT(source).meta._id !== root+'.Neumorphic') throw Error('Invalid native material base');
        entries['themes/Colorway-Neumorphic.obt'] = strToU8(source);
        const cumulative = new Map(Object.entries(layers[0].vars));
        for (const layer of layers.slice(1)) {
          for (const [key,value] of Object.entries(layer.vars)) cumulative.set(key,value);
          const roles=neumorphicRoles(cumulative,layer.meta._dark,{perceptual:finish==='perceptual'});
          const variant=materialVariant(layer.file,layer.source,roles,{perceptual:finish==='perceptual'});
          entries['themes/'+variant.file]=strToU8(variant.source);
          outputFile=variant.file;
          leaf=parseOVT(variant.source);
          materialRoles=roles;
        }
      }
      if (chromatic) {
        const tokens = {};
        for (const {key,path,target,oldInk,ink} of chromaticIconPlan(vars,materialRoles)) {
          const bytes = entries['themes/'+path];
          if (!bytes) throw Error('Missing chromatic source asset: '+path);
          const colored = strToU8(recolorIcon(strFromU8(bytes),oldInk,ink));
          const dest = 'themes/'+target;
          if (entries[dest] && strFromU8(entries[dest]) !== strFromU8(colored))
            throw Error('Conflicting chromatic icon: '+target);
          entries[dest] = colored;
          tokens[key] = 'url(theme:'+target+')';
        }
        entries['themes/'+outputFile.replace(/\.ovt$/,'-Chromatic.ovt')] = strToU8(serializeOVT({
          id: leaf.meta._id+'.Chromatic', extendsId: leaf.meta._id,
          name: leaf.meta._name+' — Chromatic icons', dark: leaf.meta._dark,
          author: 'myrqyry', tokens,
        }));
      }
    }
  }
  entries.LICENSE = new Uint8Array(await (await get('LICENSE')).arrayBuffer());
  const instructions = await (await get('INSTALL.md')).text();
  entries['INSTALL.md'] = strToU8(instructions);
  // Attribution ships with the actual original palette rather than relying
  // on a website or a misleading locally generated comment.
  entries['THEME_CREDITS.md'] = strToU8(await (await get('THEME_CREDITS.md')).text());
  return zipSync(entries, { level: 6 });
}

export function supportsCustomPackage(theme) {
  return Boolean(theme?.previewTokens && (theme.extendsId === 'com.myrqyry.Colorway' ||
    theme.extendsId?.startsWith('com.myrqyry.Colorway.')));
}
const packageFilename=(file,options)=>file.replace(/\.ovt$/, '') +
  (options.finish==='perceptual' ? '-Neumorphic-Perceptual' : options.finish==='neumorphic' ? '-Neumorphic' : '') +
  (options.chromatic ? '-Chromatic' : '') + '.zip';

// Re-identify the applied custom snapshot, never overwrite a curated theme
// with an edited import that happens to have the same original OBS ID.
async function customSelection(theme){
  if (!supportsCustomPackage(theme)) throw Error('Custom ZIP requires a resolved Colorway parent');
  const tokens=Object.fromEntries(Object.entries(theme.tokens).filter(([k])=>!k.startsWith('--cw_soft_')));
  const clean=value=>String(value||'').replace(/[{}'"\\\r\n]/g,' ').trim();
  const snapshot={name:clean(theme.name)||'Custom palette',author:clean(theme.author)||'Custom palette',
    dark:theme.dark,extendsId:theme.extendsId,tokens};
  const digest=await crypto.subtle.digest('SHA-256',strToU8(JSON.stringify(snapshot)));
  const suffix=Array.from(new Uint8Array(digest).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
  const file='Colorway-Custom-'+suffix+'.ovt';
  const customSource=serializeOVT({...snapshot,id:'com.myrqyry.Colorway.Custom.'+suffix});
  return {file,customSource};
}
export async function buildCustomThemePackage(theme,fetcher=fetch,options={}) {
  const {file,customSource}=await customSelection(theme);
  const bytes=await buildThemePackage(file,true,fetcher,{...options,customSource});
  return {bytes,filename:packageFilename(file,options)};
}
// One archive, one asset fetch, one copy of every common dependency.
// A collection can include catalog filenames or resolved custom snapshots.
export async function buildThemeCollection(items,fetcher=fetch,options={}){
  if(!Array.isArray(items)||!items.length)throw Error('Select at least one palette');
  const unique=new Map();
  for(const item of items){
    let selection;
    if(typeof item==='string'){
      if(!THEMES.some(t=>t.file===item))throw Error('Unknown catalog theme: '+item);
      selection={file:item};
    }else selection=await customSelection(item);
    unique.set(selection.file,selection);
  }
  return buildPackage([...unique.values()],true,fetcher,{...options,forceAncestors:true});
}
export async function downloadThemeCollection(items,options={}){
  const bytes=await buildThemeCollection(items,fetch,options);
  downloadPackageBytes(bytes,packageFilename('Colorway-Collection.ovt',options));
}

export async function downloadCustomThemePackage(theme,options={}) {
  const {bytes,filename}=await buildCustomThemePackage(theme,fetch,options);
  downloadPackageBytes(bytes,filename);
}

export async function downloadThemePackage(file, includeBase = true, options = {}) {
  const bytes = await buildThemePackage(file, includeBase, fetch, options);
  downloadPackageBytes(bytes,packageFilename(file,options));
}

function downloadPackageBytes(bytes,filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Leave enough time for the browser to begin reading the download URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
