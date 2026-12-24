import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { lintRepo, lintThemeText } from '../scripts/lint-qss.mjs';
import { renderButtonIconRules } from '../scripts/theme-state-tokens.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = readFileSync(new URL('../themes/Colorway.obt', import.meta.url), 'utf8');

test('lint:qss passes on the checked-in corpus', () => {
  assert.deepEqual(lintRepo(root), []);
});

test('lint catches undefined tokens and math outside @OBSThemeVars', () => {
  const text = `@OBSThemeVars { --bg_base: #000; --pad: calc(2px + var(--obsPadding)); }
QWidget { color: var(--nope); padding: calc(1px + 2px); width: min(3px, 4px); }`;
  const problems = lintThemeText('fixture', text);
  assert.ok(problems.some((p) => p.includes('undefined token reference var(--nope)')));
  assert.ok(problems.some((p) => p.includes('calc() outside @OBSThemeVars')));
  assert.ok(problems.some((p) => p.includes('min() outside @OBSThemeVars')));
  // OBS-provided tokens are not undefined.
  assert.ok(!problems.some((p) => p.includes('--obsPadding')));
});

test('lint catches marker contract and balance violations', () => {
  const text = `@OBSThemeVars { --bg_base: #000; }
/* colorway:state-tokens:start */
QWidget { color: var(--bg_base); }`;
  const problems = lintThemeText('fixture', text);
  assert.ok(problems.some((p) => p.includes('DO NOT EDIT contract')));
  assert.ok(problems.some((p) => p.includes('unclosed colorway:state-tokens:start')));
});

test('lint catches texture slots without aftermarket annotations', () => {
  const text = `@OBSThemeVars { --cw_texture_settings: none; }
OBSBasicSettings { background-image: var(--cw_texture_settings); }`;
  assert.ok(lintThemeText('fixture', text)
    .some((p) => p.includes('aftermarket-surface annotation')));
});

test('button-icon shared state declarations are factored, icons stay per binding', () => {
  const block = renderButtonIconRules(base);
  // Each shared declaration body appears once, not once per binding.
  for (const body of [
    'background: var(--icon_button_hover_bg);',
    'background: var(--primary); color: var(--on_primary);',
    'background: var(--button_bg_disabled); color: var(--on_button_disabled);',
    'border-color: var(--primary);',
  ]) {
    assert.equal(block.split(body).length - 1, 1, body);
  }
  // Per-binding icon rules survive for base/checked/checked-hover.
  assert.match(block, /QPushButton\.icon-plus \{ icon: var\(--cw_icon_plus_base\); \}/);
  assert.match(block,
    /QPushButton\.icon-plus:checked, QPushButton\.icon-plus:pressed \{ icon: var\(--cw_icon_plus_primary\); \}/);
  // Backdrop footer stays last inside the generated block.
  assert.ok(block.indexOf('OBSBasicFilters {') < block.indexOf('OBSBasicSettings {'));
  assert.ok(block.trimEnd().endsWith('/* colorway:button-icons:end @generated */'));
});
