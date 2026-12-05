# Step 2, shapes: the construction site (a tower crane and scaffolding, ink and white, no text) and the HEAD pin
# (signal red, a glowing ring and a soft halo, as in the dioramas), both on the first lot. The page moves them
# from lot to lot; they get sprites of their own (renders/crane.png, renders/pin.png).
PK = 0.2 / 0.15                      # the dioramas' pin, scaled up to the town


def l_crane(bm, w, d):
    mx, my, H, s = -0.07, 0.045, 0.3, 0.013
    blk(bm, 0.07, 0.07, 0.014, mx, my, 0.0, SID, bev=0.002)
    for sx in (-1, 1):                  # the mast: white posts and ties, ink bracing
        for sy in (-1, 1):
            blk(bm, 0.005, 0.005, H, mx + sx * s, my + sy * s, 0.014, WHT)
    n = 9
    for i in range(n + 1):
        z = 0.014 + (H - 0.004) * i / n
        for sy in (-1, 1):
            blk(bm, 2 * s + 0.005, 0.004, 0.004, mx, my + sy * s, z, WHT)
            blk(bm, 0.004, 2 * s + 0.005, 0.004, mx + sy * s, my, z, WHT)
        if i < n:
            z1 = 0.014 + (H - 0.004) * (i + 1) / n
            a, b = (-1, 1) if i % 2 == 0 else (1, -1)
            strut(bm, (mx + a * s, my - s, z), (mx + b * s, my - s, z1), 0.0025, INK)
            strut(bm, (mx + s, my + a * s, z), (mx + s, my + b * s, z1), 0.0025, INK)
    zt = 0.014 + H
    blk(bm, 0.04, 0.04, 0.012, mx, my, zt, INK, bev=0.0015)
    cab = body(bm, 0.026, 0.026, 0.024, mx + 0.024, my - 0.02, zt + 0.004, WHT, r=0.004, bev=0.0015)
    win(bm, cab, 'F', 0.0, zt + 0.012, 0.018, 0.01)
    win(bm, cab, 'R', 0.0, zt + 0.012, 0.018, 0.01)
    # the jib, a white triangular lattice out to the right, ink diagonals
    L, zb, zc = 0.23, zt + 0.014, zt + 0.036
    x0, x1 = mx + 0.02, mx + 0.02 + L
    for sy in (-1, 1):
        strut(bm, (x0, my + sy * 0.01, zb), (x1, my + sy * 0.006, zb), 0.004, WHT)
    strut(bm, (x0, my, zc), (x1 - 0.01, my, zb + 0.006), 0.004, WHT)
    m = 10
    for i in range(m):
        xa, xb = x0 + L * i / m, x0 + L * (i + 1) / m
        za = zc + (zb + 0.006 - zc) * i / m
        zb2 = zc + (zb + 0.006 - zc) * (i + 1) / m
        strut(bm, (xa, my - 0.009, zb), (xb, my, zb2), 0.0022, INK)
        strut(bm, (xa, my + 0.009, zb), (xb, my, zb2), 0.0022, INK)
    # the counter-jib and its weights, the peak and its ties
    strut(bm, (mx - 0.02, my, zb), (mx - 0.1, my, zb), 0.012, WHT, 0.006)
    for k in range(2):
        blk(bm, 0.022, 0.026, 0.022, mx - 0.085 + 0.024 * k, my, zb - 0.016, SID, bev=0.002)
    peak = (mx, my, zt + 0.085)
    for sx in (-1, 1):
        strut(bm, (mx + sx * 0.012, my - 0.01, zt + 0.012), peak, 0.004, INK)
        strut(bm, (mx + sx * 0.012, my + 0.01, zt + 0.012), peak, 0.004, INK)
    strut(bm, peak, (x0 + 0.62 * L, my, zc - 0.004), 0.0018, INK)
    strut(bm, peak, (mx - 0.095, my, zb + 0.004), 0.0018, INK)
    # the trolley, its hook and a load of beams on the way down
    hx = x0 + 0.58 * L
    blk(bm, 0.014, 0.02, 0.006, hx, my, zb - 0.006, INK)
    blk(bm, 0.0016, 0.0016, zb - 0.17, hx, my, 0.17, INK)
    blk(bm, 0.012, 0.009, 0.014, hx, my, 0.156, WHT, bev=0.0015)
    for k in range(3):
        blk(bm, 0.06, 0.008, 0.008, hx, my - 0.009 + 0.009 * k, 0.138, LGT, bev=0.001)
    for sy in (-1, 1):
        strut(bm, (hx, my, 0.156), (hx - 0.025, my + sy * 0.004, 0.146), 0.0012, INK)
        strut(bm, (hx, my, 0.156), (hx + 0.025, my + sy * 0.004, 0.146), 0.0012, INK)
    # the half-built house and its scaffolding
    bx, by = 0.035, -0.015
    slabr(bm, 0.13, 0.1, 0.008, bx, by, 0.0, LGT, r=0.004)
    for (sx_, sy_, cx, cy) in ((0.12, 0.012, bx, by + 0.044), (0.012, 0.09, bx - 0.054, by), (0.012, 0.09, bx + 0.054, by)):
        blk(bm, sx_, sy_, 0.05, cx, cy, 0.008, TOP, bev=0.0012)
    blk(bm, 0.05, 0.012, 0.03, bx - 0.035, by - 0.044, 0.008, TOP, bev=0.0012)
    sx0, sx1, sy0 = bx - 0.07, bx + 0.07, by - 0.062
    for i in range(5):
        blk(bm, 0.0035, 0.0035, 0.085, sx0 + (sx1 - sx0) * i / 4, sy0, 0.0, INK)
    for j in range(4):
        blk(bm, 0.0035, 0.0035, 0.085, sx1 + 0.012, sy0 + 0.12 * j / 3, 0.0, INK)
    for z in (0.035, 0.07):
        blk(bm, sx1 - sx0 + 0.006, 0.014, 0.004, bx, sy0 - 0.002, z, WHT)
        blk(bm, 0.014, 0.126, 0.004, sx1 + 0.012, sy0 + 0.06, z, WHT)
        blk(bm, sx1 - sx0, 0.0025, 0.0025, bx, sy0 - 0.009, z + 0.022, INK)
    strut(bm, (sx0, sy0 - 0.003, 0.0), (sx1, sy0 - 0.003, 0.07), 0.0022, INK)
    # a low site fence, ink and white panels, along the front
    for i in range(9):
        blk(bm, 0.024, 0.003, 0.018, -0.105 + 0.026 * i, -0.108, 0.0, INK if i % 2 == 0 else WHT)
    crate(bm, -0.1, -0.06, s=0.024, m=LGT)
    crate(bm, -0.1, -0.06, z=0.024, s=0.018, m=WHT)


