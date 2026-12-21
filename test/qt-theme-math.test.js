import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('offscreen composer follows OBS binary math and rejects non-OBS expressions clearly', t => {
  const result = spawnSync(process.env.PYTHON || 'python3', ['-c', `
import sys
sys.path.insert(0, 'scripts')
from qt_theme import compose_qss

def resolve(expression):
    payload = {'base': '@OBSThemeVars { --size: ' + expression + '; } QPushButton { min-width: var(--size); }'}
    return compose_qss(payload)[0]

assert '10px' in resolve('calc(calc(2 * 3px) + 4px)')
assert '4px' in resolve('calc(calc(10px - 4px) - 2px)')
assert '-5px' in resolve('min(calc(0px - 5px), 10px)')
for expression in ('calc(2 * 3px + 4px)', 'min(-5px, 10px)', 'min(1px + 2px)', 'calc(1px, 2px)', 'calc(1px / 0)'):
    try:
        resolve(expression)
    except ValueError as err:
        assert expression in str(err), str(err)
    else:
        raise AssertionError('unexpectedly accepted ' + expression)
`], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8' });
  if (result.error?.code === 'ENOENT') return t.skip('Python is unavailable');
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});
