# Mainline dioramas: shared measures and helpers. build.py runs this before every step.
import bpy, bmesh, math
from mathutils import Vector, Matrix


def R(d):
    return math.radians(d)

OUT = '/Users/IVANL/GitLearn/art/3d/'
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
