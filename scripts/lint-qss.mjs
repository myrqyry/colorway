#!/usr/bin/env node
// QSS lint for Colorway themes. See docs/QSS_GOTCHAS.md for the invariants
// each check encodes. This is a structural lint, not a Qt parser: it catches
// the mistakes that silently unstyle widgets in OBS (undefined tokens, math
// OBS never evaluates, hand-edited generated blocks, stale mirrors).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  injectButtonIconRules,
  injectStateOverrides,
  normalizeBaseIcons,
  renderStateOverrides,
} from './theme-state-tokens.mjs';
import { decodeObsFunctionValue, quoteObsThemeFunctions } from '../src/theme-value-codec.js';

// Tokens OBS itself injects into @OBSThemeVars at load time; they are never
// defined in a theme file and must not be reported as undefined.
export const OBS_PROVIDED_VARS = new Set(['--obsFontScale', '--obsPadding']);

// Marker blocks owned by generators. Anything between start/end is
// overwritten by `pnpm sync:themes`; the start marker must say so.
export const GENERATED_BLOCKS = new Set(['state-tokens', 'button-icons']);
// Marker blocks that look generated but are hand-authored sections.
export const HAND_AUTHORED_BLOCKS = new Set(['shape-tokens', 'shape-rules']);

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');

export function themeVarsBlock(text) {
  const start = text.indexOf('@OBSThemeVars');
  if (start === -1) return null;
  const open = text.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) {
      return { start, open, close: i, body: text.slice(open + 1, i) };
    }
  }
  return null;
}

export function definedVars(text) {
  const block = themeVarsBlock(text);
  const vars = new Map();
  if (!block) return vars;
  for (const line of stripComments(block.body).split('\n')) {
    const match = line.match(/^\s*(--[\w-]+)\s*:\s*(.+?);\s*$/);
    if (match) vars.set(match[1], decodeObsFunctionValue(match[2].trim()));
  }
  return vars;
}

