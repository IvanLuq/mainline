"""Checks Mayor Hedley's loops (renders/anim/<tag>/0001.png ...): python3 animcheck.py [tag ...]

Differences are taken on premultiplied colour (what shows over any background), so the hidden colour of transparent
pixels does not count.

For each loop it prints:
  frames   how many, their size and mode (RGBA, the size of the still)
  seam     how far the last frame is from the first, against the median step between frames: about 1 means the
           loop wraps as smoothly as it runs (the frame after the last is the first again, never rendered twice)
  still    the largest difference between frame 0001 and the still renders/<tag>.png (0 or 1: the same picture, up to the GPU's
           rounding between two renders)
  shimmer  full figures: the largest step over the loop in a band across the shoes and the ground, from 3% above the
           94% line (below the explain map at its lowest) to 1% below it, where nothing moves (cheer: only the
           frames on the ground); portraits: the mean of |2 b - a - c| over three frames in a row, which smooth
           motion keeps small and noise does not
  edges    the most opaque pixel on the picture's outer edge over all frames (0: nothing touches the frame); the
           portraits' bottom edge is left out, as the frame cuts their shoulders there
  box      over all frames, where the figure reaches (alpha 128 and up): left, top, right as fractions of the frame,
           and the feet's lowest and highest bottom (the 94% line; a hop lifts the highest)
  change   blink loops only (12 frames or fewer: s9_anim.py with MOVES = False, he only blinks): the box, in pixels and
           as fractions of the frame, of what changes in frames 0002 ... against 0001 (more than NOISE in any band,
           premultiplied; patches at least 3 px across, so lone pixels don't stretch it), each frame's own box, and
           outside the box how many pixels still change by more than NOISE and the largest difference there (lone
           pixels on the brass, which reflects the face, change by a few 255ths while the eyes are shut)
and writes renders/anim-check/<tag>.png: frames 1, 7, 13 ... 43, 48 and 1 again (the seam is the last pair), 260 px
wide (portraits 192), over white and over #0f1419. A blink loop's strip has every frame and 1 again, and
renders/anim-check/<tag>-eyes.png shows the change box (with a margin) of every frame and 1 again, 320 px wide.
"""
import glob, os, sys
from PIL import Image, ImageChops, ImageFilter, ImageMath, ImageStat

HERE = os.path.dirname(os.path.abspath(__file__))
ANIM = os.path.join(HERE, 'renders', 'anim')
SHEETS = os.path.join(HERE, 'renders', 'anim-check')
FEET = 0.94
NOISE = 3                     # a change above this many 255ths counts (two renders of one frame differ by 1 at most)
HOPS = {'full-cheer': [n for n in range(48) if ((2 * n / 48) % 1.0) <= 0.42]}   # cheer's frames on the ground


def mean(d):
    return sum(ImageStat.Stat(d).mean) / len(d.getbands())


def biggest(d):
    return max(hi for lo, hi in d.getextrema())


def most(d):
    """The largest of a difference's bands, per pixel."""
    b = d.split()
    out = b[0]
    for x in b[1:]:
        out = ImageChops.lighter(out, x)
    return out


def over(v):
    return 255 if v > NOISE else 0


def flat(im, bg):
    base = Image.new('RGBA', im.size, bg)
    base.alpha_composite(im)
    return base.convert('RGB')


def second(a, b, c):
    """The mean of |2 b - a - c| over the colour bands."""
    out = []
    for x, y, z in list(zip(a.split(), b.split(), c.split()))[:3]:
        e = ImageMath.lambda_eval(lambda q: abs(q['y'] * 2 - q['x'] - q['z']), x=x, y=y, z=z) \
            if hasattr(ImageMath, 'lambda_eval') else ImageMath.eval('abs(y * 2 - x - z)', x=x, y=y, z=z)
        out.append(ImageStat.Stat(e).mean[0])
    return sum(out) / len(out)


