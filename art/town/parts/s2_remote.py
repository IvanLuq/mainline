# Step 2, shapes: Remotes, the harbour along the water at the back. Warehouses, a container yard, a ferry terminal,
# a dock crane, teal accents; the landmark is a cargo ship at its berth.
WZ = PT - 0.009          # the water's surface


def tilted(bm, c, size, ang, m, axis='Y'):
    """A box of size (x, y, z) centred at c, turned by ang about axis."""
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(c) @ Matrix.Rotation(ang, 4, axis)
                                @ Matrix.Diagonal((*size, 1)))
    return setmat(res['verts'], m)


def b_clone(bm, w, d):               # O1 Copy the whole line: two identical warehouses side by side
    for x in (-0.058, 0.058):
        b = gabled(bm, 0.112, 0.17, 0.084, 0.034, x=x, y=0.02, axis='y', over=0.008)
        slatdoor(bm, b, 0.0, 0.05, 0.058)
        roundwin(bm, 0.009, x, 0.02 - 0.085, 0.1)
        wins(bm, b, 'R', 3, 0.05, 0.02, 0.016, fr=ACC)
    for i, cx in enumerate((-0.105, -0.075)):
        crate(bm, cx, -0.095, 0, s=0.024, m=LGT if i else ACC)
    crate(bm, -0.09, -0.095, 0.024, s=0.02, m=WHT)
    for bx in (0.04, 0.115):
        tube(bm, 0.006, 0.016, bx, -0.1, 0, INK, seg=12)
        setmat(sphere(bm, 0.0068, (bx, -0.1, 0.016), seg=12), INK)


def b_push(bm, w, d):                # O2 Send it up the line: the dispatch office and its conveyor
    x, y = -0.035, 0.03
    b = body(bm, 0.15, 0.13, 0.1, x, y)
    band(bm, b, 0.094, 0.008, ACC)
    slabr(bm, 0.14, 0.12, 0.006, x, y, 0.1, SID, r=0.004)
    blk(bm, 0.034, 0.03, 0.022, x + 0.035, y + 0.02, 0.106, TOP, bev=0.0015)
    win(bm, b, 'F', -0.035, 0, 0.026, 0.044, m=INK, fr=ACC)
    win(bm, b, 'F', 0.025, 0.012, 0.05, 0.026, fr=ACC)
    wins(bm, b, 'F', 3, 0.058, 0.024, 0.024, fr=ACC)
    wins(bm, b, 'R', 2, 0.012, 0.024, 0.026, fr=ACC)
    wins(bm, b, 'R', 2, 0.058, 0.024, 0.024, fr=ACC)
    # the conveyor, climbing from the yard to a hatch on the roof, a parcel on its belt
    p, q = Vector((0.125, -0.06, 0.012)), Vector((x + 0.06, -0.06, 0.108))
    dv = q - p
    ang = -math.atan2(dv.z, -dv.x)
    mid = (p + q) / 2
    tilted(bm, mid, (dv.length, 0.026, 0.006), ang, SID)
    for s in (-1, 1):
        tilted(bm, mid + Vector((0, s * 0.0145, 0.004)), (dv.length, 0.003, 0.01), ang, ACC)
    for t in (0.25, 0.6):
        pt = p + dv * t
        blk(bm, 0.006, 0.026, pt.z - 0.004, pt.x, pt.y, 0, INK)
    for t, m in ((0.38, LGT), (0.78, ACC)):
        pt = p + dv * t
        tilted(bm, pt + Vector((0, 0, 0.012)), (0.02, 0.018, 0.016), ang, m)
    blk(bm, 0.03, 0.04, 0.016, q.x - 0.012, q.y + 0.01, 0.1, TOP, bev=0.0015)
    crate(bm, 0.125, -0.1, s=0.024, m=LGT)


