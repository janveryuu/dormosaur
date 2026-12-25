"""Dr. Doomosaur, the villain of the DOOMOSAUR event, as a soft toy. Same size, joints and face as Dormo.

Parts: 0 body, 1 head and hood, 2 raised arm, 3 tail, 4 resting arm, 5 cape, 6 iron mask, 7 the mask's glowing eyes. Stickers: 0 face, 1 medallion card.
"""
import numpy as np
import dormo as D
from soft import A, Mesh, ball, box, curve, cut, ell, field, grow, join, lathe, melt, rbox, rot, smax, smin, sticker, tube

CLOTH, CLOTH2, CLOTH3, LINING = '#227348', '#11472D', '#338759', '#0D3323'
GOLD, GOLD2, IRON, IRON2, DARK, LEATHER, GLOW, ROSE = '#F3BE48', '#B97F22', '#C2CBCA', '#78868A', '#0B1614', '#7A4A2A', '#5DFF7A', '#F08D6E'
gold = lambda m: m.paint(GOLD, .7, GOLD2, lambda p, n: .35 - n[:, 1] * .5)
iron = lambda m: m.paint(IRON, .72, IRON2, lambda p, n: .3 - n[:, 1] * .55)


def wrist(at, d):
    """An iron cuff with a rolled edge."""
    c = lambda a, b, r: tube([at + d * a, at + d * b], r, 16, 1, cap=2)
    return [iron(c(-4.4, 3, 8.3)), iron(c(-5, -3.8, 9.1)), iron(c(2.2, 3.4, 9.1))]


def gem(at, n, r=5.):
    """A round gold clasp with a green stone."""
    n = A(*n) / np.linalg.norm(n); x = np.cross((0, 1, 0), n); x /= np.linalg.norm(x); R = np.stack([x, n, np.cross(x, n)], 1); q = A(*at)
    return [gold(lathe([(0, 0), (r, 0), (r, 2.4), (r * .66, 2.9), (r * .6, 1.8), (0, 1.8)], 20, .7, 1).move(q, R)), ball((0, 0, 0), (r * .58, 1.7, r * .58), 16, 9).move(q + n * 1.9, R).paint('#3FDB86', .95, '#0E7A46', lambda p, m: .45 - m[:, 1])]


def hood_field():
    f = melt(14, ell((0, 62.5, 0), (46, 33.5, 41)), ell((0, 86, -6), (37, 36, 34)))
    return melt(8, f, ell((0, 42, -4), (31, 9, 23)))


carve = lambda f, g, k=1.: (lambda p: smax(f(p), -g(p), k))
OPEN, OPENING = (0, 61.6), (33.6, 23.6)


