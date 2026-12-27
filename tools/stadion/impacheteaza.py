"""impacheteaza.py — randările stadionului devin fișierele site-ului: python tools/stadion/impacheteaza.py <d|m> [teren fire date departe cer]
   d = ecran lat, m = telefon; fără listă se fac toate, în afară de cer. Citește din dosarul de lucru (vezi lansator.mjs) și scrie în public/assets/scena.
   masti/ = cât întunecă umbra mingii (teren, firele din față) și unde se văd panourile LED."""
import sys, json, os, tempfile
from PIL import Image, ImageEnhance, ImageFilter
AICI = os.path.dirname(os.path.abspath(__file__)); IES = os.path.join(tempfile.gettempdir(), 'rgdbet-stadion'); OUT = os.path.join(AICI, '..', '..', 'public', 'assets', 'scena')
nm = sys.argv[1]; l, r, t, b = (1500, 680, 600, 410) if nm == 'd' else (460, 460, 1250, 330)
P = lambda n: Image.open(os.path.join(IES, n + '.png'))
def grade(im):   # noapte: puțin mai rece și mai puțin saturat
    a = im.getchannel('A') if im.mode == 'RGBA' else None
    x = ImageEnhance.Color(im.convert('RGB')).enhance(.90); R, G, B = x.split()
    x = Image.merge('RGB', (R.point(lambda v: v * .94), G.point(lambda v: v * .93), B.point(lambda v: min(255, v + 3)))); x = ImageEnhance.Contrast(x).enhance(1.06)
    if a: x = x.convert('RGBA'); x.putalpha(a)
    return x
CER = sys.argv[2:]
def save(im, n, q):
    if CER and n.split('-')[-1] not in CER: return
    f = os.path.join(OUT, n); im.save(f + '.avif', quality=q[0], speed=6, subsampling='4:2:0'); im.save(f + '.webp', quality=q[1], method=6, **({'alpha_quality': 80} if im.mode == 'RGBA' else {}))
    print(n, im.size, *[f'{x} {os.path.getsize(f + "." + x) // 1024} KB' for x in ('avif', 'webp')])
def crop(im, sus, jos): k = im.width / (l + r); return im.crop((0, round((t - sus) * k), im.width, round((t + jos) * k)))
def fundal(im):   # tot ce e dincolo de gazon e neclar: se șterge și urma fină a plasei
    k = im.width / (l + r); y0, y1 = round((t - 96) * k), round((t - 80) * k); m = Image.new('L', (1, im.height), 0)
    for y in range(im.height): m.putpixel((0, y), max(0, min(255, round(255 * (y1 - y) / (y1 - y0)))))
    return Image.composite(im.filter(ImageFilter.GaussianBlur(3.2 * k)), im, m.resize(im.size))
save(fundal(grade(P(nm + '-minge').convert('RGB'))), nm + '-teren', (56, 74))
save(crop(grade(P(nm + '-fire')), -100, b), nm + '-fire', (54, 72))
M = lambda n: Image.open(os.path.join(AICI, 'masti', f'{nm}-{n}.png')).getchannel('R')
save(Image.merge('RGB', (M('rplate'), M('rfg'), M('led').filter(ImageFilter.GaussianBlur(2.2)))), nm + '-date', (60, 78))
save(crop(grade(P(nm + '-poarta').convert('RGB')), t, 190), nm + '-departe', (56, 74))
if 'cer' in CER: save(P('cer').convert('RGB'), 'cer', (74, 88))
f = os.path.join(OUT, 'scena.json'); m = json.load(open(f)); m[nm] = {'teren': [l, r, t, b], 'fire': [l, r, -100, b], 'departe': [l, r, t, 190]}; json.dump(m, open(f, 'w'), separators=(',', ':')); print(m)