def b_fetch_pull(bm, w, d):          # O3 Bring it home: the container yard and its little gantry
    cols = [(-0.085, (ACC, WHT, LGT)), (-0.04, (WHT, ACC)), (0.005, (LGT,)), (0.05, (ACC, LGT)), (0.095, (WHT,))]
    for i, (cx, stack) in enumerate(cols):
        for k, m in enumerate(stack):
            container(bm, cx, 0.045, 0.034 * k, L=0.04, m=m, along='y')
            if k < 2 and i % 2 == 0:
                container(bm, cx, -0.0, 0.034 * k, L=0.04, m=[LGT, WHT, ACC][(i + k) % 3], along='y')
    # a rubber-tyred gantry over the front row
    gx0, gx1, gy = -0.12, 0.12, -0.075
    for gx in (gx0, gx1):
        for s in (-1, 1):
            blk(bm, 0.008, 0.008, 0.11, gx, gy + s * 0.032, 0.008, ACC)
            setmat(cyl(bm, 0.008, 0.008, (gx, gy + s * 0.032, 0.0), seg=12), INK)
        blk(bm, 0.012, 0.072, 0.008, gx, gy, 0.104, ACC, bev=0.001)
    for s in (-1, 1):
        blk(bm, gx1 - gx0 + 0.012, 0.008, 0.01, 0.0, gy + s * 0.032, 0.112, ACC, bev=0.001)
    blk(bm, 0.03, 0.07, 0.018, 0.04, gy, 0.122, WHT, bev=0.0015)
    win(bm, (0.04, gy, 0.03, 0.07), 'F', 0.0, 0.126, 0.02, 0.01)
    blk(bm, 0.0025, 0.0025, 0.07, 0.04, gy, 0.052, INK)
    container(bm, 0.04, gy, 0.018, L=0.04, m=ACC, along='y')


def b_rejected(bm, w, d):            # O4 Push rejected: the customs house and its barrier
    x, y = -0.035, 0.04
    b = body(bm, 0.16, 0.12, 0.092, x, y)
    band(bm, b, 0.044, 0.006, ACC)
    hip(bm, 0.16, 0.12, 0.044, x, y, 0.092, over=0.01)
    win(bm, b, 'F', 0.0, 0, 0.026, 0.04, m=INK, fr=ACC)
    for c in (-0.052, 0.052):
        win(bm, b, 'F', c, 0.012, 0.02, 0.026, fr=ACC)
    wins(bm, b, 'F', 4, 0.058, 0.02, 0.022, fr=ACC)
    wins(bm, b, 'R', 3, 0.012, 0.018, 0.026, fr=ACC)
    wins(bm, b, 'R', 3, 0.058, 0.018, 0.022, fr=ACC)
    # the booth and a lowered boom, striped teal and white
    bb = body(bm, 0.036, 0.036, 0.05, 0.1, -0.07, 0, WHT, r=0.004, bev=0.0015)
    win(bm, bb, 'F', 0.0, 0.02, 0.024, 0.02)
    win(bm, bb, 'L', 0.0, 0.02, 0.022, 0.02)
    slabr(bm, 0.046, 0.046, 0.006, 0.1, -0.07, 0.05, ACC, r=0.004)
    blk(bm, 0.012, 0.012, 0.03, 0.07, -0.1, 0, SID, bev=0.0015)
    for i in range(8):
        blk(bm, 0.0185, 0.007, 0.007, 0.06 - 0.0185 * (i + 0.5), -0.1, 0.022, ACC if i % 2 == 0 else WHT)
    blk(bm, 0.006, 0.006, 0.02, -0.088, -0.1, 0, SID)


def b_upstream(bm, w, d):            # O5 Set the tracking line: the ferry terminal and its gangway to the water
    x, y = -0.02, 0.0
    b = body(bm, 0.2, 0.12, 0.07, x, y, 0, WHT)
    win(bm, b, 'F', 0.0, 0.012, 0.17, 0.04, m=GLS, fr=ACC, fw=0.005)
    for i in range(7):
        blk(bm, 0.004, 0.004, 0.044, x - 0.075 + i * 0.025, y - 0.062, 0.01, ACC)
    win(bm, b, 'F', 0.0, 0, 0.03, 0.052, m=INK, fr=ACC)
    wins(bm, b, 'R', 2, 0.012, 0.03, 0.04, m=GLS, fr=ACC)
    n = 24
    prof = [(-0.075 + 0.15 * i / n, 0.07 + 0.026 * math.sin(math.pi * i / n) + 0.008 * math.sin(3 * math.pi * i / n))
            for i in range(n + 1)]
    top = [(u, v + 0.008) for u, v in prof[::-1]]
    v = profile_prism(bm, prof + top, 0.23, 'x')
    setmat(v, ACC)
    mv(bm, v, x, y, 0)
    # the gangway out over the quay
    blk(bm, 0.04, 0.17, 0.006, 0.05, 0.13, 0.04, LGT, bev=0.001)
    for s in (-1, 1):
        blk(bm, 0.003, 0.17, 0.016, 0.05 + s * 0.019, 0.13, 0.046, ACC)
    for yy in (0.1, 0.17):
        blk(bm, 0.008, 0.008, 0.04, 0.05, yy, 0.0, SID)
    lamp(bm, -0.115, -0.09)
    bench(bm, 0.07, -0.095)


