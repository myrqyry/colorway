<!-- meristem-template:v1 -->
# Active Work

## Regular tool-button proportions (2026-12-28)
The native Colorway tool-button height floor had no matching width floor:
Osaka Jade regular icon widgets measured 25×35 at Normal font 10. Give
regular tool buttons the matching minimum content width, not a fixed
width. Long labels retain their native size hints. Explicitly compact
toolbar, table/calendar and Unscene scene-tab contexts keep owner-set
widths using Qt's unset width sentinel (-1px); zero instead overrides
fixed widget minimums. Stock tab-overflow arrows retain their width rule.
The shared authored shape block generates both standard and Neumorphic
rules without changing palette tokens, icon/paint treatment or heights.

Offscreen Qt covered Osaka Jade and Silkpukian, both standard and
Neumorphic Perceptual, five density/font combinations and 300/630px
rows. Actual OBS 32.2 with Streaming Media Source and disposable Osaka
Jade Perceptual/Bricolage showed all six transport controls 35×35 at
320/560px dock widths; real isolated playback/import/audio fixture and
ten fresh captures passed. Four native gallery captures were regenerated.
Full suite: 1,083 passed, zero failures, one network-only skip; QSS lint
and production build passed. No normal profile changes, OBS restart, or
push. Other platforms and third-party fixed-size controls remain visually
unqualified.

## Neumorphic tab caps (2026-12-27)
Replaced the Neumorphic-only selected/hover underline with complete
one-pixel rounded caps at every state: idle and hover reuse raised button
material and ink; selected/pressed use the inset primary material and
on-primary ink; keyboard focus has a distinct contrast-derived perimeter.
Disabled tabs have their own quiet face. Preserve native tab padding,
font, icon mapping and standard Colorway behavior. Both finish generators
and browser focus/state styles share existing accessible material roles.
RED six native offscreen cases reproduced old neutral selected center;
GREEN eight focused tests cover dark/light, both finishes, top/bottom
orientation, full top/bottom rim pixels, stable selection size, disabled,
focus and press. QSS lint, sync fixed point, 1074 tests passed (one existing
network-only skip), production build, and real Chromium four-case tab
state check. Real isolated OBS 32.2 Hydrangea and Catppuccin Latte sessions
with 23 companion modules loaded both passed; inspected fresh Unscene
scene cards. No live profile setting change, restart or push.

## Standalone Colorway base controls (2026-12-17)

The built-in `Colorway.obt` also uses the raised button face and edge,
sage status, lavender accent hover, ordered input colors, visible
unchecked outlines, and icon hover fill. Its disabled fill uses
`#1b1928`, below the enabled face. The root OBT remains the inheritance
anchor. Existing palettes pin the legacy values they inherited so
their composed look does not change when the standalone base changes.
Compared every resolved token against the previous revision: zero
effective changes across all 196 variants. Verified in OBS and Chromium;
all 12 native cases, the build, and 1,057 tests passed with one
network-only skip. Sync is a fixed point.

## Classic Rosé Pine control hierarchy (2026-12-17)

The six classic Rosé Pine variants lift idle buttons off the dock, use
a quiet resting edge, and lighten input surfaces from idle to hover to
focus. The disabled fill already recedes; keep it. Iris uses lavender
for primary hover rather than the former rose tint. The family's sage
success seed drives status chips and the generated monitor glyph.
Unchecked generic checkbox and radio edges use the tested panel outline
in these variants (3.00:1 against the dock and 3.21:1 against the base).
Icon push-button hover is an opt-in palette role; changing the background
without checking glyph contrast across other palettes would reduce it
below 3:1 in 32 variants. Their existing paint is unchanged. Moon, Dawn,
and non-Rosé Pine palettes retain their original values. Verified Iris
controls in offscreen Qt and the Chromium preview, all 12 isolated OBS
32.2 theme runs, the production build, and 1,056 tests with one existing
network-only skip. The four native reference captures match the updated
base and icon sources; theme sync is a fixed point.

## Controls dock native dimensions (2026-12-09)

Measured native Qt controlsFrame QPushButton size hints for the actual
native selector IDs at all four OBS density settings and font 8/10/14.
Stream/record and virtual-camera config use padding_large; remaining
controls use padding_small. Account for the native content floor, two
borders, padding and rounded Qt margins. The browser now reserves the
resulting row footprints, derives the bottom dock minimum from the
control stack, and preserves the native button cap shape/idle ink.
Restore the camera configuration glyph using the theme's authored
settings icon alongside the existing camera button. This is a visual
replica only, not a working camera configuration dialog. The 24
Chromium palette/density/font cases reproduce missing gear and fixed
27px control heights before the change and pass afterward, including
the camera footprint, body overflow and all five button bounds.
Keep the QSS margins as unpainted gaps rather than filling the entire
widget footprint. The old relative screenshot sample hit button faces;
measure the empty dock surface and streaming button face independently.
All four reference palettes match both sampled colors exactly, and the
actual Espeon screenshot crop confirms separated buttons and the camera
gear. Native theme files unchanged. Remaining full-window differences
include the browser viewport and permanent authoring panel. Full suite:
1047 passed, zero failures, one existing skip. Both builds and Chromium
export smoke passed; all four native screenshot comparisons passed.
Local checkpoint only.


## Native-render authority: dock ink, scene height, control icons (2026-12-09)

Compared the production Chromium screenshot and actual OBS 32.2 Monokai
reference at 1:1 scale. Prior QSS-projection tests missed that QStyle
ignores QDockWidget::title color/weight. Actual Qt title pixels remain
identical when only those declarations change, but change when the dock
widget's font/palette changes. Project QWidget's effective neutral text
and normal weight while preserving the native title font size/padding.
Two native Qt regressions demonstrate the difference in dark/light
palettes. Map the four native control qproperty-icon selectors to the
actual browser icons; keep the icon nodes intact during label changes.
The scene row now uses the native content floor, padding and border,
matching the measured 32px at Normal font 10. Chromium verifies both
palettes, all four icons through inactive/active/inactive transitions,
title paint and row height. No native theme changes. Remaining
differences include control vertical geometry, virtual-camera gear,
the permanent web authoring panel and differing window dimensions;
do not claim pixel-identical parity. Evidence in ignored
.meristem/local/native-parity-pass. Full suite 1047 passed, zero failures,
one existing skip. Four native reference comparisons, root and /colorway/
builds and browser smoke passed; inspected the before/after 1:1 crops.
Local checkpoint only.


## Native-to-browser projection correction (2026-12-09)

User clarified the preview should match the OBS theme. Native source,
not independent browser design, is the fidelity authority. Generate dock
header paint/font/padding from QSS and rebind native geometry tokens
inside the live OBS window so font and density updates actually reach
the inherited expressions. Use OBS's density-to-padding mapping
(Classic .25, Compact 2, Normal 4, Comfortable 6), default Normal to
match the reference captures. Translate the two OBS unitless-length
expressions needed by the projection into valid CSS. Calibrate header
line-height and Settings combo border-box height against actual Qt
widgets: twelve font/density cases (8/10/14, four densities); Chromium
checks across Monokai and Latte Blue pass within 1.5px header and 2px
combo tolerances. Browser-only editor scrolls within the settings panel
so native-sized fields do not cover the footer; export and editor smoke
pass. Native QSS unchanged. Remaining simulation-specific layout
multipliers, custom authoring controls and Qt-specific paint are not
a claim of complete pixel parity; future refinements must be grounded
in native equivalents rather than independently chosen styling.
Full suite: 1044 passed, zero failures, one existing skip; all four
native reference comparisons and both root and /colorway/ builds
and browser export smoke passed. Local checkpoint only.


## Browser dock header hierarchy (2026-12-08)

Match the existing native stock dock title hierarchy in the interactive
preview: use the fitted panel accent ink, bold 1.2x preview type,
surface1 and the quiet base divider. Scale the decorative pop-out
glyph with the Appearance font setting; reserve its room and allow
long titles to elide rather than overlap. Both material finishes use
the existing native lower-rim role without changing header geometry.
Actual Chromium regression fails before and passes after in Monokai
and Latte Blue at font 8/10/14, including both material finishes.
Full suite: 1043 passed, zero failures, one existing skip. Four native
reference comparisons, both production builds and browser smoke passed.
Native QSS and dock behavior unchanged; local checkpoint only.


## Browser Style picker polish (2026-12-08)

Match the native combo-box focus/hover paint and selected option roles
in the existing custom Style picker. Use contrast-fitted input text,
let the chevron inherit that ink, and preserve the focus face while
the popup is open even after focus moves to an option. Both material
finishes use their existing inputFocus ramp while open. Popup option
hover/focus uses the native primary-light role; row radius matches
the native shared small shape. Actual Chromium regression reproduces
the original muted chevron and passes after the change in Monokai
and Latte Blue, including both material finishes. Full suite: 1043
passed, zero failures, one existing skip. Four native comparisons,
root and /colorway/ builds and export smoke passed. Native QSS and
picker behavior unchanged; local checkpoint only.


## Browser Settings navigation polish (2026-12-08)

Match the existing native Settings sidebar's quiet separator rather
than surrounding it with a bright accent frame. Retain border space
for geometry, use the shared medium row radius, and apply existing
contrast-fitted idle/hover navigation roles. The browser legend sits
on the dock surface, so use the panel accent ink rather than raw
primary. All 196 palette combinations meet 4.5:1 for the three
changed ink pairs. Actual Chromium regression fails before and passes
after in Monokai and Latte Blue, preserving selected-row ink.
Full suite: 1043 passed, zero failures, one existing skip. Four native
reference comparisons and both root and /colorway/ builds and export
smoke passed. Native QSS and behavior unchanged; local checkpoint only.


## Browser mixer readout typography (2026-12-08)

The actual native Monokai capture has readable meter labels while
the preview used fixed 7px ticks and 8px gain text. Scale both with the
existing Appearance font setting, use tabular numerals, and use the
contrast-fitted status ink for the scale. The initial larger type
overlapped controls in short channels; retain the full label set in
roomy stages and suppress intermediate labels in compact stages while
preserving endpoints and positions. The scale column fits its content.
Real Chromium regressions reproduce the old fixed sizes and the
initial overlap, then pass after the responsive treatment at font
sizes 8/10/14 in Monokai and Latte Blue, including full scale recovery
when expanded. Full suite: 1043 passed, zero failures, one existing
skip. Both root and /colorway/ builds and browser export smoke passed.
The replica parity check exposed its stale hard-coded Pokemon count;
compare the complete filtered set to the current catalog instead.
All four native reference comparisons then passed. Native QSS unchanged;
local checkpoint only.


## Browser density selector material parity (2026-12-08)

The selected density button remained flat in both material finishes.
Use the same existing checked native button active and active-hover
ramps, including the active ramp while pressed. Preserve button size,
density selection behavior and Standard styling. Real Chromium
regression fails before and passes after for both material finishes:
selected relief, contrasting ink, hover, held press, release and
return to Standard. Root and /colorway/ builds and export smoke passed.
Full suite: 1043 passed, zero failures, one existing skip. No native
QSS or installed files changed; local checkpoint only.


## Browser scene selection material parity (2026-12-08)

The interactive scene list retained flat selected paint in both material
finishes. Match the existing native selected/hover gradient stops and
fitted inks, with a narrowly scoped override of the shell's important
flat selection rule. Focus retains the selected gradient; standard
finish restores flat paint. Source rows retain their independent tint,
ink and icon treatment. No native QSS, geometry or scene behavior changed.
Real Chromium interaction regression fails before and passes after for
Monokai and Latte Blue in both material finishes, including focus, hover,
source paint and return to Standard. Root and /colorway/ builds and
export smoke pass. Full suite: 1043 passed, zero failures, one existing
skip. No install or push.


## Browser menu visual parity (2026-12-08)

The existing interactive View menu used window/neutral hover colors
rather than native menu surfaces and accent highlights, and shortcut
ink did not adapt to selection. Use existing dock surface, panel ink,
shared shape radii, primary keyboard focus and primary-light pointer
hover with corresponding contrast-fitted text, including shortcuts.
Disabled text retains the panel-disabled role. No native QSS or menu
actions changed. Real Chromium pointer/Tab test fails before and passes
after in Monokai and Latte Blue; all 196 palette role combinations
checked (4.5:1 normal/highlighted text, 3:1 disabled). Root export
smoke passes at both root and /colorway/ paths. Full suite 1043
passed, zero failures, one existing skip. Native captures remain
current because native theme source is unchanged. No install or push.


## Native dock action proportions (2026-12-08)

After the fb91072 installation and publication, continued the existing
visual polish. Native dock close/float controls had an 18x8px rectangle
for a requested 14px icon at font 10. Reserve the actual icon height
and width as minimum dimensions, with no extra padding. At Classic
density the resulting controls are 18x14px, with the original 19px
title height unchanged. Twelve Qt geometry cases across dark/light
palettes, four density values, and font 8/10/14 fail before and pass
after; all six existing compact-title proportion checks pass. Inspected
actual paired native Qt header renders. This affects stock native dock
buttons, not Aftermarket custom-painted headers. Four OBS reference
captures refreshed. The earlier fb91072 Pages deployment succeeded
and the published base checksum matched the installed revision. Full
suite 1043 passed, zero failures, one existing skip; production build
passed. This new refinement has not been installed or pushed.


## Quieter dock and splitter separators (2026-12-08)

Replaced the solid idle resize bars with a quiet center stroke, retaining
the full existing hit area and accent hover feedback. Both orientations
verified in actual Qt, including three-pixel dock separators and
five-pixel splitter handles. Monokai and Latte Blue fixture captures
inspected; synthetic mouse events confirmed a 25px dock resize before
and after in both palettes. The initial offscreen drag fixture did not
deliver held-button movement, so explicit Qt mouse events were used.
Four native OBS reference captures refreshed. Full suite 1031 passed,
zero failures, one existing skip; production build passed. No live install.


## Quieter focused item-view frames (2026-12-08)

Reduced the standard focused list/tree/table outline from two pixels to
one, retaining the existing contrast-tested focus color. The viewport
geometry remains stable across focus changes. Multiline inputs retain
their separate two-pixel focus treatment. Two actual Qt probes cover
lists, trees and tables in Monokai and Latte Blue; old styles fail the
frame-width assertion, corrected styles pass. Inspected real paired Qt
list captures: less dominant perimeter, unchanged selected-row layout.
Four native OBS reference captures refreshed. Full suite 1029 passed,
zero failures, one existing skip; production build passed. No live install.


## Selected row material continuity (2026-12-08)

Neumorphic selected list/tree rows lost their recessed gradient on focus
and hover. Preserve the existing active ramp during focus and use the
existing contrast-fitted active-hover ramp during hover; no new palette
roles or geometry. Keep the source index widget's specialized neutral
ink/tinted selection instead of applying generic accent material.
Actual Qt list/tree probes for Nord and Latte Blue fail before and pass
after; source selection tint verified under all focus/hover combinations
in both. Inspected real before/after Qt fixture screenshots. Standard
theme and browser unchanged. Full suite 1027 passed, zero failures,
one existing skip; production build and isolated native perceptual
dark/light/drop-in captures passed. No live installation modified.


## Settings section proportions (2026-12-08)

Refined the existing above-panel Settings group legends rather than
changing their design. Scoped Settings group margin to a font-scaled
18px at font 10 (formerly 22px), with a 16px minimum, and aligned the
legend inset with the form content. All other group and nested property
legends unchanged. Twelve native Qt geometry cases across Monokai and
Latte Blue, four density values and font scales 8/10/14, fail before
and pass after. Inspected paired real Qt fixture screenshots for both
palettes: closer title-to-panel spacing and aligned heading/content,
unchanged control heights and textures. Four native OBS calibration
captures refreshed. Full suite 1025 passed, zero failures, one existing
skip; production build passed. No active OBS installation modified.


## Continuous material handle lighting (2026-12-08)

Existing Neumorphic slider and scrollbar handles had flat hover/pressed
faces. Both finishes now retain their existing contrast-fitted interaction
color at the center of a continuous short-axis ramp, with opposite
lighting direction for press. Independently attenuate each edge against
the existing shaded rail; no added outlines, geometry or palette changes.
Older generated material OVTs inherit the new stops from their previous
fitted interaction roles, preserving their original flat treatment until
regenerated. Drop-in remains conservative. Browser slider paint uses the
same stops. Both material families (196 palettes each) pass sampled 3:1
rail contrast and non-flat ramp contracts. Native Qt state raster probes
pass for NOPAL12, Devil's Machine and Catppuccin Latte Blue, with explicit
active subcontrols to avoid offscreen pointer ambiguity. The initial
narrow bevel was insufficient at tiny handle sizes and was replaced with
a continuous ramp. Isolated native perceptual dark/light and drop-in
captures passed before the compatibility alias correction; alias
regression passes after it. Final suite: 1013 passed, zero failures,
one existing skip; production build and Chromium export smoke passed.
No active OBS installation modified.


## Multiline editor surface consistency (2026-12-08)

Native Qt reproduced multiline editable fields losing the focus fill
and border when hovered, and reverting to idle fill after pointer exit.
QTextEdit and QPlainTextEdit now use existing input focus fill, ink and
focus border, with editable hover restricted to unfocused controls.
Large text editors remain planar in both standard and Neumorphic
styles; no additional material gradients, geometry or palette changes.
Read-only content fill retained; dedicated OBS log-viewer rules unchanged.
Three standard palettes (Berry Nebula, NOPAL12, Latte Blue) and two
Neumorphic palettes (Berry Nebula, Latte Blue) pass actual Qt pixel
and palette probes for idle, hover, focused-hover, focus and read-only.
Full suite: 1011 passed, zero failures, one existing skip. Production
build and four native reference captures passed. No browser controls
or active OBS installation changed.


