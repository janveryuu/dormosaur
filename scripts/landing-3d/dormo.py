"""Dormo as a soft toy: about 118 tall, feet on the ground, looking toward the visitor.

Parts: 0 body, 1 head, 2 raised arm (on his right), 3 tail, 4 resting arm (on his left). The page mirrors each arm for the other side.
Stickers: 0 face, 1 cap badge, 2 name card (the badge and card are printed by face.mjs; the page draws the face itself).
"""
import numpy as np
from soft import A, Mesh, ball, box, catmull, curve, cut, ell, field, grow, join, lathe, melt, rbox, rot, smax, smin, sticker, tube

SKIN, SKIN_LIGHT, SKIN_DARK, SPIKE, SPIKE2 = '#62B6A4', '#8AD0BE', '#47978A', '#B9DB5E', '#8FBF45'
CAP, CAP2, HOOD, HOOD2, HOOD3 = '#FBF1DE', '#E2DFC0', '#FAEFDB', '#EBDCC0', '#D9C6A3'
BAG, BAG2, GREEN, STEEL, WHITE, SPOT = '#F6B73C', '#DE972A', '#2C7A4E', '#C3CBC7', '#FFFFFF', '#3F8A7C'
CLAW, CLAW2 = '#FFF3D6', '#B98F52'
NECK, SHOULDER, TAIL = (0, 42, 0), (-21, 37, 3), (8, 14, -12)

seg = lambda p, a, b: (lambda h: np.linalg.norm(p - A(*a) - h[:, None] * (A(*b) - A(*a)), axis=1))(np.clip((p - A(*a)) @ (A(*b) - A(*a)) / ((A(*b) - A(*a)) @ (A(*b) - A(*a))), 0, 1))
skin = lambda m, y0=48, y1=92: m.paint(SKIN_LIGHT, .28, SKIN, lambda p, n: (p[:, 1] - y0) / (y1 - y0) * 1.7 + .25 - n[:, 2] * .22)
EYES = [(-15.2, 63.4), (15.2, 63.4)]


def head_field():
    f = melt(16, ell((0, 60, 1), (37.5, 24, 30)), ell((0, 76, -1), (33, 27, 29)))
    return melt(12, f, ell((0, 55, 20), (19, 10.5, 12.5)), ell((-24, 54, 13), (11, 9.5, 11)), ell((24, 54, 13), (11, 9.5, 11)))


def crown(sides=52, rings=13):
    """The cap's dome, open below, with its edge rolled in."""
    th = np.arange(sides + 1) / sides * 2 * np.pi; r, c = A(36.6, 36, 33.6), A(0, 78, -2); low = np.full(len(th), .1)
    for _ in range(20): low = np.arcsin(np.clip((80.5 - .1 * (c[2] + r[2] * np.cos(th) * np.cos(low)) - c[1]) / r[1], -1, 1))
    P, N = [], []
    for k in np.linspace(0, 1, rings + 1):
        a = low + (np.pi / 2 - low) * k; n = np.stack([np.cos(a) * np.sin(th), np.sin(a), np.cos(a) * np.cos(th)], 1); P.append(c + n * r); m = n / r; N.append(m / np.linalg.norm(m, axis=1, keepdims=True))
    out = N[0] * A(1, 0, 1); out /= np.linalg.norm(out, axis=1, keepdims=True); lip = [(P[0] - out * (1.6 - 1.6 * np.cos(b)) - A(0, 1.6 * np.sin(b), 0), out * np.cos(b) - A(0, np.sin(b), 0)) for b in (np.pi * .9, np.pi * .5, np.pi * .25)]
    P, N = [q[0] for q in lip] + P, [q[1] for q in lip] + N; k = sides + 1; i, j = np.meshgrid(range(len(P) - 1), range(sides), indexing='ij'); b = (i * k + j).ravel()
    return Mesh(np.concatenate(P), np.concatenate(N), np.stack([b, b + 1, b + k + 1, b, b + k + 1, b + k], 1).reshape(-1, 3))


