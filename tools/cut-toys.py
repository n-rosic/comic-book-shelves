"""Cut the toys out of their photos and build the data for the website.

Usage: python3 tools/cut-toys.py [id ...]     (macOS 14+, needs Pillow and numpy)
Reads data/toys.json: each toy with its photo, the part of the photo it is in
("crop"), and its place in cm: "x" from the outer left edge of its rack (left unless
"rack" says otherwise) and "cm", its own width. macOS finds the outline; "keep"
and "remove" are shapes, in pixels of the crop, that correct it by hand. "body" is
where the toy itself starts and ends in the crop, without figures beside it, and
"glass" are see-through parts. "flatten" is for photos taken from above, where the
back corners stand higher than the front: below that height the toy is stretched
until its bottom is one straight line. Writes public/toys/ and src/toys.json.
"""
import io, json, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageCms, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PX = 56  # pixels per cm
LIGHT = 1.15  # the photos are a little darker than those of the spines


def shapes(size, polygons):
    mask = Image.new("L", size)
    for polygon in polygons:
        ImageDraw.Draw(mask).polygon([tuple(p) for p in polygon], fill=255)
    return mask


def flatten(image, start, end, top):
    """Stretch every column below `top` so that the bottom of the toy becomes straight."""
    pixels = np.asarray(image).astype(float)
    solid = pixels[..., 3] > 128
    height, width = solid.shape
    bottom = height - 1 - solid[::-1].argmax(0).astype(float)
    # the rounded ends, and figures beside the toy, follow the corner next to them
    inset = 45
    bottom[: start + inset] = bottom[start + inset]
    bottom[end - inset :] = bottom[end - inset]
    around = 30
    padded = np.pad(bottom, around, mode="edge")
    bottom = np.convolve(padded, np.ones(2 * around + 1) / (2 * around + 1), "valid")
    floor = bottom.max()
    y = np.arange(height)[:, None]
    source = np.where(y > top, top + (y - top) * (bottom - top) / (floor - top), y).clip(0, height - 1.001)
    row = source.astype(int)
    part = (source - row)[..., None]
    column = np.arange(width)[None, :]
    result = pixels[row, column] * (1 - part) + pixels[row + 1, column] * part
    return Image.fromarray(result.round().astype("uint8"))


def cut(toy, tmp, finder):
    photo = Image.open(ROOT / "photos" / toy["photo"])
    profile = ImageCms.ImageCmsProfile(io.BytesIO(photo.info["icc_profile"]))
    photo = ImageCms.profileToProfile(photo, profile, ImageCms.createProfile("sRGB"), outputMode="RGB").crop(toy["crop"])
    keep = shapes(photo.size, toy.get("keep", []))
    source, found = tmp / f"{toy['id']}.png", tmp / f"{toy['id']}-mask.png"
    photo.save(source, compress_level=1)
    if subprocess.run([finder, source, found]).returncode == 0:
        keep = ImageChops.lighter(keep, Image.open(found).convert("L").resize(photo.size))
    elif not toy.get("keep"):
        sys.exit(f"{toy['id']}: no outline found, draw one in \"keep\"")
    keep = ImageChops.subtract(keep, shapes(photo.size, toy.get("remove", [])))
    # larger bits of wall still showing between the parts, e.g. between the trees
    if "wall" in toy:
        rgb = np.asarray(photo).astype(int)
        wall = (rgb.min(2) > 105) & (rgb.max(2) - rgb.min(2) < 42) & (np.asarray(shapes(photo.size, toy["wall"])) > 0)
        wall = Image.fromarray((wall * 255).astype("uint8")).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(13))
        keep = ImageChops.subtract(keep, wall)
    glass = shapes(photo.size, toy.get("glass", []))
    # a hair smaller, so no wall is left along the edge
    keep = keep.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    keep = Image.composite(Image.new("L", photo.size, 150), keep, glass)
    photo = photo.point(lambda v: min(255, round(v * LIGHT)))
    photo.putalpha(keep)
    if "flatten" in toy:
        box = keep.point(lambda v: 255 if v > 40 else 0).getbbox()
        photo = flatten(photo, *toy.get("body", (box[0], box[2])), toy["flatten"])
        keep = photo.getchannel("A")
    left, top, right, bottom = keep.point(lambda v: 255 if v > 40 else 0).getbbox()
    start, end = toy.get("body", (left, right))
    scale = toy["cm"] / (end - start)  # cm per pixel
    size = round((right - left) * scale * PX), round((bottom - top) * scale * PX)
    image = photo.crop((left, top, right, bottom)).resize(size, Image.Resampling.LANCZOS)
    image.save(ROOT / f"public/toys/{toy['id']}.webp", quality=86, method=6)
    return {
        "id": toy["id"], "name": toy["name"], "rack": toy.get("rack", "left"),
        "x": round(toy["x"] - (start - left) * scale, 2),
        "width": round((right - left) * scale, 2), "height": round((bottom - top) * scale, 2),
    }


(ROOT / "public/toys").mkdir(parents=True, exist_ok=True)
target = ROOT / "src/toys.json"
done = {t["id"]: t for t in json.loads(target.read_text("utf-8"))} if target.exists() else {}
toys = json.loads((ROOT / "data/toys.json").read_text("utf-8"))
with tempfile.TemporaryDirectory() as name:
    tmp = Path(name)
    subprocess.run(["swiftc", ROOT / "tools/subject-mask.swift", "-o", tmp / "finder"], check=True)
    chosen = [t for t in toys if not sys.argv[1:] or t["id"] in sys.argv[1:]]
    with ThreadPoolExecutor(4) as pool:
        for toy in pool.map(lambda t: cut(t, tmp, tmp / "finder"), chosen):
            done[toy["id"]] = toy
            print(toy)
rows = [json.dumps(done[t["id"]], ensure_ascii=False) for t in toys if t["id"] in done]
target.write_text("[\n" + ",\n".join(rows) + "\n]\n", "utf-8")
