# Step 2, shapes: Snapshots, the old town. Small one- and two-floor houses and shops with blue gabled roofs,
# blue window frames; the landmark is a windmill on the front-left corner.


def b_init(bm, w, d):            # S1 Open the line: the little station house
    b = gabled(bm, 0.17, 0.13, 0.056, 0.046, x=-0.02, y=0.012)
    win(bm, b, 'F', 0.0, 0, 0.024, 0.038, fr=ACC)
    awning(bm, b, 0.0, 0.052, 0.044, 0.016, 0.008)
    for c in (-0.052, 0.052):
        win(bm, b, 'F', c, 0.02, 0.02, 0.022, fr=ACC)
    wins(bm, b, 'R', 2, 0.02, 0.018, 0.022, fr=ACC)
    chimney(bm, -0.065, 0.035, 0.07, h=0.055)
    tree(bm, 0.093, 0.055, s=0.95)
    lamp(bm, 0.09, -0.082)
    bush(bm, -0.095, -0.085)


def b_identity(bm, w, d):        # S2 Tell Git who you are: a narrow portrait house, its gable to the street
    b = gabled(bm, 0.12, 0.16, 0.094, 0.06, x=-0.035, y=0.0, axis='y')
    win(bm, b, 'F', -0.025, 0, 0.022, 0.036, fr=ACC)
    win(bm, b, 'F', 0.025, 0.012, 0.02, 0.024, fr=ACC)
    for c in (-0.025, 0.025):
        win(bm, b, 'F', c, 0.056, 0.02, 0.026, fr=ACC)
    roundwin(bm, 0.012, -0.035, -0.08, 0.118)
    for z in (0.014, 0.058):
        wins(bm, b, 'R', 3, z, 0.018, 0.024, fr=ACC)
    bench(bm, 0.075, -0.07, along='y')
    tree(bm, 0.075, 0.065, kind='tall')


def b_stage(bm, w, d):           # S3 Board the platform: a shop with a striped awning and a false front
    b = body(bm, 0.19, 0.14, 0.078, x=-0.01, y=0.02)
    band(bm, b, 0.072, 0.01, ACC)
    blk(bm, 0.19, 0.012, 0.022, -0.01, -0.044, 0.078, TOP, bev=0.002)
    win(bm, b, 'F', -0.025, 0.008, 0.1, 0.036, fr=ACC)
    win(bm, b, 'F', 0.058, 0, 0.026, 0.044, fr=ACC)
    awning(bm, b, -0.01, 0.062, 0.17, 0.03, 0.014, stripes=7)
    wins(bm, b, 'R', 2, 0.02, 0.02, 0.026, fr=ACC)
    lamp(bm, -0.1, -0.085)
    crate(bm, 0.088, -0.078, s=0.022, m=LGT)
    crate(bm, 0.088, -0.078, z=0.022, s=0.016, m=LGT)


def b_first_commit(bm, w, d):    # S4 First departure: the post office, a dormer and a blue post box
    b = gabled(bm, 0.2, 0.15, 0.074, 0.05, x=-0.005, y=0.015)
    house(bm, 0.044, 0.05, 0.03, 0.022, x=-0.005, y=-0.025, z=0.07, axis='y')
    roof(bm, 0.044, 0.05, 0.03, 0.022, x=-0.005, y=-0.025, z=0.07, axis='y', over=0.006, th=0.006)
    win(bm, (-0.005, -0.025, 0.044, 0.05), 'F', 0, 0.076, 0.018, 0.02, fr=ACC)
    win(bm, b, 'F', 0.0, 0, 0.028, 0.044, fr=ACC)
    awning(bm, b, 0.0, 0.056, 0.05, 0.016, 0.008)
    for c in (-0.06, 0.06):
        win(bm, b, 'F', c, 0.018, 0.024, 0.03, fr=ACC)
    wins(bm, b, 'R', 3, 0.018, 0.018, 0.03, fr=ACC)
    tube(bm, 0.0095, 0.03, 0.09, -0.088, 0, ACC, seg=20)
    dome(bm, 0.0095, 0.09, -0.088, 0.03, ACC, seg=20)
    tree(bm, -0.1, 0.085, s=0.8, kind='pine')


def b_diff(bm, w, d):            # S5 Spot the difference: twin houses, not quite the same
    a = gabled(bm, 0.095, 0.15, 0.076, 0.044, x=-0.05, y=0.01, axis='y')
    b = gabled(bm, 0.095, 0.15, 0.06, 0.05, x=0.05, y=0.01, axis='y')
    win(bm, a, 'F', -0.02, 0, 0.02, 0.036, fr=ACC)
    win(bm, a, 'F', 0.022, 0.014, 0.02, 0.022, fr=ACC)
    win(bm, a, 'F', 0.0, 0.05, 0.026, 0.02, fr=ACC)
    win(bm, b, 'F', 0.02, 0, 0.02, 0.036, fr=ACC)
    win(bm, b, 'F', -0.022, 0.014, 0.02, 0.022, fr=ACC)
    roundwin(bm, 0.01, 0.05, -0.065, 0.08)
    wins(bm, b, 'R', 3, 0.016, 0.018, 0.022, fr=ACC)
    bush(bm, -0.09, -0.09)
    bush(bm, 0.095, -0.09, s=0.9)


