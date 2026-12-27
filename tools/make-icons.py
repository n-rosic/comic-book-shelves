#!/usr/bin/env python3
"""Draw public/favicon.svg as PNGs, for phones: they do not all show an SVG icon.

Run it again after changing favicon.svg, and keep the rectangles below the same as there.
"""
import struct
import zlib
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / 'public'
STEEL = (0x8A, 0x91, 0x96, 255)
CLEAR = (0, 0, 0, 0)
WHITE = (255, 255, 255, 255)
RACKS = ((4, 10), (12, 20), (22, 28))  # the openings, left to right, on the 32 x 32 grid


def steel(x, y):
    if not (2 <= x < 30 and 2 <= y < 30):
        return False
    return not (4 <= y < 28 and any(a <= x < b for a, b in RACKS))


def draw(name, size, scale, background):
    edge = (size - 32 * scale) // 2
    rows = b''
    for y in range(size):
        rows += b'\0' + b''.join(
            bytes(STEEL if steel((x - edge) // scale, (y - edge) // scale) else background)
            for x in range(size)
        )

    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

    (PUBLIC / name).write_bytes(
        b'\x89PNG\r\n\x1a\n'
        + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
        + chunk(b'IDAT', zlib.compress(rows, 9))
        + chunk(b'IEND', b'')
    )


draw('favicon.png', 192, 6, CLEAR)
# iOS paints see-through parts black and rounds the corners, so this one is on white with an edge
draw('apple-touch-icon.png', 180, 5, WHITE)
