"""Make the soft shadows of the racks and the steel of the bolts as ready pictures.

Usage: python3 tools/make-shadows.py     (needs Pillow and numpy)
An SVG blur or pattern looks the same, but a phone works it out again every time it draws the room,
which is most of the drawing time in Safari. Run it after tools/make-textures.py. Writes public/room/.
"""
from math import cos, erf, pi, sin
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "room"
# the blur, in drawing units; the pictures reach 4 times as far as it on the sides
BLUR = 16


def save(image, name):
    image.save(OUT / name, lossless=True, method=6)
    print(name, image.size, (OUT / name).stat().st_size // 1024, "KB")


def soft(points, start, size):
    """How dark a blurred band from start to start + size is at each point."""
    side = BLUR * 2**0.5
    return np.array([(erf((p - start) / side) - erf((p - start - size) / side)) / 2 for p in points])


def shadow(name, rect, box, size, color, opacity):
    """rect and box as in src/components/Room.tsx: x, y, width, height of the shadow and of its picture."""
    (x, y, w, h), (bx, by, bw, bh), (pw, ph) = rect, box, size
    across = soft(bx + (np.arange(pw) + 0.5) * bw / pw, x, w)
    down = soft(by + (np.arange(ph) + 0.5) * bh / ph, y, h)
    pixels = np.empty((ph, pw, 4), np.uint8)
    pixels[..., :3] = color
    pixels[..., 3] = np.round(np.outer(down, across) * opacity * 255)
    save(Image.fromarray(pixels), name)


def bolts():
    """A piece of the post, 16 units wide, cut to the head of a bolt and to its round face (Rack.tsx)."""
    steel = Image.open(OUT / "post.webp").convert("RGB").crop((16, 637, 80, 701)).resize((128, 128), Image.Resampling.LANCZOS)
    big, unit, bolt = 1024, 64, 5.6
    for name in ("bolt-head", "bolt-face"):
        mask = Image.new("L", (big, big))
        draw = ImageDraw.Draw(mask)
        if name == "bolt-head":
            draw.polygon([(big / 2 + bolt * unit * cos(i * pi / 3), big / 2 + bolt * unit * sin(i * pi / 3)) for i in range(6)], fill=255)
        else:
            r = bolt * 0.84 * unit
            draw.ellipse((big / 2 - r, big / 2 - r, big / 2 + r, big / 2 + r), fill=255)
        image = steel.copy()
        image.putalpha(mask.resize((128, 128), Image.Resampling.LANCZOS))
        save(image, f"{name}.webp")


shadow("shadow-wall.webp", (70, 612, 1592, 1330), (6, 548, 1720, 1458), (430, 364), (42, 33, 26), 0.3)
shadow("shadow-floor.webp", (24, 2006, 1636, 74), (-40, 1998.6, 1764, 88.8), (441, 89), (29, 13, 3), 0.62)
bolts()