def head():
    f = head_field(); dome = cut(ell((0, 78, -2), (36.6, 36, 33.6)), lambda p: 80.5 - .10 * p[:, 2] - p[:, 1], 3.4)
    def visor(p):
        x, y, z = p.T; top = 83.6 - .0088 * x * x - .11 * np.maximum(z - 24, 0); plan = ell((0, 0, 13), (36, 1e3, 37))(np.stack([x, 0 * x, z], 1))
        q = np.stack([plan + 1.9, np.abs(y - top) - .3], 1); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 1.9
    parts = [skin(field(cut(f, lambda p: p[:, 1] - 86), (-42, 34, -34), (42, 90, 36), 1., 2000)),
             crown().paint(CAP, .10, CAP2, lambda p, n: .25 - n[:, 2] * .55 - (p[:, 1] - 84) / 60),
             field(cut(visor, lambda p: 20 - p[:, 2] - np.abs(p[:, 0]) * .28), (-40, 64, 8), (40, 90, 56), .8, 900).paint(CAP, .14, CAP2, lambda p, n: -n[:, 1] * .9),
             lathe([(0, 0), (6.6, 0), (6.6, 4), (0, 5.2)], 18, 1.8, 2).move((0, 112.6, -2)).paint(CAP, .16)]
    for a in (-62, -24, 24, 62, 180):                                                            # the cap's stitched panels
        a = np.radians(a); pts = [(36.9 * np.sin(a) * np.cos(b), 78 + 36.2 * np.sin(b), -2 + 33.9 * np.cos(a) * np.cos(b)) for b in np.linspace(.13, 1.43, 7)]; parts.append(tube(pts, .55, 5, 3, cap=0).paint('#9DB88F', .05))
    for s in (-1, 1):
        for y, z, r, t in ((71, -5, (8.6, 7.2, 4), .5), (58, -5, (7.6, 6, 3.8), -.15), (47.5, -4, (5.6, 4.6, 3.2), -.7)): parts.append(field(ell((s * 38.5 - s * (71 - y) * .12, y, z), r, rot(z=s * t)), (s * 38 - 12, y - 11, z - 7), (s * 38 + 12, y + 11, z + 7), .7, 300).paint(SPIKE, .3, SPIKE2, lambda p, n: (42 - np.abs(p[:, 0])) / 9))
    for y, z, r in ((94, -34, 7), (78, -37, 7.6), (62, -32, 6.8)): parts.append(ball((0, y, z), (3.4, r, r), 16, 9).paint(SPIKE, .3))
    bump = lambda p: sum(1.25 * np.exp(-(((p[:, 0] - x) / 6.4) ** 2 + ((p[:, 1] - y) / 7.6) ** 2) ** 1.6) for x, y in EYES)
    lens = lambda p: smin(dome(p), visor(p), 1.)
    return join(parts), sticker(f, -34, 34, 42, 84, 38, 26, (0, 0, 1, 1), .22, bump), sticker(dome, -17, 21, 87.4, 110.9, 10, 8, (.001, .002, .499, .998), .3)


def torso_field(): return melt(7, curve([(0, 17, 0), (0, 27, 0), (0, 38, 0)], [22.5, 21.5, 16], (1.08, 1, .84)), curve([(-13, 41, 7), (-17, 42, -4), (-9, 44, -15), (9, 44, -15), (17, 42, -4), (13, 41, 7)], [3.6, 5.4, 6.4, 6.4, 5.4, 3.6]))


def claw(base, way, hook, l=8., r=2.7, bend=1.):
    """A curved, pointed claw: fat at the root, bending toward `hook`."""
    b, w, h = A(*base), A(*way), A(*hook); w = w / np.linalg.norm(w); h = h - w * (h @ w); h = h / (np.linalg.norm(h) + 1e-9); q = lambda t, k: tuple(b + w * l * t + h * l * k * bend)
    return tube([q(-.3, -.10), q(.12, 0), q(.50, .12), q(.78, .32), q(.90, .56)], [r * .94, r, r * .90, r * .68, r * .42], 11, 3, cap=2).paint(CLAW, .62, CLAW2, lambda p, n: 1.05 - np.linalg.norm(p - b, axis=1) / (l * .62))


