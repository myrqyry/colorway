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
ids.push(...["source-switcher","replay-source","url-source","input-overlay","spout2-capture","teleport","linux-pipewire-audio","win-capture-audio","obs-gstreamer","vlc-video-source-alternatives"]);
ids.push(...["waveform","tuna","atkaudio","audio-move","audio-pan-filter","stereo-goniometer","audio-waves-visualizer","audio-level-dock","scale-to-sound"]);
ids.push(...["source-dock","source-inspector-dock","scene-collection-manager","scene-notes-dock","source-copy","transition-table","transition-matrix","obs-timeline","filter-hotkeys","ptz-controls","aitum-multistream","aitum-stream-suite","zoominator","obs-command-source","obs-ocr-text-recognition","obs-midi"]);
const inks = JSON.parse(read('icons/mingcute-map.json'));
const fetcher = async url => {
  try { return new Response(readFileSync(new URL('public' + url, root))); }
  catch { return new Response('', {status: 404}); }
};
test('all sixty-five custom plugin glyphs preserve original geometry and use Colorway ink polarities', () => {
  const manifest = JSON.parse(read('public/theme-assets.json'));
  const bindingsPath = 'icons/colorway/plugins/bindings.json';
  const bindings = JSON.parse(read(bindingsPath));
  assert.equal(bindings.version, 1);
  assert.equal(bindings.dockClasses?.SourceDock, "source-dock");
  assert.equal(bindings.docks['source-inspector-dock'], 'source-inspector-dock');
  assert.equal(bindings.docks['aftermarket-source-inspector-dock'], 'source-inspector-dock');
  assert.equal(bindings.docks.SceneNotesDock, 'scene-notes-dock');
  assert.equal(bindings.docks.timeline_dock, 'obs-timeline');
  assert.equal(bindings.docks['ptz-dock'], 'ptz-controls');
  assert.equal(bindings.sources.ptz_action_source, 'ptz-controls');
  assert.equal(bindings.docks.AitumMultistreamDock, 'aitum-multistream');
  assert.equal(bindings.docks.AitumStreamSuiteMainCanvas, 'aitum-stream-suite');
  assert.equal(bindings.sources.component_source, 'aitum-stream-suite');
  assert.equal(bindings.sources.command_source, 'obs-command-source');
  assert.equal(bindings.filters.ocr_filter, 'obs-ocr-text-recognition');
  assert.equal(bindings.filters.audio_move_filter, "audio-move");
  assert.equal(bindings.sources.phandasm_waveform_source, 'waveform');
  assert.equal(bindings.sources.waveform_source, 'color-monitor');
  assert.equal(bindings.sources.progress_bar, 'tuna');
  assert.equal(bindings.docks.tuna_music_control, 'tuna');
  assert.equal(bindings.filters.atkaudio_plugin_host2, 'atkaudio');
  assert.equal(bindings.sources.atkaudio_source_mixer, 'atkaudio');
  assert.equal(bindings.filters.stereo_pan_filter, 'audio-pan-filter');
  assert.equal(bindings.docks['net.nagater.obs.goniometer.dock'], 'stereo-goniometer');
  assert.equal(bindings.sources.audio_shader_engine_source, 'audio-waves-visualizer');
  assert.equal(bindings.filters.scale_to_sound, 'scale-to-sound');
  assert.equal(bindings.sources.source_switcher, 'source-switcher');
  assert.equal(bindings.sources.url_source, 'url-source');
  assert.equal(bindings.sources.replay_source, 'replay-source');
  assert.equal(bindings.filters.replay_filter_async, 'replay-source');
  assert.equal(bindings.sources['input-overlay'], 'input-overlay');
  assert.equal(bindings.sources.spout_capture, 'spout2-capture');
  assert.equal(bindings.filters['teleport-video-filter'], 'teleport');
  assert.equal(bindings.sources.pipewire_audio_application_capture, 'linux-pipewire-audio');
  assert.equal(bindings.sources.audio_capture, 'win-capture-audio');
  assert.equal(bindings.filters['gstreamer-filter-audio'], 'obs-gstreamer');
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
  for (const glyph of [...Object.values(bindings.sources), ...Object.values(bindings.docks), ...Object.values(bindings.filters), ...Object.values(bindings.dockClasses)]) {
    assert.ok(ids.includes(glyph), glyph);
  }
  assert.equal(read('public/' + bindingsPath), read(bindingsPath));
  assert.ok(manifest.includes(bindingsPath));
  for (const id of ids) {
    const source = read('icons/custom/plugins/' + id + '.svg');
    assert.match(source, /viewBox="0 0 24 24"/);
    assert.match(source, ["pixel-art-filter", "input-overlay"].includes(id) ? /stroke-width="1.6"/ : /stroke-width="1.75"/);
    assert.match(source, /currentColor/);
    for (const [polarity, ink] of [['normal', inks.normalInk], ['selected', inks.selectedInk]]) {
      const path = 'icons/colorway/plugins/' + polarity + '/' + id + '.svg';
      const expected = source.replaceAll('currentColor', ink).replace('width="24" height="24"', 'width="16" height="16"');
      assert.equal(read(path), expected);
      assert.equal(read('public/' + path), expected);
      assert.ok(manifest.includes(path), path);
    }
  }
  assert.equal(manifest.filter(p => p.startsWith('icons/colorway/plugins/') && p.endsWith('.svg')).length, 130);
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
