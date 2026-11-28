#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$(mktemp -d /tmp/cw-text-room.XXXXXX)
echo "Evidence: $root"
cfg="$root/home/.config/obs-studio"
mkdir -p "$cfg/plugins/text-probe/bin/64bit" "$cfg/themes/icons"
g++ -std=c++17 -fPIC -shared test/helpers/text-room-probe.cpp -o "$cfg/plugins/text-probe/bin/64bit/text-probe.so" $(pkg-config --cflags --libs Qt6Widgets) -I/usr/include/obs -lobs -lobs-frontend-api
cp "${COLORWAY_BASE:-themes/Colorway.obt}" "$cfg/themes/Colorway.obt"
cp themes/Colorway-RosePine-Pine.ovt "$cfg/themes/"
cp -a icons/colorway "$cfg/themes/icons/"
cp -a patterns "$cfg/themes/"
printf '[General]\nFirstRun=true\nConfirmOnExit=false\n[Appearance]\nTheme=com.myrqyry.Colorway.RosePine.Pine\nFontScale=10\nDensity=-2\n' >"$cfg/user.ini"
timeout 30s xvfb-run -a -s '-screen 0 1600x1000x24' env HOME="$root/home" XDG_CONFIG_HOME="$root/home/.config" XDG_CACHE_HOME="$root/home/.cache" XDG_DATA_HOME="$root/home/.local/share" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=2 PRESET_ROOT="$root" obs --multi --disable-shutdown-check --no-updater >"$root/obs.log" 2>&1
grep -E 'TEXTCHECK|TEXTDETAIL' "$root/obs.log" || true
[[ $(grep -c 'TEXTCHECK .*=[1]$' "$root/obs.log") == 6 ]]
! grep -q 'TEXTCHECK .*=[0]$' "$root/obs.log"