def b_restore(bm, w, d):         # S6 Wrong platform: the photo studio, a skylight and a big lens
    W_, D_, h0, h1, x, y = 0.18, 0.14, 0.068, 0.1, -0.01, 0.02
    b = shed(bm, W_, D_, h0, h1, x=x, y=y)
    k = (h1 - h0) / D_
    t = 0.009 * math.sqrt(1 + k * k)
    u0, u1 = -0.045, 0.05
    zt0, zt1 = h0 + k * (u0 + D_ / 2) + t, h0 + k * (u1 + D_ / 2) + t
    v = profile_prism(bm, [(u0, zt0 - 0.002), (u1, zt1 - 0.002), (u1, zt1 + 0.004), (u0, zt0 + 0.004)], 0.1, 'x')
    setmat(v, GLS)
    mv(bm, v, x - 0.02, y, 0)
    disc(bm, 0.03, x - 0.02, y - D_ / 2, 0.038, 'F', 0.008, ACC)
    disc(bm, 0.021, x - 0.02, y - D_ / 2 - 0.006, 0.038, 'F', 0.01, INK)
    disc(bm, 0.009, x - 0.02, y - D_ / 2 - 0.014, 0.044, 'F', 0.002, WHT)
    win(bm, b, 'F', 0.06, 0, 0.024, 0.042, fr=ACC)
    wins(bm, b, 'R', 2, 0.022, 0.022, 0.03, fr=ACC)
    lamp(bm, 0.098, -0.075)
    tree(bm, 0.095, 0.085, s=0.8)


def b_ignore(bm, w, d):          # S7 No ticket, no ride: a gatehouse behind a picket fence
    b = body(bm, 0.14, 0.12, 0.062, x=-0.02, y=0.03)
    hip(bm, 0.14, 0.12, 0.046, x=-0.02, y=0.03, z=0.062)
    win(bm, b, 'F', 0.0, 0, 0.024, 0.04, fr=ACC)
    for c in (-0.045, 0.045):
        win(bm, b, 'F', c, 0.02, 0.018, 0.022, fr=ACC)
    wins(bm, b, 'R', 2, 0.02, 0.018, 0.022, fr=ACC)
    for i in range(12):
        x = -0.115 + i * 0.021
        if abs(x + 0.02) < 0.022:
            continue
        blk(bm, 0.006, 0.006, 0.026, x, -0.098, 0, WHT, bev=0.0012)
    for x0, x1 in ((-0.118, -0.045), (0.005, 0.118)):
        blk(bm, x1 - x0, 0.004, 0.005, (x0 + x1) / 2, -0.098, 0.016, WHT)
    tree(bm, 0.088, 0.07, kind='pine')
    tree(bm, -0.105, 0.088, s=0.8, kind='pine')


def b_history(bm, w, d):         # S8 Read the timetable: the archive with a round turret
    b = gabled(bm, 0.16, 0.13, 0.072, 0.046, x=-0.03, y=0.02)
    tx, ty, tr = 0.066, -0.035, 0.033
    tube(bm, tr, 0.114, tx, ty, 0, TOP, seg=32, bev=0.002)
    tube(bm, tr + 0.004, 0.008, tx, ty, 0.106, ACC, seg=32)
    cone(bm, tr + 0.008, 0.06, tx, ty, 0.114, ACC, seg=32)
    for z in (0.02, 0.066):
        blk(bm, 0.014, 0.004, 0.024, tx, ty - tr + 0.001, z, INK)
        blk(bm, 0.004, 0.014, 0.024, tx + tr - 0.001, ty, z, INK)
    win(bm, b, 'F', -0.045, 0, 0.022, 0.038, fr=ACC)
    for c in (-0.005, 0.03):
        win(bm, b, 'F', c, 0.014, 0.016, 0.034, fr=ACC)
    wins(bm, b, 'R', 2, 0.016, 0.016, 0.034, fr=ACC)
    lamp(bm, -0.105, -0.085)


