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
ids.push(...["aftermarket","hypershader","hyperdsp","emulens","framerot","live-latent-lab-sight","live-latent-lab-sound"]);
ids.push(...["unscene","streaming-media-source"]);
ids.push("svg-source", "quick-access-utility");
ids.push(...["obs-websocket", "obs-bot", "streamlabs", "obs-text-pfd", "obs-scripting", "obs-notifications", "obs-ndi", "obs-lua", "obs-python", "obs-frontend"]);
ids.push(...["source-app-audio", "source-audio-input", "source-audio-output", "source-browser", "source-color", "source-display-capture", "source-game-capture", "source-group", "source-image", "source-image-slideshow", "source-media", "source-scene", "source-text", "source-video-capture", "source-vlc-video", "source-window-capture", "filter-apply-lut", "filter-chroma-key", "filter-color-correction", "filter-color-key", "filter-crop-pad", "filter-hdr-tone-mapping", "filter-image-mask-blend", "filter-luma-key", "filter-render-delay", "filter-scaling-aspect-ratio", "filter-scroll", "filter-sharpen", "filter-3band-eq", "filter-compressor", "filter-expander", "filter-gain", "filter-invert-polarity", "filter-limiter", "filter-noise-gate", "filter-noise-suppression", "filter-vst-plugin"]);
const missingRoles = ["dock-stats","dock-stream-info","ui-stream","ui-record","ui-replay-buffer","ui-virtual-cam","ui-studio-mode"];
ids.push(...missingRoles);
const inks = JSON.parse(read('icons/mingcute-map.json'));
const fetcher = async url => {
  try { return new Response(readFileSync(new URL('public' + url, root))); }
  catch { return new Response('', {status: 404}); }
};
test('all supplied custom OBS glyphs preserve original geometry and use Colorway ink polarities', () => {
  const manifest = JSON.parse(read('public/theme-assets.json'));
  const bindingsPath = 'icons/colorway/plugins/bindings.json';
  const bindings = JSON.parse(read(bindingsPath));
  assert.equal(bindings.version, 1);
  assert.equal(bindings.docks.statsDock, "dock-stats");
  assert.equal(bindings.docks.twitchStats, "dock-stats");
  assert.equal(bindings.docks.twitchInfo, "dock-stream-info");
  assert.equal(bindings.docks.restreamInfo, "dock-stream-info");
  for (const name of ["scenesDock","sourcesDock","mixerDock","transitionsDock","controlsDock","twitchChat","restreamChat"])
    assert.equal(bindings.docks[name], undefined, name + ": existing dock glyph retained");
  const qss = read("themes/Colorway.obt");
  for (const [widget,glyph] of Object.entries({streamButton:"stream",recordButton:"record",replayBufferButton:"replay_buffer",virtualCamButton:"virtual_cam",modeSwitch:"studio_mode"})) {
    assert.ok(qss.includes("#"+widget+" { qproperty-icon: var(--cw_icon_ui_"+glyph+"_base); }"));
  }
  for (const id of ["ui-settings","ui-add","ui-remove","ui-pause","ui-visible","ui-hidden","ui-locked","ui-unlocked","ui-save-replay","ui-close"])
    assert.ok(!manifest.includes("icons/colorway/plugins/normal/"+id+".svg"), id+": existing icon not replaced");

  assert.equal(bindings.sources.color_source_v3, "source-color");
  assert.equal(bindings.sources.ffmpeg_source, "source-media");
  assert.equal(bindings.sources.scene, "source-scene");
  assert.equal(bindings.filters.color_filter, "filter-color-correction");
  assert.equal(bindings.filters.gain_filter, "filter-gain");
  assert.equal(bindings.filters.basic_eq_filter, "filter-3band-eq");
  assert.equal(bindings.sources.audio_capture, "win-capture-audio");
  assert.match(read("themes/Colorway.obt"), /qproperty-imageIcon: var\(--cw_icon_source_image_base\)/);

  assert.equal(bindings.sources.svg_source, "svg-source");
  assert.equal(bindings.dockClasses.QuickAccessDock, "quick-access-utility");
  assert.equal(bindings.sources.obs_noise_source, "obs-noise");
  assert.equal(bindings["sources"]["hypershader_source"], "hypershader");
  assert.equal(bindings["sources"]["ai_image_generator"], "live-latent-lab-sight");
  assert.equal(bindings["sources"]["sight_native_vrm_source"], "live-latent-lab-sight");
  assert.equal(bindings["sources"]["sight_native_live2d_source"], "live-latent-lab-sight");
  assert.equal(bindings["sources"]["streaming_media_youtube"], "streaming-media-source");
  assert.equal(bindings["sources"]["streaming_media_audio"], "streaming-media-source");
  assert.equal(bindings["sources"]["meanvc2_bridge_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["demucs_stem_output"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["demucs_stem_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["chatterbox_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["kokoro_tts_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["musicgen_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["whisper_text_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["sound_tts_source"], "live-latent-lab-sound");
  assert.equal(bindings["sources"]["sound_audio_diffusion_source"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["hypershader_filter"], "hypershader");
  assert.equal(bindings["filters"]["emulens"], "emulens");
  assert.equal(bindings["filters"]["framerot_filter"], "framerot");
  assert.equal(bindings["filters"]["hyperdsp_mic_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_ladspa_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_native_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_dynamics_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_color_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_time_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_space_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_spectral_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_formant_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["hyperdsp_graph_filter"], "hyperdsp");
  assert.equal(bindings["filters"]["neural_enhance_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_u2net_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_depth_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_face_motion_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_body_motion_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_hand_motion_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_holistic_motion_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_object_tracking_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_unified_tracking_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_preprocessors_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_neural_rendering_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_native_sd_live_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_rtmw_tracking_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_touch_field_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_privacy_v2_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_text_obfuscation_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_spatial_motion_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_tracking_receiver_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_value_router_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["style_transfer_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["privacy_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["parallax_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["interactive_segment_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sight_ivme_denoise_filter"], "live-latent-lab-sight");
  assert.equal(bindings["filters"]["sound_ddsp_filter"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["stts_rvc_filter"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["demucs_audio_filter"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["stem_live_buffered_filter"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["deepfilter_noise_suppression"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["matchering_filter"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["sound_stt_filter"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["yamnet_classifier_source"], "live-latent-lab-sound");
  assert.equal(bindings["filters"]["mediapipe_filter"], "live-latent-lab-sound");
  assert.equal(bindings["docks"]["aftermarket-preview-dock"], "aftermarket");
  assert.equal(bindings["docks"]["hyperdsp.effect_builder"], "hyperdsp");
  assert.equal(bindings["docks"]["SightLabDock"], "live-latent-lab-sight");
  assert.equal(bindings["docks"]["LLLSoundAudioDiffusion"], "live-latent-lab-sound");
  assert.equal(bindings["docks"]["unscene.dock"], "unscene");
  assert.equal(bindings["docks"]["streaming-media-dock"], "streaming-media-source");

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
  assert.equal(manifest.filter(p => p.startsWith('icons/colorway/plugins/') && p.endsWith('.svg')).length, ids.length * 2);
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
