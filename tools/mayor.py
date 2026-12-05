#!/usr/bin/env python3
"""Turns Mayor Hedley's renders (art/mayor/renders/*.png) into the game's pictures (assets/mayor/*.webp).

Usage: python3 tools/mayor.py [--loop-size 400] [--every 2]
Full figures (800x1000) are scaled to 560x700, heads (384x384) to 192x192: enough for the sizes the game shows them at
on a 2x screen. Each pose's loop (art/mayor/renders/anim/<name>/0001.png …, 24 fps) becomes an animated WebP,
assets/mayor/<name>-loop.webp: full figures at --loop-size px wide, heads at 128, on twos by default (--every 2 keeps every
other frame: 12 fps, the classic cartoon cadence, at half the weight; the whole figure breathes, so every frame changes). Needs Pillow and cwebp (brew install webp). Then npm run build.
"""
import glob, os, subprocess, sys, tempfile
from PIL import Image

arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
LOOP_W, EVERY = arg('--loop-size', 400), arg('--every', 2)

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

loops, ltotal = [], 0
for name, w in [(f'full-{p}', LOOP_W) for p in POSES] + [(f'head-{h}', 128) for h in HEADS]:
    files = sorted(glob.glob(os.path.join(SRC, 'anim', name, '*.png')))[::EVERY]
    if not files:
        continue
    frames = []
    for f in files:
        im = Image.open(f).convert('RGBA')
        frames.append(im.resize((w, round(w * im.size[1] / im.size[0])), Image.LANCZOS))
    dst = os.path.join(OUT, name + '-loop.webp')
    frames[0].save(dst, 'WEBP', save_all=True, append_images=frames[1:], duration=round(1000 * EVERY / 24), loop=0,
                   quality=65, alpha_quality=60, method=6, minimize_size=True, allow_mixed=True)
    loops.append(f'{name} {len(frames)}f {os.path.getsize(dst) // 1024} KB'); ltotal += os.path.getsize(dst)
if loops:
    print(f'{len(loops)} loops, {ltotal // 1024} KB: ' + ', '.join(loops))
