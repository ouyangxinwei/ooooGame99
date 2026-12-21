#!/usr/bin/env python3
"""Generate review panels with current 0096 collision/spawn/exit data.

The panels are diagnostic only. They visualize existing config values and never
infer or modify collision geometry. Requires Pillow.
"""
from pathlib import Path
import importlib.util
import json
import re
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "asset" / "create-a-high-quality-pixel-art-game-background-fo.webp"
CONFIG = ROOT / "experiments/0096-visual-combat-slice/src/data/slice-config.js"
OUT = ROOT / "experiments/0096-visual-combat-slice/docs"
WORLD_W, WORLD_H, SCALE = 480, 270, 4


def font(size):
    for candidate in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                     "/Library/Fonts/Arial.ttf", "C:/Windows/Fonts/arial.ttf"):
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            pass
    return ImageFont.load_default()


def extract_config():
    # Parse only the literal clearing scene data needed for a diagnostic image.
    text = CONFIG.read_text(encoding="utf-8")
    block = text.split("clearing:", 1)[1].split("\n    },\n    ruins:", 1)[0]
    def objects(name):
        match = re.search(rf"{name}:\\s*\\[(.*?)\\]", block, re.S)
        if not match:
            return []
        return [{k: int(v) for k, v in re.findall(r"(x|y|w|h):\\s*(\\d+)", item)}
                for item in re.findall(r"\\{([^{}]+)\\}", match.group(1))]
    spawn = re.search(r"playerSpawn:\\s*\\{([^}]+)\\}", block)
    monster = re.search(r"monster:\\s*\\{([^}]+)\\}", block)
    def point(match):
        if not match:
            return None
        vals = dict(re.findall(r"(x|y):\\s*(\\d+)", match.group(1)))
        return {k: int(v) for k, v in vals.items()}
    return objects("obstacles"), objects("exits"), point(spawn), point(monster)


def main():
    if not SOURCE.exists() or not CONFIG.exists():
        raise SystemExit("Missing source background or slice-config.js")
    OUT.mkdir(parents=True, exist_ok=True)
    obstacles, exits, player, monster = extract_config()
    base = Image.open(SOURCE).convert("RGB").resize(
        (WORLD_W * SCALE, WORLD_H * SCALE), Image.Resampling.LANCZOS)
    canvas = base.convert("RGBA")
    draw = ImageDraw.Draw(canvas, "RGBA")
    small = font(10 * SCALE)
    for x in range(0, WORLD_W + 1, 30):
        px = x * SCALE
        draw.line((px, 0, px, WORLD_H * SCALE), fill=(255,255,255,95), width=1)
        draw.text((px+2, 2), str(x), font=small, fill=(0,0,0,255),
                  stroke_width=2, stroke_fill=(255,255,255,230))
    for y in range(0, WORLD_H + 1, 30):
        py = y * SCALE
        draw.line((0, py, WORLD_W * SCALE, py), fill=(255,255,255,95), width=1)
        draw.text((2, py+2), str(y), font=small, fill=(0,0,0,255),
                  stroke_width=2, stroke_fill=(255,255,255,230))
    # Existing obstacle rectangles: red outline, translucent fill.
    for i, r in enumerate(obstacles):
        x,y,w,h = (r[k]*SCALE for k in ("x","y","w","h"))
        draw.rectangle((x,y,x+w,y+h), fill=(255,30,30,55), outline=(255,50,50,245), width=3)
        draw.text((x+3,y+3), f"O{i+1}", font=small, fill=(255,255,255,255),
                  stroke_width=2, stroke_fill=(80,0,0,255))
    for i, r in enumerate(exits):
        x,y,w,h = (r[k]*SCALE for k in ("x","y","w","h"))
        draw.rectangle((x,y,x+w,y+h), fill=(20,100,255,75), outline=(40,150,255,255), width=4)
        draw.text((x+3,y+3), f"E{i+1}", font=small, fill=(255,255,255,255),
                  stroke_width=2, stroke_fill=(0,20,90,255))
    for label, p, color in (("PLAYER",player,(30,255,90,255)),("MONSTER",monster,(255,220,20,255))):
        if p:
            x,y=p["x"]*SCALE,p["y"]*SCALE
            draw.ellipse((x-10*SCALE,y-10*SCALE,x+10*SCALE,y+10*SCALE),
                         outline=color, width=4)
            draw.text((x+8*SCALE,y-12*SCALE),label,font=small,fill=color,
                      stroke_width=2,stroke_fill=(0,0,0,255))
    overview = canvas.convert("RGB")
    overview_path = OUT / "0097-scene-coordinate-review-current-config.png"
    overview.save(overview_path)
    # Four overlapping panels retain enough context at the edges.
    panels = {
        "north-west": (0,0,280,165),
        "north-east": (200,0,480,165),
        "south-west": (0,105,280,270),
        "south-east": (200,105,480,270),
    }
    for name, (x1,y1,x2,y2) in panels.items():
        crop = overview.crop((x1*SCALE,y1*SCALE,x2*SCALE,y2*SCALE))
        crop.save(OUT / f"0097-scene-coordinate-review-{name}.png")
    metadata = {
        "world": [WORLD_W,WORLD_H], "source": [2048,1152],
        "scale": 2048/WORLD_W, "existing_obstacles": obstacles,
        "existing_exits": exits, "player_spawn": player, "monster_spawn": monster,
        "warning": "Diagnostic rendering of existing config only; not an approved collision layout."
    }
    (OUT / "0097-scene-coordinate-review-current-config.json").write_text(
        json.dumps(metadata,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Generated overview, four overlapping panels, and JSON metadata.")
    print("Existing config is visualized as-is; no coordinates were changed.")


if __name__ == "__main__":
    main()
