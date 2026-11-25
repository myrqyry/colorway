# Custom third-party OBS plugin icons

The 15 glyphs were supplied by Mat, generated with Gemini for Colorway.
Original 24×24, currentColor, rounded 1.75-unit paths are preserved under
`icons/custom/plugins/`. They are not MingCute upstream artwork.

`pnpm sync:themes` generates the same two fixed-ink polarities used by
Colorway's existing icon system, at a 16×16 intrinsic size with the original
24×24 viewBox. Both polarities are included in every theme ZIP and the local
copy script. Qt SVG files do not inherit widget text color reliably.

- `theme:icons/colorway/plugins/normal/<id>.svg` — light ink (#e0def4)
- `theme:icons/colorway/plugins/selected/<id>.svg` — dark ink (#191724)

Select polarity according to the actual background, not the name of the
theme or the selected state alone. The original SVGs can also be used inline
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

## Integration boundary

OBS exposes generic source category icons; QSS does not have a general
per-source-ID or per-dock-title icon property. Do not override broad shared
category icons or guess widget selectors.

Colorway's `bindings.json` registry is an optional native theme asset for
Aftermarket. It maps exact registered input/filter type IDs and OBS frontend dock
IDs to glyph filenames. Aftermarket consumes this through OBS's `theme:`
search paths in its source picker, source inspector, Quick Find and dock title renderer, choosing
the ink that matches the current palette foreground. Unknown IDs, missing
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

Advanced Scene Switcher and StreamFX remain assets only until a suitable
verified identity and surface is available. Stock OBS preview captures are
unchanged. Native OBS widgets outside Aftermarket are not altered.
