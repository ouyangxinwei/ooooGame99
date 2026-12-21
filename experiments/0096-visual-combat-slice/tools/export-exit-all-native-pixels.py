#!/usr/bin/env python3
"""Export exhaustive native-pixel RGB evidence for the 0096 exit review.

Every source pixel in each configured crop is emitted exactly once. This is
measurement evidence only: RGB values are NOT terrain labels or collision
boundaries. Human visual interpretation remains mandatory.
"""
from pathlib import Path
import csv
import gzip
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset/create-a-high-quality-pixel-art-game-background-fo.webp"
OUT = ROOT / "experiments/0096-visual-combat-slice/docs"
EXPECTED = (2048, 1152)
WORLD_W, WORLD_H = 480, 270
REGIONS = {
    "north": (760, 0, 1300, 220),
    "south": (760, 900, 1320, 1152),
}


def main():
    image = Image.open(SOURCE).convert("RGB")
    if image.size != EXPECTED:
        raise SystemExit(f"Unexpected source size {image.size}; expected {EXPECTED}")
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {
        "source": str(SOURCE.relative_to(ROOT)),
        "source_size_px": list(EXPECTED),
        "world_size": [WORLD_W, WORLD_H],
        "world_units_per_source_pixel": "15/64",
        "coordinate_origin": "top-left",
        "rectangle_convention": "[left,right) x [top,bottom)",
        "classification": "none; RGB values are evidence only",
        "regions": {},
    }

    for name, box in REGIONS.items():
        left, top, right, bottom = box
        path = OUT / f"0104-{name}-all-native-pixels-v0.1.csv.gz"
        count = 0
        with gzip.open(path, "wt", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow([
                "source_pixel_x", "source_pixel_y", "world_x", "world_y",
                "red", "green", "blue"
            ])
            for py in range(top, bottom):
                for px in range(left, right):
                    red, green, blue = image.getpixel((px, py))
                    writer.writerow([
                        px, py,
                        f"{px * 15 / 64:.6f}",
                        f"{py * 15 / 64:.6f}",
                        red, green, blue
                    ])
                    count += 1
        manifest["regions"][name] = {
            "box_px": list(box),
            "box_convention": "[left,right) x [top,bottom)",
            "csv_gzip": str(path.relative_to(ROOT)),
            "pixel_rows": count,
            "expected_pixel_rows": (right-left) * (bottom-top),
            "complete": count == (right-left) * (bottom-top),
        }
        print(f"{name}: {count} native pixels -> {path.relative_to(ROOT)}")

    manifest_path = OUT / "0104-native-pixel-evidence-manifest-v0.1.json"
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Manifest: {manifest_path.relative_to(ROOT)}")
    print("No terrain classification or collision boundary was inferred.")


if __name__ == "__main__":
    main()
