# Mainline dioramas: shared measures and helpers. build.py runs this before every step.
import os
import bpy, bmesh, math
from mathutils import Vector, Matrix


def R(d):
    return math.radians(d)

OUT = os.path.expanduser('~/GitLearn/art/3d/')
SCENES = ['01-three-areas', '02-commits', '03-branch', '04-merge', '05-remote', '06-network', '00-kit']

# Measures in metres: a tabletop toy diorama.
PT = 0.08          # plinth height (its top)
ST = 0.032         # station height: crates and pins stand on it
CH = 0.05          # crate height
TZ = PT + 0.005    # track centre (bar 36 x 10 mm)
EL, AZ = R(35), R(30)   # one camera angle for every diorama: 35 deg up, 30 deg right of front
VIEWDIR = Vector((math.sin(AZ) * math.cos(EL), -math.cos(AZ) * math.cos(EL), math.sin(EL)))

PAL = {'Blue': '0057b8', 'Green': '00a651', 'Red': 'e4002b', 'Teal': '00a0b0', 'Magenta': 'e4007c',
       'Amber': 'f39200', 'Ink': '14161a', 'White': 'ffffff', 'Top': 'eceef1', 'Side': '5b6670'}
CLAY = 'bfbfbf'


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def M(n):
    return bpy.data.materials['M ' + n]


def ME(n):
    return bpy.data.meshes['KIT ' + n]


def rrect(w, d, r, n=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90),
                       (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(n + 1):
            a = R(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def faces_of(verts):
    return list({f for v in verts for f in v.link_faces})


def setmat(verts, k):
    for f in faces_of(verts):
        f.material_index = k


def box(bm, sx, sy, sz, at=(0, 0, 0)):
    r = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=r['verts'])
    bmesh.ops.translate(bm, vec=Vector(at) + Vector((0, 0, sz / 2)), verts=r['verts'])
    return r['verts']


def cyl(bm, rad, h, at=(0, 0, 0), seg=48, r2=None, rot=None):
    mx = Matrix.Translation(Vector(at)) @ (rot if rot else Matrix()) @ Matrix.Translation((0, 0, h / 2))
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=rad,
                              radius2=rad if r2 is None else r2, depth=h, matrix=mx)
    return r['verts']


def sphere(bm, rad, at):
    r = bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=rad)
    bmesh.ops.translate(bm, vec=Vector(at), verts=r['verts'])
    return r['verts']


def prism(bm, pts, h, z=0.0):
    b = [bm.verts.new((x, y, z)) for x, y in pts]
    t = [bm.verts.new((x, y, z + h)) for x, y in pts]
    bm.faces.new(b[::-1])
    bm.faces.new(t)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((b[i], b[j], t[j], t[i]))
    return b + t


def ring(bm, r0, r1, h, z=0.0, n=64):
    L = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), zz))
          for i in range(n)] for r, zz in ((r1, z), (r1, z + h), (r0, z + h), (r0, z))]
    for k in range(4):
        A, B = L[k], L[(k + 1) % 4]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((A[i], A[j], B[j], B[i]))
    return [v for l in L for v in l]


def bevel(bm, off, seg=3, ang=50, verts=None):
    pool = faces_of(verts) if verts else bm.faces
    es = list({e for f in pool for e in f.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > R(ang)})
    if es:
        bmesh.ops.bevel(bm, geom=es, offset=off, segments=seg, profile=0.5, affect='EDGES',
                        clamp_overlap=True, material=-1)


def to_mesh(bm, me, ang=40):
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=R(ang))
    me.update()
    return me


def put(co, name, data, loc=(0, 0, 0), rz=0.0, mats=None, rot=None, parent=None):
    ob = bpy.data.objects.new(name, data)
    co.objects.link(ob)
    if parent:
        ob.parent = parent
    ob.location = loc
    ob.rotation_euler = rot if rot else (0, 0, rz)
    for i, m in (mats or {}).items():
        sl = ob.material_slots[i]
        sl.link = 'OBJECT'
        sl.material = M(m)
    return ob


