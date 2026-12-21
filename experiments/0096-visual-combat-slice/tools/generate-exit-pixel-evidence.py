#!/usr/bin/env python3
"""Export native-pixel evidence for the 0096 north/south exit measurement.

This tool does not classify terrain or infer collision boundaries. It exports
unaltered source crops plus reproducible RGB scanline samples.
"""
from pathlib import Path
import csv
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset/create-a-high-quality-pixel-art-game-background-fo.webp"
OUT = ROOT / "experiments/0096-visual-combat-slice/docs"
WORLD_W, WORLD_H = 480, 270
EXPECTED = (2048, 1152)

# Native source-pixel windows around the central road mouths.
REGIONS = {
    "north": {"box": (760, 0, 1300, 220), "world_y": range(0, 42, 2)},
    "south": {"box": (760, 900, 1320, 1152), "world_y": range(228, 271, 2)},
}
X_SAMPLE_STEP = 4


def main():
    image = Image.open(SOURCE).convert("RGB")
    if image.size != EXPECTED:
        raise SystemExit(f"Unexpected source size {image.size}; expected {EXPECTED}")
    OUT.mkdir(parents=True, exist_ok=True)

    for name, spec in REGIONS.items():
        left, top, right, bottom = spec["box"]
        raw = image.crop(spec["box"])
        raw_path = OUT / f"0101-{name}-mouth-native-v0.1.png"
        raw.save(raw_path, optimize=True)

        # A separate ruler copy; the native crop above remains unaltered.
        ruler = raw.copy()
        draw = ImageDraw.Draw(ruler)
        font = ImageFont.load_default()
        for px in range(left, right + 1, 16):
            x = px - left
            draw.line((x, 0, x, 12), fill=(255, 0, 0), width=1)
            draw.text((x + 1, 13), str(px), fill=(255, 0, 0), font=font)
        for py in range(top, bottom + 1, 16):
            y = py - top
            draw.line((0, y, 12, y), fill=(255, 0, 0), width=1)
            draw.text((13, y + 1), str(py), fill=(255, 0, 0), font=font)
        ruler_path = OUT / f"0101-{name}-mouth-ruler-v0.1.png"
        ruler.save(ruler_path, optimize=True)

        csv_path = OUT / f"0101-{name}-scanlines-v0.1.csv"
        with csv_path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow([
                "source_pixel_x", "source_pixel_y", "world_x", "world_y",
                "red", "green", "blue"
            ])
            for world_y in spec["world_y"]:
                py = min(round(world_y * EXPECTED[1] / WORLD_H), EXPECTED[1] - 1)
                if not top <= py < bottom:
                    continue
                for px in range(left, right, X_SAMPLE_STEP):
                    red, green, blue = image.getpixel((px, py))
                    writer.writerow([
                        px, py, round(px * WORLD_W / EXPECTED[0], 4),
                        round(py * WORLD_H / EXPECTED[1], 4),
                        red, green, blue
                    ])
        print(f"Generated {raw_path.relative_to(ROOT)}")
        print(f"Generated {ruler_path.relative_to(ROOT)}")
        print(f"Generated {csv_path.relative_to(ROOT)}")

    print("Evidence exported. No terrain classification or collision boundary was inferred.")


if __name__ == "__main__":
    main()
