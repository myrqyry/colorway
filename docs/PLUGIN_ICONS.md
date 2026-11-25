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

These are reusable assets, not globally installed source-type overrides.
OBS exposes generic source category icons and individual plugin-owned
buttons/actions may use their own resources. A plugin needs a verified
widget selector or an explicit integration in its own code to use these
glyphs. No speculative selectors or replacement of built-in category icons
are included. The stock OBS preview captures are unchanged.
