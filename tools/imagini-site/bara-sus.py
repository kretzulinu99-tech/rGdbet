"""bara-sus.py — grinda de aluminiu din capul paginii (public/assets/bara-sus.webp): python tools/imagini-site/bara-sus.py
   640 × 72 px pe ecran, desenată de două ori mai mare; se repetă pe orizontală. Metal periat, muchii teșite, îmbinări cu șuruburi, lumina nocturnei de sus."""
import math, os, random
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'bara-sus.webp')
W, H = 1280, 144; R = random.Random(7); g = lambda d, s: math.exp(-(d / s) ** 2); lim = lambda a, b, c: max(a, min(b, c))
def fir(n):   # o zgârietură: valori rare, unite lin, fără cusătură la repetare
    p = [R.gauss(0, 1) for _ in range(n)]; o = []
    for x in range(W): t = x * n / W; i = int(t); f = t - i; f = f * f * (3 - 2 * f); o.append(p[i] * (1 - f) + p[(i + 1) % n] * f)
    return o
im = Image.new('RGB', (W, H)); px = im.load(); lat = [math.cos(2 * math.pi * x / W) for x in range(W)]
for y in range(H):
    v = y / H; a, b = fir(3), fir(11); baza = .150 - .085 * v + .05 * g(v - .16, .13)                          # lumina de sus se stinge spre buza de jos
    canal = .10 * g(y - 6, 2.5) - .10 * g(y - 11, 1.5) + .10 * g(y - 13.5, 1) - .08 * g(y - H + 17, 1.5) + .15 * g(y - H + 14.5, 1) - .05 * g(y - H + 5, 4)
    for x in range(W):
        L = baza * (1 + .06 * a[x] + .035 * b[x]) * (1 + .16 * lat[x]) + .62 * g(y - 2, 1.6) * (.72 + .28 * lat[x]) + canal
        L = max(L, .008); d = (x + 320) % 640 - 320                                                            # îmbinările bucăților de grindă, din 320 în 320 px
        if abs(d) < 40:
            L = L * (1 - .85 * g(d, 1.5)) + .10 * g(d - 3, 1.1) * (1 - v)
            for sx in (-20, 20):
                for cy in (30, H - 34):
                    e, f = d - sx, y - cy; q = math.hypot(e, f)
                    if q > 20: continue
                    L *= 1 - .60 * g(max(math.hypot(e, f - 3) - 7, 0), 3.2); m = lim(0, 1, 7.6 - q)
                    if m:
                        nx, ny = e / 8, f / 8; l = .15 + .20 * lim(-.5, 1, -ny * .9 - nx * .35) + .5 * math.exp(-((nx + .28) ** 2 + (ny + .42) ** 2) / .045); u = .5 + sx * .07 + cy * .03
                        if abs(e * math.sin(u) - f * math.cos(u)) < 1.15: l = .025
                        L = L * (1 - m) + l * (1 - .5 * lim(0, 1, (q - 5.8) / 1.8)) * m
        z = R.random() - .5; px[x, y] = tuple(int(lim(0, 255, min(1, L * k) ** (1 / 2.2) * 255 + z + .5)) for k in (.86, .95, 1.10))
im.save(OUT, quality=86, method=6); print(im.size, os.path.getsize(OUT), 'B')
