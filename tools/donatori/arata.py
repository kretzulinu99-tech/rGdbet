# arata.py — adună cele trei straturi ca în pagină, pentru o privire rapidă: python arata.py <dosar> <ieșire.png> [fond stânga dreapta]
import sys, os
from PIL import Image
D, w = sys.argv[1], [float(x) for x in sys.argv[3:6]] or [1, 1, 1]
s = [Image.open(os.path.join(D, f'podium-{n}.png')).convert('RGB') for n in ('fond', 'stanga', 'dreapta')]
sq = [[4 * k * (i / 255) ** 2 for i in range(256)] for k in w]
def ton(v): return round(255 * min(1, (v * (v * 2.51 + .03)) / (v * (v * 2.43 + .59) + .14)) ** (1 / 2.2))
T = [ton(i / 1000) for i in range(12001)]
a, b, c = (x.tobytes() for x in s)
Image.frombytes('RGB', s[0].size, bytes(T[min(12000, int((sq[0][p] + sq[1][q] + sq[2][r]) * 1000))] for p, q, r in zip(a, b, c))).save(sys.argv[2])
