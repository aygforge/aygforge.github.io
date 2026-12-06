# Characters and props, drawn with the Pen engine.
import math
from engine import *


# ---------------------------------------------------------------- Juliane
def head(p, x, y, r, glasses=True, swollen=False, eye_open=1.0, look=(0, 0), wind=0.0, k=0,
         hair='hair', mood='neutral', tired=0.0, face_dir=0.0):
    t = p.t
    # back hair (shoulder length)
    sway = math.sin(t * 2.0 + k) * 0.03 + wind
    back = []
    for i in range(12):
        a = math.pi * (i / 11)  # bottom half arc mostly
        ang = -0.25 + a * 1.0
        rr = r * (1.18 + 0.06 * hnoise(i, k, 2))
        back.append((x + math.cos(math.pi + ang) * rr * 1.05 + sway * r * (i / 11) * 2, y - r * 0.15 + math.sin(math.pi + ang) * rr))
    pts = [(x - r * 1.12, y - r * 0.2), (x - r * 1.05 - sway * r * 0.5, y + r * 1.15), (x - r * 0.4, y + r * 1.35),
           (x + r * 0.45, y + r * 1.32), (x + r * 1.08 + sway * r * 1.4, y + r * 1.12), (x + r * 1.12, y - r * 0.2),
           (x + r * 0.9, y - r * 1.0), (x, y - r * 1.22), (x - r * 0.9, y - r * 1.0)]
    p.shape(pts, hair, 'navy', 3.5, k=k + 1)
    # face
    fx = x + face_dir * r * 0.15
    p.ellipse(fx, y + r * 0.05, r * 0.86, r * 0.98, 'skin', 'navy', 3.5, k=k + 2)
    # blush
    p.ellipse(fx - r * 0.45, y + r * 0.35, r * 0.15, r * 0.08, 'red', None, 0, alpha=0.25, k=k + 3)
    p.ellipse(fx + r * 0.45, y + r * 0.35, r * 0.15, r * 0.08, 'red', None, 0, alpha=0.25, k=k + 4)
    # eyes
    ex = r * 0.34
    lx, ly = look[0] * r * 0.06, look[1] * r * 0.06
    for side in (-1, 1):
        cx, cy = fx + side * ex, y + r * 0.05
        if swollen and side == 1:
            # puffy, nearly closed eye
            p.ellipse(cx, cy + r * 0.02, r * 0.24, r * 0.17, '#C9928A', None, 0, alpha=0.65, k=k + 9)
            p.line([(cx - r * 0.17, cy + r * 0.03), (cx, cy + r * 0.07), (cx + r * 0.17, cy + r * 0.03)], 'navy', 3.2, k=k + 10)
            continue
        op = eye_open * (1 - tired * 0.35)
        if op < 0.15:
            p.line([(cx - r * 0.12, cy), (cx, cy + r * 0.05), (cx + r * 0.12, cy)], 'navy', 3.2, k=k + 11 + side)
        else:
            p.ellipse(cx + lx, cy + ly, r * 0.085, r * 0.12 * op, 'navy', None, 0, k=k + 12 + side)
            p.circle(cx + lx + r * 0.03, cy + ly - r * 0.04 * op, r * 0.025, 'white', None, 0, k=k + 14)
            if tired > 0.3:
                p.line([(cx - r * 0.12, cy - r * 0.13 * op), (cx + r * 0.12, cy - r * 0.13 * op)], 'navy', 2.6, k=k + 15)
    # brows
    for side in (-1, 1):
        bx = fx + side * ex
        lift = -0.05 if mood == 'worried' else 0
        p.line([(bx - r * 0.14, y - r * 0.2 + (side * lift * r)), (bx + r * 0.14, y - r * 0.22 - (side * lift * r))], 'hair2', 3.4, k=k + 16 + side)
    # nose + mouth
    p.line([(fx + r * 0.02, y + r * 0.18), (fx + r * 0.06, y + r * 0.3), (fx - r * 0.02, y + r * 0.32)], 'skin2', 2.6, k=k + 18)
    if mood == 'open':
        p.ellipse(fx, y + r * 0.55, r * 0.09, r * 0.07, 'brown2', 'navy', 2.4, k=k + 19)
    elif mood == 'smile':
        p.line([(fx - r * 0.16, y + r * 0.5), (fx, y + r * 0.58), (fx + r * 0.16, y + r * 0.5)], 'navy', 3, k=k + 19)
    else:
        p.line([(fx - r * 0.12, y + r * 0.55), (fx + r * 0.12, y + r * 0.54)], 'navy', 3, k=k + 19)
    # glasses
    if glasses:
        for side in (-1, 1):
            p.ellipse(fx + side * ex, y + r * 0.05, r * 0.22, r * 0.19, None, 'ink', 3.2, k=k + 20 + side)
        p.line([(fx - ex + r * 0.22, y), (fx + ex - r * 0.22, y)], 'ink', 3, k=k + 23)
    # fringe / top hair
    top = [(x - r * 0.95, y - r * 0.15), (x - r * 0.7, y - r * 0.85), (x, y - r * 1.15), (x + r * 0.7, y - r * 0.85),
           (x + r * 0.97, y - r * 0.12), (x + r * 0.55, y - r * 0.55), (x + r * 0.05, y - r * 0.62), (x - r * 0.5, y - r * 0.45)]
    p.shape(top, hair, 'navy', 3.5, k=k + 24)
    p.line([(x + r * 0.05, y - r * 1.1), (x + r * 0.02, y - r * 0.65)], 'hair2', 2.5, k=k + 25)


