#!/usr/bin/env python3
"""Build the Four of a Kind favicon kit.

Mark: one quatrefoil, four cubic lobes, d/R = 0.50 -> the cusps sit sqrt(2)*d
from the middle, notch 0.707 of the reach, centre solid. (Four equal circles cap
that notch at 0.707 and punch a hole through the middle if pushed deeper, which
is why this is built from cubics.)

Tile: the mark at 0.34 of the box on a rounded plum ground. 0.34 is the largest
reach that keeps all four cusps separate at 16 px; at 0.38 the bottom cusp
merges into the ground.

Two tessellations, so the tile separates from both browser chromes:
  icon-light  ground --ground-base #3d202c  (reads on a white toolbar)
  icon-dark   ground --ground-warm #55303a  (lighter, separates on a dark toolbar)
"""
import pathlib

BOX = 256.0
GROUND_BASE = "#3d202c"
GROUND_WARM = "#55303a"
INK = "#faf6ea"
CORNER = 0.22
REACH = 0.34
DR = 0.50


def mark_path(box: float, reach_frac: float) -> str:
    r = box * reach_frac
    d = DR * r
    k = (4.0 * r - d) / 3.0
    c = box / 2.0

    def P(x: float, y: float) -> str:
        return f"{c + x:.2f} {c + y:.2f}"

    cusps = [(d, -d), (d, d), (-d, d), (-d, -d)]
    ctrl = [((k, -d), (k, d)), ((d, k), (-d, k)),
            ((-k, d), (-k, -d)), ((-d, -k), (d, -k))]
    segs = [f"M{P(*cusps[0])}"]
    for i, (a, b) in enumerate(ctrl):
        segs.append(f"C{P(*a)} {P(*b)} {P(*cusps[(i + 1) % 4])}")
    return " ".join(segs) + "Z"


def tile(ground: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" '
        f'width="256" height="256" role="img">\n'
        f"  <title>Four of a Kind</title>\n"
        f'  <rect width="256" height="256" rx="{BOX * CORNER:.1f}" fill="{ground}"/>\n'
        f'  <path fill="{INK}" d="{mark_path(BOX, REACH)}"/>\n'
        "</svg>\n"
    )


if __name__ == "__main__":
    out = pathlib.Path(__file__).parent / "kit"
    out.mkdir(exist_ok=True)
    (out / "icon.svg").write_text(tile(GROUND_BASE), encoding="utf-8")
    (out / "icon-light.svg").write_text(tile(GROUND_BASE), encoding="utf-8")
    (out / "icon-dark.svg").write_text(tile(GROUND_WARM), encoding="utf-8")
    (out / "favicon.svg").write_text(tile(GROUND_BASE), encoding="utf-8")
    for p in sorted(out.glob("*.svg")):
        print(f"{p.name:16s} {p.stat().st_size:5d} B")
    print(f"tile mark: reach {BOX * REACH:.1f}/{BOX:g} = {REACH:.0%}, "
          f"corner r {BOX * CORNER:.1f}")
