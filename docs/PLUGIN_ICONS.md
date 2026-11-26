# Custom OBS plugin icons

The 120 glyphs were supplied by Mat, generated with Gemini for Colorway.
Original 24×24, currentColor, predominantly rounded 1.75-unit paths are preserved under
`icons/custom/plugins/`. They are not MingCute upstream artwork.

`pnpm sync:themes` generates the same two fixed-ink polarities used by
Colorway's existing icon system, at a 16×16 intrinsic size with the original
24×24 viewBox. Both polarities are included in every theme ZIP and the local
copy script. Qt SVG files do not inherit widget text color reliably.

- `theme:icons/colorway/plugins/normal/<id>.svg` — light ink (#e0def4)
- `theme:icons/colorway/plugins/selected/<id>.svg` — dark ink (#191724)

For standalone OBS/QSS and older consumers, select polarity according to
the actual background, not the name of the theme or selected state alone.
Aftermarket uses the monochrome SVG alpha mask to render the actual Qt
foreground, selected-text and disabled-text colors at runtime. It does not
rewrite either packaged SVG polarity. The original SVGs can also be used inline
with currentColor by cooperating plugin UI code.

- `move-transition`
- `advanced-scene-switcher`
- `aitum-vertical`
- `distroav`
- `multiple-rtmp-outputs`
- `source-record`
- `downstream-keyer`
- `streamfx`
- `obs-shaderfilter`
- `audio-monitor`
- `source-clone`
- `background-removal`
- `spectralizer`
- `droidcam-obs`
- `closed-captions`
- `advanced-masks`
- `composite-blur`
- `stroke-glow-shadow`
- `retro-effects`
- `3d-effect`
- `freeze-filter`
- `image-reaction`
- `recursion-effect`
- `frame-interleave`
- `obs-noise`
- `face-tracker`
- `dynamic-delay`
- `color-monitor`
- `pixel-art-filter` (original 1.6-unit stroke)
- `shader-transition`
- `source-switcher`
- `replay-source`
- `url-source`
- `input-overlay` (original 1.6-unit stroke)
- `spout2-capture`
- `teleport`
- `linux-pipewire-audio`
- `win-capture-audio`
- `obs-gstreamer`
- `vlc-video-source-alternatives`
- `waveform`
- `tuna`
- `atkaudio`
- `audio-move`
- `audio-pan-filter`
- `stereo-goniometer`
- `audio-waves-visualizer`
- `audio-level-dock`
- `scale-to-sound`
- `source-dock`
- `source-inspector-dock`
- `scene-collection-manager`
- `scene-notes-dock`
- `source-copy`
- `transition-table`
- `transition-matrix`
- `obs-timeline`
- `filter-hotkeys`
- `ptz-controls`
- `aitum-multistream`
- `aitum-stream-suite`
- `zoominator`
- `obs-command-source`
- `obs-ocr-text-recognition`
- `obs-midi`
- `aftermarket`
- `hypershader`
- `hyperdsp`
- `emulens`
- `framerot`
- `live-latent-lab-sight`
- `live-latent-lab-sound`
- `unscene`
- `streaming-media-source`
- `svg-source`
- `quick-access-utility`

## Integration boundary

OBS exposes generic source category icons; QSS does not have a general
per-source-ID or per-dock-title icon property. Do not override broad shared
category icons or guess widget selectors.

Colorway's `bindings.json` registry is an optional native theme asset for
Aftermarket. It maps exact registered input/filter type IDs and OBS frontend dock
IDs to glyph filenames. Aftermarket consumes this through OBS's `theme:`
search paths in its source picker, source inspector, Quick Find, native Sources and Filters rows, and dock title renderer, tinting the artwork to the current widget palette. Existing decorations update on palette changes. Unknown IDs, missing
assets, and unavailable registry files retain their native/generic icons.
No plugin binaries, translated labels, or video pipeline are modified.

Initial verified IDs:

- `source-clone` — [Source Clone registration](https://github.com/exeldro/obs-source-clone/blob/master/source-clone.c)
- `shader_source` — Shaderfilter source registration (local source and installed module).
- `AudioMonitorDock` — [Audio Monitor dock registration](https://github.com/exeldro/obs-audio-monitor/blob/master/audio-monitor-dock.cpp)
- `VerticalCanvasDock` — [Aitum Vertical dock registration](https://github.com/Aitum/obs-vertical-canvas/blob/main/vertical-canvas.cpp)

Additional registrations were verified against the upstream source:

- [DistroAV input and filters](https://github.com/DistroAV/DistroAV/tree/master/src)
- [Spectralizer](https://github.com/univrsal/spectralizer/blob/master/src/source/visualizer_source.cpp)
- [DroidCam OBS](https://github.com/dev47apps/droidcam-obs-plugin/blob/master/src/plugin.cc)
- [Downstream Keyer dock and output source](https://github.com/exeldro/obs-downstream-keyer)
- [Multiple RTMP Outputs dock](https://github.com/sorayuki/obs-multi-rtmp)
- [Closed Captions dock](https://github.com/ratwithacompiler/OBS-captions-plugin)
- [Source Record filter](https://github.com/exeldro/obs-source-record)
- [Background Removal filter](https://github.com/royshil/obs-backgroundremoval)
- [Move Transition filters](https://github.com/exeldro/obs-move-transition)
- Audio Monitor and Shaderfilter filter IDs.

Second batch source/filter registrations (31 exact IDs across 13 glyphs)
were verified against the local Retro Effects and Recursion Effect source
and the upstream projects:

- [Advanced Masks](https://github.com/FiniteSingularity/obs-advanced-masks)
- [Composite Blur](https://github.com/FiniteSingularity/obs-composite-blur)
- [Stroke Glow Shadow](https://github.com/FiniteSingularity/obs-stroke-glow-shadow)
- [3D Effect](https://github.com/exeldro/obs-3d-effect)
- [Freeze Filter](https://github.com/exeldro/obs-freeze-filter)
- [Image Reaction](https://github.com/scaledteam/obs-image-reaction)
- [Frame Interleave](https://github.com/norihiro/obs-frame-interleave-filter)
- [OBS Noise](https://github.com/FiniteSingularity/obs-noise)
- [Face Tracker](https://github.com/norihiro/obs-face-tracker)
- [Dynamic Delay](https://github.com/exeldro/obs-dynamic-delay)
- [Color Monitor](https://github.com/norihiro/obs-color-monitor)

The registry accepts dot-separated OBS IDs (e.g. the Frame Interleave
and Color Monitor namespaces); these keys are lookup identities, never
asset filenames. Glyph names remain restricted to existing SVG files.

Third batch source/filter registrations (21 exact IDs across nine glyphs)
were verified against local URL Source registration and these upstream sources:

- [Source Switcher](https://github.com/exeldro/obs-source-switcher)
- [Replay Source](https://github.com/exeldro/obs-replay-source)
- [Input Overlay](https://github.com/univrsal/input-overlay)
- [Spout2 Capture](https://github.com/Off-World-Live/obs-spout2-plugin)
- [Teleport](https://github.com/fzwoch/obs-teleport)
- [Linux PipeWire Audio Capture](https://github.com/dimtpap/obs-pipewire-audio-capture)
- [win-capture-audio](https://github.com/bozbez/win-capture-audio)
- [OBS GStreamer](https://github.com/fzwoch/obs-gstreamer)

Source Switcher, URL Source and all three PipeWire source IDs were also
confirmed in the local installed modules. Internal Teleport dummy filters,
output and encoder registrations are not mapped.

Fourth batch adds 16 registered IDs and replaces the existing
`audio_move_filter` binding with the dedicated Audio Move glyph.
The registrations were checked against these upstream projects:

- [Waveform](https://github.com/phandasm/waveform) — distinct from Color Monitor's `waveform_source`.
- [Tuna](https://github.com/univrsal/tuna) — progress source and music-control dock.
- [atkAudio](https://github.com/atkAudio/PluginForObsRelease) — host, device I/O, delay filters and helper/mixer sources; IDs also present in the locally installed module.
- [Move Transition](https://github.com/exeldro/obs-move-transition) — existing Audio Move filter registration.
- [Audio Pan Filter](https://github.com/norihiro/obs-audio-pan-filter)
- [Goniometer](https://github.com/noris-plugins-for-obs/goniometer) — source and dock.
- [Audio Waves Visualizer](https://github.com/mmlTools/audio-wave) — source and pulse filter.
- [Scale to Sound](https://github.com/dimtpap/obs-scale-to-sound)

Fifth batch adds 27 registered identities across eight glyphs. The local
Aftermarket and Timeline source confirms the inspector and timeline dock IDs.
Other registrations were checked in:

- [Source Inspector Dock](https://github.com/prgmitchell/source-inspector-dock)
- [Scene Notes Dock](https://github.com/exeldro/obs-scene-notes-dock)
- [PTZ Controls](https://github.com/glikely/obs-ptz)
- [Aitum Multistream](https://github.com/Aitum/obs-aitum-multistream)
- [Aitum Stream Suite](https://github.com/Aitum/obs-aitum-stream-suite) — fixed registered docks and component source only.
- [Command Source](https://github.com/norihiro/obs-command-source)
- [OCR](https://github.com/royshil/obs-ocr)

Source Dock uses user-defined dock IDs. The optional version-1 `dockClasses`
registry maps the verified `SourceDock` Qt content class to its icon;
Aftermarket resolves that identity before a possibly colliding user title.
Older registries still use the fixed-ID path. Scene Collection Manager,
Source Copy, Transition Table and Transition Matrix have dialog/menu surfaces
rather than verified fixed dock/source/filter IDs here. Filter Hotkeys,
Zoominator and OBS MIDI also remain artwork only until a suitable
registered identity and consumer are verified.

Advanced Scene Switcher, StreamFX, Pixel Art Filter, the generic VLC
alternative, Audio Level Dock and Shader Transition
remain assets only: the first five lack a verified identity and suitable
surface here, and Shader Transition's registered transition type has no
consumer in the current source/filter/dock integration. Stock OBS preview captures are
unchanged. Without Aftermarket, native OBS does not consume the registry.
With it, only supported native rows and other registered surfaces are decorated.

## First-party plugin artwork

The nine additional glyphs map to 67 exact local source, filter and dock identities. Verified against local HyperShader, HyperDSP, emulens, framerot, Live Latent Lab Sight/Sound, Aftermarket, Unscene and Streaming Media Source registrations (including opt-in build variants). Aftermarket’s existing Source Inspector retains its dedicated icon; its Preview dock uses the Aftermarket artwork. The old Streaming Media video source ID remains `streaming_media_youtube` even for multi-provider playback. HyperShader transition and obsolete visualizer registrations are not mapped by this batch. Registrations in optional builds do not establish working model inference or runtime availability.

## SVG Source and Quick Access Utility

Verified [SVG Source](https://github.com/FiniteSingularity/svg-source) registers the input ID `svg_source`. [Quick Access Utility](https://github.com/FiniteSingularity/obs-quick-access-utility) registers dynamic `quick-access-dock_<id>` docks with Qt content class `QuickAccessDock`; bind the class rather than the user-supplied name. Noise reuses the existing `obs-noise` artwork and bindings.

## Built-in OBS artwork

37 supplied glyphs cover 16 source designs, 12 video filters and nine audio filters. The native OBS source-category QSS properties use the same fixed-ink designs with palette-derived polarity even without Aftermarket. The per-type registry distinguishes VLC from Media Source and preserves existing third-party IDs. Aftermarket renders the mapped source/filter types with live palette tinting; stock OBS does not provide per-filter QSS icons. IDs and version aliases are based on OBS source registrations (local OBS 31.1.1 checkout, Linux runtime tested separately). Windows and macOS bindings are source-verified, not runtime-tested.

### Sources

| Glyph | Registered IDs |
| --- | --- |
| `source-app-audio` | `wasapi_process_output_capture` |
| `source-audio-input` | `wasapi_input_capture`, `pulse_input_capture`, `alsa_input_capture`, `coreaudio_input_capture` |
| `source-audio-output` | `wasapi_output_capture`, `pulse_output_capture`, `coreaudio_output_capture`, `sck_audio_capture` |
| `source-browser` | `browser_source` |
| `source-color` | `color_source`, `color_source_v2`, `color_source_v3` |
| `source-display-capture` | `monitor_capture`, `xshm_input`, `xshm_input_v2`, `pipewire-desktop-capture-source`, `pipewire-screen-capture-source`, `display_capture`, `screen_capture` |
| `source-game-capture` | `game_capture` |
| `source-group` | `group` |
| `source-image` | `image_source` |
| `source-image-slideshow` | `slideshow`, `slideshow_v2` |
| `source-media` | `ffmpeg_source` |
| `source-scene` | `scene` |
| `source-text` | `text_gdiplus`, `text_gdiplus_v2`, `text_gdiplus_v3`, `text_ft2_source`, `text_ft2_source_v2` |
| `source-video-capture` | `dshow_input`, `v4l2_input`, `pipewire-camera-source`, `macos-avcapture`, `macos-avcapture-fast`, `av_capture_input` |
| `source-vlc-video` | `vlc_source` |
| `source-window-capture` | `window_capture`, `xcomposite_input`, `pipewire-window-capture-source` |

### Filters

| Glyph | Registered IDs |
| --- | --- |
| `filter-apply-lut` | `clut_filter` |
| `filter-chroma-key` | `chroma_key_filter`, `chroma_key_filter_v2` |
| `filter-color-correction` | `color_filter`, `color_filter_v2` |
| `filter-color-key` | `color_key_filter`, `color_key_filter_v2` |
| `filter-crop-pad` | `crop_filter` |
| `filter-hdr-tone-mapping` | `hdr_tonemap_filter` |
| `filter-image-mask-blend` | `mask_filter`, `mask_filter_v2` |
| `filter-luma-key` | `luma_key_filter`, `luma_key_filter_v2` |
| `filter-render-delay` | `gpu_delay` |
| `filter-scaling-aspect-ratio` | `scale_filter` |
| `filter-scroll` | `scroll_filter` |
| `filter-sharpen` | `sharpness_filter`, `sharpness_filter_v2` |
| `filter-3band-eq` | `basic_eq_filter` |
| `filter-compressor` | `compressor_filter` |
| `filter-expander` | `expander_filter` |
| `filter-gain` | `gain_filter` |
| `filter-invert-polarity` | `invert_polarity_filter` |
| `filter-limiter` | `limiter_filter` |
| `filter-noise-gate` | `noise_gate_filter` |
| `filter-noise-suppression` | `noise_suppress_filter`, `noise_suppress_filter_v2` |
| `filter-vst-plugin` | `vst_filter` |

## Additive dock and control artwork

Only missing roles from the subsequent 31-glyph batch were imported. Stats and Stream Information now have dedicated dock glyphs through Aftermarket (exact IDs: statsDock, twitchStats, twitchInfo, restreamInfo). The five previously text-only native OBS Controls buttons (streaming, recording, replay buffer, virtual camera and studio mode) get fixed-ink icons with Colorway alone. Existing dedicated dock icons, status icons, gear, pause, save replay, source actions, visibility, lock, audio mute and popout glyphs remain unchanged. No existing asset or binding is replaced.
