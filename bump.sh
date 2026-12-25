#!/bin/sh
# Update the cache version and entry pages on macOS and Linux.
set -eu
if [ -d src/app ]; then python3 build_app.py; python3 beta/eunsu_build.py; fi   # 조각 → app.js → 은수 베타
V=$(date +%s)
edit() {
  case "$(uname -s)" in
    Darwin|FreeBSD) sed -E -i '' "$@" ;;
    *) sed -E -i "$@" ;;
  esac
}
edit "s/const VERSION = \"bandup-[^\"]*\"/const VERSION = \"bandup-$V\"/" sw.js
for f in index.html start.html u/*/index.html u/*/beta/index.html; do
  [ -f "$f" ] || continue
  edit "s#(app\.js|style\.css)(\?v=[0-9]+)?\"#\1?v=$V\"#g" "$f"
done
echo "$V"
