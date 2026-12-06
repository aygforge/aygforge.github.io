# All scenes of the Juliane Koepcke short. Times are video seconds.
import math
from engine import *
from props import *

CX, CY = W / 2, H / 2


def shake(t, amp, f=1.0):
    return (math.sin(t * 37 * f) * 0.6 + math.sin(t * 23.3 * f + 1) * 0.4) * amp, (math.sin(t * 31 * f + 2) * 0.6 + math.sin(t * 19.7 * f) * 0.4) * amp


def bg(p, col):
    p.c.clear(C(col))


def sky_grad(p, top, bot):
    p.gradient_rect(-W, -H, W * 3, H * 3, [top, top, bot, bot], [0, 0.33, 0.66, 1])


# ======================================================================= CABIN
def mom_seated(p, x, y, s, look=(0, 0), k=0, arms='lap'):
    # reuse the seated figure, darker short hair, no glasses
    r = 40 * s
    for side in (-1, 1):
        lx = x + side * r * 0.42
        p.shape([(lx - r * 0.25, y), (lx + r * 0.25, y), (lx + r * 0.22, y + r * 1.9), (lx - r * 0.2, y + r * 1.9)], 'storm2', 'navy', 3.2, smooth=False, k=k + side)
    p.shape([(x - r * 0.8, y - r * 2.0), (x + r * 0.8, y - r * 2.0), (x + r * 0.95, y + r * 0.55), (x - r * 0.95, y + r * 0.55)], 'purple', 'navy', 3.6, k=k + 3)
    for side in (-1, 1):
        sx = x + side * r * 0.85
        if arms == 'grip':
            pts = [(sx, y - r * 1.9), (sx + side * r * 0.55, y - r * 0.9), (sx + side * r * 0.75, y - r * 0.1)]
        else:
            pts = [(sx, y - r * 1.9), (sx + side * r * 0.25, y - r * 0.8), (x + side * r * 0.35, y + r * 0.1)]
        p.line(pts, 'navy', r * 0.38, k=k + 5 + side)
        p.line(pts, 'purple', r * 0.27, k=k + 7 + side)
        p.circle(pts[-1][0], pts[-1][1], r * 0.15, 'skin', 'navy', 2.6, k=k + 9 + side)
    p.rect(x - r * 0.18, y - r * 2.3, r * 0.36, r * 0.4, 'skin', None, 0, k=k + 10)
    hx, hy = x, y - r * 3.05
    p.ellipse(hx, hy + r * 0.05, r * 0.86, r * 0.98, 'skin', 'navy', 3.5, k=k + 11)
    p.shape([(hx - r * 0.98, hy + r * 0.35), (hx - r * 0.9, hy - r * 0.7), (hx, hy - r * 1.12), (hx + r * 0.9, hy - r * 0.7),
             (hx + r * 0.98, hy + r * 0.35), (hx + r * 0.7, hy - r * 0.35), (hx, hy - r * 0.55), (hx - r * 0.7, hy - r * 0.35)], 'mom_hair', 'navy', 3.4, k=k + 12)
    for side in (-1, 1):
        p.ellipse(hx + side * r * 0.32 + look[0] * r * 0.06, hy + r * 0.05 + look[1] * r * 0.06, r * 0.08, r * 0.11, 'navy', None, 0, k=k + 13 + side)
    p.line([(hx - r * 0.12, hy + r * 0.55), (hx + r * 0.12, hy + r * 0.54)], 'navy', 3, k=k + 16)
    p.shape([(x - r * 1.15, y - r * 0.1), (x + r * 1.15, y - r * 0.1), (x + r * 1.15, y + r * 0.2), (x - r * 1.15, y + r * 0.2)], 'storm2', 'navy', 3, smooth=False, k=k + 17)


def window_view(p, t, storm=1.0, wing=False, flash=0.0, bright=0.0):
    # contents of the cabin window in local coords centred at (0,0), roughly 300x400
    top = 'storm2' if storm > 0.5 else 'sky'
    p.gradient_rect(-260, -300, 520, 600, [top, 'storm3' if storm > 0.5 else 'sky2'])
    for i in range(4):
        cx = ((i * 190 - t * 260) % 760) - 380
        cloud(p, cx, -120 + i * 70, 110, col='storm' if storm > 0.5 else 'white', k=i * 9, line=None, alpha=0.9)
    if wing:
        p.shape([(-260, 110), (230, 40), (260, 70), (-260, 200)], 'stormlight', 'navy', 4, k=300)
        p.shape([(-60, 60), (60, 45), (70, 95), (-60, 115)], 'white', 'navy', 3.5, k=301)
        p.line([(72, 30), (74, 110)], 'navy', 3, alpha=0.5, k=302)
    rain(p, t, -260, -300, 520, 600, n=40, angle=0.6, length=45, alpha=0.5 * storm, col='white', k=5, speed=1900)
    if flash > 0:
        p.wash('flash', flash * 0.45)


def cabin(p, t, storm=1.0, shake_amp=0.0, zoom=1.0, zc=(CX, CY), flash=0.0, wing=False, look=(0.6, -0.2),
          grip=False, bolt=0.0, mood='neutral'):
    bg(p, 'cream2')
    sx, sy = shake(t, shake_amp)
    p.push(zc[0] + sx, zc[1] + sy, s=zoom)
    p.push(-zc[0], -zc[1])
    # wall
    p.gradient_rect(0, 0, W, H, ['cream', 'cream2'])
    # overhead bins
    p.shape([(-40, 380), (1120, 380), (1120, 600), (-40, 640)], 'stormlight', 'navy', 4.5, smooth=False, k=1)
    p.line([(-40, 560), (1120, 540)], 'navy', 3, k=2, alpha=0.6)
    for i in range(3):
        bx = 150 + i * 330
        p.line([(bx, 400), (bx + 10, 620)], 'navy', 3, alpha=0.5, k=3 + i)
    # bags inside bins jiggling (visible through gap)
    jig = math.sin(t * 14) * 5 * shake_amp / 6
    p.rect(260 + jig, 545 + abs(jig) * 0.3, 120, 40, 'brown', 'navy', 3, k=8)
    p.rect(640 - jig, 540, 90, 46, 'red', 'navy', 3, k=9, alpha=0.9)
    # window
    wx, wy = 800, 930
    wpath = p.smooth_path([(wx - 120, wy - 200), (wx + 120, wy - 200), (wx + 140, wy), (wx + 120, wy + 200), (wx - 120, wy + 200), (wx - 140, wy)], True)
    p.c.save(); p.c.clipPath(wpath, skia.ClipOp.kIntersect, True)
    p.push(wx, wy)
    window_view(p, t, storm=storm, wing=wing, flash=flash)
    if bolt > 0:
        lightning(p, -40, -300, 120, 70, k=77, alpha=bolt)
    p.pop()
    p.c.restore()
    p.shape([(wx - 120, wy - 200), (wx + 120, wy - 200), (wx + 140, wy), (wx + 120, wy + 200), (wx - 120, wy + 200), (wx - 140, wy)],
            None, 'navy', 7, k=11)
    p.shape([(wx - 150, wy - 230), (wx + 150, wy - 230), (wx + 175, wy), (wx + 150, wy + 230), (wx - 150, wy + 230), (wx - 175, wy)],
            None, 'storm', 5, k=12, alpha=0.7)
    # seats backs behind the two
    for i, x in enumerate((300, 600)):
        p.shape([(x - 150, 860), (x + 150, 860), (x + 140, 1520), (x - 140, 1520)], 'seat', 'navy', 4.5, k=20 + i)
        p.shape([(x - 120, 850), (x + 120, 850), (x + 112, 960), (x - 112, 960)], 'white', 'navy', 3, k=22 + i)
    mom_seated(p, 300, 1380, 2.3, look=(0.5, 0), k=40, arms='grip' if grip else 'lap')
    juliane_seated(p, 600, 1380, 2.3, look=look, k=60, arms='grip' if grip else 'lap', mood=mood)
    # seat in front (foreground)
    p.shape([(-60, 1560), (1140, 1560), (1140, 1990), (-60, 1990)], 'seat2', 'navy', 5, smooth=False, k=80)
    p.shape([(-60, 1560), (1140, 1560), (1140, 1600), (-60, 1600)], 'seat', 'navy', 4, smooth=False, k=81)
    p.pop(); p.pop()
    if flash > 0:
        p.wash('flash', flash * 0.3)


