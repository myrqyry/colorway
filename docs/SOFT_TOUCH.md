# Soft Touch — experimental material layer

For the newer selectable base theme and complete curated palette family, see [Colorway Neumorphic](NEUMORPHIC.md). The original per-palette overlay generator remains available.

This opt-in native OBS material is derived from the existing palette, not a replacement palette. It adapts Neumorphic UI's raised/recessed geometry and directional lighting, with the restraint of the OpenCode desktop soft material and RikkaHub Material 3 bridge. Normal Colorway variants are unchanged.

Generate the two initial variants into your OBS user theme directory (the original Colorway base and parent variants must already be installed):

```sh
node scripts/soft-touch-material.mjs \
  --theme Colorway-RosePine-Love.ovt \
  --theme Colorway-RosePineDawn-Pine.ovt \
  --output ~/.config/obs-studio/themes
```

Restart OBS to discover the new styles. Select **Colorway**, then **Rosé Pine — Love — Soft Touch** or **Rosé Pine Dawn — Pine — Soft Touch** in Settings > Appearance. Switching back restores normal styling. The generator accepts any curated palette filename; regenerate after changing the parent palette. The generated variants are intentionally outside the curated web catalog until the visual design and distribution workflow are qualified.

Colorway uses same-tone raised faces, directional rims, recessed fields and fader tracks, accent-colored inlays, inverted pressed lighting and softly shaded slider thumbs. Text contrast is checked against the extreme and center surface tones; mid-luminance palettes reduce shading amplitude when needed. Existing density, icon assets and palette semantics stay inherited. Native QSS cannot implement real blurred outer shadows, layered radial lighting or spring animation. Aftermarket consumes the `colorway-soft-touch-v1` QSS marker and supplies its own antialiased sculpted rotary face, directional sidewall and inverted press lighting. No added widgets, effects, animation timers or control geometry changes.

Scope: stock native controls and Aftermarket gain/pan/offset rotary faces, dock-header buttons and owned text toggles with diffused accent illumination. This is not a complete tactile renderer for every custom plugin, nor a new web preview treatment. True outer blurred shadows, broader plugin coverage and more complex capsule sidewalls remain future work.
