import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const qss = readFileSync(new URL('../themes/Colorway.obt', import.meta.url), 'utf8');
test('button interaction surfaces remain planar', () => {
  for (const selector of ['QPushButton:focus', 'QPushButton:hover']) {
    const rule = qss.slice(qss.indexOf(selector + ' {')).split('}')[0];
    assert.ok(rule.includes('var(--button_bg_hover)'));
    assert.ok(!rule.includes('qradialgradient'));
  }
});
