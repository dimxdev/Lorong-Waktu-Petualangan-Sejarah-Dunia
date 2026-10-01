"""Draw the game's icons from its own art.

Usage:  python tools/make_icons.py [--preview path/to/preview.png]

App icons (home screen / installed app): the explorer in front of the time portal
  icons/icon-192.png, icons/icon-512.png            rounded, for "any"
  icons/icon-maskable-512.png, icons/apple-touch-icon.png
                                                    full-bleed squares (the OS adds its own mask)
Favicon (browser tab): a bold gold hourglass, because the explorer is unreadable at 16 px
  favicon.ico (16/32/48), icons/favicon.svg
Windows shortcut icon:
  icons/lorong-waktu.ico                            hourglass at 16/24/32, explorer from 48 up
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
BASE = 1024  # the app icon is drawn large, then scaled down so the edges stay smooth

PURPLE_TOP, PURPLE_BOTTOM = (43, 31, 85), (12, 7, 28)
CYAN = (98, 230, 255)
INK = (26, 16, 51)
GOLD = [(9 / 64, (255, 227, 154)), (0.5, (244, 194, 78)), (55 / 64, (226, 154, 30))]

# the favicon hourglass lives on a 64 x 64 design grid shared by the PNG drawing and the SVG
GLASS = [(19, 15), (45, 15), (45, 21), (34.5, 31), (34.5, 33), (45, 43),
         (45, 49), (19, 49), (19, 43), (29.5, 33), (29.5, 31), (19, 21)]
CAPS = [(15, 9, 49, 15.5), (15, 48.5, 49, 55)]  # x0, y0, x1, y1, drawn with rounded corners
SAND_STREAM = (31.2, 31, 32.8, 44)
SAND_PILE = [(24, 49), (40, 49), (32, 41.5)]


def vertical_gradient(size, stops):
    """stops: [(position 0..1, (r, g, b)), ...] -> RGBA image"""
    ys = np.linspace(0.0, 1.0, size)
    pos = [p for p, _ in stops]
    rows = np.stack([np.interp(ys, pos, [rgb[c] for _, rgb in stops]) for c in range(3)], axis=-1)
    arr = np.repeat(rows[:, None, :], size, axis=1).astype(np.uint8)
    return Image.fromarray(arr, "RGB").convert("RGBA")


def draw_icon(rounded):
    """The app icon: explorer in front of the time portal."""
    size = BASE
    img = vertical_gradient(size, [(0, PURPLE_TOP), (1, PURPLE_BOTTOM)])

    # the time portal: soft glow, purple-cyan-purple fill, bright rim
    box = (size * 0.22, size * 0.10, size * 0.78, size * 0.90)
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse(box, fill=CYAN + (170,))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(size * 0.05)))
    portal = vertical_gradient(size, [(0, (91, 43, 216)), (0.5, (47, 212, 255)), (1, (138, 77, 255))])
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse(box, fill=255)
    img.paste(portal, (0, 0), mask)
    ImageDraw.Draw(img).ellipse(box, outline=(189, 246, 255, 255), width=round(size * 0.022))

    # the explorer, with a soft shadow so the blue jacket does not vanish into the cyan
    player = Image.open(ROOT / "assets" / "player.png").convert("RGBA")
    h = round(size * 0.62)
    w = round(player.width * h / player.height)
    player = player.resize((w, h), Image.LANCZOS)
    pos = ((size - w) // 2, round(size * 0.19))
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    shadow.paste((10, 5, 30, 255), (pos[0], pos[1] + round(size * 0.012)), player.getchannel("A"))
    shadow = shadow.filter(ImageFilter.GaussianBlur(size * 0.015))
    shadow.putalpha(shadow.getchannel("A").point(lambda v: int(v * 0.75)))
    img.alpha_composite(shadow)
    img.alpha_composite(player, pos)

    if rounded:
        corner = Image.new("L", (size, size), 0)
        ImageDraw.Draw(corner).rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.2), fill=255)
        img.putalpha(ImageChops.multiply(img.getchannel("A"), corner))
    return img


def draw_favicon(px):
    """A bold gold hourglass that still reads at 16 px, drawn natively at each size."""
    n = px * 16  # supersampled
    u = n / 64
    img = vertical_gradient(n, [(0, PURPLE_TOP), (1, PURPLE_BOTTOM)])

    glow = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((11 * u, 5 * u, 53 * u, 59 * u), fill=CYAN + (110,))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(5 * u)))

    shape = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(shape)
    d.polygon([(x * u, y * u) for x, y in GLASS], fill=255)
    for x0, y0, x1, y1 in CAPS:
        d.rounded_rectangle((x0 * u, y0 * u, x1 * u, y1 * u), radius=2 * u, fill=255)
    # dark outline = the silhouette grown by about 1.5 grid units, so the gold stays separate from the glow
    outline = shape.filter(ImageFilter.GaussianBlur(0.8 * u)).point(lambda v: 255 if v > 6 else 0)
    img.paste(Image.new("RGBA", (n, n), INK + (255,)), (0, 0), outline)
    img.paste(vertical_gradient(n, GOLD), (0, 0), shape)

    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = SAND_STREAM
    d.rectangle((x0 * u, y0 * u, x1 * u, y1 * u), fill=CYAN + (255,))
    d.polygon([(x * u, y * u) for x, y in SAND_PILE], fill=CYAN + (255,))

    corner = Image.new("L", (n, n), 0)
    ImageDraw.Draw(corner).rounded_rectangle((0, 0, n - 1, n - 1), radius=14 * u, fill=255)
    img.putalpha(corner)
    return img.resize((px, px), Image.LANCZOS)


def favicon_svg():
    """The same hourglass as vector art (modern browsers use it, and it is sharp at any size)."""
    pts = " ".join(f"{x:g},{y:g}" for x, y in GLASS)
    rect = lambda r, extra="": f'<rect x="{r[0]:g}" y="{r[1]:g}" width="{r[2] - r[0]:g}" height="{r[3] - r[1]:g}" rx="2"{extra}/>'
    caps = "".join(rect(r) for r in CAPS)
    sx0, sy0, sx1, sy1 = SAND_STREAM
    pile = " ".join(f"{x:g},{y:g}" for x, y in SAND_PILE)
    hex_ = lambda c: "#%02x%02x%02x" % tuple(c)
    gold = "".join(f'<stop offset="{p:g}" stop-color="{hex_(c)}"/>' for p, c in GOLD)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <title>Lorong Waktu</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{hex_(PURPLE_TOP)}"/><stop offset="1" stop-color="{hex_(PURPLE_BOTTOM)}"/></linearGradient>
    <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="64">{gold}</linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="{hex_(CYAN)}" stop-opacity=".5"/><stop offset="1" stop-color="{hex_(CYAN)}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#bg)"/>
  <ellipse cx="32" cy="32" rx="26" ry="30" fill="url(#glow)"/>
  <g fill="{hex_(INK)}" stroke="{hex_(INK)}" stroke-width="3" stroke-linejoin="round"><polygon points="{pts}"/>{caps}</g>
  <g fill="url(#gold)"><polygon points="{pts}"/>{caps}</g>
  <g fill="{hex_(CYAN)}"><rect x="{sx0:g}" y="{sy0:g}" width="{sx1 - sx0:g}" height="{sy1 - sy0:g}"/><polygon points="{pile}"/></g>
</svg>
"""


