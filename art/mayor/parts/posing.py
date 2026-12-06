# The poses' shared part: the pose table, the timeline's layout, and how a pose (plus a loop's offsets) goes on the
# rig. Steps 6 (stills) and 9 (loops) run after the first part of common.py and this file.
#
# A pose: lean and head are rotations in degrees (x nods forward, y tips toward the mayor's left, z turns toward it);
# each arm gives its wrist w, a pole the elbow bends toward, the fingers' direction f, the palm's direction p and
# a glove ('open', 'point', 'grip'), all in rest-pose space ('rel': 'head' measures them on the turned head).
# A face: mouth ('smile', 'grin', 'talk', 'o', 'wavy'), eyes ('open' or 'happy'), gaze (sideways, up, in metres),
# brows ((rise, tilt) right then left; tilt in degrees, + lifts the inner end).
# Props: (name, hand, where its handle points, a prop axis, where that axis should point).
#
# The timeline: every pose has a loop, and its still is the loop's first frame. Full pose i (from 0) starts on frame
# 100 (i + 1) + 1 (wave 101, point 201, ...) in scene 'Mayor Hedley'; portrait i on 1000 + 100 (i + 1) + 1 (smile
# 1101, think 1201, ...) in scene 'Mayor Hedley head'. A loop's offsets (step 9) are all nothing on its first frame.

sc = bpy.data.scenes[SCN]
hs = bpy.data.scenes[SCN_HEAD]
rig = bpy.data.objects['Rig']
ad = rig.data
bones = ad.bones
pose = rig.pose
pbs = pose.bones
VD = view_dir()
UP = Vector((0.0, 0.0, 1.0))
BLADES = CAMRIGHT * math.cos(R(RIBBON_UP)) + UP * math.sin(R(RIBBON_UP))   # up and to the frame's right

RELAX = {'L': {'w': (0.165, -0.030, 0.150), 'pole': (0.4, 0.8, -0.3), 'f': (0.35, -0.15, -1), 'p': (-1, 0.1, 0),
               'glove': 'open'},
         'R': {'w': (-0.165, -0.030, 0.150), 'pole': (-0.4, 0.8, -0.3), 'f': (-0.35, -0.15, -1), 'p': (1, 0.1, 0),
               'glove': 'open'}}
FACES = {'smile': {'mouth': 'smile'},
         'think': {'mouth': 'o', 'gaze': (0.0035, 0.004), 'brows': ((0.006, -6), (0.0, 0))},
         'oops': {'mouth': 'wavy', 'gaze': (-0.002, -0.0015), 'brows': ((0.003, 16), (0.003, 16))},
         'cheer': {'mouth': 'grin', 'eyes': 'happy', 'brows': ((0.004, 0), (0.004, 0))}}

