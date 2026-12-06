# Set A, step 2, shapes: the new kit pieces' real forms. Each kit mesh keeps its name and slots, so every
# diorama that uses it updates at once.

XROT = Matrix.Rotation(R(90), 4, 'X')    # turns +Z into -Y: a disc built flat ends up facing the front


def facing(bm, verts):
    """Stand up geometry built flat (in XY, facing +Z) so it faces the front (-Y)."""
    bmesh.ops.rotate(bm, verts=verts, cent=(0, 0, 0), matrix=XROT)


def g_signal(bm):
    v = cyl(bm, 0.016, 0.006, seg=32)
    setmat(v, 0)
    bevel(bm, 0.0015, 2, verts=v)
    setmat(cyl(bm, 0.0045, 0.152, seg=16), 1)
    v = prism(bm, rrect(0.034, 0.022, 0.007, 3), 0.066, 0.15)
    setmat(v, 0)
    bevel(bm, 0.0025, 2, verts=v)
    setmat(cyl(bm, 0.0055, 0.004, (0, 0, 0.216), seg=16), 0)
    for z, k in ((0.199, 2), (0.167, 3)):
        lamp = cyl(bm, 0.0092, 0.004, (0, -0.0105, z), seg=32, rot=XROT)
        setmat(lamp, k)
        bevel(bm, 0.0012, 2, verts=lamp)
        hood = slab(bm, (-0.012, -0.0115, z + 0.0115), (0.012, -0.0115, z + 0.0115), 0.012, 0.002)
        bmesh.ops.rotate(bm, verts=hood, cent=(0, -0.0115, z + 0.0115), matrix=Matrix.Rotation(R(-12), 4, 'X'))
        bmesh.ops.translate(bm, vec=(0, -0.005, 0), verts=hood)
        setmat(hood, 0)


def g_barrier_post(bm):
    v = box(bm, 0.026, 0.026, 0.056)
    bevel(bm, 0.002, 2, verts=v)
    v = box(bm, 0.03, 0.03, 0.008, (0, 0, 0.056))
    setmat(v, 1)
    bevel(bm, 0.002, 2, verts=v)
    setmat(cyl(bm, 0.008, 0.006, (0, -0.013, 0.05), seg=24, rot=XROT), 1)
    v = box(bm, 0.05, 0.05, 0.006)
    setmat(v, 1)
    bevel(bm, 0.002, 2, verts=v)


def g_barrier_arm(bm):
    n, L = 6, 0.17
    for i in range(n):
        x0 = 0.012 + (L - 0.012) * i / n
        x1 = 0.012 + (L - 0.012) * (i + 1) / n
        v = box(bm, x1 - x0 - 0.0006, 0.008, 0.012, ((x0 + x1) / 2, 0, -0.006))
        setmat(v, 0 if i % 2 == 0 else 1)
        bevel(bm, 0.0018, 2, verts=v)
    v = box(bm, 0.03, 0.012, 0.016, (-0.006, 0, -0.008))   # hub and counterweight
    setmat(v, 2)
    bevel(bm, 0.002, 2, verts=v)


