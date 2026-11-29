#!/usr/bin/env python3
"""
Turns the owner's original photos into web images for the site.

    python3 scripts/optimize-photos.py <folder-with-originals> [--credit DJI]

Each original is named after its slot in src/content/media.ts, e.g. `hero-pocket4p.jpg`.
For every slot found it writes public/images/<slot>-<width>.webp at three widths and
records the real width/height in public/images/manifest.json (so the page reserves the
right space and nothing jumps while loading).

`--credit NAME` marks the images as someone else's (e.g. DJI's official product images,
ADR-029): the page then labels them "Gambar: NAME". Leave it out for the owner's photos.

Metadata is dropped on purpose: phone photos carry EXIF, often with the GPS position of
where they were taken. Only pixels are kept. Requires Pillow (python3 -m pip install pillow).
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

WIDTHS = (480, 960, 1600)
QUALITY = 80
SOURCE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}

def main() -> int:
    args = sys.argv[1:]
    credit = None
    if len(args) == 3 and args[1] == "--credit" and args[2].strip():
        credit = args[2].strip()
        args = args[:1]
    if len(args) != 1:
        print(__doc__)
        return 2
    source = Path(args[0])
    out = Path(__file__).resolve().parent.parent / "public" / "images"
    out.mkdir(parents=True, exist_ok=True)
    manifest_path = out / "manifest.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}

    for original in sorted(source.iterdir()):
        if original.suffix.lower() not in SOURCE_SUFFIXES:
            continue
        slot = original.stem
        with Image.open(original) as image:
            # Respect the camera's orientation flag, then forget all metadata. A cut-out
            # (PNG with transparency, see cutout.py) keeps its alpha channel.
            mode = "RGBA" if "A" in image.getbands() else "RGB"
            image = ImageOps.exif_transpose(image).convert(mode)
            widths = []
            for width in WIDTHS:
                # Never upscale; a smaller original gets its own width as the largest size.
                target = min(width, image.width)
                if widths and target <= widths[-1]:
                    break
                height = round(image.height * target / image.width)
                resized = image.resize((target, height), Image.LANCZOS)
                clean = Image.new(mode, resized.size)
                clean.paste(resized)
                clean.save(out / f"{slot}-{target}.webp", "WEBP", quality=QUALITY, method=6)
                widths.append(target)
            entry = {"widths": widths, "ratio": [image.width, image.height]}
            if credit:
                entry["credit"] = credit
            manifest[slot] = entry
        print(f"{slot}: {', '.join(str(w) for w in widths)}")

    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
    return 0

if __name__ == "__main__":
    sys.exit(main())
