"""Dormo's dorm room in soft clay: everything he owns, at the size and place the scenes expect."""
import numpy as np
from soft import A, Mesh, ball, box, curve, disc, ell, field, join, lathe, melt, quad, rbox, rot, smax, tube, cut

WOOD, WOOD2, WOOD3 = '#E9BC86', '#DCA76E', '#C48C57'
CREAM, CREAM2, FOREST, FOREST2, MINT, LEAF = '#FBF3E3', '#EADFC8', '#2F7A59', '#22573F', '#BFE3CF', '#43A070'
YELLOW, YELLOW2, CORAL, CORAL2, INK, STEEL, STEEL2, BLUE = '#F7C244', '#E0A02C', '#F0735B', '#D2563F', '#26362C', '#D5DDD8', '#9FABA4', '#5B93D6'
fade = lambda y0, y1: (lambda p, n: (y1 - p[:, 1]) / (y1 - y0))
turn = lambda m, c, **k: m.move(-A(*c)).move(c, rot(**k))


def desk():
    b = [box(-112, 112, 64, 73, -46, 46, 3.4, 3).paint(WOOD, .3, '#F2CB9A', lambda p, n: n[:, 1] * .8)]
    b += [box(x - 5, x + 5, 0, 66, z - 5, z + 5, 3.4).paint(WOOD3, .22) for x in (-102, 102) for z in (-37, 37)]
    b += [box(-100, 58, 20, 66, 32, 38, 2).paint(WOOD2, .22, WOOD3, fade(18, 70)), box(56, 106, 16, 66, -40, 39, 3).paint(WOOD2, .22)]
    for y in (20, 43): b += [box(60, 102, y, y + 20, 36, 42.5, 3).paint(CREAM, .3), box(75, 87, y + 8, y + 12, 41, 45.5, 1.9).paint(YELLOW2, .6)]
    return [join(b)]


def backpack():
    f = melt(6, rbox((0, 35, -1), (28, 35, 16), 15)); pocket = rbox((0, 21, 14), (21, 15, 9), 8); b = [field(f, (-30, -2, -20), (30, 72, 18), 1.4, 1100).paint(FOREST, .22, FOREST2, fade(-6, 34)), field(pocket, (-23, 4, 2), (23, 38, 25), 1.2, 520).paint('#3C8E6B', .22)]
    b += [tube([(-18, 31, 21.6), (0, 31.4, 24), (18, 31, 21.6)], 1.2, 6, 5).paint(YELLOW, .5), box(10, 14, 24.5, 31.5, 21.5, 24.6, 1.4).paint(YELLOW, .6)]
    b += [tube([(-25.6, 40, 8), (-22, 56, 11.4), (0, 63.4, 13.4), (22, 56, 11.4), (25.6, 40, 8)], 1.1, 6, 5).paint(YELLOW, .5)]
    b += [box(s * 31 - 4.4, s * 31 + 4.4, 7, 34, -9, 8, 4).paint(FOREST2, .2) for s in (-1, 1)] + [tube([(-7, 68, -2), (-6, 77, -2), (0, 80, -2), (6, 77, -2), (7, 68, -2)], 2.4, 9, 4).paint(CREAM2, .2)]
    z = lambda x, y: next(k for k in np.arange(18, 0, -.1) if f(A([x, y, k]))[0] < 0)
    b += [ball((x, y, z(x, y) - .1), (rx, ry, 1.1), 14, 8).paint(CREAM, .3) for x, y, rx, ry in ((0, 43, 6.6, 4.6), (-7, 50, 2.7, 4.2), (0, 52.4, 2.9, 4.8), (7, 50, 2.7, 4.2))]
    return [join(b)]