def bez(p0, p1, p2, p3, n=16):
    out = []
    for i in range(n + 1):
        t = i / n
        w = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
        out.append(tuple(w[0] * p0[k] + w[1] * p1[k] + w[2] * p2[k] + w[3] * p3[k] for k in range(len(p0))))
    return out


def track(co, name, pts, mat, z=TZ):
    """A rounded flat bar along pts ((x, y) at height z, or (x, y, z)), with round caps."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.twist_mode = 'Z_UP'
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    P = [(q[0], q[1], q[2] if len(q) > 2 else z) for q in pts]
    for p, q in zip(sp.points, P):
        p.co = (q[0], q[1], q[2], 1.0)
    cu.bevel_mode = 'OBJECT'
    cu.bevel_object = bpy.data.objects['KIT TrackProfile']
    cu.use_fill_caps = True
    cu.materials.append(M(mat))
    ob = put(co, name, cu)
    for k, q in ((1, P[0]), (2, P[-1])):
        put(co, f'{name} cap {k}', ME('TrackCap'), (q[0], q[1], q[2] - 0.005), mats={0: mat})
    return ob


def bounds(sc):
    sc.view_layers[0].update()
    pts = [ob.matrix_world @ Vector(c) for ob in sc.objects
           if ob.type in ('MESH', 'CURVE') and not ob.name.startswith('ML ') for c in ob.bound_box]
    lo = Vector([min(v[i] for v in pts) for i in range(3)])
    hi = Vector([max(v[i] for v in pts) for i in range(3)])
    return lo, hi


def show(sc, k=3.0):
    """Show the scene in the live viewport, framed from the cameras' angle."""
    win = bpy.context.window
    if win is None:  # headless run: nothing to show
        return
    win.scene = sc
    lo, hi = bounds(sc)
    for a in win.screen.areas:
        if a.type == 'VIEW_3D':
            sp = a.spaces.active
            sp.shading.type = 'MATERIAL'
            sp.shading.use_scene_lights = sc.world is not None
            sp.shading.use_scene_world = sc.world is not None
            sp.lens = 85
            sp.clip_start = 0.01
            sp.overlay.show_floor = False
            sp.overlay.show_axis_x = False
            sp.overlay.show_axis_y = False
            r3 = sp.region_3d
            r3.view_perspective = 'PERSP'
            r3.view_location = (lo + hi) / 2
            r3.view_rotation = VIEWDIR.to_track_quat('Z', 'Y')
            r3.view_distance = (hi - lo).length / 2 * k


# ---- diorama helpers (used by every set) ----
def scene(name):
    sc = bpy.data.scenes.new(name)
    co = bpy.data.collections.new(name)
    sc.collection.children.link(co)
    return sc, co


def plinth(name, w, d, h, r=0.07):
    bm = bmesh.new()
    prism(bm, rrect(w, d, r), h)
    bm.normal_update()
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.9 else 1
    es = [e for e in bm.edges if min(v.co.z for v in e.verts) > h - 1e-6 and e.calc_face_angle(0) > R(60)]
    bmesh.ops.bevel(bm, geom=es, offset=0.008, segments=4, profile=0.5, affect='EDGES', clamp_overlap=True, material=0)
    me = bpy.data.meshes.new(name)
    me.materials.append(M('Top'))
    me.materials.append(M('Side'))
    return to_mesh(bm, me)


def stations(co, p, pts, z=PT, crate=None):
    for i, (x, y) in enumerate(pts):
        put(co, f'{p} Station {i + 1}', ME('Station'), (x, y, z))
        if crate:
            put(co, f'{p} Crate {i + 1}', ME('Crate'), (x, y, z + ST), mats={0: crate})


def head(co, p, x, y, zpin, zfloor=PT, k=1.0):
    put(co, p + ' HEAD pin', ME('Pin'), (x, y, zpin), rz=AZ)
    put(co, p + ' HEAD ring', ME('GlowRing'), (x, y, zfloor)).scale = (k, k, 1)
    put(co, p + ' HEAD halo', ME('Halo'), (x, y, zfloor)).scale = (k, k, 1)


def flag(co, name, x, y, colour, z=PT):
    put(co, name, ME('Flag'), (x, y, z), mats={1: colour})