def b_mv_rm(bm, w, d):           # S9 Rename the stops: a corner shop under a mansard roof
    x, y = -0.01, 0.015
    b = body(bm, 0.18, 0.15, 0.094, x=x, y=y)
    band(bm, b, 0.088, 0.008, ACC)
    frustum(bm, 0.184, 0.154, 0.12, 0.09, 0.05, x, y, 0.096, ACC)
    blk(bm, 0.12, 0.09, 0.006, x, y, 0.146, SID)
    for c in (-0.035, 0.03):
        blk(bm, 0.03, 0.03, 0.032, x + c, -0.046, 0.098, TOP, bev=0.0015)
        blk(bm, 0.016, 0.004, 0.018, x + c, -0.062, 0.104, INK)
    chimney(bm, x - 0.05, y + 0.03, 0.12, h=0.05)
    chimney(bm, x + 0.05, y + 0.03, 0.12, h=0.04)
    win(bm, b, 'F', -0.03, 0.008, 0.08, 0.032, fr=ACC)
    win(bm, b, 'F', 0.055, 0, 0.024, 0.042, fr=ACC)
    awning(bm, b, -0.03, 0.048, 0.09, 0.02, 0.01)
    wins(bm, b, 'F', 3, 0.058, 0.02, 0.022, fr=ACC)
    wins(bm, b, 'R', 3, 0.012, 0.018, 0.026, fr=ACC)
    wins(bm, b, 'R', 3, 0.058, 0.018, 0.022, fr=ACC)
    bench(bm, 0.098, -0.09, along='y')


def l_basics(bm, w, d):          # landmark: the windmill
    tube(bm, 0.13, 0.012, 0, 0, 0, LGT, seg=48, bev=0.003)
    H, r0, r1, x, y = 0.24, 0.078, 0.052, 0.0, 0.015
    tube(bm, r0, H, x, y, 0.012, TOP, seg=40, r2=r1)
    tube(bm, r0 + 0.006, 0.01, x, y, 0.012, ACC, seg=40)
    zg = 0.012 + 0.11
    rg = r0 + (r1 - r0) * 0.11 / H
    tube(bm, rg + 0.016, 0.006, x, y, zg, WHT, seg=40)
    for i in range(16):
        a = 2 * math.pi * i / 16
        tube(bm, 0.0022, 0.022, x + (rg + 0.013) * math.cos(a), y + (rg + 0.013) * math.sin(a), zg + 0.006, WHT, seg=6)
    tube(bm, rg + 0.016, 0.003, x, y, zg + 0.026, WHT, seg=40)
    zc = 0.012 + H
    tube(bm, r1 + 0.006, 0.008, x, y, zc, ACC, seg=40)
    dome(bm, r1 + 0.004, x, y, zc + 0.006, ACC, sz=1.15, seg=32)
    for z in (0.05, 0.16):
        rz = r0 + (r1 - r0) * (z - 0.012) / H
        blk(bm, 0.018, 0.005, 0.026, x, y - rz + 0.0015, z, INK)
        blk(bm, 0.005, 0.018, 0.026, x + rz - 0.0015, y, z, INK)
    blk(bm, 0.03, 0.006, 0.05, x, y - r0 + 0.001, 0.012, INK)
    # the sails, facing the camera on the front of the cap
    hub = Vector((x, y - r1 - 0.018, zc + 0.012))
    disc(bm, 0.014, hub.x, hub.y + 0.024, hub.z, 'F', 0.032, WHT)
    for a in (R(30), R(120), R(210), R(300)):
        dvec = Vector((math.cos(a), 0, math.sin(a)))
        perp = Vector((math.sin(a), 0, -math.cos(a)))
        th = R(90) - a
        for c, size, m in ((hub + dvec * 0.095, (0.007, 0.007, 0.19), WHT),
                           (hub + dvec * 0.11 + perp * 0.02 + Vector((0, 0.004, 0)), (0.034, 0.004, 0.14), ACC)):
            res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(c) @ Matrix.Rotation(th, 4, 'Y')
                                        @ Matrix.Diagonal((*size, 1)))
            setmat(res['verts'], m)
    bench(bm, 0.1, -0.06, along='y')
    tree(bm, -0.1, 0.09, s=1.0)
    tree(bm, 0.1, 0.1, s=0.85, kind='pine')



def recipe(key, bm, w, d):
    if key == 'init':
        b_init(bm, w, d)
    elif key == 'identity':
        b_identity(bm, w, d)
    elif key == 'stage':
        b_stage(bm, w, d)
    elif key == 'first-commit':
        b_first_commit(bm, w, d)
    elif key == 'diff':
        b_diff(bm, w, d)
    elif key == 'restore':
        b_restore(bm, w, d)
    elif key == 'ignore':
        b_ignore(bm, w, d)
    elif key == 'history':
        b_history(bm, w, d)
    elif key == 'mv-rm':
        b_mv_rm(bm, w, d)
    elif key == 'L basics':
        l_basics(bm, w, d)


B_BASICS = ['init', 'identity', 'stage', 'first-commit', 'diff', 'restore', 'ignore', 'history', 'mv-rm']
for lid in B_BASICS:
    build_lot(lid)
build_mark('basics')
frame_on(['Town B ' + k for k in B_BASICS] + ['Town L basics'])
print('Snapshots built:', len(B_BASICS), 'houses and the windmill')
