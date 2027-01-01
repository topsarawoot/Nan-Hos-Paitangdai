"""สร้างรายการจุดและแผนที่ของหน้าสำรวจ GPS (lab/survey) จาก draft/map.json กับ draft/geo.json
ใช้: python3 draft/tools/survey.py   รันใหม่ทุกครั้งที่แผนที่เปลี่ยน หรือวัดจุดเพิ่มแล้ว (แก้ DONE / REDO ด้านล่าง)"""
import json, math, re
from pathlib import Path

root = Path(__file__).resolve().parents[2]; out = root / 'lab/survey'
m = json.loads((root / 'draft/map.json').read_text()); geo = json.loads((root / 'draft/geo.json').read_text())
N = {n['id']: n for n in m['nodes']}
NEAR = 10   # จุดที่ห่างกันไม่เกินนี้ GPS แยกไม่ออก รวมเป็นจุดเดียว
DONE = set('C1-GATE E-GATE E1-ER E1-J G-E G-L G-R G-W G-Y H1-DOOR H2-DOOR I1-MAIN I1-RT J1-DOOR K-FOR K-GATE K-J K-LC K-RD K-RW N-B N-BUD N-DJ N-SH1 N-SH2 N-U N-XJ N1-W O-AMZ O-GATE O-LN O1-DOOR P1-DOOR R1-EX S1-EF S1-OUT T1-DOOR V1-DOOR W-PR W-RD W-X Y1-DOOR'.split())  # วัดแล้ว 2 รอบ 1-2 ม.ค. 2570 ใช้ได้ (N-SH2 สองรอบตรงกัน แต่ห่างจากแผนที่ 27 ม. ผู้ใช้ยืนยัน 2 ม.ค. 2570 ว่าร้านอยู่ตรงข้ามราษฎร์อนุรักษ์พอดี ตรงกับแผนที่ จึงไม่ย้ายตาม GPS)
REDO = {'B1-S': 'ครั้งก่อนได้ค่าไปทางอาคารจอดรถ ห่างไป\u00a023\u00a0ม. ยืนให้พ้นซุ้มไม้แล้ววัดอีกครั้ง'}
CARE = {'K-EQ': 'ยังไม่ยืนยันว่าศูนย์ยืมอุปกรณ์อยู่ตรงนี้ ดูป้ายก่อน', 'C1-GATE': 'ทางเข้ารถ อย่ายืนในช่องรถ', 'E-GATE': 'ทางเข้ารถฉุกเฉิน อย่ายืนขวางทาง', 'E-DROP': 'อย่ายืนขวางทางรถฉุกเฉิน', 'E-W': 'อย่ายืนขวางทางรถฉุกเฉิน'}

real = [b for b in m['buildings'] if not b.get('future') and not b.get('hidden') and not b.get('walkway')]
plates = lambda b: b['plates'].get('1') or b['plates']['*']
deep = lambda n: max(min(n['x'] - x, x + w - n['x'], n['y'] - y, y + d - n['y']) for b in real for x, y, w, d in plates(b))
far = lambda a, b: math.hypot(a['x'] - b['x'], a['y'] - b['y'])
primary = {k for e in m['edges'] if e.get('outdoor') for k in (e['from'], e['to'])}
door = lambda n: n['type'] == 'entry' or bool(re.search('DOOR|GATE|MAIN', n['id']))
old = {k for g in json.loads((root / 'draft/tools/survey-zones.json').read_text()) for k in g}   # 132 จุดของรอบแรก
pool = [N[k] for k in old if k in N and k not in ('W-PO', 'N-UC', 'U1-W') and (k in DONE or k in REDO or k in primary or deep(N[k]) <= 1.5)]   # จุดลึกในตึก GPS ใช้ไม่ได้ ตัดออก
pool.sort(key=lambda n: (n['id'] not in DONE, n['id'] not in REDO, n['id'] not in primary, not door(n), deep(n), n['id']))
keep = []
for n in pool:
    host = None if n['id'] in DONE or n['id'] in REDO else min((q for q in keep if far(n, q['n']) <= NEAR), key=lambda q: far(n, q['n']), default=None)
    host['with'].append(n['name_th']) if host else keep.append({'n': n, 'with': []})
# ควรวัด = จุดที่ต้องวัดใหม่ กับย่านที่ยังไม่มีจุดดีในระยะ 30 ม. โดยเว้นกันอย่างน้อย 20 ม.
need = [q['n'] for q in keep if q['n']['id'] in REDO]
for q in sorted(keep, key=lambda q: -min(far(q['n'], N[k]) for k in DONE)):
    n = q['n']
    if n['id'] not in DONE and n not in need and min(far(n, N[k]) for k in DONE) > 30 and all(far(n, k) > 20 for k in need): need.append(n)
