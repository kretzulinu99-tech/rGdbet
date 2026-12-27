# Genereaza app/src/main/assets/info-data.js din paginile site-ului construite in public/.
# Rulare: python tools/build-info.py   (dupa ce site-ul a fost reconstruit)
import re, json, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
ROOT = __file__.replace('\\', '/').rsplit('/tools/', 1)[0]
PUB = ROOT + '/public/'
LINKS = {'bani-si-miza': 'bani', 'mentalitate': 'mentalitate', 'capcane': 'capcane', 'dovada': 'dovada', 'tipuri-de-pariuri': 'tipuri'}

def read(n): return open(PUB + n + '.html', encoding='utf-8').read()

def sections(html):
    out = []
    for m in re.finditer(r'<section class="s([^"]*)"[^>]*>(.*?)</section>', html, re.S):
        cls, body = m.group(1).split(), m.group(2)
        h = re.search(r'<h2([^>]*)>(.*?)</h2>', body, re.S)
        if not h: continue
        idm = re.search(r'id="([^"]+)"', h.group(1))
        title = re.sub(r'<[^>]+>', '', re.sub(r'<svg.*?</svg>', '', h.group(2), flags=re.S)).strip()
        out.append({'id': idm.group(1) if idm else '', 'title': title, 'cls': [c for c in cls if c in ('rosu', 'verde', 'albastru', 'auriu', 'mov')], 'body': body[h.end():]})
    return out

def tribuna_chart(m):
    d = re.search(r'data-trepte="([^"]+)"', m.group(0))
    if not d: return ''
    rows = [r.split(',') for r in d.group(1).split(';')]
    h = '<div class="inf-bars"><div class="inf-bt">Din 1.000 de jucători, câți sunt încă pe plus</div>'
    for n, plus, med in rows:
        n = int(n); plus = int(plus)
        h += '<div class="inf-br"><span>%s pariuri</span><div><i style="width:%.1f%%"></i></div><b>%d</b><em class="minus">%s lei</em></div>' % (format(n, ',').replace(',', '.'), plus / 10, plus, med.replace('-', '−'))
    return h + '<div class="inf-bn">Ultima coloană: rezultatul jucătorului de la mijloc, cu miza de 10 lei.</div></div>'

def clean(b):
    b = re.sub(r'\s(data-t|translate|style|aria-hidden)="[^"]*"', '', b) if 'data-trepte' not in b else b
    b = re.sub(r'<div class="tribuna".*?</details>\s*</div>', tribuna_chart, b, flags=re.S) if 'class="tribuna"' in b else b
    b = re.sub(r'<svg.*?</svg>', '', b, flags=re.S)
    b = re.sub(r'<picture.*?</picture>', '', b, flags=re.S)
    b = re.sub(r'<td class="cu-bara"[^>]*>.*?</td>', '', b, flags=re.S)
    b = re.sub(r'<div class="scena-tel".*?</div></div>', '', b, flags=re.S)
    b = re.sub(r'<(form|nav|button|script|canvas)\b.*?</\1>', '', b, flags=re.S)
    b = re.sub(r'<div class="act">.*?</div>', '', b, flags=re.S)
    def link(m):
        href, inner = m.group(1), m.group(2)
        if href.startswith(('http', 'tel:', 'mailto:')): return m.group(0)
        mm = re.match(r'/?([a-z\-]+)\.html', href)
        if mm and mm.group(1) in LINKS: return '<a href="#" data-info="%s">%s</a>' % (LINKS[mm.group(1)], inner)
        return inner
    b = re.sub(r'<a [^>]*?href="([^"]*)"[^>]*>(.*?)</a>', link, b, flags=re.S)
    b = re.sub(r'\s(data-t|translate|style|aria-hidden)="[^"]*"', '', b) if 'class="inf-bars"' not in b else re.sub(r'\s(data-t|translate|aria-hidden)="[^"]*"', '', b)
    b = re.sub(r'\n\s*\n+', '\n', b)
    return b.strip()

def lead(page):
    m = re.search(r'<p class="intro">(.*?)</p>', read(page), re.S)
    return clean(m.group(1)) if m else ''

def pick(secs, ids):
    return [s for i in ids for s in secs if s['id'] == i]

def pack(secs): return [{'id': s['id'], 'title': s['title'], 'cls': s['cls'], 'html': clean(s['body'])} for s in secs]

T = []
bani = sections(read('bani-si-miza'))
T.append({'id': 'bani', 'title': 'Bani', 'icon': 'fa-sack-dollar', 'color': '255 186 58',
  'lead': 'Suma pe care ți-o permiți, impozitul la retragere, evidența și limitele care te opresc singure.',
  'sections': pack(pick(bani, ['intai-suma-pe-care-o-poti-pierde', 'impozitul-pe-castiguri', 'evidenta-care-nu-te-minte', 'limitele-care-se-respecta-singure']))})
T.append({'id': 'mize', 'title': 'Mize', 'icon': 'fa-coins', 'color': '255 142 80',
  'lead': 'Ce miză pui, cât de des pierzi la rând și de ce dublarea mizei te golește.',
  'sections': pack(pick(bani, ['miza-fixa', 'sirurile-de-pierderi-sunt-normale', 'dublarea-mizei-martingala', 'formula-kelly-pe-scurt']))})

# VERDICT: din prima pagină a site-ului
idx = read('index'); isec = sections(idx)
intro = re.search(r'<div class="copy">.*?<p class="intro">(.*?)</p>', idx, re.S)
suta = re.search(r'<ol class="suta".*?</ol>', idx, re.S).group(0)
bars = '<div class="inf-bars"><div class="inf-bt">Din 100 de lei mizați, ce rămâne după câte ture</div>'
for v, lab in re.findall(r'<span class="ascuns">(\d+)</span>.*?<small>(.*?)</small>', suta, re.S):
    bars += '<div class="inf-br"><span>%s</span><div><i style="width:%s%%"></i></div><b>%s</b></div>' % (lab, v, v)