def juliane_seated(p, x, y, s=1.0, glasses=True, look=(0, 0), wind=0.0, mood='neutral', belt=True, k=0, arms='lap', eye_open=1.0):
    """Frontal seated figure; (x,y) = hip centre. Unit ~ head radius 40*s."""
    r = 40 * s
    # legs (bent, knees forward then down)
    for side in (-1, 1):
        lx = x + side * r * 0.42
        p.shape([(lx - r * 0.25, y), (lx + r * 0.25, y), (lx + r * 0.22, y + r * 1.9), (lx - r * 0.2, y + r * 1.9)], 'skin', 'navy', 3.2, smooth=False, k=k + 30 + side)
        p.ellipse(lx + side * r * 0.05, y + r * 2.0, r * 0.3, r * 0.14, 'brown2', 'navy', 3, k=k + 33 + side)
    # dress / torso
    p.shape([(x - r * 0.75, y - r * 2.0), (x + r * 0.75, y - r * 2.0), (x + r * 0.95, y + r * 0.55), (x - r * 0.95, y + r * 0.55)],
            'dress', 'navy', 3.6, k=k + 36)
    p.line([(x - r * 0.5, y + r * 0.2), (x + r * 0.5, y + r * 0.25)], 'dress2', 3, k=k + 37)
    # arms
    for side in (-1, 1):
        sx = x + side * r * 0.8
        if arms == 'lap':
            pts = [(sx, y - r * 1.9), (sx + side * r * 0.25, y - r * 0.8), (x + side * r * 0.35, y + r * 0.1)]
        elif arms == 'grip':
            pts = [(sx, y - r * 1.9), (sx + side * r * 0.55, y - r * 0.9), (sx + side * r * 0.75, y - r * 0.1)]
        else:  # up (wind)
            pts = [(sx, y - r * 1.9), (sx + side * r * 0.7, y - r * 2.3), (sx + side * r * 1.0, y - r * 2.9)]
        p.line(pts, 'skin2', r * 0.36, k=k + 40 + side)
        p.line(pts, 'skin', r * 0.25, k=k + 42 + side)
        p.circle(pts[-1][0], pts[-1][1], r * 0.15, 'skin', 'navy', 2.6, k=k + 44 + side)
    # neck + head
    p.rect(x - r * 0.18, y - r * 2.3, r * 0.36, r * 0.4, 'skin', None, 0, k=k + 46)
    head(p, x, y - r * 3.05, r, glasses=glasses, look=look, wind=wind, mood=mood, k=k + 50, eye_open=eye_open)
    if belt:
        p.shape([(x - r * 1.15, y - r * 0.1), (x + r * 1.15, y - r * 0.1), (x + r * 1.15, y + r * 0.2), (x - r * 1.15, y + r * 0.2)],
                'storm2', 'navy', 3, smooth=False, k=k + 60)
        p.rect(x - r * 0.18, y - r * 0.16, r * 0.36, r * 0.4, 'stormlight', 'navy', 2.6, k=k + 61)