export function lintThemeText(name, text, inheritedVars = new Set()) {
  const problems = [];
  const fail = (message) => problems.push(`${name}: ${message}`);
  const block = themeVarsBlock(text);
  if (!block) {
    fail('missing @OBSThemeVars block');
    return problems;
  }
  const clean = stripComments(text);

  // Undefined var(--token) references resolve to nothing in Qt and silently
  // drop the declaration.
  const defined = new Set([...definedVars(text).keys(), ...inheritedVars, ...OBS_PROVIDED_VARS]);
  for (const ref of new Set(clean.match(/var\((--[\w-]+)\)/g) ?? [])) {
    const token = ref.slice(4, -1);
    if (!defined.has(token)) fail(`undefined token reference var(${token})`);
  }

  // OBS evaluates calc()/min()/max() only while parsing @OBSThemeVars.
  // Anywhere else the declaration is dropped; precompute a token instead.
  const outside = clean.slice(0, block.start) + clean.slice(block.close + 1);
  for (const match of outside.matchAll(/\b(calc|min|max)\s*\(/g)) {
    const line = outside.slice(0, match.index).split('\n').length;
    fail(`${match[1]}() outside @OBSThemeVars (near line ${line}); precompute a token`);
  }

  // Generated/hand-authored marker balance and contract wording.
  const stack = [];
  for (const match of text.matchAll(/\/\* colorway:([\w-]+):(start|end)([^*]*)\*\//g)) {
    const [, blockName, edge, suffix] = match;
    if (edge === 'start') {
      stack.push(blockName);
      if (GENERATED_BLOCKS.has(blockName) && !/@generated.*DO NOT EDIT/.test(suffix)) {
        fail(`colorway:${blockName}:start marker lacks the @generated DO NOT EDIT contract`);
      }
      if (HAND_AUTHORED_BLOCKS.has(blockName) && !/hand-authored/.test(suffix)) {
        fail(`colorway:${blockName}:start marker must say it is hand-authored, not generated`);
      }
    } else if (stack.pop() !== blockName) {
      fail(`unbalanced colorway:${blockName}:end marker`);
    }
  }
  for (const unclosed of stack) fail(`unclosed colorway:${unclosed}:start marker`);

  // Aftermarket texture slots: the annotation is how the companion tool
  // finds injection points, so it must ride on the declaration line.
  for (const [index, line] of text.split('\n').entries()) {
    if (/background-image:\s*var\(--cw_texture_/.test(line)
        && !line.includes('aftermarket-surface:')) {
      fail(`texture slot without aftermarket-surface annotation (line ${index + 1})`);
    }
  }
  return problems;
}

function parseMeta(text) {
  return {
    id: text.match(/id:\s*'([^']+)'/)?.[1],
    extends: text.match(/extends:\s*'([^']+)'/)?.[1],
  };
}

export function lintRepo(repoRoot) {
  const themesDir = path.join(repoRoot, 'themes');
  const publicDir = path.join(repoRoot, 'public', 'themes');
  const files = ['Colorway.obt',
    ...readdirSync(themesDir).filter((f) => /^Colorway-.*\.ovt$/.test(f)).sort()];
  const texts = new Map(files.map((f) => [f, readFileSync(path.join(themesDir, f), 'utf8')]));
  const fileById = new Map(files.map((f) => [parseMeta(texts.get(f)).id, f]));

  const inheritedCache = new Map();
  const inheritedVars = (file, seen = new Set()) => {
    if (inheritedCache.has(file)) return inheritedCache.get(file);
    if (seen.has(file)) return new Set();
    seen.add(file);
    const parent = fileById.get(parseMeta(texts.get(file)).extends);
    const vars = parent
      ? new Set([...inheritedVars(parent, seen), ...definedVars(texts.get(parent)).keys()])
      : new Set();
    inheritedCache.set(file, vars);
    return vars;
  };

  const problems = [];
  for (const file of files) {
    problems.push(...lintThemeText(file, texts.get(file), inheritedVars(file)));
    // themes/ is the source of truth; public/themes/ is its byte mirror.
    const mirror = path.join(publicDir, file);
    if (!existsSync(mirror)) problems.push(`${file}: missing public/themes mirror`);
    else if (readFileSync(mirror, 'utf8') !== texts.get(file)) {
      problems.push(`${file}: public/themes mirror is stale; run pnpm sync:themes`);
    }
  }

  // Generator freshness for the base: re-running the sync pipeline over the
  // checked-in base must be a fixed point. (Variant state-token freshness is
  // covered by test/theme-state-contrast.test.js; mirrors are checked above.)
  const base = texts.get('Colorway.obt');
  const regenerated = quoteObsThemeFunctions(injectButtonIconRules(
    injectStateOverrides(normalizeBaseIcons(base),
      renderStateOverrides(definedVars(base)))));
  if (regenerated !== base) {
    problems.push('Colorway.obt: generated blocks are stale; run pnpm sync:themes');
  }

  // The Settings/Filters backdrop rules must stay the final declarations in
  // the base (inside the generated button-icons footer): OBS 32.2 Qt leaves
  // QPalette::Window black in light variants when they appear earlier.
  const tail = base.trimEnd();
  if (!tail.endsWith('/* colorway:button-icons:end @generated */')) {
    problems.push('Colorway.obt: button-icons generated block is not the final block');
  }
  const filtersAt = tail.lastIndexOf('OBSBasicFilters {');
  const settingsAt = tail.lastIndexOf('OBSBasicSettings {');
  if (!(filtersAt !== -1 && settingsAt > filtersAt)) {
    problems.push('Colorway.obt: OBSBasicFilters/OBSBasicSettings backdrop footer out of order');
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repoRoot = fileURLToPath(new URL('../', import.meta.url));
  const problems = lintRepo(repoRoot);
  if (problems.length) {
    console.error(`lint:qss found ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log('lint:qss ok');
}
