#!/bin/bash
# สร้างแผนที่จากสคริปต์ แล้ววางไฟล์ที่เว็บจริงใช้ไว้ที่ราก (GitHub Pages เสิร์ฟจากราก main)
# ใช้: bash draft/release.sh        ตรวจอย่างเดียวว่าไฟล์ที่รากตรงกับใน draft: bash draft/release.sh check
set -e
cd "$(dirname "$0")/.."
same() { for f in map.json walk.geojson looks.json; do cmp "draft/$f" "$f"; done; }
if [ "$1" = check ]; then same; echo "ไฟล์ที่รากตรงกับ draft"; exit; fi
python3 draft/tools/mk.py | tail -1        # จุด เส้นทาง ตึก -> draft/map.json (เรียก geo.py และ campus.py ให้เอง)
python3 draft/tools/walk.py >/dev/null     # พื้นที่เดินได้ -> draft/walk.geojson
python3 draft/tools/survey.py              # หน้าสำรวจ GPS -> lab/survey/plan.js
python3 draft/tools/plans.py | tail -1     # ผังห้องแผนที่ 2 มิติ -> plans.json
for f in map.json walk.geojson looks.json; do cp "draft/$f" "$f"; done
same; echo "เสร็จแล้ว: เปลี่ยน VERSION ใน sw.js ทุกครั้งก่อนขึ้นเว็บ"
