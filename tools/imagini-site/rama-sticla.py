# Rama de sticlă a panourilor (imagine în 9 felii, la 2x): margine teșită care reflectă nocturna de sus, lumină injectată în două colțuri, umbră sub placă.
import math, os
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets/').replace('\\','/')
M,R,E,C=14.,22.,10.,20.            # margine pentru halou, raza colțului, porțiune dreaptă, mijloc (px CSS)
W=2*(M+R+E)+C; N=int(W*2)          # latura imaginii în pixeli
cl=lambda x,a=0.,b=1.:max(a,min(b,x))
def ss(a,b,x): x=cl((x-a)/(b-a)); return x*x*(3-2*x)
def mix(a,b,k): return tuple(p+(q-p)*k for p,q in zip(a,b))
def cer(ny,nx):                    # ce vede teșitura: sus nocturna, lateral tribuna și panourile LED, jos iarba
    sus=ss(.10,1.,-ny); jos=ss(.10,1.,ny)
    c=(.30,.52,.86); i=.30
    c=mix(c,(1.,1.,1.),sus); i+=.62*sus**1.5
    c=mix(c,(.20,.62,.62),jos); i-=.12*jos
    return c,i
def px(x,y,A,B,led):
    h=W/2-M; dx,dy=x-W/2,y-W/2; qx,qy=abs(dx)-(h-R),abs(dy)-(h-R)
    if qx>0 and qy>0: d=math.hypot(qx,qy); nx,ny=math.copysign(qx/d,dx),math.copysign(qy/d,dy); sd=R-d
    elif qx>qy: nx,ny=math.copysign(1,dx),0.; sd=R-qx
    else: nx,ny=0.,math.copysign(1,dy); sd=R-qy
    r=g=b=a=0.
    def peste(c,k):                # strat obișnuit peste ce e deja
        nonlocal r,g,b,a
        k=cl(k); na=k+a*(1-k)
        if na>1e-6: r=(c[0]*k+r*a*(1-k))/na; g=(c[1]*k+g*a*(1-k))/na; b=(c[2]*k+b*a*(1-k))/na
        a=na
    # umbra plăcii, mai lungă în jos
    if sd<0: peste((0.,.01,.03),.42*math.exp(-(-sd)/5.5)*(.45+.55*ss(-1,1,ny)))
    # lumina injectată: colțul din stânga-sus (A) și cel din dreapta-jos (B)
    ca,cb=math.hypot(x-(M+R*.30),y-(M+R*.30)),math.hypot(x-(W-M-R*.30),y-(W-M-R*.30))
    Ia=led*math.exp(-(ca/17.)**2); Ib=led*math.exp(-(cb/17.)**2)
    if sd>-13:
        halo=math.exp(-abs(sd-.8)/3.4)*.55+math.exp(-abs(sd-.8)/9.)*.20
        peste(A,Ia*halo); peste(B,Ib*halo)
    if sd>=-.6:
        ac=ss(-.6,.25,sd)          # muchia exterioară, netezită
        # corpul sticlei lângă margine: lumina care vine de sus se adună jos
        if sd>2: peste((.45,.78,1.),.10*math.exp(-(sd-2)/6.)*(.35+.65*ss(-1,1,ny)))
        te=ss(-.4,.4,sd)*(1-ss(1.7,2.5,sd)); c,i=cer(ny,nx)
        gl=1+.35*math.sin(6.*nx+2.1)*ss(.2,.9,-ny)     # luciul nu e uniform: lămpile se văd în șir
        peste(c,te*i*gl*ac)
        peste((0.,.015,.05),.50*ss(2.0,2.8,sd)*(1-ss(3.0,4.0,sd)))         # refracția: linie întunecată
        peste((.72,.90,1.),(.05+.14*ss(-.2,1,ny))*ss(3.8,4.3,sd)*(1-ss(4.5,5.1,sd)))   # al doilea luciu
        core=ss(-.2,.5,sd)*(1-ss(1.6,2.4,sd))
        peste(mix(A,(1,1,1),.55*Ia),core*cl(Ia*1.25)); peste(mix(B,(1,1,1),.55*Ib),core*cl(Ib*1.25))
    return r,g,b,a
def rama(nume,A,B,led):
    im=Image.new('RGBA',(N,N)); p=im.load()
    for j in range(N):
        for i in range(N):
            s=[0.]*4
            for u in (.25,.75):
                for v in (.25,.75):
                    c=px((i+u)/2,(j+v)/2,A,B,led); s[0]+=c[0]*c[3]; s[1]+=c[1]*c[3]; s[2]+=c[2]*c[3]; s[3]+=c[3]
            al=s[3]/4
            p[i,j]=tuple(int(cl(s[k]/s[3])*255+.5) if s[3]>1e-6 else 0 for k in range(3))+(int(al*255+.5),)
    im.save(OUT+nume+'.webp',quality=90,method=6,alpha_quality=95,exact=False); print(nume,im.size,os.path.getsize(OUT+nume+'.webp'),'octeți; felie',int((M+R+E)*2))
rama('rama-n',(.55,.80,1.),(.55,.80,1.),.22)
