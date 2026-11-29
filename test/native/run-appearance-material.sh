#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$(mktemp -d /tmp/cw-appearance.XXXXXX)
echo "Evidence: $root"
mkdir -p "$root/obs-data/themes"
export OBS_DATA_PATH="$root/obs-data/"
g++ -std=c++17 -fPIC -shared test/helpers/appearance-material-probe.cpp -o "$root/probe.so" $(pkg-config --cflags --libs Qt6Widgets) -I/usr/include/obs -lobs -lobs-frontend-api
node scripts/neumorphic-base.mjs --output "$root/generated"
for variant in ${APPEAR_VARIANTS:-CatppuccinMacchiato-Rosewater}; do
id=${variant/-/.}
for density in ${APPEAR_DENSITIES:--2}; do
 home="$root/$variant-$density";cfg="$home/.config/obs-studio"
 mkdir -p "$cfg/plugins/appearance-probe/bin/64bit" "$cfg/themes"
 cp "$root/probe.so" "$cfg/plugins/appearance-probe/bin/64bit/appearance-probe.so"
 cp "${APPEAR_PARENT:-themes/Colorway.obt}" "$cfg/themes/Colorway.obt"
 cp "${APPEAR_BASE:-$root/generated/Colorway-Neumorphic.obt}" "$cfg/themes/Colorway-Neumorphic.obt"
 cp "$root/generated/Colorway-Neumorphic-$variant.ovt" "$cfg/themes/"
 cp -a icons patterns "$cfg/themes/"
 printf '[General]\nFirstRun=true\nConfirmOnExit=false\n[Appearance]\nTheme=com.myrqyry.Colorway.Neumorphic.%s\nFontScale=10\nDensity=%s\n' "$id" "$density" >"$cfg/user.ini"
 timeout 30s xvfb-run -a -s '-screen 0 1600x1000x24' env APPEAR_ROOT="$home" HOME="$home" XDG_CONFIG_HOME="$home/.config" XDG_CACHE_HOME="$home/.cache" XDG_DATA_HOME="$home/.local/share" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=2 obs --multi --disable-shutdown-check --no-updater >"$home/obs.log" 2>&1
 grep -E 'APPEARCHECK|APPEARDETAIL' "$home/obs.log"
 [[ $(grep -c 'APPEARCHECK .*=[1]$' "$home/obs.log") == 4 ]]
 ! grep -q 'APPEARCHECK .*=[0]$' "$home/obs.log"
done
done
