import sys, numpy as np
from PIL import Image, ImageDraw
W=H=152; CX=75
K=(5,12,9)
C=dict(g1='#4C9A66',g2='#2B7449',g3='#1B5637',g4='#103A26',g5='#0A2719',
 s0='#F3F6F1',s1='#CBD3CD',s2='#98A5A0',s3='#69777440'[:7],s4='#434F4C',s5='#222B29',
 a1='#FBE08A',a2='#DDAF45',a3='#A67522',a4='#6A4712', t1='#8FCDBC',t2='#7CBCAB',t3='#68AA9A',t4='#35604A',
 l1='#CDE37A',l2='#AFD45F',l3='#7FA53C', b1='#8A5A30',b2='#5E3A1C',b3='#3B2310', w='#FBFBF8', pk='#F98A93', rd='#C22B45', ch='#E9CBA6', glow='#B8FF6A', gl2='#4EE07A')
def rgb(c): 
    if isinstance(c,tuple): return c
    c=C.get(c,c); return tuple(int(c[i:i+2],16) for i in (1,3,5))
def spline(p,n=10,closed=True):
    p=[np.array(q,float) for q in p]; o=[]; L=len(p)
    for i in range(L if closed else L-1):
        g=(lambda k:p[k%L]) if closed else (lambda k:p[min(max(k,0),L-1)])
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False):
            o.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    if not closed:o.append(tuple(p[-1]))
    return o
Q=6
def poly(p,smooth=True):
    if smooth:p=spline(p)
    im=Image.new('L',(W*Q,H*Q)); ImageDraw.Draw(im).polygon([((x+.5)*Q,(y+.5)*Q) for x,y in p],fill=255)
    a=np.array(im).reshape(H,Q,W,Q).mean((1,3)); return a>127
def ell(cx,cy,rx,ry):
    y,x=np.mgrid[:H,:W]; return ((x-cx)/rx)**2+((y-cy)/ry)**2<=1
def rect(x0,y0,x1,y1):
    m=np.zeros((H,W),bool); m[int(round(y0)):int(round(y1))+1,int(round(x0)):int(round(x1))+1]=1; return m
def line(p,w=1,smooth=True):
    if smooth and len(p)>2:p=spline(p,12,False)
    m=np.zeros((H,W),bool)
    for (x0,y0),(x1,y1) in zip(p,p[1:]):
        n=int(max(abs(x1-x0),abs(y1-y0))*2)+1
        for t in np.linspace(0,1,n):
            x,y=x0+(x1-x0)*t,y0+(y1-y0)*t
            xi,yi=int(round(x)),int(round(y))
            m[max(yi,0):yi+w,max(xi,0):xi+w]=1
    return m
def dil(m,diag=False):
    o=m.copy(); o[1:]|=m[:-1]; o[:-1]|=m[1:]; o[:,1:]|=m[:,:-1]; o[:,:-1]|=m[:,1:]
    if diag:
        o[1:,1:]|=m[:-1,:-1]; o[:-1,:-1]|=m[1:,1:]; o[1:,:-1]|=m[:-1,1:]; o[:-1,1:]|=m[1:,:-1]
    return o
def ero(m): return ~dil(~m)
class L:
    def __init__(s): s.a=np.zeros((H,W,4),np.uint8)
    def f(s,m,c): s.a[m]=(*rgb(c),255); return s
    def part(s,m,c,out=True):
        if out: s.f(dil(m)&~m,K)
        s.f(m,c); return m
    def im(s): return Image.fromarray(s.a)
    def paste(s,src,mask,dx=0,dy=0):
        ys,xs=np.nonzero(mask)
        for y,x in zip(ys,xs):
            if src[y,x,3] and 0<=y+dy<H and 0<=x+dx<W: s.a[y+dy,x+dx]=src[y,x]
def pad(path):
    a=np.array(Image.open(path)); o=np.zeros((H,W,4),np.uint8); o[:120,:120]=a; return o
import os
WEL=pad('welcome-120.png'); GRE=pad('greet-120.png')
mir=lambda p:[(2*CX-x,y) for x,y in p]

