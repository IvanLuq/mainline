# Mayor Hedley: shared measures, palette and helpers. build.py runs this whole file before every step.
# The first part (down to the line '# ==== modelling ====') is all the rig, the poses, the loops and the renders
# need: the live Blender (MCP, safe mode) gets that part plus the step for those (s5b, s6, s9, s10); steps 1-5
# get the whole file.
import os
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler


def R(d):
    return math.radians(d)


OUT = os.path.expanduser('~/GitLearn/art/mayor/')
SCN, SCN_HEAD = 'Mayor Hedley', 'Mayor Hedley head'

# ---- measures in metres: a vinyl toy 0.57 m tall, about 2.4 heads. Front is -Y, the mayor's left is +X, feet on z = 0 ----
HC = Vector((0.0, 0.0, 0.392))        # head centre
HR = Vector((0.120, 0.108, 0.110))    # head radii: a little wider than tall
NECK, HIP = 0.288, 0.10               # pivots of the head and of the body
YS, YS_CAP = 0.92, 0.90               # coat and cap: a little shallower than wide
COAT = [(0.072, 0.0), (0.073, 0.060), (0.076, 0.093), (0.084, 0.106), (0.100, 0.114), (0.135, 0.119), (0.170, 0.115),
        (0.205, 0.104), (0.232, 0.090), (0.255, 0.072), (0.274, 0.052), (0.287, 0.028), (0.292, 0.0)]
CAP = [(0.452, 0.0), (0.446, 0.070), (0.440, 0.104), (0.439, 0.109), (0.442, 0.1115), (0.472, 0.1115), (0.476, 0.1090),
       (0.480, 0.1085), (0.495, 0.1150), (0.512, 0.1250), (0.527, 0.1320), (0.538, 0.1330), (0.547, 0.1270),
       (0.553, 0.1120), (0.557, 0.0850), (0.559, 0.0450), (0.560, 0.0)]
BAND_TOP = 0.4745                     # the cap's red band is below this (before the tilt)
CAP_TILT = -5.0                       # the cap sits tipped back (about X, through the head centre)
SH = Vector((0.095, -0.006, 0.243))   # left shoulder pivot; the right one mirrors x
UA, FA, HL = 0.072, 0.068, 0.05       # upper arm, forearm, hand bone
SLV = (0.029, 0.0235)                 # sleeve radius at the shoulder and at the wrist
ARM_OUT = 40.0                        # rest pose: the arms hang 40 deg out, clear of the belly
FEET = 0.046                          # each foot's distance from the middle
GRIP = Vector((0.003, 0.034, 0.0))    # hand space: where a held handle passes through the fist (along the hand's Z)
EYE, BROW, CHEEK = (0.044, 0.376), (0.045, 0.409), (0.071, 0.351)   # (x, z) on the face; mirrored for the right
NOSE_Z, MOUTH_Z = 0.358, 0.332
CHAIN_PATH = [(0, 0.204), (18, 0.208), (32, 0.218), (45, 0.234), (60, 0.252), (80, 0.267), (110, 0.274), (145, 0.277),
              (180, 0.278), (215, 0.277), (250, 0.274), (280, 0.267), (300, 0.252), (315, 0.234), (328, 0.218),
              (342, 0.208)]          # (degrees round from the front, height): the chain of office on the coat
MEDAL_Z = 0.170

# ---- cameras: one 3/4 view for everything, turned so the mayor faces the right of the frame ----
CAM_AZ, CAM_EL, LENS = -25.0, 8.0, 85.0
FULL_AIM, FULL_D, FULL_FEET = Vector((0.0, 0.0, 0.30)), 1.62, 0.94     # aim a little above the waist; feet 94% down
FULL_X = 0.46                         # the mayor's middle across the frame: he faces right, so the room is there
HEAD_AIM, HEAD_D, HEAD_TOP = Vector((0.0, 0.0, 0.40)), 1.18, 0.06      # cap top 6% from the top

PAL = {'Blue': '0057b8', 'Red': 'e4002b', 'Green': '00a651', 'Amber': 'f39200', 'Ink': '14161a', 'White': 'ffffff',
       'Grey': 'eceef1', 'Slate': '5b6670', 'Brass': 'd6a23c', 'Steel': 'd3d8de', 'Skin': 'cf9064', 'Mouth': '4c1a22',
       'Tongue': 'e8686b'}
ROSE = 'e8736b'
MATS = list(PAL) + ['Shadow', 'Bounce']
CLAY = 'bfbfbf'


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def M(n):
    return bpy.data.materials[n]