## Material tab relief (2026-12-08)

Selected Neumorphic tabs previously lost their gradient on keyboard focus.
Native Qt before/after probes on Nord and Catppuccin Latte Blue reproduce
the flat face and confirm retained shading with the existing focus rule.
Pressed selected and unselected tabs also verified at the native gradient
center. Browser material showcase now uses the recessed active gradient
and matching ink during pointer press, with idle/selected rules excluding
active. The legacy showcase is hidden in the product shell; Chromium
verified its actual CSS using an isolated temporary clone, not a new
visible product panel. Shared material generator and both distributions
updated without palette or geometry changes. 1006 tests passed, zero
failures, one existing skip; Vite build, browser smoke and native
perceptual+chromatic Monokai/Latte Teal package checks passed.
No active OBS installation modified.


## Pressed control and tab readability (2026-12-08)

Real Qt reproduced checked QPushButton hover masking the pressed fill
in Nord, Monokai and Catppuccin Latte Blue. Added an explicit checked/pressed
selector retaining the existing pressed color without overriding mixer hover.
The first exclusion-based correction regressed mixer specificity and was
replaced; all 41 mixer/material checks pass with the narrower rule.
Native QTabBar pressed fill used the primary accent while its selected
label also used the accent, making the label entirely invisible in Nord
and Monokai; light Latte Blue was similarly low contrast. Pressed tabs
now use existing on-primary ink, including selected pressed tabs; hover
cannot override pressed. Preserved shape, spacing, and existing palette
anchors. Bounded browser QSS compiler maps selected pressed and excludes
active from unselected hover. All six focused real Qt cases pass; old
styles fail the same probes, including contrast-based raster glyph
checks that tolerate subpixel antialiasing. Four native reference
captures regenerated for shared base provenance. Full suite 1004 passed,
zero failures, one existing skip; production build passed. No live install.


## Focus precedence in the existing shared controls (2026-12-08)

Real Qt reproduction: a focused Berry Nebula QLineEdit under the pointer
painted hover #40103c instead of focus #4f1446. The shared base now
excludes focused controls from the single-line input hover rules, and
the later combo/date hover rules also exclude focus. Focus color and
border remain stable while the mouse is over the field. Browser input
hover selectors and the bounded QSS projection use the matching
:hover:not(:focus) condition; compiler regression asserts both retained
hover declarations and focus ink. All 15 existing Qt palette input
probes now check simultaneous focus and hover fill/border. Real Chromium
transition dropdown test verifies hover and focus on Berry Nebula;
the existing export smoke also passes. Four native OBS calibration
captures refreshed because the shared base changed. Full suite:
998 passed, zero failures, one existing network skip. Production build
passed. No active OBS installation modified. Scope: standard single-line
inputs and browser preview; native material input hover/focus already
uses mutually exclusive selectors; multiline/read-only treatments
unchanged.


## Input and hover surface polish (2026-12-08)

Audit of all 196 variants plus base found 15 palettes with identical
idle and hovered input fills. Refined only these existing hover roles:
Berry Nebula, Cyclope6, Hydrangea11, Kick Dark, Ink Crimson, NOPAL12,
Pumpkin Brew, Pastel Pixels, Sailor Moon Background, Seafoam, SLSO8
Pixels, Soapy10, Twitch Dark, YouTube Dark and matchalk. Hover fill
interpolates the authored idle/focus endpoints in OKLab at 55%, capped
at .065 perceptual distance from idle to avoid excessive hue jumps.
Idle and focus colors and palette identity are preserved. Osaka Jade's
identical primary/hover color now has a tonal mint hover #6be7cc while
retaining its authored #2dd5b7 accent and other accent roles.
All 15 old variants failed the exact Qt input-fill change assertion;
all 15 new variants pass for real dropdowns and line edits including
focus. Osaka Jade's actual checked-button hover pixel changed from
#2dd5b7 to #6be7cc, confirmed with the old and new Qt stylesheet.
Native OBS captures passed for Kick Dark, NOPAL12 and Osaka Jade.
998 tests pass, zero failures, one existing network skip; Vite build
passed. No change to active OBS settings or installed files.


## Accent interaction refinements (2026-12-08)

Polished seven existing dark palettes: Nord, Night Owl, One Dark,
One Dark Pro, Dracula, Dracula Refined and Monokai. Primary anchors
unchanged. Replaced reversed, identical or unrelated hover/focus/action
hues with gamut-fitted OKLCH variations of each existing accent:
hover L + 30% remaining headroom, chroma 86%; focus L + 58% remaining
headroom, chroma 65%; subdued primary L - .075 at seed chroma.
These are Colorway-authored tonal variations, not claimed upstream
theme colors. Warning/danger/success, deepest accent, neutral surfaces,
geometry and identity preserved; secondary chips and link/status roles
intentionally follow the corrected existing accent aliases. No blanket
conversion of expressive multicolor palettes. RED Nord reversed
lightness, GREEN hue/order/distance and independent contrast checks.
Actual offscreen Qt before/after checked-button paint confirmed Nord,
Night Owl, One Dark, Monokai and Dracula; comparison inspected
(in ignored local captures). Native OBS captures for Nord, Night Owl,
One Dark and four public calibration themes succeeded. No live install.


## Source-palette refinement and inherited states (2026-12-08)

User redirected work to polishing existing palettes, using local
shikijs/textmate-grammars-themes checkout e893ef8 as semantic color
reference, not adding new theme families or import tooling.
Nord, Monokai, Dracula, Night Owl, One Dark, Tokyo Night, Synthwave '84,
Vesper, Solarized Dark and Ayu now use their own source green/positive
colors instead of the generic inherited #37d247. Dracula Refined inherits
the correction. Nord's preview/input surfaces use #3b4252 and hover/border
surfaces #434c5e from Polar Night; main accent/background unchanged.
Native Nord before/after comparison inspected: cooler intermediate
surfaces and preserved geometry. Idle Dracula and Synthwave captures
were pixel-identical (success state not active in those fixtures).
Refinement tests pin source roles, all contrast checks remain independent.
Nested state generation now compares with actual immediate parent
rather than root defaults, so descendants can override a parent back to
base colors and inherit correct shared values without redundant tokens.
Three regression suites now compose actual theme ancestry before checking
resolved state, contrast and icon assets. Native captures of all three
nested variants pass; four public reference captures regenerated with
actual current source provenance. No active OBS configuration changed;
local upstream reference checkout untouched. Next visual work: inspect
existing accent ramps/interaction states and surface treatments rather
than build new export features. Success-state visual acceptance remains
limited to the existing Qt probes and color/asset checks.


## Selective multi-theme collections (2026-12-08)

Added Export → Build collection ZIP with native modal, family/search
filtering, persistent selection across filters, select matching/clear,
current custom snapshot inclusion, shared finish and chromatic option.
Refactored the existing package builder to collect common assets once,
resolve each selected palette's actual ancestry, and encode one ZIP.
Original variants remain alongside enhanced variants; complete common
asset library is retained for runtime patterns and plugin compatibility.
Single-theme export behavior preserved. Mixed custom/catalog browser
download passed. Native OBS loaded Monokai and Latte Teal from the same
three-palette perceptual+chromatic archive. Full-catalog probe: 196
selected, 588 variants, 8007 ZIP entries, 4,719,309 bytes, 894 distinct
requests (one each), all variant IDs unique and parents present.
Collection options currently apply to the whole selection, not per-theme;
custom UI includes current snapshot only. Next: shareable palettes,
broader QSS projection and broadcast state simulation. No live install.


## Palette editor and perceptual contrast (2026-12-08)

Added opt-in Customize palette in visible Appearance panel: six role
pickers, hex input, Apply color, Repair contrast, Undo, Reset. Related
background and accent ramps update; native state inks regenerated with
OKLCH hue-preserving, gamut-fitted lightness search and exact rounded
contrast checks. Existing legacy solver is default for untouched catalog
and import paths, avoiding regenerated catalog changes. Editor preserves
snapshot history; catalog reset restores real original selection. Edited
copies have distinct IDs and use actual inherited parent; exports consume
the applied edited snapshot. All 196 curated palettes pass repair core
and per-surface ink checks plus perceptual material generation; real
Chromium photo edit/export/undo and curated repair/reset pass at Pages
subpath and root; isolated native edited combined archives load on dark
and light parent. Core contrast number is not complete accessibility audit;
bounded solver can reject unsatisfiable combinations. No per-pixel audit.
Remaining upgrades: multi-theme packages, broader QSS projection,
broadcast simulations, shareable palettes and ecosystem integrations.


## Custom material packages and Pages verification (2026-12-08)

GitHub Pages workflow 48215170029 succeeded for 7204e0e. Public URL
https://myrqyry.github.io/colorway/ returned HTTP 200, as did the manifest,
base/material theme and icon probes. Custom imported/photo palettes with
resolved Colorway ancestry now support native ZIPs with both finishes and
optional chromatic icons. Keep raw OVT behavior; content-derived custom ID
avoids replacing original curated IDs. Unsupported parents or missing
theme assets fail rather than silently creating incomplete archives.
Focused package tests, subpath Chromium export smoke and isolated native
custom Monokai/Latte Teal perceptual+chromatic loads passed. Next:
perceptual contrast solver, palette editing, multi-theme packaging and
broader QSS projection. Native capture is not a per-pixel audit.


## Finish ZIP and GitHub Pages support (2026-12-08)

The real Appearance Download ZIP and Chromatic icons ZIP now honor the
selected native material finish for curated palettes. Browser/native
generators share variant construction; the archive includes the canonical
material base, original palette and required ancestors plus exact material
variants. Combined chromatic child extends the material variant and checks
additional sampled material surfaces before recoloring eligible glyphs.
Custom palettes still preview-only for material; raw OVT and non-OBS
exports remain unchanged. Native archive smoke passed isolated OBS
Monokai (25 recolored SVG paths) and Latte Teal (45); not pixel audit.
Added Vite BASE_URL-aware runtime asset paths, subpath smoke and Actions
workflow publishing only dist/ on main; Vercel root build unchanged.
User requested GitHub Pages support; verify remote deployment separately
before calling live. Local subpath build and browser exports pass.
Perceptual contrast solver, multi-theme packs, palette role editor and
broader QSS projection remain open.


## Live material preview (2026-12-08)

Added Finish preview in real Appearance panel: Standard, Neumorphic,
Neumorphic · Perceptual. Extracted dependency-free shared material-role
calculation from native generators into src/material-roles.js; byte
comparison against HEAD confirms every original/Perceptual Soft Touch
and Neumorphic native variant unchanged. Browser uses same stops with
scoped CSS for button, input, tab, and slider paint; live/record and
source row semantics stay intact. Selected finish survives palette
changes; missing inputs surface a reason; applied palette and exports
remain independent. Native screenshots remain original references.
Tests: all 196 palettes x both modes match native material roles,
prepared photo palette and incomplete-input handling; full suite
970 pass / 1 existing network skip; real Chromium finish switching,
dark/light palette swap, imported and photo palette material preview
and export isolation pass. Preview uses a bounded CSS approximation,
not full QSS translation or native material ZIP integration. Next:
material ZIP from the live selector (combine with chromatic), perceptual
contrast repair and broader native-to-browser projection. No install,
push or deploy.


## Chromatic native icon exports (2026-12-08)

Added opt-in Chromatic icons ZIP in the visible Appearance Export menu.
Generate ink-addressed SVGs on demand from existing trusted MingCute and
plugin geometry; separate child OVT, original theme and ancestors
unchanged. Recolor eligible source/mixer glyphs and accent-button state
icons using actual surface contrast (3:1); preserve shared/ambiguous
glyphs and existing normal ZIP behavior. 191/196 palettes yield changed
eligible icons; five Rosé Pine variants already match. No catalog asset
explosion, native theme install, or browser preview change.
RED missing child/ancestry; GREEN package contracts, all-catalog contrast
and geometry checks. Full suite 968 pass / 1 existing network skip,
production build and actual Chromium export smoke pass. Isolated OBS
Monokai and Latte Teal archive loads/captures pass with 45 unique
chromatic SVG references each; not a per-pixel visual audit.
Remaining: extend known icon surface coverage, perceptual contrast repair,
live material preview, custom palette support, combine materials/icons
and selective multi-theme packaging. No push/deploy.


## Perceptual material variants (2026-12-08)

Added opt-in `--perceptual` OKLab shading for both Soft Touch and
Neumorphic generators. Distinct variant IDs, labels and filenames coexist
with existing material styles and use the identical shared base. Keep
native sRGB ramp sampling for contrast validation; original fixed icon
polarity and curated palette values unchanged. No new live install.
RED two missing opt-in behaviors, GREEN both; catalog-wide text, focus and
rail separation contracts pass. Full suite 965 pass / 1 existing network
skip; Vite build pass. Isolated native dark/light perceptual and legacy
drop-in capture pass after correcting stale radial-gradient assertion
(current material base has used linear gradients). Native captures prove
loading and resolved QSS, not subjective visual review of all 196 styles.
Standalone palette-matched icons and perceptual contrast solver still
open. No push/deployment.


## Broadcast overlay palette export (2026-12-08)

Competitive teardown supplied against older Colorway scripts; interpreted as
improvement input for existing Colorway, not a replacement or rebrand.
Added standalone Browser Source CSS export with resolved semantic colors
for catalog and applied custom palettes in the real Appearance Export menu.
No forced body styles, assets, remote dependencies, or automatic integration
with third-party overlays. RED missing conversion export; GREEN 11/11
conversion tests, full suite 963 pass / 1 existing network skip, Vite build
and real Chromium visible pointer downloads for catalog and imported CSS
pass (along with existing exports). No changes to native themes or installs.

Candidate follow-up from the teardown: palette-matched standalone OBS
icons (Aftermarket live tint already exists), perceptual native material
and contrast fitting using existing color module, scoped QSS preview
projection for imported/material themes, selected multi-theme packaging,
editable photo roles and shared overlay consumers. Preserve curated OVT
provenance, standalone Colorway base, opt-in companion behavior, and
native verification. These are proposed work, not completed or approved
scope; no exact Qt/browser parity or APCA conformance claim.


## Neumorphic palette installation (2026-12-06)

The shared Soft Touch material base was already identical across the 176 existing installed variants; twenty newly added palettes had no Neumorphic counterpart. Generated and installed only missing files, then repeated the check: all 196 OVTs plus base match exactly, no overwrites. Added explicit `--add-missing` mode with whole-family conflict preflight and exclusive creation. RED CLI missing; GREEN 13/13 material tests including catalog-wide contrast, idempotence and conflict preservation. Isolated native OBS Venusaur resolved shared Soft Touch marker, 193 icon references, screenshot and clean exit. Full visual review of all palettes not performed. Ordinary active theme not changed.

## Interactive-first preview (2026-12-01)

User direction: improve the live OBS representation rather than make
screenshots the main site experience. Four representative native captures
(Latte Blue, Monokai, Espeon, Suicune) replace the full 176-image gallery.
All 176 actual themes retained. Gallery is collapsed below the workbench,
lazy-loaded and independent of selected/imported theme; prior generated
images remain recoverable in Git history. Screenshot directory 7.3 MiB
to 188 KiB (filesystem usage). Generator defaults to four references.
Fresh OBS32.2 captures with source identity and lossless WebP hashes.
RED browser regression reproduced lost font scale/density selection after
settings navigation; GREEN restores applied state and pressed semantics.
Chromium actual replica: 28 native dominant-color comparisons exact,
four dock proportions per theme, mixer bounds/state icons, independent
reference selection/hash, zero eager image requests, Appearance roundtrip
and export/import smoke pass. Full suite 900 pass, one network skip,
Vite build pass. Earlier screenshot provenance failure resolved by real
representative captures rather than digest rewrite. Remaining fidelity
work should improve live controls/materials, not grow screenshot count.
No deployment or push.


## Generated perceptual palettes (2026-12-01)

Extracted existing OKLab/OKLCH conversion into dependency-free
src/perceptual-color.js; constant-lightness/hue chroma reduction fits
SDR sRGB, explicit encoded/linear/OKLab interpolation and guarded
straight-alpha source-over. Photo diversity now uses cached OKLab
distance; bounded alpha-weighted histogram retained. Existing curated
OVTs and native state-token interpolation unchanged. 20/20 focused,
Vite and real Chromium local PNG import/apply/download parity pass.
Full suite 899 pass, 1 network skip, 1 screenshot digest failure
inherited from preceding e513c70 pattern assets (all capture-digest
inputs unchanged in this slice). See docs/PERCEPTUAL_COLOR.md.
Native C++/shader parity and cross-plugin use remain future scope.
No live OBS install or publication.


## Surface textures and compact spinbox chevrons (2026-11-29)

Ten independently authored MagicPattern-inspired transparent SVG tiles
expand the catalog to 24; offline companion and Lua selection/recolor/strength
stay synchronized. Compact spinbox arrows now share the dropdown chevron
paths, wider split housing, and fitted stable 3.2:1 glyph contrast.
Nine independent texture variables and explicit aftermarket-surface QSS
markers expose workspace, settings, filters, dock headers/bodies, buttons,
inputs, selected rows, status bar. Standalone defaults retain existing
workspace/settings/filters texture; other roles default none. Neumorphic
neutral controls and selected-row ramps retain their material colors.
Full 176/176 native screenshot refresh, 883 tests pass, one pre-existing
network skip, and real OBS Aftermarket integration passes seven checks at
compact density with 24 discovered patterns. See docs/SURFACE_TEXTURES.md.
No publication. Actual custom texture coverage is limited to marked rules.


