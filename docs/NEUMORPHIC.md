# Colorway Neumorphic

A selectable OBS base theme that inherits Colorway's geometry, icons,
palette semantics, density and font scaling, while adding a tactile material
layer. It is a refinement of the experimental Soft Touch material.

## Install alongside Colorway

The authored material base lives at
[`themes/materials/Colorway-Neumorphic.obt`](../themes/materials/Colorway-Neumorphic.obt).
It is an OBT with its own ID, extending the regular Colorway OBT.

From a checkout of this repository, with the matching regular Colorway base
and assets installed, generate the complete family into a staging directory:

```sh
node scripts/neumorphic-base.mjs --output /tmp/colorway-neumorphic
```

Copy the generated OBT and OVT files into the OBS themes directory
(see [installation paths](INSTALL.md)). Restart OBS, choose **Colorway Neumorphic**
as the Theme, then select the palette under Style. Regular Colorway remains
selectable. All current curated palettes are available; the generated variants
preserve their original variables and parent hierarchy, use distinct
Neumorphic IDs, and add only material-specific color roles.

OBS associates an OVT with one base-theme ID. It does not allow unchanged
OVTs to appear under two different bases, so the side-by-side installation
requires the generated palette variants. Regenerate them after updating
Colorway. When the installed material generation is already current, add any newly introduced palettes without overwriting existing files:

```sh
node scripts/neumorphic-base.mjs --output ~/.config/obs-studio/themes --add-missing
```

This verifies the matching regular base and every existing generated material file before writing missing variants. If any existing material differs, it refuses the update; generate a staged bundle and review changes instead. Keep the corresponding regular assets installed. Restart OBS to discover new styles. The regular web catalog and ZIP packages are unchanged.

## Optional perceptual shading

For OKLab-generated highlights, shadows and tinted relief, generate a
separate family of styles sharing the existing material base:

```sh
node scripts/neumorphic-base.mjs --perceptual --output /tmp/colorway-perceptual
```

The variants have distinct names, IDs and filenames ending in `Perceptual`.
They can coexist with existing Neumorphic styles; install only the desired
variants and required ancestors. The default generator remains unchanged.
The generator keeps native sRGB gradient sampling for contrast checks even
when authoring the stops in OKLab. This is not an APCA conformance claim
or a replacement for native visual inspection.

For individual Soft Touch variants, the same `--perceptual` switch is
available in `scripts/soft-touch-material.mjs`.

## Keep the original OVTs byte-identical

```sh
node scripts/neumorphic-base.mjs --drop-in --output /tmp/colorway-neumorphic-dropin
```

This produces a complete replacement `Colorway.obt` with the original base ID
and all original variables intact. It uses conservative palette-native
surfaces and directional relief so arbitrary existing OVTs can retain their
current ink/face contrast. Back up the active original OBT before manually
replacing it. Restore that file to revert. Do not install two bases with the
same ID: OBS searches system themes before user themes, so a user copy cannot
override an existing system installation. The generator refuses to overwrite
an existing Colorway OBT. The side-by-side method is recommended.

## Material and limits

- Palette-derived radial highlights and darker edges on native raised controls.
- Depressed accent faces on active buttons, recessed checked tool buttons, and differentiated selected and idle tab surfaces.
- Surface shading is attenuated to preserve the original text and fixed SVG icon ink polarity at a minimum 4.5:1 contrast against the tested gradient stops.
- Recessed input fields, directional pressed rims and checkbox wells.
- Cross-section grooves and colored inlays on both fader orientations.
- Recessed list and tree edges, raised property-group rims, shaded selected rows, and molded scrollbar channels and neutral handles. Scrollbar highlights run across the short axis. Native hover, focus and disabled states retain their existing treatment.
- Existing Colorway geometry, icon assets, actions and semantic colors remain
  the foundation. The shared Soft Touch marker also activates Aftermarket's
  existing tactile painters when Aftermarket is installed.

Qt stylesheets cannot implement actual blurred outer shadows or arbitrary
dynamic lighting. The material uses native gradients and directional borders.
This is not a replacement for Aftermarket's custom painters or a full new web
preview implementation.

## Verification

Run `node --test test/neumorphic-base.test.js test/soft-touch-material.test.js`.
The contracts cover every curated palette, original token preservation,
generated parent IDs, original ink polarity, and 4.5:1 button/input/active/tab face contrast at the gradient stops.

Run `bash scripts/check-neumorphic-native.sh` on Linux with OBS, Xvfb and Qt6
development headers. The isolated OBS32 probe checks resolved stylesheet
variables, the material marker, real fixture screenshots and icon references
in dark, light and unchanged-OVT configurations. Set
`NEUMORPHIC_PERCEPTUAL=1` to exercise the perceptual variants. It excludes system themes
from the isolated lookup so a duplicate ID cannot hide a failed drop-in.
Only the two Rosé Pine styles and the Rosé Pine drop-in were visually checked;
other platforms and all other palettes still need visual qualification.

| Rosé Pine — Love | Rosé Pine Dawn — Pine |
| --- | --- |
| ![Native dark Neumorphic theme](assets/neumorphic-dark.png) | ![Native light Neumorphic theme](assets/neumorphic-light.png) |

## Shared shape language

The ordinary Colorway base owns the shape scale (4px extra-small, 8px
small, 9px medium, 12px panel, 16px large). The material base imports the
same radius roles and paint-only menu, dock-title and list rules; existing
OVTs need no edits. This also works with the previous Colorway parent.
Connected dropdown and slider segments retain their square joining edges.
The radii describe painted surfaces; native popup window masks and third-party
custom painters may still require their own treatment.
