# Mainline map sprites: measures, palette and helpers. build.py runs this before every step.
# Copied from art/3d/parts/common.py (same kit, palette, helpers) and adapted to the map's sprite camera.
import os
import bpy, bmesh, math
from mathutils import Vector, Matrix


def R(d):
    return math.radians(d)


OUT = os.path.expanduser('~/GitLearn/art/map/')
SCENES = ['map-kit', 'stn', 'jct', 'pin', 'track-preview']

# One camera for every sprite: orthographic, from straight in front (azimuth 0), 60 deg above the ground,
# so a line running left to right stays horizontal and a station's top reads as an ellipse 0.87 tall.
EL = R(60)
VIEWDIR = Vector((0.0, -math.cos(EL), math.sin(EL)))   # from the anchor towards the camera
PX = 104 / 0.11            # render pixels per metre: the dioramas' station top (0.11 m) is 104 px

# Measures in metres: the dioramas' kit, sized to the brief's pixels.
SR = 0.055                         # station radius: top face 104 px (26 CSS px)
SH = 16 / PX / math.cos(EL)        # station height: its side shows 16 px
SC = SR * 0.8                      # white core; the coloured ring is a fifth of the radius
JR = 68 / PX                       # junction radius: top face 136 px (34 CSS px)
JH = 18 / PX / math.cos(EL)        # junction height: side 18 px
JL = 3 / PX                        # junction's thin white lip, 3 px
JC = JR * 0.68                     # junction's white core
PR = 52 / PX                       # pin head radius: 104 px across
ZC = (144 / PX - PR) / math.cos(EL)  # pin head centre height: the pin shows 144 px tall from tip to head top
TW, TT = 36 / PX, 0.010            # track bar: 36 px wide (9 CSS px), 10 mm tall like the dioramas'
TGAP = 464 / PX                    # track preview: stations 116 CSS px apart
SHADOW = 0.0135                    # contact shadow spread beyond the base (about 13 px)

PAL = {'White': 'ffffff', 'Ink': '14161a', 'Red': 'e4002b'}
LINES = ['0057b8', '00a651', '8e3fa8', 'f39200', '00a0b0', 'e4007c',
         '7a5c3e', '6d8a00', 'c8102e', '3d5afe', '5b6670', '9aa3ad']
CLAY = 'bfbfbf'


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def M(n):
    return bpy.data.materials['M ' + n]


def ME(n):
    return bpy.data.meshes['KIT ' + n]


def rrect(w, d, r, n=8):
    r = min(r, w / 2 - 1e-4, d / 2 - 1e-4)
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


def cyl(bm, rad, h, at=(0, 0, 0), seg=96, r2=None, rot=None):
    mx = Matrix.Translation(Vector(at)) @ (rot if rot else Matrix()) @ Matrix.Translation((0, 0, h / 2))
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=rad,
                              radius2=rad if r2 is None else r2, depth=h, matrix=mx)
    return r['verts']


def sphere(bm, rad, at):
    r = bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=rad)
    bmesh.ops.translate(bm, vec=Vector(at), verts=r['verts'])
    return r['verts']


def lathe(bm, prof, n=96):
    """Revolve a closed (r, z) outline about Z. Returns the faces of each outline segment."""
    rings = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z))
              for i in range(n)] for r, z in prof]
    out = []
    for k in range(len(prof)):
        A, B = rings[k], rings[(k + 1) % len(prof)]
        out.append([bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for i in range(n)])
    bmesh.ops.recalc_face_normals(bm, faces=[f for fs in out for f in fs])
    return out


def bevel(bm, off, seg=3, ang=50, verts=None, mat=-1):
    pool = faces_of(verts) if verts else bm.faces
    es = list({e for f in pool for e in f.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > R(ang)})
    if es:
        bmesh.ops.bevel(bm, geom=es, offset=off, segments=seg, profile=0.5, affect='EDGES',
                        clamp_overlap=True, material=mat)


def to_mesh(bm, me, ang=40):
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=R(ang))
    me.update()
    return me


def put(co, name, data, loc=(0, 0, 0), rz=0.0, mats=None):
    ob = bpy.data.objects.new(name, data)
    co.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (0, 0, rz)
    for i, m in (mats or {}).items():
        sl = ob.material_slots[i]
        sl.link = 'OBJECT'
        sl.material = M(m)
    return ob


def bounds(sc):
    sc.view_layers[0].update()
    pts = [ob.matrix_world @ Vector(c) for ob in sc.objects
           if ob.type in ('MESH', 'CURVE') and not ob.name.startswith('ML ') for c in ob.bound_box]
    lo = Vector([min(v[i] for v in pts) for i in range(3)])
    hi = Vector([max(v[i] for v in pts) for i in range(3)])
    return lo, hi


def show(sc, k=1.1):
    """Show the scene in the live viewport, from the sprite camera's angle (orthographic)."""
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
            sp.clip_start = 0.001
            sp.overlay.show_floor = False
            sp.overlay.show_axis_x = False
            sp.overlay.show_axis_y = False
            r3 = sp.region_3d
            r3.view_perspective = 'ORTHO'
            r3.view_location = (lo + hi) / 2
            r3.view_rotation = VIEWDIR.to_track_quat('Z', 'Y')
            r3.view_distance = (hi - lo).length * k