## Pokémon palette collection (2026-11-29)

Ten original fan palettes: Umbreon Eclipse, Espeon Bloom, Vaporeon
Tide, Flareon Ember, Leafeon Grove, Glaceon Frost, Jolteon Voltage,
Sylveon Ribbon, Gengar Nocturne and Suicune Aurora. Six dark/four light.
Use individualized tinted surfaces, complementary accent colors, and
existing compact Colorway/Neumorphic geometry. Palette colors are
authored for OBS rather than extracted from artwork or official
Pokémon swatches. Character inspiration is credited separately; new
authored palette snapshots are generated, not frozen upstream records.
Catalog 176 variants; Pokémon web category, offline companion, public
mirror and downloadable assets updated.

Verification: original pack contract failed before creation; corrected
light warning/success/danger hues against hover surfaces (>=4.65).
New palette surface differences exposed a pressed mixer QSS specificity
bug (9 of 10 palette fixtures); explicit pressed checked/unchecked
mixer state selectors restore the neutral semantic glyph background.
All ten material Qt probes passed (mixer/zoom, compact buttons,
interactions, checked states and rails). Native OBS 176/176 regular
captures regenerated because new mixer SVGs affect the global capture
digest; inspected the ten Pokémon captures. Four native Neumorphic
captures passed at density -2 (Umbreon, Espeon, Suicune, Sylveon).
875 tests pass, 0 failures, 1 existing network skip. Vite build and
Chromium category, native screenshot and replica parity passed,
including Espeon and Suicune. Full OBS 33 runtime remains unverified.
Installed 10 regular + 10 Neumorphic OVTs, material base and 30 new
SVGs under user config only; verified bytes and referenced assets,
preserved active 90s Anime and other settings, rollback recorded.
No push or publication. No claim of official Pokémon colors.


## Narrower button bevel (2026-11-29)

User clarified that the desired button is a shallow camera-housing-like
protrusion, while retaining the current texture, colors and particularly
the pressed state. Refine only neutral raised/hover gradient geometry:
the central bed now occupies 70% instead of 52% of the gradient, with
the same fitted endpoints, rims, ink and hover tint. Keep press, checked,
input and track ramps untouched; no palette or dimensional changes.
The compact Qt raster regression rejects the previous base and passes
90s Anime, KickDark and Latte Blue with the revised base. Full suite
834 passed, zero failures, one existing network skip; native OBS
dark/light/drop-in checks passed. No production install or push.
Exact layout-management dialog still requires user visual acceptance.


## Compact button material and hover refinement (2026-11-29)

**Reference:** user screenshot of Aftermarket layout management in
active Neumorphic 90s Anime, density -2. User liked the button shape
but wanted improved appearance and hover. Preserve geometry and
apply the Meristem expressive-restraint guidance.

**Checkpoint:** replace uneven radial neutral button highlights with
short-axis raised lips and uniform center beds. Fit authored hover
tone with restrained accent, brighter top light, softer lower shadow
and tone-on-tone side rims; retain reversed press relief. Neutral
focus has a separate contrast-fitted outline. Disabled controls retain
a quiet face, rim and readable ink. Mixer semantic selectors explicitly
preserve neutral background on combined hover/focus. No base palette,
spacing, or plugin changes.

**Evidence:** RED compact 280x26 Qt fixture reproduced uneven idle
face on 90s Anime, KickDark and Latte Blue. GREEN verifies consistent
idle/hover beds, visible hover change, opposing relief on press,
focus edge contrast, disabled silhouette and unchanged dimensions for
push/tool buttons. All 166 generated variants pass new focus/disabled
role checks; 834 suite tests passed, zero failures, one existing
network skip. Native OBS dark/light/drop-in and 46 mixer/zoom glyph
checks passed. Logs /tmp/cw-compact-full.log,
/tmp/cw-compact-native.log and /tmp/cw-compact-mixer.log.

**Remaining:** native QSS changes are immediate, not animated; focus
applies to mouse focus as well as keyboard focus. Compact fixture
matches the relevant widget classes but the exact Aftermarket layout
management dialog has not been visually rechecked. Drop-in aliases
are not individually fitted. No production install or push.


## Material slider contact rings and checked states (2026-11-29)

**Checkpoint:** Neumorphic slider faces retain their track-fitted ink
with a signal-contrast radial contact ring painted inside the original
14px circle, including hover/press. Checked push-button hover keeps
recessed relief with the correct hover ink; checked tool buttons use
neutral recessed faces and fitted accent edges in idle, hover/focus
and press. Preserve special neutral mixer surfaces and semantic glyphs
with explicit checked-hover specificity.

**Evidence:** RED Qt raster checks reproduced near-1:1 filled-side thumb
contrast on NOPAL12 and Latte Blue. GREEN checks both axes, hover/press,
unchanged circular bounds, actual painted checked text and relief.
All 166 generated variants pass sampled ring-to-signal contrast and
checked-hover text/glyph/outline checks. Full suite 830 passed, zero
failures, one existing network skip. Isolated OBS dark/light/drop-in
and 46 mixer/zoom glyph checks on Macchiato Rosewater and Latte Blue
passed. Evidence /tmp/cw-thumb-full.log, /tmp/cw-thumb-native.log and
/tmp/cw-thumb-mixer.log. No regular palette/base edits; no need to
regenerate ordinary screenshot corpus.

**Remaining:** drop-in alias mode does not calculate palette-specific
contrast rings; standalone Soft Touch still separate; native slider
drag and arbitrary custom gradients not exhaustively tested. Small
toolbar icon controls and focus-specific feedback remain a useful next
pass. No production install or push.


## Expressive restraint and native selection correction (2026-11-29)

**Checkpoint:** Apply revised Meristem expressive-interface guidance
(8e415e7): keep content panels and idle tabs quiet, retain sculpted
interactive faces, selected tabs and inset rails. Native SourceTree
index widgets retain base foreground and fixed source icons over the
delegate-painted selection; use dedicated fitted accent-tinted hover,
selected and selected-hover surfaces, common label ink and distinct
outline. Generic scene selection stays unchanged. Both normal and
Neumorphic vertical sliders use the correct add-page filled (lower)
and sub-page unfilled (upper) mapping. Ordinary Colorway mixer gain
labels now use readable status text. Browser preview matches source
selection and gain roles.

**Evidence:** RED source-role and real Qt vertical rail regression
(1:1 filled/unfilled in three palettes); GREEN all 167 base/variant
source roles, three rendered rail checks, 1000 portable palette stress
cases, full 826 passing tests/one existing network skip, production
build, 166/166 native screenshots, deterministic sync, Chromium replica
parity. Isolated OBS selection probe measured 9.57:1 dark Rose Pine Love
and 5.01:1 light Dawn Pine (both selected, actual captured row backing),
and passed drop-in mode. Visual light capture inspected. Source probe
opt-in via COLORWAY_SELECTION_CAPTURE=1, evidence in
/tmp/cw-gaps-native-final.log and /tmp/cw-gaps-replica.log.

**Remaining:** This is a focused theme pass, not exhaustive cross-UI
visual acceptance. Check hidden/custom-colored source labels and active
hover/focus in actual OBS; selected row icons checked by catalog math,
not exhaustive native pixels. Inactive mixer gain backing, separate
standalone Soft Touch behavior, and filled-track thumb separation need
additional work. No production install/restart/push.


## Readable Neumorphic gain readouts (2026-11-29)

Numeric gain readouts use on_status_text rather than raw text_muted in
the material base. The shared role is contrast-fitted across base,
dock and window for all curated variants; no ordinary Colorway base
or palette changes. Three RED Qt fixtures (Macchiato Rosewater, Latte
Blue, NOPAL12) reproduced raw muted ink; all GREEN after correction.
Full suite 825 passed, zero failures, one existing network skip;
generated all 167 material files. Combined isolated native Aftermarket
rotary checks passed 14 each in dark/light, measured label contrast
9.92:1 and 6.57:1 against actual sampled channel backgrounds.
No install or push. Remaining: ordinary Colorway dB label mapping,
selected native Sources row contrast, recessed tracks and selected
state treatment.


## Fork-informed Neumorphic interaction relief (2026-11-29)

**References:** RikkaHub local (011bf4142), docs/ui/neumorphic-lighting-polish-2026-10-29.md and NeumorphicShadowModifier.kt; OpenCode meristem-desktop (eca71e1b61), packages/app/src/index.css soft-material elevation/active rules. Adapt mechanisms, not source: opposing edge relief, quiet centers, momentary compression, preserved icon polarity and geometry.

**Checkpoint:** Neutral hover has its own tinted sculpted face and retains directional top/bottom rims; momentary presses recess into neutral material rather than the checked accent. Input and combo hover/focus retain localized relief and corrected ink. Each gradient lip is fitted independently so a near-threshold palette can retain the opposite edge. Curated OVT seeds and standard base unchanged; separate material base regenerated.

**Evidence:** RED native Qt interaction tests reproduced unchanged hover faces; GREEN on Macchiato Rosewater, Latte Blue and NOPAL12; all 166 generated variants pass sampled interaction gradients at 4.5:1. Full suite 822 passed, 0 failed, 1 existing network skip. Isolated native OBS dark/light/drop-in smoke passed. Inspected dark/light captures; light selected Sources row still shows a dark label against teal, requiring investigation of the actual source-row child selector. Native Qt QSS relief is an approximation, not Compose/CSS blurred outer shadow.

**Remaining:** Improve true paired contact shadows with bounded native Aftermarket painters, tonal selection and pill segmentation, checked hover/focus, source row selection contrast and independently measured control icons. Drop-in aliases cannot fit per-palette gradients without generated variants. No installation or push in this slice; regenerate family when installing.


## Standalone feedback and status indicators (2026-11-29)

**Checkpoint:** Seven shared status foregrounds fit base/dock/window
surfaces at 4.5:1. Generic text classes consume these roles while more
specific InfoChip background/foreground pairs retain their own ink.
Inactive mixer names and hidden category labels adapt to their actual
surfaces. Browser status indicators now share these roles with the
native palette, and conflicting raw-color important rules are removed.
The browser status bar uses the native base surface without a pattern
so its contrast is predictable.

**Evidence:** All 167 base/variant palettes pass the new independent
surface checks. Actual Qt class and chip cascade probes pass on NOPAL12,
ScreenBurnMonitor and Latte Blue. Browser runtime checks verify computed
active/inactive status text and icon colors, including screenshot
navigation, and all 166 native captures were regenerated. Production
build and deterministic sync pass. Final suite: 818 passing, zero
failures, one existing network-dependent skip.

**Remaining:** Seventeen curated variants share live and danger status
ink (often the same authored red/pink accent), so distinct status icon
shapes remain important; the roles are independent but not forced to
different hues. Native OBS timer state transitions, arbitrary patterned
or plugin-specific backgrounds, pressed/disabled active states and
filled slider-track thumb contrast are not exhaustively tested.
No live stream, recording or personal OBS configuration changes.

## Active control semantic contrast (2026-11-29)

**Checkpoint:** Derive opaque active gradients from authored tints and
neutral recording surfaces, with readable semantic label/outline ink and
separate hover-border colors. Reduce tint toward the base only if needed
for text and existing fixed glyph contrast. Streaming, replay and virtual
camera share the live treatment; recording retains its own seed. Native
and browser controls use the same derived roles. Mixer unassigned and
preview category labels use surface-corrected warning/success ink.

**Evidence:** All 167 curated base/variant palettes pass 17 gradient
samples per role at 4.5:1 text and 3:1 actual stream/record SVG ink,
plus 3:1 hover borders and 4.5:1 mixer labels. No curated palette has
identical live/recording ink. Three real Qt tests cover active labels,
painted gradient pixels and hover surfaces on NOPAL12, ScreenBurnMonitor
and Latte Blue. 813 passing tests, zero failures, one existing network
skip; all 166 native OBS screenshots regenerated; production build,
Chromium replica parity and deterministic theme sync pass.

**Remaining:** Status-bar timers, generic text utility classes, pressed
and disabled active-control states, plugin-specific semantic controls
and filled-track slider thumb contrast are not comprehensively verified.
Actual stream/record operations were not started; native captures use
isolated OBS. Original palette seeds and personal configuration remain
unchanged.

## Surface-specific focus and selection (2026-11-29)

**Checkpoint:** Shared state generation now derives separate input hover,
input focus, view focus and selected-dropdown foreground roles. Inputs
and native properties dropdowns consume the corrected roles rather than
assuming the primary accent or inverse text is readable everywhere.
Browser input and selected list fallbacks use the same roles. Curated
palette seeds and geometry remain intact.

**Evidence:** All 167 base/variant palettes meet the checked thresholds
(3:1 focus and hover outlines, 4.5:1 selected-dropdown ink); prior failures
were 87 hover borders, 29 input focus borders, 14 focus/base pairs and
8 selection pairs. 809 passing tests, zero failures, one existing live
network skip. Actual Qt focus paint probes pass for NOPAL12, Dracula and
Rose Pine Dawn Pine. All 166 native OBS captures regenerated; production
build and Chromium replica-reference parity passed. Theme sync is a
fixed point.

**Remaining:** Native properties-popup interaction is checked at the
selector/token level, not exhaustively rendered. Other focus/hover
selectors (especially plugin widgets), semantic recording/streaming
states, translucent patterns and filled-track thumb contrast remain
open. Arbitrary imports with incompatible mixed-polarity surfaces may
require a more granular fallback. Personal OBS unchanged.

## Neumorphic rail contrast (2026-11-29)

**Checkpoint:** Fit scrollbar, slider signal and slider thumb color ramps
against the corresponding shaded channel using sampled sRGB interpolation.
Preserve the palette seeds and material geometry; reduce or correct relief
where it would obscure the control. Hover and pressed state colors are
adapted to the same rail. The separate material base includes the new
selectors; the drop-in base retains compatibility aliases.

**Evidence:** Across 166 generated material variants, 274 failing
foreground/background ramp pairs became zero (165 scrollbar, 73 signal,
36 thumb on unfilled track). Sampled intermediate colors meet 3:1.
Three real Qt render probes (NOPAL12, DevilsMachine, Latte Blue) check
painted scrollbar/slider pixels. All 804 tests passed, with one existing
network skip. Native isolated OBS dark/light/drop-in captures and both
Macchiato/Latte mixer-state and zoom checks passed.

**Remaining:** Thumb contrast against the filled signal, focus indicators,
selection and semantic status colors, other material modes (drop-in aliases
are not individually fitted), and plugin-specific states need further
verification. No changes to the curated flat themes or personal OBS.


## Portable palette adaptation (2026-11-29)

**Checkpoint:** Lospec generation uses a bounded tonal surface hierarchy,
contrast-corrected foregrounds, complementary accent ink and distinct
semantic hues even for monochrome palettes. Both generated palettes and
Colorway .ovt imports use the curated state-token engine. Prepared imports
compose with the verified parent for preview, while downloads contain only
variant overrides. Runtime mixer glyphs reuse packaged assets rather than
referencing nonexistent generated SVGs. The original imported file is never
modified; missing Colorway parents report an error without applying a fallback.

**Evidence:** 799 passing tests, zero failures, one existing network-dependent
skip; 12 targeted and 1000 deterministic generated palettes; mocked Lospec
fetch exercises the real preparation flow. Production build and Chromium
visible Settings import/export smoke passed (including a sparse unreadable
variant and missing parent). Two generated sparse light/dark palettes loaded
and rendered at 1280x960 in isolated real OBS sessions.

**Remaining:** Review focus/selection/status mappings and material gradients
against actual painted surfaces. Imported foreign theme systems and every
native interaction state remain outside this checkpoint's verified scope.
The existing hidden Lospec workbench was not exposed or redesigned.


## Surface-aware color correction (2026-11-29)

**Objective:** Preserve palette identity while making foreground, interaction,
and meter roles legible on their actual surfaces across the shipped catalog.

**Checkpoint:** State-token derivation now resolves aliases after inherited
variant overrides. Corrected scrollbar states, Qt button/link roles, container
and dock-heading ink, meter ticks, and separate nominal/warning/error meter
track/fill pairs. Browser and offline companion consume corrected roles; meter
zones use full-scale positions rather than stretching with the filled level.
The isolated OBS screenshot builder includes and hashes plugin icon assets.
All 166 native screenshot previews were regenerated. Authored palette seeds
and historical palette comments were preserved.

**Evidence:** 795 passing tests, zero failures, one existing network-dependent
skip; production build and Chromium replica-reference parity passed; repeated
theme sync leaves the generated theme diff unchanged. Contrast checks cover
all 167 shipped configurations (166 variants plus base), using 4.5:1 for
ordinary ink and 3:1 for meter/scrollbar contrast.

**Remaining:** Extend the same resolved-role derivation to arbitrary imports
and edits; audit focus, selection, and semantic status states against their
actual rendered surfaces, including translucent/patterned backgrounds and
plugin-specific controls. Native screenshots are one fixed fixture per theme,
not exhaustive state or accessibility verification.

## Screenshot-calibrated interactive replica (2026-11-19)

**Objective:** Improve the existing browser replica against actual OBS
captures rather than introduce another user-facing preview or replace authored
icons. The real screenshot browser and the permanent Appearance controller
remain intact.

