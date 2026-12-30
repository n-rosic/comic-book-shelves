"""Sculpts the two sides of the coin as height maps, front.npy and back.npy: python3 tools/coin-relief.py FONT.ttf
The portrait is modelled over a cut-out photo, por_src2.png, which stays out of the repository."""
import numpy as np, cv2, math, sys
from PIL import Image, ImageDraw, ImageFont
N=1600; rng=np.random.default_rng(2); C=N/2
yy,xx=np.mgrid[0:N,0:N].astype(np.float32); X=(xx-C)/C; Y=(yy-C)/C; R=np.hypot(X,Y)
G=lambda a,s: cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
FONT=sys.argv[1]
src=np.asarray(Image.open('por_src2.png').convert('RGBA')).astype(np.float32); k=src.shape[0]/560
CX,CY,SC=272,300,.00230   # photo point in the middle of the coin; coin units per photo pixel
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
lum=cv2.cvtColor(im[...,:3].clip(0,255).astype('uint8'),cv2.COLOR_RGB2GRAY); lum=cv2.createCLAHE(2.5,(8,8)).apply(lum).astype(np.float32)/255.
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
body=poly([(-60,540),(-20,470),(40,446),(110,438),(142,400),(142,362),(180,345),(204,350),(208,386),(240,440),(284,474),(330,452),(388,438),(398,404),(372,362),(371,334),(420,344),(462,362),(484,392),(488,410),(504,440),(540,452),(600,480),(640,560)],smooth=7)*cut
neck=poly([(196,330),(208,392),(240,446),(284,478),(330,458),(392,440),(396,404),(374,360),(372,300),(280,280)],smooth=4)*cut
over(neck,.014+dome(neck,60*q)*.016+band(3,16)*.02)
over(body,.010+dome(body,80*q)*.030+(G(lum,5)-G(lum,40))*.05)
for p,w,z in (([(142,366),(176,376),(206,396),(240,440),(284,476),(330,462),(400,448),(460,436),(500,420)],9,.016),([(206,352),(214,396),(250,440),(284,468)],5,.010),([(372,340),(380,372),(400,404)],5,.010),([(430,350),(452,384),(466,412)],6,.009),([(240,456),(246,500),(247,560)],5,.012),([(322,476),(312,520),(306,560)],5,.012)): h=h+G(tube(p,w,z),2)*body
strap=np.maximum(poly([(140,404),(168,424),(160,470),(120,560),(44,560),(84,476),(120,430)],smooth=4),poly([(490,438),(540,452),(600,470),(600,560),(486,560)],smooth=4))*body; over(strap,h+.012*dome(strap,8*q))
for p in ([(158,200),(144,204),(146,224),(152,250),(150,276),(170,286),(180,240)],[(386,180),(400,172),(416,178),(415,204),(406,236),(402,258),(384,258),(378,220)]):
    ear=poly(p,smooth=4); over(ear,.026+.016*dome(ear,12*q))
