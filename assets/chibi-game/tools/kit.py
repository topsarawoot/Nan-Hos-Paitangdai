# ชุดเครื่องมือปั้นตัวละคร: รูปทรงจากฟังก์ชันระยะ (SDF) ผิวต่อเนียน ลายวาดจากพิกัดเดียวกับภาพต้นแบบ แล้วเขียนเป็น GLB
# หน่วยคือพิกเซลของภาพ Front.png ย่อ 0.9115 เท่า (ความสูงตัวราว 420-450) แกน x ไปขวาของภาพ, y ลงล่างตามภาพ, z ออกมาหาคนดู
import numpy as np, json, struct, io, math
from PIL import Image, ImageDraw, ImageFilter
from skimage import measure
import fast_simplification
INK = '#5a2630'; CX = [0]
V = lambda *a: np.array(a, float)
def rgb(c): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, k): a, b = rgb(a), rgb(b); return '#%02x%02x%02x' % tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))

# ---------- รูปทรง: ฟังก์ชันรับจุด (N,3) คืนระยะโดยประมาณ ----------
def ell(c, r, p=2., rot=None):  # ทรงรี ค่า p สูงขึ้นจะเหลี่ยมมนขึ้น
    c, r = V(*c), V(*r); R = euler(*rot) if rot else None
    def f(P):
        Q = P - c; Q = Q @ R if R is not None else Q; q = np.abs(Q) / r + 1e-9; s = (q ** p).sum(1); k = s ** (1 / p); g = np.sqrt(((q ** (p - 1) / r) ** 2).sum(1)) * s ** (1 / p - 1); return np.clip((k - 1) / np.maximum(g, 1e-6), -200, 400)
    f.box = (c - max(r) * 1.05, c + max(r) * 1.05) if rot else (c - r, c + r); return f
def euler(x, y, z):
    x, y, z = np.radians([x, y, z]); X = np.array([[1, 0, 0], [0, math.cos(x), -math.sin(x)], [0, math.sin(x), math.cos(x)]]); Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]]); Z = np.array([[math.cos(z), -math.sin(z), 0], [math.sin(z), math.cos(z), 0], [0, 0, 1]]); return Z @ Y @ X
def tube(pts, rad, flat=(1, 1, 1), k=0):  # เส้นหนาเปลี่ยนได้ ผ่านจุดด้วยเส้นโค้งเนียน
    pts = np.array(pts, float); n = len(pts); rad = np.array(rad if hasattr(rad, '__len__') else [rad] * n, float)
    if n > 2:
        from scipy.interpolate import PchipInterpolator, CubicSpline
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; T = np.linspace(0, t[-1], max(8, n * 4)); pts, rad = CubicSpline(t, pts)(T), PchipInterpolator(t, rad)(T)
    F = V(*flat)
    def f(P):
        d = np.full(len(P), 1e9)
        for a, b, ra, rb in zip(pts[:-1], pts[1:], rad[:-1], rad[1:]):
            A = (P - a) / F; D = (b - a) / F; h = np.clip((A @ D) / max(D @ D, 1e-9), 0, 1); d = np.minimum(d, np.linalg.norm(A - h[:, None] * D, axis=1) - (ra + (rb - ra) * h))
        return d
    m = rad.max() * max(flat); f.box = (pts.min(0) - m, pts.max(0) + m); return f
def lathe(sec, p=2.3, soft=6):  # ลำตัวหน้าตัดรี sec = [(y, ครึ่งกว้าง, ครึ่งลึก, z กลาง, x กลาง)]
    from scipy.interpolate import PchipInterpolator
    s = np.array([list(q) + [0] * (4 - len(q)) + ([CX[0]] if len(q) < 5 else []) for q in sec], float); I = [PchipInterpolator(s[:, 0], s[:, i]) for i in range(1, 5)]; y0, y1 = s[0, 0], s[-1, 0]
    def f(P):
        y = np.clip(P[:, 1], y0, y1); a, b, zc, xc = [i(y) for i in I]; q = (np.abs((P[:, 0] - xc) / a) ** p + np.abs((P[:, 2] - zc) / b) ** p + 1e-12) ** (1 / p); d = (q - 1) * np.minimum(a, b); return smax(d, np.maximum(y0 - P[:, 1], P[:, 1] - y1), soft)
    f.box = (V((s[:, 4] - s[:, 1]).min(), y0, (s[:, 3] - s[:, 2]).min()), V((s[:, 4] + s[:, 1]).max(), y1, (s[:, 3] + s[:, 2]).max())); return f
