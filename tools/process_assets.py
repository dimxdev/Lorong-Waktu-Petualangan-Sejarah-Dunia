"""Turn raw Gemini images in assets/raw into game-ready assets in assets/.

Sprites (player, items, enemies) were generated on a flat magenta background:
the magenta is keyed out, the sprite is cropped to its bounding box and
scaled to a fixed height. Backgrounds are just resized to 1600x900 JPEG.

Usage:  python tools/process_assets.py [--preview path/to/preview.png]
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets" / "raw"
OUT = ROOT / "assets"

# name -> output height in px (width follows the aspect ratio)
SPRITES = {
    "player": 192,
    "item_ankh": 96,
    "item_laurel": 96,
    "item_scroll": 96,
    "enemy_scarab": 112,
    "enemy_goose": 144,
    "enemy_rat": 112,
}
BACKGROUNDS = ["bg_egypt", "bg_rome", "bg_medieval"]
BG_SIZE = (1600, 900)

KEY_NEAR, KEY_FAR = 70.0, 140.0  # colour distance from magenta: fully clear / fully opaque


def find_raw(name):
    for ext in (".png", ".jpeg", ".jpg", ".webp"):
        p = RAW / (name + ext)
        if p.exists():
            return p
    return None


def key_magenta(img):
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dist = np.sqrt((255 - r) ** 2 + g ** 2 + (255 - b) ** 2)
    alpha = np.clip((dist - KEY_NEAR) / (KEY_FAR - KEY_NEAR), 0.0, 1.0)

    # glows blend into the background as pale pink, which the distance test
    # keeps: clear anything magenta/pink by hue (red and gold are far enough away)
    hsv = np.asarray(img.convert("RGB").convert("HSV")).astype(np.float32)
    hue_deg = hsv[..., 0] * 360.0 / 255.0
    sat = hsv[..., 1] / 255.0
    hue_w = np.clip((45.0 - np.abs(hue_deg - 300.0)) / 15.0, 0.0, 1.0)
    sat_w = np.clip((sat - 0.10) / 0.20, 0.0, 1.0)
    val_w = np.clip((hsv[..., 2] / 255.0 - 0.60) / 0.15, 0.0, 1.0)  # keeps dark brown/purple outlines
    alpha = np.minimum(alpha, 1.0 - hue_w * sat_w * val_w)

    # remove the pink fringe left on semi-transparent edge pixels
    edge = alpha < 0.999
    spill = np.maximum(0.0, np.minimum(r, b) - g)
    r = np.where(edge, r - spill, r)
    b = np.where(edge, b - spill, b)

    out = np.stack([r, g, b, alpha * 255.0], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def process_sprite(name, height):
    src = find_raw(name)
    if not src:
        return None
    img = key_magenta(Image.open(src))
    bbox = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if bbox is None:
        raise SystemExit(f"{name}: nothing left after keying out the background")
    img = img.crop(bbox)
    width = max(1, round(img.width * height / img.height))
    img = img.resize((width, height), Image.LANCZOS)
    dest = OUT / f"{name}.png"
    img.save(dest, optimize=True)
    clear = np.asarray(img.getchannel("A")).__lt__(10).mean()
    print(f"{name}: {img.width}x{img.height}  {dest.stat().st_size // 1024} KB  {clear:.0%} transparent")
    return dest


def process_background(name):
    src = find_raw(name)
    if not src:
        return None
    img = Image.open(src).convert("RGB").resize(BG_SIZE, Image.LANCZOS)
    dest = OUT / f"{name}.jpg"
    img.save(dest, quality=88, optimize=True)
    print(f"{name}: {img.width}x{img.height}  {dest.stat().st_size // 1024} KB")
    return dest


def make_preview(paths, dest):
    paths = [p for p in paths if p and p.suffix == ".png"]
    if not paths:
        return
    pad, cell = 16, 220
    sheet = Image.new("RGBA", (pad + (cell + pad) * len(paths), cell + 2 * pad), (90, 90, 100, 255))
    x = pad
    for p in paths:
        im = Image.open(p)
        im.thumbnail((cell, cell))
        sheet.alpha_composite(im, (x, pad + (cell - im.height) // 2))
        x += cell + pad
    sheet.save(dest)
    print("preview ->", dest)


def main():
    done = [process_sprite(n, h) for n, h in SPRITES.items()]
    done += [process_background(n) for n in BACKGROUNDS]
    if not any(done):
        print("no raw images found in", RAW)
    if "--preview" in sys.argv:
        make_preview(done, Path(sys.argv[sys.argv.index("--preview") + 1]))


if __name__ == "__main__":
    main()
