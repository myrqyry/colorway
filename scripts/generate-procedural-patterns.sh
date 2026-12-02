#!/usr/bin/env bash
# Explicit authoring tool. Normal web/OBS builds use the checked-in tiles.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
sdk="$(realpath "${1:?provide the pinned FastNoise2 SDK directory}")"
mode="${2:---check}"
if [[ "$mode" != --check && "$mode" != --write ]]; then
  echo "Usage: $0 FASTNOISE2_SDK [--check|--write]" >&2; exit 2
fi
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/tiles"
clang++ -std=c++17 -O2 -fstack-protector-strong -I"$sdk/include" \
  "$repo/scripts/generate-procedural-patterns.cpp" "$sdk/lib/libFastNoise.a" -o "$work/baker"
"$work/baker" "$work/tiles"
for name in clouded-paper mineral-veins cellular-suede; do
  if [[ "$mode" == --write ]]; then
    cp "$work/tiles/$name.svg" "$repo/patterns/$name.svg"
  else
    cmp "$work/tiles/$name.svg" "$repo/patterns/$name.svg"
    echo "Byte-identical: $name.svg"
  fi
done
if [[ "$mode" == --write ]]; then
  echo "Run pnpm sync:themes and the tests before committing."
fi
