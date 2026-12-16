# Surface textures

Colorway includes 27 decorative single-ink SVG tiles and a transparent default tile. Ten geometric tiles are
independently authored, inspired by the geometric families and layer controls
in [MagicPattern CSS Backgrounds](https://www.magicpattern.design/tools/css-backgrounds)
and [CSS Pattern Editor](https://www.magicpattern.design/tools/css-pattern-editor).
No MagicPattern CSS, images, or exports were copied.

The browser editor demonstrates layered gradients with separate size,
rotation, opacity and colors. Qt QSS does not support stacked CSS background
gradients, so Colorway uses a single repeated SVG tile with filled vector
geometry and separate fill-opacity groups. This preserves the existing
Lua pattern manager's single-ink recolor and relative 0–300% strength
controls and works in native Qt and the browser preview. The SVGs contain
no embedded images, filters, scripts or external references.

| Texture | Intended character |
| --- | --- |
| Micro Perforation | subtle staggered pinholes |
| Carbon Weave | alternating woven bands |
| Fine Graph Grid | fine lines with quiet major rulings |
| Circuit Traces | offset traces and small pads |
| Honeycomb Mesh | low-contrast hex mesh |
| Fine Pinstripe | sparse paired vertical threads |
| Quiet Scallops | staggered curved arcs |
| Silk Wave | soft two-layer waves |
| Soft Scanlines | very fine horizontal lines |
| Linen Crosshatch | understated crossed threads |

Use them on structural chrome and Settings backgrounds, not dense data
surfaces or text-heavy lists. Start with the authored low alpha; strength
can be adjusted independently in Tools > Scripts > Colorway Pattern Manager.
The active installed pattern is never replaced when adding the library.

## Procedural surface textures

Clouded Paper (warped simplex FBm), Mineral Veins (warped ridged
simplex) and Cellular Suede (cellular distance) are generated offline
from fixed FastNoise2 graphs and seeds. A 64×64 periodic field is
quantized to transparent plus four subtle single-ink alpha levels.
Horizontal runs are baked into disjoint SVG paths rather than filters,
embedded raster data or runtime shaders. These tiles participate in
the existing recolor, strength, package/export and companion catalogs.
No FastNoise2 binary or runtime dependency is distributed by Colorway.

The authoring source is `scripts/generate-procedural-patterns.cpp`:
FastNoise2 v1.1.1 commit
[903c1f2](https://github.com/Auburn/FastNoise2/tree/903c1f2d2f9d53ddce94cd223f32727d9ab3aeaa)
and FastSIMD
[16450da](https://github.com/Auburn/FastSIMD/tree/16450dae9528727e500e7254f635a671f9c7ee2d),
both MIT. Use the separately provisioned static Linux SDK, built with
strict floating point and restored stack protection, or an equivalent
reviewed build. On the tested machine, stock and hardened SDKs produce
byte-identical tiles.

```sh
bash scripts/generate-procedural-patterns.sh /path/to/noise-sdk --check
# To intentionally regenerate:
bash scripts/generate-procedural-patterns.sh /path/to/noise-sdk --write
pnpm sync:themes
```

The check does not modify source assets. Cross-architecture byte
identity is not yet qualified; inspect intentional regeneration rather
than silently rewriting the checked-in artwork. All 28 tiles (including the transparent default) have
byte-identical public mirrors and catalog entries. Native Qt verified
64-pixel repetition in both directions; LuaJIT verified recolor and all
four alpha levels at half strength. The actual Aftermarket surface-texture
implementation accepted all three SVGs, rendered alpha 0–25 at authored
strength and composited all three into one 64×64 tile. That was a
standalone Qt probe, not a full OBS/Aftermarket UI acceptance run.

## Independent surface roles

Colorway works without Aftermarket. The base declares nine independent
`--cw_texture_*` values in its OBS theme variables. Workspace, Settings and
Filters inherit the `--pattern_eyes` tile, which is transparent by default; dock headers, dock bodies,
ordinary buttons, inputs, selected rows and the status bar default to none.
Theme authors can assign a different local SVG URL to each role.

A compatible theme can opt into Aftermarket overrides with the following
marker immediately preceding its actual declaration:

```css
/* aftermarket-surface:workspace */ background-image: var(--cw_texture_workspace);
```

Use a stable lowercase role ID; multiple declarations may share a role.
Aftermarket changes only marked resolved image values in memory, never
the authored theme. Settings > Aftermarket > Appearance > Surface textures
appears when compatible slots and validated local SVG tiles are found.
Theme default inherits the transparent base tile; None suppresses the marked image;
Custom layers combines up to three repeating tiles. No plugin is required
to render theme-authored textures.
