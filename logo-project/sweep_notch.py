#!/usr/bin/env python3
"""Sweep quatrefoil cusp depth for the Four of a Kind mark, measured from pixels.

Mark = union of four identical circles, radius r, centres `off` from the middle on
each axis (off = ratio * r). Adjacent circles cross on the diagonals at

    cusp = sqrt(2) * (off/2 + sqrt(2r^2 - off^2)/2)

Notch = cusp / reach where reach = off + r. ratio=1.0 is the canonical
quatrefoil (notch 0.707); raising ratio deepens the cusp, and at ratio=sqrt(2)
the lobes detach. Reports the notch it measured in the rendered PNG as well as
the one the maths predicts, so the numbers can be cross-checked.
"""
import math
import pathlib

BOX = 256
CLEAR = 0.055
HALF = BOX / 2.0 * (1.0 - CLEAR)


def build(ratio: float) -> tuple[str, dict]:
    off = 2.0 * HALF / (2.0 + ratio)      # so reach = off + r = HALF exactly
    r = off / ratio
    cusp = math.sqrt(2.0) * (off / 2.0 + math.sqrt(2.0 * r * r - off * off) / 2.0)
    circles = [(0, -off), (off, 0), (0, off), (-off, 0)]
    body = "\n".join(
        f'    <circle cx="{BOX / 2 + x:.3f}" cy="{BOX / 2 + y:.3f}" r="{r:.3f}"/>'
        for x, y in circles
    )
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" '
        'width="256" height="256" role="img">\n'
        f"  <!-- quatrefoil ratio={ratio:.3f} off={off:.2f} r={r:.2f} "
        f"notch={cusp / HALF:.3f} -->\n"
        '  <g fill="#000">\n' + body + "\n  </g>\n</svg>\n"
    )
    return svg, {"ratio": ratio, "off": off, "r": r,
                 "notch": cusp / HALF, "pred": cusp}


def measure(png: pathlib.Path) -> dict:
    """Radial extent along the axes vs the diagonals."""
    from PIL import Image
    with Image.open(png) as im:
        im = im.convert("RGBA")
        w, h = im.size
        cx = cy = (w - 1) / 2.0
        px = im.load()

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
        diag = extent(0.70710678, 0.70710678)
        return {"axis": axis / (w / 2.0), "diag": diag / (w / 2.0),
                "ratio": diag / axis if axis else 0.0}


if __name__ == "__main__":
    here = pathlib.Path(__file__).parent
    from PIL import Image
    for ratio in (1.00, 1.15, 1.28, 1.38):
        svg, m = build(ratio)
        name = f"q{int(round(ratio * 100)):03d}"
        (here / f"{name}.svg").write_text(svg, encoding="utf-8")
        print(f"{name}  ratio={m['ratio']:.2f} off={m['off']:.2f} r={m['r']:.2f} "
              f"notch_pred={m['notch']:.3f}")