def g_canopy(bm):
    W, D, H = 0.19, 0.17, 0.17
    for sx in (-1, 1):
        for sy in (-1, 1):
            setmat(cyl(bm, 0.0042, H, (sx * 0.085, sy * 0.065, 0), seg=16), 1)
            setmat(cyl(bm, 0.008, 0.004, (sx * 0.085, sy * 0.065, 0), seg=16), 1)
    # a shallow arched roof, a little thicker at the eaves, its long edges in the line colour
    n = 16
    top = [(-D / 2 + D * i / n, H + 0.006 + 0.018 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    bot = [(y, z - 0.006) for y, z in top[::-1]]
    prof = top + bot
    vs = prism(bm, prof, W, -W / 2)
    for v in vs:
        v.co = Vector((v.co.z, v.co.x, v.co.y))
    bmesh.ops.recalc_face_normals(bm, faces=faces_of(vs))
    bevel(bm, 0.0015, 2, verts=vs)
    for sy in (-1, 1):
        v = box(bm, W + 0.004, 0.006, 0.013, (0, sy * (D / 2 + 0.001), H - 0.004))
        setmat(v, 2)
        bevel(bm, 0.0015, 2, verts=v)


def g_buffer(bm):
    v = prism(bm, rrect(0.026, 0.07, 0.004, 2), 0.022)
    bmesh.ops.translate(bm, vec=(0.015, 0, 0), verts=v)
    bevel(bm, 0.002, 2, verts=v)
    v = box(bm, 0.008, 0.074, 0.012, (0.0, 0, 0.016))
    setmat(v, 2)
    bevel(bm, 0.0015, 2, verts=v)
    for sy in (-1, 1):
        rot = Matrix.Rotation(R(-90), 4, 'Y')
        v = cyl(bm, 0.0045, 0.012, (-0.002, sy * 0.022, 0.022), seg=16, rot=rot)
        setmat(v, 1)
        v = cyl(bm, 0.0075, 0.003, (-0.014, sy * 0.022, 0.022), seg=20, rot=rot)
        setmat(v, 1)


def g_crane(bm):
    S, H = 0.25, 0.30
    for sy in (-1, 1):
        for sx in (-1, 1):
            v = slab(bm, (sx * 0.05, sy * S, 0.012), (sx * 0.02, sy * S, H - 0.03), 0.014, 0.014)
            bevel(bm, 0.0015, 2, verts=v)
        v = box(bm, 0.07, 0.016, 0.016, (0, sy * S, H - 0.046))
        bevel(bm, 0.0015, 2, verts=v)
        v = box(bm, 0.10, 0.012, 0.010, (0, sy * S, 0.07))
        bevel(bm, 0.0015, 2, verts=v)
        v = box(bm, 0.14, 0.026, 0.010, (0, sy * S, 0.008))
        setmat(v, 1)
        bevel(bm, 0.002, 2, verts=v)
        for sx in (-1, 1):
            w = cyl(bm, 0.006, 0.03, (sx * 0.05, sy * S + 0.015, 0.006), seg=16, rot=XROT)
            setmat(w, 1)
    for sx in (-1, 1):
        v = box(bm, 0.012, 2 * S + 0.04, 0.024, (sx * 0.022, 0, H - 0.024))
        bevel(bm, 0.0018, 2, verts=v)
    for sy in (-1, 1):
        v = box(bm, 0.07, 0.02, 0.03, (0, sy * (S + 0.012), H - 0.03))
        bevel(bm, 0.002, 2, verts=v)


def g_hoist(bm):
    v = box(bm, 0.07, 0.042, 0.02)
    bevel(bm, 0.002, 2, verts=v)
    for sx in (-1, 1):
        setmat(stick(bm, (sx * 0.008, 0, 0.0), (sx * 0.008, 0, -0.105), 0.0013, 8), 1)
    v = box(bm, 0.072, 0.026, 0.007, (0, 0, -0.112))
    bevel(bm, 0.0015, 2, verts=v)


def g_lamppost(bm):
    v = cyl(bm, 0.014, 0.005, seg=24)
    setmat(v, 1)
    bevel(bm, 0.0015, 2, verts=v)
    setmat(cyl(bm, 0.0038, 0.15, seg=12), 0)
    setmat(cyl(bm, 0.008, 0.006, (0, 0, 0.146), seg=16), 1)
    setmat(sphere(bm, 0.018, (0, 0, 0.168)), 2)
    v = cyl(bm, 0.0105, 0.006, (0, 0, 0.183), seg=24, r2=0.004)
    setmat(v, 1)


def g_magnifier(bm):
    v = ring(bm, 0.068, 0.084, 0.014, -0.007)
    bevel(bm, 0.0045, 3, verts=v)
    v2 = ring(bm, 0.0655, 0.0688, 0.009, -0.0045)
    setmat(v2, 1)
    v3 = cyl(bm, 0.0662, 0.0024, (0, 0, -0.0012), seg=64)
    setmat(v3, 2)
    d = Vector((math.cos(R(-40)), math.sin(R(-40)), 0))
    v4 = cyl(bm, 0.009, 0.022, at=d * 0.082, seg=24, rot=along(d))
    bevel(bm, 0.0015, 2, verts=v4)
    v5 = cyl(bm, 0.0105, 0.072, at=d * 0.103, seg=24, rot=along(d))
    setmat(v5, 1)
    bevel(bm, 0.0045, 3, verts=v5)
    facing(bm, bm.verts[:])


def g_star_only(bm, ro=0.048, ri=0.020, t=0.014):
    pts = []
    for i in range(10):
        a = R(90 + 36 * i)
        r = ro if i % 2 == 0 else ri
        pts.append((r * math.cos(a), r * math.sin(a)))
    v = prism(bm, pts, t, -t / 2)
    bevel(bm, 0.0035, 3, verts=v)
    return [x for x in bm.verts]


def g_giftbox(bm):
    v = box(bm, 0.056, 0.056, 0.044)
    bevel(bm, 0.0025, 2, verts=v)
    for sx, sy in ((0.0586, 0.012), (0.012, 0.0586)):
        r = box(bm, sx, sy, 0.0456, (0, 0, -0.0008))
        setmat(r, 1)
        bevel(bm, 0.0012, 2, verts=r)
    for s in (-1, 1):
        rot = Matrix.Rotation(R(s * 35), 4, 'Y')
        e = ellipsoid(bm, (0.014, 0.006, 0.009), (s * 0.010, 0, 0.051), rot=rot)
        setmat(e, 1)
    setmat(ellipsoid(bm, (0.006, 0.006, 0.005), (0, 0, 0.047)), 1)


def g_booth(bm):
    v = box(bm, 0.096, 0.08, 0.006)
    setmat(v, 1)
    bevel(bm, 0.002, 2, verts=v)
    v = prism(bm, rrect(0.086, 0.07, 0.006, 3), 0.082, 0.006)
    bevel(bm, 0.002, 2, verts=v)
    w = box(bm, 0.066, 0.004, 0.03, (0, -0.0345, 0.046))
    setmat(w, 2)
    for sx in (-1, 1):
        w = box(bm, 0.004, 0.05, 0.03, (sx * 0.0425, 0, 0.046))
        setmat(w, 2)
    v = prism(bm, rrect(0.104, 0.088, 0.008, 3), 0.012, 0.088)
    setmat(v, 1)
    bevel(bm, 0.0025, 2, verts=v)


def g_ticklamp(bm):
    setmat(cyl(bm, 0.0032, 0.022, seg=12), 2)
    hz = 0.044
    v = cyl(bm, 0.023, 0.012, (0, 0.006, hz), seg=48, rot=XROT)
    bevel(bm, 0.0025, 2, verts=v)
    # the tick: two glowing strokes standing just proud of the lamp's face
    a, b, c = Vector((-0.0115, -0.0075, hz + 0.0005)), Vector((-0.0035, -0.0075, hz - 0.0085)), Vector((0.0125, -0.0075, hz + 0.0105))
    for p, q in ((a, b), (b, c)):
        d = q - p
        ang = -math.atan2(d.z, d.x)
        mx = (Matrix.Translation((p + q) / 2) @ Matrix.Rotation(ang, 4, 'Y')
              @ Matrix.Diagonal((d.length + 0.005, 0.004, 0.0052, 1)))
        s = bmesh.ops.create_cube(bm, size=1.0, matrix=mx)['verts']
        setmat(s, 1)
        bevel(bm, 0.0012, 2, verts=s)


def g_gantry(bm):
    for sy in (-1, 1):
        v = box(bm, 0.022, 0.022, 0.204, (0, sy * 0.125, 0.006))
        bevel(bm, 0.002, 2, verts=v)
        v = box(bm, 0.044, 0.044, 0.008, (0, sy * 0.125, 0))
        setmat(v, 1)
        bevel(bm, 0.002, 2, verts=v)
    v = box(bm, 0.034, 0.294, 0.036, (0, 0, 0.198))
    bevel(bm, 0.0025, 2, verts=v)
    for i in range(5):
        y = -0.08 + 0.04 * i
        lamp = cyl(bm, 0.0072, 0.005, (0.016, y, 0.216), seg=24, rot=Matrix.Rotation(R(90), 4, 'Y'))
        setmat(lamp, 2)
        bevel(bm, 0.001, 2, verts=lamp)
        hood = box(bm, 0.008, 0.02, 0.003, (0.021, y, 0.2265))
        setmat(hood, 1)


def g_scan(bm):
    """A faint sheet of light under the gantry: its opacity in the 'shade' attribute, strongest near the beam."""
    ny, nz, Y, Z = 12, 10, 0.112, 0.196
    lay = bm.verts.layers.float_color.new('shade')   # before the vertices: adding a layer invalidates them
    G = [[bm.verts.new((0.0, -Y + 2 * Y * i / ny, Z * j / nz)) for j in range(nz + 1)] for i in range(ny + 1)]
    for i in range(ny):
        for j in range(nz):
            bm.faces.new((G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]))
    for i in range(ny + 1):
        for j in range(nz + 1):
            u, w = abs(2 * i / ny - 1), j / nz
            a = 0.30 * (w ** 1.6) * (1 - u ** 6)
            G[i][j][lay] = (a, a, a, 1.0)


def shape_a(n, bm):
    if n == 'Signal': g_signal(bm)
    elif n == 'BarrierPost': g_barrier_post(bm)
    elif n == 'BarrierArm': g_barrier_arm(bm)
    elif n == 'Canopy': g_canopy(bm)
    elif n == 'BufferStop': g_buffer(bm)
    elif n == 'Crane': g_crane(bm)
    elif n == 'Hoist': g_hoist(bm)
    elif n == 'LampPost': g_lamppost(bm)
    elif n == 'Magnifier': g_magnifier(bm)
    elif n == 'GiftBox': g_giftbox(bm)
    elif n == 'Booth': g_booth(bm)
    elif n == 'TickLamp': g_ticklamp(bm)
    elif n == 'Gantry': g_gantry(bm)
    elif n == 'Scan': g_scan(bm)


for n in SLOTS_A:
    if n == 'StarPole':
        continue
    bm = bmesh.new()
    shape_a(n, bm)
    to_mesh(bm, ME(n))

# the release marker: a pole with a gold star facing the front
bm = bmesh.new()
star = g_star_only(bm)
setmat(star, 2)
facing(bm, star)
bmesh.ops.translate(bm, vec=(0, 0, 0.346), verts=star)
v = cyl(bm, 0.016, 0.006, seg=32)
setmat(v, 1)
bevel(bm, 0.0015, 2, verts=v)
setmat(cyl(bm, 0.0045, 0.30, seg=16), 0)
setmat(sphere(bm, 0.006, (0, 0, 0.30)), 0)
to_mesh(bm, ME('StarPole'))

show(bpy.data.scenes['00-kit-more'], 2.2)
print('set A shapes done')
