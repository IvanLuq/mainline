# Step 2, shapes: Branches, the garden district. Greenhouses with green ribs, pavilions, trees all round;
# the landmark is a big palm house in front of the hall's square.


def glasshouse(bm, w, d, hw, hr, x=0.0, y=0.0, axis='x', ribs=4):
    """A low wall, glass walls and a glass gable roof, framed by green ribs."""
    body(bm, w, d, 0.018, x, y, 0, TOP, r=0.004, bev=0.0015)
    hw2 = hw - 0.018
    house(bm, w - 0.004, d - 0.004, hw2, hr, x, y, 0.018, axis, m=GLS, bev=0.0012)
    L = w if axis == 'x' else d
    for i in range(ribs + 1):
        t = -L / 2 + 0.003 + (L - 0.006) * i / ribs
        rx, ry = (x + t, y) if axis == 'x' else (x, y + t)
        roof(bm, 0.0045 if axis == 'x' else w - 0.004, d - 0.004 if axis == 'x' else 0.0045, hw2, hr, rx, ry, 0.018,
             axis, over=0.0025, th=0.0045, m=ACC, bev=0.0)
        for s in (-1, 1):
            px, py = (rx, y + s * (d / 2 - 0.001)) if axis == 'x' else (x + s * (w / 2 - 0.001), ry)
            blk(bm, 0.0045, 0.0045, hw2, px, py, 0.018, ACC)
    return (x, y, w, d)


def b_branch(bm, w, d):              # B1 A new line: a small glasshouse
    b = glasshouse(bm, 0.18, 0.13, 0.064, 0.046, x=-0.02, y=0.03, axis='x', ribs=5)
    win(bm, b, 'F', 0.0, 0, 0.026, 0.046, m=INK, fr=ACC)
    for x in (-0.09, -0.05, 0.05):
        bush(bm, x, -0.075, s=0.9)
    tree(bm, 0.105, 0.065, s=0.95)


def b_branch_commit(bm, w, d):       # B2 Two tracks: twin greenhouses side by side
    for x in (-0.052, 0.05):
        b = glasshouse(bm, 0.094, 0.17, 0.06, 0.042, x=x, y=0.02, axis='y', ribs=4)
        win(bm, b, 'F', 0.0, 0, 0.022, 0.042, m=INK, fr=ACC)
    blk(bm, 0.008, 0.17, 0.008, -0.001, 0.02, 0.058, ACC)
    tube(bm, 0.012, 0.03, 0.11, -0.075, 0, ACC, seg=20, bev=0.002)
    bush(bm, -0.1, -0.09)
    bush(bm, 0.0, -0.095, s=0.8)


def b_ff_merge(bm, w, d):            # B3 Straight through: a round garden pavilion
    x, y = -0.01, 0.01
    tube(bm, 0.09, 0.012, x, y, 0, LGT, seg=48, bev=0.003)
    n, rc, hc = 8, 0.072, 0.07
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        tube(bm, 0.006, hc, x + rc * math.cos(a), y + rc * math.sin(a), 0.012, WHT, seg=12)
    tube(bm, rc + 0.012, 0.012, x, y, 0.012 + hc, WHT, seg=48, bev=0.002)
    cone(bm, rc + 0.022, 0.06, x, y, 0.024 + hc, ACC, seg=48)
    setmat(sphere(bm, 0.008, (x, y, 0.024 + hc + 0.062), seg=12), WHT)
    bench(bm, x, y + 0.02, 0.012)
    bush(bm, 0.1, -0.09)
    tree(bm, 0.1, 0.08, s=0.9, kind='tall')


def b_three_way(bm, w, d):           # B4 The junction: an orangery with arched windows and a cupola
    x, y = -0.005, 0.03
    b = body(bm, 0.21, 0.12, 0.074, x=x, y=y)
    band(bm, b, 0.066, 0.008, ACC)
    slabr(bm, 0.2, 0.11, 0.008, x, y, 0.074, TOP, r=0.004)
    for c in (-0.075, -0.037, 0.037, 0.075):
        win(bm, b, 'F', c, 0.012, 0.024, 0.036, m=GLS, fr=ACC)
        disc(bm, 0.015, x + c, y - 0.06 - 0.0005, 0.048, 'F', 0.004, ACC)
        disc(bm, 0.012, x + c, y - 0.06 - 0.002, 0.048, 'F', 0.004, GLS)
    win(bm, b, 'F', 0.0, 0, 0.026, 0.046, m=INK, fr=ACC)
    tube(bm, 0.024, 0.026, x, y, 0.082, GLS, seg=24)
    dome(bm, 0.027, x, y, 0.108, ACC, seg=24)
    wins(bm, b, 'R', 2, 0.014, 0.022, 0.04, m=GLS, fr=ACC)
    for c in (-0.09, -0.055, 0.055, 0.09):
        blk(bm, 0.022, 0.016, 0.012, x + c, -0.075, 0, LGT, bev=0.0015)
        bush(bm, x + c, -0.075, 0.012, s=0.7)