# ======================================================================= SKY / FALL
def amazon_oblique(p, y_h, y_b, t, k=0, haze=0.5, rows=22, river=True):
    p.gradient_rect(-200, y_h - 30, W + 400, y_b - y_h + 400, ['emerald', 'deep'])
    rv = []
    for j in range(rows + 1):
        u = (j / rows)
        y = y_h + (y_b - y_h) * u ** 1.7
        rx = CX + math.sin(u * 5.0 + 0.7) * 300 * (0.3 + u)
        rw = 6 + 120 * u ** 1.5
        rv.append((rx, y, rw))
    if river:
        path_l = [(x - w, y) for x, y, w in rv]
        path_r = [(x + w, y) for x, y, w in rv][::-1]
        p.shape(path_l + path_r, 'river', None, 0, k=k + 1)
    for j in range(rows + 1):
        u = j / rows
        y = y_h + (y_b - y_h) * u ** 1.7
        r = 6 + 95 * u ** 1.6
        n = int((W + 200) / (r * 1.5)) + 1
        rx, _, rw = rv[j]
        for i in range(n):
            x = -100 + i * r * 1.5 + hnoise(i, j, k) * r * 0.4 + (j % 2) * r * 0.7
            if river and abs(x - rx) < rw + r * 0.5:
                continue
            sh = int(abs(hnoise(i, j, k + 3)) * 4)
            if r < 18:
                p.circle(x, y, r, ['green', 'emerald', 'moss', 'green2'][sh], None, 0, k=i + j * 50, alpha=0.9)
            else:
                tree_crown(p, x, y, r, k=i * 7 + j * 131, shade=sh, t=t, line_w=1.5 + 2.5 * u)
    # atmospheric haze at horizon
    p.gradient_rect(-200, y_h - 60, W + 400, (y_b - y_h) * 0.5, [C('sky2', int(255 * haze)), C('sky2', 0)])


def sc_fall_hook(p, t):
    # 0.55 -> 6.7
    u = t
    sky_grad(p, 'storm3', 'sky2')
    # camera: seat row large -> tiny near top; Amazon appears below
    z = lerp(1.0, 0.22, ease(seg(u, 0.75, 2.5)))
    sy = lerp(CY + 150, 470, ease(seg(u, 0.75, 2.5)))
    # clouds rushing upward
    for i in range(7):
        cy = ((i * 330 - u * 900 * (1.3 - z)) % 2600) - 300
        cloud(p, (i * 397) % W, cy, 120 + (i % 3) * 40, col='white', k=i * 11, line='storm', alpha=0.55)
    # Amazon below (rises into view)
    yh = lerp(2300, 1180, easeout(seg(u, 0.9, 2.4)))
    # final plunge toward canopy
    plunge = easein(seg(u, 5.6, 6.7))
    yh -= plunge * 1100
    amazon_oblique(p, yh, yh + 900 + plunge * 400, t, k=3, haze=0.6)
    # distance marker
    lab = seg(u, 2.6, 2.9) * (1 - seg(u, 5.6, 5.9))
    if lab > 0:
        x = 840
        y0, y1 = sy + 90 * z + 20, yh - 10
        for i in range(int((y1 - y0) / 28)):
            p.line([(x, y0 + i * 28), (x, y0 + i * 28 + 14)], 'navy', 4, alpha=lab * 0.8, jit=0.5, smooth=False)
        p.line([(x - 18, y0), (x + 18, y0)], 'navy', 4, alpha=lab)
        p.line([(x - 18, y1), (x + 18, y1)], 'navy', 4, alpha=lab)
        p.text('≈ 3.000 m', x - 20, (y0 + y1) / 2 + 20, 64, 'navy', bold=True, align='right', alpha=lab)
    rot = u * 0.9
    seat_row(p, CX + math.sin(u * 2) * 20 * z, sy + plunge * 900, z, rot=math.sin(rot) * 0.5 + rot * 0.15, k=5, wind=0.08, mood='open')
    if plunge > 0:
        p.wash('cream', plunge ** 2)


def sc_open_sky(p, t, t0):
    # Juliane suddenly outside, close; wind
    u = t - t0
    sky_grad(p, 'storm2', 'stormlight')
    for i in range(8):
        cy = ((i * 300 - u * 1300) % 2400) - 250
        cloud(p, (i * 311 + 90) % W, cy, 140 + (i % 3) * 50, col='stormlight', k=i * 13, line='navy', alpha=0.6)
    for i in range(30):  # wind streaks
        x = (hnoise(i, 1) + 1) / 2 * W
        y = ((hnoise(i, 2) + 1) / 2 * H - u * 2600) % H
        p.line([(x, y), (x + 3, y + 120)], 'white', 3, alpha=0.5, jit=0, smooth=False)
    zz = 1.55
    rot = math.sin(u * 0.9) * 0.18
    seat_row(p, CX - 210 * zz + 140, CY + 260, zz, rot=rot, k=5, wind=0.12 + math.sin(u * 8) * 0.04, mood='open')


def sc_seatrow_reveal(p, t, t0):
    u = t - t0
    sky_grad(p, 'storm3', 'sky2')
    z = lerp(1.55, 0.62, easeout(seg(u, 0, 2.4)))
    for i in range(8):
        cy = ((i * 300 - u * 700) % 2400) - 250
        cloud(p, (i * 311 + 90) % W, cy, 120 + (i % 3) * 50, col='white', k=i * 13, line='storm', alpha=0.55)
    rot = u * 0.6
    cx = lerp(CX - 210 * 1.55 + 140, CX, ease(seg(u, 0, 2.0)))
    seat_row(p, cx, lerp(CY + 260, CY + 120, ease(seg(u, 0, 2))), z, rot=rot, k=5, wind=0.1, mood='open')
    # rotation arrows (subtle)
    a = seg(u, 1.4, 2.0)
    if a > 0:
        R = 330 * z / 0.62 * 0.62
        pts = [(cx + math.cos(th) * R, CY + 120 + math.sin(th) * R) for th in [rot + 3.6 + i * 0.12 for i in range(10)]]
        p.line(pts, 'navy', 4, alpha=a * 0.5)


def sc_drop(p, t, t0):
    u = t - t0
    sky_grad(p, 'sky', 'sky2')
    # vertical: tiny seat row near top, clouds, enormous distance, canopy
    cam = easeout(seg(u, 0, 5.5)) * 120
    p.push(0, -cam)
    for i, (cx, cy, r) in enumerate([(180, 900, 160), (820, 1000, 190), (480, 1180, 140), (900, 760, 110), (120, 1320, 120)]):
        cloud(p, cx + math.sin(u * 0.3 + i) * 15, cy, r, col='white', k=i * 17, line='storm', alpha=0.7)
    amazon_oblique(p, 1560, 2350, t, k=9, haze=0.55)
    sx = CX - 120
    sy = 560 + u * 18
    seat_row(p, sx, sy, 0.16, rot=u * 0.7, k=5)
    lab = seg(u, 0.35, 0.8) * (1 - seg(u, 4.7, 5.1))
    if lab > 0:
        x = 800
        y0, y1 = sy + 10, 1560
        n = int((y1 - y0) / 30 * seg(u, 0.35, 1.6))
        for i in range(n):
            p.line([(x, y0 + i * 30), (x, y0 + i * 30 + 15)], 'navy', 4.5, alpha=lab * 0.85, jit=0.5, smooth=False)
        p.line([(x - 22, y0), (x + 22, y0)], 'navy', 5, alpha=lab)
        if n * 30 > (y1 - y0) - 40:
            p.line([(x - 22, y1), (x + 22, y1)], 'navy', 5, alpha=lab)
        p.text('≈ 3.000 m', x - 26, (y0 + y1) / 2 + 22, 78, 'navy', bold=True, align='right', alpha=lab)
    p.pop()
    # gentle fade to cream at the very end (memory cut)
    f = seg(u, 5.1, 6.0)
    if f > 0:
        p.wash('cream', f)


