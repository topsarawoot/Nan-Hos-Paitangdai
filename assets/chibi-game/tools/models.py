from kit import *
import sys, os
M = {}
def model(id): return lambda f: M.setdefault(id, f)
W = '#fffafc'
SIDE = lambda d: [(-34, 330), (-37, 215 + d), (-28, 196 + d), (-8, 196 + d), (8, 176 + d), (42, 153 + d), (76, 160 + d), (300, 168 + d), (300, 330)]
NO = lambda *a: None

# ---------- คนยืนสองขา ----------
def human(c, chin, skin, z0=0, eye_y=70, face=None, ears=True, closed=False, lash=False, brows=None, blush='#ffc3a4', mouth=True, k=1., ky=1., er=(21, 25), ex=None):
    cx = c.cx; c.joint('body', 'hip', (cx, chin + 112, 0)); c.joint('head', 'body', (cx, chin - 4, -4)); y = chin - 84 * ky; ex = ex or 45 * k
    skull = ell((cx, y, 0), (101 * k, 87 * ky, 93 * (.5 + k / 2)), 2.45); H = U(skull, *([ell((cx + s * 104 * k, chin - 40, -16), (17, 21, 11)) for s in (-1, 1)] if ears else []), k=5)
    def front(P):
        P.soft(cx, chin + 2, 90, 14, mix(skin, '#f0905c', .55), 110, 7)
        for s in (-1, 1):
            if ears: P.oval(cx + s * (104 * k + 2), chin - 39, 8, 12, blush)
            cheek(P, cx + s * 62 * k, chin - 35, 15 * (.4 + .6 * k))
        P.oval(cx, chin - 52, 3.4, 2.6, mix(skin, '#e06a48', .6))
        if brows:
            for s in (-1, 1): P.line([(cx + s * (ex + 13), chin - eye_y - 33), (cx + s * ex, chin - eye_y - 39), (cx + s * (ex - 13), chin - eye_y - 34)], *brows)
        if mouth: smile(P, cx, chin - 43)
        if face: face(P)
    c.add('head', H, skin, 1500, paint={'front': front, 'back': lambda P: None})
    eyes(c, skull, (cx - ex, cx + ex), chin - eye_y, *er, lash, closed=closed); c.skull = skull; return skull
def hair(c, col, vol, window, side, extra=(), front=None, back=None, z0=14, tris=2200, k=5, clip=None):  # ผม: ก้อนใหญ่ เจาะช่องหน้า เว้นหู เติมปอย
    f = cut(vol, prism(window, z0, 300), *([prism(side, -300 + c.cx, 300 + c.cx, False, 'x')] if side else []), k=k); f = U(f, *extra, k=4) if extra else f; f = cut(f, *clip, k=2) if clip else f; dk = mix(col, '#2a0d14', .45)
    c.add('head', f, col, tris, paint={'front': lambda P: (P.shade(mix(col, '#2a0d14', .5), 0, .25), front and front(P, dk)), 'back': lambda P: (P.shade(mix(col, '#2a0d14', .5), 0, .25), back and back(P, dk))}); return f
def shine(P, pts, col): [P.oval(x, y, rx, ry, col, r) for x, y, rx, ry, r in pts]
def arms(c, sh, el, hand, sleeve, skin, r=(19, 24), hr=(17, 20), cuff=None, drop=.62):
    for s, n in ((-1, 'armL'), (1, 'armR')): c.joint(n, 'body', (c.cx + s * sh[0], sh[1], sh[2]))
    m = lambda p: (c.cx - p[0], p[1], p[2]); a, b, h = map(m, (sh, el, hand)); c.add('armL', tube([a, b], r), sleeve, 420, mirror='armR'); q = tuple(b[i] * (1 - drop + .3) + a[i] * (drop - .3) for i in range(3)); c.add('armL', tube([q, h], hr), skin, 420, mirror='armR')
    u0 = V(*b) - V(*a); u0 /= np.linalg.norm(u0); c.band('armL', V(*b) + u0 * r[1] * .52, u0, r[1] * .87, 1.7, mirror='armR')
    if cuff: u = V(*b) - V(*a); u /= np.linalg.norm(u); e = V(*b) + u * (r[1] * .55); g = V(*b) + u * (r[1] * .55 - 7); c.add('armL', tube([tuple(g), tuple(e)], r[1] * .93), cuff, 360, mirror='armR')
def legs(c, x, top, ankle, floor, r, rz, leg, shoe, foot=(30, 17, 41), fz=6, sock=None, zc=0, taper=1.):
    for s, n in ((-1, 'legL'), (1, 'legR')): c.joint(n, 'hip', (c.cx + s * x, top + 6, zc))
    X = c.cx - x; c.add('legL', lathe([(top, r, rz, zc, X), (ankle + 6, r * taper, rz * taper, zc, X)], 2.4, 5), leg, 360, mirror='legR')
    if sock: c.add('legL', lathe([(sock[0], r * taper * 1.02, rz * taper * 1.02, zc, X), (ankle + 6, r * taper * 1.03, rz * taper * 1.03, zc, X)], 2.4, 4), sock[1], 300, ink=.6, mirror='legR')
    c.band('legL', (X, floor - foot[1] * 1.62, zc), (0, 1, 0), r * taper + .4, 1.5, mirror='legR', sz=rz / r)
    c.add('legL', both(ell((X - 2, floor - foot[1] + 1, fz), (foot[0], foot[1] + 2, foot[2]), 2.7), ell((X, floor - 100, 0), (300, 100, 300), 8), 3), shoe, 420, mirror='legR')
def glasses(c, xs, y, r, col, tr=3.6):
    for x in xs:
        z = 100.; P = V(x, y, 0)[None].repeat(200, 0); P[:, 2] = np.linspace(0, 160, 200); z = P[np.argmin(np.abs(c.skull(P))), 2] + 5; sg = 1 if x > c.cx else -1; c.add('head', torus((x, y, z), r, tr, rot=(0, sg * 13, 0)), col, 700, ink=.45); c.add('head', tube([(x + sg * (r - 1), y - 2, z - 9), (x + sg * (r + 14), y - 3, z - 36), (c.cx + sg * 106, y + 2, -8)], tr * .85), col, 160, ink=.45)
    c.add('head', tube([(xs[0] + r - 2, y - 3, z + 1), (c.cx, y - 7, z + 5), (xs[1] - r + 2, y - 3, z + 1)], tr * .85), col, 120, ink=.45)

@model('01_Doctor')
def doctor():
    c = Char('01_Doctor', 274, 436, 18); c.view = (216, 191); S = '#ffe0c6'; HR = '#9c5638'; TE = '#88dfd0'; BL = '#4a8fe0'; human(c, 250, S, brows=None)
    def fr(P, d):
        shine(P, [(207, 82, 14, 10, -28), (231, 87, 7.5, 6, -20), (366, 97, 7, 9, -35)], '#d79a78'); P.line([(228, 104), (262, 98), (300, 84), (322, 68)], 2.2, d); P.line([(352, 78), (345, 100), (331, 104)], 2.2, d); P.line([(176, 150), (190, 128), (214, 108)], 2, d); P.line([(372, 160), (380, 130), (372, 104)], 2, d)
    def bk(P, d):
        shine(P, [(186, 88, 13, 9, -28), (212, 92, 7, 5.5, -20), (352, 86, 12, 8, 28)], '#d79a78'); P.line([(182, 205), (225, 232), (274, 240), (323, 232), (366, 205)], 2.2, d); P.line([(228, 236), (240, 200), (238, 165)], 2, d); P.line([(320, 236), (308, 200), (310, 165)], 2, d)
    hair(c, HR, ell((274, 140, -18), (129, 111, 116), 2.35), [(184, 200), (183, 172), (190, 157), (228, 150), (268, 146), (304, 132), (332, 104), (344, 124), (360, 150), (368, 175), (366, 205), (362, 330), (186, 330)], SIDE(0), [tube([(340, 66, -12), (360, 50, -8), (362, 30, -6), (345, 19, -8)], [20, 14, 9, 3]), tube([(236, 56, 26), (212, 50, 32), (193, 39, 34)], [24, 15, 3])], fr, bk)
    c.add('body', lathe([(240, 34, 24), (262, 48, 34), (300, 54, 40), (372, 62, 47)]), TE, 420, paint={'front': lambda P: (P.poly([(256, 236), (292, 236), (274, 270)], S), P.line([(254, 250), (274, 273), (294, 250)], 2.6, '#3f9d92', False), P.line([(240, 341), (310, 341)], 2.4, '#3f9d92'))}, box=(200, 236, 348, 376))
    coat = cut(lathe([(244, 40, 30), (262, 57, 40), (300, 62, 47), (366, 77, 57)], 2.3, 5), prism([(256, 225), (293, 225), (298, 256), (291, 300), (294, 380), (256, 380), (258, 300), (250, 256)], 8, 200, False), k=3)
    def cf(P):
        P.shade('#c9b6dc', 0, .4); 
        for x in (232, 318): P.rrect(x - 15, 324, x + 15, 355, 8, '#fff', '#cbb8d8', 2.6)
    c.add('body', coat, W, 1100, paint={'front': cf, 'back': lambda P: (P.shade('#c9b6dc', 0, .4), P.line([(222, 285), (216, 330)], 2.2, '#d9cbe4'), P.line([(326, 285), (332, 330)], 2.2, '#d9cbe4'))})
    arms(c, (39, 268, 0), (75, 303, 4), (94, 318, 7), W, S, cuff=None)
    c.add('body', tube([(238, 283, 53), (241, 264, 47), (247, 249, 24), (274, 245, -32), (301, 249, 24), (307, 264, 47), (309, 288, 54)], 5), BL, 420, ink=.5); c.add('body', tube([(224, 303, 54), (228, 289, 55), (238, 283, 55), (248, 289, 55), (252, 303, 54)], 4.2), BL, 200, ink=.5)
    for x in (224, 252): c.add('body', ell((x, 305, 55), (7.5, 7, 6)), '#ff9fb4', 120, ink=.5)
    c.add('body', ell((309, 298, 57), (17, 17, 8), 2.3), '#ffcb3d', 260, ink=.7, paint={'front': lambda P: (P.oval(309, 298, 11, 11, '#ffdf6e'), P.oval(304, 293, 4, 3.4, '#fff6cf'))}, box=(290, 279, 328, 317))
    legs(c, 31, 356, 404, 436, 29, 32, TE, W); glasses(c, (229, 319), 180, 37, BL); return c

