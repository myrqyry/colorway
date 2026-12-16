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

test('broadcast active surfaces remain semantic and planar across native and web', () => {
  const native = readFileSync('themes/Colorway.obt', 'utf8');
  const preview = readFileSync('src/obs-preview.css', 'utf8');
  for (const [source, selector, role] of [
    [native, '#streamButton.state-active', 'live'],
    [native, '#recordButton.state-active', 'recording'],
    [native, '#replayBufferButton.state-active', 'live'],
    [preview, '[data-control="stream"].active', 'live'],
    [preview, '[data-control="record"].active', 'recording'],
    [preview, '[data-control="virtualcam"].active', 'live'],
  ]) {
    const rule = source.slice(source.indexOf(selector)).split('}')[0];
    assert.ok(rule.includes('background: var(--cw_' + role + '_end);'));
    assert.ok(rule.includes('color: var(--cw_' + role + '_ink);'));
  }
});
