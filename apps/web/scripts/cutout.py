#!/usr/bin/env python3
"""
Removes the plain white studio background from a product photo, so the product can sit on
a dark or coloured section without a white box around it.

    python3 scripts/cutout.py <input> <output.png> [--crop x0,y0,x1,y1]

Only the background is touched: the white area connected to the image border becomes
transparent, and the one- or two-pixel anti-aliased rim is un-blended from white so it does
not glow on a dark page. White areas INSIDE the product (a bright screen, a white lens cap)
are not connected to the border and stay exactly as photographed. The output is a PNG with
an alpha channel; give it to optimize-photos.py, which keeps the transparency.

Works for dark products on white (the DJI camera shots). Requires Pillow and numpy.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

WHITE = 238  # a pixel at least this bright in every channel counts as background
RIM = 2  # pixels of anti-aliased edge to un-blend
OBJECT_LUMA = 40.0  # typical luminance of the product at its edge (dark camera body)


def background_mask(rgb: np.ndarray) -> np.ndarray:
    """Near-white pixels connected to the border (4-connectivity flood fill)."""
    h, w, _ = rgb.shape
    white = (rgb >= WHITE).all(axis=2)
    seen = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x] and not seen[y, x]:
                seen[y, x] = True
                queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not seen[y, x]:
                seen[y, x] = True
                queue.append((y, x))
    while queue:
        y, x = queue.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                queue.append((ny, nx))
    return seen


def dilate(mask: np.ndarray, steps: int) -> np.ndarray:
    out = mask.copy()
    for _ in range(steps):
        grown = out.copy()
        grown[1:, :] |= out[:-1, :]
        grown[:-1, :] |= out[1:, :]
        grown[:, 1:] |= out[:, :-1]
        grown[:, :-1] |= out[:, 1:]
        out = grown
    return out


def cutout(image: Image.Image) -> Image.Image:
    rgb = np.asarray(image.convert("RGB")).astype(np.float64)
    background = background_mask(rgb)
    rim = dilate(background, RIM) & ~background

    alpha = np.ones(background.shape)
    alpha[background] = 0.0
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722])
    rim_alpha = np.clip((255.0 - luma) / (255.0 - OBJECT_LUMA), 0.0, 1.0)
    alpha[rim] = rim_alpha[rim]

    # Un-blend the rim from white: observed = a * colour + (1 - a) * 255.
    out = rgb.copy()
    safe = np.where(alpha > 0.02, alpha, 1.0)[..., None]
    unblended = (rgb - (1.0 - alpha[..., None]) * 255.0) / safe
    out[rim] = np.clip(unblended[rim], 0, 255)
    out[background] = 0

    rgba = np.dstack([out, alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(rgba)


def main() -> int:
    args = sys.argv[1:]
    crop = None
    if len(args) == 4 and args[2] == "--crop":
        crop = tuple(int(v) for v in args[3].split(","))
        args = args[:2]
    if len(args) != 2:
        print(__doc__)
        return 2
    with Image.open(args[0]) as source:
        image = source.crop(crop) if crop else source.copy()
    result = cutout(image)
    box = result.getchannel("A").getbbox()
    if box:
        result = result.crop(box)
    result.save(Path(args[1]), "PNG")
    print(f"{args[1]}: {result.width}x{result.height}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