def cape():
    l=L()
    out=[(50,94),(40,102),(31,114),(24,126),(20,137)]
    hem=[(24,141),(27,136),(31,142),(36,137),(41,143),(47,138),(53,142),(60,138),(68,142),(75,138),(83,142),(90,138),(97,142),(103,137),(109,143),(114,137),(119,142),(123,136),(127,141)]
    r=[(130,137),(126,126),(119,114),(110,102),(100,94)]
    p=spline(out,8,False)+hem+spline(r,8,False)
    m=l.part(poly(p,False),'g3')
    for pts,c in [([(46,98),(36,114),(29,130),(28,140),(35,140),(39,124),(48,106)],'g2'),([(104,98),(114,114),(121,130),(122,140),(115,140),(111,124),(102,106)],'g2')]:
        l.f(poly(pts)&m,c)
    for pts in ([(44,104),(34,122),(32,141)],[(47,108),(42,124),(42,141)],[(106,104),(116,122),(118,141)],[(103,108),(108,124),(108,141)]):
        l.f(line(pts)&m,'g5')
    l.f(poly([(54,110),(96,110),(100,143),(50,143)],False)&m,'g5')
    edge=m&~ero(m); 
    y,x=np.mgrid[:H,:W]; l.f(edge&(y>132)&(y<142)&((x<50)|(x>100)),'a3')
    return l
def tail():
    l=L()
    for p in ([(111,122),(110,113),(114,108),(120,110),(121,119)],[(121,115),(121,105),(126,100),(132,102),(133,110)]):
        m=l.part(poly(p),'l2'); l.f(poly([(a+1,b-1) for a,b in p])&ero(m),'l1')
    p=[(92,120),(104,124),(114,122),(122,115),(130,107),(136,107),(137,114),(132,124),(122,132),(108,136),(92,135)]
    m=l.part(poly(p),'t2'); l.f(poly([(92,130),(108,131),(120,127),(131,117),(138,110),(138,126),(120,138),(90,140)])&m,'t3')
    for x,y,rx,ry in ((108,128,2.4,2),(118,124,2.6,2.2),(127,116,2,2)): l.f(ell(x,y,rx,ry),'t4')
    return l
def body():
    l=L()
    # feet from the original sprite
    l.paste(GRE,rect(32,108,53,117),19,20); l.paste(GRE,rect(59,108,80,117),19,20)
    # greaves
    for cx in (62,89):
        m=l.part(poly([(cx-9,121),(cx+9,121),(cx+10,129),(cx-10,129)],False),'s2')
        l.f(rect(cx-7,122,cx-4,128)&m,'s1'); l.f(rect(cx+6,121,cx+10,129)&m,'s3'); l.f(rect(cx-10,129,cx+10,129)&m,'s4')
    p=[(56,92),(50,104),(50,116),(48,126),(58,129),(75,130),(92,129),(102,126),(100,116),(100,104),(94,92)]
    m=l.part(poly(p),'g2')
    l.f(poly([(90,92),(96,104),(94,116),(97,130),(106,130),(104,92)])&m,'g3')
    l.f(poly([(52,100),(56,100),(55,112),(53,112)])&m,'g1')
    for pts in ([(62,124),(61,129)],[(75,124),(75,130)],[(88,124),(89,129)]): l.f(line(pts)&m,'g4')
    l.f((ero(m)==0)&m&(np.mgrid[:H,:W][0]>124),'a2')
    # belt
    b=rect(48,117,102,122)&m; l.f(dil(b)&m,K); l.f(b,'b1'); l.f(b&rect(0,121,151,122),'b2')
    for x in (55,61,89,95): l.f(rect(x,119,x,119),'a1')
    return l
