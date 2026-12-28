# QSS Gotchas — invariants for editing Colorway

Qt Style Sheets inside OBS Studio fail silently: an invalid declaration is
dropped, an unresolved token paints nothing, and nothing logs why. These are
the hard-won rules encoded in `themes/Colorway.obt` comments and generator
code, collected so humans and coding agents don't relearn them by breaking a
widget. `pnpm lint:qss` enforces the mechanical subset; the rest is on you.

## Generated blocks are not source

- Blocks between `/* colorway:<name>:start @generated — DO NOT EDIT
  MANUALLY. Run \`pnpm sync:themes\`. */` and `/* colorway:<name>:end
  @generated */` are overwritten by `pnpm sync:themes`
  (`scripts/theme-state-tokens.mjs`, driven by
  `scripts/sync-theme-mirrors.mjs`). Edit the palette/QSS inputs or the
  generator, then regenerate. Hand edits inside a generated block are lost
  on the next sync and make the tree fail the generator fixed-point check.
- `state-tokens` (base + every variant) holds derived `--on_*` inks,
  `--cw_meter_*` tracks, icon polarity tokens, and OBS 33 `InfoChip`
  palettes. `button-icons` (base only) holds render-time `icon:` state rules
  plus the Settings/Filters backdrop footer (see below).
- `shape-tokens` / `shape-rules` markers look similar but are **hand-authored
  sections**, labeled as such. Edit those directly.
- `themes/` is the source of truth; `public/themes/` is a byte-identical
  mirror. Never hand-edit the mirror.
- Regeneration must be a no-op on a clean tree. If `pnpm sync:themes`
  dirties a pristine checkout, that is a defect in the generator change.

## Math only evaluates inside `@OBSThemeVars`

OBS evaluates `calc()` / `min()` / `max()` only while parsing
`@OBSThemeVars`. The same expression in a widget rule is dropped. Precompute
geometry as tokens (e.g. `--control_min_height`, `--button_cap_radius`) and
reference them with `var(--token)`. `pnpm lint:qss` rejects math outside the
vars block.

## Radius clamping

Qt discards corner radii larger than half the painted box, and oversized
radii on small fixed indicators (radio buttons) render square instead of
round. Cap radii to the widget geometry: `--button_cap_radius` is fitted to
the button's minimum painted height and `--radio_indicator_radius` is half
the icon base. `--shape_full: 999px` is only for boxes large enough to
absorb it; do not apply it to small indicators. For narrow icon-only controls,
check the **width** as well as height: the Unscene scene-tab add and overflow
buttons use the shared small corner radius instead of the taller tool-button
capsule radius. The regression probe paints compact widths in every interaction
state on contrasting backgrounds.

## Tool button proportion

A regular QToolButton needs the same minimum content width as its height
to prevent Qt squeezing an icon into a tall, narrow capsule. Use a minimum
rather than a fixed size, so text tool buttons remain as wide as their
labels. Native tab overflow arrows retain their existing width floor;
compact dock toolbars, embedded table/calendar editors and Unscene's
scene-tab actions explicitly use Qt's unset width sentinel (-1px).
Setting zero instead overrides fixed-size widget owners' minimum widths.
The shared shape block carries these rules into Neumorphic even when
the installed parent is older.

## Compact density collapse

At OBS Compact density, `QComboBox` / `QSpinBox` and friends collapse toward
16px if only `height` is constrained. The `--*_min_height` token family
separates the content floor from border/padding so ordinary controls stay at
least ~24px overall at compact density and grow with font scale. Change the
tokens, not per-widget heights, unless a widget genuinely differs.

## Opaque backdrops and `autoFillBackground`

Settings and Filters scroll contents have `autoFillBackground` enabled by
Qt. A transparent stylesheet background there paints **black**, especially on
light variants, instead of showing the dialog surface. Keep
`background-color: var(--bg_window)` opaque on `OBSBasicSettings` /
`OBSBasicFilters` surfaces and their auto-filled scroll contents.

Order also matters: OBS 32.2 Qt applies the effective Settings window
backdrop only when the concrete `OBSBasicSettings` class rule is the final
QSS declaration. That is why the Filters/Settings backdrop footer lives
inside the generated `button-icons` block at the very end of the base —
earlier placements leave `QPalette::Window` black in light variants. Do not
move it, and do not append rules after the generated block. `pnpm lint:qss`
checks the footer order.