def clock():
    """Parts: 0 the clock, 1 hour hand, 2 minute hand. The hands turn around (0, 30)."""
    face = lathe([(0, -10), (25, -10), (25, 12), (21.4, 12), (21.4, 8), (0, 8)], 44, 3.2, 3).move((0, 30, 0), rot(x=np.pi / 2)); c = face.paint(CORAL, .5).c; inner = (np.hypot(face.p[:, 0], face.p[:, 1] - 30) < 21.3) & (face.p[:, 2] > 7.5); dial = disc(0, 30, 8.12, 20.9, 44).paint(CREAM, .25).flat()
    b = [face, dial] + [tube([(s * 12, 13, 0), (s * 19.6, 1.8, 0)], [3.1, 2.7], 9, 2).paint(CORAL2, .5) for s in (-1, 1)]
    for k in range(12): a = k * np.pi / 6; b.append(ball((17.3 * np.sin(a), 30 + 17.3 * np.cos(a), 8.2), (1.9, 1.9, .5) if k % 3 == 0 else (1, 1, .4), 10, 4).paint(INK if k % 3 == 0 else '#9DB0A6', .3))
    for s in (-1, 1): b += [turn(lathe([(0, 0), (11, 0), (10.4, 4.6), (6, 8.4), (0, 9.4)], 24, 2, 2).move((s * 14, 52.6, 0)), (s * 14, 52.6, 0), z=-s * .42).paint(YELLOW, .6), ball((s * 17.6, 62.4, 0), 2.1, 10, 7).paint(YELLOW2, .6)]
    b += [tube([(0, 53, 0), (0, 62, 0)], 1.3, 8, 1).paint(STEEL2, .6), ball((0, 63, 0), (4.4, 2.8, 3.2), 14, 8).paint(STEEL, .7)]
    return [join(b), box(-1.5, 1.5, 28.6, 41, 9.2, 10.8, .75, 1).paint(INK, .3), join([box(-1.1, 1.1, 28.6, 46.5, 11.2, 12.6, .65, 1).paint(INK, .3), ball((0, 30, 12.4), (2.5, 2.5, 1.5), 14, 8).paint(CORAL, .5)])]


def cooker():
    """Parts: 0 body, 1 lid. The lid opens around (0, 38, -24)."""
    b = [lathe([(0, 2.6), (24, 2.6), (28, 11), (28, 28), (25.6, 37.6), (22.2, 37.6), (22, 30), (0, 30)], 48, 4, 4).paint(CREAM, .5, CREAM2, fade(-4, 22)), lathe([(0, 0), (22, 0), (22, 3), (0, 3)], 30, 1, 1).paint(INK, .2), lathe([(26.6, 30.4), (28, 30.4), (28, 33.6), (26.2, 33.6)], 48, .8, 2).paint(FOREST, .5)]
    b += [lathe([(21.9, 27.4), (15, 32), (0, 34)], 26, 3, 3).paint('#FFFDF6', .1)] + [ball((r * np.sin(a), 32.7 - r * .12, r * np.cos(a)), (1.7, 1, 1.1), 7, 5).paint('#FFFFFF', .2) for k in range(26) for r, a in [(2 + 17 * ((k * .618) % 1) ** .5, k * 2.4)]]
    b += [box(s * 31 - 4.6, s * 31 + 4.6, 22, 29.4, -7.6, 7.6, 3.2).paint(FOREST, .4) for s in (-1, 1)] + [box(-11, 11, 7.6, 23, 20, 30.4, 3.6).paint(FOREST, .45), box(-5.6, 5.6, 10.4, 12.8, 29, 31.2, 1).paint(CREAM2, .3), ball((0, 18, 30.4), (2.7, 2.7, 1.3), 12, 8).paint(YELLOW, .7)]
    lid = [lathe([(0, 38), (26, 38), (26, 41), (18, 46.4), (0, 48.8)], 48, 3.4, 4).paint(CREAM, .5), lathe([(0, 37.2), (23.4, 37.2), (23.4, 38.6), (0, 38.6)], 36, .5, 1).paint(STEEL, .7), tube([(-6, 47, 0), (-5, 52.4, 0), (5, 52.4, 0), (6, 47, 0)], 2.1, 9, 4).paint(FOREST, .4), ball((14, 45.6, -8), (2, 2.4, 2), 9, 7).paint(STEEL2, .6)]
    return [join(b), join(lid)]


def planner():
    """A tall spiral planner standing on its edge. Parts 1 to 3 are its three ticks."""
    b = [box(-30, 30, 0, 79, -5.6, 1, 2.8).paint(FOREST, .3), box(-27, 28, 3, 76, -1, 5, 2).paint(CREAM, .15).flat(), box(-27, 28, 62, 76, .4, 5.7, 2).paint(YELLOW, .3)]; ticks = []
    for x in range(-22, 26, 8): b.append(tube([(x, 78 + 5 * np.sin(a), 5 * np.cos(a)) for a in np.linspace(-.6, 5, 9)], 1.05, 6, 2, up=(1, 0, 0)).paint(STEEL2, .7))
    for y, w in ((50, 27), (33, 20), (16, 24)):
        b += [box(-22, -10.4, y - 5.8, y + 5.8, 3, 5.9, 1.4).paint(INK, .2), box(-20.4, -12, y - 4.2, y + 4.2, 4, 6.2, 1).paint('#FFFFFF', .2), box(-5.6, -5.6 + w, y - 1.7, y + 1.7, 3.6, 5.7, 1).paint('#C3CEC6', .1)]
        ticks.append(tube([(-19.4, y + .4, 7), (-16.6, y - 3, 7.2), (-9.4, y + 5.6, 7)], 1.45, 8, 1).paint('#2FA96C', .4))
    return [join(b)] + ticks