def check(tag):
    files = sorted(glob.glob(os.path.join(ANIM, tag, '*.png')))
    if not files:
        print(tag, 'no frames')
        return
    rgba = [Image.open(f).convert('RGBA') for f in files]
    ims = [im.convert('RGBa') for im in rgba]          # premultiplied: what shows over any background
    W, H = ims[0].size
    still = os.path.join(HERE, 'renders', tag + '.png')
    sizes = {im.size for im in ims}
    head = tag.startswith('head-')
    steps = [mean(ImageChops.difference(ims[i], ims[i + 1])) for i in range(len(ims) - 1)]
    med = sorted(steps)[len(steps) // 2]
    seam = mean(ImageChops.difference(ims[-1], ims[0]))
    sd = biggest(ImageChops.difference(ims[0], Image.open(still).convert('RGBA').convert('RGBa'))) if os.path.exists(still) else None
    if head:
        sh = max(second(ims[i - 1], ims[i], ims[(i + 1) % len(ims)]) for i in range(len(ims)))
        shim = 'second-difference max %.3f' % sh
    else:
        band = (0, int(H * (FEET - 0.03)), W, int(H * (FEET + 0.01)))   # below the explain map's lowest sway
        keep = [i for i in HOPS.get(tag, range(len(ims))) if i < len(ims)] if len(ims) == 48 else list(range(len(ims)))
        pairs = [(i, (i + 1) % len(ims)) for i in keep if (i + 1) % len(ims) in keep]
        bd = [biggest(ImageChops.difference(ims[i].crop(band), ims[j].crop(band))) for i, j in pairs]
        bm = [mean(ImageChops.difference(ims[i].crop(band), ims[j].crop(band))) for i, j in pairs]
        shim = 'feet band: max step %d, mean %.4f' % (max(bd), max(bm))
    edge = 0
    boxes = []
    sides = ((0, 0, W, 1), (0, 0, 1, H), (W - 1, 0, W, H)) + (() if head else ((0, H - 1, W, H),))
    for im in rgba:
        a = im.getchannel('A')
        for box in sides:
            edge = max(edge, a.crop(box).getextrema()[1])
        boxes.append(a.point(lambda v: 255 if v >= 128 else 0).getbbox())
    l = min(b[0] for b in boxes) / W
    t = min(b[1] for b in boxes) / H
    r = max(b[2] for b in boxes) / W
    lo, hi = max(b[3] for b in boxes) / H, min(b[3] for b in boxes) / H
    print('%-13s %2d frames %s %s | seam %.2f x the median step (%.3f / %.3f) | still %s | %s | edges %d | box '
          'left %.3f top %.3f right %.3f, feet %.3f-%.3f' % (tag, len(ims), 'x'.join(map(str, ims[0].size)),
          'one size' if len(sizes) == 1 else 'SIZES DIFFER', seam / med if med else 0.0, seam, med,
          sd if sd is not None else '-', shim, edge, l, t, r, hi, lo))
    os.makedirs(SHEETS, exist_ok=True)
    blink = len(ims) <= 12
    if blink:
        diffs = [most(ImageChops.difference(ims[i], ims[0])) for i in range(1, len(ims))]
        own = [d.point(over).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3)).getbbox() for d in diffs]
        got = [b for b in own if b]
        if got:
            ch = (min(b[0] for b in got), min(b[1] for b in got), max(b[2] for b in got), max(b[3] for b in got))
            out, lone = 0, 0
            for d in diffs:
                d = d.copy()
                d.paste(0, ch)
                out = max(out, d.getextrema()[1])
                lone = max(lone, d.point(over).histogram()[255])
            print('%13s change box x %d-%d, y %d-%d of %dx%d (x %.3f-%.3f, y %.3f-%.3f) | outside it: %d px over %d, '
                  'max %d | per frame %s' % ('', ch[0], ch[2], ch[1], ch[3], W, H, ch[0] / W, ch[2] / W, ch[1] / H,
                                             ch[3] / H, lone, NOISE, out,
                                             ' '.join('%04d:%s' % (i + 2, '-'.join(map(str, b)) if b else 'none')
                                                      for i, b in enumerate(own))))
            pad = max(ch[2] - ch[0], ch[3] - ch[1]) // 2
            box = (max(ch[0] - pad, 0), max(ch[1] - pad, 0), min(ch[2] + pad, W), min(ch[3] + pad, H))
            bw = 320
            bh = round(bw * (box[3] - box[1]) / (box[2] - box[0]))
            order = list(range(len(ims))) + [0]
            eyes = Image.new('RGB', (bw * len(order), bh * 2), (128, 128, 128))
            for row, bg in enumerate(((255, 255, 255, 255), (15, 20, 25, 255))):
                for k, i in enumerate(order):
                    eyes.paste(flat(rgba[i], bg).crop(box).resize((bw, bh), Image.LANCZOS), (k * bw, row * bh))
            eyes.save(os.path.join(SHEETS, tag + '-eyes.png'))
        else:
            print('%13s change box: none (nothing differs from 0001 by more than %d)' % ('', NOISE))
    tw = 192 if head else 260
    th = round(tw * H / W)
    pick = list(range(len(ims))) + [0] if blink else [0, 6, 12, 18, 24, 30, 36, 42, len(ims) - 1, 0]
    sheet = Image.new('RGB', (tw * len(pick), th * 2), (128, 128, 128))
    for row, bg in enumerate(((255, 255, 255, 255), (15, 20, 25, 255))):
        for k, i in enumerate(pick):
            sheet.paste(flat(rgba[min(i, len(ims) - 1)], bg).resize((tw, th), Image.LANCZOS), (k * tw, row * th))
    sheet.save(os.path.join(SHEETS, tag + '.png'))


tags = sys.argv[1:] or sorted(os.path.basename(d) for d in glob.glob(os.path.join(ANIM, '*')) if os.path.isdir(d))
for tag in tags:
    check(tag)
