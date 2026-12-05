# Step 2, shapes: GitHub collaboration, downtown. Offices and towers with magenta crowns, rising towards the back
# right, where rush hour stands tallest in town; the landmark is a grand station hall on the back strip.


def b_issue(bm, w, d):               # G1 Report a problem: a small office with a canopy and a help kiosk
    x, y = -0.03, 0.03
    b = body(bm, 0.15, 0.13, 0.13, x, y)
    win(bm, b, 'F', -0.035, 0, 0.026, 0.044, m=INK, fr=ACC)
    win(bm, b, 'F', 0.03, 0.012, 0.05, 0.03, fr=ACC)
    for z in (0.06, 0.098):
        wins(bm, b, 'F', 3, z, 0.026, 0.024, fr=ACC)
        wins(bm, b, 'R', 2, z, 0.03, 0.024, fr=ACC)
    wins(bm, b, 'R', 2, 0.012, 0.03, 0.03, fr=ACC)
    awning(bm, b, -0.035, 0.052, 0.05, 0.022, 0.006)
    slabr(bm, 0.14, 0.12, 0.006, x, y, 0.13, SID, r=0.004)
    blk(bm, 0.04, 0.03, 0.022, x - 0.03, y + 0.02, 0.136, TOP, bev=0.0015)
    kx, ky = 0.085, -0.075
    tube(bm, 0.017, 0.05, kx, ky, 0, WHT, seg=24, bev=0.0015)
    tube(bm, 0.0175, 0.012, kx, ky, 0.028, ACC, seg=24)
    dome(bm, 0.019, kx, ky, 0.05, ACC, seg=24)
    tree(bm, 0.09, 0.08, s=0.9)


def b_pull_request(bm, w, d):        # G2 Ask to merge: a tower that steps back as it rises
    x, y = -0.01, 0.02
    tower(bm, 0.16, 0.15, 0.13, x, y, 0)
    tower(bm, 0.11, 0.11, 0.1, x - 0.015, y + 0.012, 0.138, lobby=False)
    blk(bm, 0.03, 0.03, 0.018, x - 0.03, y + 0.02, 0.246, SID, bev=0.0015)
    lamp(bm, 0.1, -0.1)
    bush(bm, -0.105, -0.1)


def b_review(bm, w, d):              # G3 Look before you merge: the meeting hall with a big round window
    x, y = -0.02, 0.035
    b = body(bm, 0.19, 0.13, 0.11, x, y)
    vault(bm, 0.19, 0.13, 0.05, x, y, 0.11, 'x', ACC, n=18, over=0.006)
    columns(bm, x - 0.075, x + 0.075, y - 0.08, 0.0, 0.06, 5, r=0.0065)
    slabr(bm, 0.19, 0.03, 0.008, x, y - 0.074, 0.06, ACC, r=0.004)
    roundwin(bm, 0.026, x, y - 0.065, 0.088, fr=ACC)
    win(bm, b, 'F', 0.0, 0, 0.028, 0.048, m=INK)
    for c in (-0.05, 0.05):
        win(bm, b, 'F', c, 0.012, 0.022, 0.034)
    wins(bm, b, 'R', 3, 0.02, 0.022, 0.05, fr=ACC)
    tree(bm, 0.1, -0.08, s=0.85, kind='tall')


def b_strategies(bm, w, d):          # G4 Three ways to merge: three slim towers on one podium
    x, y = -0.01, 0.03
    p = body(bm, 0.2, 0.15, 0.045, x, y)
    win(bm, p, 'F', 0.0, 0, 0.16, 0.03, m=INK, fr=ACC)
    band(bm, p, 0.04, 0.006, ACC)
    for dx, h in ((-0.062, 0.2), (0.0, 0.24), (0.062, 0.16)):
        tower(bm, 0.05, 0.06, h, x + dx, y + 0.01, 0.045, lobby=False)
    lamp(bm, 0.11, -0.1)