def sc_blank(p, t):
    bg(p, 'cream')
    # a single leaf drifting very slowly, barely there
    a = seg(t, 40.6, 41.4) * (1 - seg(t, 42.0, 42.6))
    if a > 0:
        leaf(p, 520 + math.sin(t * 0.8) * 40, 1050 + (t - 40.5) * 30, 1.2, math.sin(t * 0.9) * 0.6, 'moss', k=3, alpha=a * 0.6)


# ======================================================================= FOREST
def forest_bg(p, t, k=0, depth=1.0, light=0.0, ground_y=1500, dim=0.0):
    p.gradient_rect(-400, -400, W + 800, H + 800, ['deep', 'green', 'green2'], [0, 0.6, 1])
    # far trunks
    for i in range(7):
        x = -100 + i * 200 + hnoise(i, k) * 40
        p.rect(x, -200, 50, ground_y + 200, 'green', None, 0, k=i, alpha=0.6)
    if light > 0:
        light_rays(p, 640, -100, n=5, length=2200, spread=0.9, alpha=0.16 * light, t=t)
    # mid trunks
    for i in range(4):
        x = 60 + i * 330 + hnoise(i, k, 3) * 50
        trunk(p, x, -200, ground_y - 30, 70 + 20 * abs(hnoise(i, k)), k=k + i * 7)
    # vines
    for i in range(6):
        x = 100 + i * 170
        pts = [(x + math.sin(t * 0.7 + i + yy * 0.004) * 12, yy) for yy in range(-100, 900 + i * 60, 80)]
        p.line(pts, 'moss', 5, alpha=0.8, k=k + 30 + i)
        for j, (vx, vy) in enumerate(pts[2::3]):
            leaf(p, vx, vy, 0.6, 0.6 + j, 'emerald', k=k + i * 9 + j)
    # canopy leaves above
    for i in range(9):
        p.blob(i * 140 - 40, 20 + hnoise(i, 2) * 60, 170, ['deep', 'green'][i % 2], 'navy', 3.5, k=k + 50 + i, n=11, amp=0.25, wobble_t=t)
    # ground
    p.shape([(-200, ground_y), (300, ground_y - 30), (700, ground_y + 10), (1300, ground_y - 20), (1300, H + 300), (-200, H + 300)],
            'brown2', 'navy', 4, k=k + 60)
    p.gradient_rect(-200, ground_y + 30, W + 400, 600, ['brown', 'brown2'], alpha=0.6)
    for i in range(12):
        leaf(p, -40 + i * 100, ground_y + 60 + (i % 3) * 90, 0.8, hnoise(i, 5) * 2, ['moss', 'tan', 'brown', 'green2'][i % 4], k=k + 70 + i)
    if dim > 0:
        p.wash('navy', dim)


def foreground_ferns(p, t, k=0, y=1920):
    fern(p, 40, y, 2.0, k=k, t=t, col='green2')
    fern(p, 1060, y + 20, 2.2, k=k + 9, t=t, col='moss', flip=-1)


def sc_eye(p, t, t0, open_at):
    # big close-up of an eye opening (Juliane's good eye)
    u = t - t0
    bg(p, 'skin')
    p.gradient_rect(0, 0, W, H, ['skin', 'skin2'])
    op = easeout(seg(t, open_at, open_at + 0.9))
    cx, cy = CX, 1050
    # eye white
    p.shape([(cx - 330, cy), (cx - 150, cy - 170 * op - 8), (cx + 150, cy - 175 * op - 8), (cx + 330, cy),
             (cx + 150, cy + 130 * op + 6), (cx - 150, cy + 125 * op + 6)], 'white', None, 0, k=1)
    if op > 0.05:
        p.c.save()
        pth = p.smooth_path([(cx - 330, cy), (cx - 150, cy - 170 * op - 8), (cx + 150, cy - 175 * op - 8), (cx + 330, cy),
                             (cx + 150, cy + 130 * op + 6), (cx - 150, cy + 125 * op + 6)])
        p.c.clipPath(pth, skia.ClipOp.kIntersect, True)
        lx = math.sin(u * 1.3) * 25
        p.circle(cx + lx, cy, 150, 'riverdeep', 'navy', 5, k=2)
        p.circle(cx + lx, cy, 110, 'river', None, 0, k=3, alpha=0.6)
        p.circle(cx + lx, cy, 62, 'ink', None, 0, k=4)
        p.circle(cx + lx + 45, cy - 50, 22, 'white', None, 0, k=5)
        # reflected canopy
        p.blob(cx + lx - 30, cy + 60, 30, 'emerald', None, 0, k=6, alpha=0.4)
        p.c.restore()
    # lids
    p.line([(cx - 340, cy), (cx - 150, cy - 175 * op - 10), (cx + 150, cy - 180 * op - 10), (cx + 340, cy)], 'navy', 9, k=7)
    p.line([(cx - 330, cy + 4), (cx - 150, cy + 130 * op + 8), (cx + 150, cy + 132 * op + 8), (cx + 330, cy + 4)], 'navy', 5, k=8, alpha=0.8)
    for i in range(7):  # lashes
        a = i / 6
        bx = lerp(cx - 260, cx + 260, a)
        by = cy - (175 * op + 10) * math.sin(a * math.pi) * 0.95
        p.line([(bx, by), (bx + (a - 0.5) * 60, by - 50 - 10 * op)], 'navy', 5, k=9 + i)
    # brow + hair strands
    p.line([(cx - 330, cy - 330), (cx, cy - 400), (cx + 320, cy - 350)], 'hair2', 26, k=20)
    for i in range(5):
        p.line([(cx + 200 + i * 40, -50), (cx + 150 + i * 50, 600 + i * 30), (cx + 260 + i * 30, 900)], 'hair', 20, k=30 + i, alpha=0.9)
    # dappled forest light
    for i in range(6):
        p.circle((i * 233) % W, (i * 377) % H, 120, 'flash', None, 0, k=40 + i, alpha=0.12 + 0.05 * math.sin(t * 2 + i))
    # starts from cream (memory cut)
    f = 1 - seg(t, t0, t0 + 0.5)
    if f > 0:
        p.wash('cream', f)


def juliane_lying(p, x, y, s=1.0, k=0, eye_open=1.0):
    r = 38 * s
    # top-down-ish lying figure, head left
    p.shape([(x - r * 1.0, y - r * 0.8), (x + r * 2.6, y - r * 0.9), (x + r * 2.8, y + r * 0.9), (x - r * 1.0, y + r * 0.8)], 'dress', 'navy', 3.4, k=k)
    for i, dy in enumerate((-0.4, 0.4)):
        p.line([(x + r * 2.7, y + dy * r), (x + r * 4.6, y + dy * r * 1.3)], 'navy', r * 0.42, k=k + 1 + i)
        p.line([(x + r * 2.7, y + dy * r), (x + r * 4.6, y + dy * r * 1.3)], 'skin', r * 0.3, k=k + 3 + i)
    p.line([(x - r * 0.4, y - r * 0.8), (x + r * 0.6, y - r * 1.8), (x + r * 1.6, y - r * 1.7)], 'skin', r * 0.26, k=k + 5)
    p.line([(x - r * 0.4, y + r * 0.8), (x + r * 0.8, y + r * 1.5)], 'skin', r * 0.26, k=k + 6)
    p.push(x - r * 1.9, y, rot=-math.pi / 2 + 0.1)
    head(p, 0, 0, r, glasses=False, swollen=True, eye_open=eye_open, k=k + 10)
    p.pop()


