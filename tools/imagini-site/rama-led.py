# rama metalică a tabelei LED (9 felii, la 2x): aluminiu eloxat negru, muchii teșite, șuruburi în colțuri
import math, os
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets/').replace('\\','/')
M,B,R,Q,C=10.,15.,9.,26.,16.    # margine pentru umbră, lățimea ramei, raza, felia (din marginea imaginii), mijloc
W=2*(M+Q)+C; N=int(W*2); cl=lambda x,a=0.,b=1.:max(a,min(b,x))
def ss(a,b,x): x=cl((x-a)/(b-a)); return x*x*(3-2*x)
def px(x,y):
    h=W/2-M; dx,dy=x-W/2,y-W/2; qx,qy=abs(dx)-(h-R),abs(dy)-(h-R)
    if qx>0 and qy>0: d=math.hypot(qx,qy); nx,ny=math.copysign(qx/d,dx),math.copysign(qy/d,dy); sd=R-d
    elif qx>qy: nx,ny=math.copysign(1,dx),0.; sd=R-qx
    else: nx,ny=0.,math.copysign(1,dy); sd=R-qy
    if sd<-.5: return (0,.01,.02,.55*math.exp(sd/4.2)*(.5+.5*ss(-1,1,ny)))
    if sd>B+.5: return (0,0,0,cl(.75*math.exp(-(sd-B)/4.)*(1. if ny<0 else .55)))       # umbra ramei pe ecran
    sus=max(0,-ny); jos=max(0,ny); c=.060+.018*math.sin(y*5.1+math.sin(x*3.7))*.35        # periaj fin
    if sd<1.7: c+=.62*sus+.16*(1-sus)*(1-jos)+.03                                          # muchia exterioară
    elif sd<B-2.4: c+=.030*(1-sd/B)+.045*sus*(1-ss(1.7,7,sd))
    elif sd<B-1.0: c+=.24*jos+.05                                                          # muchia interioară prinde lumina jos
    else: c*=.35
    for u in (-1,1):                                                                       # șuruburile
        for v in (-1,1):
            sx,sy=W/2+u*(h-B/2),W/2+v*(h-B/2); d=math.hypot(x-sx,y-sy)
            if d<3.6:
                c=.050 if d>2.9 else .20+.16*(-(y-sy)/2.9); 
                if d<2.3 and abs((x-sx)*math.cos(.6*u+v)+(y-sy)*math.sin(.6*u+v))<.45: c=.035
    a=ss(-.5,.4,sd)*(1-ss(B-.3,B+.5,sd)); r=(cl(c*.93)**.4545,cl(c*.98)**.4545,cl(c*1.10)**.4545); sh=cl(.75*math.exp(-max(0,sd-B)/4.)) if sd>B-1 else 0
    return (*r,max(a,sh*(1-a)))
im=Image.new('RGBA',(N,N)); p=im.load()
for j in range(N):
    for i in range(N):
        s=[0.]*4
        for u in (.25,.75):
            for v in (.25,.75): c=px((i+u)/2,(j+v)/2); s[0]+=c[0]*c[3]; s[1]+=c[1]*c[3]; s[2]+=c[2]*c[3]; s[3]+=c[3]
        p[i,j]=tuple(int(cl(s[k]/s[3])*255+.5) if s[3]>1e-6 else 0 for k in range(3))+(int(s[3]/4*255+.5),)
im.save(OUT+'rama-led.webp',quality=92,method=6,alpha_quality=95); print(im.size,os.path.getsize(OUT+'rama-led.webp'),'octeți; felie',int((M+Q)*2))
