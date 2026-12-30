"""Draws the ice of a frozen shelf: python3 tools/make-ice.py OUT_DIR
Frost grows in five pictures (frost-1 to frost-5); the icicles are a picture of their own."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OUT = sys.argv[1]
W, H = 1400, 440
rng = np.random.default_rng(7)


def noise(sx, sy, w=W, h=H):
    n = nd.gaussian_filter(rng.standard_normal((h, w)), (sy, sx), mode='wrap')
    return n / n.std()


def shade(height, strength):
    """Light on wet ice: a window up on the left, a darker room, and a hard glint."""
    gy, gx = np.gradient(height * strength)
    nz = 1 / np.sqrt(1 + gx**2 + gy**2)
    nx, ny = -gx * nz, -gy * nz
    light = np.clip(nx * -.45 + ny * -.62 + nz * .64, 0, 1)
    glint = np.clip(nx * -.36 + ny * -.5 + nz * .79, 0, 1) ** 60
    rim = 1 - nz  # steep sides bend the light and look denser
    return light, glint, rim


def save(name, rgb, alpha):
    a = np.dstack([np.clip(rgb, 0, 1), np.clip(alpha, 0, 1)])
    Image.fromarray((a * 255).astype('uint8')).resize((1120, 352), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=66, alpha_quality=70, method=6)


# frost feathers: every stem has close, curved barbs; each belongs to the moment it grows
S = 2
layers = [Image.new('L', (W * S, H * S)) for _ in range(5)]
pens = [ImageDraw.Draw(l) for l in layers]


def feather(x, y, angle, length, t0, depth=0):
    step, bend, n = 5, rng.normal(0, .012), int(length / 5)
    for i in range(n):
        x2, y2 = x + np.cos(angle) * step, y + np.sin(angle) * step
        f = i / n
        k = min(4, int(t0 + f * (2.6 if depth == 0 else .8)))
        pens[k].line([x * S, y * S, x2 * S, y2 * S], fill=int(235 - 60 * f), width=max(1, round((3.4 - 2 * f) if depth == 0 else 1.6)))
        for side in (-1, 1):
            reach = (length * .2 + 6) * (1 - f) ** .7 * rng.uniform(.55, 1.15)
            a = angle + side * rng.normal(.95, .08)
            if depth == 0 and i % 6 == 3 and reach > 16:
                feather(x, y, a, reach * 1.5, t0 + f * 2.6, 1)
            else:
                px, py, bits = x, y, 4
                for b in range(bits):
                    a -= side * .09
                    qx, qy = px + np.cos(a) * reach / bits, py + np.sin(a) * reach / bits
                    pens[k].line([px * S, py * S, qx * S, qy * S], fill=int(rng.uniform(90, 190) * (1 - b / 6)), width=1)
                    px, py = qx, qy
        angle += bend + rng.normal(0, .02)
        x, y = x2, y2


for _ in range(74):
    edge = rng.random()
    if edge < .42: feather(rng.uniform(0, W), H, -np.pi / 2 + rng.normal(0, .6), rng.uniform(90, 300), rng.uniform(0, 1.2))
    elif edge < .74: feather(rng.uniform(0, W), 0, np.pi / 2 + rng.normal(0, .6), rng.uniform(70, 210), rng.uniform(.2, 1.6))
    elif edge < .87: feather(0, rng.uniform(0, H), rng.normal(0, .6), rng.uniform(120, 330), rng.uniform(0, 1))
    else: feather(W, rng.uniform(0, H), np.pi + rng.normal(0, .6), rng.uniform(120, 330), rng.uniform(0, 1))

# the clear ice under the frost: runs of water that froze on their way down, bubbles and a few cracks
yy, xx = np.mgrid[0:H, 0:W]
runs = noise(9, 90) * .9 + noise(26, 60) * 1.3 + noise(5, 9) * .16
swell = np.exp(-(H - yy) / 34.) * (5 + noise(30, 6) * 1.5)
relief = runs * 2.6 + swell * 3
light, glint, rim = shade(nd.gaussian_filter(relief, 1.2), .95)
cracks = Image.new('L', (W * S, H * S)); pen = ImageDraw.Draw(cracks)
for _ in range(9):
    x, y, a = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(0, 6.3)
    for _ in range(int(rng.uniform(8, 26))):
        a += rng.normal(0, .35); nx, ny = x + np.cos(a) * 13, y + np.sin(a) * 9
        pen.line([x * S, y * S, nx * S, ny * S], fill=int(rng.uniform(90, 220)), width=int(rng.integers(1, 4))); x, y = nx, ny
cracks = np.asarray(cracks.resize((W, H), Image.LANCZOS)) / 255.
bubbles = nd.gaussian_filter((rng.random((H, W)) > .9988) * 1., 1.1) * 9
edge = np.minimum(np.minimum(xx, W - 1 - xx) / 1.6, np.minimum(yy * 1.1, (H - 1 - yy) * .9))
rime = np.clip(1 - (edge + noise(18, 12) * 13 + noise(5, 5) * 7) / 62, 0, 1)  # white, dense frost creeping in from the edges
grain = np.clip(.5 + noise(.8, .8) * .3, 0, 1)

grown = np.zeros((H, W))
for k in range(5):
    grown = np.maximum(grown, np.asarray(layers[k].resize((W, H), Image.LANCZOS)) / 255.)
    much = (k + 1) / 5
    fluff = nd.gaussian_filter(grown, 7) * .55
    crust = np.clip(rime * 1.5 - (1 - much) * 1.1, 0, 1) * (.72 + .28 * grain)
    white = np.clip(np.maximum(grown * (.75 + .35 * grain), crust) + fluff * .5, 0, 1)
    clear = much ** 1.3
    body = np.dstack([.50 + .42 * light, .68 + .30 * light, .78 + .22 * light])
    alpha_ice = (.30 + .62 * rim + .20 * light) * clear
    alpha = 1 - (1 - alpha_ice) * (1 - white * .9)
    sparkle = np.clip(glint * .9 * clear + cracks * .55 * clear + bubbles * .25 * clear, 0, 1)
    # frost catches the light on its own fine relief
    fl, fg, _ = shade(nd.gaussian_filter(white, .8), 3.2)
    frost = np.dstack([.78 + .24 * fl, .87 + .15 * fl, .94 + .08 * fl])
    mix = np.clip(white / np.maximum(alpha, .01), 0, 1)[..., None]
    rgb = body * (1 - mix) + frost * mix
    rgb = rgb * (1 - sparkle[..., None]) + sparkle[..., None]
    save(f'frost-{k + 1}', rgb, np.maximum(alpha, sparkle))

# icicles: round bodies with ripples, thick at the lip, some grown together
h = np.zeros((H, W)); x = 4.
while x < W - 6:
    r0 = rng.uniform(8, 25); L = np.clip(rng.gamma(2.1, 62) + r0 * 5, 40, H * .92)
    y = np.arange(int(L)); f = y / L
    r = r0 * (1 - f) ** .62 * (1 + .035 * np.sin(y / rng.uniform(4.5, 7) + rng.uniform(0, 6)) * (1 - f * .4)) + 9 * np.exp(-y / 9.) + 1.6 * np.exp(-((L - y - 5) / 4.) ** 2)
    mid = x + np.cumsum(rng.normal(0, .05, len(y)))
    for j, (rr, m) in enumerate(zip(r, mid)):
        a, b = max(0, int(m - rr)), min(W, int(m + rr) + 2)
        d = np.clip(1 - ((np.arange(a, b) - m) / max(rr, .6)) ** 2, 0, 1)
        h[j, a:b] = np.maximum(h[j, a:b], np.sqrt(d) * rr)
    x += r0 * rng.uniform(1.2, 4)
solid = np.clip(nd.gaussian_filter((h > .3) * 1., .7), 0, 1)
light, glint, rim = shade(nd.gaussian_filter(h, 1.) + noise(3, 14) * .35 * solid, .85)
core = nd.gaussian_filter(h, 2) / (h.max() + 1e-6)
rgb = np.dstack([.60 + .40 * light, .71 + .29 * light, .77 + .23 * light]) - (rim[..., None] * np.array([.72, .58, .46]))
glint = np.clip(glint * 1.3 + (rim > .55) * .10, 0, 1)[..., None]
rgb = rgb * (1 - glint) + glint
milky = np.exp(-yy / 40.) * .5
save('icicles', rgb * (1 - milky[..., None] * .6) + milky[..., None] * .6, solid * np.clip(.50 + .65 * rim + .25 * core + milky + glint[..., 0], 0, 1))
