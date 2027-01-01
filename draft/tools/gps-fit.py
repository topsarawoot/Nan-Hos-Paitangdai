"""เทียบไฟล์สำรวจ GPS (จาก lab/survey) กับแผนที่ร่าง แล้วเขียนค่าแปลงพิกัดลง draft/geo.json
ใช้: python3 draft/tools/gps-fit.py รอบแรก.geojson รอบสอง.json ...   (ไฟล์สำรวจดิบไม่เก็บไว้ในโครงการ)
จุดที่วัดหลายรอบใช้ค่าเฉลี่ย แต่ถ้าสองรอบห่างกันเกิน 25 ม. ใช้รอบหลัง เพราะรอบก่อนยืนผิดจุด
ระยะในแผนที่เป็นเมตร จึงล็อกขนาด 1:1 หาเฉพาะการหมุนและตำแหน่ง จุดที่เพี้ยนเกิน 25 ม. ไม่นำมาคิด"""
import json, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FAR = 25

def fit(P, G, lock=True, c=8):
    w = np.ones(len(P))
    for _ in range(80):
        q = w / w.sum(); a = q @ P; b = q @ G; p = P - a; g = G - b
        U, S, V = np.linalg.svd((p * q[:, None]).T @ g); d = np.sign(np.linalg.det(V.T @ U.T)); R = V.T @ np.diag([1, d]) @ U.T
        s = 1 if lock else (S * [1, d]).sum() / (q[:, None] * p * p).sum(); t = b - s * R @ a
        r = np.linalg.norm(G - (s * (R @ P.T).T + t), axis=1); w = 1 / (1 + (r / c) ** 2)
    return s, R, t, r

def merge(paths):
    got = {}
    for p in paths:
        for f in json.loads(Path(p).read_text())['features']:
            k = f['properties']['id']; c = np.array(f['geometry']['coordinates'][:2]); was = got.get(k, [])
            if was and np.linalg.norm((np.mean(was, 0) - c) * [105380, 110652]) > FAR: was = []
            got[k] = was + [c]
    return {k: np.mean(v, 0) for k, v in got.items()}

def main(*paths):
    nodes = {n['id']: n for n in json.loads((ROOT / 'map.json').read_text())['nodes']}
    F = {k: c for k, c in merge(paths).items() if k in nodes}; ids = list(F)
    L = np.array([F[k] for k in ids]); lon, lat = L.mean(0).round(5); kx, ky = 111319.5 * np.cos(np.radians(lat)), 110652.0
    G = (L - [lon, lat]) * [kx, ky]; P = np.array([[nodes[i]['x'], -nodes[i]['y']] for i in ids], float)
    _, _, _, r = fit(P, G); ok = r <= FAR; free = fit(P[ok], G[ok], False)[0]; _, R, t, _ = fit(P[ok], G[ok]); r = np.linalg.norm(G - ((R @ P.T).T + t), axis=1)
    loo = [np.linalg.norm(G[k] - (lambda m: m[1] @ P[k] + m[2])(fit(P[[i for i in np.flatnonzero(ok) if i != k]], G[[i for i in np.flatnonzero(ok) if i != k]]))) for k in np.flatnonzero(ok)]
    turn = -np.degrees(np.arctan2(R[1, 0], R[0, 0])); o = t / [kx, ky] + [lon, lat]
    out = {'note': 'แผนที่ (x ขวา, y ลง, เมตร) → พิกัดจริง: e = x cos b - y sin b · n = -x sin b - y cos b (b = bearing) แล้ว lon = lon0 + e/kx · lat = lat0 + n/ky',
           'lat0': round(float(o[1]), 7), 'lon0': round(float(o[0]), 7), 'bearing': round(float(turn), 2), 'kx': round(float(kx), 1), 'ky': ky, 'points': int(ok.sum()), 'median_m': round(float(np.median(loo)), 1), 'p90_m': round(float(np.percentile(loo, 90)), 1), 'scale_check': round(float(free), 3), 'use': 'กลางแจ้งเท่านั้น บอกได้แค่ย่านใกล้เคียง ห้ามใช้ชี้ประตูหรือชั้น'}
    b = np.radians(out['bearing']); x, y = P[:, 0], -P[:, 1]; n = -x * np.sin(b) - y * np.cos(b); e = x * np.cos(b) - y * np.sin(b)
    assert np.abs(np.c_[e, n] - (R @ P.T).T).max() < .2, 'สูตรในหมายเหตุไม่ตรง'
    (ROOT / 'geo.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n'); print(json.dumps(out, ensure_ascii=False, indent=1))
    for k in np.argsort(-r): print(f"{r[k]:5.1f} ม. {'' if ok[k] else 'ไม่นำมาคิด '}{ids[k]} {nodes[ids[k]]['name_th']}")
    return ids, P, (R.T @ (G - t).T).T, ok, nodes

if __name__ == '__main__': main(*sys.argv[1:])
