// SPDX-License-Identifier: GPL-3.0-or-later
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { THEMES } from '../src/theme-catalog.js';
import { parseOVT } from '../src/theme-loader.js';
import { resolveExportPalette, toChatterinoTheme } from '../src/theme-conversions.js';

const args = process.argv.slice(2);
if (args.length !== 1) {
  console.error('Usage: node scripts/export-chatterino-themes.mjs /path/to/Chatterino/Themes');
  process.exit(1);
}
const out = resolve(args[0]);
const root = new URL('../themes/', import.meta.url);
const base = parseOVT(readFileSync(new URL('Colorway.obt',root),'utf8'));
const files = THEMES.map(({file}) => {
  const v = parseOVT(readFileSync(new URL(file,root),'utf8'));
  const json = toChatterinoTheme(resolveExportPalette({...base.vars,...v.vars,_name:v.meta._name,_dark:v.meta._dark}));
  return {name:file.replace(/\.ovt$/,'.json'), content:JSON.stringify(json,null,2)+'\n'};
});
mkdirSync(out,{recursive:true});
let created=0, unchanged=0, preserved=0;
for (const {name,content} of files) {
  const path=join(out,name);
  if (existsSync(path)) {
    if (readFileSync(path,'utf8') === content) unchanged++;
    else { preserved++; console.warn('Preserved existing custom theme:',path); }
    continue;
  }
  writeFileSync(path,content,{flag:'wx'});
  created++;
}
console.log(`Chatterino themes: ${created} created, ${unchanged} unchanged, ${preserved} existing custom files preserved — ${out}`);