def sc_wake(p, t, t0):
    # pull back from close face to the forest floor, seat row nearby
    u = t - t0
    z = lerp(2.6, 0.95, easeout(seg(u, 0, 2.6)))
    forest_bg(p, t, k=1, light=1.0)
    p.push(CX, 1350, s=z)
    p.push(-CX, -1350)
    # seat row tilted on the ground behind her
    seat_row(p, 760, 1330, 0.75, rot=0.35, k=500, with_juliane=False)
    juliane_lying(p, 360, 1600, 1.4, k=10)
    fern(p, 80, 1750, 1.6, k=3, t=t)
    fern(p, 1000, 1760, 1.8, k=7, t=t, flip=-1)
    p.pop(); p.pop()
    f = 1 - seg(t, t0, t0 + 0.35)
    if f > 0:
        p.wash('cream', f * 0.6)


def sc_injury(p, t, t0, stand_t=None):
    u = t - t0
    forest_bg(p, t, k=2, light=0.6 + (seg(t, 54.0, 55.5) * 0.8 if stand_t else 0))
    z = lerp(1.25, 1.12, seg(u, 0, 8))
    p.push(CX, 1300, s=z); p.push(-CX, -1300)
    seat_row(p, 820, 1360, 0.7, rot=0.3, k=500, with_juliane=False)
    cr = 1.0
    if stand_t is not None:
        cr = 1 - ease(seg(t, stand_t, stand_t + 1.6))
    juliane_side(p, 470, 1640, 1.55, walking=False, glasses=False, swollen=True, facing=1, tired=0.35 * cr,
                 k=20, hold_shoulder=cr > 0.3, crouch=cr * 0.9, mood='neutral')
    # symbolic pain marks at shoulder (no wounds)
    if stand_t is None or cr > 0.3:
        pulse = 0.35 + 0.25 * math.sin(t * 4)
        p.radial(560, 1640 - 38 * 1.55 * (3.6 * (1 - 0.9 * 0.35) + 2.2), 70, [C('red', 120), C('red', 0)], alpha=pulse)
    fern(p, 120, 1900, 1.7, k=31, t=t)
    p.pop(); p.pop()
    foreground_ferns(p, t, k=40, y=1960)


def sc_92(p, t, t0):
    bg(p, 'cream')
    u = t - t0
    # 23 rows x 4 seats = 92 markers, like a seat map
    rows, colsx = 23, [330, 420, 660, 750]
    y0 = 560
    dy = 54
    fade = seg(t, 57.6, 60.0)
    survivor = (6, 3)  # (row, col) highlighted (window seat, right side)
    appear = seg(u, 0, 0.9)
    for r_ in range(rows):
        for ci, x in enumerate(colsx):
            a = clamp(appear * 23 - r_ * 0.6)
            if a <= 0:
                continue
            y = y0 + r_ * dy
            if (r_, ci) == survivor:
                continue
            # the other 91 soften to faint outlines, gradually, row by row
            ff = clamp(fade * 1.6 - r_ / 23 * 0.6)
            p.rect(x - 30, y - 20, 60, 40, 'seat', 'navy', 3, k=r_ * 7 + ci, r=8, alpha=a * (1 - ff * 0.82))
    # aisle
    p.line([(540, y0 - 40), (540, y0 + rows * dy)], 'storm3', 3, alpha=0.4 * appear, k=3)
    # fuselage outline
    p.shape([(250, y0 - 60), (540, y0 - 150), (830, y0 - 60), (830, y0 + rows * dy), (250, y0 + rows * dy)], None, 'navy', 4, k=5, alpha=0.5 * appear)
    r_, ci = survivor
    x, y = colsx[ci], y0 + r_ * dy
    glow = seg(t, 58.5, 60.0)
    if glow > 0:
        p.radial(x, y, 120, [C('gold', 160), C('gold', 0)], alpha=glow)
    p.rect(x - 30, y - 20, 60, 40, 'gold' if glow > 0 else 'seat', 'navy', 4, k=999, r=8, alpha=appear)
    if glow > 0:
        p.line([(x + 45, y), (x + 120, y - 30)], 'navy', 3.5, alpha=glow, k=4)
        p.text('Juliane', x + 125, y - 25, 58, 'navy', bold=True, align='left', alpha=glow)


# ---- top-down canopy with LOD culling
def canopy_view(p, t, cx, cy, z, k=0, rsize=95, clear=None, river=None, river_w=1.0):
    """Draw top-down canopy for camera centred at world (cx,cy) with zoom z."""
    hw, hh = W / 2 / z, H / 2 / z
    x0, x1, y0, y1 = cx - hw - rsize, cx + hw + rsize, cy - hh - rsize, cy + hh + rsize
    p.push(CX, CY, s=z); p.push(-cx, -cy)
    p.rect(x0, y0, x1 - x0, y1 - y0, 'deep', None, 0, k=k)
    if river is not None:
        p.line(river, 'riverdeep', rsize * 1.4 * river_w, jit=0, k=k + 5)
        p.line(river, 'river', rsize * 1.1 * river_w, jit=0, k=k + 6)
        water_lines(p, x0, y0, x1 - x0, y1 - y0, t, n=0)
    step_x, step_y = rsize * 1.05, rsize * 0.92
    i0, i1 = int(math.floor(x0 / step_x)), int(math.ceil(x1 / step_x))
    j0, j1 = int(math.floor(y0 / step_y)), int(math.ceil(y1 / step_y))
    simple = z * rsize < 22
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1):
            tx = (i + 0.5 * (j % 2)) * step_x + hnoise(i, j, k) * rsize * 0.3
            ty = j * step_y + hnoise(j, i, k + 1) * rsize * 0.3
            rr = rsize * (0.62 + 0.25 * abs(hnoise(i * 3, j * 7, k)))
            if clear is not None and (tx - clear[0]) ** 2 + (ty - clear[1]) ** 2 < clear[2] ** 2:
                continue
            if river is not None:
                d = min((tx - rx) ** 2 + (ty - ry) ** 2 for rx, ry in river)
                if d < (rsize * 0.85 * river_w) ** 2:
                    continue
            sh = int(abs(hnoise(i, j, 9)) * 4)
            if simple:
                p.circle(tx, ty, rr, ['green', 'deep', 'green2', 'emerald'][sh], None, 0, k=i + j)
            else:
                tree_crown(p, tx, ty, rr, k=i * 131 + j * 17, shade=sh, t=t, line_w=3.0 / max(z, 0.35))
    p.pop(); p.pop()


def juliane_top(p, x, y, s=1.0, k=0):
    p.push(x, y, s=s)
    p.ellipse(0, 18, 16, 24, 'dress', 'navy', 2.5, k=k)
    p.circle(0, -10, 13, 'hair', 'navy', 2.5, k=k + 1)
    p.line([(-14, 10), (-26, 30)], 'skin', 5, k=k + 2)
    p.line([(14, 10), (26, 30)], 'skin', 5, k=k + 3)
    p.pop()


def sc_pullup(p, t, t0):
    u = t - t0
    z = math.exp(lerp(math.log(3.2), math.log(0.42), ease(seg(u, 0, 5.0))))
    canopy_view(p, t, 0, 0, z, k=21, rsize=100, clear=(0, 0, 120))
    # inside the clearing: ground, seat row, Juliane
    p.push(CX, CY, s=z)
    p.circle(0, 0, 118, 'brown2', None, 0, k=3)
    p.rect(-50, -40, 80, 30, 'seat', 'navy', 2.5, k=4)
    juliane_top(p, 30, 30, 1.0, k=8)
    # gently re-cover with overhanging crowns as we rise
    cov = seg(u, 2.5, 5.0)
    if cov > 0:
        for i in range(5):
            a = i / 5 * math.tau
            tree_crown(p, math.cos(a) * 120 * (1.1 - cov * 0.4), math.sin(a) * 120 * (1.1 - cov * 0.4), 90, k=200 + i, shade=i, t=t)
    p.pop()


# ======================================================================= MEMORY
def memory_tint(p, amt=1.0):
    p.wash('sepia', 0.28 * amt)
    p.radial(CX, CY + 150, 1300, [C('sepia', 0), C('sepia', 0), C('brown2', 170)], [0, 0.55, 1], alpha=amt)


