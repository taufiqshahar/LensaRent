#!/usr/bin/env python3
"""
Turns the owner's original photos into web images for the site.

    python3 scripts/optimize-photos.py <folder-with-originals>

Each original is named after its slot in src/content/media.ts, e.g. `hero-pocket4p.jpg`.
For every slot found it writes public/images/<slot>-<width>.webp at three widths and
records the real width/height in public/images/manifest.json (so the page reserves the
right space and nothing jumps while loading).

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
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    source = Path(sys.argv[1])
    out = Path(__file__).resolve().parent.parent / "public" / "images"
    out.mkdir(parents=True, exist_ok=True)
    manifest_path = out / "manifest.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}

    for original in sorted(source.iterdir()):
        if original.suffix.lower() not in SOURCE_SUFFIXES:
            continue
        slot = original.stem
        with Image.open(original) as image:
            # Respect the camera's orientation flag, then forget all metadata.
            image = ImageOps.exif_transpose(image).convert("RGB")
            widths = []
            for width in WIDTHS:
                if width > image.width and widths:
                    break
                target = min(width, image.width)
                height = round(image.height * target / image.width)
                resized = image.resize((target, height), Image.LANCZOS)
                clean = Image.new("RGB", resized.size)
                clean.paste(resized)
                clean.save(out / f"{slot}-{target}.webp", "WEBP", quality=QUALITY, method=6)
                widths.append(target)
            manifest[slot] = {"widths": widths, "ratio": [image.width, image.height]}
        print(f"{slot}: {', '.join(str(w) for w in widths)}")

    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
    return 0

if __name__ == "__main__":
    sys.exit(main())
