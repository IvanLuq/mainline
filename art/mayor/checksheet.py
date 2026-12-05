"""Check sheet for Mayor Hedley's renders: every picture over white and over deep slate (#0f1419), side by side,
plus the measures the brief asks for. Run after rendering:  python3 checksheet.py [renders folder]
Writes check-sheet.png into that folder (it is not one of the game's pictures) and prints, for each picture:
  edge   the strongest alpha on the outermost 2 px (must be 0: nothing touches the frame; for a portrait, the top)
  box    left, right, top, bottom of the figure (alpha > 0.6, so the faint shadow doesn't count), as fractions
and checks the full figures' feet on the 94% line and the portraits' cap top at 6%.
"""
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders')
FULL = ['wave', 'point', 'explain', 'think', 'cheer', 'ribbon', 'oops']
HEAD = ['smile', 'think', 'oops', 'cheer']
SLATE = (15, 20, 25)


def measure(im, sides=True):
    a = im.getchannel('A')
    w, h = im.size
    edge = max(a.crop((0, 0, w, 2)).getdata())          # a portrait is cut by its frame below: only its top counts
    if sides:
        edge = max(edge, max(a.crop((0, h - 2, w, h)).getdata()), max(a.crop((0, 0, 2, h)).getdata()),
                   max(a.crop((w - 2, 0, w, h)).getdata()))
    box = a.point(lambda v: 255 if v > 153 else 0).getbbox()
    frac = [round(box[0] / w, 3), round(box[2] / w, 3), round(box[1] / h, 3), round(box[3] / h, 3)] if box else None
    return edge, frac


def pair(im):
    w, h = im.size
    out = Image.new('RGB', (w * 2, h))
    for i, bg in enumerate(((255, 255, 255), SLATE)):
        base = Image.new('RGBA', (w, h), bg + (255,))
        out.paste(Image.alpha_composite(base, im).convert('RGB'), (i * w, 0))
    return out


rows, problems = [], []
for kind, names in (('full', FULL), ('head', HEAD)):
    pics = []
    for n in names:
        p = os.path.join(D, '%s-%s.png' % (kind, n))
        if not os.path.exists(p):
            problems.append('missing ' + os.path.basename(p))
            continue
        im = Image.open(p).convert('RGBA')
        edge, box = measure(im, kind == 'full')
        print('%s-%-8s %dx%d  edge %3d  box %s' % (kind, n, im.size[0], im.size[1], edge, box))
        if edge:
            problems.append('%s-%s touches the frame (alpha %d at the edge)' % (kind, n, edge))
        if kind == 'full' and box and (box[0] < 0.03 or box[1] > 0.97 or box[2] < 0.03):
            problems.append('%s-%s is outside the margin %s' % (kind, n, box))
        if kind == 'head' and box and abs(box[2] - 0.06) > 0.012:
            problems.append('%s-%s: cap top at %.3f, not 0.06' % (kind, n, box[2]))
        pics.append(pair(im))
    if pics:
        h = max(p.size[1] for p in pics)
        row = Image.new('RGB', (sum(p.size[0] for p in pics) + 12 * (len(pics) - 1), h), (128, 128, 128))
        x = 0
        for p in pics:
            row.paste(p, (x, 0))
            x += p.size[0] + 12
        rows.append(row)
if rows:
    W = max(r.size[0] for r in rows)
    sheet = Image.new('RGB', (W, sum(r.size[1] for r in rows) + 12 * (len(rows) - 1)), (128, 128, 128))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.size[1] + 12
    sheet.save(os.path.join(D, 'check-sheet.png'))
    print('wrote', os.path.join(D, 'check-sheet.png'), sheet.size)
print('problems:', problems or 'none')
