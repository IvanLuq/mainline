# Set B: calm 4-second loops of the six "How Git works" pictures (01-06), 96 frames at 24 fps.
# Frame 1 is each still: every moving thing starts where the still has it, and anything the still does not
# show (a train, the next page) is hidden at frame 1 or out of sight inside a station. Every moving thing is
# keyed on every frame from a formula that comes round to its frame-1 value, so frame 96 leads straight into
# frame 1. Runs after s1-s4 (and set A); at frame 1 it changes nothing.
from mathutils import Euler

FR = 96
LOOPS = SCENES[:6]
O = bpy.data.objects

# ---- start from nothing (only what this set made), every scene back on its still ----
for name in LOOPS:
    bpy.data.scenes[name].frame_set(1)
for o in list(O):
    if ' Loop ' in o.name:
        O.remove(o)
for name in LOOPS:
    for o in bpy.data.scenes[name].objects:
        o.animation_data_clear()
        for sl in o.material_slots:
            if sl.link == 'OBJECT' and sl.material and ' Loop ' in sl.material.name:
                sl.material = None
                sl.link = 'DATA'
if '03 Flag green' in O:
    O['03 Flag green'].data = ME('Flag')
for me in list(bpy.data.meshes):
    if ' Loop ' in me.name or me.name == 'KIT Train':
        bpy.data.meshes.remove(me)
for mt in list(bpy.data.materials):
    if ' Loop ' in mt.name:
        bpy.data.materials.remove(mt)


def smooth(u):
    """0..1 to 0..1, starting and ending at rest."""
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def ramp(f, a, b):
    return smooth((f - a) / (b - a))


def unsmooth(y):
    """The u at which smooth(u) = y."""
    lo, hi = 0.0, 1.0
    for it in range(60):
        mid = (lo + hi) / 2
        if smooth(mid) < y:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def sched(f, knots):
    """Glide between (frame, value) knots, resting at each."""
    if f <= knots[0][0]:
        return knots[0][1]
    for (f0, v0), (f1, v1) in zip(knots, knots[1:]):
        if f <= f1:
            return v0 + (v1 - v0) * smooth((f - f0) / (f1 - f0))
    return knots[-1][1]


def timeline(stops, f0, f1, dwell):
    """Knots for a train leaving stops[0] at f0 and reaching the last stop at f1, waiting `dwell` at each
    stop between; each leg takes time in proportion to its length."""
    legs = [b - a for a, b in zip(stops, stops[1:])]
    travel = (f1 - f0) - dwell * (len(legs) - 1)
    knots = [(f0, stops[0])]
    f = f0
    for i, L in enumerate(legs):
        f += travel * L / sum(legs)
        knots.append((f, stops[i + 1]))
        if i < len(legs) - 1:
            f += dwell
            knots.append((f, stops[i + 1]))
    return knots


FIRST = []    # each animated object's frame-1 pose, put back at the end


def key(ob, f, loc=None, rot=None, scale=None, hide=None):
    if f == 1:
        FIRST.append((ob, hide is not None))
    if loc is not None:
        ob.location = loc
        ob.keyframe_insert('location', frame=f)
    if rot is not None:
        ob.rotation_euler = rot
        ob.keyframe_insert('rotation_euler', frame=f)
    if scale is not None:
        ob.scale = scale
        ob.keyframe_insert('scale', frame=f)
    if hide is not None:
        ob.hide_render = hide
        ob.keyframe_insert('hide_render', frame=f)
        ob.hide_viewport = hide
        ob.keyframe_insert('hide_viewport', frame=f)


def slerp_e(r0, r1, t):
    if t <= 0:
        return r0.copy()
    if t >= 1:
        return r1.copy()
    q = r0.to_quaternion().slerp(r1.to_quaternion(), t)
    return q.to_euler('XYZ', r0)


# ---- paths: a track's centre line raised to its top, walked by arc length ----
def path_of(name, dz=0.005):
    return [Vector((p.co.x, p.co.y, p.co.z + dz)) for p in O[name].data.splines[0].points]


def lengths(P):
    C = [0.0]
    for a, b in zip(P, P[1:]):
        C.append(C[-1] + (b - a).length)
    return C


def walk(P, C, s):
    s = min(C[-1], max(0.0, s))
    for i in range(len(P) - 1):
        if s <= C[i + 1] or i == len(P) - 2:
            seg = C[i + 1] - C[i]
            t = 0.0 if seg == 0 else (s - C[i]) / seg
            return P[i].lerp(P[i + 1], t)


