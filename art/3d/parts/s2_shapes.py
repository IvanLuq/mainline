# Step 2, shapes: the kit's real forms. Each kit mesh keeps its name and slots, so every diorama updates at once.


def g_station(bm):
    v = ring(bm, 0.039, 0.055, ST - 0.002)
    setmat(v, 1)
    bevel(bm, 0.003, 3, verts=v)
    v = cyl(bm, 0.0395, ST, seg=64)
    bevel(bm, 0.0012, 2, verts=v)


def g_junction(bm):
    v = ring(bm, 0.056, 0.08, ST - 0.002)
    for f in faces_of(v):
        f.material_index = 1 if f.calc_center_median().y > 0 else 2
    bevel(bm, 0.003, 3, verts=v)
    v = cyl(bm, 0.0565, ST, seg=64)
    bevel(bm, 0.0012, 2, verts=v)


def g_crate(bm, is_open=False, h=CH):
    box(bm, 0.06, 0.06, h)
    bevel(bm, 0.0018, 2)
    bm.normal_update()
    big = [f for f in bm.faces if f.calc_area() > 0.0003 and (h > 0.02 or abs(f.normal.z) > 0.9)]
    if is_open:
        top = next(f for f in big if f.normal.z > 0.9)
        big.remove(top)
        bmesh.ops.inset_region(bm, faces=[top], thickness=0.005, depth=0)
        bmesh.ops.inset_region(bm, faces=[top], thickness=0, depth=-(h - 0.006))
    bmesh.ops.inset_individual(bm, faces=big, thickness=0.0065 if h > 0.02 else 0.008, depth=-0.0018)
    if h > 0.02:  # a diagonal brace on each side panel: the cargo-crate look
        pw, ph = 0.0217, (h - 0.0166) / 2
        a, L = math.atan2(ph, pw), 2 * math.hypot(pw, ph)
        for k in range(4):
            mx = (Matrix.Rotation(R(90 * k), 4, 'Z') @ Matrix.Translation((0, -0.0291, h / 2))
                  @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Diagonal((L, 0.0018, 0.0065, 1)))
            bmesh.ops.create_cube(bm, size=1.0, matrix=mx)


def g_sheet(bm, changed):
    w, h, c, t = 0.07, 0.095, 0.02, 0.0015
    v = prism(bm, [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2 - c), (w / 2 - c, h / 2), (-w / 2, h / 2)], t)
    bm.normal_update()
    fs = faces_of(v)
    if changed:
        for f in fs:
            if abs(f.normal.z) < 0.5:
                f.material_index = 2
        top = next(f for f in fs if f.normal.z > 0.9)
        r = bmesh.ops.inset_region(bm, faces=[top], thickness=0.0055, depth=0)
        for f in r['faces']:
            f.material_index = 2
    fl = prism(bm, [(w / 2 - c, h / 2 - c), (w / 2, h / 2 - c), (w / 2 - c, h / 2)], 0.0008, t)
    setmat(fl, 3)
    for y, L in ((0.022, 0.036), (0.004, 0.048), (-0.014, 0.042)):
        setmat(box(bm, L, 0.0045, 0.0006, (-0.026 + L / 2, y, t)), 1)


def g_flag(bm):
    cyl(bm, 0.0035, 0.17, seg=16)
    sphere(bm, 0.0065, (0, 0, 0.172))
    v = cyl(bm, 0.016, 0.005, seg=32)
    bevel(bm, 0.0015, 2, verts=v)
    n, t, x0, x1, z0, z1 = 14, 0.002, 0.003, 0.078, 0.118, 0.166
    F, Bk = [], []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        y = 0.006 * math.sin(i / n * math.pi * 1.5) * (i / n)
        F.append((bm.verts.new((x, y - t / 2, z0)), bm.verts.new((x, y - t / 2, z1))))
        Bk.append((bm.verts.new((x, y + t / 2, z0)), bm.verts.new((x, y + t / 2, z1))))
    fs = []
    for i in range(n):
        j = i + 1
        fs.append(bm.faces.new((F[i][0], F[j][0], F[j][1], F[i][1])))
        fs.append(bm.faces.new((Bk[i][1], Bk[j][1], Bk[j][0], Bk[i][0])))
        fs.append(bm.faces.new((F[i][1], F[j][1], Bk[j][1], Bk[i][1])))
        fs.append(bm.faces.new((Bk[i][0], Bk[j][0], F[j][0], F[i][0])))
    fs.append(bm.faces.new((F[0][0], F[0][1], Bk[0][1], Bk[0][0])))
    fs.append(bm.faces.new((F[n][0], Bk[n][0], Bk[n][1], F[n][1])))
    for f in fs:
        f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=fs)


