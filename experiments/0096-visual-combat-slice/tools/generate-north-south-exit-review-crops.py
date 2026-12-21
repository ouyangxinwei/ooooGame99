#!/usr/bin/env python3
"""Generate broad north/south background crops with world-coordinate grid.

These are visual inspection aids only. Crop bounds are review windows, not
walkable boundaries, collision shapes, or exit trigger rectangles.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset/create-a-high-quality-pixel-art-game-background-fo.webp"
OUT = ROOT / "experiments/0096-visual-combat-slice/docs"
WORLD_W, WORLD_H = 480, 270
SCALE = 2
GRID_STEP = 10


def main():
    image = Image.open(SOURCE).convert("RGB")
    if image.size != (2048, 1152):
        raise SystemExit(f"Unexpected source size: {image.size}; expected 2048x1152")

    OUT.mkdir(parents=True, exist_ok=True)
    regions = {
        "north": (0, 0, 2048, int(1152 * 0.36)),
        "south": (0, int(1152 * 0.64), 2048, 1152),
    }
    font = ImageFont.load_default()

    for name, (left, top, right, bottom) in regions.items():
        crop = image.crop((left, top, right, bottom))
        draw = ImageDraw.Draw(crop, "RGBA")
        # Grid is derived from the full-scene 480x270 coordinate system.
        for world_x in range(0, WORLD_W + 1, GRID_STEP):
            px = round(world_x * image.width / WORLD_W)
            if left <= px <= right:
                x = px - left
                draw.line((x, 0, x, crop.height), fill=(40, 210, 255, 145), width=2)
                draw.text((x + 3, 4), f"x={world_x}", fill=(255, 255, 255, 255), font=font,
                          stroke_width=1, stroke_fill=(0, 0, 0, 220))
        for world_y in range(0, WORLD_H + 1, GRID_STEP):
            py = round(world_y * image.height / WORLD_H)
            if top <= py <= bottom:
                y = py - top
                draw.line((0, y, crop.width, y), fill=(40, 210, 255, 145), width=2)
                draw.text((4, y + 3), f"y={world_y}", fill=(255, 255, 255, 255), font=font,
                          stroke_width=1, stroke_fill=(0, 0, 0, 220))

        # Upscale for easier phone/desktop inspection; do not resample coordinates.
        crop = crop.resize((crop.width * SCALE, crop.height * SCALE), Image.Resampling.LANCZOS)
        label = ImageDraw.Draw(crop)
        label.rectangle((0, 0, crop.width, 28), fill=(0, 0, 0))
        label.text((8, 8), f"{name.upper()} REVIEW WINDOW | full-scene world grid | NOT collision data",
                   fill="white", font=ImageFont.load_default())
        target = OUT / f"0097-{name}-exit-coordinate-review-v0.1.png"
        crop.save(target, optimize=True)
        print(f"Generated {target.relative_to(ROOT)}")

    print("Review crops generated. Window edges are not inferred exits or collision boundaries.")


if __name__ == "__main__":
    main()