def view_dir():
    """From the mayor toward the camera."""
    a, e = R(CAM_AZ), R(CAM_EL)
    return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))


CAMRIGHT = Vector((math.cos(R(CAM_AZ)), math.sin(R(CAM_AZ)), 0.0))   # the frame's right, on the ground

PROP_MATS = {'Paddle': ['Slate', 'Green', 'Red', 'White', 'Brass'],
             'Map': ['Grey', 'White', 'Brass', 'Blue', 'Green', 'Amber', 'Ink', 'Red'],
             'Scissors': ['Steel', 'Brass'], 'Ribbon': ['Red']}
PROP_GRIP = {'Paddle': (0.0, 0.0, 0.0), 'Map': (0.0, 0.0, 0.0), 'Scissors': (-0.042, 0.0, 0.0)}   # prop space, in the fist
RIBBON_UP = 42.0     # in the ribbon pose the blades point this far above level, and the cut ribbon falls straight down


def prop_show(name):
    """Where a prop stands beside the mayor until the rig puts it in a hand."""
    if name == 'Paddle':
        return Matrix.Translation((0.30, 0.06, 0.035))
    if name == 'Map':
        return Matrix(((0, 0, 1, 0.40), (0, -1, 0, 0.06), (1, 0, 0, 0.14), (0, 0, 0, 1)))
    return Matrix.Translation((0.36, -0.17, 0.0045)) @ Matrix.Rotation(R(-30), 4, 'Z')


# ---- the head's surface: the face parts sit on it ----
def head_n(p):
    q = p - HC
    return Vector((q.x / HR.x ** 2, q.y / HR.y ** 2, q.z / HR.z ** 2)).normalized()


def head_pt(x, z, off=0.0):
    """The face at (x, z), pushed out along the head's normal by off."""
    q = 1 - (x / HR.x) ** 2 - ((z - HC.z) / HR.z) ** 2
    p = Vector((x, -HR.y * math.sqrt(max(q, 0.0)), z))
    n = head_n(p)
    return p + n * off, n


def frame(p, n, up=(0.0, 0.0, 1.0)):
    """A matrix at p: Z along n, Y up along the surface, X to the mayor's left."""
    z = Vector(n).normalized()
    u = Vector(up)
    y = (u - z * z.dot(u)).normalized()
    x = y.cross(z)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = p
    return m


def zcol(m):
    """A matrix's Z axis."""
    return Vector((m[0][2], m[1][2], m[2][2]))


def flat(m):
    return [m[i][j] for i in range(4) for j in range(4)]


def unflat(v):
    v = list(v)
    return Matrix((v[0:4], v[4:8], v[8:12], v[12:16]))


# ---- arms ----
def bone_frame(head, y, z):
    """A bone's matrix: Y along y, Z toward z."""
    Y = Vector(y).normalized()
    Z = Vector(z) - Y * Y.dot(Vector(z))
    Z.normalize()
    X = Y.cross(Z)
    m = Matrix((X, Y, Z)).transposed().to_4x4()
    m.translation = head
    return m


def hand_frame(head, f, p):
    """A hand's matrix: Y along the fingers f, X out of the palm p; Z is the left thumb's side (the right thumb's is -Z)."""
    Y = Vector(f).normalized()
    X = Vector(p) - Y * Y.dot(Vector(p))
    X.normalize()
    Z = X.cross(Y)
    m = Matrix((X, Y, Z)).transposed().to_4x4()
    m.translation = head
    return m


def rest_arm(side):
    """The rest pose of one arm: shoulder, elbow, wrist, direction, and the matrices of its three bones."""
    s = 1.0 if side == 'L' else -1.0
    S = Vector((s * SH.x, SH.y, SH.z))
    d = Vector((s * math.sin(R(ARM_OUT)), -0.08, -math.cos(R(ARM_OUT)))).normalized()
    E = S + d * UA
    W = E + d * FA
    back = Vector((0.0, 1.0, 0.0))
    return {'S': S, 'E': E, 'W': W, 'd': d, 'upper': bone_frame(S, d, back), 'fore': bone_frame(E, d, back),
            'hand': hand_frame(W, d, Vector((-s, 0.0, 0.0)))}


# ---- objects ----
def new_mesh(name, mats):
    old = bpy.data.meshes.get(name)
    if old is not None and old.users == 0:
        bpy.data.meshes.remove(old)
    me = bpy.data.meshes.new(name)
    for m in mats:
        me.materials.append(M(m))
    return me


def remesh(name, mats=None):
    """The mesh of an object made earlier, emptied for new shapes (its materials kept unless mats is given)."""
    me = bpy.data.meshes[name]
    if mats is not None:
        me.materials.clear()
        for m in mats:
            me.materials.append(M(m))
    return me


