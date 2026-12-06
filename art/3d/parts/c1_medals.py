# Set C, step 1, medals: one coin per badge (a raised gold rim round an enamel face), standing up to face the
# camera, and in its middle a small raised symbol made from the kit's shapes, in white or gold. New materials
# start in clay; step 2 gives them their colours. Each medal's parts are children of its coin and placed in the
# coin's own space: x right, y up, z out of the face towards the camera (FZ is the enamel's face).

# ---- start from nothing (only what this set made) ----
win = bpy.context.window
if win and win.scene.name in SCENES_C:
    win.scene = bpy.data.scenes['00-kit']
for blocks in (bpy.data.objects, bpy.data.scenes, bpy.data.collections, bpy.data.meshes, bpy.data.curves,
               bpy.data.materials, bpy.data.cameras):
    for b in list(blocks):
        if ours_c(b.name):
            blocks.remove(b)

for n in list(PAL_C) + ['Enamel ' + b for b in BADGES]:
    m = bpy.data.materials.new('M ' + n)
    bsdf = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = lin(CLAY)
    bsdf.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = lin(CLAY)


# ---- shapes ----
def lathe(bm, prof, n=128):
    """Turn a profile of (r, z) points, from the axis back to the axis, into a closed solid."""
    rings = []
    for r, z in prof:
        if r < 1e-9:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z))
                          for i in range(n)])
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(A) == 1:
                bm.faces.new((A[0], B[j], B[i]))
            elif len(B) == 1:
                bm.faces.new((A[i], A[j], B[0]))
            else:
                bm.faces.new((A[i], A[j], B[j], B[i]))
    vs = [v for rg in rings for v in rg]
    bmesh.ops.recalc_face_normals(bm, faces=faces_of(vs))
    return vs


def solid(bm, pts, t, z, bev, k=0):
    """A flat piece in the face's plane: the outline pts, t thick from z, edges rounded."""
    v = prism(bm, pts, t, z)
    bmesh.ops.recalc_face_normals(bm, faces=faces_of(v))
    setmat(v, k)
    if bev:
        bevel(bm, bev, 3, verts=v)
    return v


def torus(bm, Rm, r, z, bands=None, nu=96, nv=24):
    V = [[bm.verts.new(((Rm + r * math.cos(2 * math.pi * j / nv)) * math.cos(2 * math.pi * i / nu),
                        (Rm + r * math.cos(2 * math.pi * j / nv)) * math.sin(2 * math.pi * i / nu),
                        z + r * math.sin(2 * math.pi * j / nv))) for j in range(nv)] for i in range(nu)]
    fs = []
    for i in range(nu):
        for j in range(nv):
            f = bm.faces.new((V[i][j], V[(i + 1) % nu][j], V[(i + 1) % nu][(j + 1) % nv], V[i][(j + 1) % nv]))
            a = math.degrees(2 * math.pi * (i + 0.5) / nu)
            if bands and min(abs((a - c + 180) % 360 - 180) for c in bands) < 12:
                f.material_index = 1
            fs.append(f)
    bmesh.ops.recalc_face_normals(bm, faces=fs)


def star_pts(ro, ri, cx=0.0, cy=0.0):
    return [(cx + (ro if i % 2 == 0 else ri) * math.cos(R(90 + 36 * i)),
             cy + (ro if i % 2 == 0 else ri) * math.sin(R(90 + 36 * i))) for i in range(10)]


def norm_a(a):
    while a < 0:
        a += 2 * math.pi
    while a >= 2 * math.pi:
        a -= 2 * math.pi
    return a