## Aftermarket texture slots

`--cw_texture_*` tokens (`workspace`, `settings`, `filters`, `dock_headers`,
`dock_bodies`, `buttons`, `inputs`, `selected_rows`, `status_bar`) are
injection slots for the Aftermarket companion. Every
`background-image: var(--cw_texture_*)` declaration must keep its
`/* aftermarket-surface:<slot> */` annotation on the same line; the
companion finds slots by that annotation. The theme must remain fully
functional with every slot set to `none`.

## Icons: `icon:` vs `qproperty-icon`

Qt's render-time `icon:` property supports `QPushButton` state changes
(`:checked`, `:pressed`, `:hover`); `qproperty-icon` in a hover pseudo-state
is not an equivalent mechanism. The generated `button-icons` block binds
state polarity through `icon:`; the hand-authored `.icon-*` rules bind the
base glyph through `qproperty-icon: var(--cw_icon_*_base)`, and the generator
discovers bindings from those rules. Adding an icon button means adding the
`.icon-*` binding (and its `--cw_icon_*` tokens), then regenerating — not
hand-writing state rules.

## Legacy selectors are load-bearing

Both spellings stay until the supported OBS baseline moves:

- `.btn-mute.mute-warning` (current) and `.btn-mute.mute-unassigned`
  (pre-rename) for Monitor Only warnings.
- Idian pre-rename classes `idian--Group`, `idian--PropertiesList`,
  `idian--CollapsibleRow` (tagged `@legacy obs<33` in the base) alongside
  their successors `idian--ListHeader`, `idian--RowList`,
  `idian--CollapsibleGroup`.

Deleting one set early silently unstyles those widgets on that OBS version.
When the baseline does move, delete a set in one commit and say which OBS
version dropped it.

## Legacy palette ramps are a compatibility stub

The 60 stock ramps at the top of `@OBSThemeVars` (`--blue1..6`, `--red*`,
`--pink*`, `--teal*`, `--purple*`, `--green*`, `--yellow*`, `--grey*`,
`--white*`, `--black*`) are unreferenced inside this repo. They are the
OBS/Yami palette vocabulary: OBS itself, plugins, and user variant files may
resolve `var(--blue1)`-style names against the base theme. Pruning them
without external-consumer evidence is a breaking change disguised as
cleanup. The same caution applies to other defined-but-unreferenced tokens
(~210 in the base): internal non-use is not proof of external non-use.

## Safe knobs vs derived tokens

Hand-tweakable seeds: `--bg_window` / `--bg_base`, `--primary*`, `--text*`,
`--border_color`, `--warning` / `--danger` / `--success`, `--input_bg*`.
Derived tokens (`--on_*`, `--cw_*`, meter tracks, icon polarity) are
regenerated from the seeds; editing a seed without re-running
`pnpm sync:themes` leaves contrast-derived inks stale, and editing a derived
token by hand is overwritten. A custom variant should override seeds and let
sync derive the rest.

## Font dependency

The root `QWidget` rule names `'Bricolage Grotesque'` first. QSS cannot load
bundled fonts (`@font-face` does not work), so Bricolage must be installed as
an OS font — see `docs/INSTALL.md`. Without it Qt falls back to
`.AppleSystemUIFont` / `Segoe UI` / `DejaVu Sans`, and typographic rhythm and
metric heights shift from what the theme was tuned against. Do not "fix"
spacing bugs reported from a fallback-font install by changing geometry
tokens. The native reference capture copies the bundled font into the
disposable XDG data directory and fails unless Qt resolves Bricolage Grotesque;
its source digest includes the font bytes.

## Verification

```bash
pnpm lint:qss     # undefined tokens, math placement, markers, mirrors, freshness
pnpm sync:themes  # regenerate; must be a no-op when run twice
pnpm test         # contract suite, incl. generated fixed points and contrast
pnpm build        # workbench build (CI parity)
```

There is no substitute for looking at the theme in OBS for visual changes;
the lint and tests prove structure, not appearance.
