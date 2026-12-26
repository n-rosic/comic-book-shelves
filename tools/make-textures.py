"""Make the textures of the room: steel, floor and wall.

Usage: python3 tools/make-textures.py     (needs Pillow and numpy)
The steel comes from the owner's photos: the edge of a board from left-1-day-front.jpg and
the metal of a post from left-1-a.jpg. The pine floor and the plaster are generated, in the
colors of the owner's room. Everything repeats without a seam. Writes public/room/.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "room"
rng = np.random.default_rng(7)


def noise(h, w, sy, sx):
    """Smooth noise that repeats at its edges; sy and sx are the size of its spots."""
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    f = np.fft.rfft2(rng.standard_normal((h, w))) * np.exp(-2 * np.pi**2 * ((fy * sy) ** 2 + (fx * sx) ** 2))
    n = np.fft.irfft2(f, (h, w))
    return (n - n.mean()) / n.std()


def save(pixels, name, quality=82):
    image = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))
    image.save(OUT / name, quality=quality, method=6)
    print(name, image.size, (OUT / name).stat().st_size // 1024, "KB")


def photo(name):
    return ImageOps.exif_transpose(Image.open(ROOT / "photos" / name)).convert("RGB")


def cut(image, corners, size):
    """Straighten the part between four corners: top left, bottom left, bottom right, top right."""
    return image.transform(size, Image.Transform.QUAD, [v for c in corners for v in c], Image.Resampling.BICUBIC)


def neutral(p, keep=0.25):
    gray = p.mean(axis=2, keepdims=True)
    return gray + (p - p.mean(axis=(0, 1)) - gray + gray.mean()) * keep


def lip():
    k = 5712 / 1500
    corners = [(130, 819), (130, 873), (1405, 868), (1405, 815)]
    p = np.asarray(cut(photo("left-1-day-front.jpg"), [(x * k, y * k) for x, y in corners], (1600, 56))).astype(float)
    p = neutral(p)
    save((p - p.mean()) * 0.9 + 178, "lip.webp", 88)


def post():
    """Cover a strip with random pieces of the bare metal beside the slots."""
    k = 2048 / 1500
    source = photo("left-1-a.jpg")
    # the bare strip between the left edge of the post and its slots
    strip = cut(source, [(x * k, y * k) for x, y in [(50, 90), (4, 960), (36, 960), (82, 90)]], (56, 1500))
    p = neutral(np.asarray(strip).astype(float), 0.15)
    p -= np.asarray(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(24))).astype(float)
    h, w, size = 1500, 96, 48
    total, weight = np.zeros((h, w, 3)), np.zeros((h, w, 1))
    ramp = np.sin(np.linspace(0.05, np.pi - 0.05, size))
    mask = (ramp[:, None] * ramp[None])[..., None] ** 2
    for y in range(0, h, 12):
        for x in range(-size // 2, w, 12):
            sy, sx = rng.integers(0, p.shape[0] - size), rng.integers(0, p.shape[1] - size + 1)
            piece = p[sy : sy + size, sx : sx + size]
            ys, xs = (np.arange(size) + y) % h, np.arange(size) + x
            ok = (xs >= 0) & (xs < w)
            total[np.ix_(ys, xs[ok])] += piece[:, ok] * mask[:, ok]
            weight[np.ix_(ys, xs[ok])] += mask[:, ok]
    out = total / weight
    out *= 6.5 / out.std()
    spangle = noise(h, w, 9, 6) * 3 + noise(h, w, 60, 40) * 3 + noise(h, w, 0.6, 0.6) * 2.5
    save(out + spangle[..., None] + np.array([176, 180, 181]), "post.webp", 86)


def board(h, w):
    """One pine board seen from above."""
    v = np.linspace(0, 1, h)[:, None]
    u = np.arange(w)[None]
    knots = np.zeros((h, w))
    bend = np.zeros((h, w))
    for _ in range(rng.integers(3, 6)):
        cx, cy = rng.uniform(0, w), rng.uniform(0.15, 0.85)
        r = rng.uniform(0.035, 0.1) * h
        dx = (u - cx + w / 2) % w - w / 2
        dy = (v - cy) * h
        d = np.sqrt((dx / 1.7) ** 2 + dy**2) / r
        knots = np.maximum(knots, np.clip(1.35 - d, 0, 1) + 0.35 * np.exp(-((d - 1.25) ** 2) * 14))
        # the grain flows around a knot
        bend += np.sign(dy) * np.exp(-((dx / (r * 7)) ** 2)) * np.exp(-np.abs(dy) / (r * 2.5)) * 0.11
    wave = noise(h, w, h * 0.35, w * 0.05) * 0.10 + noise(h, w, h * 0.12, w * 0.02) * 0.012
    heart = rng.uniform(0.2, 0.8)
    rings = np.abs(v - heart + wave - bend) ** 0.8 * rng.uniform(9, 14)
    phase = rings % 1
    late = np.clip(phase**3 - np.clip((phase - 0.93) / 0.07, 0, 1), 0, 1)
    fibre = noise(h, w, 0.7, 45) * 0.5 + noise(h, w, 1.6, 140) * 0.5
    tone = rng.uniform(-1, 1)
    base = np.array([205, 148, 82]) + tone * np.array([13, 13, 12])
    p = base + fibre[..., None] * np.array([5, 6, 6]) + noise(h, w, h * 0.3, 260)[..., None] * np.array([5, 6, 6])
    p -= late[..., None] * np.array([38, 45, 40])
    k = np.clip(knots, 0, 1)[..., None]
    return p * (1 - k * 0.8) + np.array([88, 46, 22]) * k * 0.8


def floor():
    """Boards along the wall; each one nearer to the viewer looks wider."""
    w, h = 4096, 1200
    rows, y, deep = [], 0, 40.0
    while y < h:
        size = int(round(deep))
        flat = Image.fromarray(np.clip(board(150, w), 0, 255).astype(np.uint8))
        p = np.asarray(flat.resize((w, size), Image.Resampling.LANCZOS)).astype(float)
        edge = max(1.6, size * 0.022)
        d = np.arange(size)[:, None, None]
        gap = np.clip((d + 0.5) / edge, 0, 1) * np.clip((size - d - 0.2) / (edge * 0.6), 0, 1)
        shine = np.exp(-(((d - edge * 2) / edge) ** 2)) * 13
        rows.append(p * (0.22 + 0.78 * gap) + shine * gap)
        y += size
        deep *= 1.27
    p = np.concatenate(rows)[:h]
    # daylight on the varnish
    p += (np.clip(noise(h, w, 170, 420), -1.5, 2)[..., None]) * 5
    save(p, "floor.webp", 74)


def wall():
    n = noise(640, 640, 1.3, 1.3) * 0.8 + noise(640, 640, 3.5, 3.5) + noise(640, 640, 90, 90) * 0.5
    light = np.gradient(n, axis=0) - np.gradient(n, axis=1) * 0.6
    # in the wall color, --wall in src/index.css
    save((244 + light / light.std() * 2.6 + n * 0.5)[..., None] * np.array([247, 245, 241]) / 255, "wall.webp", 90)


OUT.mkdir(parents=True, exist_ok=True)
lip(), post(), floor(), wall()