def obj(co, name, data, mx=None):
    ob = bpy.data.objects.get(name)
    if ob is None:
        ob = bpy.data.objects.new(name, data)
        co.objects.link(ob)
    else:
        ob.data = data
    if mx is not None:
        ob.matrix_basis = mx
    return ob


# ---- the live viewport ----
def goto(fr):
    """Every scene to frame fr. A render reads the poses the open scene last wrote, so all must agree."""
    for s in bpy.data.scenes:
        s.frame_set(fr)


def stop_play():
    """Stop the viewport's playback, so a script never moves frames under it."""
    win = bpy.context.window
    if win is not None and win.screen.is_animation_playing:
        with bpy.context.temp_override(window=win):
            bpy.ops.screen.animation_cancel(restore_frame=False)


def watch(s, lo, hi, play=True):
    """Show frames lo-hi of scene s through its camera in the live viewport, and play them round as a loop."""
    win = bpy.context.window
    if win is None:  # headless: nothing to show
        return
    stop_play()
    win.scene = s
    # play by dropping frames, never synced to the sound clock: that clock (CoreAudio) once stopped Blender in playback
    s.sync_mode = 'FRAME_DROP'
    s.use_preview_range = True
    s.frame_preview_start, s.frame_preview_end = lo, hi
    goto(lo)
    for a in win.screen.areas:
        if a.type == 'VIEW_3D':
            sp = a.spaces.active
            sp.shading.type = 'MATERIAL'
            sp.shading.use_scene_lights = True
            sp.shading.use_scene_world = True
            ov = sp.overlay
            ov.show_extras = False
            ov.show_bones = False
            ov.show_relationship_lines = False
            ov.show_cursor = False
            sp.region_3d.view_perspective = 'CAMERA'
            rg = None
            for r in a.regions:
                if r.type == 'WINDOW':
                    rg = r
            with bpy.context.temp_override(window=win, area=a, region=rg):
                bpy.ops.view3d.view_center_camera()
    if play:
        with bpy.context.temp_override(window=win):
            bpy.ops.screen.animation_play()



# ==== modelling ====
# The rest is for steps 1-5: curves, the body's surfaces, bmesh builders, and framing a step in the viewport.


# ---- curves ----
def catmull(pts, n=6, closed=False):
    """A smooth line through pts (tuples or vectors), n samples per span."""
    P = [tuple(p) for p in pts]
    if closed:
        P = [P[-1]] + P + [P[0], P[1]]
    else:
        P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                    + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(len(p1))))
    if not closed:
        out.append(P[-2])
    return out


def interp(prof, z):
    """The radius of a (z, r) profile at height z."""
    for (z0, r0), (z1, r1) in zip(prof, prof[1:]):
        if z0 <= z <= z1 and z1 > z0:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return 0.0


def hull(circles, n=24):
    """The convex outline round some circles ((x, y, r) each): teardrops, rounded triangles, blades."""
    pts = []
    for cx, cy, r in circles:
        for i in range(n):
            a = 2 * math.pi * i / n
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    pts = sorted(set(pts))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0:
            hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