**Changes:** Use the native base surface for Scenes/Sources lists, opaque
dock surfaces for headings/footers, selected-row outlines, observed
horizontal dock proportions, more compact dock headings, 32px toolbars,
and authored source-indicator/toolbar glyphs. Mixer controls use the
authored mute/monitor state-specific assets, including a working local
monitor toggle; constrain the fader/meter to their grid row so controls
do not overlap. All changes are browser-only.

**Evidence:** The new `pnpm check:replica-reference` gate captures the real
rendered browser replica and compares dominant colors in seven equivalent
regions with checked-in 1280x960 OBS 32.2.0 screenshots, plus four
horizontal dock proportions. The pre-change Latte Blue replica failed
five checks (two surfaces, three proportions). After changes, seven
sampled surfaces match exactly in both Latte Blue and Monokai; all four
width proportions match within tolerance. The mixer bounds gate also
reproduced a 12px overlap and now passes, along with state-icon checks.

**Boundary:** This is a focused calibration of dock surfaces and proportions,
not whole-image parity. The native fixture and browser's example scene,
permanent Settings controller, font, density, dynamic controls and viewport
dimensions intentionally differ. The native images remain untouched.
Use the reproducible region comparison for future calibration rather than
comparing non-equivalent scene content.

## Real OBS screenshot catalog (2026-11-18)

**Objective:** Browse all 166 Colorway themes without installing each one
into personal OBS. User rejected standalone Qt widget skins because they
did not reliably reproduce the authored theme icons.

**Outcome:** A real OBS 32.2.0 subprocess renders each variant in its own
Xvfb display and temporary configuration, with the exact inherited theme,
MingCute assets and patterns. A synthetic scene containing color sources and
a muted local silent audio source makes real source and mixer controls visible.
Lossless WebP round trips are checked against the captured pixels. All 166
captures completed at 1280×960, approximately 6.3 MB on disk, in 85 seconds
using five concurrent capture workers. The catalog digest and image hashes
are checked by Node tests. The browser uses the current theme's screenshot
as its primary preview; search, selection, previous/next and full-size view
are separate from the existing interactive workbench.

**Boundary:** Real captures at one OBS version, default pattern/density,
and one Linux display configuration. Arbitrary imported themes, changed
patterns, other OBS versions and live states do not have native screenshots.
No personal themes, profiles, scenes, audio devices or streaming settings
are changed by capture. Keep the existing interactive workbench clearly
identified as an approximation; do not confuse its CSS with OBS render pixels.

## Superseded: interactive native image-backed preview (2026-11-18)

**Intent:** Use lossless WebP from real Qt rendering to improve the live
Colorway website, not simply generate screenshots. Keep the existing
interactive showcase, special OBS states and static Vercel deployment.

**Implemented:** All 166 curated variants have checked-in native state
packs and WebP atlas sheets. Standard input, combo, push-button, checkbox,
radio and slider thumb appearance uses native image primitives; field,
combo and button frames use nine-slice WebP and transparent indicators
and handles use PNG. Text/value, keyboard, pointer and slider behavior
remain native HTML; the dynamic groove remains CSS. Catalog selection
loads and decodes only its own pack, rejects stale completions, and
returns to CSS on missing assets or imported palettes. A lazy disclosure
shows all 17 reference families (80 states), with original image scale.
Native source files remain untouched. Regenerate the packs using
`pnpm generate:qt-skins`; the digest contract catches drift.

**Verification boundary:** Chromium on Monokai and Catppuccin Latte Blue
checks visible screenshot regions, pointer checkbox toggling, dropdown and
slider keyboard changes, editable text, reference sheet loading and the
separate CSS fallback. This is not full OBS UI parity: native capture
uses Qt 6.11 Fusion and default font/padding; special OBS states, font,
density, dynamic slider grooves and remaining control families still
use CSS. Do not stretch or bake live text into image assets.

## Native SVG / lossless raster format study (2026-11-18)

**Intent:** Investigate native image assets for visual parity beyond
translated CSS; preserve the existing interactive preview.

**Implemented:** Direct Qt SVG paint and verified lossless WebP/PNG exports,
per-state preferred raster metadata and catalog batch format options.
A Chromium image-decoding comparison samples all 80 states of two themes.
160/160 native WebP round trips exact; 144/160 Chromium WebP exact;
16 transparent sliders differ slightly at blended edges. Chromium SVG
exact 0/160. Both opaque WebP sheets exact in Chromium. Individual
specimen bytes: PNG 229,775; WebP 143,992; SVG 1,531,992.
Qt 6.11 cannot decode some valid tiny WebP streams; Pillow verifies those.

**Boundary:** Native image exports and format checks only; the site has
not been converted to image-backed controls yet. PNG is preferred for
transparent specimens, WebP for opaque. Native reference still Qt Fusion,
not a full OBS widget tree or other platform/browser proof.

## Programmatic Qt atlas and browser projection (2026-11-18)

**Outcome:** Extended the combo proof into a 17-family registry and catalog
batch generator. Parent IDs are followed recursively, including nested
variants. A whitelist compiler projects supported QSS declaration values
onto the existing live browser showcase; generated CSS is checked for drift
and refreshed by `pnpm sync:themes`. Corrects checkbox/radio fill and glyph,
input, standard button, slider thumb, tab/list and progress styling without
replacing the site or changing native theme files. External partial palettes
retain their earlier styling path via the shared theme application function.

**Evidence:** 167 sheets / 13,360 specimens generated locally at
`/tmp/colorway-native-atlas-20261118`. Qt 6.11 render and browser state checks
for Monokai and Latte Blue plus nine visible projection roles per variant;
visible import/export smoke passes after catalog-scope correction.
Full Node suite and production build verified. No OBS config changes.

**Boundary:** Atlas is a local reference tool, not shipped static assets;
native custom OBS classes, .ui forms, full geometry/JIT translation and
pixel-level parity remain unimplemented. Pointer-hover specimens use widget
center rather than guaranteeing individual subcontrol targeting.

## Standalone Qt preview reference — combo slice (2026-11-18)

**Intent:** Use real Qt rendering from Colorway theme files to improve the
existing interactive website without launching OBS or replacing the web UI.
Preserve the fun element showcase and static hosting.

**Implemented:** Extracted the existing offscreen QSS test adapter into
`scripts/qt_theme.py`; added `scripts/qt-preview-reference.py` (JSON metrics
and optional real PNGs) and `pnpm check:preview-qt`. The first comparison
exposed a light-theme border mismatch; the browser combo now uses the
actual native QSS frame and input ink/state roles. Retained compact sizing.
No native theme, OBS configuration or deployment changes.

**Verification boundary:** Qt 6.11 Fusion vs Chromium, Monokai and Catppuccin
Latte Blue, normal/focused/hovered background and frame colors and 27px
visible Pattern selector. Browser samples computed colors; Qt samples
pixels. Full screenshot comparison, OBS .ui forms, custom widgets,
generated catalog thumbnails and JIT QSS compilation remain exploratory,
not implemented. Existing native OBS integration gate is separate.

## OBS 33.0.1 compatibility refresh — source-verified, OBS 32.2 runtime-verified (2026-11-12)

**Outcome:** Updated Colorway's standalone `.obt` styling to cover the new OBS 33
`InfoChip`, six background status classes with matching text classes, and
`idian--RowList` title/description hooks. Old `ListHeader`/`RowInfo`
selectors remain for backward compatibility. Each of the 166 curated variants
has generated, semantically tinted `--chip_bg_*` containers and legible
`--chip_fg_*` text. Palette source values and existing custom geometry are
unchanged; no Yami inheritance or QSS transplant.

**Upstream authority:** Compared the release-tagged OBS 32.2.0 and 33.0.1
`frontend/data/themes/Yami.obt` source files, verified that OBS 33.0.1 and
current upstream Yami contents match, reviewed the full stylesheet delta,
and repinned `scripts/obs-upstream-baseline.json` to Yami commit
`08069bd01a05c51e2fe80987ae6dd1562f27d8cd`. Theme parser watch unchanged.
New status/row coverage is independent Colorway styling, not copying Yami.
Optional Yami exports already omit removed `--warning` / `--danger` globals
and generate Yami-native color ramps instead.

**Verification:** Three new targeted tests failed before the fix and passed
after. Full `pnpm test`: 740 total, 739 passed, 0 failures, 1 preexisting
network-gated skip. `pnpm check:exports` passed production Vite build and real
browser export smoke; `pnpm check:obs-upstream` passed. All 11 selections in
`pnpm check:obs-native` passed against locally installed OBS **32.2.0**:
actual composed QSS, native Properties/Filters icons, source-row controls,
mixer states, and zoom controls. Independent variant diff audit: 1,841
`.ovt` additions, all new generated chip tokens; no existing palette edits.

**Remaining verification boundary:** OBS **33.0.1 itself is not installed** on
the machine; a native OBS 33 render of the new InfoChip widgets is still
unverified. Do not present OBS 32 native smoke or source comparison as proof
of OBS 33 runtime rendering. The work updates repository theme sources and
mirrors only: installed user themes, OBS preferences/current selection and
remote repositories remain untouched.

## Yami compatibility export correction — verified (2026-11-01)

**Intent:** The optional Yami export means stock OBS Yami with the selected
Colorway palette, not a second copy of Colorway's custom widget styling.

**Correction:** `toYamiOVT()` now emits only Yami-native color variables.
It maps Colorway surface/text/accent roles onto Yami's directly referenced
palette ramps and derives Yami warning/danger/success ramps, while omitting
Colorway-only state tokens and all layout/geometry overrides. Native Colorway
still remains its own standalone base; this does not change that architecture.

**Verification:** The focused workbench regression failed before the fix and
passes after it. Full `pnpm test`: 736 tests, 735 pass, 0 fail, 1 intended
network skip. `pnpm check:exports` passes its production build and browser
export smoke. Against current upstream `Yami.obt`, all 166 catalog Yami
exports use only variables Yami actually declares.

## Second curated Lospec batch (2026-10-30)

**Intent:** Three additional materially distinct, source-backed Colorway
variants: Fogfire (charcoal, dusty smoke, vivid orange), Vanitas
(earthy wood, oxidized teal and antique gold), and Pumpkin Brew
(violet, copper, lavender). Mat liked the first batch but noticed
some near-black surfaces; the new variants explicitly distribute
source swatches across docks, panels, inputs, hover and preview
rather than leaving those controls with default black surfaces.
The earlier themes were not altered on the basis of that ambiguous
observation.

**Source evidence:** Fetched Lospec .json for all three, verified
names, creators and complete 12/16/8 swatch arrays and recorded
response SHA256 in data/official-palette-checkpoints.json. Stored
creator/URL/relation in data/theme-provenance.json. Only status
colors that lacked an appropriate hue in the tiny original palettes
were derived; source colors remain independently identifiable.

**Legibility correction:** The initial Vanitas primary #a25d1b
did not contrast at 4.5:1 with either dark or light selected-control
ink. Real native OBS/Qt probe caught invisible pressed/checked
icon pixels. The variant now uses original antique-gold #a39c75
as primary (dark ink is readable) and retains orange #a25d1b
as a secondary dark-accent role. A test asserts text_inverse/primary
contrast >= 4.5 on all three new themes. Browser style-picker
smoke waits for reduced-motion transitions to settle before the next
immediate pointer click; this prevents artificial rapid-click timing
that caused an intermittent false failure.

**Integration:** Six newly added records since the 160-theme baseline;
this batch adds Colorway-Fogfire.ovt, Colorway-Vanitas.ovt,
Colorway-PumpkinBrew.ovt, for 166 total curated themes. The existing
deterministic sync builds public files, icon asset variants, offline
companion, and the complete attribution ledger. Three native Qt
cases were added to the isolated OBS probe.

**Evidence:** New tests failed before implementation, and passed
after. Full pnpm test: 733 passing, 0 failures, 1 existing network
skip; browser preview, exports, offline dock, and real pointer-driven
style selection passed for all six new Lospec ports. The isolated native OBS/Qt gate passed all eleven selections,
including Fogfire, corrected Vanitas and Pumpkin Brew. It verified
the real Qt stylesheet, native source Properties/Filters icons,
all five relevant button states, source-row glyphs, mixer indicators
and zoom controls. After that passed, installed only the three new
.ovt variants plus nine previously absent mixer SVGs into
~/.config/obs-studio/themes. All twelve destination hashes matched
their repo originals. Existing common assets and Colorway.obt
were verified and not modified. OBS remained running and
user.ini still selects com.myrqyry.Colorway.90sAnime.

**Boundary:** Do not touch OBS user.ini, change current theme,
overwrite existing installed themes/icons, or push remotely merely
to make these variants available.

## Curated Lospec theme trio (2026-10-30)

**Goal:** Add source-backed Colorway variants of Screen Burn Monitor (dark,
green monitor), Silkpukian 24 (light, bamboo/paper/cherry blossom), and
Ominous Olives (dark, charcoal and olive gold), without changing any live
OBS theme or system settings.

**Sources:** Fetched each source's public `.json` from Lospec and verified
name, creator, 16/24/16 exact colors, and SHA-256 of the raw response.
Pinned all three in `data/official-palette-checkpoints.json` and their
creator/URL/relation in `data/theme-provenance.json`. Core surfaces, text,
accent and controls use source palette swatches. Danger/error colors were
lightened in the two dark variants where necessary for legibility.

**Native themes:** Created `Colorway-ScreenBurnMonitor.ovt`,
`Colorway-Silkpukian24.ovt`, and `Colorway-OminousOlives.ovt` with full
OBS semantic palette overrides. Registered in catalog and categories; ran
`pnpm sync:themes` to generate mirrored variants, mixer icons, source
manifest and offline companion. Updated theme credits for 163 shipped
variants. Silkpukian has a deliberately frozen source-values annotation;
its original bamboo hover surface `#c2e8b2` provides >=4.5:1 contrast for
warning and success status text in the light appearance.

**Verification:** A focused test first failed because these themes did not
exist, then passed after implementation. Full `pnpm test`: 723 total, 722
passed, 0 failed, 1 pre-existing network skip. Browser parity, exports,
slideshow, and offline companion tests passed. All three themes were
selected by real mouse clicks on the visible Settings style picker in
Chromium; painted surfaces/accents and author links matched expectations.
Screenshots were inspected. Isolated native `pnpm check:obs-native` passed
for all eight cases including these three; OBS 32.2 loaded the variants,
resolved QSS and icons, and rendered source visibility/lock, properties,
filters, mixer and zoom states without touching live user configuration.

**Boundary:** These are OBS `.ovt` variants, not GTK or cursor binaries.
No automatic installation, selection change, push or release.

## Stop automatic shuffle on real user activity (2026-10-29)

**Behavior:** The 12-second random palette rotation now freezes on the first
trusted mouse/pointer movement, pointer/touch action, wheel, keyboard action,
or input/change. Merely programmatic changes from the animation itself do not
stop rotation. Pausing is sticky until the user intentionally presses Play
(the visible top-right button); Play re-arms activity detection, so the next
interaction stops the timer again. The progress countdown stays frozen while
paused. Manual theme selection and manual Next remain usable while paused.

**Implementation:** Shared activity listener in `src/shuffle-activity.js`
with trusted event filtering, one-shot pause, ignored Play/Pause controls
(prevents clicks from toggling twice), clean disposal, and explicit re-arming.
`src/main.js` owns timer state; the visible page header mirrors it through
existing `colorway:shuffle-state` events.

**Verification:** `node --test test/shuffle-activity.test.js` verifies
single pause, all relevant input types, synthetic event immunity, ignored
Play/Pause controls, and resume/re-pause. `pnpm check:shuffle` is a real
Chromium integration test with reduced motion: mouse movement freezes the
countdown, top-right Play resumes it, genuine keyboard text input pauses it
again, and an actual Settings style picker can manually select another theme
without restarting the automatic slideshow.

**Export kit clarity:** Updated the native ZIP README to state directly that
it is not an installable theme. If the Linux machine already has
`~/loam/orchis-colorways`, the converter is present; the user does not
need to install it again.

## Visible export surface follow-up — verified (2026-10-29)

**User-facing correction:** The previous implementation added exports to a
workbench that `page-shell-sync.css` deliberately hides with
`display:none!important`. The generated files were correct, but the actual
Colorway product UI had no accessible Export tab. The earlier browser smoke
tested hidden DOM controls and therefore falsely established completion.

**Fix:** A visibly labeled **Export ▾** button immediately beside **Download ZIP**
in the OBS-style Settings dialog now includes OpenCode Terminal/Desktop JSON and Orchis/Bibata
build kits, alongside OBS ZIP, `.ovt`, and Yami exports. The dialog's
`overflow:hidden` also clipped the footer menu; overflow was adjusted and
the menu given bounded vertical scrolling and semantic grouping. Dark-only
Orchis is disabled for light palettes. Applied imported palettes resolve
Colorway parent colors before conversion.

**Evidence:** Chromium waits for the opening animation and uses reduced motion
to avoid hit-testing transitional compositing frames. It verifies pointer
reachability with `elementFromPoint`, dispatches real mouse press/release to
the **visible footer menu**, validates all four downloaded files, imports a
custom `.ovt` through the **visible Settings file input**, and checks the
light-mode Orchis boundary. Hidden DOM tests alone are not a valid user-path
verification and must never again justify a completion claim.

## Multi-target palette exports (2026-10-29)

**Intent:** The existing Colorway Export tab must export the palette currently
being viewed or applied, including imported `.ovt` and generated Lospec inputs,
to native OBS, OpenCode, Orchis Compact, and Bibata cursor outputs. No fake
browser-side compilation of native theme binaries.

