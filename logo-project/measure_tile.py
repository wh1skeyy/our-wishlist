#!/usr/bin/env python3
"""Measure the light (mark) region inside a tile render.

ascii_preview maps luminance, so on a coloured tile the mark shows as light
characters. This thresholds on brightness instead of alpha, which lets the cusp
depth inside a tile be checked the same way as on a bare mark.
"""
import pathlib
import sys

from PIL import Image


def measure(png: pathlib.Path, luma: int = 150) -> dict:
    with Image.open(png) as im0:
        im = im0.convert("RGBA")
        w, h = im.size
        px = im.load()
        cx = cy = (w - 1) / 2.0

        def lit(x: float, y: float) -> bool:
            xi, yi = int(round(x)), int(round(y))
            if not (0 <= xi < w and 0 <= yi < h):
                return False
            r, g, b, a = px[xi, yi]
            if a < 128:
                return False
            return (0.299 * r + 0.587 * g + 0.114 * b) >= luma

        def extent(dx: float, dy: float) -> float:
            last = 0.0
            for i in range(int(max(w, h))):
                if lit(cx + dx * i, cy + dy * i):
                    last = float(i)
                elif last:
                    break
            return last

        axis = extent(1.0, 0.0)
        diag = extent(0.70710678, 0.70710678)
        covered = sum(1 for p in im.getdata() if p[3] > 127)
        return {"axis": axis / (w / 2.0), "diag": diag / (w / 2.0),
                "notch": diag / axis if axis else 0.0,
                "opaque": covered / float(w * h)}


if __name__ == "__main__":
    for name in sys.argv[1:]:
        p = pathlib.Path(name)
        m = measure(p)
        print(f"{p.stem:14s} axis={m['axis']:.3f} diag={m['diag']:.3f} "
              f"notch={m['notch']:.3f} opaque={m['opaque']:.3f}")