def b_ci_fail(bm, w, d):             # G5 When the checks fail: a tower with a mast and a column of status lamps
    x, y = -0.015, 0.025
    b = tower(bm, 0.13, 0.13, 0.25, x, y, 0)
    tube(bm, 0.003, 0.06, x + 0.03, y + 0.02, 0.258, INK, seg=8)
    setmat(sphere(bm, 0.008, (x + 0.03, y + 0.02, 0.322), seg=12), ACC)
    blk(bm, 0.03, 0.02, 0.018, x - 0.03, y, 0.258, SID, bev=0.0015)
    hx, hy = 0.1, -0.085
    blk(bm, 0.024, 0.02, 0.07, hx, hy, 0.0, INK, bev=0.002)
    for k, m in enumerate((ACC, WHT, LGT)):
        disc(bm, 0.0075, hx, hy - 0.011, 0.058 - 0.02 * k, 'F', 0.004, m)
    bush(bm, -0.11, -0.1)


def b_fork(bm, w, d):                # G6 Your own copy: one base that splits into two towers
    x, y = -0.01, 0.025
    b = body(bm, 0.2, 0.14, 0.07, x, y)
    win(bm, b, 'F', 0.0, 0, 0.17, 0.034, m=INK, fr=ACC)
    band(bm, b, 0.05, 0.016, INK, out=0.0016)
    band(bm, b, 0.064, 0.006, ACC)
    tower(bm, 0.08, 0.1, 0.22, x - 0.055, y + 0.01, 0.07, lobby=False)
    tower(bm, 0.07, 0.09, 0.17, x + 0.055, y + 0.01, 0.07, lobby=False)
    tree(bm, 0.105, -0.095, s=0.8)


def b_sync_fork(bm, w, d):           # G7 Catch up with the original: twin towers joined by sky bridges
    x, y = -0.01, 0.03
    for dx in (-0.052, 0.052):
        tower(bm, 0.075, 0.1, 0.42, x + dx, y, 0, lobby=False)
        win(bm, (x + dx, y, 0.075, 0.1), 'F', 0.0, 0, 0.034, 0.036, m=INK, fr=ACC)
    for z in (0.17, 0.3):
        blk(bm, 0.032, 0.05, 0.03, x, y, z, GLS, bev=0.0015)
        blk(bm, 0.032, 0.054, 0.005, x, y, z, ACC)
        blk(bm, 0.032, 0.054, 0.005, x, y, z + 0.028, ACC)
    lamp(bm, 0.1, -0.1)
    bench(bm, -0.09, -0.1)


def b_release(bm, w, d):             # G8 Ship a version: a pavilion with a dome and a slender spire
    x, y = -0.005, 0.025
    for s in (-1, 1):
        wb = body(bm, 0.07, 0.09, 0.05, x + s * 0.075, y + 0.01, 0, TOP)
        band(bm, wb, 0.044, 0.006, ACC)
        wins(bm, wb, 'F', 2, 0.012, 0.018, 0.026, fr=ACC)
    tube(bm, 0.066, 0.1, x, y, 0, TOP, seg=48, bev=0.002)
    tube(bm, 0.069, 0.01, x, y, 0.09, ACC, seg=48)
    for i in range(10):
        a = 2 * math.pi * (i + 0.5) / 10
        if math.sin(a) > 0.3:
            continue
        blk(bm, 0.012 * abs(math.cos(a)) + 0.004, 0.012 * abs(math.sin(a)) + 0.004, 0.05,
            x + 0.066 * math.cos(a), y + 0.066 * math.sin(a), 0.025, INK)
    dome(bm, 0.064, x, y, 0.1, ACC, seg=48)
    tube(bm, 0.006, 0.07, x, y, 0.16, WHT, seg=16, r2=0.0015)
    setmat(sphere(bm, 0.008, (x, y, 0.172), seg=12), WHT)
    steps(bm, 0.06, x, -0.1, 0, n=2, run=0.01, rise=0.005)
    win(bm, (x, y, 0.13, 0.132), 'F', 0.0, 0, 0.026, 0.042, m=INK, fr=ACC)


