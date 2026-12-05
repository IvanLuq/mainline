# Step 2, shapes: Pro toolkit. A library, an observatory dome, a tool works, brown accents;
# the landmark is a radio telescope at the north end of the brown line.


def b_bisect(bm, w, d):              # P1 Binary search for a bug: the observatory
    x, y = -0.015, 0.02
    a = body(bm, 0.07, 0.08, 0.06, x + 0.075, y - 0.01, 0, TOP)
    hip(bm, 0.07, 0.08, 0.03, x + 0.075, y - 0.01, 0.06, over=0.006)
    win(bm, a, 'R', 0.0, 0.018, 0.018, 0.024, fr=ACC)
    win(bm, a, 'F', 0.0, 0, 0.022, 0.038, m=INK, fr=ACC)
    tube(bm, 0.074, 0.092, x, y, 0, TOP, seg=48, bev=0.002)
    tube(bm, 0.077, 0.012, x, y, 0.082, ACC, seg=48)
    R0 = 0.075
    dome(bm, R0, x, y, 0.092, WHT, seg=48)
    for i in range(9):   # the slit, down the front of the dome
        ph = R(12 + 9 * i)
        p = (x, y - R0 * math.cos(ph) - 0.001, 0.092 + R0 * math.sin(ph))
        res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(p) @ Matrix.Rotation(math.pi - ph, 4, 'X')
                                    @ Matrix.Diagonal((0.022, 0.006, 0.0125, 1)))
        setmat(res['verts'], ACC)
    v = setmat(cyl(bm, 0.012, 0.085, (0, 0, 0), seg=16, rot=Matrix.Rotation(R(40), 4, 'X')), SID)
    mv(bm, v, x, y - 0.02, 0.13)
    v = setmat(cyl(bm, 0.0145, 0.012, (0, 0, 0), seg=16, rot=Matrix.Rotation(R(40), 4, 'X')), INK)
    mv(bm, v, x, y - 0.02 - 0.085 * math.sin(R(40)) + 0.004, 0.13 + 0.085 * math.cos(R(40)) - 0.006)
    win(bm, (x, y, 0.148, 0.148), 'F', 0.0, 0, 0.024, 0.044, m=INK, fr=ACC)
    tree(bm, -0.1, 0.09, s=0.85, kind='pine')
    bench(bm, 0.095, -0.095)


def b_blame(bm, w, d):               # P2 Who changed this line?: the library, columns and a pediment
    x, y = 0.0, 0.03
    slabr(bm, 0.21, 0.19, 0.014, x, y - 0.012, 0, LGT, r=0.006)
    steps(bm, 0.13, x, -0.112, 0, n=3, run=0.006, rise=0.0047)
    b = body(bm, 0.19, 0.13, 0.092, x, y + 0.012, 0.014, TOP)
    columns(bm, x - 0.065, x + 0.065, y - 0.068, 0.014, 0.08, 4, r=0.0085)
    blk(bm, 0.172, 0.03, 0.012, x, y - 0.066, 0.094, TOP, bev=0.0015)
    blk(bm, 0.176, 0.034, 0.004, x, y - 0.066, 0.094, ACC)
    house(bm, 0.19, 0.17, 0.001, 0.04, x, y - 0.005, 0.105, 'y', m=TOP)
    roof(bm, 0.19, 0.17, 0.001, 0.04, x, y - 0.005, 0.105, 'y', over=0.008, th=0.008)
    roundwin(bm, 0.011, x, y - 0.09 - 0.001, 0.122, fr=ACC)
    win(bm, (x, y + 0.012, 0.19, 0.13), 'F', 0.0, 0.014, 0.028, 0.05, m=INK, fr=ACC)
    for c in (-0.05, 0.05):
        win(bm, (x, y + 0.012, 0.19, 0.13), 'F', c, 0.03, 0.018, 0.04, fr=ACC)
    wins(bm, (x, y + 0.012, 0.19, 0.13), 'R', 3, 0.03, 0.02, 0.05, fr=ACC)
    lamp(bm, -0.105, -0.1)
    lamp(bm, 0.105, -0.1)