def b_remote_add(bm, w, d):          # O6 Add a destination: the harbour master's office, a lookout and a signal mast
    x, y = -0.04, 0.035
    b = gabled(bm, 0.15, 0.12, 0.08, 0.035, x=x, y=y)
    win(bm, b, 'F', -0.035, 0, 0.024, 0.042, m=INK, fr=ACC)
    wins(bm, b, 'F', 2, 0.05, 0.022, 0.02, span=0.07, fr=ACC)
    wins(bm, b, 'R', 2, 0.03, 0.02, 0.024, fr=ACC)
    tx, ty = 0.075, -0.02
    t = body(bm, 0.05, 0.05, 0.14, tx, ty, 0, TOP)
    band(bm, t, 0.07, 0.006, ACC)
    win(bm, t, 'F', 0.0, 0, 0.02, 0.038, m=INK, fr=ACC)
    tube(bm, 0.028, 0.006, tx, ty, 0.14, SID, seg=24)
    tube(bm, 0.022, 0.028, tx, ty, 0.146, GLS, seg=24)
    for i in range(6):
        a = 2 * math.pi * (i + 0.5) / 6
        blk(bm, 0.004, 0.004, 0.028, tx + 0.022 * math.cos(a), ty + 0.022 * math.sin(a), 0.146, INK)
    cone(bm, 0.03, 0.03, tx, ty, 0.174, ACC, seg=24)
    mx, my = x - 0.045, y + 0.02
    tube(bm, 0.003, 0.12, mx, my, 0.1, INK, seg=10)
    blk(bm, 0.06, 0.004, 0.004, mx, my, 0.195, INK)
    for dx, m in ((-0.024, ACC), (0.024, INK)):
        blk(bm, 0.001, 0.001, 0.012, mx + dx, my, 0.183, INK)
        setmat(sphere(bm, 0.007, (mx + dx, my, 0.178), seg=12), m)
    bush(bm, -0.11, -0.095)


def b_force_lease(bm, w, d):         # O7 Overwrite with care: the dock crane, its boom out over the water
    for yy in (-0.07, 0.05):
        blk(bm, 0.25, 0.006, 0.004, 0.0, yy, 0.0, SID)
    lx, ly0, ly1 = 0.045, -0.07, 0.05
    for sx in (-1, 1):
        for yy in (ly0, ly1):
            blk(bm, 0.028, 0.016, 0.012, sx * lx, yy, 0.0, INK, bev=0.0015)
            blk(bm, 0.012, 0.012, 0.15, sx * lx, yy, 0.01, ACC)
        blk(bm, 0.012, ly1 - ly0 + 0.012, 0.012, sx * lx, (ly0 + ly1) / 2, 0.15, ACC)
        strut(bm, (sx * lx, ly0, 0.03), (sx * lx, ly1, 0.12), 0.006, ACC)
    blk(bm, 2 * lx + 0.012, 0.012, 0.012, 0.0, ly0, 0.15, ACC)
    blk(bm, 2 * lx + 0.012, 0.012, 0.012, 0.0, ly1, 0.15, ACC)
    hb = body(bm, 0.08, 0.1, 0.05, 0.0, -0.01, 0.162, WHT, r=0.006)
    win(bm, hb, 'F', 0.0, 0.178, 0.05, 0.016)
    win(bm, hb, 'R', 0.0, 0.178, 0.06, 0.016)
    slabr(bm, 0.084, 0.104, 0.005, 0.0, -0.01, 0.212, SID, r=0.005)
    # A-frame, boom over the water and the counterweight
    apex = Vector((0.0, 0.0, 0.345))
    for sx in (-1, 1):
        strut(bm, (sx * 0.03, -0.05, 0.217), apex, 0.008, ACC)
        strut(bm, (sx * 0.03, 0.03, 0.217), apex, 0.008, ACC)
    tip = Vector((0.0, 0.33, 0.27))
    root = Vector((0.0, 0.04, 0.2))
    for sx in (-1, 1):
        strut(bm, root + Vector((sx * 0.012, 0, 0)), tip + Vector((sx * 0.006, 0, 0)), 0.008, ACC)
    for i in range(6):
        a = root + (tip - root) * (i / 6)
        b2 = root + (tip - root) * ((i + 1) / 6)
        strut(bm, a + Vector((-0.012, 0, 0)), b2 + Vector((0.012, 0, 0.0)), 0.004, ACC)
    strut(bm, apex, tip, 0.003, INK)
    strut(bm, apex, (0.0, -0.1, 0.24), 0.003, INK)
    blk(bm, 0.05, 0.04, 0.03, 0.0, -0.09, 0.212, SID, bev=0.002)
    blk(bm, 0.0025, 0.0025, 0.11, tip.x, tip.y, tip.z - 0.11, INK)
    blk(bm, 0.014, 0.01, 0.014, tip.x, tip.y, tip.z - 0.124, INK, bev=0.0015)


