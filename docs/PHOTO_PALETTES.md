# Local photo palettes

In the real Appearance settings footer, **Import / photo** accepts ordinary
OVT files as before, or PNG, JPEG, WebP, GIF, AVIF and BMP images up to 25 MB
(browser decoder support applies). The photo is decoded locally, resized to
32×32, and closed after sampling. GIF uses its decoded still frame. There
is no photo upload or remote palette request. The normal local Colorway
parent assets are still loaded.

A bounded five-bit RGB histogram weights visible pixels by alpha, then
selects up to five population/diversity colors. The existing contrast-aware
role assignment and portable state repair create the theme; a flat-color
image adds one explicitly disclosed generated neutral contrast anchor.
The footer reports the sampled colors. The generated theme uses the same
visible preview and existing export commands as an imported theme.
Invalid images leave the active theme intact; request generations prevent
late results from replacing newer imports.

Verification: four palette unit tests, Vite build and
node scripts/check-photo-palette.mjs passed on a real Chromium PNG fixture:
known colors, actual generated preview/OVT download, no upload requests,
bad-file recovery and subsequent ordinary OVT import. The complete worktree
test suite also has two unrelated existing failures: screenshot source
identity and Neumorphic qradialgradient expectation while material/screenshot
edits are in progress. Those files were not changed by this feature.
