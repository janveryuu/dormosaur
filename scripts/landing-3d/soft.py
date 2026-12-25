"""Soft clay modelling for the landing page's 3D scenes.

Shapes are either distance fields (organic parts, melted together) or exact rounded solids (furniture). Every model
is a list of parts; every part is one mesh with smooth normals, colour, gloss and baked corner shading per point.
Files use the same axes as three.js: x right, y up, z toward the visitor.
"""
import gzip, os, struct
import numpy as np
from skimage.measure import marching_cubes

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'landing', '3d'))
A = lambda *v: np.array(v, float)


def rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


# ── distance fields: functions of an (n, 3) array ─────────────────────────────────────────────────────────────────
def ell(c, r, rot=None):
    c, r = A(*c), A(*r)
    def f(p):
        q = p - c
        if rot is not None: q = q @ rot
        a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r ** 2, axis=-1) + 1e-9
        return a * (a - 1) / b
    return f


def curve(pts, radii, squash=(1, 1, 1)):
    """A bent sausage through the points. Radii are given per point."""
    P = catmull(pts, 6); R = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(radii)), radii); s = A(*squash)
    def f(p):
        d = np.full(len(p), 1e9)
        for a, b, ra, rb in zip(P[:-1], P[1:], R[:-1], R[1:]):
            ba = (b - a); pa = p - a; h = np.clip(pa @ ba / (ba @ ba + 1e-9), 0, 1)
            d = np.minimum(d, np.linalg.norm((pa - h[:, None] * ba) / s, axis=1) - (ra + (rb - ra) * h))
        return d * min(s)
    return f


def rbox(c, h, r, rot=None):
    c, h = A(*c), A(*h)
    def f(p):
        q = p - c
        if rot is not None: q = q @ rot
        q = np.abs(q) - h + r
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f


def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def melt(k, *fs):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k)
        return d
    return f
def cut(f, g, k=1.): return lambda p: smax(f(p), g(p), k)
def grow(f, r): return lambda p: f(p) - r


def normals(f, p, e=.35):
    n = np.stack([f(p + e * v) - f(p - e * v) for v in np.eye(3)], 1)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


def rot(x=0, y=0, z=0):
    c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])
    return Z @ Y @ X


# ── meshes ────────────────────────────────────────────────────────────────────────────────────────────────────────
class Mesh:
    def __init__(s, p, n, t, c=None, uv=None):
        s.p, s.n, s.t = np.asarray(p, float), np.asarray(n, float), np.asarray(t, int)
        s.c = np.tile(np.append(rgb('#ffffff'), 0), (len(s.p), 1)) if c is None else c
        s.uv = uv
        s.k = np.ones(len(s.p))

    def paint(s, colour, gloss=.12, to=None, by=None):
        """One colour, or a blend toward `to` by a function of position and normal."""
        c = np.tile(rgb(colour), (len(s.p), 1))
        if to is not None: k = np.clip(by(s.p, s.n), 0, 1)[:, None]; c = c * (1 - k) + rgb(to) * k
        s.c = np.concatenate([c, np.full((len(s.p), 1), gloss * 255)], 1); return s

    def flat(s, k=.2): s.k[:] = k; return s                                                       # big plain faces take little corner shading

    def move(s, t=(0, 0, 0), r=None, k=1.):
        k = np.broadcast_to(A(*k) if np.ndim(k) else float(k), 3)
        s.p = s.p * k; s.n = s.n / k; s.n /= np.linalg.norm(s.n, axis=1, keepdims=True) + 1e-9
        if np.prod(k) < 0: s.t = s.t[:, ::-1]
        if r is not None: s.p, s.n = s.p @ r.T, s.n @ r.T
        s.p = s.p + A(*t); return s


def join(ms):
    ms = [m for m in ms if m is not None and len(m.t)]; o = np.cumsum([0] + [len(m.p) for m in ms])
    a = Mesh(np.concatenate([m.p for m in ms]), np.concatenate([m.n for m in ms]), np.concatenate([m.t + k for m, k in zip(ms, o)]), np.concatenate([m.c for m in ms])); a.k = np.concatenate([m.k for m in ms]); return a


def decimate(p, t, tris):
    import bpy
    me = bpy.data.meshes.new('d'); me.from_pydata(p.tolist(), [], t.tolist()); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1, tris / len(t)); mod.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
    q = np.zeros(len(ev.vertices) * 3); ev.vertices.foreach_get('co', q); i = np.zeros(len(ev.loop_triangles) * 3, int); ev.loop_triangles.foreach_get('vertices', i)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return q.reshape(-1, 3), i.reshape(-1, 3)