TOES = 3


def paw(c, R, k=1., fan=.5):
    """A dinosaur's paw: one fat round foot-like pad with claws growing straight out of its knuckles. No fingers."""
    w = lambda q: A(*c) + R @ (A(*q) * k); f = [ell(w((0, 0, -.4)), (8.8 * k, 7.6 * k, 7 * k), R)]; more = []
    for a in np.linspace(-1, 1, TOES):
        t = a * fan; d = A(np.sin(t), np.cos(t), .10); o = A(a * 4.6, 2.2 - abs(a) * .7, .2); f.append(ell(w(o + d * 4.4), (4.5 * k, 4.6 * k, 4.7 * k), R))
        more.append(claw(w(o + d * 8.4), R @ d, R @ A(-a * .25, 0, 1), 6.9 * k, 3.05 * k, .85))
    return melt(2.4, *f), more, w


def cuff(c, d, r, l=5.): return tube([A(*c) - A(*d) * l / 2, A(*c) + A(*d) * l / 2], r, 18, 2, cap=2).paint('#F3E7D0', .05, HOOD3, lambda p, n: -n[:, 1] * .6)


def facing(way, palm):
    """Turns a hand so its toes point `way` and its palm faces `palm`."""
    y = A(*way) / np.linalg.norm(way); z = A(*palm) - y * (A(*palm) @ y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)


def along(P, t): return A(*[np.interp(t, np.linspace(0, 1, len(P)), P[:, i]) for i in range(3)])


def arm(pts, radii, palm, turn, k=1., cloth=(HOOD, HOOD2), wrist=None, sleeve=.56):
    """A short sleeve, then a bare scaly forearm that swells into the paw. The last point is where the forearm meets the paw."""
    P = catmull([*pts, palm], 8); R = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(radii)), radii); n = len(P); m = int(n * sleeve); f, claws, w = paw(palm, turn, k)
    lo, hi = P.min(0) - 20, P.max(0) + 20; d = P[m + 1] - P[m - 1]; d /= np.linalg.norm(d); skin_ = melt(4, curve(P[m - 2:], [R[m] * .86, *R[m + 1:-1:2], 5.6 * k]), f); q = A(*palm)
    out = [field(curve(P[:m + 1:2] if m % 2 == 0 else [*P[:m + 1:2], P[m]], [*R[:m + 1:2]] if m % 2 == 0 else [*R[:m + 1:2], R[m]]), lo, hi, 1., 460).paint(cloth[0], .06, cloth[1], lambda p, n: -n[:, 1] * .8), *(wrist(P[m], d) if wrist else [cuff(P[m] + d * 1.2, d, R[m] * 1.14, 4.2)]),
           field(skin_, np.minimum(P[m - 2:].min(0), q) - 15, np.maximum(P[m - 2:].max(0), q) + 15, .7, 1000).paint(SKIN_LIGHT, .28, SKIN, lambda p, n: .75 - n[:, 2] * .4)] + claws
    # the frill from his head runs down the outside of the forearm
    side = -np.sign(P[0][0]) * np.cross(d, A(0, 0, 1)); side = side if side[0] * P[0][0] > 0 or abs(side[0]) < .2 else -side; side /= np.linalg.norm(side)
    for t, r in ((.70, 3.), (.84, 2.5)):
        if t < sleeve + .1: continue
        i = int(t * (n - 1)); c = P[i] + side * R[i] * .95; e = P[i + 1] - P[i - 1]; e /= np.linalg.norm(e); X = np.stack([side, e, np.cross(side, e)], 1); out.append(ball((0, 0, 0), (r * 1.05, r, r * .55), 12, 7).move(c, X).paint(SPIKE, .3, SPIKE2, lambda p, n: .4 - n[:, 1] * .5))
    # scales on the back of the paw and forearm, like the ones on his tail
    for x, y, r in ((-2.6, -1.2, 1.7), (2.4, 1., 1.35), (.4, -5.2, 1.3)):
        o, z = w((x, y, -16)), turn @ A(0, 0, 1); t = 0.
        while skin_((o + z * t)[None])[0] > 0 and t < 16: t += .15
        out.append(ball((0, 0, 0), (r * k * 1.1, r * k, .55), 10, 5).move(o + z * t, turn).paint(SPOT, .25))
    return out