@model('11_Elephant')
def elephant():
    c = Char('11_Elephant', 265, 409, 34); B = '#bbbff6'; D = '#8f8fd8'; PK = '#ffbbc3'; c.meta['kind'] = 'sit'; cx = 265; c.view = (227, 199)
    c.joint('body', 'hip', (cx, 390, -10)); c.joint('head', 'body', (cx, 256, 0)); skull = ell((cx, 158, 0), (117, 105, 100), 2.35)
    H = U(skull, tube([(258, 66, 4), (272, 46, 8), (286, 52, 12)], [18, 17, 12]), k=8)
    def fr(P):
        P.soft(cx, 262, 90, 14, D, 120, 8)
        for s in (-1, 1): cheek(P, cx + s * 79, 203); P.line([(cx + s * 67, 116), (cx + s * 57, 108), (cx + s * 48, 111)], 3, '#6f69b8')
        P.line([(254, 76), (272, 80), (290, 70)], 2.6, '#7f7ccc'); smile(P, 257, 206, 17, 30, '#5a2a4a')
    c.add('head', H, B, 1500, paint={'front': fr, 'back': lambda P: (P.line([(180, 226), (174, 160), (196, 112)], 2.4, D), P.line([(350, 226), (356, 160), (334, 112)], 2.4, D))}); eyes(c, skull, (214, 316), 167, 21, 24)
    c.joint('trunk', 'head', (285, 188, 90)); c.add('trunk', tube([(276, 184, 76), (292, 206, 108), (314, 226, 126), (338, 222, 134), (350, 203, 136), (342, 190, 134)], [27, 25, 20, 16, 13.5, 12]), B, 900, paint={'front': lambda P: [P.line(q, 2.2, D) for q in ([(292, 186), (302, 182), (312, 186)], [(306, 198), (317, 196), (326, 202)], [(318, 212), (330, 212), (338, 220)])]})
    for s, n in ((-1, 'earL'), (1, 'earR')):
        c.joint(n, 'head', (cx + s * 100, 150, -14)); X = lambda x: cx + s * x; e = U(ell((X(150), 156, -34), (66, 94, 15), 2.2, (0, s * 40, s * 6)), ell((X(128), 232, -26), (36, 34, 13), 2.1, (0, s * 40, 0)), ell((X(158), 222, -40), (30, 34, 13), 2.1, (0, s * 40, 0)), k=9); c.add(n, e, B, 900, paint={'lim': .1, 'front': lambda P, X=(lambda x, s=s: cx + s * x), s=s: (P.poly([(X(96), 112), (X(128), 88), (X(168), 98), (X(190), 136), (X(192), 186), (X(174), 226), (X(150), 240), (X(122), 232), (X(100), 214)], PK, True), P.soft(X(150), 232, 40, 18, '#f58fa4', 90, 7)), 'back': lambda P: None})
    c.add('body', lathe([(246, 60, 50, 0), (290, 74, 62, 0), (345, 92, 80, -8), (392, 98, 88, -8), (409, 86, 78, -8)], 2.25, 8), B, 900, paint={'front': lambda P: P.shade(D, 0, .4), 'back': lambda P: (P.shade(D, 0, .4), P.line([(196, 318), (182, 360), (190, 405)], 2.4, D), P.line([(334, 318), (348, 360), (340, 405)], 2.4, D))})
    for s, n in ((-1, 'armL'), (1, 'armR')): c.joint(n, 'body', (cx + s * 38, 296, 44))
    def leg(P): P.oval(236, 407, 40, 17, '#fff2e6'); [P.line([(236 + d, 392), (236 + d * .8, 401)], 2.2, '#d9b9c4') for d in (-12, 1, 14)]
    c.add('armL', U(tube([(226, 300, 40), (232, 350, 70), (236, 388, 78)], [24, 27, 27]), ell((235, 397, 84), (31, 13, 28), 2.5), k=8), B, 700, paint={'lim': .15, 'back': lambda P: None, 'front': leg}); q = c.parts[-1]
    c.add('armR', U(tube([(304, 300, 40), (298, 350, 70), (294, 388, 78)], [24, 27, 27]), ell((295, 397, 84), (31, 13, 28), 2.5), k=8), B, 700, paint={'lim': .15, 'back': lambda P: None, 'front': lambda P: (P.oval(294, 407, 40, 17, '#fff2e6'), [P.line([(294 + d, 392), (294 + d * .8, 401)], 2.2, '#d9b9c4') for d in (-14, -1, 12)])})
    for s, n in ((-1, 'legL'), (1, 'legR')):
        c.joint(n, 'hip', (cx + s * 90, 392, 20)); X = cx + s * 99; c.add(n, U(ell((cx + s * 84, 374, 0), (40, 36, 52)), ell((X, 364, 44), (36, 44, 18), 2.4, (0, s * 14, 0)), k=10), B, 800, paint={'lim': .5, 'back': lambda P: None, 'front': lambda P, X=X, s=s: (P.oval(X, 364, 34, 42, '#fff0e4'), P.oval(X + s, 378, 17, 16, '#ff9aa6'), [P.oval(X + dx, dy, 6.4, 8, '#ff9aa6') for dx, dy in ((-20, 354), (-7, 344), (8, 344), (21, 354))])})
    c.joint('tail', 'body', (cx, 372, -92)); c.add('tail', tube([(cx, 385, -88), (cx, 372, -106), (cx, 352, -112)], [13, 13, 9]), B, 260)
    Y = '#ffdf4d'; YD = '#d9a520'; c.add('body', U(lathe([(252, 70, 62, 2), (262, 77, 70, 2), (276, 74, 66, 2)], 2.2, 7), k=0), Y, 500, ink=.8, paint={'front': lambda P: None}); c.add('body', both(prism([(190, 254), (342, 254), (330, 274), (285, 312), (268, 317), (250, 312), (205, 274)], 40, 200), cut(ell((cx, 280, 6), (110, 90, 80)), ell((cx, 280, -2), (106, 86, 76)), k=1), 3), Y, 500, ink=.8, paint={'front': lambda P: (P.line([(214, 262), (246, 276)], 2.2, YD), P.line([(322, 262), (296, 274)], 2.2, YD))})
    c.add('body', ell((203, 262, 40), (17, 13, 13)), Y, 200, ink=.8); c.add('body', tube([(200, 262, 38), (176, 262, 36), (150, 270, 30)], [9, 15, 4], (1, 1, .55)), Y, 260, ink=.8); c.add('body', tube([(200, 266, 38), (184, 284, 38), (176, 306, 34)], [9, 14, 4], (1, 1, .55)), Y, 260, ink=.8); return c

@model('06_Alpaca')
def alpaca():
    c = Char('06_Alpaca', 265, 450, 18, ink='#7a3b45'); w = '#fff9f5'; F = '#ffe9d8'; cx = 265; c.meta['kind'] = 'four'; c.view = (224, 200)
    c.joint('body', 'hip', (cx, 350, -8)); c.joint('head', 'body', (cx, 262, 40)); skull = U(ell((cx, 184, 42), (94, 74, 80), 2.4), ell((cx, 214, 104), (50, 34, 32)), k=14)
    def fr(P):
        P.oval(cx, 224, 58, 36, '#fffaf6'); [cheek(P, cx + s * 69, 213) for s in (-1, 1)]; ww(P, cx, 207, 9); smile(P, cx, 213, 12, 20, '#5a2630')
    c.add('head', skull, F, 1000, paint={'front': fr, 'back': lambda P: None}); eyes(c, skull, (cx - 49, cx + 49), 179, 20, 23); c.add('head', ell((cx, 192, 133), (12.5, 9, 9), 2.3), '#5a2a2a', 160, ink=.3)
    B = lambda x, y, z, r, q=1.: ell((cx + x, y, z), (r, r * q, r)); wool = [ell((cx, 160, -10), (104, 92, 74)), B(0, 112, 78, 50, .72), B(-58, 118, 62, 40, .8), B(58, 118, 62, 40, .8), B(-34, 84, 40, 42), B(34, 84, 40, 42), B(0, 76, 10, 44), B(-90, 128, 30, 38), B(90, 128, 30, 38), B(-100, 176, 22, 36), B(100, 176, 22, 36), B(-92, 222, 12, 34), B(92, 222, 12, 34), B(-60, 92, -30, 46), B(60, 92, -30, 46), B(-86, 150, -34, 46), B(86, 150, -34, 46), B(-60, 212, -40, 44), B(60, 212, -40, 44), B(0, 222, -46, 48), B(0, 130, -62, 54)]
    lob = lambda P: None
    def wl(P): P.soft(cx, 250, 130, 30, '#d9b6c8', 90, 10); [P.line(q, 2.2, '#e2c4cf') for q in ([(cx - 48, 128), (cx - 40, 144), (cx - 18, 148), (cx, 142)], [(cx + 48, 128), (cx + 40, 144), (cx + 18, 148), (cx, 142)], [(cx - 66, 104), (cx - 48, 112)], [(cx + 66, 104), (cx + 48, 112)])]
    c.add('head', cut(U(*wool, k=6), ell((cx, 196, 128), (76, 60, 90), 2.5), k=6), w, 3600, paint={'front': wl, 'back': lambda P: (P.soft(cx, 250, 130, 30, '#d9b6c8', 90, 10), [P.line(q, 2.2, '#e2c4cf') for q in ([(cx - 90, 170), (cx - 62, 188), (cx - 32, 182), (cx, 194), (cx + 32, 182), (cx + 62, 188), (cx + 90, 170)], [(cx - 96, 214), (cx - 60, 228), (cx - 24, 222), (cx + 24, 222), (cx + 60, 228), (cx + 96, 214)])])})
    for s, n in ((-1, 'earL'), (1, 'earR')): c.joint(n, 'head', (cx + s * 66, 96, 0)); X = cx + s * 74; c.add(n, ell((X, 66, 0), (25, 50, 15), 2.1, (0, 0, s * 7)), w, 420, paint={'front': lambda P, X=X, s=s: P.oval(X, 74, 13, 34, '#ffb4b8', s * 7), 'back': lambda P: None})
    b = [ell((cx, 340, -6), (96, 58, 104))] + [B(x, y, z, r) for x, y, z, r in [(-76, 322, 60, 38), (76, 322, 60, 38), (0, 330, 88, 44), (-44, 372, 84, 36), (44, 372, 84, 36), (0, 382, 78, 34), (-86, 366, 40, 36), (86, 366, 40, 36), (-92, 326, 0, 40), (92, 326, 0, 40), (-90, 366, -30, 38), (90, 366, -30, 38), (-76, 320, -62, 42), (76, 320, -62, 42), (0, 312, -74, 48), (-50, 368, -84, 40), (50, 368, -84, 40), (0, 372, -92, 38), (0, 308, 20, 50)]]
    c.add('body', U(*b, k=6), w, 3200, paint={'front': lambda P: (P.soft(cx, 404, 120, 22, '#d9b6c8', 120, 9), [P.line(q, 2.2, '#e2c4cf') for q in ([(cx - 70, 350), (cx - 46, 362), (cx - 24, 356)], [(cx + 70, 350), (cx + 46, 362), (cx + 24, 356)])]), 'back': lambda P: P.soft(cx, 404, 120, 22, '#d9b6c8', 120, 9)})
    c.joint('tail', 'body', (cx, 310, -108)); c.add('tail', U(B(0, 296, -116, 26), B(-18, 304, -112, 20), B(18, 304, -112, 20), B(-12, 280, -116, 19), B(12, 280, -116, 19), B(0, 318, -110, 20), k=4), w, 700)
    for n, x, z in (('legL', -57, 52), ('legR', 57, 52), ('legBL', -57, -66), ('legBR', 57, -66)):
        X = cx + x; c.joint(n, 'hip', (X, 392, z)); f = lathe([(384, 31, 31, z, X), (425, 30, 30, z, X), (450, 27, 28, z, X)], 2.3, 6); c.band(n, (X, 427, z), (0, 1, 0), 30.2, 1.5); c.add(n, both(f, ell((X, 330, z), (90, 97, 90), 6), 1), '#fff5ec', 300); c.add(n, both(f, ell((X, 520, z), (90, 97, 90), 6), 1), '#8f5344', 260)
    P1 = '#b46cd8'; Y = '#ffe04a'; stripe = lambda P: (P.d.rectangle([*P.p([(-999, 271)])[0], *P.p([(9999, 285)])[0]], fill=Y))
    c.add('body', lathe([(246, 76, 62, 26), (262, 86, 74, 26), (286, 88, 76, 24), (298, 80, 68, 24)], 2.2, 8), P1, 700, ink=.9, paint={'front': stripe, 'back': stripe}); sc = both(prism([(286, 292), (324, 284), (358, 330), (340, 349), (306, 356)], 60, 220, False), grow(ell((cx, 340, -6), (100, 62, 124)), 6), 4); sc = lathe([(286, 24, 9, 104, 308), (320, 27, 9, 116, 318), (352, 29, 9, 122, 330)], 2.6, 5)
    c.add('body', sc, P1, 360, ink=.9, paint={'front': lambda P: (P.poly([(270, 326), (380, 318), (380, 334), (270, 343)], Y), P.line([(316, 296), (324, 330)], 2.2, '#8a48b4'))}); return c