**Implementation:** The new `src/theme-conversions.js` owns semantic palette
resolution and typed conversions. OpenCode TUI JSON covers all required color
roles from the checked-out `packages/tui/src/theme/index.ts`; the desktop
JSON matches the checked-out `desktop-theme.schema.json` seed shape and keeps
the selected appearance exact while deriving a contrasting companion mode.
For GTK/Cursor targets, the browser downloads a frozen `palette.json`,
original `.ovt`, a local `build.sh`, and honest dependency instructions in
a ZIP. The existing `~/loam/orchis-colorways` converters now accept
`--palette-json` without resolving a Colorway checkout. The export tab is
responsive and grouped without horizontal scrolling.

**Failure found and fixed:** After Apply, imported Colorway palettes declare
only variant overrides, with needed colors inherited from `Colorway.obt`.
Exporting `importedTheme.tokens` directly missed e.g. `--success`, or
continued exporting the earlier catalog selection. The UI now tracks a custom
applied source, resolves its declared Colorway parent before export, and
fails explicitly for unavailable parents instead of guessing.

**Boundaries:** Orchis supports dark variants only and the UI disables it for
light variants. Browser ZIPs are reproducible build *inputs*, not native
binaries; installed cursor/desktop selection is untouched. OpenCode TUI and
Desktop exports are schema-shaped sources, not automatically registered in
running OpenCode. No stock or Meristem profile is changed.

**Verification:** `pnpm test`: 707 total, 706 pass, 0 fail, 1 intended skip.
`pnpm check:preview`: Chromium parity passed. `pnpm check:exports`:
Chromium downloaded and inspected both OpenCode JSONs, both native ZIPs,
ran dry-run local converters on frozen palettes, verified custom applied
imports and light Orchis disabled. All 160 current catalog palettes passed
conversion tests. Source repositories were left intact; no push/deploy.

## Remove unused OBS state-test popup and launcher (2026-10-26)

The user explicitly rejected the fake alert/crash-recovery stress-test popup
and asked to remove the button that opens it. Removed the entire popup
(including the nested recently added control playground) and both launchers
(the hidden heading button and the dynamically injected Appearance button),
plus event, focus-management and modal inert wiring, obsolete CSS, and tests
that treated this feature as required. The existing main Colorway sample
widgets, OBS mock controls, status indicators, Appearance controller, and
shared 27px dropdown minimum are preserved. The old feature and prior
implementation remain in repository history only. The Chromium preview parity
check asserts there is no modal or launcher after mounting. Do not revive the
removed popup without a specific request.



## Browser element playground — focused showcase (2026-10-26)

**Intent:** User clarified the Colorway web preview is meant to be a **fun
interface that showcases elements**, not a literal clone of OBS Settings.
Keep the existing OBS-themed scene and theme switching. Avoid building an
entire fake Output Settings page.

**Implementation:** The existing accessible `data-state-lab` overlay,
reachable from the permanent Appearance controller, now contains a compact
interactive Colorway playground. It showcases independent checkboxes, circular
audio-track radio selectors, a transition select, a bitrate spinbox with
the generated MingCute compact arrow SVGs, icon tool buttons including
hover/checked/disabled, an audio monitoring toggle, and bounded zoom controls.
The labels explicitly mark these as preview-only. All changes stay inside
the browser simulator, never in OBS config. Existing alerts and crash recovery
specimens remain below the new playground. The launcher is labeled
"Explore elements" instead of the utilitarian "Test UI states".
Standard simulated dropdowns now have a 27px minimum height and gallery
tool buttons use theme hover/border/foreground tokens.

**Asset mapping correction:** `browserThemeAssetValue` only recognized
`normal|selected|status` MingCute icon subdirectories, while the new
spinbox arrows and recently generated mixer/zoom assets live in
`spin|mixer|zoom`. Browsers cannot fetch literal `theme:` URLs. The
existing safe path translation was extended only to those packaged asset
directories, preserving source `.obt/.ovt` and rejecting traversal.

**Verification:** Added red-first `test/obs-preview-showcase.test.js`
and expanded `test/obs-preview-parity.test.js`. `pnpm test`:
706 total, **705 passed, 0 failed, 1 intentional network skip**.
`pnpm check:preview`: production Vite build and Chromium parity passed,
including real interactions, zoom/monitor/track/bitrate state and HTTP-loaded
spinner SVG. A Chromium settled-state screenshot verified layout with no
ghosted intro animation. The site is a showcase, not a functional OBS
configuration frontend; interactions only affect demo DOM state.

**Checkpoint:** local git commit is appropriate after final verification.
No push or deployment requested in this turn. Preserve existing project
state and do not treat a tested simulator as proof of all native OBS surfaces.

## Hover affordance fixes — generated tool icons and AdaptaEvergreen (2026-10-26)

**Request and causal context:** User approved fixes for the two verified issues
in the read-only audit below. Do not generalize into changing unrelated
control semantics, palettes, or state styling.

**Changes made:**
- `scripts/theme-state-tokens.mjs:renderButtonIconRules`: 32 generated
  icon/tool-button selector groups no longer alias idle and hover styles.
  `QToolButton.icon-*` and `QToolButton[themeID=...]` use the variant's
  `--button_bg_hover` and `--input_border_hover` when hovered; the checked
  hover uses `--primary_lighter` for its border. Pressed and disabled
  behavior remains separately defined. The generator was changed rather
  than hand-editing its repeated generated base rules.
- `themes/Colorway-AdaptaEvergreen.ovt`: `--input_bg_hover` now uses the
  palette's *pre-existing* focus surface `#38444a` rather than repeating
  the normal background `#29353b`. The border and text tokens are otherwise
  untouched; combo boxes and line edits now visibly change on hover.
- `pnpm sync:themes` regenerated authored/public theme mirrors.

**Testing:** A new Qt paint-level `hover-feedback` probe verifies classed
and themeID tool buttons in both unchecked and checked states, plus ordinary
combo and line-edit input hovers. The fixture must be its own raised Qt window
rather than obscured by earlier top-level test windows; its hover asserts
`underMouse()` and a minimum pixel difference. Both original defects were
reintroduced as isolated mutations and detected. Focused regression green
on RosePineMoon Gold and AdaptaEvergreen. Full `pnpm test`: 703 total,
702 passed, zero failed, one intentional skip. Production `pnpm build` passed.
`pnpm check:obs-native` passed all five isolated native OBS theme profiles,
which also validates generated theme references. The user's running OBS was
not reloaded; the refreshed live result has not been visually confirmed.

**Installation:** On yuzu-mint, byte-verified
`~/.config/obs-studio/themes/Colorway.obt` and
`~/.config/obs-studio/themes/Colorway-AdaptaEvergreen.ovt` against their
authored/public counterparts. Old installed versions were backed up to
`~/.config/obs-studio/theme-backups/` with suffix
`.before-hover-feedback-20261026-145531`. SHA256 base:
`40f66512498aba22145265c27c2487785d9d405197d260d35d9cc48384adcea3`,
Evergreen:
`c310d03cfccd9b9cb71c2c955350599ec964420acf5771ac2673977af4f887e9`.
`user.ini` hash unchanged; running OBS deliberately left alone.

**Preservation:** Many source, generated, test, and doc files had pre-existing
uncommitted changes before this pass; no unrelated work was reset, staged, or
pushed. No commit was created because these particular files already contain
other uncommitted work not part of the hover fix.

## Read-only hover affordance audit (2026-10-26)

**Request:** Find hover states with no visual feedback in Colorway. This was an
inspection, not an authorization to apply a new visual design. Do not
automatically change the user theme or restart OBS on the basis of this audit.

**Confirmed shared defect:** The generator in
`scripts/theme-state-tokens.mjs:renderButtonIconRules` emits 32
`QToolButton.icon-*` / `QToolButton[themeID=...]` class-selector groups where
normal, hovered, checked, and pressed all share the same background/foreground
declarations. The checked/pressed border remains primary but **hovering does
not change it**. A Qt offscreen probe of the composed RosePineMoon Gold style
found **0 changed pixels** for `QToolButton.icon-plus` in both unchecked and
checked hover. In the same test, the generic QToolButton changed 5,457 pixels
unchecked and 435 checked; the classed QPushButton changed 816 unchecked and
5,564 checked. Fix belongs in the generator, followed by `pnpm sync:themes`,
rather than manually editing its generated 32 blocks.

**Confirmed palette defect:** Across all 161 base/variant token sets,
`Colorway-AdaptaEvergreen.ovt` alone resolves the normal and hover values
equal for all three common input feedback channels:
`--input_bg == --input_bg_hover`,
`--border_base == --input_border_hover`, and
`--on_input == --on_input_hover`. An offscreen Qt probe confirmed **zero
changed pixels** for a normal QComboBox and QLineEdit under hover in this
variant. A correction should choose a palette-coherent distinct hover color,
not a global hard-coded color.

**Do not mistake for no-op:** The generic button border and button background
changed in Qt; standard tool buttons did change. Ordinary QCheckBox
`::indicator:hover` visibly changed when hovering the indicator itself,
but not when hovering the label outside it. Some `:hover` rules intentionally
keep an icon constant while other paint properties respond; this alone is not
a visual failure. Input background matches hover in 15 palettes but other
paint channels often still change; only AdaptaEvergreen had the whole
three-channel match in the source audit. Sliders in NightOwl and OsakaJade
share normal/hover accent tokens but showed some changed pixels in a quick
probe, so their visual status remains unproven.

**Status:** No theme, generator, or installed OBS files edited by this audit;
no build or deployment claimed. Validated findings are ready for narrow
TDD-backed fixes if requested.

## Follow-up — shared QComboBox sizing instead of one-off transition rule (2026-10-26)

**User correction:** The Scene Transitions minimum should follow the same
normal dropdown behavior as other combos, not have a special `#transitions`
fix. The earlier approach was too narrowly scoped.

**Evidence:** Isolated native OBS 32.2 inspection showed the standard
`QComboBox#transitions` (main dock) and wizard `QComboBox` rows behave as
ordinary selectors, while `OBSPreviewScalingComboBox#previewScalingMode`
is genuinely custom-sized at 16px. With a naive global 21px QSS minimum,
that compact preview scaler enlarged to 23px. This exception is observed, not
an inferred collection of hypothetical controls.

**Change:** Remove special `QComboBox#transitions` rule and use shared
`QComboBox { min-height: var(--shared_combo_min_height); }`, with a font-scaled
theme variable `calc(1.9px * var(--font_base_value))`.
Keep only the known preview scaling exception at a rendered 16px.
Qt regression asserts ordinary dock and Scene Transitions combo minimums,
and checks that preview scaling remains 16px; started RED, now GREEN.

**Verified:** Final native OBS with current RosePineMoon Gold:
Scene Transitions actual/min/sizeHint 27px; AutoConfig FPS and canvas
combos 27px; preview scaling remains 16px. Focused Qt tests passed on Gold
and Latte Blue. Full `pnpm test`: 700 tests, 699 passed, 0 failed,
1 intentional skip. `pnpm build` passed, `pnpm check:obs-native` passed
five isolated themes. `pnpm sync:themes` refreshed the base mirror.
Installed corrected base on yuzu-mint with prior theme backup
`~/.config/obs-studio/theme-backups/Colorway.obt.before-shared-combo-min-20261026-142856`.
Source/public/installed SHA256:
`34e22fa2a1b200899a3a1098b8596c773f3e3ed4daff5ee43b61a33d84e28d6f`.
User `user.ini` unchanged. Live OBS was not restarted or reloaded.
User's live screenshot after reload is not yet verified.

**Preservation:** The pre-existing large dirty worktree is intact; no unrelated
changes staged, committed, pushed, or reset.

## Scene Transitions dock selector minimum-height fix (2026-10-26)

**User-visible issue:** Scene Transitions dropdown collapsed to a thin strip in a
compact dock despite appearing normal when the dock had room.

**Root cause verified in isolated actual OBS 32.2 on yuzu-mint:** The visible
`QComboBox#transitions` is a child of `QFrame#transitionsFrame` under
`OBSDock#transitionsDock`. It had `sizeHint().height() == 26` but
`minimumHeight() == 8`, allowing dock layout to squeeze it. The generic
QComboBox size hint was not a meaningful minimum. The other preview scaling
combo is `OBSPreviewScalingComboBox#previewScalingMode` with its own
16px sizing and is intentionally outside this fix.

**Scoped correction:** Add only
`QComboBox#transitions { min-height: var(--settings_combo_min_height); }`
below the existing `#transitionsFrame` rule in the authored
`themes/Colorway.obt`. Avoid global QComboBox rules or changing dock dimensions.

**Verification:** New red-first PyQt6 tests in
`test/helpers/qss-probe.py` + `test/theme-qt-render.test.js` failed with
minimumHeight=8 versus required 24 on Gold and light Latte, and passed after.
They also assert an unrelated combo remains unchanged.
`pnpm sync:themes` generated the matching public mirror.
`pnpm test`: 700 tests; 699 passed; 0 failed; 1 intentional skip.
`pnpm build` passed. `pnpm check:obs-native` passed five isolated themes.
Another isolated *real OBS* subprocess using the new base + RosePineMoon Gold
confirmed `transitions` geometry 175x26, minHeight=26, sizeHint=26, while
`previewScalingMode` remains minHeight=16. This establishes the corrected
minimum in native OBS, not necessarily the user's running dock after reload.

**Installed:** Backed up previous installed base to
`~/.config/obs-studio/theme-backups/Colorway.obt.before-transition-combo-height-20261026-134904`.
Installed and byte-verified base against authored source and public mirror;
SHA256 `ccd3822fe0c1d3400e701144149213d20dffda8387b3e1a7c503bb53d9ee44b2`.
`user.ini` unchanged, live OBS deliberately not restarted or theme-reloaded.
Large pre-existing shared dirty worktree retained, no broad commit or push.

## Verified root cause — square Audio Track selectors in OBS Output (2026-10-25)

**User's actual report:** Under OBS Output > Simple > Recording, Audio Track 1–6
showed **square-cornered indicators**, unlike other rounded checkboxes.
There was no report of disabled/uneditable controls. Earlier attempts misread
this as a disabled-state issue and tested the wrong widget types.

**Real native OBS evidence:** A disposable OBS 32.2.0 instance with Colorway
RosePineMoon Gold and an injected diagnostic hook opened Settings > Output.
The visible `simpleRecTrackWidget` stack page is `simpleFlvTracks`; its
`simpleFlvTrack1` through `simpleFlvTrack6` are **QRadioButton** controls.
Another hidden stack page `simpleRecTracks` holds different
`simpleOutRecTrack1` through `simpleOutRecTrack6` **QCheckBox** controls.
The previous probes accidentally targeted this hidden page. The native
screenshot demonstrated all six visible audio radio indicators drawing as
square despite the ordinary checkbox style being rounded.

**Actual rendering defect:** `QRadioButton::indicator` inherited
`border-radius: var(--shape_full)`, which resolves to 999px; Qt 6 draws
this as a square on a roughly 20px radio subcontrol. In a native OBS
stylesheet A/B test, overriding that rule with 10px rounded every audio
radio (both selected and unselected); fixing only `:unchecked` left the
selected track square. This was directly verified visually in the six-image
comparison.

**Smallest fix:** In authored `themes/Colorway.obt`, add
`--radio_indicator_radius: calc(var(--icon_base) / 2)` and apply it to
`QRadioButton::indicator` instead of `--shape_full`.
Do **not** change `QCheckBox` shape or audio enabled states.
Red-first `output-track-radio-shape` Qt probe tests assert circular
actual rendered pixels for six OBS-named radios in Gold and Latte Blue;
these failed before the fix and passed after. `pnpm sync:themes` updated
mirror. `pnpm test`: 698 tests, 697 passed, 0 failed, 1 skipped.
`pnpm build` passed; `pnpm check:obs-native` passed five isolated themes.
A **second real OBS 32.2 Gold render with the authored fix** was captured and
visually confirmed to show all six round radio indicators.
User's running OBS was **not** reloaded or restarted.

**Deployment:** Installed source-identical base theme in
`~/.config/obs-studio/themes/Colorway.obt` on yuzu-mint; backed up its
previous version to
`~/.config/obs-studio/theme-backups/Colorway.obt.before-audio-radio-circles-20261025-232549`.
SHA256 source+installed =
`97443d91cf7702dea758b05b65a421bb9ac8fd11f03a992bbf448b24b7d0e97a`.
`user.ini` was unchanged. The next live screenshot **after a theme reload**
remains to be checked. Repository contains a large pre-existing shared dirty
worktree; no broad commit/push made. Do not confuse this verified fix with the
earlier incorrect assumption about disabled checkboxes.

## Correction to earlier icon claims — exact MingCute small-fill arrows (2026-10-25)

The user's critique was correct: the previous spinbox arrows were *not*
MingCute small-fill icons or the same graphics as the dropdowns. They were
bespoke viewport-cropped derivatives of MingCute's generic up/down icons.
The description that they already used the appropriate icon was inaccurate,
and geometric tests alone missed the visual mismatch.

The user linked `https://icon-sets.iconify.design/mingcute/up-small-fill/`.
The exact Iconify MingCute `up-small-fill` and `down-small-fill` SVGs were
fetched to `icons/vendor/mingcute/`. The generator now preserves their path
data (only recoloring and cropping the viewport for a 9px Qt slot), rather than
altering strokes or drawing a new substitute. Both normal and selected
polarity assets are generated under `icons/colorway/mingcute/spin/`.
The test was red against the previous arrows, then passed; the Qt compact
control tests passed. All 696 repo tests: 695 passed, 0 failed,
1 intentional skip. Production build and native OBS checks across five themes
passed. Installed updated base and four small-fill SVG assets on yuzu-mint;
installed and source base SHA256:
`f5f070d00ce449764317ecb671531ee6dc45a7a9ea0257cbd1b29c87ad5a5547`.
Prior installed base was backed up in the user theme-backups folder;
`user.ini` remained byte-identical. No active OBS restart/theme reload
or modification to Output settings. The current live screenshot after reload
has **not** been verified. Existing dirty user worktree remains preserved;
no broad commit/push.

