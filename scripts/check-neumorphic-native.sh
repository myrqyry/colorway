#!/usr/bin/env bash
# Native isolated OBS acceptance for both Neumorphic distribution modes.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(mktemp -d "${TMPDIR:-/tmp}/cw-neumorphic-native.XXXXXX")"
echo "Evidence: $root"
# OBS searches its system data directory before user themes. Supply an
# isolated system theme directory to test the exact staged base, even if
# another Colorway installation is present on the machine.
mkdir -p "$root/obs-data/themes"
export OBS_DATA_PATH="$root/obs-data/"
node scripts/neumorphic-base.mjs --output "$root/generated"
node scripts/neumorphic-base.mjs --drop-in --output "$root/drop-in"
c++ -shared -fPIC scripts/obs-screenshot-capture.cpp -o "$root/capture.so" $(pkg-config --cflags --libs Qt6Widgets) -ldl
c++ -shared -fPIC test/helpers/obs-qt-style-trace.cpp -o "$root/trace.so" $(pkg-config --cflags --libs Qt6Widgets) -ldl
/usr/bin/python3 -c 'import wave,sys; w=wave.open(sys.argv[1],"wb"); w.setparams((1,2,48000,0,"NONE","not compressed")); w.writeframes(bytes(96000)); w.close()' "$root/silence.wav"
modes=(dark light dropin)
if [[ -n "${NEUMORPHIC_LEGACY_BASE:-}" ]]; then modes+=(legacy); fi
for mode in "${modes[@]}"; do
 cfg="$root/$mode/config/obs-studio"
 mkdir -p "$cfg/themes" "$root/$mode/home" "$root/$mode/cache" "$root/$mode/data" "$root/$mode/runtime"
 chmod 700 "$root/$mode/runtime"
 cp themes/Colorway.obt themes/Colorway-RosePine-Love.ovt themes/Colorway-RosePineDawn-Pine.ovt "$cfg/themes/"
 cp -a icons patterns "$cfg/themes/"
 case "$mode" in
 dark|legacy) theme=com.myrqyry.Colorway.Neumorphic.RosePine.Love; expected='#191724';;
 light) theme=com.myrqyry.Colorway.Neumorphic.RosePineDawn.Pine; expected='#faf4ed';;
 dropin) theme=com.myrqyry.Colorway.RosePine.Love; expected='#191724';;
 esac
 if [ "$mode" = legacy ]; then cp "$NEUMORPHIC_LEGACY_BASE" "$cfg/themes/Colorway.obt"; fi
 if [ "$mode" = dropin ]; then
   cp "$root/drop-in/Colorway.obt" "$cfg/themes/Colorway.obt"
   cmp themes/Colorway-RosePine-Love.ovt "$cfg/themes/Colorway-RosePine-Love.ovt"
 else
   cp "$root/generated/"*.obt "$root/generated/"*RosePine-Love.ovt "$root/generated/"*RosePineDawn-Pine.ovt "$cfg/themes/"
 fi
 printf '[Appearance]\nTheme=%s\nFontScale=10\nDensity=1\n[General]\nFirstRun=true\nConfirmOnExit=false\n[Basic]\nConfigOnNewProfile=false\n' "$theme" > "$cfg/user.ini"
 (
 export HOME="$root/$mode/home" XDG_CONFIG_HOME="$root/$mode/config" XDG_CACHE_HOME="$root/$mode/cache" XDG_DATA_HOME="$root/$mode/data" XDG_RUNTIME_DIR="$root/$mode/runtime" QT_QPA_PLATFORM=xcb LIBGL_ALWAYS_SOFTWARE=1 QT_XCB_GL_INTEGRATION=none LP_NUM_THREADS=2
 timeout -k 5 35 xvfb-run -a -s '-screen 0 1280x960x24' env LD_PRELOAD="$root/trace.so:$root/capture.so" COLORWAY_QSS_CAPTURE="$root/$mode.qss" COLORWAY_SILENCE="$root/silence.wav" COLORWAY_SCREENSHOT="$root/$mode" COLORWAY_EXPECTED_COLOR="$expected" obs --multi --safe-mode --disable-missing-files-check >"$root/$mode.log" 2>&1
 )
 test -s "$root/$mode.png"
 grep -q 'colorway-soft-touch-v1' "$root/$mode.qss"
 ! grep -Ei 'Could not parse (application|stylesheet)|Invalid calc\(\)|missing ancestor|Loading theme .* failed' "$root/$mode.log"
 python3 - "$root/$mode.qss" "$mode" <<'PY'
from pathlib import Path
import re,sys
qss=Path(sys.argv[1]).read_text()
layer=qss.split('colorway-soft-touch-v1: shared Neumorphic material for Colorway.',1)[1]
assert 'qradialgradient' in layer and 'QSlider::groove' in layer
assert not re.search(r'var\(--[\w-]+\)',layer)
assert re.search(r'QMenu,\s*QMenu > QMenu\s*\{[^}]*border-radius:\s*12px',qss)
assert re.search(r'QDockWidget::title\s*\{[^}]*border-top-left-radius:\s*8px',qss)
if sys.argv[2]=='dropin':
    assert 'rgba(255, 255, 255, 0.26)' in layer
else:
    assert 'rgba(255, 255, 255, 0.26)' not in layer
PY
 echo "PASS native $mode $(cat "$root/$mode.json")"
done