def save_png(img, name, px):
    OUT.mkdir(exist_ok=True)
    dest = OUT / name
    img.resize((px, px), Image.LANCZOS).save(dest, optimize=True)
    print(f"{name}: {px}x{px}  {dest.stat().st_size // 1024} KB")
    return dest


def save_ico(dest, frames):
    """frames: square RGBA images, one per size; each size is stored as drawn (no resizing)."""
    frames = sorted(frames, key=lambda im: im.width)
    frames[-1].save(dest, format="ICO", sizes=[im.size for im in frames], append_images=frames[:-1])
    sizes = sorted(Image.open(dest).info["sizes"])
    print(f"{dest.relative_to(ROOT)}: {', '.join(f'{w}x{h}' for w, h in sizes)}  {dest.stat().st_size // 1024} KB")


def make_preview(dest, tab, apps):
    font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 15)
    bold = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 17)
    sheet = Image.new("RGBA", (1180, 560), (38, 38, 48, 255))
    d = ImageDraw.Draw(sheet)

    d.text((24, 16), "Favicon (tab browser)", font=bold, fill=(255, 227, 154))
    x = 24
    for px in (16, 32, 48):
        im = tab[px]
        zoom = 8 if px == 16 else 4 if px == 32 else 3
        big = im.resize((px * zoom, px * zoom), Image.NEAREST)
        sheet.alpha_composite(big, (x, 52))
        d.text((x, 52 + px * zoom + 8), f"{px}px (diperbesar {zoom}x)", font=font, fill=(200, 200, 215))
        x += px * zoom + 40
    # actual size, as it appears in a dark and a light tab
    for i, (bg, fg, label) in enumerate([((30, 30, 38), (230, 230, 240), "tab gelap"), ((245, 245, 250), (30, 30, 40), "tab terang")]):
        y = 250 + i * 54
        d.rounded_rectangle((24, y, 340, y + 38), radius=9, fill=bg)
        sheet.alpha_composite(tab[16], (38, y + 11))
        d.text((64, y + 8), "Lorong Waktu: Petualangan Sejarah Dunia"[:34] + "…", font=font, fill=fg)
        d.text((350, y + 9), label, font=font, fill=(160, 160, 180))

    d.text((560, 16), "Ikon aplikasi (saat dipasang di HP / PC)", font=bold, fill=(255, 227, 154))
    x = 560
    for name, im, label in apps:
        sheet.alpha_composite(im, (x, 52))
        d.text((x, 52 + im.height + 8), label, font=font, fill=(200, 200, 215))
        x += im.width + 28

    # how a "maskable" icon gets cropped by a round launcher
    d.text((560, 300), "Contoh dipotong bulat oleh launcher Android", font=font, fill=(200, 200, 215))
    square = [im for name, im, _ in apps if name == "maskable"][0].resize((200, 200), Image.LANCZOS)
    circle = Image.new("L", (200, 200), 0)
    ImageDraw.Draw(circle).ellipse((0, 0, 199, 199), fill=255)
    cropped = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
    cropped.paste(square, (0, 0), circle)
    sheet.alpha_composite(cropped, (560, 330))
    sheet.save(dest)
    print("preview ->", dest)


