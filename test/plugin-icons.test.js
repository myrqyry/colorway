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
ids.push(...["advanced-masks","composite-blur","stroke-glow-shadow","retro-effects","3d-effect","freeze-filter","image-reaction","recursion-effect","frame-interleave","obs-noise","face-tracker","dynamic-delay","color-monitor","pixel-art-filter","shader-transition"]);
const inks = JSON.parse(read('icons/mingcute-map.json'));
const fetcher = async url => {
  try { return new Response(readFileSync(new URL('public' + url, root))); }
  catch { return new Response('', {status: 404}); }
};
test('all thirty custom plugin glyphs preserve original geometry and use Colorway ink polarities', () => {
  const manifest = JSON.parse(read('public/theme-assets.json'));
  const bindingsPath = 'icons/colorway/plugins/bindings.json';
  const bindings = JSON.parse(read(bindingsPath));
  assert.equal(bindings.version, 1);
  assert.equal(bindings.filters['net.nagater.obs-frame-interleave-filter.filter'], 'frame-interleave');
  assert.equal(bindings.sources['net.nagater.obs-color-monitor.zebra_source'], 'color-monitor');
  assert.equal(bindings.filters['advanced_masks_filter'], 'advanced-masks');
  assert.equal(bindings.sources['image_reaction_source'], 'image-reaction');
  assert.equal(bindings.sources['source-clone'], 'source-clone');
  assert.equal(bindings.sources.shader_source, 'obs-shaderfilter');
  assert.equal(bindings.docks.AudioMonitorDock, 'audio-monitor');
  assert.equal(bindings.docks.VerticalCanvasDock, 'aitum-vertical');
  assert.equal(bindings.filters.source_record_filter, "source-record");
  assert.equal(bindings.filters.background_removal, "background-removal");
  for (const glyph of [...Object.values(bindings.sources), ...Object.values(bindings.docks), ...Object.values(bindings.filters)]) {
    assert.ok(ids.includes(glyph), glyph);
  }
  assert.equal(read('public/' + bindingsPath), read(bindingsPath));
  assert.ok(manifest.includes(bindingsPath));
  for (const id of ids) {
    const source = read('icons/custom/plugins/' + id + '.svg');
    assert.match(source, /viewBox="0 0 24 24"/);
    assert.match(source, id === "pixel-art-filter" ? /stroke-width="1.6"/ : /stroke-width="1.75"/);
    assert.match(source, /currentColor/);
    for (const [polarity, ink] of [['normal', inks.normalInk], ['selected', inks.selectedInk]]) {
      const path = 'icons/colorway/plugins/' + polarity + '/' + id + '.svg';
      const expected = source.replaceAll('currentColor', ink).replace('width="24" height="24"', 'width="16" height="16"');
      assert.equal(read(path), expected);
      assert.equal(read('public/' + path), expected);
      assert.ok(manifest.includes(path), path);
    }
  }
  assert.equal(manifest.filter(p => p.startsWith('icons/colorway/plugins/') && p.endsWith('.svg')).length, 60);
});
test('plugin glyphs survive both ZIP export and the direct theme installer', async () => {
  const zip = unzipSync(await buildThemePackage('Colorway-Monokai.ovt', true, fetcher));
  const dest = mkdtempSync(join(tmpdir(), 'colorway-plugin-icons-'));
  try {
    const result = spawnSync('bash', ['scripts/copy-themes.sh', dest], {cwd: root, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    const registry = 'icons/colorway/plugins/bindings.json';
    assert.equal(Buffer.from(zip['themes/' + registry]).toString(), read(registry));
    assert.equal(readFileSync(join(dest, registry), 'utf8'), read(registry));
    for (const id of ids) for (const polarity of ['normal', 'selected']) {
      const path = 'icons/colorway/plugins/' + polarity + '/' + id + '.svg';
      assert.equal(Buffer.from(zip['themes/' + path]).toString(), read(path));
      assert.equal(readFileSync(join(dest, path), 'utf8'), read(path));
    }
  } finally { rmSync(dest, {recursive:true, force:true}); }
});
