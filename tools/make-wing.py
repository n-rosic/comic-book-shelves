"""Draws the wing and the fur of a fruit bat: python3 tools/make-wing.py OUT_DIR"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OUT = sys.argv[1]
W, H = 1040, 780
rng = np.random.default_rng(3)
noise = lambda sx, sy, h=H, w=W: (lambda n: n / n.std())(nd.gaussian_filter(rng.standard_normal((h, w)), (sy, sx)))
bez = lambda a, b, c: (lambda t: (1 - t)[:, None]**2 * np.array(a) + 2 * (t * (1 - t))[:, None] * np.array(b) + (t**2)[:, None] * np.array(c))

SH, EL, WR = (40, 330), (200, 440), (410, 120)  # shoulder, elbow, wrist
F3, F4, F5 = bez(WR, (740, 40), (1010, 290)), bez(WR, (700, 260), (850, 610)), bez(WR, (560, 370), (600, 730))
arm = lambda a, b: (lambda t: np.array(a) + t[:, None] * (np.array(b) - np.array(a)))
LEG = bez(EL, (190, 580), (110, 740))

u_map = np.full((H, W), np.nan); v_map = np.full((H, W), np.nan); part = np.zeros((H, W), int)


def patch(a, b, sag, k, n=1700):
    """Skin between two bones; `sag` is how deep its free edge curves in."""
    u = np.linspace(0, 1, n); v = np.linspace(0, 1, n)
    for ui in u:
        vv = v * (1 - sag * np.sin(np.pi * ui) ** .8)
        p = a(vv) * (1 - ui) + b(vv) * ui
        x, y = p[:, 0].astype(int), p[:, 1].astype(int)
        ok = (x >= 0) & (x < W) & (y >= 0) & (y < H)
        u_map[y[ok], x[ok]] = ui; v_map[y[ok], x[ok]] = v[ok]; part[y[ok], x[ok]] = k


patch(arm(EL, WR), arm(EL, SH), .34, 1)
patch(LEG, bez(SH, (20, 540), (30, 740)), .10, 2)
patch(F5, LEG, .27, 3)
patch(F4, F5, .30, 4)
patch(F3, F4, .30, 5)
skin = nd.binary_closing(part > 0, iterations=2)
idx = nd.distance_transform_edt(np.isnan(u_map), return_distances=False, return_indices=True)
u, v = u_map[tuple(idx)], v_map[tuple(idx)]

# the skin billows between the bones, with fine folds running to the free edge and small creases across
fold = np.zeros((H, W))
for k in range(1, 6):
    m = part == k
    table = nd.gaussian_filter1d(rng.standard_normal(600), 3.2); table /= table.std()
    t2 = nd.gaussian_filter(rng.standard_normal((400, 400)), (2, 26)); t2 /= t2.std()
    f = np.interp(u * 599, np.arange(600), table) * (.35 + v) + t2[(v * 399).astype(int), (u * 399).astype(int)] * .55
    fold[m] = f[m]
billow = np.sin(np.pi * np.clip(u, 0, 1)) ** .7
height = nd.gaussian_filter(billow * 46 * (.4 + v), 2.5) + nd.gaussian_filter(fold, 1.0) * 1.15 + noise(1.3, 1.3) * .16
gy, gx = np.gradient(height); nz = 1 / np.sqrt(1 + (gx * .75) ** 2 + (gy * .75) ** 2)
light = np.clip((gx * .75 * .42 + gy * .75 * .62) * nz + nz * .66, 0, 1)
gloss = np.clip((gx * .3 + gy * .5) * nz + nz * .81, 0, 1) ** 26

# blood vessels: trees that leave the bones and thin out
S = 2; veins = Image.new('L', (W * S, H * S)); pen = ImageDraw.Draw(veins)
def vein(x, y, a, w, n):
    for _ in range(n):
        a += rng.normal(0, .16); x2, y2 = x + np.cos(a) * 9, y + np.sin(a) * 9
        pen.line([x * S, y * S, x2 * S, y2 * S], fill=int(80 + 45 * w), width=max(1, round(w * S * .7))); x, y = x2, y2
        if w > .7 and rng.random() < .16: vein(x, y, a + rng.choice([-1, 1]) * rng.uniform(.5, .9), w * .6, int(n * .6))
for c, spread in ((F3, 1.9), (F4, 2.2), (F5, 2.4), (F5, .9), (LEG, .4), (F4, 1.0)):
    for t in np.linspace(.08, .75, 6):
        x, y = c(np.array([t]))[0]; vein(x, y, spread + rng.normal(0, .3), rng.uniform(1.2, 2.2), int(rng.uniform(12, 24)))
veins = nd.gaussian_filter(np.asarray(veins.resize((W, H), Image.LANCZOS)) / 255., .7)

thin = np.clip(billow * (.35 + .65 * v), 0, 1)  # thin skin lets warm light through
rgb = np.array([.115, .075, .068]) * (1 - thin[..., None]) + np.array([.40, .185, .125]) * thin[..., None]
rgb = rgb * (.35 + 1.05 * light[..., None]) * (1 + noise(9, 9)[..., None] * .06) - veins[..., None] * np.array([.10, .085, .07]) * 1.3
rgb += gloss[..., None] * np.array([.10, .08, .075])
edge = nd.distance_transform_edt(skin); rgb *= np.clip(.55 + edge / 11, .55, 1)[..., None]
alpha = nd.gaussian_filter(skin * 1., .9)

# bones and arm: tapering, lit from above, with knuckles
def bone(c, r0, r1, joints=(), tone=(.33, .215, .18)):
    global rgb, alpha
    t = np.linspace(0, 1, 260); p = c(t); r = r0 + (r1 - r0) * t
    for j in joints: r = r + r0 * .55 * np.exp(-((t - j) / .022) ** 2)
    d = np.full((H, W), 9.); side = np.zeros((H, W))
    for (x, y), rr in zip(p, r):
        a, b, e, f = max(0, int(x - rr - 2)), min(W, int(x + rr + 3)), max(0, int(y - rr - 2)), min(H, int(y + rr + 3))
        if a >= b or e >= f: continue
        yy, xx = np.mgrid[e:f, a:b]; q = np.hypot(xx - x, yy - y) / rr; m = q < d[e:f, a:b]
        d[e:f, a:b] = np.where(m, q, d[e:f, a:b]); side[e:f, a:b] = np.where(m, ((xx - x) * -.45 + (yy - y) * -.89) / rr, side[e:f, a:b])
    cover = np.clip((1 - d) * 4, 0, 1)[..., None]
    lit = np.clip(.46 + side * .62, .08, 1.2)[..., None]
    shine = np.clip(1 - np.abs(side - .52) * 4, 0, 1)[..., None] * .22
    col = np.array(tone) * (.35 + 1.35 * lit) * (1 + noise(3, 3)[..., None] * .07) + shine
    shadow = np.clip(nd.gaussian_filter(cover[..., 0], 5) * .55, 0, 1)[..., None]
    rgb = rgb * (1 - shadow * (1 - cover)); rgb = rgb * (1 - cover) + col * cover; alpha = np.maximum(alpha, cover[..., 0])

bone(F5, 7, 2.2, (.36, .68)); bone(F4, 7, 2.2, (.38, .7)); bone(F3, 8, 2.4, (.40, .72)); bone(LEG, 9, 4)
bone(arm(SH, EL), 26, 15); bone(arm(EL, WR), 16, 10, (.0,)); bone(arm(WR, WR), 13, 13)
bone(bez(WR, (404, 78), (424, 56)), 7, 4); bone(bez((424, 56), (444, 44), (440, 74)), 4.5, .8, tone=(.12, .10, .10))

def fur(shape, draw):
    """Hair drawn strand by strand, dark ones first."""
    global rgb, alpha
    im = Image.new('RGBA', (W * S, H * S), (30, 17, 12, 0)); draw(ImageDraw.Draw(im))
    a = np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.
    k = a[..., 3:]; rgb = rgb * (1 - k) + a[..., :3] * k; alpha = np.maximum(alpha, k[..., 0])

def hair(p, x, y, a, n, lo, hi):
    t = rng.uniform(lo, hi); c = (int(150 * t), int(88 * t), int(52 * t), 235)
    for _ in range(4):
        x2, y2 = x + np.cos(a) * n / 4, y + np.sin(a) * n / 4
        p.line([x * S, y * S, x2 * S, y2 * S], fill=c, width=2); x, y = x2, y2; a += rng.normal(0, .12)

def coat(p):
    for i in range(9000):
        f = i / 9000
        if rng.random() < .55: x, y, a = rng.gamma(1.6, 26), rng.uniform(290, 740), rng.normal(1.1, .35)
        else:
            t = rng.beta(1, 1.5); x, y = np.array(SH) + t * (np.array(EL) - np.array(SH)) + rng.normal(0, 17 * (1 - t * .5), 2); a = rng.normal(.9, .4)
        if x < 150 + (y < 460) * 60: hair(p, x, y, a, rng.uniform(14, 34), .22 + .35 * f, .5 + .75 * f)
fur(None, coat)
save = lambda name, c, a: Image.fromarray((np.dstack([np.clip(c, 0, 1), np.clip(a, 0, 1)]) * 255).astype('uint8')).save(f'{OUT}/{name}.webp', quality=80, alpha_quality=80, method=6)
save('wing', rgb, alpha)

# the furry body behind the face
W, H = 460, 560
im = Image.new('RGBA', (W * S, H * S), (30, 17, 12, 0)); p = ImageDraw.Draw(im)
p.ellipse([100 * S, 110 * S, 360 * S, 470 * S], fill=(34, 20, 14, 255))
for i in range(15000):
    f = i / 15000; q, d = rng.uniform(0, 2 * np.pi), np.sqrt(rng.random())
    x, y = 230 + np.cos(q) * d * 135, 290 + np.sin(q) * d * 190
    hair(p, x, y, np.pi / 2 + (x - 230) / 135 * -.9 + (y < 170) * np.sign(230 - x) * -.6 + rng.normal(0, .25), rng.uniform(22, 46), (.2 + .3 * f) * (1.1 - d * .35), (.45 + .8 * f) * (1.1 - d * .35))
im.resize((W, H), Image.LANCZOS).save(f'{OUT}/fur.webp', quality=78, alpha_quality=80, method=6)