def torus(c, R, r, sy=1, rot=None):
    c = V(*c); M = euler(*rot) if rot else None
    def f(P): Q = P - c; Q = Q @ M if M is not None else Q; return np.hypot(np.hypot(Q[:, 0], Q[:, 1] / sy) - R, Q[:, 2]) - r
    f.box = (c - R * max(1, sy) - r, c + R * max(1, sy) + r); return f
def disc(c, axis, r, h, sz=1):  # แผ่นกลมหันตามแกน ใช้ทำปลายแขนเสื้อ
    c, a = V(*c), V(*axis) / np.linalg.norm(axis)
    def f(P): Q = P - c; t = Q @ a; R = Q - t[:, None] * a; R[:, 2] /= sz; return smax(np.linalg.norm(R, axis=1) - r, np.abs(t) - h, 2.5)
    f.box = (c - r - h, c + r + h); return f
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def U(*fs, k=6):
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = smin(d, g(P), k) if k else np.minimum(d, g(P))
        return d
    f.box = (np.min([g.box[0] for g in fs], 0), np.max([g.box[1] for g in fs], 0)); return f
def cut(a, *bs, k=5):
    def f(P):
        d = a(P)
        for b in bs: d = smax(d, -b(P), k)
        return d
    f.box = a.box; return f
def both(a, b, k=5): f = lambda P: smax(a(P), b(P), k); f.box = (np.maximum(a.box[0], b.box[0]), np.minimum(a.box[1], b.box[1])); return f
def grow(a, r): f = lambda P: a(P) - r; f.box = (a.box[0] - r, a.box[1] + r); return f
def curve2(pts, n=10, closed=False):  # เส้นโค้งเรียบผ่านจุด 2 มิติ (Catmull-Rom)
    p = np.array(pts, float); out = []; N = len(p); rng = range(N if closed else N - 1)
    for i in rng:
        a, b, c, d = [p[(j) % N] if closed else p[min(max(j, 0), N - 1)] for j in (i - 1, i, i + 1, i + 2)]
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out)
def prism(poly, z0, z1, curved=True, axis='z'):  # แท่งจากรูปหลายเหลี่ยม ใช้เจาะช่องหน้าใต้ผม
    q = curve2(poly, 6, True) if curved else np.array(poly, float); i, j, l = {'z': (0, 1, 2), 'x': (2, 1, 0)}[axis]
    def f(P):
        X, Y = P[:, i], P[:, j]; d = np.full(len(P), 1e18); s = np.zeros(len(P), bool)
        for a, b in zip(q, np.roll(q, -1, 0)):
            e = b - a; w0, w1 = X - a[0], Y - a[1]; t = np.clip((w0 * e[0] + w1 * e[1]) / max(e @ e, 1e-9), 0, 1); d = np.minimum(d, (w0 - e[0] * t) ** 2 + (w1 - e[1] * t) ** 2); c1 = (a[1] > Y) != (b[1] > Y); s ^= c1 & (X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
        return smax(np.sqrt(d) * np.where(s, -1, 1), np.maximum(z0 - P[:, l], P[:, l] - z1), 3)
    lo, hi = np.zeros(3), np.zeros(3); lo[i], hi[i] = q[:, 0].min(), q[:, 0].max(); lo[j], hi[j] = q[:, 1].min(), q[:, 1].max(); lo[l], hi[l] = z0, z1; f.box = (lo, hi); return f

def zat(f, x, y, z=220., back=False):  # ผิวด้านหน้า (หรือหลัง) ที่ตำแหน่ง x,y
    P = V(x, y, -z if back else z)[None]
    for _ in range(160): P[0, 2] += (1 if back else -1) * float(np.clip(f(P)[0], -4, 10)) * .7
    return float(P[0, 2])
def gingham(P, x0, y0, x1, y1, step, a, b):  # ลายตาราง
    for i in range(int((x1 - x0) / step) + 1):
        for j in range(int((y1 - y0) / step) + 1):
            k = (i % 2) + (j % 2); 
            if k: P.poly([(x0 + i * step, y0 + j * step), (x0 + (i + 1) * step + .3, y0 + j * step), (x0 + (i + 1) * step + .3, y0 + (j + 1) * step + .3), (x0 + i * step, y0 + (j + 1) * step + .3)], a if k == 2 else b)
# ---------- ผิวโครงตาข่าย ----------
def grad(f, P, e=.6):
    G = np.stack([f(P + d) - f(P - d) for d in np.eye(3) * e], 1); return G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)