bars += '</div>'
quest = re.findall(r'<legend>(.*?)</legend>', idx)
det = re.search(r'<details><summary>Cum ajunge la verdict</summary>(.*?)</details>', idx, re.S).group(1)
def sec(i): return [s for s in isec if s['id'] == i or s['title'].startswith(i)]
vs = [{'id': 'raspuns', 'title': 'Răspunsul, calculat pe meciuri reale', 'cls': ['auriu'], 'html': '<p>' + clean(intro.group(1)) + '</p>' + bars},
      {'id': 'cazul-tau', 'title': 'Cum îți calculează verdictul', 'cls': ['albastru'],
       'html': '<p>Pe site scrii cifrele aproximative și răspunzi la opt întrebări despre obiceiuri. Calculul se face în browser: nimic nu se trimite și nu se salvează.</p><ul>' + ''.join('<li>%s</li>' % q for q in quest) + '</ul><p class="nota">Întrebările descriu semne cunoscute ale pierderii controlului. Nu sunt un test clinic și nu pun un diagnostic.</p>' + clean(det)}]
vs += pack(sec('De ce știi pe cineva')) + pack(sec('Când e cazul'))
T.append({'id': 'verdict', 'title': 'Verdict', 'icon': 'fa-gavel', 'color': '34 211 255',
  'lead': 'Merită să mai pariezi? Răspunsul scurt, cum se calculează și când e cazul să te oprești.', 'sections': vs})

for pid, page, title, icon, col in [('capcane', 'capcane', 'Capcane', 'fa-triangle-exclamation', '255 142 80'),
                                     ('dovada', 'dovada', 'Dovada', 'fa-chart-line', '45 255 166'),
                                     ('tipuri', 'tipuri-de-pariuri', 'Tipuri de pariuri', 'fa-ticket', '128 166 255'),
                                     ('mentalitate', 'mentalitate', 'Mentalitate', 'fa-brain', '180 146 255')]:
    secs = sections(read(page))
    if page == 'dovada':   # ultimele secțiuni sunt subsolul paginii (aplicație, legal)
        keep = []
        for s in secs:
            if s['title'] in ('Merită sau nu', 'Cum funcționează', 'Legal') or s['title'].startswith('Aplicația'): continue
            keep.append(s)
        secs = keep
    T.append({'id': pid, 'title': title, 'icon': icon, 'color': col, 'lead': lead(page), 'sections': pack(secs)})

for t in T:
    for i, s in enumerate(t['sections']):
        if not s['id']: s['id'] = '%s-%d' % (t['id'], i)
# formularul „Și în cazul tău?” (cu toate câmpurile și întrebările) + scripturile lui, adaptate pentru aplicație
fm = re.search(r'<form id="verdict".*?</form>', idx, re.S).group(0) + re.search(r'<section[^>]*id="raspuns"[^>]*>.*?</section>', idx, re.S).group(0)
fm = re.sub(r'<svg.*?</svg>', '', fm, flags=re.S)
fm = re.sub(r'<noscript>.*?</noscript>', '', fm, flags=re.S)
fm = re.sub(r'\s(data-t|translate|aria-hidden)="[^"]*"', '', fm)
def flink(m):
    href, inner = m.group(1), m.group(2)
    if href.startswith(('http', 'tel:', 'mailto:')): return m.group(0)
    mm = re.match(r'/?([a-z\-]+)\.html', href)
    return '<a href="#" data-info="%s">%s</a>' % (LINKS[mm.group(1)], inner) if mm and mm.group(1) in LINKS else inner
fm = re.sub(r'<a [^>]*?href="([^"]*)"[^>]*>(.*?)</a>', flink, fm, flags=re.S)
fm = fm.replace('data-baza="/"', '')
js_form = 'window.RG_VERDICT_FORM = ' + json.dumps(fm, ensure_ascii=False) + ';\n'
vc = open(PUB + 'assets/calcul.js', encoding='utf-8').read()
vu = open(PUB + 'assets/verdict.js', encoding='utf-8').read()
vu = vu.replace("(() => {\n'use strict';", "window.rgVerdictInit = () => {\n'use strict';", 1)
assert vu.rstrip().endswith('})();'); vu = vu.rstrip()[:-5] + '};\n'
vu = vu.replace("if (!JSON.parse(localStorage.getItem('rgd_session') || 'null')) return null;", "", 1)
vu = vu.replace("document.querySelector('.hamb use').getAttribute('href').split('#')[0] + '#' + n", "'#' + n", 1)
vu = vu.replace("{ href: baza + 'bani-si-miza.html' }", "{ href: '#', 'data-info': 'bani' }", 1)
assert "rgVerdictInit" in vu and "'data-info': 'bani'" in vu and "rgd_session" not in vu
open(ROOT + '/app/src/main/assets/verdict-calc.js', 'w', encoding='utf-8', newline='\n').write(vc)
open(ROOT + '/app/src/main/assets/verdict-ui.js', 'w', encoding='utf-8', newline='\n').write('/* adaptat de tools/build-info.py din site (public/assets/verdict.js) */\n' + vu)
js = '/* generat de tools/build-info.py din paginile site-ului; nu se editează manual */\nwindow.RG_INFO = ' + json.dumps(T, ensure_ascii=False, separators=(',', ':')) + ';\n' + js_form
open(ROOT + '/app/src/main/assets/info-data.js', 'w', encoding='utf-8', newline='\n').write(js)
for t in T: print(t['id'], len(t['sections']), [s['title'][:28] for s in t['sections']][:3])
print(len(js))