def fit(sc, cam, margin=0.07, D=None):
    """Place the camera on VIEWDIR so the diorama fills the 16:10 frame, centred with lens shift."""
    sc.view_layers[0].update()
    pts = [ob.matrix_world @ Vector(c) for ob in sc.objects
           if ob.type in ('MESH', 'CURVE') and not ob.name.startswith('ML ') for c in ob.bound_box]
    lo = Vector([min(v[i] for v in pts) for i in range(3)])
    hi = Vector([max(v[i] for v in pts) for i in range(3)])
    c = (lo + hi) / 2
    f = -VIEWDIR
    r = f.cross(Vector((0, 0, 1))).normalized()
    u = r.cross(f)
    tx = 18 / 85
    ty = tx * 1000 / 1600
    fixed = D is not None
    D = D or 3.0
    for it in range(1 if fixed else 8):
        X = [(p - c).dot(r) / (D - (p - c).dot(VIEWDIR)) for p in pts]
        Y = [(p - c).dot(u) / (D - (p - c).dot(VIEWDIR)) for p in pts]
        hx, hy = (max(X) - min(X)) / 2, (max(Y) - min(Y)) / 2
        if not fixed:
            D *= max(hx / (tx * (1 - margin)), hy / (ty * (1 - margin)))
    X = [(p - c).dot(r) / (D - (p - c).dot(VIEWDIR)) for p in pts]
    Y = [(p - c).dot(u) / (D - (p - c).dot(VIEWDIR)) for p in pts]
    cd = cam.data
    cd.shift_x = (max(X) + min(X)) / 2 / (2 * tx)
    cd.shift_y = (max(Y) + min(Y)) / 2 / (2 * tx)
    cam.location = c + VIEWDIR * D
    cam.rotation_euler = VIEWDIR.to_track_quat('Z', 'Y').to_euler()
    return D


# ---- set A (BRIEF-2): ten more concept dioramas ----
SCENES_A = ['07-rebase', '08-conflict', '09-stash', '10-reset', '11-cherry-pick', '12-bisect', '13-tags',
            '14-pull-request', '15-fork', '16-ci']
RT = 0.17          # a raised plinth's top (the server in 05, both projects in 15)
PAL_A = {'Ghost': 'c3c9d1', 'Yellow': 'f6bd16', 'Gold': 'e9ae2c', 'LampGreen': '00a651', 'LampAmber': 'f39200',
         'LampOff': '2a2e35', 'Glass': 'ffffff', 'Scan': '00a651'}
LAMP_K = {'green': 2.5, 'amber': 1.2, 'scan': 3.0}   # emission strengths: lit, but still their colour


def ours_a(name):
    """True for anything set A builds (its scenes, objects, kit pieces, materials and cameras)."""
    return (name in SCENES_A or name[:3] in [s[:2] + ' ' for s in SCENES_A] or name.startswith('0K ')
            or name == '00-kit-more' or name in ['KIT ' + k for k in SLOTS_A] or name in ['M ' + m for m in PAL_A]
            or name in ['CAM ' + s for s in SCENES_A])


SLOTS_A = {'Signal': ['Ink', 'Side', 'LampOff', 'LampAmber'], 'BarrierPost': ['Side', 'Ink'],
           'BarrierArm': ['White', 'Amber', 'Ink'], 'Canopy': ['White', 'Side', 'Amber'],
           'BufferStop': ['Side', 'Ink', 'Amber'], 'Crane': ['Yellow', 'Ink'], 'Hoist': ['Yellow', 'Ink'],
           'LampPost': ['Side', 'Ink', 'LampGreen'], 'Magnifier': ['White', 'Ink', 'Glass'],
           'StarPole': ['Side', 'Ink', 'Gold'], 'GiftBox': ['Blue', 'Gold'], 'Booth': ['White', 'Side', 'Ink'],
           'TickLamp': ['Ink', 'LampGreen', 'Side'], 'Gantry': ['Side', 'Ink', 'LampGreen'], 'Scan': ['Scan']}