def hull(bm, out, z, h, m, grow=0.0):
    """One horizontal slice of the ship's hull, from its outline."""
    pts = [(x * (1 + grow), y * (1 + grow * 3)) for x, y in out]
    v = prism(bm, pts, h, z)
    setmat(v, m)
    bevel(bm, 0.003, 2, verts=v, ang=30)


def l_remote(bm, w, d):              # landmark: a cargo ship at its berth, bow to the east
    Lh, b = 0.6, 0.068
    out = []
    for i in range(7):                       # the bow, a curve to the point
        th = (math.pi / 2) * i / 6
        out.append((0.17 + 0.13 * math.sin(th), -b * math.cos(th)))
    out += [(x, -y) for x, y in out[-2::-1]]
    for cx, cy, a0 in ((-0.28, b - 0.02, 90), (-0.28, -b + 0.02, 180)):   # the stern, two rounded corners
        for i in range(5):
            a = R(a0 + 90 * i / 4)
            out.append((cx + 0.02 * math.cos(a), cy + 0.02 * math.sin(a)))
    hull(bm, out, -0.012, 0.022, ACC, 0.004)
    hull(bm, out, 0.008, 0.046, SID)
    hull(bm, out, 0.054, 0.006, WHT, 0.002)
    # containers on deck, a few stacks short for a stepped silhouette
    colours = [ACC, WHT, LGT, SID]
    for i, cx in enumerate((-0.125, -0.08, -0.035, 0.01, 0.055, 0.1, 0.145)):
        tiers = (2, 3, 3, 2, 3, 2, 1)[i]
        for j, cy in enumerate((-0.036, 0.0, 0.036)):
            for k in range(tiers - (1 if j == 2 and i % 3 == 1 else 0)):
                container(bm, cx, cy, 0.06 + 0.034 * k, L=0.042, m=colours[(i + 2 * j + k) % 4], along='x')
    # the bridge at the stern, the funnel behind it
    sb = body(bm, 0.07, 0.12, 0.08, -0.215, 0.0, 0.06, WHT, r=0.008)
    band(bm, sb, 0.12, 0.014, INK, out=0.0015)
    band(bm, sb, 0.088, 0.008, INK, out=0.0015)
    blk(bm, 0.03, 0.17, 0.01, -0.195, 0.0, 0.14, WHT, bev=0.0015)
    win(bm, (-0.195, 0.0, 0.03, 0.17), 'R', 0.0, 0.142, 0.15, 0.006)
    slabr(bm, 0.076, 0.126, 0.006, -0.215, 0.0, 0.14, SID, r=0.008)
    tube(bm, 0.018, 0.06, -0.25, 0.0, 0.146, ACC, seg=24)
    tube(bm, 0.0185, 0.008, -0.25, 0.0, 0.18, WHT, seg=24)
    tube(bm, 0.019, 0.006, -0.25, 0.0, 0.206, INK, seg=24)
    tube(bm, 0.0025, 0.06, -0.205, 0.0, 0.146, INK, seg=8)
    blk(bm, 0.003, 0.04, 0.003, -0.205, 0.0, 0.19, INK)
    # the foremast and the anchor ring
    tube(bm, 0.003, 0.07, 0.24, 0.0, 0.06, INK, seg=8)
    setmat(sphere(bm, 0.006, (0.24, 0.0, 0.132), seg=10), WHT)
    disc(bm, 0.008, 0.25, -0.046, 0.036, 'F', 0.003, INK)



def recipe(key, bm, w, d):
    if key == 'clone':
        b_clone(bm, w, d)
    elif key == 'push':
        b_push(bm, w, d)
    elif key == 'fetch-pull':
        b_fetch_pull(bm, w, d)
    elif key == 'rejected':
        b_rejected(bm, w, d)
    elif key == 'upstream':
        b_upstream(bm, w, d)
    elif key == 'remote-add':
        b_remote_add(bm, w, d)
    elif key == 'force-lease':
        b_force_lease(bm, w, d)
    elif key == 'L remote':
        l_remote(bm, w, d)


B_REMOTE = ['clone', 'push', 'fetch-pull', 'rejected', 'upstream', 'remote-add', 'force-lease']
for lid in B_REMOTE:
    build_lot(lid)
build_mark('remote', z=WZ)
frame_on(['Town B ' + k for k in B_REMOTE] + ['Town L remote'])
print('Remotes built:', len(B_REMOTE), 'harbour buildings and the cargo ship')