def juliane_side(p, x, y, s=1.0, phase=0.0, walking=True, glasses=False, swollen=True, facing=1, tired=0.0,
                 look_up=0.0, wading=0.0, k=0, mood='neutral', hold_shoulder=False, crouch=0.0):
    """Side-ish view standing/walking figure; (x,y)=feet ground point. Height ~ 330*s."""
    r = 38 * s
    f = facing
    stoop = tired * 0.18 + crouch * 0.3
    hip = (x, y - r * 3.6 * (1 - crouch * 0.35))
    sw = math.sin(phase) if walking else 0.0
    # legs
    for i, side in enumerate((-1, 1)):
        a = sw * 0.45 * side
        knee = (hip[0] + math.sin(a) * r * 1.8 * f + (crouch * r * 1.2 * f), hip[1] + math.cos(a) * r * 1.8 * (1 - crouch * 0.5))
        foot = (knee[0] + math.sin(a * 0.6 - 0.1 * abs(sw)) * r * 1.8 * f - crouch * r * 0.6 * f, y - max(0, -math.cos(phase + i * math.pi)) * r * 0.25 * walking)
        col = 'skin' if i == 1 else 'skin2'
        p.line([hip, knee, foot], 'navy', r * 0.42, k=k + 70 + i)
        p.line([hip, knee, foot], col, r * 0.3, k=k + 72 + i)
        if i == 0:
            p.ellipse(foot[0] + f * r * 0.2, foot[1], r * 0.32, r * 0.13, 'brown2', 'navy', 2.6, k=k + 74)  # one sandal
        else:
            p.ellipse(foot[0] + f * r * 0.18, foot[1], r * 0.28, r * 0.12, 'skin', 'navy', 2.6, k=k + 75)  # bare foot
    # body (dress)
    sh = (hip[0] + f * stoop * r * 2.4, hip[1] - r * 2.6 * (1 - stoop * 0.25))
    body = [(sh[0] - r * 0.65, sh[1]), (sh[0] + r * 0.65, sh[1]), (hip[0] + r * 0.95, hip[1] + r * 0.6), (hip[0] - r * 0.95, hip[1] + r * 0.6)]
    p.shape(body, 'dress', 'navy', 3.4, k=k + 76)
    # scratches (symbolic)
    if swollen:
        for j in range(3):
            bx = hip[0] - r * 0.1 + j * r * 0.12
            p.line([(bx, hip[1] + r * 1.1 + j * r * 0.3), (bx + r * 0.25, hip[1] + r * 1.25 + j * r * 0.3)], 'red', 2.2, alpha=0.6, k=k + 77 + j)
    # arms
    for i, side in enumerate((-1, 1)):
        a = -sw * 0.5 * side
        if hold_shoulder and i == 1:
            pts = [(sh[0], sh[1] + r * 0.2), (sh[0] + f * r * 0.7, sh[1] + r * 1.1), (sh[0] - f * r * 0.25, sh[1] + r * 0.25)]
        elif wading > 0.5:
            pts = [(sh[0], sh[1] + r * 0.2), (sh[0] + f * r * 0.8, sh[1] + r * 1.2), (sh[0] + f * r * 1.5, sh[1] + r * 1.5 + math.sin(phase + i) * r * 0.2)]
        else:
            el = (sh[0] + math.sin(a) * r * 1.2 * f, sh[1] + r * 1.25)
            pts = [(sh[0], sh[1] + r * 0.2), el, (el[0] + math.sin(a + 0.4) * r * 0.9 * f, el[1] + r * 1.0 - tired * r * 0.1)]
        col = 'skin' if i == 1 else 'skin2'
        p.line(pts, 'navy', r * 0.34, k=k + 80 + i)
        p.line(pts, col, r * 0.23, k=k + 82 + i)
    # head
    hx, hy = sh[0] + f * r * (0.15 + stoop * 0.8), sh[1] - r * 1.15 + stoop * r * 0.6
    p.rect(sh[0] - r * 0.15, sh[1] - r * 0.4, r * 0.3, r * 0.45, 'skin', None, 0, k=k + 84)
    head(p, hx, hy, r, glasses=glasses, swollen=swollen, look=(f * 0.6, -look_up * 1.4), k=k + 90, tired=tired,
         face_dir=f * 0.5, mood=mood)