def arms():
    l=L()
    # raised arm, viewer's left
    m=l.part(poly([(56,97),(46,104),(33,101),(22,91),(28,85),(38,91),(48,92),(56,90)]),'g2'); l.f(poly([(56,99),(46,106),(32,103),(23,93),(26,91),(36,98),(46,100),(55,95)])&m,'g3')
    g=l.part(poly([(12,84),(24,78),(31,89),(20,96)],False),'s2'); l.f(poly([(12,84),(24,78),(26,81),(14,87)],False)&g,'s1'); l.f(poly([(19,95),(31,89),(29,86),(17,92)],False)&g,'s3')
    l.f(rect(21,86,22,87),'s0')
    hand=rect(13,63,28,78)&(WEL[...,3]>0)&~(poly([(23,79),(27,71),(27,60),(34,60),(34,80)],False))
    l.paste(WEL,hand,-8,7)
    # fist on hip
    m=l.part(poly([(95,95),(104,97),(113,104),(117,111),(111,116),(104,110),(96,106)]),'g2'); l.f(poly([(96,107),(104,111),(111,117),(118,111),(113,108),(104,104)])&m,'g3')
    g=l.part(poly([(117,110),(110,107),(99,113),(103,121)],False),'s2'); l.f(poly([(110,107),(99,113),(100,115),(112,109)],False)&g,'s1'); l.f(poly([(117,110),(103,121),(102,119),(114,109)],False)&g,'s3')
    f=l.part(poly([(95,111),(102,111),(105,117),(101,122),(94,121),(92,116)]),'t2'); l.f(poly([(95,119),(105,117),(101,124),(93,123)])&f,'t3')
    for y in (115,118): l.f(rect(93,y,96,y),K)
    return l
def cowl():
    l=L()
    p=[(46,90),(42,96),(48,104),(60,108),(75,110),(90,108),(102,104),(108,96),(104,90)]
    m=l.part(poly(p),'g3'); l.f(poly([(47,90),(46,97),(56,102),(75,105),(94,102),(104,97),(103,90)])&m,'g2')
    for pts in ([(56,94),(62,103)],[(66,96),(70,106)],[(94,94),(88,103)],[(84,96),(80,106)]): l.f(line(pts)&m,'g4')
    # lanyard + medallion
    for a,b in (((62,99),(72,108)),((88,99),(78,108))): 
        q=line([a,b],2); l.f(dil(q),K); l.f(q,'#58B25A')
    return l
def clasps():
    l=L()
    for cx in (52,98):
        cy=101; m=l.part(ell(cx,cy,5.3,5.3),'a2'); l.f(ell(cx,cy,5.3,5.3)&~ell(cx+1,cy+1,4.9,4.9),'a1'); l.f(ell(cx,cy,5.3,5.3)&~ell(cx-1,cy-1,4.9,4.9),'a3'); l.f(ell(cx,cy,2.3,2.3),'g3'); l.f(rect(cx-1,cy-1,cx-1,cy-1),'g1')
    # ID in an ornate gold frame
    f=poly([(75,102),(79,105),(83,105),(83,109),(85,112),(83,116),(83,120),(78,120),(75,123),(72,120),(67,120),(67,116),(65,112),(67,109),(67,105),(71,105)],False)
    return l
def medal():
    l=L(); cx,cy=75,110
    f=poly([(cx,cy-9),(cx+4,cy-6),(cx+7,cy-6),(cx+7,cy-2),(cx+9,cy),(cx+7,cy+3),(cx+7,cy+7),(cx+3,cy+7),(cx,cy+9),(cx-3,cy+7),(cx-7,cy+7),(cx-7,cy+3),(cx-9,cy),(cx-7,cy-2),(cx-7,cy-6),(cx-4,cy-6)],False)
    m=l.part(f,'a2'); y,x=np.mgrid[:H,:W]; l.f(m&(y<cy-4),'a1'); l.f(m&(y>cy+5),'a3')
    l.f(rect(cx-5,cy-4,cx+5,cy+5),K); l.f(rect(cx-4,cy-3,cx+4,cy+4),'w')
    l.f(rect(cx-3,cy,cx+3,cy+3),'t2'); l.f(rect(cx-3,cy-2,cx+3,cy-1),'ch'); l.f(rect(cx-2,cy+1,cx-2,cy+1),K); l.f(rect(cx+2,cy+1,cx+2,cy+1),K); l.f(rect(cx-1,cy+3,cx+1,cy+3),'pk')
    return l
def spikes():
    l=L()
    for p in ([(38,55),(30,52),(26,57),(29,64),(38,66)],[(38,68),(31,67),(28,72),(32,78),(39,78)]):
        for q in (p,mir(p)):
            m=l.part(poly(q),'l2'); s=1 if q is p else -1
            l.f(poly([(x+s*0,y-2) for x,y in q])&m,'l1'); l.f(poly([(x,y+7) for x,y in q])&m,'l3')
    return l