def lamp():
    """Parts: 0 lamp, 1 the bulb, which glows."""
    b = [lathe([(0, 0), (15.6, 0), (15.6, 4.6), (11, 6.8), (0, 6.8)], 34, 2.2, 3).paint(YELLOW, .5), tube([(0, 5, 0), (-11.4, 57, 0)], 2.3, 10, 1).paint(STEEL, .7), ball((-11.4, 57.4, 0), 4.7, 16, 10).paint(YELLOW2, .6), tube([(-11.4, 57.4, 0), (22, 75, 0)], 2.3, 10, 1).paint(STEEL, .7), ball((22, 75, 0), 4.2, 14, 9).paint(YELLOW2, .6)]
    shade_ = lathe([(3, 13), (8.5, 12), (18.4, -9), (16.6, -9), (7.2, 9.4), (0, 9.4)], 38, 1.6, 2).move((27.6, 67, 0), rot(z=.34)).paint(YELLOW, .5, '#FFE9B0', lambda p, n: -n[:, 1] * 1.2)
    return [join(b + [shade_]), ball((30.4, 60.4, 0), 6.6, 16, 10).paint('#FFF3C2', .2)]


def books():
    b = []
    for y, h, w, d, c, dx in ((0, 10, 31, 21, BLUE, 0), (10, 9, 28, 20, CORAL, 2), (19, 10, 26, 18, FOREST, -2)):
        b += [box(dx - w, dx + w, y, y + 2.4, -d, d, 1.1, 1).paint(c, .35), box(dx - w, dx + w, y + h - 2.4, y + h, -d, d, 1.1, 1).paint(c, .35), box(dx - w + 1.6, dx + w - 1.6, y + 1.4, y + h - 1.4, -d + 1.6, d - 2, .8, 1).paint(CREAM, .05).flat(), box(dx - w, dx + w, y, y + h, d - 3.4, d + .8, 1.8, 2).paint(c, .35), box(dx - w + 7, dx - w + 11, y - .1, y + h + .1, d - 2, d + 1.1, .9, 1).paint(YELLOW, .5)]
    return [join(b)]


def mug():
    b = [lathe([(0, 0), (11, 0), (11.6, 24), (9.6, 24), (9.2, 4), (0, 4)], 34, 1.6, 3).paint(MINT, .6), lathe([(11, 7.6), (11.7, 7.6), (11.8, 12), (11, 12)], 34, .3, 1).paint(FOREST, .5), tube([(10.6, 18.4, 0), (17.6, 17.6, 0), (17.8, 8.6, 0), (10.6, 7, 0)], 1.8, 9, 5).paint(MINT, .6)]
    for x, z, h, c, lean in ((-3, 2, 42, YELLOW, -.14), (3, -3, 45, CORAL, .1), (2, 4, 38, BLUE, .2)):
        P = lambda y: (x + (y - 6) * lean, y, z); b += [tube([P(5), P(h - 5)], 2.1, 8, 1, cap=1).paint(c, .4), tube([P(h - 5), P(h - .6)], [2.05, .8], 8, 1, cap=1).paint(WOOD, .1), tube([P(h - 1.4), P(h + .4)], [.95, .4], 6, 1, cap=1).paint(INK, .3)]
    return [join(b)]


def leaf(a, tilt, L, y0, w, colour, sides=8):
    d = A(np.cos(a), 0, np.sin(a)); pts = [(*(d[[0]] * tilt * L * t ** 1.5), y0 + L * (t - .22 * tilt * t ** 3), *(d[[2]] * tilt * L * t ** 1.5)) for t in np.linspace(0, 1, 6)]; t = np.linspace(0, 1, 9)
    return tube(pts, w * np.sin(np.pi * np.clip(t, .04, .97) ** .75) + .3, sides, 3, flat=.24, up=tuple(d + A(0, .001, 0)), cap=1).paint(colour, .35, '#8FD3A0', lambda p, n: (p[:, 1] - y0) / L * .7)


