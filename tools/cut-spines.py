"""Cut the spines out of the shelf photos, straighten them and build the data
for one level.

Usage: python3 tools/cut-spines.py left-1     (needs Pillow and numpy)
Reads data/shelves/<level>.json: books in shelf order, each with its photo,
Goodreads id, height in cm and four corners (top left, top right, bottom
right, bottom left). Photos taken from below to avoid the shine make spines look
shorter, so those books also have "wide", the thickness in cm measured on a
frontal photo. Details come from tools/fetch-goodreads.py, sizes and prices
from data/details.json. Writes the images to public/spines/ and the data the
website uses to src/data/<level>.json.
"""
import io, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageCms

ROOT = Path(__file__).resolve().parent.parent
HEIGHT = 1100  # px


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


level = sys.argv[1]
comics = {c["id"]: c for c in json.loads((ROOT / "data/comics.json").read_text("utf-8"))}
details = json.loads((ROOT / "data/details.json").read_text("utf-8"))  # typed in by hand
out = ROOT / "public/spines"
out.mkdir(parents=True, exist_ok=True)
(ROOT / "src/data").mkdir(exist_ok=True)
photos, books = {}, []
for b in json.loads((ROOT / f"data/shelves/{level}.json").read_text("utf-8")):
    if b["photo"] not in photos:
        photos[b["photo"]] = open_photo(ROOT / "photos" / b["photo"])
    photo = photos[b["photo"]]
    tl, tr, br, bl = b["corners"]
    ratio = b["wide"] / b["cm"] if "wide" in b else (math.dist(tl, tr) + math.dist(bl, br)) / (math.dist(tl, bl) + math.dist(tr, br))
    big = straighten(photo, b["corners"], round(HEIGHT * ratio) * 3, HEIGHT * 3)
    big.resize((round(HEIGHT * ratio), HEIGHT), Image.Resampling.LANCZOS).save(out / f"{b['id']}.webp", quality=84)
    extra = details.get(b["id"], {})
    page = ROOT / f"data/goodreads/{b['id']}.json"
    found = json.loads(page.read_text("utf-8")) if page.exists() else {}
    people = found.get("people") or [{"name": n, "role": "Author"} for n in comics[b["id"]]["authors"]]
    more = {k: found.get(k) for k in (
        "language", "rating", "ratings", "reviews", "originalTitle", "firstPublished", "published", "isbn10", "asin")}
    more["description"] = (found.get("description") or "").replace("\r\n", "\n") or None
    more |= {"genres": found.get("genres") or [], "allSeries": found.get("series") or []}
    more |= {"people": people, "cover": (ROOT / f"public/covers/{b['id']}.webp").exists()}
    books.append({**{k: v for k, v in comics[b["id"]].items() if k not in ("authors", "series", "number")}, **more, "size": extra.get("size"), "rsd": extra.get("rsd"), "height": b["cm"], "width": round(b["cm"] * ratio, 2)})
(ROOT / f"src/data/{level}.json").write_text(json.dumps(books, ensure_ascii=False, indent=1) + "\n", "utf-8")
print(len(books), "spines,", round(sum(b["width"] for b in books), 1), "cm wide in total")