def crescent_pts(R1, c2, R2, n=48):
    """The outline of a disc of radius R1 at the origin with a disc of radius R2 at c2 taken out of it."""
    d = math.hypot(c2[0], c2[1])
    phi = math.atan2(c2[1], c2[0])
    al = math.acos((R1 * R1 + d * d - R2 * R2) / (2 * R1 * d))
    a0, a1 = phi + al, phi - al + 2 * math.pi
    pts = [(R1 * math.cos(a0 + (a1 - a0) * k / n), R1 * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]
    pe, ps = pts[-1], pts[0]
    te = math.atan2(pe[1] - c2[1], pe[0] - c2[0])
    ts = math.atan2(ps[1] - c2[1], ps[0] - c2[0])
    psi = math.atan2(-c2[1], -c2[0])
    sweep = norm_a(ts - te)
    sgn = 1.0
    if norm_a(psi - te) > sweep:
        sweep, sgn = 2 * math.pi - sweep, -1.0
    for k in range(1, n):
        t = te + sgn * sweep * k / n
        pts.append((c2[0] + R2 * math.cos(t), c2[1] + R2 * math.sin(t)))
    return pts


def mesh(name, bm, mats):
    me = bpy.data.meshes.new(name)
    for m in mats:
        me.materials.append(M(m))
    return to_mesh(bm, me)


# ---- the coin: a turned gold body with a raised, rounded rim; the enamel fills the face inside it ----
PROF = [(0, 0), (0.141, 0), (0.1465, 0.0012), (0.1492, 0.004), (0.150, 0.008), (0.150, 0.017), (0.1492, 0.021),
        (0.1465, 0.0238), (0.1415, 0.0252), (0.135, 0.0256), (0.1288, 0.0249), (0.1248, 0.0232), (0.1228, 0.0205),
        (0.1222, 0.017), (0.1215, 0.0155), (0, 0.0155)]
bm = bmesh.new()
lathe(bm, PROF)
setmat(cyl(bm, 0.1216, FZ - 0.015, (0, 0, 0.015), seg=128), 1)
coin_me = bpy.data.meshes.new('KIT Coin')
coin_me.materials.append(M('MedalGold'))
coin_me.materials.append(M('Enamel first'))
to_mesh(bm, coin_me)
coin_me.use_fake_user = True


def natural(theta=0.0, roll=0.0):
    """A kit piece the way it stands in the dioramas (up is up, its front to the camera), turned theta about
    the up axis and rolled about the camera's axis."""
    return (R(-90), R(theta), R(roll))


def part(co, coin, name, data, loc, rot=(0, 0, 0), scale=(1, 1, 1), mat='White', mats=None):
    ob = put(co, name, data, loc, rot=rot, parent=coin)
    ob.scale = scale
    mm = mats if mats else {}
    for k, sl in enumerate(ob.material_slots):
        sl.link = 'OBJECT'
        sl.material = M(mm[k] if k in mm else mat)
    return ob


def puck(co, coin, name, x, y, s, depth=0.55, mat='White'):
    """A station puck facing out of the medal: a ring, the map's station."""
    return part(co, coin, name, ME('Station'), (x, y, FZ - 0.004), scale=(s, s, s * depth), mat=mat)


def tube(co, coin, name, pts, r, z, mat='White', flat=1.0):
    """A round rod along pts in the face's plane; flat < 1 presses it into a low bar, like the dioramas' track."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (q[0], q[1], z / flat, 1.0)
    cu.bevel_mode = 'ROUND'
    cu.bevel_depth = r
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    cu.materials.append(M(mat))
    ob = put(co, name, cu, parent=coin)
    ob.scale.z = flat
    return ob


def centre(sc, coin, obs, dx=0.0, dy=0.0):
    """Move a symbol's parts together so its outline is centred on the face."""
    sc.view_layers[0].update()
    inv = coin.matrix_world.inverted()
    pts = [inv @ (o.matrix_world @ Vector(c)) for o in obs for c in o.bound_box]
    cx = (min(p.x for p in pts) + max(p.x for p in pts)) / 2
    cy = (min(p.y for p in pts) + max(p.y for p in pts)) / 2
    for o in obs:
        if o.parent == coin:
            o.location.x += dx - cx
            o.location.y += dy - cy


# ---- one scene per medal ----
for bid in BADGES:
    sc, co = scene('badge-' + bid)
    coin = put(co, f'B {bid} Coin', coin_me, (0, 0, ZC), rot=(R(90), 0, 0))
    for k, m in enumerate(('LockRim' if bid == 'locked' else 'MedalGold', 'Enamel ' + bid)):
        sl = coin.material_slots[k]
        sl.link = 'OBJECT'
        sl.material = M(m)
    p = f'B {bid} '
    if bid == 'first':
        puck(co, coin, p + 'Station', 0, 0, 1.05, 0.6)
    if bid == 'basics':
        part(co, coin, p + 'Crate', ME('Crate'), (0, -0.047, FZ + 0.012), natural(22), (1.55, 0.55, 1.55))
    if bid == 'branches':
        tube(co, coin, p + 'Track stem', [(0, -0.072), (0, -0.012)], 0.0085, FZ + 0.002, flat=0.6)
        for sx in (-1, 1):
            tube(co, coin, p + f'Track {sx}', bez((0, -0.012), (0, 0.018), (0.048 * sx, 0.022), (0.048 * sx, 0.058)),
                 0.0085, FZ + 0.002, flat=0.6)
        for k, (x, y) in enumerate(((0, -0.072), (-0.048, 0.058), (0.048, 0.058))):
            puck(co, coin, p + f'Station {k + 1}', x, y, 0.36, 0.5)
    if bid == 'rewrite':
        tube(co, coin, p + 'Track', [(-0.088, 0), (0.088, 0)], 0.0075, FZ + 0.0015, flat=0.6)
        for k, x in enumerate((-0.088, 0.088)):
            puck(co, coin, p + f'Station {k + 1}', x, 0, 0.34, 0.5)
        bm = bmesh.new()
        P = Vector((-0.012, 0.0))
        for side, ang, z0 in ((-1, -22, FZ + 0.0105), (1, 22, FZ + 0.0145)):
            u = Vector((math.cos(R(ang)), math.sin(R(ang))))
            n = Vector((-u.y, u.x)) * side            # the blade's back, away from the other blade
            blade = [P - u * 0.012 + n * 0.0055, P + u * 0.012 + n * 0.0068, P + u * 0.045 + n * 0.0055,
                     P + u * 0.072 + n * 0.0020, P + u * 0.080, P + u * 0.072 - n * 0.0012, P - u * 0.012 - n * 0.0035]
            solid(bm, [tuple(q) for q in blade], 0.004, z0, 0.0012)
            C = P - u * 0.05
            shank = [P - u * 0.008 + n * 0.0034, C + u * 0.012 + n * 0.0034, C + u * 0.012 - n * 0.0034,
                     P - u * 0.008 - n * 0.0034]
            solid(bm, [tuple(q) for q in shank], 0.004, z0, 0.001)
            v = ring(bm, 0.0085, 0.0145, 0.004, z0)
            bmesh.ops.translate(bm, vec=(C.x, C.y, 0), verts=v)
            bevel(bm, 0.0013, 2, verts=v)
        v = cyl(bm, 0.0042, 0.011, (P.x, P.y, FZ + 0.0105), seg=24)
        bevel(bm, 0.0012, 2, verts=v)
        part(co, coin, p + 'Scissors', mesh(p + 'Scissors', bm, ['White']), (0, 0, 0))
    if bid == 'undo':
        bm = bmesh.new()
        torus(bm, 0.054, 0.0165, FZ + 0.004, bands=(45, 135, 225, 315))
        part(co, coin, p + 'Lifebuoy', mesh(p + 'Lifebuoy', bm, ['White', 'Amber']), (0, 0, 0),
             mats={0: 'White', 1: 'Amber'})
    if bid == 'pro':
        part(co, coin, p + 'Magnifier', ME('Magnifier'), (0, 0, FZ + 0.006), natural(), (0.62, 0.62, 0.62),
             mats={0: 'White', 1: 'White', 2: 'Glass'})
    if bid == 'remote':
        tube(co, coin, p + 'Ramp', [(-0.09, -0.055), (-0.06, -0.055), (0.05, -0.005), (0.09, -0.005)], 0.0075,
             FZ + 0.0015, flat=0.6)
        for k, (x, y) in enumerate(((-0.09, -0.055), (0.09, -0.005))):
            puck(co, coin, p + f'Station {k + 1}', x, y, 0.34, 0.5)
        a = math.atan2(0.05, 0.11)
        w = part(co, coin, p + 'Wagon', ME('Wagon'),
                 (-0.005 - 0.0075 * math.sin(a), -0.03 + 0.0075 * math.cos(a), FZ + 0.012),
                 natural(0, math.degrees(a)), (1.25, 0.6, 1.25))
        cr = put(co, p + 'Wagon crate', ME('Crate'), (0, 0, 0.024), parent=w)
        cr.scale = (0.8, 0.8, 0.8)
        cr.material_slots[0].link = 'OBJECT'
        cr.material_slots[0].material = M('White')
    if bid == 'github':
        tube(co, coin, p + 'Track', [(-0.056, -0.032), (0.056, 0.032)], 0.0095, FZ + 0.0015, flat=0.6)
        for k, (x, y) in enumerate(((-0.056, -0.032), (0.056, 0.032))):
            puck(co, coin, p + f'Station {k + 1}', x, y, 0.5, 0.5)
    if bid == 'perfect':
        bm = bmesh.new()
        for cx, cy, ro in ((-0.072, -0.004, 0.031), (0, 0.011, 0.040), (0.072, -0.004, 0.031)):
            solid(bm, star_pts(ro, ro * 0.42, cx, cy), 0.010, FZ - 0.002, 0.0028)
        part(co, coin, p + 'Stars', mesh(p + 'Stars', bm, ['MedalGold']), (0, 0, 0), mat='MedalGold')
    if bid == 'quiz':
        bm = bmesh.new()
        solid(bm, [(0.016, 0.074), (-0.038, -0.004), (-0.004, -0.004), (-0.020, -0.074), (0.040, 0.010),
                   (0.006, 0.010)], 0.011, FZ - 0.002, 0.0028)
        part(co, coin, p + 'Bolt', mesh(p + 'Bolt', bm, ['MedalGold']), (0, 0, 0), mat='MedalGold')
    if bid == 'streak':
        bm = bmesh.new()
        v = ring(bm, 0.050, 0.062, 0.012, FZ - 0.002)
        bevel(bm, 0.003, 3, verts=v)
        v = ring(bm, 0.043, 0.0505, 0.008, FZ - 0.002)
        bevel(bm, 0.0015, 2, verts=v)
        v = cyl(bm, 0.0135, 0.015, (0, 0, FZ - 0.002), seg=48)
        bevel(bm, 0.002, 2, verts=v)
        v = cyl(bm, 0.0065, 0.0175, (0, 0, FZ - 0.002), seg=32)
        bevel(bm, 0.0015, 2, verts=v)
        for k in range(6):
            a = R(90 + 60 * k)
            stick(bm, (0.012 * math.cos(a), 0.012 * math.sin(a), FZ + 0.004),
                  (0.046 * math.cos(a), 0.046 * math.sin(a), FZ + 0.004), 0.0042)
        part(co, coin, p + 'Wheel', mesh(p + 'Wheel', bm, ['White']), (0, 0, 0))
    if bid == 'yard':
        part(co, coin, p + 'Crate 1', ME('Crate'), (0, -0.08, FZ + 0.010), natural(14), (1.3, 0.5, 1.3))
        part(co, coin, p + 'Crate 2', ME('Crate'), (0.008, -0.002, FZ + 0.010), natural(-12), (1.3, 0.5, 1.3))
    if bid == 'night':
        bm = bmesh.new()
        solid(bm, crescent_pts(0.062, (0.034, 0.022), 0.054), 0.011, FZ - 0.002, 0.0028)
        part(co, coin, p + 'Moon', mesh(p + 'Moon', bm, ['MedalGold']), (0, 0, 0), mat='MedalGold')
    if bid == 'all':
        part(co, coin, p + 'Pin', ME('Pin'), (0, -0.062, FZ + 0.010), natural(), (0.82, 0.5, 0.82),
             mats={0: 'White', 1: 'Red'})
    if bid == 'locked':
        bm = bmesh.new()
        solid(bm, [(x, y - 0.016) for x, y in rrect(0.070, 0.056, 0.011, 6)], 0.022, FZ - 0.002, 0.003)
        v = cyl(bm, 0.0068, 0.0016, (0, -0.012, FZ + 0.0195), seg=32)
        setmat(v, 1)
        setmat(box(bm, 0.0052, 0.014, 0.0016, (0, -0.021, FZ + 0.0195)), 1)
        part(co, coin, p + 'Padlock', mesh(p + 'Padlock', bm, ['LockMark', 'Side']), (0, 0, 0),
             mats={0: 'LockMark', 1: 'Side'})
        arc = [(0.021 * math.cos(R(180 - 180 * k / 24)), 0.026 + 0.021 * math.sin(R(180 - 180 * k / 24)))
               for k in range(25)]
        tube(co, coin, p + 'Shackle', [(-0.021, 0.004)] + arc + [(0.021, 0.004)], 0.0062, FZ + 0.009,
             mat='LockMark')
    syms = [o for o in co.objects if o != coin]
    if syms and bid not in ('first', 'undo', 'streak'):
        centre(sc, coin, syms, dy=-0.004 if bid == 'all' else 0.0)
    print(bid, len(syms), 'parts')

show(bpy.data.scenes['badge-first'], k=2.2)
print('medals built')