def station_hut(p, x, y, s=1.0, k=0):
    p.push(x, y, s=s)
    for px in (-150, -50, 50, 150):
        p.line([(px, 0), (px, 120)], 'bark', 10, k=k + px)
    p.rect(-180, -170, 360, 170, 'tan', 'navy', 4, k=k + 1)
    p.shape([(-230, -160), (0, -330), (230, -160)], 'brown', 'navy', 4.5, k=k + 2)
    for i in range(6):
        p.line([(-200 + i * 70, -170 - i * 0), (-10 + i * 5, -320)], 'brown2', 2, alpha=0.5, k=k + 3 + i)
    p.rect(-60, -130, 90, 90, 'sky2', 'navy', 3, k=k + 9)
    p.pop()


def notebook(p, x, y, s=1.0, k=0, rot=-0.1):
    p.push(x, y, rot=rot, s=s)
    p.rect(-50, -35, 100, 70, 'white', 'navy', 3, k=k)
    for i in range(4):
        p.line([(-38, -18 + i * 12), (38, -18 + i * 12)], 'storm3', 2, k=k + i)
    p.pop()


def sc_family(p, t, t0):
    u = t - t0
    forest_bg(p, t, k=6, light=0.8, ground_y=1560)
    z = lerp(1.0, 1.08, seg(u, 0, 4))
    p.push(CX, 1300, s=z); p.push(-CX, -1300)
    station_hut(p, 780, 1420, 1.0, k=10)
    # father (binoculars) and mother (notebook)
    adult(p, 300, 1720, 1.25, hair='brown2', bun=False, top='shirt2', beard=False, hat=True, k=30, facing=1, legs='tan')
    p.rect(310, 1300, 60, 30, 'dark', 'navy', 3, k=33)  # binoculars at chest
    adult(p, 560, 1720, 1.2, hair='mom_hair', bun=True, top='shirt1', k=40, facing=-1, arm_point=0.0, legs='tan')
    notebook(p, 520, 1440, 0.9, k=45)
    # young Juliane between them
    juliane_side(p, 430, 1740, 0.8, walking=False, glasses=False, swollen=False, facing=1, k=50, mood='smile')
    for i in range(4):
        bx = ((i * 260 + u * 120) % 1300) - 100
        bird(p, bx, 700 + i * 60 + math.sin(u + i) * 20, 1.2, t, k=i)
    for i in range(3):
        fern(p, 100 + i * 420, 1800, 1.0, k=60 + i, t=t, col=['moss', 'emerald', 'green2'][i])
    p.pop(); p.pop()
    memory_tint(p, seg(u, 0, 0.6))


def stream_path(x0, y0, length, amp, freq, steps=30, ph=0.0):
    return [(x0 + math.sin(i / steps * freq + ph) * amp, y0 + i / steps * length) for i in range(steps + 1)]


def sc_father(p, t, t0):
    u = t - t0
    forest_bg(p, t, k=7, light=0.7, ground_y=1450)
    p.push(CX, 1400, s=lerp(1.0, 1.06, seg(u, 0, 5))); p.push(-CX, -1400)
    # small stream on the ground (flows to the right / downstream)
    pts = [(x, 1650 + math.sin(x * 0.006 + 1) * 50) for x in range(-100, 1250, 40)]
    p.line(pts, 'riverdeep', 74, jit=0, k=2)
    p.line(pts, 'river', 56, jit=0, k=3)
    for i in range(10):
        xx = ((i * 140 + u * 130) % 1350) - 100
        yy = 1650 + math.sin(xx * 0.006 + 1) * 50
        p.line([(xx, yy - 6), (xx + 30, yy - 9), (xx + 60, yy - 6)], 'white', 3, alpha=0.7, k=10 + i)
    adult(p, 360, 1600, 1.3, hair='brown2', bun=False, top='shirt2', hat=True, k=30, facing=1, crouch=0.6,
          arm_point=ease(seg(u, 0.4, 1.2)), legs='tan')
    juliane_side(p, 620, 1600, 0.8, walking=False, glasses=False, swollen=False, facing=-1, k=50, look_up=0.0)
    # direction arrow along stream (downstream)
    a = seg(u, 1.6, 2.6)
    if a > 0:
        ap = [(700 + i * 40, 1560 + math.sin((700 + i * 40) * 0.006 + 1) * 50) for i in range(int(8 * a) + 2)]
        p.line(ap, 'navy', 6, alpha=0.75, k=60)
        ex, ey = ap[-1]
        p.line([(ex - 22, ey - 18), (ex, ey), (ex - 24, ey + 16)], 'navy', 6, alpha=0.75 * a, k=61)
    p.pop(); p.pop()
    memory_tint(p, 1.0)


def sc_diagram(p, t, t0):
    # stream -> creek -> river -> boat & settlement ; vertical map flowing down the screen
    u = t - t0
    bg(p, 'cream')
    cam = lerp(0, 1150, ease(seg(t, 76.4, 81.3)))
    p.push(0, -cam)
    # faint forest map texture
    for i in range(40):
        x = (hnoise(i, 1) + 1) / 2 * W
        y = 450 + (hnoise(i, 2) + 1) / 2 * 2600
        p.blob(x, y, 50, 'moss', None, 0, k=i, alpha=0.25)
    s1 = stream_path(300, 520, 700, 70, 9, 40)
    s2 = [(x - 0 + s1[-1][0] - 330, y) for x, y in stream_path(330, 1220, 700, 110, 7, 40, 0.0)]
    s3 = [(x + s2[-1][0] - 420, y) for x, y in stream_path(420, 1920, 700, 150, 5, 40, 0.0)]
    segs = [(s1, 10, seg(t, 75.9, 77.3)), (s2, 28, seg(t, 77.3, 79.2)), (s3, 80, seg(t, 79.4, 81.0))]
    for idx, (pts, w, a) in enumerate(segs):
        if a <= 0:
            continue
        n = max(2, int(len(pts) * a))
        p.line(pts[:n], 'riverdeep', w + 8, k=idx * 3)
        p.line(pts[:n], 'river', w, k=idx * 3 + 1)
        if a > 0.5:
            for i in range(6):
                fy = pts[0][1] + ((i * 120 + u * 140) % (pts[-1][1] - pts[0][1]))
                j = min(len(pts) - 1, int((fy - pts[0][1]) / (pts[-1][1] - pts[0][1]) * (len(pts) - 1)))
                fx = pts[j][0]
                p.line([(fx - 8, fy - 10), (fx, fy), (fx + 8, fy - 10)], 'white', 3, alpha=0.8, k=idx * 10 + i)
    # boat + settlement at the river
    a = seg(t, 80.4, 81.4)
    if a > 0:
        p.layer(a)
        boat(p, s3[-1][0] + 60, 2660, 0.55, k=3, bob=math.sin(t * 2) * 4)
        for i, hx in enumerate((s3[-1][0] + 260, s3[-1][0] + 380, s3[-1][0] + 500)):
            p.push(hx, 2560 - i * 20, s=0.35)
            p.rect(-160, -150, 320, 150, 'tan', 'navy', 6, k=i * 3)
            p.shape([(-200, -140), (0, -300), (200, -140)], 'brown', 'navy', 6, k=i * 3 + 1)
            p.pop()
        adult(p, s3[-1][0] + 330, 2640, 0.6, hair='dark', bun=False, top='shirt3', k=90, facing=-1)
        p.c.restore()
    p.pop()