# ---------------------------------------------------------------- other people
def adult(p, x, y, s=1.0, hair='mom_hair', top='seat', bun=True, k=0, facing=1, phase=0.0, walking=False,
          arm_point=0.0, beard=False, hat=False, skin='skin', look=(0, 0), crouch=0.0, legs='storm2', smile=False):
    r = 40 * s
    f = facing
    hip = (x, y - r * 4.0 * (1 - crouch * 0.3))
    sw = math.sin(phase) if walking else 0
    for i, side in enumerate((-1, 1)):
        a = sw * 0.4 * side
        knee = (hip[0] + math.sin(a) * r * 2.0 * f + crouch * r * 1.5 * f, hip[1] + math.cos(a) * r * 2.0 * (1 - crouch * 0.45))
        foot = (knee[0] + math.sin(a * 0.5) * r * 2.0 * f - crouch * r * 0.5 * f, y)
        p.line([hip, knee, foot], 'navy', r * 0.5, k=k + 1 + i)
        p.line([hip, knee, foot], legs, r * 0.38, k=k + 3 + i)
        p.ellipse(foot[0] + f * r * 0.2, foot[1], r * 0.34, r * 0.14, 'dark', 'navy', 2.4, k=k + 5 + i)
    sh = (hip[0] + crouch * f * r * 0.9, hip[1] - r * 2.9)
    p.shape([(sh[0] - r * 0.8, sh[1]), (sh[0] + r * 0.8, sh[1]), (hip[0] + r * 0.85, hip[1] + r * 0.2), (hip[0] - r * 0.85, hip[1] + r * 0.2)],
            top, 'navy', 3.4, k=k + 7)
    for i, side in enumerate((-1, 1)):
        if i == 1 and arm_point > 0:
            ang = -0.2 - arm_point * 0.3
            el = (sh[0] + f * r * 1.0, sh[1] + r * 0.6)
            hand = (el[0] + f * r * 1.3 * math.cos(ang), el[1] + r * 1.3 * math.sin(-ang) * 0.4 + r * 0.6 * (1 - arm_point))
            pts = [(sh[0], sh[1] + r * 0.2), el, hand]
        else:
            a = -sw * 0.45 * side
            el = (sh[0] + math.sin(a) * r * 1.3 * f, sh[1] + r * 1.35)
            pts = [(sh[0], sh[1] + r * 0.2), el, (el[0] + math.sin(a + 0.3) * r * 0.9 * f, el[1] + r * 1.1)]
        p.line(pts, 'navy', r * 0.4, k=k + 9 + i)
        p.line(pts, top, r * 0.28, k=k + 11 + i)
        p.circle(pts[-1][0], pts[-1][1], r * 0.17, skin, 'navy', 2.4, k=k + 13 + i)
    hx, hy = sh[0] + f * r * 0.15, sh[1] - r * 1.25
    p.rect(sh[0] - r * 0.2, sh[1] - r * 0.45, r * 0.4, r * 0.5, skin, None, 0, k=k + 15)
    if bun:
        p.circle(hx - f * r * 0.65, hy - r * 0.55, r * 0.38, hair, 'navy', 3, k=k + 16)
    p.ellipse(hx, hy, r * 0.85, r * 0.95, skin, 'navy', 3.4, k=k + 17)
    p.shape([(hx - r * 0.9, hy + r * 0.05), (hx - r * 0.75, hy - r * 0.75), (hx, hy - r * 1.05), (hx + r * 0.78, hy - r * 0.7),
             (hx + r * 0.88, hy - r * 0.05), (hx + r * 0.4, hy - r * 0.5), (hx - r * 0.4, hy - r * 0.45)], hair, 'navy', 3.2, k=k + 18)
    for side in (-1, 1):
        p.ellipse(hx + side * r * 0.32 + f * r * 0.12 + look[0] * r * 0.05, hy + r * 0.05 + look[1] * r * 0.05, r * 0.08, r * 0.11, 'navy', None, 0, k=k + 19 + side)
    if smile:
        p.line([(hx - r * 0.18 + f * r * 0.1, hy + r * 0.48), (hx + f * r * 0.1, hy + r * 0.56), (hx + r * 0.18 + f * r * 0.1, hy + r * 0.48)], 'navy', 2.8, k=k + 22)
    else:
        p.line([(hx - r * 0.14 + f * r * 0.1, hy + r * 0.52), (hx + r * 0.14 + f * r * 0.1, hy + r * 0.52)], 'navy', 2.8, k=k + 22)
    if beard:
        p.shape([(hx - r * 0.7, hy + r * 0.2), (hx + r * 0.7, hy + r * 0.2), (hx + r * 0.45, hy + r * 0.85), (hx, hy + r * 1.0), (hx - r * 0.45, hy + r * 0.85)],
                hair, 'navy', 2.6, k=k + 23, alpha=0.9)
    if hat:
        p.ellipse(hx, hy - r * 0.65, r * 1.25, r * 0.25, 'tan', 'navy', 3, k=k + 24)
        p.shape([(hx - r * 0.65, hy - r * 0.7), (hx - r * 0.55, hy - r * 1.35), (hx + r * 0.55, hy - r * 1.35), (hx + r * 0.65, hy - r * 0.7)], 'tan', 'navy', 3, k=k + 25)


