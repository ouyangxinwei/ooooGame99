#!/usr/bin/env python3
"""Generate a coordinate-only review overlay from the original 0096 background.

This deliberately does NOT invent collision polygons or exit trigger rectangles.
It preserves the source artwork and only adds a world-coordinate grid, axis labels,
and broad visual review labels. Requires Pillow: python -m pip install Pillow
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset" / "create-a-high-quality-pixel-art-game-background-fo.webp"
OUTPUT = Path(__file__).resolve().parents[1] / "docs" / "0097-scene-coordinate-overlay-v0.1.png"
WORLD_W, WORLD_H = 480, 270
GRID_STEP = 30
SCALE = 4  # output review image is 4x the 480x270 logical canvas


def font(size):
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/Library/Fonts/Arial.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ):
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            pass
    return ImageFont.load_default()


def main():
    if not SOURCE.exists():
        raise SystemExit(f"Source background not found: {SOURCE}")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    # Resize only for coordinate inspection; the source image is never overwritten.
    base = Image.open(SOURCE).convert("RGBA").resize(
        (WORLD_W * SCALE, WORLD_H * SCALE), Image.Resampling.LANCZOS
    )
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    f = font(12 * SCALE)
    small = font(9 * SCALE)

    # Grid every 30 world pixels; major axes are emphasized.
    for x in range(0, WORLD_W + 1, GRID_STEP):
        px = x * SCALE
        major = x % 60 == 0
        color = (255, 255, 255, 105 if major else 55)
        draw.line((px, 0, px, WORLD_H * SCALE), fill=color, width=2 if major else 1)
        draw.text((px + 3, 3), str(x), font=small, fill=(10, 20, 10, 230),
                  stroke_width=2, stroke_fill=(255, 255, 255, 210))
    for y in range(0, WORLD_H + 1, GRID_STEP):
        py = y * SCALE
        major = y % 60 == 0
        color = (255, 255, 255, 105 if major else 55)
        draw.line((0, py, WORLD_W * SCALE, py), fill=color, width=2 if major else 1)
        draw.text((3, py + 3), str(y), font=small, fill=(10, 20, 10, 230),
                  stroke_width=2, stroke_fill=(255, 255, 255, 210))

    # These are visual review labels only, not collision geometry or trigger bounds.
    draw.rounded_rectangle((WORLD_W * SCALE // 2 - 150, 8, WORLD_W * SCALE // 2 + 150, 44),
                           radius=8, fill=(10, 35, 65, 190), outline=(100, 210, 255, 240), width=2)
    draw.text((WORLD_W * SCALE // 2 - 140, 13), "NORTH: candidate main exit (visual only)",
              font=small, fill=(255, 255, 255, 255))
    draw.rounded_rectangle((WORLD_W * SCALE // 2 - 150, WORLD_H * SCALE - 48,
                            WORLD_W * SCALE // 2 + 150, WORLD_H * SCALE - 8),
                           radius=8, fill=(10, 35, 65, 190), outline=(100, 210, 255, 240), width=2)
    draw.text((WORLD_W * SCALE // 2 - 140, WORLD_H * SCALE - 42),
              "SOUTH: candidate main exit (visual only)", font=small,
              fill=(255, 255, 255, 255))
    draw.rounded_rectangle((8, WORLD_H * SCALE - 115, 245, WORLD_H * SCALE - 75),
                           radius=8, fill=(70, 45, 5, 190), outline=(255, 195, 80, 240), width=2)
    draw.text((16, WORLD_H * SCALE - 108), "SW path: decoration only", font=small,
              fill=(255, 255, 255, 255))

    result = Image.alpha_composite(base, overlay).convert("RGB")
    result.save(OUTPUT, quality=95)
    print(f"Source: {SOURCE}")
    print(f"Output: {OUTPUT}")
    print(f"World: {WORLD_W}x{WORLD_H}; source-to-world scale: "
          f"{Image.open(SOURCE).width / WORLD_W:.6f} source px/world px")
    print("NOTE: labels are visual guidance only; no exit/collision bounds were inferred.")


if __name__ == "__main__":
    main()
