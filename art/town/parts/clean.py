"""After the renders: take the denoiser's faint speckle out of every picture in renders/ (Pillow only).

A pixel whose alpha is 6 or less becomes fully transparent, and only what is connected to the picture's solid part
(its object, and the shadow that touches it) is kept, so tools/town.py cuts each sprite to a tight box.
Run: python3 parts/clean.py  (from art/town)
"""
import glob
import os
from PIL import Image, ImageChops, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLOOR, SOLID = 6, 200


def clean(path):
    im = Image.open(path).convert('RGBA')
    a = im.getchannel('A')
    keep = a.point(lambda v: 255 if v > FLOOR else 0)
    box = keep.getbbox()
    if not box:
        return path, None
    x0, y0, x1, y1 = box
    x0, y0, x1, y1 = max(0, x0 - 2), max(0, y0 - 2), min(im.width, x1 + 2), min(im.height, y1 + 2)
    k = keep.crop((x0, y0, x1, y1))
    grow = a.crop((x0, y0, x1, y1)).point(lambda v: 255 if v >= SOLID else 0)
    if grow.getbbox() is None:      # nothing solid (should not happen): keep what passes the floor
        grow = k
    for _ in range(4000):           # grow the solid part through the kept pixels until it stops changing
        nxt = ImageChops.multiply(grow.filter(ImageFilter.MaxFilter(3)), k)
        if ImageChops.difference(nxt, grow).getbbox() is None:
            break
        grow = nxt
    mask = Image.new('L', im.size, 0)
    mask.paste(grow, (x0, y0))
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    na = ImageChops.multiply(a, mask)
    out.putalpha(na)
    out.save(path, optimize=True)
    return path, na.getbbox()


if __name__ == '__main__':
    for f in sorted(glob.glob(os.path.join(HERE, 'renders', '*.png'))):
        p, bb = clean(f)
        print(os.path.basename(p), bb)
