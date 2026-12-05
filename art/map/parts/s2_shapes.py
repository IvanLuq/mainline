# Step 2, shapes: the pieces' real forms (from art/3d/parts/s2_shapes.py: station, pin), sized to the brief.
# Every scene updates at once, because they share the kit meshes.


def g_station(bm):
    """White top, a ring a fifth of the radius wide in the line colour, the side in the line colour."""
    f = lathe(bm, [(SC, 0), (SR, 0), (SR, SH - 0.0015), (SC, SH - 0.0015)])
    for fs in f:
        for x in fs:
            x.material_index = 1
    bevel(bm, 0.003, 3)
    v = cyl(bm, SC + 0.0005, SH)
    bevel(bm, 0.0012, 2, verts=v)


def g_junction(bm):
    """The dioramas' station: white top, thick near-black ring and side, a thin white lip at the rim."""
    f = lathe(bm, [(JC, 0), (JR, 0), (JR, JH - 0.0015), (JR - JL, JH - 0.0015), (JC, JH - 0.0015)])
    for k, fs in enumerate(f):
        for x in fs:
            x.material_index = 0 if k == 2 else 1
    bm.normal_update()
    rim = [e for e in bm.edges if e.calc_face_angle(0) > R(50) and min(v.co.z for v in e.verts) > JH - 0.002
           and min(v.co.xy.length for v in e.verts) > JR - 1e-5]
    bmesh.ops.bevel(bm, geom=rim, offset=0.0025, segments=3, profile=0.5, affect='EDGES',
                    clamp_overlap=True, material=0)   # the lip rounds over the edge in white
    bevel(bm, 0.002, 3)
    v = cyl(bm, JC + 0.0005, JH)
    bevel(bm, 0.0012, 2, verts=v)


def g_pin(bm):
    """The dioramas' map pin, upright, its tip softly rounded at z = 0, its white eye facing the camera."""
    rt = 0.003
    d0 = ZC
    for it in range(4):   # the apex sits a little below 0 so the rounded tip touches 0
        be = math.asin(PR / d0)
        d0 = ZC + rt / math.sin(be) - rt
    th = math.pi / 2 - be
    pts = [(rt * math.sin(th * i / 8), rt - rt * math.cos(th * i / 8)) for i in range(9)]
    pts += [(PR * math.sin(th + (math.pi - th) * i / 32), ZC - PR * math.cos(th + (math.pi - th) * i / 32))
            for i in range(33)]
    vs = [bm.verts.new((r, 0, z)) for r, z in pts]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=64,
                   use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    rot = VIEWDIR.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    L = PR + 0.0015
    e = cyl(bm, 0.4 * PR, 2 * L, Vector((0, 0, ZC)) - VIEWDIR * L, seg=64, rot=rot)
    setmat(e, 1)
    bevel(bm, 0.0015, 2, verts=e)


def g_track(bm):
    box(bm, TGAP, TW, TT)
    bevel(bm, 0.004, 3)   # the dioramas' track profile: a flat bar with rounded edges


def g_shadow(bm, w, d, r, spread=SHADOW, a0=0.42, K=10):
    """A soft contact shadow: the base outline, then rings fading to nothing over `spread`."""
    lay = bm.verts.layers.float_color.new('shade')
    rings = []
    for k in range(K + 1):
        o = spread * k / K
        a = a0 * (1 - k / K) ** 2
        vs = [bm.verts.new((x, y, 0.0003)) for x, y in rrect(w + 2 * o, d + 2 * o, r + o, 16)]
        for v in vs:
            v[lay] = (a, a, a, 1.0)
        rings.append(vs)
    bm.faces.new(rings[0])
    n = len(rings[0])
    for k in range(K):
        A, B = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((A[i], B[i], B[j], A[j]))


def shape(n, bm):
    if n == 'Station': g_station(bm)
    elif n == 'Junction': g_junction(bm)
    elif n == 'Pin': g_pin(bm)
    elif n == 'Track': g_track(bm)
    elif n == 'ShadowStation': g_shadow(bm, 2 * SR, 2 * SR, SR)
    elif n == 'ShadowJunction': g_shadow(bm, 2 * JR, 2 * JR, JR)
    elif n == 'ShadowTrack': g_shadow(bm, TGAP, TW, TW / 2)


for n in ('Station', 'Junction', 'Pin', 'Track', 'ShadowStation', 'ShadowJunction', 'ShadowTrack'):
    bm = bmesh.new()
    shape(n, bm)
    to_mesh(bm, ME(n))

show(bpy.data.scenes['map-kit'])
print('shapes done')
