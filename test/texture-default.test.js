import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PATTERNS, DEFAULT_PATTERN} from '../src/theme-catalog.js';
test('default texture is transparent while diagonal remains selectable', () => {
  assert.equal(DEFAULT_PATTERN, 'pattern.svg');
  assert.match(readFileSync('patterns/pattern.svg','utf8'), /fill-opacity="0"/);
  assert.ok(PATTERNS.some(p => p.file === 'diagonal.svg'));
  assert.match(readFileSync('patterns/diagonal.svg','utf8'), /fill-opacity="0.12"/);
});
