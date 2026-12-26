"""Cut the spines out of the shelf photos, straighten them and build the data
for one level.

Usage: python3 tools/cut-spines.py left-1     (needs Pillow, numpy and opencv-python-headless)
Reads data/shelves/<level>.json: books in shelf order, each with its photo,
Goodreads id, height in cm and four corners (top left, top right, bottom
right, bottom left). Photos taken from below to avoid the shine make spines look
shorter, so those books also have "wide", the thickness in cm measured on a
frontal photo. A glossy spine can also have "close", a second photo with its own
corners, taken from nearer but with shine on it: the fine detail then comes from
the close photo, and from the first one wherever the close one shines. Matte black
spines can have "black", the color their background gets from top to bottom, so
that light in the room does not make one book greener than the next. Writes the images to public/spines/ and the size of
each spine to src/data/<level>.json. The order on the shelf and the details are
read by the website itself, from data/shelf-order.json and the Goodreads data.
"""
import io, json, math, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageCms, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
HEIGHT = 2200  # px; a zoomed-in level is about 1300 px high on a sharp screen


def open_photo(path):
    """Phone photos have their own color profile; without converting, colors turn dull."""
    photo = Image.open(path)
    profile = photo.info.get("icc_profile")
    if profile:
        return ImageCms.profileToProfile(photo, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB")
    return photo.convert("RGB")


def straighten(photo, corners, w, h):
    rows, rhs = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], corners):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    k = np.linalg.solve(np.array(rows, float), np.array(rhs, float))
    return photo.transform((w, h), Image.Transform.PERSPECTIVE, k, Image.Resampling.BICUBIC)


def blur(a, sigma):
    return cv2.GaussianBlur(a, (0, 0), sigma)


def gray(a):
    return cv2.cvtColor(a, cv2.COLOR_RGB2GRAY)


def add_detail(clean, close):
    """Both are the same straightened spine. Returns the light of the clean photo
    with the detail of the close one, except where the close one shines."""
    clean, close = np.float32(clean), np.float32(close)
    # Spines are slightly curved, so four corners are not enough: line up the print too.
    even = cv2.createCLAHE(3, (4, 16))
    a, b = (even.apply(np.uint8(gray(i))) for i in (clean, close))
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(a, b, None)
    soft = blur(gray(clean), 2)
    edges = cv2.magnitude(cv2.Sobel(soft, cv2.CV_32F, 1, 0), cv2.Sobel(soft, cv2.CV_32F, 0, 1))
    h, w = a.shape
    y, x = np.mgrid[:h, :w].astype(np.float32)
    # Only printed edges can be matched; a smooth curve through them covers the empty black.
    py, px = np.nonzero(edges > 40)
    some = np.random.default_rng(0).permutation(len(py))[:20000]
    py, px = py[some], px[some]
    curve = lambda x, y: [x**i * y**j for i in range(3) for j in range(4) if i + j < 4]
    terms = np.stack(curve(px / w * 2 - 1, py / h * 2 - 1), 1)
    shift = []
    for i in (0, 1):
        found, weight = flow[py, px, i], np.ones(len(py))
        for _ in range(15):
            k = np.linalg.lstsq(terms * weight[:, None], found * weight, rcond=None)[0]
            weight = 1 / (1 + ((terms @ k - found) / 2) ** 2)
        shift.append(sum(c * p for c, p in zip(k, curve(x / w * 2 - 1, y / h * 2 - 1))).astype(np.float32))
    close = cv2.remap(close, x + shift[0], y + shift[1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

    # Same contrast as the clean photo, judged on shapes both photos show well.
    shapes = [blur(gray(i), 4) - blur(gray(i), 40) for i in (clean, close)]
    gain = np.clip(np.sqrt((blur(shapes[0] ** 2, 60) + 4) / (blur(shapes[1] ** 2, 60) + 4)), 0.6, 1.4)[..., None]
    sharp = blur(clean, 12) + (close - blur(close, 12)) * gain
    light = [blur(gray(i), 10) for i in (clean, close)]
    shine = np.clip((light[1] - light[0] - np.median(light[1] - light[0]) - 14) / 30, 0, 1)
    # Where the two still disagree about the print, trust the clean photo.
    differ = blur(np.abs(blur(gray(sharp), 3) - blur(gray(clean), 3)), 6)
    # Empty black has no detail to gain, only scratches and shine.
    empty = 1 - np.clip(blur(cv2.dilate(np.float32(edges > 40), np.ones((25, 25))), 8), 0, 1)
    # The number at the bottom is too far from other print to line up exactly.
    bottom = np.float32(y > 0.86 * h)
    keep = blur(np.maximum.reduce([shine, np.clip((differ - 10) / 12, 0, 1), empty, bottom]), 4)[..., None]
    return Image.fromarray(np.uint8(np.clip(clean * keep + sharp * (1 - keep), 0, 255)))


def even_black(spine, black):
    """Gives the background one color all the way down; white and bright print stay as they are."""
    a = np.float32(spine)
    h, w = a.shape[:2]
    found = []
    for top in range(0, h, 20):
        band = a[top:top + 20, round(w * 0.12):round(w * 0.88)].reshape(-1, 3)
        dark = band[band.max(1) < 115]
        if len(dark) > 0.4 * len(band):
            found.append((top + 10, *np.median(dark, 0)))
    found = np.array(found)
    now = np.stack([np.interp(np.arange(h), found[:, 0], found[:, i]) for i in (1, 2, 3)], 1).astype(np.float32)
    now = cv2.GaussianBlur(now, (1, 0), sigmaX=1, sigmaY=30, borderType=cv2.BORDER_REPLICATE)[:, None]
    bright = np.clip((a.max(2, keepdims=True) - now.max(2, keepdims=True)) / (235 - now.max(2, keepdims=True)), 0, 1)
    return Image.fromarray(np.uint8(np.clip(a - (now - np.float32(black)) * (1 - bright), 0, 255)))


level = sys.argv[1]
out = ROOT / "public/spines"
out.mkdir(parents=True, exist_ok=True)
(ROOT / "src/data").mkdir(exist_ok=True)
shelf = json.loads((ROOT / f"data/shelves/{level}.json").read_text("utf-8"))
photos = {name: open_photo(ROOT / "photos" / name) for name in {p["photo"] for b in shelf for p in (b, b.get("close", b))}}


def cut_book(b):
    tl, tr, br, bl = b["corners"]
    ratio = b["wide"] / b["cm"] if "wide" in b else (math.dist(tl, tr) + math.dist(bl, br)) / (math.dist(tl, bl) + math.dist(tr, br))
    w = round(HEIGHT * ratio)
    cut = lambda p: straighten(photos[p["photo"]], p["corners"], w * 2, HEIGHT * 2).resize((w, HEIGHT), Image.Resampling.LANCZOS)
    spine = add_detail(cut(b), cut(b["close"])) if "close" in b else cut(b)
    if "black" in b:
        spine = even_black(spine, b["black"])
    spine = spine.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
    spine.save(out / f"{b['id']}.webp", quality=88, method=6)
    return {"id": b["id"], "height": b["cm"], "width": round(b["cm"] * ratio, 2)}


with ThreadPoolExecutor(4) as pool:
    books = list(pool.map(cut_book, shelf))
(ROOT / f"src/data/{level}.json").write_text("[\n" + ",\n".join(map(json.dumps, books)) + "\n]\n", "utf-8")
print(len(books), "spines,", round(sum(b["width"] for b in books), 1), "cm wide in total")
# the copies for phones
subprocess.run([sys.executable, ROOT / "tools/make-small.py"], check=True)
