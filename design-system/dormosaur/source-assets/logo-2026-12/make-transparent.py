import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); W, H = im.size
# Mark white connected to each corner.
probe = im.copy()
for p in [(0, 0), (W-1, 0), (0, H-1), (W-1, H-1)]:
    ImageDraw.floodfill(probe, p, (255, 0, 255), thresh=60)
outside = Image.eval(ImageChops.difference(probe, Image.new('RGB', im.size, (255, 0, 255))).convert('L'), lambda v: 255 if v < 8 else 0)
inside = Image.eval(outside, lambda v: 255 - v)
# Anti-aliased edge: 1px erosion then a light blur.
alpha = inside.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))
# Remove white bleeding into semi-transparent edge pixels.
px, ap = im.load(), alpha.load()
res = Image.new('RGBA', im.size); rp = res.load()
for y in range(H):
    for x in range(W):
        a = ap[x, y]
        if a == 0: rp[x, y] = (0, 0, 0, 0); continue
        r, g, b = px[x, y]
        if a < 255:
            f = a / 255
            r, g, b = (max(0, min(255, round((c - (1 - f) * 255) / f))) for c in (r, g, b))
        rp[x, y] = (r, g, b, a)
res.save(out)
print(res.size, 'corner alpha', res.getpixel((0, 0))[3], res.getpixel((60, 60))[3], 'center', res.getpixel((1000, 1000)))
