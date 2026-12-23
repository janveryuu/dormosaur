"""Exports the mascot layers and curtain for the app: python export.py <mobile/assets/event>
The campus, ground, throne, bell, slingshot and crack PNGs in that folder are their own source."""
import sys, os, numpy as np
from PIL import Image
import doom as D
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rgb = D.rgb
def save(im, name, s):
    im = im.convert('RGBA').resize((im.width*s, im.height*s), 0)
    im.quantize(128, method=Image.FASTOCTREE, dither=0).save(f'{OUT}/{name}.png', optimize=True)
for n, i in dict(royal=D.build('up'), battle=D.build('down'), roar=D.build('up','roar'), cracked=D.cracked(), base=D.build(None), laugh=D.build(None,'roar')).items(): save(i, 'doom-'+n, 5)
b = D.ball(); b = b.crop(b.getbbox()); q = Image.new('RGBA', (max(b.size),)*2); q.alpha_composite(b, ((q.width-b.width)//2, (q.height-b.height)//2)); save(q, 'ball', 3)
for k, (c, sy) in enumerate([(26,.62),(29,.70),(42,.84),(58,.97),(73,1.05),(70,1.0)]): save(D.stack([D.mask(c, sy, up=k<2, glow=k>=4, teeth=k>=4), D.hinges()]), f'mask-{k}', 5)
m = D.mask(70, 1, glow=False).im(); save(m.crop(m.getbbox()), 'mask-icon', 3)
save(Image.open('sprites/cape.png'), 'cape', 6)
# curtain: the cape's cloth at full height, 130 x 300, for the takeover
G = [rgb(c) for c in ('#1F6040','#184C33','#123B28','#0D2C1E','#081D14')]; cw, ch = 130, 300
yy, xx = np.mgrid[:ch, :cw]; ax = np.arange(cw); hem = (284+7*np.sin(np.pi*(((ax+4)%26)/26))+3*np.sin(ax/21)).round().astype(int)
u = yy/300; pin = 65+(xx-65)*(1+.12*(1-u)); v = np.sin(2*np.pi*(pin+4)/26-1.35)*(.6+.4*u)+.3*np.sin(pin/5.1+u*4)*(1-u*.4)-.12*u
lv = np.digitize(-v, [-.92,-.38,.3,.8])
for e in (.92,.38,-.3,-.8): lv = np.where(((xx+yy)%2==1)&(e-v>0)&(e-v<.07), np.maximum(lv-1,0), lv)
q = np.zeros((ch,cw,4), np.uint8); q[...,:3] = np.array(G)[lv]; q[...,3] = np.where(yy<hem[None,:],255,0); lay = q[...,3]>0
for c in ('#050C09','#A67522','#DDAF45','#FBE08A','#050C09'):
    p = np.pad(lay, ((0,1),(1,1)), mode='edge'); p[-1] = False
    inn = lay & p[1:,1:-1] & p[:-1,:-2] & p[:-1,2:]; inn[:260] = lay[:260]
    q[lay&~inn] = (*rgb(c),255); lay = inn
save(Image.fromarray(q), 'curtain', 5)
