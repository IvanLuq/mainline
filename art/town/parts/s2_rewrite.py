# Step 2, shapes: Rewriting history, the workshop quarter. Workshops and a print shop under purple roofs;
# the landmark is an hourglass monument at the west end of the purple line.


def b_amend(bm, w, d):               # R1 Fix the last stop: a small repair shop, two north lights, a chimney
    x, y = -0.015, 0.02
    b = body(bm, 0.18, 0.15, 0.08, x, y)
    sawtooth(bm, 0.18, 0.15, 0.04, 2, x, y, 0.08)
    win(bm, b, 'F', -0.03, 0, 0.056, 0.058, m=INK, fr=ACC)
    win(bm, b, 'F', 0.05, 0.022, 0.026, 0.028, fr=ACC)
    wins(bm, b, 'R', 3, 0.024, 0.02, 0.028, fr=ACC)
    tube(bm, 0.011, 0.16, x + 0.065, y + 0.05, 0.0, SID, seg=16)
    tube(bm, 0.0135, 0.01, x + 0.065, y + 0.05, 0.15, INK, seg=16)
    crate(bm, 0.105, -0.085, s=0.026, m=ACC)
    crate(bm, 0.105, -0.085, z=0.026, s=0.02, m=LGT)


def b_rebase(bm, w, d):              # R2 Re-route the line: a long workshop, three north lights
    x, y = -0.01, 0.025
    b = body(bm, 0.22, 0.17, 0.074, x, y)
    sawtooth(bm, 0.22, 0.17, 0.036, 3, x, y, 0.074)
    for c in (-0.055, 0.03):
        win(bm, b, 'F', c, 0, 0.05, 0.052, m=INK, fr=ACC)
    win(bm, b, 'F', 0.085, 0.022, 0.022, 0.026, fr=ACC)
    wins(bm, b, 'R', 3, 0.024, 0.022, 0.028, fr=ACC)
    lamp(bm, 0.115, -0.09)


def b_rebase_conflict(bm, w, d):     # R3 Re-route around a jam: a tall workshop with a hoist over its loading door
    x, y = -0.02, 0.02
    b = gabled(bm, 0.15, 0.17, 0.12, 0.06, x=x, y=y, axis='y')
    win(bm, b, 'F', -0.03, 0, 0.034, 0.05, m=INK, fr=ACC)
    win(bm, b, 'F', 0.0, 0.07, 0.034, 0.044, m=INK, fr=ACC)
    win(bm, b, 'F', 0.04, 0.016, 0.022, 0.03, fr=ACC)
    blk(bm, 0.01, 0.05, 0.01, x, y - 0.085 - 0.015, 0.152, ACC, bev=0.0015)
    blk(bm, 0.002, 0.002, 0.03, x, y - 0.12, 0.122, INK)
    blk(bm, 0.012, 0.008, 0.01, x, y - 0.12, 0.114, INK, bev=0.001)
    for z in (0.016, 0.07):
        wins(bm, b, 'R', 3, z, 0.02, 0.03, fr=ACC)
    crate(bm, 0.085, -0.075, s=0.03, m=LGT)
    crate(bm, 0.085, -0.075, z=0.03, s=0.024, m=ACC)
    crate(bm, 0.115, -0.04, s=0.024, m=LGT)


def b_squash(bm, w, d):              # R4 Tidy timetable: the print shop under a barrel roof, paper rolls by the door
    x, y = -0.015, 0.025
    b = body(bm, 0.2, 0.15, 0.086, x, y)
    band(bm, b, 0.082, 0.008, ACC)
    vault(bm, 0.2, 0.15, 0.046, x, y, 0.09, 'x', ACC, n=18, over=0.006)
    for c in (-0.07, -0.025, 0.065):
        win(bm, b, 'F', c, 0.012, 0.03, 0.05, fr=ACC)
    win(bm, b, 'F', 0.02, 0, 0.028, 0.054, m=INK, fr=ACC)
    wins(bm, b, 'R', 3, 0.02, 0.024, 0.04, fr=ACC)
    rot = Matrix.Rotation(R(90), 4, 'X')
    for i, (rx, rz) in enumerate(((0.078, 0.0135), (0.106, 0.0135), (0.092, 0.0385))):
        setmat(cyl(bm, 0.0135, 0.06, (rx, -0.085 + 0.03, rz), seg=20, rot=rot), WHT if i != 2 else LGT)


def b_drop(bm, w, d):                # R5 Skip a station: a tall narrow house with a stepped gable
    x, y = -0.02, 0.025
    b = body(bm, 0.15, 0.16, 0.13, x, y)
    roof(bm, 0.15, 0.16, 0.13, 0.055, x, y, 0.0, 'y', over=0.004, th=0.009)
    yf = y - 0.08 + 0.009
    for k, wd in enumerate((0.15, 0.106, 0.062, 0.03)):
        z = 0.13 + 0.022 * k
        blk(bm, wd, 0.018, 0.022, x, yf, z, TOP, bev=0.0015)
        blk(bm, wd + 0.008, 0.024, 0.005, x, yf, z + 0.022, ACC, bev=0.001)
    for z in (0.012, 0.058, 0.098):
        if z > 0.05:
            wins(bm, b, 'F', 2, z, 0.024, 0.03, span=0.08, fr=ACC)
        wins(bm, b, 'R', 3, z, 0.02, 0.028, fr=ACC)
    for c in (-0.048, 0.048):
        win(bm, b, 'F', c, 0.014, 0.022, 0.028, fr=ACC)
    win(bm, b, 'F', 0.0, 0.135, 0.018, 0.024, fr=ACC)
    win(bm, b, 'F', 0.0, 0, 0.026, 0.042, m=INK, fr=ACC)
    tree(bm, 0.095, -0.06, s=0.85, kind='tall')