# ---------------------------------------------------------------- aircraft
def electra(p, x, y, s=1.0, k=0, alpha=1.0, props_t=0.0, facing=1, parts=None, sep=0.0, rot=0.0):
    """Side view of a Lockheed L-188 Electra in LANSA-like livery. (x,y)=centre. Length ~ 900*s.
    sep>0 separates structure into drifting sections (stylised, no fire)."""
    p.push(x, y, rot=rot, sx=s * facing, sy=s)
    def off(i):
        if sep <= 0:
            return (0, 0, 0)
        d = [(-60, -30, -8), (0, 10, 3), (70, 35, 10), (20, -70, -14), (110, -20, 12)][i]
        return (d[0] * sep, d[1] * sep, d[2] * sep)
    # tail section
    ox, oy, orr = off(0)
    p.push(ox - 300, oy, rot=orr); p.push(300, 0)
    p.shape([(-450, -10), (-300, -40), (-300, 40), (-440, 18)], 'white', 'navy', 4, k=k + 1, alpha=alpha)
    p.shape([(-430, -10), (-470, -170), (-420, -170), (-330, -40)], 'white', 'navy', 4, k=k + 2, alpha=alpha)
    p.shape([(-452, -60), (-462, -150), (-447, -150), (-437, -60)], 'red', None, 0, k=k + 3, alpha=alpha, smooth=False)
    p.shape([(-430, -60), (-442, -150), (-425, -150), (-410, -60)], 'riverdeep', None, 0, k=k + 4, alpha=alpha, smooth=False)
    p.shape([(-460, 0), (-520, -12), (-515, 6), (-430, 15)], 'white', 'navy', 3.5, k=k + 5, alpha=alpha)
    p.pop(); p.pop()
    # fuselage mid
    ox, oy, orr = off(1)
    p.push(ox, oy, rot=orr)
    body = [(-305, -42), (180, -48), (180, 48), (-305, 40)]
    p.shape(body, 'white', 'navy', 4.5, smooth=False, k=k + 6, alpha=alpha)
    p.shape([(-300, 6), (180, 4), (180, 18), (-300, 20)], 'riverdeep', None, 0, smooth=False, k=k + 7, alpha=alpha)
    for i in range(11):
        p.ellipse(-270 + i * 42, -12, 9, 11, 'sky', 'navy', 2.2, k=k + 8 + i, alpha=alpha)
    p.pop()
    # nose
    ox, oy, orr = off(2)
    p.push(ox, oy, rot=orr)
    p.shape([(178, -48), (300, -40), (380, -10), (392, 12), (360, 38), (178, 48)], 'white', 'navy', 4.5, k=k + 20, alpha=alpha)
    p.shape([(180, 4), (360, 8), (370, 22), (180, 18)], 'riverdeep', None, 0, k=k + 21, alpha=alpha)
    p.shape([(318, -32), (352, -22), (360, -10), (325, -12)], 'sky', 'navy', 2.5, k=k + 22, alpha=alpha)
    p.pop()
    # wing + engines (near wing, the "right" wing in side view toward viewer)
    ox, oy, orr = off(3)
    p.push(ox, oy, rot=orr)
    p.shape([(-90, 14), (110, 12), (95, 30), (-70, 34)], 'stormlight', 'navy', 4, k=k + 23, alpha=alpha)
    for j, ex in enumerate((-40, 50)):
        p.shape([(ex - 25, 10), (ex + 95, 0), (ex + 100, 30), (ex - 25, 36)], 'white', 'navy', 3.6, k=k + 24 + j, alpha=alpha)
        # propeller blur
        pa = props_t * 40 + j
        for b in range(4):
            a = pa + b * math.pi / 2
            p.line([(ex + 100, 15), (ex + 103, 15 + math.sin(a) * 45)], 'navy', 4, alpha=alpha * 0.6, k=k + 30 + b)
        p.ellipse(ex + 102, 15, 6, 48, 'stormlight', None, 0, alpha=alpha * 0.25, k=k + 34)
    p.pop()
    p.pop()