The isolated OBS Settings inspection confirmed actual
`simpleOutRecTrack1` through `simpleOutRecTrack6` QCheckBox widgets
and a `simpleOutputVBitrate` QSpinBox; the six track checkboxes happened to be
enabled in the disposable test profile. That **does not establish** why
the user's specific track controls appear disabled under Same as stream.

## Follow-up — visually rounded controls and symmetric spin chevrons (2026-10-25)

**User feedback:** Source/test geometry was correct, but actual Output Settings
still showed near-square Audio Track checkboxes and a down arrow resembling an
asymmetric checkmark. The earlier 9px rendering of the unchanged 24x24 MingCute
path lost too many pixels. A Qt offscreen comparison of 9px spin arrows showed
that a tighter `4 6 16 12` viewport preserves the *original* pinned MingCute
path while rendering both chevrons evenly. No new hand-drawn paths were used.

**Correction:** QCheckBox and checkable QGroupBox indicator corners now use a
distinct 7px radius, leaving QRadioButton geometry alone. The spinboxes use
dedicated 9px, viewport-cropped MingCute SVGs in both resolved palette
polarities. Their variant-specific URL tokens and distribution assets are
generated by the existing pipelines. Installed four SVGs *before* replacing
the base theme; backed up the previous base; OBS preferences unchanged. The
running OBS process was not touched or restarted.

**Evidence:** New Qt behavior tests initially failed on the prior compact
checkbox/chevron rendering and passed after the correction for both
RosePineMoon Gold and light Catppuccin Latte Blue. The pinned-source geometry
and four shipped image assets are contract-tested. `pnpm test`: 696 tests,
695 passed, zero failed, one intentional network skip. Production build passed.
Isolated native OBS integration passed on all five supported test themes.
`themes/Colorway.obt`, `public/themes/Colorway.obt`, and installed base
were byte-verified equal. The user's actual refreshed live Output Settings
appearance still requires theme reload and visual confirmation.

**Preservation:** Previous changes in this shared dirty worktree are retained;
no commit or push of unrelated work. Machine-specific restore receipt belongs
in `.meristem/local/`, not in commit-safe project notes.

## Current continuation — OBS Settings checkbox and spinbox repair (2026-10-25)

**Observed failure:** In the user's Output Settings screenshot, compact QSpinBox/
QDoubleSpinBox up/down controls overlapped. Direct PyQt6 reproduction showed 14px
up/down button rectangles colliding in 20/24/28px-high fields. Checkable group
headings (Replay Buffer) also used a separate MingCute checkbox glyph family:
the unchecked asset itself included a check stroke, unlike ordinary QCheckBox.

**Correction:** In authored `themes/Colorway.obt`, let Qt calculate half-height
spin buttons instead of forcing the oversized `--spinbox_button_height`; use
9px MingCute chevrons without extra arrow padding. Style QGroupBox indicators
with ordinary empty/checked boxes and an accent border. The theme mirror was
regenerated with `pnpm sync:themes`; neither custom palette seeds nor the
installed selected variant was modified.

**Verification:** New red-first native-Qt-style regressions passed after the
fix for the user's selected RosePineMoon Gold and Catppuccin Latte Blue. Restoring
the prior overlapping buttons, checked-looking unchecked group SVG, or missing
checked accent all fails the new probe. `pnpm test`: 693 total, 692 passed,
0 failed, 1 intentional skipped. `pnpm build` passed. `pnpm check:obs-native`
passed five isolated native OBS 32.2 theme selections (base, Latte Blue,
Monokai, Fairyfloss, 90s Anime). Offscreen Qt renders inspected visually.

**Installation and boundary:** The source and public mirrored base theme were
byte-verified; the installed OBS base `Colorway.obt` was backed up to
`~/.config/obs-studio/theme-backups/Colorway.obt.before-checkbox-spinbox-20261025-220142`
and replaced with an identical source copy. `user.ini` hash unchanged; user's
running OBS process was not restarted or theme-reloaded. Its actual refreshed
Output Settings screen remains to be confirmed after the user reloads the theme.
The large prior uncommitted worktree remains intact; no commit or push made.

## Current continuation — mixer state glyphs and crisp preview zoom (2026-10-25)

**Outcome:** Implemented the native audit's mute/monitor icon repairs and zoom
legibility improvement. See `docs/NATIVE_CONTROL_AUDIT.md` and
`docs/MINGCUTE_MIGRATION.md` for the mechanism and verification boundaries.

**Current state:** Uncommitted working-tree changes include the earlier docs,
Properties/Filters, and source-outline fixes plus this delivery. No commit or
push was requested. Existing branch context remains `main` at `618cbcb`.
The mixer uses distinct speaker/mute, headphone/slashed-off, and warning glyphs.
Palette-derived danger/success/warning inks are baked into deduplicated SVGs;
all curated theme references and public mirrors are generated by `pnpm sync:themes`.
Zoom uses pixel-aligned 8px artwork without enlarging its native 20×16 controls.

**Locked decisions / constraints:** Mixer states stay on `--bg_base` so the
derived semantic ink keeps its independently tested 3:1 contrast guarantee.
Warning classes override checked mute imagery, including the legacy spelling.
Preserve the prior context-button/source-outline corrections, authored palette
seeds, frozen comments, user patterns, and audio-routing behavior. The native
state-consumer probe does not emit `clicked()` or alter real OBS routing.

**Verification:** 684 tests / 683 passed / 0 failed / 1 intentional skip;
build passed. Native OBS base, Latte Blue, Monokai, Fairyfloss, and 90s Anime
passed at compact and normal density. Each checks 21 mixer render/state cases
and both zoom controls, alongside the earlier corrections. The same native
probe rejects the pre-fix installed base for all mixer cases and both zoom
glyphs. Native state captures were visually inspected. The complete corpus is
checked for semantic ink contrast, pinned/derived SVG geometry, package assets,
and source/public mirror parity.

**Installation:** The 150 changed installed theme files were backed up before
replacement; 190 new icon assets were installed first. All 161 installed themes
and 308 required icon/license assets are byte-identical to source. OBS user.ini
and the custom pattern SVG are hash-verified unchanged. Repeated theme sync is a
fixed point across source/public themes and icon assets. Native delivery captures
are in the ignored audit directory's `delivery/` subdirectory.

**Remaining:** Reload the theme or restart the user's OBS instance to consume
the installed files. Its refreshed UI is not yet manually verified.

## Follow-up inspection — native control audit (2026-10-25)

Completed a native control audit after the two installed icon fixes. See
`docs/NATIVE_CONTROL_AUDIT.md` for evidence, repair directions, and coverage
limits. Two open findings: actual mixer `.btn-mute` and `.btn-monitor`
QPushButtons retain black resource glyphs on dark surfaces despite light text
palettes; they are not covered by the generated icon-class bindings. No further
clipping was confirmed in the inspected Sources and Settings controls.

An apparent preview-zoom clipping issue was **not** confirmed: removing excess
padding changed the reported content rectangle but not the rendered glyph.
The tiny native 8px icon remains a legibility observation, not a proven padding
defect or a verified theme-only fix. This pass changed no theme/installed files;
its diagnostic captures are in the ignored local audit directory.

## Previous continuation — source visibility outline clipping (2026-10-25)

**Outcome:** Sources-row visibility and lock indicator outlines fit their native
widget bounds at compact and normal OBS density. The source/public base and
installed base contain the fix; the installed predecessor was backed up.

**Mechanism:** Native OBS allocated a visibility control only 18×14px while its
indicator occupied 16×16px at (3, -1), clipping the top, bottom, and right edge.
Normal density also retained a 14px row while enlarging the indicator. The
SourceTreeItem-only rule removes extra outer padding/frame and uses a 12px glyph
plus its one-pixel indicator outline (14×14px total), independently of density.
Pinned SVG geometry, other checkbox styles, source-row height, palette seeds,
and the prior Properties/Filters fix are preserved.

**Current state / constraints:** This is additional uncommitted working-tree
work on top of the earlier icon fix and documentation reconciliation. Native
test fixtures create a disposable color source only in their isolated OBS
processes; never run fixture creation against the user's OBS instance.

**Verification:** `pnpm test`: 674 tests / 673 passed / 0 failed / 1 intentional
skip; build passed. Native OBS base, Latte Blue, Monokai, and Fairyfloss passed
at Density=-2 and Density=1, with actual visibility/lock geometry and row captures.
The native gate fails against the pre-fix installed base, reproducing the
out-of-bounds indicator. Offscreen Qt tests cover OBS padding 1/4/8, both toggle
states, and a deliberately restored oversized indicator. Captured native rows
were visually inspected. Installation was byte-verified against source.

**Remaining:** Reload the theme or restart the running OBS instance to pick up
the installed base. Its refreshed UI has not been manually verified.

## Previous continuation — source context button icon ink (2026-10-25)

**Outcome:** Properties and Filters in the native OBS source context bar use
readable MingCute glyphs matching their button text, including Fairyfloss.

**Why it matters:** The existing icon-state checks covered class/themeID-bound
buttons, but these two OBSBasic.ui controls have neither binding and retained
their dark native resource icons.

**Current state:** Branch context is `main` at `618cbcb`, matching the local
`origin/main` tracking ref. The current working tree has earlier documentation
reconciliation edits plus this uncommitted icon fix, regression probes, and
generated source/public themes. The generator binds `sourcePropertiesButton`
and `sourceFiltersButton` explicitly and derives two normal-button ink tokens
from `--button_bg` / `--on_button`. Only 36 source theme files need new tokens
or QSS; their public mirrors are regenerated.

**Locked decisions / constraints:** Preserve palette seeds, frozen comments,
button backgrounds and geometry, patterns, and OBS user settings. Native resource
icons must be challenged at the actual object-name boundary, not inferred from
an icon-class test. Existing documentation edits predate this fix.

**Verification:** `pnpm test`: 671 tests / 670 passed / 0 failed / 1 intentional
network-gated skip. `pnpm build` passed. The native OBS gate checks glyph pixels
on both actual controls across five enabled states in base, Latte Blue, Monokai,
and Fairyfloss. All passed; the same native probe fails on the previous base
stylesheet. Offscreen Qt regressions and a deliberately dark-icon mutation also
exercise the failure. The 36 changed installed theme files were backed up and
byte-verified against source; existing icon assets already match.

**Current objective / open uncertainty:** The running user instance still needs
a theme reload or OBS restart to consume the installed fix. No interaction with
that instance or manual approval of its refreshed screenshot is claimed. Older
continuation entries below are historical receipts, including their publication
and verification claims.

## Latest continuation — MingCute icon color coherence (2026-10-18)

User requested a focused real OBS icon-color review and explicitly trusted
us to make the icons look good, without changing unrelated styling.
Observed current Fairyfloss theme and reviewed authored MingCute SVG inks,
the semantic state-token generator, actual Qt icon state rendering, and
disposable native OBS Settings captures.

**Two verified problems, two targeted corrections:**

1. Colorway previously chose normal/selected MingCute icon polarity based
   *only* on maximum background contrast. This produced dark pressed/checked
   button glyphs beside white text in Fairyfloss, Twitch Dark, and Vercel.
   `scripts/theme-state-tokens.mjs` now prefers the polarity visually
   matching the semantic button text ink, when it preserves at least 3:1
   icon-silhouette contrast; otherwise it falls back to maximum surface
   contrast. Only those three variant state-token blocks changed.
2. Settings navigation exposes nine **single QIcons** shared between
   ordinary and selected rows; a single light/dark glyph can get lost
   when an accent-selected row uses the opposite luminance. The original
   MingCute geometry is now baked into nine small dedicated
   `icons/colorway/mingcute/nav/` glyphs with a subtle two-tone edge.
   The base QSS uses them solely for Settings categories. Fairyfloss
   and Catppuccin Latte Blue were rendered and visually inspected
   in separate, isolated native OBS 32.2 Settings instances.
   No changes to the pink focus border, selected-row fill, patterns,
   fonts, sizing, or any user's scenes/profile.

**Verification:** 667 tests / 666 passed / 0 failed / 1 existing skip;
native OBS base/Latte/Monokai stylesheet acceptance passed;
Chromium parity passed; nine navigation glyphs checked against pinned
upstream MingCute paths and distributed asset manifest, including light
and dark ink. Source/public mirrors synchronized and byte-verified.
Installed the four modified theme files and nine SVGs with a prechange
backup, without modifying user.ini, currently selected theme,
custom pattern SVG, or active OBS process. Changes committed locally,
not pushed.

See `docs/MINGCUTE_MIGRATION.md`. The fixed-color nature of Qt QIcon
remains a platform limitation; this is a tested design solution for
the Settings navbar, not a general claim of dynamic SVG colorization.

## Independent verification checkpoint — 2026-10-18

- **Scope:** audited the current `main` with nine existing unpublished commits above public `origin/main` (no remote-only commits). The changes cover native OBS Settings contrast/geometry/focus, source-attributed palettes, pattern placement and adjustable pattern strength. The prior authored source theme corpus and user OBS settings were not changed by this pass.
- **Real checks:** `pnpm test` **662 total / 661 passed / 0 failed / 1 intentional network-gated Lospec skip** after a new 3-case regression. `pnpm build` passed. Isolated OBS 32.2/QSS test passed base, light Catppuccin Latte and Monokai (fully resolved QSS and MingCute icons). Actual Chromium Vite preview parity passed Latte/Monokai selected-ink, icons, active-status styling and patterns. Offline Chromium dock preview passed 160 themes/14 patterns, selection, palette and pattern interaction, light filter, upstream credit link.
- **Generator fixed point:** `pnpm sync:themes` completed and left no tracked generated changes. All **161** authored theme files (160 variants + Colorway base) match `public/themes/` byte-for-byte; all **14** pattern SVGs match public mirrors. Separately, all 161 installed OBS themes and the three installed optional companion files already match source **byte-for-byte**. There is no need to install or restart anything; the running OBS theme remains 90s Anime.
- **Reproduced and repaired a test-harness bug:** after successful offline Chromium interaction, `check-companion-preview.mjs` returned ENOTEMPTY on profile deletion because it immediately removed files after terminating Chrome. New shared `scripts/browser-profile-cleanup.mjs` waits for browser process exit (bounded timeout, cleared on prompt exit), then retries transient removal failures without hiding unrelated errors. Both Chromium parity scripts now use it. Three new red-first tests verify exit ordering, ENOTEMPTY retry/error propagation and absence of lingering timeout. Focused tests and the real Chromium checks passed after repair.
- **Publication safety:** this is a **public repository**; outbound commits were inspected for leaked credential material, private paths and source changes. No obvious credentials, user home paths or tailnet addresses detected in the 1 MB diff; this is a scoped scan, not a full forensic history audit. The normal global SafeShip hook initially found the word "mock" in an existing documented Qt-only-replica failure; clarified the wording without dropping its warning. SafeShip now passes without bypass.
- **Boundaries:** representative real OBS/QSS and browser checks are not a manual visual approval of every theme or an installation test of every optional control. Provenance registry retains unverified/unknown source origins; automatic pattern ink tinting on theme switch remains unresolved. Do not alter handcrafted theme seed values or overwrite current OBS profile for convenience. Preserve authored patterns and frozen light-theme palette comments.
- **Private receipt:** `.meristem/local/verification-2026-10-18.md` (machine-specific local test logs and install comparison).

## Latest continuation — traced and fixed Settings sidebar focus frame (2026-10-17)

User's 90s Anime Settings screenshot still showed a pink outline around the
entire left navigation after the earlier pattern-placement pass. Rather than
guessing, compared `fadaf55^` with `fadaf55`: the last change removed
`--pattern_eyes` from six types of content surfaces, including the Settings
sidebar, but left the main Settings scroll pattern. The focus frame was
**not** the pattern. A generic `QListWidget:focus` rule dating to July
sets `border: 2px solid var(--border_focus)`, overriding the Settings
navigation's nonfocused `border: none`.

Reproduced in real Qt against 90s Anime: inactive border `#13062b`,
focused border `#ff3864`; narrow Settings-specific focused border rule
restores the correct `#13062b`. Qt regression tests were red before and
green afterward for dark 90s Anime and light Catppuccin Latte. In a
disposable native OBS 32.2 instance, compared 90s Anime screenshots using
the old/updated base: pink full-sidebar frame count on left edge dropped
from 1180 to zero, with patterned Settings page and row styles retained.
No wallpaper rearrangement or global focus styling changed. Installed base
backed up and verified against source; running OBS and user settings left
untouched. See `docs/OBS_THEME_COMPATIBILITY.md`.

## Latest continuation — pattern placement hierarchy in native OBS (2026-10-17)

User requested a better application of patterns after the theme-provenance
review. Inspected the real OBS 32.2 window and Settings screenshots at the
user's active 300% pattern strength (current SVG unchanged). The diagonal
tile covered data-heavy scene/source trees, filter lists, Settings navigation,
plugin and regular dock bodies, and every generic item view. This made the
same texture compete with nearly every interactive control.