def l_pin(bm, w, d):
    H, Rh = 0.15 * PK, 0.04 * PK
    zc = H - Rh
    th = math.acos(Rh / zc)
    pts = [(0.0, 0.0)]
    for i in range(25):
        a = th + (math.pi - th) * i / 24
        pts.append((Rh * math.sin(a), zc - Rh * math.cos(a)))
    before = set(bm.verts)
    vs = [bm.verts.new((r, 0, z)) for r, z in pts]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=48, use_merge=True,
                   use_duplicate=False)
    head = [v for v in bm.verts if v not in before]
    bmesh.ops.remove_doubles(bm, verts=head, dist=1e-6)
    head = [v for v in head if v.is_valid]
    bmesh.ops.recalc_face_normals(bm, faces=faces_of(head))
    setmat(head, RED)
    e = cyl(bm, 0.016 * PK, 0.083 * PK, (0, 0.0415 * PK, zc), seg=40, rot=Matrix.Rotation(R(90), 4, 'X'))
    setmat(e, WHT)
    bevel(bm, 0.002, 2, verts=e)


def recipe(key, bm, w, d):
    if key == 'crane':
        l_crane(bm, w, d)
    elif key == 'pin':
        l_pin(bm, w, d)


L0 = lot_of('init')
x0, y0 = L0['pos']
make('Town Crane', bpy.data.collections['Town Site'], 'crane', 'Blue', (x0, y0, LZ), 0, 0)
pin = make('Town Pin', bpy.data.collections['Town Pin'], 'pin', 'Red', (x0, y0, LZ), 0, 0)
pin.rotation_euler = (0, 0, AZ)
for name, mat in (('Town Pin ring', 'Glow'), ('Town Pin halo', 'Halo')):
    ob = bpy.data.objects.get(name)
    if ob:
        bpy.data.objects.remove(ob)
    old = bpy.data.meshes.get(name)
    if old:
        bpy.data.meshes.remove(old)
    bm = bmesh.new()
    if mat == 'Glow':
        ring(bm, 0.064, 0.078, 0.002, 0.0008, n=96)
    else:
        r = bmesh.ops.create_circle(bm, cap_ends=True, segments=96, radius=0.15)
        bmesh.ops.translate(bm, vec=(0, 0, 0.0004), verts=r['verts'])
    me = bpy.data.meshes.new(name)
    me.materials.append(M(mat))
    to_mesh(bm, me)
    ob = put(bpy.data.collections['Town Pin'], name, me, (x0, y0, LZ))
    ob.scale = (PK, PK, 1)
frame_on(['Town Crane', 'Town Pin', 'Town Lot init'])
print('construction site and HEAD pin built on lot init')