def lapel(P, x, y0, d, s, c='#c3b2d4'): P.line([(x, y0), (x + s * 17, y0 + 12), (x + s * 9, y0 + 18), (x + s * 15, y0 + 26), (x, y0 + d)], 2.6, c, False)
def pocket(P, x, y, w, h, c, fill=None): P.rrect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 8, fill, c, 2.5)
def tuft(*pts, r): return tube(pts, r)
def leafs(c, joint, pts, col, z=None, flat=(1, 1, .5), ink=.8): [c.add(joint, tube(p, r, flat), col, 260, ink=ink) for p, r in pts]
def flower3(c, joint, x, y, z, r, col, mid, ry=0, n=5):
    R = euler(0, ry, 0); at = lambda dx, dy, dz: tuple(V(x, y, z) + R @ V(dx, dy, dz)); c.add(joint, U(*[ell(at(math.sin(i * 2 * math.pi / n) * r * .58, -math.cos(i * 2 * math.pi / n) * r * .58, 0), (r * .44, r * .44, r * .26)) for i in range(n)], k=2), col, 520, ink=.8); c.add(joint, ell(at(0, 0, r * .16), (r * .34, r * .34, r * .24)), mid, 120, ink=.35)
def prop(c, f, color, tris=400, **k): c.joints.get('prop') or c.joint('prop', 'body', (c.cx, c.floor - c.h * .33, 80)); c.add('prop', f, color, tris, face='prop', **k)