def electra_top(p, x, y, s=1.0, k=0, alpha=1.0, rot=0.0, shadow=False):
    """Plan view (seen from above / below)."""
    col = 'dark' if shadow else 'white'
    line = None if shadow else 'navy'
    p.push(x, y, rot=rot, s=s)
    p.shape([(-30, -300), (30, -300), (34, 260), (0, 320), (-34, 260)], col, line, 4, k=k + 1, alpha=alpha)
    p.shape([(-430, 10), (430, 10), (420, 60), (-420, 60)], col, line, 4, k=k + 2, alpha=alpha, smooth=False)
    p.shape([(-150, -270), (150, -270), (140, -240), (-140, -240)], col, line, 3.5, k=k + 3, alpha=alpha, smooth=False)
    for ex in (-300, -150, 150, 300):
        p.ellipse(ex, 40, 18, 70, col, line, 3, k=k + 4 + ex, alpha=alpha)
    p.pop()


def small_plane_side(p, x, y, s=1.0, k=0, alpha=1.0, facing=1):
    p.push(x, y, sx=s * facing, sy=s)
    p.shape([(-120, -8), (100, -14), (140, 0), (100, 14), (-120, 8)], 'stormlight', 'navy', 4, k=k + 1, alpha=alpha)
    p.shape([(-110, -6), (-140, -50), (-120, -50), (-90, -8)], 'stormlight', 'navy', 3.5, k=k + 2, alpha=alpha)
    p.shape([(-10, -4), (40, -4), (20, 40), (-20, 40)], 'storm3', 'navy', 3.5, k=k + 3, alpha=alpha)
    p.line([(142, -30), (142, 30)], 'navy', 3, alpha=alpha * 0.6, k=k + 4)
    p.pop()


def seat_row(p, x, y, s=1.0, rot=0.0, k=0, with_juliane=True, wind=0.0, glasses=True, alpha=1.0, mood='neutral'):
    """Three-seat row, frontal. (x,y)=centre. Width ~ 420*s. Juliane in the right-most (window) seat."""
    p.push(x, y, rot=rot, s=s)
    for i in range(3):
        cx = -140 + i * 140
        # seat back
        p.shape([(cx - 62, -200), (cx + 62, -200), (cx + 58, 20), (cx - 58, 20)], 'seat', 'navy', 4.2, k=k + i * 5, alpha=alpha)
        p.shape([(cx - 50, -205), (cx + 50, -205), (cx + 46, -160), (cx - 46, -160)], 'white', 'navy', 3, k=k + i * 5 + 1, alpha=alpha)
        # cushion
        p.shape([(cx - 66, 10), (cx + 66, 10), (cx + 70, 60), (cx - 70, 60)], 'seat2', 'navy', 4, k=k + i * 5 + 2, alpha=alpha)
    # frame + legs
    p.shape([(-215, 55), (215, 55), (215, 75), (-215, 75)], 'storm2', 'navy', 3.5, smooth=False, k=k + 20, alpha=alpha)
    for lx in (-160, 160):
        p.line([(lx, 75), (lx - 20, 160), (lx + 30, 160)], 'navy', 7, k=k + 21 + lx, alpha=alpha)
    # armrests
    for ax in (-210, -70, 70, 210):
        p.shape([(ax - 10, -40), (ax + 10, -40), (ax + 10, 30), (ax - 10, 30)], 'storm', 'navy', 2.6, smooth=False, k=k + 25 + ax, alpha=alpha)
    if with_juliane:
        juliane_seated(p, 140, 40, s=1.0, glasses=glasses, wind=wind, k=k + 100, arms='grip', mood=mood)
    p.pop()


# ---------------------------------------------------------------- weather & nature
def cloud(p, x, y, r, col='storm', k=0, alpha=1.0, line='navy', t=0.0):
    p.layer(alpha)
    for i in range(6):
        a = i / 6 * math.pi
        bx = x + math.cos(a + math.pi) * r * 1.1
        by = y - math.sin(a) * r * 0.45 + r * 0.15
        p.blob(bx, by, r * (0.55 + 0.25 * abs(hnoise(i, k))), col, line, 3.5, k=k + i, n=10, amp=0.12, wobble_t=t * 0.6)
    p.blob(x, y + r * 0.1, r * 0.8, col, None, 0, k=k + 9, n=10, amp=0.1)
    p.c.restore()