def plant():
    b = [lathe([(0, 0), (13, 0), (17, 24), (19.4, 24), (19.4, 29), (15.6, 29), (15, 25), (0, 25)], 38, 1.8, 3).paint(CORAL, .35, CORAL2, fade(-6, 26)), disc(0, 0, 0, 15.4, 24).move((0, 26, 0), rot(x=-np.pi / 2)).paint('#5B4233', .02).flat()]
    for k in range(13): b.append(leaf(k * 2.4, .1 + .62 * (k / 13), 56 - 24 * k / 13 + (k * 7 % 5), 24, 6.6, ('#3F9C6C', '#2F8259', '#5BB782')[k % 3]))
    return [join(b)]


def shell(x0, x1, z0, z1, h, window):
    """Floor and back wall, cut like a slice of the room. window: (x0, x1, y0, y1), left open for the sky."""
    b = [box(x0, x1, -13, -2.6, z0 - 10, z1, 4, 3).paint(WOOD3, .2)]; n = round((x1 - x0) / 36); tones = ('#E9BE8A', '#F0CA99', '#E2B37C')
    for i in range(n): a = x0 + (x1 - x0) * i / n; b.append(box(a + .35, a + (x1 - x0) / n - .35, -5, 0, z0 - 2, z1, 1.3, 1).paint(tones[i * 7 % 3], .34, WOOD2, lambda p, n: 1 - n[:, 1]).flat(.45))
    a, c, d, e = window; wall = [(x0, a - 4, 0, h), (c + 4, x1, 0, h), (a - 5, c + 5, 0, d - 4), (a - 5, c + 5, e + 4, h)]
    b += [box(p, q, r, s, z0 - 10, z0, 3 if i < 2 else 1., 2).paint('#D3EBDC', .06).flat() for i, (p, q, r, s) in enumerate(wall)]
    b += [box(x0 - 1, x1 + 1, h - 9, h + 2, z0 - 12, z0 + 3, 3).paint(CREAM, .3)]
    for i, x in enumerate(np.arange(x0 + 8, x1 - 16, 28)):
        for lo, hi in ([(62, h - 6)] if x > c + 6 or x + 14 < a - 6 else [(e + 6, h - 6), (62, d - 8)]):
            if hi - lo > 6: b.append(quad(x, x + 14, lo, hi, z0 + .16).paint('#C7E5D3', .04).flat())
    b += [box(x0, x1, 1, 60, z0 - 4, z0 + 1.2, 1, 1).paint('#F8F1E1', .2).flat(), box(x0, x1, 58.5, 64, z0 - 4, z0 + 4, 2.4).paint(CREAM, .3), box(x0, x1, 0, 10, z0 - 4, z0 + 3.4, 2).paint(CREAM, .3)]
    b += [box(x, x + 1.2, 11, 58, z0, z0 + 1.9, .5, 1).paint('#E9DFCA', .1) for x in np.arange(x0 + 20, x1 - 10, 40)]
    b += [box(a - 8, a + 1, d - 8, e + 8, z0 - 11, z0 + 6, 3).paint(CREAM, .35), box(c - 1, c + 8, d - 8, e + 8, z0 - 11, z0 + 6, 3).paint(CREAM, .35), box(a - 8, c + 8, e - 1, e + 8, z0 - 11, z0 + 6, 3).paint(CREAM, .35), box(a - 8, c + 8, d - 8, d + 1, z0 - 11, z0 + 6, 3).paint(CREAM, .35)]
    m, k = (a + c) / 2, (d + e) / 2; b += [box(m - 2.2, m + 2.2, d, e, z0 - 6, z0 + 1, 1.6).paint(CREAM, .35), box(a, c, k - 2.2, k + 2.2, z0 - 6, z0 + 1, 1.6).paint(CREAM, .35), box(a - 13, c + 13, d - 14, d - 7.6, z0 - 6, z0 + 14, 2.8).paint(WOOD, .3)]
    return [join(b)]


def nook(): return shell(-160, 160, -80, 92, 246, (-140, -68, 112, 216))
def room(): return shell(-560, 560, -120, 150, 290, (-60, 60, 122, 214))


