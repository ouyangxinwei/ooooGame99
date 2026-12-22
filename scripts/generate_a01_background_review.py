#!/usr/bin/env python3
"""Create reproducible A01 source-image and logic-coordinate review panels.

The source PNG is treated as visual evidence only. This script does not infer
walkable polygons or change gameplay collision data.
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png"
OUT = ROOT / "production/work-orders/assets"
LOGIC_W, LOGIC_H = 960, 540
OBSTACLES = [
    ("house-01", 140, 60, 80, 60),
    ("house-02", 300, 55, 80, 60),
    ("house-03", 80, 380, 90, 70),
    ("house-04", 230, 390, 80, 60),
    ("ancient-tree", 465, 240, 50, 50),
    ("well", 405, 205, 22, 22),
    ("dry-canal-west", 600, 390, 80, 18),
    ("dry-canal-east", 720, 390, 240, 18),
]
ROUTE = [
    (30, 315), (200, 315), (440, 315), (530, 315),
    (530, 280), (592, 280), (592, 122), (912, 122),
]


def main() -> None:
    if not SOURCE.is_file():
        raise SystemExit(f"Missing source background: {SOURCE}")
    OUT.mkdir(parents=True, exist_ok=True)

    with Image.open(SOURCE) as opened:
        source = opened.convert("RGB")
    sw, sh = source.size
    sx, sy = LOGIC_W / sw, LOGIC_H / sh
    aspect_source = sw / sh
    aspect_logic = LOGIC_W / LOGIC_H
    relative_aspect_error = abs(aspect_source / aspect_logic - 1)

    # A uniform fit is deliberately not assumed. The panel uses independent
    # axis scales, and records them explicitly for later pixel-to-logic work.
    logical = source.resize((LOGIC_W, LOGIC_H), Image.Resampling.LANCZOS)
    source_panel = logical.resize((960, 540), Image.Resampling.LANCZOS)
    source_panel.save(OUT / "0120-a01-source-review-v0.1.jpg", quality=88, optimize=True)

    panel = source_panel.convert("RGBA")
    overlay = Image.new("RGBA", panel.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    font = ImageFont.load_default()

    # Fine grid: 20 logical units; major grid: 100 logical units.
    for x in range(0, LOGIC_W + 1, 20):
        major = x % 100 == 0
        draw.line((x, 0, x, LOGIC_H), fill=(255, 255, 255, 100 if major else 42), width=1)
        if major and x < LOGIC_W:
            draw.text((x + 2, 2), str(x), fill=(255, 255, 255, 235), font=font, stroke_width=1, stroke_fill=(0, 0, 0, 220))
    for y in range(0, LOGIC_H + 1, 20):
        major = y % 100 == 0
        draw.line((0, y, LOGIC_W, y), fill=(255, 255, 255, 100 if major else 42), width=1)
        if major and y < LOGIC_H:
            draw.text((2, y + 2), str(y), fill=(255, 255, 255, 235), font=font, stroke_width=1, stroke_fill=(0, 0, 0, 220))

    for name, x, y, w, h in OBSTACLES:
        draw.rectangle((x, y, x + w, y + h), outline=(255, 55, 55, 245), width=2)
        draw.text((x + 2, y + 2), name, fill=(255, 255, 255, 255), font=font, stroke_width=1, stroke_fill=(120, 0, 0, 240))

    draw.line(ROUTE, fill=(40, 230, 255, 240), width=3)
    for index, (x, y) in enumerate(ROUTE):
        radius = 4
        draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=(0, 35, 60, 255), outline=(90, 255, 255, 255), width=2)
        draw.text((x + 5, y + 4), str(index), fill=(255, 255, 255, 255), font=font, stroke_width=1, stroke_fill=(0, 0, 0, 230))

    # Point of interest and exit trigger are references, not collision geometry.
    draw.ellipse((548 - 40, 262 - 40, 548 + 40, 262 + 40), outline=(255, 220, 30, 230), width=2)
    draw.ellipse((548 - 3, 262 - 3, 548 + 3, 262 + 3), fill=(255, 220, 30, 255))
    draw.rectangle((896, 106, 928, 138), outline=(255, 160, 20, 255), width=3)
    draw.text((8, 520), "RED=current obstacle | CYAN=R01/R02 nominal centerline | YELLOW=Eve | ORANGE=exit trigger", fill=(255,255,255,255), font=font, stroke_width=1, stroke_fill=(0,0,0,230))

    Image.alpha_composite(panel, overlay).convert("RGB").save(
        OUT / "0120-a01-logic-overlay-review-v0.1.jpg", quality=90, optimize=True
    )


    # High-resolution logical-coordinate crops. Each tile preserves the crop aspect ratio,
    # records the corresponding source-pixel bounds, and highlights only the current
    # configured obstacle rectangle (never an inferred visual boundary).
    obstacle_specs = [
        ("house-01", (70, 0, 290, 190), (140, 60, 220, 120)),
        ("house-02", (220, 0, 460, 190), (300, 55, 380, 115)),
        ("house-03", (0, 300, 260, 540), (80, 380, 170, 450)),
        ("house-04", (150, 300, 400, 540), (230, 390, 310, 450)),
        ("ancient-tree", (380, 130, 680, 390), (465, 240, 515, 290)),
        ("well", (220, 80, 450, 300), (405, 205, 427, 227)),
        ("dry-canal-west", (520, 300, 780, 500), (600, 390, 680, 408)),
        ("dry-canal-east", (660, 300, 960, 500), (720, 390, 960, 408)),
    ]
    landmark_specs = [
        ("upper-left-house", (0, 0, 280, 210)),
        ("upper-middle-house", (220, 0, 470, 180)),
        ("left-middle-house", (0, 140, 220, 360)),
        ("visible-stone-well", (220, 80, 430, 300)),
        ("central-tree-and-plaza", (380, 0, 720, 370)),
        ("wooden-bridge", (300, 300, 540, 540)),
        ("lower-farmland", (580, 290, 960, 540)),
        ("northeast-exit-approach", (650, 0, 960, 220)),
    ]

    def contact_sheet(specs, destination, include_rectangles):
        tile_w, tile_h, title_h = 420, 270, 30
        columns = 4
        rows = (len(specs) + columns - 1) // columns
        sheet = Image.new("RGB", (columns * tile_w, rows * (tile_h + title_h)), (24, 28, 34))
        sheet_draw = ImageDraw.Draw(sheet)
        for index, spec in enumerate(specs):
            name, bounds = spec[0], spec[1]
            lx0, ly0, lx1, ly1 = bounds
            crop = logical.crop((lx0, ly0, lx1, ly1))
            crop.thumbnail((tile_w - 12, tile_h - 12), Image.Resampling.LANCZOS)
            tile = Image.new("RGB", (tile_w, tile_h), (12, 14, 18))
            px = (tile_w - crop.width) // 2
            py = (tile_h - crop.height) // 2
            tile.paste(crop, (px, py))
            if include_rectangles and len(spec) > 2:
                rx0, ry0, rx1, ry1 = spec[2]
                sx0 = px + (rx0 - lx0) * crop.width / (lx1 - lx0)
                sy0 = py + (ry0 - ly0) * crop.height / (ly1 - ly0)
                sx1 = px + (rx1 - lx0) * crop.width / (lx1 - lx0)
                sy1 = py + (ry1 - ly0) * crop.height / (ly1 - ly0)
                ImageDraw.Draw(tile).rectangle((sx0, sy0, sx1, sy1), outline=(255, 45, 45), width=3)
            col, row = index % columns, index // columns
            x, y = col * tile_w, row * (tile_h + title_h)
            sheet.paste(tile, (x, y + title_h))
            sheet_draw.text((x + 8, y + 7), name, fill=(245, 245, 245), font=font)
        sheet.save(destination, quality=91, optimize=True)

    contact_sheet(
        obstacle_specs,
        OUT / "0122-a01-obstacle-detail-contact-sheet-v0.1.jpg",
        True,
    )
    contact_sheet(
        landmark_specs,
        OUT / "0122-a01-visual-landmark-contact-sheet-v0.1.jpg",
        False,
    )
    crop_rows = ["panel_id,logic_x0,logic_y0,logic_x1,logic_y1,source_px_x0,source_px_y0,source_px_x1,source_px_y1"]
    for spec in obstacle_specs:
        name, (x0, y0, x1, y1), *_ = spec
        crop_rows.append(
            f"{name},{x0},{y0},{x1},{y1},{round(x0 / LOGIC_W * sw)},{round(y0 / LOGIC_H * sh)},{round(x1 / LOGIC_W * sw)},{round(y1 / LOGIC_H * sh)}"
        )
    for name, (x0, y0, x1, y1) in landmark_specs:
        crop_rows.append(
            f"{name},{x0},{y0},{x1},{y1},{round(x0 / LOGIC_W * sw)},{round(y0 / LOGIC_H * sh)},{round(x1 / LOGIC_W * sw)},{round(y1 / LOGIC_H * sh)}"
        )
    (OUT / "0122-a01-detail-crop-coordinate-index-v0.1.csv").write_text(
        "\\n".join(crop_rows) + "\\n", encoding="utf-8"
    )

    metrics = {
        "source": "game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png",
        "source_dimensions_px": {"width": sw, "height": sh},
        "logical_dimensions": {"width": LOGIC_W, "height": LOGIC_H},
        "mapping": {
            "method": "independent_axis_scale",
            "runtime_renderer": "context.drawImage(villageBackground, 0, 0, area.width, area.height)",
            "runtime_target_dimensions": {"width": LOGIC_W, "height": LOGIC_H},
            "runtime_uses_full_source_image": True,
            "runtime_crops_source_image": False,
            "logical_x_per_source_pixel": sx,
            "logical_y_per_source_pixel": sy,
            "source_pixels_per_logical_x": 1 / sx,
            "source_pixels_per_logical_y": 1 / sy,
            "source_aspect_ratio": aspect_source,
            "logical_aspect_ratio": aspect_logic,
            "relative_aspect_error": relative_aspect_error,
        },
        "interpretation": (
            "The runtime renderer draws the full source image directly into the area rectangle (0, 0, 960, 540), "
            "so these independent X/Y scales reproduce the runtime image-to-logic transform. "
            "This proves coordinate projection, not semantic alignment between depicted objects and "
            "collision rectangles. No walkable area or collision geometry is inferred."
        ),
    }
    (OUT / "0120-a01-image-mapping-metrics-v0.1.json").write_text(
        json.dumps(metrics, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(metrics, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
