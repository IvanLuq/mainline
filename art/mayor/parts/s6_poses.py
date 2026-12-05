# Step 6, poses: every pose and expression is one frame on the timeline, named by a marker and keyed on the bones,
# the face parts, the gloves and the props, so the saved file shows each one by moving to its frame.
# Frames 1-7 are the full figures (scene 'Mayor Hedley'), frames 11-14 the portraits (scene 'Mayor Hedley head').
#
# A pose: lean and head are rotations in degrees (x nods forward, y tips toward the mayor's left, z turns toward it);
# each arm gives its wrist w, a pole the elbow bends toward, the fingers' direction f, the palm's direction p and
# a glove ('open', 'point', 'grip'), all in rest-pose space ('rel': 'head' measures them on the turned head).
# A face: mouth ('smile', 'grin', 'talk', 'o', 'wavy'), eyes ('open' or 'happy'), gaze (sideways, up, in metres),
# brows ((rise, tilt) right then left; tilt in degrees, + lifts the inner end).
# Props: (name, hand, where its handle points, a prop axis, where that axis should point).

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
                'props': [('Scissors', 'L', VD, (1, 0, 0), BLADES), ('Ribbon', 'L', VD, (1, 0, 0), BLADES)]}),
    ('oops', {'lean': (0, 4, 0), 'head': (3, -8, -6),
              'R': {'w': (-0.150, 0.035, 0.345), 'pole': (-1, -0.3, 0), 'f': (0.45, 0.1, 1), 'p': (1, 0.3, 0),
                    'glove': 'open', 'rel': 'head'},
              'L': RELAX['L'],
              'face': FACES['oops']}),
]
HEADS = ['smile', 'think', 'oops', 'cheer']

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
PROPS = ['Paddle', 'Map', 'Scissors', 'Ribbon']
SWITCH = ['Eyes', 'Eyes happy'] + MOUTHS + GLOVES + PROPS
MOVERS = ['Eyes', 'Brow L', 'Brow R'] + PROPS


def rot(e):
    eu = Euler((R(e[0]), R(e[1]), R(e[2])), 'XYZ')
    m3 = eu.to_matrix()
    return m3.to_4x4()


def about(p, e):
    p = Vector(p)
    return Matrix.Translation(p) @ rot(e) @ Matrix.Translation(-p)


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


def arm(side, spec, Dsp, Dhd):
    A = rest_arm(side)
    S = Dsp @ A['S']
    W, f, p = Vector(spec['w']), Vector(spec['f']), Vector(spec['p'])
    if spec.get('rel') == 'head':
        m3 = Dhd.to_3x3()
        W, f, p = Dhd @ W, m3 @ f, m3 @ p
    E, W, v = ik(S, W, Vector(spec['pole']), UA, FA)
    up = bone_frame(S, E - S, v)
    fo = bone_frame(E, W - E, v)
    hd = hand_frame(W, f, p)
    set_bone('upper_arm.' + side, up, Dsp @ REST['spine'])
    set_bone('forearm.' + side, fo, up)
    set_bone('hand.' + side, hd, fo)
    return hd


def hold(name, side, hd, ext, aim_local, aim_world):
    """A prop in a fist: its handle (local Z) through the grip, pointing along ext as near as the fist allows, then
    turned about the handle so aim_local points as near aim_world as it can."""
    g = Vector(PROP_GRIP['Scissors' if name == 'Ribbon' else name])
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
    ob = bpy.data.objects[name]
    ob.matrix_basis = REST['hand.' + side] @ Matrix.Translation(GRIP) @ flip @ Matrix.Rotation(ang, 4, 'Z') @ \
        Matrix.Translation(-g)


def face(ex):
    eyes = bpy.data.objects['Eyes']
    gz = ex.get('gaze', (0.0, 0.0))
    eyes.matrix_basis = unflat(eyes['rest']) @ Matrix.Translation((gz[0], gz[1], 0.0))
    for side, br in zip('RL', ex.get('brows', ((0.0, 0), (0.0, 0)))):
        ob = bpy.data.objects['Brow ' + side]
        ang = br[1] if side == 'R' else -br[1]
        ob.matrix_basis = unflat(ob['rest']) @ Matrix.Translation((0.0, br[0], 0.0)) @ Matrix.Rotation(R(ang), 4, 'Z')
    return ['Mouth ' + ex['mouth'], 'Eyes happy' if ex.get('eyes') == 'happy' else 'Eyes']


def apply(spec):
    Dsp = about((0, 0, HIP), spec.get('lean', (0, 0, 0)))
    Dhd = Dsp @ about((0, 0, NECK), spec.get('head', (0, 0, 0)))
    set_bone('spine', Dsp @ REST['spine'])
    set_bone('head', Dhd @ REST['head'], Dsp @ REST['spine'])
    on = face(spec['face'])
    for side in 'LR':
        a = spec.get(side, RELAX[side])
        hd = arm(side, a, Dsp, Dhd)
        on.append('Glove ' + side + ('' if a['glove'] == 'open' else ' ' + a['glove']))
        for pr in spec.get('props', []):
            if pr[1] == side:
                hold(pr[0], side, hd, pr[2], pr[3], pr[4])
                on.append(pr[0])
    for n in SWITCH:
        ob = bpy.data.objects[n]
        ob.hide_viewport = ob.hide_render = n not in on


def key(fr):
    for n in BONES:
        pb = pbs[n]
        pb.keyframe_insert('location', frame=fr)
        pb.keyframe_insert('rotation_quaternion', frame=fr)
    for n in MOVERS:
        ob = bpy.data.objects[n]
        ob.keyframe_insert('location', frame=fr)
        ob.keyframe_insert('rotation_euler', frame=fr)
    for n in SWITCH:
        ob = bpy.data.objects[n]
        ob.keyframe_insert('hide_viewport', frame=fr)
        ob.keyframe_insert('hide_render', frame=fr)


def extents(s, fr):
    """Where the visible mayor reaches in the picture at frame fr: left, right, top, bottom as fractions."""
    goto(fr)
    vl = s.view_layers[0]
    dg = vl.depsgraph
    cam = s.camera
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


# ---- start clean, then one frame per pose ----
rig.animation_data_clear()
for n in set(MOVERS + SWITCH):
    ob = bpy.data.objects[n]
    ob.animation_data_clear()
sc.timeline_markers.clear()
hs.timeline_markers.clear()

for i, (name, spec) in enumerate(POSES):
    apply(spec)
    key(i + 1)
    sc.timeline_markers.new(name, frame=i + 1)
for i, name in enumerate(HEADS):
    apply({'face': FACES[name]})
    key(11 + i)
    hs.timeline_markers.new(name, frame=11 + i)
for ob in [rig] + [bpy.data.objects[n] for n in set(MOVERS + SWITCH)]:
    ad_ = ob.animation_data
    act = ad_.action if ad_ else None
    if act is None:
        continue
    for ly in act.layers:          # hold each pose until the next (Blender 4.4+ layered actions)
        for stp in ly.strips:
            for cb in stp.channelbags:
                for fc in cb.fcurves:
                    for kp in fc.keyframe_points:
                        kp.interpolation = 'CONSTANT'

for i, (name, spec) in enumerate(POSES):
    print('full', name, 'left right top bottom:', extents(sc, i + 1))
for i, name in enumerate(HEADS):
    print('head', name, 'left right top bottom:', extents(hs, 11 + i))
goto(1)
show(sc, None, 1.1)
print('poses done')
