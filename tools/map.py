#!/usr/bin/env python3
"""Mainline: turn the 3D map pieces rendered in art/map/renders (see art/map/BRIEF.md) into the game's sprites.

Each render is drawn at 4 pixels per CSS pixel; the game shows the sprites at 1/4 of that, so they are saved at half
size (2 pixels per CSS pixel, sharp on high-density screens) as WebP with transparency in assets/map/.
Usage: python3 tools/map.py
"""
import pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'art/map/renders', ROOT / 'assets/map'
COLOURS = ['0057b8', '00a651', '8e3fa8', 'f39200', '00a0b0', 'e4007c', '7a5c3e', '6d8a00', 'c8102e', '3d5afe', '5b6670', '9aa3ad']
SIZES = {**{f'stn-{c}': (192, 192) for c in COLOURS}, 'jct': (192, 192), 'pin': (192, 288)}

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    missing, total = [], 0
    for name, size in SIZES.items():
        src = SRC / f'{name}.png'
        if not src.exists():
            missing.append(src.name); continue
        im = Image.open(src).convert('RGBA')
        if im.size != size:
            sys.exit(f'{src.name} is {im.size[0]}×{im.size[1]}, expected {size[0]}×{size[1]}: its anchor would be off')
        im = im.resize((size[0] // 2, size[1] // 2), Image.LANCZOS)
        out = OUT / f'{name}.webp'
        im.save(out, 'WEBP', quality=90, alpha_quality=95, method=6)
        total += out.stat().st_size
    print(f'assets/map: {len(SIZES) - len(missing)} sprites, {total / 1024:.0f} KB')
    if missing:
        print('missing renders (those stations stay flat in the game):', ', '.join(missing))

if __name__ == '__main__':
    main()
