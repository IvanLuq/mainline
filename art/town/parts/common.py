# Mainline City: shared helpers for Blender (after plan.py). Adapted from art/3d/parts/common.py.
# Everything this build makes is named 'Town …' (and the scene 'Mainline City'), so a rebuild removes only its own data.
import os
import bpy, bmesh, math
from mathutils import Vector, Matrix

OUT = os.path.expanduser('~/GitLearn/art/town/')
SCENE = 'Mainline City'
P = plan()


def R(d):
    return math.radians(d)


EL, AZ = R(35), R(30)   # the dioramas' camera: 35 deg up, 30 deg right of front, 85 mm
VIEWDIR = Vector((math.sin(AZ) * math.cos(EL), -math.cos(AZ) * math.cos(EL), math.sin(EL)))

# palette: the game's, plus the neutral bodies, a calm teal-grey water and a muted tree green
PAL = {'Top': 'eceef1', 'Light': 'd6dadf', 'Side': '5b6670', 'White': 'ffffff', 'Ink': '14161a', 'Red': 'e4002b',
       'Blue': '0057b8', 'Green': '00a651', 'Purple': '8e3fa8', 'Amber': 'f39200', 'Brown': '7a5c3e',
       'Teal': '00a0b0', 'Magenta': 'e4007c', 'Water': '7d9ea3', 'Tree': '6f9469', 'TreeDark': '587a55',
       'Glass': 'cfdde0'}
CLAY = 'bfbfbf'


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def M(n):
    return bpy.data.materials['Town ' + n]


def rrect(w, d, r, n=6):
    r = max(1e-4, min(r, w / 2 - 1e-4, d / 2 - 1e-4))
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
    return verts


def box(bm, sx, sy, sz, at=(0, 0, 0)):
    r = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=r['verts'])
    bmesh.ops.translate(bm, vec=Vector(at) + Vector((0, 0, sz / 2)), verts=r['verts'])
    return r['verts']


def cyl(bm, rad, h, at=(0, 0, 0), seg=32, r2=None, rot=None):
    mx = Matrix.Translation(Vector(at)) @ (rot if rot else Matrix()) @ Matrix.Translation((0, 0, h / 2))
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=rad,
                              radius2=rad if r2 is None else r2, depth=h, matrix=mx)
    return r['verts']


def sphere(bm, rad, at, sz=1.0, seg=24):
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(8, seg // 2), radius=rad)
    if sz != 1.0:
        bmesh.ops.scale(bm, vec=(1, 1, sz), verts=r['verts'])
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


def ring(bm, r0, r1, h, z=0.0, n=64, a0=0.0, a1=2 * math.pi):
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    m = n if full else n + 1
    L = [[bm.verts.new((r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n), zz))
          for i in range(m)] for r, zz in ((r1, z), (r1, z + h), (r0, z + h), (r0, z))]
    for k in range(4):
        A, B = L[k], L[(k + 1) % 4]
        for i in range(n):
            j = (i + 1) % m
            bm.faces.new((A[i], A[j], B[j], B[i]))
    if not full:
        bm.faces.new([L[k][0] for k in range(4)][::-1])
        bm.faces.new([L[k][-1] for k in range(4)])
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


def put(co, name, data, loc=(0, 0, 0), rz=0.0, rot=None, parent=None):
    ob = bpy.data.objects.new(name, data)
    co.objects.link(ob)
    if parent:
        ob.parent = parent
    ob.location = loc
    ob.rotation_euler = rot if rot else (0, 0, rz)
    return ob


def coll(name, parent):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in parent.children:
        parent.children.link(c)
    return c


def town():
    return bpy.data.scenes[SCENE]


def lot_of(lid):
    return next(L for L in P['lots'] if L['id'] == lid)


def lot_xy(L):
    """Lot size in world x, y (the lot's 'along' follows its track)."""
    a, c = L['size']
    return (a, c) if abs(math.cos(L['ang'])) > 0.5 else (c, a)


def bounds(objs):
    pts = [ob.matrix_world @ Vector(c) for ob in objs if ob.type in ('MESH', 'CURVE') for c in ob.bound_box]
    lo = Vector([min(v[i] for v in pts) for i in range(3)])
    hi = Vector([max(v[i] for v in pts) for i in range(3)])
    return lo, hi


def show(objs=None, k=2.4, sc=None):
    """Show the town in the live viewport, framed on objs (all of it when None) from the cameras' angle."""
    win = bpy.context.window
    if win is None:  # headless run: nothing to show
        return
    sc = sc or town()
    win.scene = sc
    sc.view_layers[0].update()
    objs = [o for o in (objs or sc.objects) if o.type in ('MESH', 'CURVE') and not o.name.startswith('Town Studio')]
    lo, hi = bounds(objs)
    for a in win.screen.areas:
        if a.type == 'VIEW_3D':
            sp = a.spaces.active
            sp.shading.type = 'MATERIAL'
            sp.shading.use_scene_lights = sc.world is not None
            sp.shading.use_scene_world = sc.world is not None
            sp.lens = 85
            sp.clip_start = 0.01
            sp.clip_end = 200
            sp.overlay.show_floor = False
            sp.overlay.show_axis_x = False
            sp.overlay.show_axis_y = False
            r3 = sp.region_3d
            r3.view_perspective = 'PERSP'
            r3.view_location = (lo + hi) / 2
            r3.view_rotation = VIEWDIR.to_track_quat('Z', 'Y')
            r3.view_distance = max((hi - lo).length / 2 * k, 0.6)