def feet():
    parts = []
    for s in (-1, 1):
        toes, claws = [], []
        for i in (-1, 0, 1):                                                                     # three fat toes, fanned out, claws reaching for the floor
            u = i * .40 + s * .10; ux, uz = np.sin(u), np.cos(u); o = A(s * 13.4 + i * 3.4, 0, 3); q = lambda l, h: tuple(o + A(ux * l, h, uz * l))
            toes.append(curve([q(0, 6), q(7, 5.4), q(12.4, 4.5)], [5.2, 4.7, 4.3])); claws.append(claw(q(15.6, 4.3), (ux, .10, uz), (0, -.72, 0), 5.4, 2.9))
        foot = cut(melt(2.2, melt(5, ell((s * 13, 5, 1), (9.6, 7.4, 10.4)), curve([(s * 11.5, 5, -1), (s * 10.5, 13, -1)], [8.4, 9])), *toes), lambda p: .2 - p[:, 1], 1.4)
        parts.append(field(foot, (s * 13 - 18, -1, -13), (s * 13 + 18, 20, 25), .8, 700).paint(SKIN_DARK, .28, SKIN, lambda p, n: p[:, 1] / 9 + n[:, 1] * .3)); parts += claws
    return parts


def body(left='strap'):
    t = torso_field(); lay = lambda out, lift, k=.9: (lambda p: smax(t(p) - lift, out(p), k)); front = lambda p: 2 - p[:, 2]; lo, hi = (-30, -2, -28), (30, 56, 30)
    pocket = lambda p: np.maximum(np.linalg.norm(np.maximum(np.stack([np.abs(p[:, 0]) - (9.5 + (24 - p[:, 1]) * .28), np.abs(p[:, 1] - 18.5) - 3.6], 1), 0), axis=1) - 2.6, front(p))
    strap = lambda p: np.maximum(np.abs(np.abs(p[:, 0]) - 15.6 + (p[:, 1] - 30) * .05) - 2.7, np.maximum(16 - p[:, 1], -p[:, 2] - 14))
    cord = lambda p: np.maximum(np.minimum(seg(p * A(1, 1, 0), (-9.5, 43, 0), (0, 31, 0)), seg(p * A(1, 1, 0), (9.5, 43, 0), (0, 31, 0))) - 1.35, front(p))
    parts = [field(cut(t, lambda p: 9 - p[:, 1], 2), lo, hi, 1.1, 1300).paint(HOOD, .06, HOOD2, lambda p, n: (24 - p[:, 1]) / 34 - n[:, 2] * .1),
             lathe([(0, 6.4), (24.4, 6.4), (24.4, 13), (0, 13)], 132, 2.6, 2, ribs=22, deep=.55).move(k=(1, 1, .79)).paint(HOOD2, .05),
             field(lay(pocket, 1.25), (-20, 8, 6), (20, 28, 26), .8, 420).paint(HOOD, .06, HOOD3, lambda p, n: -n[:, 1] * .7),
             field(lay(strap, 1.7), (-24, 12, -20), (24, 50, 26), .9, 560).paint(BAG, .3), field(lay(cord, 1.0, .5), (-14, 26, 4), (14, 48, 24), .7, 420).paint(GREEN, .15)]
    z = lambda x, y: 26. - next(i for i in np.arange(0, 40, .1) if t(A([x, y, 26 - i]))[0] < 0)
    parts += [box(-5.4, 5.4, 15, 28.5, z(0, 22) + 1.3, z(0, 22) + 2.7, .65, 2).paint(WHITE, .35), box(-1.6, 1.6, 27.6, 31.6, z(0, 29) + .8, z(0, 29) + 2.4, .7, 1).paint(STEEL, .6)]
    for s in (-1, 1):
        a, b = z(s * 7.6, 36), z(s * 7.8, 28); parts += [tube([(s * 7.2, 38, a - .4), (s * 7.8, 32, (a + b) / 2 + 1), (s * 7.8, 27.5, b + 1)], .85, 6, 3, cap=1).paint('#FFFFFF', .1), tube([(s * 7.8, 27.6, b + 1), (s * 7.8, 25.2, b + 1)], 1.2, 7, 1, cap=2).paint(HOOD3, .4)]
        parts.append(box(s * 15.6 - 3.3, s * 15.6 + 3.3, 23, 27, z(s * 15, 25) + .9, z(s * 15, 25) + 2.9, .9, 1).paint(STEEL, .65))
    parts += feet() + [field(rbox((0, 29, -21.5), (17.5, 17, 9), 7), (-20, 9, -33), (20, 48, -10), 1.1, 620).paint(BAG, .22, BAG2, lambda p, n: (24 - p[:, 1]) / 22), field(rbox((0, 22, -30), (12, 8, 4.4), 3.6), (-14, 12, -36), (14, 32, -24), .9, 320).paint(BAG, .22), tube([(-11, 27.5, -34.4), (0, 27.8, -34.6), (11, 27.5, -34.4)], .7, 5, 3).paint(BAG2, .3), tube([(-4, 45, -21), (0, 50, -21), (4, 45, -21)], 1.5, 8, 5).paint(BAG2, .3)]
    if left == 'strap': parts += arm(*REST)
    elif left is not None: parts += left
    return join(parts), box_card(z(0, 22) + 2.72)


