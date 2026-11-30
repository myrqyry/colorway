# Surface textures

Colorway has 24 transparent, single-ink SVG tiles. The ten new tiles are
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

## Independent surface roles

Colorway works without Aftermarket. The base declares nine independent
`--cw_texture_*` values in its OBS theme variables. Workspace, Settings and
Filters inherit the original `--pattern_eyes` tile; dock headers, dock bodies,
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
Theme default inherits the original; None suppresses the marked image;
Custom layers combines up to three repeating tiles. No plugin is required
to render theme-authored textures.