def field(f, lo, hi, step, tris):
    """The surface of a distance field, simplified, with normals taken from the field itself."""
    ax = [np.arange(a, b + step, step) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    d = np.concatenate([f(x) for x in np.array_split(g, max(1, len(g) // 400000))]).reshape([len(a) for a in ax])
    p, t, *_ = marching_cubes(d, 0, spacing=(step,) * 3); p = p + A(*lo); t = t[:, ::-1]
    p, t = decimate(p, t, tris); n = normals(f, p)
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    if (np.einsum('ij,ij->i', face, n[t[:, 0]]) < 0).mean() > .5: t = t[:, ::-1]
    return Mesh(p, n, t)


def box(x0, x1, y0, y1, z0, z1, r=2., seg=2):
    """Rounded box from corner to corner."""
    c = A((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); h = A(x1 - x0, y1 - y0, z1 - z0) / 2; r = min(r, h.min() * .98)
    i = np.arange(2 * seg + 2); side = np.where(i <= seg, -1., 1.); off = np.where(i <= seg, 1 - i / seg, (i - seg - 1) / seg); d = side * np.tan(np.pi / 4 * off); m = len(i)
    P, N, T, k = [], [], [], 0
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        for s in (-1, 1):
            U, V = np.meshgrid(range(m), range(m), indexing='ij'); U, V = U.ravel(), V.ravel(); n = np.zeros((m * m, 3)); n[:, u], n[:, v], n[:, ax] = d[U], d[V], s; n /= np.linalg.norm(n, axis=1, keepdims=True)
            e = np.zeros((m * m, 3)); e[:, u], e[:, v], e[:, ax] = side[U], side[V], s
            P.append(c + e * (h - r) + n * r); N.append(n); a = (U.reshape(m, m)[:-1, :-1] * m + V.reshape(m, m)[:-1, :-1]).ravel() + k
            q = np.stack([a, a + m, a + m + 1, a, a + m + 1, a + 1], 1).reshape(-1, 3); T.append(q if s > 0 else q[:, ::-1]); k += m * m
    return Mesh(np.concatenate(P), np.concatenate(N), np.concatenate(T))


def catmull(pts, n):
    P = np.array(pts, float)
    if len(P) < 3: return np.linspace(P[0], P[-1], n + 1)
    Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); out = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out + [P[-1:]])


def tube(pts, radii, sides=10, n=6, flat=1., up=(0, 1, 0), cap=3):
    """A round (or flattened) rod along a smooth path, with rounded ends."""
    P = catmull(pts, n); L = np.linspace(0, 1, len(P)); R = np.interp(L, np.linspace(0, 1, len(np.atleast_1d(radii))), np.atleast_1d(radii)) if np.ndim(radii) else np.full(len(P), float(radii))
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    if cap:
        a = np.linspace(0, np.pi / 2, cap + 1)[1:]; P = np.concatenate([[P[0] - T[0] * R[0] * np.sin(x) for x in a[::-1]], P, [P[-1] + T[-1] * R[-1] * np.sin(x) for x in a]])
        R = np.concatenate([[R[0] * max(np.cos(x), .02) for x in a[::-1]], R, [R[-1] * max(np.cos(x), .02) for x in a]]); T = np.concatenate([[T[0]] * cap, T, [T[-1]] * cap])
    u = np.cross(T, A(*up)); bad = np.linalg.norm(u, axis=1) < 1e-3; u[bad] = np.cross(T[bad], A(1, 0, .01)); u /= np.linalg.norm(u, axis=1, keepdims=True)
    for i in range(1, len(u)):
        w = u[i - 1] - T[i] * (u[i - 1] @ T[i]); w /= np.linalg.norm(w) + 1e-9
        u[i] = w if flat == 1. or u[i] @ w < 0 else u[i]
    v = np.cross(u, T); th = np.arange(sides) / sides * 2 * np.pi; c, s = np.cos(th), np.sin(th)
    p = P[:, None] + R[:, None, None] * (u[:, None] * c[None, :, None] + v[:, None] * (s * flat)[None, :, None])
    dR = np.gradient(R) / (np.linalg.norm(np.gradient(P, axis=0), axis=1) + 1e-9)
    nn = u[:, None] * (c * flat)[None, :, None] + v[:, None] * s[None, :, None] - (T * np.clip(dR, -6, 6)[:, None])[:, None] * min(1, flat * 1.)
    nn /= np.linalg.norm(nn, axis=2, keepdims=True); m, k = len(P), sides; i, j = np.meshgrid(range(m - 1), range(k), indexing='ij'); i, j = i.ravel(), j.ravel(); a, b = i * k + j, i * k + (j + 1) % k
    t = np.stack([a, b, b + k, a, b + k, a + k], 1).reshape(-1, 3); M = Mesh(p.reshape(-1, 3), nn.reshape(-1, 3), t)
    f = np.cross(M.p[t[:, 1]] - M.p[t[:, 0]], M.p[t[:, 2]] - M.p[t[:, 0]])
    if (np.einsum('ij,ij->i', f, M.n[t[:, 0]]) < 0).mean() > .5: M.t = t[:, ::-1]
    return M


def lathe(prof, sides=36, r=1.5, seg=3, closed=False, ribs=0, deep=0.):
    """Spin a side view (radius, height) around the y axis, with every corner rounded."""
    P = np.array(prof, float); out = [P[0]]
    for a, b, c in zip(P[:-2], P[1:-1], P[2:]):
        u, w = a - b, c - b; lu, lw = np.linalg.norm(u), np.linalg.norm(w); k = min(r, lu * .49, lw * .49); u, w = u / lu, w / lw
        for t in np.linspace(0, 1, seg + 1): out.append((1 - t) ** 2 * (b + u * k) + 2 * t * (1 - t) * b + t * t * (b + w * k))
    P = np.array(out + [P[-1]]); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    th = np.arange(sides + 1) / sides * 2 * np.pi; R = P[:, 0][:, None] + (deep * np.cos(th * ribs) * (P[:, 0][:, None] > 0) if ribs else 0)
    p = np.stack([R * np.sin(th), np.broadcast_to(P[:, 1][:, None], (len(P), sides + 1)), R * np.cos(th)], -1)
    n = np.stack([d[:, 1][:, None] * np.sin(th), np.broadcast_to(-d[:, 0][:, None], (len(P), sides + 1)), d[:, 1][:, None] * np.cos(th)], -1)
    if ribs: tg = deep * ribs * np.sin(th * ribs) / np.maximum(P[:, 0][:, None], 1); n[..., 0] += tg * np.cos(th) * np.abs(d[:, 1][:, None]); n[..., 2] -= tg * np.sin(th) * np.abs(d[:, 1][:, None]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    k = sides + 1; i, j = np.meshgrid(range(len(P) - 1), range(sides), indexing='ij'); a = (i * k + j).ravel(); t = np.stack([a, a + 1, a + k + 1, a, a + k + 1, a + k], 1).reshape(-1, 3)
    M = Mesh(p.reshape(-1, 3), n.reshape(-1, 3), t); f = np.cross(M.p[t[:, 1]] - M.p[t[:, 0]], M.p[t[:, 2]] - M.p[t[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-7; M.t = t[ok]; s = np.einsum('ij,ij->i', f[ok], M.n[M.t[:, 0]] + M.n[M.t[:, 2]])
    if np.median(s) < 0: M.t = M.t[:, ::-1]
    return M


def ball(c, r, sides=16, rings=10):
    r = np.broadcast_to(A(*r) if np.ndim(r) else float(r), 3); a = np.linspace(-np.pi / 2, np.pi / 2, rings + 1); th = np.arange(sides + 1) / sides * 2 * np.pi
    n = np.stack([np.cos(a)[:, None] * np.sin(th), np.broadcast_to(np.sin(a)[:, None], (rings + 1, sides + 1)), np.cos(a)[:, None] * np.cos(th)], -1).reshape(-1, 3); k = sides + 1
    i, j = np.meshgrid(range(rings), range(sides), indexing='ij'); b = (i * k + j).ravel(); t = np.stack([b, b + 1, b + k + 1, b, b + k + 1, b + k], 1).reshape(-1, 3)
    m = n / r; return Mesh(A(*c) + n * r, m / np.linalg.norm(m, axis=1, keepdims=True), t)


def quad(x0, x1, y0, y1, z):
    return Mesh([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 0, 1)] * 4, [(0, 1, 2), (0, 2, 3)])


def disc(cx, cy, z, r, sides=20):
    th = np.arange(sides) / sides * 2 * np.pi; p = [(cx, cy, z)] + [(cx + r * np.cos(a), cy + r * np.sin(a), z) for a in th]
    return Mesh(p, [(0, 0, 1)] * len(p), [(0, i + 1, (i + 1) % sides + 1) for i in range(sides)])


def sticker(f, x0, x1, y0, y1, nx, ny, uv, lift=.2, bump=None, z0=90):
    """A printed patch laid over a field from the front. uv: (u0, v0, u1, v1) in its picture."""
    X, Y = np.meshgrid(np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1), indexing='ij'); p = np.stack([X.ravel(), Y.ravel(), np.full(X.size, float(z0))], 1); ok = np.zeros(len(p), bool)
    for _ in range(90): d = f(p); ok = d < .02; p[:, 2] -= np.where(ok, 0, np.maximum(d * .8, .02))
    n = normals(f, p); ok = (f(p) < .3) & (n[:, 2] > .12) & (p[:, 2] > -20); p = p + n * (lift + (bump(p)[:, None] if bump else 0))
    if bump: e = .4; fx = (bump(p + A(e, 0, 0)) - bump(p - A(e, 0, 0))) / (2 * e); fy = (bump(p + A(0, e, 0)) - bump(p - A(0, e, 0))) / (2 * e); n = n - np.stack([fx, fy, 0 * fx], 1); n /= np.linalg.norm(n, axis=1, keepdims=True)
    u = uv[0] + (X.ravel() - x0) / (x1 - x0) * (uv[2] - uv[0]); v = uv[3] + (Y.ravel() - y0) / (y1 - y0) * (uv[1] - uv[3]); k = ny + 1
    i, j = np.meshgrid(range(nx), range(ny), indexing='ij'); a = (i * k + j).ravel(); t = np.stack([a, a + k, a + k + 1, a, a + k + 1, a + 1], 1).reshape(-1, 3); t = t[ok[t].all(1)]
    used, inv = np.unique(t, return_inverse=True); return Mesh(p[used], n[used], inv.reshape(-1, 3), uv=np.stack([u, v], 1)[used])


# ── finishing ─────────────────────────────────────────────────────────────────────────────────────────────────────
def shade(parts, floor=True, reach=34., rays=40, dark=.6):
    """Bakes how closed-in each point is, so creases and contacts read as soft shadow at no cost on the page."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    a = join(parts); P, T = a.p, a.t
    if floor: k = len(P); P = np.concatenate([P, [(-900, 0, -900), (900, 0, -900), (900, 0, 900), (-900, 0, 900)]]); T = np.concatenate([T, [(k, k + 2, k + 1), (k, k + 3, k + 2)]])
    tree = BVHTree.FromPolygons(P.tolist(), T.tolist()); rng = np.random.default_rng(1); i = np.arange(rays) + .5; z = np.sqrt(1 - i / rays); th = np.pi * (1 + 5 ** .5) * i
    H = np.stack([np.sqrt(1 - z * z) * np.cos(th), np.sqrt(1 - z * z) * np.sin(th), z], 1)
    for m in parts:
        n = m.n; u = np.cross(n, np.where(np.abs(n[:, :1]) > .8, A(0, 1, 0), A(1, 0, 0))); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; v = np.cross(n, u); hit = np.zeros(len(n))
        for q in range(len(n)):
            d = H[:, :1] * u[q] + H[:, 1:2] * v[q] + H[:, 2:] * n[q]; o = Vector(m.p[q] + n[q] * .35); s = 0.
            for w in d:
                r = tree.ray_cast(o, Vector(w), reach)[3]
                if r is not None: s += (1 - r / reach) ** 1.2
            hit[q] = s / rays
        k = np.clip(1 - hit * 1.25 * m.k, 0, 1)[:, None]; m.c[:, :3] *= dark + (1 - dark) * k + (1 - k) * A(.05, .0, -.02)
    return parts


def save(name, parts, prints=()):
    """prints: stickers, stored after the parts with picture coordinates."""
    allp = list(parts) + list(prints); s = max(np.abs(m.p).max() for m in allp) / 32000; out = [struct.pack('<4sHHf', b'DSM1', len(parts), len(prints), s)]; tris = 0
    for m in allp:
        order = np.unique(m.t.ravel(), return_index=True); rank = np.empty(len(m.p), int); keep = order[0][np.argsort(order[1])]; rank[keep] = np.arange(len(keep)); t = rank[m.t]; p = np.round(m.p[keep] / s).astype(np.int32)
        out.append(struct.pack('<II', len(keep), len(t))); tris += len(t)
        for ax in range(3): out.append(np.diff(p[:, ax], prepend=0).astype('<i2').tobytes()) if np.abs(np.diff(p[:, ax], prepend=0)).max() < 32768 else out.append(((np.diff(p[:, ax], prepend=0) + 32768) % 65536 - 32768).astype('<i2').tobytes())
        for ax in range(3): out.append(np.round(m.n[keep, ax] * 127).astype(np.int8).tobytes())
        if m.uv is None:
            for ax in range(4): out.append(np.clip(np.round(m.c[keep, ax]), 0, 255).astype(np.uint8).tobytes())
        else:
            for ax in range(2): out.append(np.clip(np.round(m.uv[keep, ax] * 65535), 0, 65535).astype('<u2').tobytes())
        out.append(np.diff(t.ravel(), prepend=0).astype('<i4').view(np.uint8).reshape(-1, 4).T.tobytes())
    raw = b''.join(out); os.makedirs(OUT, exist_ok=True); z = gzip.compress(raw, 9, mtime=0); open(os.path.join(OUT, name + '.bin'), 'wb').write(z); print(f'{name:9s} {tris:6d} triangles {len(z) / 1024:6.1f} KB', flush=True)