QUAL = .76  # ลดจำนวนสามเหลี่ยมทั้งชุดให้เหมาะกับมือถือ
def mesh(f, tris=900, res=None):
    tris = max(60, int(tris * QUAL))
    lo, hi = f.box[0] - 5, f.box[1] + 5; h = res or max(1.1, (np.prod(hi - lo) / 260000) ** (1 / 3)); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); D = np.concatenate([f(P[i:i + 200000]) for i in range(0, len(P), 200000)]).reshape(n)
    v, t, _, _ = measure.marching_cubes(D, 0, spacing=(h, h, h)); v += lo; t = t[:, ::-1] if False else t
    if len(t) > tris: v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=tris)
    v = v.astype(float); N = grad(f, v)
    for _ in range(2): v -= N * np.clip(f(v), -2, 2)[:, None] * .8
    N = grad(f, v); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); flip = (c * N[t].mean(1)).sum(1) < 0; t = np.array(t, int); t[flip] = t[flip][:, ::-1]; return v, t, N

# ---------- ภาพลาย ----------
class Paint:  # วาดด้วยพิกัดภาพต้นแบบ
    SS = 3
    def __init__(s, box, scale, bg): s.x0, s.y0, s.x1, s.y1 = box; s.k = scale * s.SS; s.w, s.h = math.ceil((s.x1 - s.x0) * scale), math.ceil((s.y1 - s.y0) * scale); s.im = Image.new('RGBA', (s.w * s.SS, s.h * s.SS), rgb(bg) + (255,) if bg else (255, 235, 220, 0)); s.d = ImageDraw.Draw(s.im)
    def p(s, pts): return [((x - s.x0) * s.k, (y - s.y0) * s.k) for x, y in pts]
    def oval(s, x, y, rx, ry, c, rot=0): a = np.linspace(0, 2 * math.pi, 60, endpoint=False); r = math.radians(rot); X, Y = rx * np.cos(a), ry * np.sin(a); s.d.polygon(s.p(zip(x + X * math.cos(r) - Y * math.sin(r), y + X * math.sin(r) + Y * math.cos(r))), fill=c)
    def poly(s, pts, c, curved=False): s.d.polygon(s.p(curve2(pts, 10, True) if curved else pts), fill=c)
    def line(s, pts, w=2.6, c=INK, curved=True, closed=False):
        q = curve2(pts, 12, closed) if curved and len(pts) > 2 else np.array(pts, float); q = np.vstack([q, q[:1]]) if closed else q; P = s.p(q); s.d.line(P, fill=c, width=max(1, round(w * s.k)), joint='curve'); r = w * s.k / 2
        for x, y in (P[0], P[-1]): s.d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    def rrect(s, x0, y0, x1, y1, r, c=None, line=None, w=2.2): a, b = s.p([(x0, y0), (x1, y1)]); s.d.rounded_rectangle((*a, *b), r * s.k, fill=c, outline=line, width=round(w * s.k))
    def heart(s, x, y, r, c): t = np.linspace(0, 2 * math.pi, 80); s.d.polygon(s.p(zip(x + r * 16 * np.sin(t) ** 3 / 17, y - r * (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 17)), fill=c)
    def star(s, x, y, r, c, k=.36, n=4, rot=0): s.d.polygon(s.p([(x + (r if i % 2 == 0 else r * k) * math.sin(i * math.pi / n + rot), y - (r if i % 2 == 0 else r * k) * math.cos(i * math.pi / n + rot)) for i in range(n * 2)]), fill=c)
    def flower(s, x, y, r, c, mid, n=5, rot=0, line=None):
        for i in range(n): a = i * 2 * math.pi / n + rot; s.oval(x + math.sin(a) * r * .6, y - math.cos(a) * r * .6, r * .44, r * .44, c)
        s.oval(x, y, r * .5, r * .5, c); s.oval(x, y, r * .3, r * .3, mid)
    def soft(s, *a): pass  # แสงเงาฟุ้งย้ายไปอยู่ที่สีของจุดแล้ว (ดู Char.shadow) ลายจึงเป็นสีเรียบ ไฟล์เล็ก ไม่มีรอยขั้นสี
    def shade(s, *a): pass
    def out(s): return s.im.resize((s.w, s.h), Image.LANCZOS)

# ---------- ตัวละคร ----------
class Char:
    def __init__(s, id, cx, floor, top, zc=0, ink=INK, scale=1.55): CX[0] = cx; s.id, s.cx, s.floor, s.h, s.ink, s.k = id, cx, floor, floor - top, ink, scale; s.parts, s.joints, s.zc = [], {}, zc; s.joint('hip', None, (cx, floor - s.h * .2, 0)); s.meta = {}; s.view = (216, 466.7 - cx + 0)
    def joint(s, name, parent, at): s.joints[name] = (parent, V(*at))
    # paint = {'front': fn, 'back': fn, 'cyl': fn} วาดลาย / ink = ความหนาเส้นขอบ / sym = สร้างข้างซ้ายสะท้อนไปขวา
    def add(s, joint, f, color, tris=700, ink=1., paint=None, mirror=None, res=None, scale=None, box=None, face=None):
        v, t, N = mesh(f, tris, res); s.put(joint, v, t, N, color, ink, paint, scale, box, face); s.parts[-1]['f'] = f
        if mirror: q = v.copy(); q[:, 0] = 2 * s.cx - q[:, 0]; M = N.copy(); M[:, 0] *= -1; s.put(mirror, q, t[:, ::-1], M, color, ink, None, scale, None, face); g = lambda P: f(P * [-1, 1, 1] + [2 * s.cx, 0, 0]); g.box = (f.box[0] * [-1, 1, 1] + [2 * s.cx, 0, 0], f.box[1] * [-1, 1, 1] + [2 * s.cx, 0, 0]); g.box = (np.minimum(*g.box), np.maximum(*g.box)); s.parts[-1]['f'] = g
        return f
    def put(s, joint, v, t, N, color, ink=1., paint=None, scale=None, box=None, face=None): s.parts.append(dict(j=joint, v=v, t=t, n=N, c=color, ink=ink, paint=paint, k=scale or s.k, box=box, face=face))
    def decal(s, joint, face, f, box, fn, z=300, off=1.1, n=(9, 9), scale=None, snap=None):  # แผ่นลายแนบผิวหัว ใช้กับตาและปากที่เปลี่ยนสีหน้าได้
        x0, y0, x1, y1 = box; gx, gy = np.meshgrid(np.linspace(x0, x1, n[0]), np.linspace(y0, y1, n[1])); P = np.stack([gx.ravel(), gy.ravel(), np.full(gx.size, float(z))], 1)
        for _ in range(90): P[:, 2] -= np.clip(f(P), -6, 14) * .75
        N = grad(f, P); 
        if snap: P[:, 2] = np.maximum(P[:, 2], snap)
        P += N * off; t = []
        for j in range(n[1] - 1):
            for i in range(n[0] - 1): a = j * n[0] + i; t += [(a, a + n[0], a + 1), (a + 1, a + n[0], a + n[0] + 1)]
        t = np.array(t); c = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); fl = (c * N[t].mean(1)).sum(1) < 0; t[fl] = t[fl][:, ::-1]; s.parts.append(dict(j=joint, v=P, t=t, n=N, c=None, ink=0, paint={'front': fn}, k=scale or s.k * 1.5, box=box, face=face))

    def band(s, joint, at, axis, R, r=1.7, color=None, mirror=None, sz=1):  # เส้นตะเข็บเข้ม ตรงรอยต่อแขนเสื้อ ขอบถุงเท้า ฯลฯ
        a = V(*axis); a /= np.linalg.norm(a); b = np.cross(a, [0, 0, 1.]); b /= np.linalg.norm(b); c = np.cross(a, b); at = V(*at)
        n, m = 26, 5; v, N, t = [], [], []
        for i in range(n):
            q = i / n * 2 * math.pi; o = b * math.cos(q) + c * math.sin(q) * sz; o1 = o / np.linalg.norm(o)
            for j in range(m): w = j / m * 2 * math.pi; k = o1 * math.cos(w) + a * math.sin(w); v.append(at + o * R + k * r); N.append(k)
        for i in range(n):
            for j in range(m): p, q, x, y = i * m + j, ((i + 1) % n) * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m; t += [(p, q, x), (x, q, y)]
        v, N, t = np.array(v), np.array(N), np.array(t); cr = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); fl = (cr * N[t].mean(1)).sum(1) < 0; t[fl] = t[fl][:, ::-1]; s.put(joint, v, t, N, color or s.ink, 0)
        if mirror: q = v * [-1, 1, 1] + [2 * s.cx, 0, 0]; s.put(mirror, q, t[:, ::-1], N * [-1, 1, 1], color or s.ink, 0)
    def shadow(s):  # เงาในซอก คำนวณจากรูปทรงทุกชิ้น เก็บเป็นสีของจุด
        fs = [q['f'] for q in s.parts if q.get('f')]
        for q in s.parts:
            v, N = q['v'], q['n']; occ = np.zeros(len(v))
            if q['ink'] == 0 and q['c']: q['ao'] = occ; continue
            for h, w in ((7, .5), (20, .5)):
                P = v + N * h; d = np.full(len(v), float(h))
                for f in fs:
                    m = np.all((P > f.box[0] - h) & (P < f.box[1] + h), 1)
                    if m.any(): d[m] = np.minimum(d[m], f(P[m]))
                occ += w * np.clip(1 - d / h, 0, 1.)
            q['ao'] = np.clip(occ * .85 + .42 * np.clip(N[:, 1], 0, 1) ** 1.4, 0, 1) if q['c'] else occ * .3
    def build(s):
        s.shadow()
        # จัดหน้าลายลงแผ่นเดียว
        jobs, flat = [], {}
        for q in s.parts:
            q['reg'] = {}
            if q['paint'] is None: flat.setdefault(q['c'], None); continue
            for side, fn in q['paint'].items():
                if side == 'lim': continue
                if side == 'cyl': y0, y1 = q['v'][:, 1].min() - 1, q['v'][:, 1].max() + 1; b = (0, y0, 360, y1); k = q['k'] * .8
                else: b = q['box'] or (q['v'][:, 0].min() - 2, q['v'][:, 1].min() - 2, q['v'][:, 0].max() + 2, q['v'][:, 1].max() + 2); k = q['k'] * (.7 if side == 'back' else 1)
                P = Paint(b, k, q['c']); fn(P); q['reg'][side] = [P, None]; jobs.append((P.out(), q, side))
        for W in (512, 768, 1024, 1536, 2048):
            for H in sorted({W // 2, W}):
                x = y = row = 0; ok = True; place = []; y = 14
                for im, q, side in sorted(jobs, key=lambda j: -j[0].size[1]):
                    w, h = im.size[0] + 6, im.size[1] + 6
                    if x + w > W: x, y, row = 0, y + row, 0
                    if y + h > H or w > W: ok = False; break
                    place.append((im, q, side, x + 3, y + 3)); x += w; row = max(row, h)
                if ok: break
            if ok: break
        A = Image.new('RGBA', (W, H), rgb(s.ink) + (0,))
        for i, c in enumerate(flat): flat[c] = (i * 12 + 6, 6); ImageDraw.Draw(A).rectangle((i * 12, 0, i * 12 + 11, 11), fill=rgb(c) + (255,))
        for im, q, side, x, y in place:  # ขยายขอบกันสีข้างเคียงซึม
            e = Image.new('RGBA', (im.width + 6, im.height + 6)); e.paste(im.resize(e.size), (0, 0)); e.paste(im, (3, 3)); A.paste(e, (x - 3, y - 3)); q['reg'][side][1] = (x, y, im.width, im.height)
        s.size = (W, H); groups = {}
        for q in s.parts:
            v, t, N = q['v'], q['t'], np.c_[q['n'], q['ao']]; uv = np.zeros((len(v), 2))
            if not q['reg']: uv[:] = flat[q['c']]
            elif 'cyl' in q['reg']:
                P, (x, y, w, h) = q['reg']['cyl']; c = (v[:, 0].min() + v[:, 0].max()) / 2, (v[:, 2].min() + v[:, 2].max()) / 2; a = (np.degrees(np.arctan2(v[:, 0] - c[0], v[:, 2] - c[1])) + 180) ; T = t.reshape(-1); vv, nn, ang = v[T], N[T], a[T].reshape(-1, 3); far = ang.max(1) - ang.min(1) > 180; ang[far] = np.where(ang[far] < 180, ang[far] + 360, ang[far]); ang = np.minimum(ang, 360).reshape(-1); v, N, t = vv, nn, np.arange(len(T)).reshape(-1, 3); uv = np.stack([x + ang / 360 * w, y + (v[:, 1] - P.y0) / (P.y1 - P.y0) * h], 1)
            else:
                def flatuv(side, v): P, (x, y, w, h) = q['reg'][side]; return np.stack([x + np.clip((v[:, 0] - P.x0) / (P.x1 - P.x0), 0, 1) * w, y + np.clip((v[:, 1] - P.y0) / (P.y1 - P.y0), 0, 1) * h], 1)
                if 'back' in q['reg']:
                    fr = N[t].mean(1)[:, 2] >= q['paint'].get('lim', 0); vs, ns, us, ts, o = [], [], [], [], 0
                    for side, m in (('front', fr), ('back', ~fr)):
                        idx, inv = np.unique(t[m], return_inverse=True); vs.append(v[idx]); ns.append(N[idx]); us.append(flatuv(side, v[idx])); ts.append(inv.reshape(-1, 3) + o); o += len(idx)
                    v, N, uv, t = np.vstack(vs), np.vstack(ns), np.vstack(us), np.vstack(ts)
                else: uv = flatuv('front', v)
            groups.setdefault((q['j'], q['face'] or ''), []).append((v, t, N, uv / [W, H], np.full(len(v), q['ink'])))
        s.atlas = A; s.groups = {k: weld(*[np.concatenate(x) if i != 1 else np.vstack([tt + o for tt, o in zip(x, np.r_[0, np.cumsum([len(g[0]) for g in gs])[:-1]])]) for i, x in enumerate(zip(*gs))]) for k, gs in groups.items()}
        return s

    def glb(s, path):
        W = lambda p: (p - V(s.cx, s.floor, s.zc)) * V(1, -1, 1) / s.h; blob = bytearray(); views, acc, meshes, nodes = [], [], [], []
        def buf(b, target=None):
            while len(blob) % 4: blob.append(0)
            views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), **({'target': target} if target else {})}); blob.extend(b); return len(views) - 1
        def accs(a, comp, typ, target=None, norm=False, stride=None, **kw):
            b = a.tobytes(); i = buf(b, target)
            if stride: views[i]['byteStride'] = stride
            acc.append({'bufferView': i, 'componentType': comp, 'count': len(a), 'type': typ, **({'normalized': True} if norm else {}), **kw}); return len(acc) - 1
        ids = {}; tri = 0
        for n, (par, at) in s.joints.items(): ids[n] = len(nodes); nodes.append({'name': n, 'translation': [round(float(x), 5) for x in (W(at) - (W(s.joints[par][1]) if par else 0))], 'children': []}); 
        for n, (par, at) in s.joints.items():
            if par: nodes[ids[par]]['children'].append(ids[n])
        for (j, face), (v, t, N, uv, ink) in s.groups.items():
            p = W(v) - W(s.joints[j][1]); sc = float(np.abs(p).max()) * 1.0001; q = np.round(p / sc * 32767).astype(np.int16); q = np.c_[q, np.zeros(len(q), np.int16)]; ao = N[:, 3:]; N = N[:, :3]; col = np.round((1 - ao * [[.10, .22, .17]]) * 255).astype(np.uint8); col = np.c_[col, np.full(len(col), 255, np.uint8) if face not in ('', 'prop') else np.round(np.clip(ink, 0, 2) * 127).astype(np.uint8)];  # ช่องที่ 4 ของสี = ความหนาเส้นขอบ (วัสดุทึบจึงไม่มีผลกับโปรแกรมอื่น)
            nn = np.round((N * [1, -1, 1]) * 127).astype(np.int8); nn = np.c_[nn, np.zeros(len(nn), np.int8)]; u = np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)
            t = t[:, ::-1]; tri += len(t); lo, hi = q[:, :3].min(0).tolist(), q[:, :3].max(0).tolist()
            m = {'name': j + (face and '_' + face), 'primitives': [{'attributes': {'POSITION': accs(q, 5122, 'VEC3', 34962, True, 8, min=lo, max=hi), 'NORMAL': accs(nn, 5120, 'VEC3', 34962, True, 4), 'TEXCOORD_0': accs(u, 5123, 'VEC2', 34962, True), 'COLOR_0': accs(col, 5121, 'VEC4', 34962, True)}, 'indices': accs(t.astype(np.uint16).reshape(-1), 5123, 'SCALAR', 34963), 'material': 1 if face not in ('', 'prop') else 0}]}
            meshes.append(m); nodes.append({'name': m['name'] + '_mesh', 'mesh': len(meshes) - 1, 'scale': [sc] * 3}); nodes[ids[j]]['children'].append(len(nodes) - 1)
            if face not in ('', 'open', 'base'): nodes[-1]['extras'] = {'hidden': True}
        anims = s.clips(ids, nodes, accs); im = s.atlas.quantize(255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE); o = io.BytesIO(); im.save(o, 'PNG', optimize=True); s.png = len(o.getvalue()); iv = buf(o.getvalue())
        for n in nodes:
            if not n.get('children', 1): del n['children']
        s.meta.update(ink=s.ink, height=1, view=dict(f=s.cx, s=s.view[0], b=s.view[1], h=s.h, floor=s.floor)); J = {'asset': {'version': '2.0', 'generator': 'nan-chibi kit', 'extras': {'id': s.id}}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'name': s.id, 'nodes': [0], 'extras': s.meta}], 'nodes': nodes, 'meshes': meshes, 'accessors': acc, 'bufferViews': views, 'images': [{'bufferView': iv, 'mimeType': 'image/png'}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'textures': [{'source': 0, 'sampler': 0}],
            'materials': [{'name': 'skin', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .8}}, {'name': 'face', 'alphaMode': 'BLEND', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .8}}], 'animations': anims}
        while len(blob) % 4: blob.append(0)
        J['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(J, ensure_ascii=False, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); data = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob); open(path, 'wb').write(data)
        return dict(id=s.id, tris=tri, verts=int(sum(len(g[0]) for g in s.groups.values())), bytes=len(data), atlas=list(s.size), png=s.png, joints=len(s.joints))

    def clips(s, ids, nodes, accs):  # ท่าพื้นฐานฝังใน GLB: ยืน เดิน โบกมือ ดีใจ
        T = lambda n, f, d: (np.linspace(0, d, 17), n, f, d); q = lambda x=0, y=0, z=0: (lambda a, b, c: [math.sin(a) * math.cos(b) * math.cos(c) - math.cos(a) * math.sin(b) * math.sin(c), math.cos(a) * math.sin(b) * math.cos(c) + math.sin(a) * math.cos(b) * math.sin(c), math.cos(a) * math.cos(b) * math.sin(c) - math.sin(a) * math.sin(b) * math.cos(c), math.cos(a) * math.cos(b) * math.cos(c) + math.sin(a) * math.sin(b) * math.sin(c)])(x / 2, y / 2, z / 2); S = lambda t, k=1, o=0: math.sin(t * 2 * math.pi * k + o); sit = s.meta.get('kind') == 'sit'; four = s.meta.get('kind') == 'four'
        C = {'Idle': (2.4, {'head': lambda t: q(0, 0, .035 * S(t)), 'armL': lambda t: q(0, 0, .05 * S(t)), 'armR': lambda t: q(0, 0, -.05 * S(t)), 'tail': lambda t: q(0, .22 * S(t, 2), 0)}), 'Walk': (.7, {'legL': lambda t: q(.7 * S(t)), 'legR': lambda t: q(-.7 * S(t)), 'legBL': lambda t: q(-.7 * S(t)), 'legBR': lambda t: q(.7 * S(t)), 'armL': lambda t: q(-.7 * S(t) * (not four)), 'armR': lambda t: q(.7 * S(t) * (not four)), 'body': lambda t: q(0, 0, .05 * S(t)), 'tail': lambda t: q(0, .35 * S(t), 0)}), 'Wave': (1, {'armR': lambda t: q(0, 0, 2.2 + .35 * S(t, 2)), 'head': lambda t: q(0, 0, .08 * S(t))}), 'Cheer': (.8, {'armL': lambda t: q(0, 0, -2.3 + .15 * S(t, 2)), 'armR': lambda t: q(0, 0, 2.3 - .15 * S(t, 2)), 'body': lambda t: q(0, 0, .04 * S(t)), 'tail': lambda t: q(0, .5 * S(t, 2), 0)})}; out = []
        for name, (d, tr) in C.items():
            t = np.linspace(0, 1, 13); ti = accs((t * d).astype(np.float32), 5126, 'SCALAR', min=[0.], max=[float(np.float32(d))]); ch, sm = [], []
            for n, f in tr.items():
                if n not in ids or sit and n.startswith('leg'): continue
                sm.append({'input': ti, 'output': accs(np.array([f(x) for x in t], np.float32), 5126, 'VEC4')}); ch.append({'sampler': len(sm) - 1, 'target': {'node': ids[n], 'path': 'rotation'}})
            hop = {'Walk': .035, 'Cheer': .16}.get(name)
            if hop: b = np.array(nodes[ids['hip']]['translation']); sm.append({'input': ti, 'output': accs(np.array([b + [0, hop * abs(S(x, 1 if name == 'Walk' else .5 * 2)), 0] for x in t], np.float32), 5126, 'VEC3')}); ch.append({'sampler': len(sm) - 1, 'target': {'node': ids['hip'], 'path': 'translation'}})
            out.append({'name': name, 'channels': ch, 'samplers': sm})
        return out
def weld(v, t, N, uv, ink): # รวมจุดซ้ำ
    key = np.round(np.c_[v * 50, N * 40, uv * 4000, ink * 50]).astype(np.int64); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return v[i], inv.reshape(-1)[t], N[i], uv[i], ink[i]

# ---------- ใบหน้า (ใช้ร่วมกันทุกตัว ตามภาพต้นแบบ) ----------
def eye(P, x, y, rx=21, ry=25, ink='#4a1a1c', side=1, lash=False):
    P.oval(x, y, rx, ry, ink); P.oval(x, y + ry * .1, rx * .86, ry * .84, '#3a1114'); P.oval(x, y + ry * .52, rx * .66, ry * .42, '#7a4038'); P.oval(x, y + ry * .3, rx * .7, ry * .38, '#3a1114'); P.oval(x + rx * .12, y - ry * .42, rx * .42, ry * .36, '#ffffff'); P.star(x - rx * .3 * side, y + ry * .42, ry * .34, '#ffd98a', .34)
    if lash: P.line([(x - side * rx * .8, y - ry * .55), (x - side * rx * 1.25, y - ry * .85)], 2.6, ink); P.line([(x - side * rx * .93, y - ry * .2), (x - side * rx * 1.35, y - ry * .35)], 2.4, ink)
def cheek(P, x, y, r=15): P.oval(x, y, r, r * .74, '#ffb0ac'); [P.line([(x + d + 1.5, y - 3), (x + d - 1, y + 3)], 1.5, '#f58a8c') for d in (-4, 4)]
def smile(P, x, y, w=16, h=21, ink=INK, tongue='#f26d72'):  # ปากยิ้มอ้า
    P.poly([(x - w, y), (x - w * .55, y + 2), (x, y + 2.6), (x + w * .55, y + 2), (x + w, y), (x + w * .72, y + h * .66), (x, y + h), (x - w * .72, y + h * .66)], ink, True); P.poly([(x - w * .74, y + 4.6), (x, y + 6), (x + w * .74, y + 4.6), (x + w * .5, y + h * .62), (x, y + h * .84), (x - w * .5, y + h * .62)], '#c9444e', True); P.oval(x, y + h * .66, w * .46, h * .24, tongue)
def ww(P, x, y, w=9, ink=INK, k=3.): P.line([(x - w * 2, y - 2), (x - w * 1.5, y + w * .55), (x - w * .6, y + w * .5), (x, y - 2)], k, ink); P.line([(x + w * 2, y - 2), (x + w * 1.5, y + w * .55), (x + w * .6, y + w * .5), (x, y - 2)], k, ink)
def eyes(c, head, xs, y, rx=21, ry=25, lash=False, z=300, closed=False, ink='#4a1a1c'):  # ตาเปิด ตายิ้ม ตามึน เป็นชิ้นแยก
    for i, x in enumerate(xs):
        sd = 1 if i else -1; b = (x - rx * 1.5, y - ry * 1.22, x + rx * 1.5, y + ry * 1.22)
        c.decal('head', 'open', head, b, lambda P, x=x, sd=sd: eye(P, x, y, rx, ry, ink, 1 if i == 0 else -1, lash) if not closed else P.line([(x - rx, y + 5), (x - rx * .6, y - 5), (x, y - 9), (x + rx * .6, y - 5), (x + rx, y + 5)], 4.6, ink), z, n=(8, 8))
        c.decal('head', 'happy', head, b, lambda P, x=x: P.line([(x - rx, y + 6), (x - rx * .6, y - 5), (x, y - 9), (x + rx * .6, y - 5), (x + rx, y + 6)], 4.8, ink), z, n=(8, 8))
        c.decal('head', 'dizzy', head, b, lambda P, x=x: (P.line([(x - rx * .7, y - rx * .7), (x + rx * .7, y + rx * .7)], 5, ink), P.line([(x + rx * .7, y - rx * .7), (x - rx * .7, y + rx * .7)], 5, ink)), z, n=(8, 8))
