#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
THEME_FILES=("$SCRIPT_DIR/../themes"/*.ovt "$SCRIPT_DIR/../themes"/*.obt)
DEST_DIR="${1:-${XDG_CONFIG_HOME:-${HOME}/.config}/obs-studio/themes}"

mkdir -p "$DEST_DIR"

for theme in "${THEME_FILES[@]}"; do
  cp -v "$theme" "$DEST_DIR/"
done

mkdir -p "$DEST_DIR/icons/colorway" "$DEST_DIR/patterns"
cp -rv "$SCRIPT_DIR/../icons/colorway/mingcute" "$SCRIPT_DIR/../icons/colorway/plugins" "$DEST_DIR/icons/colorway/"
cp -v "$SCRIPT_DIR/../patterns/"*.svg "$DEST_DIR/patterns/"

echo "Done. Themes and assets copied to: $DEST_DIR"
if [[ "$(uname -s)" == Linux ]]; then
  FONT_DIR="${XDG_DATA_HOME:-${HOME}/.local/share}/fonts/colorway"
  mkdir -p "$FONT_DIR"
  cp -n "$SCRIPT_DIR/../fonts/BricolageGrotesqueVariable.ttf" "$SCRIPT_DIR/../fonts/OFL.txt" "$FONT_DIR/"
  if command -v fc-cache >/dev/null 2>&1; then
    fc-cache "$FONT_DIR"
  fi
  echo "User-local font available in: $FONT_DIR (restart OBS)."
else
  echo "Optional font: install fonts/BricolageGrotesqueVariable.ttf as an OS font, then restart OBS."
fi
