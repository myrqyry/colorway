# Colorway

Colorway brings 196 curated color styles to OBS Studio through one shared
base theme, with a browser workbench for previewing, customizing and
exporting themes. Each palette has documented provenance; the native
theme sources and their generated web mirrors are checked for consistency.

The site is a Vite single-page app with no backend. It previews every variant in a simulated
OBS Appearance workflow, downloads single themes or complete ZIP packages, converts an uploaded
`.ovt` into the Colorway format, and generates a theme from any Lospec palette.

![Six Colorway theme variants cycling through the native OBS Studio interface](docs/assets/obs-colorway-themes.webp)

[Get a theme](#get-a-theme) · [Neumorphic](#neumorphic-base-theme) · [Soft Touch](#soft-touch-material) ·
[Plugin icons](#optional-plugin-icon-collection) · [Development](#developer-quick-start) ·
[Verification](#verification)

## Get a theme

Open the [Colorway theme catalog](https://myrqyry.github.io/colorway/) and
export an individual theme or a complete package.
Extract the package into the OBS themes directory using the
[installation guide](docs/INSTALL.md). Restart OBS if necessary and select
**Colorway → Style** (or **Colorway Neumorphic → Style** for a material package)
in **Settings → Appearance**. Keep the base, chosen
variant and assets together. The browser does not need to remain open.

## Chatterino / Chatterino7

Select any Colorway palette (including an applied custom palette), then choose
**Export → Chatterino / Chatterino7 .json**. Copy the JSON into Chatterino's
`Themes` directory and select it under Settings → General → Interface → Theme.
On Linux, the normal data directory is `~/.local/share/chatterino/Themes`;
portable installations use their own data directory.

To export the entire curated catalog without overwriting existing custom themes:

```sh
node scripts/export-chatterino-themes.mjs ~/.local/share/chatterino/Themes
```

The native OBS Chatterino7 dock also offers **Follow OBS theme**, which uses the
active OBS Qt palette, including Colorway and non-Colorway themes. Native JSON
exports reproduce palette colors, not OBS-specific QSS shapes or materials.

## Chrome / Chromium

Select any Colorway palette (including an applied custom palette), then choose
**Export → Chrome Material You .css**. The download contains CSS custom properties
for Chrome's Material You color roles (`--chrome-bg`, `--chrome-surface`,
`--chrome-primary`, `--chrome-on-bg`, etc.) with contrast-fitted foreground colors.
Apply them via a Chrome theme extension or custom CSS.

## Ambient Wallpaper

Select any Colorway palette (including an applied custom palette), then choose
**Export → Ambient Wallpaper .json**. The download is a JSON config mapping
semantic color roles (background, surface, primary, error, etc.) to hex values
for live wallpaper engines such as Ambient Wallpaper.

## Chromatic native icons

Choose **Export → Chromatic icons ZIP** for a curated palette. The package
adds a separately selectable Chromatic icons style with palette-matched
source and mixer glyphs and accent-button states where the actual surface
colors support at least 3:1 contrast. Shared glyphs with ambiguous surfaces
(e.g. checkbox, Settings navigation and zoom) retain their original assets.
The original theme and required ancestors are included unchanged. Generated
SVGs are deduplicated by glyph and ink within the package; no extra icon
files are checked into the catalog. Install using the normal ZIP instructions
and select the new style in OBS Appearance. This is a native export, not a
change to the browser preview or Aftermarket's live icon tinting.

## Broadcast overlay colors

Choose **Export → Browser Source palette .css** to download the active
catalog or applied custom palette as standalone CSS variables, such as
`--cw-overlay-bg`, `--cw-overlay-surface`, `--cw-overlay-accent`,
`--cw-overlay-text` and `--cw-overlay-on-accent`. Import the stylesheet into
your own HTML overlays or paste its contents into an OBS Browser Source's
Custom CSS field. Use the variables in the overlay's own styles (for example,
`color: var(--cw-overlay-text)`). The export does not set a page background,
preserving overlay transparency, and does not automatically restyle arbitrary
third-party widgets.

## Pokémon collection

Twenty-one original character-inspired Colorway palettes, including all eight Eeveelutions,
Gengar, Suicune, Shiny Dratini, Shiny Azurill, Butterfree, Shiny Teddiursa, Milotic,
Mewtwo, Togepi, Venusaur, Sableye, Spiritomb and Shiny Lapras. Select the Pokémon
category in the web catalog or a Pokémon style in OBS Appearance. The colors
are authored for readable OBS surfaces, not extracted character artwork or
official Pokémon palette data. Every theme supports the Neumorphic base.

## Build a theme collection

Open **Export → Build collection ZIP** to select several palettes at once.
Filter by family or search by name; selections stay checked across filters.
The current curated palette is initially selected, or the current resolved
custom palette is offered as an included snapshot. Use **Select matching**
to add the visible results, or **Clear** to start over. Choose a common
Standard, Neumorphic or Neumorphic · Perceptual finish and optionally add
palette-matched icons.

The archive contains only the selected palette variants, their required
ancestors, the original variants and any requested finish/icon variants.
The common base, icons, patterns, font, installation guide and optional
companion are included once. The shared asset library remains complete for
runtime pattern selection and plugin compatibility. Install the archive's
themes as described in the [installation guide](docs/INSTALL.md).

## Customize a palette

Open **Customize palette** in the live Appearance panel. Select Background,
Text, Accent, Warning, Danger or Success, then use the color picker or enter a
hex color and choose **Apply color**. Background edits shift related surface
tones together, and accent edits regenerate the accent ramp and state colors.
**Repair contrast** creates an editable copy with contrast-corrected foregrounds,
using hue-preserving OKLCH lightness adjustment and sRGB gamut fitting. The
displayed minimum is for the measured core text/surface pairs, not an audit of
every widget. **Undo** steps back through applied changes; **Reset** returns to
the palette that started the edit session. Selecting a different palette starts
a new session.

Edited palettes are separate native variants, including when you begin with
a curated theme. The active material finish, chromatic ZIP, raw OVT and other
palette exports use the edited snapshot. No palette file on disk is changed
by editing. If a color combination cannot be repaired, the previous valid
preview remains active and the editor reports the reason.

## Neumorphic base theme

The live Appearance panel now has a **Finish preview** selector for Standard,
Neumorphic and Neumorphic · Perceptual. Both material finishes use the same
derived colors as the native generators, including imported Colorway and
photo palettes with a complete resolved parent. Unsupported palettes show
a reason rather than silently inheriting another palette. The finish is a
browser preview of the mapped controls; native screenshots remain separate,
and ordinary raw .ovt downloads keep their original palette and material.
For curated and resolved Colorway custom palettes, Download finish ZIP
includes the selected material; choose Chromatic icons ZIP to add
palette-matched icons. Imported and photo-generated palettes receive
separate content-derived theme IDs in ZIP packages so curated themes are
not overwritten. Non-Colorway parents and missing custom assets are not
packaged. Raw .ovt exports retain their existing behavior. Native
command-line generation remains available below.


Colorway Neumorphic refines Soft Touch into a separate selectable OBT,
with palette-derived raised faces, recessed inputs, molded fader tracks
and softer scrollbar handles. Generate the complete family with all
current palettes, without editing the ordinary Colorway theme files.

| Dark | Light |
| :---: | :---: |
| ![Native Rosé Pine Neumorphic](docs/assets/neumorphic-dark.png) | ![Native Rosé Pine Dawn Neumorphic](docs/assets/neumorphic-light.png) |

```sh
node scripts/neumorphic-base.mjs --output /tmp/colorway-neumorphic
```

Copy the generated theme files into the OBS themes directory, restart
OBS and choose **Colorway Neumorphic** in Appearance. The matching normal
Colorway base and assets must remain installed. A separate drop-in mode
can reuse the original OVT files unchanged, with more conservative relief.
See [Neumorphic installation, compatibility and verification](docs/NEUMORPHIC.md).

## Soft Touch material

An experimental, optional tactile treatment generated from any of the 196
curated palettes. Raised buttons, recessed fields and fader tracks,
directional rim lighting and softly shaded slider thumbs follow the palette
instead of replacing it. Text contrast is checked against the generated
surface tones; relief is reduced where needed to retain readable labels.

| Rosé Pine — Love | Rosé Pine Dawn — Pine |
| :---: | :---: |
| ![Dark Soft Touch in native OBS](docs/assets/soft-touch-dark.png) | ![Light Soft Touch in native OBS](docs/assets/soft-touch-light.png) |

These two generated styles have been exercised in native Linux OBS32.
Other palettes pass the generator contracts but have not all been visually
qualified. Soft Touch is not yet part of the web catalog or standard ZIP.

From a checkout with the normal Colorway themes already installed:

```sh
node scripts/soft-touch-material.mjs \
  --theme Colorway-RosePine-Love.ovt \
  --theme Colorway-RosePineDawn-Pine.ovt \
  --output ~/.config/obs-studio/themes
```

Restart OBS and choose the generated Soft Touch style. With
[Aftermarket](https://github.com/myrqyry/aftermarket), the same treatment
also activates sculpted mixer knobs and illuminated owned header/toggle
controls. The base theme works independently; no plugin is required.
See [Soft Touch setup and limits](docs/SOFT_TOUCH.md).

## Compact control sizing

The shared base theme keeps ordinary buttons, dropdowns, text inputs and
numeric/date fields at a minimum usable height even at OBS's tightest
density. Pixel-based minimums grow with the selected font size; standard
controls have a 24px overall floor in the tested Qt layouts, while compact
icon toolbars use their own smaller bounds. The intentionally miniature
preview scaling overlay and fixed-size native icon controls retain their
special geometry. The native Appearance density options (Classic, Compact,
Normal, Comfortable) add progressively more spacing above the same safe
font-scaled floor. At font scale 10 on Linux Qt/OBS 32.2, the measured
standard dropdown heights are 27, 31, 33 and 37 logical pixels respectively.
The theme reads OBS's own density value; no duplicate preference is required.
No palette or icon artwork is changed. Tab text uses the native layout font consistently, with smaller density-aware padding to reduce premature truncation; selected-state styling remains intact.

## Optional plugin icon collection

Colorway ships 120 custom OBS glyphs, with 240 fixed-color SVGs and
265 source, filter and dock identity bindings. The light and dark
ink variants are included in every theme package. No Aftermarket installation
is required to use Colorway.

With [Aftermarket](https://github.com/myrqyry/aftermarket), registered icons
on supported OBS surfaces follow the actual theme foreground, selected text
and disabled text colors at runtime. Without Aftermarket, the bundled SVGs
remain available for QSS and cooperating plugins; stock OBS does not
automatically apply arbitrary plugin identity mappings.
See [plugin icon coverage](docs/PLUGIN_ICONS.md) for supported registrations
and integration limits.

## Companion plugins

[Aftermarket](https://github.com/myrqyry/aftermarket) adds runtime UI
layout, motion and material rendering. [Unscene](https://github.com/myrqyry/unscene)
and [Timeline](https://github.com/myrqyry/timeline) use the same OBS theme
without requiring either integration.

## Developer quick start

```bash
pnpm install --frozen-lockfile   # pnpm 11.17.0 is pinned via packageManager
pnpm dev                         # Vite dev server on 0.0.0.0
pnpm test                        # Node test suite (test/**/*.test.js)
pnpm build                       # production build to dist/
```

Use `pnpm`, not `npm`: the lockfile is pnpm's and CI installs with pnpm. There is no lint
script and no server-side component.

## Repository layout

| Path | Contents |
|---|---|
| `themes/` | Source of truth: `Colorway.obt` plus 196 `Colorway-*.ovt` variants |
| `public/` | Generated mirror of themes, patterns, icons, fonts, and package docs |
| `src/` | Vite app: theme engine, workbench, and the OBS preview layer |
| `scripts/` | Theme sync, generators, and browser/native verification checks |
| `test/` | Node contracts, including optional offscreen Qt checks |
| `obs-companion/` | Optional OBS Lua pattern picker and offline preview dock |
| `patterns/`, `icons/`, `fonts/` | Bundled pattern SVGs, MingCute icon set, Bricolage Grotesque |
| `docs/` | Architecture, install, compatibility, and provenance detail |
| `data/` | Palette provenance and source-palette checkpoints |

`index.html` must stay at the repository root because Vite serves from there. `src/` is
intentionally flat; see `.meristem/PROJECT.md` for the boundaries between modules.

## Themes and the sync contract

`themes/` is authoritative and `public/themes/` is a byte-identical mirror. Edit a theme, then
run `pnpm sync:themes`; until you do, the two copies drift and the contract test fails. The
sync script also regenerates the state-token blocks marked
`/* colorway:state-tokens:start ... end */`, mirrors patterns, icons, and fonts, and writes
`public/theme-assets.json`, `public/INSTALL.md`, and `public/THEME_CREDITS.md`.

```bash
pnpm sync:themes        # regenerate the public/ mirror from themes/
pnpm generate:siblings  # regenerate the eight Catppuccin-inspired sibling palettes, then sync
```

A clean `pnpm sync:themes` on a pristine tree must leave `git status` empty. Regeneration is
expected to be a no-op, not a formatting pass. Generated sibling output is contract-tested
against `scripts/generate-catppuccin-siblings.mjs`; a green `pnpm test` is the proof that the
checked-in artifacts still match their generator.

Hand-written additions are the exception: new curated variants are added to `themes/` and
registered by hand in `THEMES` in `src/theme-catalog.js`. Nothing generates that catalog.

## Verification

```bash
pnpm test              # Node suite; Qt checks run when PyQt6 is available
pnpm build             # Vite production build
pnpm check:preview     # build, then compare browser paint to QSS-derived roles in Chromium
pnpm check:preview-qt  # compare visible combo/text-input states and generated CSS roles
pnpm check:qt-formats  # compare PNG, lossless WebP and SVG paint in Chromium
pnpm check:exports     # build, then exercise real export downloads and build-kit syntax
pnpm check:workbench   # check fallback Settings, imported names, Yami downloads and timer cleanup
pnpm check:shuffle     # build, then verify slideshow pause/resume in Chromium
pnpm check:companion   # build the companion, then render the offline dock in Chromium
pnpm check:obs-native  # native OBS/Qt probe; requires obs, xvfb-run, Qt6Widgets headers
pnpm check:obs-upstream # upstream OBS theme-format drift watch
```

The local interactive-preview and native reference qualification on December 1
passed 900 tests with one network-gated skip. Hosted CI is a separate gate.
The browser preview is calibrated against representative native captures,
not claimed pixel-identical across the whole catalog.

Read the current pass/skip summary from `pnpm test` rather than a number written in a document.
The `fromLospecPalette` test is network-gated; optional Qt checks also skip when dependencies are unavailable. A skipped check is not a pass.
`check:preview`, `check:exports`, `check:workbench`, `check:shuffle`, and `check:companion` need a local Chromium
(`/usr/bin/chromium`, overridable with `CHROMIUM_PATH`); `check:obs-native` needs a real OBS
install and never touches `~/.config/obs-studio`.

`check:preview` serves the built site on port 5189 and refuses to start if that port is already
serving something else. To use a different port, set `COLORWAY_PREVIEW_PORT`.
The Chromium hover check must reject an unchanged Stream-button face and
still accept a different readable hover color. The offscreen Qt suite uses
a matching negative/positive control for the native icon button. Neither
check modifies installed themes.

The optional Qt reference gate needs PyQt6 (`COLORWAY_QT_PYTHON` overrides
the Python executable). It compares visible browser input states with native
Qt pixels and checks generated showcase CSS roles, without launching OBS.

```bash
pnpm generate:preview-css
pnpm generate:qt-atlas --output /tmp/colorway-atlas
# Or generate lossless WebP sheets for all themes:
pnpm generate:qt-atlas --output /tmp/colorway-webp --format webp
# Individual native PNG / WebP / SVG state specimens for one theme:
pnpm generate:qt-atlas --output /tmp/colorway-specimens --theme Colorway-Monokai.ovt --specimens --format png --format webp --format svg
```

Optional image format checks need Qt SVG support, the Qt WebP plugin and
Pillow (independent lossless decoder for streams rejected by Qt).
### Interactive preview and native references

The live OBS-style workbench is the primary experience for all 196 curated
themes, imported palettes and generated themes. A collapsed gallery below it
offers four actual OBS reference captures (Catppuccin Latte Blue, Monokai,
Espeon and Suicune). Browsing references does not change the active palette;
images load only when the gallery is opened.

Refresh just the reference set on Linux using an existing OBS installation,
Xvfb, Qt6Widgets development headers, C++ compiler, Python and Pillow:

```bash
pnpm generate:obs-screenshots --jobs 2
pnpm check:obs-screenshots
pnpm check:replica-reference
```

The theme catalog is independent of the capture set. Use
`--theme <file> --output /tmp/colorway-extra-reference` for additional
diagnostic captures, not to expand the site's gallery.

The generator stages the theme library in a temporary directory, uses a
distinct disposable configuration and display for each OBS process, and
records the screen from the actual OBS main window. It does not access
personal scenes or install themes into the user's OBS configuration.
CI checks the reference set, source identity and image hashes without OBS.
The checked-in captures were produced with OBS 32.2.0 at 1280×960.
To test only selected themes, specify `--theme FILE` repeatedly and
`--output /tmp/colorway-native-proof`; use the complete catalog for deployment.
The standalone Qt atlas and skin generators remain optional developer tools;
their approximate widget skins are no longer used by the site.

The CSS projection is regenerated by `pnpm sync:themes` and used directly by
the interactive catalog preview. The local optional atlas generator creates
one contact sheet and an index per batch, using the actual inheritance chain.
See [native reference rendering](docs/OBS_THEME_COMPATIBILITY.md#standalone-qt-preview-reference).

## Local installation and companion tools

See [`docs/INSTALL.md`](docs/INSTALL.md) for package layout, per-platform OBS theme
directories, the optional Bricolage Grotesque OS-font install, and the companion tools.
`bash scripts/copy-themes.sh /path/to/obs-studio/themes` copies themes, icons, and patterns
from this checkout into a chosen destination. On Linux it also installs the bundled font in the user-local font directory without overwriting existing files.

## Documentation

| Document | Scope |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Architecture, OVT format, token tables, color math |
| [`docs/INSTALL.md`](docs/INSTALL.md) | Installation and export instructions |
| [`docs/SOFT_TOUCH.md`](docs/SOFT_TOUCH.md) | Optional tactile material generator and integration |
| [`docs/PLUGIN_ICONS.md`](docs/PLUGIN_ICONS.md) | Custom plugin glyphs, identity bindings and optional live tinting |
| [`docs/OBS_THEME_COMPATIBILITY.md`](docs/OBS_THEME_COMPATIBILITY.md) | OBS version compatibility and upstream watch |
| [`docs/QSS_GOTCHAS.md`](docs/QSS_GOTCHAS.md) | Qt/QSS invariants, generated-block contract, safe knobs (`pnpm lint:qss`) |
| [`docs/THEME_CREDITS.md`](docs/THEME_CREDITS.md) | Per-variant provenance and palette fidelity |
| [`docs/CATPPUCCIN_SIBLINGS_V2.md`](docs/CATPPUCCIN_SIBLINGS_V2.md) | Sibling palette recipe (contract-tested) |
| [`docs/OBS_DESIGN_REFERENCE.md`](docs/OBS_DESIGN_REFERENCE.md) | Design evidence used by the preview |
| [`UBIQUITOUS_LANGUAGE.md`](UBIQUITOUS_LANGUAGE.md) | Domain glossary |
| [`ACTIVE_WORK.md`](ACTIVE_WORK.md) | Current work state and verification checkpoints |
| [`AGENTS.md`](AGENTS.md) | Agent working rules for this repository |
| [`.meristem/PROJECT.md`](.meristem/PROJECT.md) | Durable purpose, invariants, and architecture boundaries |

`docs/COLORWAY_BASE_REVIEW.md`, `docs/NATIVE_CONTROL_AUDIT.md`, and
`docs/MINGCUTE_MIGRATION.md` are dated review records. Their figures describe the state at the
time of that review; recover current values from the repository and the test suite.

## License

Colorway is GPL-3.0; see [`LICENSE`](LICENSE). Bundled assets keep their own licenses:
Bricolage Grotesque under the SIL Open Font License (`fonts/OFL.txt`) and MingCute icons under
the Apache License 2.0 (`icons/colorway/mingcute/LICENSE`). Adapted palettes retain their
original creators' attribution in `docs/THEME_CREDITS.md`.

### GitHub Pages

The same static site can run at https://myrqyry.github.io/colorway/ . GitHub
Actions builds the Vite site using the repository base path and publishes
only the generated `dist/` directory. The root-path Vercel build remains
unchanged. Locally verify the Pages build with:

```sh
pnpm build --base /colorway/
COLORWAY_TEST_BASE=/colorway/ node scripts/check-export-downloads.mjs
```