def head():
    f, h = D.head_field(), hood_field(); hole = lambda p: np.maximum((lambda q: (lambda a, b: a * (a - 1) / (b + 1e-9))(np.linalg.norm(q / A(*OPENING), axis=1), np.linalg.norm(q / A(*OPENING) ** 2, axis=1)))(p[:, :2] - A(*OPEN)), -p[:, 2] - 2)
    crease = lambda p: h(p) + .55 * np.exp(-((np.abs(p[:, 0]) - 17 - (p[:, 1] - 90) * .1) / 2.2) ** 2) * np.clip((p[:, 1] - 88) / 14, 0, 1)
    shell = carve(crease, hole, 3.2); face = f
    parts = [D.skin(field(cut(f, lambda p: -p[:, 2] - 8), (-42, 34, -12), (42, 104, 36), 1., 2000)),
             field(shell, (-50, 28, -46), (50, 126, 44), 1.15, 2900).paint(CLOTH3, .16, CLOTH2, lambda p, n: .62 - n[:, 1] * .5 - (p[:, 1] - 50) / 120)]
    ring = []
    for a in np.linspace(0, 2 * np.pi, 49):
        x, y = OPEN[0] + (OPENING[0] + 1.2) * np.cos(a), OPEN[1] + (OPENING[1] + 1.2) * np.sin(a); z = 48.
        while h(A([x, y, z]))[0] > 0 and z > -10: z -= .15
        ring.append((x, y, z - .3))
    parts.append(gold(tube(ring, 1.75, 9, 1, cap=0)))
    for x, y, z, r, t in ((0, 120, -8, 6.6, 0), (-14.5, 115.6, -7, 5.6, .30), (14.5, 115.6, -7, 5.6, -.30)): parts.append(field(melt(3, ell((x, y - 2, z), (r, r * .8, r * .8)), curve([(x, y, z), (x - np.sin(t) * r * 1.4, y + r * 1.45, z)], [r * .62, r * .3])), (x - 13, y - 9, z - 9), (x + 13, y + 14, z + 9), .7, 280).paint(D.SPIKE, .3, D.SPIKE2, lambda p, n: (y + 3 - p[:, 1]) / 9))
    for s in (-1, 1):
        for y, z, r, t in ((74, -6, (8, 7.4, 4), .5), (59, -6, (7.2, 6.2, 3.8), -.15)): parts.append(field(ell((s * 46.5, y, z), r, rot(z=s * t)), (s * 46.5 - 12, y - 11, z - 7), (s * 46.5 + 12, y + 11, z + 7), .7, 280).paint(D.SPIKE, .3, D.SPIKE2, lambda p, n: (51 - np.abs(p[:, 0])) / 9))
        n = A(s * .86, .1, .5); n /= np.linalg.norm(n); q = A(s * 34, 80, 8) + n * 30
        while h(q[None])[0] > 0: q = q - n * .2
        x = np.cross((0, 1, 0), n); x /= np.linalg.norm(x); R = np.stack([x, n, np.cross(x, n)], 1); parts += [iron(lathe([(0, -1), (5, -1), (5, 1.8), (0, 2.4)], 18, .9, 1).move(q, R)), gold(ball((0, 0, 0), (2.5, 1.5, 2.5), 14, 8).move(q + n * 2.4, R))]
    bump = lambda p: sum(1.25 * np.exp(-(((p[:, 0] - x) / 6.4) ** 2 + ((p[:, 1] - y) / 7.6) ** 2) ** 1.6) for x, y in D.EYES)
    return join(parts), sticker(face, -34, 34, 42, 84, 38, 26, (0, 0, 1, 1), .22, bump)


