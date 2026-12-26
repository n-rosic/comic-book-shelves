"""Make small copies of the spines, toys and floor for phones, where the full ones only slow the page down.

Usage: python3 tools/make-small.py     (needs Pillow)
cut-spines.py and cut-toys.py run it at their end. Writes public/small/, which src/images.ts uses on phones.
"""
from pathlib import Path
from PIL import Image

PUBLIC = Path(__file__).resolve().parent.parent / "public"
# folder or picture: the longest side of its copy; a zoomed-in phone shows about half of this at most
SIZES = {"spines": 800, "toys": 640, "room/floor.webp": 2048}


def make():
    total = 0
    for name, longest in SIZES.items():
        source = PUBLIC / name
        for path in sorted(source.glob("*.webp")) if source.is_dir() else [source]:
            image = Image.open(path)
            image.thumbnail((longest, longest), Image.Resampling.LANCZOS)
            out = PUBLIC / "small" / path.relative_to(PUBLIC)
            out.parent.mkdir(parents=True, exist_ok=True)
            image.save(out, quality=84, method=6)
            total += out.stat().st_size
    print("public/small:", total // 1024, "KB")


if __name__ == "__main__":
    make()
