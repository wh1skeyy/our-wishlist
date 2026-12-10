#!/usr/bin/env python3
"""Render the favicon bitmap set from the kit SVGs and pack favicon.ico.

Next.js App Router picks up these names from public/ (or app/) directly:
  icon-light-32x32.png   light browser chrome
  icon-dark-32x32.png    dark browser chrome
  apple-icon.png         180x180, opaque ground (iOS masks it itself)
  favicon.ico            16/32/48 fallback for older clients
"""
import pathlib
import subprocess
import sys

from PIL import Image

HERE = pathlib.Path(__file__).parent
KIT = HERE / "kit"
PUB = HERE.parent / "public"
RENDER = pathlib.Path(
    r"C:\Users\wh1skey\.dsh\skills\logo-design\scripts\render_png.py"
)

# (svg, target name in public/, pixel size). Each render gets its own directory:
# the renderer names its output after the SVG stem, so shared dirs would collide.
JOBS = [
    ("icon-light.svg", "icon-light-32x32.png", 32),
    ("icon-dark.svg", "icon-dark-32x32.png", 32),
    ("icon.svg", "apple-icon.png", 180),
    ("icon.svg", "_fav48.png", 48),
    ("icon.svg", "_fav32.png", 32),
    ("icon.svg", "_fav16.png", 16),
]


def render(svg: str, out_dir: pathlib.Path, size: int) -> pathlib.Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [sys.executable, str(RENDER), str(KIT / svg),
           "--out-dir", str(out_dir), "--size", str(size)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"render failed {svg}@{size}\n{r.stdout}\n{r.stderr}")
    return out_dir / (pathlib.Path(svg).stem + ".png")


if __name__ == "__main__":
    root = HERE / "final"
    PUB.mkdir(exist_ok=True)
    made: dict[str, pathlib.Path] = {}
    for svg, name, size in JOBS:
        png = render(svg, root / f"{size}-{pathlib.Path(svg).stem}", size)
        dst = PUB / name
        Image.open(png).convert("RGBA").save(dst, "PNG", optimize=True)
        made[name] = png
        print(f"{name:26s} {size:3d}px  {dst.stat().st_size:5d} B")

    ico_src = [Image.open(made["_fav48.png"]).convert("RGBA"),
               Image.open(made["_fav32.png"]).convert("RGBA"),
               Image.open(made["_fav16.png"]).convert("RGBA")]
    ico_dst = PUB / "favicon.ico"
    ico_src[0].save(ico_dst, format="ICO",
                    sizes=[(48, 48), (32, 32), (16, 16)])
    print(f"{'favicon.ico':26s} 16/32/48  {ico_dst.stat().st_size:5d} B")

    (PUB / "icon.svg").write_bytes((KIT / "icon.svg").read_bytes())
    print(f"{'icon.svg':26s}  vector   {(PUB / 'icon.svg').stat().st_size:5d} B")