HEAD=[(26,60),(26,56),(28,51),(29,46),(31,42),(35,38),(42,34),(49,31),(58,30),(67,31),(76,34),(84,38),(88,43),(90,49),(92,55),(91,62),(88,68),(81,72),(73,75),(63,77),(52,77),(44,75),(36,72),(30,68)]
def head(expr='smug'):
    l=L(); m0=poly(HEAD); t=(WEL[...,3]>0)&m0; l.paste(WEL,t,17,14)
    tm=np.zeros_like(t); tm[14:,17:]=t[:-14,:-17]
    in_=ero(ero(tm))
    y,x=np.mgrid[:H,:W]; px=l.a[...,:3].astype(int); cream=(px[...,0]>170)&(px[...,2]<225)&(y<54)&tm; dark=(px.sum(2)<150)&(y<50)&tm
    l.f(dil(dil(cream))&tm&(y<54)&((x<56)|(x>92)),'t3'); l.f(dark&(y<49),'t3')
    if expr in('smug','roar'):
        # clean brows, lower lids at a wicked slant, new grin
        for r in ((60,49,70,54),(84,49,95,54)): l.f(rect(*r)&in_,'t2')
        lid=poly([(51,55),(71,55),(71,66),(51,58.5)],False)|poly([(101,55),(82,55),(82,66),(101,58.5)],False)
        l.f(lid&in_&~rect(0,0,151,55),'t2'); 
        l.f(line([(52,58),(70,65)],2,False)|line([(100,58),(83,65)],2,False),K)
        l.f(line([(53,52),(62,53),(70,57)],2)|line([(99,49),(90,51),(82,56)],2),K)
        mo=rect(58,73,92,87)&in_; l.f(mo,'t2')
    if expr=='smug':
        g=poly([(60,77),(66,80),(75,81),(84,79),(92,73),(90,81),(83,87),(73,88),(65,85)],True); l.f(dil(g),K); l.f(g,'rd'); l.f(poly([(66,86),(74,83),(84,83),(86,86),(78,90),(68,90)])&g,'pk')
        l.f(poly([(82,79),(88,76),(86,83)],False)&g,'w'); l.f(line([(57,75),(60,77)],2,False)|line([(92,71),(94,73)],2,False),K)
    if expr=='roar':
        g=poly([(59,75),(67,77),(75,77),(84,77),(92,74),(91,83),(84,89),(75,90),(66,89),(60,83)]); l.f(dil(g),K); l.f(g,'rd'); l.f(poly([(65,87),(75,83),(85,87),(80,92),(70,92)])&g,'pk'); l.f(poly([(82,77),(88,76),(85,83)],False)&g,'w'); l.f(poly([(62,76),(67,77),(65,81)],False)&g,'w')
    return l
def hood_back():
    l=L()
    p=[(75,9),(58,13),(45,24),(37,42),(34,62),(37,80),(45,94),(60,99),(90,99),(105,94),(113,80),(116,62),(113,42),(105,24),(92,13)]
    m=l.part(poly(p),'g5'); return l
