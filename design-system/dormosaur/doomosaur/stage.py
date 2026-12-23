"""Draws the Smash Your Sched stage: python stage.py <mobile/assets/event> <mobile/src/event/sprites.ts>
Everything is authored here at native pixel size. Land shapes: Natural Earth 1:110m (public domain)."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw
import heroes
OUT, TS = sys.argv[1], sys.argv[2]
K = '#050C09'
def rgb(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def new(w, h): return np.zeros((h, w, 4), np.uint8)
def put(a, m, c, al=255): a[m] = (*rgb(c), al)
def grid(w, h): y, x = np.mgrid[:h, :w]; return x.astype(float), y.astype(float)
def save(a, name, s, colors=0):
    im = Image.fromarray(a); im = im.resize((im.width*s, im.height*s), 0)
    if colors: im = im.quantize(colors, method=Image.FASTOCTREE, dither=0)
    im.save(f'{OUT}/{name}.png', optimize=True)
def noise(w, h, cell, seed, wrap=False):
    r = np.random.default_rng(seed); gw, gh = math.ceil(w/cell)+2, math.ceil(h/cell)+2
    g = r.random((gh, gw))
    if wrap: g[:, round(w/cell):] = g[:, :gw-round(w/cell)]
    x, y = grid(w, h); x /= cell; y /= cell; i, j = x.astype(int), y.astype(int); u, v = x-i, y-j; u = u*u*(3-2*u); v = v*v*(3-2*v)
    return (g[j, i]*(1-u)+g[j, i+1]*u)*(1-v)+(g[j+1, i]*(1-u)+g[j+1, i+1]*u)*v
def fbm(w, h, cell, seed, n=4, wrap=False):
    o = 0; t = 0
    for k in range(n): o = o+noise(w, h, max(cell/2**k, 1), seed+k*7, wrap)*.5**k; t += .5**k
    return o/t
BAY = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
def dith(v, cols, amt=1.0):
    """v in 0..1 to a palette, with ordered dithering between neighbours."""
    h, w = v.shape; b = np.tile(BAY, (h//4+1, w//4+1))[:h, :w]
    i = np.clip(np.round(v*(len(cols)-1)+b*amt), 0, len(cols)-1).astype(int)
    a = new(w, h); a[..., :3] = np.array([rgb(c) for c in cols])[i]; a[..., 3] = 255; return a
def shift(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape
    o[max(dy,0):h+min(dy,0), max(dx,0):w+min(dx,0)] = m[max(-dy,0):h-max(dy,0), max(-dx,0):w-max(dx,0)]; return o
def grow(m): return m|shift(m,1,0)|shift(m,-1,0)|shift(m,0,1)|shift(m,0,-1)
def poly(w, h, pts):
    im = Image.new('L', (w*4, h*4)); ImageDraw.Draw(im).polygon([(x*4, y*4) for x, y in pts], fill=255)
    return np.array(im).reshape(h, 4, w, 4).mean((1, 3)) > 127
def walk(m, x, y, n, ang, r, wob=.7):
    """A wandering crack."""
    pts = []
    for _ in range(n):
        x += math.cos(ang); y += math.sin(ang); ang += (r.random()-.5)*2*wob
        if 0 <= int(y) < m.shape[0] and 0 <= int(x) < m.shape[1]: m[int(y), int(x)] = True; pts.append((x, y, ang))
    return pts

# ── Sky: a calm one and an incursion one, faded between ──
W, H = 150, 300
x, y = grid(W, H)
cx, cy = 82, 92
dx, dy = (x-cx)/1.0, (y-cy)*1.35
rad, th = np.hypot(dx, dy), np.arctan2(dy, dx)
swirl = fbm(W, H, 26, 3)
sw = np.clip(((th+rad*.035+swirl*3.2) % (2*np.pi))/(2*np.pi), 0, 1); arms = .5+.5*np.sin(th*3+rad*.11+swirl*7)
clouds = arms*np.exp(-((rad-46)/40)**2)
band = fbm(W, H*3, 30, 9)[::3][:H]
low = np.clip((y-96)/150, 0, 1)
v = .05+low**1.5*.9+clouds*.20*(1-low)+(band-.5)*.22*(.35+low)
calm = dith(np.clip(v, 0, 1), ['#050B0B','#071614','#0A231D','#0E3429','#154A37','#216548','#3A8455','#6BA65C','#A8C565','#E2DF83'], .9)
v2 = .06+low**1.4*.8+clouds*.42*(1-low*.6)+(band-.5)*.26*(.4+low)
red = dith(np.clip(v2, 0, 1), ['#0B0507','#1C080C','#330C12','#541218','#7F1B1D','#AC2F20','#D45426','#F0883A','#FBC065','#FFEFB0'], .9)
r = np.random.default_rng(5)
for _ in range(70):
    sx, sy = r.integers(0, W), r.integers(0, 150); c = ['#CFE8D8','#7FA892','#F3EFDF'][r.integers(0, 3)]
    if clouds[sy, sx] < .35:
        calm[sy, sx, :3] = rgb(c); red[sy, sx, :3] = rgb('#E8A58A')
save(calm, 'sky', 6, 64); save(red, 'sky-red', 6, 64)

# ── Castle Doom ──
h = 210; c = new(W, h); x, y = grid(W, h)
def layer(base, lit, dark, parts, windows=()):
    m = np.zeros((h, W), bool)
    for p in parts: m |= p
    put(c, m, base)
    put(c, m & ~shift(m, 1, 0), lit); put(c, m & ~shift(m, 0, 1) & ~shift(m, 1, 0), lit)
    put(c, m & ~shift(m, -1, 0), dark)
    return m
def box(x0, y0, x1, y1): return (x >= x0) & (x <= x1) & (y >= y0) & (y <= y1)
def tower(cx, w, top, roof, bot=h, flare=2):
    """Shaft, a flared battlement and a needle roof."""
    m = box(cx-w, top, cx+w, bot) | box(cx-w-flare, top, cx+w+flare, top+4)
    for k in range(cx-w-flare, cx+w+flare+1): 
        if (k-cx+w+flare) % 3 != 2: m |= box(k, top-2, k, top)
    if roof: m |= poly(W, h, [(cx-w-1, top-1), (cx+w+2, top-1), (cx+.9, top-roof), (cx+.1, top-roof)]) | box(cx, top-roof-3, cx, top-roof)
    return m
def ridge(base, amp, cell, seed): return y > base-amp*(fbm(W, 1, cell, seed, 4)[0]*2-1)[None, :]
far = ridge(150, 34, 34, 21) | poly(W, h, [(112, 175), (132, 104), (138, 112), (150, 92), (150, 175)]) | poly(W, h, [(0, 170), (0, 118), (9, 104), (16, 122), (30, 165)])
layer('#1E5A44', '#2F7A57', '#174836', [far])
back = [tower(28, 4, 98, 24), tower(112, 5, 92, 30), tower(127, 3, 116, 20), tower(44, 4, 78, 26), tower(96, 4, 70, 30)]
layer('#0F3A2C', '#2A7A55', '#0B2B21', back+[box(28, 118, 128, h)])
crag = poly(W, h, [(0, 178), (10, 172), (18, 160), (26, 156), (33, 146), (44, 141), (60, 138), (84, 138), (100, 141), (110, 149), (121, 153), (130, 165), (142, 171), (150, 176), (150, 210), (0, 210)])
keep = [box(38, 112, 104, 160), tower(38, 6, 104, 30), tower(104, 7, 100, 36), tower(56, 5, 82, 34), tower(86, 5, 76, 40), box(60, 84, 82, 150), tower(71, 10, 58, 0, 140, 3)]
spire = poly(W, h, [(60, 55), (83, 55), (75, 34), (72.4, 6), (70.6, 6), (68, 34)]) | box(71, 0, 71, 8) | box(69, 3, 73, 3)
horns = poly(W, h, [(59, 57), (62, 57), (57.5, 41)]) | poly(W, h, [(81, 57), (84, 57), (85.5, 41)])
front = layer('#081C16', '#3F9A68', '#050F0C', keep+[spire, horns])
rock = fbm(W, h, 9, 31)
layer('#071611', '#1E5A40', '#050C09', [crag]); put(c, crag & (rock > .6) & (y > 150), '#0C261D'); put(c, crag & (rock < .36), '#040A08')
# masonry
r = np.random.default_rng(2)
for _ in range(150):
    bx, by = r.integers(34, 110), r.integers(60, 150)
    if front[by, bx] and front[by, min(bx+2, W-1)] and tuple(c[by, bx, :3]) == rgb('#081C16'): c[by, bx:bx+2, :3] = rgb('#0E2C22')
glow = np.zeros((h, W), bool); g = new(W, h)
def window(cx, y0, w, hh, cols=('#F4FFB8', '#B8F56A', '#4FD06A', '#1E8A4C')):
    m = box(cx-w, y0, cx+w, y0+hh) | ((np.hypot((x-cx)/(w+.4), (y-y0)/(w+1.6)) <= 1) & (y <= y0))
    ring = grow(m) & ~m; put(c, ring, '#050C09')
    for a in (c, g):
        put(a, m, cols[2]); put(a, m & (np.abs(x-cx) <= max(w-1, 0)) & (y < y0+hh*.75), cols[1])
        put(a, m & (np.abs(x-cx) < 1) & (y < y0+hh*.45), cols[0]); put(a, m & (((y-y0) % 4 == 3)), cols[3])
    return m
# the great window: Doom's mask in stained glass
R = np.hypot(x-71, y-70); rose = R <= 8.5
put(c, grow(rose) & ~rose, '#DDAF45'); 
for a in (c, g):
    put(a, rose, '#1E8A4C'); put(a, rose & (np.sin(np.arctan2(y-70, x-71)*8) > 0), '#4FD06A'); put(a, R <= 5.6, '#B8F56A')
mask = ['.#######.', '#########', '#..###..#', '##..#..##', '####.####', '.###.###.', '.#.#.#.#.', '..#####..']
for a in (c, g):
    for j, line in enumerate(mask):
        for i, q in enumerate(line):
            if q == '#': a[66+j, 67+i, :3] = rgb('#0A2419')
for wx, wy, ww, wh in [(64, 92, 1, 12), (71, 90, 2, 16), (78, 92, 1, 12), (38, 114, 1, 8), (104, 112, 2, 9), (56, 94, 1, 7), (86, 90, 1, 8), (47, 122, 1, 8), (95, 122, 1, 8), (28, 106, 0, 5), (112, 102, 1, 5), (44, 88, 0, 5), (96, 82, 0, 6), (127, 124, 0, 4)]: window(wx, wy, ww, wh)
gate = window(71, 126, 5, 12, ('#FFF3B0', '#FBC65A', '#E08A2C', '#A65A1C'))
for bx in (68, 71, 74): put(c, gate & (x == bx), '#050C09')
put(c, poly(W, h, [(64, 139), (79, 139), (96, 172), (120, 210), (60, 210), (72, 172)]), '#0E2C22')
for k in range(0, 70, 4): put(c, poly(W, h, [(64, 139), (79, 139), (96, 172), (120, 210), (60, 210), (72, 172)]) & (y == 141+k), '#1B4A38')
save(c, 'castle', 6, 64)
a = g.copy(); lit = a[..., 3] > 0; halo = np.zeros((h, W))
hy, hx = np.nonzero(lit)
for dx0 in range(-6, 7):
    for dy0 in range(-6, 7):
        d = math.hypot(dx0, dy0)
        if d <= 6: halo = np.maximum(halo, shift(lit, dx0, dy0)*(1-d/7))
b = np.tile(BAY, (h//4+1, W//4+1))[:h, :W]
a = new(W, h); lv = np.round(np.clip(halo+b*.25, 0, 1)*4)/4; a[..., :3] = rgb('#9BFF7A'); a[..., 3] = (lv*120).astype(np.uint8); save(a, 'castle-glow', 3)

# ── Rampart ──
gh = 72; x, y = grid(W, gh); a = new(W, gh); n = fbm(W, gh, 7, 41, 3, True)
put(a, y >= 0, '#2B3A35')
for row in range(5):
    y0 = 9+row*13; off = (row % 2)*15
    for k in range(-1, 6):
        x0 = k*30+off; m = (x > x0) & (x < x0+30) & (y > y0) & (y < y0+13); tone = ['#33443E', '#2C3B36', '#374A43', '#2F403A'][(k*3+row*5) % 4]
        put(a, m, tone); put(a, m & (y == y0+1), '#4A5F57'); put(a, m & (x == x0+1), '#42564E'); put(a, m & (y == y0+12), '#1E2A26')
        put(a, m & (n > .66), '#26342F')
    put(a, (y == y0) , '#0B120F')
for row in range(5):
    for k in range(-1, 6):
        x0 = k*30+(row % 2)*15; put(a, (x == x0) & (y > 9+row*13) & (y < 22+row*13), '#0B120F')
put(a, y < 9, '#4F665D'); put(a, y < 1, K); put(a, (y >= 1) & (y < 3), '#8FA79B'); put(a, (y >= 7) & (y < 9), '#22302B'); put(a, (x % 25 == 0) & (y > 2) & (y < 8), '#33443E')
moss = (y < 4+5*fbm(W, 1, 6, 77, 3, True)[0][None, :]**1.5*1.6) & (y >= 1); put(a, moss, '#2B7449'); put(a, moss & (y < 3), '#5FB373'); put(a, moss & ~shift(moss, 0, -1) & (y > 3), '#174D33')
RUNES = ['x.x|.x.|.x.|x.x', 'xxx|x..|xx.|x..', '.x.|x.x|.x.|.x.', 'x..|xx.|x.x|x..', 'xxx|.x.|x.x|x.x', 'x.x|xxx|..x|..x']
for k, s in enumerate(RUNES[:5]):
    for j, line in enumerate(s.split('|')):
        for i, q in enumerate(line):
            if q == 'x': a[14+j, 14+k*30+i, :3] = rgb('#7BEB6E')
save(a, 'ground', 6, 64)

# ── Three Earths ──
land = json.load(open('ne-land-110m.json'))
def landmask(D, lon0):
    S = 8; im = Image.new('L', (2*D*S, D*S)); d = ImageDraw.Draw(im)
    for f in land['features']:
        geo = f['geometry']; polys = [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']
        for p in polys:
            for o in (-360, 0, 360): d.polygon([((lo-lon0+o)/360*2*D*S, (90-la)/180*D*S) for lo, la in p[0]], fill=255)
    return np.array(im).reshape(D, S, 2*D, S).mean((1, 3)) > 118
def world(D, kind, seed):
    m = landmask(D, 60); w = 2*D; n = fbm(w, D, 9, seed, 4, True); n2 = fbm(w, D, 14, seed+50, 4, True); x, y = grid(w, D); lat = np.abs(y/D-.5)*2
    a = new(w, D); coast = grow(m) & ~m
    if kind == 'earth':
        put(a, ~m, '#1D5FA8'); put(a, ~m & (n > .55), '#2A78C4'); put(a, ~m & (n < .38), '#174A88'); put(a, coast, '#4FA3DE')
        put(a, m, '#4E9B4A'); put(a, m & (n > .56), '#C2A862'); put(a, m & (n < .42), '#2F7A41'); put(a, lat > .86, '#EAF6F4')
        cl = n2 > .6; put(a, cl, '#F6FBF8'); put(a, cl & ~shift(n2 > .6, 0, -1), '#B9D3DD')
    elif kind == 'ember':
        put(a, ~m, '#3A1210'); put(a, ~m & (n > .55), '#541A12'); put(a, m, '#7E2C18'); put(a, m & (n > .52), '#A8431D')
        rid = np.abs(n2-.5); put(a, rid < .035, '#F0762B'); put(a, rid < .014, '#FFE08A'); put(a, coast & (n > .45), '#D9531F')
    else:
        put(a, ~m, '#0B2A22'); put(a, ~m & (n > .55), '#10382D'); put(a, m, '#2B7449'); put(a, m & (n > .55), '#4C9A66'); put(a, m & (n < .42), '#1B5637'); put(a, coast, '#7BEB6E')
        r = np.random.default_rng(seed)
        for _ in range(D*2):
            i, j = r.integers(0, w), r.integers(4, D-4)
            if m[j, i]: a[j, i, :3] = rgb('#D8FF8A')
        rid = np.abs(n2-.5); put(a, rid < .012, '#B8FF6A')
    return a
def shade(D, rim, halo, P=8):
    S = D+2*P; x, y = grid(S, S); cx = cy = S/2-.5; R = np.hypot(x-cx, y-cy); a = new(S, S)
    b = np.tile(BAY, (S//4+1, S//4+1))[:S, :S]; inside = R <= D/2-.4
    lx, ly = (x-cx)/(D/2), (y-cy)/(D/2); lz = np.sqrt(np.clip(1-lx*lx-ly*ly, 0, 1)); l = -.62*lx-.5*ly+.6*lz
    dark = np.round(np.clip((.52-l)*1.25+b*.16, 0, .86)*6)/6; put(a, inside, '#030807'); a[..., 3] = np.where(inside, (dark*255).astype(np.uint8), 0)
    hot = inside & (l > .93); put(a, hot, '#FFFFFF', 70); put(a, inside & (R > D/2-2) & (l > .1), rim, 210)
    put(a, (R > D/2-.9) & (R <= D/2+.6), K)
    out = (R > D/2+.6); f = np.clip(1-(R-D/2)/P, 0, 1)*np.clip(.55-.5*(lx*.62+ly*.5), .15, 1); lv = np.round(np.clip(f+b*.22, 0, 1)*4)/4
    a[out, :3] = rgb(halo); a[out, 3] = (lv[out]*150).astype(np.uint8); return a
EARTHS = [('earth', 64, '#BFE6FF', '#7CC4FF', 1), ('ember', 50, '#FFD08A', '#FF6A2A', 2), ('doom', 44, '#D8FF8A', '#6BE05F', 3)]
maps = {}
for k, D, rim, halo, seed in EARTHS:
    w = world(D, k, seed*11); maps[k] = w; save(np.concatenate([w, w[:, :D]], 1), f'globe-{k}', 4, 48); save(shade(D, rim, halo), f'globe-{k}-shade', 4)
def ball(k, d, turn=0):
    m = maps[k]; D = m.shape[0]; S = d; x, y = grid(S, S); c0 = S/2-.5; lx, ly = (x-c0)/(d/2), (y-c0)/(d/2); r2 = lx*lx+ly*ly; ok = r2 <= 1
    lz = np.sqrt(np.clip(1-r2, 0, 1)); lon = (np.arctan2(lx, lz)/np.pi*D+D*(.9+turn)) % (2*D); lat = np.clip((np.arcsin(np.clip(ly, -1, 1))/np.pi+.5)*D, 0, D-1)
    a = m[lat.astype(int), lon.astype(int)].copy(); a[~ok] = 0; sh = ok & ((.6*lx+.5*ly-.5*lz) > .05); a[sh, :3] = (a[sh, :3]*.5).astype(np.uint8)
    e = ok & ~(shift(ok, 1, 0) & shift(ok, -1, 0) & shift(ok, 0, 1) & shift(ok, 0, -1)); a[e] = (*rgb(K), 255); return a

# ── Masonry: every size, material and stage of damage ──
MAT = [dict(o='#0C3B45', b='#8FD8D6', l='#E9FFFB', m='#B5ECE6', d='#4F9FA8', k='#F6FFFE', k2='#2E7580'), dict(o='#26140A', b='#B9793C', l='#E8B26C', m='#A2652F', d='#6A3F1C', k='#2C170B', k2='#8A5328'), dict(o='#0B120F', b='#93A29B', l='#D5DED8', m='#82918A', d='#4C5B55', k='#17211D', k2='#66756E')]
def slab(w, h, mat, kind, stage, seed):
    c = MAT[mat]; r = np.random.default_rng(seed); a = new(w, h); x, y = grid(w, h); put(a, x >= 0, c['b']); n = fbm(w, h, 5, seed)
    if mat == 0:
        put(a, n > .55, c['m']); 
        for o in range(-h, w, 15): put(a, ((x+y-o-h) % 60 >= 0) & (x+y >= o+h) & (x+y < o+h+3), c['l'])
        put(a, ((x+y) % 15 == 5), c['m'])
    elif mat == 1:
        if kind == 'crate':
            step = max(6, h//4)
            for j in range(0, h, step): put(a, (y >= j) & (y < j+step) & ((j//step) % 2 == 1), c['m']); put(a, y == j, c['d'])
            put(a, (n > .62) & (y % 3 == 1), c['d'])
            for x0 in (0, w-7): f = (x >= x0) & (x < x0+7); put(a, f, c['b']); put(a, f & ((x == x0) | (x == x0+1)), c['l']); put(a, f & (x == x0+6), c['d']); [put(a, (x == x0+3) & (y == yy), c['o']) for yy in (4, h-5)]
        elif kind == 'beam':
            put(a, (y == h//2) & (n > .4), c['m']); put(a, (np.abs(n-.5) < .04), c['d'])
            for x0 in (5, w-6): put(a, (x == x0) & (y == h//2), c['o'])
            put(a, (x < 3) | (x >= w-3), c['m'])
        else:
            put(a, x == w//2, c['m']); put(a, (np.abs(n-.5) < .04), c['d'])
    else:
        put(a, n > .58, c['m']); put(a, n < .34, c['l'] if kind != 'crate' else '#A5B3AC')
        if kind == 'crate':
            step = max(9, h//3)
            for j in range(step, h-4, step): put(a, y == j, c['d']); put(a, y == j+1, c['l'])
            for j in range(0, h, step):
                for q in ((w//3) if (j//step) % 2 else w//2, None if (j//step) % 2 == 0 else 2*w//3):
                    if q: put(a, (x == q) & (y > j) & (y < j+step), c['d']); put(a, (x == q+1) & (y > j+1) & (y < j+step), c['l'])
        elif kind == 'beam':
            for q in range(w//4, w-4, max(10, w//4)): put(a, x == q, c['d']); put(a, x == q+1, c['l'])
        elif h > 14:
            for q in range(9, h-5, 10): put(a, y == q, c['d']); put(a, y == q+1, c['l'])
            put(a, (y < 4) | (y >= h-4), c['m']); put(a, (y == 4) | (y == h-5), c['d'])
    put(a, (y == 1) | (x == 1), c['l']); put(a, (y == h-2) | (x == w-2), c['d'])
    if kind == 'crate': put(a, (y == h-3), c['d'])
    if stage:
        m = np.zeros((h, w), bool)
        for _ in range(max(1, round(w*h/420*(1 if stage == 1 else 2.2)))):
            side = r.integers(0, 4); sx, sy = (r.integers(0, w), 0 if side == 0 else h-1) if side < 2 else (0 if side == 2 else w-1, r.integers(0, h))
            pts = walk(m, sx, sy, int(max(w, h)*(.35+.3*r.random())), math.atan2(h/2-sy, w/2-sx), r)
            if len(pts) > 5: px, py, an = pts[len(pts)//2]; walk(m, px, py, int(max(w, h)*.2), an+(1 if r.random() < .5 else -1), r)
        put(a, shift(m, 1, 1) & (a[..., 3] > 0), c['l'] if mat != 0 else c['k2']); put(a, m, c['k'])
    put(a, (x == 0) | (y == 0) | (x == w-1) | (y == h-1), c['o'])
    for qx, qy in ((0, 0), (w-1, 0), (0, h-1), (w-1, h-1)): a[qy, qx] = 0
    if stage == 2:
        for _ in range(3 if w*h > 500 else 1):
            qx, qy = [(0, 0), (w, 0), (0, h), (w, h)][r.integers(0, 4)]; q = r.integers(3, 6) if min(w, h) > 10 else 2
            gone = (np.abs(x+.5-qx)+np.abs(y+.5-qy)) < q; a[gone] = 0; put(a, grow(gone) & ~gone & (a[..., 3] > 0), c['o'])
    return a
cells = {}
PI, BE = [18, 42, 75], [84, 90, 96, 132, 180]
for m in range(3):
    for s in range(3):
        for h0 in PI: cells[f'p{m}{h0}{s}'] = slab(12 if h0 == 18 else 8, round(h0/1.5), m, 'pillar', s, 300+m*50+h0+s)
        for w0 in BE: cells[f'b{m}{w0}{s}'] = slab(round(w0/1.5), 8, m, 'beam', s, 500+m*50+w0+s)
# power core: iron cage round a living green cell
def core(s):
    w, h = 27, 30; a = new(w, h); x, y = grid(w, h); body = (x >= 1) & (x <= 25) & (y >= 1) & (y <= 28); put(a, (x >= 0) & ((x > 0) & (x < 26) | (y > 1) & (y < 28)), K); put(a, body, '#434F4C')
    cell = np.hypot((x-13)/9.4, (y-14.5)/9.4) <= 1; put(a, grow(grow(cell)) & body, '#DDAF45'); put(a, grow(cell) & body, K); R = np.hypot(x-13, y-14.5)
    pal = [('#158A4B', '#3BD65F', '#B8FF6A', '#F6FFE0'), ('#1E9A50', '#7BEB6E', '#E4FF9A', '#FFFFFF'), ('#3BD65F', '#B8FF6A', '#F6FFE0', '#FFFFFF')][s]
    put(a, cell, pal[0]); put(a, cell & (R < 7.5), pal[1]); put(a, cell & (R < 5), pal[2]); put(a, cell & (R < 2.6), pal[3])
    put(a, cell & ((np.abs(x-13) == 4) | (y == 14)), '#1B2622') if s < 2 else None
    for q in ((3, 3), (23, 3), (3, 26), (23, 26)): put(a, np.hypot(x-q[0], y-q[1]) < 1.5, '#CBD3CD')
    put(a, (y == 1) & body, '#98A5A0'); put(a, (y == 28) & body, '#222B29'); return a
for s in range(3): cells[f'k{s}'] = core(s)
# champions, and the cracks that spread over them
cells.update(heroes.cells())
for s0 in (1, 2):
    a = new(44, 44); m = np.zeros((44, 44), bool); r = np.random.default_rng(6+s0)
    for q in range(3 if s0 == 1 else 7):
        an = q*2.4+s0; sx, sy = 22+21*math.cos(an), 22+21*math.sin(an); pts = walk(m, sx, sy, 15 if s0 == 1 else 20, an+math.pi+(r.random()-.5), r)
        if len(pts) > 5: px, py, d0 = pts[len(pts)//2]; walk(m, px, py, 8, d0+(1 if q % 2 else -1), r)
    put(a, shift(m, 1, 1), '#FFFFFF', 110); put(a, m, K); a[~((np.abs(grid(44, 44)[0]-21.5) < 21) & (np.abs(grid(44, 44)[1]-21.5) < 21))] = 0; cells[f'x{s0}'] = a
# doomsteel: nothing breaks it. Upright walls, floating ledges and sliding gates
def steel(w, h, kind):
    a = new(w, h); x, y = grid(w, h); n = fbm(w, h, 6, w*7+h); up = h > w
    put(a, x >= 0, '#2B3632'); put(a, n > .56, '#34423D'); put(a, n < .36, '#222B28')
    t, s, L = (y, x, h) if up else (x, y, w); W0 = w if up else h
    put(a, s <= 2, '#6E807A'); put(a, s == 1, '#A9B8B1'); put(a, s >= W0-3, '#161D1B')
    for q in range(10, L-6, 20): put(a, t == q, '#0B120F'); put(a, t == q+1, '#55645F')
    for q in range(5, L-2, 10): put(a, (np.abs(t-q) < 1) & ((s == 3) | (s == W0-4)), '#CBD3CD')
    c0 = W0//2
    if kind == 'gate':
        for q in range(0, L, 9): put(a, (np.abs(s-c0+.5) <= 2.6) & (((t+np.abs(s-c0+.5)) % 9) < 3), '#DDAF45')
        put(a, (t < 5) | (t >= L-5), '#A67522'); put(a, (t == 1) | (t == L-4), '#FBE08A')
    else:
        for q in range(16, L-6, 20): put(a, np.abs(t-q)+np.abs(s-c0+.5) < 3.6, '#0B120F'); put(a, np.abs(t-q)+np.abs(s-c0+.5) < 2.6, '#1B9A4C'); put(a, np.abs(t-q)+np.abs(s-c0+.5) < 1.3, '#D9FF8A')
    if kind == 'wall': put(a, y < 4, '#4F665D'); put(a, y == 1, '#A9B8B1'); put(a, y == 4, '#0B120F')
    put(a, (x == 0) | (y == 0) | (x == w-1) | (y == h-1), K)
    for qx, qy in ((0, 0), (w-1, 0), (0, h-1), (w-1, h-1)): a[qy, qx] = 0
    return a
for h0 in (90, 120, 150, 180, 210, 240): cells[f'sw{h0}'] = steel(12, round(h0/1.5), 'wall')
for w0 in (96, 132, 180, 264): cells[f'sl{w0}'] = steel(round(w0/1.5), 10, 'ledge')
for h0 in (90, 120): cells[f'sg{h0}'] = steel(12, round(h0/1.5), 'gate')
# an energy shield, three frames of shimmer
for k in range(3):
    S = 60; a = new(S, S); x, y = grid(S, S); X, Y = x-29.5, y-29.5; e = (np.abs(X)**3.2+np.abs(Y)**3.2)**(1/3.2); hexa = np.abs(((x+(np.floor(y/6) % 2)*4) % 8)-3.5)+np.abs((y % 6)-2.5)*.9
    b = np.tile(BAY, (15, 15)); ins = e < 28; put(a, ins, '#4EE07A', 46); put(a, ins & (hexa > 4.1), '#B8FF6A', 105); put(a, ins & (e > 24), '#7BEB6E', 130); put(a, (e >= 26.4) & ins, '#E9FFB0', 235); put(a, (e >= 28) & (e < 29.2), '#0E5A36', 220)
    band = ((X+Y+k*22) % 66); put(a, ins & (band < 5), '#F6FFE0', 130); cells[f'w{k}'] = a
# rubble: four pieces of each material, plus green embers
r = np.random.default_rng(8)
for m in range(4):
    for k in range(4):
        a = new(9, 9); an = np.sort(r.random(3 if m == 0 else 5)*2*np.pi); q = poly(9, 9, [(4.5+math.cos(t)*4.2, 4.5+math.sin(t)*4.2*(1 if m != 1 else .5)) for t in an]) | ((np.hypot(*(v-4 for v in grid(9, 9)))) < 1.6)
        c = MAT[m] if m < 3 else dict(b='#7BEB6E', l='#F6FFE0', o='#158A4B'); put(a, grow(q), c['o']); put(a, q, c['b']); put(a, q & ~shift(q, 0, 1), c['l']); cells[f'r{m}{k}'] = a
order = sorted(cells, key=lambda k: -cells[k].shape[0]); AW = 500; px = py = row = 0; rects = {}; rows = []
for k in order:
    h0, w0 = cells[k].shape[:2]
    if px+w0+2 > AW: px = 0; py += row+2; row = 0
    rects[k] = [px+1, py+1, w0, h0]; px += w0+2; row = max(row, h0)
AH = py+row+3; at = new(AW, AH)
for k, (X, Y, w0, h0) in rects.items(): at[Y:Y+h0, X:X+w0] = cells[k]
save(at, 'blocks', 4)

# ── Effects: rows of ten 80 px frames ──
F, N = 80, 10; x, y = grid(F, F); X, Y = x-39.5, y-39.5; R = np.hypot(X, Y); T = np.arctan2(Y, X)
def burst(pal, seed, big=37, smoke=True):
    fr = []; n = fbm(F, F, 13, seed); n3 = fbm(F, F, 6, seed+3)
    for k in range(N):
        t = (k+.6)/N; rr = big*(1-(1-t)**2.6); edge = rr*(.72+.56*n); heat = 1.15-R/np.maximum(edge, 1)*.8-t*1.05+(n3-.5)*.9
        a = new(F, F); inside = R < edge; hole = R < rr*max(0, t-.42)*1.5*(.6+.8*n3); lv = np.digitize(heat, [-.30, -.08, .10, .28, .48, .72])
        for q, c in enumerate(pal): put(a, inside & ~hole & (lv == q), c)
        if not smoke or t > .85: a[(lv == 0)] = 0
        a[hole] = 0
        if t > .7: a[n3 < (t-.7)*1.9+.12] = 0
        rim = inside & ~hole & (a[..., 3] > 0); a[(grow(rim) & ~rim)] = (*rgb(K), 255) if t < .8 else 0
        if t > .15:
            rs = np.random.default_rng(seed+1)
            for _ in range(14):
                an, sp = rs.random()*6.28, .75+rs.random()*.5; ex, ey = 39.5+math.cos(an)*rr*sp*1.12, 39.5+math.sin(an)*rr*sp*1.12
                if t < .75+.2*rs.random(): put(a, (np.abs(x-ex) < 1.3) & (np.abs(y-ey) < 1.3), pal[-2])
        fr.append(a)
    return fr
def ring(cols, wid=5):
    fr = []
    for k in range(N):
        t = (k+1)/N; rr = 39*(1-(1-t)**2.2); w = wid*(1-t)+.8; a = new(F, F); d = np.abs(R-rr); put(a, d < w+1.2, cols[2]); put(a, d < w*.75, cols[1]); put(a, d < w*.35, cols[0])
        if t > .55: b = np.tile(BAY, (20, 20)); a[(b+.47) < (t-.55)*2] = 0
        fr.append(a)
    return fr
def portal():
    fr = []
    for k in range(N):
        t = k/(N-1); op = min(1, t*4)*min(1, (1-t)*4+.12); a = new(F, F); e = np.hypot(X/(34*op+1), Y/(13*op+1)); sp = np.sin(T*3-k*1.3+e*7)
        put(a, e < 1.12, K); put(a, e < 1.04, '#B8FF6A'); put(a, e < .93, '#1B8A4C'); put(a, (e < .93) & (sp > .2), '#4EE07A'); put(a, (e < .8) & (sp > .75), '#F6FFE0'); put(a, e < .42, '#03110C'); fr.append(a)
    return fr
def vortex():
    fr = []
    for k in range(N):
        a = new(F, F); s = np.sin(T*4+np.log(R+3)*5.5+k*2*np.pi/N*2); f = 1-R/39; b = np.tile(BAY, (20, 20)); on = (s+f*.9 > .55-b*.4) & (R < 38)
        put(a, on, '#1B8A4C'); put(a, on & (R < 28), '#4EE07A'); put(a, on & (R < 17), '#D9FF8A'); put(a, R < 7+(k % 2), K); put(a, R < 5, '#03110C'); fr.append(a)
    return fr
def collide():
    fr = []; b = burst(['#2A0B0E', '#7F1B1D', '#C23A1E', '#F0762B', '#FFB347', '#FFF3B0', '#FFFFFF'], 91, 39)
    for k in range(N):
        a = new(F, F); 
        if k < 4:
            gap = [22, 15, 10, 7][k]
            put(a, (np.abs(X) < 2+k*2) & (np.abs(Y) < 16+k*6-np.abs(X)*3), '#FFF3B0')
            for nm, sg in (('earth', -1), ('ember', 1)):
                s = ball(nm, 26, k*.05); ox, oy = int(40+sg*gap-13), 27; q = s[..., 3] > 0; v = a[oy:oy+26, ox:ox+26]; v[q[:, :v.shape[1]]] = s[:, :v.shape[1]][q[:, :v.shape[1]]]
            put(a, (np.abs(X)*2.4+np.abs(Y) < 6+k*5) & (k > 0), '#FFFFFF')
        elif k == 4: put(a, R < 34, '#FFF3B0'); put(a, R < 28, '#FFFFFF'); put(a, (np.abs(X) < 2) | (np.abs(Y) < 2), '#FFFFFF')
        else: a = b[k-2 if k < 9 else 9]
        fr.append(a)
    return fr
G = ['#0B2B21', '#0E5A36', '#1B9A4C', '#4EE07A', '#A9FF5E', '#E9FFB0', '#FFFFFF']
FX = [burst(G, 61), burst(['#22302B', '#33443E', '#4F665D', '#7D9187', '#AEBDB4', '#D5DED8', '#F3F6F1'], 71, 30), ring(['#FFFFFF', '#B8FF6A', '#1B9A4C']), portal(), vortex(), collide()]
save(np.concatenate([np.concatenate(f, 1) for f in FX], 0), 'fx', 3, 96)
bw, bh = 48, 200; bolts = []
for v in range(4):
    r = np.random.default_rng(20+v); m = np.zeros((bh, bw), bool); bx = 24.; tgt = 24
    path = []
    for yy in range(bh):
        if yy % 9 == 0: kink = (r.random()-.5)*3.2
        bx += kink*.8; bx += (tgt-bx)*.02 if yy < bh-40 else (tgt-bx)*.12; bx = min(max(bx, 7), 41); path.append(bx); m[yy, max(0, int(bx)-1):int(bx)+2] = True
    twig = np.zeros_like(m)
    for s in range(30, 170, 32): walk(twig, path[s], s, 24, math.pi/2+(.8 if r.random() < .5 else -.8), r, .5)
    a = new(bw, bh); g1 = grow(grow(grow(m))) | grow(twig); put(a, g1, '#1B9A4C', 200); put(a, grow(m) | twig, '#A9FF5E'); put(a, m, '#FFFFFF'); bolts.append(a)
save(np.concatenate(bolts, 1), 'bolts', 3, 32)

# ── The launcher: an iron gauntlet fork ──
w, h = 44, 70
def limb(a, pts, r0, r1, cols):
    x, y = grid(w, h); best = np.full((h, w), 1e9); side = np.zeros((h, w)); 
    for i in range(len(pts)-1):
        (x0, y0), (x1, y1) = pts[i], pts[i+1]; L2 = (x1-x0)**2+(y1-y0)**2; t = np.clip(((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/L2, 0, 1); d = np.hypot(x-x0-t*(x1-x0), y-y0-t*(y1-y0)); rr = r0+(r1-r0)*((i+t)/(len(pts)-1)); q = d-rr
        s = x-(x0+t*(x1-x0)); side = np.where(q < best, s/rr, side); best = np.minimum(best, q)
    put(a, best <= 1, K); m = best <= 0; put(a, m, cols[1]); put(a, m & (side < -.35), cols[0]); put(a, m & (side > .4), cols[2]); return m
IR = ('#CBD3CD', '#7C8A84', '#434F4C'); GO = ('#FBE08A', '#DDAF45', '#A67522')
def claw(a, cx, lean):
    x, y = grid(w, h); limb(a, [(cx, 17), (cx+lean, 9), (cx+lean*.2, 2)], 3.6, .8, IR); limb(a, [(cx-4, 17), (cx+4, 17)], 1.6, 1.6, GO)
    e = np.hypot(x-cx, y-12) <= 2.3; put(a, grow(e), K); put(a, e, '#4EE07A'); put(a, np.hypot(x-cx+.6, y-11.4) <= 1, '#F6FFE0')
b1 = new(w, h); limb(b1, [(23, 42), (31, 33), (35, 20)], 4.2, 3.2, IR); claw(b1, 35, 2); save(b1, 'sling-back', 4)
f1 = new(w, h); limb(f1, [(22, 69), (22, 42)], 5, 4.4, IR); limb(f1, [(21, 42), (13, 33), (10, 20)], 4.4, 3.2, IR); limb(f1, [(17, 44), (27, 44)], 2.2, 2.2, GO); limb(f1, [(16, 62), (28, 62)], 2, 2, GO); limb(f1, [(15, 68), (29, 68)], 2.4, 2.4, IR); claw(f1, 10, -2)
x, y = grid(w, h); 
for q in (50, 53, 56): put(f1, (y == q) & (np.abs(x-22) <= 2), '#7BEB6E')
save(f1, 'sling-front', 4)

# ── Power icons ──
def icon(k):
    a = new(26, 26); x, y = grid(26, 26); X, Y = x-12.5, y-12.5; R = np.hypot(X, Y); T = np.arctan2(Y, X)
    if k == 0:
        s = R < 7.2+4.6*np.cos(T*4)**6+1.6*np.cos(T*8+.4); put(a, grow(s), K); put(a, s, '#1B9A4C'); put(a, R < 7.6, '#4EE07A'); put(a, R < 5.4, '#B8FF6A'); put(a, R < 3, '#FFFFFF')
    elif k == 1:
        s = poly(26, 26, [(15, 1), (5, 14), (11.5, 14), (8, 25), (21, 10), (14, 10), (18.5, 1)]); put(a, grow(s), K); put(a, s, '#B8FF6A'); put(a, s & shift(s, 2, 1) & ~shift(s, -2, 0), '#4EE07A'); put(a, s & ~shift(s, 1, 0), '#FFFFFF')
    elif k == 2:
        e = np.hypot(X/11, Y/11); s = np.sin(T*2+e*6.5); put(a, e < 1.08, K); put(a, e < .98, '#1B9A4C'); put(a, (e < .98) & (s > 0), '#B8FF6A'); put(a, (e < .98) & (s > .8), '#FFFFFF'); put(a, e < .36, '#03110C')
    else:
        for nm, ox, oy in (('earth', 0, 1), ('ember', 11, 10)):
            s = ball(nm, 15); q = s[..., 3] > 0; a[oy:oy+15, ox:ox+15][q] = s[q]
        put(a, (np.abs(X)+np.abs(Y) < 5), '#FFF3B0'); put(a, ((np.abs(X-Y) < 1.2) & (np.abs(X+Y) < 11)), '#FFFFFF'); put(a, np.abs(X)+np.abs(Y) < 3, '#FFFFFF')
    return a
for k, nm in enumerate(['blast', 'storm', 'rift', 'incursion']): save(icon(k), f'power-{nm}', 4)

with open(TS, 'w', encoding='utf-8', newline='\n') as f:
    f.write('// Written by design-system/dormosaur/doomosaur/stage.py. Where each drawing sits in blocks.png, in art pixels.\n')
    f.write(f'export const SHEET = {{ w: {AW}, h: {AH} }}\nexport const CELL: Record<string, readonly [number, number, number, number]> = {{\n')
    for k in sorted(rects): f.write(f"  {k}: [{', '.join(map(str, rects[k]))}],\n")
    f.write('}\n')
print('atlas', AW, AH, len(rects))
