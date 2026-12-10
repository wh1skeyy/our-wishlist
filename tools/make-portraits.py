#!/usr/bin/env python3
"""Rebuild the character photographs in public/portraits/.

The originals are square family photos that live outside the repo. Drop them in
a folder named for the four friends and point SRC at it:

    SRC/
      Bunny.jpg   Fox.jpg   Golden.JPG   Cat.jpg

For each one this writes a centre-cropped square at three sizes:

    public/portraits/<id>.jpg      880px, printed inside the polaroid
    public/portraits/<id>-md.jpg   320px, the All-friends grid
    public/portraits/<id>-sm.jpg   160px, list headers and avatars

Requires Pillow:  pip install Pillow
Run from anywhere: python tools/make-portraits.py
"""

from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = Path.home() / "Downloads" / "IMG"
DST = ROOT / "public" / "portraits"

# Arena id -> the photo it comes from. The order fixes which friend is which,
# so a rename on disk fails loudly instead of quietly swapping two people.
SOURCES = {
    "bunny": "Bunny.jpg",
    "fox": "Fox.jpg",
    "golden": "Golden.JPG",
    "cat": "Cat.jpg",
}

SIZES = (("", 880, 85), ("-md", 320, 84), ("-sm", 160, 82))


def main() -> None:
    DST.mkdir(parents=True, exist_ok=True)
    for arena_id, filename in SOURCES.items():
        source = SRC / filename
        if not source.exists():
            raise SystemExit(f"missing source photo: {source}")

        with Image.open(source) as opened:
            # Phone photos carry an EXIF orientation flag; honour it before the
            # crop or the square can come out sideways.
            image = ImageOps.exif_transpose(opened)
            if image.mode != "RGB":
                image = image.convert("RGB")

            width, height = image.size
            side = min(width, height)
            left = (width - side) // 2
            top = (height - side) // 2
            square = image.crop((left, top, left + side, top + side))

            for suffix, size, quality in SIZES:
                resized = square.resize((size, size), Image.LANCZOS)
                target = DST / f"{arena_id}{suffix}.jpg"
                resized.save(
                    target,
                    "JPEG",
                    quality=quality,
                    optimize=True,
                    progressive=True,
                    subsampling=1,
                )
                print(f"{target.name:16} {width}x{height} -> {size}x{size}  {target.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