def hood():
    l=L()
    outer=poly([(73,7),(58,11),(45,22),(37,40),(34,62),(36,80),(44,95),(56,101),(94,101),(106,95),(114,80),(116,62),(113,40),(105,22),(92,11),(82,8)])
    inner=poly([(75,45),(62,46),(52,51),(46,60),(44,72),(47,82),(54,89),(64,93),(75,94),(86,93),(96,89),(103,82),(106,72),(104,60),(98,51),(88,46)])
    m=outer&~inner; l.part(m,'g3')
    l.f(poly([(73,7),(56,13),(45,25),(39,42),(37,60),(42,58),(47,46),(56,38),(75,35),(94,38),(98,30),(88,14)])&m,'g2')
    l.f(poly([(66,11),(55,17),(47,28),(44,38),(49,34),(58,24),(70,17)])&m,'g1')
    l.f(poly([(103,28),(110,44),(113,64),(110,82),(102,96),(108,98),(118,80),(118,50)])&m,'g4')
    for pts in ([(74,8),(77,14),(76,22)],[(41,66),(40,78),(46,90)],[(109,58),(110,72),(105,86)],[(40,52),(41,60)],[(101,30),(106,40)]): l.f(line(pts)&m,'g5')
    for cx_,cy_,h in ((75,9,9),(63,13,7),(87,13,7)):
        q=[(cx_-5,cy_+3),(cx_-4,cy_-h*.5),(cx_,cy_-h*.9),(cx_+4,cy_-h*.5),(cx_+5,cy_+3)]
        k=l.part(poly(q),'l2'); l.f(poly([(x-1,y-1) for x,y in q])&k,'l1'); l.f(rect(cx_-5,cy_+1,cx_+5,cy_+3)&k,'l3'); l.f(line([(cx_-6,cy_+4),(cx_,cy_+3),(cx_+6,cy_+4)]),'g5')
    # gold stitched trim
    ring=dil(dil(inner))&~inner&m; l.f(dil(ring,True)&m&~ring,K); l.f(ring,'a2')
    y,x=np.mgrid[:H,:W]; l.f(ring&((x+y)%5==0),'a4'); l.f(ring&(y<56)&(x<75)&((x+y)%5!=0),'a1')
    l.f(dil(inner)&~inner&m&(ring==0),K)
    # shadow cast by the hood on the face
    sh=L(); s=inner&~poly([(75,51),(62,52),(54,57),(49,65),(48,74),(51,84),(60,95),(90,95),(99,84),(102,74),(101,65),(96,57),(88,52)]); l.shadow=s; l.inner=inner
    return l
def mask(cy=70,sy=1.0,up=False,glow=False,teeth=True):
    """dinosaur visor. cy = centre row, sy = vertical squash while it swings"""
    l=L(); Y=lambda v:cy+(v-70)*sy; P=lambda pts:[(x,Y(y)) for x,y in pts]
    plate=[(75,45),(62,46),(52,50),(46,58),(45,69),(48,80),(55,88),(65,92),(75,94),(85,92),(95,88),(102,80),(105,69),(104,58),(98,50),(88,46)]
    m=l.part(poly(P(plate)),'s2')
    l.f(poly(P([(75,45),(60,46),(50,52),(46,62),(47,70),(54,62),(62,56),(75,54),(84,52),(86,46)]))&m,'s1')
    l.f(poly(P([(105,56),(107,70),(102,84),(90,94),(75,96),(75,90),(88,87),(97,79),(100,68)]))&m,'s3')
    # snout plate
    sn=poly(P([(75,65),(66,69),(59,75),(57,83),(62,91),(75,95),(88,91),(93,83),(91,75),(84,69)])); l.f(dil(sn)&m&~sn,'s5'); l.f(sn&m,'s1'); l.f(poly(P([(84,68),(92,76),(92,88),(78,95),(76,90),(85,85),(86,76)]))&sn&m,'s2'); l.f(poly(P([(68,69),(74,67),(70,74),(64,77)]))&sn&m,'s0')
    l.f((line([(68,Y(74)),(70,Y(76))],2,False)|line([(81,Y(74)),(79,Y(76))],2,False))&m,'s5')
    for x_ in (52,98):
        b=ell(x_,Y(79),3.6,3.0*sy)&m&~dil(sn); l.f(dil(b)&m&~dil(sn),'s5'); l.f(b,'#D98A5E'); l.f(ell(x_-1,Y(78),1.5,1.2*sy)&b,'#F6BE95')
    # brow ridge: heavy, angry
    br=poly(P([(48,55),(56,52),(66,57),(75,63),(84,57),(94,52),(102,55),(101,60),(92,59),(84,64),(75,69),(66,64),(58,59),(49,60)]),False); l.f(dil(br)&m&~br,'s5'); l.f(br&m,'s1'); l.f(poly(P([(49,60),(58,59),(66,64),(75,69),(84,64),(92,59),(101,60),(101,58),(92,57),(84,62),(75,67),(66,62),(58,57),(49,58)]),False)&br&m,'s3'); l.f(line(P([(50,55),(56,53),(66,58)]),1,False)&br,'s0')
    # eye slots
    for q in ([(51,63),(59,62),(67,67),(66,73),(53,72)],):
        for r in (q,mir(q)):
            e=poly(P(r),False)&m; l.f(dil(e)&m,K); l.f(e,'#07130D')
            if glow:
                cx=np.nonzero(e)[1].mean(); c=ell(cx+(0 if r is q else 0),Y(68),4.2,3.4*sy)&e; l.f(e,'#0F3B22'); l.f(c,'gl2'); l.f(ell(cx,Y(68),2.4,2*sy)&e,'glow'); l.f(ell(cx-1,Y(67),.9,.9)&e,'w')
    # mouth grille
    gr=poly(P([(62,81),(75,84),(88,81),(85,89),(75,91.5),(65,89)]),False)&m; l.f(dil(gr)&m,K); l.f(gr,'s4')
    y,x=np.mgrid[:H,:W]; l.f(gr&((x-CX)%4==0),K); l.f(gr&((x-CX)%4==1),'s2')
    if teeth:
        fy=int(round(Y(88))); f=rect(82,fy,86,fy+1)|rect(83,fy+2,85,fy+3)|rect(84,fy+4,84,fy+5); l.f(dil(f),K); l.f(f,'w')
    # rivets, centre seam, scratches
    l.f(line(P([(75,46),(75,58)]),1,False)&m,'s4')
    for x_,y_ in ((55,52),(95,52),(59,88),(91,88)):
        r=ell(x_,Y(y_),1.5,1.5)&m; l.f(r,'s4'); l.f(rect(x_-1,Y(y_)-1,x_,Y(y_)-1)&m,'s0')
    for a in (((62,50),(66,48)),((97,68),(101,65)),((86,51),(89,49))): l.f(line(P(a),1,False)&m,'s4')
    # gold crest on the brow
    cr=poly(P([(75,44),(70,50),(75,60),(80,50)]),False); l.part(cr,'a2'); l.f(poly(P([(75,44),(70,50),(75,60)]),False)&cr,'a1')
    if up: l.f(m&(y>Y(90)),'s4')
    return l
