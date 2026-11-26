#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$(mktemp -d /tmp/cw-control-heights.XXXXXX)
echo "Evidence: $root"
g++ -std=c++17 -fPIC -shared test/helpers/control-height-probe.cpp -o "$root/probe.so" $(pkg-config --cflags --libs Qt6Widgets) -I/usr/include/obs -lobs -lobs-frontend-api
for case in 'DarkHorizon:DarkHorizon:10:-2' 'DarkHorizon:DarkHorizon:10:-3' 'DarkHorizon:DarkHorizon:10:-4' 'DarkHorizon:DarkHorizon:10:-5' 'CatppuccinLatte-Blue:CatppuccinLatte.Blue:14:-2'; do
 IFS=: read -r file id font density <<<"$case"
 home="$root/$file-$density"
 cfg="$home/.config/obs-studio"
 mkdir -p "$cfg/plugins/height-probe/bin/64bit" "$cfg/themes/icons"
 cp "$root/probe.so" "$cfg/plugins/height-probe/bin/64bit/height-probe.so"
 cp themes/Colorway.obt "themes/Colorway-$file.ovt" "$cfg/themes/"
 cp -a icons/colorway "$cfg/themes/icons/"
 cp -a patterns "$cfg/themes/"
 printf '[General]\nFirstRun=true\nConfirmOnExit=false\n[Appearance]\nTheme=com.myrqyry.Colorway.%s\nFontScale=%s\nDensity=%s\n' "$id" "$font" "$density" >"$cfg/user.ini"
 timeout 30s xvfb-run -a -s '-screen 0 1600x1000x24' env HOME="$home" XDG_CONFIG_HOME="$home/.config" XDG_CACHE_HOME="$home/.cache" XDG_DATA_HOME="$home/.local/share" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=2 obs --multi --disable-shutdown-check --no-updater >"$root/$file-$density.log" 2>&1
 grep -E 'HEIGHTCHECK|HEIGHTDETAIL' "$root/$file-$density.log" || true
 [[ $(grep -c 'HEIGHTCHECK .*=[1]$' "$root/$file-$density.log") == 5 ]]
 ! grep -q 'HEIGHTCHECK .*=[0]$' "$root/$file-$density.log"
 ! grep -Ei 'Invalid calc\(\)|Loading theme .* failed|Maximum recursion levels hit' "$root/$file-$density.log"
done

python3 - "$root" <<'PY2'
import re,sys
from pathlib import Path
previous=None
for density,name in [(-2,"Classic"),(-3,"Compact"),(-4,"Normal"),(-5,"Comfortable")]:
    log=(Path(sys.argv[1])/f"DarkHorizon-{density}.log").read_text()
    heights=[int(v) for v in re.findall(r"HEIGHTDETAIL .*? min=(\d+) actual=",log)]
    assert len(heights)>=12,heights
    if previous: assert len(heights)==len(previous) and all(a>b for a,b in zip(heights,previous)),(name,previous,heights)
    print(name, "minimum heights:", heights)
    previous=heights
PY2