def main():
    OUT.mkdir(exist_ok=True)
    rounded = draw_icon(rounded=True)
    square = draw_icon(rounded=False)  # the OS applies its own mask to these

    icon192 = save_png(rounded, "icon-192.png", 192)
    save_png(rounded, "icon-512.png", 512)
    maskable = save_png(square, "icon-maskable-512.png", 512)
    apple = save_png(square, "apple-touch-icon.png", 180)

    tab = {px: draw_favicon(px) for px in (16, 24, 32, 48)}
    save_ico(ROOT / "favicon.ico", [tab[16], tab[32], tab[48]])
    (OUT / "favicon.svg").write_text(favicon_svg(), encoding="utf-8")
    print("icons/favicon.svg written")

    desktop = [tab[16], tab[24], tab[32]] + [rounded.resize((px, px), Image.LANCZOS) for px in (48, 64, 128, 256)]
    save_ico(OUT / "lorong-waktu.ico", desktop)

    if "--preview" in sys.argv:
        apps = [
            ("any", Image.open(icon192).convert("RGBA"), "192px (any)"),
            ("maskable", Image.open(maskable).convert("RGBA").resize((192, 192), Image.LANCZOS), "maskable"),
            ("apple", Image.open(apple).convert("RGBA"), "iPhone 180px"),
        ]
        make_preview(Path(sys.argv[sys.argv.index("--preview") + 1]), tab, apps)


if __name__ == "__main__":
    main()