def rain(p, t, x0, y0, w, h, n=120, angle=0.25, length=40, alpha=0.55, col='navy', k=0, speed=1600):
    for i in range(n):
        rx = x0 + ((hnoise(i, k) + 1) / 2) * w
        ry = y0 + (((hnoise(i, k, 2) + 1) / 2) * h + t * speed) % h
        p.line([(rx, ry), (rx - angle * length, ry + length)], col, 2.2, alpha=alpha, jit=0, smooth=False)


def lightning(p, x0, y0, x1, y1, k=0, alpha=1.0, w=7):
    pts = [(x0, y0)]
    n = 9
    for i in range(1, n):
        u = i / n
        pts.append((lerp(x0, x1, u) + hnoise(i, k) * 40, lerp(y0, y1, u)))
    pts.append((x1, y1))
    p.stroke(p.poly_path(pts, False), C('flash'), w * 3, alpha * 0.35)
    p.stroke(p.poly_path(pts, False), C('flash'), w, alpha)
    p.stroke(p.poly_path(pts, False), C('navy'), w * 0.25, alpha * 0.5)


def tree_crown(p, x, y, r, k=0, shade=0, t=0.0, line_w=3.2):
    cols = [('green', 'emerald'), ('deep', 'green'), ('green2', 'moss'), ('emerald', 'lime')][shade % 4]
    sway = math.sin(t * 1.2 + k) * r * 0.02
    p.blob(x + sway, y, r, cols[0], 'navy', line_w, k=k, n=11, amp=0.2, wobble_t=t)
    p.blob(x - r * 0.25 + sway, y - r * 0.25, r * 0.55, cols[1], None, 0, k=k + 1, n=9, amp=0.2, alpha=0.8)


def canopy(p, x0, y0, w, h, density=1.0, k=0, t=0.0, rsize=80, river=None, line_w=3.0):
    """Top-down canopy field. river: list of (x,y) pts to keep clear and draw as river."""
    p.rect(x0, y0, w, h, 'deep', None, 0, k=k)
    cols = int(w / (rsize * 1.1 / density)) + 2
    rows = int(h / (rsize * 0.95 / density)) + 2
    items = []
    for j in range(rows):
        for i in range(cols):
            cx = x0 + (i + 0.5 * (j % 2)) * rsize * 1.1 / density + hnoise(i, j, k) * rsize * 0.3
            cy = y0 + j * rsize * 0.95 / density + hnoise(j, i, k + 1) * rsize * 0.3
            rr = rsize * (0.6 + 0.25 * abs(hnoise(i * 3, j * 7, k)))
            items.append((cy, cx, rr, int(abs(hnoise(i, j, 9)) * 4), i * 131 + j * 17))
    if river is not None:
        p.line(river, 'riverdeep', rsize * 1.35, jit=0, k=k + 5)
        p.line(river, 'river', rsize * 1.0, jit=0, k=k + 6)
        p.line(river, 'river2', rsize * 0.25, alpha=0.5, jit=0, k=k + 7)
    items.sort()
    for cy, cx, rr, sh, kk in items:
        if river is not None:
            dmin = min((cx - rx) ** 2 + (cy - ry) ** 2 for rx, ry in river[::2])
            if dmin < (rsize * 0.9) ** 2:
                continue
        tree_crown(p, cx, cy, rr, k=kk, shade=sh, t=t, line_w=line_w)


def trunk(p, x, y_top, y_bot, w, k=0, col='bark'):
    p.shape([(x - w / 2, y_top), (x + w / 2, y_top), (x + w * 0.62, y_bot), (x + w * 1.0, y_bot + 10), (x - w * 1.0, y_bot + 10), (x - w * 0.62, y_bot)],
            col, 'navy', 4, k=k)
    for i in range(3):
        xx = x - w * 0.25 + i * w * 0.25
        p.line([(xx, y_top + 40 + i * 30), (xx + hnoise(i, k) * 8, (y_top + y_bot) / 2), (xx - 4, y_bot - 30)], 'brown2', 2.5, alpha=0.6, k=k + i)