def box_card(z): return Mesh([(-4.7, 15.8, z), (4.7, 15.8, z), (4.7, 27.4, z), (-4.7, 27.4, z)], [(0, 0, 1)] * 4, [(0, 1, 2), (0, 2, 3)], uv=np.array([(.501, 1), (.766, 1), (.766, 0), (.501, 0)]))


SLEEVE = [7.4, 7.8, 7., 6.2]
PALM = (-47.6, 53, 13)
WAVE, HELLO = [(-17, 36, 1), (-31, 31.5, 5), (-43, 40, 8)], facing((-.30, -.16, .94), (.10, -.98, -.1))
def waving(): return join(arm(WAVE, SLEEVE, PALM, HELLO))


REST = [(17, 36, 1), (28.5, 31, 5), (27.5, 27, 15)], SLEEVE, (25.4, 25.4, 23.5), facing((-.30, -.42, .86), (-.25, -.86, -.45)), .8


def tail():
    path = [(6, 14, -11), (20, 9, -19), (35, 9.5, -20), (47, 19, -16), (51, 31, -13)]; f = curve(path, [10.5, 9.4, 7.8, 5.4, 2.6]); parts = [field(f, (-6, -2, -32), (58, 37, 2), 1., 1000).paint(SKIN_DARK, .28, SKIN, lambda p, n: .55 + n[:, 1] * .6)]
    for x, y, z, r, a in ((23, 20, -19, 5.4, -.1), (36, 18.8, -20, 5.2, .35), (44.5, 25.5, -17, 4.4, .9)): parts.append(field(ell((x, y, z), (r, r * 1.12, 2.7), rot(z=a)), (x - 8, y - 8, z - 5), (x + 8, y + 8, z + 5), .7, 300).paint(SPIKE, .3, SPIKE2, lambda p, n: -n[:, 1]))
    for x, y, r in ((21, 6.5, 2.6), (30, 9.5, 3.1), (39.5, 12, 2.5), (46, 19.5, 1.9)):
        z = 10.; q = A([x, y, z])
        while f(q)[0] > 0 and q[0, 2] > -30: q[0, 2] -= .2
        if q[0, 2] > -29: parts.append(ball(q[0], (r, r, .6), 12, 6).paint(SPOT, .25))
    return join(parts)


def resting(): return join(arm(*REST))


def dormo():
    b, card = body(None); h, face, badge = head(); return [b, h, waving(), tail(), resting()], [face, badge, card]
