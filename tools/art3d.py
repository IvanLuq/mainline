#!/usr/bin/env python3
"""Turns the 3D renders (art/3d/renders) into the game's pictures.

Usage: python3 tools/art3d.py [--all] [--loop-size 640] [--every 2] [--frames 96]
- Concept dioramas, art/3d/renders/NN-name.png (1600x1000) -> assets/3d/NN-name.webp at 1200x750. Only pictures that are
  not in assets/3d yet, unless --all (so a re-run doesn't rewrite the six first ones byte for byte).
- Their loops, art/3d/renders/anim/NN-name/0001.png … (24 fps, the first frame is the still) -> assets/3d/NN-name-loop.webp,
  --loop-size px wide, on twos by default (--every 2: 12 fps at half the weight).
- Badge medals, art/3d/renders/badges/<id>.png (512x512) -> assets/badges/<id>.webp at 144x144.
Needs Pillow and cwebp (brew install webp). Then npm run build.
"""
import glob, os, re, subprocess, sys, tempfile
from PIL import Image

arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
LOOP_W, EVERY, ALL, FRAMES = arg('--loop-size', 640), arg('--every', 2), '--all' in sys.argv, arg('--frames', 96)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'art', '3d', 'renders')
OUT3D, OUTB = os.path.join(ROOT, 'assets', '3d'), os.path.join(ROOT, 'assets', 'badges')
tmp = tempfile.mkdtemp()


def still(src, dst, size):
    im = Image.open(src).convert('RGBA')
    if im.size[0] * size[1] != im.size[1] * size[0]:
        sys.exit(f'{os.path.basename(src)} is {im.size}: expected the shape of {size}')
    png = os.path.join(tmp, os.path.basename(dst) + '.png')
    im.resize(size, Image.LANCZOS).save(png)
    subprocess.run(['cwebp', '-quiet', '-q', '86', '-alpha_q', '92', '-m', '6', png, '-o', dst], check=True)
    return os.path.getsize(dst)


os.makedirs(OUT3D, exist_ok=True)
done = []
for src in sorted(glob.glob(os.path.join(SRC, '*.png'))):
    name = os.path.splitext(os.path.basename(src))[0]
    if not re.match(r'^\d\d-[a-z0-9-]+$', name):
        continue
    dst = os.path.join(OUT3D, name + '.webp')
    if os.path.exists(dst) and not ALL:
        continue
    done.append(f'{name} {still(src, dst, (1200, 750)) // 1024} KB')
print(f'{len(done)} dioramas' + (': ' + ', '.join(done) if done else ' (none new)'))

loops = []
for d in sorted(glob.glob(os.path.join(SRC, 'anim', '*'))):
    name = os.path.basename(d)
    files = sorted(glob.glob(os.path.join(d, '*.png')))
    if len(files) < FRAMES:  # still rendering: never ship half a loop
        if files: print(f'  {name}: {len(files)} of {FRAMES} frames, skipped')
        continue
    frames = []
    for f in files[::EVERY]:
        im = Image.open(f).convert('RGBA')
        frames.append(im.resize((LOOP_W, round(LOOP_W * im.size[1] / im.size[0])), Image.LANCZOS))
    dst = os.path.join(OUT3D, name + '-loop.webp')
    frames[0].save(dst, 'WEBP', save_all=True, append_images=frames[1:], duration=round(1000 * EVERY / 24), loop=0,
                   quality=62, alpha_quality=60, method=6, minimize_size=True, allow_mixed=True)
    loops.append(f'{name} {len(frames)}f {os.path.getsize(dst) // 1024} KB')
print(f'{len(loops)} loops' + (': ' + ', '.join(loops) if loops else ''))

medals = []
for src in sorted(glob.glob(os.path.join(SRC, 'badges', '*.png'))):
    os.makedirs(OUTB, exist_ok=True)
    name = os.path.splitext(os.path.basename(src))[0]
    medals.append(f'{name} {still(src, os.path.join(OUTB, name + ".webp"), (144, 144)) // 1024} KB')
print(f'{len(medals)} medals' + (': ' + ', '.join(medals) if medals else ''))