ids = {n['id'] for n in need}; r1 = lambda v: round(v, 1)
clean = lambda s: s.replace('\u2060', '')
points = [{'id': q['n']['id'], 'name': clean(q['n']['name_th']), 'x': q['n']['x'], 'y': q['n']['y'], **({'done': 1} if q['n']['id'] in DONE else {}), **({'need': 1} if q['n']['id'] in ids else {}), **({'with': [clean(w) for w in q['with']]} if q['with'] else {}), **({'tip': REDO.get(q['n']['id']) or CARE[q['n']['id']]} if q['n']['id'] in REDO or q['n']['id'] in CARE else {})} for q in keep]
ground = lambda k: N[k].get('floor') == 1 and N[k].get('x') is not None
ways = [[r1(N[e[a]][c]) for a in ('from', 'to') for c in 'xy'] for e in m['edges'] if e['kind'] == 'walk' and ground(e['from']) and ground(e['to'])]
marks = [[clean(t), N[k]['x'], N[k]['y']] for k, t in {'E-GATE': 'ประตู 1', 'K-GATE': 'ประตู รพ. 5', 'O-GATE': 'ประตูหน้า', 'O-AMZ': 'Café Amazon', 'N-CAFE': 'กาแฟฮักน่าน', 'N-BUD': 'หอพระ', 'S1-ATM': 'ATM', 'N-SHOP': 'ร้านสวัสดิการ', 'N-SH1': 'ร้านสวัสดิการ', 'G-E': 'ป้อมยาม'}.items()]
plan = {'geo': {k: geo[k] for k in ('lat0', 'lon0', 'bearing', 'kx', 'ky')}, 'points': points, 'ways': ways, 'marks': marks, 'roads': m['site']['roads'], 'lawns': m['site']['lawns'],
        'buildings': [{'name': clean(b.get('short_th') or b['name_th']), 'side': bool(b.get('context')), 'p': [[r1(v) for v in p] for p in plates(b)]} for b in real]}
(out / 'plan.js').write_text('// สร้างโดย draft/tools/survey.py อย่าแก้ด้วยมือ พิกัดในแผนที่เป็นเมตร\nconst PLAN = ' + json.dumps(plan, ensure_ascii=False, separators=(',', ':')) + ';\n')
todo = [p for p in points if not p.get('done')]
rows = lambda P: '\n'.join(f"- [ ] `{p['id']}` {p['name']}" + (f" (รวม {', '.join(p['with'])})" if p.get('with') else '') for p in P)
(out / 'README.md').write_text(f"""# หน้าสำรวจ GPS

แผนที่เต็มจอ มีจุดสีน้ำเงินบอกว่าตอนนี้ยืนอยู่ตรงไหน เดินเข้าใกล้จุดไหน แอปเลือกจุดนั้นให้เอง ยืนนิ่งแล้วกดวัด

- รอบแรกมี 132 จุด ตอนนี้เหลือ {len(todo)} จุด เป็นจุดที่ควรวัด {len(ids)} จุด วัดแล้วใช้ได้ {len(points) - len(todo)} จุด
- จุดที่ห่างกันไม่เกิน {NEAR} ม. รวมเป็นจุดเดียว เพราะ GPS แยกไม่ออก จุดลึกในตึกตัดออก เพราะ GPS ใช้ไม่ได้
- วัดเสร็จแล้วค่าห่างจากแผนที่เกิน 25 ม. แอปเตือนทันทีว่าอาจยืนผิดจุด
- จุดที่ยืนยันแล้วเก็บในเครื่องนี้เท่านั้น ไม่เก็บเวลา ไม่เก็บเส้นทางเดิน ไม่ส่งออกไปไหน กดดาวน์โหลดเป็น GeoJSON
- ต้องเปิดผ่าน HTTPS จึงจะใช้ตำแหน่งได้

ทดสอบ: `node draft/tests/survey.js` และ `node draft/tests/survey-ui.js`

## ควรวัด

{rows([p for p in todo if p.get('need')])}

## ถ้ามีเวลา

{rows([p for p in todo if not p.get('need')])}
""")
print('จุดเดิม', len(old), 'เหลือ', len(todo), 'ควรวัด', len(ids), [n['id'] for n in need], 'วัดแล้ว', len(points) - len(todo))
