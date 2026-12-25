"""Dormo's campus in soft clay, photographed as the landing page's backgrounds.

blender -b --factory-startup --python-use-system-env --python scripts/landing-3d/campus.py -- <out folder> <shot ...> [--draft]
Shots: hero, day-0 to day-3 (morning, noon, sunset, night), garden, clouds, dawn and dawn-rim (splash screen), puff-0 to puff-2
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from studio import *
from soft import A, Mesh, ball, box, curve, cut, ell, field, join, lathe, melt, rot, tube

GRASS, GRASS2, PATH = '#9BD28C', '#6DB878', '#F4E3BD'
WALL, WALL2, TRIM, ROOF, ROOF2, GLASS, DOOR = '#FBF0DA', '#CFE9DA', '#FFFFFF', '#E9785C', '#2F7A59', '#8CC7E8', '#8A5A36'

# Every time of day: sun (from, power, colour), sky light (top, below, power), haze (colour, most), how strongly windows glow
TIMES = {
    'morning': dict(sun=((-900, 620, 500), 3.4, '#FFE7C2'), sky=('#DDF1FF', '#CFE6C9', .85), haze=('#DDEFE8', .86), lit=0),
    'noon': dict(sun=((300, 1200, 600), 3.0, '#FFF6DF'), sky=('#D6ECFF', '#EFE3B4', .76), haze=('#FFF3CF', .8), lit=0),
    'sunset': dict(sun=((-1000, 260, 260), 3.8, '#FFA66B'), sky=('#F9C9C6', '#E8A58F', .72), haze=('#FFD5BC', .84), lit=.55),
    'night': dict(sun=((700, 900, 500), .8, '#A9C8FF'), sky=('#4A70A8', '#24435F', .5), haze=('#1D3C5E', .8), lit=1.12),
}


def ground(x, z):
    """Height of the land: flat where the props stand, rolling behind, lower on the side the words are on."""
    far = np.clip((-z - 260) / 900, 0, 1); far = far * far * (3 - 2 * far); h = 0 * x
    for cx, cz, sx, sz, H in ((-520, -900, 620, 360, 62), (520, -1000, 640, 300, 34), (-900, -1900, 700, 380, 250), (-150, -2100, 620, 360, 190), (700, -2300, 900, 400, 120), (-1700, -2800, 900, 500, 420), (300, -3200, 1300, 500, 300), (1900, -3000, 1100, 500, 240)): h = h + H * np.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2)
    return far * (h + 9 * np.sin(x / 170 + z / 240) + 6 * np.sin(z / 130 - x / 310))


def trail(z, door): k = np.clip((z + 940) / 400, 0, 1); return door + k * (105 * np.sin((z + 940) / 300) + .1 * (z + 940))


def land(door):
    xs = np.sinh(np.linspace(-2.6, 2.6, 260)) / np.sinh(2.6) * 4200; zs = 900 - np.linspace(0, 1, 260) ** 1.8 * 5200; X, Z = np.meshgrid(xs, zs, indexing='ij'); lawn = sheet(X, Z, 0).paint(GRASS, .02, GRASS2, lambda p, n: .5 + .5 * np.sin(p[:, 0] / 260 + 1.2 * np.sin(p[:, 2] / 210)) * .8)
    if door is None: return lawn
    z = np.linspace(-930, 900, 240); w = 46 - np.clip(-z / 60, 0, 14); X, Z = np.meshgrid(np.linspace(-1, 1, 9), z, indexing='ij'); return join([lawn, sheet(trail(Z, door) + X * w, Z, 1.2 * (1 - X ** 6) + .15).paint(PATH, .05)])


def sheet(X, Z, up):
    Y = ground(X, Z) + up; e = 4.; n = np.stack([ground(X - e, Z) - ground(X + e, Z), np.full(X.shape, 2 * e), ground(X, Z - e) - ground(X, Z + e)], -1).reshape(-1, 3); n /= np.linalg.norm(n, axis=1, keepdims=True); k = X.shape[1]
    i, j = np.meshgrid(range(X.shape[0] - 1), range(k - 1), indexing='ij'); a = (i * k + j).ravel(); t = np.stack([a, a + k, a + k + 1, a, a + k + 1, a + 1], 1).reshape(-1, 3)
    return Mesh(np.stack([X, Y, Z], -1).reshape(-1, 3), n, t if Z[0, 1] < Z[0, 0] else t[:, ::-1])


def tree(kind, rng):
    trunk = tube([(0, -6, 0), (2, 30, 0), (0, 62, 0)], [8, 6, 5], 10, 3).paint('#A9744A', .05); tone = {'round': ('#5DB377', '#8ED48C'), 'tall': ('#3F9A72', '#74C795'), 'gold': ('#F0B44C', '#FBD984'), 'pink': ('#F2A3A6', '#FBD0CB')}
    if kind == 'tall': f = melt(16, ell((0, 74, 0), (34, 36, 34)), ell((0, 112, 0), (27, 38, 27)), ell((0, 148, 0), (17, 30, 17))); lo, hi = (-44, 30, -44), (44, 186, 44); key = 'tall'
    else:
        blobs = [ell((0, 88, 0), (36, 34, 36)), ell((rng.uniform(-8, 8), 118, 4), (23, 21, 23))] + [ell((np.cos(a) * 31, 80 + 11 * (i % 2) + rng.uniform(-3, 5), np.sin(a) * 31), (r, r * .92, r)) for i, (a, r) in enumerate(zip(np.linspace(0, 6.28, 9)[:-1] + rng.uniform(0, 1), rng.uniform(17, 23, 8)))]; f = melt(5, *blobs); lo, hi = (-64, 40, -64), (64, 150, 64); key = kind
    a, b = tone[key]; return join([trunk, field(f, lo, hi, 3.2, 2200).paint(a, .06, b, lambda p, n: n[:, 1] * .7 + (p[:, 1] - 80) / 160)])


def windows(x0, x1, y0, y1, nx, ny, z, w=.52, h=.62):
    """Frames and panes for a wall that faces the visitor."""
    F, G = [], []; dx, dy = (x1 - x0) / nx, (y1 - y0) / ny
    for i in range(nx):
        for j in range(ny): cx, cy, a, b = x0 + dx * (i + .5), y0 + dy * (j + .5), dx * w / 2, dy * h / 2; F.append(box(cx - a - 3, cx + a + 3, cy - b - 3, cy + b + 3, z - 2, z + 2.5, 2, 1).paint(TRIM, .2)); G.append(box(cx - a, cx + a, cy - b, cy + b, z, z + 3.4, 1.5, 1).paint(GLASS, .8, '#D9F0FA', lambda p, n: (p[:, 1] - y0) / (y1 - y0))); F.append(box(cx - a - 5, cx + a + 5, cy - b - 6, cy - b - 2, z - 2, z + 5, 1.5, 1).paint(TRIM, .2))
    return F, G


def gable(x0, x1, y, z0, z1, rise, colour):
    """A pitched roof with soft edges, its ridge along x."""
    m = (z0 + z1) / 2; L = np.hypot(m - z0, rise) + 10; b = []
    for s in (-1, 1): r = box(x0 - 10, x1 + 10, -4.5, 4.5, -L / 2, L / 2, 4, 2).paint(colour, .15); b.append(r.move(r=rot(x=s * np.arctan2(rise, m - z0))).move((0, y + rise / 2 + 2, m + s * (m - z0) / 2)))
    return b


def hall():
    """The main building: a long hall with a clock tower."""
    F, G = windows(-222, -64, 24, 128, 4, 2, 60); f, g = windows(64, 222, 24, 128, 4, 2, 60); b = [box(-232, 232, -30, 140, -60, 60, 6).paint(WALL, .1), box(-238, 238, -30, 14, -66, 66, 5).paint('#E6D3AF', .1), box(-240, 240, 134, 144, -68, 68, 4).paint(TRIM, .15)] + F + f + gable(-236, 236, 142, -64, 64, 54, ROOF)
    b += [box(-54, 54, -30, 250, -30, 76, 7).paint(WALL, .1), box(-62, 62, 168, 178, -36, 84, 4).paint(TRIM, .15), box(-62, 62, 244, 256, -36, 84, 5).paint(TRIM, .15), lathe([(0, 0), (30, 0), (36, 50), (0, 50)], 32, 3, 2).move((0, 254, 23)).paint(WALL, .1), lathe([(0, 0), (46, 0), (30, 40), (6, 74), (0, 78)], 36, 12, 4).move((0, 302, 23)).paint(ROOF, .2), tube([(0, 374, 23), (0, 408, 23)], 2.2, 8, 1).paint('#E0A02C', .6), ball((0, 410, 23), 5, 12, 8).paint('#F7C244', .6)]
    face = lathe([(0, 0), (33, 0), (33, 6), (27, 6), (27, 3), (0, 3)], 44, 1.5, 2).move((0, 212, 76), rot(x=np.pi / 2)); b.append(face.paint('#E0A02C', .5)); g.append(lathe([(0, 0), (27, 0), (27, 4), (0, 4)], 40, 1, 1).move((0, 212, 76), rot(x=np.pi / 2)).paint('#FFFBEF', .2)); b += [tube([(0, 212, 82), (0, 230, 82)], 1.8, 7, 1).paint('#26362C'), tube([(0, 212, 82), (13, 206, 82)], 1.8, 7, 1).paint('#26362C')]
    b += [box(-40, 40, -30, 10, 70, 100, 4).paint('#E6D3AF', .1), box(-20, 20, 8, 84, 70, 79, 6).paint(DOOR, .3)] + [lathe([(0, 0), (10, 0), (7, 8), (6.4, 92), (10, 100), (0, 100)], 18, 2, 2).move((x, 8, 92)).paint(TRIM, .2) for x in (-34, 34)] + [box(-46, 46, 106, 120, 66, 106, 4).paint(TRIM, .15)]
    q, h = windows(-24, 24, 126, 164, 1, 1, 76, .7, .8); return join(b + q), join(G + g + h)


def dorm(wall=WALL2, roof=ROOF2, floors=4):
    H = floors * 52 + 14; F, G = windows(-104, 104, 12, H - 6, 5, floors, 54, .5, .58); b = [box(-114, 114, -30, H, -54, 54, 7).paint(wall, .1), box(-120, 120, H - 4, H + 9, -60, 60, 5).paint(TRIM, .15), box(-104, 104, H + 4, H + 20, -46, 46, 6).paint(roof, .15), box(-119, 119, -30, 10, -58, 58, 5).paint('#E6D3AF', .1)] + F
    for j in range(1, floors): b += [box(-20 * 1.03 - 2, 22.6, j * 50 + 8, j * 50 + 13, 50, 76, 2, 1).paint(TRIM, .15), box(-22, 22.6, j * 50 + 28, j * 50 + 31, 72, 75.5, 1.4, 1).paint(roof, .3)] + [box(x - 1, x + 1, j * 50 + 12, j * 50 + 29, 72.6, 75, .9, 1).paint(roof, .3) for x in range(-20, 24, 7)]
    return join(b), join(G)


def dome():
    b = [lathe([(0, -30), (92, -30), (92, 96), (100, 96), (100, 108), (0, 108)], 60, 4, 2).paint(WALL, .1), lathe([(0, 106), (84, 106), (78, 150), (46, 186), (0, 200)], 56, 26, 6).paint('#4FA98A', .3), lathe([(0, 196), (10, 196), (9, 214), (0, 226)], 20, 3, 2).paint('#F7C244', .5)] + [lathe([(0, 0), (8, 0), (6, 8), (5.6, 86), (8, 94), (0, 94)], 14, 2, 1).move((102 * np.sin(a), 2, 102 * np.cos(a))).paint(TRIM, .2) for a in np.linspace(-1.5, 1.5, 11)]
    return join(b), join([box(-13, 13, 14, 74, 90, 94, 8).move(r=rot(y=a)).paint(GLASS, .8) for a in np.linspace(-1.2, 1.2, 8)])


def lampost(): return join([lathe([(0, 0), (8, 0), (5, 8), (2.6, 14), (2.4, 78), (0, 78)], 14, 2, 2).paint('#34504A', .3), lathe([(0, 90), (11, 90), (6, 97), (0, 99)], 18, 2, 2).paint('#34504A', .3)]), ball((0, 84, 0), 8.4, 16, 12).paint('#FFE3A0', .1)
def bench(): return join([box(-34, 34, 16, 21, -9, 9, 2).paint('#DCA76E', .2), box(-34, 34, 28, 40, -12, -8, 2).paint('#DCA76E', .2)] + [box(x - 2.5, x + 2.5, 0, 38, -11, 7, 2).paint('#2C5746', .3) for x in (-26, 26)])


def cloud(seed, wide=1.):
    rng = np.random.default_rng(seed); f = []
    for x, y, r in ((-96, 12, 24), (-62, 24, 34), (-22, 40, 44), (24, 34, 42), (62, 22, 33), (98, 11, 22), (-44, 52, 28), (6, 66, 31), (44, 50, 24)): r *= rng.uniform(.88, 1.12); f.append(ell(((x + rng.uniform(-7, 7)) * wide, y + rng.uniform(-3, 5), rng.uniform(-10, 16)), (r * 1.04, r, r * .9)))
    return field(cut(melt(7, *f), lambda p: -p[:, 1] - 2, 12), (-150 * wide, -10, -62), (150 * wide, 118, 72), 3., 5200).paint('#FFFFFF', .02)


class Kit:
    """Puts one shared copy of each thing down many times."""
    def __init__(s, stuff, glass, bulb): s.m, s.g, s.b, s.kept = stuff, glass, bulb, {}
    def set(s, key, make, at, k=1., turn=0.):
        if key not in s.kept: r = make(); r = r if isinstance(r, tuple) else (r,); s.kept[key] = [put(m, s.m if i == 0 else s.b if key == 'lamp' else s.g).data for i, m in enumerate(r)]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.data in s.kept[key]]
        for d in s.kept[key]: o = bpy.data.objects.new(key, d); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Y') @ Matrix.Scale(k, 4)


def campus(time, door=-70, view=(2400, 960), pale=0., cam=((0, 150, -400), 1150, .07, 26), draft=False):
    t = TIMES[time]; s = clear(); s.render.film_transparent = True; sun(t['sun'][0], t['sun'][1], t['sun'][2], .09); sky(*t['sky'])
    away = cam[1] - 1150; fog = (900 - 500 * pale + away, 3600 - 900 * pale + away, t['haze'][0], min(.97, t['haze'][1] + pale * .3)); lit = t['lit']; stuff = clay('stuff', fog=fog); glass = clay('glass', fog=fog)
    if lit:
        b = glass.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*lin(rgb('#FFC766') / 255), 1); b.inputs['Emission Strength'].default_value = lit
    kit = Kit(stuff, glass, clay('bulb', glow=.35 + lit * .9)); put(land(door), stuff); g = lambda x, z: float(ground(np.array([x]), np.array([z]))[0]); rng = np.random.default_rng(5); taken = []
    def place(key, make, x, z, k=1., turn=0., sink=0., room=0): kit.set(key, make, (x, g(x, z) - sink, z), k, turn); taken.append((x, z, room))
    place('hall', hall, door - 6, -1010, 1., .1, 4, 330); place('dorm', dorm, door - 780, -800, 1.05, .3, 4, 200); place('dorm2', lambda: dorm('#FBD9A8', ROOF, 3), door - 1240, -1080, 1.1, .3, 4, 220); place('dome', dome, door - 520, -1420, 1.05, 0, 4, 190)
    trees = {k + str(i): (lambda k=k, i=i: tree(k, np.random.default_rng(i))) for k in ('round', 'tall') for i in range(3)}; trees['gold0'] = lambda: tree('gold', np.random.default_rng(7)); trees['pink0'] = lambda: tree('pink', np.random.default_rng(9)); names = list(trees)
    spots = [(-300, -700, 1.1, 'round0'), (250, -740, .95, 'pink0'), (-250, -1090, 1.5, 'tall0'), (290, -1090, 1.5, 'tall1'), (-960, -560, 1.2, 'round1'), (-1060, -690, 1.5, 'tall2'), (-610, -620, .85, 'gold0'), (370, -1010, 1.15, 'round2'), (470, -1330, .9, 'round0'), (600, -1400, 1.0, 'tall1'), (400, -1260, .7, 'gold0')]
    for x, z, k, n in spots: place(n, trees[n], x + (door if x < 380 else 330 + door), z, k, x, 2, 60)
    for _ in range(900):
        z = -rng.uniform(1150, 3300); x = rng.uniform(-1.0, 1.05) * (700 + -z * .62); k = rng.uniform(.75, 1.5)
        if len(taken) > 190 or abs(x - trail(z, door)) < 90 or any((x - a) ** 2 + (z - b) ** 2 < (r + 34) ** 2 for a, b, r in taken): continue
        if x > door + 420: k *= .62
        n = names[int(rng.choice(8, p=[.2, .2, .18, .14, .12, .08, .04, .04]))]; place(n, trees[n], x, z, k, rng.uniform(0, 6), 2, 26)
    for z in (-40, -260, -470, -660): place('lamp', lampost, trail(z, door) + 64, z, 1., 0, 1, 0)
    if lit > 1:
        for z in (-40, -260, -470, -660): x = trail(z, door) + 64; glowlamp((x, g(x, z) + 78, z + 16), 330000)
    place('bench', bench, trail(-400, door) - 98, -400, 1.1, .5)
    bush = lambda: field(melt(9, ell((-26, 14, 0), (24, 20, 20)), ell((6, 20, -4), (28, 27, 24)), ell((34, 12, 4), (20, 16, 18))), (-56, -10, -34), (60, 54, 34), 2.4, 1400).paint('#5DB377', .06, '#98DB94', lambda p, n: n[:, 1] * .8)
    for x, z, k in ((-560, -300, 1.2), (-640, -330, .9), (560, -420, 1.0), (640, -400, .75), (-420, -560, .8), (820, -640, 1.1), (-860, -330, 1.3), (900, -350, 1.2)): place('bush', bush, x, z, k, x, 2)
    flower = lambda c: (lambda: join([tube([(0, 0, 0), (0, 9, 0)], .9, 5, 1).paint('#4E9E62')] + [ball((3.4 * np.cos(a), 10.4, 3.4 * np.sin(a)), (2.9, 1.7, 2.9), 8, 5).paint(c, .1) for a in np.linspace(0, 6.28, 6)[:-1]] + [ball((0, 11.4, 0), 2.1, 8, 6).paint('#F7C244', .1)]))
    for i in range(150):
        z = rng.uniform(-620, 330); x = rng.uniform(-1, 1) * (520 - z * .8)
        if abs(x - trail(z, door)) > 60: c = i % 3; kit.set(f'flower{c}', flower(('#FFFFFF', '#F7A8A0', '#FFE08A')[c]), (x, g(x, z), z), rng.uniform(.7, 1.25), rng.uniform(0, 6))
    look(cam[0], cam[1], 0, *cam[2:], view if not draft else tuple(v // 2 for v in view), (0, .02))


def glowlamp(at, power, colour='#FFC46B'):
    d = bpy.data.lights.new('l', 'POINT'); d.energy = power; d.shadow_soft_size = 14; d.color = lin(rgb(colour) / 255); o = bpy.data.objects.new('l', d); bpy.context.scene.collection.objects.link(o); o.location = at


def garden(view=(2400, 1100), draft=False):
    """A garden at night: dark trees on both sides, strings of lights, an open lawn in the middle."""
    s = clear(); sun((500, 900, 500), .5, '#9CD6C4', .3); sky('#3E8A72', '#123527', .42); fog = (900, 2600, '#12382A', .9); stuff = clay('stuff', fog=fog); kit = Kit(stuff, stuff, clay('bulb', glow=.95)); rng = np.random.default_rng(3)
    m = land(None); m.p[:, 1] *= .25; m.paint('#3E8C62', .02, '#2F7553', lambda p, n: .5 + .5 * np.sin(p[:, 0] / 200 + np.sin(p[:, 2] / 170))); put(m, stuff); trees = {k + str(i): (lambda k=k, i=i: tree(k, np.random.default_rng(i))) for k in ('round', 'tall') for i in range(3)}
    for x, z, k, n in ((-820, -260, 2.9, 'round0'), (-620, -620, 2.6, 'tall0'), (-1010, -520, 3.2, 'round1'), (-470, -900, 2.3, 'round2'), (820, -240, 2.8, 'round1'), (640, -600, 2.6, 'tall1'), (1020, -500, 3.2, 'round2'), (480, -920, 2.2, 'round0'), (-260, -1250, 1.9, 'tall2'), (270, -1300, 1.9, 'tall0'), (-90, -1500, 1.8, 'round1'), (110, -1540, 1.7, 'round2')): kit.set(n, trees[n], (x, -4, z), k, x)
    bush = lambda: field(melt(9, ell((-26, 14, 0), (24, 20, 20)), ell((6, 20, -4), (28, 27, 24)), ell((34, 12, 4), (20, 16, 18))), (-56, -10, -34), (60, 54, 34), 2.4, 1400).paint('#5DB377', .06, '#98DB94', lambda p, n: n[:, 1] * .8)
    for x, z, k in ((-560, -120, 1.9), (-700, 20, 1.7), (560, -110, 1.9), (700, 30, 1.6), (-330, -760, 1.6), (340, -780, 1.6)): kit.set('bush', bush, (x, -3, z), k, x)
    for x, z in ((-430, -300), (430, -300), (-300, -900), (300, -900)): kit.set('lamp', lampost, (x, -2, z), 1.9, 0); glowlamp((x * .96, 150, z + 26), 900000)
    for (a, b, sag) in (((-780, 470, -300), (-430, 158, -300), 70), ((780, 470, -300), (430, 158, -300), 70), ((-620, 520, -620), (620, 520, -620), 170)):
        P = np.array([A(*a) + (A(*b) - A(*a)) * t - A(0, sag * 4 * t * (1 - t), 0) for t in np.linspace(0, 1, 23 if a[2] < -500 else 9)]); put(tube(P, 1.2, 5, 2).paint('#1E3A2E'), stuff)
        for q in P[1:-1]: kit.set('spark', lambda: (ball((0, -1, 0), 1.4, 6, 4).paint('#1E3A2E'), ball((0, -9, 0), 7, 14, 10).paint('#FFD98A')), tuple(q), 1)
    glowlamp((0, 330, -520), 1500000, '#FFDFA0')
    for d in kit.kept['spark'][1:]: d.materials[0] = kit.b
    look((0, 190, -400), 1150, 0, .06, 30, view if not draft else tuple(v // 2 for v in view))


def clouds(view=(2400, 620), draft=False):
    """The top of a bank of clouds."""
    clear(); sun((-800, 420, 260), 1.7, '#FFEFDF', .3); sky('#D6E2FB', '#BACBF2', .86); m = clay('c', sub=.3, fog=(700, 2600, '#E6EDFB', .95)); kit = Kit(m, m, m); rng = np.random.default_rng(12)
    for i in range(150): z = -rng.uniform(0, 1) ** .8 * 2300 + 330; x = rng.uniform(-1, 1) * (620 - z * .62); n = int(rng.integers(0, 4)); kit.set(f'c{n}', lambda n=n: cloud(n + 20), (x, -70 + rng.uniform(-26, 20) + (abs(x) / (620 - z * .62)) ** 2 * 70, z), rng.uniform(1.5, 2.5), rng.uniform(-.5, .5))
    look((0, 120, -400), 1150, 0, .09, 18, view if not draft else tuple(v // 2 for v in view), (0, .06))


def fern(rng, n=7, big=1.):
    """A tuft of soft, rounded leaves."""
    b = []
    for i in range(n):
        a = i / n * 6.28 + rng.uniform(-.3, .3); L = rng.uniform(58, 84) * big; d = A(np.cos(a), 0, np.sin(a)); P = [d * L * t + A(0, L * (.95 * t - .72 * t * t), 0) for t in np.linspace(0, 1, 9)]; b.append(tube(P, [2.6 * big] * 5 + [2.2 * big] * 2 + [1.4 * big, .8 * big], 7, 2).paint('#3F9A62', .1))
        for t in np.linspace(.2, .97, 11):
            c = d * L * t + A(0, L * (.95 * t - .72 * t * t), 0); side = A(-d[2], 0, d[0]); w = 19 * big * np.sin(np.pi * min(1, t * .86 + .12)) + 3
            for s in (-1, 1): b.append(tube([c, c + side * s * w * .55 + d * 4 + A(0, 1, 0), c + side * s * w + d * 10 - A(0, 4, 0)], [2.4 * big, 3.6 * big, .7 * big], 7, 2).paint('#5DB377', .12, '#A5E09A', lambda p, n: n[:, 1] * .8))
    return join(b)


def straw(front=False):
    """A nest: hundreds of soft straws wound into a ring. `front` keeps only the half nearest the visitor."""
    b = []
    for i in range(250):
        rng = np.random.default_rng(800 + i); a, span, r, t = rng.uniform(0, 6.28), rng.uniform(.5, 1.15), rng.uniform(0, 1) ** .8, rng.uniform(0, 6.28); R, up, slope = 104 + 25 * r * np.cos(t), 21 + 20 * r * np.sin(t), rng.uniform(-9, 9)
        if front and np.sin(a + span / 2) < .2: continue
        P = [((R + 4 * np.sin(k * 5 + i)) * np.cos(a + span * k), max(2, up + slope * (k - .5)), (R + 4 * np.sin(k * 5 + i)) * np.sin(a + span * k) * .82) for k in np.linspace(0, 1, 7)]
        b.append(tube(P, [1.1, 2.7, 3.1, 3.1, 3.1, 2.7, 1.1], 7, 2).paint(('#E9B765', '#F6D08A', '#D99C4C', '#F9DDA2', '#C98A42')[i % 5], .12))
    return join(b)


def mushroom(): return join([lathe([(0, 0), (9, 0), (6.5, 12), (6.5, 26), (0, 28)], 20, 3, 3).paint('#FFF4DE', .1), lathe([(0, 22), (25, 22), (23, 32), (13, 43), (0, 46)], 32, 6, 4).paint('#E9785C', .35)] + [ball((14 * np.cos(a), 38 - 2 * (i % 2), 14 * np.sin(a)), (4.4, 2.4, 4.4), 10, 7).paint('#FFFFFF', .2) for i, a in enumerate(np.linspace(0, 6.28, 7)[:-1])])
def grass(rng): return join([tube([(x, 0, z), (x + rng.uniform(-4, 4), 11, z), (x + rng.uniform(-11, 11), rng.uniform(20, 32), z + rng.uniform(-6, 6))], [2.2, 1.7, .4], 6, 2).paint('#6DB878', .1, '#B9E59B', lambda p, n: p[:, 1] / 26) for x, z in rng.uniform(-13, 13, (15, 2))])


DAWN = dict(sun=((-520, 330, -760), 4.6, '#FFC98F'), sky=('#FFE9DA', '#CDE6C6', .8))
def dawn(view=(2400, 1800), draft=False, rim=False):
    """The splash screen: a nest on a grassy rise at first light. The page puts the egg between this and `rim`, the front of the nest."""
    global ground
    s = clear(); s.render.film_transparent = True; sun(DAWN['sun'][0], DAWN['sun'][1], DAWN['sun'][2], .16); sun((-300, 700, 900), 1.5, '#FFF0DC', .5); sky(*DAWN['sky']); fog = (1500, 4300, '#FCE4CC', .97); stuff = clay('stuff', fog=fog); kit = Kit(stuff, stuff, stuff); rng = np.random.default_rng(4); flat = ground
    ground = lambda x, z: flat(x, z) * .62 + 130 * np.exp(-(x / 560) ** 2 - ((z - 120) / 430) ** 2) + 34 * np.exp(-((np.abs(x) - 1150) / 420) ** 2 - ((z - 60) / 380) ** 2); g = lambda x, z: float(ground(np.array([x]), np.array([z]))[0]); base = g(0, 130); camera = lambda: look((0, 250, 130), 1950, 0, .085, 24, view if not draft else tuple(v // 2 for v in view), (0, -.075))
    if rim: put(straw(True), stuff, Matrix.Translation((0, base - 5, 130))); camera(); ground = flat; return
    put(land(None), stuff); kit.set('nest', straw, (0, base - 5, 130)); kit.set('bed', lambda: field(ell((0, 8, 0), (98, 15, 80)), (-104, -10, -86), (104, 30, 86), 5, 1200).paint('#C98A42', .05, '#E9B765', lambda p, n: .5 + .5 * np.sin(p[:, 0] / 3) * np.sin(p[:, 2] / 4)), (0, base - 4, 130))
    trees = {k + str(i): (lambda k=k, i=i: tree(k, np.random.default_rng(i))) for k in ('round', 'tall') for i in range(3)}; trees['pink0'] = lambda: tree('pink', np.random.default_rng(9)); trees['gold0'] = lambda: tree('gold', np.random.default_rng(7)); names = list(trees); taken = []
    for x, z, k, n in ((-1010, -120, 2.7, 'round0'), (-1260, 60, 2.9, 'pink0'), (-820, -520, 2.4, 'tall0'), (1000, -100, 2.6, 'round1'), (1270, 40, 3.0, 'tall1'), (800, -540, 2.2, 'pink0'), (-1500, -260, 3.2, 'tall2'), (1520, -240, 3.1, 'round2'), (-560, -760, 1.9, 'round2'), (560, -800, 1.8, 'tall2'), (-690, -230, 1.7, 'gold0'), (690, -260, 1.6, 'round0')): kit.set(n, trees[n], (x, g(x, z) - 4, z), k, x)
    for _ in range(1500):
        z = -rng.uniform(900, 3000); x = rng.uniform(-1, 1) * (900 - z * .7)
        if len(taken) > 150 or any((x - a) ** 2 + (z - b) ** 2 < 105 ** 2 for a, b in taken) or abs(x) < 130 - z * .05: continue
        n = names[int(rng.integers(0, 8))]; kit.set(n, trees[n], (x, g(x, z) - 2, z), rng.uniform(1.0, 1.9), x); taken.append((x, z))
    for i, (x, z, k) in enumerate(((-250, 60, 1.25), (-330, 210, 1.05), (262, 70, 1.3), (345, 225, 1.0), (-560, 250, 1.7), (590, 240, 1.75), (-900, 300, 2.3), (930, 290, 2.2), (-150, -40, .9), (170, -50, .95), (-330, 640, 1.5), (350, 650, 1.55), (-160, 800, 1.3), (190, 830, 1.35))): kit.set(f'fern{i % 3}', lambda i=i: fern(np.random.default_rng(i + 30)), (x, g(x, z) - 4, z), k, x)
    bush = lambda: field(melt(9, ell((-26, 14, 0), (24, 20, 20)), ell((6, 20, -4), (28, 27, 24)), ell((34, 12, 4), (20, 16, 18))), (-56, -10, -34), (60, 54, 34), 2.4, 1400).paint('#5DB377', .06, '#98DB94', lambda p, n: n[:, 1] * .8)
    for x, z, k in ((-720, 120, 2.0), (740, 110, 2.1), (-460, -190, 1.5), (470, -200, 1.4), (-1120, 330, 2.6), (1150, 340, 2.6)): kit.set('bush', bush, (x, g(x, z) - 4, z), k, x)
    for x, z, k in ((-205, 235, .95), (-178, 262, .62), (232, 262, 1.1), (262, 292, .7), (-640, 400, 1.5), (660, 420, 1.4)): kit.set('mushroom', mushroom, (x, g(x, z) - 2, z), k, x)
    flower = lambda c: (lambda: join([tube([(0, 0, 0), (0, 13, 0)], 1.1, 5, 1).paint('#4E9E62')] + [ball((4.4 * np.cos(a), 14.4, 4.4 * np.sin(a)), (3.7, 2.1, 3.7), 9, 6).paint(c, .1) for a in np.linspace(0, 6.28, 6)[:-1]] + [ball((0, 15.8, 0), 2.7, 8, 6).paint('#F7C244', .1)]))
    for i in range(620):
        z = rng.uniform(-420, 900); x = rng.uniform(-1, 1) * (1300 - max(0, z) * .9)
        if (x / 165) ** 2 + ((z - 130) / 130) ** 2 < 1: continue
        if i % 3: kit.set(f'grass{i % 4}', lambda i=i: grass(np.random.default_rng(i)), (x, g(x, z) - 1, z), rng.uniform(.8, 1.5), rng.uniform(0, 6))
        else: c = i // 3 % 3; kit.set(f'flower{c}', flower(('#FFFFFF', '#F7A8A0', '#FFE08A')[c]), (x, g(x, z), z), rng.uniform(1.0, 1.8), rng.uniform(0, 6))
    camera(); ground = flat


def puff(seed):
    clear(); sun((-700, 620, 300), 2.0, '#FFF3E2', .25); sky('#E2EEFA', '#BFD8EE', .88); put(cloud(seed, 1.1), clay('c', sub=.3)); look((0, 30, 0), 900, 0, .02, 12, (720, 330))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]; draft = '--draft' in args; out, *shots = [a for a in args if a != '--draft']; os.makedirs(out, exist_ok=True)
    for name in shots:
        if name == 'hero': campus('morning', -430, (2400, 800), .22, ((0, 275, -400), 2100, .012, 20.8), draft)
        elif name.startswith('day-'): campus(('morning', 'noon', 'sunset', 'night')[int(name[4])], draft=draft)
        elif name in ('dawn', 'dawn-rim'): dawn(draft=draft, rim=name == 'dawn-rim')
        elif name == 'garden': garden(draft=draft)
        elif name == 'clouds': clouds(draft=draft)
        else: puff(int(name[5]) + 3)
        shoot(os.path.join(out, name + '.png'), 24 if draft else 90); print('shot', name, flush=True)