def fern(p, x, y, s=1.0, k=0, t=0.0, col='moss', flip=1):
    for i in range(5):
        ang = -math.pi / 2 + (i - 2) * 0.42 * flip + math.sin(t * 1.5 + i + k) * 0.04
        L = 140 * s * (1 - abs(i - 2) * 0.15)
        ex, ey = x + math.cos(ang) * L, y + math.sin(ang) * L
        mx, my = x + math.cos(ang) * L * 0.5 + math.cos(ang + 1.2) * 20 * s, y + math.sin(ang) * L * 0.5
        p.shape([(x, y), (mx + 20 * s, my), (ex, ey), (mx - 20 * s, my + 10 * s)], col, 'navy', 3, k=k + i)


def leaf(p, x, y, s, ang, col='green2', k=0, alpha=1.0):
    p.push(x, y, rot=ang, s=s)
    p.shape([(0, 0), (30, -14), (70, 0), (30, 14)], col, 'navy', 2.6, k=k, alpha=alpha)
    p.line([(0, 0), (66, 0)], 'navy', 1.6, alpha=alpha * 0.6, k=k + 1)
    p.pop()


def bird(p, x, y, s=1.0, t=0.0, k=0, col='navy', alpha=0.85):
    fl = math.sin(t * 9 + k) * 0.6
    p.line([(x - 22 * s, y - 10 * s * fl), (x, y), (x + 22 * s, y - 10 * s * fl)], col, 3, alpha=alpha, k=k)


def boat(p, x, y, s=1.0, k=0, alpha=1.0, bob=0.0):
    p.push(x, y + bob, s=s)
    p.shape([(-230, -20), (230, -30), (190, 35), (-190, 35)], 'brown', 'navy', 4.5, k=k, alpha=alpha)
    p.shape([(-220, -18), (220, -28), (212, -12), (-212, -6)], 'tan', 'navy', 2.6, k=k + 1, alpha=alpha)
    for i in range(3):
        p.line([(-150 + i * 150, -20), (-140 + i * 150, 28)], 'brown2', 3, alpha=alpha * 0.7, k=k + 2 + i)
    # small outboard motor
    p.shape([(225, -40), (255, -40), (252, 25), (230, 25)], 'storm2', 'navy', 3, k=k + 6, alpha=alpha)
    p.line([(-230, -20), (-300, 30)], 'brown2', 3, alpha=alpha, k=k + 7)  # mooring rope
    p.pop()


def water_lines(p, x0, y0, w, h, t, n=14, k=0, col='river2', alpha=0.7, speed=60):
    for i in range(n):
        yy = y0 + (hnoise(i, k) + 1) / 2 * h
        xx = x0 + (((hnoise(i, k, 4) + 1) / 2) * w + t * speed) % w
        L = 40 + 30 * abs(hnoise(i, k, 6))
        p.line([(xx, yy), (xx + L * 0.5, yy - 3), (xx + L, yy)], col, 3, alpha=alpha, k=k + i)


def sweets(p, x, y, n, s=1.0, k=0, alpha=1.0):
    cols = ['red', 'gold', 'emerald', 'river', 'purple', 'red', 'gold', 'emerald']
    for i in range(n):
        cx = x + i * 58 * s
        p.push(cx, y, s=s, rot=hnoise(i, k) * 0.3)
        p.shape([(-30, -10), (-40, -20), (-40, 20), (-30, 10)], cols[i % len(cols)], 'navy', 2.4, k=k + i, alpha=alpha, smooth=False)
        p.shape([(30, -10), (40, -20), (40, 20), (30, 10)], cols[i % len(cols)], 'navy', 2.4, k=k + i + 9, alpha=alpha, smooth=False)
        p.ellipse(0, 0, 32, 17, cols[i % len(cols)], 'navy', 3, k=k + i + 20, alpha=alpha)
        p.pop()


def light_rays(p, x, y, n=5, length=1400, spread=0.5, alpha=0.18, t=0.0, col='flash'):
    for i in range(n):
        a = math.pi / 2 + (i - (n - 1) / 2) * spread / n + 0.15
        w = 60 + 40 * abs(hnoise(i, 3))
        al = alpha * (0.7 + 0.3 * math.sin(t * 0.8 + i))
        x1, y1 = x + math.cos(a) * length, y + math.sin(a) * length
        path = p.poly_path([(x - w * 0.3, y), (x + w * 0.3, y), (x1 + w, y1), (x1 - w, y1)])
        p.fill(path, C(col), al)
