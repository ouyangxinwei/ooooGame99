#!/usr/bin/env python3
"""Prepare 4x4 character sheets: remove edge-connected green and cell guide lines."""
from pathlib import Path
from collections import deque
from PIL import Image
import json

ROOT = Path(__file__).resolve().parents[1]
JOBS = [
    (ROOT / "asset/characters/player/player-sprite-sheet.png.jpg",
     ROOT / "game/asset/characters/player/player-sprite-sheet.png"),
    (ROOT / "asset/characters/npc/eve-sprite-sheet.png.jpg",
     ROOT / "game/asset/characters/npc/eve-sprite-sheet.png"),
]

def is_key_green(pixel):
    r, g, b = pixel[:3]
    return g >= 90 and g > r * 1.22 and g > b * 1.18 and (g - max(r, b)) >= 28

def remove_border_connected_green(image):
    image = image.convert("RGBA")
    px = image.load()
    w, h = image.size
    seen = bytearray(w * h)
    q = deque()

    def add(x, y):
        i = y * w + x
        if not seen[i] and is_key_green(px[x, y]):
            seen[i] = 1
            q.append((x, y))

    for x in range(w):
        add(x, 0); add(x, h - 1)
    for y in range(h):
        add(0, y); add(w - 1, y)
    # Each cell is enclosed by a dark guide border, so seed its green
    # background independently at four inset corners.
    cell_w, cell_h = w // 4, h // 4
    for row in range(4):
        for col in range(4):
            x0, y0 = col * cell_w, row * cell_h
            for sx, sy in ((12, 12), (cell_w - 13, 12),
                           (12, cell_h - 13), (cell_w - 13, cell_h - 13)):
                add(x0 + sx, y0 + sy)

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        if x: add(x - 1, y)
        if x + 1 < w: add(x + 1, y)
        if y: add(x, y - 1)
        if y + 1 < h: add(x, y + 1)
    return image, sum(seen)

def remove_grid_guides(image):
    px = image.load()
    w, h = image.size
    removed = 0
    # The supplied sheets are 1024x1024, divided into 4 equal 256px cells.
    # Remove only dark guide pixels close to cell boundaries, never whole strips.
    for y in range(h):
        for x in range(w):
            near_x = any(abs(x - k * 256) <= 4 for k in range(1, 4))
            near_y = any(abs(y - k * 256) <= 4 for k in range(1, 4))
            if not (near_x or near_y):
                continue
            r, g, b, a = px[x, y]
            if a and max(r, g, b) < 75:
                px[x, y] = (0, 0, 0, 0)
                removed += 1
    return removed

def decontaminate_green_edges(image, radius=3):
    """Reduce green-screen colour spill on partially transparent sprite edges."""
    px = image.load()
    w, h = image.size
    # Work from the transparency mask before changing any RGB values.
    transparent = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                transparent[y * w + x] = 1
    edge_pixels = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            near_transparency = False
            for dy in range(-radius, radius + 1):
                for dx in range(-radius, radius + 1):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and transparent[ny * w + nx]:
                        near_transparency = True
                        break
                if near_transparency:
                    break
            if not near_transparency:
                continue
            # Remove only the excess green component; preserve alpha and the
            # red/blue channels so hair and clothing silhouettes remain intact.
            spill = max(0, g - max(r, b))
            if spill:
                px[x, y] = (r, max(r, b, g - spill), b, a)
                edge_pixels += 1
    return edge_pixels

def main():
    report = []
    for src, dst in JOBS:
        if not src.is_file():
            raise SystemExit(f"Missing source image: {src}")
        with Image.open(src) as im:
            if im.size != (1024, 1024):
                raise SystemExit(f"Expected 1024x1024 4x4 sheet: {src} got {im.size}")
            prepared, green_pixels = remove_border_connected_green(im)
        guide_pixels = remove_grid_guides(prepared)
        despilled_pixels = decontaminate_green_edges(prepared)
        dst.parent.mkdir(parents=True, exist_ok=True)
        prepared.save(dst, format="PNG", optimize=True)
        with Image.open(dst) as check:
            check.load()
            if check.mode != "RGBA" or check.size != (1024, 1024):
                raise SystemExit(f"Output validation failed: {dst}")
            alpha = check.getchannel("A")
            transparent = sum(1 for v in alpha.getdata() if v == 0)
            opaque = sum(1 for v in alpha.getdata() if v > 0)
            if not transparent or not opaque:
                raise SystemExit(f"Alpha validation failed: {dst}")
        report.append({
            "source": str(src.relative_to(ROOT)),
            "output": str(dst.relative_to(ROOT)),
            "size": "1024x1024",
            "grid": "4x4 (256x256 per cell)",
            "transparent_pixels": transparent,
            "opaque_pixels": opaque,
            "removed_green_pixels": green_pixels,
            "removed_guide_pixels": guide_pixels,
            "decontaminated_edge_pixels": despilled_pixels,
        })
    print(json.dumps(report, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
