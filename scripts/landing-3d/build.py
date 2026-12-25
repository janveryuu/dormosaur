"""Makes every model the landing page uses.
blender -b --factory-startup --python-use-system-env --python scripts/landing-3d/build.py -- [name ...]
Needs numpy, scipy and scikit-image where Blender's Python can find them (PYTHONPATH)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import dormo, doom, props
from soft import save, shade

ALL = ('dormo', 'doom', 'desk', 'backpack', 'clock', 'cooker', 'planner', 'lamp', 'books', 'mug', 'plant', 'nook', 'room', 'board', 'bed', 'shelf', 'rug')
for name in sys.argv[sys.argv.index('--') + 1:] or ALL:
    parts, prints = dormo.dormo() if name == 'dormo' else doom.doom() if name == 'doom' else (getattr(props, name)(), [])
    save(name, shade(parts, floor=name not in ('board', 'shelf', 'nook', 'room')), prints)