for x,y,a in ((157,232,.05),(397,214,.1)): h=h-.014*spot(x,y,5,22,a)
face_m=poly([(160,150),(162,200),(166,240),(172,286),(188,322),(206,350),(236,382),(270,396),(306,392),(338,366),(360,336),(372,300),(380,250),(388,200),(392,150),(280,100)],smooth=7)
f=.022+dome(face_m,95*q)*.052
f=f+.026*spot(268,222,10,34)+.022*spot(268,248,14,9)+.010*spot(248,250,8,6)+.010*spot(292,248,8,6)-.010*spot(249,257,5,3)-.010*spot(288,257,5,3)
f=f+.014*spot(212,250,24,18,.3)+.014*spot(330,244,24,18,-.3)+.010*spot(278,372,26,16)+.008*spot(212,170,34,8,-.1)+.008*spot(322,166,34,8,.1)
f=f-.012*spot(212,196,26,13)-.012*spot(322,188,26,13)+.009*spot(212,197,17,9)+.009*spot(322,190,17,9)
lid=lambda x,y:tube([(x-20,y+3),(x-8,y-5),(x+8,y-5),(x+20,y+2)],2.4,.007)+tube([(x-18,y+6),(x,y+10),(x+18,y+5)],2,.004)+.005*spot(x,y+2,6,6)
f=f+G(lid(212,196)+lid(322,189),1.2)
f=f-.006*G(tube([(196,262),(188,280),(196,300)],3,1),2)-.006*G(tube([(338,256),(352,276),(346,298)],3,1),2)
beard=poly([(168,262),(178,280),(196,284),(206,302),(226,310),(250,302),(270,300),(296,304),(318,310),(332,292),(344,280),(366,262),(376,250),(372,300),(360,336),(338,366),(306,392),(270,396),(236,382),(206,350),(188,322),(172,286)],smooth=4)
mo=poly([(200,278),(216,264),(238,256),(256,264),(268,268),(284,264),(300,256),(322,262),(334,280),(318,282),(292,282),(268,285),(240,283),(218,286)],smooth=4)
side=(xx-to([(272,0)])[0][0])/(q*110)
st=np.where(side<-.35,strands(1.05,29,2),np.where(side>.35,strands(2.09,29,3),strands(1.57,29,4)))
f=f+G(beard,5)*(.007+.0036*st)+G(mo,3)*(.010+.0032*np.where(side<0,strands(2.6,23,5),strands(.55,23,6)))
f=f+G(tube([(222,288),(250,287),(270,289),(292,286),(322,284)],4,.006),1)+G(tube([(230,297),(256,304),(280,304),(312,294)],5,.009),1)-.011*G(tube([(218,288),(246,292),(270,294),(296,291),(326,285)],1.8,1),1)
f=f+band(2.5,12)*.016*(1-G(np.maximum(beard,mo),3))
over(face_m,f)
# the cap: crown, a plain round patch, and the peak that shades the brow
crown=poly([(152,170),(154,130),(162,90),(186,60),(214,38),(250,28),(290,27),(326,38),(358,62),(382,96),(398,136),(400,172),(386,160),(370,140),(280,120),(180,150)],smooth=6)
over(crown,.045+dome(crown,90*q)*.052+band(1.6,7)*.022+G(tube([(286,28),(296,64),(300,104)],1.6,-.006)+tube([(206,44),(186,80),(172,120)],1.6,-.006)+tube([(338,46),(362,86),(384,130)],1.6,-.006),1))
patch=poly(ell(253,60,47,30,-.06),smooth=2); base=G(h,8); over(patch,base+.010*dome(patch,4*q)+G(tube(ell(253,60,40,24,-.06),2.4,.007),1),1.2)
peak=poly([(150,196),(154,170),(172,140),(198,118),(236,106),(280,104),(314,108),(344,122),(376,140),(372,154),(362,162),(338,158),(312,146),(286,134),(256,129),(224,130),(194,142),(170,164),(158,186)],smooth=4)
over(peak,.066+.030*dome(peak,16*q)+G(tube([(156,186),(172,158),(198,136),(236,122),(276,121),(312,134),(342,150),(362,156)],1.5,-.005)+tube([(158,172),(178,146),(204,127),(240,114),(280,112),(316,122),(346,136),(368,146)],1.5,-.005),.9))
# thin round glasses
for g in (ell(212,204,38,31,.0),ell(320,199,37,28,.05)): h=np.maximum(h,(G(h,10)+tube(g,3.4,.020))*(tube(g,3.4,1)>.05))
for p in ([(248,192),(262,184),(272,184),(284,194)],[(357,190),(388,176)],[(174,196),(164,190)]): h=h+G(tube(p,3,.017),.8)
h=G(h,1.0)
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
front=rim(h+letters('COMIC BOOK SHELVES',.826,-1.95,1.95,132))
# the other side: two shelves of comics between perforated posts
b=np.zeros((N,N),np.float32); r2=np.random.default_rng(6)
def bar(x0,y0,x1,y1,z,lean=0,round_=.5):
    global b
    c=((x0+x1)/2,y1); u=(X-c[0])*math.cos(lean)-(Y-c[1])*math.sin(lean); v=(X-c[0])*math.sin(lean)+(Y-c[1])*math.cos(lean); w=(x1-x0)/2
    m=(np.abs(u)<w)&(v<0)&(v>y0-y1); p=z*(1-round_*np.clip(np.abs(u)/w,0,1)**3)
    for t in (.12,.17,.86): p=p-.005*np.exp(-((v/(y0-y1)-1+t)/.012)**2)
    b=np.where(m,np.maximum(b,p),b)
for y1,hh in ((-.10,.42),(.46,.42)):
    x=-.47
    while x<.40:
        w=r2.uniform(.045,.10); t=r2.uniform(.74,1)
        lean=0
        if x>.27 and w<.075: lean=-.20
        bar(x,y1-hh*t,x+w,y1,r2.uniform(.024,.036),lean); x+=w+.006+(.06 if lean else 0)
        if lean: break
    bar(-.54,y1,.54,y1+.055,.044,0,.1)
for x in (-.60,.52):
    bar(x,-.56,x+.08,.58,.050,0,.15)
    for j in range(9): b-=.040*np.exp(-(((X-x-.04)/.012)**4+((Y+.50-j*.125)/.028)**4))*(b>.03)
b=cv2.warpAffine(b,np.float32([[.86,0,.14*C],[0,.86,.14*C+.01*C]]),(N,N)); back=rim(G(b,1.3)+letters('COMIC BOOK SHELVES',.826,-1.95,1.95,132))
np.save('front.npy',front.astype(np.float32)); np.save('back.npy',back.astype(np.float32))
def shade(h):
    gy,gx=np.gradient(h*C); nz=1/np.sqrt(1+gx*gx+gy*gy); l=np.clip((gx*.55+gy*.6)*nz+nz*.58,0,1); return np.where(R<1,l,0)
Image.fromarray((np.hstack([shade(front),shade(back)])*255).astype('uint8')).resize((1600,800),Image.LANCZOS).save('chk.png')
