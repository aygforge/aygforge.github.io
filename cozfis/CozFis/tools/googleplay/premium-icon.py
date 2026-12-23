#!/usr/bin/env python3
"""CozFis Premium ürün simgesi: 64x64 piksel çizim, 8 kat büyütülür → store/GooglePlay/iap/cozfis_premium_512.png"""
import math, os
from PIL import Image
N = 64; OUT = '#2a160a'
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
im = Image.new('RGBA', (N, N)); px = im.load()
def put(x, y, c):
    if 0 <= x < N and 0 <= y < N: px[x, y] = rgb(c)
def inside(p, x, y):
    r = False; j = len(p) - 1
    for i in range(len(p)):
        (a, b), (c, d) = p[i], p[j]
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a: r = not r
        j = i
    return r
def outline(cells, w):
    for x, y in cells:
        for dx in range(-w, w + 1):
            for dy in range(-w, w + 1):
                if abs(dx) + abs(dy) <= w + (w > 1) and (x + dx, y + dy) not in cells: put(x + dx, y + dy, OUT)
# zemin: gece mavisi, yıldızdan yayılan ışınlar
CX, CY = 31.5, 31
bands = ['#1f5e7c', '#1c5670', '#194e67', '#17465d', '#143e53']
for y in range(N):
    for x in range(N):
        b = min(4, y * 5 // N); ray = int((math.atan2(y - CY, x - CX) + math.pi) / (2 * math.pi) * 20) % 2
        put(x, y, ['#2b7391', '#286a86', '#24617b', '#215870', '#1d4f65'][b] if ray else bands[b])
# altın yıldız: her kol açık ve koyu iki yüzlü
R, r = 25, 11.8; P = []
for i in range(10):
    a = -math.pi / 2 + i * math.pi / 5; q = R if i % 2 == 0 else r; P.append((CX + q * math.cos(a), CY + 1 + q * math.sin(a)))
C = (CX, CY + 1); star = {}
for y in range(N):
    for x in range(N):
        for i in range(10):
            if inside([C, P[i], P[(i + 1) % 10]], x + .01, y + .01):
                star[x, y] = ['#ffd84f', '#d98a22', '#f0ae34', '#c97a1c', '#e59a2a', '#d98a22', '#f7bf3e', '#e59a2a', '#fff0a0', '#ffe272'][i]
outline(set(star), 2)
for (x, y), c in star.items(): put(x, y, c)
# şimşek rozeti (enerji)
BX, BY, BR = 47, 47, 11.4
disc = {(x, y) for x in range(N) for y in range(N) if (x - BX) ** 2 + (y - BY) ** 2 <= BR ** 2}
outline(disc, 1)
for x, y in disc:
    d = math.hypot(x - BX, y - BY); put(x, y, ('#fff1cf' if y < BY else '#e2c58f') if d > BR - 2 else ('#2f9a68' if y < BY else '#25805a'))
bolt = ['....###', '...###.', '..###..', '.###...', '######.', '..####.', '..###..', '.###...', '.##....', '##.....', '#......']
cells = {(BX - 3 + i, BY - 5 + j) for j, row in enumerate(bolt) for i, ch in enumerate(row) if ch == '#'}
outline(cells, 1)
for x, y in cells: put(x, y, '#fff3a8' if y < BY - 1 else '#ffd84f')
# parıltılar
for x, y, s in [(10, 13, 2), (53, 12, 3), (9, 50, 2), (58, 33, 1), (24, 57, 1)]:
    for k in range(-s, s + 1): put(x + k, y, '#d8f0f2'); put(x, y + k, '#d8f0f2')
    put(x, y, '#ffffff')
# altın çerçeve (diğer ürün simgeleriyle aynı)
for i in range(N):
    for k in (0, 1, N - 2, N - 1): put(i, k, '#f2c14e'); put(k, i, '#f2c14e')
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
im.resize((512, 512), Image.NEAREST).save(os.path.join(root, 'store/GooglePlay/iap/cozfis_premium_512.png'), optimize=True)