def mask():
    f = D.head_field(); D_front = lambda x, y: next(z for z in np.arange(46, 0, -.1) if f(A([x, y, z]))[0] < 0); edge = ell((0, 61.8, 0), (32.4, 22.8, 400)); snout = melt(3, grow(f, 3.9), ell((0, 55.5, 29), (14.5, 7.5, 9)), *[curve([(s * .5, 66.4, 38), (s * 11, 70.6, 37), (s * 25, 77.5, 25)], [3.4, 3.8, 2.4]) for s in (-1, 1)], *[ell((s * 20, 55, 25), (7, 5, 5)) for s in (-1, 1)])
    slot = lambda k=0.: (lambda p: np.minimum(*[smax(ell((s * 13.6, 63, 34), (8.6 + k, 5.4 + k, 11))(p), p[:, 1] - 64.4 - k - s * (p[:, 0] - s * 13.6) * .42, 1.) for s in (-1, 1)])); grille = rbox((0, 51, 40), (11, 3.7, 7.6), 1.6)
    nose = lambda p: np.minimum(*[ell((s * 3.4, 59.4, 38.6), (1.5, 1.1, 2.6), rot(z=-s * .5))(p) for s in (-1, 1)])
    shell = carve(carve(carve(carve(smaxf(snout, edge, 2.4), grow(f, 1.7), .8), slot(), 1.), grille, .8), nose, .5)
    parts = [field(shell, (-35, 37, -2), (35, 88, 46), .7, 2600).paint(IRON, .74, IRON2, lambda p, n: .25 - n[:, 1] * .5 + (np.abs(p[:, 0]) - 20) / 20)]
    back = smaxf(smaxf(grow(f, 2.3), lambda p: -grow(f, 1.75)(p), .3), edge, 1.); near = lambda p: np.minimum(slot(1.6)(p), rbox((0, 51, 30), (12.4, 5, 30), 1.6)(p)); parts.append(field(smaxf(back, near, .4), (-26, 42, 4), (26, 74, 40), .5, 900).paint(DARK, .3))
    fr = lambda x, y: next(z for z in np.arange(46, 0, -.1) if grow(snout, 0)(A([x, y, z]))[0] < 0)
    for x in np.linspace(-8.4, 8.4, 6): z = fr(x, 51) - 1.2; parts.append(iron(tube([(x, 47.4, z), (x, 54.6, z)], 1.15, 8, 1, cap=2)))
    dia = lambda p: smax((np.abs(p[:, 0]) * 8.2 + np.abs(p[:, 1] - 76.4) * 4.6) / 9.4 - 4., grow(snout, 1.4)(p), .8); parts.append(gold(field(dia, (-6, 64, 18), (6, 87, 50), .55, 420)))
    for s in (-1, 1): z = fr(s * 22.4, 55.2); parts.append(ball((s * 22.4, 55.2, z), (3.3, 3.1, 1.8), 16, 9).paint(ROSE, .5))
    for x, y in ((-28.6, 63), (28.6, 63), (-13.5, 78.8), (13.5, 78.8), (-14.5, 45), (14.5, 45)): parts.append(ball((x, y, fr(x, y)), (1.15, 1.15, .8), 10, 6).paint(IRON2, .8))
    glow = join([ball((s * 12.8, 62.6, D_front(s * 12.8, 62.6) + 2.6), (3.7, 2.7, 1.5), 18, 9).paint(GLOW, .2, '#D8FFD0', lambda p, n: 1.2 - np.hypot(np.abs(p[:, 0]) - 12.8, p[:, 1] - 62.6) / 1.9) for s in (-1, 1)])
    return join(parts), glow


def smaxf(a, b, k): return lambda p: smax(a(p), b(p), k)


def cloth(grid, thick=1.):
    """A sheet of cloth through a grid of points, seen from both sides."""
    G = np.asarray(grid, float); n = np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0)); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9; a, b = G.shape[:2]
    i, j = np.meshgrid(range(a - 1), range(b - 1), indexing='ij'); q = (i * b + j).ravel(); t = np.stack([q, q + 1, q + b + 1, q, q + b + 1, q + b], 1).reshape(-1, 3); out = []
    for s in (1, -1):
        m = Mesh((G + n * s * thick / 2).reshape(-1, 3), (n * s).reshape(-1, 3), t); f = np.cross(m.p[t[:, 1]] - m.p[t[:, 0]], m.p[t[:, 2]] - m.p[t[:, 0]]); m.t = t[:, ::-1] if np.einsum('ij,ij->i', f, m.n[t[:, 0]]).mean() < 0 else t; out.append(m)
    return out


def cape():
    phi, v = np.radians(np.linspace(-104, 74, 62)), np.linspace(0, 1, 10); G = np.zeros((len(v), len(phi), 3))
    for a, h in enumerate(v):
        fold = np.sin(phi * 11.5 + .6 * np.sin(phi * 3)) * (.5 + 3.4 * h) ; R = 21 + 25 * h ** .8; z0 = -4 - 5 * h
        G[a, :, 0] = (R + fold) * np.sin(phi); G[a, :, 2] = z0 - 16 * h ** .6 * np.clip(phi / .8, 0, 1) ** 2 * (3 - 2 * np.clip(phi / .8, 0, 1)) - (R * .86 + fold) * np.cos(phi); G[a, :, 1] = 44 - (40.5 + 2.2 * np.sin(phi * 14 + 1) * h + 1.6 * np.abs(np.sin(phi * 23)) * h) * h
    out, inn = cloth(G, 1.1); c = A(0, 0, -4)
    for m in (out, inn): o = np.einsum('ij,ij->i', (m.p - c) * A(1, 0, 1), m.n).mean() > 0; m.paint(CLOTH if o else LINING, .1, CLOTH2 if o else '#06201A', lambda p, n: .75 - n[:, 2] * .4 - np.abs(n[:, 0]) * .2)
    edge = [G[-1, :, :]]; return join([out, inn, gold(tube(G[-1][::2], 1.05, 6, 2, cap=2)), gold(tube(G[:, 0], .8, 6, 1, cap=2)), gold(tube(G[:, -1], .8, 6, 1, cap=2))])


