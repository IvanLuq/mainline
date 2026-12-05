# Step 2, shapes: Undo & rescue. A fire station, a rescue tower, a lost-and-found depot, orange accents;
# the landmark is a striped lighthouse at the east end of the orange line.


def b_reset_soft(bm, w, d):          # U1 Back up, keep the cargo: the fire station and its hose tower
    x, y = -0.04, 0.02
    tx, ty = 0.08, -0.03
    t = body(bm, 0.05, 0.05, 0.16, tx, ty, 0, TOP)
    band(bm, t, 0.1, 0.008, ACC)
    hip(bm, 0.05, 0.05, 0.026, tx, ty, 0.16, over=0.006)
    win(bm, t, 'F', 0.0, 0, 0.022, 0.04, m=INK, fr=ACC)
    for z in (0.072, 0.122):
        win(bm, t, 'F', 0.0, z, 0.014, 0.022, fr=ACC)
        win(bm, t, 'R', 0.0, z, 0.014, 0.022, fr=ACC)
    b = body(bm, 0.17, 0.15, 0.1, x, y)
    band(bm, b, 0.092, 0.012, ACC)
    slabr(bm, 0.16, 0.14, 0.006, x, y, 0.1, SID, r=0.004)
    for c in (-0.04, 0.032):
        slatdoor(bm, b, c, 0.054, 0.052)
    wins(bm, b, 'F', 3, 0.064, 0.022, 0.02, fr=ACC)
    wins(bm, b, 'R', 3, 0.018, 0.02, 0.026, fr=ACC)
    wins(bm, b, 'R', 3, 0.062, 0.02, 0.022, fr=ACC)
    lamp(bm, -0.13, -0.1)


def b_reset_hard(bm, w, d):          # U2 Scrap the experiment: the recycling depot, two skips full of scrap
    b = shed(bm, 0.16, 0.13, 0.064, 0.088, x=-0.055, y=0.045)
    win(bm, b, 'F', -0.02, 0, 0.06, 0.05, m=INK, fr=ACC)
    win(bm, b, 'F', 0.05, 0.024, 0.02, 0.022, fr=ACC)
    wins(bm, b, 'R', 2, 0.024, 0.02, 0.024, fr=ACC)
    for sx, sy in ((0.085, -0.075), (0.09, 0.03)):
        frustum(bm, 0.052, 0.036, 0.07, 0.044, 0.034, sx, sy, 0, ACC)
        for i, (dx, dy, r) in enumerate(((-0.014, 0.0, 0.012), (0.01, 0.004, 0.011), (0.0, -0.006, 0.009))):
            setmat(sphere(bm, r, (sx + dx, sy + dy, 0.032), sz=0.7, seg=10), SID if i != 1 else LGT)
    crate(bm, -0.11, -0.095, s=0.022, m=LGT)


def b_revert(bm, w, d):              # U3 Undo in public: the rescue lookout tower
    x, y = 0.01, 0.025
    hb = body(bm, 0.12, 0.08, 0.05, x - 0.055, y + 0.04, 0, TOP)
    roof(bm, 0.12, 0.08, 0.05, 0.0001, x - 0.055, y + 0.04, 0, 'x', over=0.006, th=0.008)
    win(bm, hb, 'F', -0.02, 0, 0.022, 0.036, m=INK, fr=ACC)
    win(bm, hb, 'F', 0.025, 0.016, 0.02, 0.02, fr=ACC)
    L, H = 0.036, 0.2
    for sx in (-1, 1):
        for sy in (-1, 1):
            blk(bm, 0.011, 0.011, H, x + sx * L, y + sy * L, 0, SID)
    for z in (0.06, 0.13):
        for sy in (-1, 1):
            blk(bm, 2 * L, 0.006, 0.007, x, y + sy * L, z, SID)
            blk(bm, 0.006, 2 * L, 0.007, x + sy * L, y, z, SID)
    for z0, z1 in ((0.0, 0.06), (0.06, 0.13), (0.13, H)):
        strut(bm, (x - L, y - L, z0), (x + L, y - L, z1), 0.005, SID)
        strut(bm, (x + L, y - L, z0), (x + L, y + L, z1), 0.005, SID)
    blk(bm, 0.02, 0.004, H, x, y - L - 0.004, 0, INK)
    c = body(bm, 0.09, 0.09, 0.05, x, y, H, WHT, r=0.006)
    band(bm, c, H + 0.016, 0.02, INK, out=0.0016)
    slabr(bm, 0.1, 0.1, 0.006, x, y, H, ACC, r=0.006)
    hip(bm, 0.09, 0.09, 0.035, x, y, H + 0.05, over=0.01)
    setmat(sphere(bm, 0.011, (x, y, H + 0.05 + 0.043 + 0.008), seg=14), ACC)
    cone(bm, 0.01, 0.022, x + 0.045, y - 0.03, H + 0.05, ACC, seg=14)
    bush(bm, 0.11, -0.1)


def b_stash(bm, w, d):               # U4 Park it on a siding: the storage warehouse, three roll-up doors, stacked crates
    x, y = -0.03, 0.03
    b = gabled(bm, 0.21, 0.16, 0.092, 0.03, x=x, y=y)
    for c in (-0.065, 0.0, 0.065):
        slatdoor(bm, b, c, 0.046, 0.054)
    wins(bm, b, 'F', 3, 0.068, 0.026, 0.012, fr=ACC)
    wins(bm, b, 'R', 3, 0.05, 0.022, 0.016, fr=ACC)
    for i, (cx, cy, cz, m) in enumerate(((0.105, -0.07, 0, ACC), (0.105, -0.035, 0, WHT), (0.105, -0.0525, 0.028, LGT),
                                         (0.105, 0.0, 0, ACC))):
        crate(bm, cx, cy, cz, s=0.028, m=m)


