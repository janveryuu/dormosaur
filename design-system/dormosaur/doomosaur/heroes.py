"""Twelve champions as 44 px boxes, each calm, blinking, scared and hurt. Original pixel art: hero archetypes, no logos or names.
python heroes.py sheet.png draws them all large for review."""
import math, numpy as np
N = 44; K = '#0A0D10'; x, y = [v.astype(float) for v in np.mgrid[:N, :N][::-1]]
def rgb(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
class Head:
    def __init__(s, base): s.a = np.zeros((N, N, 4), np.uint8); s.a[..., 3] = 255; s.a[..., :3] = rgb(base)
    def put(s, m, c): s.a[m, :3] = rgb(c); return m
    def box(s, x0, y0, x1, y1, c): return s.put((x >= x0) & (x <= x1) & (y >= y0) & (y <= y1), c)
    def oval(s, cx, cy, rx, ry, c): return s.put(((x-cx)/rx)**2+((y-cy)/ry)**2 <= 1, c)
    def poly(s, pts, c, both=False):
        m = np.zeros((N, N), bool); n = len(pts); X, Y = x+.01, y+.01
        for i in range(n):
            (x0, y0), (x1, y1) = pts[i], pts[(i+1) % n]
            if y0 != y1: m ^= ((y0 > Y) != (y1 > Y)) & (X < (x1-x0)*(Y-y0)/(y1-y0)+x0)
        if both: m = m | m[:, ::-1]
        return s.put(m, c)
    def line(s, pts, c, w=.75, both=False):
        m = np.zeros((N, N), bool)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L = (x1-x0)**2+(y1-y0)**2 or 1; t = np.clip(((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/L, 0, 1); m |= np.hypot(x-x0-t*(x1-x0), y-y0-t*(y1-y0)) < w
        if both: m = m | m[:, ::-1]
        return s.put(m, c)
    def cross(s, cx, cy, c=K, r=3):
        for d in range(-r, r+1):
            for q in (0, 1):
                for sg in (1, -1): s.a[int(cy+d), int(cx+d*sg+q), :3] = rgb(c)
    def human(s, mood, iris, skin_d, brow, cy=17, cx=13, lash=False, tilt=0):
        for sg, ex in ((-1, cx), (1, 43-cx)):
            if mood == 1: s.box(ex-3, cy+1, ex+3, cy+1, K); s.box(ex-2, cy+2, ex+2, cy+2, skin_d)
            elif mood == 3: s.cross(ex, cy)
            else:
                rx, ry = (3.7, 2.7) if mood == 0 else (4.6, 4.4)
                s.oval(ex, cy, rx+1, ry+1, K); s.oval(ex, cy, rx, ry, '#FFFFFF')
                if mood == 0: s.oval(ex-sg*.6, cy+.2, 2, 2.4, iris); s.oval(ex-sg*.6, cy+.2, .8, 1.2, K); s.box(ex-sg*.6-1.4, cy-1.6, ex-sg*.6-.6, cy-.8, '#FFFFFF')
                else: s.box(int(ex-.5), cy, int(ex-.5)+1, cy+1, K)
                if lash: s.box(ex+sg*4-.5, cy-3, ex+sg*4+.5, cy-1.5, K)
            up = -2.5 if mood == 2 else 0
            s.line([(ex-sg*4, cy-5+up+tilt), (ex+sg*4, cy-5+up-tilt)] if mood != 2 else [(ex-sg*4, cy-7), (ex+sg*4, cy-5)], brow, 1.1)
    def lens(s, mood, c, edge=K, cy=17, big=1.0, cx=13, slant=2.2):
        for sg, ex in ((-1, cx), (1, 43-cx)):
            h = {0: 4.2, 1: 1.1, 2: 6.4, 3: 4.2}[mood]*big; w = 6*big
            m = (np.abs(x-ex) <= w) & (np.abs(y-cy+sg*(x-ex)/w*slant) <= h*np.sqrt(np.clip(1-((x-ex)/(w+.6))**2, 0, 1)))
            o = m.copy()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): o |= np.roll(m, (dy, dx), (0, 1))
            s.put(o, edge); s.put(m, c)
            if mood == 3: s.cross(ex, cy, K, 2)
    def mouth(s, mood, c=K, cy=27, w=4, smirk=False, lip=None):
        if mood == 2: s.oval(21.5, cy, 3, 2.6, K); s.oval(21.5, cy+1.2, 1.8, 1, '#A83A3A')
        elif mood == 3:
            for i in range(-w, w+1): s.a[cy+(i % 2), 21+i, :3] = rgb(K)
        else:
            s.box(21.5-w, cy, 21.5+w, cy, lip or c)
            if smirk: s.box(21.5+w, cy-1, 21.5+w+1, cy-1, c)
            if lip: s.box(21.5-w+2, cy+1, 21.5+w-2, cy+1, lip)
    def done(s):
        f = s.a[..., :3].astype(float); g = np.ones((N, N))
        g[y < 3] *= 1.16; g[x < 3] *= 1.08; g[x > 40] *= .74; g[(x > 38) & (x <= 40)] *= .88; g[y > 40] *= .7
        s.a[..., :3] = np.clip(f*g[..., None]+(np.where(y < 3, 10, 0))[..., None], 0, 255).astype(np.uint8)
        edge = (x < 1) | (y < 1) | (x > 42) | (y > 42); s.put(edge, K); cut = (np.minimum(x, 43-x)+np.minimum(y, 43-y)) < 2; s.a[cut] = 0
        s.put(((np.minimum(x, 43-x)+np.minimum(y, 43-y)) == 2), K); return s.a
SK, SKL, SKD = '#EBB48A', '#F7CFA8', '#C58A62'

def brute(m):
    h = Head('#62A83E'); h.box(0, 0, 43, 12, '#73BC4A'); h.box(34, 8, 43, 43, '#4A8A30'); h.oval(9, 24, 6, 5, '#73BC4A')
    h.poly([(0, 0), (44, 0), (44, 13), (40, 8), (37, 12), (33, 7), (29, 11), (25, 7), (20, 11), (16, 7), (12, 12), (8, 7), (4, 13), (0, 9)], '#15191C'); h.line([(6, 2), (14, 5)], '#39434A'); h.line([(24, 2), (33, 4)], '#39434A')
    h.human(m, '#3B2A14', '#3C7526', '#2C5A1C', 18, 13, tilt=2.2)
    if m == 0: h.poly([(5, 12), (20, 17), (20, 14), (6, 10)], '#3C7526', True)
    h.box(19, 20, 24, 23, '#4A8A30'); h.box(20, 20, 23, 21, '#73BC4A')
    if m in (0, 1): h.box(11, 25, 32, 30, K); h.box(12, 26, 31, 29, '#F3EFDF'); [h.box(q, 26, q, 29, '#8C8A78') for q in range(15, 31, 4)]; h.box(12, 28, 31, 28, '#8C8A78')
    else: h.mouth(m, cy=27, w=7)
    h.box(0, 31, 43, 43, '#5B2E86'); return h.done()
def thunder(m):
    h = Head(SK); h.box(31, 10, 43, 40, SKD); h.box(0, 8, 6, 43, '#E3B546'); h.box(36, 8, 43, 43, '#C9952E')
    for q in (2, 5): h.box(q, 10, q, 43, '#F7DA7C')
    h.box(39, 10, 39, 43, '#E3B546')
    h.poly([(7, 22), (11, 25), (32, 25), (36, 22), (36, 44), (7, 44)], '#D9A83A'); [h.box(q, 27, q, 40, '#F7DA7C') for q in range(9, 36, 5)]
    h.box(0, 0, 43, 9, '#9FB0BC'); h.box(0, 7, 43, 9, '#5D6E7B'); h.box(0, 1, 43, 3, '#D6E2E8'); h.poly([(16, 9), (27, 9), (21.8, 15)], '#9FB0BC'); h.oval(21.5, 5, 2.6, 2.6, K); h.oval(21.5, 5, 1.7, 1.7, '#5FD0FF')
    h.poly([(0, 18), (0, 0), (4, 3), (5, 0), (9, 4), (10, 2), (14, 8), (14, 12), (8, 17)], K, True); h.poly([(1, 16), (1, 2), (4, 6), (5, 2), (8, 7), (10, 5), (13, 9), (13, 11), (7, 15)], '#FFFFFF', True); h.line([(2, 13), (11, 9)], '#A9BBD6', .55, True); h.line([(2, 10), (6, 8)], '#A9BBD6', .55, True)
    h.human(m, '#3A8DDB', SKD, '#B98524', 18, 14); h.box(20, 20, 23, 22, SKD); h.mouth(m, '#7A3B22', 26, 3); return h.done()
def captain(m):
    h = Head('#2F62B5'); h.box(0, 0, 43, 8, '#3F7AD2'); h.box(34, 0, 43, 43, '#234B8E')
    h.poly([(9, 23), (34, 23), (33, 44), (10, 44)], SK); h.box(29, 23, 33, 40, SKD); h.box(9, 22, 34, 22, '#1B3A70')
    star = [(21.5+(6.2 if i % 2 == 0 else 2.6)*math.sin(i*math.pi/5), 7.4-(6.2 if i % 2 == 0 else 2.6)*math.cos(i*math.pi/5)) for i in range(10)]; h.poly(star, '#FFFFFF')
    h.poly([(1, 19), (1, 8), (8, 14), (8, 19)], '#FFFFFF', True); h.line([(2, 13), (7, 16)], '#A9BBD6', .6, True); h.line([(2, 16), (7, 18)], '#A9BBD6', .6, True)
    h.human(m, '#2C6FB8', '#1B3A70', '#1B3A70', 18, 14); h.box(20, 21, 23, 24, SKD); h.mouth(m, '#7A3B22', 27, 4)
    for i, q in enumerate(range(0, 44, 5)): h.box(q, 34, q+4, 43, '#C22F36' if i % 2 else '#F3EFDF')
    return h.done()
def armor(m):
    h = Head('#B4232E'); h.box(0, 0, 43, 5, '#D83C40'); h.box(35, 0, 43, 43, '#861722'); h.box(20, 0, 23, 8, '#D83C40')
    h.poly([(8, 8), (16, 5), (27, 5), (35, 8), (36, 22), (31, 36), (12, 36), (7, 22)], K); h.poly([(9, 9), (16, 6), (27, 6), (34, 9), (35, 22), (30, 35), (13, 35), (8, 22)], '#E8B53C'); h.poly([(27, 7), (34, 9), (35, 22), (30, 35), (27, 35)], '#B98524'); h.poly([(10, 9), (16, 7), (26, 7), (26, 9), (12, 11)], '#FBE08A')
    h.line([(12, 25), (16, 30)], '#A67522', .7, True); h.box(16, 28, 27, 28, K); h.box(17, 29, 26, 29, '#A67522')
    for sg, ex in ((-1, 14), (1, 29)):
        if m == 3: h.cross(ex, 18, K, 3); continue
        hh = {0: 1.6, 1: .4, 2: 3.4}[m]; sl = sg*(x-ex)*.22 if m != 2 else 0
        o = (np.abs(x-ex) <= 5.4) & (np.abs(y-18+sl) <= hh+1.2); i = (np.abs(x-ex) <= 4.4) & (np.abs(y-18+sl) <= hh); h.put(o, K); h.put(i, '#8FF0FF'); h.put(i & (np.abs(x-ex) <= 3) & (np.abs(y-18+sl) <= hh*.6), '#FFFFFF')
    h.box(2, 14, 5, 22, '#861722'); h.box(38, 14, 41, 22, '#5E0F18'); return h.done()
def trickster(m):
    h = Head('#15191C'); h.box(4, 4, 8, 43, '#2B3438'); h.poly([(9, 9), (34, 9), (34, 26), (28, 34), (15, 34), (9, 26)], '#F0CDB0'); h.poly([(30, 9), (34, 9), (34, 26), (28, 34), (26, 34)], '#C99C7E')
    h.box(0, 34, 43, 43, '#1F6B3C'); h.poly([(0, 26), (9, 34), (9, 44), (0, 44)], '#2F9455', True)
    h.poly([(8, 13), (12, 8), (21.5, 13), (31, 8), (35, 13), (31, 12), (21.5, 17), (12, 12)], '#A67522'); h.poly([(9, 12), (12, 7), (21.5, 12), (31, 7), (34, 12), (30, 11), (21.5, 15), (13, 11)], '#F0C24A')
    h.line([(13, 9), (10, 5), (5, 5), (2, 9), (2, 15)], K, 2.7, True); h.line([(13, 9), (10, 5), (5, 5), (2, 9), (2, 15)], '#DDAF45', 1.8, True); h.line([(12, 7), (9, 4), (5, 4)], '#FBE08A', .7, True)
    h.human(m, '#2F9A4C', '#C99C7E', '#15191C', 20, 14, tilt=1.6 if m == 0 else 0); h.box(20, 22, 22, 25, '#C99C7E'); h.mouth(m, '#6B2A2A', 28, 4, smirk=True); return h.done()
def sorcerer(m):
    h = Head(SK); h.box(33, 8, 43, 40, SKD); h.poly([(0, 0), (44, 0), (44, 12), (36, 12), (33, 7), (24, 9), (17, 6), (10, 8), (7, 12), (0, 12)], '#2A2320'); h.line([(12, 3), (26, 4)], '#54463F'); h.box(4, 8, 8, 20, '#2A2320'); h.box(35, 8, 39, 20, '#2A2320'); h.box(5, 9, 7, 17, '#D5DED8'); h.box(36, 9, 38, 17, '#AEBDB4')
    h.poly([(0, 14), (5, 18), (10, 34), (10, 44), (0, 44)], '#B4232E', True); h.line([(1, 14), (6, 19), (10, 33)], '#F0C24A', .9, True); h.poly([(0, 22), (4, 26), (6, 44), (0, 44)], '#861722', True)
    h.human(m, '#4F86A8', SKD, '#2A2320', 17, 14, tilt=.8); h.box(20, 19, 23, 22, SKD); h.line([(16, 25), (21.5, 24), (27, 25)], '#2A2320', .9); h.mouth(m, '#7A3B22', 27, 2 if m != 3 else 3); h.poly([(18, 29), (25, 29), (23.5, 36), (19.5, 36)], '#2A2320'); h.oval(21.5, 41, 4, 3, '#F0C24A'); return h.done()
def panther(m):
    h = Head('#23232E'); h.box(0, 0, 43, 4, '#3A3A4A'); h.box(35, 0, 43, 43, '#15151D'); h.poly([(1, 12), (1, 1), (6, 1), (13, 8)], '#15151D', True); h.poly([(3, 9), (3, 3), (6, 3), (10, 7)], '#5A5670', True)
    h.line([(21.5, 4), (21.5, 12)], '#A9A6C6', .7); h.line([(15, 5), (19, 12)], '#6F6B8F', .7, True); h.line([(4, 15), (9, 24), (15, 29)], '#A9A6C6', .8, True); h.line([(2, 21), (7, 30), (14, 34)], '#6F6B8F', .7, True)
    h.lens(m, '#F2F4FF', K, 17, .92, 13, 2.4); h.poly([(18, 22), (25, 22), (21.5, 26)], '#4B4862'); h.line([(21.5, 26), (21.5, 28)], '#4B4862', .7); h.line([(16, 30), (21.5, 28), (27, 30)], '#6F6B8F', .7)
    h.box(0, 34, 43, 35, '#A9A6C6'); [h.poly([(q, 36), (q+4, 36), (q+2, 41)], '#A9A6C6') for q in range(3, 40, 7)]; return h.done()
def spy(m):
    h = Head('#A8321C'); h.box(0, 0, 43, 4, '#CF4E2B'); h.box(36, 0, 43, 43, '#7C2113'); h.poly([(8, 13), (15, 8), (35, 9), (36, 24), (29, 34), (15, 34), (8, 25)], '#F5CFB0'); h.poly([(31, 9), (36, 9), (36, 24), (29, 34), (27, 34)], '#D3A07F')
    h.poly([(3, 14), (13, 4), (30, 2), (18, 12), (9, 17), (8, 30), (3, 33)], '#CF4E2B'); h.line([(6, 14), (16, 6)], '#EC7A4C'); h.poly([(28, 3), (41, 10), (40, 32), (35, 30), (36, 14)], '#8E2817')
    h.human(m, '#3F9A5C', '#D3A07F', '#7C2113', 19, 14, lash=True); h.box(21, 22, 22, 24, '#D3A07F'); h.mouth(m, K, 28, 3, lip='#B3202A')
    h.box(0, 35, 43, 43, '#1A1D22'); h.box(18, 35, 25, 43, '#2E343C'); return h.done()
def archer(m):
    h = Head(SK); h.box(33, 8, 43, 40, SKD); h.poly([(0, 0), (44, 0), (44, 10), (38, 13), (35, 7), (30, 10), (25, 5), (19, 9), (14, 5), (9, 10), (5, 13), (0, 10)], '#8A5A2C'); h.line([(8, 3), (17, 2)], '#C08A4C'); h.line([(24, 2), (33, 4)], '#C08A4C'); h.box(0, 10, 3, 24, '#8A5A2C'); h.box(40, 10, 43, 24, '#6A411C')
    h.box(0, 14, 43, 15, '#3C1F5C')
    for sg, ex in ((-1, 13), (1, 30)):
        hh = {0: 4.5, 1: 1.4, 2: 5.8, 3: 4.5}[m]; fr = (np.abs(x-ex) <= 8) & (np.abs(y-18) <= hh+1.4); g = (np.abs(x-ex) <= 7) & (np.abs(y-18) <= hh); h.put(fr, '#2A1342'); h.put(g, '#9C5AE0'); h.put(g & (x+y-ex-18 < -3), '#D3A8FF'); h.put(g & (np.abs(x+y-ex-16) < 1), '#F3E6FF')
        if m == 3: h.cross(ex, 18, K, 3)
        if m == 2: h.oval(ex, 18, 1.6, 1.6, K)
    h.box(20, 21, 23, 24, SKD); h.mouth(m, '#7A3B22', 28, 4, smirk=True); h.box(0, 34, 43, 43, '#3C1F5C'); h.poly([(12, 34), (32, 34), (21.5, 42)], '#6B3AA0'); return h.done()
def web(m):
    h = Head('#C8262E'); h.box(0, 0, 43, 6, '#E2474A'); h.box(35, 0, 43, 43, '#951820'); cx, cy = 21.5, 20
    T = np.arctan2(y-cy, x-cx); R = np.hypot(x-cx, y-cy)
    for i in range(12): a = i*math.pi/6+.0001; h.line([(cx+2*math.cos(a), cy+2*math.sin(a)), (cx+34*math.cos(a), cy+34*math.sin(a))], '#5E0F18', .52)
    sag = R*(1+.10*np.cos(T*12)); h.put((np.abs((sag % 6.2)-3.1) < .5) & (R > 3), '#5E0F18')
    h.lens(m, '#F6FAFC', K, 17, 1.12, 12.5, 2.6)
    if m == 0: h.line([(9, 20), (13, 21)], '#B9C8D2', .7, True)
    return h.done()
def android(m):
    h = Head('#2B7A4E'); h.box(0, 0, 43, 4, '#3F9A68'); h.box(36, 0, 43, 43, '#1B5637'); h.poly([(7, 8), (14, 4), (29, 4), (36, 8), (37, 26), (30, 40), (13, 40), (6, 26)], '#F0C24A'); h.poly([(8, 9), (14, 6), (29, 6), (35, 9), (35, 26), (29, 40), (14, 40), (8, 26)], '#B0304A'); h.poly([(30, 6), (35, 9), (35, 26), (29, 40), (27, 40)], '#7F1E34'); h.poly([(11, 9), (15, 7), (27, 7), (27, 9)], '#D4566B')
    h.line([(10, 22), (15, 26), (15, 33)], '#7F1E34', .7, True); h.line([(21.5, 12), (21.5, 22)], '#8E253B', .7)
    h.poly([(21.5, 5), (25, 9), (21.5, 14), (18, 9)], K); h.poly([(21.5, 6.4), (23.8, 9), (21.5, 12.4), (19.2, 9)], '#FFE45A'); h.box(21, 8, 21, 9, '#FFFFFF')
    h.human(m, '#E8B53C', '#7F1E34', '#7F1E34', 19, 14); h.box(20, 23, 23, 24, '#7F1E34'); h.mouth(m, '#4A0F1E', 28, 4); return h.done()
def witch(m):
    h = Head('#6A2A20'); h.box(0, 0, 43, 4, '#8E3B2B'); h.box(37, 0, 43, 43, '#471A14'); h.poly([(9, 8), (34, 8), (35, 25), (28, 34), (15, 34), (8, 25)], '#F3CBAE'); h.poly([(31, 8), (34, 8), (35, 25), (28, 34), (26, 34)], '#CE9A7C')
    h.poly([(4, 6), (10, 4), (10, 18), (8, 34), (12, 44), (0, 44), (0, 6)], '#8E3B2B', True); [h.line(p, '#B8573C', .7, True) for p in ([(4, 8), (3, 24), (5, 40)], [(8, 12), (6, 28)])]
    h.poly([(7, 16), (7, 3), (13, 6), (17, 11), (21.5, 6), (26, 11), (30, 6), (36, 3), (36, 16), (31, 12), (26, 14), (21.5, 10), (17, 14), (12, 12)], K); h.poly([(8, 14), (8, 5), (13, 7.5), (17, 12.5), (21.5, 7.5), (26, 12.5), (30, 7.5), (35, 5), (35, 14), (31, 10.5), (26, 13), (21.5, 9), (17, 13), (12, 10.5)], '#D8283A'); h.line([(9, 7), (13, 9)], '#FF7A84', .6)
    h.human(m, '#E0342C', '#CE9A7C', '#6A2A20', 20, 14, lash=True); h.box(21, 23, 22, 25, '#CE9A7C'); h.mouth(m, K, 29, 3, lip='#A3202A'); h.box(12, 36, 31, 43, '#B4232E'); return h.done()
HEROES = [brute, thunder, captain, armor, trickster, sorcerer, panther, spy, archer, web, android, witch]
def cells(): return {f'h{i}m{m}': f(m) for i, f in enumerate(HEROES) for m in range(4)}
if __name__ == '__main__':
    import sys; from PIL import Image
    c = cells(); s = np.zeros((4*48, 12*48, 4), np.uint8); s[...] = (24, 60, 46, 255)
    for i in range(12):
        for m in range(4): a = c[f'h{i}m{m}']; v = s[m*48+2:m*48+46, i*48+2:i*48+46]; v[a[..., 3] > 0] = a[a[..., 3] > 0]
    Image.fromarray(np.concatenate([np.concatenate([s[:, :288]], 1), s[:, 288:]], 0)).resize((288*5, 384*5), 0).save(sys.argv[1])
