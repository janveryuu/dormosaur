"""Dormo in still poses, photographed for the parts of the page that do not need live 3D.

blender -b --factory-startup --python-use-system-env --python scripts/landing-3d/poses.py -- <out folder> <pose ...>
Needs the drawn faces first: node scripts/landing-3d/face.mjs <out folder>/faces
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import dormo as D
from studio import *
from soft import A, Mesh, join, rot

flip = lambda ms: [m.move(k=(-1, 1, 1)) for m in ms]
raised = lambda pts, palm, way, down, k=1.: D.arm([(-17, 36, 1), *pts], D.SLEEVE, palm, D.facing(way, down), k)
ARMS = {
    'wave': lambda: D.arm(D.WAVE, D.SLEEVE, D.PALM, D.HELLO),
    'up': lambda: raised([(-32, 37, 4), (-44, 48, 6)], (-48.5, 62, 11), (-.26, -.06, .95), (.1, -.98, 0)),
    'out': lambda: raised([(-30, 32, 8), (-39, 32, 17)], (-46.5, 36, 24), (-.62, -.12, .77), (0, -.98, -.1), .95),
    'chin': lambda: raised([(-31, 27.5, 9), (-29.5, 27, 24)], (-24, 35, 34), (.34, .70, .45), (.55, -.45, .5), .84),
    'hip': lambda: raised([(-31, 30, 4), (-31.5, 25, 13)], (-29, 22.4, 21), (.22, -.45, .86), (.2, -.86, -.45), .82),
    'ledge': lambda: raised([(-29, 40, 12), (-34, 47, 26)], (-34, 55.5, 41), (-.1, -.2, .97), (0, -.98, -.1), 1.05),
}
# pose: right arm, left arm, eyes, head turn (up/down, side, tilt)
POSES = {
    'wave': ('wave', 'strap', 'open', (0, -.12, .05)), 'cheer': ('up', 'up', 'happy', (-.08, 0, 0)), 'think': ('chin', 'hip', 'think', (-.05, .2, -.12)), 'wink': ('hip', 'strap', 'wink', (0, .1, .1)),
    'show': ('out', 'strap', 'left', (0, -.26, .04)), 'shrug': ('out', 'out', 'unsure', (0, 0, .13)), 'calm': ('hip', 'hip', 'shut', (.05, 0, -.06)), 'peek': ('ledge', 'ledge', 'open', (0, 0, .04)),
}


def pose(name, out):
    if name == 'paws': return paws()
    r, l, eyes, turn = POSES[name]; clear(); m, e, f = clay('c', sub=.08), clay('e', os.path.join(out, 'faces', eyes + '.png')), clay('f', os.path.join(OUT, 'marks.webp')); sky('#F4FBFF', '#E3DDC8', .72); panel((-170, 270, 260), (0, 60, 0), 170, 800000, '#FFF3E0'); panel((270, 130, 90), (0, 60, 0), 170, 300000, '#E2F4FF'); panel((40, 210, -260), (0, 70, 0), 120, 520000)
    body, card = D.body('strap' if l == 'strap' else flip(ARMS[l]())); head, face, badge = D.head(); neck = A(*D.NECK)
    for part in (head, face, badge): part.move(-neck).move(neck, rot(*turn))
    for part in (body, join(ARMS[r]()), head, D.tail()): put(part, m)
    put(face, e)
    for part in (card, badge): put(part, f)
    if name == 'peek': look((0, 85.5, 0), 640, 0, .03, 7.6, (1650, 1140))
    else: look((0, 59, 0), 560, 0, .05, 13.4, (1620, 1476))


def paws():
    """Only the paws of 'peek', from the same spot, so they can lie over an edge he looks out from."""
    clear(); m = clay('c', sub=.08); sky('#F4FBFF', '#E3DDC8', .72); panel((-170, 270, 260), (0, 60, 0), 170, 800000, '#FFF3E0'); panel((270, 130, 90), (0, 60, 0), 170, 300000, '#E2F4FF')
    put(join(ARMS['ledge']()), m); put(join(flip(ARMS['ledge']())), m); look((0, 85.5, 0), 640, 0, .03, 7.6, (1650, 1140))


if __name__ == '__main__':
    out, *names = sys.argv[sys.argv.index('--') + 1:]; os.makedirs(out, exist_ok=True)
    for name in names or POSES: pose(name, out); shoot(os.path.join(out, name + '.png'), 72); print('pose', name, flush=True)
