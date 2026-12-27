"""Cut the toys out of their photos and build the data for the website.

Usage: python3 tools/cut-toys.py [id ...]     (macOS 14+, needs Pillow and numpy)
Reads data/toys.json: each toy with its photo, the part of the photo it is in
("crop"), and its place in cm: "x" from the outer left edge of its rack (left unless
"rack" says otherwise) and "cm", its own width. macOS finds the outline; "keep"
and "remove" are shapes, in pixels of the crop, that correct it by hand. "body" is
where the toy itself starts and ends in the crop, without figures beside it, and
"glass" are see-through parts. "floor" is the line where the
toy touches the shelf, made straight; "flatten" is for photos taken from above: only
the part below that height is stretched to do it. "room" is
for a toy with a floor inside, seen from above: "back" and "front" are the edges of that
floor and "rim" the upper edge of the base below it. The front and the rim become straight
and the floor `depth` times as deep, as if seen from the height of the shelf. The "things"
standing on it, from the front one to the back one, keep their form: each is a shape and
the height of its "feet"; "size" makes one smaller that was nearer to the camera, and what
is at its "side" stays where it is. "squeeze" makes parts of the base that show only from above
thinner, each between an "upper" and a "lower" line, and everything over them comes down;
its "things" keep their form too. "paint" covers reflections with the
color of another place ("like"). "matte" makes the bricks less shiny, in pixels of the finished
picture: in its "areas" (shapes, or boxes of 4 numbers) what is brighter than the place "like" gets
the color of that place, or without "like", small glints get as dark as what is around them.
"leave" is how much of the shine stays.
Writes public/toys/ and src/toys.json.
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


def level(image, floor, top):
    """Move every column so that the line `floor` along the bottom of the toy becomes straight,
    and cut off what is below it. With `top`, only the part below that height is stretched."""
    pixels = np.asarray(image).astype(float)
    height, width = pixels.shape[:2]
    line = np.interp(np.arange(width), *zip(*floor))
    end = line.max()
    y = np.arange(int(end) + 1)[:, None]
    if top is None:
        source = y - end + line
    else:
        source = np.where(y > top, top + (y - top) * (line - top) / (end - top), y)
    return Image.fromarray(pick(pixels, source).round().astype("uint8"))


def pick(pixels, source):
    """The picture whose every pixel comes from the height `source` in its own column."""
    height, width = pixels.shape[:2]
    source = source.clip(0, height - 1.001)
    row = source.astype(int)
    part = (source - row)[..., None]
    column = np.arange(width)[None, :]
    return pixels[row, column] * (1 - part) + pixels[row + 1, column] * part


def fill(pixels, mask):
    """Cover the masked part with the colors to the left and right of it."""
    result = pixels.copy()
    for y in np.flatnonzero(mask.any(1)):
        hidden = mask[y]
        for channel in range(pixels.shape[2]):
            result[y, hidden, channel] = np.interp(np.flatnonzero(hidden), np.flatnonzero(~hidden), pixels[y, ~hidden, channel])
    return result


def lower(image, room, floor, top):
    """Show the floor inside a toy as if seen from the height of the shelf."""
    pixels = np.asarray(image).astype(float)
    height, width = pixels.shape[:2]
    x = np.arange(width)
    back, front, rim, line = (np.interp(x, *zip(*points)) for points in (room["back"], room["front"], room["rim"], floor))
    end, edge = line.max(), rim.max()
    lip = edge - (rim - front).min()  # the new height of the front of the floor
    deep = room["depth"]
    wall = lip - (front - back) * deep

    things = []
    for thing in room["things"]:
        shape = shapes(image.size, [thing["shape"]])
        soft = np.asarray(shape.filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
        things.append((thing, pixels, soft))
        pixels = fill(pixels, np.asarray(shape.filter(ImageFilter.MaxFilter(9))) > 0)

    y = np.arange(int(end) + 1)[:, None]
    # from the old heights to the new ones, column by column
    old = [np.full(width, top), back, front, rim, line]
    new = [np.full(width, top), wall, np.full(width, lip), np.full(width, edge), np.full(width, end)]
    source = np.broadcast_to(y, (len(y), width)).astype(float)
    for a, b, c, d in zip(old, old[1:], new, new[1:]):
        source = np.where(y > c, a + (y - c) * (b - a) / np.maximum(d - c, 1e-6), source)
    result = pick(pixels, source)

    for thing, before, soft in reversed(things):
        # each foot goes to its new place on the floor; "legs" is where longer legs may start
        feet = np.interp(x, *zip(*thing["feet"]))
        place = lip - (front - feet) * deep
        low = min(thing["feet"], key=lambda foot: place[foot[0]] - foot[1])[0]
        move = place[low] - feet[low]
        legs = thing.get("legs", height)
        source = y - move
        source = np.where(source > legs, legs + (source - legs) * (feet - legs) / np.maximum(place - legs - move, 1), source)
        layer = np.dstack([before, soft * 255])
        if "size" in thing:
            source = feet[low] + (source - feet[low]) / thing["size"]
            across = thing["side"] + (x - thing["side"]) / thing["size"]
            layer = pick(layer.transpose(1, 0, 2), np.broadcast_to(across[:, None], (width, height))).transpose(1, 0, 2)
        layer = pick(layer, source)
        alpha = layer[..., -1:] / 255
        result = result * (1 - alpha) + layer[..., :-1] * alpha
    return Image.fromarray(result.round().astype("uint8"))


def squeeze(image, bands, things):
    """Make each band, between two lines, `depth` times as high. What is over it moves down."""
    pixels = np.asarray(image).astype(float)
    height, width = pixels.shape[:2]
    x, y = np.arange(width), np.arange(height)[:, None]
    lines = [(np.interp(x, *zip(*b["upper"])), np.interp(x, *zip(*b["lower"])), b["depth"]) for b in bands]

    def down(y):
        """How far a height moves down."""
        return sum((1 - deep) * (low - np.clip(y, up, low)) for up, low, deep in lines)

    layers = []
    for thing in things:
        shape = shapes(image.size, [thing["shape"]])
        soft = np.asarray(shape.filter(ImageFilter.GaussianBlur(1.2))).astype(float)
        foot_x, foot_y = thing["foot"]
        layers.append((np.dstack([pixels, soft]), down(np.full(width, foot_y))[foot_x]))
        pixels = fill(pixels, np.asarray(shape.filter(ImageFilter.MaxFilter(9))) > 0)
    rows = np.arange(height)
    new = rows[:, None] + down(rows[:, None])
    source = np.stack([np.interp(rows, new[:, c], rows, left=0) for c in x], axis=1)
    result = pick(pixels, source.clip(0, height - 1.001))
    for layer, move in layers:
        moved = pick(layer, np.broadcast_to(y - move, (height, width)))
        alpha = moved[..., -1:] / 255
        result = result * (1 - alpha) + moved[..., :-1] * alpha
    return Image.fromarray(result.round().astype("uint8"))


def dull(image, spots):
    """Take the reflections off the bricks."""
    pixels = np.asarray(image.convert("RGB")).astype(float)
    for spot in spots:
        areas = [[a[:2], [a[2], a[1]], a[2:], [a[0], a[3]]] if len(a) == 4 and not isinstance(a[0], list) else a for a in spot["areas"]]
        area = np.asarray(shapes(image.size, areas).filter(ImageFilter.GaussianBlur(1))).astype(float) / 255
        light = pixels @ [0.299, 0.587, 0.114]
        if "like" in spot:
            left, top, right, bottom = spot["like"]
            color = np.median(pixels[top:bottom, left:right].reshape(-1, 3), axis=0)
            over = light - color @ [0.299, 0.587, 0.114]
            flat = color + spot["leave"] * over[..., None]
            area = area * (over / 12).clip(0, 1)
        else:
            around = Image.fromarray(light.round().astype("uint8")).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MaxFilter(15))
            around = np.asarray(around.filter(ImageFilter.GaussianBlur(3))).astype(float)
            over = light - around
            flat = pixels * ((around + spot["leave"] * over) / np.maximum(light, 1))[..., None]
            area = area * ((over - 15) / 25).clip(0, 1)
        pixels += (flat - pixels) * area[..., None]
    result = Image.fromarray(pixels.clip(0, 255).round().astype("uint8"))
    result.putalpha(image.getchannel("A"))
    return result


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
    for spot in toy.get("paint", []):
        color = tuple(int(v) for v in np.median(np.asarray(photo.crop(spot["like"])).reshape(-1, 3), axis=0))
        area = shapes(photo.size, [spot["shape"]]).filter(ImageFilter.GaussianBlur(1.5))
        photo.paste(color, mask=area)
    # a hair smaller, so no wall is left along the edge
    keep = keep.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    keep = Image.composite(Image.new("L", photo.size, 150), keep, glass)
    photo = photo.point(lambda v: min(255, round(v * LIGHT)))
    photo.putalpha(keep)
    if "squeeze" in toy:
        photo = squeeze(photo, **toy["squeeze"])
        keep = photo.getchannel("A")
    if "floor" in toy:
        if "room" in toy:
            photo = lower(photo, toy["room"], toy["floor"], toy["flatten"])
        else:
            photo = level(photo, toy["floor"], toy.get("flatten"))
        keep = photo.getchannel("A")
    left, top, right, bottom = keep.point(lambda v: 255 if v > 40 else 0).getbbox()
    start, end = toy.get("body", (left, right))
    scale = toy["cm"] / (end - start)  # cm per pixel
    size = round((right - left) * scale * PX), round((bottom - top) * scale * PX)
    image = photo.crop((left, top, right, bottom)).resize(size, Image.Resampling.LANCZOS)
    image = dull(image, toy.get("matte", []))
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
# the copies for phones
subprocess.run([sys.executable, ROOT / "tools/make-small.py"], check=True)