def b_alias_tag(bm, w, d):           # P3 Shortcuts and milestones: the tool works, a cog and a tall chimney
    x, y = -0.02, 0.025
    b = body(bm, 0.17, 0.15, 0.086, x, y)
    sawtooth(bm, 0.17, 0.15, 0.04, 2, x, y, 0.086)
    win(bm, b, 'F', 0.04, 0, 0.046, 0.054, m=INK, fr=ACC)
    gear(bm, 0.022, x - 0.045, y - 0.075, 0.046, teeth=10, m=ACC)
    wins(bm, b, 'R', 3, 0.03, 0.02, 0.03, fr=ACC)
    cx, cy = x + 0.1, y + 0.06
    tube(bm, 0.019, 0.012, cx, cy, 0, SID, seg=20)
    tube(bm, 0.015, 0.27, cx, cy, 0, TOP, seg=20, r2=0.012)
    for z in (0.17, 0.22):
        tube(bm, 0.0165 - 0.003 * z / 0.27, 0.012, cx, cy, z, ACC, seg=20)
    tube(bm, 0.0135, 0.014, cx, cy, 0.262, INK, seg=20)
    crate(bm, -0.1, -0.1, s=0.022, m=LGT)


def l_pro(bm, w, d):                 # landmark: the radio telescope, its dish turned up and to the left
    tube(bm, 0.125, 0.014, 0, 0, 0, LGT, seg=64, bev=0.003)
    tube(bm, 0.129, 0.006, 0, 0, 0.006, ACC, seg=64)
    tube(bm, 0.06, 0.03, 0, 0, 0.014, SID, seg=48, bev=0.002)
    before = set(bm.verts)
    for s in (-1, 1):                # the yoke, the elevation axle along y
        blk(bm, 0.05, 0.014, 0.12, 0, s * 0.052, 0.044, SID, bev=0.002)
    setmat(cyl(bm, 0.013, 0.13, (0, 0.065, 0.152), seg=16, rot=Matrix.Rotation(R(90), 4, 'X')), INK)
    # the dish: a thick paraboloid, spun, tipped 40 degrees towards -x
    f, Rd, n = 0.085, 0.13, 10
    tip = Matrix.Rotation(R(-40), 3, 'Y')
    top = [(Rd * i / n, (Rd * i / n) ** 2 / (4 * f)) for i in range(n + 1)]
    bot = [(r * 0.96, z - 0.01) for r, z in top[::-1]]
    b0 = set(bm.verts)
    vs = [bm.verts.new((r, 0, z)) for r, z in top + bot]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=48,
                   use_merge=True, use_duplicate=False)
    dish = [v for v in bm.verts if v not in b0]
    bmesh.ops.remove_doubles(bm, verts=dish, dist=1e-6)
    dish = [v for v in dish if v.is_valid]
    bmesh.ops.recalc_face_normals(bm, faces=faces_of(dish))
    setmat(dish, WHT)
    bmesh.ops.rotate(bm, verts=dish, cent=(0, 0, 0), matrix=tip)
    mv(bm, dish, 0, 0, 0.165)
    c0 = Vector((0, 0, 0.165))
    focus = c0 + tip @ Vector((0, 0, f))
    for i in range(3):               # the feed legs and the horn at the focus
        a = R(90 + 120 * i)
        rim = Vector((Rd * 0.92 * math.cos(a), Rd * 0.92 * math.sin(a), (Rd * 0.92) ** 2 / (4 * f)))
        strut(bm, tip @ rim + c0, focus, 0.004, INK)
    v = setmat(cyl(bm, 0.012, 0.022, (0, 0, 0), seg=16), ACC)
    bmesh.ops.rotate(bm, verts=v, cent=(0, 0, 0), matrix=tip)
    mv(bm, v, focus.x, focus.y, focus.z)
    turn = [v for v in bm.verts if v not in before]   # turn the whole head a little towards the front
    bmesh.ops.rotate(bm, verts=turn, cent=(0, 0, 0), matrix=Matrix.Rotation(R(25), 3, 'Z'))
    bench(bm, 0.12, -0.11)


def recipe(key, bm, w, d):
    if key == 'bisect':
        b_bisect(bm, w, d)
    elif key == 'blame':
        b_blame(bm, w, d)
    elif key == 'alias-tag':
        b_alias_tag(bm, w, d)
    elif key == 'L pro':
        l_pro(bm, w, d)


B_PRO = ['bisect', 'blame', 'alias-tag']
for lid in B_PRO:
    build_lot(lid)
build_mark('pro')
frame_on(['Town B ' + k for k in B_PRO] + ['Town L pro'])
print('Pro toolkit built:', len(B_PRO), 'buildings and the radio telescope')