def body():
    t = D.torso_field(); lay = lambda out, lift, k=.9: (lambda p: smax(t(p) - lift, out(p), k)); lo, hi = (-32, -2, -28), (32, 56, 32)
    z = lambda x, y, g=0.: 28. - next(i for i in np.arange(0, 42, .1) if t(A([x, y, 28 - i]))[0] < g)
    skirt = [(0, 9.4), (27.6, 9.4), (25.2, 19), (0, 19)]
    parts = [field(cut(t, lambda p: 12 - p[:, 1], 2), lo, hi, 1.1, 1300).paint(CLOTH, .1, CLOTH2, lambda p, n: (24 - p[:, 1]) / 34 - n[:, 2] * .1),
             lathe(skirt, 64, 1.6, 2, ribs=16, deep=.8).move(k=(1, 1, .8)).paint(CLOTH, .1, CLOTH2, lambda p, n: (15 - p[:, 1]) / 8), gold(lathe([(0, 8.2), (28.1, 8.2), (28.1, 10.8), (0, 10.8)], 64, 1.2, 1, ribs=16, deep=.8).move(k=(1, 1, .8))),
             field(lay(lambda p: np.abs(p[:, 1] - 20.6) - 2.9, 1.9), lo, hi, 1., 640).paint(LEATHER, .45, '#54301A', lambda p, n: -n[:, 1])]
    for x in (-19.5, -13, 13, 19.5): parts.append(gold(ball((x, 20.6, z(x, 20.6, 1.9)), (1.3, 1.3, .9), 10, 6)))
    parts.append(field(lay(lambda p: np.maximum(np.abs(p[:, 0]) - 1.1 - (p[:, 1] - 22) * .02, 2 - p[:, 2]), .9), (-6, 22, 4), (6, 50, 30), .7, 200).paint(CLOTH2, .1))
    q = z(0, 27) + 1.; frame = lambda p: rbox((0, 27.6, q + .8), (7.6, 8.2, 1.5), 1.5)(p); parts += [gold(field(melt(1.6, frame, ell((0, 36, q + .8), (3.4, 2.6, 1.5)), ell((0, 19.4, q + .8), (3.6, 2.4, 1.5))), (-10, 14, q - 3), (10, 41, q + 5), .55, 360)), box(-5.4, 5.4, 21.4, 33.8, q + 1.6, q + 2.7, .5, 1).paint('#FFFFFF', .35)]
    for s in (-1, 1): parts += gem((s * 16.4, 30.2, z(s * 16.4, 30.2) + .2), (s * .5, .16, 1), 5)
    parts += D.feet()
    c = q + 2.74; return join(parts), Mesh([(-4.9, 21.9, c), (4.9, 21.9, c), (4.9, 33.3, c), (-4.9, 33.3, c)], [(0, 0, 1)] * 4, [(0, 1, 2), (0, 2, 3)], uv=np.array([(.501, 1), (.766, 1), (.766, 0), (.501, 0)]))


def waving(): return join(D.arm(D.WAVE, D.SLEEVE, D.PALM, D.HELLO, 1., (CLOTH, CLOTH2), wrist, .66))


def resting(): return join(D.arm(*D.REST, (CLOTH, CLOTH2), wrist, .66))


def doom():
    b, card = body(); h, face = head(); m, glow = mask(); return [b, h, waving(), D.tail(), resting(), cape(), m, glow], [face, card]
