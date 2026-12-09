#!/usr/bin/env bash
# Exercise the exact downloaded archive with isolated native OBS, not a
# separately regenerated icon or theme fixture.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(mktemp -d "${TMPDIR:-/tmp}/cw-chromatic-native.XXXXXX")"
trap 'rm -rf "$root"' EXIT
mkdir -p "$root/obs-data/themes"
export OBS_DATA_PATH="$root/obs-data/"
c++ -shared -fPIC scripts/obs-screenshot-capture.cpp -o "$root/capture.so" $(pkg-config --cflags --libs Qt6Widgets) -ldl
c++ -shared -fPIC test/helpers/obs-qt-style-trace.cpp -o "$root/trace.so" $(pkg-config --cflags --libs Qt6Widgets) -ldl
python3 -c 'import wave,sys; w=wave.open(sys.argv[1],"wb"); w.setparams((1,2,48000,0,"NONE","not compressed")); w.writeframes(bytes(96000)); w.close()' "$root/silence.wav"
if [ "${COLORWAY_NATIVE_COLLECTION:-0}" = 1 ]; then
  node --input-type=module - "$root/collection.zip" <<'JS'
import {buildThemeCollection} from './src/theme-package.js';
import {readFileSync,writeFileSync} from 'node:fs';
const files=['Colorway-Monokai.ovt','Colorway-CatppuccinLatte-Teal.ovt','Colorway-DraculaRefined.ovt'];
const fetcher=async path=>new Response(readFileSync('public'+path));
writeFileSync(process.argv[2],await buildThemeCollection(files,fetcher,{chromatic:true,finish:process.env.COLORWAY_NATIVE_FINISH||'standard'}));
JS
  export COLORWAY_COLLECTION_ZIP="$root/collection.zip"
fi
for variant in Monokai CatppuccinLatte-Teal; do
  stage="$root/$variant"
  cfg="$stage/config/obs-studio"
  mkdir -p "$cfg/themes" "$stage/home" "$stage/cache" "$stage/data" "$stage/runtime"
  chmod 700 "$stage/runtime"
  node --input-type=module - "$variant" "$cfg" <<'JS'
import {buildThemePackage,buildCustomThemePackage} from './src/theme-package.js';
import {adaptColorwayImport} from './src/theme-workbench.js';
import {editPalette} from './src/palette-editor.js';
import {referenceCatalog,themeLayers} from './scripts/build-qt-reference-atlas.mjs';
import {parseOVT} from './src/theme-loader.js';
import {unzipSync,strFromU8} from 'fflate';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
const [, ,variant,cfg]=process.argv;
const file='Colorway-'+variant+'.ovt';
const fetcher=async path=>new Response(readFileSync('public'+path));
const finish=process.env.COLORWAY_NATIVE_FINISH || 'standard';
let bytes;
if(process.env.COLORWAY_COLLECTION_ZIP)bytes=readFileSync(process.env.COLORWAY_COLLECTION_ZIP);
else if(process.env.COLORWAY_NATIVE_CUSTOM==='1'){
  const layers=themeLayers(referenceCatalog(),file).map(t=>parseOVT(t.source));
  const parent=Object.assign({},...layers.map(t=>t.vars));
  const meta=layers.at(-1).meta;
  const assets=new Set(JSON.parse(readFileSync('public/theme-assets.json','utf8')));
  const custom=adaptColorwayImport({id:meta._id,name:'Custom native '+variant,
    dark:meta._dark,extendsId:meta._id,tokens:{'--primary':'#9c72c5'}},parent,assets);
  const edited=process.env.COLORWAY_NATIVE_EDITOR==='1'?editPalette(custom,parent,{'--primary':'#a879d0'},assets):custom;
  ({bytes}=await buildCustomThemePackage(edited,fetcher,{chromatic:true,finish}));
}else bytes=await buildThemePackage(file,true,fetcher,{chromatic:true,finish});
const entries=unzipSync(bytes);
for(const [path,bytes] of Object.entries(entries)) if(path.startsWith('themes/')){
  const dest=join(cfg,path); mkdirSync(dirname(dest),{recursive:true}); writeFileSync(dest,bytes);
}
const childPath=Object.keys(entries).find(p=>p.endsWith('-Chromatic.ovt') && (!process.env.COLORWAY_COLLECTION_ZIP || p.includes('-'+variant+'-Chromatic.ovt') || p.includes('-'+variant+'-Perceptual-Chromatic.ovt')));
const child=parseOVT(strFromU8(entries[childPath]));
writeFileSync(join(cfg,'user.ini'),'[Appearance]\nTheme='+child.meta._id+'\nFontScale=10\nDensity=1\n[General]\nFirstRun=true\nConfirmOnExit=false\n[Basic]\nConfigOnNewProfile=false\n');
JS
  case "$variant" in Monokai) expected='#272822';; *) expected='#eff1f5';; esac
  (
    export HOME="$stage/home" XDG_CONFIG_HOME="$stage/config" XDG_CACHE_HOME="$stage/cache" XDG_DATA_HOME="$stage/data" XDG_RUNTIME_DIR="$stage/runtime"
    export QT_QPA_PLATFORM=xcb LIBGL_ALWAYS_SOFTWARE=1 QT_XCB_GL_INTEGRATION=none LP_NUM_THREADS=2
    timeout -k 5 35 xvfb-run -a -s '-screen 0 1280x960x24' env LD_PRELOAD="$root/trace.so:$root/capture.so" COLORWAY_QSS_CAPTURE="$stage/native.qss" COLORWAY_SILENCE="$root/silence.wav" COLORWAY_SCREENSHOT="$stage/native" COLORWAY_EXPECTED_COLOR="$expected" obs --multi --safe-mode --disable-missing-files-check >"$stage/native.log" 2>&1
  )
  test -s "$stage/native.png"
  python3 - "$stage" "$cfg" <<'PY'
import re,sys
from pathlib import Path
stage,cfg=map(Path,sys.argv[1:])
qss=(stage/'native.qss').read_text()
paths=set(re.findall(r'url\(theme:(icons/colorway/[^)]+/chromatic/[^)]+\.svg)\)',qss))
assert paths, 'chromatic child did not reach native Qt'
import os
if os.getenv('COLORWAY_NATIVE_FINISH','standard')!='standard':
    assert 'colorway-soft-touch-v1' in qss and 'qlineargradient' in qss, 'material base missing'
for path in paths:
    file=cfg/'themes'/path
    assert file.is_file(), path
    ink=re.search(r'-([0-9a-f]{6})\.svg$',path).group(1)
    assert '#'+ink in file.read_text(),path
assert not re.search(r'var\(--[\w-]+\)',qss)
assert not re.search(r'Loading theme .* failed|Invalid calc\(\)|Maximum recursion levels hit|Could not parse (?:application|stylesheet)',(stage/'native.log').read_text(),re.I)
print('PASS native chromatic',stage.name,len(paths),'resolved unique recolored SVGs')
PY
done
