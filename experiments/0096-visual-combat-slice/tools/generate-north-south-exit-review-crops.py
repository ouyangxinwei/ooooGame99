#!/usr/bin/env python3
"""Generate detailed north/south background crops with a fine world-coordinate grid.

The grid is an inspection aid only. It does not infer walkable boundaries,
collision shapes, or exit trigger rectangles.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset/create-a-high-quality-pixel-art-game-background-fo.webp"
OUT = ROOT / "experiments/0096-visual-combat-slice/docs"
WORLD_W, WORLD_H = 480, 270
SCALE = 2
MINOR_STEP = 2
MAJOR_STEP = 10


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

        for world_x in range(0, WORLD_W + 1, MINOR_STEP):
            px = round(world_x * image.width / WORLD_W)
            if left <= px <= right:
                x = px - left
                major = world_x % MAJOR_STEP == 0
                draw.line((x, 0, x, crop.height),
                          fill=(255, 205, 45, 190) if major else (40, 210, 255, 90),
                          width=2 if major else 1)
                if major:
                    draw.text((x + 3, 4), f"x={world_x}", fill=(255, 255, 255, 255),
                              font=font, stroke_width=1, stroke_fill=(0, 0, 0, 220))

        for world_y in range(0, WORLD_H + 1, MINOR_STEP):
            py = round(world_y * image.height / WORLD_H)
            if top <= py <= bottom:
                y = py - top
                major = world_y % MAJOR_STEP == 0
                draw.line((0, y, crop.width, y),
                          fill=(255, 205, 45, 190) if major else (40, 210, 255, 90),
                          width=2 if major else 1)
                if major:
                    draw.text((4, y + 3), f"y={world_y}", fill=(255, 255, 255, 255),
                              font=font, stroke_width=1, stroke_fill=(0, 0, 0, 220))

        crop = crop.resize((crop.width * SCALE, crop.height * SCALE), Image.Resampling.LANCZOS)
        label = ImageDraw.Draw(crop)
        label.rectangle((0, 0, crop.width, 28), fill=(0, 0, 0))
        label.text((8, 8),
                   f"{name.upper()} REVIEW V0.2 | 2-world-unit minor grid / 10-unit major grid | NOT collision data",
                   fill="white", font=ImageFont.load_default())
        target = OUT / f"0099-{name}-exit-coordinate-review-v0.2.png"
        crop.save(target, optimize=True)
        print(f"Generated {target.relative_to(ROOT)}")

        # Compact native-resolution JPEG for in-chat visual inspection.
        # The fine grid remains 2 world units; major labels every 10 units.
        compact = image.crop((left, top, right, bottom))
        compact_draw = ImageDraw.Draw(compact, "RGBA")
        for world_x in range(0, WORLD_W + 1, MINOR_STEP):
            px = round(world_x * image.width / WORLD_W)
            if left <= px <= right:
                x = px - left
                major = world_x % MAJOR_STEP == 0
                compact_draw.line((x, 0, x, compact.height),
                                  fill=(255, 205, 45, 190) if major else (40, 210, 255, 100),
                                  width=2 if major else 1)
                if major:
                    compact_draw.text((x + 3, 4), f"x={world_x}", fill=(255,255,255),
                                      font=font, stroke_width=1, stroke_fill=(0,0,0))
        for world_y in range(0, WORLD_H + 1, MINOR_STEP):
            py = round(world_y * image.height / WORLD_H)
            if top <= py <= bottom:
                y = py - top
                major = world_y % MAJOR_STEP == 0
                compact_draw.line((0, y, compact.width, y),
                                  fill=(255, 205, 45, 190) if major else (40, 210, 255, 100),
                                  width=2 if major else 1)
                if major:
                    compact_draw.text((4, y + 3), f"y={world_y}", fill=(255,255,255),
                                      font=font, stroke_width=1, stroke_fill=(0,0,0))
        jpg_target = OUT / f"0099-{name}-exit-coordinate-review-v0.2.jpg"
        compact.save(jpg_target, quality=82, optimize=True)
        print(f"Generated {jpg_target.relative_to(ROOT)}")

    # Focused road-mouth crops at 3x enlargement with 1-world-unit minor grid.
    zoom_regions = {
        "north-mouth": (160, 0, 300, 75),
        "south-mouth": (160, 195, 300, 270),
    }
    for name, (wx0, wy0, wx1, wy1) in zoom_regions.items():
        px0, py0 = round(wx0 * image.width / WORLD_W), round(wy0 * image.height / WORLD_H)
        px1, py1 = round(wx1 * image.width / WORLD_W), round(wy1 * image.height / WORLD_H)
        zoom = image.crop((px0, py0, px1, py1))
        zd = ImageDraw.Draw(zoom, "RGBA")
        for wx in range(wx0, wx1 + 1):
            px = round(wx * image.width / WORLD_W) - px0
            major = wx % 5 == 0
            zd.line((px, 0, px, zoom.height),
                    fill=(255, 205, 45, 210) if major else (40, 210, 255, 105),
                    width=2 if major else 1)
            if major:
                zd.text((px + 2, 3), str(wx), fill=(255,255,255), font=font,
                        stroke_width=1, stroke_fill=(0,0,0))
        for wy in range(wy0, wy1 + 1):
            py = round(wy * image.height / WORLD_H) - py0
            major = wy % 5 == 0
            zd.line((0, py, zoom.width, py),
                    fill=(255, 205, 45, 210) if major else (40, 210, 255, 105),
                    width=2 if major else 1)
            if major:
                zd.text((3, py + 2), str(wy), fill=(255,255,255), font=font,
                        stroke_width=1, stroke_fill=(0,0,0))
        zoom = zoom.resize((zoom.width * 3, zoom.height * 3), Image.Resampling.LANCZOS)
        target = OUT / f"0099-{name}-zoom-v0.1.jpg"
        zoom.save(target, quality=90, optimize=True)
        print(f"Generated {target.relative_to(ROOT)}")

    print("Detailed review crops generated. Grid lines are references, not inferred boundaries.")


if __name__ == "__main__":
    main()
