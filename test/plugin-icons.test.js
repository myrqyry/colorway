import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { buildThemePackage } from '../src/theme-package.js';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const ids = ['move-transition', 'advanced-scene-switcher', 'aitum-vertical', 'distroav', 'multiple-rtmp-outputs', 'source-record', 'downstream-keyer', 'streamfx', 'obs-shaderfilter', 'audio-monitor', 'source-clone', 'background-removal', 'spectralizer', 'droidcam-obs', 'closed-captions'];
const inks = JSON.parse(read('icons/mingcute-map.json'));
const fetcher = async url => {
  try { return new Response(readFileSync(new URL('public' + url, root))); }
  catch { return new Response('', {status: 404}); }
};
test('all fifteen custom plugin glyphs preserve original geometry and use Colorway ink polarities', () => {
  const manifest = JSON.parse(read('public/theme-assets.json'));
  for (const id of ids) {
    const source = read('icons/custom/plugins/' + id + '.svg');
    assert.match(source, /viewBox="0 0 24 24"/);
    assert.match(source, /stroke-width="1.75"/);
    assert.match(source, /currentColor/);
    for (const [polarity, ink] of [['normal', inks.normalInk], ['selected', inks.selectedInk]]) {
      const path = 'icons/colorway/plugins/' + polarity + '/' + id + '.svg';
      const expected = source.replaceAll('currentColor', ink).replace('width="24" height="24"', 'width="16" height="16"');
      assert.equal(read(path), expected);
      assert.equal(read('public/' + path), expected);
      assert.ok(manifest.includes(path), path);
    }
  }
  assert.equal(manifest.filter(p => p.startsWith('icons/colorway/plugins/') && p.endsWith('.svg')).length, 30);
});
test('plugin glyphs survive both ZIP export and the direct theme installer', async () => {
  const zip = unzipSync(await buildThemePackage('Colorway-Monokai.ovt', true, fetcher));
  const dest = mkdtempSync(join(tmpdir(), 'colorway-plugin-icons-'));
  try {
    const result = spawnSync('bash', ['scripts/copy-themes.sh', dest], {cwd: root, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    for (const id of ids) for (const polarity of ['normal', 'selected']) {
      const path = 'icons/colorway/plugins/' + polarity + '/' + id + '.svg';
      assert.equal(Buffer.from(zip['themes/' + path]).toString(), read(path));
      assert.equal(readFileSync(join(dest, path), 'utf8'), read(path));
    }
  } finally { rmSync(dest, {recursive:true, force:true}); }
});