def wagon(co, name, x, y, z, rz=0.0, crate='Blue', kind='Crate', rot=None):
    """The kit wagon on a track (z = the track's top), optionally carrying a crate."""
    w = put(co, name, ME('Wagon'), (x, y, z), rz=rz, rot=rot)
    if crate:
        put(co, name + ' crate', ME(kind), (0, 0, 0.024), mats={0: crate}, parent=w)
    return w


def bezat(p0, p1, p2, p3, t):
    """Point and heading (radians) of a cubic Bezier at t."""
    w = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
    d = (3 * (1 - t) ** 2, 6 * (1 - t) * t, 3 * t * t)
    pt = tuple(w[0] * p0[k] + w[1] * p1[k] + w[2] * p2[k] + w[3] * p3[k] for k in range(2))
    dv = [d[0] * (p1[k] - p0[k]) + d[1] * (p2[k] - p1[k]) + d[2] * (p3[k] - p2[k]) for k in range(2)]
    return pt, math.atan2(dv[1], dv[0])


def ellipsoid(bm, radii, at, rot=None, u=24, v=12):
    mx = (Matrix.Translation(Vector(at)) @ (rot if rot else Matrix())
          @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1)))
    r = bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1.0, matrix=mx)
    return r['verts']


def along(d):
    """A rotation that turns +Z into direction d."""
    return Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4()


def stick(bm, a, b, r, seg=12):
    """A round rod from point a to point b."""
    a, b = Vector(a), Vector(b)
    return cyl(bm, r, (b - a).length, at=a, seg=seg, rot=along(b - a))


def slab(bm, a, b, w, t):
    """A flat bar from a to b (in a vertical plane), w wide across, t thick."""
    a, b = Vector(a), Vector(b)
    d = b - a
    side = d.cross(Vector((0, 0, 1)))
    if side.length < 1e-6:
        side = Vector((1, 0, 0))
    side.normalize()
    dn = d.normalized()
    up = side.cross(dn)
    mx = Matrix.Identity(4)
    for k in range(3):
        mx[k][0] = dn[k]
        mx[k][1] = side[k]
        mx[k][2] = up[k]
    mx = Matrix.Translation((a + b) / 2) @ mx @ Matrix.Diagonal((d.length, w, t, 1))
    return bmesh.ops.create_cube(bm, size=1.0, matrix=mx)['verts']


def ghost(ob):
    """The game's unreachable look: every slot pale and see-through, and no shadow."""
    for sl in ob.material_slots:
        sl.link = 'OBJECT'
        sl.material = M('Ghost')
    ob.visible_shadow = False
    return ob


def studio(sc, name, w=1600, h=1000, samples=160):
    """Link the shared studio and world, and set the render the same way as the first six."""
    sc.world = bpy.data.worlds['ML World']
    if bpy.data.collections['ML Studio'].name not in [c.name for c in sc.collection.children]:
        sc.collection.children.link(bpy.data.collections['ML Studio'])
    r = sc.render
    r.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.denoising_use_gpu = True
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    r.filepath = OUT + 'renders/' + name + '.png'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'


# ---- set C (BRIEF-2): badge medals ----
BADGES = {'first': '0057b8', 'basics': '0057b8', 'branches': '00a651', 'rewrite': '8e3fa8', 'undo': 'f39200',
          'pro': '7a5c3e', 'remote': '00a0b0', 'github': 'e4007c', 'perfect': 'e4002b', 'quiz': '14161a',
          'streak': '14161a', 'yard': '5b6670', 'night': '2b3a8f', 'all': 'e4002b', 'locked': 'd9dde2'}
SCENES_C = ['badge-' + b for b in BADGES]
PAL_C = {'MedalGold': 'e9ae2c', 'LockRim': 'c4cad1', 'LockMark': 'f4f5f7'}
ZC = 0.3           # a medal's centre height: well above the shadow catcher, which stays out of the camera's sight
FZ = 0.0175        # the enamel's face, in a medal's own space (x right, y up, z out of the face)


def ours_c(name):
    """True for anything set C builds."""
    return (name in SCENES_C or name.startswith('B ') or name in ['CAM ' + s for s in SCENES_C]
            or name == 'KIT Coin' or name.startswith('M Enamel ') or name in ['M ' + m for m in PAL_C])