@model('02_Nurse')
def nurse():
    c = Char('02_Nurse', 272, 450, 20); c.view = (213, 190); S = '#ffe0c6'; HR = '#9c5638'; PK = '#ff9fb6'; human(c, 252, S, ears=False, lash=True, mouth=False, face=lambda P: P.line([(260, 212), (266, 218), (274, 219), (283, 212)], 3.4))
    def fr(P, d): shine(P, [(196, 107, 13, 10, -28), (222, 98, 8, 6, -20), (352, 107, 9, 7, 28)], '#d79a78'); P.line([(312, 80), (290, 112), (250, 130), (222, 150)], 2.2, d); P.line([(316, 82), (336, 108), (350, 140)], 2.2, d); P.line([(176, 170), (180, 210), (190, 240)], 2, d); P.line([(368, 170), (364, 210), (354, 240)], 2, d)
    def bk(P, d): shine(P, [(190, 107, 12, 9, -28), (345, 104, 11, 8, 28)], '#d79a78'); P.line([(272, 82), (272, 246)], 2.2, d); P.line([(180, 178), (215, 200), (268, 200)], 2.2, d); P.line([(364, 178), (329, 200), (276, 200)], 2.2, d)
    v = hair(c, HR, ell((270, 158, -14), (119, 96, 112), 2.35), [(186, 236), (181, 200), (184, 165), (215, 152), (258, 135), (292, 112), (313, 92), (332, 116), (352, 148), (363, 178), (362, 212), (352, 240), (300, 320), (240, 320)], None, (), fr, bk, z0=4)
    for s in (-1, 1): X = 271 + s * 116; c.add('head', ell((X, 203, -42), (38, 43, 42)), HR, 560, paint={'front': lambda P, X=X: (P.oval(X - 10, 184, 8, 6, '#d79a78', -20), P.line([(X - 26, 214), (X - 8, 232), (X + 18, 230)], 2, '#5a2620')), 'back': NO})
    c.add('head', lathe([(20, 67, 42, 2, 269), (50, 63, 46, 2, 269), (84, 55, 44, 2, 269)], 2.8, 5), W, 500, paint={'front': lambda P: (P.shade('#d9c6e6', 0, .35), P.heart(269, 50, 19, '#ff6d8c')), 'back': lambda P: P.shade('#d9c6e6', 0, .35)})
    col = lambda P: (P.poly([(228, 240), (316, 240), (322, 262), (300, 276), (274, 262), (248, 276), (222, 262)], W, True), P.line([(222, 258), (232, 272), (250, 275), (272, 262), (294, 275), (312, 272), (322, 258)], 2.4))
    c.add('body', lathe([(243, 38, 30), (262, 52, 42), (300, 62, 52), (345, 73, 64), (387, 85, 74)]), PK, 900, paint={'front': lambda P: (P.shade('#d9557c', 0, .35), col(P), [pocket(P, x, 344, 36, 33, '#a8466a', W) for x in (230, 315)]), 'back': lambda P: (P.shade('#d9557c', 0, .35), P.poly([(220, 238), (324, 238), (318, 268), (226, 268)], W), P.line([(222, 262), (240, 269), (304, 269), (322, 262)], 2.4))})
    arms(c, (40, 270, 0), (68, 292, 3), (92, 324, 6), PK, S, (20, 23), (16, 20)); c.add('armL', disc((197, 296, 3), (-.78, .62, 0), 24.5, 7), W, 360, mirror='armR')
    legs(c, 31, 372, 420, 450, 28, 31, S, W); prop(c, both(prism([(0 + 272 + 40 * 16 * math.sin(t) ** 3 / 17, 330 - 40 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in np.linspace(0, 2 * math.pi, 26, endpoint=False)], 78, 112), ell((272, 326, 92), (56, 56, 24), 2.2), 8), '#f5606f', 500); return c

def animal(c, head, P0, col, eyesat, er, f, bk=NO, tris=1400, lash=False):
    c.joint('body', 'hip', (c.cx, P0 + 110, 0)); c.joint('head', 'body', (c.cx, P0, -4)); c.add('head', head, col, tris, paint={'front': f, 'back': bk}); eyes(c, head, eyesat[0], eyesat[1], *er, lash)

@model('03_OrangeCat')
def cat():
    c = Char('03_OrangeCat', 275, 456, 32); c.view = (209, 190); O = '#ffb95f'; D = '#e07c32'; L = '#fff6ea'; hd = ell((275, 176, -16), (139, 105, 108), 2.3); st = [(244, 100, 11, 26, 6), (276, 104, 12, 30, 0), (309, 100, 11, 26, -6)]
    animal(c, hd, 276, O, ((215, 337), 185), (24, 28), lambda P: (P.soft(275, 284, 110, 14, D, 110, 8), P.oval(277, 224, 47, 38, L), [P.oval(x, y, a, b, D, r) for x, y, a, b, r in st], [cheek(P, x, 223, 17) for x in (187, 366)], ww(P, 277, 214, 11)), lambda P: [P.oval(550 - x, y, a, b, D, -r) for x, y, a, b, r in st])
    for s, n in ((-1, 'earL'), (1, 'earR')): c.joint(n, 'head', (275 + s * 76, 96, -8)); X = lambda x, s=s: 275 + s * x; c.add(n, tube([(X(70), 108, -10), (X(86), 72, -10), (X(98), 44, -10)], [44, 30, 11], (1, 1, .5)), O, 520, paint={'front': lambda P, X=X: P.poly([(X(110), 100), (X(108), 74), (X(98), 54), (X(82), 66), (X(64), 82)], '#ffb3b6', True), 'back': NO})
    for s in (-1, 1): [c.add('head', tube([(275 + s * 112, y1, 40), (275 + s * 154, y2, 20)], [2.3, 1.8]), c.ink, 60, ink=0) for y1, y2 in ((204, 200), (218, 229))]
    c.add('body', lathe([(274, 44, 38), (300, 56, 48), (340, 73, 61), (380, 82, 69), (412, 82, 69), (432, 72, 60)], 2.1, 12), O, 800, paint={'front': lambda P: (P.shade(D, 0, .3), P.oval(278, 350, 51, 58, L)), 'back': lambda P: P.shade(D, 0, .3)})
    c.add('body', lathe([(272, 60, 53), (284, 66, 58), (297, 62, 54)], 2.2, 6), '#f9809a', 420, ink=.8); c.add('body', ell((277, 301, 62), (21, 21, 19)), '#ffc93f', 420, ink=.9, paint={'front': lambda P: (P.oval(270, 292, 6, 4.5, '#fff1b8', -20), P.line([(257, 302), (277, 305), (297, 302)], 2.2, '#8a5a1c'), P.oval(277, 311, 3.6, 3.6, '#6a3a1c'))}); arms(c, (48, 306, 0), (76, 330, 4), (92, 350, 7), O, L, (21, 23), (22, 25)); c.parts = [q for q in c.parts if not (q['c'] == c.ink and q['j'].startswith('arm'))]
    legs(c, 37, 392, 426, 456, 36, 38, O, L, (38, 19, 46), 4)
    c.joint('tail', 'body', (262, 404, -56)); c.add('tail', tube([(250, 402, -48), (190, 408, -66), (138, 392, -72), (116, 356, -72), (134, 324, -70)], [17, 19, 20, 20, 17]), O, 800, paint={'front': lambda P: [P.line(q, 15, D, False) for q in ([(190, 430), (190, 380)], [(150, 424), (164, 372)], [(110, 402), (150, 370)], [(90, 356), (142, 350)])], 'back': lambda P: [P.line(q, 15, D, False) for q in ([(190, 430), (190, 380)], [(150, 424), (164, 372)], [(110, 402), (150, 370)], [(90, 356), (142, 350)])]}); return c

def sitter(c, cx, B, D, paw, pad, top, y1, floor, fx, hx, hy, fr=21):  # ท่านั่ง ขาหน้าวางพื้น ฝ่าเท้าหลังหันหน้า
    for s, n in ((-1, 'armL'), (1, 'armR')):
        c.joint(n, 'body', (cx + s * (fx + 8), y1, 38)); X = cx + s * fx; c.add(n, U(tube([(cx + s * (fx + 12), y1, 34), (cx + s * (fx + 5), (y1 + floor) / 2, 60), (X, floor - 20, 74)], [22, 24, 24]), ell((X, floor - 14, 80), (28, 14, 29), 2.5), k=8), B, 700, paint={'lim': .1, 'back': NO, 'front': lambda P, X=X: (P.oval(X, floor - 6, 36, 27, paw), [P.line([(X + d, floor - 16), (X + d * .8, floor - 7)], 2.2, '#d9b0a4') for d in (-9, 9)])})
    for s, n in ((-1, 'legL'), (1, 'legR')):
        X = cx + s * hx; c.joint(n, 'hip', (X, floor - 16, 20)); c.add(n, U(ell((cx + s * (hx - 14), hy + 9, -4), (40, 36, 52)), ell((X, hy, 40), (34, 43, 18), 2.4, (0, s * 14, 0)), k=10), B, 800, paint={'lim': .45, 'back': NO, 'front': lambda P, X=X, s=s: (P.oval(X, hy, 34, 43, paw), P.oval(X, hy + 14, 17, 15.5, pad), [P.oval(X + dx, hy + dy, 6.2, 8, pad) for dx, dy in ((-20, -8), (-7, -19), (8, -19), (21, -8))])})

@model('04_Puppy')
def puppy():
    c = Char('04_Puppy', 270, 418, 28); c.view = (223, 195); c.meta['kind'] = 'sit'; O = '#ffc06a'; D = '#d98a34'; L = '#fff7ec'; hd = U(ell((270, 141, -6), (121, 111, 106), 2.3), ell((271, 198, 84), (54, 38, 36)), k=16)
    animal(c, hd, 246, O, ((216, 323), 147), (22, 26), lambda P: (P.soft(270, 256, 100, 12, D, 110, 8), P.oval(271, 206, 61, 40, L), P.poly([(252, 180), (258, 150), (284, 150), (290, 180)], L, True), [P.oval(x, 96, 15, 13, L) for x in (226, 311)], [cheek(P, x, 183, 16) for x in (186, 355)], smile(P, 271, 189, 19, 36), ww(P, 271, 186, 15)))
    c.add('head', ell((271, 159, 121), (16, 11, 10), 2.3), '#5a2a22', 240, ink=.3, paint={'front': lambda P: P.oval(267, 154, 5, 2.6, '#a87468')})
    for s, n in ((-1, 'earL'), (1, 'earR')): c.joint(n, 'head', (270 + s * 88, 62, -20)); c.add(n, ell((270 + s * 136, 122, -30), (32, 84, 54), 2.15, (0, s * 10, -s * 24)), '#cf7434', 800, paint={'front': lambda P: P.shade('#8a3a1a', 0, .35), 'back': lambda P: P.shade('#8a3a1a', 0, .35)})
    c.add('body', lathe([(242, 58, 48, 0), (290, 72, 62, 0), (345, 88, 78, -6), (398, 97, 88, -6), (418, 86, 78, -6)], 2.25, 8), O, 900, paint={'front': lambda P: (P.shade(D, 0, .4), P.poly([(236, 284), (304, 284), (292, 330), (270, 386), (248, 330)], L, True)), 'back': lambda P: P.shade(D, 0, .4)}); sitter(c, 270, O, D, L, '#ff8d93', 0, 304, 418, 26, 88, 373)
    c.joint('tail', 'body', (258, 392, -82)); c.add('tail', tube([(250, 398, -74), (200, 392, -98), (156, 362, -106), (148, 322, -104)], [18, 24, 23, 13]), O, 500)
    BL = '#58b8fb'; c.add('body', lathe([(240, 72, 63), (256, 84, 74), (278, 86, 76), (292, 76, 66)], 2.2, 7), BL, 620, ink=.9, paint={'front': lambda P: (P.line([(200, 262), (250, 274), (320, 268)], 2.2, '#2a78c4'), P.line([(222, 282), (262, 286)], 2, '#2a78c4')), 'back': NO}); c.add('body', ell((346, 264, 44), (18, 20, 18)), BL, 260, ink=.9); leafs(c, 'body', [(([(340, 268, 46), (324, 290, 60), (312, 302, 64)]), [12, 19, 6]), (([(350, 258, 42), (380, 246, 36), (408, 250, 32)]), [10, 20, 6]), (([(350, 268, 42), (376, 288, 38), (396, 306, 34)]), [10, 20, 6])], BL, ink=.9); return c

@model('05_Bear')
def bear():
    c = Char('05_Bear', 266, 432, 25); c.view = (213, 203); B = '#cf8f63'; D = '#93532f'; L = '#ffe9cf'; hd = U(ell((266, 151, -12), (130, 101, 110), 2.3), ell((266, 188, 84), (44, 30, 24)), k=14)
    animal(c, hd, 246, B, ((210, 322), 152), (22, 26), lambda P: (P.soft(266, 254, 110, 12, D, 110, 8), P.oval(266, 191, 47, 33, L), [cheek(P, x, 187, 16) for x in (183, 350)], ww(P, 266, 183, 9)))
    c.add('head', ell((266, 164, 108), (15, 10.5, 9), 2.3), '#5a2a22', 240, ink=.3, paint={'front': lambda P: P.oval(263, 160, 4.5, 2.4, '#a87468')})
    for s, n in ((-1, 'earL'), (1, 'earR')): X = 266 + s * 78; c.joint(n, 'head', (X, 90, -14)); c.add(n, ell((X, 73, -14), (49, 47, 25)), B, 520, paint={'lim': .2, 'back': NO, 'front': lambda P, X=X, s=s: P.oval(X + s * 2, 67, 25, 24, L)})
    c.add('body', lathe([(300, 64, 56), (350, 80, 70), (385, 80, 70), (404, 70, 62)], 2.2, 8), B, 420); c.add('body', lathe([(243, 46, 38), (262, 62, 50), (300, 74, 63), (355, 90, 78)], 2.3, 5), '#ffdf45', 800, paint={'front': lambda P: (P.shade('#e0a818', 0, .4), P.heart(266, 303, 36, '#ff6b80')), 'back': lambda P: P.shade('#e0a818', 0, .4)})
    arms(c, (46, 270, 0), (80, 292, 3), (104, 318, 7), '#ffdf45', B, (23, 26), (24, 28)); legs(c, 42, 372, 404, 432, 39, 42, B, L, (42, 18, 50), 4); return c

@model('07_Pharmacist')
def pharm():
    c = Char('07_Pharmacist', 272, 435, 20); c.view = (215, 199); S = '#ffe1cb'; HR = '#6b3a3a'; M1 = '#b0ecce'; T = '#3bb8a6'; human(c, 242, S, lash=True, k=.88, ky=.97, eye_y=65, ex=44, brows=(2.4, '#6b3a3a'))
    def fr(P, d): shine(P, [(200, 84, 15, 11, -30), (227, 88, 9, 7, -25), (262, 95, 5, 5, 0)], '#a5777a'); P.line([(312, 62), (300, 100), (276, 130), (262, 152)], 2.2, d); P.line([(276, 80), (258, 118), (232, 146)], 2, d); P.line([(228, 112), (210, 130), (196, 150)], 2, d); P.line([(318, 64), (340, 96), (356, 140)], 2.2, d)
    def bk(P, d): shine(P, [(196, 94, 14, 10, -30), (345, 82, 15, 11, 30)], '#a5777a'); [P.line(q, 2.2, d) for q in ([(225, 236), (238, 212), (240, 190)], [(272, 244), (274, 218), (272, 196)], [(320, 236), (306, 212), (304, 190)], [(176, 226), (184, 206), (182, 186)], [(368, 226), (360, 206), (362, 186)])]
    v = hair(c, HR, U(ell((270, 128, -14), (113, 107, 110), 2.25), tube([(186, 110, -34), (156, 176, -42), (126, 230, -38)], [40, 36, 6]), tube([(354, 110, -34), (386, 176, -42), (416, 230, -38)], [40, 36, 6]), ell((270, 190, -62), (124, 60, 62), 2.4), k=14), [(192, 240), (190, 200), (190, 162), (214, 152), (250, 158), (280, 134), (311, 78), (328, 106), (346, 142), (353, 176), (352, 206), (350, 240), (300, 320), (240, 320)], [(-34, 330), (-34, 180), (-22, 168), (4, 162), (40, 142), (76, 158), (300, 166), (300, 330)], [], fr, bk, tris=2600)
    z = zat(v, 346, 106); c.add('head', U(ell((336, 104, z + 2), (10, 17, 5), 2, (0, 25, -38)), ell((355, 102, z - 4), (11, 18, 5), 2, (0, 25, 32)), k=3), '#6fdcae', 260, ink=.7)
    c.add('body', lathe([(232, 34, 26), (256, 46, 34), (300, 54, 42), (352, 62, 50)]), M1, 420, paint={'front': lambda P: (P.poly([(250, 228), (294, 228), (284, 254), (260, 254)], S, True), P.line([(252, 240), (262, 256), (282, 256), (292, 240)], 2.4, '#4aa58a'))}); c.add('body', lathe([(338, 64, 50), (386, 74, 62)], 2.3, 4), T, 420, paint={'front': lambda P: P.shade('#1c7f78', 0, .5), 'back': lambda P: P.shade('#1c7f78', 0, .5)})
    coat = cut(lathe([(236, 40, 30), (256, 56, 40), (300, 63, 48), (364, 81, 62)], 2.3, 5), prism([(258, 215), (286, 215), (291, 256), (288, 320), (294, 380), (250, 380), (256, 320), (253, 256)], 8, 200, False), k=3)
    c.add('body', coat, W, 1100, paint={'front': lambda P: (P.shade('#c9b6dc', 0, .4), lapel(P, 253, 246, 48, -1), lapel(P, 291, 246, 48, 1), [pocket(P, x, 334, 33, 30, '#c3b2d4') for x in (222, 322)]), 'back': lambda P: (P.shade('#c9b6dc', 0, .4), P.line([(236, 252), (272, 262), (308, 252)], 2.4, '#c3b2d4'))})
    arms(c, (39, 262, 0), (77, 294, 4), (93, 312, 7), W, S, (19, 25), (16, 19)); legs(c, 27, 372, 412, 435, 25, 28, S, M1, (27, 13, 38), 5, sock=(404, M1))
    prop(c, ell((272, 316, 92), (34, 32, 22), 7), '#4fcf9c', 420, paint={'front': lambda P: (P.d.rectangle([*P.p([(230, 280)])[0], *P.p([(320, 296)])[0]], fill='#8eeac4'), P.oval(272, 320, 9, 17, W, 28), P.line([(264, 336), (279, 306)], 2, '#4fcf9c'))}); return c

@model('08_Paramedic')
def medic():
    c = Char('08_Paramedic', 279, 453, 19); c.view = (213, 194); S = '#ffd0a2'; HR = '#40333f'; O = '#ff8430'; N = '#3d4886'; human(c, 238, S, k=.9, ky=.97, ex=44, brows=(3, '#40333f'))
    bl = lambda x, y, z, r: ell((x, y, z), (r, r * .92, r)); curls = [bl(279 + s * dx, y, z, r) for s in (-1, 1) for dx, y, z, r in ((92, 104, 14, 32), (104, 132, -6, 30), (96, 160, -22, 28), (84, 92, -44, 38), (100, 140, -50, 34), (60, 200, -74, 36), (84, 178, -56, 32))] + [bl(279, 214, -78, 34), bl(250, 134, 76, 18), bl(222, 132, 66, 20), bl(318, 104, 62, 22)]
    def fr(P, d): shine(P, [(196, 112, 10, 8, -20), (346, 108, 13, 10, 20), (372, 120, 6, 5, 0)], '#7d6b78'); [P.line(q, 2.2, d) for q in ([(236, 104), (232, 126), (218, 142)], [(300, 100), (284, 124), (262, 146)], [(346, 126), (362, 134), (378, 128)], [(180, 130), (194, 140), (206, 134)])]
    hair(c, HR, U(ell((279, 142, -18), (112, 100, 106), 2.3), *curls, tuft((338, 88, 10), (352, 72, 10), (344, 60, 8), r=[14, 9, 3]), tuft((180, 104, 6), (162, 92, 6), (158, 84, 6), r=[12, 7, 3]), tuft((378, 112, 0), (396, 112, 0), (404, 104, 0), r=[12, 8, 3]), k=5), [(192, 236), (192, 196), (200, 158), (214, 146), (240, 152), (266, 146), (296, 118), (326, 104), (342, 128), (356, 164), (366, 196), (366, 236), (310, 320), (250, 320)], SIDE(-12), (), fr, clip=[ell((260, 40, -10), (92, 62, 92), 2.4)], back=lambda P, d: (shine(P, [(196, 112, 13, 9, -25), (352, 110, 13, 9, 25)], '#7d6b78'), [P.line(q, 2.2, d) for q in ([(196, 190), (240, 206), (276, 196)], [(362, 190), (318, 206), (282, 196)], [(230, 230), (276, 238), (326, 230)])]), tris=2800)
    dome = both(ell((260, 94, -14), (84, 74, 86), 2.3), ell((260, -106, 0), (300, 200, 300), 8), 5); c.add('head', dome, O, 900, paint={'front': lambda P: (P.heart(262, 47, 19, W), P.line([(214, 82), (222, 50), (240, 26)], 2.2, '#c2500f'), P.line([(310, 82), (302, 50), (284, 26)], 2.2, '#c2500f')), 'back': lambda P: P.line([(260, 22), (260, 92)], 2.2, '#c2500f')}); c.add('head', ell((263, 88, 78), (68, 9, 46), 2.3, (-16, 0, 0)), O, 520)
    c.add('body', lathe([(228, 36, 28), (250, 52, 38), (300, 58, 44), (340, 60, 46)]), N, 420, paint={'front': lambda P: (P.poly([(262, 226), (296, 226), (279, 252)], S), P.line([(258, 236), (270, 262), (279, 250), (288, 262), (300, 236)], 2.6))})
    Y = '#ffe04c'
    def vf(P): P.shade('#d9500f', 0, .3); P.poly([(262, 226), (296, 226), (279, 262)], N); P.line([(256, 232), (279, 264), (302, 232)], 2.6, c.ink, False); P.poly([(150, 286), (410, 286), (410, 305), (150, 305)], Y); P.line([(279, 262), (279, 348)], 2.8); [pocket(P, x, 318, 36, 24, '#b8440c') for x in (245, 314)]
    c.add('body', lathe([(232, 40, 32), (252, 50, 42), (300, 62, 50), (344, 68, 56)], 2.4, 5), O, 900, paint={'front': vf, 'back': lambda P: (P.shade('#d9500f', 0, .3), P.poly([(150, 286), (410, 286), (410, 305), (150, 305)], Y))})
    arms(c, (44, 262, 0), (72, 286, 4), (100, 315, 8), N, S, (20, 22), (16, 20)); c.add('armL', disc((212, 281, 3), (-.76, .65, 0), 22, 3.4), W, 300, ink=0, mirror='armR'); legs(c, 31, 332, 414, 453, 29, 33, N, '#51464e', (32, 20, 43), 5); c.add('legL', lathe([(393, 30.5, 34.5, 0, 248), (405, 30.5, 34.5, 0, 248)], 2.4, 2), Y, 300, ink=0, mirror='legR')
    prop(c, ell((279, 330, 94), (52, 36, 20), 5), '#f4664f', 460, paint={'front': lambda P: P.heart(279, 330, 20, W)}); prop(c, tube([(258, 298, 94), (262, 282, 94), (296, 282, 94), (300, 298, 94)], 5), '#6d6470', 160, ink=.7); return c

@model('09_Rabbit')
def rabbit():
    c = Char('09_Rabbit', 273, 455, 16, ink='#6d2440'); c.view = (213, 196); w = '#fff9f6'; PK = '#ffa9b9'; hd = ell((273, 212, -12), (121, 89, 103), 2.3)
    animal(c, hd, 294, w, ((227, 330), 209), (23, 27), lambda P: (P.soft(273, 304, 100, 14, '#f0b8c8', 110, 8), [cheek(P, x, 241, 18) for x in (195, 359)], P.oval(280, 217, 7, 4.5, '#ff8fa6'), smile(P, 280, 229, 19, 34, '#6d2440'), ww(P, 280, 226, 9, '#6d2440')), lash=True)
    c.joint('earL', 'head', (212, 130, -10)); c.add('earL', ell((207, 74, -10), (44, 62, 20), 2.1, (0, 0, -8)), w, 520, paint={'front': lambda P: P.oval(206, 76, 22, 44, PK, -8), 'back': NO})
    c.joint('earR', 'head', (300, 136, -10)); c.add('earR', tube([(300, 138, -8), (322, 98, -12), (366, 90, -12), (398, 122, -8), (398, 142, -6)], [20, 28, 35, 30, 20], (1, 1, .6)), w, 800, paint={'lim': .2, 'front': lambda P: P.poly([(300, 128), (308, 98), (330, 88), (318, 112), (308, 126)], PK, True), 'back': NO})
    z = zat(hd, 229, 135) - 2; BP = '#ff6f9c'
    for q, r in (([(222, 131, z + 3), (194, 136, z + 5), (180, 142, z + 3)], [7, 20, 20]), ([(236, 125, z + 3), (260, 112, z + 5), (272, 106, z + 3)], [7, 20, 20])): c.add('head', tube(q, r, (1, 1, .6)), BP, 420, paint={'front': lambda P, q=q: P.line([q[0][:2], q[1][:2]], 2.2, '#c23a68')})
    c.add('head', ell((229, 129, z + 8), (13, 14, 14)), '#ff86ad', 240)
    dress = lathe([(290, 44, 36), (312, 54, 46), (350, 70, 62), (412, 99, 85)], 2.15, 5); g = lambda P: gingham(P, 0, 288, 360, 420, 12.86, '#ff8fae', '#ffc3d2'); c.add('body', dress, '#fff3f5', 1400, paint={'cyl': g}, scale=1.7); c.band('body', (273, 294, 0), (0, 1, 0), 44, 5, w, sz=.8)
    def car(P): P.rrect(242, 344, 323, 391, 16, '#fffaf6', '#e46c8e', 2.6); P.poly([(272, 384), (270, 370), (284, 350), (300, 346), (305, 358), (296, 374), (284, 386)], '#ff9a36', True); P.line([(284, 358), (291, 363)], 2, '#d96a10'); P.line([(278, 368), (286, 374)], 2, '#d96a10'); [P.oval(x, y, 5, 11, '#6fbf4a', r) for x, y, r in ((296, 338, -10), (306, 338, 30), (312, 347, 65))]
    c.decal('body', 'base', dress, (236, 324, 328, 396), car, n=(9, 7), scale=2.2); arms(c, (42, 316, 0), (74, 338, 6), (94, 352, 9), w, w, (18, 22), (21, 23)); c.parts = [q for q in c.parts if not (q['c'] == c.ink and q['j'].startswith('arm'))]
    legs(c, 31, 396, 432, 455, 28, 30, w, w, (33, 20, 42), 4); c.parts = [q for q in c.parts if not (q['c'] == c.ink and q['j'].startswith('leg'))]; c.joint('tail', 'body', (273, 382, -84)); c.add('tail', U(*[ell((273 + math.sin(a) * 15, 382 - math.cos(a) * 15, -94), (15, 15, 15)) for a in np.linspace(0, 6.28, 7)[:-1]], ell((273, 382, -100), (17, 17, 15)), k=4), w, 500); return c

@model('10_Penguin')
def penguin():
    c = Char('10_Penguin', 271, 428, 22, ink='#3d1c38'); c.view = (213, 193); B = '#625c8c'; w = '#fffaf4'; hd = U(ell((271, 148, -10), (127, 100, 107), 2.25), tuft((262, 60, -6), (278, 40, -2), (296, 34, 0), r=[16, 17, 9]), tuft((262, 56, -4), (250, 46, -2), r=[12, 9]), k=6); fc = ell((271, 148, -10), (127, 100, 107), 2.25)
    c.joint('body', 'hip', (271, 350, 0)); c.joint('head', 'body', (271, 240, 0)); c.add('head', hd, B, 1500, paint={'front': lambda P: (P.oval(217, 165, 58, 59, w), P.oval(327, 165, 58, 59, w), P.poly([(178, 178), (364, 178), (348, 222), (318, 240), (226, 240), (196, 222)], w, True), P.oval(190, 88, 9, 6, '#a9a5cc', -30), [cheek(P, x, 193, 18) for x in (189, 354)], smile(P, 272, 182, 19, 30, '#5a2030')), 'back': NO}); eyes(c, fc, (218, 326), 163, 22, 26)
    c.add('head', ell((272, 175, 104), (25, 9.5, 21), 2.1, (10, 0, 0)), '#ffc13c', 420, ink=.8)
    c.add('body', lathe([(226, 74, 62), (270, 94, 78), (330, 104, 90), (375, 96, 84), (400, 70, 62)], 2.15, 12), B, 1000, paint={'front': lambda P: (P.shade('#3a3360', 0, .3), P.oval(274, 326, 81, 69, w)), 'back': lambda P: P.shade('#3a3360', 0, .3)})
    for s, n in ((-1, 'armL'), (1, 'armR')): c.joint(n, 'body', (271 + s * 84, 262, 0)); c.add(n, tube([(271 + s * 78, 262, 0), (271 + s * 112, 280, 4), (271 + s * 136, 296, 6)], [23, 28, 19], (1, 1, .62)), B, 520)
    Mt = '#7fe0b8'; c.add('body', lathe([(228, 84, 74), (244, 97, 86), (262, 98, 86), (276, 88, 77)], 2.2, 7), Mt, 640, paint={'front': lambda P: (P.line([(196, 252), (240, 264), (290, 262)], 2.2, '#3f9f7c'), P.line([(336, 246), (354, 256)], 2.2, '#3f9f7c')), 'back': NO}); leafs(c, 'body', [([(312, 274, 86), (306, 306, 92), (304, 338, 92)], [9, 25, 5]), ([(320, 272, 84), (344, 302, 80), (374, 324, 66)], [9, 25, 5])], Mt); c.add('body', both(prism([(315 + (26 if i % 2 == 0 else 15) * math.sin(i * math.pi / 5), 263 - (26 if i % 2 == 0 else 15) * math.cos(i * math.pi / 5)) for i in range(10)], 84, 112), ell((315, 263, 92), (32, 32, 16)), 6), '#ffd040', 420, ink=.9)
    for s, n in ((-1, 'legL'), (1, 'legR')): c.joint(n, 'hip', (271 + s * 38, 396, 0)); c.add(n, both(U(ell((271 + s * 38, 409, 10), (35, 20, 46), 2.5), tube([(271 + s * 38, 388, 0), (271 + s * 38, 406, 2)], 18), k=5), ell((271 + s * 38, 328, 0), (300, 100, 300), 8), 3), '#ffb83a', 460, mirror=None)
    c.joint('tail', 'body', (271, 372, -80)); c.add('tail', tube([(271, 376, -74), (271, 366, -96), (271, 350, -104)], [16, 14, 7]), B, 260); return c

@model('12_RedPanda')
def panda():
    c = Char('12_RedPanda', 254, 443, 32); c.view = (185, 178); O = '#ee8b45'; D = '#c4592c'; L = '#ffecd6'; BR = '#7a4238'; BL = '#7ec1fe'; bd = '#3f7fc4'; tf = [tuft((254 + s * 108, y, 10), (254 + s * dx, y2, 6), r=[20, 4]) for s in (-1, 1) for y, y2, dx in ((158, 166, 144), (178, 190, 142), (200, 212, 132))]; hd = U(ell((254, 158, -20), (125, 98, 112), 2.3), ell((254, 210, 72), (44, 30, 26)), k=14)
    def fr(P):
        P.soft(254, 262, 100, 12, D, 110, 8)
        for s in (-1, 1): X = lambda x, s=s: 254 + s * x; P.oval(X(41), 116, 18, 14, L, -s * 12); P.poly([(X(170), 110), (X(116), 138), (X(98), 158), (X(80), 160), (X(68), 172), (X(88), 190), (X(94), 212), (X(82), 236), (X(100), 256), (X(170), 270)], L, True); P.poly([(X(42), 184), (X(62), 180), (X(84), 196), (X(86), 220), (X(74), 242), (X(50), 246), (X(56), 210)], '#dc7434', True)
        P.oval(254, 217, 54, 37, L); smile(P, 254, 193, 18, 33); ww(P, 254, 190, 10)
    c.joint('body', 'hip', (254, 350, 0)); c.joint('head', 'body', (254, 250, -6)); c.add('head', U(hd, *tf, k=6), O, 1900, paint={'front': fr, 'back': lambda P: [P.poly([(254 + s * 170, 110), (254 + s * 120, 138), (254 + s * 108, 190), (254 + s * 116, 240), (254 + s * 170, 260)], L, True) for s in (-1, 1)]}); eyes(c, hd, (206, 302), 165, 22, 26); c.add('head', ell((254, 178, 93), (12, 8.5, 8), 2.3), '#5a2a22', 200, ink=.3)
    for s, n in ((-1, 'earL'), (1, 'earR')): c.joint(n, 'head', (254 + s * 80, 92, -16)); X = lambda x, s=s: 254 + s * x; c.add(n, tube([(X(72), 106, -18), (X(96), 74, -18), (X(114), 52, -18)], [44, 36, 20], (1, 1, .5)), L, 620, paint={'lim': .1, 'front': lambda P, X=X: P.poly([(X(108), 112), (X(110), 80), (X(98), 58), (X(76), 66), (X(58), 84)], BR, True), 'back': NO})
    def ov(P, b=False):
        P.poly([(100, 240), (420, 240), (420, 302), (100, 302)], O); P.poly([(192, 240), (222, 240), (226, 281), (284, 281), (286, 240), (316, 240), (322, 296), (350, 306), (350, 330), (150, 330), (150, 306), (186, 296)], BL); P.line([(222, 240), (226, 281), (284, 281), (286, 240)], 2.6, c.ink, False); [P.line([(254 + s * 62, 240), (254 + s * 67, 297), (254 + s * 100, 306)], 2.6, c.ink) for s in (-1, 1)]
        if not b: P.line([(220, 312), (290, 312)], 2.4, bd); P.line([(220, 312), (222, 340), (240, 352), (268, 352), (286, 340), (290, 312)], 2.4, bd); [P.line([(254 + s * 60, 318), (254 + s * 70, 338), (254 + s * 90, 342)], 2.4, bd) for s in (-1, 1)]
    c.add('body', lathe([(244, 44, 38), (268, 58, 48), (305, 72, 60), (350, 88, 70), (390, 92, 72)], 2.3, 5), BL, 900, paint={'front': ov, 'back': lambda P: ov(P, True)}); [c.add('body', ell((254 + s * 46, 294, 58), (14, 14, 6), 2.2), '#ffd24a', 180, ink=.7) for s in (-1, 1)]
    arms(c, (50, 272, 0), (86, 300, 4), (108, 320, 8), BR, BR, (22, 25), (22, 24)); c.parts = [q for q in c.parts if not (q['c'] == c.ink and q['j'].startswith('arm'))]
    legs(c, 45, 376, 420, 443, 38, 40, BR, BR, (40, 20, 47), 4); c.parts = [q for q in c.parts if not (q['c'] == c.ink and q['j'].startswith('leg'))]; ts = lambda P: [P.line(q, 25, '#b8552e', False) for q in ([(300, 440), (318, 356)], [(360, 446), (346, 350)], [(420, 400), (352, 330)], [(446, 330), (346, 298)], [(446, 262), (360, 254)])]
    c.joint('tail', 'body', (280, 388, -56)); c.add('tail', tube([(272, 392, -50), (320, 398, -76), (378, 366, -86), (404, 312, -84), (396, 268, -80)], [20, 32, 44, 43, 33]), '#ff9f5c', 1100, paint={'front': ts, 'back': ts}); return c

@model('13_Schoolboy')
def boy():
    c = Char('13_Schoolboy', 272, 452, 12); c.view = (212, 198); S = '#ffdab9'; HR = '#4b3037'; N = '#41508f'; BL = '#2f9fee'; human(c, 228, S, k=.82, ky=.93, ex=39, eye_y=67, er=(20, 24), brows=(3, HR)); hc = '#8f7077'
    def fr(P, d): shine(P, [(206, 74, 13, 10, -28), (236, 78, 9, 7, -20), (340, 72, 8, 10, -30)], hc); [P.line(q, 2.2, d) for q in ([(300, 60), (286, 92), (262, 124)], [(256, 86), (246, 108), (232, 124)], [(222, 98), (212, 114), (204, 130)], [(320, 62), (336, 84), (344, 112)])]
    hair(c, HR, ell((268, 122, -16), (113, 98, 110), 2.3), [(205, 226), (203, 180), (206, 142), (228, 128), (248, 132), (276, 124), (306, 104), (328, 90), (337, 118), (344, 156), (346, 190), (342, 226), (300, 320), (240, 320)], SIDE(-24), [tuft((236, 52, 24), (212, 34, 26), (196, 14, 26), r=[24, 17, 3]), tuft((326, 56, -8), (350, 44, -8), (338, 22, -8), r=[20, 11, 3]), tuft((186, 80, 14), (160, 78, 14), (148, 80, 12), r=[20, 12, 4]), tuft((168, 112, 4), (154, 116, 4), r=[18, 8]), tuft((352, 80, 6), (376, 88, 4), (386, 104, 2), r=[20, 13, 4]), tuft((362, 116, -4), (380, 130, -6), r=[18, 7]), tuft((226, 120, 82), (214, 136, 78), r=[13, 5])], fr, lambda P, d: (shine(P, [(196, 90, 12, 9, -25), (222, 76, 7, 6, 0), (338, 72, 15, 9, 10)], hc), [P.line(q, 2.2, d) for q in ([(226, 190), (236, 168), (234, 146)], [(262, 206), (268, 176), (266, 152)], [(302, 198), (298, 172), (302, 150)], [(334, 180), (326, 162), (328, 144)])]))
    c.add('body', lathe([(220, 36, 26), (244, 50, 36), (290, 57, 42), (322, 61, 45)]), W, 700, paint={'front': lambda P: (P.shade('#c9b6dc', 0, .35), P.poly([(256, 214), (288, 214), (272, 238)], S), P.line([(248, 226), (258, 246), (272, 236), (286, 246), (296, 226)], 2.4, '#a99bbd'), P.line([(272, 238), (272, 312)], 2.2, '#b9aac9'), [P.oval(276, y, 3, 3, '#a99bbd') for y in (262, 292)], pocket(P, 298, 276, 24, 26, '#b9aac9')), 'back': lambda P: P.shade('#c9b6dc', 0, .35)})
    c.add('body', lathe([(308, 62, 46), (322, 63, 47)], 2.3, 3), '#3d343c', 360, ink=.7); c.add('body', ell((272, 316, 48), (13, 8, 3), 5), '#c9bcae', 120, ink=.6)
    for s in (-1, 1): c.add('body', tube([(272 + s * 38, 226, 10), (272 + s * 44, 250, 37), (272 + s * 50, 290, 40), (272 + s * 56, 314, 20)], [6.5, 7.5, 7.5, 6], (1, 1, .6)), BL, 300, ink=.7)
    c.add('body', ell((272, 276, -66), (57, 58, 32), 3), BL, 900, paint={'front': NO, 'back': lambda P: (P.shade('#1766b8', 0, .3), P.line([(226, 330), (226, 268), (244, 240), (272, 232), (300, 240), (318, 268), (318, 330)], 2.6, '#1766b8'))}); c.add('body', ell((272, 305, -96), (43, 26, 15), 3.4), BL, 420, ink=.8); c.add('body', tube([(258, 226, -56), (264, 214, -58), (280, 214, -58), (286, 226, -56)], 4), BL, 120, ink=.6)
    arms(c, (42, 246, 0), (70, 270, 3), (92, 317, 7), W, S, (18, 21), (15, 18)); legs(c, 33, 366, 420, 452, 22, 25, S, '#4a4250', (32, 16, 43), 5, sock=(401, W)); c.band('legL', (239, 401, 0), (0, 1, 0), 22.4, 1.5, mirror='legR', sz=1.12)
    c.add('legL', lathe([(318, 31, 46, 0, 240), (350, 33, 44, 0, 238), (376, 34, 43, 0, 238)], 2.6, 4), N, 420, mirror='legR'); return c

@model('14_Girl')
def girl():
    c = Char('14_Girl', 274, 445, 15); c.view = (203, 194); S = '#ffe0c4'; HR = '#653a3c'; K = '#ff9490'; human(c, 212, S, k=.85, ky=.92, ex=40, eye_y=63, er=(20, 24), lash=True, brows=(2.4, HR)); hc = '#a27a7c'
    def fr(P, d): shine(P, [(228, 70, 9, 7, -20), (252, 64, 6, 6, 0), (274, 63, 6, 6, 0)], hc); [P.line(q, 2.2, d) for q in ([(312, 40), (304, 72), (286, 112)], [(276, 66), (268, 92), (256, 118)], [(236, 84), (228, 106), (222, 124)], [(316, 42), (334, 70), (342, 104)])]
    v = hair(c, HR, ell((272, 112, -14), (108, 96, 106), 2.3), [(203, 206), (202, 166), (204, 142), (232, 133), (236, 116), (258, 120), (292, 112), (311, 70), (324, 112), (346, 116), (346, 166), (344, 206), (300, 320), (240, 320)], SIDE(-42), [], fr, lambda P, d: (shine(P, [(232, 68, 10, 8, -20), (252, 66, 4, 4, 0)], hc), P.line([(272, 40), (272, 206)], 2.2, d), P.line([(222, 50), (204, 110), (222, 170)], 2, d), P.line([(322, 50), (340, 110), (322, 170)], 2, d)))
    for s, n in ((-1, 'earL'), (1, 'earR')): X = lambda x, s=s: 273 + s * x; c.joint(n, 'head', (X(92), 46, -16)); c.add(n, tube([(X(88), 48, -18), (X(126), 58, -22), (X(148), 100, -20), (X(140), 134, -16), (X(122), 154, -12)], [18, 30, 29, 20, 4]), HR, 700, paint={'front': lambda P, X=X: (P.oval(X(132), 72, 8, 6, hc, 20), P.line([(X(116), 70), (X(128), 104), (X(124), 142)], 2, '#3d1c20')), 'back': NO}); flower3(c, 'head', X(87), 46, 18, 29, '#ffd83e', '#fffdf0', s * 24)
    c.add('body', lathe([(204, 34, 25), (228, 47, 34), (262, 52, 38)]), W, 420, paint={'front': lambda P: (P.oval(274, 202, 26, 18, S), P.line([(248, 206), (260, 218), (288, 218), (300, 206)], 2.2, '#b9aac9')), 'back': NO})
    dr = lathe([(238, 48, 38), (262, 56, 44), (300, 66, 55), (358, 86, 73)], 2.25, 5)
    c.add('body', dr, K, 900, paint={'front': lambda P: (P.shade('#e05664', 0, .35), P.flower(276, 273, 22, W, '#ffcb38'), [P.line([(274 + s * 26, 296), (274 + s * 64, 294), (274 + s * 62, 318), (274 + s * 46, 330), (274 + s * 28, 320), (274 + s * 26, 296)], 2.4, '#d9525e') for s in (-1, 1)]), 'back': lambda P: P.shade('#e05664', 0, .35)})
    for s in (-1, 1): c.add('body', tube([(274 + s * 26, 246, 42), (274 + s * 29, 226, 34), (274 + s * 30, 210, 4), (274 + s * 29, 226, -34), (274 + s * 27, 246, -40)], 7.5, (1, 1, 1)), K, 360, ink=.7); c.add('body', ell((274 + s * 28, 244, 47), (11, 11, 6)), '#ffd03c', 160, ink=.7)
    arms(c, (42, 230, 0), (66, 250, 3), (94, 290, 7), W, S, (18, 21), (15, 18)); legs(c, 31, 346, 412, 445, 24, 27, S, '#ff7fa0', (30, 17, 41), 5, sock=(392, W)); c.band('legL', (243, 391, 0), (0, 1, 0), 24.4, 1.5, mirror='legR', sz=1.12); return c

@model('15_Vendor')
def vendor():
    c = Char('15_Vendor', 275, 455, 5); c.view = (208, 197); S = '#ffdcc0'; HR = '#653a3c'; Y = '#ffd45e'; YD = '#b9801e'; M1 = '#92dcb6'; BR = '#8a5450'; human(c, 240, S, k=.88, ky=.97, ex=40, eye_y=67, er=(20, 24), lash=True, brows=(2.6, HR)); hc = '#a27a7c'
    def fr(P, d): shine(P, [(208, 97, 13, 10, -28), (342, 87, 11, 8, 28)], hc); [P.line(q, 2.2, d) for q in ([(296, 66), (260, 88), (222, 132), (190, 160)], [(270, 58), (236, 72), (206, 104)], [(302, 64), (334, 92), (356, 140)], [(320, 62), (350, 90), (366, 128)])]
    hair(c, HR, ell((270, 142, -16), (109, 98, 108), 2.3), [(212, 236), (207, 196), (214, 162), (234, 128), (262, 100), (292, 88), (318, 104), (338, 140), (348, 178), (348, 212), (342, 236), (300, 320), (240, 320)], SIDE(-8), [tuft((203, 172, 40), (194, 212, 38), (208, 248, 34), r=[9, 7.5, 3]), tuft((352, 172, 40), (360, 212, 38), (350, 248, 34), r=[9, 7.5, 3])], fr, lambda P, d: [P.line(q, 2.2, d) for q in ([(272, 100), (230, 130), (196, 190)], [(272, 100), (250, 150), (232, 224)], [(272, 100), (296, 150), (314, 224)], [(272, 100), (316, 130), (350, 190)])])
    c.add('head', ell((262, 50, -66), (61, 45, 54)), HR, 700, paint={'front': lambda P: (P.oval(236, 30, 9, 6, hc, -20), P.line([(226, 66), (240, 40), (262, 26)], 2, '#3d1c20'), P.line([(298, 66), (286, 40), (266, 26)], 2, '#3d1c20')), 'back': lambda P: P.oval(258, 42, 11, 9, hc)}); c.add('head', ell((264, 78, -56), (55, 9, 46), 2.2, (-24, 0, 0)), '#ffd040', 420, ink=.8)
    c.add('body', lathe([(230, 34, 26), (254, 48, 36), (300, 56, 44)]), M1, 420, paint={'front': lambda P: (P.poly([(256, 226), (294, 226), (275, 256)], S), P.line([(250, 240), (262, 266), (275, 254), (288, 266), (300, 240)], 2.4, '#4f9f78')), 'back': NO}); sk = lathe([(290, 56, 46), (340, 68, 56), (412, 80, 65)], 2.3, 5); c.add('body', sk, BR, 620, paint={'front': lambda P: P.shade('#4f2a2c', 0, .3), 'back': lambda P: (P.shade('#4f2a2c', 0, .3), [P.line([(275 + d, 330), (275 + d * 1.3, 400)], 2, '#6a3c3a') for d in (-30, 30)])})
    ap = grow(lathe([(268, 48, 38), (296, 58, 46), (340, 70, 57), (386, 80, 64)], 2.3, 4), 2); ap = both(ap, prism([(236, 266), (314, 266), (322, 300), (356, 388), (194, 388), (228, 300)], 4, 200, False), 3); c.add('body', ap, Y, 800, paint={'front': lambda P: (P.shade('#dd9a22', 0, .35), P.line([(236, 298), (275, 304), (314, 298)], 2.4, YD), P.rrect(234, 326, 320, 366, 14, None, YD, 2.6))})
    for s in (-1, 1): c.add('body', tube([(275 + s * 32, 272, 42), (275 + s * 32, 250, 36), (275 + s * 29, 232, 2), (275 + s * 31, 250, -36), (275 + s * 36, 294, -48)], 7), Y, 360, ink=.7)
    c.add('body', lathe([(290, 59, 48), (304, 61, 50)], 2.3, 3), Y, 360, ink=.7); leafs(c, 'body', [([(275, 300, -58), (248, 290, -66), (236, 298, -64)], [7, 15, 9]), ([(275, 300, -58), (302, 290, -66), (314, 298, -64)], [7, 15, 9]), ([(275, 302, -58), (258, 332, -66), (250, 356, -68)], [6, 10, 11]), ([(275, 302, -58), (292, 332, -66), (300, 356, -68)], [6, 10, 11])], Y, flat=(1, 1, .6)); c.add('body', ell((275, 300, -62), (11, 11, 9)), Y, 160)
    arms(c, (42, 256, 0), (68, 282, 3), (93, 322, 8), M1, S, (19, 21), (16, 20)); legs(c, 29, 398, 440, 455, 24, 27, S, '#a5693c', (28, 9, 38), 6); c.add('legL', ell((245, 438, 20), (25, 13, 25), 2.3), S, 240, mirror='legR'); c.add('legL', both(ell((245, 437, 20), (27, 15.5, 27), 2.3), prism([(200, 428), (290, 434), (290, 444), (200, 440)], -90, 90, False), 2), '#a5693c', 260, ink=.7, mirror='legR')
    wv = lambda P: ([P.line([(200 + i * 14, 312), (228 + i * 14, 352)], 2, '#c98a3a', False) for i in range(-3, 12)], [P.line([(200 + i * 14, 352), (228 + i * 14, 312)], 2, '#c98a3a', False) for i in range(-3, 12)]); prop(c, lathe([(312, 56, 34, 86), (350, 38, 24, 86)], 2.2, 5), '#f4c06a', 460, paint={'front': wv, 'back': wv}); prop(c, lathe([(307, 60, 38, 86), (318, 60, 38, 86)], 2.2, 4), '#ffd98c', 360)
    for x in (252, 299): prop(c, ell((x, 298, 88), (25, 23, 23)), '#ffa033', 300, paint={'front': lambda P, x=x: P.oval(x - 8, 288, 6, 4.5, '#ffd9a0', -20)}); prop(c, ell((x + 9, 272, 90), (15, 6, 7), 2, (0, 0, -24)), '#63b34a', 120, ink=.7)
    return c

@model('16_Farmer')
def farmer():
    c = Char('16_Farmer', 275, 446, 10); c.view = (214, 195); S = '#ffcf9f'; HR = '#4a3338'; N = '#4553a3'; ND = '#2c3678'; ST = '#ffd873'; SD = '#d99a35'; human(c, 218, S, k=.86, ky=.93, ex=39, eye_y=68, er=(20, 24), brows=(3.4, HR)); bl = lambda x, y, z, r: ell((x, y, z), (r, r * .9, r))
    hair(c, HR, U(ell((274, 122, -20), (100, 92, 100), 2.3), *[bl(275 + s * dx, y, z, r) for s in (-1, 1) for dx, y, z, r in ((88, 128, 0, 22), (86, 108, 12, 22), (80, 150, -30, 26), (60, 186, -60, 30))], bl(275, 190, -70, 32), k=5), [(204, 216), (202, 172), (208, 138), (226, 116), (248, 120), (262, 98), (290, 108), (308, 96), (328, 112), (342, 136), (348, 172), (346, 216), (300, 320), (240, 320)], SIDE(-24), [], lambda P, d: [P.line(q, 2.2, d) for q in ([(270, 86), (258, 104), (246, 118)], [(306, 88), (300, 102)])], NO, clip=[prism([(200, 16), (-220, 212), (-220, -200), (200, -200)], 0, 600, False, 'x')])
    rx = 25; brim = cut(ell((274, 112, -22), (149, 11, 146), 2, (rx, 0, 0)), ell((274, 150, -26), (112, 34, 108), 2, (rx, 0, 0)), k=4); dome = U(ell((272, 78, -34), (92, 68, 88), 2.35, (rx * .7, 0, 0)), k=0); arc = lambda P: ([P.line([(272 + d * 1.25, 120), (272 + d * 1.1, 60), (272 + d * .6, 12)], 2.2, SD) for d in (-66, -44, -22, 0, 22, 44, 66)], [P.line([(180, y + 8), (272, y - 4), (366, y + 8)], 2.2, SD) for y in (34, 58, 82)])
    c.add('head', dome, ST, 800, paint={'front': arc, 'back': arc}); rd = lambda P: ([P.line([(272 + math.sin(a) * 84, 112 + math.cos(a) * 34), (272 + math.sin(a) * 150, 116 + math.cos(a) * 74)], 2.2, SD) for a in np.linspace(0, 6.28, 25)], [P.line([(272 + math.sin(a) * r * 1.5, 114 + math.cos(a) * r * .72) for a in np.linspace(0, 6.28, 40)], 2, SD) for r in (80, 92)])
    c.add('head', brim, ST, 1200, paint={'front': rd, 'back': rd}); c.band('head', (272, 101, -28), (0, 1, .4), 93, 2.4, '#c98a2c', sz=.96)
    tor = lathe([(210, 36, 27), (236, 54, 38), (290, 63, 46), (344, 74, 58)], 2.3, 5)
    c.add('body', tor, N, 900, paint={'front': lambda P: (P.shade(ND, 0, .35), P.poly([(258, 206), (294, 206), (276, 230)], S), P.line([(250, 216), (262, 226), (276, 230), (290, 226), (302, 216)], 2.6, ND), P.line([(276, 230), (276, 350)], 2.6, ND), pocket(P, 233, 315, 34, 32, ND)), 'back': lambda P: P.shade(ND, 0, .35)})
    for y in (248, 279, 310): z = zat(tor, 276, y); c.add('body', U(ell((276, y, z + 3), (7, 6.5, 5)), tube([(260, y, z), (292, y, z)], [5, 5]), k=2), '#efe0cf', 180, ink=.6)
    cl = both(cut(grow(tor, 8), grow(tor, 1.5), k=1), prism([(294, 190), (341, 190), (343, 322), (296, 322)], -200, 200, False), 2); cl = both(cl, prism([(200, 190), (400, 190), (400, 326), (200, 326)], -200, 200, False), 2); gg = lambda P: (gingham(P, 290, 200, 350, 312, 9, '#ef5f6d', '#ffb3b6'), [P.line([(x, 310), (x, 324)], 2.4, '#ef5f6d') for x in range(298, 344, 7)]); c.add('body', cl, W, 900, ink=.8, paint={'front': gg, 'back': gg}, scale=2)
    arms(c, (44, 240, 0), (76, 270, 4), (92, 304, 8), N, S, (21, 23), (16, 20)); c.add('armL', disc((196, 272, 4), (-.73, .68, 0), 26, 7.5), mix(N, '#8fa0e8', .3), 340, mirror='armR')
    legs(c, 35, 334, 400, 446, 33, 38, '#6a4a50', '#5aa55c', (36, 18, 45), 5); c.add('legL', lathe([(394, 27, 32, 0, 240), (432, 28, 33, 0, 240)], 2.4, 4), '#5aa55c', 360, mirror='legR'); return c

@model('17_Grandma')
def grandma():
    c = Char('17_Grandma', 275, 446, 10); c.view = (216, 192); S = '#ffdfc4'; HR = '#bba9b6'; HD = '#7d6878'; LI = '#d79ce8'; LD = '#8f55a8'; PU = '#8e3f86'; human(c, 238, S, k=.89, ky=.97, ex=42, eye_y=60, er=(21, 24), closed=True, lash=True, brows=(3, '#a08c9b')); bl = lambda x, y, z, r: ell((x, y, z), (r * 1.05, r * .8, r)); hc = '#e4dae2'
    roll = [bl(275 + s * dx, y, z, r) for s in (-1, 1) for dx, y, z, r in ((94, 132, 12, 34), (100, 160, -4, 32), (92, 184, -22, 30), (74, 208, -54, 34), (80, 110, 26, 36))]
    def fr(P, d): d = HD; shine(P, [(214, 88, 8, 6, -20), (348, 90, 12, 7, 30)], hc); [P.line(q, 2.2, d) for q in ([(290, 78), (250, 92), (216, 128), (196, 156)], [(262, 58), (226, 76), (196, 110)], [(296, 76), (326, 92), (352, 130)], [(300, 60), (340, 78), (368, 112)])]
    v = hair(c, HR, U(ell((272, 136, -18), (108, 96, 106), 2.3), *roll, k=5), [(206, 234), (202, 194), (212, 160), (232, 126), (260, 98), (290, 86), (320, 98), (342, 132), (352, 170), (354, 204), (348, 234), (300, 320), (240, 320)], SIDE(-8), [], fr, lambda P, d: [P.line(q, 2.4, HD) for q in ([(176, 150), (220, 166), (262, 150)], [(370, 150), (326, 166), (284, 150)], [(190, 190), (240, 204), (284, 190)], [(356, 190), (320, 206), (290, 196)], [(220, 222), (272, 232), (326, 222)])], tris=2600)
    c.add('head', ell((258, 54, -62), (62, 44, 52)), HR, 700, paint={'front': lambda P: [P.line(q, 2, HD) for q in ([(214, 58), (246, 34), (290, 34)], [(224, 72), (262, 52), (302, 56)])], 'back': lambda P: (P.oval(240, 38, 12, 9, hc, -20), P.line([(204, 64), (250, 86), (310, 66)], 2.2, HD))}); flower3(c, 'head', 194, 86, zat(v, 206, 92) - 2, 34, '#ff93a4', '#fff3c0', -26)
    c.add('body', lathe([(228, 38, 28), (252, 54, 38), (290, 62, 46), (326, 72, 56)], 2.3, 5), LI, 800, paint={'front': lambda P: (P.shade(LD, 0, .3), P.poly([(258, 224), (292, 224), (275, 246)], S), P.line([(234, 232), (240, 256), (262, 258), (275, 246), (288, 258), (310, 256), (316, 232)], 2.4, LD), P.line([(275, 246), (275, 330)], 2.4, LD), [P.oval(269, y, 5.4, 5.4, '#c083d4') for y in (275, 302)]), 'back': lambda P: (P.shade(LD, 0, .3), P.line([(228, 238), (275, 248), (322, 238)], 2.4, LD))})
    def sin(P):
        P.poly([(0, 344), (360, 344), (360, 352), (0, 352)], '#ff8fa8'); [P.poly([(x, 344), (x + 5, 344), (x + 5, 352), (x, 352)], '#ffe0b0') for x in range(0, 360, 12)]
        P.poly([(0, 358), (360, 358), (360, 393), (0, 393)], '#a8468e'); [P.line([(0, y), (360, y)], 2.6, '#ffc979', False) for y in (356, 395)]
        for x in range(0, 360, 24): P.star(x + 12, 375, 12.5, '#ffc979', .8, 2); P.star(x + 12, 375, 8, '#a8468e', .8, 2); P.star(x + 12, 375, 4.4, '#ff8fc0', .8, 2); P.star(x, 367, 4, '#ff9fc4', .7, 2); P.star(x, 384, 4, '#ff9fc4', .7, 2)
        P.line([(0, 402), (360, 402)], 3, '#ffc979', False)
    c.add('body', lathe([(314, 62, 48), (350, 68, 54), (410, 73, 58)], 2.7, 5), PU, 900, paint={'cyl': sin}, scale=2)
    arms(c, (42, 254, 0), (76, 290, 4), (91, 318, 8), LI, S, (20, 25), (15, 19)); legs(c, 30, 398, 426, 446, 23, 26, S, '#6e4a44', (30, 14, 40), 5); return c

@model('18_Grandpa')
def grandpa():
    c = Char('18_Grandpa', 279, 450, 18); c.view = (213, 194); S = '#ffdfc2'; HR = '#c4b7c2'; HD = '#7d6e7c'; T = '#86e0d4'; TD = '#2f9f98'; TN = '#dfb27c'; human(c, 226, S, k=.92, ky=.95, ex=43, eye_y=73, er=(18, 21), mouth=False, face=lambda P: smile(P, 280, 190, 13, 18), brows=(6, '#f4f0f4')); hc = '#eee7ec'; bl = lambda x, y, z, r: ell((x, y, z), (r * 1.05, r * .85, r))
    def fr(P, d): shine(P, [(232, 52, 14, 9, -28)], hc); [P.line(q, 2.2, HD) for q in ([(334, 42), (300, 56), (256, 82), (214, 104)], [(300, 34), (260, 46), (222, 76)], [(338, 44), (362, 72), (370, 104)], [(176, 110), (190, 122)], [(376, 116), (364, 126)])]
    hair(c, HR, U(ell((278, 120, -18), (112, 100, 108), 2.3), *[bl(279 + s * dx, y, z, r) for s in (-1, 1) for dx, y, z, r in ((94, 104, 4, 32), (100, 134, -10, 28), (88, 160, -34, 32), (66, 188, -60, 34))], k=5), [(206, 224), (202, 176), (208, 134), (228, 104), (262, 80), (300, 62), (332, 58), (348, 92), (356, 136), (360, 176), (356, 224), (310, 320), (240, 320)], SIDE(-22), [tuft((216, 66, 40), (184, 74, 42), (166, 66, 42), r=[28, 17, 4])], fr, lambda P, d: (shine(P, [(232, 44, 8, 6, 0), (300, 42, 16, 9, 8)], hc), [P.line(q, 2.4, HD) for q in ([(220, 100), (258, 116), (300, 102)], [(330, 90), (300, 112), (340, 122), (372, 104)], [(186, 150), (240, 164), (290, 148)], [(364, 150), (322, 168), (290, 160)], [(206, 190), (270, 204), (340, 190)])]), tris=2600)
    glasses(c, (236, 322), 153, 33, '#8a5038', 3.1); z = zat(c.skull, 279, 178); c.add('head', U(tube([(279, 177, z + 4), (258, 180, z + 4), (244, 174, z - 4)], [9, 9, 3]), tube([(281, 177, z + 4), (302, 180, z + 4), (316, 174, z - 4)], [9, 9, 3]), k=3), W, 420, ink=.8)
    fl = lambda P: [P.flower(x, y, r, '#fffbd8', '#86e0d4', 5, a) for x, y, r, a in ((246, 268, 23, .2), (322, 300, 22, .9), (300, 250, 13, .5), (212, 292, 14, .1), (262, 318, 13, .7), (338, 262, 14, 0), (220, 250, 12, .8))] + [P.star(x, y, r, '#45bcb2', .4, 3, a) for x, y, r, a in ((284, 292, 13, .3), (232, 322, 13, .8), (222, 272, 9, .2), (312, 326, 12, .5), (268, 240, 9, 1))]
    c.add('body', lathe([(218, 38, 28), (244, 56, 40), (290, 64, 48), (342, 73, 58)], 2.3, 5), T, 900, scale=2, paint={'front': lambda P: (P.shade(TD, 0, .3), fl(P), P.poly([(262, 212), (298, 212), (280, 240)], S), P.line([(248, 222), (262, 250), (280, 238), (298, 250), (312, 222)], 2.6, TD), P.line([(286, 240), (286, 348)], 2.4, TD), [P.oval(288, y, 5, 5, '#4fbfb4') for y in (262, 286, 310, 332)]), 'back': lambda P: (P.shade(TD, 0, .3), fl(P))})
    arms(c, (42, 244, 0), (76, 270, 4), (95, 312, 8), T, S, (21, 24), (16, 20)); legs(c, 33, 328, 422, 450, 32, 37, TN, '#7d4a3a', (34, 16, 45), 5, taper=.94); c.add('legL', lathe([(412, 23, 27, 0, 246), (430, 24, 27, 0, 246)], 2.3, 3), S, 240, mirror='legR')
    c.joint('prop', 'armL', (184, 318, 14)); c.add('prop', tube([(196, 296, 14), (184, 284, 16), (172, 292, 18), (170, 306, 20), (171, 380, 24), (172, 446, 26)], [5, 6, 6, 5.5, 5, 5]), '#a8683e', 360, face='prop'); return c

if __name__ == '__main__':
    want = sys.argv[1:] or list(M); out = os.path.join(os.path.dirname(__file__), '..'); 
    for k in M:
        if any(w in k for w in want): c = M[k]().build(); r = c.glb(os.path.join(out, k + '.glb')); c.atlas.save(f'/tmp/atlas_{k}.png'); print(r)