def arc_of(P, name):
    """Arc length along P of the point nearest the object `name` (a station on the line)."""
    q = O[name].location.xy
    C = lengths(P)
    best, at = 1e9, 0.0
    for i in range(len(P) - 1):
        a, b = P[i].xy, P[i + 1].xy
        d = b - a
        L2 = d.dot(d)
        t = 0.0 if L2 == 0 else max(0.0, min(1.0, (q - a).dot(d) / L2))
        dist = (a + d * t - q).length
        if dist < best:
            best, at = dist, C[i] + t * (C[i + 1] - C[i])
    return at


# ---- the train: two short cars, low and small enough to vanish inside a station ----
CAR, GAP, CW = 0.040, 0.005, 0.036


def g_car(bm):
    v = prism(bm, rrect(CAR, CW, 0.009, 4), 0.012, 0.003)
    bevel(bm, 0.0015, 2, verts=v)
    v = prism(bm, rrect(CAR + 0.001, CW + 0.001, 0.0095, 4), 0.0032, 0.0095)
    setmat(v, 1)
    v = prism(bm, rrect(CAR + 0.001, CW + 0.001, 0.0095, 4), 0.0018, 0.0048)
    setmat(v, 2)
    v = prism(bm, rrect(CAR - 0.008, CW - 0.008, 0.006, 4), 0.0025, 0.015)
    bevel(bm, 0.001, 2, verts=v)
    for sx in (-1, 1):
        setmat(box(bm, 0.012, CW - 0.010, 0.0035, (sx * 0.012, 0, -0.0005)), 1)


me = bpy.data.meshes.new('KIT Train')
for s in ('White', 'Ink', 'Blue'):
    me.materials.append(M(s))
bm = bmesh.new()
g_car(bm)
to_mesh(bm, me)
me.use_fake_user = True


def train(co, name, colour):
    return [put(co, f'{name} car {k}', ME('Train'), mats={2: colour}) for k in (1, 2)]


def run(cars, P, f, s, hide):
    """Place a two-car train with its middle s along path P at frame f."""
    C = lengths(P)
    for k, car in enumerate(cars):
        sc_ = s + (0.5 - k) * (CAR + GAP)
        d = walk(P, C, sc_ + 0.012) - walk(P, C, sc_ - 0.012)
        yaw = math.atan2(d.y, d.x)
        pitch = math.atan2(d.z, max(1e-6, d.xy.length))
        key(car, f, loc=walk(P, C, sc_), rot=(0, -pitch, yaw), hide=hide)


