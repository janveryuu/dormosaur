import os, sys
from PIL import Image, ImageDraw
MASTER, ROOT, ORIGINAL = sys.argv[1], sys.argv[2], sys.argv[3]
P = lambda *a: os.path.join(ROOT, *a)
M = Image.open(MASTER).convert('RGBA')                 # rounded tile, transparent corners
# Opaque square for platforms that forbid transparency: the original art, cropped inside the rounded corners.
FULL = Image.open(ORIGINAL).convert('RGBA').crop((110, 110, 1890, 1890))
corners = [FULL.getpixel(p) for p in [(0, 0), (FULL.width - 1, 0), (0, FULL.height - 1), (FULL.width - 1, FULL.height - 1)]]
assert all(min(c[:3]) < 200 for c in corners), f'white corner left in full-bleed crop: {corners}'

def save(im, path, size, rgb=False):
    im = im.resize((size, size), Image.LANCZOS)
    if rgb: im = im.convert('RGB')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', lossless=True, method=6) if path.endswith('.webp') else im.save(path, optimize=True)
    print('wrote', os.path.relpath(path, ROOT), im.size, im.mode)

def circle(im):
    mask = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, mask.width - 1, mask.height - 1], fill=255)
    out = im.copy(); out.putalpha(mask.resize(im.size, Image.LANCZOS)); return out

# Android adaptive icon: the launcher shows the middle 72 of 108 dp, so the whole square sits in that window.
FG = Image.new('RGBA', (1080, 1080), (0, 0, 0, 0))
FG.paste(FULL.resize((720, 720), Image.LANCZOS), (180, 180))
edge = FULL.resize((1, 1), Image.BOX).getpixel((0, 0))
BG = '#%02X%02X%02X' % edge[:3]

# Website
for f, s in {'android-chrome-192x192.png': 192, 'android-chrome-512x512.png': 512, 'icon-192.png': 192, 'icon-512.png': 512}.items():
    save(FULL, P('public', f), s)
for f, s in {'app-store-1024x1024.png': 1024, 'apple-icon.png': 180, 'apple-touch-icon.png': 180}.items():
    save(FULL, P('public', f), s, rgb=True)
for f in ('dormosaur-logo.png', 'logo.png', 'placeholder-logo.png'):
    save(M, P('public', f), 1024)
save(M, P('public', 'badge-96.png'), 96)
save(M, P('public', 'favicon-16x16.png'), 16); save(M, P('public', 'favicon-32x32.png'), 32)
for ico in (P('public', 'favicon.ico'), P('app', 'favicon.ico')):
    M.resize((256, 256), Image.LANCZOS).save(ico, sizes=[(16, 16), (32, 32), (48, 48)]); print('wrote', os.path.relpath(ico, ROOT))

# Mobile app sources (app.json)
save(FULL, P('mobile', 'assets', 'images', 'icon.png'), 1024, rgb=True)
save(FG, P('mobile', 'assets', 'images', 'android-icon-foreground.png'), 1024)
save(M, P('mobile', 'assets', 'images', 'dormosaur-logo.png'), 512)
save(M, P('mobile', 'assets', 'images', 'favicon.png'), 48)

# Generated Android launcher resources, matching what expo prebuild writes
res = P('mobile', 'android', 'app', 'src', 'main', 'res')
if os.path.isdir(res):
    for d, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
        save(M, os.path.join(res, f'mipmap-{d}', 'ic_launcher.webp'), int(48 * k))
        save(circle(FULL), os.path.join(res, f'mipmap-{d}', 'ic_launcher_round.webp'), int(48 * k))
        save(FG, os.path.join(res, f'mipmap-{d}', 'ic_launcher_foreground.webp'), int(108 * k))
print('ADAPTIVE_BG', BG)
