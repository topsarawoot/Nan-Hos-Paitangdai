#!/usr/bin/env bash
# เปิดแอปกับแผนที่ฉบับร่างที่ http://localhost:8140 (ไม่แตะ map.json ของเว็บจริง)
set -e
cd "$(dirname "$0")/.."
python3 draft/tools/mk.py
python3 draft/tools/walk.py
rm -rf .draft-site && mkdir .draft-site
cp -r sw.js index.html signs.html manifest.json js icons fonts vendor .draft-site/ && cp draft/map.json draft/walk.geojson .draft-site/
if [ -f draft/looks.json ]; then cp draft/looks.json .draft-site/; fi
cd .draft-site && exec python3 -m http.server "${1:-8140}"
