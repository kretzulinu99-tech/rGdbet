# imaginile site-ului: culoare de noapte, apoi avif + webp
import os, tempfile
from PIL import Image, ImageEnhance, ImageFilter, ImageChops
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets/').replace('\\','/'); I=tempfile.gettempdir().replace('\\','/')+'/rgdbet-imagini/'
def scrie(im,n,qa,qw):
    im.save(OUT+n+'.avif',quality=qa,speed=3,subsampling='4:2:0'); im.save(OUT+n+'.webp',quality=qw,method=6)
    print(n,im.size,*[f'{x} {os.path.getsize(OUT+n+"."+x)//1024} KB' for x in('avif','webp')])
def noapte(im,sat=.96,con=1.05,alb=4):
    im=ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(sat)).enhance(con); r,g,b=im.split()
    return Image.merge('RGB',(r.point(lambda v:v*.96),g.point(lambda v:v*.985),b.point(lambda v:min(255,v*1.01+alb))))
for k,w,wl in (('d',2556,1700),('m',1080,900)):
    p=Image.open(I+f'cap-{k}-plate.png').convert('RGB'); l=Image.open(I+f'cap-{k}-lumina.png').convert('L')
    r=p.height/p.width; scrie(noapte(p).resize((w,round(w*r)),Image.LANCZOS),'holo-'+k,54,72); scrie(l.resize((wl,round(wl*r)),Image.LANCZOS).convert('RGB'),'holo-'+k+'-lumina',46,62)
    print('  raport',k,round(r,5))
# fundalul fix din spatele panourilor: aceeași imagine, scoasă din focalizare
p=noapte(Image.open(I+'cap-d-plate.png').convert('RGB')).crop((120,0,1480,900)).resize((480,318),Image.LANCZOS).filter(ImageFilter.GaussianBlur(9)); p=ImageEnhance.Brightness(p).enhance(.62)
p.save(OUT+'fundal.webp',quality=80,method=6); print('fundal',os.path.getsize(OUT+'fundal.webp')//1024,'KB')
# tribuna: stadionul cu luminile stinse, mai întunecat spre margini
for k in 'dm':
    t=Image.open(I+f'trib-{k}.png').convert('RGB'); t=noapte(ImageEnhance.Brightness(t).enhance(.62),.80,1.04,3); m=Image.new('L',(64,64)); q=m.load()
    for y in range(64):
        for x in range(64):
            u,v=abs(x/63*2-1),y/63; q[x,y]=int(255*(1-.45*u**4)*(.62+.38*min(1,v*2.2)))
    t=ImageChops.multiply(t,Image.merge('RGB',[m.resize(t.size,Image.BICUBIC)]*3)); scrie(t,'tribuna-'+k,50,66)
