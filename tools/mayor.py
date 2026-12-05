#!/usr/bin/env python3
"""Turns Mayor Hedley's renders (art/mayor/renders/*.png) into the game's pictures (assets/mayor/*.webp).

Usage: python3 tools/mayor.py
Full figures (800x1000) are scaled to 560x700, heads (384x384) to 192x192: enough for the sizes the game shows them at
on a 2x screen. Needs Pillow and cwebp (brew install webp). Then npm run build.
"""
import os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(os.environ.get('MAYOR_SRC') or os.path.join(ROOT, 'art', 'mayor'), 'renders')
OUT = os.path.join(ROOT, 'assets', 'mayor')
POSES = ['wave', 'point', 'explain', 'think', 'cheer', 'ribbon', 'oops']
HEADS = ['smile', 'think', 'oops', 'cheer']
os.makedirs(OUT, exist_ok=True)
tmp, total, missing = tempfile.mkdtemp(), 0, []
for name, size in [(f'full-{p}', (560, 700)) for p in POSES] + [(f'head-{h}', (192, 192)) for h in HEADS]:
    src = os.path.join(SRC, name + '.png')
    if not os.path.exists(src):
        missing.append(name); continue
    im = Image.open(src).convert('RGBA')
    if im.size[0] * size[1] != im.size[1] * size[0]:
        sys.exit(f'{name}.png is {im.size}: expected the shape of {size}')
    im.resize(size, Image.LANCZOS).save(os.path.join(tmp, name + '.png'))
    dst = os.path.join(OUT, name + '.webp')
    subprocess.run(['cwebp', '-quiet', '-q', '86', '-alpha_q', '92', '-m', '6', os.path.join(tmp, name + '.png'), '-o', dst], check=True)
    total += os.path.getsize(dst)
print(f'{len(POSES) + len(HEADS) - len(missing)} pictures, {total // 1024} KB' + (f'; missing: {", ".join(missing)}' if missing else ''))
