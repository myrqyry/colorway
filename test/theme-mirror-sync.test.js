import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function fixture(t, patterns = false) {
  const root = mkdtempSync(join(tmpdir(), 'colorway-mirror-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const entry of ['scripts', 'src', 'themes', 'patterns', 'icons', 'fonts', 'package.json', 'docs/INSTALL.md', 'docs/THEME_CREDITS.md', 'LICENSE']) {
    mkdirSync(join(root, entry.split('/').slice(0,-1).join('/')), { recursive: true });
    cpSync(new URL('../' + entry, import.meta.url), join(root, entry), { recursive: true });
  }
  if (patterns) mkdirSync(join(root, 'public/patterns'), { recursive: true });
  return root;
}

function runSync(root) {
  const result = spawnSync(process.execPath, ['scripts/sync-theme-mirrors.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
}

test('sync creates a missing public patterns directory', t => {
  const root = fixture(t);
  runSync(root);
  const name = 'diagonal.svg';
  assert.deepEqual(readFileSync(join(root, 'public/patterns', name)), readFileSync(join(root, 'patterns', name)));
});

test('palette comments resolve forward and inherited aliases after child overrides', t => {
  const root = fixture(t, true);
  const theme = (file, id, parent, vars) => writeFileSync(join(root, 'themes', file), `@OBSThemeMeta {
name: '${id}';
id: '${id}';
extends: '${parent}';
}

@OBSThemeVars {
${vars}
}
`);
  theme('Colorway-Test-Parent.ovt', 'test.colorway.parent', 'com.myrqyry.Colorway', '\n--seed_override: #7755bb;\n--primary: var(--seed_override);');
  const file = 'Colorway-Test-Child.ovt';
  theme(file, 'test.colorway.child', 'test.colorway.parent', '\n--seed_override: #d49fea;\n--success: var(--seed_extra);\n--seed_extra: #82c99b;');
  runSync(root);

  const output = readFileSync(join(root, 'themes', file), 'utf8');
  const comment = output.match(/\/\* Official palette reference:[\s\S]*?\*\//)?.[0];
  assert.match(comment, /--primary: #d49fea;/);
  assert.match(comment, /--success: #82c99b;/);
  assert.match(output, /--success: var\(--seed_extra\);/);
  assert.equal(readFileSync(join(root, 'public/themes', file), 'utf8'), output);
});