def g_pin(bm):
    H, Rh = 0.15, 0.04
    zc = H - Rh
    th = math.acos(Rh / zc)
    pts = [(0.0, 0.0)]
    for i in range(25):
        a = th + (math.pi - th) * i / 24
        pts.append((Rh * math.sin(a), zc - Rh * math.cos(a)))
    vs = [bm.verts.new((r, 0, z)) for r, z in pts]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=48, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    e = cyl(bm, 0.016, 0.083, (0, 0.0415, zc), seg=40, rot=Matrix.Rotation(R(90), 4, 'X'))
    setmat(e, 1)
    bevel(bm, 0.002, 2, verts=e)


def g_halo(bm):
    r = bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=0.15)
    bmesh.ops.translate(bm, vec=(0, 0, 0.0004), verts=r['verts'])


def g_bench(bm):
    v = prism(bm, rrect(0.26, 0.15, 0.012, 4), 0.014, 0.056)
    bevel(bm, 0.002, 2, verts=v)
    for sx in (-1, 1):
        for sy in (-1, 1):
            setmat(box(bm, 0.014, 0.014, 0.056, (sx * 0.105, sy * 0.055, 0)), 1)


def g_platform(bm):
    v = prism(bm, rrect(0.24, 0.18, 0.016, 4), 0.028)
    bm.normal_update()
    for f in faces_of(v):
        f.material_index = 0 if f.normal.z > 0.9 else 1
    bevel(bm, 0.002, 2, verts=v)
    for sx in (-1, 1):
        b = box(bm, 0.03, 0.008, 0.014, (sx * 0.06, -0.092, 0.007))
        setmat(b, 2)
        bevel(bm, 0.0015, 2, verts=b)


def g_wagon(bm):
    setmat(prism(bm, rrect(0.074, 0.03, 0.005, 3), 0.008, 0.008), 1)
    v = prism(bm, rrect(0.092, 0.062, 0.008, 3), 0.008, 0.016)
    bevel(bm, 0.0015, 2, verts=v)
    rot = Matrix.Rotation(R(90), 4, 'X')
    for sx in (-1, 1):
        for sy in (-1, 1):
            w = cyl(bm, 0.0105, 0.007, (sx * 0.028, sy * 0.014 + 0.0035, 0.0105), seg=24, rot=rot)
            setmat(w, 1)
            cyl(bm, 0.0045, 0.009, (sx * 0.028, sy * 0.014 + 0.0045, 0.0105), seg=16, rot=rot)


def g_building(bm):
    W, D, Hh = 0.34, 0.13, 0.085
    v = prism(bm, rrect(W, D, 0.008, 3), Hh)
    bevel(bm, 0.0025, 2, verts=v)
    r, n, L = 0.062, 24, W + 0.012
    A = [[bm.verts.new((x, r * math.cos(math.pi * i / n), Hh + 0.72 * r * math.sin(math.pi * i / n)))
          for i in range(n + 1)] for x in (-L / 2, L / 2)]
    for i in range(n):
        f = bm.faces.new((A[0][i], A[1][i], A[1][i + 1], A[0][i + 1]))
        f.material_index = 1 if abs(math.pi * (i + 0.5) / n - math.pi / 2) < R(14) else 0
    bm.faces.new(A[0])
    bm.faces.new(A[1][::-1])
    bm.faces.new((A[0][0], A[0][n], A[1][n], A[1][0]))
    for x in (-0.13, -0.088, 0.088, 0.13):
        setmat(box(bm, 0.026, 0.004, 0.046, (x, -D / 2, 0.02)), 2)
    setmat(box(bm, 0.07, 0.004, 0.06, (0, -D / 2, 0.0)), 2)
    for x in (-L / 2, L / 2):
        setmat(box(bm, 0.004, 0.05, 0.022, (x, 0, Hh + 0.006)), 2)


def g_cap(bm):
    cyl(bm, 0.018, 0.010, seg=32)
    bevel(bm, 0.004, 3)


def shape(n, bm):
    if n == 'Station': g_station(bm)
    elif n == 'Junction': g_junction(bm)
    elif n == 'Pin': g_pin(bm)
    elif n == 'Halo': g_halo(bm)
    elif n == 'Flag': g_flag(bm)
    elif n == 'Bench': g_bench(bm)
    elif n == 'Platform': g_platform(bm)
    elif n == 'Wagon': g_wagon(bm)
    elif n == 'Building': g_building(bm)
    elif n == 'TrackCap': g_cap(bm)


for n in ('Station', 'Junction', 'Pin', 'Halo', 'Flag', 'Bench', 'Platform', 'Wagon', 'Building', 'TrackCap'):
    bm = bmesh.new()
    shape(n, bm)
    to_mesh(bm, ME(n))
for n, op, h in (('Crate', False, CH), ('CrateOpen', True, CH), ('Lid', False, 0.008)):
    bm = bmesh.new()
    g_crate(bm, op, h)
    to_mesh(bm, ME(n))
for n, ch in (('Sheet', False), ('SheetChanged', True)):
    bm = bmesh.new()
    g_sheet(bm, ch)
    to_mesh(bm, ME(n))

show(bpy.data.scenes['00-kit'], 2.6)
print('shapes done')
