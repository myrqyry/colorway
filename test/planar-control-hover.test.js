import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('preview control hover uses native planar interaction tokens', () => {
  const css = readFileSync('src/obs-preview.css', 'utf8');
  const rule = css.match(/\.obs-sim-control:hover\s*\{([^}]+)\}/)[1];
  assert.match(rule, /background:\s*var\(--button_bg_hover\)/);
  assert.match(rule, /color:\s*var\(--button_hover_text\)/);
  assert.doesNotMatch(rule, /gradient/);
});
