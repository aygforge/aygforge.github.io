#!/usr/bin/env python3
"""CozFis Winter Fest 2027 — Google Play promotional Lottie (1920x1080, 60 fps, 6 s seamless loop, no text)."""
import json, math, random, sys

W, H, FR, OP = 1920, 1080, 60, 360
random.seed(2027)
R = lambda v: int(round(v))


def hexc(h, a=1):
    h = h.lstrip('#'); return [round(int(h[i:i + 2], 16) / 255, 3) for i in (0, 2, 4)] + [a]


def st(v): return {"a": 0, "k": v}


def ease(): return {"i": {"x": [0.45], "y": [1]}, "o": {"x": [0.55], "y": [0]}}


def lin(): return {"i": {"x": [1], "y": [1]}, "o": {"x": [0], "y": [0]}}


def anim(kfs, e=ease):
    """kfs: list of (t, value) or (t, value, 'h'); last keyframe needs only t+s."""
    out = []
    for n, kf in enumerate(kfs):
        t, v = kf[0], kf[1]
        k = {"t": t, "s": v if isinstance(v, list) else [v]}
        if n < len(kfs) - 1:
            if len(kf) > 2 and kf[2] == 'h': k["h"] = 1
            else: k.update(e())
        out.append(k)
    return {"a": 1, "k": out}