def b_conflict(bm, w, d):            # B5 Signal failure: the garden water tower and a potting shed
    x, y = -0.055, 0.03
    for sx in (-1, 1):
        for sy in (-1, 1):
            blk(bm, 0.008, 0.008, 0.11, x + sx * 0.03, y + sy * 0.03, 0, SID)
    blk(bm, 0.07, 0.004, 0.005, x, y - 0.03, 0.05, SID)
    blk(bm, 0.004, 0.07, 0.005, x + 0.03, y, 0.05, SID)
    tube(bm, 0.046, 0.052, x, y, 0.11, WHT, seg=40, bev=0.002)
    for z in (0.118, 0.148):
        tube(bm, 0.0475, 0.006, x, y, z, ACC, seg=40)
    cone(bm, 0.05, 0.03, x, y, 0.162, ACC, seg=40)
    b = shed(bm, 0.1, 0.09, 0.05, 0.068, x=0.07, y=0.0)
    win(bm, b, 'F', -0.015, 0, 0.022, 0.038, fr=ACC)
    win(bm, b, 'F', 0.025, 0.018, 0.018, 0.02, fr=ACC)
    wins(bm, b, 'R', 2, 0.02, 0.016, 0.02, fr=ACC)
    tree(bm, 0.1, 0.09, s=0.8, kind='pine')
    bush(bm, -0.105, -0.09)


def b_branch_cleanup(bm, w, d):      # B6 Depot clean-up: the tool shed and its compost bins
    b = gabled(bm, 0.14, 0.11, 0.06, 0.036, x=-0.04, y=0.04)
    win(bm, b, 'F', -0.015, 0, 0.05, 0.046, m=INK, fr=ACC)
    win(bm, b, 'F', 0.045, 0.02, 0.018, 0.02, fr=ACC)
    wins(bm, b, 'R', 2, 0.02, 0.016, 0.02, fr=ACC)
    for i in range(3):
        xx, yy = 0.09, -0.07 + i * 0.045
        for m, sx, sy, sz, dz in ((LGT, 0.036, 0.036, 0.03, 0), (TRD, 0.028, 0.028, 0.006, 0.026)):
            blk(bm, sx, sy, sz, xx, yy, dz, m, bev=0.0015)
    crate(bm, -0.06, -0.08, s=0.024, m=ACC)
    tree(bm, -0.105, -0.065, s=0.75, kind='pine')


def b_detached(bm, w, d):            # B7 Off the map: a detached cottage on a mound, among trees
    dome(bm, 0.12, 0.0, 0.0, 0.0, TRE, sz=0.22, seg=32)
    b = gabled(bm, 0.09, 0.075, 0.045, 0.04, x=-0.01, y=0.0, z=0.022, over=0.008, th=0.008)
    win(bm, b, 'F', 0.0, 0.022, 0.018, 0.03, fr=ACC)
    win(bm, b, 'R', 0.0, 0.034, 0.014, 0.016, fr=ACC)
    chimney(bm, 0.015, 0.02, 0.07, w=0.012, h=0.04)
    tree(bm, 0.085, 0.06, s=1.0)
    tree(bm, -0.09, 0.07, s=1.05, kind='pine')
    tree(bm, 0.095, -0.075, s=0.75, kind='tall')
    tree(bm, -0.1, -0.08, s=0.7)