def hinges():
    l=L()
    for cx in (42,108):
        m=l.part(ell(cx,55,4,4),'s2'); l.f(ell(cx,55,4,4)&~ell(cx+1,56,3.8,3.8),'s0'); l.f(ell(cx,55,1.6,1.6),'a2')
    return l
def stack(ls):
    im=Image.new('RGBA',(W,H))
    for x in ls: im.alpha_composite(x.im() if isinstance(x,L) else x)
    return im
def build(state='up',expr='smug',glow=True):
    hd=head(expr); ho=hood()
    s=ho.shadow&(hd.a[...,3]>0); a=hd.a.astype(float); a[s,:3]*=.74; hd.a=a.astype(np.uint8)
    base=[cape(),tail(),spikes(),body(),cowl(),hood_back(),hd,ho,arms(),clasps(),medal()]
    if state=='down': base+= [mask(70,1.0,glow=glow),hinges()]
    elif state=='up': base+= [mask(26,.62,up=True,teeth=False),hinges()]
    return stack(base)
def ball():
    """curled up, mid-launch. drawn face-on; the app spins it"""
    l=L(); R=36; cy=76
    m=l.part(ell(75,cy,R,R),'g3'); l.f(ell(72,cy-4,R-3,R-3)&m,'g2'); l.f(ell(62,cy-20,13,8)&m,'g1'); l.f(m&~ell(71,cy-5,R+1,R+1),'g4')
    for a in np.deg2rad([-150,-118,-86,-54,-22]):
        x,y=75+np.cos(a)*(R+2),cy+np.sin(a)*(R+2); k=l.part(ell(x,y,5,5)&~ell(75,cy,R,R),'l2'); l.f(ell(x-1,y-2,3.4,3.4)&k,'l1')
    t=poly([(48,104),(64,111),(84,111),(103,100),(110,86),(104,84),(95,95),(80,102),(64,102),(52,96)]); l.part(t,'t2'); l.f(poly([(48,106),(64,113),(84,113),(105,102),(112,88),(109,86),(99,99),(82,107),(64,107),(50,101)])&t,'t3')
    for x,y in ((62,107),(77,107),(92,102),(103,92)): l.f(ell(x,y,1.8,1.6)&t,'t4')
    k=mask(70,.92,glow=True); return stack([l,k])
