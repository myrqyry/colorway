import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sourceDir = join(root, 'icons/custom/plugins');
const outputDir = join(root, 'icons/colorway/plugins');
const {normalInk, selectedInk} = JSON.parse(readFileSync(join(root, 'icons/mingcute-map.json'), 'utf8'));

// Keep authored plugin artwork distinct from pinned upstream MingCute assets.
export function buildPluginIcons() {
  const files = readdirSync(sourceDir).filter(name => /^[a-z0-9-]+\.svg$/.test(name)).sort();
  const sources = files.map(name => {
    const source = readFileSync(join(sourceDir, name), 'utf8');
    if (!source.startsWith('<svg ') || !source.includes('viewBox="0 0 24 24"')
        || !source.includes('width="24" height="24"') || !source.includes('currentColor')
        || /<script|<image|\bon\w+=|href=/i.test(source)) {
      throw new Error('Unexpected custom plugin icon: ' + name);
    }
    return [name, source];
  });
  const bindingsSource = readFileSync(join(sourceDir, 'bindings.json'), 'utf8');
  const bindings = JSON.parse(bindingsSource);
  if (bindings.version !== 1 || !['sources', 'docks', 'filters', ...(Object.hasOwn(bindings, 'dockClasses') ? ['dockClasses'] : [])].every(kind =>
      bindings[kind] && typeof bindings[kind] === 'object' && !Array.isArray(bindings[kind])
      && Object.entries(bindings[kind]).every(([id, glyph]) =>
        /^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/.test(id) && typeof glyph === 'string' && files.includes(glyph + '.svg')))) {
    throw new Error('Invalid plugin icon bindings');
  }
  mkdirSync(outputDir, {recursive: true});
  writeFileSync(join(outputDir, 'bindings.json'), bindingsSource);
  const assets = ['icons/colorway/plugins/bindings.json'];
  for (const [polarity, ink] of [['normal', normalInk], ['selected', selectedInk]]) {
    const dir = join(outputDir, polarity);
    mkdirSync(dir, {recursive: true});
    for (const name of readdirSync(dir)) {
      if (name.endsWith('.svg') && !files.includes(name)) rmSync(join(dir, name));
    }
    for (const [name, source] of sources) {
      writeFileSync(join(dir, name), source.replaceAll('currentColor', ink)
        .replace('width="24" height="24"', 'width="16" height="16"'));
      assets.push('icons/colorway/plugins/' + polarity + '/' + name);
    }
  }
  return assets;
}