def b_relative(bm, w, d):            # B8 Counting stations: three greenhouses, one, two, three sizes
    x = -0.1
    for i, (wd, hw, hr) in enumerate(((0.085, 0.07, 0.05), (0.07, 0.056, 0.042), (0.056, 0.044, 0.034))):
        b = glasshouse(bm, wd, 0.15 - i * 0.02, hw, hr, x=x + wd / 2, y=0.02, axis='y', ribs=3)
        win(bm, b, 'F', 0.0, 0, 0.018, 0.034, m=INK, fr=ACC)
        x += wd + 0.008
    bush(bm, 0.1, -0.09, s=0.9)
    bush(bm, -0.09, -0.09, s=0.8)


def l_branches(bm, w, d):            # landmark: the palm house, a glass dome between two glass wings
    x, y = 0.0, 0.02
    body(bm, 0.31, 0.12, 0.016, x, y, 0, TOP, r=0.01, bev=0.002)
    for s in (-1, 1):   # the wings: glass walls under glass barrel roofs, green ribs
        wx = x + s * 0.1
        body(bm, 0.1, 0.1, 0.05, wx, y, 0.016, GLS, r=0.004, bev=0.0012)
        vault(bm, 0.1, 0.1, 0.04, wx, y, 0.066, 'x', GLS, n=16)
        for i in range(4):
            rx = wx - 0.048 + 0.096 * i / 3
            vault(bm, 0.005, 0.1, 0.0405, rx, y, 0.066, 'x', ACC, n=16, over=0.0015)
            blk(bm, 0.005, 0.005, 0.05, rx, y - 0.05, 0.016, ACC)
    tube(bm, 0.1, 0.014, x, y, 0.0, TOP, seg=64, bev=0.002)
    tube(bm, 0.088, 0.07, x, y, 0.014, GLS, seg=64)
    tube(bm, 0.092, 0.008, x, y, 0.084, ACC, seg=64)
    dome(bm, 0.09, x, y, 0.09, GLS, sz=1.0, seg=48)
    for i in range(12):   # dome ribs: vertical half rings, rotated about the centre
        a = math.pi * i / 12
        v = ring(bm, 0.089, 0.0935, 0.005, -0.0025, n=24, a0=0.0, a1=math.pi)
        bmesh.ops.rotate(bm, verts=v, cent=(0, 0, 0), matrix=Matrix.Rotation(R(90), 3, 'X'))
        bmesh.ops.rotate(bm, verts=v, cent=(0, 0, 0), matrix=Matrix.Rotation(a, 3, 'Z'))
        setmat(v, ACC)
        mv(bm, v, x, y, 0.09)
    for i in range(16):
        a = 2 * math.pi * i / 16
        blk(bm, 0.005, 0.005, 0.07, x + 0.089 * math.cos(a), y + 0.089 * math.sin(a), 0.014, ACC)
    tube(bm, 0.022, 0.026, x, y, 0.176, GLS, seg=24)
    dome(bm, 0.025, x, y, 0.202, ACC, seg=24)
    setmat(sphere(bm, 0.006, (x, y, 0.232), seg=10), WHT)
    win(bm, (x, y, 0.2, 0.176), 'F', 0.0, 0.014, 0.028, 0.048, m=INK, fr=ACC)
    for s in (-1, 1):
        tree(bm, x + s * 0.13, y - 0.1, s=0.9, kind='tall')
        bush(bm, x + s * 0.07, y - 0.115, s=0.9)
    tree(bm, x + 0.14, y + 0.09, s=1.0)



def recipe(key, bm, w, d):
    if key == 'branch':
        b_branch(bm, w, d)
    elif key == 'branch-commit':
        b_branch_commit(bm, w, d)
    elif key == 'ff-merge':
        b_ff_merge(bm, w, d)
    elif key == 'three-way':
        b_three_way(bm, w, d)
    elif key == 'conflict':
        b_conflict(bm, w, d)
    elif key == 'branch-cleanup':
        b_branch_cleanup(bm, w, d)
    elif key == 'detached':
        b_detached(bm, w, d)
    elif key == 'relative':
        b_relative(bm, w, d)
    elif key == 'L branches':
        l_branches(bm, w, d)


B_BRANCHES = ['branch', 'branch-commit', 'ff-merge', 'three-way', 'conflict', 'branch-cleanup', 'detached', 'relative']
for lid in B_BRANCHES:
    build_lot(lid)
build_mark('branches')
frame_on(['Town B ' + k for k in B_BRANCHES] + ['Town L branches'])
print('Branches built:', len(B_BRANCHES), 'gardens and the palm house')
