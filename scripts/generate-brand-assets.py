"""Generate web-optimized Retryout brand assets from assets/brand/logo.png.

Usage (optional, the generated files are already committed):
    pip install pillow
    python3 scripts/generate-brand-assets.py

What it does:
  1. Squares the slightly oval source photo into a perfect circle.
  2. Re-masks it with an anti-aliased circle (inset a little) so the dark
     photographic rim disappears and everything outside the circle is
     fully transparent on both dark and light backgrounds.
  3. Writes PNG/WebP sizes, favicons and app icons into client/public.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "brand" / "logo.png"
PUBLIC = ROOT / "client" / "public"
BRAND = PUBLIC / "brand"

MASTER_SIZE = 1024
SUPERSAMPLE = 4
INSET_RATIO = 0.012  # trims the dark rim around the photographed disc
APP_BG = (11, 15, 25, 255)  # #0B0F19, Retryout background


def circular_master() -> Image.Image:
    src = Image.open(SOURCE).convert("RGBA")
    bbox = src.getchannel("A").getbbox()
    src = src.crop(bbox)
    big = MASTER_SIZE * SUPERSAMPLE
    src = src.resize((big, big), Image.LANCZOS)

    mask = Image.new("L", (big, big), 0)
    inset = int(big * INSET_RATIO)
    ImageDraw.Draw(mask).ellipse((inset, inset, big - inset - 1, big - inset - 1), fill=255)

    out = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    out.paste(src, (0, 0), mask)
    out = out.resize((MASTER_SIZE, MASTER_SIZE), Image.LANCZOS)
    return out


def save_png(img: Image.Image, path: Path) -> None:
    """Palette-quantize (keeps alpha) so icons stay small for the web."""
    img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(
        path, optimize=True
    )


def on_background(img: Image.Image, size: int, padding: float) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), APP_BG)
    inner = int(size * (1 - 2 * padding))
    logo = img.resize((inner, inner), Image.LANCZOS)
    offset = (size - inner) // 2
    canvas.alpha_composite(logo, (offset, offset))
    return canvas


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    master = circular_master()

    for size in (512, 256, 128, 64):
        resized = master.resize((size, size), Image.LANCZOS)
        save_png(resized, BRAND / f"logo-{size}.png")
        if size in (512, 256, 128):
            resized.save(BRAND / f"logo-{size}.webp", quality=90, method=6)

    save_png(master.resize((32, 32), Image.LANCZOS), PUBLIC / "favicon-32x32.png")
    save_png(master.resize((16, 16), Image.LANCZOS), PUBLIC / "favicon-16x16.png")
    master.resize((48, 48), Image.LANCZOS).save(
        PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)]
    )
    save_png(master.resize((192, 192), Image.LANCZOS), PUBLIC / "icon-192.png")
    save_png(master.resize((512, 512), Image.LANCZOS), PUBLIC / "icon-512.png")
    save_png(on_background(master, 180, 0.08), PUBLIC / "apple-touch-icon.png")
    save_png(on_background(master, 512, 0.14), PUBLIC / "icon-maskable-512.png")

    # Copy for the README (keeps docs independent from the client build).
    save_png(master.resize((256, 256), Image.LANCZOS), ROOT / "assets" / "brand" / "logo-256.png")
    print("Brand assets written to", BRAND)


if __name__ == "__main__":
    main()
