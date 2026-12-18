import sys, os
from PIL import Image, ImageDraw
SRC, ROOT = sys.argv[1], sys.argv[2]
P = lambda *a: os.path.join(ROOT, *a)
def load(n):
    im = Image.open(os.path.join(SRC, n)).convert('RGBA')
    return im.crop(im.getchannel('A').getbbox())
POSE = {k: load(v) for k, v in {
    'wave': '01-dormo-wave.png', 'seated': '02-dormo-seated.png', 'jump': '03-dormo-victory-jump.png',
    'thinking': '04-dormo-thinking.png', 'pillow': '05-dormo-pillow-hug.png', 'welcome': '06-dormo-welcome.png',
    'thumbs': '07-dormo-thumbs-up.png', 'schedule': '08-dormo-class-schedule.png', 'chef': '09-dormo-chef.png',
    'ai': '10-dormo-ai-helper.png', 'sleeping': '11-dormo-sleeping.png'}.items()}

def square(pose, size=None):
    """Pad trimmed art to a transparent square, centred, feet on the bottom edge."""
    m = POSE[pose]; s = max(m.size)
    c = Image.new('RGBA', (s, s), (0, 0, 0, 0)); c.paste(m, ((s - m.width) // 2, s - m.height), m)
    if size and size != s: c = c.resize((size, size), Image.LANCZOS)
    return c

def gradient(size, top=(52, 140, 104), bot=(24, 84, 58)):
    g = Image.new('RGBA', (1, 256))
    for y in range(256):
        t = y / 255; g.putpixel((0, y), tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,))
    return g.resize((size, size), Image.BICUBIC)

def comp(scale_w=1.18, top=95, cx=0.525, size=1024, bg=True):
    """Icon: Dormo's head and shoulders on brand green."""
    m = POSE['seated']; w = int(size * scale_w); h = int(m.height * w / m.width)
    m = m.resize((w, h), Image.LANCZOS)
    c = gradient(size) if bg else Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c.paste(m, (int(size * cx - w / 2), int(top * size / 1024)), m)
    return c

def rounded(im, r=0.225):
    mask = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, mask.width - 1, mask.height - 1], int(mask.width * r), fill=255)
    out = im.copy(); out.putalpha(mask.resize(im.size, Image.LANCZOS)); return out

def circle(im):
    mask = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, mask.width - 1, mask.height - 1], fill=255)
    out = im.copy(); out.putalpha(mask.resize(im.size, Image.LANCZOS)); return out

def save(im, path, size=None, rgb=False):
    if size and im.size != (size, size): im = im.resize((size, size), Image.LANCZOS)
    if rgb: im = im.convert('RGB')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if path.endswith('.webp'): im.save(path, 'WEBP', lossless=True, method=6)
    else: im.save(path, optimize=True)
    print('wrote', os.path.relpath(path, ROOT), im.size, im.mode)

ICON = comp()                                   # full-bleed, 1024
FAV = rounded(comp(scale_w=1.42, top=40, cx=0.53))  # tighter face for tiny sizes
FG = comp(scale_w=1.18 * 0.68, top=95 * 0.68 + 1024 * 0.16 + 30, cx=0.52)  # Android safe zone

# ---- website (public/) ----
web = {'ai-dormosaur.png': 'ai', 'chef-dormosaur.png': 'chef', 'dormo-jumping.png': 'jump',
       'dormosaur-hi.png': 'wave', 'dormosaur-mascot.png': 'seated', 'dormosaur-mascot-transparent.png': 'seated',
       'sleeping-dino.png': 'sleeping', 'student-dormosaur.png': 'schedule', 'supportive-dormosaur.png': 'thumbs',
       'mascots/dormooo.png': 'seated', 'mascots/pawi-hi.png': 'wave', 'mascots/dormosaur-comfy-time.png': 'pillow',
       'mascots/dormosaur-greeting.png': 'wave', 'mascots/dormosaur-thinking.png': 'thinking',
       'mascots/dormosaur-welcome.png': 'welcome', 'mascots/dormosaur-you-got-this.png': 'thumbs'}
for f, pose in web.items(): save(square(pose), P('public', f))
for f, s in {'android-chrome-192x192.png': 192, 'android-chrome-512x512.png': 512, 'app-store-1024x1024.png': 1024,
             'apple-icon.png': 180, 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512,
             'dormosaur-logo.png': 1024, 'logo.png': 1024, 'placeholder-logo.png': 1024}.items():
    save(ICON, P('public', f), s, rgb=f.startswith(('app-store', 'apple')))
save(rounded(ICON), P('public', 'badge-96.png'), 96)
save(FAV, P('public', 'favicon-16x16.png'), 16); save(FAV, P('public', 'favicon-32x32.png'), 32)
for ico in (P('public', 'favicon.ico'), P('app', 'favicon.ico')):
    FAV.resize((256, 256), Image.LANCZOS).save(ico, sizes=[(16, 16), (32, 32), (48, 48)]); print('wrote', ico)

# ---- mobile app (mobile/assets) ----
mob = {'images/chef-dormosaur.png': 'chef', 'images/sleeping-dino.png': 'sleeping',
       'images/student-dormosaur.png': 'schedule', 'images/supportive-dormosaur.png': 'thumbs',
       'mascots/dormo-jumping.png': 'jump', 'mascots/dormooo.png': 'seated', 'mascots/pawi-hi.png': 'wave',
       'mascots/dormosaur-comfy-time.png': 'pillow', 'mascots/dormosaur-greeting.png': 'wave',
       'mascots/dormosaur-thinking.png': 'thinking', 'mascots/dormosaur-welcome.png': 'welcome',
       'mascots/dormosaur-you-got-this.png': 'thumbs'}
for f, pose in mob.items(): save(square(pose, 768), P('mobile', 'assets', f))
save(square('welcome', 768), P('mobile', 'assets', 'images', 'splash-icon.png'))
save(square('welcome', 768), P('mobile', 'assets', 'splash', 'dormo.webp'))
save(ICON, P('mobile', 'assets', 'images', 'icon.png'), 1024, rgb=True)
save(FG, P('mobile', 'assets', 'images', 'android-icon-foreground.png'), 1024)
save(ICON, P('mobile', 'assets', 'images', 'dormosaur-logo.png'), 512)
save(FAV, P('mobile', 'assets', 'images', 'favicon.png'), 48)

# ---- local Android build resources (generated by prebuild, gitignored) ----
res = P('mobile', 'android', 'app', 'src', 'main', 'res')
if os.path.isdir(res):
    for d, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
        n = int(48 * k)
        save(rounded(ICON, 0.18), os.path.join(res, f'mipmap-{d}', 'ic_launcher.webp'), n)
        save(circle(ICON), os.path.join(res, f'mipmap-{d}', 'ic_launcher_round.webp'), n)
        save(FG, os.path.join(res, f'mipmap-{d}', 'ic_launcher_foreground.webp'), int(108 * k))
        cv = int(288 * k); logo = square('welcome', int(180 * k))
        canvas = Image.new('RGBA', (cv, cv), (0, 0, 0, 0)); canvas.paste(logo, ((cv - logo.width) // 2, (cv - logo.height) // 2), logo)
        for night in ('', 'night-'):
            save(canvas, os.path.join(res, f'drawable-{night}{d}', 'splashscreen_logo.png'))
