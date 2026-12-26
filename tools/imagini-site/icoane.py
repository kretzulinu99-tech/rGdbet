# icoane.svg: simbolurile folosite pe site, scoase din fontul Font Awesome Free 6.5 al aplicației (aceleași iconițe ca pe telefon)
import re, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../').replace('\\','/'); FA=R+'app/src/main/assets/vendor/fa/'
css=open(FA+'all.min.css',encoding='utf8').read(); cod={}
for sel,c in re.findall(r'((?:\.fa-[\w-]+:{1,2}before,?)+)\{content:"\\([0-9a-f]+)"\}',css):
    for n in re.findall(r'\.fa-([\w-]+)',sel): cod[n]=int(c,16)
t=TTFont(FA+'webfonts/fa-solid-900.woff2'); cm=t.getBestCmap(); gs=t.getGlyphSet(); h=t['hmtx']
# numele de pe site : numele din Font Awesome
L=dict(acasa='house',glob='globe',dovada='chart-column',bilet='ticket',ghiduri='book-open',stop='hand',meniu='bars',inchide='xmark',telefon='phone',minge='futbol',coroana='crown',calcul='calculator',oameni='users',atentie='triangle-exclamation',balanta='scale-balanced',minte='brain',lista='list-check',bani='coins',trofeu='trophy',procent='percent',lant='link',ceas='clock',steag='flag',doi='user-group',inel='circle-half-stroke',sageti='arrows-left-right',retea='diagram-project',fulger='bolt',puzzle='puzzle-piece',portofel='wallet',cadou='gift',calendar='calendar-days',diamant='gem',tinta='bullseye',cadere='arrow-trend-down',grafic='chart-line',seif='vault',lacat='lock',trepte='stairs',formula='square-root-variable',institutie='landmark',caiet='clipboard-list',chat='comments',robot='robot',camera='camera',scut='shield-halved',alergare='person-running',zar='dice',noapte='moon',lupa='magnifying-glass',intra='right-to-bracket',ecran='mobile-screen',laptop='laptop',eprubeta='flask',ascuns='eye-slash',idee='lightbulb',sageata='arrow-right',jos='arrow-down',mana='handshake',card='credit-card',clepsidra='hourglass-half',stea='star',descarca='download',sterge='trash-can',om='user',plic='envelope',bifa='check',megafon='bullhorn',carte='book',repeta='rotate-left',straturi='layer-group',usa='door-open',chitanta='receipt',date='database',busola='compass',intrebare='circle-question',document='file-lines',inima='heart-pulse',carlig='user-secret',bariera='road-barrier',comutare='sliders')
o=['<svg xmlns="http://www.w3.org/2000/svg"><!-- Font Awesome Free 6.5.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0). Generat din fontul aplicației. -->']; lipsa=[]
for k,n in L.items():
    c=cod.get(n)
    if c is None or c not in cm: lipsa.append(k+':'+n); continue
    g=cm[c]; adv=h[g][0]; p=SVGPathPen(gs,ntos=lambda v:str(round(v))); gs[g].draw(TransformPen(p,(1,0,0,-1,0,448))); o.append(f'<symbol id="{k}" viewBox="0 0 {adv} 512"><path d="{p.getCommands()}"/></symbol>')
o.append('</svg>'); f=R+'public/assets/icoane.svg'; open(f,'w',encoding='utf8',newline='\n').write('\n'.join(o)); print(len(o)-2,'iconițe,',os.path.getsize(f)//1024,'KB; lipsesc',lipsa)