def cracked():
    a=np.array(build('down')); ho=hood()
    # the right half of the mask is gone: his own worried eye shows
    y,x=np.mgrid[:H,:W]; edge=np.array([77,79,76,74,77,80,82,79,76,78,81,78,75,77])[((np.arange(H)-44)//4).clip(0,13)]
    hole=(x>edge[:,None])&(y>44)&(y<96)&ho.inner
    f=head('plain').a
    a[hole]=0; o=stack([hood_back()]).copy(); o=np.array(o); 
    a[hole]=np.where(f[hole][:,3:]>0,f[hole],o[hole])
    rim=dil(hole)&~hole&(x<=edge[:,None]+1)&(y>44)&(y<94); a[rim]=(*K,255); rim2=dil(rim)&~rim&~hole&(x<edge[:,None])&(y>46)&(y<92); a[rim2]=(*rgb('s0'),255)
    im=Image.fromarray(a); l=L()
    for pts in ([(76,56),(68,60),(65,56)],[(77,72),(70,74),(66,79),(61,78)]): l.f(line(pts,1,False),K)
    for p in ([(112,30),(118,26),(121,33),(115,36)],[(122,46),(127,44),(127,50)],[(104,18),(108,14),(110,20)]):
        k=l.part(poly(p,False),'s1'); l.f(poly([(a_+2,b_+2) for a_,b_ in p],False)&k,'s3')
    im.alpha_composite(l.im()); return im
def view(im,path,s=7,bg=(222,226,220)):
    b=Image.new('RGBA',im.size,bg+(255,)); b.alpha_composite(im); b.resize((im.width*s,im.height*s),0).convert('RGB').save(path)
if __name__=='__main__':
    ims=[build('up'),build('down'),ball(),cracked(),build('up','roar')]
    for n,i in zip(('royal','battle','ball','cracked','roar'),ims): i.save(f'art/doom-{n}.png')
    build(None).save('art/base-smug.png'); build(None,'roar').save('art/base-roar.png')
    fr=[(26,.62),(29,.70),(42,.84),(58,.97),(73,1.05),(70,1.0)]
    st=Image.new('RGBA',(W*len(fr),H))
    for k,(c,sy) in enumerate(fr): st.alpha_composite(stack([mask(c,sy,up=k<2,glow=k>=4,teeth=k>=4),hinges()]),(W*k,0))
    st.save('art/mask-strip.png')
    b_=ball(); b_.crop(b_.getbbox()).save('art/ball-tight.png')
    # cape banner, 130 px wide = 390 pt at 3x
    cw,ch=130,96; q=np.zeros((ch,cw,4),np.uint8); hem=[]
    G=[rgb(c) for c in ('#1F6040','#184C33','#123B28','#0D2C1E','#081D14')]
    for x in range(cw):
        # shallow scallops between fold tips, so the trim stays one unbroken line
        ph=((x+4)%26)/26; hem.append(int(round(76+7*np.sin(np.pi*ph)+3*np.sin(x/21))))
    for x in range(cw):
        for y in range(hem[x]):
            u=y/80; pin=65+(x-65)*(1+.16*(1-u))            # folds gather toward the collar
            v=np.sin(2*np.pi*(pin+4)/26-1.35)*(.45+.6*u)+.35*np.sin(pin/5.1+u*2.2)*(1-u*.5)-.18*u
            lv=0 if v>.92 else 1 if v>.38 else 2 if v>-.3 else 3 if v>-.8 else 4
            edge=[.92,.38,-.3,-.8]                             # checker dither on tone borders
            if (x+y)%2 and any(0<e-v<.07 for e in edge): lv=max(0,lv-1)
            q[y,x]=(*G[lv],255)
    solid=q[...,3]>0; layer=solid.copy()
    for k,c in enumerate([K,'a3','a2','a1',K]):
        inner=layer.copy(); inner[:-1]&=layer[1:]; inner[:,1:]&=layer[:,:-1]|(np.arange(cw)[1:]<1); inner[:,:-1]&=layer[:,1:]|(np.arange(cw)[:-1]>cw-2)
        ring_=layer&~inner; ring_[:60]=0; q[ring_]=(*rgb(c),255); layer=inner|(layer&(np.arange(ch)[:,None]<60))
    Image.fromarray(q).save('art/cape.png')
    w=Image.new('RGBA',(W*3,H*2))
    for k,i in enumerate(ims): w.alpha_composite(i,(W*(k%3),H*(k//3)))
    view(w,'art/v.png',4)
