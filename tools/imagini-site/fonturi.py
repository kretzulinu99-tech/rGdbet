# Un singur fișier pentru fiecare grosime: literele de bază + cele românești. Ș și Ț cu virgulă se compun din literele fontului.
import os, sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../').replace('\\','/'); A=R+'app/src/main/assets/vendor/fonts/'; OUT=R+'public/assets/'
def contururi(f,n):
    p=DecomposingRecordingPen(f.getGlyphSet()); f.getGlyphSet()[n].draw(p); out=[];c=[]
    for op,a in p.value:
        c.append((op,a))
        if op in('closePath','endPath'): out.append(c);c=[]
    return out
def cutie(c): xs=[q[0] for _,a in c for q in a if q];ys=[q[1] for _,a in c for q in a if q]; return min(xs),min(ys),max(xs),max(ys)
def tot(cs): b=[cutie(c) for c in cs]; return min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b)
def pune(f,cp,nume,cs,adv):
    pen=TTGlyphPen(None)
    for c in cs:
        for op,a in c: getattr(pen,op)(*a)
    g=pen.glyph(); f['glyf'][nume]=g; g.recalcBounds(f['glyf']); f['hmtx'][nume]=(adv,g.xMin if g.numberOfContours else 0)
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[cp]=nume
def muta(cs,dx,dy=0,s=1): return [[(op,tuple((round(q[0]*s+dx),round(q[1]*s+dy)) for q in a)) for op,a in c] for c in cs]
def face(sursa,iesire,uni):
    L=TTFont(A+sursa+'-latin.woff2');X=TTFont(A+sursa+'-latin-ext.woff2');cl=L.getBestCmap();cx=X.getBestCmap();up=L['head'].unitsPerEm;assert up==X['head'].unitsPerEm
    ord_=L.getGlyphOrder()
    for ch in 'ĂăȘșȚț':
        cp=ord(ch); n='uni%04X'%cp
        if n not in ord_: ord_.append(n)
    L.setGlyphOrder(ord_)
    for ch in 'Ăă': n=cx[ord(ch)]; pune(L,ord(ch),'uni%04X'%ord(ch),contururi(X,n),X['hmtx'][n][0])
    # virgula: din Ș-ul fontului, dacă există, altfel virgula obișnuită, micșorată și așezată sub linia de bază
    if ord('Ș') in cx:
        cs=contururi(X,cx[ord('Ș')]); v=[c for c in cs if cutie(c)[3]<=up*.02]; b=tot([c for c in cs if c not in v]); vb=tot(v); dxc=(vb[0]+vb[2])/2-(b[0]+b[2])/2
    else:
        v=contururi(L,cl[ord(',')]); vb=tot(v); s=.74; v=muta(v,0,0,s); vb=tot(v); v=muta(v,0,-up*.075-vb[3]); vb=tot(v); dxc=0
    for ch,ba in ((c,b) for c,b in zip('ȘșȚț','SsTt')):
        n=cl[ord(ba)]; cs=contururi(L,n); b=tot(cs); mij=(b[0]+b[2])/2+(up*.012 if ch=='ț' and sursa.startswith('raj') else 0)
        pune(L,ord(ch),'uni%04X'%ord(ch),cs+muta(v,mij+dxc-(vb[0]+vb[2])/2),L['hmtx'][n][0])
    if 'GDEF' in L: del L['GDEF']
    o=subset.Options(); o.hinting=False; o.layout_features=['kern','liga','tnum','lnum']; o.name_IDs=['*']; o.notdef_outline=True; o.flavor='woff2'
    s=subset.Subsetter(o); s.populate(unicodes=uni); s.subset(L); L.flavor='woff2'; L.save(OUT+iesire); t=TTFont(OUT+iesire); cm=t.getBestCmap()
    print(iesire, os.path.getsize(OUT+iesire),'octeți; lipsesc:',''.join(chr(u) for u in uni if u not in cm), '| GPOS' if 'GPOS' in t else '')
ro=[ord(c) for c in 'ĂăÂâÎîȘșȚț']; baza=list(range(0x20,0x7f))+[0xa0,0xa9,0xab,0xb1,0xb7,0xbb,0xd7,0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x201e,0x2026,0x20ac,0x2212]+ro+[ord(c) for c in 'éèöüóáçñ']
for g in ('500','600','700'): face('rajdhani-'+g,f'raj-{g}.woff2',baza)
face('syncopate-700','titlu-700.woff2',baza)
# literele celorlalte limbi scrise cu alfabet latin, pentru varianta tradusă: fișiere separate, pe care browserul le descarcă doar dacă pagina chiar le folosește (unicode-range, în site.css)
import tempfile
from fontTools.merge import Merger
def rest(sursa,iesire):
    T=tempfile.mkdtemp(); buc=[]; are=set(baza)
    for p in ('latin','latin-ext'):
        f=TTFont(A+sursa+'-'+p+'.woff2'); u=sorted(set(f.getBestCmap())-are); are|=set(u)
        o=subset.Options(); o.hinting=False; o.layout_features=[]; o.drop_tables+=['GDEF','GPOS','GSUB']; o.notdef_outline=True; o.name_IDs=[1,2,4,6]
        z=subset.Subsetter(o); z.populate(unicodes=u); z.subset(f); f.flavor=None; n=os.path.join(T,p+'.ttf'); f.save(n); buc.append(n)
    m=Merger().merge(buc); m.flavor='woff2'; m.save(OUT+iesire); cm=sorted(TTFont(OUT+iesire).getBestCmap()); r=[]
    for c in cm:
        if r and c==r[-1][1]+1: r[-1][1]=c
        else: r.append([c,c])
    return os.path.getsize(OUT+iesire),len(cm),','.join('U+%X'%a if a==b else 'U+%X-%X'%(a,b) for a,b in r)
for g in ('500','600','700'): print(f'raj-ext-{g}.woff2',*rest('rajdhani-'+g,f'raj-ext-{g}.woff2'))
print('titlu-ext-700.woff2',*rest('syncopate-700','titlu-ext-700.woff2'))