Kept the chosen SVG on the broader window shell and the Settings page
backdrop, but removed `background-image: var(--pattern_eyes)` from dense
list/table/tree views, the Settings/Filters navigation lists, and
`OBSDock > QWidget`. All these are now solid semantic theme surfaces.
A targeted test failed before the change and passed afterward; offscreen
QtSVG confirms the Settings backdrop still tiles. Before/after screenshots
in isolated real OBS dark EvondevDracula capture show calm navigation,
scenes, sources, dock bodies and mixer with decorative texture still around
the content. A light Catppuccin Latte snapshot was also checked. No theme
palette changes, user.ini edits, pattern SVG modifications, or user-scene
changes. Tests and native probes passed; previous installed base backed
up before replacement, with current OBS session left running.

Pattern ink remains statically authored #908caa in bundled SVGs; true
automatic tint adaptation on theme switch is a separate unresolved design
problem (Qt does not resolve widget QSS colors into external SVG files).
See `docs/OBS_THEME_COMPATIBILITY.md` for selectors and evidence.

## Previous continuation — Colorway provenance and active palette parsing (2026-10-17)

User reported themes had been damaged by prior polishing and requested a full
review with original-source attribution and correct OBS palette adaptation.
Compared all 160 authored `.ovt` palette variable values against the last
pre-fix checkpoint `946a2bf`: **zero changes to authored palette seed
values**. This does not validate every QSS/widget state; the existing native
stylesheet passes still require visual scrutiny. Osaka Jade also has
source base/text identity but an adapted accent (#2DD5B7 in Colorway
versus #509475 documented upstream); this difference is recorded and
not changed without an intentional palette decision.

**Actual bug discovered:** `src/theme-loader.js` `parseOVT` was reading
`--variable` lines inside `/* Official palette reference ... */` comments
as active declarations. This injected old Rosé Pine meter and selected-row
colors into unrelated palettes in the **web workbench and generated offline
OBS library**; no corresponding 142/143 `--meter_fg_nom` overrides were active
in the installed OBS variants. Do not "repair" these real theme files based
on comment-only values. Added an independent active-variable contract that
checks all 160 variants and confirmed Carbonfox no longer receives the
comment-only colors.

**Attribution:** `data/theme-provenance.json` now tracks all 160 variants,
original source/creator URLs and evidence level. Current coverage:
60 with palette roles checked (including Aura), 10 source palettes
identified (nine Lospec plus Osaka Jade), 62 named sources identified
but without complete palette verification, 5 brand-inspired without exact
palette verification, and 23 still unresolved. `data/official-palette-checkpoints.json` stores
hash-identified source colors (Catppuccin 1.8.0, Rosé Pine and Lospec).
All 41 standard Catppuccin variants use official named accents, original
surface tiers and foregrounds. All 18 Rosé Pine variants match source
surface and named accents; six Dawn variants retain historical `#575279`
text rather than the snapshot's `#464261`; intentionally not altered.

`scripts/build-theme-credits.py` generates the complete
`docs/THEME_CREDITS.md`; `pnpm sync:themes` mirrors it to `public/`.
Each downloaded theme ZIP now includes credits. The offline OBS library
displays original creator and source links or an explicit unknown status.
No new native OBS theme colors, scene configurations or installed patterns
were overwritten. See `test/theme-provenance.test.js`,
`test/obs-theme-parser-contract.test.js` and `docs/THEME_CREDITS.md`.

Verified at this checkpoint: complete suite, Chromium parity, real offline
companion controls, native base/Latte/Monokai acceptance. Installed companion
preview backed up before replacing; no OBS process/theme settings touched.
Meaningful work locally committed; **do not push without a reason**.

## Latest continuation — adjustable OBS background-pattern strength (2026-10-16)

Added a `Pattern strength (%)` 0–300 slider to the existing Colorway
OBS Lua Pattern Manager in Tools → Scripts. Default 100 preserves the exact
authored SVG; 0 hides the ink, 50 halves alpha, 200 doubles it, and 300
triples it. All 14 bundled patterns use original `fill-opacity="0.12"`
so scaling those source attributes changes actual QtSvg-rendered visibility,
rather than applying Qt widget opacity and fading labels/controls.

Changes are applied only on **Apply pattern**, using the fresh original SVG
or unmodified named SVG on every apply to prevent cumulative drift.
Restore Original copies the exact preserved source and resets the UI selection
and strength to Original/100. Invalid strength and disallowed paths are
rejected without writes. Live refresh still requires OBS's preexisting
AutoReload preference; the script never edits user.ini or theme QSS.

Verified the old Lua script failed the new regression; the extended LuaJIT
file-I/O harness passes 0/50/100/200/300 strengths, restore, invalid input,
and auto-reload opt-in. Offscreen real QtSvg rendering confirmed monotonic
visibility for all 14 patterns (max alpha 0 → 30 → 92 at strengths
0/100/300). `pnpm test`: 649 total / 648 pass / 0 fail / 1 existing skip;
`pnpm build` and real Chromium `pnpm check:companion` passed.
Regenerated public companion mirrors, installed the updated optional
companion through its backup-preserving installer, and left the selected OBS
theme, actual pattern, and OBS settings unchanged. Repo changes committed
locally; no push.

## Latest continuation — Settings input-size polish (2026-10-16)

After the dropdown and native-window backdrop fixes, reviewed the live
OBS Settings interface using a bounded Impeccable-style critique and a
native Qt geometry pass. The full Impeccable CLI was not installed in
this project; no automated design-detector or dual-agent critique was
claimed. The user-approved focus was the existing OBS Settings screen,
not a redesign of the Colorway web workbench.

Found the related numeric/text input regression at FontScale=10 and
Density=-3: `QSpinBox`, `QDoubleSpinBox`, and `QLineEdit` had
`minimumHeight=8` and could render at 16px alongside already-correct
26px dropdowns. Added Settings-only `--settings_form_min_height`
and an `OBSBasicSettings QAbstractSpinBox, OBSBasicSettings QLineEdit`
selector to preserve the same font-relative 26px control rhythm.
A Qt regression was red before the patch and green afterward.
The actual isolated OBS 32.2 Advanced form measured 26px rendered
height/minimum for nine combo, spin, and text controls. `pnpm test`,
`pnpm check:obs-native`, and `pnpm check:preview` passed (647 passed,
0 failed, 1 skipped). Source/public mirrors match; no palette changes.
The installed base theme was backed up and replaced with the verified copy;
the selected variant, density, scenes, and pattern remained untouched.

The API Documentation Checker was invoked separately on the existing
Lospec response schema in `docs/ARCHITECTURE.md`. It returned success
with zero extracted endpoints, so no completeness/correctness conclusion
follows. It does not inspect QSS or Qt geometry.

## Latest continuation — OBS Compact Settings dropdown height (2026-10-16)

User-provided Advanced Settings screenshot showed cramped dropdowns. With
FontScale=10 and Density=-3 (Compact), native OBS 32.2 instrumentation
demonstrated `QComboBox` sizeHint=26px but the Settings form layout
compressed instances to 16px because the effective `minimumHeight`
was only 8px. The shared base now adds a scoped `OBSBasicSettings QComboBox`
minimum via font-relative `--settings_combo_min_height`. In an isolated
native OBS Settings window, Color Format, Color Space, Color Range,
IP Family, and Bind to IP all retained 26px heights/minima, without
changing global density or the variant palettes.

Regression coverage: `test/helpers/qss-probe.py` verifies the real
minimum rather than the hint; `test/theme-qt-render.test.js` covers
EvondevDracula, Catppuccin Latte and a deliberately broken zero minimum.
The regression failed on the old theme and passed on the patch.
Latest integration: 645 tests, 644 passed, 0 failed, 1 existing skip;
native OBS base/Latte/Monokai checks and Chromium preview parity passed.
Source/public base files synchronized and the existing installation
updated by a backed-up, byte-verified copy. Selected theme, user.ini and
pattern assets were left alone.

Follow-up during the same investigation closed the separate black
Settings frame issue: a late-generated opaque `OBSBasicSettings` backdrop
must override the native root widget, which otherwise retains a black
palette. Both a dark and a light native OBS window were inspected.

## Latest continuation — native OBS surface legibility audit (2026-10-16)

A Settings screenshot exposed an incomplete prior Colorway fix: the page
background was repaired, but disabled labels and unchecked checkboxes were
still nearly invisible in some variants, and muted navigation ink lacked
contrast. This is a surface-pairing failure, not missing base color tokens.

Audited all 160 variants plus the base for text and control contrasts on the
actual dock, base, button, input/focus/hover, preview, list-hover, and heading
surfaces. Derived additional legibility roles from the original palettes;
preserved variant identities, seed colors, annotated historical comments, and
the intentional standalone Colorway base. Extended sibling generation to
include inherited inputs, and accounted for RGBA palette colors against their
backing surfaces. Fixed shared OBS selectors for Settings group labels,
checkbox indicators, tabs, tooltips, menus, headers, button states, and input
states. Generated all 160 variant overrides and public mirrors with
`pnpm sync:themes`.

**Verified:** `pnpm test` 643 total / 642 pass / 0 fail / 1 existing skip;
`pnpm check:obs-native` base, Latte, Monokai; `pnpm check:preview`
including Chromium parity and build; independent all-corpus contrast contract;
Qt pixel and palette probes with deliberately broken variants rejected.
An isolated real OBS 32.2 Settings window using SLSO8 Pixels confirmed the
disabled-label/checkbox/sidebar improvements; the validation captured the
actual Settings window ID. The corrected 161 installed theme files were all
confirmed byte-identical to their source counterparts, after backing up the
pre-change installed files. OBS user configuration, scene collections, pattern
SVG, and selected theme were not modified by installation.

**Closed by later follow-up (2026-10-16):** The small black Settings
outer frame was not a QDialog class styling problem. Native widget inspection
located the owning `OBSBasicSettings` QWidget with a black palette. An
opaque window rule at the absolute end of the generated QSS fixes it while
preserving patterned child surfaces. The light variant required end-of-QSS
ordering; an earlier placement passed on one dark theme but failed on Latte.
See `docs/OBS_THEME_COMPATIBILITY.md` and `.meristem/ERRORS.md` for evidence.

## Latest continuation — Colorway optional OBS companion (2026-10-16)

User requested easier pattern changes, theme previews in OBS, and a web
preview that prioritizes common widgets rather than colorful status counters.
Removed the redundant standalone status showcase and its randomized telemetry;
kept OBS's own tiny status bar. Added standalone OBS Lua pattern manager
(`obs-companion/colorway-patterns.lua`): 14 whitelisted bundled SVGs,
first-use exact-original backup, safe atomic replacement, restore original,
manual-apply semantics, and optional live OBS reload via the existing
`AutoReload=true` theme watcher. Does not edit OBS's user.ini or selected theme.

Built a **self-contained, local/offline Browser Dock** from all 160 real
theme palettes, their parent inheritance chains, and 14 embedded SVG
patterns. Features search, dark/light filters, favorites and a
workstation-focused preview of scenes/sources/mixer/controls; theme selection
is clearly preview-only. `pnpm sync:themes` builds the portable HTML and
`public/companion` mirrors; website ZIP now includes the optional companion
outside the themes directory. `scripts/install-obs-companion.sh` copies
companions into a stable local directory while preserving previous copies.

**Verification:** `pnpm test` 634 total, 633 passed, 1 pre-existing
network-gated skip; `pnpm build`; existing `pnpm check:preview`; and
`pnpm check:companion` (real Chromium file://) all passed. Actual LuaJIT
exercised pattern selection/restore/traversal rejection and AutoReload opt-in
against isolated real SVG files, without changing user.ini or QSS bytes. The
native OBS 32.2 Xvfb watcher was independently observed logging a successful
theme reload after the exact same one-byte touch. Source/mirror/companion sync
was byte-idempotent; ZIP tests verified companion files in both download modes;
real installer tests verified recovery of overwritten user files and refusal of
symlink install targets. `pnpm check:obs-native` continues to pass on three
variants.

Companion files were installed separately at the user's OBS companion
directory, but **neither the Lua script nor browser dock was auto-activated**;
no live OBS scenes, theme selection, or settings were changed. A live OBS
Scripts-window click-through remains unverified until user setup. Preserve
that boundary in user-facing summaries.

## Latest continuation — OBS patterned background regression (2026-10-16)

User saw a flat background after the verified fresh installation. The source
`patterns/pattern.svg` was byte-identical to the installed asset, and
`QSvgRenderer` loaded it. In direct offscreen Qt6 tests the six
`background-repeat: repeat` declarations in the base `.obt` prevented
the small transparent SVG background image from painting, while the same
`background-image` with no explicit repeat tiled correctly. Remove only those
six declarations and preserve all background colors/asset paths. The new
`test/pattern-qt-tiling.test.js` and Python helper require actual alternating
SVG pixel colors as well as the no-repeat source contract.

The live OBS session was open while debugging. Avoid changing its selected
variant or quitting/restarting OBS without user approval. Validate through
isolated Qt/OBS before updating the installed base; preserve the previous
base in the dedicated theme-backups directory. The installed folder was a
clean 161-theme MingCute distribution matching `c41ed4b` before this fix.

## Latest continuation — base OBT forensic repairs (2026-10-16)

Repository `Colorway.obt` is the authority. The installed user's OBS profile
was older (Iconamoon) and **has not been modified**.

OBS 32.2 theme parser source and compiled libobs lexer exposed a release-blocking
contract violation: raw `url()` and `rgba()` in `@OBSThemeVars` were not full
lexical string values. Added a narrow codec at the OBS disk boundary, updated
generators/synchronization, web import/export and Qt test adapter, and
regenerated all 161 source themes plus byte-identical public mirrors, keeping
22 frozen reference comments unchanged. Added a compiled libobs lexer contract
and corpus static tests. Removed two inherited QSS selector spills and three
empty rules. Pinned the official MingCute slideshow/photo-album artwork, with
51 named icons across both polarities and 6 state indicators.

**Verification:** `pnpm test` (627 total/626 pass/1 network-gated skip),
production build, byte-idempotent sync, 22 frozen source palette comments
unchanged, and `pnpm check:obs-native` against real OBS 32.2 under isolated
Xvfb. Qt actually applied base (90,547 QSS bytes), Catppuccin Latte Blue
(90,728) and Monokai (90,549); each has 194 MingCute asset references and
zero unresolved variables. The isolated profile is under a disposable
`/tmp/colorway-native-*` directory. See
`docs/OBS_THEME_COMPATIBILITY.md` for checks and remaining pixel-level limits.

## Latest continuation — OBS browser preview parity (2026-10-15)

The MingCute migration and previously integrated Colorway base/EarthBound
changes were published on `main` in `946a2bf` and `343489b`; remote HEAD
was verified. The subsequent web-preview alignment keeps source OBS themes
unchanged: browser-side `theme:` asset URL resolution, actual QSS SVG polarity
and baked foregrounds, selection ink/hover roles, and separate OBS control
active roles. Non-Appearance pages no longer claim invented options.

**Verified:** `pnpm test` 621 total/620 pass/1 skipped; `pnpm build` pass;
isolated Chromium checked the rendered normal and selected MingCute paths,
pattern, status masks, selected ink and QSS active control border roles for
Monokai and Catppuccin Latte Blue. The repeatable check is
`pnpm check:preview`. See `docs/OBS_THEME_COMPATIBILITY.md` for boundary.
**Still open:** live OBS Studio visual comparison of widget geometry/native
style under OBS 32.2. Browser and offscreen Qt checks do not establish full
pixel-level parity.

## Latest continuation — MingCute migration (2026-10-15)

Migrated Colorway's real OBS icon paths and browser preview to pinned MingCute
artwork, including all 160 variants and six streaming/recording/network state
icons. Added an offline reproducible generator, vendored pinned upstream SVGs,
Apache-2.0 license in packages, and a path/byte/Qt migration contract. Removed
the obsolete local Iconamoon and OBS-design icon assets. Preserved existing
theme IDs, color roles, and the unrelated ongoing base-theme work.

**Evidence:** `pnpm test` 615 total, 614 passed, 1 intentionally skipped;
`pnpm build` passed; all 106 MingCute assets valid under Qt SVG; repeated
`pnpm sync:themes` byte-idempotent; Chromium passed preview/mask transitions
and status asset loading. **Not yet verified in the user's running OBS UI.**
No user OBS installation or settings were changed; migration was subsequently
published to `origin/main` in `946a2bf`. Details and provenance: `docs/MINGCUTE_MIGRATION.md`.


## Current continuation — base-theme review fixes

The requested base-theme fixes and asset delivery are implemented and published in `946a2bf`.
`docs/COLORWAY_BASE_REVIEW.md` §Delivery update owns the detailed outcome/evidence;
`docs/INSTALL.md` owns installation instructions. Current source/runtime evidence takes
precedence over the older documentation-only snapshot preserved below.

**Implemented:** accessible state ink/fixed-color icon roles, correct Qt state selectors,
font policy, combo/scrollbar/group/tab cascade fixes, semantic hover surfaces, complete
ZIP downloads through the visible Settings action, and dependency-aware local copying.
Marked generated state/icon blocks are owned by `scripts/theme-state-tokens.mjs` and
updated through `pnpm sync:themes`. Preserve frozen palette comments and the standalone
Colorway base architecture.

**Verified:** Node suite and build pass; optional real-Qt probes pass locally and detect
the reviewed failures on the prior QSS; Chromium's visible download path succeeds and
surfaces missing assets without partial output; independent ZIP CRC/byte checks pass;
repeat sync is byte-idempotent. See the delivery update for environment/count details.

**Next verification:** a visual pass in actual OBS, particularly source-tree selection,
menus, disabled states, and high contrast. Offscreen Qt evidence does not close that gate.
No user OBS configuration or installed theme was changed.

The documentation/continuity edits predate the implementation and are preserved in
the published checkpoint. Use `git status` for the current change set; the old
“only two dirty files” statements below are a historical inventory only.

## Earlier documentation-only snapshot (historical)

## Outcome

Two documentation-reconciliation changes are staged on `main` at `86a1023`: the `.gitignore` allowlist
now covers `themes/` and `fonts/`, and `docs/ARCHITECTURE.md` documents the five OBS preview-layer
modules that carry half the shipped UI while correcting stale token and theme counts. `pnpm test` is
green (589 tests, 588 pass, 0 fail, 1 skipped). Nothing is committed; the tree carries `.gitignore`
and `docs/ARCHITECTURE.md` as the only modified files.

## Why it matters

The allowlist gap was a live data-loss trap on the project's primary content type. `.gitignore` line 1
is `/*/`, and the allowlist omitted `!themes/` and `!fonts/`. A newly created theme was ignored and
never appeared in `git status`, while already-tracked themes were unaffected — so the repository looked
perfectly healthy. Anyone adding a theme would have concluded the file was lost.

The `ARCHITECTURE.md` gap was a completeness failure. §3 documented only the theme engine
(`theme-loader`, `theme-workbench`, `main`, `theme-catalog`, `sync-theme-mirrors`) and never mentioned
`obs-preview.js`, `obs-preview-refine.js`, `obs-preview-actions.js`, `page-shell-sync.js`, or
`obs-preview-ambient.js` — 2,048 of the 3,859 lines of JS in `src/`, and every module `index.html`
actually loads. Following §3 alone would give a false picture of the codebase.

## Current state

**Branch context (committed, on `main`, in sync with `origin/main`):**

`HEAD` is `86a1023`, a fast-forward of the previous `a9e39d2`. Two PRs landed since this file was
last accurate, and both invalidate its previous text:

- `a9e39d2` — PR #8, `aster/catppuccin-siblings-v2`: eight Catppuccin-inspired sibling palettes plus
  the hardened non-destructive sync path. **This is the work the previous version of this file
  described as "pushed, unmerged, awaiting a merge decision." It is merged.**
- `86a1023` — PR #9, `aster/meristem-project-state`: the Meristem substrate itself, plus a stale-authority
  reconciliation pass. It added `ACTIVE_WORK.md` and `AGENTS.md`, populated all six `.meristem/*.md`
  files, **deleted `PROPOSED_CODE_FILE_REORGANIZATION_PLAN.md` as obsolete**, and fixed the
  `docs/ARCHITECTURE.md` test-coverage section to the measured 589/588/0/1 with a per-file table.

**Current working tree (uncommitted, the only dirty state):**

- `M .gitignore` — adds `!themes/` and `!fonts/` to the allowlist. This is the substantive fix;
  everything else in this file is documentation.
- `M docs/ARCHITECTURE.md` — adds §3.6–§3.11 (the preview layer and its boot/testing contract),
  adds the layer to the §1 diagram, and corrects measured figures: 40 `PALETTE_VARS` (not "~25"),
  274 base-theme variables (not "~150"), 159 variants (not "~150"), `Colorway.obt` at 3,659 lines
  (not 3,293), `styles.css` at 1,163 lines (not 679), and seven `npm run` invocations corrected to
  `pnpm`.

No implementation code, theme file, script, or test is modified. Nothing is staged.

## Locked decisions

- **The OBS preview layer stays a set of side-effect modules with no exports.** They are loaded by
  `index.html`, mount on `.obs-real-preview`, and share state through the DOM. This is now documented
  in `ARCHITECTURE.md` §3.6; treat that section as the contract when changing any of the five.
- **The `boot()` + `MutationObserver` retry is deliberate, not boilerplate to remove.** Each module
  returns `false` when its mount point is absent and retries until it appears, which is what decouples
  the preview layer from `main.js`'s render order.
- **Theme-layer and preview-layer tests are not the same kind of test.** The preview-layer tests assert
  on source text by regex because the modules export nothing. A green suite proves those source strings
  are present; it does not prove the UI works. Do not treat `pnpm test` as UI verification.
- **`.gitignore` last-match-wins ordering must not be reordered.** `!.meristem/` re-includes the
  canonical directory and the later `.meristem/local/` block re-ignores only the private lane.
- **The palette-comment stripper and the light-theme contract stay deliberately different rules**, and
  frozen `(source values; …)` comments are never regenerated. Carried forward unchanged from the
  previous version of this file; see `.meristem/DECISIONS.md`.

## Constraints / do-not-regress

- `pnpm sync:themes` on a clean tree must leave `git status` empty. A dirty first run is a regression,
  not formatting.
- Do not regenerate or "correct" the frozen `(source values; …)` comments in the light themes.
- Do not merge `theme-loader.js` into `theme-workbench.js`; `theme-loader.js` owns `parseOVT`.
- Do not nest `src/`. The reorg proposal that once argued for it was **deleted** in `86a1023` as
  obsolete — there is no live proposal to revisit.
- **Colorway stays its own base theme. Do not propose a Yami migration.** No `Yami.obt` base, no
  `Yami.obt → Colorway.ovt → Colorway-*.ovt` chain, no copying Yami rules in. This is settled — see
  `.meristem/DECISIONS.md` (2026-10-04). OBS's wiki recommends Yami as a base; we decline that
  deliberately. New OBS widgets get Colorway-styled rules added to `Colorway.obt` directly. Upstream
  Yami is a format-drift reference for `pnpm check:obs-upstream` only, never an architecture target.
  This has been proposed repeatedly by agents reading the wiki recommendation without the project
  context; do not be the next one.
- There is no lint script. Do not report a lint result.
- Use `pnpm`, not `npm`; the lockfile is pnpm's.

## Current objective

No active implementation objective. The documentation reconciliation that this file tracks is
complete and uncommitted; the decision to commit it, and on which branch, is the only open thread.

## Verification

Run against the current tree before extending any claim:

- `pnpm test` → **589 tests, 588 pass, 0 fail, 1 skipped** (~480ms). Re-run after the `ARCHITECTURE.md`
  edits: still green. No test reads `docs/ARCHITECTURE.md` or `.gitignore` (grep-confirmed), so these
  edits cannot affect the suite — that is why the green result is expected rather than surprising.
- `pnpm sync:themes` on pristine HEAD → left `git status` empty, checked by stashing the local edits,
  running sync, and confirming a clean tree. The do-not-regress invariant holds.
- `git check-ignore -v` → new `themes/*.ovt` and `fonts/*` paths are visible; `.meristem/local/`,
  `.vercel/`, `node_modules/`, `dist/`, and `docs/superpowers/` remain ignored.
- `meristem_init.py doctor --root .` → `Status: ready`.
- `PALETTE_VARS.length === 40` verified by counting the `PALETTE_GROUPS` literals in
  `src/theme-loader.js`; base variable count (274) and variant property count (72) counted directly
  from `themes/Colorway.obt` and two sibling `.ovt` files.

**Not verified:** the OBS preview layer's runtime behavior in a browser. Its modules export nothing, so
no test in this repository can confirm the UI still works after a change to them — `pnpm dev` and a
visual pass are required, and have not been done for these edits (the edits were documentation-only,
so no behavior changed).

## Open uncertainty

- **Whether to commit these two changes, and where.** Not decided. They are the only dirty state.
- **`patterns/` still has no generator.** Unlike the themes mirror, `public/patterns/` is an unguarded
  duplicate with no parity assertion. Recorded in `.meristem/FEATURE_REQUESTS.md`; undecided.
- **No root `README.md`.** `docs/ARCHITECTURE.md` is the de facto entry document. Whether a root README
  should exist or point at it is undecided; note that the allowlist makes a root file trackable.
- **`src/` flatness and `main.js` length** (1,183 lines) remain a possible future split, but there is no
  proposal on record and no agreed trigger.
- **The preview layer has no behavioral test coverage at all.** Documenting the limitation in §3.6 makes
  it visible but does not fix it. Whether to introduce a DOM-based test harness for those five modules
  is undecided and would be a real piece of work.

## 2026-11-27 tab and button text room
Reproduced Colorway-only premature tab elision and clipped button labels in actual OBS without Aftermarket. Tab subcontrol font-size/selected bold differed from Qt's layout font; use the bar font consistently, preserve selected color/underline, remove fixed 50px tab content minimum and keep density-aware compact horizontal padding. Push buttons and source context buttons use compact horizontal padding instead of wide/12px per side. Vertical sizing, icons and actions unchanged. Generated theme mirror and preview CSS synchronized. Three Qt regression cases pass across densities, including selection changes and narrow/wide transitions. Native Rose Pine at user's Classic density/font scale 10: old theme failed 5/6 checks, final theme passed all 6; before /tmp/cw-text-room.1ocVW8, after /tmp/cw-text-room.aCK4bq. Installed exact tested base atomically; previous base backed up at ~/.cache/colorway-text-room-backup.kBs4ff. Vite build passes. Full suite has one real catalog source-digest failure because the shared base change invalidates existing OBS screenshot provenance; regenerate complete actual screenshot catalog before publication, do not rewrite digests alone. No push, production OBS not restarted. Aftermarket's previous dock-title fix remains independent; generic tool-button paint not modified.

## 2026-11-28 opt-in Soft Touch material
Source-grounded from neumorphic-ui web material tokens / reference-alignment, OpenCode Meristem desktop soft-material CSS, and RikkaHub's palette bridge. Added deterministic native variant generator, preserving existing palette variants/catalog. Initial Rosé Pine Love and Dawn Pine variants native OBS 32.2 captures (normal vs soft, actual resolved QSS marker, no stylesheet parse failure); focused tests check source identity, geometry and contrast. All 166 curated palettes generate with >=4.5:1 calculated normal face/field ink contrast via adaptive shading amplitude; only two palettes visually qualified in native OBS so far. Existing screenshot-catalog digest failure predates work (base changed Nov 27), no generated screenshot digest changes. Aftermarket independently consumes the opt-in marker for tactile rotary painting. See docs/SOFT_TOUCH.md.
Installed the two generated variants in the normal OBS user themes directory, verified identical to the native-tested files. Existing system base/variants left untouched. Full test suite: 784 pass, 1 known pre-existing screenshot source-digest failure, 1 network-gated skip. Vite build passed. Normal/soft dark/light actual OBS captures saved in existing capture folder. No push or production OBS restart.

- Soft Touch follow-up: cross-track gradients for recessed native fader grooves and accent inlays; inherited dimensions and disabled states retained. RED absent track styles, GREEN all three generator tests (166 palette generation), real OBS dark/light captures loaded without theme parse errors. Full suite unchanged: 784 passes, one pre-existing screenshot provenance failure, one network-gated skip. Two generated variants installed with previous versions backed up at /home/myrqyry/.cache/colorway-soft-track-backup.uPp2LB. No restart or push.

- Neumorphic base: OBS uses a single base ID per OVT, system-first lookup. Added distinct inherited OBT in themes/materials plus deterministic 166-variant family preserving original tokens/ancestry, and staged same-ID drop-in mode preserving unchanged OVTs with conservative surfaces. Radial raised faces, directional rims/pressed wells, fader inlays, checkbox rims and scrollbar handle shading; existing Soft Touch marker retained. 5/5 focused material tests pass; full suite 786 passes, one pre-existing catalog screenshot identity failure, one network skip; Vite build passes. Real isolated OBS32 dark/light and unchanged-OVT drop-in pass; first drop-in probe was shadowed by installed system Colorway and caught by marker check, corrected via isolated OBS_DATA_PATH. Evidence /tmp/cw-neumorphic-native.j3iOm2. Installed 167 uniquely named family files in user themes, byte-verified and preserved existing themes. No base replacement, no restart or push. Visual qualification limited to two Rosé Pine palettes and dark drop-in. Documentation and captures in docs/NEUMORPHIC.md.

- Neumorphic relief refinement: active pushbuttons use shaded accent depressions; checked tool buttons use inverted surface lighting; selected/idle tabs use separate material faces while retaining native underline and geometry. Generator attenuates gradients to keep exact original icon/text ink polarity at 4.5:1 across all five tested face roles and 166 palettes. RED absent tab material regression, GREEN 6/6 focused material tests, full suite 787 passes with the same pre-existing screenshot identity failure and one network skip. Native OBS dark/light/drop-in captures passed; separate Qt fixture exercised raised/pressed/checked/disabled and tabs with resolved native QSS (not a full plugin runtime check). Evidence /tmp/cw-neumorphic-native.AqyLG3. Updated existing installed material family only with previous versions backed up and all unrelated OBT/OVT bytes preserved. No restart or push; other palettes/platforms remain visually unqualified.

- Neumorphic panel refinement: raised group rims and recessed list/tree/table edges without changing dimensions or text/pattern backgrounds; selected idle rows reuse contrast-qualified accent faces. Scrollbar rails are recessed with cross-axis orientation and neutral handle hue independent of hover accent. RED absent panel/rail contract, GREEN 7/7 focused tests over all 166 palettes. Full suite 788 passes, known catalog screenshot identity failure, one network skip. Real isolated OBS32 dark/light/drop-in passed; before/after images inspected (subtle panel edge changes, not outer shadows). Evidence /tmp/cw-neumorphic-native.AzOrid; updated 167 installed family files with backup and original themes byte-preserved. No push or production restart; other platforms/palettes still not visually qualified.

- Material shape pass: consolidate existing Colorway M3 shape roles (4/8/9/12/16 logical px) and legacy border radius aliases; round dock title top edges, menu faces and list surfaces. Shared blocks copied from authored OBT into Neumorphic base so older installed parent works without palette edits. All 166 generated Neumorphic OVTs byte-identical to installed versions. RED missing role contract; GREEN 8/8 focused tests, full suite 789 passes, pre-existing screenshot identity failure and one network skip. Native OBS dark/light/drop-in and legacy system parent pass with resolved menu/title radius checks; evidence /tmp/cw-neumorphic-native.6JEM6a. Synced generated public base and installed two user OBTs with backup. Root-owned /usr/share/obs/obs-studio/themes/Colorway.obt intentionally unchanged and takes precedence for ordinary Colorway. Neumorphic separate base works against that parent. No push/restart. Other palettes and third-party custom painters not visually qualified.

- Appearance shape correction following actual Macchiato Rosewater Classic screenshot: RED actual OBS settings page both pixel checks failed (combo face top #2e3142 vs center #363a4f; split directional border and short radii at density buttons). Closed idle combobox uses shallow neutral-to-light shading and uniform input outline; other input wells and native focused/open/hover behavior retained. Independent density buttons use 12px radius and uniform idle/selected outline, no joined segments or height changes. GREEN 24/24 native OBS checks across all four densities in Macchiato Rosewater and Latte Blue with actual legacy system parent; both Classic captures inspected. Evidence /tmp/cw-appearance-final-native.log and /tmp/cw-appearance.82xPWw; native regression test checks both endcaps, dropdown face and actual density. 8/8 focused palette/material contracts pass. Updated authored/public base and generated material OBT; all 166 Neumorphic variants unchanged. User OBTs backed up and installed; system root-owned ordinary Colorway remains unchanged. No push/restart; open popup and other platforms not visually qualified. Known catalog provenance failure remains.

- Closed combo relief correction: prior flat upper face verified by native RED pixel check. Restore continuous highlight-to-neutral-to-shadow gradient using existing contrast-qualified well roles, no dark top band; idle closed selectors only. GREEN 32/32 native appearance checks across four densities and Macchiato Rosewater/Latte Blue; 8/8 focused material tests; known catalog screenshot identity failure persists. Installed only separate Neumorphic OBT, backed up, all 166 OVTs unchanged. Evidence /tmp/cw-combo-relief-final-native.log. No push/restart. Open popup and hover/focus face behavior unchanged.

- Neumorphic mixer state colors: generic material rules previously overrode native neutral mixer button faces and semantic borders (RED Qt glyph raster tests in Macchiato/Latte). Restore class-specific neutral surfaces and semantic mute/monitor/warning colors, with warning precedence including checked/pressed. 19/19 focused material/glyph contracts pass; native isolated OBS 21/21 mixer glyph-state checks plus 2/2 zoom per Macchiato Rosewater and Latte Blue. Evidence /tmp/cw-neumorphic-native.HoBOJt and /tmp/cw-mixer-native2.log. Native trace/capture harness now supports material mixer-only tests. Installed exact staged separate OBT, all 166 OVTs byte-identical, backup /home/myrqyry/.cache/colorway-mixer-state-backup.rc51zbvo. Existing screenshot identity failure persists; no change to authored palette values, ordinary base, or two-polarity neutral icon inventory. No restart or push.

## 2026-12-01 — FastNoise2 procedural surface patterns

Added three static periodic single-ink SVGs (Clouded Paper, Mineral Veins, Cellular Suede), generated by a pinned FastNoise2 authoring-only baker. 27 pattern catalog entries, public/package/companion mirrors synced. Stock and stack-protected strict-FP SDKs produce byte-identical tiles on Linux. 11 focused tests pass: native Qt 64-pixel tiling, LuaJIT recolor/strength, catalog parity. Actual Aftermarket surface-textures implementation accepts all three and composes layers (standalone Qt probe, not live OBS UI). Full suite 894 pass, 1 pre-existing screenshot source-identity failure, 1 skip; Vite build passed. No theme palette or active installed pattern changes. No runtime library dependency. Cross-platform generator identity and live OBS visual qualification remain open. See docs/SURFACE_TEXTURES.md.