def b_reflog(bm, w, d):              # U5 Lost and found: a barn-shaped depot with a big round window
    x, y = -0.02, 0.025
    hw, hr, a, o = 0.07, 0.07, 0.09, 0.01
    b = body(bm, 0.18, 0.17, hw, x, y)
    prof = [(-a - o, hw - 0.006), (a + o, hw - 0.006), (0.6 * a, hw + 0.62 * hr), (0.0, hw + hr), (-0.6 * a, hw + 0.62 * hr)]
    v = profile_prism(bm, prof, 0.17 + 2 * o, 'y')
    setmat(v, ACC)
    mv(bm, v, x, y, 0)
    bevel(bm, 0.002, 2, verts=v, ang=30)
    roundwin(bm, 0.02, x, y - 0.085 - o, hw + 0.03, fr=WHT)
    win(bm, b, 'F', 0.0, 0, 0.05, 0.05, m=INK, fr=WHT)
    wins(bm, b, 'R', 3, 0.02, 0.02, 0.026, fr=ACC)
    lamp(bm, 0.105, -0.095)
    for i, (cx, cy, s) in enumerate(((0.11, -0.03, 0.026), (0.11, 0.005, 0.022), (0.105, 0.04, 0.02))):
        crate(bm, cx, cy, 0, s=s, m=LGT if i % 2 == 0 else WHT)


def l_undo(bm, w, d):                # landmark: the lighthouse on its rocks, the keeper's house beside it
    for (rx, ry, r, sz, m) in ((0.065, -0.045, 0.085, 0.38, SID), (0.1, 0.05, 0.06, 0.45, LGT), (0.0, 0.06, 0.055, 0.4, LGT),
                               (0.11, -0.11, 0.04, 0.4, LGT)):
        setmat(sphere(bm, r, (rx, ry, 0.0), sz=sz, seg=20), m)
    kb = gabled(bm, 0.09, 0.07, 0.045, 0.032, x=-0.075, y=-0.06, z=0.0, over=0.008, th=0.008)
    win(bm, kb, 'F', 0.0, 0, 0.02, 0.034, m=INK, fr=ACC)
    win(bm, kb, 'R', 0.0, 0.016, 0.016, 0.018, fr=ACC)
    chimney(bm, -0.095, -0.055, 0.06, w=0.012, h=0.035)
    tree(bm, -0.09, 0.08, s=0.9, kind='pine')
    x, y, z0, H, r0, r1 = 0.065, -0.045, 0.026, 0.22, 0.05, 0.038
    for i in range(6):
        za, zb = z0 + H * i / 6, z0 + H * (i + 1) / 6
        ra, rb = r0 + (r1 - r0) * i / 6, r0 + (r1 - r0) * (i + 1) / 6
        tube(bm, ra, zb - za, x, y, za, WHT if i % 2 == 0 else ACC, seg=40, r2=rb)
    zt = z0 + H
    tube(bm, r1 + 0.018, 0.009, x, y, zt, INK, seg=40, bev=0.002)
    for i in range(14):
        a = 2 * math.pi * i / 14
        tube(bm, 0.002, 0.022, x + (r1 + 0.014) * math.cos(a), y + (r1 + 0.014) * math.sin(a), zt + 0.009, INK, seg=6)
    mv(bm, setmat(ring(bm, r1 + 0.012, r1 + 0.016, 0.003, zt + 0.029, n=40), INK), x, y, 0)
    rr = r1 - 0.008
    tube(bm, rr, 0.046, x, y, zt + 0.009, GLS, seg=32)
    tube(bm, rr * 0.55, 0.026, x, y, zt + 0.018, WHT, seg=20)
    for i in range(6):
        a = 2 * math.pi * i / 6 + 0.3
        blk(bm, 0.004, 0.004, 0.046, x + rr * math.cos(a), y + rr * math.sin(a), zt + 0.009, INK)
    tube(bm, r1 - 0.002, 0.007, x, y, zt + 0.055, ACC, seg=32)
    dome(bm, r1 - 0.006, x, y, zt + 0.062, ACC, sz=0.85, seg=32)
    tube(bm, 0.003, 0.03, x, y, zt + 0.09, INK, seg=8)
    setmat(sphere(bm, 0.007, (x, y, zt + 0.123), seg=10), ACC)
    blk(bm, 0.022, 0.006, 0.04, x, y - r0 + 0.002, z0, INK)
    for z in (0.1, 0.17):
        rz = r0 + (r1 - r0) * (z - z0) / H
        blk(bm, 0.012, 0.006, 0.02, x, y - rz + 0.002, z, INK)
        blk(bm, 0.006, 0.012, 0.02, x + rz - 0.002, y, z, INK)



def recipe(key, bm, w, d):
    if key == 'reset-soft':
        b_reset_soft(bm, w, d)
    elif key == 'reset-hard':
        b_reset_hard(bm, w, d)
    elif key == 'revert':
        b_revert(bm, w, d)
    elif key == 'stash':
        b_stash(bm, w, d)
    elif key == 'reflog':
        b_reflog(bm, w, d)
    elif key == 'L undo':
        l_undo(bm, w, d)


B_UNDO = ['reset-soft', 'reset-hard', 'revert', 'stash', 'reflog']
for lid in B_UNDO:
    build_lot(lid)
build_mark('undo')
frame_on(['Town B ' + k for k in B_UNDO] + ['Town L undo'])
print('Undo & rescue built:', len(B_UNDO), 'buildings and the lighthouse')