POSES = [
    ('wave', {'lean': (0, 3, 0), 'head': (-3, -5, 0),
              'R': {'w': (-0.180, -0.040, 0.330), 'pole': (-0.7, 0.3, -0.6), 'f': (-0.15, -0.1, 1), 'p': (-0.42, -0.9, 0.12),
                    'glove': 'open'},
              'L': RELAX['L'],
              'face': {'mouth': 'grin', 'brows': ((0.003, 0), (0.003, 0))}}),
    ('point', {'lean': (0, 4, 0), 'head': (-4, 3, 10),
               'L': {'w': (0.180, -0.072, 0.262), 'pole': (0, 0.4, -1), 'f': (0.80, -0.40, 0.45), 'p': (0, -0.3, -1),
                     'glove': 'point'},
               'R': RELAX['R'],
               'face': {'mouth': 'smile', 'gaze': (0.0035, 0.002), 'brows': ((0.002, 0), (0.004, 0))}}),
    ('explain', {'head': (2, 3, 4),
                 'R': {'w': (-0.128, -0.118, 0.235), 'pole': (-1, 0.2, -0.5), 'f': (-0.22, -0.47, -0.85),
                       'p': (-0.36, -0.77, 0.52), 'glove': 'grip'},
                 'L': {'w': (0.160, -0.085, 0.190), 'pole': (0.3, 0.6, -1), 'f': (0.6, -0.75, 0.1), 'p': (0, 0, 1),
                       'glove': 'open'},
                 'face': {'mouth': 'talk', 'brows': ((0.002, 0), (0.005, -4))},
                 'props': [('Map', 'R', CAMRIGHT, (-1, 0, 0), (0, 0.25, -1))]}),
    ('think', {'head': (-3, 6, -4),       # the far fist propping the chin, the near arm across beneath it
               'L': {'w': (0.035, -0.105, 0.255), 'pole': (0.5, -0.3, -1), 'f': (-0.1, 0.3, 0.95), 'p': (-1, 0, 0),
                     'glove': 'grip', 'rel': 'head'},
               'R': {'w': (-0.050, -0.118, 0.215), 'pole': (-0.6, 0.2, -1), 'f': (1, -0.3, 0.05), 'p': (0, 0.3, -1),
                     'glove': 'open'},
               'face': FACES['think']}),
    ('cheer', {'lean': (-3, 0, 0), 'head': (-8, 0, 0),
               'R': {'w': (-0.153, -0.025, 0.357), 'pole': (-1, 0.3, -0.3), 'f': (-0.30, -0.95, 0.25),
                     'p': (0.9, -0.42, 0.1), 'glove': 'grip'},
               'L': {'w': (0.153, -0.025, 0.357), 'pole': (1, 0.3, -0.3), 'f': (0.4, -0.15, 1), 'p': (-0.42, -0.9, 0.1),
                     'glove': 'open'},
               'face': FACES['cheer'],
               'props': [('Paddle', 'R', (-0.35, -0.1, 1), (0, -1, 0), VD)]}),
    ('ribbon', {'head': (-4, 0, 6),      # the scissors held up toward the frame's right, the ribbon falling from them
                'L': {'w': (0.016, -0.118, 0.205), 'pole': (1, 0.3, -0.6), 'f': BLADES, 'p': BLADES.cross(VD),
                      'glove': 'grip'},
                'R': {'w': (-0.160, 0.000, 0.165), 'pole': (-1, 0.2, 0.1), 'f': (0.5, 0.2, -1), 'p': (0.7, -0.2, 0.4),
                      'glove': 'grip'},
                'face': {'mouth': 'smile', 'eyes': 'happy', 'brows': ((0.004, 0), (0.004, 0))},
                'props': [('Scissors', 'L', VD, (1, 0, 0), BLADES), ('Scissors B', 'L', VD, (1, 0, 0), BLADES),
                          ('Ribbon', 'L', VD, (1, 0, 0), BLADES)]}),
    ('oops', {'lean': (0, 4, 0), 'head': (3, -8, -6),
              'R': {'w': (-0.150, 0.035, 0.345), 'pole': (-1, -0.3, 0), 'f': (0.45, 0.1, 1), 'p': (1, 0.3, 0),
                    'glove': 'open', 'rel': 'head'},
              'L': RELAX['L'],
              'face': FACES['oops']}),
]
HEADS = ['smile', 'think', 'oops', 'cheer']
LOOP = {'wave': 48, 'point': 48, 'explain': 48, 'think': 48, 'cheer': 48, 'ribbon': 48, 'oops': 48}   # frames, 24 fps
HEAD_LOOP = {'smile': 48, 'think': 48, 'oops': 48, 'cheer': 48}


def first(i, head=False):
    """The frame loop i starts on: its still."""
    return (1000 if head else 0) + 100 * (i + 1) + 1


BONES = ['spine', 'head'] + [b + '.' + s for s in 'LR' for b in ('upper_arm', 'forearm', 'hand')]
PARENT = {'spine': None, 'head': 'spine'}
for s in 'LR':
    PARENT['upper_arm.' + s], PARENT['forearm.' + s], PARENT['hand.' + s] = 'spine', 'upper_arm.' + s, 'forearm.' + s
REST = {}
for n in BONES:
    bn = bones[n]
    REST[n] = bn.matrix_local.copy()
MOUTHS = ['Mouth smile', 'Mouth grin', 'Mouth talk', 'Mouth o', 'Mouth wavy']
GLOVES = ['Glove ' + s + k for s in 'LR' for k in ('', ' point', ' grip')]
PROPS = ['Paddle', 'Map', 'Scissors', 'Scissors B', 'Ribbon']
SWITCH = ['Eyes', 'Eye glints', 'Eyes happy'] + MOUTHS + GLOVES + PROPS
MOVERS = ['Eyes', 'Eye glints', 'Eyes happy', 'Brow L', 'Brow R', 'Mouth talk'] + PROPS
SHADOWS = ['Shadow', 'Shadow L', 'Shadow R']
KB = bpy.data.objects['Ribbon'].data.shape_keys.key_blocks      # the ribbon's flutter (step 5b)
HOP = 0.02                            # at this height the contact shadow is at its smallest and faintest
ev = [v.co.y for v in bpy.data.objects['Eyes'].data.vertices]
EYE_C = (min(ev) + max(ev)) / 2       # the eyes' middle in their frame: a blink closes them onto it
ev = [v.co.z for v in bpy.data.objects['Eyes happy'].data.vertices]
HAPPY_C = (min(ev) + max(ev)) / 2     # the happy eyes' middle height: they squeeze onto it


