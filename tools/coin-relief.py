"""Sculpts the two sides of the coin: python3 tools/coin-relief.py FONT.ttf [SIGNS]
It needs a cut-out photo, por_src2.png, which stays out of the repository, and racks.json, the places of the comics on the site.
With SIGNS it also strikes these signs under the portrait; the pictures in public/coin/signs.webp are cut from such renders."""
import numpy as np, cv2, math, sys
from PIL import Image, ImageDraw, ImageFont
N=1600; rng=np.random.default_rng(2); C=N/2
yy,xx=np.mgrid[0:N,0:N].astype(np.float32); X=(xx-C)/C; Y=(yy-C)/C; R=np.hypot(X,Y)
G=lambda a,s: cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
FONT=sys.argv[1]
src=np.asarray(Image.open('por_src2.png').convert('RGBA')).astype(np.float32); k=src.shape[0]/560
CX,CY,SC=274,272,.00272   # photo point in the middle of the coin; coin units per photo pixel
def to(p): return [(C+(x-CX)*SC*C, C+(y-CY)*SC*C) for x,y in p]
M=np.float32([[SC*C/k,0,C-CX*SC*C],[0,SC*C/k,C-CY*SC*C]])
im=cv2.warpAffine(src,M,(N,N),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def poly(p,blur=0,smooth=6):
    a=Image.new('L',(N,N)); ImageDraw.Draw(a).polygon(to(p),fill=255); a=np.asarray(a)/255.
    if smooth: a=(G(a,smooth)>.5)*1.
    return G(a,blur) if blur else a
def dome(m,reach):  # swells up from its outline
    d=cv2.distanceTransform((m>.5).astype('uint8'),cv2.DIST_L2,5)/reach; d=np.clip(d,0,1); return np.sqrt(1-(1-d)**2)
def spot(x,y,sx,sy,a=0):
    (px,py),=to([(x,y)]); u=(xx-px)*math.cos(a)+(yy-py)*math.sin(a); v=-(xx-px)*math.sin(a)+(yy-py)*math.cos(a); q=SC*C
    return np.exp(-(u/(sx*q))**2-(v/(sy*q))**2)
lab=cv2.cvtColor(im[...,:3].clip(0,255).astype('uint8'),cv2.COLOR_RGB2LAB)[...,0]
lum=cv2.bilateralFilter(lab,9,14,7); lum=cv2.createCLAHE(1.6,(5,5)).apply(lum).astype(np.float32)/255.
band=lambda a,b:(G(lum,a)-G(lum,b)); q=SC*C; h=np.zeros((N,N),np.float32)
def strands(angle,ln,seed):
    n=np.random.default_rng(seed).standard_normal((N,N)).astype(np.float32); K=np.zeros((ln,ln),np.float32); c=ln//2
    cv2.line(K,(int(c-math.cos(angle)*c),int(c-math.sin(angle)*c)),(int(c+math.cos(angle)*c),int(c+math.sin(angle)*c)),1,2); K/=K.sum(); a=cv2.filter2D(G(n,1.5),-1,K); return a/a.std()
def tube(p,w,z):  # a rounded line
    a=Image.new('L',(N,N)); ImageDraw.Draw(a).line(to(p),fill=255,width=2); d=cv2.distanceTransform((np.asarray(a)<128).astype('uint8'),cv2.DIST_L2,5)/(w*q); return z*np.sqrt(np.clip(1-d*d,0,1))
def ell(cx,cy,rx,ry,a=0,n=90): return [(cx+rx*math.cos(t)*math.cos(a)-ry*math.sin(t)*math.sin(a),cy+rx*math.cos(t)*math.sin(a)+ry*math.sin(t)*math.cos(a)) for t in np.linspace(0,2*np.pi,n)]
def over(m,z,soft=2.0):  # lays a shape on top of what is there
    global h
    e=G(m,soft); h=h*(1-e)+z*e
cut=(np.hypot(X/.74,(Y-.02)/.74)<1)*(Y<.476)
ears=np.zeros((N,N)); body=poly([(-60,540),(-20,470),(40,446),(110,438),(142,400),(142,362),(180,345),(204,350),(208,386),(240,440),(284,474),(330,452),(388,438),(398,404),(372,362),(371,334),(420,344),(462,362),(484,392),(488,410),(504,440),(540,452),(600,480),(640,560)],smooth=7)*cut
neck=poly([(196,330),(208,392),(240,446),(284,478),(330,458),(392,440),(396,404),(374,360),(372,300),(280,280)],smooth=4)*cut
over(neck,.014+dome(neck,60*q)*.016)
over(body,.010+dome(body,80*q)*.030+(G(lum,8)-G(lum,40))*.022)
for p,w,z in (([(142,366),(176,376),(206,396),(240,440),(284,476),(330,462),(400,448),(460,436),(500,420)],9,.016),([(206,352),(214,396),(250,440),(284,468)],5,.010),([(372,340),(380,372),(400,404)],5,.010),([(430,350),(452,384),(466,412)],6,.009),([(240,456),(246,500),(247,560)],5,.012),([(322,476),(312,520),(306,560)],5,.012)): h=h+G(tube(p,w,z),2)*body
strap=np.maximum(poly([(140,404),(168,424),(160,470),(120,560),(44,560),(84,476),(120,430)],smooth=4),poly([(490,438),(540,452),(600,470),(600,560),(486,560)],smooth=4))*body; over(strap,h+.012*dome(strap,8*q))
for p in ([(158,200),(144,204),(146,224),(152,250),(150,276),(170,286),(180,240)],[(386,180),(400,172),(416,178),(415,204),(406,236),(402,258),(384,258),(378,220)]):
    ear=poly(p,smooth=4); ears=np.maximum(ears,ear); over(ear,.022+.012*dome(ear,12*q))
face_m=poly([(160,150),(162,200),(166,240),(172,286),(188,322),(206,350),(236,382),(270,396),(306,392),(338,366),(360,336),(372,300),(380,250),(388,200),(392,150),(280,100)],smooth=7)
f=.020+dome(face_m,95*q)*.046+.012*spot(268,226,11,34)+.008*spot(268,250,15,10)+(G(lum,9)-G(lum,40))*.010
over(face_m,f)
# the cap: crown, a plain round patch, and the peak that shades the brow
crown=poly([(152,176),(154,130),(162,90),(186,60),(214,38),(250,28),(290,27),(326,38),(358,62),(382,96),(398,136),(400,172),(386,160),(370,140),(280,120),(180,150)],smooth=6)
over(crown,.036+dome(crown,90*q)*.046)
peak=poly([(150,196),(154,170),(172,140),(198,118),(236,106),(280,104),(314,108),(344,122),(376,140),(372,154),(362,162),(338,158),(312,146),(286,134),(256,129),(224,130),(194,142),(170,164),(158,186)],smooth=4)
over(peak,.054+.018*dome(peak,16*q))
h=G(h,1.0)
who=np.clip(np.maximum.reduce([face_m,crown,peak,ears,neck,body]),0,1)
pt=poly(ell(253,60,45,28,-.06),6); tone=G(lum,1.0); tone=tone*(1-pt)+(G(lum,9)*.7+.12)*pt; inside=who>.5; lo,hi=np.percentile(tone[(np.maximum.reduce([face_m,crown,peak]))>.5],[2,97]); tone=np.clip((tone-lo)/(hi-lo),0,1)
tone=.05+.80*tone**1.45; tone=np.where(body*(1-np.maximum(face_m,neck))>.5,.16+tone*.95,tone); np.save('tone.npy',np.dstack([tone,G(who,1.6)]).astype(np.float32))
# exergue: a line, and a smooth place below it for the price
LINE=.49
h=np.where(Y>LINE,0,h); h+=.016*np.exp(-((Y-LINE-.006)/.008)**4)*(np.abs(X)<math.sqrt(.775**2-LINE**2))
def letters(text,r,a0,a1,size):
    out=Image.new('L',(N,N)); f=ImageFont.truetype(FONT,size)
    w=[f.getlength(c) for c in text]; tot=sum(w); gap=((a1-a0)*r*C-tot)/(len(text)-1); s=0
    for c,cw in zip(text,w):
        a=a0+(s+cw/2)/(r*C); s+=cw+gap
        g=Image.new('L',(size*2,size*2)); ImageDraw.Draw(g).text((size,size),c,font=f,fill=255,anchor='mm'); g=g.rotate(-math.degrees(a),resample=Image.BICUBIC)
        px,py=C+r*C*math.sin(a),C-r*C*math.cos(a); out.paste(255,(int(px-size),int(py-size)),g)
    a=np.asarray(out)/255.; return .022*np.clip(cv2.distanceTransform((a>.5).astype('uint8'),cv2.DIST_L2,5)/7.,0,1)**.7
def rim(h):
    h=h+.040/(1+np.exp(np.clip(-(R-.945)/.004,-50,50)))
    a=np.arctan2(Y,X); beads=np.clip(np.cos(a*120)*.8+.3,0,1)*np.exp(-((R-.922)/.013)**4)*.018; h=h+beads
    return G(h-.020*np.clip((R-.985)/.015,0,1)**2,.8)
def straight(text,y,cell,size=132):  # signs for the price, struck like the name around the rim
    out=Image.new('L',(N,N)); f=ImageFont.truetype(FONT,size); p=ImageDraw.Draw(out)
    for i,c in enumerate(text): p.text((C+(i-(len(text)-1)/2)*cell,y),c,font=f,fill=255,anchor='ms')
    a=(np.asarray(out)>127).astype('uint8'); np.save('signs.npy',a); return .022*np.clip(cv2.distanceTransform(a,cv2.DIST_L2,5)/7.,0,1)**.7
if len(sys.argv)>2: h=h+straight(sys.argv[2],C+.735*C,165)
front=rim(h+letters('COMIC BOOK SHELVES',.826,-1.95,1.95,132))
# the other side: the three racks as they stand on the site, every comic in its place
import json
b=np.zeros((N,N),np.float32); K=1.13/1595; r2=np.random.default_rng(6)
fx=lambda x:int(round(C+(x-829)*K*C)); fy=lambda y:int(round(C+(y-1335)*K*C)+.015*C)
def slab(x0,y0,x1,y1,z,curve=0):
    a,e,c,d=fx(x0),max(fx(x1),fx(x0)+2),fy(y0),max(fy(y1),fy(y0)+2); u=np.linspace(-1,1,e-a); p=z*(1-curve*np.abs(u)**2.5); b[c:d,a:e]=np.maximum(b[c:d,a:e],p[None])
for rk in json.load(open('racks.json')):
    top=rk['boards'][0]; b[fy(top):fy(2085),fx(rk['x0']):fx(rk['x1'])]=.004
    for x,y,w,hh in rk['books']: slab(x+.5,y,x+w-.5,y+hh,r2.uniform(.020,.034),.75)
    for y in rk['boards']: slab(rk['x0'],y,rk['x1'],y+20,.040)
    for x in (rk['x0'],rk['x1']-24):
        slab(x,top-2,x+24,2085,.046)
        for y in np.arange(top+22,2075,41): b[fy(y):fy(y+20),fx(x+8):fx(x+16)]=.018
back=rim(G(b,.9)+letters('COMIC BOOK SHELVES',.838,-1.95,1.95,120))
np.save('front.npy',front.astype(np.float32)); np.save('back.npy',back.astype(np.float32))
def shade(h):
    gy,gx=np.gradient(h*C); nz=1/np.sqrt(1+gx*gx+gy*gy); l=np.clip((gx*.55+gy*.6)*nz+nz*.58,0,1); return np.where(R<1,l,0)
Image.fromarray((np.hstack([shade(front),shade(back)])*255).astype('uint8')).resize((1600,800),Image.LANCZOS).save('chk.png')