def loop(period, vals, e=ease):
    """value cycling through vals once per period, repeated over the 360-frame loop (seamless)."""
    assert OP % period == 0
    kfs, n = [], len(vals)
    for c in range(OP // period):
        for i, v in enumerate(vals):
            kfs.append((round(c * period + i * period / n, 2), v))
    kfs.append((OP, vals[0]))
    return anim(kfs, e)


def tr(p=(0, 0), s=100, r=0, o=100, a=(0, 0)):
    f = lambda v: v if isinstance(v, dict) else st(v)
    return {"ty": "tr", "p": f(list(p) if isinstance(p, tuple) else p), "a": f(list(a)),
            "s": f([s, s] if isinstance(s, (int, float)) else s), "r": f(r), "o": f(o), "sk": st(0), "sa": st(0)}


def fill(c, o=100): return {"ty": "fl", "c": st(hexc(c)), "o": o if isinstance(o, dict) else st(o), "r": 1}


def stroke(c, w, o=100): return {"ty": "st", "c": st(hexc(c)), "o": st(o), "w": st(w), "lc": 2, "lj": 2}


def rect(x, y, w, h, r=0): return {"ty": "rc", "p": st([R(x + w / 2), R(y + h / 2)]), "s": st([R(w), R(h)]), "r": st(r), "d": 1}


def ell(cx, cy, w, h): return {"ty": "el", "p": st([R(cx), R(cy)]), "s": st([R(w), R(h)]), "d": 1}


def path_k(pts, closed=True, smooth=0.0):
    n = len(pts); ins, outs = [], []
    for i in range(n):
        if smooth and (closed or 0 < i < n - 1):
            p0, p2 = pts[(i - 1) % n], pts[(i + 1) % n]
            dx, dy = (p2[0] - p0[0]) * smooth, (p2[1] - p0[1]) * smooth
            ins.append([R(-dx), R(-dy)]); outs.append([R(dx), R(dy)])
        else: ins.append([0, 0]); outs.append([0, 0])
    return {"i": ins, "o": outs, "v": [[R(x), R(y)] for x, y in pts], "c": closed}


def shp(pts, closed=True, smooth=0.0): return {"ty": "sh", "ks": st(path_k(pts, closed, smooth)), "d": 1}


def grp(items, t=None, nm="g"): return {"ty": "gr", "nm": nm, "it": items + [t or tr()]}


LAYERS = []


def layer(nm, shapes, p=(0, 0), o=100, r=0, s=100, a=(0, 0)):
    f = lambda v: v if isinstance(v, dict) else st(v)
    LAYERS.append({"ddd": 0, "ty": 4, "nm": nm, "sr": 1, "ao": 0, "bm": 0, "ip": 0, "op": OP, "st": 0,
                   "ks": {"o": f(o), "r": f(r), "p": f(list(p) + [0] if isinstance(p, tuple) else p),
                          "a": f(list(a) + [0]), "s": f([s, s, 100] if isinstance(s, (int, float)) else s)},
                   "shapes": list(reversed(shapes))})


# ---------------- palette (from the game's winter art) ----------------
SKY_TOP, SKY_MID, SKY_LOW = '#10143a', '#232c6b', '#4a4f8f'
AUR1, AUR2 = '#4de0b0', '#7fd6ff'
GOLD, GOLD2, RED, GREEN, GREEN2, FROST, SNOW, ICE = '#ffc65a', '#ffe08a', '#d8323e', '#1f6b4a', '#2f8a5c', '#dff4ff', '#f4fbff', '#9fd3ea'

# 1. sky (gradient) — fills the whole 16:9 frame
LAYERS.append({"ddd": 0, "ty": 4, "nm": "sky", "sr": 1, "ao": 0, "bm": 0, "ip": 0, "op": OP, "st": 0,
               "ks": {"o": st(100), "r": st(0), "p": st([0, 0, 0]), "a": st([0, 0, 0]), "s": st([100, 100, 100])},
               "shapes": [grp([rect(0, 0, W, H), {"ty": "gf", "o": st(100), "r": 1, "t": 1, "s": st([960, 0]), "e": st([960, 820]),
                                                 "g": {"p": 3, "k": st(hexc(SKY_TOP)[:3] and [0, *hexc(SKY_TOP)[:3], 0.55, *hexc(SKY_MID)[:3], 1, *hexc(SKY_LOW)[:3]])}}])]})

# 2. stars — slow, gentle twinkle (no flashing)
stars = []
for i in range(34):
    x, y, s = random.uniform(20, W - 20), random.uniform(20, 560), random.choice([4, 4, 6, 8])
    per = 360; ph = random.random()
    lo, hi = 35, 100
    vals = [hi, lo] if ph < .5 else [lo, hi]
    stars.append(grp([rect(-s / 2, -s / 2, s, s), fill(FROST, loop(per, vals))], tr((R(x), R(y))), "star"))
layer("stars", stars)

# 4. aurora — two soft waving ribbons (shape morph loops over 6 s)
def ribbon(y0, amp, ph, thick):
    xs = list(range(-80, W + 161, 160))
    top = [(x, y0 + amp * math.sin(x / 300 + ph)) for x in xs]
    bot = [(x, y + thick + 20 * math.sin(x / 210 + ph)) for x, y in reversed(top)]
    return path_k(top + bot, True, 0.16)


for nm, y0, amp, th, col, op in (("aurora_a", 210, 60, 70, AUR1, 34), ("aurora_b", 280, 45, 46, AUR2, 26)):
    keys = [ribbon(y0, amp, ph, th) for ph in (0, 2.1, 4.2)]
    kfs = [(0, keys[0]), (120, keys[1]), (240, keys[2]), (360, keys[0])]
    sh = {"ty": "sh", "d": 1, "ks": anim([(t, [k]) for t, k in kfs])}
    for k in sh["ks"]["k"]: k["s"] = k["s"]  # shape keyframes take a list with one path
    layer(nm, [grp([sh, fill(col, op)])])

# 3. moon + glow
layer("moon", [grp([ell(0, 0, 300, 300), fill('#fff6c8', 10)]), grp([ell(0, 0, 220, 220), fill('#fff6c8', 14)]),
               grp([ell(0, 0, 150, 150), fill('#fff3b5')]), grp([ell(-22, -18, 26, 22), fill('#f1dc8f', 70)]),
               grp([ell(28, 22, 20, 18), fill('#f1dc8f', 70)])], p=(1560, 200))


# 5. mountains (static, layered)
def ridge(base, peaks, col, snow=None):
    pts = [(0, H)] + [(x, y) for x, y in peaks] + [(W, H)]
    items = [grp([shp(pts), fill(col)])]
    if snow:
        for x, y in peaks:
            if y < base - 60: items.append(grp([shp([(x - 42, y + 52), (x, y), (x + 42, y + 52), (x + 14, y + 40), (x, y + 56), (x - 16, y + 42)]), fill(snow)]))
    return items


far = [(0, 640), (150, 520), (300, 600), (470, 470), (640, 590), (820, 500), (980, 610), (1160, 450), (1340, 590), (1500, 500), (1680, 600), (1820, 520), (1920, 590)]
layer("mountains_far", ridge(640, far, '#3b4a86', '#c9d6f2'))
near = [(0, 720), (120, 660), (260, 700), (420, 630), (600, 700), (760, 650), (930, 710), (1100, 640), (1280, 700), (1460, 650), (1640, 710), (1800, 660), (1920, 700)]
layer("mountains_near", ridge(720, near, '#2c3a6d'))

# 6. pine forest line
pines = []
for i in range(20):
    x = 40 + i * 98 + random.uniform(-12, 12); h = random.uniform(90, 150); y = 770
    pines.append(grp([shp([(x - h * .33, y), (x, y - h), (x + h * .33, y)]), fill('#1a4a46')]))
    pines.append(grp([shp([(x - h * .16, y - h * .5), (x, y - h), (x + h * .16, y - h * .5)]), fill('#dbeefc', 80)]))
layer("pines", pines)

# 7. frozen bay water + shimmer
water = [grp([rect(0, 770, W, 310), {"ty": "gf", "o": st(100), "r": 1, "t": 1, "s": st([960, 770]), "e": st([960, 1080]),
                                     "g": {"p": 2, "k": st([0, *hexc('#3e7fa8')[:3], 1, *hexc('#1c3f66')[:3]])}}])]
for i in range(14):
    y = 800 + i * 19; x = random.uniform(80, 1700); w = random.uniform(60, 180)
    water.append(grp([rect(-w / 2, -2, w, 4), fill(ICE, loop(random.choice([120, 180]), [70, 20]))],
                     tr(loop(random.choice([180, 360]), [[R(x), y], [R(x + 30), y]]), 100), "shimmer"))
layer("water", water)

# moon reflection
layer("moon_reflection", [grp([rect(-60, 0, 120, 6), fill('#fff3b5', 60)], tr((0, 0))), grp([rect(-40, 16, 80, 6), fill('#fff3b5', 45)]),
                          grp([rect(-26, 32, 52, 6), fill('#fff3b5', 30)])], p=(1560, 800), s=loop(120, [[100, 100, 100], [118, 100, 100]]))


# 8. jumping event fish (lantern fish & aurora fish) + splash rings
def fish_shape(body, belly, fin, glow=None, L=120):
    h = L * .42; it = []
    if glow: it.append(grp([ell(0, 0, L * 1.25, L * .7), fill(glow, 16)]))
    it += [grp([shp([(-L * .45, 0), (-L * .78, -h * .62), (-L * .7, 0), (-L * .78, h * .62)]), fill(fin)]),
           grp([shp([(-L * .05, -h * .45), (L * .15, -h * .9), (L * .22, -h * .4)]), fill(fin)]),
           grp([ell(0, 0, L, h), fill(body)]), grp([ell(L * .05, h * .16, L * .7, h * .42), fill(belly)]),
           grp([ell(L * .3, -h * .08, 12, 12), fill('#1a1426')]), grp([ell(L * .32, -h * .12, 4, 4), fill('#ffffff')])]
    return it


def jump(nm, x0, x1, ypeak, t0, t1, shape_items, waterline=842):
    # parabola sampled every 6 frames; visible only during the jump
    pos, rot = [(0, [x0, waterline + 40], 'h')], [(0, -40, 'h')]
    n = int((t1 - t0) / 6)
    for i in range(n + 1):
        u = i / n; t = round(t0 + (t1 - t0) * u)
        x = x0 + (x1 - x0) * u; y = waterline + 40 - 4 * (waterline + 40 - ypeak) * u * (1 - u)
        pos.append((t, [R(x), R(y)])); rot.append((t, R(-40 + 80 * u)))
    pos.append((OP, [x1, waterline + 40])); rot.append((OP, 40))
    op = anim([(0, 0, 'h'), (t0, 100, 'h'), (t1, 0, 'h'), (OP, 0)])
    LAYERS.append({"ddd": 0, "ty": 4, "nm": nm, "sr": 1, "ao": 0, "bm": 0, "ip": 0, "op": OP, "st": 0,
                   "ks": {"o": op, "r": anim(rot, lin), "p": anim(pos, lin), "a": st([0, 0, 0]), "s": st([100, 100, 100])},
                   "shapes": list(reversed(shape_items))})
    for k, (sx, tt) in enumerate(((x0, t0), (x1, t1))):
        ring = grp([ell(0, 0, 140, 34), stroke(FROST, 6)], tr((sx, waterline + 6)))
        LAYERS.append({"ddd": 0, "ty": 4, "nm": nm + "_splash%d" % k, "sr": 1, "ao": 0, "bm": 0, "ip": 0, "op": OP, "st": 0,
                       "ks": {"o": anim([(0, 0, 'h'), (tt, 90), (tt + 40, 0, 'h'), (OP, 0)], lin), "r": st(0), "p": st([0, 0, 0]), "a": st([0, 0, 0]),
                              "s": anim([(0, [40, 40, 100], 'h'), (tt, [40, 40, 100]), (tt + 40, [150, 150, 100], 'h'), (OP, [40, 40, 100])], lin)},
                       "shapes": [ring]})
        # translate anchor so scaling happens around the ring centre
        LAYERS[-1]["ks"]["p"] = st([sx, waterline + 6, 0]); LAYERS[-1]["shapes"] = [grp([ell(0, 0, 140, 34), stroke(FROST, 6)])]


jump("lantern_fish", 1060, 1290, 560, 70, 160, fish_shape('#f29a2e', GOLD2, '#c8582a', GOLD, 130))
jump("aurora_fish", 1640, 1420, 620, 220, 300, [grp([g], tr(s=[-100, 100])) for g in fish_shape('#5fd6c4', '#c9fff2', '#7a6cf0', AUR1, 110)])

# 9. holiday boat bobbing on the bay
boat = [grp([shp([(-170, -10), (170, -10), (130, 52), (-140, 52)]), fill('#b8323a')]),
        grp([rect(-170, -18, 340, 12), fill('#f1e3c6')]),
        grp([rect(-70, -96, 120, 80), fill('#f4ead2')]), grp([rect(-80, -110, 140, 18), fill(RED)]),
        grp([rect(-52, -80, 30, 28), fill('#ffd77a')]), grp([rect(-6, -80, 30, 28), fill('#ffd77a')]),
        grp([rect(80, -200, 8, 190), fill('#5a3b2a')]),
        grp([shp([(80, -100), (-40, -170), (80, -260)], False, .2), stroke('#3a2a2a', 3)])]
for i, (bx, by) in enumerate([(70, -100), (30, -128), (-10, -152), (40, -228), (60, -244)]):
    boat.append(grp([ell(bx, by, 16, 16), fill([GOLD, RED, '#7fe0c8'][i % 3], loop(180, [100, 55] if i % 2 else [55, 100]))]))
for x in (-120, -60, 0, 60, 120): boat.append(grp([ell(x, 20, 18, 18), fill(GOLD2)]))
layer("boat", boat, p=loop(180, [[1460, 868], [1460, 880]]), r=loop(180, [-2.5, 2.5]))
layer("boat_reflection", [grp([rect(-150, 0, 300, 10), fill('#b8323a', 30)]), grp([rect(-110, 18, 220, 8), fill(GOLD, 20)])],
      p=(1460, 940), s=loop(180, [[100, 100, 100], [108, 100, 100]]))

# 10. snowy shore (foreground land) with lamp posts, tree, snowman and gifts
shore = [(0, 1080), (0, 800), (180, 790), (420, 808), (640, 820), (860, 830), (980, 850), (1060, 900), (1110, 1080)]
layer("shore", [grp([shp(shore, True, .12), fill('#e8f3fb')]),
                grp([shp([(0, 1080), (0, 900), (300, 890), (620, 910), (900, 950), (1040, 1080)], True, .12), fill(SNOW)]),
                grp([shp([(980, 850), (1060, 900), (1110, 1080), (1150, 1080), (1090, 890), (1010, 846)], True, .1), fill('#bcd9ea')])])

# string lights between two lamp posts across the shore
posts = [(180, 790), (900, 834)]
lights = []
for (px, py) in posts:
    lights += [grp([rect(px - 7, py - 230, 14, 230), fill('#2b2440')]), grp([rect(px - 26, py - 270, 52, 44, 6), fill('#2b2440')]),
               grp([rect(px - 18, py - 262, 36, 30, 4), fill(GOLD2, loop(120, [100, 80]))]), grp([ell(px, py - 248, 110, 110), fill(GOLD, loop(120, [16, 8]))])]
(ax, ay), (bx, by) = (posts[0][0], posts[0][1] - 236), (posts[1][0], posts[1][1] - 236)
cable = [(ax + (bx - ax) * u, ay + (by - ay) * u + 110 * math.sin(math.pi * u)) for u in [i / 12 for i in range(13)]]
lights.append(grp([shp(cable, False, .16), stroke('#2b2440', 4)]))
cols = [RED, GOLD, '#7fe0c8', '#9bb7ff']
for i, (cx, cy) in enumerate(cable[1:-1]):
    lights.append(grp([ell(cx, cy + 12, 18, 22), fill(cols[i % 4], loop(120, [100, 45] if i % 2 else [45, 100]))]))
layer("string_lights", lights)

# christmas tree (centre-left, inside the safe area)
TX, TY = 560, 826
tree = [grp([rect(TX - 22, TY - 40, 44, 50), fill('#6a3f2a')])]
for i, (w, top, bot) in enumerate([(380, 520, 830 - 40), (320, 420, 650), (250, 330, 540), (180, 260, 430)]):
    tree.append(grp([shp([(TX - w / 2, bot), (TX, top), (TX + w / 2, bot)]), fill(GREEN if i % 2 == 0 else GREEN2)]))
    tree.append(grp([shp([(TX - w / 2, bot), (TX - w / 2 + 40, bot - 18), (TX + w / 2 - 40, bot - 18), (TX + w / 2, bot), (TX + w / 2 - 60, bot + 10), (TX - w / 2 + 60, bot + 10)]), fill(SNOW, 85)]))
orn = [(TX - 120, 760), (TX - 40, 730), (TX + 60, 750), (TX + 130, 770), (TX - 90, 640), (TX + 10, 610), (TX + 95, 650), (TX - 60, 530), (TX + 50, 520), (TX - 20, 440), (TX + 30, 470), (TX - 140, 700), (TX + 150, 715)]
for i, (ox, oy) in enumerate(orn):
    tree.append(grp([ell(ox, oy, 26, 26), fill(cols[i % 4], loop(180, [100, 60] if i % 3 else [60, 100]))]))
# garland
g = [(TX - 150, 700), (TX - 40, 680), (TX + 90, 640), (TX + 150, 615)]
tree.append(grp([shp(g, False, .25), stroke(GOLD2, 6, 80)]))
layer("tree", tree)


def star_pts(cx, cy, r1, r2, n=5):
    return [(cx + (r1 if i % 2 == 0 else r2) * math.sin(math.pi * i / n), cy - (r1 if i % 2 == 0 else r2) * math.cos(math.pi * i / n)) for i in range(2 * n)]


layer("tree_star", [grp([ell(0, 0, 170, 170), fill(GOLD, loop(120, [22, 10]))]), grp([shp(star_pts(0, 0, 58, 24)), fill(GOLD)]),
                    grp([shp(star_pts(0, -4, 30, 12)), fill(GOLD2)])],
      p=(TX, 250), s=loop(120, [[100, 100, 100], [110, 110, 100]]), r=loop(360, [-4, 4]))

# gifts under the tree
gifts = []
for gx, gy, w, h, c, rb in [(TX - 200, 800, 84, 66, RED, GOLD), (TX + 110, 806, 70, 58, '#2f6fb8', SNOW), (TX + 190, 814, 56, 48, GOLD, RED), (TX - 100, 818, 60, 46, '#6c3fb0', GOLD2)]:
    gifts += [grp([rect(gx, gy, w, h), fill(c)]), grp([rect(gx + w / 2 - 6, gy, 12, h), fill(rb)]), grp([rect(gx, gy + h * .35, w, 10), fill(rb)]),
              grp([ell(gx + w / 2 - 12, gy - 8, 24, 16), fill(rb)]), grp([ell(gx + w / 2 + 12, gy - 8, 24, 16), fill(rb)])]
layer("gifts", gifts)

# snowman
SX, SY = 300, 900
layer("snowman", [grp([ell(SX, SY, 150, 130), fill(SNOW), stroke("#9dbfd6", 6)]), grp([ell(SX, SY - 110, 110, 100), fill(SNOW), stroke("#9dbfd6", 6)]), grp([ell(SX, SY - 196, 80, 76), fill(SNOW), stroke("#9dbfd6", 6)]),
                  grp([rect(SX - 48, SY - 238, 96, 12), fill('#1a1426')]), grp([rect(SX - 30, SY - 296, 60, 60), fill('#1a1426')]), grp([rect(SX - 30, SY - 252, 60, 10), fill(RED)]),
                  grp([ell(SX - 14, SY - 200, 10, 10), fill('#1a1426')]), grp([ell(SX + 14, SY - 200, 10, 10), fill('#1a1426')]),
                  grp([shp([(SX, SY - 190), (SX + 40, SY - 180), (SX, SY - 176)]), fill('#ff8a2a')]),
                  grp([rect(SX - 50, SY - 160, 100, 18), fill(RED)]), grp([rect(SX + 18, SY - 150, 18, 46), fill(RED)]),
                  grp([ell(SX, SY - 120, 12, 12), fill('#1a1426')]), grp([ell(SX, SY - 90, 12, 12), fill('#1a1426')])],
      r=loop(180, [-1.5, 1.5]), a=(SX, SY + 60), p=(SX, SY + 60))

# 11. snowfall — 60 flakes, each falls a whole number of times per loop (seamless)
flakes = []
for i in range(44):
    size = random.choice([6, 8, 8, 10, 12]); D = random.choice([180, 360]); ph = random.random()
    x = random.uniform(10, W - 10); y0, y1 = -30, H + 30
    yat = lambda t: y0 + (y1 - y0) * (((t / D) + ph) % 1)
    kfs = [(0, [R(x), R(yat(0))])]
    t = 0
    while True:
        tw = (1 - ph) * D + t // D * D if False else None
        break
    # wrap times inside [0, OP)
    wraps = sorted({round(((1 - ph) * D + k * D) % OP, 1) for k in range(OP // D)})
    for tw in wraps:
        if 0 < tw < OP - 1:
            kfs.append((tw, [R(x), y1], 'h')); kfs.append((tw + 0.5, [R(x), y0]))
    kfs.append((OP, [R(x), R(yat(OP))]))
    # make the hold flags & ordering consistent
    kfs.sort(key=lambda k: k[0])
    sway = loop(180, [[-18, 0], [18, 0]])
    flakes.append({"ty": "gr", "nm": "flake", "it": [
        {"ty": "gr", "nm": "f", "it": [rect(-size / 2, -size / 2, size, size), fill(SNOW, 90 if size > 8 else 70), tr(sway)]},
        tr(anim(kfs, lin))]})
layer("snow", flakes)

doc = {"v": "5.7.4", "fr": FR, "ip": 0, "op": OP, "w": W, "h": H, "nm": "CozFis Winter Fest 2027 promo", "ddd": 0, "assets": [], "markers": [],
       "layers": []}
for i, L in enumerate(reversed(LAYERS)): L["ind"] = i + 1; doc["layers"].append(L)
out = sys.argv[1] if len(sys.argv) > 1 else 'winterfest.json'
s = json.dumps(doc, separators=(',', ':'))
open(out, 'w').write(s)
print(out, len(s.encode()) // 1024, 'KB', len(LAYERS), 'layers')
