# Perceptual color operations

Colorway's generated photo/Lospec palettes use the dependency-free
`src/perceptual-color.js` module. It centralizes the existing OKLab/OKLCH
matrices and adds constant-lightness, constant-hue chroma reduction to
fit colors into SDR sRGB. This is not CSS Color 4 local-MINDE mapping,
wide-gamut color management, or a replacement for Qt's QColor.

- Opaque input is CSS #RRGGBB. The compositing API also accepts
  #RRGGBBAA (straight alpha), never Qt's #AARRGGBB ordering.
- Invalid hex or non-finite components throw. Lightness, negative
  chroma and interpolation fractions are bounded; hue wraps.
- Interpolation spaces are explicitly encoded sRGB, linear light and
  OKLab. Source-over compositing is explicit linear-light or encoded
  sRGB; fully transparent output is canonical transparent black.
- Out-of-gamut candidates reduce chroma before final byte quantization;
  neutral endpoint colors stay black/white. The mapped hue/lightness
  are subject to ordinary 8-bit quantization.
- Generated role assignment retains its contrast-fitted semantic ink
  and existing OBS token vocabulary. Curated OVTs, their mirrors,
  frozen comments, existing state-token interpolation and the offline
  companion's curated colors are untouched.
- Photo extraction keeps the bounded 32x32 alpha-weighted histogram
  and deterministic selection order. Diversity now measures squared
  Euclidean distance in cached OKLab coordinates of emitted swatches,
  instead of weighted squared encoded-RGB distance. Selection remains
  a heuristic, not a promise of photographic color fidelity.

Reference: [OKLab](https://bottosson.github.io/posts/oklab/).
The [Chromatic4cpp](https://github.com/DoooReyn/Chromatic4cpp) review
motivated explicit conversion/blend contracts; no upstream implementation
is vendored. Its all-transparent RGBA blend lacks a zero-alpha guard.

## Qualification

Focused Node tests: 20/20, including 216 RGB roundtrips, reference red,
six saturated gamut-fit cases, linear-light/encoded/OKLab interpolation,
zero-alpha/source-over and invalid-input regressions; generated roles
retain text and accent contrast. Photo-selection regression fails with
the old RGB metric and passes with OKLab.

Actual Chromium production bundle: local synthetic PNG import through the
Settings file input, active photo theme, computed contrast, pointer-clicked
Colorway OVT download and preview/export token equality. Existing export
and import smoke also passes. Vite build succeeds.

Full Node/Qt suite: 899 pass, one existing network skip, one failure.
The screenshot digest is stale from preceding commit e513c70 adding
three pattern SVGs; captureDigest hashes every SVG in patterns/, and
no capture-digest input was modified by the perceptual color changes.
The real screenshot catalog needs recapture, not a digest-only rewrite.
No live OBS installation or cross-plugin native/GPU parity claim.