# ---- the HEAD ring's glow: a copy of its materials per scene, so each scene breathes on its own ----
def breathe(tag, amp, halo_grow=0.0):
    ring, halo = O[tag + ' HEAD ring'], O[tag + ' HEAD halo']
    mg, mh = M('Glow').copy(), M('Halo').copy()
    mg.name, mh.name = f'M Glow Loop {tag}', f'M Halo Loop {tag}'
    for o, m in ((ring, mg), (halo, mh)):
        sl = o.material_slots[0]
        sl.link = 'OBJECT'
        sl.material = m
    g = next(nd for nd in mg.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED').inputs['Emission Strength']
    h = next(nd for nd in mh.node_tree.nodes if nd.type == 'EMISSION').inputs['Strength']
    g0, h0, s0 = g.default_value, h.default_value, halo.scale.copy()
    for f in range(1, FR + 1):
        k = math.sin(math.pi * (f - 1) / 48) ** 2          # two slow breaths a loop, at rest on the still
        g.default_value = g0 * (1 + amp * k)
        g.keyframe_insert('default_value', frame=f)
        h.default_value = h0 * (1 + amp * k)
        h.keyframe_insert('default_value', frame=f)
        if halo_grow:
            key(halo, f, scale=(s0.x * (1 + halo_grow * k), s0.y * (1 + halo_grow * k), s0.z))
    g.default_value, h.default_value = g0, h0


# ---- 01 three areas: a page drifts from the bench into the crate, the lid closes, then opens again ----
co = bpy.data.collections['01-three-areas']
crate = O['01 Crate open']
cx, cy, PZ = crate.location.x, crate.location.y, crate.location.z
s4, s5, lid, s2 = O['01 Sheet 4'], O['01 Sheet 5'], O['01 Lid'], O['01 Sheet 2']
S4L, S4R = s4.location.copy(), s4.rotation_euler.copy()
S5L, S5R = s5.location.copy(), s5.rotation_euler.copy()
L0, LR0 = lid.location.copy(), lid.rotation_euler.copy()
L1, LR1 = Vector((cx, cy, PZ + CH)), Euler((0, 0, crate.rotation_euler.z))
DOWN = PZ - 0.045                            # a page this low is wholly below the crate's floor: out of sight
nxt = put(co, '01 Loop page', ME('Sheet'), s2.location + Vector((0, 0, 0.0006)), rot=s2.rotation_euler.copy())
# the page's way: off the bench, through the still's mid-air pose, upright over the crate, down into it
Bp, Br = nxt.location.copy(), nxt.rotation_euler.copy()
Ap = Vector((cx - 0.003, cy - 0.012, PZ + 0.085))
CTRL = [Bp, (Bp + S5L) / 2 + Vector((0, 0, 0.07)), S5L, Ap, Vector((Ap.x, Ap.y, DOWN))]
ROTS = [Br, slerp_e(Br, S5R, 0.5), S5R, S4R, S4R]


def catmull(P, n=24):
    Q = [P[0]] + P + [P[-1]]
    out, idx = [], []
    for i in range(1, len(Q) - 2):
        idx.append(len(out))
        for j in range(n):
            t = j / n
            p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    idx.append(len(out))
    out.append(P[-1])
    return out, idx


PP, IDX = catmull(CTRL)
PC = lengths(PP)
FC = [PC[i] / PC[-1] for i in IDX]           # arc fraction of each control pose


def page_at(fr):
    loc = walk(PP, PC, fr * PC[-1])
    for i in range(len(FC) - 1):
        if fr <= FC[i + 1] or i == len(FC) - 2:
            t = (fr - FC[i]) / max(1e-9, FC[i + 1] - FC[i])
            return loc, slerp_e(ROTS[i], ROTS[i + 1], min(1.0, max(0.0, t)))


# one eased trip of T frames; the still is the moment the trip passes the mid-air pose
u5 = unsmooth(FC[2])
T = 33 / (1 - u5)                            # the still's page is out of sight in the crate by frame 34
TS5 = u5 * T
for f in range(1, FR + 1):
    tau = min(T, TS5 + f - 1)
    loc, rot = page_at(smooth(tau / T))
    key(s5, f, loc=loc if f > 1 else S5L, rot=rot if f > 1 else S5R, hide=f > 35)
    tau = f - (FR + 1 - TS5)                 # the next page reaches the still's pose as the loop comes round
    loc, rot = page_at(smooth(max(0.0, tau) / T))
    key(nxt, f, loc=loc, rot=rot, hide=tau < 0)
    # the page already in the crate goes down before the lid closes and comes back up after it opens
    k = ramp(f, 20, 34) - ramp(f, 74, 88)
    key(s4, f, loc=S4L.lerp(Vector((S4L.x, S4L.y, DOWN)), k), rot=S4R)
    # the lid swings over and shuts (36-52), stays shut, and swings back (60-76)
    t = ramp(f, 36, 52) - ramp(f, 60, 76)
    ctl = Vector((cx - 0.02, cy, PZ + CH + 0.07))
    key(lid, f, loc=(1 - t) ** 2 * L0 + 2 * (1 - t) * t * ctl + t * t * L1, rot=slerp_e(LR0, LR1, t))

# ---- 02 commits: a train glides from the first station to the last, stopping in each; HEAD glows ----
co = bpy.data.collections['02-commits']
P = path_of('02 Track blue')
cars = train(co, '02 Loop train', 'Blue')
KN = timeline([arc_of(P, f'02 Station {i}') for i in (1, 2, 3, 4)], 8, 88, 4)
for f in range(1, FR + 1):
    run(cars, P, f, sched(f, KN), hide=f <= 8 or f >= 88)
breathe('02', 0.35)

# ---- 03 branch: HEAD hops to the blue line's end and back; the green flag waves ----
pin, ring, hal = O['03 HEAD pin'], O['03 HEAD ring'], O['03 HEAD halo']
Pg = pin.location.copy()
Pb = O['03 blue Station 3'].location.copy()
Pb.z = Pg.z
Rg = ring.location.copy()
Rb = Vector((Pb.x, Pb.y, Rg.z))
for f in range(1, FR + 1):
    a, b = ramp(f, 14, 30), ramp(f, 62, 78)
    xy = Pg.lerp(Pb, a - b)
    key(pin, f, loc=(xy.x, xy.y, Pg.z + 0.10 * (math.sin(math.pi * a) + math.sin(math.pi * b))))
    if f < 22:
        at, k = Rg, 1 - ramp(f, 12, 20)
    elif f < 68:
        at, k = Rb, ramp(f, 24, 32) - ramp(f, 58, 66)
    else:
        at, k = Rg, ramp(f, 70, 78)
    k = max(k, 0.001)
    for o in (ring, hal):
        key(o, f, loc=at, scale=(k, k, 1))
fl = O['03 Flag green']
fm = ME('Flag').copy()
fm.name = '03 Loop flag'
fm.use_fake_user = False
cloth = {i for p in fm.polygons if p.material_index == 1 for i in p.vertices}


def wave_u(x):
    return min(1.0, max(0.0, (x - 0.003) / 0.075))


# the kit's flag has a still ripple, y = A u sin(1.5 pi u); flatten it and give it back as a wave that travels
# out from the pole: y = A u sin(1.5 pi u - w t), from two shape keys (sin and cos) keyed cos(w t) and sin(w t)
for i in cloth:
    v = fm.vertices[i]
    u = wave_u(v.co.x)
    v.co.y -= 0.006 * u * math.sin(1.5 * math.pi * u)
fl.data = fm
fl.shape_key_add(name='Basis', from_mix=False)
k1 = fl.shape_key_add(name='Wave sin', from_mix=False)
k2 = fl.shape_key_add(name='Wave cos', from_mix=False)
for kb in (k1, k2):
    kb.slider_min = -1.0
for i in cloth:
    u = wave_u(fm.vertices[i].co.x)
    k1.data[i].co.y += 0.006 * u * math.sin(1.5 * math.pi * u)
    k2.data[i].co.y -= 0.006 * u * math.cos(1.5 * math.pi * u)
W = 2 * math.pi * 2 / FR
for f in range(1, FR + 1):
    k1.value = math.cos(W * (f - 1))
    k1.keyframe_insert('value', frame=f)
    k2.value = math.sin(W * (f - 1))
    k2.keyframe_insert('value', frame=f)

# ---- 04 merge: a train runs in from the green line into the junction and leaves along the blue ----
co = bpy.data.collections['04-merge']
Pgr, Pbl = path_of('04 Track green'), path_of('04 Track blue')
P = Pgr[1:] + Pbl[::-1][1:-1]                # green from its second station to the junction, then the blue out
CJ = lengths(Pgr[1:])[-1]
cars = train(co, '04 Loop train', 'Green')
KN = timeline([0.0, CJ, lengths(P)[-1]], 6, 90, 6)
for f in range(1, FR + 1):
    run(cars, P, f, sched(f, KN), hide=f <= 6 or f >= 90)
breathe('04', 0.7, halo_grow=0.07)

# ---- 05 remote: the wagon takes its crate up the ramp and leaves it at the server, comes back down empty,
#      and a new crate comes up out of the local line's last station onto it ----
wg, cr = O['05 Wagon'], O['05 Wagon crate']
W0, WR0 = wg.location.copy(), wg.rotation_euler.copy()
PP5 = path_of('05 Track push', 0.0)
srv, loc3 = O['05 server Station 1'], O['05 local Station 3']


def track_z(x):
    for a, b in zip(PP5, PP5[1:]):
        if x <= b.x or b is PP5[-1]:
            t = 0.0 if b.x == a.x else (x - a.x) / (b.x - a.x)
            return a.z + (b.z - a.z) * min(1.0, max(0.0, t))


def wagon_at(x):
    zr, zf = track_z(x - 0.028), track_z(x + 0.028)
    return Vector((x, W0.y, (zr + zf) / 2 + 0.005)), Euler((0, -math.atan2(zf - zr, 0.056), 0))


X1 = W0.x                                    # the still: half way up, loaded
XT = srv.location.x - 0.11                   # top: just short of the server's first station
XB = loc3.location.x + 0.105                 # bottom: just clear of the local line's last station
u1 = unsmooth((X1 - XB) / (XT - XB))
U1 = 14 + FR                                 # reaches the top at frame 14
U0 = (FR + 1 - u1 * U1) / (1 - u1)           # leaves the bottom so as to pass the still's place at frame 97
ZT = srv.location.z + ST - wagon_at(XT)[0].z
DX = srv.location.x - XT
lb, rb = wagon_at(XB)
MB = Matrix.Translation(lb) @ rb.to_matrix().to_4x4()
A = Vector((loc3.location.x, W0.y, loc3.location.z + ST - CH - 0.006))   # inside the local station, out of sight
B = Vector((A.x, A.y, loc3.location.z + ST + 0.012))
Cw = MB @ Vector((0, 0, 0.024))              # the crate's seat on the waiting wagon
print('05 wagon leaves the bottom at frame', round(U0, 1))
for f in range(1, FR + 1):
    tau = f + FR if f <= 14 else f
    if f <= 14 or f >= U0:
        x = XB + (XT - XB) * smooth((tau - U0) / (U1 - U0))
    elif f <= 42:
        x = XT
    else:
        x = sched(f, [(42, XT), (62, XB)])
    loc, rot = wagon_at(x)
    key(wg, f, loc=loc if f > 1 else W0, rot=rot if f > 1 else WR0)
    if f < 64:
        # lifted over onto the server's first station, set down, and taken in
        lift, over, drop, sink = ramp(f, 14, 21), ramp(f, 20, 28), ramp(f, 28, 32), ramp(f, 34, 42)
        cz = 0.024 + 0.036 * lift - (0.060 - ZT) * drop - 0.056 * sink
        key(cr, f, loc=(DX * over, 0, cz), rot=(0, 0, 0), hide=42 < f)
    else:
        # up out of the local station (64-72), then over onto the wagon (72-84), turning level with it
        rise, go = ramp(f, 64, 72), ramp(f, 72, 84)
        if go <= 0:
            w = A.lerp(B, rise)
        else:
            ctl = (B + Cw) / 2 + Vector((0, 0, 0.03))
            w = (1 - go) ** 2 * B + 2 * (1 - go) * go * ctl + go * go * Cw
        key(cr, f, loc=MB.inverted() @ w, rot=(0, -rb.y * (1 - go), 0), hide=False)

# ---- 06 network: a train runs the blue line and another the green, stop by stop; HEAD's ring glows ----
co = bpy.data.collections['06-network']
PA, PB = path_of('06 Track blue'), path_of('06 Track green')
ta, tb = train(co, '06 Loop train blue', 'Blue'), train(co, '06 Loop train green', 'Green')
KA = timeline([arc_of(PA, n) for n in ('06 blue Station 1', '06 blue Station 2', '06 blue Station 3',
                                       '06 blue end Station 1', '06 Junction')], 2, 82, 3)
KB = timeline([arc_of(PB, n) for n in ('06 blue Station 2', '06 green Station 1', '06 green Station 2',
                                       '06 Junction')], 12, 92, 3)
for f in range(1, FR + 1):
    run(ta, PA, f, sched(f, KA), hide=f <= 2 or f >= 82)
    run(tb, PB, f, sched(f, KB), hide=f <= 12 or f >= 92)
breathe('06', 0.35)

# Blender evaluates animation only for the scene on show, and a still rendered from another scene (build.py
# --render) uses the values as they stand: leave every animated thing on its frame-1 pose.
for ob, hid in FIRST:
    ad = ob.animation_data
    for lay in ad.action.layers:
        for st in lay.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    v = fc.evaluate(1)
                    if fc.data_path == 'location':
                        ob.location[fc.array_index] = v
                    elif fc.data_path == 'rotation_euler':
                        ob.rotation_euler[fc.array_index] = v
                    elif fc.data_path == 'scale':
                        ob.scale[fc.array_index] = v
                    elif fc.data_path == 'hide_render':
                        ob.hide_render = v > 0.5
                    elif fc.data_path == 'hide_viewport':
                        ob.hide_viewport = v > 0.5
k1.value, k2.value = 1.0, 0.0
for name in LOOPS:
    sc = bpy.data.scenes[name]
    sc.frame_start, sc.frame_end = 1, FR
    sc.render.fps, sc.render.fps_base = 24, 1.0
    sc.frame_set(1)
show(bpy.data.scenes['01-three-areas'])
print('loops done')
