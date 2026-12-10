#!/usr/bin/env python3
"""Generate the Four of a Kind mark: a quatrefoil built from four cubic lobes.

A quatrefoil's cusp is a 90-degree corner: the east lobe leaves the cusp with a
horizontal tangent while the south lobe leaves it vertically. That constrains the
control points exactly. For the east lobe running cusp -> apex -> cusp, with
cusps at (d, -d) and (d, d) and the apex at (R, 0):

    P0 = (d, -d), P1 = (kx, -d), P2 = (kx, d), P3 = (d, d)

P1 shares P0's ordinate (horizontal tangent) and x(0.5) = R forces

    kx = (4R - d) / 3

The other three lobes are that same lobe rotated by 90 degrees, so the whole mark
is one closed path of four cubics. `d / R` sets the notch: the cusp sits
sqrt(2)*d from the middle, so notch = sqrt(2)*d/R. Four equal *circles* cannot
beat 0.707 without opening a hole through the centre; cubics can, and the centre
stays solid.
"""
import math
import pathlib

BOX = 256.0
CLEAR = 0.055                        # clear space per side

R = BOX / 2.0 * (1.0 - CLEAR)        # lobe reach from the middle
DR = 0.50                            # d / R


def build(dr: float) -> tuple[str, dict]:
    d = dr * R
    k = (4.0 * R - d) / 3.0
    assert 0.0 < d < R, "cusp must sit inside the reach"
    assert k > d, "control point must pull outward"

    # Cayley-Bacharach free: just list the four lobes, each two controls.
    cusps = [(d, -d), (d, d), (-d, d), (-d, -d)]
    controls = [
        ((k, -d), (k, d)),        # east lobe, horizontal tangents
        ((d, k), (-d, k)),        # south lobe, vertical tangents
        ((-k, d), (-k, -d)),      # west lobe
        ((-d, -k), (d, -k)),      # north lobe
    ]

    def P(x: float, y: float) -> str:
        return f"{BOX / 2 + x:.2f} {BOX / 2 + y:.2f}"

    segs = [f"M{P(*cusps[0])}"]
    for i, (c1, c2) in enumerate(controls):
        segs.append(f"C{P(*c1)} {P(*c2)} {P(*cusps[(i + 1) % 4])}")
    path = " ".join(segs) + "Z"

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" '
        'width="256" height="256" role="img">\n'
        "  <title>Four of a Kind</title>\n"
        f"  <!-- quatrefoil: reach {R:.1f}, cusps {math.sqrt(2) * d:.1f} from the "
        f"middle on the diagonals, notch {math.sqrt(2) * dr:.3f} of reach -->\n"
        f'  <path fill="#000" d="{path}"/>\n'
        "</svg>\n"
    )
    return svg, {"d": d, "k": k, "notch": math.sqrt(2.0) * dr}


if __name__ == "__main__":
    here = pathlib.Path(__file__).parent
    for dr in (0.44, 0.50, 0.56):
        svg, m = build(dr)
        name = f"n{int(round(dr * 100)):03d}.svg"
        (here / name).write_text(svg, encoding="utf-8")
        print(f"{name}  d/R={dr:.2f} d={m['d']:.2f} k={m['k']:.2f} "
              f"notch={m['notch']:.3f}")
    svg, m = build(DR)
    (here / "mark.svg").write_text(svg, encoding="utf-8")
    print(f"mark.svg  d/R={DR:.2f} k={m['k']:.2f} notch={m['notch']:.3f} "
          f"bytes={len(svg)}")