def b_rush_hour(bm, w, d):           # G9 Everything at once: the tallest building in town, stepping back to a spire
    x, y = 0.0, 0.02
    z = 0.0
    for k, (s, h) in enumerate(((0.22, 0.3), (0.17, 0.2), (0.125, 0.15), (0.075, 0.06))):
        tower(bm, s, s, h, x, y, z, lobby=(k == 0))
        z += h + 0.008
    tube(bm, 0.008, 0.03, x, y, z, SID, seg=12)
    tube(bm, 0.003, 0.07, x, y, z + 0.03, INK, seg=8)
    setmat(sphere(bm, 0.006, (x, y, z + 0.102), seg=10), ACC)
    for tx_, ty_ in ((-0.14, -0.13), (0.14, -0.13), (-0.14, 0.12)):
        tree(bm, tx_, ty_, s=0.9, kind='tall')
    for lx in (-0.06, 0.06):
        lamp(bm, lx, -0.15)


def l_github(bm, w, d):              # landmark: the grand station hall, a great arched window under a long roof
    x, y = 0.0, 0.03
    b = body(bm, 0.32, 0.17, 0.12, x, y)
    vault(bm, 0.3, 0.17, 0.07, x, y, 0.12, 'x', ACC, n=24, over=0.004)
    band(bm, b, 0.112, 0.01, ACC)
    # the great arch: a tall glazed window with a half-round top, ribbed
    win(bm, b, 'F', 0.0, 0.0, 0.1, 0.08, m=GLS, fr=ACC, fw=0.008)
    disc(bm, 0.054, x, y - 0.085 - 0.0005, 0.08, 'F', 0.004, ACC)
    disc(bm, 0.05, x, y - 0.085 - 0.002, 0.08, 'F', 0.004, GLS)
    for i in range(5):
        blk(bm, 0.004, 0.006, 0.08 + 0.05 * math.sqrt(max(0.0, 1 - ((i - 2) * 0.02 / 0.05) ** 2)),
            x - 0.04 + 0.02 * i, y - 0.087, 0.0, ACC)
    blk(bm, 0.104, 0.006, 0.004, x, y - 0.087, 0.05, ACC)
    for c in (-0.11, -0.075, 0.075, 0.11):
        win(bm, b, 'F', c, 0.012, 0.02, 0.05, fr=ACC)
    wins(bm, b, 'R', 3, 0.02, 0.026, 0.05, fr=ACC)
    for s in (-1, 1):   # corner towers with magenta caps
        tb = body(bm, 0.06, 0.06, 0.19, x + s * 0.18, y - 0.06, 0, TOP)
        band(bm, tb, 0.14, 0.008, ACC)
        for z in (0.06, 0.1, 0.152):
            win(bm, tb, 'F', 0.0, z, 0.016, 0.026, fr=ACC)
            win(bm, tb, 'R', 0.0, z, 0.016, 0.026, fr=ACC)
        hip(bm, 0.06, 0.06, 0.04, x + s * 0.18, y - 0.06, 0.19, over=0.006)
        setmat(sphere(bm, 0.006, (x + s * 0.18, y - 0.06, 0.244), seg=10), WHT)
    for lx in (-0.12, 0.12):
        lamp(bm, lx, -0.13)
    for tx_ in (-0.21, 0.21):
        tree(bm, tx_, -0.13, s=0.9)
    bench(bm, -0.06, -0.135)
    bench(bm, 0.06, -0.135)


def recipe(key, bm, w, d):
    if key == 'issue':
        b_issue(bm, w, d)
    elif key == 'pull-request':
        b_pull_request(bm, w, d)
    elif key == 'review':
        b_review(bm, w, d)
    elif key == 'strategies':
        b_strategies(bm, w, d)
    elif key == 'ci-fail':
        b_ci_fail(bm, w, d)
    elif key == 'fork':
        b_fork(bm, w, d)
    elif key == 'sync-fork':
        b_sync_fork(bm, w, d)
    elif key == 'release':
        b_release(bm, w, d)
    elif key == 'rush-hour':
        b_rush_hour(bm, w, d)
    elif key == 'L github':
        l_github(bm, w, d)


B_GITHUB = ['issue', 'pull-request', 'review', 'strategies', 'ci-fail', 'fork', 'sync-fork', 'release', 'rush-hour']
for lid in B_GITHUB:
    build_lot(lid)
build_mark('github')
frame_on(['Town B ' + k for k in B_GITHUB] + ['Town L github'])
print('GitHub collaboration built:', len(B_GITHUB), 'buildings and the grand station hall')
