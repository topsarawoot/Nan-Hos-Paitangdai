"""หาเส้นที่สั้นที่สุดของด่าน Extra 2 (แวะครบทุกตึกทุกชั้นแล้วกลับจุดเริ่ม) พร้อมพิสูจน์ว่าไม่มีเส้นที่สั้นกว่า
ใช้: node draft/tools/tour22.js > /tmp/b22.json && python3 draft/tools/tour22.py /tmp/b22.json
นำผลไปใส่ในช่อง route ของด่าน Extra 2 ใน js/game/levels.js (ต้องทำใหม่ทุกครั้งที่แผนที่เปลี่ยน)"""
import json, sys
import numpy as np, networkx as nx
from scipy.optimize import milp, LinearConstraint, Bounds
from scipy.sparse import coo_matrix

d = json.load(open(sys.argv[1])); root = d['from']; arcs = []
for e in d['edges']: arcs += [(e['a'], e['b'], e['kind'], e['t']), (e['b'], e['a'], e['kind'], e['t'])]
n = len(arcs); c = np.array([a[3] for a in arcs]); gifts = {k: set(v) for k, v in d['gifts'].items() if root not in v}
rows = []
def row(cols, lo, hi=np.inf): rows.append((cols, lo, hi))
for v in d['ids']: row([(i, 1) for i, a in enumerate(arcs) if a[0] == v] + [(i, -1) for i, a in enumerate(arcs) if a[1] == v], 0, 0)
for g in gifts.values(): row([(i, 1) for i, a in enumerate(arcs) if a[1] in g and a[0] not in g], 1)
def solve(whole):
    r, k, v, lo, hi = [], [], [], [], []
    for i, (cols, a, b) in enumerate(rows):
        lo.append(a); hi.append(b)
        for j, w in cols: r.append(i); k.append(j); v.append(w)
    return milp(c, constraints=LinearConstraint(coo_matrix((v, (r, k)), shape=(len(rows), n)).tocsr(), lo, hi), bounds=Bounds(0, 1), integrality=np.full(n, int(whole)), options={'mip_rel_gap': 0})
def cuts(x):
    """ทุกชั้นต้องต่อถึงจุดเริ่ม: หาแนวตัดที่เส้นข้ามน้อยกว่า 1"""
    G = nx.DiGraph(); G.add_nodes_from(d['ids'])
    for i, a in enumerate(arcs):
        if x[i] > 1e-7: G.add_edge(a[0], a[1], capacity=(G[a[0]][a[1]]['capacity'] if G.has_edge(a[0], a[1]) else 0) + x[i])
    found = 0
    for name, g in gifts.items():
        H = G.copy()
        for v in g: H.add_edge(v, '#', capacity=9)
        f, (S, T) = nx.minimum_cut(H, root, '#')
        if f < 1 - 1e-6: row([(i, 1) for i, a in enumerate(arcs) if a[0] in S and a[1] not in S], 1); found += 1
    return found
whole = False
for step in range(400):
    q = solve(whole); k = cuts(q.x); print(step, 'เต็ม' if whole else 'ผ่อน', round(q.fun, 2), 'ตัดเพิ่ม', k, file=sys.stderr, flush=True)
    if not k:
        if whole: break
        whole = True
M = nx.MultiDiGraph()
for i, a in enumerate(arcs):
    if q.x[i] > .5: M.add_edge(a[0], a[1], kind=a[2])
M = M.subgraph(next(s for s in nx.weakly_connected_components(M) if root in s))
way = [[b, M[a][b][k]['kind'][0]] for a, b, k in nx.eulerian_circuit(M, root, keys=True)]
print('เวลาน้อยที่สุด', round(q.fun, 2), 'วินาที', len(way), 'ช่วง', 'ขอบล่าง', q.mip_dual_bound, file=sys.stderr)
print(json.dumps({'t': q.fun, 'route': way}))