def board():
    """The week board that hangs on the wall: five columns, a header row."""
    b = [box(-92, 92, 0, 108, 0, 4, 1.8).paint(WOOD3, .3), quad(-86, 86, 6, 88, 5.2).paint('#FFFDF7', .15).flat(), quad(-86, 86, 88, 102, 5.25).paint(FOREST, .2).flat()]
    b += [box(-92, 92, 101.6, 108, 0, 8, 2.8).paint(WOOD2, .35), box(-92, 92, 0, 6.4, 0, 8, 2.8).paint(WOOD2, .35), box(-92, -85.6, 0, 108, 0, 8, 2.8).paint(WOOD2, .35), box(85.6, 92, 0, 108, 0, 8, 2.8).paint(WOOD2, .35)]
    b += [quad(-86 + i * 34.4 - .4, -86 + i * 34.4 + .4, 6, 88, 5.3).paint('#DCE6DC', .1).flat() for i in range(1, 5)] + [quad(-86, 86, y, y + .7, 5.3).paint('#E9EFE7', .1).flat() for y in (33, 60)]
    S = {'M': [(-3, -3), (-3, 3), (0, -.6), (3, 3), (3, -3)], 'T': [(-2.8, 3), (2.8, 3), None, (0, 3), (0, -3)], 'W': [(-3.6, 3), (-1.9, -3), (0, 1.8), (1.9, -3), (3.6, 3)], 'F': [(2.4, 3), (-2, 3), (-2, -3), None, (-2, .3), (1.7, .3)]}
    for i, k in enumerate('MTWTF'):
        cx, run = -86 + (i + .5) * 34.4, []
        for q in S[k] + [None]:
            if q is not None: run.append(q); continue
            b += [tube([(cx + u[0], 95 + u[1], 5.5), (cx + v[0], 95 + v[1], 5.5)], .72, 6, 1, flat=.5, up=(0, 0, 1), cap=2).paint('#FFFFFF', .2) for u, v in zip(run, run[1:])]; run = []
    return [join(b)]


def bed():
    quilt = field(cut(melt(5, rbox((31, 41, 0), (78, 15.5, 53.6), 10)), lambda p: 24 - p[:, 1], 2), (-50, 22, -56), (112, 60, 56), 2.2, 1300); sq = lambda p, n: ((np.mod(p[:, 0] + 47, 32) < 16) ^ (np.mod(p[:, 2] + 56, 32) < 16)) * 1.
    b = [box(-119, -107, 0, 93, -52, 52, 5, 3).paint(WOOD2, .3, WOOD, fade(120, 0)), box(107, 119, 0, 58, -52, 52, 5, 3).paint(WOOD2, .3), box(-108, 108, 12, 30, -50, 50, 3).paint(WOOD3, .25), box(-107, 107, 28, 51, -49, 49, 8, 3).paint(CREAM, .08), quilt.paint(FOREST, .1, '#3C8E6B', lambda p, n: .5 + n[:, 1] * .3)]
    b += [box(-49, -33, 24.6, 59, -55, 55, 8, 3).paint(MINT, .1)] + [tube([(x, 57, -48), (x, 57.3, 0), (x, 57, 48)], .7, 5, 4, cap=1).paint(MINT, .1) for x in range(-14, 104, 24)] + [tube([(-30, 57, z), (36, 57.3, z), (104, 57, z)], .7, 5, 4, cap=1).paint(MINT, .1) for z in (-30, -6, 18, 42)]
    return [join(b + [field(melt(8, ell((-80, 58, 0), (25, 10.5, 41)), rbox((-80, 57, 0), (21, 6, 35), 6)), (-108, 44, -44), (-52, 72, 44), 2., 520).paint('#FFFEFA', .08)])]


def shelf():
    b = [box(-73, 73, 0, 6, -1, 30, 2.4).paint(WOOD, .3)]; x, rng = -64, np.random.default_rng(8)
    for k in range(9):
        w, h = int(rng.integers(7, 12)), int(rng.integers(34, 54)); c = (CORAL, BLUE, FOREST, YELLOW, CREAM2, '#7DB9A6')[k % 6]; b += [box(x, x + w, 6, 6 + h, 3, 25, 1.6, 2).paint(c, .3), box(x - .15, x + w + .15, h - 5, h - 1.6, 20, 25.3, .8, 1).paint(CREAM if c != CREAM2 else FOREST, .3)]; x += w + 1
    b += [lathe([(0, 6), (9, 6), (11, 20), (0, 20)], 26, 1.6, 2).move((50, 0, 14)).paint(YELLOW, .4)] + [ball((50 + dx, y, 14 + dz), r, 14, 10).paint(LEAF, .2, '#8FD3A0', lambda p, n: n[:, 1] * .6) for dx, dz, r, y in ((0, 0, 11, 33), (-7, 3, 8, 28), (7, -2, 8, 29))]
    return [join(b)]


def rug():
    b = [lathe([(0, 0), (r, 0), (r, h), (0, h)], 60, 1, 2).move(k=(1, 1, .6)).paint(c, .02) for r, h, c in ((104, 2.2, YELLOW), (92, 2.6, CREAM), (80, 3., '#F9D77E'), (58, 3.4, YELLOW))]
    return [join(b)]
