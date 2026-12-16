import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

test('Linux theme installer installs bundled font locally and preserves existing font', () => {
  const home = mkdtempSync(join(tmpdir(), 'colorway-font-'));
  try {
    const data = join(home, 'data');
    const font = join(data, 'fonts', 'colorway', 'BricolageGrotesqueVariable.ttf');
    const install = () => spawnSync('bash', [resolve('scripts/copy-themes.sh'), join(home, 'themes')], {
      env: {...process.env, HOME: home, XDG_DATA_HOME: data}, encoding: 'utf8'
    });
    let result = install();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readFileSync(font), readFileSync('fonts/BricolageGrotesqueVariable.ttf'));
    writeFileSync(font, 'existing font');
    result = install();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(font, 'utf8'), 'existing font');
  } finally { rmSync(home, {recursive: true, force: true}); }
});