def b_cherry_pick(bm, w, d):         # R6 Borrow one carriage: the carriage works, an old tram car out front
    x, y = -0.01, 0.045
    b = body(bm, 0.2, 0.13, 0.09, x, y)
    vault(bm, 0.2, 0.13, 0.04, x, y, 0.09, 'x', ACC, n=18, over=0.006)
    win(bm, b, 'F', -0.025, 0, 0.06, 0.05, m=INK, fr=ACC)
    disc(bm, 0.03 + 0.003, x - 0.025, y - 0.065 - 0.0005, 0.05, 'F', 0.004, ACC)
    disc(bm, 0.03, x - 0.025, y - 0.065 - 0.002, 0.05, 'F', 0.004, INK)
    wins(bm, b, 'F', 2, 0.03, 0.02, 0.03, span=0.05, fr=ACC)
    wins(bm, b, 'R', 2, 0.03, 0.02, 0.03, fr=ACC)
    for yy in (-0.083, -0.067):
        blk(bm, 0.2, 0.004, 0.004, 0.0, yy, 0.0, SID)
    cx, cy = 0.0, -0.075
    tb = body(bm, 0.11, 0.042, 0.04, cx, cy, 0.012, ACC, r=0.01, bev=0.002)
    band(bm, tb, 0.03, 0.012, WHT, out=0.0012, r=0.01)
    for i in range(5):
        blk(bm, 0.012, 0.004, 0.009, cx - 0.04 + 0.02 * i, cy - 0.022, 0.0315, INK)
    slabr(bm, 0.104, 0.036, 0.007, cx, cy, 0.052, TOP, r=0.008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            v = setmat(cyl(bm, 0.009, 0.006, (0, 0, 0), seg=16, rot=Matrix.Rotation(R(90), 4, 'X')), INK)
            mv(bm, v, cx + sx * 0.035, cy + (0.027 if sy > 0 else -0.021), 0.009)


def l_rewrite(bm, w, d):             # landmark: the hourglass monument
    frustum(bm, 0.26, 0.26, 0.22, 0.22, 0.022, 0, 0, 0, TOP)
    frustum(bm, 0.2, 0.2, 0.18, 0.18, 0.02, 0, 0, 0.022, LGT)
    z = 0.042
    tube(bm, 0.088, 0.02, 0, 0, z, ACC, seg=48, bev=0.003)
    z += 0.02
    H = 0.14
    tube(bm, 0.072, 0.012, 0, 0, z, GLS, seg=48)
    tube(bm, 0.072, H - 0.012, 0, 0, z + 0.012, GLS, seg=48, r2=0.011)
    tube(bm, 0.011, H - 0.012, 0, 0, z + H, GLS, seg=48, r2=0.072)
    tube(bm, 0.072, 0.012, 0, 0, z + 2 * H - 0.012, GLS, seg=48)
    cone(bm, 0.05, 0.03, 0, 0, z, LGT, seg=32)
    for i in range(3):
        a = R(90 + 120 * i)
        tube(bm, 0.0085, 2 * H, 0.08 * math.cos(a), 0.08 * math.sin(a), z, WHT, seg=12)
    tube(bm, 0.088, 0.02, 0, 0, z + 2 * H, ACC, seg=48, bev=0.003)
    tube(bm, 0.03, 0.014, 0, 0, z + 2 * H + 0.02, ACC, seg=24, bev=0.002)
    setmat(sphere(bm, 0.014, (0, 0, z + 2 * H + 0.048), seg=16), ACC)
    bench(bm, 0.11, -0.1)
    tree(bm, -0.11, 0.1, s=0.9)



def recipe(key, bm, w, d):
    if key == 'amend':
        b_amend(bm, w, d)
    elif key == 'rebase':
        b_rebase(bm, w, d)
    elif key == 'rebase-conflict':
        b_rebase_conflict(bm, w, d)
    elif key == 'squash':
        b_squash(bm, w, d)
    elif key == 'drop':
        b_drop(bm, w, d)
    elif key == 'cherry-pick':
        b_cherry_pick(bm, w, d)
    elif key == 'L rewrite':
        l_rewrite(bm, w, d)


B_REWRITE = ['amend', 'rebase', 'rebase-conflict', 'squash', 'drop', 'cherry-pick']
for lid in B_REWRITE:
    build_lot(lid)
build_mark('rewrite')
frame_on(['Town B ' + k for k in B_REWRITE] + ['Town L rewrite'])
print('Rewriting history built:', len(B_REWRITE), 'workshops and the hourglass')