# ======================================================================= JOURNEY
def stream_scene(p, t, scroll=0.0, water_level=0.0, river_w=0.0, k=0, dusk=0.0, ground_y=1500):
    """Side-scrolling jungle with a stream in the foreground. scroll in px."""
    p.gradient_rect(-400, -400, W + 800, H + 800, ['deep', 'green', 'emerald'], [0, 0.6, 1])
    # far layer
    for i in range(-2, 12):
        x = i * 180 - (scroll * 0.3) % 180
        p.rect(x, -100, 40 + (i % 3) * 10, ground_y + 100, 'green', None, 0, k=i, alpha=0.55)
    # mid trunks
    for i in range(-1, 6):
        x = i * 300 - (scroll * 0.6) % 300 + 60
        kk = int((scroll * 0.6) // 300) + i
        trunk(p, x, -200, ground_y - 40, 60 + 20 * abs(hnoise(kk, 3)), k=kk * 7 + 900)
    for i in range(-1, 10):
        bx = i * 150 - (scroll * 0.6) % 150 - 40
        kk = int((scroll * 0.6) // 150) + i
        p.blob(bx, 40 + hnoise(kk, 2) * 60, 170, ['deep', 'green'][kk % 2], 'navy', 3.5, k=kk + 300, n=11, amp=0.25, wobble_t=t)
    # bank
    p.shape([(-200, ground_y), (1300, ground_y - 30), (1300, H + 300), (-200, H + 300)], 'brown2', 'navy', 4, k=k + 60)
    # water: widens with river_w
    wy = ground_y + 60 - river_w * 160
    p.shape([(-200, wy), (1300, wy - 10), (1300, H + 300), (-200, H + 300)], 'riverdeep', 'navy', 4, k=k + 61)
    p.gradient_rect(-200, wy + 10, W + 400, 600, ['river', 'riverdeep'], alpha=0.85)
    water_lines(p, -100, wy + 30, W + 200, H - wy, t, n=16 + int(river_w * 10), k=k, speed=90)
    # near bank plants scroll faster
    for i in range(-1, 6):
        x = i * 260 - (scroll * 1.2) % 260
        kk = int((scroll * 1.2) // 260) + i
        if kk % 2 == 0:
            fern(p, x, wy + 10, 1.1, k=kk + 700, t=t, col=['moss', 'emerald'][kk % 3 == 0])
    if dusk > 0:
        p.wash('navy', dusk * 0.35)
    return wy


def sc_follow(p, t, t0):
    u = t - t0
    wy = stream_scene(p, t, scroll=max(0, u - 1.6) * 160, k=3)
    # she arrives, looks at the water, turns downstream (right) and walks
    facing = -1 if u < 1.1 else 1
    walking = u < 0.6 or u > 1.6
    x = 380 + (-(0.6 - u) * 120 if u < 0.6 else 0)
    juliane_side(p, x, wy + 20, 1.35, phase=u * 6, walking=walking, glasses=False, swollen=True, facing=facing, k=20,
                 look_up=-0.4 if 0.6 < u < 1.1 else 0)
    # downstream arrow on the water
    a = seg(u, 0.9, 1.5) * (1 - seg(u, 2.6, 3.0))
    if a > 0:
        p.line([(560, wy + 150), (760, wy + 140), (900, wy + 150)], 'white', 7, alpha=a, k=5)
        p.line([(870, wy + 125), (905, wy + 150), (868, wy + 175)], 'white', 7, alpha=a, k=6)


def tally(p, n, x, y, alpha=1.0, k=0):
    # small hand-drawn tally marks on a paper tag (no text)
    p.rect(x - 20, y - 70, 320, 120, 'cream', 'navy', 3, k=k, alpha=alpha * 0.92, r=14)
    for i in range(n):
        g, j = divmod(i, 5)
        bx = x + g * 120 + j * 20
        if j == 4:
            p.line([(bx - 90, y + 25), (bx + 8, y - 45)], 'navy', 5, alpha=alpha, k=k + i)
        else:
            p.line([(bx, y - 50), (bx + 3, y + 30)], 'navy', 5, alpha=alpha, k=k + i)


def sc_days(p, t, t0):
    u = t - t0  # ~7.6 s
    ph = seg(t, 87.3, 89.0)
    wl = seg(t, 87.3, 88.3)
    rw = ease(seg(t, 90.6, 92.6))
    dusk = 0.5 * (0.5 - 0.5 * math.cos(u / 7.6 * math.tau * 2.5))
    wy = stream_scene(p, t, scroll=u * 260, k=4, river_w=rw, dusk=dusk)
    tired = ease(seg(t, 88.8, 90.5))
    wade = wl * (1 - seg(t, 90.4, 91.0))
    yy = wy + 20 + wade * 150
    juliane_side(p, 430, yy, 1.35, phase=u * (6 - tired * 2.5), walking=True, glasses=False, swollen=True, facing=1, k=20,
                 tired=tired, wading=wade)
    if wade > 0:
        # water in front of her legs
        p.shape([(250, yy - 120), (620, yy - 125), (620, yy + 60), (250, yy + 60)], C('river', 215), None, 0, k=40, alpha=wade)
        water_lines(p, 250, yy - 120, 370, 60, t, n=6, k=41)
    # tally marks: days passing (no text)
    days = int(lerp(1, 10.99, seg(u, 0.2, 7.2)))
    tally(p, days, 640, 760, alpha=seg(u, 0.1, 0.5), k=60)
    # sweets dwindling
    ns = max(1, 5 - int(seg(u, 0.5, 7.0) * 4.99))
    p.rect(40, 690, 330, 120, 'cream', 'navy', 3, k=70, alpha=seg(u, 0.1, 0.5) * 0.92, r=14)
    sweets(p, 100, 750, ns, 0.8, k=71, alpha=seg(u, 0.1, 0.5))


def sc_hear(p, t, t0):
    # from below: canopy ceiling with a few gaps; small plane crosses a gap
    u = t - t0
    p.gradient_rect(0, 0, W, H, ['sky', 'sky2'])
    px = lerp(-300, 1400, seg(u, 0.6, 3.4))
    small_plane_side(p, px, 640, 0.9, k=3, facing=1)
    # canopy ceiling (leaves) with irregular gaps
    for i in range(26):
        x = (i * 157) % 1300 - 100
        y = 420 + (i * 97) % 700
        if 380 < x < 760 and 540 < y < 760:
            continue
        p.blob(x, y, 160 + (i % 4) * 30, ['deep', 'green', 'green2', 'emerald'][i % 4], 'navy', 3.5, k=i + 10, n=11, amp=0.25, wobble_t=t)
    for i in range(10):
        p.blob(i * 130 - 20, 300 + (i % 2) * 40, 200, 'deep', 'navy', 3.5, k=i + 60, n=11, amp=0.2)
    # trunks rising
    for x in (80, 990):
        trunk(p, x, 700, 2000, 90, k=x)
    # river / Juliane looking up
    p.shape([(-100, 1550), (1200, 1540), (1200, 2000), (-100, 2000)], 'riverdeep', 'navy', 4, k=80)
    p.gradient_rect(-100, 1560, 1300, 400, ['river', 'riverdeep'], alpha=0.8)
    water_lines(p, -100, 1580, 1300, 340, t, n=14, k=81)
    juliane_side(p, 540, 1690, 1.15, walking=False, glasses=False, swollen=True, facing=1, k=20, look_up=1.0, tired=0.5, wading=1.0)
    p.shape([(380, 1590), (720, 1585), (720, 1700), (380, 1700)], C('river', 225), None, 0, k=82)
    water_lines(p, 380, 1600, 340, 80, t, n=5, k=83)
    # sound rings (she hears it)
    for i in range(3):
        rr = ((u * 160 + i * 70) % 210)
        a = (1 - rr / 210) * seg(u, 0.4, 0.9) * (1 - seg(u, 3.0, 3.5))
        p.circle(540, 1120, 60 + rr, None, 'white', 4, k=90 + i, alpha=a * 0.6)


def sc_aerial(p, t, t0):
    u = t - t0
    river = [(x, 120 + math.sin(x * 0.004) * 260 + x * 0.25) for x in range(-1600, 1700, 60)]
    z = lerp(0.95, 0.6, ease(seg(u, 0, 4.0)))
    canopy_view(p, t, 0, 300, z, k=33, rsize=110, river=river, river_w=0.55)
    # overhanging crowns hide the stream edge where she is
    hx, hy = 120, 120 + math.sin(120 * 0.004) * 260 + 30
    p.push(CX, CY, s=z); p.push(0, -300)
    for i in range(4):
        tree_crown(p, hx - 60 + i * 50, hy - 20 + (i % 2) * 50, 110, k=400 + i, shade=i, t=t)
    # faint dashed circle where she is beneath (she is invisible)
    a = seg(u, 1.4, 2.0)
    if a > 0:
        R = 150
        for i in range(16):
            a0 = i / 16 * math.tau + u * 0.2
            p.line([(hx + math.cos(a0) * R, hy + math.sin(a0) * R), (hx + math.cos(a0 + 0.22) * R, hy + math.sin(a0 + 0.22) * R)],
                   'white', 6, alpha=a * 0.8, jit=0.5, smooth=False)
    # plane passing high above (top view) + its shadow
    pu = seg(u, 0.2, 4.0)
    ppx, ppy = lerp(-1100, 1100, pu), lerp(900, -300, pu)
    electra_top(p, ppx + 160, ppy + 220, 0.35, k=7, alpha=0.35, rot=-0.55 + math.pi / 2, shadow=True)
    small_plane_top(p, ppx, ppy, 0.75, rot=math.atan2(-1200, 2200) + math.pi / 2)
    p.pop(); p.pop()


def small_plane_top(p, x, y, s, rot=0.0):
    p.push(x, y, rot=rot, s=s)
    p.shape([(-22, -150), (22, -150), (24, 140), (0, 170), (-24, 140)], 'white', 'navy', 4, k=1)
    p.shape([(-230, -10), (230, -10), (225, 30), (-225, 30)], 'white', 'navy', 4, smooth=False, k=2)
    p.shape([(-80, -135), (80, -135), (76, -115), (-76, -115)], 'white', 'navy', 3.5, smooth=False, k=3)
    p.pop()


def sc_boat(p, t, t0):
    u = t - t0
    p.gradient_rect(-200, -200, W + 400, H + 400, ['green', 'emerald', 'gold'], [0, 0.55, 1])
    warm = seg(u, 0.8, 2.8)
    light_rays(p, 900, -100, n=6, length=2300, spread=1.0, alpha=0.12 + 0.18 * warm, t=t)
    for i in range(4):
        trunk(p, -60 + i * 380, -200, 1300, 80, k=i * 13)
    for i in range(9):
        p.blob(i * 140 - 40, 30 + hnoise(i, 2) * 60, 170, ['deep', 'green'][i % 2], 'navy', 3.5, k=50 + i, n=11, amp=0.25, wobble_t=t)
    # wide river
    p.shape([(-200, 1330), (1300, 1310), (1300, 2100), (-200, 2100)], 'riverdeep', 'navy', 4, k=60)
    p.gradient_rect(-200, 1330, W + 400, 700, ['river2', 'river', 'riverdeep'], alpha=0.85)
    water_lines(p, -100, 1360, 1300, 520, t, n=20, k=61, speed=40)
    # bank on the left
    p.shape([(-200, 1250), (380, 1290), (520, 1420), (420, 1580), (-200, 1620)], 'brown2', 'navy', 4, k=62)
    # Juliane resting, then looking up
    lk = ease(seg(u, 0.4, 1.4))
    juliane_side(p, 230, 1500, 1.15, walking=False, glasses=False, swollen=True, facing=1, k=20, tired=0.9 - lk * 0.5, crouch=0.95, look_up=-0.3 + lk * 0.2)
    # the boat appears (moored)
    ba = ease(seg(u, 0.6, 2.2))
    boat(p, 760, 1470, 0.95, k=5, alpha=ba, bob=math.sin(t * 1.6) * 6)
    if ba > 0.2:
        p.radial(760, 1470, 360, [C('gold', 110), C('gold', 0)], alpha=ba * warm)
    fern(p, 40, 1640, 1.4, k=70, t=t)


def sc_rescue(p, t, t0):
    u = t - t0
    p.gradient_rect(-200, -200, W + 400, H + 400, ['green', 'emerald', 'gold'], [0, 0.55, 1])
    light_rays(p, 700, -100, n=7, length=2300, spread=1.2, alpha=0.3, t=t)
    for i in range(4):
        trunk(p, -40 + i * 360, -200, 1350, 80, k=i * 17)
    for i in range(9):
        p.blob(i * 140 - 40, 30 + hnoise(i, 4) * 60, 170, ['deep', 'green'][i % 2], 'navy', 3.5, k=80 + i, n=11, amp=0.25, wobble_t=t)
    p.shape([(-200, 1500), (1300, 1480), (1300, 2100), (-200, 2100)], 'riverdeep', 'navy', 4, k=60)
    p.gradient_rect(-200, 1500, W + 400, 600, ['river2', 'riverdeep'], alpha=0.85)
    water_lines(p, -100, 1520, 1300, 380, t, n=14, k=61, speed=40)
    p.shape([(-200, 1300), (1300, 1280), (1300, 1560), (-200, 1580)], 'brown2', 'navy', 4, k=62)
    boat(p, 820, 1640, 0.8, k=5, bob=math.sin(t * 1.6) * 6)
    # three local workers approach calmly from the right
    walk = seg(u, 0.0, 2.6)
    men = [(1180, 'shirt1', True, False), (1320, 'shirt2', False, True), (1460, 'shirt3', True, False)]
    for i, (sx, top, hat, beard) in enumerate(men):
        x = lerp(sx, 640 + i * 150, ease(walk))
        crouch = ease(seg(u, 2.6, 3.6)) * 0.55 if i == 0 else 0
        adult(p, x, 1460, 1.05, hair='dark', bun=False, top=top, hat=hat, beard=beard, k=100 + i * 30, facing=-1,
              phase=u * 5, walking=walk < 1.0, crouch=crouch, arm_point=ease(seg(u, 2.8, 3.8)) if i == 0 else 0, legs='storm2',
              skin='skin2', smile=u > 3.2)
    juliane_side(p, 330, 1460, 1.05, walking=False, glasses=False, swollen=True, facing=1, k=20, tired=0.7, crouch=0.95,
                 look_up=0.1, mood='neutral')
    # blanket of warm light when help arrives
    hl = seg(u, 3.2, 4.4)
    if hl > 0:
        p.radial(480, 1250, 600, [C('gold', 120), C('gold', 0)], alpha=hl)


# ======================================================================= PORTRAIT / ENDING
def portrait(p, t, cx=CX, cy=1150, s=1.0, glasses=True, frame=True):
    p.push(cx, cy, s=s)
    if frame:
        p.rect(-330, -420, 660, 840, 'white', 'navy', 5, k=1)
        p.rect(-290, -380, 580, 680, 'sky2', 'navy', 3, k=2)
        for (tx, ty, a) in [(-300, -420, -0.6), (300, -420, 0.6)]:
            p.push(tx, ty, rot=a)
            p.rect(-60, -20, 120, 40, C('tan', 160), None, 0, k=3)
            p.pop()
        p.c.save()
        p.c.clipRect(skia.Rect.MakeXYWH(-290, -380, 580, 680))
    # shoulders + dress
    p.shape([(-260, 320), (-200, 110), (-80, 60), (80, 60), (200, 110), (260, 320)], 'dress', 'navy', 4, k=4)
    p.rect(-45, -10, 90, 90, 'skin', None, 0, k=5)
    head(p, 0, -120, 150, glasses=glasses, k=6, mood='smile', look=(0.2, 0))
    if frame:
        p.c.restore()
    p.pop()


def sc_portrait(p, t, t0):
    u = t - t0
    bg(p, 'cream')
    for i in range(10):
        a = i / 10 * math.tau
        leaf(p, CX + math.cos(a) * 460, 1150 + math.sin(a) * 560, 1.3, a + 1.6, ['moss', 'emerald', 'green2'][i % 3], k=i)
    s = lerp(0.98, 1.05, seg(u, 0, 3.2))
    portrait(p, t, CX, 1150, s, glasses=True)


def sc_calendar(p, t, t0):
    u = t - t0
    bg(p, 'cream')
    flip = ease(seg(u, 1.5, 2.0))
    p.push(CX, 1150, s=lerp(0.95, 1.02, seg(u, 0, 2)))
    p.rect(-280, -330, 560, 640, 'white', 'navy', 5, k=1)
    p.rect(-280, -330, 560, 140, 'red', 'navy', 5, k=2)
    for x in (-160, 160):
        p.circle(x, -330, 22, 'stormlight', 'navy', 4, k=3 + x)
    p.text('ARALIK 1971', 0, -235, 66, 'white', bold=True)
    p.text('24', 0, 160, 330, 'navy', bold=True)
    p.pop()
    if flip > 0:
        p.wash('cream', flip)


def airport(p, t, t0):
    u = t - t0
    p.gradient_rect(0, 0, W, H, ['sky', 'sky2'])
    for i in range(3):
        cloud(p, (i * 420 + u * 25) % 1400 - 150, 650 + i * 80, 110, col='white', k=i * 7, line='storm', alpha=0.8)
    # terminal (Lima)
    p.rect(-50, 900, 650, 400, 'tan', 'navy', 4, k=2)
    for i in range(6):
        p.rect(10 + i * 100, 980, 70, 120, 'sky2', 'navy', 3, k=3 + i)
    p.rect(150, 860, 300, 50, 'cream', 'navy', 3, k=12)
    # tarmac
    p.shape([(-200, 1300), (1300, 1280), (1300, 2100), (-200, 2100)], 'stormlight', 'navy', 4, k=13)
    for i in range(6):
        p.line([(i * 220 - 100, 1700), (i * 220 + 20, 1700)], 'cream', 8, k=14 + i, alpha=0.8)
    # the Electra
    electra(p, 640, 1240, 0.72, k=20, props_t=0)
    # stairs at rear door
    p.shape([(370, 1215), (420, 1215), (330, 1400), (260, 1400)], 'storm', 'navy', 3.5, k=40)
    for i in range(5):
        p.line([(355 - i * 20, 1250 + i * 32), (410 - i * 20, 1250 + i * 32)], 'navy', 3, k=41 + i)
    # Juliane and her mother walking to the stairs, with packages
    w = seg(u, 0, 2.6)
    jx = lerp(-80, 190, w)
    adult(p, jx - 110, 1470, 1.0, hair='mom_hair', bun=False, top='purple', k=60, facing=1, phase=u * 6, walking=w < 1, legs='storm2')
    juliane_side(p, jx, 1470, 0.95, phase=u * 6 + 1, walking=w < 1, glasses=True, swollen=False, facing=1, k=70, mood='smile')
    p.rect(jx + 25, 1290, 60, 50, 'red', 'navy', 3, k=80)  # wrapped package
    p.line([(jx + 55, 1290), (jx + 55, 1340)], 'gold', 4, k=81)
    # other holiday travellers
    adult(p, 760, 1520, 0.9, hair='dark', bun=False, top='shirt3', k=90, facing=-1, legs='dark')
    adult(p, 870, 1520, 0.85, hair='brown2', bun=True, top='shirt1', k=95, facing=-1, legs='storm2')
    p.rect(820, 1360, 50, 45, 'emerald', 'navy', 3, k=99)


def sc_storm_ext(p, t, t0):
    u = t - t0
    dark = ease(seg(u, 0, 1.4))
    p.gradient_rect(0, 0, W, H, [C('sky'), C('sky2')])
    p.gradient_rect(0, 0, W, H, ['storm2', 'storm3'], alpha=dark)
    for i in range(9):
        cx = ((i * 260 - u * 220) % 1500) - 200
        cloud(p, cx, 520 + (i * 173) % 1100, 150 + (i % 3) * 50, col='storm' if dark > 0.5 else 'white', k=i * 5,
              line='navy', alpha=0.4 + 0.5 * dark)
    sx, sy = shake(t, 10 * dark)
    electra(p, CX + sx, 1080 + sy + math.sin(u * 3) * 20, 0.82, k=20, props_t=t, rot=math.sin(u * 4) * 0.03 * dark)
    rain(p, t, -100, 300, W + 200, H, n=int(140 * dark), angle=0.45, length=60, alpha=0.55, col='navy', speed=2200)
    if 0.8 < u < 1.1:
        p.wash('flash', 0.12 * (1 - abs(u - 0.95) / 0.15))


def sc_breakup(p, t, t0):
    u = t - t0
    p.gradient_rect(0, 0, W, H, ['storm2', 'storm'])
    for i in range(9):
        cx = ((i * 260 - u * 300) % 1500) - 200
        cloud(p, cx, 480 + (i * 173) % 1200, 160 + (i % 3) * 50, col='storm', k=i * 5 + 3, line='navy', alpha=0.85)
    sep = ease(seg(u, 0.5, 3.6)) * 1.5
    sx, sy = shake(t, 8 * (1 - seg(u, 2.5, 3.5)))
    electra(p, CX + sx, 1100 + sy + sep * 120, 0.8, k=20, props_t=t, sep=sep, rot=0.05 * sep)
    # loose debris specks (abstract)
    for i in range(int(14 * seg(u, 0.8, 1.6))):
        dx = CX + hnoise(i, 4) * 500 * (0.5 + sep)
        dy = 1100 + hnoise(i, 5) * 300 + sep * 220
        p.rect(dx, dy, 18, 10, 'stormlight', 'navy', 2, k=i)
    rain(p, t, -100, 300, W + 200, H, n=120, angle=0.45, length=60, alpha=0.5, col='navy', speed=2200)
    # front clouds sweep across to hide
    hide = seg(u, 3.4, 4.2)
    if hide > 0:
        for i in range(5):
            cloud(p, lerp(1500, 200, hide) + i * 210 - 400, 900 + i * 120, 260, col='storm3', k=60 + i, line='navy', alpha=hide)


def end_composition(p, t, u, title=True):
    p.gradient_rect(0, 0, W, H, ['sky2', 'cream'])
    # storm clouds subtle + aircraft silhouette high above
    for i in range(3):
        cloud(p, 200 + i * 340 + math.sin(t * 0.3 + i) * 10, 600 + (i % 2) * 40, 120, col='stormlight', k=i * 3, line='navy', alpha=0.55)
    electra(p, 760 + u * 8, 580, 0.22, k=20, props_t=t, alpha=0.55)
    # canopy band
    amazon_oblique(p, 1000, 1700, t, k=12, haze=0.45, rows=16, river=True)
    # seat row resting on the canopy edge (small)
    seat_row(p, 250, 1160, 0.22, rot=0.25, k=40, with_juliane=False)
    # boat on the river near
    boat(p, 640, 1830, 0.55, k=6, bob=math.sin(t * 1.6) * 4)
    # Juliane standing on the bank
    juliane_side(p, 380, 1880, 0.95, walking=False, glasses=False, swollen=False, facing=1, k=50, look_up=0.4, mood='neutral')


def sc_end(p, t, t0):
    u = t - t0
    p.push(CX, CY, s=lerp(1.0, 1.04, seg(u, 0, 5)))
    p.push(-CX, -CY)
    end_composition(p, t, u)
    p.pop(); p.pop()


# ======================================================================= RECAPS
def sc_recap1(p, t, t0):
    u = t - t0  # 4.9 s
    if u < 1.2:
        sc_storm_ext(p, t, t0 - 1.5)
    elif u < 2.3:
        cabin(p, t, storm=1.0, zoom=1.35, zc=(760, 1000), wing=True, flash=0.5 if 1.4 < u < 1.6 else 0, bolt=1.0 if 1.35 < u < 1.75 else 0)
    elif u < 3.5:
        sc_seatrow_reveal(p, t, t0 + 2.3 - 0.8)
    else:
        sc_drop(p, t, t0 + 3.5 - 1.2)


def sc_recap2(p, t, t0):
    u = t - t0
    if u < 0.8:
        sc_pullup(p, t, t0 - 4.0)
    elif u < 1.6:
        sc_follow(p, t, t0 + 0.8 - 2.0)
    elif u < 2.4:
        sc_days(p, t, t0 + 1.6 - 6.5)
    elif u < 3.1:
        sc_boat(p, t, t0 + 2.4 - 2.4)
    else:
        sc_rescue(p, t, t0 + 3.1 - 4.0)