def rrect(w, d, r, n=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90),
                       (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(n + 1):
            a = R(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


# ---- surfaces of the body, used to place parts on them ----
PROF = catmull(COAT, 10)
CAPP = catmull(CAP, 6)


def belly(z):
    """The belly sits a little forward."""
    return -0.010 * math.exp(-((z - 0.14) / 0.06) ** 2)


def coat_r(z):
    return interp(PROF, z)


def coat_n(p):
    h = 0.001
    b = belly(p.z)
    db = (belly(p.z + h) - belly(p.z - h)) / (2 * h)
    r = coat_r(p.z)
    dr = (coat_r(p.z + h) - coat_r(p.z - h)) / (2 * h)
    q = (p.y - b) / YS ** 2
    return Vector((p.x, q, -q * db - r * dr)).normalized()


def coat_front(x, z, off=0.0):
    """The coat's front at (x, z), pushed out along its normal by off."""
    r = coat_r(z)
    p = Vector((x, belly(z) - YS * math.sqrt(max(r * r - x * x, 0.0)), z))
    n = coat_n(p)
    return p + n * off, n


def coat_ring(phi, z, off=0.0):
    """The coat at height z, phi degrees round from the front toward the mayor's left."""
    r = coat_r(z)
    p = Vector((r * math.sin(R(phi)), belly(z) - YS * r * math.cos(R(phi)), z))
    n = coat_n(p)
    return p + n * off, n


def head_ring(phi, z, off=0.0):
    """The head at height z, phi degrees round from the front toward the mayor's left."""
    s = math.sqrt(max(1 - ((z - HC.z) / HR.z) ** 2, 0.0))
    p = Vector((HR.x * s * math.sin(R(phi)), -HR.y * s * math.cos(R(phi)), z))
    n = head_n(p)
    return p + n * off, n


def cap_front(z, off=0.0):
    """The level cap's front at height z (before the tilt), and its normal."""
    h = 0.0008
    r = interp(CAPP, z)
    dr = (interp(CAPP, z + h) - interp(CAPP, z - h)) / (2 * h)
    p = Vector((0.0, -YS_CAP * r, z))
    n = Vector((0.0, p.y / YS_CAP ** 2, -r * dr)).normalized()
    return p + n * off, n


CAPM = Matrix.Translation(HC) @ Matrix.Rotation(R(CAP_TILT), 4, 'X') @ Matrix.Translation(-HC)


# ---- bmesh builders (sizes in metres) ----
def faces_of(verts):
    return list({f for v in verts for f in v.link_faces})


def setmat(verts, k):
    for f in faces_of(verts):
        f.material_index = k


def bridge(bm, seq):
    """Faces between consecutive rings (lists of verts of one length; a ring of one vert is a pole)."""
    fs = []
    for A, B in zip(seq, seq[1:]):
        n = max(len(A), len(B))
        if n == 1:
            continue
        for i in range(n):
            j = (i + 1) % n
            if len(A) == 1:
                fs.append(bm.faces.new((A[0], B[i], B[j])))
            elif len(B) == 1:
                fs.append(bm.faces.new((A[i], A[j], B[0])))
            else:
                fs.append(bm.faces.new((A[i], A[j], B[j], B[i])))
    return fs


def lathe(bm, prof, seg=64, ys=1.0, pear=False, mx=None):
    """Turn a (z, r) profile about Z into a surface (ys squashes it in y; pear pushes the belly forward), move it by mx."""
    seq = []
    for z, r in prof:
        oy = belly(z) if pear else 0.0
        if r < 1e-7:
            seq.append([bm.verts.new((0.0, oy, z))])
        else:
            seq.append([bm.verts.new((r * math.sin(2 * math.pi * i / seg), oy - ys * r * math.cos(2 * math.pi * i / seg), z))
                        for i in range(seg)])
    fs = bridge(bm, seq)
    vs = [v for ring in seq for v in ring]
    if mx is not None:
        bmesh.ops.transform(bm, matrix=mx, verts=vs)
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return vs


def tube(bm, pts, r0, r1=None, seg=16, caps=True):
    """A round tube along pts, radius r0 tapering to r1, with round ends."""
    r1 = r0 if r1 is None else r1
    P = [Vector(p) for p in pts]
    n = len(P)
    T = [(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized() for i in range(n)]
    ref = Vector((0.0, 0.0, 1.0)) if abs(T[0].z) < 0.9 else Vector((1.0, 0.0, 0.0))
    N = (ref - T[0] * T[0].dot(ref)).normalized()
    A = [2 * math.pi * k / seg for k in range(seg)]

    def ring_at(c, t, nn, r):
        b = t.cross(nn)
        return [bm.verts.new(c + (nn * math.cos(a) + b * math.sin(a)) * r) for a in A]

    K = 4
    seq = []
    if caps:
        seq.append([bm.verts.new(P[0] - T[0] * r0)])
        for k in range(1, K):
            ph = math.pi / 2 * k / K
            seq.append(ring_at(P[0] - T[0] * r0 * math.cos(ph), T[0], N, r0 * math.sin(ph)))
    for i in range(n):
        if i:
            N = (N - T[i] * T[i].dot(N)).normalized()
        seq.append(ring_at(P[i], T[i], N, r0 + (r1 - r0) * i / max(n - 1, 1)))
    if caps:
        for k in range(K - 1, 0, -1):
            ph = math.pi / 2 * k / K
            seq.append(ring_at(P[-1] + T[-1] * r1 * math.cos(ph), T[-1], N, r1 * math.sin(ph)))
        seq.append([bm.verts.new(P[-1] + T[-1] * r1)])
    fs = bridge(bm, seq)
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return [v for ring in seq for v in ring]


def ellipsoid(bm, r, mx=None, u=32, v=16):
    m = (mx if mx is not None else Matrix()) @ Matrix.Diagonal((r[0], r[1], r[2], 1.0))
    res = bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1.0, matrix=m)
    return res['verts']


def torus(bm, R0, r, mx=None, n0=24, n1=10):
    """A ring round local Z, moved by mx."""
    mx = mx if mx is not None else Matrix()
    V = []
    for i in range(n0):
        a = 2 * math.pi * i / n0
        row = []
        for j in range(n1):
            b = 2 * math.pi * j / n1
            row.append(bm.verts.new(mx @ Vector(((R0 + r * math.cos(b)) * math.cos(a), (R0 + r * math.cos(b)) * math.sin(a),
                                                   r * math.sin(b)))))
        V.append(row)
    fs = []
    for i in range(n0):
        for j in range(n1):
            fs.append(bm.faces.new((V[i][j], V[(i + 1) % n0][j], V[(i + 1) % n0][(j + 1) % n1], V[i][(j + 1) % n1])))
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return [v for row in V for v in row]


def prism(bm, pts, h, z=0.0):
    b = [bm.verts.new((x, y, z)) for x, y in pts]
    t = [bm.verts.new((x, y, z + h)) for x, y in pts]
    fs = [bm.faces.new(b[::-1]), bm.faces.new(t)]
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        fs.append(bm.faces.new((b[i], b[j], t[j], t[i])))
    return b + t


def box(bm, sx, sy, sz, at=(0, 0, 0)):
    """A box sx x sy x sz standing on at."""
    res = bmesh.ops.create_cube(bm, size=1.0)
    vs = res['verts']
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=vs)
    bmesh.ops.translate(bm, vec=Vector(at) + Vector((0, 0, sz / 2)), verts=vs)
    return vs


def cyl(bm, rad, h, at=(0, 0, 0), seg=48, rot=None):
    mx = Matrix.Translation(Vector(at)) @ (rot if rot is not None else Matrix()) @ Matrix.Translation((0, 0, h / 2))
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=rad, radius2=rad, depth=h, matrix=mx)
    return res['verts']