def vsum(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def rot(e):
    eu = Euler((R(e[0]), R(e[1]), R(e[2])), 'XYZ')
    m3 = eu.to_matrix()
    return m3.to_4x4()


def about(p, e):
    p = Vector(p)
    return Matrix.Translation(p) @ rot(e) @ Matrix.Translation(-p)


def turn(m, piv, axis, deg):
    """m turned deg degrees about axis through the point piv."""
    piv = Vector(piv)
    ax = Vector(axis)
    ax.normalize()
    return Matrix.Translation(piv) @ Matrix.Rotation(R(deg), 4, ax) @ Matrix.Translation(-piv) @ m


def set_bone(name, des, pdes=None):
    par = PARENT[name]
    B = REST[name]
    if par:
        basis = (REST[par].inverted() @ B).inverted() @ (pdes.inverted() @ des)
    else:
        basis = B.inverted() @ des
    pb = pbs[name]
    pb.matrix_basis = basis


def ik(S, W, pole, a, b):
    """Two bones from S toward W, the elbow bending toward pole: the elbow, the wrist, and the bend's direction."""
    d = W - S
    L = min(max(d.length, abs(a - b) + 1e-4), a + b - 1e-4)
    u = d.normalized()
    v = pole - u * u.dot(pole)
    v.normalize()
    ca = (a * a + L * L - b * b) / (2 * a * L)
    E = S + (u * ca + v * math.sqrt(max(1 - ca * ca, 0.0))) * a
    return E, S + u * L, v


def arm(side, spec, Dsp, Dhd, carry, an):
    """One arm by its wrist (moved by dw, carried with the body or the head), then a loop's turns: 'fore' turns the
    forearm and hand about the elbow, 'hand' the hand about the wrist ((axis, degrees); axis 'fore' is the forearm)."""
    A = rest_arm(side)
    S = Dsp @ A['S']
    m = Dhd if spec.get('rel') == 'head' else carry
    m3 = m.to_3x3()
    W = m @ (Vector(spec['w']) + Vector(an.get('dw', (0.0, 0.0, 0.0))))
    f, p = m3 @ Vector(spec['f']), m3 @ Vector(spec['p'])
    c3 = carry.to_3x3()
    E, W, v = ik(S, W, c3 @ Vector(spec['pole']), UA, FA)
    up = bone_frame(S, E - S, v)
    fo = bone_frame(E, W - E, v)
    hd = hand_frame(W, f, p)
    if 'fore' in an:
        ax, deg = an['fore']
        fo = turn(fo, E, ax, deg)
        hd = turn(hd, E, ax, deg)
    if 'hand' in an:
        ax, deg = an['hand']
        if ax == 'fore':
            ax = fo.to_3x3() @ Vector((0.0, 1.0, 0.0))
        hd = turn(hd, hd.translation, ax, deg)
    set_bone('upper_arm.' + side, up, Dsp @ REST['spine'])
    set_bone('forearm.' + side, fo, up)
    set_bone('hand.' + side, hd, fo)
    return hd


def hold(name, side, hd, ext, aim_local, aim_world, extra=None):
    """A prop in a fist: its handle (local Z) through the grip, pointing along ext as near as the fist allows, then
    turned about the handle so aim_local points as near aim_world as it can; extra (axis, degrees) turns it further
    about its own origin (the scissors' screw, the map's and the paddle's grip)."""
    g = Vector(PROP_GRIP['Scissors' if name.startswith(('Scissors', 'Ribbon')) else name])
    zh = hd.to_3x3() @ Vector((0, 0, 1))
    flip = Matrix.Rotation(math.pi, 4, 'X') if zh.dot(Vector(ext)) < 0 else Matrix()
    b3 = (hd @ Matrix.Translation(GRIP) @ flip).to_3x3()
    axis = b3 @ Vector((0, 0, 1))
    axis.normalize()
    a = b3 @ Vector(aim_local)
    a = a - axis * axis.dot(a)
    t = Vector(aim_world)
    t = t - axis * axis.dot(t)
    ang = math.atan2(axis.dot(a.cross(t)), a.dot(t))
    mb = REST['hand.' + side] @ Matrix.Translation(GRIP) @ flip @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Translation(-g)
    if extra:
        mb = mb @ Matrix.Rotation(R(extra[1]), 4, extra[0])
    ob = bpy.data.objects[name]
    ob.matrix_basis = mb


def face(ex, an):
    """The face: gaze, a blink (the highlights go out while the eyes are nearly shut; happy eyes, already shut, squeeze
    a little instead), brows, and how far the talking mouth is open."""
    happy = ex.get('eyes') == 'happy'
    k = an.get('blink', 1.0)
    eyes = bpy.data.objects['Eyes']
    gz = an.get('gaze', ex.get('gaze', (0.0, 0.0)))
    m = unflat(eyes['rest']) @ Matrix.Translation((gz[0], gz[1], 0.0))
    if k < 1.0 and not happy:
        m = m @ Matrix.Translation((0.0, EYE_C, 0.0)) @ Matrix.Diagonal((1.0, k, 1.0, 1.0)) @ \
            Matrix.Translation((0.0, -EYE_C, 0.0))
    eyes.matrix_basis = m
    bpy.data.objects['Eye glints'].matrix_basis = m
    q = 1.0 - 0.45 * (1.0 - k) if happy else 1.0
    bpy.data.objects['Eyes happy'].matrix_basis = Matrix.Translation((0.0, 0.0, HAPPY_C)) @ \
        Matrix.Diagonal((1.0, 1.0, q, 1.0)) @ Matrix.Translation((0.0, 0.0, -HAPPY_C))
    db = an.get('brows', ((0.0, 0.0), (0.0, 0.0)))
    for side, br, d in zip('RL', ex.get('brows', ((0.0, 0), (0.0, 0))), db):
        ob = bpy.data.objects['Brow ' + side]
        tilt = br[1] + d[1]
        ang = tilt if side == 'R' else -tilt
        ob.matrix_basis = unflat(ob['rest']) @ Matrix.Translation((0.0, br[0] + d[0], 0.0)) @ Matrix.Rotation(R(ang), 4, 'Z')
    mt = bpy.data.objects['Mouth talk']
    mt.matrix_basis = unflat(mt['rest']) @ Matrix.Diagonal((1.0, an.get('jaw', 1.0), 1.0, 1.0))
    on = ['Mouth ' + ex['mouth'], 'Eyes happy' if happy else 'Eyes']
    if not happy and k > 0.5:
        on.append('Eye glints')
    return on


def apply(spec, an=None):
    """Put a pose on the rig, with a loop's offsets an (step 9; none for a still): breath (0-1), lean and head (degrees
    added), hop (metres), blink, gaze, brows, jaw, flutter, per arm (L, R) dw, fore and hand, and props (name: extra)."""
    an = an or {}
    b = an.get('breath', 0.0)
    lift = Matrix.Translation((0.0, 0.0, 0.0015 * b))        # the chest rises a little as he breathes in
    dl = an.get('lean', (0.0, 0.0, 0.0))
    Dsp = lift @ about((0, 0, HIP), vsum(spec.get('lean', (0, 0, 0)), dl))
    Dhd = Dsp @ about((0, 0, NECK), vsum(spec.get('head', (0, 0, 0)), an.get('head', (0, 0, 0))))
    carry = lift @ about((0, 0, HIP), dl)
    set_bone('spine', Dsp @ REST['spine'])
    if b:   # breathing: the body swells about its middle (the head and arms keep their size, step 5b)
        pb = pbs['spine']
        pb.matrix_basis = pb.matrix_basis @ Matrix.Diagonal((1 + 0.018 * b, 1 + 0.006 * b, 1 + 0.018 * b, 1.0))
    set_bone('head', Dhd @ REST['head'], Dsp @ REST['spine'])
    hop = an.get('hop', 0.0)
    rig.location = (0.0, 0.0, hop)
    on = face(spec['face'], an)
    extra = an.get('props', {})
    for side in 'LR':
        a = spec.get(side, RELAX[side])
        hd = arm(side, a, Dsp, Dhd, carry, an.get(side, {}))
        on.append('Glove ' + side + ('' if a['glove'] == 'open' else ' ' + a['glove']))
        for pr in spec.get('props', []):
            if pr[1] == side:
                hold(pr[0], side, hd, pr[2], pr[3], pr[4], extra.get(pr[0]))
                on.append(pr[0])
    fl = an.get('flutter', (0.0, 0.0))
    KB['Flutter a'].value = fl[0]
    KB['Flutter b'].value = fl[1]
    h = min(hop / HOP, 1.0)
    for n in SHADOWS:          # off the ground the shadow shrinks and fades
        ob = bpy.data.objects[n]
        bs = ob['base']
        ob.scale = (bs[0] * (1 - 0.3 * h), bs[1] * (1 - 0.3 * h), 1.0)
        ob.color = (0.0, 0.0, 0.0, bs[2] * (1 - 0.4 * h))
    for n in SWITCH:
        ob = bpy.data.objects[n]
        ob.hide_viewport = ob.hide_render = n not in on


def key(fr):
    for n in BONES:
        pb = pbs[n]
        pb.keyframe_insert('location', frame=fr)
        pb.keyframe_insert('rotation_quaternion', frame=fr)
        pb.keyframe_insert('scale', frame=fr)
    rig.keyframe_insert('location', frame=fr)
    for n in MOVERS:
        ob = bpy.data.objects[n]
        ob.keyframe_insert('location', frame=fr)
        ob.keyframe_insert('rotation_euler', frame=fr)
        ob.keyframe_insert('scale', frame=fr)
    for n in SWITCH:
        ob = bpy.data.objects[n]
        ob.keyframe_insert('hide_viewport', frame=fr)
        ob.keyframe_insert('hide_render', frame=fr)
    for n in SHADOWS:
        ob = bpy.data.objects[n]
        ob.keyframe_insert('scale', frame=fr)
        ob.keyframe_insert('color', frame=fr)
    for n in ('Flutter a', 'Flutter b'):
        KB[n].keyframe_insert('value', frame=fr)


def owners():
    """Everything that carries keys."""
    out = [rig] + [bpy.data.objects[n] for n in MOVERS + SWITCH + SHADOWS]
    out.append(bpy.data.objects['Ribbon'].data.shape_keys)
    return out


def fcurves(ow):
    ad_ = ow.animation_data
    act = ad_.action if ad_ else None
    out = []
    if act is not None:
        for ly in act.layers:          # Blender 4.4+ layered actions
            for stp in ly.strips:
                for cb in stp.channelbags:
                    out += list(cb.fcurves)
    return out


def clear_keys(lo, hi):
    """Remove every key on frames lo-hi."""
    for ow in owners():
        for fc in fcurves(ow):
            kps = fc.keyframe_points
            for i in range(len(kps) - 1, -1, -1):
                if lo <= kps[i].co.x <= hi:
                    kps.remove(kps[i], fast=True)
            fc.update()


def hold_keys():
    """Hold each key until the next: a still stays put, and a loop shows exactly its frames."""
    for ow in owners():
        for fc in fcurves(ow):
            for kp in fc.keyframe_points:
                kp.interpolation = 'CONSTANT'


def span():
    """Each scene's frame range, from its first loop to the end of its last, at 24 fps; each loop's length."""
    sc.frame_start = first(0)
    sc.frame_end = first(len(POSES) - 1) + LOOP[POSES[-1][0]] - 1
    hs.frame_start = first(0, True)
    hs.frame_end = first(len(HEADS) - 1, True) + HEAD_LOOP[HEADS[-1]] - 1
    sc['loops'] = dict(LOOP)
    hs['loops'] = dict(HEAD_LOOP)
    for s in (sc, hs):
        s.render.fps = 24
        s.render.fps_base = 1.0


def mark(s, name, fr):
    for mk in s.timeline_markers:
        if mk.name == name:
            mk.frame = fr
            return
    s.timeline_markers.new(name, frame=fr)


def extents(s, fr):
    """Where the visible mayor reaches in the picture at frame fr: left, right, top, bottom as fractions."""
    goto(fr)
    vl = s.view_layers[0]
    dg = vl.depsgraph
    cam = s.camera.evaluated_get(dg)   # the original's matrix is only kept up to date for the scene in the window
    cd = cam.data
    W, H = s.render.resolution_x, s.render.resolution_y
    big = max(W, H)
    inv = cam.matrix_world.inverted()
    k = LENS / 36.0
    xs, ys = [], []
    for ob in s.objects:
        if ob.type != 'MESH' or ob.hide_render or ob.name.startswith(('Shadow', 'Floor')):
            continue
        oe = ob.evaluated_get(dg)
        me = oe.to_mesh()
        mw = oe.matrix_world
        for v in me.vertices:
            q = inv @ (mw @ v.co)
            xs.append(k * q.x / -q.z - cd.shift_x)
            ys.append(k * q.y / -q.z - cd.shift_y)
        oe.to_mesh_clear()
    return [round(v, 3) for v in ((W / 2 + min(xs) * big) / W, (W / 2 + max(xs) * big) / W,
                                  (H / 2 - max(ys) * big) / H, (H / 2 - min(ys) * big) / H)]
