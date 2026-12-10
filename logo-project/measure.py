#!/usr/bin/env python3
"""Measure a candidate mark's cusp depth and check the centre is solid.

Walks outward from the centre along an axis (the lobe reach) and along a
diagonal (the cusp). Also samples the middle row for a gap, which is what a
too-deep four-circle union produces.
"""
import pathlib
import sys

from PIL import Image


def measure(png: pathlib.Path) -> dict:
    with Image.open(png) as im0:
        im = im0.convert("RGBA")
        w, h = im.size
        px = im.load()
        cx = cy = (w - 1) / 2.0

        def solid(x: float, y: float) -> bool:
            xi, yi = int(round(x)), int(round(y))
            if not (0 <= xi < w and 0 <= yi < h):
                return False
            return px[xi, yi][3] > 127

        def extent(dx: float, dy: float) -> float:
            last = 0.0
            for i in range(int(max(w, h))):
                if solid(cx + dx * i, cy + dy * i):
                    last = float(i)
                elif last:
                    break
            return last

        axis = extent(1.0, 0.0)
        diag = extent(0.70710678, -0.70710678)
        # Gap test: any transparent pixel within 15% of the centre?
        rad = max(2, int(0.15 * min(w, h)))
        hole = any(
            not solid(cx + dx, cy + dy)
            for dx in range(-rad, rad + 1)
            for dy in range(-rad, rad + 1)
            if dx * dx + dy * dy <= rad * rad
        )
        ink = 0
        for p in px and im.getdata():
            if p[3] > 127:
                ink += 1
        return {"ink": ink / float(w * h), "axis": axis / (w / 2.0),
                "diag": diag / (w / 2.0),
                "notch": diag / axis if axis else 0.0, "hole": hole}


if __name__ == "__main__":
    for name in sys.argv[1:]:
        p = pathlib.Path(name)
        m = measure(p)
        print(f"{p.stem:12s} ink={m['ink']:.3f} axis={m['axis']:.3f} "
              f"diag={m['diag']:.3f} notch={m['notch']:.3f} "
              f"centre={'GAP' if m['hole'] else 'solid'}")