def bevel(bm, off, seg=3, ang=50, verts=None):
    pool = faces_of(verts) if verts else bm.faces
    es = list({e for f in pool for e in f.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > R(ang)})
    if es:
        bmesh.ops.bevel(bm, geom=es, offset=off, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True,
                        material=-1)


def strip(bm, pts, widths, w, t):
    """A flat band along pts: w wide across widths (one direction per point), t thick."""
    P = [Vector(p) for p in pts]
    n = len(P)
    rows = []
    for i in range(n):
        tan = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        wv = Vector(widths[i])
        wv = (wv - tan * tan.dot(wv)).normalized()
        nv = tan.cross(wv)
        rows.append([bm.verts.new(P[i] + wv * (a * w / 2) + nv * (b * t / 2)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    fs = [bm.faces.new(rows[0][::-1]), bm.faces.new(rows[-1])]
    for A, B in zip(rows, rows[1:]):
        for k in range(4):
            fs.append(bm.faces.new((A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k])))
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return [v for r in rows for v in r]


def to_mesh(bm, me, ang=60):
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=R(ang))
    me.update()
    return me


# ---- framing a step in the live viewport ----
def show(sc, names=None, k=1.2):
    """Show the scene in the live viewport, from the cameras' angle, framed on names (or everything)."""
    win = bpy.context.window
    if win is None:  # headless: nothing to show
        return
    win.scene = sc
    vl = sc.view_layers[0]
    vl.update()
    pts = []
    for ob in sc.objects:
        if ob.type == 'MESH' and (names is None or ob.name in names) and ob.visible_get(view_layer=vl):
            mw = ob.matrix_world
            for c in ob.bound_box:
                pts.append(mw @ Vector(c))
    if not pts:
        return
    lo = Vector([min(v[i] for v in pts) for i in range(3)])
    hi = Vector([max(v[i] for v in pts) for i in range(3)])
    for a in win.screen.areas:
        if a.type == 'VIEW_3D':
            sp = a.spaces.active
            sp.shading.type = 'MATERIAL'
            sp.shading.use_scene_lights = sc.world is not None
            sp.shading.use_scene_world = sc.world is not None
            sp.lens = LENS
            sp.clip_start = 0.005
            sp.overlay.show_floor = False
            sp.overlay.show_axis_x = False
            sp.overlay.show_axis_y = False
            sp.overlay.show_cursor = False
            r3 = sp.region_3d
            r3.view_perspective = 'PERSP'
            r3.view_location = (lo + hi) / 2
            r3.view_rotation = view_dir().to_track_quat('Z', 'Y')
            r3.view_distance = max((hi - lo).length, 0.05) / 2 * 4.7 * k
