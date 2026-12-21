#!/usr/bin/env python3
"""Create nearest-neighbour measurement panels from the original exit-mouth crops.

Grid lines are coordinate aids only. This script deliberately does not classify
road pixels or infer collision boundaries.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset/create-a-high-quality-pixel-art-game-background-fo.webp"
OUT = ROOT / "experiments/0096-visual-combat-slice/docs"
EXPECTED = (2048, 1152)
WORLD = (480, 270)
SCALE = 2
REGIONS = {
    "north": (760, 0, 1300, 220),
    "south": (760, 900, 1320, 1152),
}
GRID_X_WORLD = 4
GRID_Y_WORLD = 2


def main():
    source = Image.open(SOURCE).convert("RGB")
    if source.size != EXPECTED:
        raise SystemExit(f"Unexpected source size {source.size}; expected {EXPECTED}")
    OUT.mkdir(parents=True, exist_ok=True)
    font = ImageFont.load_default()

    for name, (left, top, right, bottom) in REGIONS.items():
        crop = source.crop((left, top, right, bottom))
        panel = crop.resize((crop.width * SCALE, crop.height * SCALE), Image.Resampling.NEAREST)
        draw = ImageDraw.Draw(panel, "RGBA")

        # Vertical guides at 4-world-unit intervals.
        x_start = int((left * WORLD[0] / EXPECTED[0]) // GRID_X_WORLD * GRID_X_WORLD)
        x_end = int((right * WORLD[0] / EXPECTED[0]) + GRID_X_WORLD)
        for world_x in range(x_start, x_end + 1, GRID_X_WORLD):
            px = round(world_x * EXPECTED[0] / WORLD[0])
            if left <= px < right:
                x = (px - left) * SCALE
                draw.line((x, 0, x, panel.height), fill=(40, 110, 255, 105), width=1)
                draw.text((x + 2, 2), f"x={world_x}", fill=(255, 255, 255, 235), font=font,
                          stroke_width=1, stroke_fill=(0, 0, 0, 220))

        # Horizontal guides at 2-world-unit intervals.
        y_start = int((top * WORLD[1] / EXPECTED[1]) // GRID_Y_WORLD * GRID_Y_WORLD)
        y_end = int((bottom * WORLD[1] / EXPECTED[1]) + GRID_Y_WORLD)
        for world_y in range(y_start, y_end + 1, GRID_Y_WORLD):
            py = round(world_y * EXPECTED[1] / WORLD[1])
            if top <= py < bottom:
                y = (py - top) * SCALE
                draw.line((0, y, panel.width, y), fill=(255, 70, 70, 100), width=1)
                draw.rectangle((0, min(y + 1, panel.height - 12), 54, min(y + 12, panel.height)),
                               fill=(0, 0, 0, 155))
                draw.text((2, min(y + 2, panel.height - 11)), f"y={world_y}",
                          fill=(255, 255, 255, 240), font=font)

        path = OUT / f"0101-{name}-measurement-panel-v0.2.png"
        panel.save(path, optimize=True)
        print(f"Generated {path.relative_to(ROOT)} ({panel.width}x{panel.height})")

    print("Nearest-neighbour panels generated; no road classification or collision inference performed.")


if __name__ == "__main__":
    main()
